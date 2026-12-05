import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assessmentDateInVietnam } from '../../dist/projects/project-risk.service.js';
import { RiskClient } from '../../dist/projects/risk-client.js';
import { waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { withChrome } from './showcase-chrome.mjs';
import { dateOffset, fingerprint, protectedTables, taskRuntime } from './task-workflow-runtime.mjs';

export function runTaskWorkflowChrome(options = taskRuntime('chrome'), extension) {
  return withRuntime('chrome', async runtime => withChrome(runtime, async browser => {
  const { app, backendRoot, db, devId, evidence, http } = runtime;
  const { send, evaluate, visible, click, by, field, login, logout, pair, network, exceptions, mainPage, newPage, selectPage } = browser;
  const day = assessmentDateInVietnam(new Date());
  const projectTitle = 'Vòng lặp công việc 010';
  const taskTitle = 'Kiểm thử tích hợp 010';
  const { id: project } = (await http('pm', 'POST', '/projects', 201, { name: projectTitle })).data;
  const { id: sprint } = (await http('pm', 'POST', `/projects/${project}/sprints`, 201, { name: 'Sprint nghiệm thu 010' })).data;
  const path = `/sprints/${sprint}/tasks`;
  const a = (await http('pm', 'POST', path, 201, { title: taskTitle, dueDate: dateOffset(day, 2) })).data;
  await http('pm', 'PATCH', `${path}/${a.id}`, 200, { status: 'IN_PROGRESS', expectedRevision: a.workflowRevision });
  await http('pm', 'POST', path, 201, { title: 'Đối chiếu luồng 010', dueDate: dateOffset(day, 7) });

  const riskClient = app.get(RiskClient);
  const predict = riskClient.predict.bind(riskClient);
  const inferences = [];
  let hold;
  riskClient.predict = async (snapshot, body) => {
    const result = await predict(snapshot, body);
    inferences.push({ snapshot, result, ...(extension ? { body } : {}) });
    if (hold) await hold.promise;
    return result;
  };
  const [[employee]] = await db.execute('SELECT displayName FROM employees WHERE id=?', [devId]);
  const skillName = 'Tích hợp workflow 010';
  const rec = '#project-resource-recommendations', opt = '#project-resource-optimization', workflow = '#project-panel-workflow';
  const tab = name => by(`#project-tab-${name}`);
  await login('hr');
  await click('Kỹ năng');
  await click('Thêm kỹ năng');
  await field('form[aria-label="Thêm kỹ năng"] input', skillName);
  await click('Thêm kỹ năng');
  await visible('main', 'Đã thêm kỹ năng.');
  const [[skill]] = await db.execute('SELECT id FROM skills WHERE name=?', [skillName]);
  await click('Nhân sự');
  await visible('.employee-directory', 'Tên nhân sự');
  await field('.employee-toolbar input[type=search]', employee.displayName);
  await by(`button[aria-label="Cập nhật nguồn lực ${employee.displayName}"]`);
  await visible('form[aria-label="Gắn kỹ năng"] select', skillName);
  await field('form[aria-label="Gắn kỹ năng"] select', skill.id);
  await click('Gắn kỹ năng');
  await visible('main', 'Đã gắn kỹ năng.');
  await field('form[aria-label="Cập nhật quỹ giờ"] input', '12');
  await click('Lưu quỹ giờ');
  await visible('main', 'Đã cập nhật quỹ giờ.');
  await logout();

  await login('pm', `/#project/${project}`);
  await visible('#project-detail-title', projectTitle);
  await tab('risk');
  await click('Đánh giá rủi ro');
  await visible('#project-risk-panel .risk-score');
  await extension?.afterFirst?.({ runtime, browser, project, projectTitle, inferences });
  await pair('pm-risk-truoc', '#project-risk-panel');
  await tab('resources');
  await click('Đề xuất nhân sự');
  await visible(rec, skillName);
  await field(rec + ' select', skill.id);
  await field(rec + ' input[type=number]', '2');
  await click('Xem đề xuất');
  await visible(rec, employee.displayName);
  await click('Tối ưu phân bổ');
  await visible(opt, skillName);
  await field(opt + ' select', skill.id);
  await field(opt + ' input[inputmode=decimal]', '2');
  await click('Tính phương án');
  await visible('.optimization-result', employee.displayName);
  await by('.optimization-result button');
  await click('Xác nhận và mô phỏng');
  await visible(workflow, 'Giờ trống giả định còn lại');
  await click('Chấp nhận');
  await visible(workflow, 'Đã lưu quyết định chấp nhận');
  assert.deepEqual((await http('pm', 'GET', `${path}/${a.id}/assignment-candidates`, 200)).data.items, []);
  await click('Áp dụng phân bổ');
  await visible('.allocation-receipt', 'Đã áp dụng phân bổ');
  const before = await fingerprint(db, protectedTables);
  await tab('sprints');
  await visible('.task-table', taskTitle);
  await visible('.sprint-progress-panel', '0/2 công việc hoàn thành');
  await by(`.task-table button[aria-label="Phân công ${taskTitle}"]`);
  await visible('.task-assignment-form', employee.displayName);
  await field('.task-assignment-form select', devId);
  await pair('pm-phan-cong', '.task-assignment-form');
  const readA = async () => (await http('pm', 'GET', path, 200)).data.find(task => task.id === a.id);
  const revisionBeforeConflict = (await readA()).workflowRevision;
  await http('pm', 'PATCH', `${path}/${a.id}`, 200, { expectedRevision: revisionBeforeConflict, estimatedHours: 6 });
  const pmStart = network.length;
  await click('Lưu phân công');
  await visible('.task-assignment-form [role=alert]', 'Task đã thay đổi');
  await visible('.task-table', '6 giờ');
  assert.equal((await readA()).assignee, null);
  assert.equal(network.slice(pmStart).filter(request => request.method === 'PUT').length, 1);
  await click('Lưu phân công');
  await visible('.task-table', employee.displayName);
  await visible('main', 'Đã lưu người phụ trách.');
  await extension?.afterAssignment?.({ runtime, project });

  await newPage();
  await login('dev-other');
  await click('Công việc');
  await visible('.dev-tasks', 'Chưa có công việc được giao.');
  await logout();
  await login('dev');
  await click('Công việc');
  await visible('.dev-tasks', taskTitle);
  await visible('.dev-tasks', projectTitle);
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await click('Làm mới');
  await visible('.dev-tasks', 'Chưa tải được công việc.');
  await send('Network.emulateNetworkConditions', { offline: false, latency: 500, downloadThroughput: -1, uploadThroughput: -1 });
  await click('Thử lại');
  await visible('.dev-tasks', 'Đang tải công việc…');
  await visible('.dev-tasks', taskTitle);
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await pair('dev-cong-viec', '.dev-tasks');
  const revisionBeforeDev = (await readA()).workflowRevision;
  await http('pm', 'PATCH', `${path}/${a.id}`, 200, { expectedRevision: revisionBeforeDev, estimatedHours: 7 });
  const devStart = network.length;
  await click('Hoàn thành');
  await visible('.dev-tasks [role=alert]', 'Công việc đã thay đổi');
  await visible('.dev-tasks__list', taskTitle);
  assert.equal((await readA()).status, 'IN_PROGRESS');
  assert.equal(network.slice(devStart).filter(request => request.method === 'PATCH').length, 1);
  const focused = await evaluate(() => {
    const control = [...document.querySelectorAll('.dev-tasks button')].find(button => button.textContent.trim() === 'Hoàn thành');
    control?.focus();
    return !!control && control === document.activeElement;
  });
  assert.ok(focused);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await visible('.dev-tasks', 'Đã cập nhật trạng thái công việc.');
  await send('Page.reload');
  await visible('#dev-workspace-title', 'Tổng quan');
  await click('Công việc');
  await visible('.dev-tasks__list', 'Hoàn thành');
  assert.deepEqual(await fingerprint(db, protectedTables), before);

  await selectPage(mainPage);
  const assessedBeforeRefresh = inferences.length;
  await click('Làm mới tiến độ');
  await visible('.sprint-progress-panel', '1/2 công việc hoàn thành');
  await tab('risk');
  await visible('#project-risk-panel', 'Kết quả lần đánh giá trước');
  assert.equal(inferences.length, assessedBeforeRefresh);
  await extension?.beforeSecond?.({ runtime, browser, project, projectTitle, inferences });
  await click('Đánh giá lại');
  await visible('#project-risk-panel', extension ? 'Phù hợp tại thời điểm kiểm tra' : 'Kết quả tại lượt đánh giá');
  await pair('pm-risk-sau', '#project-risk-panel');
  assert.equal(assessmentDateInVietnam(new Date()), day);
  assert.equal(inferences.length, 2);
  const model = JSON.parse(await readFile(resolve(backendRoot, '../ai-service/artifacts/model.json'), 'utf8'));
  for (const [index, features] of [[0,[2,0,1,1,4.5]], [1,[1,0,1,0,7]]]) {
    const { snapshot, result } = inferences[index];
    assert.equal(snapshot.assessmentDate, day);
    assert.equal(snapshot.projectId, project);
    assert.deepEqual([...snapshot.tasks].sort((left,right) => left.dueDate.localeCompare(right.dueDate)), [
      { status: index === 0 ? 'IN_PROGRESS' : 'DONE', dueDate: dateOffset(day, 2) }, { status: 'TODO', dueDate: dateOffset(day, 7) }]);
    assert.equal(result.status, 'scored');
    assert.equal(result.modelVersion, model.modelVersion);
    assert.deepEqual(result.explanation.contributions.map(item => item.featureName), model.featureNames);
    assert.deepEqual(result.explanation.contributions.map(item => item.featureValue), features);
    const logit = model.intercept + features.reduce((sum, value, i) => sum + value * model.coefficients[i], 0);
    assert.ok(Math.abs(result.explanation.logit - logit) < 1e-12);
    assert.ok(Math.abs(result.probability - 1 / (1 + Math.exp(-logit))) < 1e-12);
  }
  const displayed = await evaluate(() => document.querySelector('.risk-score strong').textContent);
  const format = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 });
  assert.equal(displayed, format.format(inferences[1].result.probability));

  if (extension) {
    await extension.finish({ runtime, browser, project, projectTitle, inferences, path, task: a, day, before });
    assert.deepEqual(exceptions, []);
    return;
  }

  hold = Promise.withResolvers();
  try {
    await click('Đánh giá lại');
    await waitFor(() => inferences.length === 3, 'in-flight Risk snapshot');
    await tab('sprints');
    await click('Làm mới tiến độ');
    await visible('.sprint-progress-panel', '1/2 công việc hoàn thành');
  } finally {
    hold.resolve();
    hold = undefined;
  }
  await tab('risk');
  await visible('#project-risk-panel', 'Kết quả lần đánh giá trước');
  await send('Page.reload');
  await visible('#project-detail-title', projectTitle);
  await tab('sprints');
  await visible('.task-table', employee.displayName);
  await visible('.sprint-progress-panel', '1/2 công việc hoàn thành');
  const remaining = (await http('pm', 'GET', path, 200)).data.find(task => task.id !== a.id);
  const narrowed = (await http('pm', 'PATCH', `${path}/${remaining.id}`, 200, { expectedRevision: remaining.workflowRevision, dueDate: null })).data;
  assert.equal((await http('pm', 'POST', `/projects/${project}/risk-assessments`, 200)).data.status, 'missing_deadlines');
  await http('pm', 'PATCH', `${path}/${remaining.id}`, 200, { expectedRevision: narrowed.workflowRevision, dueDate: dateOffset(day, 8) });
  assert.equal((await http('pm', 'POST', `/projects/${project}/risk-assessments`, 200)).data.status, 'no_tasks_due_in_window');
  assert.deepEqual(exceptions, []);
  evidence.observations = { hrToRecommendationsAndOptimization: true, acceptBeforeApplyExcluded: true,
    persistedAssignment: true, devIsolationEmpty: true, persistedDone: true, sprintBefore: '0/2', sprintAfter: '1/2',
    protectedDataUnchanged: before, oldRiskAfterRefresh: true, lateRiskMarkedOld: true,
    uiStates: { pmConflictNoAutoRetry: true, devConflictNoAutoRetry: true, loading: true, errorRecovery: true, keyboard: true },
    inferences: inferences.slice(0, 2), unscoredRegression: ['missing_deadlines', 'no_tasks_due_in_window'] };
  }), options);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runTaskWorkflowChrome();
