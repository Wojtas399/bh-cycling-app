import { spawn } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [page, outDir, durArg, ...rest] = process.argv.slice(2);
if (!page || !outDir || !durArg || !rest.length) {
  console.error(
    'usage: node capture.mjs <video.html> <outDir> <duration> all [part/parts]|<times…>',
  );
  process.exit(1);
}
const FPS = 30,
  DURATION = parseFloat(durArg);
const pagePath = resolve(page);
mkdirSync(outDir, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'changelog-video-chrome-'));
const chromeBin =
  process.env.CHROME ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    '--remote-debugging-port=0',
    '--window-size=1920,1080',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--force-color-profile=srgb',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) {
  try {
    const port = readFileSync(
      join(profile, 'DevToolsActivePort'),
      'utf8',
    ).split('\n')[0];
    targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    if (targets.find(t => t.type === 'page')) break;
  } catch {}
  await sleep(200);
}
const ws = new WebSocket(
  targets.find(t => t.type === 'page').webSocketDebuggerUrl,
);
await new Promise(r => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  } else if (m.method)
    waiters.filter(w => w.method === m.method).forEach(w => w.fn(m));
});
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, m =>
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result),
    );
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evalJs = async expr => {
  const r = await send('Runtime.evaluate', {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};

try {
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const loaded = new Promise(r =>
    waiters.push({ method: 'Page.loadEventFired', fn: r }),
  );
  await send('Page.navigate', { url: 'file://' + pagePath });
  await loaded;
  await evalJs('window.__ready');

  const shot = async (t, file) => {
    await evalJs(
      `render(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`,
    );
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(data, 'base64'));
  };

  if (rest[0] === 'all') {
    const total = Math.round(FPS * DURATION);
    const [part, parts] = (rest[1] ?? '1/1').split('/').map(Number);
    const first = Math.floor((total * (part - 1)) / parts),
      end = Math.floor((total * part) / parts);
    for (let f = first; f < end; f++) {
      await shot(
        f / FPS,
        resolve(outDir, `f${String(f).padStart(4, '0')}.png`),
      );
      if ((f - first) % 300 === 0) console.log('frame', f, '/', end);
    }
  } else {
    for (const t of rest)
      await shot(parseFloat(t), resolve(outDir, `t_${t}.png`));
  }
  console.log('done');
} finally {
  ws.close();
  const exited = new Promise(r => chrome.once('exit', r));
  chrome.kill();
  await exited;
  rmSync(profile, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 200,
  });
}
