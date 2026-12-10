import { writeFileSync } from 'node:fs';
import { openAuthApp } from './auth-http-fixture.js';
import { devId, fixtureCookie, hrId, pmId, secondPmId, testOrigin } from './auth-test-fixtures.js';
import { featureSchemaVersion, modelDigest, modelVersion } from '../src/projects/recommendation-inference.client.js';
import { workloadRatio } from '../src/projects/ai-task-recommendation.service.js';
import { decimalFromNumber } from '../src/employees/decimal-hours.js';

const id = (offset: number) => `a0000000-0000-4000-8000-${String(offset).padStart(12, '0')}`;
const projectId = id(1);
const taskId = id(2);
const skillId = id(3);
const requestId = id(4);
const alpha = id(10);
const beta = id(11);
const schema = 'rms_ai_showcase_008_http_fixture';
const path = `/projects/${projectId}/ai-task-recommendations`;
const request = { taskId, skillId, requestId, expectedRevision: 1 };
const liveUrl = process.env.RMS013_LIVE_AI_URL;
type Batch = { requestId: string; candidates: Record<string, number>[] };
type FixtureEmployee = {
  id: string; displayName: string; devAccountId: string | null; skillMatch: boolean; sameProjectAllocation: boolean;
  declaredHoursExact: string | null; hours: string | null; activeTasks: number;
};
function employee(offset: number, extra: Partial<FixtureEmployee> = {}): FixtureEmployee {
  return {
    id: id(offset), displayName: `Synthetic ${offset}`, devAccountId: id(offset + 1000),
    skillMatch: true, sameProjectAllocation: false, declaredHoursExact: '24e0', hours: null,
    activeTasks: 0, ...extra,
  };
}

async function fixture() {
  const task = { workflowRevision: 1, estimatedHours: 12, deadline: '2026-12-10',
    status: 'TODO', assigneeEmployeeId: null as string | null };
  const employees = [
    employee(10, { displayName: 'FE synthetic Alpha', declaredHoursExact: '4e1', hours: '14e0', activeTasks: 7 }),
    employee(11, { displayName: 'FE synthetic Beta', hours: '4e0', activeTasks: 1 }),
    employee(12, { declaredHoursExact: null }),
    employee(13, { declaredHoursExact: '12e0', hours: '12e0' }),
    employee(14, { declaredHoursExact: '1e1', hours: '12e0' }),
    employee(15, { declaredHoursExact: '119999999999999999999999999e-25' }),
    employee(16, { skillMatch: false }),
    employee(17, { devAccountId: null }),
    employee(18, { sameProjectAllocation: true }),
  ];
  const query = vi.fn((sql: string, args: unknown[]) => {
    if (sql.startsWith('SELECT pmAccountId FROM projects')) return args[0] === projectId ? [{ pmAccountId: pmId }] : [];
    if (sql.includes('FROM tasks t JOIN sprints')) return args[0] === taskId ? [task] : [];
    if (sql.startsWith('SELECT id FROM skills')) return args[0] === skillId ? [{ id: skillId }] : [];
    if (sql.includes('EXISTS(SELECT 1 FROM project_allocations')) return employees;
    if (sql.includes('LEFT JOIN employee_availability')) {
      const [week, ids] = args as [string, string[]];
      return employees.filter(row => ids.includes(row.id)).map(row => ({ ...row, weekStart: week, revision: 1 }));
    }
    if (sql.startsWith('SELECT assigneeEmployeeId, COUNT(*)')) {
      expect(args[1]).toBe(taskId);
      expect(sql).toContain("'TODO', 'IN_PROGRESS', 'BLOCKED'");
      return employees.filter(row => row.activeTasks).map(row => ({ assigneeEmployeeId: row.id, activeTaskCount: row.activeTasks }));
    }
    throw new Error('Unexpected database operation in read-only integration fixture.');
  });
  const state = await openAuthApp(false, undefined, undefined, { schema, query });
  vi.stubEnv('RECOMMENDATION_DEMO_ENABLED', 'true');
  vi.stubEnv('RECOMMENDATION_DEMO_SCHEMA', schema);
  vi.stubEnv('RECOMMENDATION_SERVICE_TOKEN', Buffer.from(Array.from({ length: 32 }, (_, n) => n)).toString('base64url'));
  vi.stubEnv('AI_SERVICE_URL', liveUrl || 'http://127.0.0.1:8001');
  return {
    ...state, task, employees, query,
    post: (actor = pmId, body: Record<string, unknown> = request) =>
      state.client.post(path).set('Origin', testOrigin).set('Cookie', fixtureCookie(actor)).send(body),
  };
}

function upstream(batch: Batch, options: { sameScore?: boolean } = {}) {
  return { requestId: batch.requestId, trainingSource: 'SYNTHETIC', featureSchemaVersion,
    modelVersion, provenanceId: modelDigest, predictions: [1, 0].map(candidateKey => {
      const probability = options.sameScore ? 0.5 : 0.5 + 0.25 * candidateKey;
      return { candidateKey, status: 'SCORED', probability, explanation: {
        kind: 'MEAN_TREE_PATH', basis: 'RAW_PROBABILITY', baseValue: 0.5, rawValue: probability,
        factors: [{ feature: 'activeTaskCount', contribution: probability - 0.5 }],
      } };
    }) };
}

function mockInference(build = (batch: Batch) => upstream(batch)) {
  const mock = vi.fn(async (_url: string, options: RequestInit) =>
    Response.json(build(JSON.parse(String(options.body)) as Batch)));
  vi.stubGlobal('fetch', mock);
  return mock;
}

const originalFetch = globalThis.fetch;
let state: Awaited<ReturnType<typeof fixture>>;

beforeEach(async () => {
  vi.setSystemTime(new Date('2026-12-07T05:00:00Z'));
  state = await fixture();
});

afterEach(async () => {
  await state.app.close();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it('permits only the authenticated PM owner and rejects client-supplied features', async () => {
  const fetch = mockInference();
  await state.client.post(path).set('Origin', testOrigin).send(request).expect(401);
  for (const actor of [secondPmId, hrId, devId]) await state.post(actor).expect(403);
  await state.post(pmId, { ...request, probability: 0.9 }).expect(400);
  await state.post(pmId, { ...request, taskId: id(99) }).expect(404);
  vi.stubEnv('RECOMMENDATION_DEMO_SCHEMA', 'rms_ai_showcase_008_other');
  await state.post().expect(503);
  expect(fetch).not.toHaveBeenCalled();
});

it('extracts the exact eligible pool and five locked features, then ranks mapped candidates', async () => {
  const fetch = mockInference();
  const response = await state.post().expect(200).expect('Cache-Control', 'no-store');
  const body = response.body;
  const outbound = JSON.parse(String(fetch.mock.calls[0][1].body));
  expect(outbound).toEqual({ requestId, featureSchemaVersion, candidates: [
    { candidateKey: 0, estimatedHours: 12, daysUntilDeadline: 3, remainingHours: 26, workloadRatio: 0.35, activeTaskCount: 7 },
    { candidateKey: 1, estimatedHours: 12, daysUntilDeadline: 3, remainingHours: 20, workloadRatio: 0.166667, activeTaskCount: 1 },
  ] });
  expect(body.outcome).toBe('ML_RANKED');
  expect(body.model).toMatchObject({ modelVersion, trainingSource: 'SYNTHETIC' });
  expect(body.exclusions).toMatchObject({
    SKILL_MISMATCH: 1, DEV_INACTIVE: 1, MISSING_DECLARATION: 1, EXHAUSTED: 1,
    OVER_ALLOCATED: 1, INSUFFICIENT_HOURS: 1, ALLOCATION_AMBIGUITY: 1,
  });
  expect(body.candidates.map((row: { employeeId: string; score: number }) => [row.employeeId, row.score]))
    .toEqual([[beta, 0.75], [alpha, 0.5]]);
  expect(body.candidates.every((row: { selectionReceipt: unknown }) => row.selectionReceipt === null)).toBe(true);
  expect(body.handoff).toBe('REVIEW_PENDING');
  expect(state.query.mock.calls.every(([sql]) => /^\s*SELECT\b/i.test(sql))).toBe(true);
  expect(state.taskWrites).not.toHaveBeenCalled();
  await state.client.post(path + '/what-if').set('Cookie', fixtureCookie(pmId))
    .set('Origin', testOrigin).send({ runId: requestId, selectionReceipt: 'ai-selection-v1.Zg.' + 'x'.repeat(43) }).expect(503);
});

it('rejects ineligible Task snapshots and mismatched revisions before inference', async () => {
  const fetch = mockInference();
  await state.post(pmId, { ...request, expectedRevision: 2 }).expect(409);
  for (const bad of [{ status: 'DONE' }, { assigneeEmployeeId: alpha }, { deadline: '2026-12-14' },
    { deadline: null }, { estimatedHours: 0 }]) {
    const original = { ...state.task };
    Object.assign(state.task, bad);
    await state.post().expect(422);
    Object.assign(state.task, original);
  }
  expect(fetch).not.toHaveBeenCalled();
});

it('uses exact hours as tie-break and emits a labeled fallback without fabricated fields', async () => {
  mockInference(batch => upstream(batch, { sameScore: true }));
  const ranked = await state.post().expect(200);
  expect(ranked.body.candidates[0].employeeId).toBe(alpha);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));
  const fallback = await state.post().expect(200);
  expect(fallback.body).toMatchObject({ outcome: 'RULE_BASED_FALLBACK', model: null, eligibleCount: 2,
    candidates: [
      { employeeId: alpha, source: 'RULE_BASED', score: null, explanation: { kind: 'BUSINESS_RULE' } },
      { employeeId: beta, source: 'RULE_BASED', score: null, explanation: { kind: 'BUSINESS_RULE' } },
    ] });
});

it('discards missing, duplicate, unexpected, oversized and incorrectly explained upstream predictions', async () => {
  const invalid = [
    (data: ReturnType<typeof upstream>) => { data.predictions.pop(); return data; },
    (data: ReturnType<typeof upstream>) => { data.predictions[0].candidateKey = 0; return data; },
    (data: ReturnType<typeof upstream>) => { data.predictions[0].candidateKey = 88; return data; },
    (data: ReturnType<typeof upstream>) => { data.predictions[0].probability = 1.5; return data; },
    (data: ReturnType<typeof upstream>) => { data.predictions[0].explanation.rawValue = 0.1; return data; },
    (data: ReturnType<typeof upstream>) => ({ ...data, provenanceId: 'unexpected-model' }),
    (data: ReturnType<typeof upstream>) => ({ ...data, oversized: 'A'.repeat(256 * 1024) }),
  ];
  for (const alter of invalid) {
    vi.stubGlobal('fetch', vi.fn(async (_url, options: RequestInit) =>
      Response.json(alter(upstream(JSON.parse(String(options.body)) as Batch)))));
    const response = await state.post().expect(200);
    expect(response.body.outcome).toBe('RULE_BASED_FALLBACK');
    expect(response.body.reason).toBe('INVALID_MODEL_RESPONSE');
  }
});

it('reports empty and over-limit pools without calling inference', async () => {
  const fetch = mockInference();
  state.employees.splice(0, 2);
  const empty = await state.post().expect(200);
  expect(empty.body).toMatchObject({ outcome: 'NO_ELIGIBLE_CANDIDATE', eligibleCount: 0 });
  state.employees.push(...Array.from({ length: 101 }, (_, i) => employee(i + 100)));
  const limited = await state.post().expect(200);
  expect(limited.body).toMatchObject({ outcome: 'CANDIDATE_LIMIT', eligibleCount: 101, candidates: [] });
  expect(fetch).not.toHaveBeenCalled();
});

it('invalidates results when the Task, DEV, capacity or Vietnam week changes during inference', async () => {
  for (const mutation of [
    () => { state.task.workflowRevision++; },
    () => { state.task.assigneeEmployeeId = alpha; },
    () => { state.task.status = 'IN_PROGRESS'; },
    () => { state.task.deadline = '2026-12-11'; },
    () => { state.employees[0].devAccountId = null; },
    () => { state.employees[0].hours = '15e0'; },
  ]) {
    const originalTask = { ...state.task };
    const originalEmployee = { ...state.employees[0] };
    mockInference(batch => { mutation(); return upstream(batch); });
    const response = await state.post().expect(409);
    expect(response.body.code).toBe('STALE_TASK_CONTEXT');
    Object.assign(state.task, originalTask);
    Object.assign(state.employees[0], originalEmployee);
  }
  vi.setSystemTime(new Date('2026-12-13T16:59:59Z'));
  for (const session of state.sessions.values()) {
    if (session.accountId === pmId) session.expiresAt = new Date(Date.now() + 3_600_000);
  }
  state.task.deadline = '2026-12-13';
  mockInference(batch => { vi.setSystemTime(new Date('2026-12-13T17:00:00Z')); return upstream(batch); });
  const rolled = await state.post().expect(409);
  expect(rolled.body.code).toBe('WEEK_ROLLOVER');
});

it('ranks only legitimately scored candidates when a complete response includes an unscored result', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url, options: RequestInit) => {
    const data = upstream(JSON.parse(String(options.body)) as Batch);
    return Response.json({ ...data, predictions: [data.predictions[0], {
      candidateKey: 0, status: 'UNSCORED', probability: null, explanation: null, reason: 'OUTSIDE_MODEL_SUPPORT',
    }] });
  }));
  const response = await state.post().expect(200);
  expect(response.body).toMatchObject({
    outcome: 'ML_RANKED', eligibleCount: 2, unscoredCount: 1, reason: 'PARTIALLY_UNSCORED',
    candidates: [{ employeeId: beta, source: 'ML', score: 0.75 }],
  });
});

it('times out a stalled upstream call and keeps the verified rule-based pool', async () => {
  vi.stubGlobal('fetch', vi.fn(async (_url, options: RequestInit) => new Promise<Response>((_resolve, reject) => {
    options.signal!.addEventListener('abort', () => reject(options.signal!.reason), { once: true });
  })));
  const response = await state.post().expect(200);
  expect(response.body).toMatchObject({ outcome: 'RULE_BASED_FALLBACK', eligibleCount: 2, reason: 'AI_UNAVAILABLE' });
});

it('rounds workload ratios with the ML-P0 decimal half-even rule', () => {
  expect(workloadRatio(decimalFromNumber(1), decimalFromNumber(128))).toBe(0.007812);
  expect(workloadRatio(decimalFromNumber(3), decimalFromNumber(128))).toBe(0.023438);
});

it.skipIf(!liveUrl)('sends real Nest HTTP through FastAPI to the artifact using synthetic datasource fixtures', async () => {
  let sent: unknown;
  let upstreamBody: unknown;
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL, options: RequestInit) => {
    sent = JSON.parse(String(options.body)) as unknown;
    const response = await originalFetch(url, options);
    upstreamBody = await response.clone().json() as unknown;
    return response;
  }));
  const response = await state.post().expect(200);
  expect(response.body.outcome).toBe('ML_RANKED');
  expect(response.body.candidates[0].employeeId).toBe(beta);
  expect(response.body.candidates[0].score).toBeCloseTo(0.9613915410395366, 10);
  expect(response.body.candidates[1].score).toBeCloseTo(0.8522619833506583, 10);
  expect(state.taskWrites).not.toHaveBeenCalled();
  if (process.env.RMS013_EVIDENCE) {
    writeFileSync(process.env.RMS013_EVIDENCE, JSON.stringify({
      fixture: 'synthetic datasource, real Nest HTTP and real FastAPI artifact',
      request, featureBatch: sent, inferenceResponse: upstreamBody, rankingResponse: response.body,
    }, null, 2));
  }
});
