#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────
   tests/smoke.mjs — the smoke test: does the built app still open and paint?

   It serves dist/ (the result of `npm run build`), opens it in a headless
   phone-sized browser and fails when:
     1. a page throws an uncaught error (the white-screen kind of bug),
     2. a file of our own is missing (404 from our own server),
     3. the app shows no painting on its first screen,
     4. a tap on the first screen breaks it or does not open For You.
   The landing page and the concept page are opened too (must not throw).

   Everything outside our own server (analytics, fonts, Battle, AI) is cut off
   on purpose: the test must give the same answer with or without the internet,
   and must never send test traffic to the live services.

   Usage (from the repo root, after `npm run build`):
     cd tests && npm ci && npx playwright install chromium && node smoke.mjs
   Exit 0 = OK. Exit 1 = broken; the output says what, and tests/out/ holds
   screenshots of what the browser saw.
   ───────────────────────────────────────────────────────────────────────── */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(HERE, 'out');
const PORT = Number(process.env.SMOKE_PORT || 4179);
const BASE = `http://127.0.0.1:${PORT}`;

if (!fs.existsSync(path.join(ROOT, 'dist', 'play.html'))) {
  console.error('✖ dist/play.html is missing — run `npm run build` in the repo root first.');
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });

// ── serve dist/ ────────────────────────────────────────────────────────────
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', d => (serverLog += d));
server.stderr.on('data', d => (serverLog += d));
const stop = () => { try { server.kill(); } catch (_) {} };
process.on('exit', stop);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE + '/play.html'); if (r.ok) return; } catch (_) {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('the preview server did not start:\n' + serverLog);
}

// ── helpers ────────────────────────────────────────────────────────────────
const problems = [];
const fail = (where, what) => { problems.push(`${where}: ${what}`); console.error(`  ✖ ${where}: ${what}`); };
const ok = (what) => console.log(`  ✓ ${what}`);

async function open(ctx, name, url) {
  const page = await ctx.newPage();
  // nothing leaves our own server; /api/* does not exist in a static preview, so it is answered here
  await page.route('**/*', route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.abort();
    if (new URL(u).pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"smoke test: no server"}' });
    return route.continue();
  });
  page.on('pageerror', e => fail(name, 'uncaught error — ' + String(e && e.message || e).slice(0, 300)));
  page.on('response', r => {
    const u = r.url();
    if (u.startsWith(BASE) && r.status() === 404 && !new URL(u).pathname.startsWith('/api/')) fail(name, 'missing file (404) — ' + new URL(u).pathname);
  });
  await page.goto(BASE + url, { waitUntil: 'load', timeout: 30000 });
  return page;
}

// how much of a picture is on the largest canvas: number of clearly different colours in a 32×32 sample
const paintedColours = (page) => page.evaluate(() => {
  const cs = [...document.querySelectorAll('canvas')].filter(c => c.width > 50 && c.height > 50);
  if (!cs.length) return -1;
  const big = cs.sort((a, b) => b.width * b.height - a.width * a.height)[0];
  const t = document.createElement('canvas'); t.width = 32; t.height = 32;
  const g = t.getContext('2d');
  try { g.drawImage(big, 0, 0, 32, 32); } catch (_) { return -2; }
  const d = g.getImageData(0, 0, 32, 32).data, seen = new Set();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) seen.add((d[i] >> 5) + '.' + (d[i + 1] >> 5) + '.' + (d[i + 2] >> 5));
  return seen.size;
});

// ── the test ───────────────────────────────────────────────────────────────
let browser;
try {
  await waitForServer();
  browser = await chromium.launch(process.env.SMOKE_CHANNEL ? { channel: process.env.SMOKE_CHANNEL } : {});
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'en-US', serviceWorkers: 'block'
  });

  // 1. the app
  console.log('App (/play.html)');
  const app = await open(ctx, 'app', '/play.html');
  await app.waitForFunction(() => document.getElementById('root') && document.getElementById('root').children.length > 0, null, { timeout: 20000 })
    .then(() => ok('the app started'))
    .catch(() => fail('app', 'the app did not start (empty page after 20 s)'));

  let colours = -1;
  for (let i = 0; i < 40 && colours < 6; i++) { await app.waitForTimeout(500); colours = await paintedColours(app); }
  await app.screenshot({ path: path.join(OUT, 'app-1-first-screen.png') });
  if (colours === -1) fail('app', 'no canvas on the first screen');
  else if (colours < 6) fail('app', `the first screen shows no painting (only ${colours} colours on the canvas after 20 s)`);
  else ok(`a painting is on the first screen (${colours} colours)`);

  const text = await app.evaluate(() => document.body.innerText);
  if (!/Paintiano/i.test(text)) fail('app', 'the name Paintiano is not on the first screen');
  if (!/PAINTIANO\s*·\s*V\d+\.\d+/i.test(text)) fail('app', 'the footer version line is missing');
  else ok('footer: ' + (text.match(/PAINTIANO\s*·\s*V\d+\.\d+/i) || [''])[0]);

  // 2. the first tap must not break it
  const before = problems.length;
  await app.touchscreen.tap(195, 420);
  await app.waitForTimeout(6000);
  await app.screenshot({ path: path.join(OUT, 'app-2-after-tap.png') });
  const after = await paintedColours(app);
  const alive = await app.evaluate(() => document.getElementById('root') && document.getElementById('root').children.length > 0);
  if (!alive) fail('app', 'the screen is empty after the first tap');
  else if (after < 6) fail('app', `no painting after the first tap (${after} colours)`);
  const tabs = await app.evaluate(() => document.body.innerText);
  if (alive && !(/For You/i.test(tabs) && /Studio/i.test(tabs))) fail('app', 'the first tap did not open For You (the For You · Studio tabs are not on the screen)');
  else if (problems.length === before) ok(`the first tap works (${after} colours on the canvas)`);
  await app.close();

  // 3. the static pages
  for (const [name, url] of [['landing', '/index.html'], ['concept', '/concept.html']]) {
    console.log(`${name} (${url})`);
    const n = problems.length;
    const pg = await open(ctx, name, url);
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
    const len = await pg.evaluate(() => document.body.innerText.trim().length);
    if (len < 50) fail(name, 'the page is (almost) empty');
    else if (problems.length === n) ok('opens without errors');
    await pg.close();
  }
} catch (e) {
  fail('test', String(e && e.stack || e).slice(0, 600));
} finally {
  if (browser) await browser.close().catch(() => {});
  stop();
}

if (problems.length) {
  console.error(`\n✖ SMOKE TEST FAILED — ${problems.length} problem(s). Screenshots: tests/out/`);
  process.exit(1);
}
console.log('\n✓ SMOKE TEST OK');
process.exit(0);
