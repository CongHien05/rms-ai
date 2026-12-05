import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';

const signal = () => {
  let fire;
  const ready = new Promise(resolve => { fire = resolve; });
  return { ready, fire };
};

const addWeek = (week, days) => {
  const day = new Date(`${week}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
};

await withRuntime('mariadb', async ({ http, db, admin, hooks, connect, week, projectId, otherProjectId, devId, evidence }) => {
  const observations = evidence.observations;
  const hr = (method, path, status, body, headers) => http('hr', method, path, status, body, headers);
  const patch = (id, amount, expected, status, { target = week, role = 'hr', tag, headers } = {}) =>
    http(role, 'PATCH', `/employees/${id}/availability`, status, {
      weekStart: target, declaredHoursExact: amount, expectedDeclaredHoursExact: expected,
    }, { ...headers, ...(tag && { 'X-Rms009-Test': tag }) });
  const allocPath = (project, decision) => `/projects/${project}/decisions/${decision.id}/apply`;
  const apply = (project, decision, status, role = 'pm', tag) =>
    http(role, 'POST', allocPath(project, decision), status, {}, tag ? { 'X-Rms009-Test': tag } : {});
  const capacity = async id => {
    const { data } = await hr('GET', '/employees/availability', 200);
    return data.employees.find(employee => employee.id === id).capacity;
  };
  const slot = async id => (await db.execute(
    "SELECT DATE_FORMAT(availabilityWeekStart,'%Y-%m-%d') AS weekStart, availableHours AS hours FROM employees WHERE id=?", [id]))[0][0];
  const rows = async id => (await db.execute(
    'SELECT id, decisionId, projectId, skillId, hoursExact FROM project_allocations WHERE employeeId=? ORDER BY id', [id]))[0];
  const n = async (sql, args = []) => Number((await db.execute(sql, args))[0][0].n);
  const createEmployee = async label => (await hr('POST', '/employees', 201, { displayName: label })).data.id;
  const createSkill = async name => (await hr('POST', '/skills', 201, { name })).data.id;
  const link = (id, skillId, status = 201, tag) =>
    hr('POST', `/employees/${id}/skills`, status, { skillId }, tag ? { 'X-Rms009-Test': tag } : {});
  const make = async (label, amount = '1e1') => {
    const id = await createEmployee(label);
    const skillId = await createSkill(`Kỹ năng ${label}`);
    await link(id, skillId);
    if (amount !== null) await patch(id, amount, null, 200);
    return { id, skillId };
  };
  const projectRoute = (project, action) => `/projects/${project}/${action}`;
  const recommend = (skillId, requiredHours, project = projectId, role = 'pm') =>
    http(role, 'POST', projectRoute(project, 'resource-recommendations'), 200, { skillId, weekStart: week, requiredHours });
  const simulate = async (employee, requiredHours, { project = projectId, role = 'pm', candidate, expected = 200 } = {}) => {
    candidate ??= (await recommend(employee.skillId, requiredHours, project, role)).data.candidates.find(row => row.employeeId === employee.id);
    assert.ok(candidate);
    return http(role, 'POST', projectRoute(project, 'simulations'), expected, {
      runId: randomUUID(), scenario: { employeeId: employee.id, skillId: employee.skillId, weekStart: week, requiredHours,
        supportHours: candidate.supportHours, supportHoursExact: candidate.supportHoursExact,
        recommendationContext: candidate.recommendationContext },
    });
  };
  const decide = (simulation, status, decision = 'ACCEPT', project = projectId, role = 'pm') =>
    http(role, 'POST', projectRoute(project, 'decisions'), status, { ...simulation.data.decisionEvidence, decision });
  const accepted = async (employee, hours, project = projectId, role = 'pm') =>
    (await decide(await simulate(employee, hours, { project, role }), 201, 'ACCEPT', project, role)).data;

  async function overlap(tag, first, second) {
    const holding = signal(), release = signal();
    hooks.set(tag, { afterEmployeeLock: async () => { holding.fire(); await release.ready; } });
    const a = first(tag);
    // Observe MariaDB's real lock wait before releasing the transaction.
    let b;
    try {
      await Promise.race([holding.ready, a.then(() => assert.fail('First request missed the lock barrier'))]);
      b = second();
      await waitFor(async () => Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0,
        'concurrent Employee wait');
    } finally {
      release.fire();
    }
    const result = await Promise.all([a, b]);
    hooks.delete(tag);
    return result;
  }

  const accountsBefore = await n('SELECT COUNT(*) AS n FROM user_accounts');
  await hr('POST', '/employees', 400, { displayName: '   ' });
  await hr('POST', '/skills', 400, { name: 1 });
  const duplicateId = await createEmployee('Kiểm tra link đồng thời');
  const duplicateSkill = await createSkill('Kiểm tra danh mục 009');
  assert.equal(await n('SELECT COUNT(*) AS n FROM user_accounts'), accountsBefore);
  await link(duplicateId, randomUUID(), 404);
  await link(duplicateId, 'không-hợp-lệ', 400);
  const observed = signal(), allowSave = signal();
  let stopped = false;
  hooks.set('duplicate', { afterQuery: async sql => {
    if (!stopped && /SELECT.+FROM\s+`?employee_skills`?/is.test(sql)) {
      stopped = true;
      observed.fire();
      await allowSave.ready;
    }
  } });
  const late = link(duplicateId, duplicateSkill, [201,409], 'duplicate');
  try {
    await Promise.race([observed.ready, late.then(() => assert.fail('Missing duplicate barrier'))]);
    await link(duplicateId, duplicateSkill);
  } finally {
    allowSave.fire();
  }
  const lateResult = await late;
  assert.equal(await n('SELECT COUNT(*) n FROM employee_skills WHERE employeeId=? AND skillId=?', [duplicateId, duplicateSkill]), 1);
  assert.equal(lateResult.status, 409, 'Parallel link must report the composite key conflict.');
  await link(duplicateId, duplicateSkill, 409);
  hooks.delete('duplicate');
  observations.maintenance = { createdEmployee: 201, createdSkill: 201, duplicate: [201, 409], links: 1, accountsUnchanged: true };

  const boundary = await make('Validation', null);
  assert.equal((await capacity(boundary.id)).status, 'MISSING');
  assert.equal((await patch(boundary.id, '0', null, 200)).data.capacity.status, 'EXHAUSTED');
  await patch(boundary.id, '1e-2', '0', 200);
  await patch(boundary.id, '168e0', '1e-2', 200);
  assert.deepEqual(await slot(boundary.id), { weekStart: week, hours: 168 });
  for (const bad of [null, -1, 'NaN', 'Infinity', '-1e0', '169e0', '1e-3', '0.1']) await patch(boundary.id, bad, '168e0', 400);
  for (const bad of ['2026-02-30', addWeek(week, 1)]) await patch(boundary.id, '1e0', '168e0', 400, { target: bad });
  assert.equal((await patch(boundary.id, '1e0', null, 409, { target: addWeek(week, 7) })).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  observations.hours = { missing: true, zero: true, max: 168, invalidRejected: true };

  const hrFirst = await make('HR trước PM');
  const hrFirstAccept = await accepted(hrFirst, 6);
  const hrFirstResult = await overlap('hr-first', tag => patch(hrFirst.id, '5e0', '1e1', 200, { tag }),
    () => apply(projectId, hrFirstAccept, 409));
  assert.equal(hrFirstResult[1].data.code, 'INSUFFICIENT_AVAILABILITY');
  assert.equal((await rows(hrFirst.id)).length, 0);
  assert.equal(await n("SELECT COUNT(*) n FROM application_results WHERE decisionId=? AND outcome='FAILED'", [hrFirstAccept.id]), 1);

  const pmFirst = await make('PM trước HR');
  const pmFirstAccept = await accepted(pmFirst, 6);
  const pmFirstResult = await overlap('pm-first', tag => apply(projectId, pmFirstAccept, 201, 'pm', tag),
    () => patch(pmFirst.id, '5e0', '1e1', 409));
  assert.equal(pmFirstResult[1].data.code, 'AVAILABILITY_BELOW_ALLOCATED');
  assert.equal(pmFirstResult[1].data.allocatedHoursExact, '6e0');
  assert.equal((await patch(pmFirst.id, '6e0', '1e1', 200)).data.capacity.remainingHoursExact, '0');
  const replay = await apply(projectId, pmFirstAccept, 200);
  assert.equal(replay.data.id, pmFirstResult[0].data.id);
  assert.equal((await rows(pmFirst.id)).length, 1);
  assert.equal(await n("SELECT COUNT(*) n FROM application_results WHERE decisionId=? AND outcome='APPLIED'", [pmFirstAccept.id]), 1);

  const twoPm = await make('Hai PM');
  const firstDecision = await accepted(twoPm, 6);
  const secondDecision = await accepted(twoPm, 6, otherProjectId, 'pm-other');
  await overlap('two-pm', tag => apply(projectId, firstDecision, 201, 'pm', tag),
    () => apply(otherProjectId, secondDecision, 409, 'pm-other'));
  assert.equal((await rows(twoPm.id)).length, 1);

  const twoHr = await make('Hai HR');
  const hrRace = await overlap('two-hr', tag => patch(twoHr.id, '8e0', '1e1', 200, { tag }),
    () => patch(twoHr.id, '7e0', '1e1', 409, { role: 'hr-other' }));
  assert.equal(hrRace[1].data.code, 'AVAILABILITY_STALE');
  assert.equal((await slot(twoHr.id)).hours, 8);
  observations.races = { lockWaitObserved: 4, hrFirst: [200, 'INSUFFICIENT_AVAILABILITY'],
    pmFirst: [201, 'AVAILABILITY_BELOW_ALLOCATED'], twoPm: [201, 409], twoHr: [200, 'AVAILABILITY_STALE'], replay: 200 };

  const exact = await make('Quỹ legacy', '1e0');
  await apply(projectId, await accepted(exact, 0.1), 201);
  await apply(otherProjectId, await accepted(exact, 0.201, otherProjectId, 'pm-other'), 201, 'pm-other');
  assert.equal((await patch(exact.id, '3e-1', '1e0', 409)).data.allocatedHoursExact, '301e-3');
  const saved = await patch(exact.id, '31e-2', '1e0', 200);
  assert.equal(saved.data.capacity.remainingHoursExact, '9e-3');
  await db.execute('UPDATE employees SET availableHours=NULL WHERE id=?', [exact.id]);
  assert.equal((await capacity(exact.id)).status, 'MISSING');
  await patch(exact.id, '31e-2', null, 200);
  const historic = await rows(exact.id);
  hooks.set('rollover', { week: () => addWeek(week, 7) });
  await patch(exact.id, '1e0', null, 200, { target: addWeek(week, 7), tag: 'rollover' });
  assert.deepEqual(await rows(exact.id), historic);
  assert.equal((await capacity(exact.id)).allocatedHoursExact, '301e-3');
  assert.equal((await capacity(exact.id)).declaredHoursExact, null);
  assert.equal((await patch(exact.id, '1e0', null, 409)).data.code, 'AVAILABILITY_FUTURE_SLOT');
  const legacy = await make('Slot thiếu dữ liệu', null);
  await db.execute('UPDATE employees SET availabilityWeekStart=? WHERE id=?', [addWeek(week, -7), legacy.id]);
  assert.equal((await patch(legacy.id, '1e0', null, 409)).data.code, 'AVAILABILITY_LEGACY_CONFLICT');
  observations.exact = { allocated: '301e-3', remaining: '9e-3', priorAllocationsPreserved: true, futureSlotRejected: true };

  const rollback = await make('Rollback');
  hooks.set('after-update', { afterQuery(sql) {
    if (/^UPDATE\s+`?employees`?/i.test(sql)) throw new Error('Test failure after UPDATE.');
  } });
  assert.equal((await patch(rollback.id, '7e0', '1e1', 503, { tag: 'after-update' })).data.code, 'AVAILABILITY_RETRYABLE');
  assert.equal((await slot(rollback.id)).hours, 10);
  hooks.set('lost-commit', { async commit(commit) { await commit(); throw new Error('Test lost commit acknowledgement.'); } });
  assert.equal((await patch(rollback.id, '7e0', '1e1', 503, { tag: 'lost-commit' })).data.code, 'AVAILABILITY_UNCONFIRMED');
  const independent = await connect();
  try {
    assert.equal((await independent.execute('SELECT availableHours AS hours FROM employees WHERE id=?', [rollback.id]))[0][0].hours, 7);
    await independent.beginTransaction();
    await independent.execute('SELECT id FROM employees WHERE id=? FOR UPDATE', [rollback.id]);
    hooks.set('timeout', { lockTimeout: true });
    assert.equal((await patch(rollback.id, '6e0', '7e0', 503, { tag: 'timeout' })).data.code, 'AVAILABILITY_RETRYABLE');
    const waiting = signal();
    let now = week;
    hooks.set('wait-week', { week: () => now, beforeEmployeeLock: waiting.fire });
    const waitingRequest = patch(rollback.id, '6e0', '7e0', 409, { tag: 'wait-week' });
    await Promise.race([waiting.ready, waitingRequest.then(() => assert.fail('Missing week lock barrier'))]);
    await waitFor(async () => Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0,
      'week-boundary Employee wait');
    now = addWeek(week, 7);
    await independent.commit();
    assert.equal((await waitingRequest).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  } finally {
    await independent.end();
  }
  assert.equal((await slot(rollback.id)).hours, 7);
  let checks = 0;
  hooks.set('final-week', { week: () => ++checks < 3 ? week : addWeek(week, 7) });
  assert.equal((await patch(rollback.id, '6e0', '7e0', 409, { tag: 'final-week' })).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  assert.equal((await slot(rollback.id)).hours, 7);
  let logicalWeek = week;
  hooks.set('commit-week', { week: () => logicalWeek, commit(commit) { logicalWeek = addWeek(week, 7); return commit(); } });
  assert.equal((await patch(rollback.id, '6e0', '7e0', 200, { tag: 'commit-week' })).data.capacity.weekStart, week);
  assert.deepEqual(await slot(rollback.id), { weekStart: week, hours: 6 });
  observations.recovery = { rollbackAfterUpdate: true, confirmedLockTimeout: true, commitUnconfirmedReconciled: true,
    waitingWeekMismatch: true, beforeCommitWeekMismatch: true, confirmedOldWeekCommit: true };

  const fresh = { id: devId, skillId: await createSkill('DEV 009 – quỹ mới') };
  const before = await recommend(fresh.skillId, 4);
  assert.equal(before.data.candidates.length, 0);
  await link(devId, fresh.skillId);
  const old = await capacity(devId);
  await patch(devId, '1e1', old.declaredHoursExact, 200);
  const rec = await recommend(fresh.skillId, 4);
  assert.equal(rec.data.candidates[0].availableHoursExact, '1e1');
  const opt = await http('pm', 'POST', projectRoute(projectId, 'resource-optimizations'), 200,
    { weekStart: week, demands: [{ skillId: fresh.skillId, requestedHoursExact: '4e0' }] });
  assert.equal(opt.data.skills[0].suggestions[0].employeeId, devId);
  const simulation = await simulate(fresh, 4);
  await patch(devId, '9e0', '1e1', 200);
  assert.equal((await decide(simulation, 409)).data.code, 'STALE_SIMULATION');
  const staleDecision = await accepted(fresh, 4);
  await patch(devId, '8e0', '9e0', 200);
  assert.equal((await apply(projectId, staleDecision, 409)).data.code, 'STALE_ALLOCATION');
  const priorCandidate = (await recommend(fresh.skillId, 8)).data.candidates[0];
  await patch(devId, '7e0', '8e0', 200);
  assert.equal((await simulate(fresh, 8, { candidate: priorCandidate, expected: 400 })).data.code, 'INVALID_SCENARIO');
  const empty = () => http('dev', 'GET', '/auth/me/allocations', 200);
  assert.equal((await empty()).data.items.length, 0);
  const reject = await decide(await simulate(fresh, 2), 201, 'REJECT');
  await apply(projectId, reject.data, 409);
  assert.equal((await empty()).data.items.length, 0);
  const accept = await accepted(fresh, 2);
  assert.equal((await empty()).data.items.length, 0);
  await apply(projectId, accept, 201);
  const own = await empty();
  assert.equal(own.cache, 'no-store');
  assert.deepEqual(Object.keys(own.data.items[0]).sort(), ['hoursExact','projectName','skillName','weekStart']);
  assert.equal(own.data.items[0].hoursExact, '2e0');
  assert.equal(own.data.capacity.remainingHoursExact, '5e0');
  assert.equal((await http('dev-other', 'GET', '/auth/me/allocations', 200)).data.items.length, 0);
  assert.equal((await http('dev', 'GET', '/auth/me/allocations?limit=1&offset=1', 200)).data.items.length, 0);
  for (const role of ['hr','pm']) await http(role, 'GET', '/auth/me/allocations', 403);
  await http('anonymous', 'GET', '/auth/me/allocations', 401);
  await http('dev', 'GET', `/auth/me/allocations?employeeId=${exact.id}`, 400);
  await http('dev', 'GET', `/projects/${projectId}`, 403);
  await http('dev', 'GET', '/employees/availability', 403);
  await http('pm-other', 'GET', `/projects/${projectId}`, [403,404]);
  await patch(devId, '0', '7e0', 403, { role: 'dev' });
  await patch(devId, '0', '7e0', 403, { headers: { Origin: 'http://127.0.0.1:1' } });
  await apply(projectId, accept, 403, 'hr');
  assert.equal((await http('dev', 'GET', '/auth/me/employee', 200)).data.workContext.status, 'unavailable');
  hooks.set('dev-rollover', { week: () => addWeek(week, 7) });
  await patch(devId, '4e0', null, 200, { target: addWeek(week, 7), tag: 'dev-rollover' });
  const older = await http('dev', 'GET', `/auth/me/allocations?weekStart=${week}`, 200);
  assert.equal(older.data.items.length, 1);
  assert.equal(older.data.capacity.allocatedHoursExact, '2e0');
  assert.equal(older.data.capacity.declaredHoursExact, null);
  assert.equal(older.data.capacity.remainingHoursExact, null);
  observations.downstream = { recommendationUpdated: true, optimizationUpdated: true, staleSimulation: 409, staleApply: 409, replayVerified: true };
  observations.dev = { beforeApply: 0, afterApply: 1, otherDev: 0, allocated: '2e0', remaining: '5e0',
    identityParameterRejected: true, historicAllocationAfterRollover: true };
});
