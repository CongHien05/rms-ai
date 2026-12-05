import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { withRuntime } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset, fingerprint } from './task-workflow-runtime.mjs';

const command = action => ['node_modules/typeorm/cli.js', `migration:${action}`, '-d', 'dist/database/data-source.js', '--transaction', 'each'];
const legacyDigest = ['--input-type=module', '-e', `import db from './dist/database/data-source.js';
  import { legacyAvailabilityDigest } from './dist/database/availability-rollback-digest.js';
  await db.initialize(); const runner = db.createQueryRunner();
  try { console.log(await legacyAvailabilityDigest(runner)); } finally { await runner.release(); await db.destroy(); }`];
const latest = 'AddWeeklyEmployeeAvailability1791290000000';

async function setup({ db, admin, user, run, schema, evidence, backendRoot }) {
  const baseline = resolve(backendRoot, '../.local/mvp012/baseline/backend');
  run(command('run'), baseline);
  const seed = JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema], baseline));
  const week = seed.weekStart;
  const exactId = randomUUID();
  const zeroId = randomUUID();
  const futureId = randomUUID();
  const missingId = randomUUID();
  const precisionId = randomUUID();
  const historic = dateOffset(week, -14);
  const future = dateOffset(week, 70);
  await db.query('INSERT INTO employees (id,displayName,availabilityWeekStart,availableHours) VALUES ?', [[
    [exactId, 'Exact .301 clone fixture', historic, 0.301], [zeroId, 'Zero clone fixture', week, 0],
    [futureId, 'Future beyond horizon clone fixture', future, 200.125], [missingId, 'Missing clone fixture', null, null],
    [precisionId, 'Deep precision clone fixture', week, 0.30000000000000004],
  ]]);
  await allocationFixture(db, seed.projectId, exactId, historic);
  await allocationFixture(db, seed.projectId, zeroId, week);
  await allocationFixture(db, seed.projectId, missingId, historic);
  await db.execute('UPDATE tasks SET assigneeEmployeeId=?, workflowRevision=7 ORDER BY id LIMIT 1', [exactId]);
  const [[project]] = await db.execute('SELECT pmAccountId FROM projects WHERE id=?', [seed.projectId]);
  const snapshot = Buffer.from('{"tasks":[]}');
  await db.execute(`INSERT INTO risk_assessments (id,projectId,actorAccountId,requestKey,capturedAt,completedAt,
    assessmentDate,status,eligibleTaskCount,openTasksMissingDeadline,taskCount,snapshotBytes,snapshotFingerprint,snapshotSchemaVersion,inputPolicyVersion)
    VALUES (?,?,?,?,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6),?,'no_tasks_due_in_window',0,0,0,?,?,'v1','v1')`,
    [randomUUID(), seed.projectId, project.pmAccountId, randomUUID(), seed.assessmentDate, snapshot, createHash('sha256').update(snapshot).digest()]);

  const [all] = await db.query('SHOW TABLES');
  const tables = all.map(row => Object.values(row)[0]).filter(table => table !== 'migrations');
  const before = await fingerprint(db, tables);
  const beforeDigest = run(legacyDigest).trim();
  const [[ledgerBefore]] = await db.query('SELECT COUNT(*) AS n FROM migrations');
  assert.equal(Number(ledgerBefore.n), 10);

  const bin = resolve(process.env.RMS009_XAMPP_MYSQL, 'bin');
  const connection = ['--protocol=TCP', '--host=127.0.0.1', `--port=${process.env.DB_PORT}`, '--user=root'];
  const dump = execFileSync(resolve(bin, 'mysqldump.exe'), [...connection, '--single-transaction', '--skip-lock-tables', '--hex-blob', schema], { windowsHide: true });
  const backupDigest = createHash('sha256').update(dump).digest('hex');
  const backupPath = resolve(backendRoot, '../.local/mvp012/gate3/evidence/migration', `${schema}.sql`);
  await writeFile(backupPath, dump);

  const restored = `${schema}_restore`;
  await admin.query(`CREATE DATABASE ${restored} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`GRANT ALL PRIVILEGES ON ${restored}.* TO ?@'127.0.0.1'`, [user]);
  const restore = target => execFileSync(resolve(bin, 'mysql.exe'), [...connection, `--database=${target}`], { input: dump, windowsHide: true });
  restore(restored);
  await admin.query(`USE ${restored}`);
  assert.deepEqual(await fingerprint(admin, tables), before);
  assert.equal(Number((await admin.query('SELECT COUNT(*) AS n FROM migrations'))[0][0].n), 10);

  const imported = async () => (await db.query(`SELECT employeeId, DATE_FORMAT(weekStart,'%Y-%m-%d') AS weekStart,
    declaredHoursExact, revision FROM employee_availability ORDER BY employeeId, weekStart`))[0];
  async function checkMigration() {
    assert.deepEqual(await fingerprint(db, tables), before);
    assert.equal(run(legacyDigest).trim(), beforeDigest);
    const rows = await imported();
    const [[{ expected }]] = await db.query('SELECT COUNT(*) AS expected FROM employees WHERE availabilityWeekStart IS NOT NULL');
    assert.equal(rows.length, Number(expected));
    assert.deepEqual(rows.find(row => row.employeeId === exactId), { employeeId: exactId, weekStart: historic, declaredHoursExact: '301e-3', revision: 1 });
    assert.deepEqual(rows.find(row => row.employeeId === zeroId), { employeeId: zeroId, weekStart: week, declaredHoursExact: '0', revision: 1 });
    assert.deepEqual(rows.find(row => row.employeeId === futureId), { employeeId: futureId, weekStart: future, declaredHoursExact: '200125e-3', revision: 1 });
    assert.deepEqual(rows.find(row => row.employeeId === precisionId), { employeeId: precisionId, weekStart: week, declaredHoursExact: '30000000000000004e-17', revision: 1 });
    assert.equal(rows.some(row => row.employeeId === missingId), false);
    return rows;
  }
  run(command('run'));
  const initial = await checkMigration();
  const [indexes] = await db.query('SHOW INDEX FROM employee_availability');
  assert.deepEqual(indexes.filter(row => row.Key_name === 'PRIMARY').map(row => [row.Column_name, row.Non_unique]), [['employeeId', 0], ['weekStart', 0]]);
  assert.deepEqual(indexes.filter(row => row.Key_name === 'IDX_employee_availability_week').map(row => row.Column_name), ['weekStart', 'employeeId']);
  const [plan] = await db.execute('EXPLAIN SELECT employeeId FROM employee_availability WHERE weekStart=?', [week]);
  assert.equal(plan[0].key, 'IDX_employee_availability_week');
  const [fk] = await db.query(`SELECT REFERENCED_TABLE_NAME AS name, DELETE_RULE AS onDelete, UPDATE_RULE AS onUpdate
    FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='employee_availability'`);
  assert.deepEqual(fk, [{ name: 'employees', onDelete: 'RESTRICT', onUpdate: 'RESTRICT' }]);
  const [columns] = await db.query(`SELECT TABLE_NAME AS name, CHARACTER_SET_NAME AS charset, COLLATION_NAME AS collation
    FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
    AND ((TABLE_NAME='employees' AND COLUMN_NAME='id') OR (TABLE_NAME='employee_availability' AND COLUMN_NAME='employeeId')) ORDER BY TABLE_NAME`);
  assert.equal(columns[0].charset, columns[1].charset);
  assert.equal(columns[0].collation, columns[1].collation);
  const insert = 'INSERT INTO employee_availability (employeeId,weekStart,declaredHoursExact) VALUES (?,?,?)';
  await assert.rejects(db.execute(insert, [randomUUID(), week, '0']), { code: 'ER_NO_REFERENCED_ROW_2' });
  await assert.rejects(db.execute(insert, [zeroId, week, '0']), { code: 'ER_DUP_ENTRY' });
  await assert.rejects(db.execute(insert, [zeroId, dateOffset(week, 1), '0']), { errno: 4025 });
  await assert.rejects(db.execute(insert, [zeroId, dateOffset(week, 7), '31e309']), { errno: 4025 });
  for (const invalid of ['0 ', '1e0\n', '1e-325']) {
    await assert.rejects(db.execute(insert, [zeroId, dateOffset(week, 7), invalid]), { errno: 4025 });
  }

  function fails(action, message) {
    assert.throws(() => run(command(action)), error => {
      assert.match(`${error.stdout}\n${error.stderr}`, message);
      return true;
    });
  }
  fails('revert', /requires a verified baseline backup/);
  process.env.RMS012_ROLLBACK_BACKUP = backupPath;
  process.env.RMS012_ROLLBACK_BACKUP_SHA256 = backupDigest;
  process.env.RMS012_ROLLBACK_LEGACY_SHA256 = beforeDigest;
  try {
    run(command('revert'));
    assert.deepEqual((await db.query("SHOW TABLES LIKE 'employee_availability'"))[0], []);
    assert.deepEqual(await fingerprint(db, tables), before);
    run(command('run'));
    assert.deepEqual(await checkMigration(), initial);
    const secondWeek = dateOffset(week, 7);
    await db.execute(insert, [zeroId, secondWeek, '12e0']);
    fails('revert', /differs from the original legacy pairs/);
    assert.equal((await imported()).length, initial.length + 1);
    await db.execute('DELETE FROM employee_availability WHERE employeeId=? AND weekStart=?', [zeroId, secondWeek]);
    await db.execute('UPDATE employee_availability SET revision=2 WHERE employeeId=? AND weekStart=?', [zeroId, week]);
    fails('revert', /differs from the original legacy pairs/);
    await db.execute('UPDATE employee_availability SET revision=1 WHERE employeeId=? AND weekStart=?', [zeroId, week]);
    await db.execute('UPDATE employees SET displayName=? WHERE id=?', ['Changed since cutover', missingId]);
    fails('revert', /Baseline data has changed since cutover/);
    await db.execute('UPDATE employees SET displayName=? WHERE id=?', ['Missing clone fixture', missingId]);
  } finally {
    delete process.env.RMS012_ROLLBACK_BACKUP;
    delete process.env.RMS012_ROLLBACK_BACKUP_SHA256;
    delete process.env.RMS012_ROLLBACK_LEGACY_SHA256;
  }

  // Use the restored clone for failure/recovery drills. The main candidate schema remains untouched.
  process.env.DB_DATABASE = restored;
  try {
    await admin.execute('UPDATE employees SET availabilityWeekStart=? WHERE id=?', [week, missingId]);
    fails('run', /Invalid legacy Availability pair/);
    assert.deepEqual((await admin.query("SHOW TABLES LIKE 'employee_availability'"))[0], []);
    await admin.execute('UPDATE employees SET availabilityWeekStart=?,availableHours=? WHERE id=?', [dateOffset(week, 1), 12, missingId]);
    fails('run', /Invalid legacy Availability pair/);
    await admin.execute('UPDATE employees SET availabilityWeekStart=?,availableHours=? WHERE id=?', [week, -1, missingId]);
    fails('run', /Invalid legacy Availability pair/);
    await assert.rejects(admin.execute('UPDATE employees SET availableHours=1e309 WHERE id=?', [missingId]));
    await admin.execute('UPDATE employees SET availabilityWeekStart=NULL,availableHours=NULL WHERE id=?', [missingId]);
    await admin.query('CREATE TABLE employee_availability (fixture INT) ENGINE=InnoDB');
    fails('run', /already exists without its ledger entry/);
    await admin.query('DROP TABLE employee_availability');
    restore(restored);
    assert.deepEqual(await fingerprint(admin, tables), before);
    const { default: source } = await import('../../dist/database/data-source.js');
    const { AddWeeklyEmployeeAvailability1791290000000 } = await import('../../dist/database/migrations/1791290000000-add-weekly-employee-availability.js');
    await source.initialize();
    const runner = source.createQueryRunner();
    const realQuery = runner.query.bind(runner);
    runner.query = async (...args) => {
      if (args[0].startsWith('CREATE TABLE employee_availability')) {
        await admin.execute('UPDATE employees SET availableHours=? WHERE id=?', [1.301, exactId]);
      }
      return realQuery(...args);
    };
    try {
      await assert.rejects(new AddWeeklyEmployeeAvailability1791290000000().up(runner), /changed after preflight/);
      const [[staged]] = await admin.query('SELECT COUNT(*) AS n FROM employee_availability');
      assert.equal(Number(staged.n), 0);
    } finally {
      await runner.release();
      await source.destroy();
    }
    await admin.query('DROP TABLE employee_availability');
    restore(restored);
    assert.deepEqual(await fingerprint(admin, tables), before);
    run(command('run'));
    const [[applied]] = await admin.query('SELECT name FROM migrations ORDER BY id DESC LIMIT 1');
    assert.equal(applied.name, latest);
    assert.deepEqual(await fingerprint(admin, tables), before);
  } finally {
    process.env.DB_DATABASE = schema;
  }
  assert.deepEqual(await checkMigration(), initial);
  evidence.migration = { baseline: '527a20eb294881a7bf48517cfa0eb9f8783397b1', migrations: [10, 11],
    baselineTables: before, legacyDigest: beforeDigest, backupDigest, importedCount: initial.length, backupRestore: true,
    exactHours: ['301e-3', '0', '200125e-3', '30000000000000004e-17'], missingAndHistoricalAllocations: true, guardedRollback: true,
    reapply: true, failedPreflight: ['half-pair', 'not Monday', 'negative', 'overflow rejected by MariaDB'],
    ledgerMismatchRecovery: true, changedSourceAfterPreflight: true,
    compositePrimaryKey: true, weekIndex: plan[0].key, restrictEmployeeForeignKey: true };
  return seed;
}

await withRuntime('migration', async ({ week, http, evidence }) => {
  const history = dateOffset(week, -14);
  const current = (await http('hr', 'GET', `/employees/availability?weekStart=${week}`, 200)).data.employees;
  const previous = (await http('hr', 'GET', `/employees/availability?weekStart=${history}`, 200)).data.employees;
  const capacity = (rows, label) => rows.find(row => row.displayName === label).capacity;
  assert.deepEqual(capacity(previous, 'Exact .301 clone fixture'), {
    weekStart: history, declaredHoursExact: '301e-3', allocatedHoursExact: '301e-3', remainingHoursExact: '0', status: 'EXHAUSTED',
  });
  assert.deepEqual(capacity(previous, 'Missing clone fixture'), {
    weekStart: history, declaredHoursExact: null, allocatedHoursExact: '301e-3', remainingHoursExact: null, status: 'MISSING',
  });
  assert.deepEqual(capacity(current, 'Zero clone fixture'), {
    weekStart: week, declaredHoursExact: '0', allocatedHoursExact: '301e-3', remainingHoursExact: '-301e-3', status: 'OVER_ALLOCATED',
  });
  evidence.observations.migratedCapacity = true;
}, {
  root: resolve('../.local/mvp012/gate3'), expectedMigrations: 11, setup,
  ports: { db: 38491, api: 35491, web: 54491, risk: 58491 },
});
