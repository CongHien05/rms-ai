import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { TasksService } from '../../dist/tasks/tasks.service.js';
import { withRuntime, waitFor } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset, fingerprint, protectedTables, taskRuntime } from './task-workflow-runtime.mjs';

const taskLock = sql => /\bFROM\s+`?tasks`?\s[\s\S]*\bFOR UPDATE\b/i.test(sql);
const taskUpdate = sql => /^UPDATE\s+`?tasks`?\s/i.test(sql);

await withRuntime('mariadb', async ({ app, admin, db, evidence, http, hooks, week, projectId, otherProjectId, devId, secondDevId, connect }) => {
  const { observations } = evidence;
  const sprint = (await http('pm', 'POST', `/projects/${projectId}/sprints`, 201, { name: 'Nghiệm thu transaction 010' })).data.id;
  const path = `/sprints/${sprint}/tasks`;
  const create = async title => (await http('pm', 'POST', path, 201, { title, dueDate: '2026-12-20', estimatedHours: 3.5 })).data;
  const headers = tag => tag ? { 'X-Rms009-Test': tag } : {};
  const assign = (task, employee, revision, status, tag, selectedWeek = week) => http('pm', 'PUT', `${path}/${task}/assignment`, status,
    { assigneeEmployeeId: employee, expectedRevision: revision, ...(employee === null ? {} : { eligibilityWeekStart: selectedWeek }) }, headers(tag));
  const edit = (task, patch, revision, status, tag) => http('pm', 'PATCH', `${path}/${task}`, status,
    { ...patch, expectedRevision: revision }, headers(tag));
  const update = (task, status, revision, expected, tag, dev = 'dev') => http(dev, 'PATCH', `/auth/me/tasks/${task}/status`, expected,
    { status, expectedRevision: revision }, headers(tag));
  const list = (dev = 'dev') => http(dev, 'GET', '/auth/me/tasks', 200);
  const candidates = task => http('pm', 'GET', `${path}/${task}/assignment-candidates`, 200);
  const row = async task => (await db.execute(`SELECT status, DATE_FORMAT(dueDate,'%Y-%m-%d') AS dueDate, estimatedHours,
    assigneeEmployeeId, workflowRevision FROM tasks WHERE id=?`, [task]))[0][0];
  const assertState = async (task, expected) => {
    const value = await row(task);
    for (const [key, column] of Object.entries(expected)) assert.equal(value[key], column, key);
    return value;
  };

  const eligibility = (await create('Điều kiện và trạng thái')).id;
  assert.deepEqual((await candidates(eligibility)).data.items, []);
  await allocationFixture(db, otherProjectId, secondDevId, week);
  await allocationFixture(db, projectId, secondDevId, dateOffset(week, 7));
  await allocationFixture(db, projectId, secondDevId, week, 'ACCEPT', false);
  await allocationFixture(db, projectId, secondDevId, week, 'REJECT', false);
  assert.deepEqual((await candidates(eligibility)).data.items, []);
  assert.equal((await assign(eligibility, secondDevId, 0, 409)).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  const [[noAccount]] = await db.query('SELECT id FROM employees WHERE id NOT IN (SELECT employeeId FROM user_accounts WHERE employeeId IS NOT NULL) LIMIT 1');
  await allocationFixture(db, projectId, noAccount.id, week);
  assert.equal((await assign(eligibility, noAccount.id, 0, 409)).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  await allocationFixture(db, projectId, devId, week);
  await allocationFixture(db, projectId, devId, week);
  await allocationFixture(db, projectId, secondDevId, week);
  assert.deepEqual((await candidates(eligibility)).data.items.map(candidate => candidate.employeeId).sort(), [devId, secondDevId].sort());
  await db.execute('UPDATE user_accounts SET disabledAt=NOW() WHERE employeeId=?', [secondDevId]);
  await assign(eligibility, secondDevId, 0, 409);
  await http('dev-other', 'GET', '/auth/me/tasks', 401);
  await db.execute('UPDATE user_accounts SET disabledAt=NULL WHERE employeeId=?', [secondDevId]);
  for (const role of ['pm-other', 'hr', 'dev']) {
    await http(role, 'GET', `${path}/${eligibility}/assignment-candidates`, 403);
    await http(role, 'PUT', `${path}/${eligibility}/assignment`, 403, { assigneeEmployeeId: null, expectedRevision: 0 });
  }
  const before = await fingerprint(db, protectedTables);
  await http('pm', 'PATCH', `${path}/${eligibility}`, 428, { dueDate: null });
  await edit(eligibility, { dueDate: null }, 0, 200);
  await assign(eligibility, devId, 1, 200);
  const own = await list();
  assert.equal(own.cache, 'no-store');
  assert.equal(own.data.counts.total, 1);
  assert.deepEqual(Object.keys(own.data.items[0]).sort(), ['dueDate','id','projectName','sprintName','status','title','workflowRevision'].sort());
  assert.equal((await list('dev-other')).data.counts.total, 0);
  const denied = await update(eligibility, 'IN_PROGRESS', 2, 404, undefined, 'dev-other');
  const missing = await update(randomUUID(), 'IN_PROGRESS', 2, 404, undefined, 'dev-other');
  assert.deepEqual(denied.data, missing.data);
  await http('dev', 'GET', '/auth/me/tasks?employeeId=' + secondDevId, 400);
  await http('dev', 'GET', `/projects/${projectId}/sprints`, 403);
  await http('dev', 'PATCH', `${path}/${eligibility}`, 403, { expectedRevision: 2, status: 'DONE' });
  await http('hr', 'PATCH', `/auth/me/tasks/${eligibility}/status`, 403, { expectedRevision: 2, status: 'DONE' });
  await http('dev', 'PATCH', `/auth/me/tasks/${eligibility}/status`, 403, { expectedRevision: 2, status: 'IN_PROGRESS' }, { Origin: 'http://127.0.0.1:1' });
  for (const payload of [{ status: 'IN_PROGRESS', dueDate: null }, { status: null }, { status: 'IN_PROGRESS', expectedRevision: '2' }]) {
    await http('dev', 'PATCH', `/auth/me/tasks/${eligibility}/status`, 400, { expectedRevision: 2, ...payload });
  }
  assert.equal((await update(eligibility, 'TODO', 2, 200)).data.workflowRevision, 2);
  await update(eligibility, 'DONE', 2, 409);
  await update(eligibility, 'IN_PROGRESS', 2, 200);
  await update(eligibility, 'IN_PROGRESS', 2, 409);
  const flow = [['TODO',['IN_PROGRESS','BLOCKED']],['IN_PROGRESS',['TODO','BLOCKED','DONE']],['BLOCKED',['TODO','IN_PROGRESS']],['DONE',[]]];
  for (const [from, outbound] of flow) {
    for (const [to] of flow) {
      const now = await row(eligibility);
      const reset = (await edit(eligibility, { status: from }, now.workflowRevision, 200)).data;
      const valid = to === from || outbound.includes(to);
      const response = await update(eligibility, to, reset.workflowRevision, valid ? 200 : 409);
      if (valid) await assertState(eligibility, { status: to, workflowRevision: reset.workflowRevision + Number(to !== from) });
      else assert.equal(response.data.code, 'TASK_TRANSITION_NOT_ALLOWED');
    }
  }
  const done = await row(eligibility);
  assert.equal((await assign(eligibility, null, done.workflowRevision, 409)).data.code, 'TASK_DONE');
  const reopened = (await edit(eligibility, { status: 'TODO' }, done.workflowRevision, 200)).data;
  await assign(eligibility, null, reopened.workflowRevision, 200);
  observations.policy = { missingRevision: 428, staleReplay: 409, outOfScope: 404, roleAndOrigin: 403, invalid: 400,
    devTransitions: 16, noOpRevision: 2, doneUnassign: 409, legacyStatusOmission: true };

  async function overlap(tag, first, second, lock = taskLock) {
    const holding = Promise.withResolvers(), release = Promise.withResolvers();
    hooks.set(tag, { afterQuery: async sql => { if (lock(sql)) { holding.resolve(); await release.promise; } } });
    const a = first(tag);
    let b;
    try {
      await Promise.race([holding.promise, a.then(() => assert.fail(`${tag} missed first lock`))]);
      b = second();
      await waitFor(async () => Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0, tag);
    } finally { release.resolve(); }
    const result = await Promise.all([a, b]);
    hooks.delete(tag);
    return result.map(item => item.status);
  }
  const assignedTask = async title => {
    const { id } = await create(title);
    await assign(id, devId, 0, 200);
    return id;
  };
  observations.races = {};
  for (const pmFirst of [true, false]) {
    const tag = pmFirst ? 'pm-edit-first' : 'dev-before-edit';
    const id = await assignedTask(tag);
    const pm = (status, label) => edit(id, { dueDate: null, estimatedHours: 8.25 }, 1, status, label);
    const dev = (status, label) => update(id, 'IN_PROGRESS', 1, status, label);
    observations.races[tag] = await overlap(tag, first => pmFirst ? pm(200, first) : dev(200, first), () => pmFirst ? dev(409) : pm(409));
    await assertState(id, { workflowRevision: 2 });
    if (pmFirst) await update(id, 'IN_PROGRESS', 2, 200);
    else await edit(id, { dueDate: null, estimatedHours: 8.25 }, 2, 200);
    await assertState(id, { status: 'IN_PROGRESS', dueDate: null, estimatedHours: 8.25, workflowRevision: 3 });
  }
  for (const [action, next] of [['reassign', secondDevId], ['unassign', null]]) {
    for (const pmFirst of [true, false]) {
      const tag = pmFirst ? `${action}-first` : `dev-before-${action}`;
      const id = await assignedTask(tag);
      const pm = (status, label) => assign(id, next, 1, status, label);
      const dev = (status, label) => update(id, 'IN_PROGRESS', 1, status, label);
      observations.races[tag] = await overlap(tag, first => pmFirst ? pm(200, first) : dev(200, first), () => pmFirst ? dev(404) : pm(409));
      await assertState(id, { status: pmFirst ? 'TODO' : 'IN_PROGRESS', assigneeEmployeeId: pmFirst ? next : devId, workflowRevision: 2 });
      if (pmFirst && next) {
        await assign(id, devId, 2, 200);
        await update(id, 'IN_PROGRESS', 1, 409);
      }
    }
  }
  const two = await assignedTask('Hai ghi cùng revision');
  observations.races.sameRevision = await overlap('two-status', tag => update(two, 'IN_PROGRESS', 1, 200, tag), () => update(two, 'BLOCKED', 1, 409));
  await assertState(two, { status: 'IN_PROGRESS', workflowRevision: 2 });
  const twoDone = (await edit(two, { status: 'IN_PROGRESS' }, 2, 200)).data;
  await overlap('done-before-reassign', tag => update(two, 'DONE', twoDone.workflowRevision, 200, tag), () => assign(two, secondDevId, 2, 409));
  await assign(two, secondDevId, 3, 409);

  const failure = await assignedTask('Rollback và timeout');
  hooks.set('rollback', { afterQuery: sql => { if (taskUpdate(sql)) throw new Error('fixture after update'); } });
  const rollback = await update(failure, 'BLOCKED', 1, 503, 'rollback');
  assert.equal(rollback.data.code, 'TASK_WRITE_UNAVAILABLE');
  await assertState(failure, { status: 'TODO', workflowRevision: 1 });
  const secondFailure = (await create('Deadlock rehearsal 010')).id;
  const connections = await Promise.all([connect(), connect()]);
  try {
    const [left, right] = connections;
    await Promise.all(connections.map(connection => connection.beginTransaction()));
    await left.query('UPDATE tasks SET estimatedHours=12 WHERE id=?', [failure]);
    await right.query('UPDATE tasks SET estimatedHours=13 WHERE id=?', [secondFailure]);
    async function contend(connection, id) {
      try { await connection.query('UPDATE tasks SET estimatedHours=14 WHERE id=?', [id]); return null; }
      catch (error) { return error.code; }
      finally { await connection.rollback(); }
    }
    const first = contend(left, secondFailure);
    await waitFor(async () => Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0, 'deadlock barrier');
    const deadlock = await Promise.all([first, contend(right, failure)]);
    assert.equal(deadlock.filter(code => code === 'ER_LOCK_DEADLOCK').length, 1);
    assert.equal(deadlock.filter(code => code === null).length, 1);
  } finally { await Promise.all(connections.map(connection => connection.end())); }
  await assertState(failure, { status: 'TODO', estimatedHours: 3.5, workflowRevision: 1 });
  await assertState(secondFailure, { estimatedHours: 3.5, workflowRevision: 0 });
  const lock = await connect();
  try {
    await lock.beginTransaction();
    await lock.execute('SELECT id FROM tasks WHERE id=? FOR UPDATE', [failure]);
    hooks.set('timeout', { lockTimeout: true });
    const timeout = await update(failure, 'BLOCKED', 1, 503, 'timeout');
    assert.equal(timeout.data.code, 'TASK_WRITE_UNAVAILABLE');
  } finally { await lock.rollback(); await lock.end(); }
  await assertState(failure, { status: 'TODO', workflowRevision: 1 });
  hooks.set('lost-commit', { commit: async commit => { await commit(); throw new Error('fixture lost commit result'); } });
  assert.equal((await update(failure, 'BLOCKED', 1, 503, 'lost-commit')).data.code, 'TASK_WRITE_OUTCOME_UNKNOWN');
  await assertState(failure, { status: 'BLOCKED', workflowRevision: 2 });
  assert.equal((await list()).data.items.find(item => item.id === failure).status, 'BLOCKED');
  await update(failure, 'BLOCKED', 1, 409);

  const service = app.get(TasksService);
  let clockWeek = week;
  service.currentWeekStart = () => clockWeek;
  const weekTask = (await create('Chờ khóa qua mốc tuần')).id;
  const blocker = await connect();
  try {
    await blocker.beginTransaction();
    await blocker.execute('SELECT id FROM tasks WHERE id=? FOR UPDATE', [weekTask]);
    const onWait = assign(weekTask, devId, 0, 409);
    await waitFor(async () => Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0, 'rollover lock');
    clockWeek = dateOffset(week, 7);
    await blocker.commit();
    assert.equal((await onWait).data.code, 'ASSIGNMENT_WEEK_CHANGED');
  } finally { await blocker.rollback(); await blocker.end(); }
  await assertState(weekTask, { assigneeEmployeeId: null, workflowRevision: 0 });
  assert.equal((await assign(weekTask, devId, 0, 409, undefined, clockWeek)).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  assert.ok((await list()).data.items.some(item => item.id === failure));
  await update(failure, 'IN_PROGRESS', 2, 200);
  clockWeek = week;
  hooks.set('week-after-dml', { afterQuery: sql => { if (taskUpdate(sql)) clockWeek = dateOffset(week, 7); } });
  assert.equal((await assign(weekTask, devId, 0, 409, 'week-after-dml')).data.code, 'ASSIGNMENT_WEEK_CHANGED');
  await assertState(weekTask, { assigneeEmployeeId: null, workflowRevision: 0 });
  clockWeek = week;
  assert.deepEqual(await fingerprint(db, protectedTables), before);
  observations.integrity = { unchanged: before, rollback: 503, lockTimeout: 503, deadlock: 'ER_LOCK_DEADLOCK', unknownCommit: 503, lateReplay: 409,
    rollover: { whileWaiting: 409, afterDml: 409, retainsOldAssignment: true } };

  const projectLock = sql => /\bFROM\s+`?projects`?\s[\s\S]*(?:LOCK IN SHARE MODE|FOR UPDATE)/i.test(sql);
  for (const applyFirst of [true, false]) {
    const label = applyFirst ? 'apply-first' : 'assign-before-apply';
    const targetProject = (await http('pm', 'POST', '/projects', 201, { name: label })).data.id;
    const targetSprint = (await http('pm', 'POST', `/projects/${targetProject}/sprints`, 201, { name: label })).data.id;
    const targetTask = (await http('pm', 'POST', `/sprints/${targetSprint}/tasks`, 201, { title: label })).data.id;
    const [[skill]] = await db.execute('SELECT skillId FROM employee_skills WHERE employeeId=? ORDER BY skillId LIMIT 1', [devId]);
    const route = `/projects/${targetProject}`;
    const criteria = { skillId: skill.skillId, weekStart: week, requiredHours: 1 };
    const candidate = (await http('pm', 'POST', `${route}/resource-recommendations`, 200, criteria)).data.candidates.find(item => item.employeeId === devId);
    assert.ok(candidate);
    const sim = await http('pm', 'POST', `${route}/simulations`, 200, { runId: randomUUID(), scenario: {
      ...criteria, employeeId: devId, supportHours: candidate.supportHours, supportHoursExact: candidate.supportHoursExact,
      recommendationContext: candidate.recommendationContext,
    } });
    const decision = (await http('pm', 'POST', `${route}/decisions`, 201, { ...sim.data.decisionEvidence, decision: 'ACCEPT' })).data;
    const apply = (expected, tag) => http('pm', 'POST', `${route}/decisions/${decision.id}/apply`, expected, {}, headers(tag));
    const assignment = (expected, tag) => http('pm', 'PUT', `/sprints/${targetSprint}/tasks/${targetTask}/assignment`, expected,
      { assigneeEmployeeId: devId, expectedRevision: 0, eligibilityWeekStart: week }, headers(tag));
    observations.races[label] = await overlap(label, tag => applyFirst ? apply(201, tag) : assignment(409, tag),
      () => applyFirst ? assignment(200) : apply(201), projectLock);
    if (!applyFirst) await assignment(200);
    await assertState(targetTask, { assigneeEmployeeId: devId, workflowRevision: 1 });
    await apply(200);
    const [[allocations]] = await db.execute('SELECT COUNT(*) AS n FROM project_allocations WHERE decisionId=?', [decision.id]);
    assert.equal(Number(allocations.n), 1);
  }
}, taskRuntime('mariadb'));
