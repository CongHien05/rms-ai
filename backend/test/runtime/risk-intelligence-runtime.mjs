import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { dateOffset, fingerprint, allocationFixture } from './task-workflow-runtime.mjs';

const migrate = ['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js', '--transaction', 'each'];
const revert = ['node_modules/typeorm/cli.js', 'migration:revert', '-d', 'dist/database/data-source.js', '--transaction', 'each'];

export function riskRuntime(mode) {
  return { root: resolve('../.local/mvp011/gate3'), expectedMigrations: 10,
    ports: mode === 'chrome' ? { db: 33342, api: 3042, web: 5212, risk: 8042 } : { db: 38481, api: 35481, web: 54481, risk: 58481 },
    ...(mode === 'mariadb' ? { setup: migrationRoundTrip } : {}) };
}

export async function storedAssessments(db, projectId) {
  return (await db.execute(`SELECT id,status,modelVersion,probability,taskCount,snapshotBytes,HEX(snapshotFingerprint) AS digest,
    DATE_FORMAT(capturedAt,'%Y-%m-%dT%H:%i:%s.%fZ') AS capturedAt, DATE_FORMAT(completedAt,'%Y-%m-%dT%H:%i:%s.%fZ') AS completedAt,
    DATE_FORMAT(assessmentDate,'%Y-%m-%d') AS assessmentDate FROM risk_assessments WHERE projectId=? ORDER BY capturedAt,id`, [projectId]))[0];
}

export function verifySnapshot(row, body) {
  assert.equal(row.snapshotBytes.toString('utf8'), body);
  assert.equal(row.digest.toLowerCase(), createHash('sha256').update(body, 'utf8').digest('hex'));
  assert.equal(JSON.parse(body).tasks.length, row.taskCount);
}

async function migrationRoundTrip({ db, admin, run, schema, evidence, backendRoot }) {
  const baseline = resolve(backendRoot, '../.local/mvp011/baseline/backend');
  run(migrate, baseline);
  const seed = JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema], baseline));
  const [[dev]] = await db.query("SELECT employeeId FROM user_accounts WHERE role='DEV'");
  await allocationFixture(db, seed.projectId, dev.employeeId, dateOffset(seed.weekStart, -7));
  const [[task]] = await db.query('SELECT id FROM tasks LIMIT 1');
  await db.execute('UPDATE tasks SET assigneeEmployeeId=?, workflowRevision=7 WHERE id=?', [dev.employeeId, task.id]);
  const [beforeTables] = await db.query('SHOW TABLES');
  const tables = beforeTables.map(row => Object.values(row)[0]).filter(name => name !== 'migrations');
  const before = await fingerprint(db, tables);
  const bin = resolve(process.env.RMS009_XAMPP_MYSQL, 'bin');
  const options = ['--protocol=TCP','--host=127.0.0.1',`--port=${process.env.DB_PORT}`,'--user=root'];
  const backup = execFileSync(resolve(bin, 'mysqldump.exe'), [...options,'--single-transaction','--skip-lock-tables','--hex-blob',schema], { windowsHide: true });
  const restored = `${schema}_restore`;
  await admin.query(`CREATE DATABASE ${restored} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  execFileSync(resolve(bin, 'mysql.exe'), [...options, '--database=' + restored], { input: backup, windowsHide: true });
  await admin.query(`USE ${restored}`);
  assert.deepEqual(await fingerprint(admin, tables), before);
  for (let cycle = 0; cycle < 2; cycle++) {
    run(migrate);
    assert.deepEqual(await fingerprint(db, tables), before);
    assert.equal((await db.query('SELECT COUNT(*) AS n FROM risk_assessments'))[0][0].n, 0);
    const [indexes] = await db.query('SHOW INDEX FROM risk_assessments');
    assert.deepEqual(indexes.filter(row => row.Key_name === 'UQ_risk_assessment_request').map(row => [row.Column_name, row.Non_unique]),
      [['projectId',0],['actorAccountId',0],['requestKey',0]]);
    assert.deepEqual(indexes.filter(row => row.Key_name === 'IDX_risk_assessment_latest').map(row => row.Column_name), ['projectId','capturedAt','id']);
    const [foreign] = await db.query(`SELECT REFERENCED_TABLE_NAME AS name, DELETE_RULE AS rule FROM information_schema.REFERENTIAL_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='risk_assessments' ORDER BY REFERENCED_TABLE_NAME`);
    assert.deepEqual(foreign, [{ name:'projects',rule:'RESTRICT' },{ name:'user_accounts',rule:'RESTRICT' }]);
    assert.equal(Number(run(['--input-type=module', '-e', `import db from './dist/database/data-source.js';
      import { Task } from './dist/tasks/task.entity.js'; await db.initialize();
      try { console.log(await db.getRepository(Task).count()); } finally { await db.destroy(); }`], baseline).trim()), before.tasks.count);
    const [[project]] = await db.execute('SELECT pmAccountId FROM projects WHERE id=?', [seed.projectId]);
    await assert.rejects(db.execute(`INSERT INTO risk_assessments (id,projectId,actorAccountId,requestKey,capturedAt,completedAt,
      assessmentDate,status,eligibleTaskCount,openTasksMissingDeadline,taskCount,snapshotBytes,snapshotFingerprint,snapshotSchemaVersion,inputPolicyVersion)
      VALUES (?,?,?,?,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6),UTC_DATE(),'no_tasks_due_in_window',0,0,0,'[]',UNHEX(?),'v1','v1')`,
    [randomUUID(), randomUUID(), project.pmAccountId, randomUUID(), '0'.repeat(64)]), { code: 'ER_NO_REFERENCED_ROW_2' });
    if (cycle === 0) {
      run(revert);
      const [remaining] = await db.query("SHOW TABLES LIKE 'risk_assessments'");
      assert.deepEqual(remaining, []);
      assert.deepEqual(await fingerprint(db, tables), before);
    }
  }
  await db.query("DELETE FROM migrations WHERE name='AddRiskAssessments1791280000000'");
  // Simulate DDL already present with a missing ledger row, restore the empty test table and reapply.
  await assert.rejects(db.query('CREATE TABLE risk_assessments (id INT)'), { code: 'ER_TABLE_EXISTS_ERROR' });
  await db.query('DROP TABLE risk_assessments');
  run(migrate);
  assert.deepEqual(await fingerprint(db, tables), before);
  evidence.migration = { before: 9, after: 10, backupRestore: true, rollbackAndReapply: true,
    ddlLedgerRecovery: true, baseline010ReadOnAdditive: true, legacy: before };
  return seed;
}
