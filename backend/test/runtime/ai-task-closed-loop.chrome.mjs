import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { makeRecommendation, recordCheckpoint, runGate3 } from './ai-task-closed-loop.runtime.mjs';
import { verifyFinalBrowser } from './ai-task-final-browser.mjs';
import { withChrome } from './showcase-chrome.mjs';
import { dateOffset } from './task-workflow-runtime.mjs';

const desktopViewports = [[1366, 768], [1440, 900], [1920, 1080]];

await runGate3('chrome', async runtime => withChrome(runtime, async browser => {
  const { db, http, evidence, devId } = runtime;
  const { by, click, field, visible, evaluate, send, login, logout, navigate, pair, resize, network, exceptions, newPage, selectPage, mainPage } = browser;
  const label = 'Nghiệm thu AI theo Task 013';
  const f = await makeRecommendation(runtime, label, [devId, runtime.secondDevId]);
  const beforeDeadline = (await http('pm', 'POST', f.recommendation, 200, f.rankRequest)).data;
  assert.equal(beforeDeadline.outcome, 'ML_RANKED');
  // On Sunday, moving the deadline by one day would move the Task outside P0.
  const onSunday = f.day === dateOffset(runtime.week, 6);
  const perturbation = onSunday ? { estimatedHours: 8 } : { dueDate: dateOffset(f.day, 1) };
  await http('pm', 'PATCH', `${f.path}/${f.task.id}`, 200, { ...perturbation, expectedRevision: 0 });
  const confirmedRank = (await http('pm', 'POST', f.recommendation, 200, { ...f.rankRequest, expectedRevision: 1 })).data;
  const baselineForDev = beforeDeadline.candidates.find(item => item.employeeId === devId);
  const afterForDev = confirmedRank.candidates.find(item => item.employeeId === devId);
  assert.notEqual(baselineForDev.score, afterForDev.score);
  await http('pm', 'POST', f.path, 201, { title: 'Kiểm lại Risk', dueDate: dateOffset(f.day, 2), estimatedHours: 4 });
  const [[dev]] = await db.query('SELECT displayName FROM employees WHERE id=?', [devId]);
  await login('pm', `/#project/${f.project}`);
  await visible('#project-detail-title', label);
  await by('#project-tab-risk');
  await click('Đánh giá rủi ro');
  await visible('#project-risk-panel', 'Xác suất mô hình');
  await by('#project-tab-resources');
  await click('AI đề xuất nhân sự theo Task');
  await field('select[id$="-sprint"]', f.sprint);
  await field('select[id$="-task"]', f.task.id);
  await field('select[id$="-skill"]', f.skill);
  await pair('01-ai-task-recommendation', '.ai-task-recommendation');
  await click('Xếp hạng ứng viên');
  const ranking = 'section[aria-label="Kết quả xếp hạng Task"]';
  await visible(ranking, 'rms013-mlp0-v1-A-forest');
  const rendered = await evaluate(selector => [...document.querySelectorAll(selector + ' tbody tr')].map(row => ({
    name: row.cells[0].textContent, score: row.cells[1].textContent, remaining: row.cells[2].textContent,
  })), ranking);
  assert.equal(rendered.length, 2);
  const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 });
  assert.deepEqual(rendered.map(row => row.score), confirmedRank.candidates.map(item => percent.format(item.score)));
  assert.deepEqual(rendered.map(row => row.name), confirmedRank.candidates.map((item, i) => `${i + 1}. ${item.displayName}`));
  await pair('02-random-forest-ranking', ranking);
  await by(ranking + ' tbody tr:first-child details summary');
  await visible(ranking, 'Mức nền');
  await resize(1366, 768);
  const detailsWidth = await evaluate(selector => document.querySelector(selector)?.getBoundingClientRect().width,
    ranking + ' tbody details[open]');
  assert.ok(detailsWidth >= 180, 'XAI stays readable at the smallest desktop viewport');
  await pair('03-xai', ranking + ' tbody details[open]');
  const selected = await evaluate((selector, name) => {
    const row = [...document.querySelectorAll(selector + ' tbody tr')].find(item => item.cells[0].textContent.includes(name));
    row?.querySelector('button')?.click();
    return !!row;
  }, ranking, dev.displayName);
  assert.ok(selected);
  const focused = await evaluate(() => {
    const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === 'Chuyển sang What-if');
    button?.focus();
    return !!button && !button.disabled && document.activeElement === button;
  });
  assert.ok(focused);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await click('Xác nhận và mô phỏng');
  await visible('.what-if-workflow', 'Giờ trống giả định còn lại');
  await pair('04-what-if', '.what-if-workflow');
  const count = async () => (await db.query('SELECT COUNT(*) AS n FROM project_allocations WHERE projectId=?', [f.project]))[0][0].n;
  assert.equal(await count(), 0);
  await click('Chấp nhận (ACCEPT)');
  await visible('.what-if-workflow', 'Đã lưu quyết định chấp nhận');
  await pair('05-decision', '.what-if-workflow');
  assert.equal(await count(), 0);
  await click('Mở lịch sử quyết định để áp dụng');
  await by('#project-panel-history .timeline-item summary');
  await click('Áp dụng phân bổ');
  await click('Xác nhận áp dụng');
  await visible('#project-panel-history', 'Đã áp dụng');
  await pair('06-applied-allocation', '#project-panel-history');
  assert.equal(await count(), 1);
  await by('#project-tab-sprints');
  await visible('.task-table-modern', label);
  await by(`.task-table-modern button[aria-label="Phân công ${label}"]`);
  await visible('.task-assignment-form', dev.displayName);
  await field('.task-assignment-form select', devId);
  await pair('07-task-assignment', '.task-assignment-form');
  await click('Lưu phân công');
  await visible('.task-table-modern', dev.displayName);
  await newPage();
  await login('dev');
  await click('Công việc');
  await visible('.dev-tasks', label);
  await by(`[aria-label="Cập nhật ${label}"] button:first-of-type`);
  await visible('.dev-tasks', 'Đã cập nhật trạng thái công việc.');
  const completed = await evaluate(name => {
    const group = [...document.querySelectorAll('.dev-tasks [aria-label]')].find(item => item.getAttribute('aria-label') === `Cập nhật ${name}`);
    const button = [...(group?.querySelectorAll('button') ?? [])].find(item => item.textContent.trim() === 'Hoàn thành');
    if (!button || button.disabled) return false;
    button.click();
    return true;
  }, label);
  assert.ok(completed);
  await visible('.dev-tasks', 'Đã cập nhật trạng thái công việc.');
  await pair('08-dev-personal-tasks', '.dev-tasks');
  await logout();
  await selectPage(mainPage);
  await click('Làm mới');
  await by('#project-tab-overview');
  await visible('#project-panel-overview', '1/2 công việc hoàn thành');
  await by('#project-tab-risk');
  await click('Đánh giá lại');
  await visible('#project-risk-panel', 'Phù hợp tại thời điểm kiểm tra');
  await pair('09-risk-reassessment', '#project-risk-panel');
  const fallback = await makeRecommendation(runtime, 'Fallback AI 013', [devId]);
  const credential = process.env.RECOMMENDATION_SERVICE_TOKEN;
  try {
    process.env.RECOMMENDATION_SERVICE_TOKEN = randomBytes(32).toString('base64url');
    await navigate(`/#project/${fallback.project}`);
    await by('#project-tab-resources');
    await click('AI đề xuất nhân sự theo Task');
    await field('select[id$="-sprint"]', fallback.sprint);
    await field('select[id$="-task"]', fallback.task.id);
    await field('select[id$="-skill"]', fallback.skill);
    await click('Xếp hạng ứng viên');
    await visible(ranking, 'RULE_BASED_FALLBACK');
    await pair('10-fallback', ranking);
  } finally {
    process.env.RECOMMENDATION_SERVICE_TOKEN = credential;
  }
  await verifyFinalBrowser(runtime, browser);
  assert.deepEqual(exceptions, []);
  evidence.observations.closedLoop = { rendered, screenshots: evidence.screenshots.length, desktopViewports,
    inputPerturbation: { field: onSunday ? 'estimatedHours' : 'dueDate',
      beforeProbability: baselineForDev.score, afterProbability: afterForDev.score },
    rawScoresInRenderedOrder: confirmedRank.candidates.map(item => item.score),
    browserMutations: network.filter(item => item.method !== 'GET').map(item => item.method), keyboardHandoff: true, exceptions };
  await recordCheckpoint(runtime);
}, { viewports: desktopViewports }));
