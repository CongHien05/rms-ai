import { openAuthApp } from './auth-http-fixture.js';
import { devId, firstEmployeeId, fixtureCookie, hrId, pmId, testOrigin } from './auth-test-fixtures.js';

it('rejects unauthenticated, non-HR, invalid Origin and malformed availability updates', async () => {
  const { app, client } = await openAuthApp();
  const path = `/employees/${firstEmployeeId}/availability`;
  try {
    await client.patch(path).set('Origin', testOrigin).send({}).expect(401);
    for (const id of [pmId, devId]) {
      await client.patch(path).set('Origin', testOrigin).set('Cookie', fixtureCookie(id)).send({}).expect(403);
    }
    await client.patch(path).set('Cookie', fixtureCookie(hrId)).send({}).expect(403);
    await client.patch(path).set('Origin', testOrigin).set('Cookie', fixtureCookie(hrId))
      .send({ weekStart: '2026-02-30', declaredHoursExact: '0', expectedDeclaredHoursExact: null }).expect(400);
    await client.patch(path).set('Origin', testOrigin).set('Cookie', fixtureCookie(hrId))
      .send({ weekStart: '2026-11-30', declaredHoursExact: 0 }).expect(400);
  } finally {
    await app.close();
    vi.unstubAllEnvs();
  }
});

it('rejects non-DEV access and forged identity or ambiguous query before reading allocations', async () => {
  const { app, client } = await openAuthApp();
  const path = '/auth/me/allocations';
  try {
    await client.get(path).expect(401);
    for (const id of [pmId, hrId]) await client.get(path).set('Cookie', fixtureCookie(id)).expect(403);
    for (const query of [`employeeId=${firstEmployeeId}`, 'limit=1&limit=2', 'offset=-1', 'weekStart=2026-12-01']) {
      await client.get(`${path}?${query}`).set('Cookie', fixtureCookie(devId)).expect(400);
    }
  } finally {
    await app.close();
    vi.unstubAllEnvs();
  }
});
