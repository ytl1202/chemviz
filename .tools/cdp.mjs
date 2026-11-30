
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export async function launch({ width = 1440, height = 900, mobile = false, port = 9333 } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'cv-'));
  const args = ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + dir,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking',
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars',
    '--window-size=' + width + ',' + height, 'about:blank'];
  const proc = spawn(CHROME, args, { stdio: 'ignore', detached: false });
  let wsUrl = null;
  for (let i = 0; i < 100; i++) {
    await new Promise(r => setTimeout(r, 150));
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json/list');
      const list = await r.json();
      const page = list.find(t => t.type === 'page');
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch (e) {}
  }
  if (!wsUrl) { try { proc.kill(); } catch (e) {} throw new Error('chrome cdp not ready'); }
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.method + ' ' + JSON.stringify(msg.error)));
      else res(msg.result);
    } else if (msg.method) {
      events.push(msg);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const mid = ++id; pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  if (mobile) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  } else {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }
  const page = {
    send, events,
    async goto(url) {
      await send('Page.navigate', { url });
      await page.waitForLoad();
    },
    async waitForLoad(timeout = 20000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
        if (r.result.value === 'complete') { await new Promise(r => setTimeout(r, 400)); return; }
        await new Promise(r => setTimeout(r, 100));
      }
      throw new Error('load timeout');
    },
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) {
        throw new Error('EVAL: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      }
      return r.result.value;
    },
    async shot(file, clip) {
      const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    async mouse(type, x, y, extra = {}) {
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...extra });
    },
    async drag(x1, y1, x2, y2, steps = 12) {
      await page.mouse('mousePressed', x1, y1);
      for (let i = 1; i <= steps; i++) {
        await page.mouse('mouseMoved', x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, { button: 'left' });
      }
      await page.mouse('mouseReleased', x2, y2);
    },
    async clickSel(sel) {
      const box = await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; })()`);
      if (!box) throw new Error('selector not found: ' + sel);
      await page.mouse('mousePressed', box.x, box.y);
      await page.mouse('mouseReleased', box.x, box.y);
      await new Promise(r => setTimeout(r, 250));
      return box;
    },
    consoleLog() {
      return events.filter(e => e.method === 'Runtime.consoleAPICalled').map(e => ({
        type: e.params.type,
        text: e.params.args.map(a => a.value ?? a.description ?? a.type).join(' '),
      }));
    },
    exceptions() {
      return events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text);
    },
    logEntries() {
      return events.filter(e => e.method === 'Log.entryAdded').map(e => ({ level: e.params.entry.level, text: e.params.entry.text, url: e.params.entry.url }));
    },
  };
  return {
    page,
    async close() {
      try { ws.close(); } catch (e) {}
      try { proc.kill(); } catch (e) {}
      await new Promise(r => setTimeout(r, 300));
      try { rmSync(dir, { recursive: true, force: true }); } catch (e) {}
    },
  };
}
