import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { runTaskWorkflowChrome } from './task-workflow.chrome.mjs';
import { riskRuntime, storedAssessments, verifySnapshot } from './risk-intelligence-runtime.mjs';

export const riskIntelligenceBrowserChecks = {
  async afterFirst({ runtime, project, inferences }) {
    const [assessment] = await storedAssessments(runtime.db, project);
    assert.ok(assessment);
    verifySnapshot(assessment, inferences[0].body);
  },
  async afterAssignment({ runtime, project }) {
    const get = await runtime.http('pm','GET',`/projects/${project}/risk-assessments`,200);
    assert.equal(get.data.latest.freshness.status,'current');
  },
  async beforeSecond({ runtime, browser, projectTitle, inferences }) {
    const { navigate, visible, click, pair, network } = browser;
    const before = network.length;
    await navigate('/#overview');
    await visible('.portfolio-table [data-freshness="needs_reassessment"]', 'Cần đánh giá lại');
    await visible('.portfolio-table', projectTitle);
    await pair('portfolio', '.risk-portfolio');
    await browser.send('Network.emulateNetworkConditions',{ offline:true, latency:0, downloadThroughput:0, uploadThroughput:0 });
    await click('Tải lại');
    await visible('main','Không tải được danh mục dự án.');
    await browser.send('Network.emulateNetworkConditions',{ offline:false, latency:500, downloadThroughput:-1, uploadThroughput:-1 });
    await click('Thử tải danh mục');
    await visible('main','Đang tải danh mục dự án…');
    await visible('.portfolio-table',projectTitle);
    await browser.send('Network.emulateNetworkConditions',{ offline:false, latency:0, downloadThroughput:-1, uploadThroughput:-1 });
    assert.equal(inferences.length, 1);
    assert.equal(network.slice(before).some(item => item.method === 'POST' && item.path.endsWith('/risk-assessments')), false);
    await click(projectTitle);
    await visible('#project-risk-panel', 'Cần đánh giá lại');
    for (const role of ['hr', 'dev']) await runtime.http(role, 'GET', '/portfolio/overview', 403);
  },
  async finish({ runtime, browser, project, projectTitle, inferences, path, task, day, before }) {
    const { db, http, evidence } = runtime;
    const { send, visible, click, by, pair, logout, login, stopAi } = browser;
    const records = await storedAssessments(db, project);
    assert.equal(records.length, 2);
    records.forEach((row, index) => verifySnapshot(row, inferences[index].body));
    await visible('#risk-history-title');
    await pair('history', '#risk-history-title');
    await by('.risk-history tbody tr:first-child button');
    await visible('[aria-labelledby="risk-detail-title"]', 'Feature đã đối chiếu');
    await pair('detail', '#risk-detail-title');
    await by('.risk-history tbody tr:nth-child(2) button:nth-child(2)');
    await by('.risk-history tbody tr:first-child button:nth-child(3)');
    await click('So sánh hai lượt');
    await visible('[aria-labelledby="risk-comparison-title"]', 'điểm phần trăm');
    await pair('comparison', '#risk-comparison-title');
    await pair('trend', '#risk-trend-title');
    await send('Page.reload');
    await visible('#project-detail-title', projectTitle);
    await by('#project-tab-risk');
    await visible('.risk-history tbody tr:nth-child(2)');
    await logout();
    await login('pm', `/#project/${project}`);
    await by('#project-tab-risk');
    await visible('.risk-history tbody tr:nth-child(2)');
    assert.deepEqual((await storedAssessments(db, project)).map(row => row.id), records.map(row => row.id));
    await http('pm-other', 'GET', `/projects/${project}/risk-assessments`, 403);
    const work = (await http('pm','GET',path,200)).data.find(row => row.id === task.id);
    assert.equal(work.status, 'DONE');

    const { id: empty } = (await http('pm','POST','/projects',201,{ name:'Dự án rỗng nghiệm thu' })).data;
    await browser.navigate(`/#project/${empty}`);
    await by('#project-tab-risk');
    await visible('#project-risk-panel', 'Chưa có lượt đánh giá');
    await click('Đánh giá rủi ro');
    await visible('#project-risk-panel', 'Không có công việc đang mở đến hạn');
    assert.equal((await storedAssessments(db, empty))[0].probability, null);
    await stopAi();
    await click('Đánh giá lại');
    await visible('#project-risk-panel [role=alert]', 'Chưa có kết quả mới');
    assert.equal((await storedAssessments(db, empty)).length, 1);
    evidence.observations = { ...evidence.observations, assessmentIds: records.map(row => row.id), day, protectedAfterApply: before,
      realInferenceScores: records.map(row => row.probability), overviewNoInference: true,
      reloadAndRelogin: true, Xai: true, comparison: true, trend: true, roleIsolation: true,
      unscored: true, empty: true, upstreamOutage: true, dashboardLoadingAndErrorRecovery:true };
  },
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runTaskWorkflowChrome(riskRuntime('chrome'), riskIntelligenceBrowserChecks);
}
