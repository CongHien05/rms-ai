import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { getAvailabilityWeek } from '../../dist/employees/availability-week.js';

export const taskRuntime = mode => ({
  root: process.env.RMS010_RUN_DIR ?? resolve('../.local/mvp010/gate3-task-workflow'),
  ports: mode === 'chrome' ? { db: 33340, api: 3040, web: 5210, risk: 8040 }
    : { db: 33339, api: 3039, web: 5209, risk: 8039 },
  ...(mode === 'mariadb' && { setup: migrateBaseline }),
});

export function dateOffset(date, days) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export async function fingerprint(db, tables, legacy = false) {
  return Object.fromEntries(await Promise.all(tables.map(async table => {
    const columns = legacy && table === 'tasks' ? 'id,sprintId,title,status,dueDate,estimatedHours' : '*';
    const [rows] = await db.query(`SELECT ${columns} FROM \`${table}\``);
    const hash = createHash('sha256').update(JSON.stringify(rows.map(row => JSON.stringify(row)).sort())).digest('hex');
    return [table, { count: rows.length, hash }];
  })));
}

export const protectedTables = ['employees', 'project_allocations', 'pm_decisions', 'application_results'];

export async function allocationFixture(db, projectId, employeeId, week, decisionKind = 'ACCEPT', applied = true) {
  const [[project]] = await db.query('SELECT pmAccountId FROM projects WHERE id=?', [projectId]);
  const [[skill]] = await db.query('SELECT id FROM skills ORDER BY id LIMIT 1');
  const id = randomUUID();
  const simulation = randomUUID();
  const now = new Date();
  await db.execute(`INSERT INTO pm_decisions (id,simulationId,projectId,pmAccountId,decision,decidedAt,snapshot,expectedImpact,referenceDigest)
    VALUES (?,?,?,?,?,?,?,?,?)`, [id, simulation, projectId, project.pmAccountId, decisionKind, now, '{}', '{}', '0'.repeat(64)]);
  if (applied) await db.execute(`INSERT INTO project_allocations (id,decisionId,projectId,employeeId,skillId,weekStart,hoursExact,appliedByAccountId,appliedAt)
    VALUES (?,?,?,?,?,?,?,?,?)`, [randomUUID(), id, projectId, employeeId, skill.id, week, '301e-3', project.pmAccountId, now]);
  return id;
}

async function migrateBaseline({ db, admin, user, run, schema, evidence, backendRoot, password }) {
  const baseline = process.env.RMS010_BASELINE_BACKEND ?? resolve(backendRoot, '../.local/mvp009/gate3-mxa1cxd4/candidate/backend');
  const migrate = ['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js', '--transaction', 'each'];
  const revert = ['node_modules/typeorm/cli.js', 'migration:revert', '-d', 'dist/database/data-source.js', '--transaction', 'each'];
  run(migrate, baseline);
  const seed = JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema], baseline));
  const [[dev]] = await db.query('SELECT employeeId FROM user_accounts WHERE role="DEV"');
  await allocationFixture(db, seed.projectId, dev.employeeId, dateOffset(getAvailabilityWeek().weekStart, -7));
  const [[initial]] = await db.query('SELECT COUNT(*) AS n FROM migrations');
  assert.equal(Number(initial.n), 8);
  const [all] = await db.query('SHOW TABLES');
  const tables = all.map(row => Object.values(row)[0]).filter(table => table !== 'migrations');
  const before = await fingerprint(db, tables, true);
  const mysqlBin = resolve(process.env.RMS009_XAMPP_MYSQL, 'bin');
  const local = ['--protocol=TCP', '--host=127.0.0.1', `--port=${process.env.DB_PORT}`, '--user=root'];
  const dump = execFileSync(resolve(mysqlBin, 'mysqldump.exe'), [...local, '--single-transaction', '--skip-lock-tables', '--hex-blob', schema], { windowsHide: true });
  const restored = `${schema}_restore`;
  await admin.query(`CREATE DATABASE ${restored} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  execFileSync(resolve(mysqlBin, 'mysql.exe'), [...local, '--database=' + restored], { input: dump, windowsHide: true });
  await admin.query(`USE ${restored}`);
  assert.deepEqual(await fingerprint(admin, tables, true), before);
  const [[restoredMigrations]] = await admin.query('SELECT COUNT(*) AS n FROM migrations');
  assert.equal(Number(restoredMigrations.n), 8);
  run(migrate);
  async function verify() {
    assert.deepEqual(await fingerprint(db, tables, true), before);
    const [[legacy]] = await db.query('SELECT COUNT(*) AS n FROM tasks WHERE assigneeEmployeeId IS NULL AND workflowRevision=0');
    assert.equal(Number(legacy.n), before.tasks.count);
    const [[fk]] = await db.query(`SELECT DELETE_RULE, UPDATE_RULE, REFERENCED_TABLE_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_NAME='FK_tasks_assignee_employee'`);
    assert.deepEqual(fk, { DELETE_RULE: 'RESTRICT', UPDATE_RULE: 'RESTRICT', REFERENCED_TABLE_NAME: 'employees' });
    const [[index]] = await db.query('SHOW INDEX FROM tasks WHERE Key_name="IDX_tasks_assignee_employee"');
    assert.equal(index.Column_name, 'assigneeEmployeeId');
  }
  await verify();
  const baselineReadable = run(['--input-type=module', '-e', `
    import db from './dist/database/data-source.js';
    import { Task } from './dist/tasks/task.entity.js';
    await db.initialize();
    try { console.log(await db.getRepository(Task).count()); }
    finally { await db.destroy(); }`], baseline);
  assert.equal(Number(baselineReadable.trim()), before.tasks.count);
  await assert.rejects(db.execute('UPDATE tasks SET assigneeEmployeeId=? LIMIT 1', [randomUUID()]), { code: 'ER_NO_REFERENCED_ROW_2' });
  run(revert);
  const [columns] = await db.query('SHOW COLUMNS FROM tasks');
  assert.equal(columns.some(column => ['assigneeEmployeeId','workflowRevision'].includes(column.Field)), false);
  assert.deepEqual(await fingerprint(db, tables, true), before);
  run(migrate);
  await verify();

  // Simulate an interrupted ledger write after DDL. Restore the pre-DDL schema, then rerun.
  const [[ledger]] = await db.query('SELECT id FROM migrations ORDER BY id DESC LIMIT 1');
  await db.execute('DELETE FROM migrations WHERE id=?', [ledger.id]);
  const { default: source } = await import('../../dist/database/data-source.js');
  await source.initialize();
  const runner = source.createQueryRunner();
  try {
    const migration = source.migrations.at(-1);
    await assert.rejects(migration.up(runner), { code: 'ER_DUP_FIELDNAME' });
    await migration.down(runner);
  } finally {
    await runner.release();
    await source.destroy();
  }
  run(migrate);
  await verify();

  const demo = `rms_ai_demo_007_${randomUUID().slice(0, 8)}`;
  await admin.query(`CREATE DATABASE ${demo} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.query(`GRANT ALL PRIVILEGES ON ${demo}.* TO ?@'127.0.0.1'`, [user]);
  try {
    process.env.DB_DATABASE = demo;
    for (const role of ['PM','OTHER_PM','HR','DEV']) process.env[`DEMO_${role}_PASSWORD`] = password;
    run(migrate);
    const seed007 = ['dist/database/seed-mvp-demo.js','--schema',demo];
    assert.equal(JSON.parse(run(seed007)).status, 'created');
    assert.equal(JSON.parse(run(seed007)).status, 'unchanged');
  } finally {
    process.env.DB_DATABASE = schema;
  }
  evidence.observations.migration = { from: 8, to: 9, legacyTasks: before.tasks.count, allocations: before.project_allocations.count,
    legacyFingerprint: before, foreignKey: 'RESTRICT', index: 'IDX_tasks_assignee_employee', rollback: true, remigrate: true,
    ledgerRecovery: true, snapshotRestore: true, baselineCanReadAfterMigration: true,
    showcaseBaseline009: true, seed007: ['created', 'unchanged'] };
  return seed;
}
