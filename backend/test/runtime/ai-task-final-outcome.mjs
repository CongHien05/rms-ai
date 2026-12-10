import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { projectAssignmentOutcome } from '../../dist/tasks/task-outcome-projection.js';
import { makeRecommendation } from './ai-task-closed-loop.runtime.mjs';
import { waitFor } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset, fingerprint } from './task-workflow-runtime.mjs';

const tagged = tag => ({ 'X-Rms009-Test': tag });
const journal = ['tasks', 'task_workflow_events'];

export async function verifyFinalAssignment(runtime) {
  const { http, db, admin, devId, secondDevId, week, hooks, evidence } = runtime;
  const f = await makeRecommendation(runtime, '013 Final assignment', []);
  const task = `${f.path}/${f.task.id}`;
  const next = dateOffset(week, 7);
  await allocationFixture(db, f.project, secondDevId, next);
  const baseline = await fingerprint(db, journal);
  const candidatePath = task + '/assignment-candidates';
  const list = await http('pm', 'GET', candidatePath, 200);
  assert.equal(list.data.weekStart, week);
  assert.deepEqual(list.data.items, []);
  const assign = (employee, expectedRevision, status, tag) => http('pm', 'PUT', task + '/assignment', status, {
    assigneeEmployeeId: employee, eligibilityWeekStart: week, expectedRevision,
  }, tagged(tag ?? ''));
  assert.equal((await assign(secondDevId, 0, 409)).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  await allocationFixture(db, f.project, devId, week);
  await db.query('UPDATE user_accounts SET disabledAt=UTC_TIMESTAMP(3) WHERE employeeId=?', [devId]);
  try {
    assert.deepEqual((await http('pm', 'GET', candidatePath, 200)).data.items, []);
    assert.equal((await assign(devId, 0, 409)).data.code, 'ASSIGNEE_NOT_ELIGIBLE');
  } finally {
    await db.query('UPDATE user_accounts SET disabledAt=NULL WHERE employeeId=?', [devId]);
  }
  assert.equal((await assign(devId, 9, 409)).data.code, 'TASK_REVISION_CONFLICT');
  let crossed = false;
  hooks.set('013-final-assignment-week', {
    assignmentWeek: () => crossed ? next : week,
    afterQuery: sql => { if (/^INSERT INTO task_workflow_events/i.test(sql)) crossed = true; },
  });
  assert.equal((await assign(devId, 0, 409, '013-final-assignment-week')).data.code, 'ASSIGNMENT_WEEK_CHANGED');
  assert.ok(crossed);
  const [[session]] = await db.query(`SELECT DATE_FORMAT(MAX(s.expiresAt), '%Y-%m-%dT%H:%i:%s.%fZ') AS expiry FROM auth_sessions s
    JOIN user_accounts u ON s.accountId=u.id WHERE u.email='pm@showcase.rms-ai.invalid'`);
  const expiredAt = Date.parse(session.expiry) + 1;
  assert.ok(expiredAt > Date.now());
  let expired = false;
  hooks.set('013-final-session-expiry', {
    taskNow: () => expired ? expiredAt : undefined,
    afterQuery: sql => { if (/\bFROM\s+`?tasks`?\s/i.test(sql) && /FOR UPDATE/i.test(sql)) expired = true; },
  });
  await assign(devId, 0, 401, '013-final-session-expiry');
  assert.ok(expired);
  let expiredAfterWrite = false;
  hooks.set('013-final-expire-after-dml', {
    taskNow: () => expiredAfterWrite ? expiredAt : undefined,
    assignmentWeek: () => week,
    afterQuery: sql => { if (/^INSERT INTO task_workflow_events/i.test(sql)) expiredAfterWrite = true; },
  });
  await assign(devId, 0, 401, '013-final-expire-after-dml');
  assert.ok(expiredAfterWrite);
  assert.deepEqual(await fingerprint(db, journal), baseline);

  const waiting = Promise.withResolvers(), release = Promise.withResolvers();
  hooks.set('013-final-assignment-lock', { commit: async commit => {
    waiting.resolve();
    await release.promise;
    await commit();
  } });
  const write = assign(devId, 0, 200, '013-final-assignment-lock');
  let retry;
  try {
    await Promise.race([waiting.promise, write.then(() => assert.fail('Missing Task commit barrier'))]);
    retry = assign(devId, 0, 409);
    await waitFor(async () => (await admin.query('SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n > 0,
      'assignment row lock');
  } finally {
    release.resolve();
  }
  assert.equal((await write).data.workflowRevision, 1);
  assert.equal((await retry).data.code, 'TASK_REVISION_CONFLICT');
  assert.equal((await assign(devId, 1, 200)).data.workflowRevision, 1);
  const [rows] = await db.query('SELECT workflowRevision,eventType FROM task_workflow_events WHERE taskId=?', [f.task.id]);
  assert.deepEqual(rows, [{ workflowRevision: 1, eventType: 'ASSIGNED' }]);
  hooks.set('013-final-next-week', { assignmentWeek: () => next });
  assert.equal((await http('pm', 'GET', candidatePath, 200, undefined, tagged('013-final-next-week'))).data.weekStart, next);
  assert.equal((await http('pm', 'GET', f.path, 200)).data[0].assignee.employeeId, devId);
  assert.ok((await http('dev', 'GET', '/auth/me/tasks', 200)).data.items.some(row => row.id === f.task.id));
  await http('dev-other', 'PATCH', `/auth/me/tasks/${f.task.id}/status`, 404, { status: 'IN_PROGRESS', expectedRevision: 1 });
  const dev = (await http('dev', 'PATCH', `/auth/me/tasks/${f.task.id}/status`, 200, { status: 'IN_PROGRESS', expectedRevision: 1 })).data;
  assert.equal(dev.workflowRevision, 2);
  evidence.observations.at01311 = { futureAllocationRejected: true, disabledDevRejected: true,
    staleRevisionRejected: true, weekChangeAfterJournalDml: true, assignmentRetainedNextWeek: true, devScope: [404, 200] };
  evidence.observations.at01314 = { authExpiredUnderTaskLock: true, authExpiredAfterJournalDml: true, realConcurrentWait: true,
    concurrentRevision: [200, 409], noOpRevision: 1, rejectedTransactionsPreservedTaskAndJournal: true };
}

const parse = value => typeof value === 'string' ? JSON.parse(value) : value;
const utcSql = "SELECT DATE_FORMAT(UTC_TIMESTAMP(6),'%Y-%m-%dT%H:%i:%s.%fZ') AS at";
const dbNow = async db => new Date((await db.query(utcSql))[0][0].at);

async function committedRead(reader, id) {
  const startedAt = await dbNow(reader);
  const [rows] = await reader.query(`SELECT id AS taskId, workflowRevision, status, assigneeEmployeeId,
    DATE_FORMAT(dueDate,'%Y-%m-%d') AS dueDate, estimatedHours FROM tasks WHERE id=?`, [id]);
  const finishedAt = await dbNow(reader);
  const [{ taskId, workflowRevision, ...state }] = rows;
  return { taskId, workflowRevision, state, startedAt, finishedAt };
}

async function eventRows(db, id) {
  const [rows] = await db.query(`SELECT taskId, workflowRevision, DATE_FORMAT(occurredAt,'%Y-%m-%dT%H:%i:%s.%fZ') AS utc,
    beforeState, afterState, assignmentSnapshot, eventType FROM task_workflow_events WHERE taskId=? ORDER BY workflowRevision`, [id]);
  return rows.map(row => ({ ...row, occurredAt: new Date(row.utc), beforeState: parse(row.beforeState),
    afterState: parse(row.afterState), assignmentSnapshot: parse(row.assignmentSnapshot) }));
}

export async function verifyFinalCutoff(runtime) {
  const { db, http, hooks, connect, devId, week, evidence } = runtime;
  const f = await makeRecommendation(runtime, '013 Final cutoff', []);
  await allocationFixture(db, f.project, devId, week);
  const kinds = ['done', 'reopenBefore', 'reopenAfter', 'censored', 'straddled', 'exactBoundary', 'legacyDone'];
  const tasks = {};
  for (const name of kinds) {
    const task = (await http('pm', 'POST', f.path, 201, { title: name, dueDate: f.day, estimatedHours: 3 })).data;
    tasks[name] = task.id;
    if (name !== 'legacyDone') await http('pm', 'PUT', `${f.path}/${task.id}/assignment`, 200, {
      assigneeEmployeeId: devId, eligibilityWeekStart: week, expectedRevision: 0,
    });
  }
  const patch = (name, revision, fields, tag) =>
    http('pm', 'PATCH', `${f.path}/${tasks[name]}`, 200, { expectedRevision: revision, ...fields }, tagged(tag ?? ''));
  for (const key of ['done', 'reopenBefore', 'reopenAfter']) await patch(key, 1, { status: 'DONE' });
  await patch('reopenBefore', 2, { status: 'IN_PROGRESS', dueDate: dateOffset(f.day, 4) });
  await http('pm', 'PUT', `${f.path}/${tasks.censored}/assignment`, 200, { assigneeEmployeeId: null, expectedRevision: 1 });
  await db.query("UPDATE tasks SET status='DONE', assigneeEmployeeId=? WHERE id=?", [devId, tasks.legacyDone]);

  const exact = Promise.withResolvers(), releaseExact = Promise.withResolvers();
  const prepared = Promise.withResolvers(), releasePrepared = Promise.withResolvers();
  const reader = await connect();
  const cutoff = new Date(Date.parse(f.day + 'T00:00:00+07:00') + 86400000);
  const toResult = (events, observations, physicalCutoff, beforeAndAfter, now = 5000) => {
    const shift = timestamp => new Date(+timestamp - +physicalCutoff + +cutoff);
    return projectAssignmentOutcome(
      { ...events[0], occurredAt: shift(events[0].occurredAt) },
      events.slice(1).map(event => ({ ...event, occurredAt: shift(event.occurredAt) })),
      observations.map((item, i) => ({ ...item, observedAt: shift(beforeAndAfter[i] === 'before' ? item.finishedAt : item.startedAt) })),
      new Date(+cutoff + now),
    );
  };
  try {
    const [[connectionA]] = await db.query('SELECT CONNECTION_ID() AS id');
    const [[connectionB]] = await reader.query('SELECT CONNECTION_ID() AS id, @@autocommit AS auto');
    assert.notEqual(connectionA.id, connectionB.id);
    assert.equal(Number(connectionB.auto), 1);
    const exactBefore = await committedRead(reader, tasks.exactBoundary);
    // Leave enough database clock separation to survive millisecond conversion.
    await delay(20);
    hooks.set('013-cutoff-exact', { commit: async commit => { exact.resolve(); await releaseExact.promise; await commit(); } });
    const exactWrite = patch('exactBoundary', 1, { status: 'DONE' }, '013-cutoff-exact');
    let exactAfter;
    try {
      await Promise.race([exact.promise, exactWrite.then(() => assert.fail('Missing exact-boundary barrier'))]);
      await delay(20);
      exactAfter = await committedRead(reader, tasks.exactBoundary);
      assert.equal(exactAfter.workflowRevision, 1);
      assert.equal((await eventRows(reader, tasks.exactBoundary)).length, 1);
    } finally { releaseExact.resolve(); }
    await exactWrite;
    const exactEvents = await eventRows(reader, tasks.exactBoundary);
    const boundaryAnchor = exactEvents[1].occurredAt;
    assert.ok(exactBefore.finishedAt < boundaryAnchor && exactAfter.startedAt >= boundaryAnchor);
    const boundaryExcluded = toResult(exactEvents, [exactBefore, exactAfter], boundaryAnchor, ['before', 'after']);
    assert.deepEqual([boundaryExcluded.outcome, boundaryExcluded.label], ['MATURE', 0]);

    hooks.set('013-cutoff-straddle', { commit: async commit => { prepared.resolve(); await releasePrepared.promise; await commit(); } });
    const uncertainWrite = patch('straddled', 1, { status: 'DONE' }, '013-cutoff-straddle');
    const before = {}, after = {};
    let anchor;
    try {
      await Promise.race([prepared.promise, uncertainWrite.then(() => assert.fail('Missing straddling transaction barrier'))]);
      for (const name of ['done', 'reopenBefore', 'reopenAfter', 'censored', 'straddled']) before[name] = await committedRead(reader, tasks[name]);
      assert.equal(before.straddled.workflowRevision, 1);
      assert.equal((await eventRows(reader, tasks.straddled)).length, 1);
      anchor = new Date(+(await dbNow(reader)) + 80);
      await waitFor(async () => (await dbNow(reader)) > anchor, 'MariaDB clock crosses synthetic cutoff');
      for (const name of ['done', 'reopenBefore', 'reopenAfter', 'censored']) after[name] = await committedRead(reader, tasks[name]);
    } finally { releasePrepared.resolve(); }
    await uncertainWrite;
    after.straddled = await committedRead(reader, tasks.straddled);
    assert.equal(after.straddled.workflowRevision, 2);
    await patch('reopenAfter', 2, { status: 'IN_PROGRESS' });
    const expected = { done: ['MATURE', 1], reopenBefore: ['MATURE', 0], reopenAfter: ['MATURE', 1],
      censored: ['CENSORED', null], straddled: ['UNKNOWN', null] };
    const observations = {};
    for (const [name, pair] of Object.entries(expected)) {
      const events = await eventRows(reader, tasks[name]);
      assert.ok(before[name].finishedAt < anchor && after[name].startedAt >= anchor);
      const result = toResult(events, [before[name], after[name]], anchor, ['before', 'after']);
      assert.deepEqual([result.outcome, result.label], pair, name);
      observations[name] = { outcome: result.outcome, label: result.label, before: before[name], after: after[name],
        events: events.map(event => ({ revision: event.workflowRevision, databaseRecordedAtUtc: event.utc, type: event.eventType })) };
      if (name === 'straddled') assert.ok(events[1].occurredAt < anchor);
      if (name === 'reopenAfter') assert.ok(events.at(-1).occurredAt >= anchor);
    }
    const done = await eventRows(reader, tasks.done);
    assert.equal(toResult(done, [before.done], anchor, ['before'], -1).outcome, 'PENDING');
    const reopened = await eventRows(reader, tasks.reopenBefore);
    assert.equal(toResult([reopened[0], reopened[2]], [before.reopenBefore, after.reopenBefore], anchor,
      ['before', 'after']).outcome, 'UNKNOWN');
    assert.deepEqual(await eventRows(reader, tasks.legacyDone), []);
    assert.equal((await committedRead(reader, tasks.legacyDone)).state.status, 'DONE');
    evidence.observations.at01315 = {
      clockMethod: 'Map real UTC MariaDB observations and event timestamps by a fixed offset to the fixture Vietnam deadline cutoff. No stored timestamps rewritten.',
      logicalVietnamCutoffUtc: cutoff, physicalClockAnchorUtc: anchor, independentAutocommitReader: true,
      observations, exactBoundary: { outcome: boundaryExcluded.outcome, label: boundaryExcluded.label,
        physicalClockAnchorUtc: boundaryAnchor, before: exactBefore, after: exactAfter, eventUtc: exactEvents[1].utc },
      pending: 'PENDING', missingRevision: 'UNKNOWN', legacyDone: 'UNKNOWN / no assignment event', changedDeadlineKeptOriginal: f.day,
    };
  } finally { await reader.end(); }
}
