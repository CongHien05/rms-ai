import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { DataSource } from 'typeorm';
import { NestFactory } from '@nestjs/core';
import { createDataSourceOptions } from '../../dist/database/database.config.js';
import { configureApp } from '../../dist/app-config.js';
import { AppModule } from '../../dist/app.module.js';
import { PasswordHasher } from '../../dist/auth/password.js';
import { getAvailabilityWeek } from '../../dist/employees/availability-week.js';
import { OptimizationWorkerService } from '../../dist/projects/optimization/optimization-worker.service.js';
import { loadCase } from '../../dist/projects/optimization/optimization-fixtures.js';
import { runChrome } from './resource-optimization.chrome.mjs';

const origin = 'http://127.0.0.1:5197';
const options = createDataSourceOptions();
assert.equal(options.host, '127.0.0.1');
assert.equal(options.port, 33308);
assert.match(options.database, /^rms_ai_pm006_(?:v2_)?clone$/);
const source = await new DataSource(options).initialize();
const tables = ['employees', 'skills', 'employee_skills', 'projects', 'sprints', 'tasks', 'user_accounts',
  'auth_sessions', 'pm_decisions', 'decision_availability_evidence', 'project_allocations', 'application_results'];
const schema = `rms_ai_pm005_${randomBytes(4).toString('hex')}_clone`;
let db;
let app;

try {
  const [identity] = await source.query('SELECT DATABASE() db, @@port port, @@datadir dir, VERSION() version');
  assert.equal(identity.db, options.database);
  assert.equal(Number(identity.port), 33308);
  assert.equal(resolve(identity.dir).toLowerCase(), resolve('../.local/pm-allocation006/data').toLowerCase());
  assert.match(identity.version, /MariaDB/);
  await source.query(`CREATE DATABASE ${schema}`);
  db = await new DataSource({ ...options, database: schema }).initialize();
  const runner = db.createQueryRunner();
  try {
    await runner.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of tables) {
      const [definition] = await source.query(`SHOW CREATE TABLE ${table}`);
      await runner.query(definition['Create Table']);
    }
  } finally {
    await runner.query('SET FOREIGN_KEY_CHECKS = 1');
    await runner.release();
  }
  assert.equal((await db.query('SHOW TABLES')).length, 12);
  process.env.DB_DATABASE = schema;
  process.env.AUTH_MODE = 'local';
  process.env.AUTH_FRONTEND_ORIGIN = origin;
  process.env.AUTH_TRUSTED_PROXY_IPS = '';
  process.env.WHAT_IF_CONTEXT_SECRET = randomBytes(32).toString('base64url');
  process.env.WHAT_IF_DECISION_SIGNING_KEY = randomBytes(32).toString('base64url');
  app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const back = await app.getUrl();
  const weekStart = getAvailabilityWeek().weekStart;
  const ids = Object.fromEntries(['a','b','c','x','y','z','p','q','browser'].map(name => [name, randomUUID()]));
  const email = role => `${role}${schema}@fixture.invalid`;
  const password = randomBytes(24).toString('base64url');
  const passwordHash = await new PasswordHasher().hash(password);
  await db.query('INSERT INTO employees(id,displayName,availabilityWeekStart,availableHours) VALUES ?',
    [[[ids.a,'005 An',weekStart,0.8],[ids.b,'005 Bình',weekStart,0.2],[ids.c,'005 Chi',weekStart,null]]]);
  const accounts = {};
  for (const [name, role] of [['pm','PM'],['other','PM'],['hr','HR'],['dev','DEV']]) {
    accounts[name] = randomUUID();
    await db.query('INSERT INTO user_accounts(id,email,passwordHash,role,employeeId) VALUES (?,?,?,?,?)',
      [accounts[name], email(name), passwordHash, role, role === 'DEV' ? ids.a : null]);
  }
  await db.query('INSERT INTO skills(id,name) VALUES ?', [[[ids.x,'005 TypeScript'],[ids.y,'005 SQL'],[ids.z,'005 Kiểm thử']]]);
  await db.query('INSERT INTO employee_skills(employeeId,skillId) VALUES ?',
    [[[ids.a,ids.x],[ids.a,ids.y],[ids.b,ids.x],[ids.c,ids.y]]]);
  await db.query('INSERT INTO projects(id,name,pmAccountId) VALUES ?',
    [[[ids.p,'Runtime 005 PM',accounts.pm],[ids.q,'Runtime 005 Other',accounts.other],[ids.browser,'Runtime 005 Browser',accounts.pm]]]);

  const cookies = {};
  let requests = 0;
  async function http(method, path, expected, who, body) {
    requests++;
    const res = await fetch(back + path, { method, headers: {
      'Content-Type': 'application/json', Origin: origin, Cookie: cookies[who] ?? '',
    }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    assert.ok([expected].flat().includes(res.status), `${method} ${path} returned ${res.status}`);
    return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }
  for (const name of Object.keys(accounts)) {
    cookies[name] = (await http('POST','/auth/login',200,name,{ email: email(name), password })).cookie;
  }
  const path = (id, suffix) => `/projects/${id}/${suffix}`;
  const optimize = (id, who, values, status = 200) => http('POST',path(id,'resource-optimizations'),status,who,{
    weekStart, demands: values.map(([skillId,requestedHoursExact]) => ({ skillId,requestedHoursExact })),
  });
  async function simulate(id, who, skillId, context, employeeId, supportHours, supportHoursExact) {
    return (await http('POST',path(id,'simulations'),200,who,{
      runId: randomUUID(), scenario: { employeeId, skillId, weekStart, requiredHours: context.requiredHours,
        recommendationContext: context.recommendationContext, supportHours, supportHoursExact },
    })).body.decisionEvidence;
  }
  async function accept(id, who, evidence, status = 201) {
    return (await http('POST',path(id,'decisions'),status,who,{ ...evidence, decision: 'ACCEPT' })).body;
  }
  const apply = (id, who, decision, status = 201) => http('POST',path(id,`decisions/${decision.id}/apply`),status,who,{});
  async function recommend(id, who, skillId, requiredHours) {
    const result = await http('POST',path(id,'resource-recommendations'),200,who,{ skillId, weekStart, requiredHours });
    return { ...result.body.candidates.find(candidate => candidate.employeeId === ids.a), requiredHours };
  }
  async function fingerprint() {
    return Promise.all(tables.filter(table => table !== 'auth_sessions').map(async table => {
      const rows = await db.query(`SELECT * FROM ${table}`);
      return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
    }));
  }

  const external = await recommend(ids.q,'other',ids.x,0.1);
  const extDecision = await accept(ids.q,'other',await simulate(ids.q,'other',ids.x,external,ids.a,0.1,'1e-1'));
  await apply(ids.q,'other',extDecision);
  const demands = [[ids.x,'6e-1'],[ids.y,'3e-1'],[ids.z,'1e-1']];
  const before = await fingerprint();
  const optimized = (await optimize(ids.p,'pm',demands)).body;
  assert.equal(optimized.totals.fulfilledUnits,'9');
  assert.equal(optimized.skills.find(row => row.skillId === ids.x).suggestions.length,2);
  assert.ok(optimized.skills.find(row => row.skillId === ids.y).dataStates.includes('MISSING'));
  assert.equal(optimized.skills.find(row => row.skillId === ids.z).unmetHoursExact,'1e-1');
  assert.ok(!JSON.stringify(optimized).includes(ids.q));
  for (const role of ['other','hr','dev']) await optimize(ids.p,role,demands,403);
  assert.deepEqual(await fingerprint(),before);

  const x = optimized.skills.find(row => row.skillId === ids.x).suggestions.find(row => row.employeeId === ids.a);
  const y = optimized.skills.find(row => row.skillId === ids.y).suggestions[0];
  const first = await accept(ids.p,'pm',await simulate(ids.p,'pm',ids.x,x.whatIfContext,ids.a,x.whatIfContext.supportHours,x.supportHoursExact));
  const oldEvidence = await simulate(ids.p,'pm',ids.y,y.whatIfContext,ids.a,y.whatIfContext.supportHours,y.supportHoursExact);
  const oldDecision = await accept(ids.p,'pm',await simulate(ids.p,'pm',ids.y,y.whatIfContext,ids.a,y.whatIfContext.supportHours,y.supportHoursExact));

  const applyPath = path(ids.p,`decisions/${first.id}/apply`);
  const proxy = createServer((incoming,response) => {
    const upstream = request(back + applyPath,{ method: 'POST', headers: incoming.headers }, reply => {
      reply.resume();
      reply.once('end', () => response.destroy());
    });
    upstream.once('error', () => response.destroy());
    incoming.pipe(upstream);
  });
  proxy.listen(0,'127.0.0.1');
  await once(proxy,'listening');
  try {
    await assert.rejects(fetch(`http://127.0.0.1:${proxy.address().port}`, { method: 'POST', body: '{}',
      headers: { Cookie: cookies.pm, Origin: origin, 'Content-Type': 'application/json' } }));
  } finally { await new Promise(done => proxy.close(done)); }
  const applied = (await http('GET',applyPath,200,'pm')).body;
  assert.equal(applied.status,'APPLIED');
  assert.equal((await apply(ids.p,'pm',first,200)).body.id,applied.id);
  assert.equal((await accept(ids.p,'pm',oldEvidence,409)).code,'STALE_SIMULATION');
  assert.equal((await apply(ids.p,'pm',oldDecision,409)).body.code,'STALE_ALLOCATION');
  const remainder = (await optimize(ids.p,'pm',[[ids.x,'2e-1'],[ids.y,'3e-1']])).body;
  assert.equal(remainder.totals.fulfilledUnits,'5');

  const fresh = await recommend(ids.p,'pm',ids.y,0.3);
  const concurrent = await accept(ids.p,'pm',await simulate(ids.p,'pm',ids.y,fresh,ids.a,0.3,'3e-1'));
  const pair = await Promise.all([apply(ids.p,'pm',concurrent,[200,201]),apply(ids.p,'pm',concurrent,[200,201])]);
  assert.deepEqual(pair.map(value => value.status).sort(),[200,201]);
  assert.equal(pair[0].body.id,pair[1].body.id);

  const crossEmployee = randomUUID(), crossSkill = randomUUID();
  await db.query('INSERT INTO employees(id,displayName,availabilityWeekStart,availableHours) VALUES (?,?,?,?)',
    [crossEmployee,'005 Cross',weekStart,0.5]);
  await db.query('INSERT INTO skills(id,name) VALUES (?,?)',[crossSkill,'005 Cross Skill']);
  await db.query('INSERT INTO employee_skills(employeeId,skillId) VALUES (?,?)',[crossEmployee,crossSkill]);
  const crossDecisions = await Promise.all([[ids.p,'pm'],[ids.q,'other']].map(async ([project,who]) => {
    const plan = (await optimize(project,who,[[crossSkill,'4e-1']])).body;
    const suggestion = plan.skills[0].suggestions[0];
    return accept(project,who,await simulate(project,who,crossSkill,suggestion.whatIfContext,crossEmployee,0.4,'4e-1'));
  }));
  const cross = await Promise.all([apply(ids.p,'pm',crossDecisions[0],[201,409]),apply(ids.q,'other',crossDecisions[1],[201,409])]);
  assert.deepEqual(cross.map(value => value.status).sort(),[201,409]);
  assert.equal(cross.find(value => value.status === 409).body.code,'INSUFFICIENT_AVAILABILITY');

  const beforeTimeout = await fingerprint();
  const worker = app.get(OptimizationWorkerService);
  const startWorker = worker.startWorker.bind(worker);
  const hung = [];
  worker.startWorker = () => {
    const thread = new Worker('for (;;) {}',{ eval: true });
    hung.push(thread);
    return thread;
  };
  const firstTimeout = optimize(ids.p,'pm',demands,503);
  const otherTimeout = optimize(ids.q,'other',demands,503);
  for (let i = 0; hung.length < 2 && i < 100; i++) await new Promise(done => setTimeout(done,10));
  assert.equal(hung.length,2);
  assert.equal((await optimize(ids.p,'pm',demands,503)).body.code,'OPTIMIZATION_BUSY');
  assert.equal((await http('GET','/health',200,'pm')).body.status,'ok');
  assert.deepEqual((await Promise.all([firstTimeout,otherTimeout])).map(value => value.body.code),['OPTIMIZATION_TIMEOUT','OPTIMIZATION_TIMEOUT']);
  assert.ok(hung.every(thread => thread.threadId === -1));
  worker.startWorker = startWorker;
  await optimize(ids.p,'pm',demands);
  assert.deepEqual(await fingerprint(),beforeTimeout);

  const graph = loadCase(500,30,true);
  const perfSkills = graph.demand.map(() => randomUUID());
  const perfEmployees = graph.capacity.map(() => randomUUID());
  await db.query('INSERT INTO skills(id,name) VALUES ?', [perfSkills.map((id,j) => [id,'Bench 005 Skill ' + j])]);
  await db.query('INSERT INTO employees(id,displayName,availabilityWeekStart,availableHours) VALUES ?',
    [perfEmployees.map((id,i) => [id,'Bench 005 Employee ' + String(i).padStart(3,'0'),weekStart,Number(graph.capacity[i])])]);
  const links = graph.eligible.flatMap((group,j) => group.map(i => [perfEmployees[i],perfSkills[j]]));
  for (let i=0; i<links.length; i+=2000) await db.query('INSERT INTO employee_skills(employeeId,skillId) VALUES ?', [links.slice(i,i+2000)]);
  const perfInput = perfSkills.map((id,j) => [id,graph.demand[j]]);
  const measurements = [];
  const warmup = 10, samples = 50;
  for (let i=0; i<warmup+samples; i++) {
    const t = performance.now();
    await optimize(ids.p,'pm',perfInput);
    if (i >= warmup) measurements.push(performance.now()-t);
  }
  measurements.sort((a,b) => a-b);
  const q = n => Number(measurements[Math.ceil(n*samples)-1].toFixed(2));
  if (process.env.PM005_CHROME_PATH) {
    const employeeA = randomUUID(), employeeB = randomUUID(), skillX = randomUUID(), skillY = randomUUID();
    await db.query('INSERT INTO employees(id,displayName,availabilityWeekStart,availableHours) VALUES ?',
      [[[employeeA,'Browser An',weekStart,0.7],[employeeB,'Browser Bình',weekStart,0.2]]]);
    await db.query('INSERT INTO skills(id,name) VALUES ?', [[[skillX,'Browser TypeScript'],[skillY,'Browser SQL']]]);
    await db.query('INSERT INTO employee_skills(employeeId,skillId) VALUES ?',
      [[[employeeA,skillX],[employeeA,skillY],[employeeB,skillX]]]);
    await runChrome({ back, origin, cookie: cookies.pm, project: ids.browser, weekStart });
    const [appliedByUi] = await db.query('SELECT hoursExact FROM project_allocations WHERE projectId=?',[ids.browser]);
    assert.ok(['2e-1','3e-1','4e-1'].includes(appliedByUi?.hoursExact));
  }
  console.log(JSON.stringify({ schema, mariadb: identity.version, tables: tables.length, requests,
    browser: Boolean(process.env.PM005_CHROME_PATH), api: { employees: 500, demands: 30, edges: links.length,
      warmup, samples, p50: q(.5), p95: q(.95), max: q(1), target: 1500, pass: q(.95) <= 1500 },
    stale: true, noWrites: true, reconciled: true, concurrent: true, crossProjectConcurrent: true, workersTerminated: true }));
  assert.ok(q(.95) <= 1500, 'API p95 exceeded approved threshold');
} finally {
  await app?.close();
  await db?.destroy();
  await source.destroy();
}
