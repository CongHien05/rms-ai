import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { resolve } from 'node:path';
import { makeRecommendation, recordCheckpoint, runGate3, withRecommendationAi } from './ai-task-closed-loop.runtime.mjs';
import { stop, waitFor } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset, fingerprint } from './task-workflow-runtime.mjs';
import { verifyFinalEligibility } from './ai-task-final-eligibility.mjs';
import { verifyFinalAssignment, verifyFinalCutoff } from './ai-task-final-outcome.mjs';
import { verifyDecisionApplyExpiry } from './ai-task-final-session.mjs';

await runGate3('mariadb', async runtime => withRecommendationAi(runtime, async ai => {
  const { http, db, admin, app, week, devId, secondDevId, connect, hooks, risk, evidence } = runtime;
  assert.ok(app);
  const results = evidence.observations;
  const headers = tag => ({ 'X-Rms009-Test': tag });
  const endpoint = (fixture, id) => `/projects/${fixture.project}/decisions/${id}/apply`;
  const apply = (fixture, decision, status, tag) => http('pm', 'POST', endpoint(fixture, decision.id), status, {}, headers(tag ?? ''));
  const rank = (fixture, status = 200, role = 'pm', request = fixture.rankRequest) =>
    http(role, 'POST', fixture.recommendation, status, request);
  const simulate = (fixture, receipt, status = 200) =>
    http('pm', 'POST', fixture.recommendation + '/what-if', status, { runId: randomUUID(), selectionReceipt: receipt });
  const decide = (fixture, simulation, status = 201, choice = 'ACCEPT', tag = '') =>
    http('pm', 'POST', `/projects/${fixture.project}/decisions`, status, { ...simulation, decision: choice }, headers(tag));
  const accepted = async (fixture, employeeId = devId) => {
    const proposal = (await rank(fixture)).data.candidates.find(row => row.employeeId === employeeId);
    assert.ok(proposal?.selectionReceipt, JSON.stringify({ hasReceipt: !!proposal?.selectionReceipt }));
    const { data } = await simulate(fixture, proposal.selectionReceipt);
    assert.match(data.decisionEvidence.simulationToken, /^v3\./);
    return (await decide(fixture, data.decisionEvidence)).data;
  };
  const workflow = async fixture => (await db.query(
    `SELECT workflowRevision, eventType, beforeState, assignmentSnapshot, inferenceProvenance, provenance,
      DATE_FORMAT(occurredAt, '%Y-%m-%dT%H:%i:%s.%fZ') AS eventTimestamp
      FROM task_workflow_events WHERE taskId=? ORDER BY workflowRevision`,
    [fixture.task.id]))[0];
  const counts = async fixture => (await db.query('SELECT COUNT(*) AS n FROM project_allocations WHERE projectId=?', [fixture.project]))[0][0].n;
  const wait = () => waitFor(async () =>
    (await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n > 0,
  'independent MariaDB transaction waiting for a lock');

  const fixture = await makeRecommendation(runtime, 'RMS013 Apply replay');
  const before = await fingerprint(db, ['tasks', 'project_allocations', 'pm_decisions', 'task_workflow_events']);
  for (const role of ['pm-other', 'hr', 'dev']) await rank(fixture, 403, role);
  await rank(fixture, 409, 'pm', { ...fixture.rankRequest, expectedRevision: 1 });
  await rank(fixture, 404, 'pm', { ...fixture.rankRequest, taskId: randomUUID() });
  const startRank = performance.now();
  const { data: ranked } = await rank(fixture);
  assert.equal(ranked.outcome, 'ML_RANKED');
  assert.deepEqual(ranked.candidates.map(item => item.employeeId).sort(), [devId, secondDevId].sort());
  const rankMs = performance.now() - startRank;
  const selection = ranked.candidates.find(row => row.employeeId === devId);
  assert.ok(selection.selectionReceipt);
  const changedReceipt = selection.selectionReceipt.slice(0, -10) + (selection.selectionReceipt.at(-10) === 'a' ? 'b' : 'a') +
    selection.selectionReceipt.slice(-9);
  await simulate(fixture, changedReceipt, 400);
  const { data: simulation } = await simulate(fixture, selection.selectionReceipt);
  assert.deepEqual(await fingerprint(db, ['tasks', 'project_allocations', 'pm_decisions', 'task_workflow_events']), before);
  assert.equal(simulation.snapshotExact.supportHoursExact, '2125e-3');
  assert.equal(simulation.expectedImpactExact.remainingRequiredHours, '0');
  const [, encoded] = simulation.decisionEvidence.simulationToken.split('.');
  const { taskContext } = JSON.parse(Buffer.from(encoded, 'base64url'));
  assert.equal(taskContext.features.estimatedHours, 2.125);
  assert.equal(taskContext.features.remainingHours, Number(selection.remainingHoursExact));
  const body = { requestId: randomUUID(), featureSchemaVersion: taskContext.featureSchemaVersion,
    candidates: [{ candidateKey: 0, ...taskContext.features }] };
  const startInference = performance.now();
  const inference = await fetch(risk + '/recommendation/predict', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Recommendation-Service-Token': process.env.RECOMMENDATION_SERVICE_TOKEN },
    body: JSON.stringify(body),
  });
  assert.equal(inference.status, 200);
  const prediction = (await inference.json()).predictions[0];
  const inferenceHttpMs = performance.now() - startInference;
  assert.equal(prediction.probability, selection.score);
  const aiRoot = resolve(runtime.backendRoot, '../ai-service');
  const offline = JSON.parse(execFileSync(resolve(aiRoot, '.venv/Scripts/python.exe'), ['-B', '-c',
    'import json,sys; from pathlib import Path; from recommendation.predict import batch,load_model; ' +
    'print(json.dumps(batch(load_model(Path(sys.argv[1]),sys.argv[2]),[json.load(sys.stdin)])))',
    'artifacts/recommendation/rms013-mlp0-v1/A-forest.model.json.gz', ranked.model.provenanceId],
  { cwd: aiRoot, input: JSON.stringify(taskContext.features), windowsHide: true, encoding: 'utf8' }));
  assert.equal(offline[0].probability, selection.score);
  assert.ok(Math.abs(selection.explanation.baseValue + selection.explanation.factors.reduce((sum, item) =>
    sum + item.contribution, 0) - selection.score) <= 1e-8);
  const percentile95 = samples => samples.sort((a, b) => a - b)[Math.ceil(samples.length * 0.95) - 1];
  const integrated = [];
  for (let i = 0; i < 12; i++) {
    const begin = performance.now();
    const { data } = await rank(fixture, 200, 'pm', { ...fixture.rankRequest, requestId: randomUUID() });
    assert.deepEqual(data.candidates.map(item => [item.employeeId, item.score]),
      ranked.candidates.map(item => [item.employeeId, item.score]));
    integrated.push(performance.now() - begin);
  }
  const fastApi = [];
  for (let i = 0; i < 12; i++) {
    const begin = performance.now();
    const request = { ...body, requestId: randomUUID(),
      candidates: Array.from({ length: 100 }, (_, candidateKey) => ({ candidateKey, ...taskContext.features })) };
    const reply = await fetch(risk + '/recommendation/predict', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Recommendation-Service-Token': process.env.RECOMMENDATION_SERVICE_TOKEN },
      body: JSON.stringify(request),
    });
    assert.equal(reply.status, 200);
    assert.equal((await reply.json()).predictions.length, 100);
    fastApi.push(performance.now() - begin);
  }
  results.inference = { features: taskContext.features, probability: selection.score, expectedImpactExact: simulation.expectedImpactExact,
    model: ranked.model, rankHttpMs: rankMs, inferenceHttpMs, offlineParity: true,
    integratedLatency: { samplesPerBatch: 12, fastApiBatch100HttpP95: percentile95(fastApi), nestBatch2HttpP95: percentile95(integrated) } };
  await recordCheckpoint(runtime);

  const rejection = await simulate(fixture, selection.selectionReceipt);
  const { data: rejected } = await decide(fixture, rejection.data.decisionEvidence, 201, 'REJECT');
  assert.equal((await apply(fixture, rejected, 409)).data.code, 'DECISION_NOT_ACCEPTED');
  const { data: decision } = await decide(fixture, simulation.decisionEvidence);
  assert.equal(await counts(fixture), 0);
  assert.deepEqual(await workflow(fixture), []);
  const [first, second] = await Promise.all([apply(fixture, decision, [200, 201]), apply(fixture, decision, [200, 201])]);
  assert.deepEqual([first.status, second.status].sort(), [200, 201]);
  assert.deepEqual(first.data, second.data);
  assert.equal(await counts(fixture), 1);
  assert.equal(first.data.hoursExact, '2125e-3');
  assert.deepEqual(await workflow(fixture), []);
  assert.equal((await http('pm', 'GET', fixture.path, 200)).data[0].assignee, null);
  const taskUrl = fixture.path + '/' + fixture.task.id;
  await http('pm', 'PUT', taskUrl + '/assignment', 200, { assigneeEmployeeId: devId, eligibilityWeekStart: week, expectedRevision: 0 });
  const event = (await workflow(fixture))[0];
  assert.equal(event.eventType, 'ASSIGNED');
  const provenance = JSON.parse(event.inferenceProvenance);
  assert.deepEqual(provenance, { allocationId: first.data.id, decisionId: decision.id, origin: taskContext });
  assert.equal(event.provenance, 'SYNTHETIC_TASK_WRITER_V1');
  assert.match(event.eventTimestamp, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/);
  assert.deepEqual(JSON.parse(event.assignmentSnapshot), {
    episodeId: fixture.task.id + ':1', assignmentTimestamp: event.eventTimestamp,
    originalDeadline: fixture.day, estimatedHours: 2.125, weekStart: week,
  });
  assert.deepEqual(JSON.parse(event.beforeState), {
    status: 'TODO', assigneeEmployeeId: null, dueDate: fixture.day, estimatedHours: 2.125,
  });
  assert.deepEqual((await apply(fixture, decision, 200)).data, first.data);
  assert.deepEqual((await decide(fixture, simulation.decisionEvidence, 200)).data, decision);
  await http('pm', 'PATCH', taskUrl, 200, { status: 'TODO', expectedRevision: 1 });
  assert.equal((await workflow(fixture)).length, 1);
  await http('dev', 'PATCH', `/auth/me/tasks/${fixture.task.id}/status`, 200, { status: 'IN_PROGRESS', expectedRevision: 1 });
  await http('dev', 'PATCH', `/auth/me/tasks/${fixture.task.id}/status`, 200, { status: 'DONE', expectedRevision: 2 });
  await http('pm', 'PATCH', taskUrl, 200, { status: 'IN_PROGRESS', expectedRevision: 3 });
  assert.deepEqual((await workflow(fixture)).map(row => row.eventType), ['ASSIGNED', 'STATUS_CHANGED', 'DONE', 'REOPENED']);
  await allocationFixture(db, fixture.project, secondDevId, week);
  await http('pm', 'PUT', taskUrl + '/assignment', 200, { assigneeEmployeeId: secondDevId, eligibilityWeekStart: week, expectedRevision: 4 });
  await http('pm', 'PUT', taskUrl + '/assignment', 200, { assigneeEmployeeId: null, expectedRevision: 5 });
  const events = await workflow(fixture);
  assert.deepEqual(events.map(row => row.eventType), ['ASSIGNED', 'STATUS_CHANGED', 'DONE', 'REOPENED', 'REASSIGNED', 'UNASSIGNED']);
  assert.deepEqual(JSON.parse(events[4].assignmentSnapshot), {
    episodeId: fixture.task.id + ':5', assignmentTimestamp: events[4].eventTimestamp,
    originalDeadline: fixture.day, estimatedHours: 2.125, weekStart: week,
  });
  assert.equal(events[4].inferenceProvenance, null);
  for (const index of [1, 2, 3, 5]) {
    assert.equal(events[index].assignmentSnapshot, null);
    assert.equal(events[index].inferenceProvenance, null);
  }
  results.outcomeSnapshotContract = { committedAssignment: true, committedReassignment: true,
    verifiedPreApplyOrigin: true, manualWithoutOrigin: true, otherEventsNull: true };
  results.primaryWorkflow = { whatIfReadOnly: true, acceptAllocations: 0, rejectApplyStatus: 409,
    parallelSameDecision: [first.status, second.status], aiAllocations: 1, replayAfterAssignment: true,
    journalEvents: events.map(row => row.eventType) };
  await recordCheckpoint(runtime);

  await verifyDecisionApplyExpiry(runtime, { rank, simulate, decide, apply });
  await recordCheckpoint(runtime);

  const contested = await makeRecommendation(runtime, 'RMS013 two DEV one Task');
  const a = await accepted(contested);
  const b = await accepted(contested, secondDevId);
  const locked = Promise.withResolvers(), release = Promise.withResolvers();
  hooks.set('013-hold-project', { afterQuery: async sql => {
    if (/\bFROM\s+`?projects`?(\s|$)/i.test(sql) && /FOR UPDATE/i.test(sql)) {
      locked.resolve();
      await release.promise;
    }
  } });
  const inflight = apply(contested, a, 201, '013-hold-project');
  let loser;
  try {
    await Promise.race([locked.promise, inflight.then(() => assert.fail('Project write lock not observed'))]);
    loser = apply(contested, b, 409);
    await wait();
  } finally {
    release.resolve();
  }
  await inflight;
  assert.equal((await loser).data.code, 'STALE_ALLOCATION');
  assert.equal(await counts(contested), 1);
  const legacy = await allocationFixture(db, contested.project, secondDevId, week);
  await assert.rejects(db.query('UPDATE project_allocations SET aiTaskId=? WHERE decisionId=?', [contested.task.id, legacy]),
    { code: 'ER_DUP_ENTRY' });
  results.uniqueness = { observedLockWait: true, differentDevDecisions: [201, 409], aiAllocations: 1, databaseDuplicateRejected: true };
  await recordCheckpoint(runtime);

  const staleCases = {};
  for (const kind of ['status', 'deadline', 'sameProject', 'remainingRestored', 'assignment']) {
    const f = await makeRecommendation(runtime, 'RMS013 stale ' + kind, [devId]);
    const record = await accepted(f);
    if (kind === 'status' || kind === 'deadline') {
      await http('pm', 'PATCH', `${f.path}/${f.task.id}`, 200, {
        expectedRevision: 0, ...(kind === 'status' ? { status: 'IN_PROGRESS' } : { dueDate: dateOffset(f.day, 1) }),
      });
    } else if (kind === 'sameProject' || kind === 'assignment') {
      await allocationFixture(db, f.project, devId, week);
      if (kind === 'assignment') await http('pm', 'PUT', `${f.path}/${f.task.id}/assignment`, 200, {
        assigneeEmployeeId: devId, eligibilityWeekStart: week, expectedRevision: 0,
      });
    } else {
      for (const hours of ['33e0', '32e0']) {
        const [[row]] = await db.query('SELECT declaredHoursExact, revision FROM employee_availability WHERE employeeId=? AND weekStart=?', [devId, week]);
        await http('hr', 'PATCH', `/employees/${devId}/availability`, 200, { weekStart: week, declaredHoursExact: hours,
          expectedRevision: row.revision, expectedDeclaredHoursExact: row.declaredHoursExact });
      }
    }
    staleCases[kind] = (await apply(f, record, 409)).data.code;
    assert.equal(staleCases[kind], 'STALE_ALLOCATION');
    const [[rows]] = await db.query('SELECT COUNT(*) AS n FROM project_allocations WHERE decisionId=?', [record.id]);
    assert.equal(rows.n, 0);
  }
  results.staleCases = staleCases;
  await recordCheckpoint(runtime);

  const legacyRace = await makeRecommendation(runtime, 'RMS013 legacy overlap', [devId]);
  await simulate(legacyRace, selection.selectionReceipt, 400);
  const aiDecision = await accepted(legacyRace);
  const legacyCandidate = (await http('pm', 'POST', `/projects/${legacyRace.project}/resource-recommendations`, 200,
    { skillId: legacyRace.skill, weekStart: week, requiredHours: 0.5 })).data.candidates.find(row => row.employeeId === devId);
  assert.ok(legacyCandidate);
  const legacySimulation = (await http('pm', 'POST', `/projects/${legacyRace.project}/simulations`, 200, {
    runId: randomUUID(), scenario: { employeeId: devId, skillId: legacyRace.skill, weekStart: week, requiredHours: 0.5,
      supportHours: legacyCandidate.supportHours, supportHoursExact: legacyCandidate.supportHoursExact,
      recommendationContext: legacyCandidate.recommendationContext },
  })).data;
  assert.match(legacySimulation.decisionEvidence.simulationToken, /^v2\./);
  const legacyAcceptance = (await decide(legacyRace, legacySimulation.decisionEvidence)).data;
  const legacyLocked = Promise.withResolvers(), legacyRelease = Promise.withResolvers();
  hooks.set('013-legacy-apply', { afterEmployeeLock: async () => { legacyLocked.resolve(); await legacyRelease.promise; } });
  const legacyApply = apply(legacyRace, legacyAcceptance, 201, '013-legacy-apply');
  let competingAiApply;
  try {
    await Promise.race([legacyLocked.promise, legacyApply.then(() => assert.fail('Legacy Employee lock not observed'))]);
    competingAiApply = apply(legacyRace, aiDecision, 409);
    await wait();
  } finally {
    legacyRelease.resolve();
  }
  await legacyApply;
  assert.equal((await competingAiApply).data.code, 'STALE_ALLOCATION');
  const [legacyOnly] = await db.query('SELECT aiTaskId, hoursExact FROM project_allocations WHERE projectId=?', [legacyRace.project]);
  assert.deepEqual(legacyOnly, [{ aiTaskId: null, hoursExact: '5e-1' }]);
  results.legacyOverlap = { observedLockWait: true, legacyHttp: 201, aiHttp: 409, hoursExact: '5e-1' };

  const withHr = await makeRecommendation(runtime, 'RMS013 HR overlap', [devId]);
  const hrDecision = await accepted(withHr);
  const [[declaration]] = await db.query('SELECT declaredHoursExact, revision FROM employee_availability WHERE employeeId=? AND weekStart=?', [devId, week]);
  const hrLocked = Promise.withResolvers(), hrRelease = Promise.withResolvers();
  hooks.set('013-hr', { afterEmployeeLock: async () => { hrLocked.resolve(); await hrRelease.promise; } });
  const hrUpdate = http('hr', 'PATCH', `/employees/${devId}/availability`, 200, { weekStart: week,
    declaredHoursExact: '31e0', expectedDeclaredHoursExact: declaration.declaredHoursExact, expectedRevision: declaration.revision },
  headers('013-hr'));
  let waitingApply;
  try {
    await Promise.race([hrLocked.promise, hrUpdate.then(() => assert.fail('HR Employee lock not observed'))]);
    waitingApply = apply(withHr, hrDecision, 409);
    await wait();
  } finally {
    hrRelease.resolve();
  }
  await hrUpdate;
  assert.equal((await waitingApply).data.code, 'STALE_ALLOCATION');
  assert.equal(await counts(withHr), 0);
  results.hrOverlap = { lockWait: true, applyStatus: 409 };

  hooks.set('013-journal-rollback', { afterQuery: sql => {
    if (/^INSERT INTO task_workflow_events/i.test(sql)) throw new Error('Runtime injected failure after journal DML.');
  } });
  const rollbackFingerprint = await fingerprint(db, ['tasks', 'task_workflow_events']);
  await http('pm', 'PATCH', `${withHr.path}/${withHr.task.id}`, 503,
    { status: 'IN_PROGRESS', expectedRevision: 0 }, headers('013-journal-rollback'));
  assert.deepEqual(await fingerprint(db, ['tasks', 'task_workflow_events']), rollbackFingerprint);
  results.journalRollback = true;
  hooks.set('013-journal-ack', { commit: async commit => {
    await commit();
    throw new Error('Runtime injected lost Task ACK after commit.');
  } });
  const committedTaskPath = `${withHr.path}/${withHr.task.id}`;
  const taskUpdate = { status: 'IN_PROGRESS', expectedRevision: 0 };
  assert.equal((await http('pm', 'PATCH', committedTaskPath, 503, taskUpdate, headers('013-journal-ack'))).data.code, 'TASK_WRITE_OUTCOME_UNKNOWN');
  await http('pm', 'PATCH', committedTaskPath, 409, taskUpdate);
  assert.equal((await http('pm', 'GET', withHr.path, 200)).data[0].workflowRevision, 1);
  assert.deepEqual((await workflow(withHr)).map(row => row.workflowRevision), [1]);
  results.journalLostAckReconciled = true;
  await recordCheckpoint(runtime);

  const interrupted = await makeRecommendation(runtime, 'RMS013 DML rollback and ACK', [devId]);
  const record = await accepted(interrupted);
  hooks.set('013-rollback', { afterQuery: sql => {
    if (/^INSERT INTO `application_results`/i.test(sql)) throw new Error('Runtime injected failure after both DML writes.');
  } });
  assert.equal((await apply(interrupted, record, 503, '013-rollback')).data.code, 'APPLICATION_RETRYABLE');
  assert.equal(await counts(interrupted), 0);
  hooks.set('013-ack', { commit: async commit => {
    await commit();
    throw new Error('Runtime injected lost ACK after real commit.');
  } });
  assert.equal((await apply(interrupted, record, 503, '013-ack')).data.code, 'APPLICATION_UNCONFIRMED');
  const reconciled = (await http('pm', 'GET', endpoint(interrupted, record.id), 200)).data;
  assert.equal(reconciled.status, 'APPLIED');
  assert.deepEqual((await apply(interrupted, record, 200)).data, reconciled);
  results.transactionRecovery = { rollbackAfterDml: true, lostAckAfterCommit: true, reconciliation: 'APPLIED' };

  const timed = await makeRecommendation(runtime, 'RMS013 rollover and lock timeout', [devId]);
  const t = await accepted(timed);
  await db.query('UPDATE user_accounts SET disabledAt=UTC_TIMESTAMP(3) WHERE employeeId=?', [devId]);
  try {
    assert.equal((await apply(timed, t, 409)).data.code, 'STALE_ALLOCATION');
    assert.deepEqual((await apply(fixture, decision, 200)).data, first.data);
  } finally {
    await db.query('UPDATE user_accounts SET disabledAt=NULL WHERE employeeId=?', [devId]);
  }
  results.disabledDev = { newApplyHttp: 409, committedReplayHttp: 200 };
  const held = await connect();
  try {
    await held.beginTransaction();
    await held.query('SELECT id FROM employees WHERE id=? FOR UPDATE', [devId]);
    hooks.set('013-timeout', { lockTimeout: true });
    assert.equal((await apply(timed, t, 503, '013-timeout')).data.code, 'APPLICATION_RETRYABLE');
  } finally {
    await held.rollback();
    await held.end();
  }
  let rolledOver = false;
  const rolloverAt = Date.parse(dateOffset(week, 7) + 'T00:00:00+07:00');
  hooks.set('013-rollover', {
    now: () => rolledOver ? rolloverAt : undefined,
    afterQuery: sql => { if (/^INSERT INTO `application_results`/i.test(sql)) rolledOver = true; },
  });
  const [pmSessions] = await db.query(`SELECT s.tokenDigest, DATE_FORMAT(s.expiresAt,'%Y-%m-%d %H:%i:%s.%f') AS expiresAt
    FROM auth_sessions s JOIN user_accounts u ON s.accountId=u.id WHERE u.email=?`, [runtime.email('pm')]);
  assert.equal(pmSessions.length, 1);
  const { tokenDigest, expiresAt } = pmSessions[0];
  // Keep this synthetic session active across the simulated week change to test rollover independently.
  const expiryAfterRollover = new Date(rolloverAt + 60_000).toISOString().slice(0, 23).replace('T', ' ');
  await db.query('UPDATE auth_sessions SET expiresAt=GREATEST(expiresAt, ?) WHERE tokenDigest=?', [expiryAfterRollover, tokenDigest]);
  try {
    assert.equal((await apply(timed, t, 409, '013-rollover')).data.code, 'STALE_ALLOCATION');
  } finally {
    await db.query('UPDATE auth_sessions SET expiresAt=? WHERE tokenDigest=?', [expiresAt, tokenDigest]);
  }
  assert.ok(rolledOver);
  assert.equal(await counts(timed), 0);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM application_results WHERE decisionId=? AND outcome='APPLIED'", [t.id]))[0][0].n, 0);
  results.lockTimeoutAndRollover = true;
  await verifyFinalEligibility(runtime);
  await recordCheckpoint(runtime);
  await verifyFinalAssignment(runtime);
  await recordCheckpoint(runtime);
  await verifyFinalCutoff(runtime);
  await recordCheckpoint(runtime);
  await stop(ai);
  const fallback = (await rank(timed)).data;
  assert.equal(fallback.outcome, 'RULE_BASED_FALLBACK');
  assert.ok(fallback.candidates.every(item => item.selectionReceipt === null && item.score === null));
  results.fallback = { outcome: fallback.outcome, count: fallback.eligibleCount };
  const node = process.execPath;
  const [schema] = await db.query('SELECT DATABASE() AS name');
  assert.equal(schema[0].name, process.env.RECOMMENDATION_DEMO_SCHEMA);
  assert.throws(() => execFileSync(node, ['node_modules/typeorm/cli.js', 'migration:revert',
    '-d', 'dist/database/data-source.js', '--transaction', 'each'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }),
  error => /contains committed evidence/.test(error.stderr.toString()));
  results.migration.downRefusesCommittedData = true;
  await recordCheckpoint(runtime);
}));
