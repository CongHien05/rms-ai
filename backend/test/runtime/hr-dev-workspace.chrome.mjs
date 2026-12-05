import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { start, stop, waitFor, withRuntime } from './hr-dev-workspace-runtime.mjs';

await withRuntime('chrome', async ({ root, evidencePath, evidence, backendRoot, ports, base, origin, risk,
  email, password, projectId, week, devId, db, http }) => {
  const frontRoot = resolve(backendRoot, '../frontend');
  const aiRoot = resolve(process.env.RMS009_AI_ROOT ?? resolve(root, '../../../ai-service'));
  const python = process.env.RMS009_AI_PYTHON ?? resolve(aiRoot, '.venv/Scripts/python.exe');
  const ai = start(python, ['-B', '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(ports.risk)], aiRoot);
  const web = start(process.execPath, ['--input-type=module', '-e',
    "import { createServer } from 'vite'; " +
    "const server = await createServer({cacheDir: process.env.RMS009_VITE_CACHE, server: {host: '127.0.0.1', port: Number(process.env.RMS009_WEB_PORT), strictPort: true}}); " +
    'await server.listen();'], frontRoot, { ...process.env, BACKEND_URL: base, RMS009_VITE_CACHE: resolve(root, 'vite-cache'), RMS009_WEB_PORT: String(ports.web) });
  let chrome, socket;
  try {
    await waitFor(async () => (await fetch(risk + '/health')).ok, 'FastAPI', ai);
    await waitFor(async () => (await fetch(origin)).ok, 'Vite', web);
    const profile = await mkdtemp(resolve(evidencePath, 'profile-'));
    const executable = process.env.RMS009_CHROME ?? resolve(process.env.ProgramFiles ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe');
    chrome = start(executable, ['--headless=new','--disable-gpu','--no-sandbox','--disable-dev-shm-usage',
      '--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',
      '--user-data-dir=' + profile, 'about:blank'], evidencePath);
    const [port] = await waitFor(() => readFile(resolve(profile, 'DevToolsActivePort'), 'utf8').then(data => data.split('\n')), 'Chrome', chrome);
    const debug = `http://127.0.0.1:${port.trim()}`;
    const [tab] = await (await fetch(debug + '/json/list')).json();
    evidence.browser = (await (await fetch(debug + '/json/version')).json()).Browser;
    socket = new WebSocket(tab.webSocketDebuggerUrl);
    await once(socket, 'open');
    const pending = new Map(), network = [], exceptions = [];
    let next = 0;
    socket.addEventListener('message', ({ data }) => {
      const m = JSON.parse(data);
      pending.get(m.id)?.(m);
      if (m.method === 'Network.requestWillBeSent' && m.params.request.url.startsWith(origin + '/api/')) {
        network.push({ method: m.params.request.method, path: new URL(m.params.request.url).pathname });
      }
      if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++next;
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(method)); }, 12000);
      pending.set(id, message => {
        pending.delete(id); clearTimeout(timeout);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
    async function evaluate(fn, ...args) {
      const result = await send('Runtime.evaluate', {
        expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'Chrome evaluation failed');
      return result.result.value;
    }
    async function visible(selector, text = '') {
      try {
        return await waitFor(() => evaluate((s, t) => {
          const element = document.querySelector(s);
          return !!element?.getClientRects().length && element.innerText?.includes(t);
        }, selector, text), `Chrome: ${selector} ${text}`, chrome);
      } catch (error) {
        const dom = await evaluate(() => document.body?.innerText.slice(0, 1700));
        throw new Error(`${error.message}\n${dom}`);
      }
    }
    const click = label => waitFor(() => evaluate(text => {
      const button = [...document.querySelectorAll('button')].find(item => item.textContent.trim() === text && !item.disabled && item.getClientRects().length);
      if (!button) return false;
      button.click();
      return true;
    }, label), label, chrome);
    const by = selector => waitFor(() => evaluate(s => {
      const element = document.querySelector(s);
      if (!element?.getClientRects().length || element.disabled) return false;
      element.click();
      return true;
    }, selector), selector, chrome);
    const field = (selector, value) => waitFor(() => evaluate((s, v) => {
      const el = document.querySelector(s);
      if (!el || el.disabled) return false;
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v);
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement || el.type === 'date' ? 'change' : 'input', { bubbles: true }));
      return true;
    }, selector, value), selector, chrome);
    const navigate = path => send('Page.navigate', { url: origin + path });
    async function login(role, path = '/') {
      await navigate(path);
      await visible('#login-title', 'Đăng nhập');
      await evaluate((emailValue, secret) => {
        document.querySelector('input[name=email]').value = emailValue;
        document.querySelector('input[name=password]').value = secret;
      }, email(role), password);
      await click('Đăng nhập');
      await visible('.role-code', role === 'dev-other' ? 'DEV' : role.toUpperCase());
    }
    async function logout() {
      await by('.sidebar-logout');
      await visible('#login-title', 'Đăng nhập');
    }
    const resize = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    async function pair(name, selector) {
      for (const [width, height] of [[1366,768],[390,844]]) {
        await resize(width, height);
        await delay(180);
        await evaluate(s => { document.activeElement?.blur(); document.querySelector(s)?.scrollIntoView({ block: 'start' }); }, selector);
        const sizes = await evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
        assert.ok(sizes.content <= sizes.viewport, `${name} ${JSON.stringify(sizes)}`);
        const png = await send('Page.captureScreenshot', { format: 'png' });
        const file = `${name}-${width}.png`;
        await writeFile(resolve(evidencePath, file), Buffer.from(png.data, 'base64'));
        evidence.screenshots.push(file);
      }
      await resize(1366, 768);
    }
    const count = async table => Number((await db.query(`SELECT COUNT(*) AS n FROM ${table}`))[0][0].n);
    const [[operator]] = await db.execute('SELECT displayName FROM employees WHERE id=?', [devId]);
    const employeeName = 'Nhân sự nghiệm thu 009';
    const skillName = 'Kỹ năng nghiệm thu 009';
    const search = '.employee-toolbar input[type=search]';
    const rec = '#project-resource-recommendations', opt = '#project-resource-optimization', workflow = '#project-panel-workflow';
    const selectTab = tab => by('#project-tab-' + tab);
    evidence.screenshots = [];
    await send('Network.enable');
    await send('Runtime.enable');
    await resize(1366, 768);
    await login('hr');
    const accountCount = await count('user_accounts');
    await click('Xem nhân sự');
    await visible('.employee-directory', 'Tên nhân sự');
    await click('Thêm nhân sự');
    await field('form[aria-label="Thêm nhân sự"] input', employeeName);
    const sent = network.length;
    await evaluate(() => {
      const button = document.querySelector('form[aria-label="Thêm nhân sự"] button[type=submit]');
      button.click(); button.click();
    });
    await visible('main', 'Đã thêm nhân sự.');
    await visible('.employee-directory', 'Tên nhân sự');
    assert.equal(network.slice(sent).filter(row => row.method === 'POST' && row.path === '/api/employees').length, 1);
    assert.equal(await count('user_accounts'), accountCount);
    assert.equal(Number((await db.execute('SELECT COUNT(*) AS n FROM employees WHERE displayName=?', [employeeName]))[0][0].n), 1);

    await click('Kỹ năng');
    await click('Thêm kỹ năng');
    await field('form[aria-label="Thêm kỹ năng"] input', skillName);
    await click('Thêm kỹ năng');
    await visible('main', 'Đã thêm kỹ năng.');
    await visible('.data-list');
    if (!await evaluate(name => document.querySelector('.data-list').innerText.includes(name), skillName)) {
      await click('Trang sau');
    }
    await visible('.data-list', skillName);
    await pair('hr-ky-nang', '#hr-skills-title');
    const [[skill]] = await db.execute('SELECT id FROM skills WHERE name=?', [skillName]);
    await click('Nhân sự');
    await visible('.employee-directory', 'Tên nhân sự');
    await field(search, operator.displayName);
    await by(`button[aria-label="Cập nhật nguồn lực ${operator.displayName}"]`);
    await visible('[aria-labelledby=employee-maintenance-title]', operator.displayName);
    await visible('form[aria-label="Gắn kỹ năng"] select', skillName);
    await field('form[aria-label="Gắn kỹ năng"] select', skill.id);
    await click('Gắn kỹ năng');
    await visible('main', 'Đã gắn kỹ năng.');
    await visible('.employee-directory', skillName);
    await field('form[aria-label="Cập nhật quỹ giờ"] input', '12');
    await pair('hr-cap-nhat-nguon-luc', '#employee-maintenance-title');
    await click('Lưu quỹ giờ');
    await visible('main', 'Đã cập nhật quỹ giờ.');
    await visible('.employee-directory tbody', '12 giờ');
    const [[hrSaved]] = await db.execute('SELECT availableHours FROM employees WHERE id=?', [devId]);
    assert.equal(hrSaved.availableHours, 12);

    await logout();
    await login('pm', `/#project/${projectId}`);
    await visible('#project-detail-title', 'Hệ thống cổng thanh toán');
    await selectTab('risk');
    await click('Đánh giá rủi ro');
    await visible('#project-risk-panel .risk-score');
    await selectTab('resources');
    await click('Đề xuất nhân sự');
    await visible(rec, skillName);
    await field(rec + ' select', skill.id);
    await field(rec + ' input[type=number]', '2');
    await click('Xem đề xuất');
    await visible(rec, operator.displayName);
    await by(`${rec} [aria-label="Mô phỏng với ${operator.displayName}"]`);
    await click('Xác nhận và mô phỏng');
    await visible(workflow, 'Giờ trống giả định còn lại');
    await click('Từ chối');
    await visible(workflow, 'Đã lưu quyết định từ chối');
    assert.equal(await count('project_allocations'), 0);

    await selectTab('resources');
    await click('Tối ưu phân bổ');
    await visible(opt, skillName);
    await field(opt + ' select', skill.id);
    await field(opt + ' input[inputmode=decimal]', '2');
    await click('Tính phương án');
    await visible('.optimization-summary', '100%');
    await visible('.optimization-result', operator.displayName);
    await by('.optimization-result button');
    await click('Xác nhận và mô phỏng');
    await visible(workflow, 'Giờ trống giả định còn lại');
    await click('Chấp nhận');
    await visible(workflow, 'Đã lưu quyết định chấp nhận');
    assert.equal(await count('project_allocations'), 0);
    const beforeApply = await http('dev', 'GET', '/auth/me/allocations', 200);
    assert.equal(beforeApply.data.items.length, 0);
    await http('hr', 'PATCH', `/employees/${devId}/availability`, 200,
      { weekStart: week, declaredHoursExact: '11e0', expectedDeclaredHoursExact: '12e0' });
    await click('Áp dụng phân bổ');
    await visible(workflow, 'Dữ liệu đã thay đổi.');
    assert.equal(await count('project_allocations'), 0);
    await click('Mô phỏng lại');
    await click('Xác nhận và mô phỏng');
    await visible(workflow, 'Giờ trống giả định còn lại');
    await click('Chấp nhận');
    await visible(workflow, 'Đã lưu quyết định chấp nhận');
    await click('Áp dụng phân bổ');
    await visible('.allocation-receipt', 'Đã áp dụng phân bổ');
    await visible('.allocation-receipt', '2 giờ');
    const [[allocation]] = await db.query('SELECT employeeId,skillId,hoursExact FROM project_allocations');
    assert.deepEqual(allocation, { employeeId: devId, skillId: skill.id, hoursExact: '2e0' });

    await logout();
    await login('hr');
    await click('Xem nhân sự');
    await visible('.employee-directory', 'Tên nhân sự');
    await field(search, operator.displayName);
    await visible('.employee-directory tbody', '9 giờ');
    const capacityBefore = await evaluate(() => document.querySelector('.employee-capacity dl').innerText);
    assert.match(capacityBefore, /Khai báo\s+11 giờ\s+Đã phân bổ\s+2 giờ\s+Còn lại\s+9 giờ/);
    await pair('hr-quy-gio-sau-apply', '#employees-view-title');
    await by(`button[aria-label="Cập nhật nguồn lực ${operator.displayName}"]`);
    await field('form[aria-label="Cập nhật quỹ giờ"] input', '1');
    await click('Lưu quỹ giờ');
    await visible('form[aria-label="Cập nhật quỹ giờ"] [role=alert]', '2 giờ đã phân bổ');
    await pair('hr-tu-choi-giam-quy', '#employee-maintenance-title');
    assert.equal((await db.execute('SELECT availableHours FROM employees WHERE id=?', [devId]))[0][0].availableHours, 11);
    await send('Page.reload');
    await visible('#hr-overview-title', 'Tổng quan nguồn lực');
    await click('Xem nhân sự');
    await visible('.employee-directory', 'Tên nhân sự');
    await field(search, operator.displayName);
    await visible('.employee-directory tbody', '9 giờ');
    await visible('.employee-directory tbody', skillName);
    await field(search, employeeName);
    await visible('.employee-directory tbody', employeeName);

    await logout();
    await login('dev');
    await visible('.dev-profile', operator.displayName);
    await visible('.dev-capacity', '9 giờ');
    await click('Phân bổ của tôi');
    await visible('.dev-allocation-list', skillName);
    await visible('.dev-allocation-list', 'Hệ thống cổng thanh toán');
    await visible('.dev-allocation-list', '2 giờ');
    await pair('dev-phan-bo-ca-nhan', '#dev-workspace-title');
    await send('Page.reload');
    await visible('#dev-workspace-title', 'Tổng quan của tôi');
    await click('Phân bổ của tôi');
    await visible('.dev-allocation-list', skillName);
    await click('Công việc');
    await visible('main', 'Chưa có ngữ cảnh công việc');
    await logout();
    await login('dev-other');
    await click('Phân bổ của tôi');
    await visible('main', 'Tuần này chưa có phân bổ đã áp dụng.');
    await logout();
    assert.equal((await http('dev-other', 'GET', '/auth/me/allocations', 200)).data.items.length, 0);
    assert.deepEqual(exceptions, []);
    evidence.observations = { hrCreationAndLink: true, hrDoubleSubmitRequests: 1, accountsUnchanged: true,
      newDataInRecommendationAndOptimization: true, riskFromFastApi: true, rejectAndAcceptOnlyAllocations: 0,
      appliedExactlyOnce: true, staleApplyRejectedAndReplanned: true, declared: 11, allocated: 2, remaining: 9, belowAllocatedRejected: true,
      reloadHrAndDev: true, personalAllocations: 1, otherDev: 0 };
  } finally {
    socket?.close();
    await Promise.all([stop(chrome), stop(web), stop(ai)]);
  }
});
