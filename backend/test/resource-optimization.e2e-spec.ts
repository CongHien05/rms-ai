import { randomBytes, randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAvailabilityWeek } from '../src/employees/availability-week.js';
import { solveExactFlow } from '../src/projects/optimization/exact-max-flow.js';
import { OptimizationInputService } from '../src/projects/optimization/optimization-input.service.js';
import { OptimizationWorkerService } from '../src/projects/optimization/optimization-worker.service.js';
import { openAuthApp } from './auth-http-fixture.js';
import { devId, fixtureCookie, hrId, pmId, testOrigin } from './auth-test-fixtures.js';

describe('resource optimization HTTP boundary', () => {
  let app: Awaited<ReturnType<typeof openAuthApp>>;
  const projectId = randomUUID();
  const a = '11111111-1111-4111-8111-111111111111';
  const b = '22222222-2222-4222-8222-222222222222';
  const e1 = randomUUID();
  const e2 = randomUUID();
  const weekStart = getAvailabilityWeek().weekStart;
  const demands = [{ skillId: a, requestedHoursExact: '4e0' }, { skillId: b, requestedHoursExact: '2e0' }];
  const endpoint = `/projects/${projectId}/resource-optimizations`;
  function post(account = pmId, origin = testOrigin) {
    return app.client.post(endpoint).set('Cookie', fixtureCookie(account)).set('Origin', origin);
  }
  function source() {
    return app.app.get(OptimizationInputService).read;
  }
  beforeEach(async () => {
    app = await openAuthApp();
    vi.stubEnv('WHAT_IF_CONTEXT_SECRET', randomBytes(32).toString('base64url'));
    app.projects.set(projectId, { id: projectId, name: 'Fixture', pmAccountId: pmId } as never);
    vi.spyOn(app.app.get(OptimizationInputService), 'read').mockResolvedValue({
      employees: [e1, e2].map((id, index) => ({
        id, displayName: index ? 'B' : 'A',
        capacity: { weekStart, status: 'AVAILABLE', declaredHoursExact: '4e0', allocatedHoursExact: '1e0', remainingHoursExact: '3e0' },
      })),
      bySkill: new Map([[a, [0, 1]], [b, [0]]]),
    });
    vi.spyOn(app.app.get(OptimizationWorkerService), 'solve').mockImplementation(async input => solveExactFlow(input));
  });
  afterEach(async () => {
    await app.app.close();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('shares one budget and deterministically splits a Skill', async () => {
    const one = await post().send({ demands, weekStart }).expect(200).expect('Cache-Control', 'no-store');
    const two = await post().send({ demands: [...demands].reverse(), weekStart }).expect(200);
    expect(one.body).toEqual(two.body);
    expect(one.body.totals.fulfilledUnits).toBe('6');
    expect(one.body.skills[0].suggestions.map((row: { supportHoursExact: string }) => row.supportHoursExact)).toEqual(['1e0', '3e0']);
    expect(one.body.skills[0].suggestions[0].whatIfContext.recommendationContext).toMatch(/^v1\./);
  });

  it('preserves unrepresentable exact hours and blocks What-if context', async () => {
    const result = await post().send({ weekStart, demands: [{ skillId: a, requestedHoursExact: '99999999999999999e-17' }] }).expect(200);
    expect(result.body.skills[0].suggestions[0]).toMatchObject({
      supportHoursExact: '99999999999999999e-17', whatIfContext: { status: 'unavailable', code: 'EXACT_HOURS_UNSUPPORTED' },
    });
  });

  it('distinguishes absent links, null, zero and negative capacity', async () => {
    vi.mocked(source()).mockResolvedValueOnce({
      employees: (['MISSING', 'EXHAUSTED', 'OVER_ALLOCATED'] as const).map((status, index) => ({
        id: randomUUID(), displayName: 'Fixture', capacity: {
          weekStart, declaredHoursExact: null, allocatedHoursExact: '0',
          remainingHoursExact: [null, '0', '-1e0'][index], status,
        },
      })),
      bySkill: new Map([[a, [0, 1, 2]], [b, []]]),
    });
    const result = await post().send({ weekStart, demands }).expect(200);
    expect(result.body.skills.map((row: { dataStates: string[] }) => row.dataStates)).toEqual([
      ['EXHAUSTED', 'MISSING', 'OVER_ALLOCATED'], ['NO_ELIGIBLE_EMPLOYEE'],
    ]);
    expect(result.body.totals.fulfilledUnits).toBe('0');
  });

  it('checks RBAC, ownership and Origin before reading candidate data', async () => {
    await post(hrId).send({ weekStart, demands }).expect(403);
    await post(devId).send({ weekStart, demands }).expect(403);
    await post(pmId, 'https://different.invalid').send({ weekStart, demands }).expect(403);
    await app.client.post(endpoint).set('Origin', testOrigin).send({ weekStart, demands }).expect(401);
    app.projects.get(projectId)!.pmAccountId = randomUUID();
    await post().send({ weekStart, demands }).expect(403);
    expect(source()).not.toHaveBeenCalled();
  });

  it('rechecks ownership after the solver and withholds results on transfer', async () => {
    vi.mocked(app.app.get(OptimizationWorkerService).solve).mockImplementationOnce(async input => {
      app.projects.get(projectId)!.pmAccountId = randomUUID();
      return solveExactFlow(input);
    });
    await post().send({ weekStart, demands }).expect(403);
  });

  it('rejects oversized payloads, demand count, repeated Skills and foreign fields', async () => {
    const over = await post().send({ weekStart, demands, padding: 'x'.repeat(32 * 1024) }).expect(413);
    expect(over.body.code).toBe('OPTIMIZATION_LIMIT_EXCEEDED');
    await post().send({ weekStart, demands: Array.from({ length: 31 }, () => ({ skillId: randomUUID(), requestedHoursExact: '1e0' })) }).expect(413);
    await post().send({ weekStart, demands: [demands[0], demands[0]] }).expect(400);
    await post().send({ weekStart, demands, projectId }).expect(400);
    expect(source()).not.toHaveBeenCalled();
  });
});
