// Minimal Chrome DevTools Protocol driver for the proof (no dependencies: Node 24 has WebSocket and fetch).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ profile, width, height, port, init }) {
  const chrome = CANDIDATES.find((p) => existsSync(p));
  if (!chrome) throw new Error('Chrome not found; set CHROME_PATH');
  mkdirSync(profile, { recursive: true });
  const proc = spawn(
    chrome,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--font-render-hinting=none',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(
        (t) => t.type === 'page',
      );
    } catch {}
  }
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  // Content-Security-Policy refusals, from every frame (the srcdoc timetable frames too).
  const csp = [];
  let loaded = null;
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown')
      errors.push(
        m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text,
      );
    else if (
      m.method === 'Log.entryAdded' &&
      /Content Security Policy/i.test(m.params.entry.text ?? '')
    )
      csp.push(m.params.entry.text);
    else if (m.method === 'Page.loadEventFired' && loaded) {
      loaded();
      loaded = null;
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, (m) =>
        m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result),
      );
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: true,
  });
  if (init) await send('Page.addScriptToEvaluateOnNewDocument', { source: init });

  const api = {
    errors,
    csp,
    async go(url) {
      const done = new Promise((r) => {
        loaded = r;
      });
      await send('Page.navigate', { url });
      await Promise.race([done, sleep(15000)]);
    },
    async eval(expr) {
      const r = await send('Runtime.evaluate', {
        expression: expr,
        returnByValue: true,
        awaitPromise: true,
      });
      if (r.exceptionDetails)
        throw new Error(r.exceptionDetails.exception?.description ?? 'eval failed');
      return r.result.value;
    },
    async shot() {
      return (await send('Page.captureScreenshot', { format: 'png' })).data;
    },
    async close() {
      try {
        await send('Browser.close');
      } catch {}
      proc.kill();
    },
  };
  return api;
}

export { sleep };
export const profileDir = (out, name) => join(out, '.profiles', name);
