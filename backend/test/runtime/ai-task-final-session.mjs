import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { makeRecommendation } from './ai-task-closed-loop.runtime.mjs';
import { waitFor } from './hr-dev-workspace-runtime.mjs';
import { fingerprint } from './task-workflow-runtime.mjs';

const tables = ['pm_decisions', 'decision_availability_evidence', 'project_allocations',
  'application_results', 'tasks', 'task_workflow_events'];
const decisionEvidenceWrite = /^INSERT INTO `?decision_availability_evidence\b/i;
const applicationResultWrite = /^INSERT INTO `?application_results\b/i;
const projectLock = /\bFROM\s+`?projects`?(\s|$).*FOR UPDATE/i;

export async function verifyDecisionApplyExpiry(runtime, { rank, simulate, decide, apply }) {
  const { admin, connect, db, devId, evidence, hooks } = runtime;
  const fixture = await makeRecommendation(runtime, 'RMS013 Decision Apply session expiry', [devId]);
  const { selectionReceipt } = (await rank(fixture)).data.candidates[0];
  const decisionInput = (await simulate(fixture, selectionReceipt)).data.decisionEvidence;
  const rejectionInput = (await simulate(fixture, selectionReceipt)).data.decisionEvidence;
  const rejected = (await decide(fixture, rejectionInput, 201, 'REJECT')).data;
  const [sessions] = await db.query(`SELECT s.tokenDigest, DATE_FORMAT(s.expiresAt, '%Y-%m-%d %H:%i:%s.%f') AS expiresAt FROM auth_sessions s
    JOIN user_accounts u ON s.accountId=u.id WHERE u.email=?`, [runtime.email('pm')]);
  assert.equal(sessions.length, 1);
  const { tokenDigest, expiresAt } = sessions[0];
  const cases = {};
  const expire = async (name, send, { after, waitOnProject = false }) => {
    const before = await fingerprint(db, tables);
    const tag = '013-expire-' + name;
    const seenWrites = [];
    let observedBoundary = false;
    let rolledBack = false;
    const held = waitOnProject ? await connect() : null;
    try {
      if (held) {
        await held.beginTransaction();
        await held.query('SELECT id FROM projects WHERE id=? FOR UPDATE', [fixture.project]);
      }
      await db.query('UPDATE auth_sessions SET expiresAt=UTC_TIMESTAMP(3) + INTERVAL 2 SECOND WHERE tokenDigest=?', [tokenDigest]);
      const waitForExpiry = async () => {
        const [[clock]] = await db.query(
          'SELECT TIMESTAMPDIFF(MICROSECOND, UTC_TIMESTAMP(3), expiresAt) AS remaining FROM auth_sessions WHERE tokenDigest=?', [tokenDigest]);
        assert.ok(Number(clock.remaining) > 0, 'Session must still be active when the transaction reaches the boundary');
        assert.deepEqual(await fingerprint(db, tables), before);
        await delay(Math.ceil(Number(clock.remaining) / 1000) + 30);
        const [[later]] = await db.query('SELECT expiresAt <= UTC_TIMESTAMP(3) AS expired FROM auth_sessions WHERE tokenDigest=?', [tokenDigest]);
        assert.equal(later.expired, 1);
        observedBoundary = true;
      };
      hooks.set(tag, { afterQuery: async sql => {
        const write = /^(?:INSERT INTO|UPDATE) `?([a-z_]+)/i.exec(sql);
        if (write) seenWrites.push(write[1]);
        if (after?.test(sql)) await waitForExpiry();
        if (/^ROLLBACK$/i.test(sql)) rolledBack = true;
      } });
      const request = send(tag);
      request.catch(() => {}); // The competing connection must be released even if HTTP fails early.
      if (held) {
        await waitFor(async () => (await admin.query(
          'SELECT COUNT(*) AS n FROM information_schema.INNODB_LOCK_WAITS'))[0][0].n > 0, 'Decision waiting for Project lock');
        await waitForExpiry();
        await held.rollback();
      }
      assert.equal((await request).data.code, 'UNAUTHENTICATED');
      assert.ok(observedBoundary && rolledBack);
      assert.deepEqual(await fingerprint(db, tables), before);
      cases[name] = { status: 401, observedBoundary, rolledBack, writesBeforeRollback: seenWrites, committedRowsUnchanged: true };
      return seenWrites;
    } finally {
      if (held) {
        await held.rollback();
        await held.end();
      }
      hooks.delete(tag);
      await db.query('UPDATE auth_sessions SET expiresAt=? WHERE tokenDigest=?', [expiresAt, tokenDigest]);
    }
  };
  const newDecision = tag => decide(fixture, decisionInput, 401, 'ACCEPT', tag);
  assert.deepEqual(await expire('decisionLockWait', newDecision, { waitOnProject: true }), []);
  assert.deepEqual(await expire('decisionAfterDml', newDecision, { after: decisionEvidenceWrite }),
    ['pm_decisions', 'decision_availability_evidence']);
  const accepted = (await decide(fixture, decisionInput)).data;
  assert.deepEqual(await expire('decisionReplay', newDecision, { after: projectLock }), []);
  assert.deepEqual((await decide(fixture, decisionInput, 200)).data, accepted);

  assert.deepEqual(await expire('applyFailedAfterDml', tag => apply(fixture, rejected, 401, tag), { after: applicationResultWrite }),
    ['application_results']);
  const newApply = tag => apply(fixture, accepted, 401, tag);
  assert.deepEqual(await expire('applyAfterDml', newApply, { after: applicationResultWrite }),
    ['project_allocations', 'project_allocations', 'application_results']);
  const applied = (await apply(fixture, accepted, 201)).data;
  assert.deepEqual(await expire('applyReplay', newApply, { after: projectLock }), []);
  assert.deepEqual((await apply(fixture, accepted, 200)).data, applied);
  evidence.observations.decisionApplySessionExpiry = { cases, recoveredDecisionAndApply: true };
}
