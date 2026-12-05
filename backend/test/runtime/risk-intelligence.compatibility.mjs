import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { assessmentDateInVietnam } from '../../dist/projects/project-risk.service.js';
import { start, stop, waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';
import { withChrome } from './showcase-chrome.mjs';
import { dateOffset } from './task-workflow-runtime.mjs';
import { riskRuntime, storedAssessments } from './risk-intelligence-runtime.mjs';

const options = { ...riskRuntime('chrome'), compatibility:true, ports:{ db:38482, api:35482, web:54482, risk:58482 } };
await withRuntime('chrome', async runtime => {
  const { backendRoot, db, http, evidence } = runtime;
  const name = 'So khớp UI và Backend 010/011';
  const { id:project } = (await http('pm','POST','/projects',201,{ name })).data;
  const { id:sprint } = (await http('pm','POST',`/projects/${project}/sprints`,201,{ name:'Sprint tương thích' })).data;
  const task = (await http('pm','POST',`/sprints/${sprint}/tasks`,201,
    { title:'Task mở', dueDate:dateOffset(assessmentDateInVietnam(new Date()),1) })).data;

  const baseline = resolve(backendRoot,'../.local/mvp011/baseline');
  await withChrome({ ...runtime, frontendRoot:resolve(baseline,'frontend') }, async ({ login, visible, by, click, exceptions }) => {
    await login('pm',`/#project/${project}`);
    await visible('#project-detail-title',name);
    await by('#project-tab-risk');
    await click('Đánh giá rủi ro');
    await visible('#project-risk-panel','Kết quả tại lượt đánh giá');
    await visible('#project-risk-panel .risk-score');
    assert.deepEqual(exceptions,[]);
  });
  const saved = await storedAssessments(db,project);
  assert.equal(saved.length,1);
  assert.equal(saved[0].status,'scored');

  const legacyPort = 35483;
  const legacyBase = `http://127.0.0.1:${legacyPort}`;
  const legacy = start(process.execPath,['dist/main.js'],resolve(baseline,'backend'),{ ...process.env, PORT:String(legacyPort) });
  try {
    await waitFor(async () => (await fetch(legacyBase + '/health')).ok,'Backend 010',legacy);
    await withChrome({ ...runtime, base:legacyBase }, async ({ login, visible, by, click, navigate, evaluate, exceptions, network }) => {
      await login('pm','/#overview');
      await visible('main','Chỉ số danh mục chưa khả dụng');
      await visible('.workspace-tools','Công cụ theo dự án');
      await navigate(`/#project/${project}`);
      await visible('#project-detail-title',name);
      await by('#project-tab-risk');
      await visible('#project-risk-panel','Lịch sử đánh giá chưa khả dụng');
      await click('Đánh giá rủi ro');
      await visible('#project-risk-panel','Kết quả tại lượt đánh giá');
      await visible('#project-risk-panel .risk-score');
      assert.equal(network.filter(item => item.method === 'POST' && item.path.endsWith('/risk-assessments')).length,1);
      const legacyPatch = await evaluate(async (sprintId, taskId, expectedRevision) => {
        const response = await fetch(`/api/sprints/${sprintId}/tasks/${taskId}`,{ method:'PATCH',
          headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ expectedRevision,estimatedHours:3.5 }) });
        return { status:response.status, task:await response.json() };
      },sprint,task.id,task.workflowRevision);
      assert.equal(legacyPatch.status,200);
      assert.equal(legacyPatch.task.estimatedHours,3.5);
      assert.deepEqual(exceptions,[]);
    });
    assert.deepEqual((await storedAssessments(db,project)).map(row => row.id), saved.map(row => row.id));
  } finally { await stop(legacy); }
  evidence.observations = { baseline:'1f532f361fc3505e9c2df6d3502634da7317bb9b',
    ui010Backend011:{ legacyCoreRead:true, assessmentSaved:true },
    ui011Backend010:{ legacyFallback:true, assessmentDisplayed:true, noFalsePersistence:true, legacyTaskWrite:true }, fixtureId:project };
}, options);
