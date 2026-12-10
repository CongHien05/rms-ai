import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { PasswordHasher } from '../../dist/auth/password.js';
import { dateOffset, fingerprint } from './task-workflow-runtime.mjs';
import { makeRecommendation } from './ai-task-closed-loop.runtime.mjs';

const protectedTables = ['tasks', 'project_allocations', 'pm_decisions', 'task_workflow_events'];

export async function verifyFinalEligibility(runtime) {
  const { db, http, week, otherProjectId, password, risk, evidence, hooks } = runtime;
  const f = await makeRecommendation(runtime, '013 Final eligibility', []);
  await db.query('UPDATE tasks SET estimatedHours=12 WHERE id=?', [f.task.id]);
  const hash = await new PasswordHasher().hash(password);
  const names = ['exact', 'below', 'partial', 'wrong-skill', 'disabled', 'decl-missing', 'exhausted',
    'over', 'same-project', 'other-project', 'no-dev', 'outside-model-declaration'];
  const candidates = Object.fromEntries(names.map(name => [name, randomUUID()]));
  const hours = { exact: '12e0', below: '11999999999999999e-15', partial: '5e0', 'wrong-skill': '24e0',
    disabled: '24e0', exhausted: '0', over: '1e0', 'same-project': '24e0', 'other-project': '17e0',
    'no-dev': '24e0', 'outside-model-declaration': '169e0' };
  for (const [name, id] of Object.entries(candidates)) {
    await db.query('INSERT INTO employees (id,displayName) VALUES (?,?)', [id, 'Synthetic ' + name]);
    if (name !== 'wrong-skill') await db.query('INSERT INTO employee_skills (employeeId,skillId) VALUES (?,?)', [id, f.skill]);
    if (name !== 'no-dev') await db.query(
      'INSERT INTO user_accounts (id,email,role,employeeId,passwordHash,disabledAt) VALUES (?, ?, \'DEV\', ?, ?, ?)',
      [randomUUID(), name + '@final013.showcase.rms-ai.invalid', id, hash, name === 'disabled' ? new Date() : null]);
    if (hours[name] !== undefined) await db.query(
      'INSERT INTO employee_availability (employeeId,weekStart,declaredHoursExact) VALUES (?,?,?)', [id, week, hours[name]]);
  }
  async function alloc(project, employee, amount) {
    const id = randomUUID();
    await db.query(`INSERT INTO pm_decisions (id, simulationId, projectId, pmAccountId, decision, decidedAt,
      snapshot, expectedImpact, referenceDigest) SELECT ?, ?, id, pmAccountId, 'ACCEPT', UTC_TIMESTAMP(3), '{}', '{}', ? FROM projects WHERE id=?`,
    [id, randomUUID(), '0'.repeat(64), project]);
    await db.query(`INSERT INTO project_allocations (id, decisionId, projectId, employeeId, skillId, weekStart,
      hoursExact, appliedByAccountId, appliedAt) SELECT ?, ?, id, ?, ?, ?, ?, pmAccountId, UTC_TIMESTAMP(3) FROM projects WHERE id=?`,
    [randomUUID(), id, employee, f.skill, week, amount, project]);
  }
  await alloc(otherProjectId, candidates.over, '2e0');
  await alloc(otherProjectId, candidates['other-project'], '5e0');
  await alloc(f.project, candidates['same-project'], '1e0');
  const rank = (status = 200, tag = '') => http('pm', 'POST', f.recommendation, status,
    { ...f.rankRequest, requestId: randomUUID() }, { 'X-Rms009-Test': tag });
  const baseline = await fingerprint(db, protectedTables);
  const { data: result } = await rank();
  assert.equal(result.outcome, 'ML_RANKED');
  assert.deepEqual(result.candidates.map(row => row.employeeId).sort(), [candidates.exact, candidates['other-project']].sort());
  for (const row of result.candidates) assert.equal(row.remainingHoursExact, '12e0');
  for (const [reason, count] of Object.entries({ INSUFFICIENT_HOURS: 2, MISSING_DECLARATION: 1,
    EXHAUSTED: 1, OVER_ALLOCATED: 1, ALLOCATION_AMBIGUITY: 1, DEV_INACTIVE: 2, INVALID_DECLARATION: 1 })) {
    assert.equal(result.exclusions[reason], count, reason);
  }
  assert.ok(result.exclusions.SKILL_MISMATCH >= 1);
  const legacy = (await http('pm', 'POST', `/projects/${f.project}/resource-recommendations`, 200,
    { skillId: f.skill, weekStart: week, requiredHours: 12 })).data;
  const partial = legacy.candidates.find(row => row.employeeId === candidates.partial);
  assert.equal(partial.supportHoursExact, '5e0');
  assert.equal(partial.score, undefined);
  assert.deepEqual(await fingerprint(db, protectedTables), baseline);

  const cases = [
    ['today', 200, ['TODO', null, f.day, 12]],
    ['sunday', 200, ['TODO', null, dateOffset(week, 6), 12]],
    ['futureWeek', 422, ['TODO', null, dateOffset(week, 7), 12]],
    ['past', 422, ['TODO', null, dateOffset(f.day, -1), 12]],
    ['noDeadline', 422, ['TODO', null, null, 12]],
    ['noEstimate', 422, ['TODO', null, f.day, null]],
    ['zeroEstimate', 422, ['TODO', null, f.day, 0]],
    ['alreadyAssigned', 422, ['TODO', candidates.exact, f.day, 12]],
    ['started', 422, ['IN_PROGRESS', null, f.day, 12]],
    ['done', 422, ['DONE', null, f.day, 12]],
  ];
  const taskResults = {};
  for (const [name, status, fields] of cases) {
    await db.query('UPDATE tasks SET status=?, assigneeEmployeeId=?, dueDate=?, estimatedHours=? WHERE id=?', [...fields, f.task.id]);
    const response = await rank(status);
    taskResults[name] = response.status;
    if (status === 422) assert.equal(response.data.code, 'INVALID_TASK_CONTEXT');
  }
  await db.query("UPDATE tasks SET status='TODO' WHERE id=?", [f.task.id]);
  await assert.rejects(db.query('UPDATE tasks SET estimatedHours=? WHERE id=?', [Infinity, f.task.id]));
  await http('pm', 'POST', f.recommendation, 404, { ...f.rankRequest, skillId: randomUUID() });
  const [[history]] = await db.query(`SELECT COUNT(*) AS episodes FROM task_workflow_events
    WHERE JSON_UNQUOTE(JSON_EXTRACT(afterState,'$.assigneeEmployeeId'))=?`, [candidates.exact]);
  assert.equal(history.episodes, 0);
  const cold = result.candidates.find(row => row.employeeId === candidates.exact);
  assert.ok(Number.isFinite(cold.score));
  assert.equal(cold.historyState, 'UNKNOWN');

  let behavior;
  let upstreamStatus;
  let pause;
  const proxy = createServer(async (request, response) => {
    try {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const payload = JSON.parse(Buffer.concat(chunks));
      if (pause) {
        pause.ready.resolve();
        await pause.resume.promise;
      }
      if (behavior === 'missing-feature') delete payload.candidates[0].activeTaskCount;
      if (behavior === 'timeout') return;
      if (behavior === '503') { response.writeHead(503).end(); return; }
      const upstream = await fetch(risk + '/recommendation/predict', {
        method: 'POST', body: JSON.stringify(payload),
        headers: { 'Content-Type': 'application/json', 'X-Recommendation-Service-Token': process.env.RECOMMENDATION_SERVICE_TOKEN },
      });
      upstreamStatus = upstream.status;
      const body = await upstream.json();
      const unscored = row => ({ candidateKey: row.candidateKey, status: 'UNSCORED',
        reason: 'OUTSIDE_MODEL_SUPPORT', probability: null, explanation: null });
      switch (behavior) {
        case 'partial': body.predictions[1] = unscored(body.predictions[1]); break;
        case 'all-unscored': body.predictions = body.predictions.map(unscored); break;
        case 'missing-key': body.predictions.pop(); break;
        case 'duplicate-key': body.predictions[1] = body.predictions[0]; break;
        case 'extra-key': body.predictions[1].candidateKey = 255; break;
        case 'malformed': response.writeHead(200, { 'Content-Type': 'application/json' }).end('{bad'); return;
      }
      response.writeHead(upstream.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    } catch {
      response.writeHead(502).end();
    }
  });
  proxy.listen(0, '127.0.0.1');
  await once(proxy, 'listening');
  const original = process.env.AI_SERVICE_URL;
  const inference = {};
  const stale = {};
  try {
    process.env.AI_SERVICE_URL = `http://127.0.0.1:${proxy.address().port}`;
    for (behavior of ['missing-feature','partial','all-unscored','missing-key','duplicate-key','extra-key','malformed','timeout','503']) {
      upstreamStatus = null;
      const { data } = await rank();
      const expected = behavior === 'partial' ? 'ML_RANKED' : 'RULE_BASED_FALLBACK';
      assert.equal(data.outcome, expected, behavior);
      assert.equal(data.eligibleCount, 2);
      if (behavior === 'missing-feature') assert.equal(upstreamStatus, 422);
      if (behavior === 'partial') {
        assert.equal(data.candidates.length, 1);
        assert.equal(data.unscoredCount, 1);
      } else {
        assert.equal(data.model, null);
        assert.ok(data.candidates.every(row => row.score === null && row.selectionReceipt === null && row.explanation.kind === 'BUSINESS_RULE'));
      }
      inference[behavior] = { outcome: data.outcome, reason: data.reason, upstreamStatus, unscored: data.unscoredCount };
    }
    behavior = 'pass';
    async function blockThen(change, code, tag = '') {
      pause = { ready: Promise.withResolvers(), resume: Promise.withResolvers() };
      const request = rank(409, tag);
      try {
        await Promise.race([pause.ready.promise, request.then(() => assert.fail('Missing inference HTTP barrier'))]);
        await change();
      } finally { pause.resume.resolve(); }
      const result = await request;
      pause = undefined;
      assert.equal(result.data.code, code);
      return result.data.code;
    }
    stale.skill = await blockThen(() => db.query('DELETE FROM employee_skills WHERE employeeId=? AND skillId=?',
      [candidates.exact, f.skill]), 'STALE_TASK_CONTEXT');
    await db.query('INSERT INTO employee_skills (employeeId,skillId) VALUES (?,?)', [candidates.exact, f.skill]);
    stale.availability = await blockThen(() =>
      db.query("UPDATE employee_availability SET declaredHoursExact='13e0', revision=revision+1 WHERE employeeId=? AND weekStart=?",
        [candidates.exact, week]), 'STALE_TASK_CONTEXT');
    for (const [offset, code] of [[1, 'STALE_TASK_CONTEXT'], [7, 'WEEK_ROLLOVER']]) {
      let now = Date.parse(week + 'T12:00:00+07:00');
      const tag = '013-final-date-' + offset;
      hooks.set(tag, { rankingNow: () => now });
      stale[tag] = await blockThen(() => { now += offset * 86400000; }, code, tag);
    }
    const latest = (await rank()).data;
    const selected = latest.candidates[0];
    const timeout = Date.parse(selected.expiresAt);
    hooks.set('013-final-expired-evidence', { rankingNow: () => timeout });
    const expired = await http('pm', 'POST', f.recommendation + '/what-if', 409, {
      runId: randomUUID(), selectionReceipt: selected.selectionReceipt,
    }, { 'X-Rms009-Test': '013-final-expired-evidence' });
    assert.ok(['STALE_TASK_CONTEXT', 'WEEK_ROLLOVER'].includes(expired.data.code));
    stale.expiredSelectionReceipt = expired.data.code;
  } finally {
    process.env.AI_SERVICE_URL = original;
    proxy.closeAllConnections();
    await new Promise(resolve => proxy.close(resolve));
  }
  evidence.observations.at01303 = { taskResults, exclusions: result.exclusions, partialLegacyExact: partial.supportHoursExact,
    exactBoundary: '12e0', justBelow: hours.below };
  evidence.observations.at01305 = { coldFixtureEpisodes: history.episodes, runtimeHistoryState: cold.historyState,
    coldScored: true, legacyPartial: '5e0/12e0', inference, injectedAt: 'FastAPI loopback transport only; Task and candidate data from MariaDB' };
  evidence.observations.at01306Server = stale;
}
