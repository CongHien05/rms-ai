import 'reflect-metadata';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { NestFactory } from '@nestjs/core';
import { createConnection } from 'mysql2/promise';
import { DataSource } from 'typeorm';
import { AppModule } from '../../dist/app.module.js';
import { configureApp } from '../../dist/app-config.js';
import { PasswordHasher } from '../../dist/auth/password.js';
import { AvailabilityUpdateService } from '../../dist/employees/availability-update.service.js';
import { getAvailabilityWeek } from '../../dist/employees/availability-week.js';
import { ProjectAllocationsService } from '../../dist/projects/allocations/project-allocations.service.js';
import { AiTaskRecommendationService } from '../../dist/projects/ai-task-recommendation.service.js';
import { TaskWriter } from '../../dist/tasks/task-writer.service.js';
import { TasksService } from '../../dist/tasks/tasks.service.js';

export function start(file, args, cwd, env = process.env) {
  const child = spawn(file, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { child.log = (child.log + data).slice(-6000); });
  child.on('error', error => { child.log += error.message; });
  return child;
}

export async function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const done = once(child, 'exit');
  child.kill();
  await Promise.race([done, delay(2500)]);
}

export async function waitFor(check, label, child) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      if (error instanceof assert.AssertionError) throw error;
    }
    if (child?.exitCode != null) break;
    await delay(150);
  }
  throw new Error(`Timeout ${label} ${child?.log ?? ''}`);
}

// These hooks instrument the real QueryRunner in the test-only Nest process.
// Tagged traffic is accepted only by this disposable harness on loopback.
function instrument(app, useTestClock = false) {
  const tagged = new AsyncLocalStorage();
  const hooks = new Map();
  const RealDate = globalThis.Date;
  if (useTestClock) {
    const allocationClock = new AsyncLocalStorage();
    const allocations = app.get(ProjectAllocationsService);
    const apply = allocations.apply.bind(allocations);
    allocations.apply = (...args) => allocationClock.run(hooks.get(tagged.getStore())?.now, () => apply(...args));
    const writer = app.get(TaskWriter);
    const run = writer.run.bind(writer);
    writer.run = (...args) => allocationClock.run(hooks.get(tagged.getStore())?.taskNow, () => run(...args));
    const tasks = app.get(TasksService);
    const assignmentWeek = tasks.currentWeekStart.bind(tasks);
    tasks.currentWeekStart = () => hooks.get(tagged.getStore())?.assignmentWeek?.() ?? assignmentWeek();
    const recommendation = app.get(AiTaskRecommendationService);
    const rank = recommendation.rank.bind(recommendation);
    const whatIf = recommendation.whatIf.bind(recommendation);
    recommendation.rank = (...args) => allocationClock.run(hooks.get(tagged.getStore())?.rankingNow, () => rank(...args));
    recommendation.whatIf = (...args) => allocationClock.run(hooks.get(tagged.getStore())?.rankingNow, () => whatIf(...args));
    globalThis.Date = class extends RealDate {
      constructor(...args) {
        const simulated = args.length ? undefined : allocationClock.getStore()?.();
        super(...(simulated === undefined ? args : [simulated]));
      }
      static now() { return allocationClock.getStore()?.() ?? RealDate.now(); }
    };
  }
  app.use((req, _res, next) => tagged.run(req.headers['x-rms009-test'], next));
  const source = app.get(DataSource);
  const create = source.createQueryRunner.bind(source);
  source.createQueryRunner = (...args) => {
    const runner = create(...args);
    const hook = hooks.get(tagged.getStore());
    if (!hook || runner.__rms009Hooked) return runner;
    runner.__rms009Hooked = true;
    const query = runner.query.bind(runner);
    runner.query = async (...args) => {
      const [sql] = args;
      const employeeLock = /\bFROM\s+`?employees`?\s/i.test(sql) && /\bFOR UPDATE\b/i.test(sql);
      await hook.beforeQuery?.(sql);
      if (employeeLock) await hook.beforeEmployeeLock?.();
      const result = await query(...args);
      if (employeeLock) await hook.afterEmployeeLock?.(query);
      await hook.afterQuery?.(sql);
      return result;
    };
    if (hook.commit) {
      const commit = runner.commitTransaction.bind(runner);
      runner.commitTransaction = () => hook.commit(commit);
    }
    if (hook.lockTimeout) {
      const startTransaction = runner.startTransaction.bind(runner);
      runner.startTransaction = async (...args) => {
        await startTransaction(...args);
        await query('SET SESSION innodb_lock_wait_timeout = 1');
      };
      const release = runner.release.bind(runner);
      runner.release = async () => {
        await query('SET SESSION innodb_lock_wait_timeout = DEFAULT');
        await release();
      };
    }
    return runner;
  };
  const updates = app.get(AvailabilityUpdateService);
  const currentWeek = updates.currentWeekStart.bind(updates);
  updates.currentWeekStart = () => hooks.get(tagged.getStore())?.week?.() ?? currentWeek();
  return { hooks, restore: () => { if (useTestClock) globalThis.Date = RealDate; } };
}

export async function withRuntime(mode, scenario, options = {}) {
  const root = await realpath(resolve(options.root ?? process.env.RMS009_RUN_DIR ?? '.'));
  assert.match(root.replaceAll('\\', '/'), /\/\.local\/(?:mvp009\/gate3-[a-z0-9]+|mvp010\/gate3-[a-z0-9-]+|mvp01[12]\/gate3|rms013-gate3)$/i);
  if (options.gate3) assert.equal(root, await realpath(resolve('../.local/rms013-gate3')));
  const dbName = options.compatibility ? 'db-compat' : mode === 'chrome' ? 'db-chrome' : mode === 'migration' ? 'db-migration' : 'db';
  const datadir = await realpath(resolve(root, dbName));
  assert.equal(datadir, resolve(root, dbName));
  const evidencePath = resolve(root, 'evidence', options.compatibility ? 'compatibility' : mode);
  await mkdir(evidencePath, { recursive: true });
  const backendRoot = process.cwd();
  assert.ok(process.env.RMS009_XAMPP_MYSQL, 'Set RMS009_XAMPP_MYSQL to the XAMPP MariaDB installation.');
  const xampp = await realpath(process.env.RMS009_XAMPP_MYSQL);
  const ports = options.ports ?? (mode === 'chrome' ? { db: 33330, api: 3030, web: 5200, risk: 8030 }
    : { db: 33329, api: 3029, web: 5199, risk: 8029 });
  const host = '127.0.0.1';
  const base = `http://${host}:${ports.api}`;
  const origin = `http://${host}:${ports.web}`;
  const risk = `http://${host}:${ports.risk}`;
  const schema = `rms_ai_showcase_${options.gate3 ? '008_013' : options.root ? '008_010' : '008_009'}_${randomBytes(6).toString('hex')}`;
  const secret = () => randomBytes(32).toString('base64url');
  const password = secret();
  const rootConfig = { host, port: ports.db, user: 'root', password: '', connectTimeout: 1800 };
  const mysql = start(resolve(xampp, 'bin/mysqld.exe'), ['--no-defaults', `--basedir=${xampp}`, `--datadir=${datadir}`,
    `--bind-address=${host}`, `--port=${ports.db}`, '--console'], root);
  let admin, db, app, restoreClock, ownsServer = false;
  const evidence = { mode, schema, ports, observations: {} };
  try {
    admin = await waitFor(() => createConnection(rootConfig), 'MariaDB isolated start', mysql);
    const [[server]] = await admin.query('SELECT @@port AS port, @@datadir AS datadir, VERSION() AS version');
    assert.equal(Number(server.port), ports.db);
    assert.equal((await realpath(server.datadir)).toLowerCase(), datadir.toLowerCase());
    assert.match(server.version, /MariaDB/);
    ownsServer = true;
    evidence.mariadb = server.version;
    await admin.query(`CREATE DATABASE ${schema} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    const user = `demo009_${randomBytes(5).toString('hex')}`;
    const dbPassword = secret();
    await admin.query("CREATE USER ?@'127.0.0.1' IDENTIFIED BY ?", [user, dbPassword]);
    await admin.query(`GRANT ALL PRIVILEGES ON ${schema}.* TO ?@'127.0.0.1'`, [user]);
    const config = {
      DB_HOST: host, DB_PORT: String(ports.db), DB_DATABASE: schema, DB_USERNAME: user, DB_PASSWORD: dbPassword,
      AUTH_MODE: 'local', AUTH_FRONTEND_ORIGIN: origin, AUTH_TRUSTED_PROXY_IPS: '',
      AI_SERVICE_URL: risk, RISK_SERVICE_TOKEN: secret(), WHAT_IF_CONTEXT_SECRET: secret(), WHAT_IF_DECISION_SIGNING_KEY: secret(),
      SHOWCASE_PM_PASSWORD: password, SHOWCASE_OTHER_PM_PASSWORD: password, SHOWCASE_HR_PASSWORD: password, SHOWCASE_DEV_PASSWORD: password,
    };
    Object.assign(process.env, config);
    const dbConfig = { ...rootConfig, user, password: dbPassword, database: schema };
    db = await createConnection(dbConfig);
    const [[target]] = await db.query('SELECT DATABASE() AS name');
    assert.equal(target.name, schema);
    const run = (args, cwd = backendRoot) => execFileSync(process.execPath, args, { cwd, encoding: 'utf8', windowsHide: true });
    const baselineSeed = await options.setup?.({ db, admin, user, run, schema, evidence, backendRoot, password, datadir });
    run(['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js', '--transaction', 'each']);
    const seed = baselineSeed ?? JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema]).trim());
    assert.equal(seed.schema, schema);
    const [[migrationCount]] = await db.query('SELECT COUNT(*) AS n FROM migrations');
    assert.equal(Number(migrationCount.n), options.expectedMigrations ?? 9);
    const [engines] = await db.execute(
      "SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME IN ('employees','project_allocations','employee_skills')", [schema]);
    assert.equal(engines.length, 3);
    assert.ok(engines.every(row => row.ENGINE === 'InnoDB'));
    const [indexes] = await db.query('SHOW INDEX FROM project_allocations WHERE Key_name = "IDX_alloc_employee_week"');
    assert.deepEqual(indexes.map(row => row.Column_name), ['employeeId','weekStart']);

    const email = role => `${role}@showcase.rms-ai.invalid`;
    const [[dev]] = await db.execute('SELECT employeeId FROM user_accounts WHERE email=?', [email('dev')]);
    const [[second]] = await db.execute('SELECT id FROM employees WHERE id<>? ORDER BY displayName LIMIT 1', [dev.employeeId]);
    const hash = await new PasswordHasher().hash(password);
    await db.execute('INSERT INTO user_accounts (id,email,role,employeeId,passwordHash) VALUES (?,?,?,?,?),(?,?,?,?,?)',
      [randomUUID(), email('dev-other'), 'DEV', second.id, hash, randomUUID(), email('hr-other'), 'HR', null, hash]);
    const [[pmOther]] = await db.execute('SELECT id FROM user_accounts WHERE email=?', [email('pm-other')]);
    const [[otherProject]] = await db.execute('SELECT id FROM projects WHERE pmAccountId=?', [pmOther.id]);
    const week = getAvailabilityWeek().weekStart;
    assert.equal(week, seed.weekStart);
    app = await NestFactory.create(AppModule, { logger: ['error'] });
    configureApp(app);
    const { hooks, restore } = instrument(app, options.testClock);
    restoreClock = restore;
    await app.listen(ports.api, host);
    const sessions = new Map();
    async function http(role, method, path, expected, payload, headers = {}) {
      const response = await fetch(base + path, {
        method, headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: sessions.get(role) ?? '', ...headers },
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
        signal: AbortSignal.timeout(18000),
      }).catch(error => { throw new Error(`${role} ${method} ${path} failed: ${error.message}`, { cause: error }); });
      const text = await response.text();
      const data = text ? JSON.parse(text) : null;
      assert.ok([expected].flat().includes(response.status), `${role} ${method} ${path} returned ${response.status} ${data?.code ?? data?.message ?? ''}`);
      if (path === '/auth/login') sessions.set(role, response.headers.get('set-cookie').split(';')[0]);
      return { data, status: response.status, cache: response.headers.get('cache-control') };
    }
    for (const role of ['hr','hr-other','pm','pm-other','dev','dev-other']) {
      await http(role, 'POST', '/auth/login', 200, { email: email(role), password });
    }
    evidence.migrations = Number(migrationCount.n);
    try {
      await scenario({ root, dataDirectory: datadir, evidencePath, evidence, backendRoot, ports, base, origin, risk, config,
        email, password, projectId: seed.projectId, otherProjectId: otherProject.id, week, devId: dev.employeeId,
        secondDevId: second.id, app, db, admin, hooks, http, connect: () => createConnection(dbConfig) });
    } catch (error) {
      if (options.root) await writeFile(resolve(evidencePath, 'partial-result.json'), JSON.stringify(evidence, null, 2) + '\n');
      throw error;
    }
    await writeFile(resolve(evidencePath, 'result.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log(`PASS ${mode} ${schema} on ${server.version}`);
  } finally {
    restoreClock?.();
    await app?.close();
    await db?.end();
    if (ownsServer) await admin.query('SHUTDOWN').catch(() => {});
    await admin?.end().catch(() => {});
    await stop(mysql);
  }
}
