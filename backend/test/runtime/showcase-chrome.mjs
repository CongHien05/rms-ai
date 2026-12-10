import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { start, stop, waitFor } from './hr-dev-workspace-runtime.mjs';

export async function withChrome({ evidencePath, evidence, backendRoot, frontendRoot, ports, base, origin, risk, email, password },
  scenario, { viewports = [[1366, 768], [390, 844]] } = {}) {
  const frontRoot = frontendRoot ?? resolve(backendRoot, '../frontend');
  const aiRoot = resolve(process.env.RMS009_AI_ROOT ?? resolve(backendRoot, '../ai-service'));
  const python = process.env.RMS009_AI_PYTHON ?? resolve(aiRoot, '.venv/Scripts/python.exe');
  const ai = start(python, ['-B', '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(ports.risk)], aiRoot);
  const web = start(process.execPath, ['--input-type=module', '-e',
    "import { createServer } from 'vite'; " +
    "const server = await createServer({cacheDir: process.env.RMS009_VITE_CACHE, server: {host: '127.0.0.1', port: Number(process.env.RMS009_WEB_PORT), strictPort: true}}); " +
    'await server.listen();'], frontRoot, { ...process.env, BACKEND_URL: base,
    RMS009_VITE_CACHE: frontendRoot ? resolve(evidencePath, 'legacy-vite-cache') : resolve(evidencePath, 'vite-cache'),
    RMS009_WEB_PORT: String(ports.web) });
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
    const browser = await (await fetch(debug + '/json/version')).json();
    evidence.browser = browser.Browser;
    socket = new WebSocket(browser.webSocketDebuggerUrl);
    await once(socket, 'open');
    const pending = new Map(), network = [], exceptions = [];
    let next = 0;
    let session;
    socket.addEventListener('message', ({ data }) => {
      const m = JSON.parse(data);
      pending.get(m.id)?.(m);
      if (m.method === 'Network.requestWillBeSent' && m.params.request.url.startsWith(origin + '/api/')) {
        network.push({ method: m.params.request.method, path: new URL(m.params.request.url).pathname });
      }
      if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
    });
    const command = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++next;
      const timeout = setTimeout(() => { pending.delete(id); reject(new Error(method)); }, 12000);
      pending.set(id, message => {
        pending.delete(id); clearTimeout(timeout);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    const send = (method, params = {}) => command(method, params, session);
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
      await visible('.role-code, .role-pill', role.split('-')[0].toUpperCase());
    }
    async function logout() {
      await by('.sidebar-logout');
      await visible('#login-title', 'Đăng nhập');
    }
    const resize = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    async function pair(name, selector) {
      for (const [width, height] of viewports) {
        await resize(width, height);
        await delay(180);
        await evaluate(s => { document.activeElement?.blur(); document.querySelector(s)?.scrollIntoView({ block: 'start' }); }, selector);
        const sizes = await evaluate(() => ({ viewport: innerWidth, height: innerHeight, content: document.documentElement.scrollWidth }));
        assert.equal(sizes.viewport, width);
        assert.equal(sizes.height, height);
        assert.ok(sizes.content <= sizes.viewport, `${name} ${JSON.stringify(sizes)}`);
        const png = await send('Page.captureScreenshot', { format: 'png' });
        const file = `${name}-${width}.png`;
        await writeFile(resolve(evidencePath, file), Buffer.from(png.data, 'base64'));
        evidence.screenshots.push(file);
      }
      await resize(1366, 768);
    }
    async function selectPage(page) {
      session = page.sessionId;
      await command('Target.activateTarget', { targetId: page.targetId });
      await send('Network.enable');
      await send('Runtime.enable');
      await resize(1366, 768);
    }
    async function attach(targetId) {
      const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
      return { targetId, sessionId };
    }
    async function newPage() {
      const { browserContextId } = await command('Target.createBrowserContext');
      const { targetId } = await command('Target.createTarget', { url: 'about:blank', browserContextId });
      const page = await attach(targetId);
      await selectPage(page);
      return page;
    }
    const mainPage = await attach(tab.id);
    evidence.screenshots = [];
    await selectPage(mainPage);
    return await scenario({ send, evaluate, visible, click, by, field, navigate, login, logout, pair, resize, network,
      exceptions, mainPage, newPage, selectPage, stopAi: () => stop(ai) });
  } finally {
    socket?.close();
    await Promise.all([stop(chrome), stop(web), stop(ai)]);
  }
}
