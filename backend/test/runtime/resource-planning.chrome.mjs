import assert from 'node:assert/strict';
import { runTaskWorkflowChrome } from './task-workflow.chrome.mjs';
import { riskIntelligenceBrowserChecks } from './risk-intelligence.chrome.mjs';
import { dateOffset, fingerprint } from './task-workflow-runtime.mjs';
import { waitFor } from './hr-dev-workspace-runtime.mjs';

await runTaskWorkflowChrome({
  root: '../.local/mvp012/gate3', expectedMigrations: 11,
  ports: { db: 38493, api: 35493, web: 54493, risk: 58493 },
}, {
  ...riskIntelligenceBrowserChecks,
  async afterFirst(context) {
    await riskIntelligenceBrowserChecks.afterFirst(context);
    const { runtime, browser, project: riskProject, inferences } = context;
    const { db, devId, week, http, evidence } = runtime;
    const { by, click, evaluate, field, login, logout, network, pair, selectPage, send, visible } = browser;
    const next = dateOffset(week, 7);
    const [[{ displayName }]] = await db.execute('SELECT displayName FROM employees WHERE id=?', [devId]);
    const [[skill]] = await db.execute('SELECT id,name FROM skills WHERE name=?', ['Tích hợp workflow 010']);
    const { data: { id: project } } = await http('pm', 'POST', '/projects', 201, { name: 'Nghiệm thu nguồn lực 012' });
    const { data: { id: sprint } } = await http('pm', 'POST', `/projects/${project}/sprints`, 201, { name: 'Sprint 012' });
    const { data: task } = await http('pm', 'POST', `/sprints/${sprint}/tasks`, 201, { title: 'Future Apply không giao việc' });
    const declaration = async target => (await http('hr', 'GET', `/employees/availability?weekStart=${target}`, 200))
      .data.employees.find(row => row.id === devId);
    const resources = ['employee_availability', 'project_allocations', 'pm_decisions', 'decision_availability_evidence', 'application_results'];
    const allocationState = async () => (await db.execute(`SELECT decisionId, hoursExact, DATE_FORMAT(weekStart,'%Y-%m-%d') AS weekStart
      FROM project_allocations WHERE projectId=? AND employeeId=?`, [project, devId]))[0];
    const edit = 'form[aria-label="Cập nhật quỹ giờ"]';
    const directory = '.employee-directory';
    const selectHrWeek = async target => {
      await field('form.dev-week-form input', target);
      await click('Xem tuần');
      await visible(directory, 'Tên nhân sự');
      await waitFor(() => evaluate(day => document.querySelector('#hr-availability-week time')?.dateTime === day, target), 'HR week');
    };
    const openHr = async () => {
      await field('.employee-toolbar input[type=search]', displayName);
      await by(`button[aria-label="Cập nhật nguồn lực ${displayName}"]`);
      await visible(edit, 'Cập nhật quỹ giờ');
    };

    await browser.newPage();
    await login('hr');
    await click('Nhân sự');
    await visible('.resource-planning__weeks', 'Sử dụng trên nhóm có khai báo');
    await pair('012-hr-tong-hop', '.resource-planning');
    const initialStats = await evaluate(() => document.querySelector('.resource-planning__weeks').textContent);
    await field('.employee-toolbar input[type=search]', 'RMS012 không có kết quả');
    await visible(directory, 'Không tìm thấy nhân sự phù hợp.');
    assert.equal(await evaluate(() => document.querySelector('.resource-planning__weeks').textContent), initialStats);
    await field('.employee-toolbar input[type=search]', '');
    await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    await click('Kỹ năng');
    await click('Nhân sự');
    await visible('main', 'Không tải được tổng hợp bốn tuần.');
    await send('Network.emulateNetworkConditions', { offline: false, latency: 650, downloadThroughput: -1, uploadThroughput: -1 });
    await by('.resource-planning-error button');
    await visible('main', 'Đang tải tổng hợp bốn tuần…');
    await visible('.resource-planning__weeks', 'Sử dụng trên nhóm có khai báo');
    await evaluate(() => document.querySelector('button[aria-label^="Xem nhân sự tuần"]').focus());
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await visible(directory, 'Tên nhân sự');
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await selectHrWeek(week);
    assert.equal((await declaration(week)).capacity.declaredHoursExact, '12e0');
    await openHr();
    await field(edit + ' input', '14');
    await click('Lưu quỹ giờ');
    await visible('main', 'Đã cập nhật quỹ giờ.');
    await selectHrWeek(next);
    await openHr();
    await field(edit + ' input', '17');
    await click('Lưu quỹ giờ');
    await visible('main', 'Đã cập nhật quỹ giờ.');
    const nextRead = await declaration(next);
    await http('hr-other','PATCH',`/employees/${devId}/availability`,200,{
      weekStart: next, declaredHoursExact: '18e0', expectedDeclaredHoursExact: '17e0', expectedRevision: nextRead.revision,
    });
    await field(edit + ' input', '17');
    await click('Lưu quỹ giờ');
    await visible(edit + ' [role=alert]', 'Khai báo đã thay đổi');
    await pair('012-hr-xung-dot', edit);
    await click('Tải lại để đối chiếu');
    await visible(edit, '18 giờ');
    assert.equal(await evaluate(selector => document.querySelector(selector).value, edit + ' input'), '17');
    await click('Lưu quỹ giờ');
    await visible('main', 'Đã cập nhật quỹ giờ.');
    await waitFor(async () => (await declaration(next)).capacity.declaredHoursExact === '17e0', 'persisted conflict retry');
    const beforeFuture = await declaration(week);
    const riskBefore = await http('pm', 'GET', `/projects/${riskProject}/risk-assessments`, 200);
    assert.equal(riskBefore.data.latest.freshness.status, 'current');
    assert.equal(inferences.length, 1);
    await logout();

    const rec = '#project-resource-recommendations', opt = '#project-resource-optimization', flow = '#project-panel-workflow';
    await login('pm', `/#project/${project}`);
    await by('#project-tab-resources');
    await click('Đề xuất nhân sự');
    const search = async () => {
      await visible(rec + ' select', skill.name);
      await field(rec + ' select', skill.id);
      await field(rec + ' input[type=number]', '2');
      await click('Xem đề xuất');
      await visible(rec, displayName);
    };
    await search();
    await visible(rec, '14 giờ');
    // Allow the real backend response to arrive, then release it only after changing week.
    await evaluate(() => {
      const sendRequest = window.fetch;
      window.fetch = async (...args) => {
        const response = await sendRequest(...args);
        if (String(args[0]).endsWith('/resource-recommendations') && window.rms012DelayRecommendation) {
          window.rms012DelayRecommendation = false;
          await new Promise(resolve => { window.rms012ReleaseRecommendation = resolve; });
        }
        return response;
      };
      window.rms012DelayRecommendation = true;
    });
    await click('Xem đề xuất');
    await waitFor(() => evaluate(() => typeof window.rms012ReleaseRecommendation === 'function'), 'late W0 recommendation');
    await field(rec + ' input[type=date]', next);
    await evaluate(() => window.rms012ReleaseRecommendation());
    await waitFor(() => evaluate(s => document.querySelector(s + ' input[type=date]')?.value !== '', rec), 'week switched while recommendation was pending');
    assert.equal(await evaluate(s => document.querySelector(s).innerText.includes('14 giờ'), rec), false);
    await field(rec + ' input[type=date]', week);
    await click('Tối ưu phân bổ');
    const optimize = async () => {
      await visible(opt + ' select', skill.name);
      await field(opt + ' select', skill.id);
      await field(opt + ' input[inputmode=decimal]', '2');
      await click('Tính phương án');
      await visible('.optimization-result', displayName);
    };
    await optimize();
    await visible('.optimization-result', '14 giờ');
    await field(opt + ' input[type=date]', next);
    assert.equal(await evaluate(() => !!document.querySelector('.optimization-result')), false);
    await click('Đề xuất nhân sự');
    assert.equal(await evaluate(s => document.querySelector(s + ' input[type=date]').value, rec), next);
    await search();
    await visible(rec, '17 giờ');
    await pair('012-pm-de-xuat-tuan-sau', rec);
    await click('Tối ưu phân bổ');
    await optimize();
    await visible('.optimization-result', '17 giờ');
    await pair('012-pm-toi-uu-tuan-sau', '.optimization-result');
    const beforeWhatIf = await fingerprint(db, resources);
    await by('.optimization-result button');
    await click('Xác nhận và mô phỏng');
    await visible(flow, 'Giờ trống giả định còn lại');
    assert.deepEqual(await fingerprint(db, resources), beforeWhatIf);
    await pair('012-pm-what-if', flow);
    await click('Chấp nhận');
    await visible(flow, 'Đã lưu quyết định chấp nhận');
    assert.deepEqual(await allocationState(), []);
    await click('Áp dụng phân bổ');
    await visible('.allocation-receipt', 'Đã áp dụng phân bổ');
    await pair('012-pm-apply-tuan-sau', '.allocation-receipt');
    const [allocation] = await allocationState();
    assert.equal(allocation.weekStart, next);
    assert.equal(allocation.hoursExact, '2e0');
    assert.deepEqual((await http('pm', 'GET', `/sprints/${sprint}/tasks/${task.id}/assignment-candidates`, 200)).data.items, []);
    assert.equal((await http('pm', 'GET', `/sprints/${sprint}/tasks`, 200)).data[0].assignee, null);
    const history = (await http('pm','GET',`/projects/${project}/allocation-results`,200)).data;
    assert.equal(history.items[0].allocation.weekStart, next);
    await http('pm-other', 'GET', `/projects/${project}/allocation-results`, 403);
    await logout();

    await login('hr');
    await click('Nhân sự');
    const summary = (await http('hr','GET','/employees/availability/summary',200)).data;
    const nextStats = summary.weeks[1];
    assert.equal(nextStats.allocatedHours, '2');
    assert.equal(nextStats.remainingOnDeclarationsHours, '41');
    assert.equal(nextStats.utilizationPercent, '4.65');
    await visible('.resource-planning__week:nth-child(2)', '4,65%');
    await selectHrWeek(next);
    await openHr();
    await visible(edit, 'Đã phân bổ 2 giờ');
    await selectHrWeek(week);
    assert.deepEqual(await declaration(week), beforeFuture);
    assert.equal((await declaration(next)).capacity.remainingHoursExact, '15e0');
    await send('Page.reload');
    await visible('#hr-overview-title', 'Tổng quan');
    await click('Nhân sự');
    await visible('.resource-planning__weeks', 'Sử dụng trên nhóm có khai báo');
    await selectHrWeek(next);
    await openHr();
    await visible(edit, 'Đã phân bổ 2 giờ');
    await logout();

    await login('dev');
    await click('Phân bổ của tôi');
    await visible('.dev-capacity', '14 giờ');
    await field('form.dev-week-form input', next);
    await click('Xem tuần');
    await visible('.dev-capacity', '15 giờ');
    await visible('.dev-allocation-list', 'Nghiệm thu nguồn lực 012');
    await pair('012-dev-phan-bo-tuan-sau', '.dev-capacity');
    await send('Page.reload');
    await visible('#dev-workspace-title', 'Tổng quan');
    await click('Phân bổ của tôi');
    await field('form.dev-week-form input', next);
    await click('Xem tuần');
    await visible('.dev-capacity', '15 giờ');
    await logout();
    await login('dev-other');
    await click('Phân bổ của tôi');
    await field('form.dev-week-form input', next);
    await click('Xem tuần');
    await visible('.dev-allocations', 'Tuần này chưa có phân bổ đã áp dụng.');
    assert.equal(await evaluate(() => document.querySelector('.dev-allocation-list') !== null), false);
    await logout();
    assert.ok(network.some(item => item.method === 'GET' && item.path === '/api/employees/availability/summary'));
    await selectPage(browser.mainPage);
    evidence.observations.resourcePlanning = {
      week, next, allocation, unchangedWeek: beforeFuture.capacity, persistedRemaining: '15e0',
      conflictAndRetry: true, whatIfReadOnly: true, futureAssignmentRejected: true, roleIsolation: true, refreshedAndRelogged: true,
      summaryLoadingErrorAndEmptySearch: true, lateRecommendationDiscarded: true, dashboardAfterApply: nextStats, keyboard: true,
      availabilityKeptRiskCurrent: true,
    };
  },
});
