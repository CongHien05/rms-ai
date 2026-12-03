import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

async function until(check, description) {
  for (let i = 0; i < 120; i++) {
    const value = await check();
    if (value) return value;
    await pause(150);
  }
  throw new Error('Chrome: ' + description);
}

async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const finished = once(child, 'exit');
  child.kill();
  await Promise.race([finished, pause(3000)]);
}

export async function runChrome({ back, origin, cookie, project, weekStart }) {
  const evidence = resolve('../.local/pm-optimization005');
  await mkdir(evidence, { recursive: true });
  const profile = await mkdtemp(resolve(evidence, 'chrome-'));
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5197','--strictPort'], {
    cwd: resolve('../frontend'), env: { ...process.env, BACKEND_URL: back }, stdio: 'ignore', windowsHide: true,
  });
  const chrome = spawn(process.env.PM005_CHROME_PATH, ['--headless=new','--disable-gpu','--in-process-gpu','--disable-software-rasterizer',
    '--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=9239',`--user-data-dir=${profile}`,'about:blank'], {
    stdio: 'ignore', windowsHide: true,
  });
  let socket;
  try {
    const target = await until(async () => {
      const response = await fetch('http://127.0.0.1:9239/json/version').catch(() => null);
      if (response?.ok) return response.json();
    },'debugger');
    await until(async () => (await fetch(origin).catch(() => null))?.ok,'Vite');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await once(socket,'open');
    let sequence = 0;
    const pending = new Map();
    socket.addEventListener('message', ({ data }) => {
      const value = JSON.parse(data);
      pending.get(value.id)?.(value);
    });
    const send = (method, params = {}, sessionId) => new Promise((done,reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); },15000);
      pending.set(id, value => {
        pending.delete(id);
        clearTimeout(timer);
        if (value.error) reject(new Error(value.error.message));
        else done(value.result);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const { browserContextId } = await send('Target.createBrowserContext',{ disposeOnDetach:true });
    const { targetId } = await send('Target.createTarget',{ url:'about:blank',browserContextId });
    const { sessionId } = await send('Target.attachToTarget',{ targetId,flatten:true });
    const page = (method, params) => send(method,params,sessionId);
    async function evaluate(fn,...args) {
      const value = await page('Runtime.evaluate',{
        expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true,
      });
      assert.equal(value.exceptionDetails,undefined);
      return value.result.value;
    }
    const visible = text => until(() => evaluate(value => document.body?.innerText.includes(value),text), text);
    const click = text => until(() => evaluate(value => {
      const button = [...document.querySelectorAll('button')].find(item =>
        item.textContent.trim() === value && !item.disabled && item.getClientRects().length);
      if (!button) return false;
      button.click();
      return true;
    },text),text);
    const equal = cookie.indexOf('=');
    await page('Network.setCookie', { name: cookie.slice(0,equal), value: cookie.slice(equal+1), url: origin, httpOnly: true });
    await page('Emulation.setDeviceMetricsOverride',{ width:1280,height:900,deviceScaleFactor:1,mobile:false });
    await page('Page.navigate',{ url: origin + '/#project/' + project });
    await visible('Runtime 005 Browser');
    await click('Tối ưu phân bổ');
    await visible('Thêm nhu cầu');
    await click('Thêm nhu cầu');
    assert.equal(await evaluate(week => {
      const panel = document.querySelector('#project-resource-optimization');
      const update = (input,value) => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,value);
        input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input',{ bubbles:true }));
      };
      const selects = [...panel.querySelectorAll('select')];
      update(selects[0],[...selects[0].options].find(item => item.text === 'Browser TypeScript').value);
      update(selects[1],[...selects[1].options].find(item => item.text === 'Browser SQL').value);
      update(panel.querySelector('input[type=date]'),week);
      for (const [i,input] of [...panel.querySelectorAll('input[inputmode=decimal]')].entries()) update(input,i ? '0.3' : '0.6');
      return selects.length;
    },weekStart),2);
    await click('Tính phương án');
    await visible('Tối đa tổng giờ đáp ứng');
    await visible('Browser Bình');
    for (const width of [1280,390]) {
      await page('Emulation.setDeviceMetricsOverride',{ width,height:900,deviceScaleFactor:1,mobile:false });
      assert.equal(await evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),true);
      const metrics = await page('Page.getLayoutMetrics');
      const screen = await page('Page.captureScreenshot',{ format:'png',captureBeyondViewport:true,clip: {
        x:0,y:0,width,height:Math.ceil(metrics.cssContentSize.height),scale:1,
      } });
      await writeFile(resolve(evidence,`optimization-${width}.png`),Buffer.from(screen.data,'base64'));
    }
    await click('Chọn mô phỏng');
    await click('Xác nhận và mô phỏng');
    await visible('Giờ hỗ trợ giả định');
    await click('Chấp nhận');
    await visible('Đã lưu quyết định chấp nhận.');
    await evaluate(() => {
      const original = window.fetch;
      let awaitingObservation = false;
      window.fetch = async (resource, init) => {
        const isApply = String(resource).endsWith('/apply');
        if (isApply && init?.method === 'GET' && awaitingObservation) {
          window.fetch = original;
          const decisionId = String(resource).split('/').at(-2);
          return Response.json({ decisionId, status: 'NOT_APPLIED', latestFailure: null });
        }
        const response = await original(resource, init);
        if (isApply && init?.method === 'POST' && response.status === 201) {
          awaitingObservation = true;
          return Response.json({ code: 'APPLICATION_UNCONFIRMED' }, { status: 503 });
        }
        return response;
      };
    });
    await click('Áp dụng phân bổ');
    await visible('Chưa xác nhận được kết quả');
    assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.optimization-demand input')].map(field => field.value)), ['0.6','0.3']);
    await click('Đối chiếu phân bổ');
    await visible('Tại thời điểm đối chiếu chưa ghi nhận phân bổ');
    assert.equal(await evaluate(() => [...document.querySelectorAll('.optimization-demand input')]
      .every(field => field.disabled)), true);
    await click('Đối chiếu phân bổ');
    await visible('Quỹ giờ đã thay đổi');
    const remaining = await evaluate(() => [...document.querySelectorAll('.optimization-demand input')].map(field => field.value));
    assert.ok([['0.2','0.3'],['0.4','0.3'],['0.6']].some(expected => JSON.stringify(expected) === JSON.stringify(remaining)));
    await click('Xác nhận nhu cầu và tính lại');
    await until(() => evaluate(() => {
      const result = document.querySelector('.optimization-results');
      return result?.textContent.includes('Thiếu 0 giờ') && !document.body.innerText.includes('Quỹ giờ đã thay đổi');
    }),'re-optimization');
    console.log('Chrome: 1280/390, chia giờ, What-if, ACCEPT, Apply, GET đối chiếu và tính lại PASS.');
  } finally {
    socket?.close();
    await Promise.all([stop(chrome),stop(server)]);
  }
}
