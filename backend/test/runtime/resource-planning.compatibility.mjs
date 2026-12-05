import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { start, stop, waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { withChrome } from './showcase-chrome.mjs';
import { fingerprint } from './task-workflow-runtime.mjs';

const options = { root: '../.local/mvp012/gate3', expectedMigrations: 11, compatibility: true,
  setup({ backendRoot, run, schema }) {
    const baseline = resolve(backendRoot, '../.local/mvp012/baseline/backend');
    run(['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js', '--transaction', 'each'], baseline);
    return JSON.parse(run(['dist/database/seed-showcase.js', '--schema', schema], baseline));
  },
  ports: { db: 38494, api: 35494, web: 54494, risk: 58494 } };
await withRuntime('chrome', async runtime => {
  const { backendRoot, db, devId, week, evidence } = runtime;
  const baseline = resolve(backendRoot, '../.local/mvp012/baseline');
  const [[{ displayName }]] = await db.execute('SELECT displayName FROM employees WHERE id=?', [devId]);
  const before = await fingerprint(db, ['employee_availability', 'employees']);
  const label = `button[aria-label="Cập nhật nguồn lực ${displayName}"]`;
  const editor = 'form[aria-label="Cập nhật quỹ giờ"]';
  await withChrome({ ...runtime, frontendRoot: resolve(baseline, 'frontend') }, async ({ login, visible, by, click, field, exceptions }) => {
    await login('hr');
    await click('Nhân sự');
    await visible('.employee-directory', displayName);
    await by(label);
    await visible(editor, 'Giờ khai báo');
    assert.equal(await runtime.db.execute('SELECT declaredHoursExact FROM employee_availability WHERE employeeId=? AND weekStart=?', [devId, week])
      .then(([rows]) => rows[0].declaredHoursExact), '24e0');
    await field(editor + ' input', '12');
    await click('Lưu quỹ giờ');
    await visible(editor + ' [role="alert"]', 'lấy phiên bản');
    assert.deepEqual(exceptions, []);
  });
  assert.deepEqual(await fingerprint(db, ['employee_availability', 'employees']), before);

  const legacyPort = 35495;
  const legacyBase = `http://127.0.0.1:${legacyPort}`;
  const legacy = start(process.execPath, ['dist/main.js'], resolve(baseline, 'backend'), { ...process.env, PORT: String(legacyPort) });
  try {
    await waitFor(async () => (await fetch(legacyBase + '/health')).ok, 'Backend 011', legacy);
    await withChrome({ ...runtime, base: legacyBase }, async ({ login, visible, by, click, evaluate, network, pair, exceptions }) => {
      await login('hr');
      await click('Nhân sự');
      await visible('main', 'Chức năng chỉnh sửa quỹ giờ theo tuần cần backend 012');
      await visible('.employee-directory', displayName);
      await visible('.employee-directory', '24 giờ');
      await by(label);
      assert.equal(await evaluate(s => document.querySelector(s + ' button[type=submit]').disabled, editor), true);
      assert.equal(await evaluate(s => document.querySelector(s + ' input').disabled, editor), true);
      assert.equal(network.some(item => item.method === 'PATCH' && item.path.startsWith('/api/employees/')), false);
      await pair('012-ui-doc-backend-011', editor);
      assert.deepEqual(exceptions, []);
    });
    assert.deepEqual(await fingerprint(db, ['employee_availability', 'employees']), before);
  } finally { await stop(legacy); }
  evidence.observations = { week, ui011Backend012: { roster: true, missingRevision428: true, noMutation: true },
    ui012Backend011: { roster: true, editDisabled: true, noPatch: true } };
}, options);
