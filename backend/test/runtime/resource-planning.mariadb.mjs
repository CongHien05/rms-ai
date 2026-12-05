import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { TasksService } from '../../dist/tasks/tasks.service.js';
import { waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset, fingerprint } from './task-workflow-runtime.mjs';

await withRuntime('mariadb', async ({ http, db, admin, hooks, connect, week, projectId, otherProjectId, devId, evidence, app }) => {
  const next = dateOffset(week, 7), last = dateOffset(week, 21), beyond = dateOffset(week, 28), past = dateOffset(week, -7);
  const hdr = tag => tag ? { 'X-Rms009-Test': tag } : {};
  const patch = async (id, target, amount, exact, revision, status, { role = 'hr', tag } = {}) =>
    http(role, 'PATCH', `/employees/${id}/availability`, status, {
      weekStart: target, declaredHoursExact: amount, expectedDeclaredHoursExact: exact, expectedRevision: revision,
    }, hdr(tag));
  const roster = async target => (await http('hr', 'GET', `/employees/availability?weekStart=${target}`, 200)).data;
  const entry = async (id, target) => (await roster(target)).employees.find(row => row.id === id);
  const counts = async id => (await db.execute(`SELECT DATE_FORMAT(weekStart,'%Y-%m-%d') AS weekStart,
    declaredHoursExact, revision, DATE_FORMAT(updatedAt,'%Y-%m-%dT%H:%i:%s.%f') AS updatedAt
    FROM employee_availability WHERE employeeId=? ORDER BY weekStart`, [id]))[0];
  const total = async id => (await db.execute(`SELECT DATE_FORMAT(weekStart,'%Y-%m-%d') AS weekStart,hoursExact
    FROM project_allocations WHERE employeeId=? ORDER BY weekStart,id`, [id]))[0];
  const insert = (id, target, amount) =>
    db.execute('INSERT INTO employee_availability(employeeId,weekStart,declaredHoursExact) VALUES(?,?,?)', [id, target, amount]);
  const path = (project, segment) => `/projects/${project}/${segment}`;
  const applyPath = (project, decision) => path(project, `decisions/${decision.id}/apply`);
  const apply = (project, decision, status, role = 'pm', tag) =>
    http(role, 'POST', applyPath(project, decision), status, {}, hdr(tag));
  async function make(label, amount = '1e1') {
    const { data: { id } } = await http('hr', 'POST', '/employees', 201, { displayName: label });
    const { data: { id: skillId } } = await http('hr', 'POST', '/skills', 201, { name: label });
    await http('hr', 'POST', `/employees/${id}/skills`, 201, { skillId });
    if (amount !== null) await patch(id, week, amount, null, null, 200);
    return { id, skillId };
  }
  const rec = async (employee, target, requiredHours, project = projectId, role = 'pm') =>
    (await http(role, 'POST', path(project, 'resource-recommendations'), 200, {
      skillId: employee.skillId, weekStart: target, requiredHours,
    })).data.candidates.find(row => row.employeeId === employee.id);
  async function simulation(employee, target, hours, project = projectId, role = 'pm', proofWeek = target, status = 200) {
    const proposal = await rec(employee, proofWeek, hours, project, role);
    assert.ok(proposal);
    return (await http(role, 'POST', path(project, 'simulations'), status, { runId: randomUUID(), scenario: {
      employeeId: employee.id, skillId: employee.skillId, weekStart: target, requiredHours: hours,
      supportHours: proposal.supportHours, supportHoursExact: proposal.supportHoursExact,
      recommendationContext: proposal.recommendationContext,
    } })).data;
  }
  const decide = async (simulation, status, project = projectId, role = 'pm', decision = 'ACCEPT') =>
    (await http(role, 'POST', path(project, 'decisions'), status, { ...simulation.decisionEvidence, decision })).data;
  const accept = async (employee, target, hours, project = projectId, role = 'pm') =>
    decide(await simulation(employee, target, hours, project, role), 201, project, role);

  let observedWaits = 0;
  const waiting = async () => waitFor(async () =>
    Number((await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n) > 0, 'MariaDB lock wait');
  async function overlap(tag, first, second) {
    const hold = Promise.withResolvers(), release = Promise.withResolvers();
    hooks.set(tag, { afterEmployeeLock: async () => { hold.resolve(); await release.promise; } });
    const one = first(tag);
    let two;
    try {
      await Promise.race([hold.promise, one.then(() => assert.fail('Missing Employee row lock'))]);
      two = second();
      await waiting();
      observedWaits++;
    } finally {
      release.resolve();
    }
    try { return await Promise.all([one, two]); } finally { hooks.delete(tag); }
  }

  const basic = await make('RMS012 validation', null);
  assert.equal((await entry(basic.id, week)).capacity.status, 'MISSING');
  assert.equal((await patch(basic.id, week, '0', null, null, 200)).data.capacity.status, 'EXHAUSTED');
  assert.equal((await patch(basic.id, last, '168e0', null, null, 200)).data.revision, 1);
  await insert(basic.id, past, '301e-3');
  await insert(basic.id, beyond, '200125e-3');
  for (const [target, exact] of [[past, '301e-3'], [beyond, '200125e-3']]) {
    assert.equal((await roster(target)).editable, false);
    assert.equal((await entry(basic.id, target)).capacity.declaredHoursExact, exact);
    assert.equal((await patch(basic.id, target, '1e0', exact, 1, 409)).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  }
  const snapshotBefore = await counts(basic.id);
  for (const amount of [null, 1, '1e-3', '-1e0', '169e0', '1e0\n']) await patch(basic.id, week, amount, '0', 1, 400);
  for (const target of ['2026-02-30', dateOffset(week, 1)]) await patch(basic.id, target, '1e0', '0', 1, 400);
  for (const role of ['pm', 'dev']) {
    await patch(basic.id, week, '1e0', '0', 1, 403, { role });
    await http(role, 'GET', '/employees/availability/summary', 403);
  }
  assert.equal((await patch(basic.id, week, '1e0', '0', undefined, 428)).data.code, 'AVAILABILITY_REVISION_REQUIRED');
  assert.deepEqual(await counts(basic.id), snapshotBefore);
  assert.equal((await entry(basic.id, next)).availability.weekStart, week);
  assert.equal((await entry(basic.id, dateOffset(past, -7))).availability.weekStart, past);
  await http('hr', 'GET', `/employees/availability?weekStart=${week}&weekStart=${week}`, 400);
  await http('hr', 'GET', `/employees/availability/summary?fromWeekStart=${next}`, 400);
  assert.deepEqual((await http('hr', 'GET', `/employees/availability/summary?fromWeekStart=${past}`, 200)).data.weeks.map(row => row.weekStart),
    [past, week, next, dateOffset(week, 14)]);

  const race = await make('RMS012 concurrent HR', null);
  const twoCreate = await overlap('two-create', tag => patch(race.id, week, '8e0', null, null, 200, { tag }),
    () => patch(race.id, week, '7e0', null, null, 409, { role: 'hr-other' }));
  assert.equal(twoCreate[1].data.code, 'AVAILABILITY_STALE');
  assert.equal(twoCreate[1].data.revision, 1);
  const twoUpdate = await overlap('two-update', tag => patch(race.id, week, '9e0', '8e0', 1, 200, { tag }),
    () => patch(race.id, week, '7e0', '8e0', 1, 409, { role: 'hr-other' }));
  assert.equal(twoUpdate[1].data.revision, 2);
  const separate = await overlap('separate-weeks', tag => patch(race.id, week, '8e0', '9e0', 2, 200, { tag }),
    () => patch(race.id, next, '6e0', null, null, 200, { role: 'hr-other' }));
  assert.deepEqual(separate.map(x => x.data.revision), [3, 1]);
  const sameValue = await counts(race.id);
  assert.equal((await patch(race.id, week, '8e0', '8e0', 1, 409)).data.code, 'AVAILABILITY_STALE');
  assert.equal((await patch(race.id, week, '8e0', '8e0', 3, 200)).data.revision, 3);
  assert.deepEqual(await counts(race.id), sameValue);
  await db.execute('UPDATE employee_availability SET revision=4294967295 WHERE employeeId=? AND weekStart=?', [race.id, next]);
  assert.equal((await patch(race.id, next, '8e0', '6e0', 4294967295, 409)).data.code, 'AVAILABILITY_REVISION_EXHAUSTED');

  for (const hrFirst of [true, false]) {
    const test = await make(`RMS012 create ${hrFirst}`);
    const decision = await accept(test, week, 6);
    // Model a valid, previously accepted decision while the declaration is absent in the disposable fixture.
    await db.execute('DELETE FROM employee_availability WHERE employeeId=? AND weekStart=?', [test.id, week]);
    const writer = tag => patch(test.id, week, '1e1', null, null, 200, { tag });
    const applier = tag => apply(projectId, decision, hrFirst ? 201 : 409, 'pm', tag);
    const both = hrFirst ? await overlap('create-hr-first', writer, applier) : await overlap('create-apply-first', applier, writer);
    if (!hrFirst) assert.equal(both[0].data.code, 'AVAILABILITY_MISSING');
    assert.deepEqual(await total(test.id), hrFirst ? [{ weekStart: week, hoursExact: '6e0' }] : []);
    assert.equal((await entry(test.id, week)).capacity.declaredHoursExact, '1e1');
  }
  for (const hrFirst of [true, false]) {
    const test = await make(`RMS012 reduce ${hrFirst}`);
    const decision = await accept(test, week, 6);
    const writer = tag => patch(test.id, week, '5e0', '1e1', 1, hrFirst ? 200 : 409, { tag });
    const applier = tag => apply(projectId, decision, hrFirst ? 409 : 201, 'pm', tag);
    const both = hrFirst ? await overlap('reduce-hr-first', writer, applier) : await overlap('reduce-apply-first', applier, writer);
    assert.equal(both[1].data.code, hrFirst ? 'INSUFFICIENT_AVAILABILITY' : 'AVAILABILITY_BELOW_ALLOCATED');
    assert.equal((await total(test.id)).length, hrFirst ? 0 : 1);
  }
  for (const secondWeek of [week, next]) {
    const test = await make(`RMS012 PM ${secondWeek}`);
    await patch(test.id, next, '1e1', null, null, 200);
    const a = await accept(test, week, 6);
    const b = await accept(test, secondWeek, 6, otherProjectId, 'pm-other');
    const results = await overlap('two-pm', tag => apply(projectId, a, 201, 'pm', tag),
      () => apply(otherProjectId, b, secondWeek === week ? 409 : 201, 'pm-other'));
    assert.equal((await apply(projectId, a, 200)).data.id, results[0].data.id);
    assert.deepEqual(await total(test.id), secondWeek === week ? [{ weekStart: week, hoursExact: '6e0' }]
      : [{ weekStart: week, hoursExact: '6e0' }, { weekStart: next, hoursExact: '6e0' }]);
    assert.equal((await entry(test.id, next)).capacity.remainingHoursExact, secondWeek === week ? '1e1' : '4e0');
  }
  const reversed = await make('RMS012 PM reversed same week');
  const decisionOne = await accept(reversed, week, 6);
  const decisionTwo = await accept(reversed, week, 6, otherProjectId, 'pm-other');
  const [won, lost] = await overlap('reversed-pm-race', tag => apply(otherProjectId, decisionTwo, 201, 'pm-other', tag),
    () => apply(projectId, decisionOne, 409));
  assert.equal(lost.data.code, 'INSUFFICIENT_AVAILABILITY');
  assert.equal((await apply(otherProjectId, decisionTwo, 200, 'pm-other')).data.id, won.data.id);
  assert.deepEqual(await total(reversed.id), [{ weekStart: week, hoursExact: '6e0' }]);

  const floor = await make('RMS012 exact floor', null);
  const allocationA = await allocationFixture(db, projectId, floor.id, week);
  const allocationB = await allocationFixture(db, otherProjectId, floor.id, week);
  const otherSkill = await make('RMS012 distinct historical skill');
  await db.execute('UPDATE project_allocations SET hoursExact=? WHERE decisionId=?', ['1e-1', allocationA]);
  await db.execute('UPDATE project_allocations SET hoursExact=?,skillId=? WHERE decisionId=?', ['2e-1', otherSkill.skillId, allocationB]);
  assert.deepEqual((await entry(floor.id, week)).capacity, {
    weekStart: week, declaredHoursExact: null, allocatedHoursExact: '3e-1', remainingHoursExact: null, status: 'MISSING',
  });
  assert.equal((await patch(floor.id, week, '29e-2', null, null, 409)).data.allocatedHoursExact, '3e-1');
  assert.equal((await patch(floor.id, week, '3e-1', null, null, 200)).data.capacity.remainingHoursExact, '0');
  await insert(floor.id, past, '0');
  await allocationFixture(db, otherProjectId, floor.id, past);
  assert.equal((await entry(floor.id, past)).capacity.remainingHoursExact, '-301e-3');
  assert.equal((await entry(floor.id, past)).capacity.status, 'OVER_ALLOCATED');

  const errors = await make('RMS012 fault recovery');
  const writeSQL = /^UPDATE\s+`?employee_availability`?/i;
  hooks.set('rollback', { afterQuery(sql) { if (writeSQL.test(sql)) throw new Error('Test failure after declaration DML'); } });
  assert.equal((await patch(errors.id, week, '9e0', '1e1', 1, 503, { tag: 'rollback' })).data.code, 'AVAILABILITY_RETRYABLE');
  assert.equal((await counts(errors.id))[0].revision, 1);
  hooks.set('unknown', { async commit(commit) { await commit(); throw new Error('Test lost commit acknowledgement'); } });
  assert.equal((await patch(errors.id, week, '9e0', '1e1', 1, 503, { tag: 'unknown' })).data.code, 'AVAILABILITY_UNCONFIRMED');
  assert.equal((await entry(errors.id, week)).revision, 2);
  const locker = await connect();
  try {
    await locker.beginTransaction();
    await locker.execute('SELECT id FROM employees WHERE id=? FOR UPDATE', [errors.id]);
    hooks.set('timeout', { lockTimeout: true });
    assert.equal((await patch(errors.id, week, '8e0', '9e0', 2, 503, { tag: 'timeout' })).data.code, 'AVAILABILITY_RETRYABLE');
    let clock = week;
    const arrived = Promise.withResolvers();
    hooks.set('lock-rollover', { week: () => clock, beforeEmployeeLock: arrived.resolve });
    const blocked = patch(errors.id, week, '8e0', '9e0', 2, 409, { tag: 'lock-rollover' });
    await Promise.race([arrived.promise, blocked.then(() => assert.fail('Missing rollover barrier'))]);
    await waiting();
    clock = next;
    await locker.commit();
    assert.equal((await blocked).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  } finally { await locker.rollback(); await locker.end(); }
  let clock = week;
  hooks.set('after-dml-rollover', { week: () => clock, afterQuery(sql) { if (writeSQL.test(sql)) clock = next; } });
  assert.equal((await patch(errors.id, week, '8e0', '9e0', 2, 409, { tag: 'after-dml-rollover' })).data.code, 'AVAILABILITY_WEEK_MISMATCH');
  assert.equal((await counts(errors.id))[0].revision, 2);
  clock = week;
  hooks.set('future-rollover', { week: () => clock, beforeEmployeeLock() { clock = next; } });
  assert.equal((await patch(errors.id, next, '8e0', null, null, 200, { tag: 'future-rollover' })).data.capacity.weekStart, next);

  const deadlock = await connect();
  const holdsEmployee = Promise.withResolvers(), requestSkill = Promise.withResolvers();
  let deadlockErrno;
  try {
    await deadlock.beginTransaction();
    await deadlock.execute('UPDATE skills SET name=CONCAT(name, ?) WHERE id IN (?, ?, ?)', [' temp', errors.skillId, floor.skillId, otherSkill.skillId]);
    hooks.set('deadlock', { async afterEmployeeLock(query) {
      holdsEmployee.resolve();
      await requestSkill.promise;
      try { await query('SELECT id FROM skills WHERE id=? FOR UPDATE', [errors.skillId]); }
      catch (error) { deadlockErrno = error.errno; throw error; }
    } });
    const transaction = patch(errors.id, week, '7e0', '9e0', 2, 503, { tag: 'deadlock' });
    await Promise.race([holdsEmployee.promise, transaction.then(() => assert.fail('Missing deadlock barrier'))]);
    const reverse = deadlock.execute('SELECT id FROM employees WHERE id=? FOR UPDATE', [errors.id]);
    await waiting();
    requestSkill.resolve();
    assert.equal((await transaction).data.code, 'AVAILABILITY_RETRYABLE');
    await reverse;
    assert.equal(deadlockErrno, 1213);
  } finally { requestSkill.resolve(); await deadlock.rollback(); await deadlock.end(); }
  assert.equal((await entry(errors.id, week)).revision, 2);

  const exact = await make('RMS012 workflow weeks', '12e0');
  await patch(exact.id, next, '2e1', null, null, 200);
  for (const [target, amount] of [[week, '12e0'], [next, '2e1']]) {
    assert.equal((await rec(exact, target, 2)).availableHoursExact, amount);
    const optimization = await http('pm', 'POST', path(projectId, 'resource-optimizations'), 200, {
      weekStart: target, demands: [{ skillId: exact.skillId, requestedHoursExact: '2e0' }],
    });
    assert.equal(optimization.data.weekStart, target);
    assert.equal(optimization.data.skills[0].suggestions[0].availableHoursExact, amount);
  }
  const protectedTables = ['employee_availability', 'project_allocations'];
  const before = await fingerprint(db, protectedTables);
  await simulation(exact, next, 2, projectId, 'pm', week, 400);
  await decide(await simulation(exact, next, 2), 201, projectId, 'pm', 'REJECT');
  const cross = await simulation(exact, next, 2);
  assert.deepEqual(await fingerprint(db, protectedTables), before);
  await patch(exact.id, week, '11e0', '12e0', 1, 200);
  const record = await decide(cross, 201);
  assert.deepEqual(await total(exact.id), []);
  const receipt = (await apply(projectId, record, 201)).data;
  assert.equal(receipt.weekStart, next);
  assert.equal((await entry(exact.id, week)).capacity.remainingHoursExact, '11e0');
  assert.equal((await entry(exact.id, next)).capacity.remainingHoursExact, '18e0');
  assert.equal((await http('pm', 'GET', applyPath(projectId, record), 200)).data.id, receipt.id);
  const stale = await simulation(exact, next, 2);
  await patch(exact.id, next, '21e0', '2e1', 1, 200);
  assert.equal((await decide(stale, 409)).code, 'STALE_SIMULATION');
  const failure = await accept(exact, next, 2);
  hooks.set('apply-rollback', { afterQuery(sql) { if (/^INSERT INTO `?project_allocations/i.test(sql)) throw new Error('Test apply DML rollback'); } });
  assert.equal((await apply(projectId, failure, 503, 'pm', 'apply-rollback')).data.code, 'APPLICATION_RETRYABLE');
  assert.equal((await total(exact.id)).length, 1);
  hooks.set('apply-unknown', { async commit(commit) { await commit(); throw new Error('Test lost apply ACK'); } });
  assert.equal((await apply(projectId, failure, 503, 'pm', 'apply-unknown')).data.code, 'APPLICATION_UNCONFIRMED');
  const reconcile = (await apply(projectId, failure, 200)).data;
  assert.equal(reconcile.weekStart, next);
  assert.equal((await total(exact.id)).length, 2);
  await insert(exact.id, beyond, '9e0');
  assert.equal((await apply(projectId, await accept(exact, beyond, 1), 201)).data.weekStart, beyond);

  const rollover = await make('RMS012 apply rollover');
  await patch(rollover.id, next, '8e0', null, null, 200);
  const oldDecision = await accept(rollover, week, 2);
  const alreadyApplied = await accept(rollover, week, 1);
  const originalReceipt = (await apply(projectId, alreadyApplied, 201)).data;
  const nextDecision = await accept(rollover, next, 2);
  const boundaryAt = Date.parse(next + 'T00:00:00+07:00');
  let applyClock = boundaryAt - 1;
  const boundaryLock = await connect();
  try {
    await boundaryLock.beginTransaction();
    await boundaryLock.execute('SELECT id FROM employees WHERE id=? FOR UPDATE', [rollover.id]);
    hooks.set('apply-timeout', { lockTimeout: true });
    assert.equal((await apply(projectId, nextDecision, 503, 'pm', 'apply-timeout')).data.code, 'APPLICATION_RETRYABLE');
    hooks.set('apply-rollover', { now: () => applyClock });
    const request = apply(projectId, oldDecision, 409, 'pm', 'apply-rollover');
    await waiting();
    applyClock = boundaryAt;
    await boundaryLock.commit();
    assert.equal((await request).data.code, 'STALE_ALLOCATION');
  } finally { await boundaryLock.rollback(); await boundaryLock.end(); }
  assert.deepEqual((await apply(projectId, alreadyApplied, 200, 'pm', 'apply-rollover')).data, originalReceipt);
  const appliedAtBoundary = (await apply(projectId, nextDecision, 201, 'pm', 'apply-rollover')).data;
  assert.equal(appliedAtBoundary.weekStart, next);
  assert.equal(appliedAtBoundary.appliedAt, new Date(boundaryAt).toISOString());
  assert.deepEqual(await total(rollover.id), [{ weekStart: week, hoursExact: '1e0' }, { weekStart: next, hoursExact: '2e0' }]);
  const recordedHistory = await http('pm', 'GET', path(projectId, 'allocation-results'), 200);
  assert.equal(recordedHistory.data.items.find(row => row.decisionId === nextDecision.id).allocation.weekStart, next);
  const sentAtBoundary = await make('RMS012 apply with date change after DML');
  const sentDecision = await accept(sentAtBoundary, week, 2);
  applyClock = boundaryAt - 1;
  hooks.set('apply-boundary-after-dml', { now: () => applyClock,
    afterQuery(sql) { if (/^INSERT INTO `?project_allocations/i.test(sql)) applyClock = boundaryAt; } });
  const sent = (await apply(projectId, sentDecision, 201, 'pm', 'apply-boundary-after-dml')).data;
  assert.equal(applyClock, boundaryAt);
  assert.equal(sent.weekStart, week);
  assert.equal(sent.appliedAt, new Date(boundaryAt - 1).toISOString());

  const [[{ skillId: devSkill }]] = await db.execute('SELECT skillId FROM employee_skills WHERE employeeId=? ORDER BY skillId LIMIT 1', [devId]);
  const { data: { id: sprintId } } = await http('pm', 'POST', path(projectId, 'sprints'), 201, { name: 'RMS012 Task rollover' });
  const tasksPath = `/sprints/${sprintId}/tasks`;
  const taskId = (await http('pm', 'POST', tasksPath, 201, { title: 'Task eligible after week change' })).data.id;
  const candidatesPath = `${tasksPath}/${taskId}/assignment-candidates`;
  const assignmentPath = `${tasksPath}/${taskId}/assignment`;
  await patch(devId, next, '7e0', null, null, 200);
  await apply(projectId, await accept({ id: devId, skillId: devSkill }, next, 1), 201);
  assert.deepEqual((await http('pm', 'GET', candidatesPath, 200)).data.items, []);
  assert.equal((await http('pm', 'PUT', assignmentPath, 409,
    { assigneeEmployeeId: devId, expectedRevision: 0, eligibilityWeekStart: week })).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  const tasksService = app.get(TasksService);
  const realWeek = tasksService.currentWeekStart.bind(tasksService);
  try {
    tasksService.currentWeekStart = () => next;
    assert.equal((await http('pm', 'GET', candidatesPath, 200)).data.items[0].employeeId, devId);
    await http('pm-other', 'GET', candidatesPath, 403);
    await http('pm', 'PUT', assignmentPath, 200,
      { assigneeEmployeeId: devId, expectedRevision: 0, eligibilityWeekStart: next });
    tasksService.currentWeekStart = () => dateOffset(next, 7);
    const postRollover = (await http('pm', 'GET', tasksPath, 200)).data[0];
    assert.equal(postRollover.assignee.employeeId, devId);
    assert.equal(postRollover.workflowRevision, 1);
    await http('dev-other', 'PATCH', `/auth/me/tasks/${taskId}/status`, 404, { status: 'IN_PROGRESS', expectedRevision: 1 });
    await http('dev', 'PATCH', `/auth/me/tasks/${taskId}/status`, 200, { status: 'IN_PROGRESS', expectedRevision: 1 });
    await http('dev', 'PATCH', `/auth/me/tasks/${taskId}/status`, 409, { status: 'DONE', expectedRevision: 1 });
  } finally { tasksService.currentWeekStart = realWeek; }

  // Compare the HR aggregate with the exact roster on the shared snapshot.
  const aggregate = (await http('hr', 'GET', '/employees/availability/summary', 200)).data;
  assert.deepEqual(aggregate.weeks.map(row => row.weekStart), [week, next, dateOffset(week, 14), last]);
  for (const stats of aggregate.weeks) {
    const { employees } = await roster(stats.weekStart);
    assert.equal(stats.employeeCount, employees.length);
    for (const status of ['AVAILABLE','EXHAUSTED','MISSING','OVER_ALLOCATED']) {
      assert.equal(stats.countsByStatus[status], employees.filter(row => row.capacity.status === status).length);
    }
  }
  // The aggregate oracle uses the raw fixed-point fixture independently of the capacity reader.
  const max = '17976931348623157e292';
  const over = await make('RMS012 aggregate legacy numeric limits A', null);
  const large = await make('RMS012 aggregate legacy numeric limits B', null);
  const undeclared = await make('RMS012 aggregate allocation without declaration', null);
  const oracleWeek = dateOffset(week, -70);
  await insert(over.id, oracleWeek, '1e0');
  await insert(large.id, oracleWeek, max);
  await insert(basic.id, oracleWeek, max);
  const overflowAllocation = await allocationFixture(db, projectId, over.id, oracleWeek);
  await db.execute('UPDATE project_allocations SET hoursExact=? WHERE decisionId=?', ['2e0', overflowAllocation]);
  await allocationFixture(db, projectId, undeclared.id, oracleWeek);
  const oracle = (await http('hr', 'GET', `/employees/availability/summary?fromWeekStart=${oracleWeek}`, 200)).data.weeks[0];
  const totalHours = 2n * (17976931348623157n * 10n ** 292n) + 1n;
  assert.equal(oracle.declaredHours, totalHours.toString());
  assert.equal(oracle.allocatedHours, '2.301');
  assert.equal(oracle.allocatedWithoutDeclarationHours, '0.301');
  assert.equal(oracle.allocatedWithDeclarationHours, '2');
  assert.equal(oracle.remainingOnDeclarationsHours, (totalHours - 2n).toString());
  assert.deepEqual(oracle.utilization, { numeratorHours: '2', denominatorHours: totalHours.toString(), scope: 'DECLARED_EMPLOYEES' });
  assert.equal(oracle.utilizationPercent, '0');
  assert.equal(oracle.countsByStatus.OVER_ALLOCATED, 1);
  const empty = (await http('hr', 'GET', `/employees/availability/summary?fromWeekStart=${dateOffset(oracleWeek, -7)}`, 200)).data.weeks[0];
  assert.equal(empty.utilizationPercent, null);
  await allocationFixture(db, projectId, devId, past);
  const mine = (await http('dev', 'GET', `/auth/me/allocations?weekStart=${past}&limit=1`, 200)).data;
  assert.equal(mine.capacity.status, 'MISSING');
  assert.equal(mine.capacity.allocatedHoursExact, '301e-3');
  const page = (await http('dev', 'GET', `/auth/me/allocations?weekStart=${past}&offset=1`, 200)).data;
  assert.deepEqual(page.capacity, mine.capacity);
  assert.equal((await http('dev-other', 'GET', `/auth/me/allocations?weekStart=${past}`, 200)).data.capacity.allocatedHoursExact, '0');
  await http('dev', 'GET', `/auth/me/allocations?employeeId=${floor.id}`, 400);
  await http('dev', 'GET', `/auth/me/allocations?projectId=${projectId}`, 400);
  evidence.observations = { week, next, observedWaits, sameWeekHR: true, crossWeekHR: true, aba: true,
    concurrentCreateAndApplyBothOrders: true, concurrentReduceAndApplyBothOrders: true, sameAndDifferentWeekApply: true,
    revisionAndRollover: true, rollbackAndLostAckHRAndApply: true, timeout: true, deadlockErrno,
    exactFloor: '3e-1', historicalMissingAllocation: '301e-3', outOfHorizonReadAndApply: true,
    whatIfReadOnly: true, recommendationOptimizationAndProofWeeks: true, roleIsolation: true, aggregate, oracle, receipt,
    applyTimeoutAndRollover: true, assignmentEligibilityAndPersistenceAcrossWeeks: true,
    replayAfterRollover: originalReceipt.id, reconciliation: reconcile.id };
}, { root: '../.local/mvp012/gate3',
  testClock: true, expectedMigrations: 11, ports: { db: 38492, api: 35492, web: 54492, risk: 58492 } });
