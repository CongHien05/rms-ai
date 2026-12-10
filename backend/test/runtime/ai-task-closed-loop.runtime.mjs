import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { assessmentDateInVietnam } from '../../dist/projects/risk-snapshot.js';
import { start, stop, waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { allocationFixture, dateOffset } from './task-workflow-runtime.mjs';

const migration = 'AddSyntheticTaskClosedLoop1791300000000';
const runMigration = action => ['node_modules/typeorm/cli.js', `migration:${action}`, '-d', 'dist/database/data-source.js', '--transaction', 'each'];
const legacyTables = ['projects', 'sprints', 'tasks', 'employees', 'user_accounts', 'employee_skills',
  'employee_availability', 'project_allocations', 'decision_availability_evidence', 'pm_decisions'];
const legacyColumns = {
  project_allocations: 'id,decisionId,projectId,employeeId,skillId,weekStart,hoursExact,appliedByAccountId,appliedAt',
  decision_availability_evidence: 'decisionId,semantics,availableHoursExact,supportHoursExact',
};

async function legacyFingerprint(db) {
  return Object.fromEntries(await Promise.all(legacyTables.map(async table => {
    const [rows] = await db.query(`SELECT ${legacyColumns[table] ?? '*'} FROM ${table}`);
    return [table, { count: rows.length, hash: createHash('sha256').update(JSON.stringify(rows.map(row => JSON.stringify(row)).sort())).digest('hex') }];
  })));
}

async function setup({ db, admin, user, run, schema, evidence, datadir }) {
  assert.match(schema, /^rms_ai_showcase_008_013_[a-f0-9]+$/);
  delete process.env.RECOMMENDATION_CLOSED_LOOP_ENABLED;
  run(runMigration('run'));
  const seed = JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema]));
  assert.equal(seed.schema, schema);
  const [ledger] = await db.query('SELECT name, timestamp FROM migrations ORDER BY id');
  assert.equal(ledger.length, 11);
  const [[source]] = await db.query("SELECT COUNT(*) AS n FROM user_accounts WHERE email LIKE '%@showcase.rms-ai.invalid'");
  assert.equal(source.n, 4);
  const [[dev]] = await db.query("SELECT employeeId FROM user_accounts WHERE email='dev@showcase.rms-ai.invalid'");
  const legacyDecision = await allocationFixture(db, seed.projectId, dev.employeeId, dateOffset(seed.weekStart, -7));
  await db.query("INSERT INTO decision_availability_evidence VALUES (?, 'remaining-v1', '12e0', '301e-3')", [legacyDecision]);
  const before = await legacyFingerprint(db);
  const bin = resolve(process.env.RMS009_XAMPP_MYSQL, 'bin');
  const connection = ['--protocol=TCP', '--host=127.0.0.1', `--port=${process.env.DB_PORT}`, '--user=root'];
  const backup = execFileSync(resolve(bin, 'mysqldump.exe'), [...connection, '--single-transaction', '--skip-lock-tables', '--hex-blob', schema],
    { windowsHide: true });
  const restore = schema + '_restore';
  await admin.query(`CREATE DATABASE ${restore} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  execFileSync(resolve(bin, 'mysql.exe'), [...connection, `--database=${restore}`], { input: backup, windowsHide: true });
  await admin.query(`USE ${restore}`);
  assert.deepEqual(await legacyFingerprint(admin), before);
  const [restoredLedger] = await admin.query('SELECT name, timestamp FROM migrations ORDER BY id');
  assert.deepEqual(restoredLedger, ledger);
  Object.assign(process.env, {
    RECOMMENDATION_DEMO_ENABLED: 'true', RECOMMENDATION_DEMO_SCHEMA: schema, RECOMMENDATION_CLOSED_LOOP_ENABLED: 'true',
    RECOMMENDATION_GATE3_DATADIR: datadir, RECOMMENDATION_SERVICE_TOKEN: randomBytes(32).toString('base64url'),
  });
  async function verify() {
    const [rows] = await db.query('SELECT name, timestamp FROM migrations ORDER BY id');
    assert.deepEqual(rows.map(row => row.name), [...ledger.map(row => row.name), migration]);
    assert.deepEqual(await legacyFingerprint(db), before);
    const [[legacy]] = await db.query(`SELECT a.aiTaskId, e.taskContext FROM project_allocations a
      JOIN decision_availability_evidence e ON e.decisionId=a.decisionId WHERE a.decisionId=?`, [legacyDecision]);
    assert.deepEqual(legacy, { aiTaskId: null, taskContext: null });
    const [index] = await db.query("SHOW INDEX FROM project_allocations WHERE Key_name='UQ_alloc_ai_task_week'");
    assert.deepEqual(index.map(row => [row.Column_name, row.Non_unique]), [['aiTaskId', 0], ['projectId', 0], ['weekStart', 0]]);
    const [fks] = await db.query(`SELECT CONSTRAINT_NAME, REFERENCED_TABLE_NAME, DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_NAME IN ('FK_alloc_ai_task','FK_task_workflow_task') ORDER BY CONSTRAINT_NAME`);
    assert.deepEqual(fks.map(row => [row.REFERENCED_TABLE_NAME, row.DELETE_RULE]), [['tasks', 'RESTRICT'], ['tasks', 'RESTRICT']]);
    return { ledger: rows, index: index.map(row => row.Column_name), fks };
  }
  run(runMigration('run'));
  await verify();
  run(runMigration('revert'));
  assert.deepEqual(await legacyFingerprint(db), before);
  run(runMigration('run'));
  const healthy = await verify();
  const broken = schema + '_failure';
  await admin.query(`CREATE DATABASE ${broken} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  for (const isolated of [broken, restore]) await admin.query(`GRANT ALL PRIVILEGES ON ${isolated}.* TO ?@'127.0.0.1'`, [user]);
  execFileSync(resolve(bin, 'mysql.exe'), [...connection, `--database=${broken}`], { input: backup, windowsHide: true });
  try {
    process.env.DB_DATABASE = broken;
    process.env.RECOMMENDATION_DEMO_SCHEMA = broken;
    await admin.query(`USE ${broken}`);
    await admin.query('CREATE TABLE task_workflow_events (fixture INT NOT NULL)');
    assert.throws(() => execFileSync(process.execPath, runMigration('run'), {
      encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    }), error => /already exists/i.test(String(error.stderr)));
    const [interrupted] = await admin.query('SELECT name FROM migrations ORDER BY id');
    assert.equal(interrupted.length, 11);
    assert.deepEqual(await legacyFingerprint(admin), before);
    process.env.DB_DATABASE = restore;
    process.env.RECOMMENDATION_DEMO_SCHEMA = restore;
    await admin.query(`USE ${restore}`);
    run(runMigration('run'));
    const [recovered] = await admin.query('SELECT name, timestamp FROM migrations ORDER BY id');
    assert.deepEqual(recovered, healthy.ledger);
    assert.deepEqual(await legacyFingerprint(admin), before);
  } finally {
    process.env.DB_DATABASE = schema;
    process.env.RECOMMENDATION_DEMO_SCHEMA = schema;
  }
  evidence.observations.migration = { ...healthy, source: 'seed-showcase 012, synthetic', datadir,
    host: '127.0.0.1', backupRestore: true, emptyDown: true, migrationAgain: true, legacyDigests: before };
  evidence.observations.migration.partialDdlRecovery = { interruptedLedger: 11, restoredLedger: 12, legacyRetained: true };
  return seed;
}

export function runGate3(mode, scenario) {
  return withRuntime(mode, scenario, {
    root: resolve('../.local/rms013-gate3'), gate3: true, setup, expectedMigrations: 12, testClock: true,
    ports: mode === 'chrome' ? { db: 33355, api: 3055, web: 5235, risk: 8055 } : { db: 33354, api: 3054, web: 5234, risk: 8054 },
  });
}

export async function withRecommendationAi(runtime, scenario) {
  const aiRoot = resolve(runtime.backendRoot, '../ai-service');
  const ai = start(resolve(aiRoot, '.venv/Scripts/python.exe'), ['-B', '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1',
    '--port', String(runtime.ports.risk)], aiRoot);
  try {
    await waitFor(async () => (await fetch(runtime.risk + '/health')).ok, 'FastAPI', ai);
    await scenario(ai);
  } finally {
    await stop(ai);
  }
}

export async function makeRecommendation(runtime, label, candidates = [runtime.devId, runtime.secondDevId]) {
  const { http, db, week } = runtime;
  const { id: project } = (await http('pm', 'POST', '/projects', 201, { name: label })).data;
  const { id: sprint } = (await http('pm', 'POST', `/projects/${project}/sprints`, 201, { name: 'Sprint Gate 3' })).data;
  const { id: skill } = (await http('hr', 'POST', '/skills', 201, { name: label })).data;
  for (let index = 0; index < candidates.length; index++) {
    const employee = candidates[index];
    await http('hr', 'POST', `/employees/${employee}/skills`, 201, { skillId: skill });
    const [existing] = await db.query('SELECT declaredHoursExact, revision FROM employee_availability WHERE employeeId=? AND weekStart=?', [employee, week]);
    await http('hr', 'PATCH', `/employees/${employee}/availability`, 200, {
      weekStart: week, declaredHoursExact: index === 0 ? '32e0' : '17e0',
      expectedDeclaredHoursExact: existing[0]?.declaredHoursExact ?? null, expectedRevision: existing[0]?.revision ?? null,
    });
  }
  const path = `/sprints/${sprint}/tasks`;
  const day = assessmentDateInVietnam(new Date());
  const task = (await http('pm', 'POST', path, 201, { title: label, dueDate: day, estimatedHours: 2.125 })).data;
  const recommendation = `/projects/${project}/ai-task-recommendations`;
  const rankRequest = { taskId: task.id, skillId: skill, expectedRevision: task.workflowRevision, requestId: randomUUID() };
  return { project, sprint, task, skill, path, recommendation, day, rankRequest };
}

export function recordCheckpoint(runtime) {
  return writeFile(resolve(runtime.evidencePath, 'checkpoint.json'), JSON.stringify(runtime.evidence, null, 2) + '\n');
}
