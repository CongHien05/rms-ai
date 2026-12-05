import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { PasswordHasher } from '../../dist/auth/password.js';
import { RiskClient } from '../../dist/projects/risk-client.js';
import { assessmentDateInVietnam } from '../../dist/projects/project-risk.service.js';
import { start, stop, waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { dateOffset } from './task-workflow-runtime.mjs';
import { riskRuntime, storedAssessments, verifySnapshot } from './risk-intelligence-runtime.mjs';

const riskPath = id => `/projects/${id}/risk-assessments`;

await withRuntime('mariadb', async runtime => {
  const { app, db, http, hooks, backendRoot, ports, risk, evidence } = runtime;
  const aiRoot = resolve(backendRoot, '../ai-service');
  const ai = start(resolve(aiRoot, '.venv/Scripts/python.exe'),
    ['-B', '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(ports.risk)], aiRoot);
  try {
    await waitFor(async () => (await fetch(risk + '/health')).ok, 'FastAPI 011', ai);
    await runCases(runtime, app.get(RiskClient), app.get(DataSource));
  } finally { await stop(ai); }

  const errorProject = (await http('pm', 'POST', '/projects', 201, { name: 'AI dừng' })).data.id;
  await http('pm', 'POST', riskPath(errorProject), 503);
  assert.equal((await storedAssessments(db, errorProject)).length, 0);
  evidence.observations.upstreamUnavailableLeavesNoRows = true;
  assert.equal(hooks.size, 0);
}, riskRuntime('mariadb'));

async function runCases({ db, http, hooks, evidence, otherProjectId, email, password, devId }, client, source) {
  const observations = evidence.observations;
  const day = assessmentDateInVietnam(new Date());
  const makeProject = async name => (await http('pm','POST','/projects',201,{ name })).data.id;
  const makeSprint = async project => (await http('pm','POST',`/projects/${project}/sprints`,201,{ name:'Sprint 011' })).data.id;
  const makeTask = async (sprint, dueDate, title = 'Kiểm thử snapshot') =>
    (await http('pm','POST',`/sprints/${sprint}/tasks`,201,{ title, dueDate })).data;
  const assess = (project, key = randomUUID(), expected = 200, tag) => http('pm','POST',riskPath(project),expected,undefined,
    { 'Idempotency-Key': key, ...(tag ? { 'X-RMS009-Test':tag } : {}) });
  const latest = async (project, params = '') => (await http('pm','GET',riskPath(project) + params,200)).data;
  const shots = [];
  const predict = client.predict.bind(client);
  let hold;
  let nextError;
  client.predict = async (snapshot, body) => {
    shots.push({ snapshot, body });
    if (hold?.project === snapshot.projectId && --hold.remaining >= 0) await hold.barrier.promise;
    if (nextError) { const error = nextError; nextError = undefined; throw error; }
    return predict(snapshot, body);
  };

  const project = await makeProject('Snapshot, lịch sử và đồng thời');
  const sprint = await makeSprint(project);
  const task = await makeTask(sprint, dateOffset(day,2));
  await makeTask(sprint, dateOffset(day,2));
  await makeTask(sprint, dateOffset(day,0));
  await makeTask(sprint, dateOffset(day,7));
  await makeTask(sprint, dateOffset(day,8));
  await makeSprint(project);
  const key = randomUUID();
  const start = (await assess(project,key)).data;
  assert.equal(start.status, 'scored');
  assert.equal(start.eligibleTaskCount, 3);
  assert.equal((await latest(project)).latest.freshness.status,'current');
  verifySnapshot((await storedAssessments(db,project))[0], shots[0].body);
  const callCount = shots.length;
  await http('pm','POST',riskPath(project),400,{ assessmentDate:'2000-01-01' },{ 'Idempotency-Key':key });
  await http('pm','POST',riskPath(project),400,undefined,{ 'Idempotency-Key':`${key}, ${key}` });
  const replay = (await assess(project,key)).data;
  assert.deepEqual(replay,start);
  assert.equal(shots.length,callCount);
  await db.execute("UPDATE risk_assessments SET inputPolicyVersion='test-incompatible' WHERE id=?",[start.assessmentId]);
  assert.equal((await assess(project,key,409)).data.code,'RISK_REQUEST_INCOMPATIBLE');
  await db.execute("UPDATE risk_assessments SET inputPolicyVersion='task-overdue-7d-v1' WHERE id=?",[start.assessmentId]);
  observations.scoredAndReplay = { actorScopeKeyChecked: true, id: start.assessmentId, eligible: start.eligibleTaskCount,
    incompatibleReuse: true, clientSuppliedInputRejected: true };

  await db.execute('UPDATE tasks SET title=?, estimatedHours=4, assigneeEmployeeId=?, workflowRevision=5 WHERE id=?', ['Tên đổi',devId,task.id]);
  assert.equal((await latest(project)).latest.freshness.status,'current');
  const heldAt = shots.length;
  hold = { project, remaining:1, barrier:Promise.withResolvers() };
  const pending = assess(project);
  await waitFor(() => shots.length === heldAt + 1,'first snapshot arrived');
  const taskEndpoint = `/sprints/${sprint}/tasks/${task.id}`;
  const moved = (await http('pm','PATCH',taskEndpoint,200,{ expectedRevision:5, dueDate:dateOffset(day,6) })).data;
  const change = (await latest(project)).latest.freshness;
  assert.ok(change.reasons.includes('TASK_INPUT_CHANGED'));
  const restored = (await http('pm','PATCH',taskEndpoint,200,{ expectedRevision:moved.workflowRevision, dueDate:dateOffset(day,2) })).data;
  assert.equal((await latest(project)).latest.freshness.status,'current');
  await http('pm','PATCH',taskEndpoint,200,{ expectedRevision:restored.workflowRevision, dueDate:dateOffset(day,6) });
  const newer = (await assess(project)).data;
  hold.barrier.resolve();
  hold = undefined;
  const older = (await pending).data;
  assert.ok(newer.capturedAt > older.capturedAt && newer.completedAt <= older.completedAt);
  const afterRace = await latest(project);
  assert.equal(afterRace.latest.assessmentId,newer.assessmentId);
  const compare = (await http('pm','GET',`${riskPath(project)}/comparison?baseId=${older.assessmentId}&targetId=${newer.assessmentId}`,200)).data;
  assert.equal(compare.probabilityDelta,newer.probability - older.probability);
  assert.notEqual(compare.features.find(row => row.featureName === 'mean_days_to_due').delta,0);
  assert.equal(compare.base.freshness.status,'needs_reassessment');
  verifySnapshot((await storedAssessments(db,project)).find(row => row.id === older.assessmentId), shots[heldAt].body);
  observations.snapshotChangedWhileInference = { older: older.assessmentId, newer: newer.assessmentId,
    capturedAt: [older.capturedAt,newer.capturedAt], completedAt: [older.completedAt,newer.completedAt], probabilityDelta: compare.probabilityDelta };

  const duplicateKey = randomUUID();
  const duplicateAt = shots.length;
  hold = { project, remaining:2, barrier:Promise.withResolvers() };
  const requests = [assess(project,duplicateKey),assess(project,duplicateKey)];
  await waitFor(() => shots.length === duplicateAt + 2,'two concurrent requests reached inference');
  hold.barrier.resolve();
  hold = undefined;
  const duplicates = await Promise.all(requests);
  assert.deepEqual(duplicates[0].data,duplicates[1].data);
  const [[dup]] = await db.execute('SELECT COUNT(*) AS n FROM risk_assessments WHERE projectId=? AND requestKey=?',[project,duplicateKey]);
  assert.equal(dup.n,1);

  const beforeFailure = (await storedAssessments(db,project)).length;
  hooks.set('fail-dml',{ afterQuery(sql) { if (sql.startsWith('INSERT INTO risk_assessments')) throw new Error('test rollback'); } });
  const rollbackKey = randomUUID();
  try { assert.equal((await assess(project,rollbackKey,503,'fail-dml')).data.code,'RISK_PERSISTENCE_FAILED'); }
  finally { hooks.delete('fail-dml'); }
  assert.equal((await storedAssessments(db,project)).length,beforeFailure);
  const lostKey = randomUUID();
  hooks.set('lost-ack',{ async commit(commit) { await commit(); throw new Error('test lost acknowledgement'); } });
  try { assert.equal((await assess(project,lostKey,503,'lost-ack')).data.code,'RISK_OUTCOME_UNKNOWN'); }
  finally { hooks.delete('lost-ack'); }
  const shotsBeforeRetry = shots.length;
  const lost = (await assess(project,lostKey)).data;
  assert.equal(shots.length,shotsBeforeRetry);
  assert.equal((await storedAssessments(db,project)).length,beforeFailure + 1);
  assert.ok((await storedAssessments(db,project)).some(row => row.id === lost.assessmentId));
  const { GatewayTimeoutException } = await import('@nestjs/common');
  const timeoutKey = randomUUID();
  nextError = new GatewayTimeoutException('test timeout');
  await assess(project,timeoutKey,504);
  await makeTask(sprint,dateOffset(day,3),'Task vừa tạo');
  assert.ok((await latest(project)).latest.freshness.reasons.includes('TASK_INPUT_CHANGED'));
  const retried = (await assess(project,timeoutKey)).data;
  assert.equal(retried.eligibleTaskCount,4);
  observations.idempotency = { duplicateInferences:2, duplicateRows:1, rollback:true, lostAckReplay:lost.assessmentId,
    timeoutRetryUsesNewSnapshot:true };

  const unknownRead = { beforeQuery(sql) { if (sql.includes('GROUP BY s.projectId, t.status, t.dueDate')) throw new Error('test read failure'); } };
  hooks.set('unknown-input',unknownRead);
  try {
    const unknown = (await http('pm','GET',riskPath(project),200,undefined,{'X-RMS009-Test':'unknown-input'})).data;
    assert.equal(unknown.latest.freshness.status,'unknown');
    assert.deepEqual(unknown.latest.freshness.unavailable,['TASK_INPUT_UNAVAILABLE']);
    const degraded = (await http('pm','GET','/portfolio/overview',200,undefined,{'X-RMS009-Test':'unknown-input'})).data;
    assert.ok(degraded.totals.unknownFreshnessProjectCount >= 1);
  } finally { hooks.delete('unknown-input'); }
  process.env.RISK_SCORING_PROFILE = 'unverified';
  try { assert.equal((await latest(project)).latest.freshness.status,'unknown'); }
  finally { delete process.env.RISK_SCORING_PROFILE; }

  const unscored = await makeProject('Các trạng thái không chấm điểm');
  const unscoredSprint = await makeSprint(unscored);
  const noWindow = (await assess(unscored,key)).data;
  assert.equal(noWindow.status,'no_tasks_due_in_window');
  await makeTask(unscoredSprint,dateOffset(day,1));
  await makeTask(unscoredSprint,null);
  const missing = (await assess(unscored)).data;
  assert.equal(missing.status,'missing_deadlines');
  assert.equal(missing.eligibleTaskCount,1);
  const savedUnscored = await storedAssessments(db,unscored);
  assert.ok(savedUnscored.every(row => row.probability === null && row.modelVersion === null));

  const capture = source.manager.query.bind(source.manager);
  const crossing = await makeProject('Mốc chuyển ngày');
  const crossSprint = await makeSprint(crossing);
  await makeTask(crossSprint,day);
  const yesterday = dateOffset(day,-1);
  const crossingTime = `${yesterday}T16:59:59.999999Z`;
  source.manager.query = async (sql, params) => {
    const data = await capture(sql,params);
    return sql.includes('AS taskId') && params?.[0] === crossing
      ? data.map(row => ({ ...row, capturedAt:crossingTime })) : data;
  };
  try {
    const crossed = (await assess(crossing)).data;
    assert.equal(crossed.assessmentDate,yesterday);
    assert.equal(crossed.status,'scored');
    assert.ok((await latest(crossing)).latest.freshness.reasons.includes('ASSESSMENT_DATE_CHANGED'));
  } finally { source.manager.query = capture; }

  // Same capture timestamp is broken by ID, not completion time. Distinct microseconds must round-trip.
  const ordered = [noWindow.assessmentId,missing.assessmentId].sort();
  const at = `${day} 00:00:12.123456`;
  await db.execute('UPDATE risk_assessments SET capturedAt=? WHERE projectId=?',[at,unscored]);
  assert.equal((await latest(unscored)).latest.assessmentId,ordered[1]);
  await db.execute('UPDATE risk_assessments SET capturedAt=? WHERE id=?',[`${day} 00:00:12.123457`,ordered[0]]);
  const firstPage = await latest(unscored,'?limit=1');
  assert.equal(firstPage.latest.assessmentId,ordered[0]);
  assert.ok(firstPage.latest.capturedAt.endsWith('.123457Z'));
  assert.equal((await latest(unscored,`?limit=1&cursor=${firstPage.nextCursor}`)).items[0].assessmentId,ordered[1]);
  await http('pm','GET',`${riskPath(project)}?cursor=${firstPage.nextCursor}`,400);
  await http('pm','GET',`${riskPath(project)}/${missing.assessmentId}`,404);
  await http('pm','GET',`${riskPath(project)}/comparison?baseId=${start.assessmentId}&targetId=${missing.assessmentId}`,404);
  await db.execute("UPDATE risk_assessments SET scoringIdentity='test-incompatible-profile' WHERE id=?",[start.assessmentId]);
  const incompatible = (await http('pm','GET',`${riskPath(project)}/comparison?baseId=${start.assessmentId}&targetId=${newer.assessmentId}`,200)).data;
  assert.equal(incompatible.probabilityDelta,null);
  assert.equal(incompatible.compatibility.scoreReason,'MODEL_OR_SCHEMA_MISMATCH');
  assert.ok((await http('pm','GET',`${riskPath(project)}/${start.assessmentId}`,200)).data.freshness.reasons.includes('MODEL_CHANGED'));

  for (const role of ['pm-other','hr','dev']) {
    await http(role,'GET',riskPath(project),403);
    await http(role,'POST',riskPath(project),403);
  }
  for (const role of ['hr','dev']) await http(role,'GET','/portfolio/overview',403);
  const crossStart = shots.length;
  hold = { project:otherProjectId, remaining:1, barrier:Promise.withResolvers() };
  const revoked = http('pm-other','POST',riskPath(otherProjectId),401);
  await waitFor(() => shots.length === crossStart + 1,'before revoking session');
  await http('pm-other','POST','/auth/logout',204);
  hold.barrier.resolve();
  hold = undefined;
  await revoked;
  assert.equal((await storedAssessments(db,otherProjectId)).length,0);
  await http('pm-other','POST','/auth/login',200,{ email:email('pm-other'),password });
  const noProjectsEmail = 'pm-empty@showcase.rms-ai.invalid';
  await db.execute(`INSERT INTO user_accounts (id,email,role,passwordHash) VALUES (?,?,?,?)`,
    [randomUUID(),noProjectsEmail,'PM',await new PasswordHasher().hash(password)]);
  await http('pm-empty','POST','/auth/login',200,{ email:noProjectsEmail,password });
  const emptyDashboard = await http('pm-empty','GET','/portfolio/overview',200);
  assert.deepEqual(emptyDashboard.data.items,[]);
  assert.deepEqual(emptyDashboard.data.totals.completion,{ doneCount:0,totalTaskCount:0,ratio:null });
  await http('pm','GET','/portfolio/overview?pmAccountId=' + randomUUID(),400);
  assert.equal((await http('pm','GET',riskPath(project),200)).cache,'no-store');

  const callsBefore = shots.length;
  let queryCount = 0;
  hooks.set('portfolio-query-count',{ beforeQuery() { queryCount++; } });
  try {
    const getPortal = async (role, query = '') => http(role,'GET',`/portfolio/overview${query}`,200,undefined,{'X-RMS009-Test':'portfolio-query-count'});
    const dash = await getPortal('pm','?limit=1');
    const page2 = await getPortal('pm',`?limit=1&cursor=${dash.data.nextCursor}`);
    assert.equal(dash.cache,'no-store');
    assert.deepEqual(dash.data.totals,page2.data.totals);
    assert.notEqual(dash.data.items[0].projectId,page2.data.items[0].projectId);
    const other = await getPortal('pm-other');
    assert.ok(other.data.items.every(row => row.projectId !== project));
    const [[oracle]] = await db.execute(`SELECT COUNT(DISTINCT p.id) AS projects, COUNT(DISTINCT s.id) AS sprints, COUNT(t.id) AS tasks,
      SUM(t.status='DONE') AS done, SUM(t.status='TODO') AS todo, SUM(t.status='IN_PROGRESS') AS inProgress, SUM(t.status='BLOCKED') AS blocked
      FROM projects p LEFT JOIN sprints s ON s.projectId=p.id LEFT JOIN tasks t ON t.sprintId=s.id
      JOIN user_accounts a ON a.id=p.pmAccountId WHERE a.email=?`,[email('pm')]);
    assert.equal(dash.data.totals.projectCount,oracle.projects);
    assert.equal(dash.data.totals.sprintCount,oracle.sprints);
    assert.equal(dash.data.totals.taskCount,oracle.tasks);
    assert.equal(dash.data.totals.completion.doneCount,Number(oracle.done));
    assert.deepEqual(dash.data.totals.tasksByStatus,{ DONE:Number(oracle.done), TODO:Number(oracle.todo),
      IN_PROGRESS:Number(oracle.inProgress), BLOCKED:Number(oracle.blocked) });
    const [plan] = await db.execute(`EXPLAIN SELECT id FROM risk_assessments WHERE projectId=? ORDER BY capturedAt DESC,id DESC LIMIT 1`,[project]);
    assert.equal(plan[0].key,'IDX_risk_assessment_latest');
    assert.ok(queryCount < 27);
    observations.portfolio = { oracle, totals:dash.data.totals, queryCountAcrossThreeRequests:queryCount, latestPlanKey:plan[0].key };
  } finally { hooks.delete('portfolio-query-count'); }
  assert.equal(shots.length,callsBefore);
  observations.freshness = { inputUnavailable:true, assignmentAndTitleIgnored:true, midnight:true, modelMismatch:true,
    deadlineAndTaskCreation:true, microsecondAndTieBreaker:true };
  observations.ownerIsolation = true;
  observations.twoUnscoredStatesPersist = true;

  const oversized = await makeProject('Biên kích thước snapshot');
  const oversizedSprint = await makeSprint(oversized);
  await db.execute(`INSERT INTO tasks (id,sprintId,title) SELECT UUID(),?,'Giới hạn snapshot' FROM seq_1_to_10001`,[oversizedSprint]);
  const beforeLimit = shots.length;
  assert.equal((await assess(oversized,randomUUID(),422)).data.code,'RISK_INPUT_LIMIT');
  assert.equal((await storedAssessments(db,oversized)).length,0);
  assert.equal(shots.length,beforeLimit);
  observations.snapshotTaskLimit = true;
}
