import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeRecommendation } from './ai-task-closed-loop.runtime.mjs';
import { waitFor } from './hr-dev-workspace-runtime.mjs';

const rankPanel = 'section[aria-label="Kết quả xếp hạng Task"]';
const fieldSelector = name => `select[id$="-${name}"]`;
const rankButton = 'Xếp hạng ứng viên';

export async function verifyFinalBrowser(runtime, browser) {
  const { http, db, hooks, devId, week, evidence } = runtime;
  const { visible, click, by, field, evaluate, pair } = browser;
  const first = await makeRecommendation(runtime, '013 Final desktop race', [devId]);
  const second = await makeRecommendation(runtime, '013 Final desktop project switch', [devId]);
  const extraTask = (await http('pm', 'POST', first.path, 201, { title: 'Lựa chọn Task thứ hai', dueDate: first.day, estimatedHours: 3 })).data;
  const emptySkill = (await http('hr', 'POST', '/skills', 201, { name: '013 Kỹ năng chưa có DEV' })).data.id;

  async function open(fixture) {
    await evaluate(project => { location.hash = 'project/' + project; }, fixture.project);
    await visible('#project-detail-title', fixture.task.title);
    await by('#project-tab-resources');
    await click('AI đề xuất nhân sự theo Task');
    await field(fieldSelector('sprint'), fixture.sprint);
    await field(fieldSelector('task'), fixture.task.id);
    await field(fieldSelector('skill'), fixture.skill);
  }

  async function holdReply(kind) {
    await evaluate(mode => {
      const original = window.fetch;
      const gate = { ready: false, resolved: false, status: null, release: () => {}, restore: () => { window.fetch = original; } };
      window.__rms013Final = gate;
      let used = false;
      window.fetch = async (resource, options) => {
        const path = new URL(resource instanceof Request ? resource.url : resource, location.href).pathname;
        const matches = mode === 'rank' ? path.endsWith('/ai-task-recommendations') : path.endsWith('/ai-task-recommendations/what-if');
        if (used || !matches || options?.method !== 'POST') return original(resource, options);
        used = true;
        const result = await original(resource, { ...options, signal: undefined });
        gate.status = result.status;
        await new Promise(resolve => { gate.release = resolve; gate.ready = true; });
        gate.resolved = true;
        return result;
      };
    }, kind);
  }
  async function waitForReply() {
    await waitFor(() => evaluate(() => window.__rms013Final?.ready), 'held real Chrome HTTP response');
    assert.equal(await evaluate(() => window.__rms013Final.status), 200);
  }
  async function releaseReply() {
    await evaluate(async () => {
      const gate = window.__rms013Final;
      gate.release();
      while (!gate.resolved) await Promise.resolve();
      gate.restore();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    assert.equal(await evaluate(selector => !!document.querySelector(selector)?.getClientRects().length, rankPanel), false);
    assert.equal(await evaluate(() => !!document.querySelector('.workflow-decision-box')?.getClientRects().length), false);
  }

  await open(first);
  const contextCases = [
    ['Task', () => field(fieldSelector('task'), extraTask.id)],
    ['Skill', () => field(fieldSelector('skill'), emptySkill)],
    ['mode', () => click('Đề xuất nhân sự (1 kỹ năng)')],
    ['Project', async () => {
      await evaluate(project => { location.hash = 'project/' + project; }, second.project);
      await visible('#project-detail-title', second.task.title);
    }],
  ];
  const discarded = [];
  for (const [context, change] of contextCases) {
    await open(first);
    await holdReply('rank');
    await click(rankButton);
    await waitForReply();
    await change();
    await releaseReply();
    discarded.push(context);
  }
  await open(first);
  await click(rankButton);
  await visible(rankPanel, 'rms013-mlp0-v1-A-forest');
  await by(rankPanel + ' tr button');
  await click('Chuyển sang What-if');
  await holdReply('what-if');
  await click('Xác nhận và mô phỏng');
  await waitForReply();
  await field(fieldSelector('task'), extraTask.id);
  await releaseReply();

  await open(first);
  await http('pm', 'PATCH', `${first.path}/${first.task.id}`, 200, { expectedRevision: 0, estimatedHours: 4 });
  await click(rankButton);
  await visible('.ai-task-recommendation', 'Ngữ cảnh xếp hạng đã cũ');
  await pair('11-stale-ranking', '.ai-task-recommendation');
  await click('Tải lại Task');
  await field(fieldSelector('task'), first.task.id);
  await field(fieldSelector('skill'), first.skill);
  await click(rankButton);
  await visible(rankPanel, 'rms013-mlp0-v1-A-forest');
  await by(rankPanel + ' tr button');
  await click('Chuyển sang What-if');
  await http('pm', 'PATCH', `${first.path}/${first.task.id}`, 200, { expectedRevision: 1, estimatedHours: 5 });
  await click('Xác nhận và mô phỏng');
  await visible('.what-if-workflow', 'Phương án đã thay đổi');
  assert.equal(await evaluate(() => !!document.querySelector('.workflow-decision-box')), false);
  await pair('12-stale-what-if', '.what-if-workflow');

  await open(second);
  const pending = Promise.withResolvers(), release = Promise.withResolvers();
  hooks.set('013-final-browser-busy', { beforeQuery: async sql => {
    if (/SELECT t\.workflowRevision/i.test(sql)) {
      pending.resolve();
      await release.promise;
    }
  } });
  const ranking = http('pm', 'POST', second.recommendation, 200, second.rankRequest, { 'X-Rms009-Test': '013-final-browser-busy' });
  try {
    await Promise.race([pending.promise, ranking.then(() => assert.fail('Missing MariaDB ranking read barrier'))]);
    await click(rankButton);
    await visible('.ai-task-recommendation', 'Đang có yêu cầu xếp hạng');
    await pair('13-busy-ranking', '.ai-task-recommendation');
  } finally { release.resolve(); }
  await ranking;
  await field(fieldSelector('skill'), emptySkill);
  await click(rankButton);
  await visible(rankPanel, 'Không có ứng viên đủ giờ');

  const limited = (await http('hr', 'POST', '/skills', 201, { name: '013 Candidate limit fixture' })).data.id;
  const people = Array.from({ length: 101 }, (_, n) => [randomUUID(), `Synthetic limit ${n + 1}`]);
  await db.query('INSERT INTO employees (id,displayName) VALUES ?', [people]);
  await db.query('INSERT INTO employee_skills (employeeId,skillId) VALUES ?', [people.map(([id]) => [id, limited])]);
  await db.query('INSERT INTO employee_availability (employeeId,weekStart,declaredHoursExact) VALUES ?',
    [people.map(([id]) => [id, week, '1e1'])]);
  for (const [id] of people) {
    await db.query(`INSERT INTO user_accounts (id,email,role,employeeId,passwordHash)
      SELECT ?,?,'DEV',?,passwordHash FROM user_accounts WHERE employeeId=?`,
    [randomUUID(), id + '@limit013.showcase.rms-ai.invalid', id, devId]);
  }
  await open(first); // Reload the Skill list by remounting on another Project.
  await open(second);
  await field(fieldSelector('skill'), limited);
  await click(rankButton);
  await visible(rankPanel, 'Có hơn 100 ứng viên');
  await pair('14-candidate-limit', rankPanel);

  await field(fieldSelector('skill'), second.skill);
  const enabled = process.env.RECOMMENDATION_DEMO_ENABLED;
  process.env.RECOMMENDATION_DEMO_ENABLED = 'false';
  try {
    await click(rankButton);
    await visible('.ai-task-recommendation', 'Tính năng chưa khả dụng');
    await pair('15-unavailable-ranking', '.ai-task-recommendation');
  } finally { process.env.RECOMMENDATION_DEMO_ENABLED = enabled; }

  await evaluate(() => {
    const original = window.setTimeout;
    window.__rms013RestoreTimer = () => { window.setTimeout = original; };
    window.setTimeout = (fn, ms, ...args) => original(fn, ms >= 280000 && ms <= 301000 ? 800 : ms, ...args);
  });
  try {
    await click(rankButton);
    await visible(rankPanel, 'rms013-mlp0-v1-A-forest');
    await visible('.ai-task-recommendation', 'Ngữ cảnh xếp hạng đã cũ');
    assert.equal(await evaluate(selector => !!document.querySelector(selector), rankPanel), false);
  } finally { await evaluate(() => window.__rms013RestoreTimer()); }
  evidence.observations.at01306 = { discardedRealResponses: discarded, discardedWhatIf: true, revisionConflict: true,
    staleHandoff: true, busy: 429, empty: true, candidateLimit: 101, unavailable: 503,
    receiptDisplayExpiry: 'Only the browser expiry timer is accelerated; actual signed reply used.' };
}
