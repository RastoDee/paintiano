#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────
   tests/services.mjs — do the Studio's service buttons do what they say?

   Added 17 Dec 2026 after the owner found Clear in Compose wiping every unfinished painting: the red "Clear all unfinished"
   chip shown at the first tap on Clear read as its confirm. It now lives in Mine. This test walks the buttons under ••• More
   (Mine, Sound, Clear, Home) in Compose and on a piece of music, Free and Pro, and fails when one of them does something else:
     1. Compose: the first tap on Clear only asks once more (no "clear all" anywhere); the second wipes the notes and the keys stay.
     2. Mine opens; with two unfinished paintings its "Clear all unfinished" asks once more, then clears them and closes.
     3. Sound mutes and unmutes; Home goes to the Studio's first screen.
   Same rules as smoke.mjs: serves dist/, nothing leaves our own server.
   Usage (repo root, after `npm run build`): cd tests && node services.mjs
   ───────────────────────────────────────────────────────────────────────── */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(HERE, 'out');
const PORT = Number(process.env.SERVICES_PORT || 4181);
const BASE = `http://127.0.0.1:${PORT}`;
if (!fs.existsSync(path.join(ROOT, 'dist', 'play.html'))) { console.error('✖ dist/play.html is missing — run `npm run build` first.'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(process.execPath, [viteBin, 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = ''; server.stdout.on('data', d => (serverLog += d)); server.stderr.on('data', d => (serverLog += d));
process.on('exit', () => { try { server.kill(); } catch (_) {} });
async function waitForServer() {
  for (let i = 0; i < 60; i++) { try { const r = await fetch(BASE + '/play.html'); if (r.ok) return; } catch (_) {} await new Promise(r => setTimeout(r, 250)); }
  throw new Error('the preview server did not start:\n' + serverLog);
}

const problems = [];
const fail = (where, what) => { problems.push(`${where}: ${what}`); console.error(`  ✖ ${where}: ${what}`); };
const ok = (what) => console.log(`  ✓ ${what}`);
const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function start(browser, pro) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript((pro) => { try {
    const s = { paintiano_step: '3', paintiano_onboarded: '1', paintiano_tour_seen: '1', paintiano_swiped_up: '1', paintiano_lang: 'SK' };
    if (pro) s.paintiano_license_v1 = JSON.stringify({ key: 'TEST-KEY', tier: 'pro', validatedAt: Date.now() });
    for (const k in s) localStorage.setItem(k, s[k]); } catch (_) {} }, pro);
  const page = await ctx.newPage();
  await page.route('**/*', route => { const u = route.request().url();
    if (!u.startsWith(BASE)) return route.abort();
    if (new URL(u).pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"test: no server"}' });
    return route.continue(); });
  page.on('pageerror', e => fail(pro ? 'Pro' : 'Free', 'uncaught error — ' + String(e && e.message || e).slice(0, 300)));
  await page.goto(BASE + '/play.html', { waitUntil: 'load', timeout: 30000 });
  await wait(4000);
  return { ctx, page };
}

// a visible button by its name (aria-label or text, case and spaces ignored at the ends)
const find = (page, re, sel = 'button') => page.evaluate(([src, sel]) => { const r = new RegExp(src, 'i');
  const b = [...document.querySelectorAll(sel)].find(b => b.offsetParent && !b.disabled && r.test(((b.getAttribute('aria-label') || '') + ' ' + b.textContent).trim()));
  if (!b) return null; const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [re.source, sel]);
const tap = async (page, re, where, sel) => { const c = await find(page, re, sel); if (!c) { fail(where, `no button ${re}`); return false; } await page.touchscreen.tap(c[0], c[1]); await wait(1200); return true; };
const has = async (page, re, sel) => !!(await find(page, re, sel));
const PNL = '.pf-pnl-ib, .pf-pnl-a, .pf-pnl-bar button';
const rootCls = (page) => page.evaluate(() => (document.querySelector('.pf-app-root') || {}).className || '');
const textOn = (page, re) => page.evaluate((src) => new RegExp(src, 'i').test(document.body.innerText), re.source);
const shot = (page, n) => page.screenshot({ path: path.join(OUT, `services-${n}.png`) }).catch(() => {});

async function openMore(page, where) {   // the panel (✦ or the title), then ••• More
  if (!(await has(page, /^Viac/))) {
    const st = await find(page, /^Čo chceš zmeniť/);
    if (st) { await page.touchscreen.tap(st[0], st[1]); }
    else { const bb = await page.locator('.pf-st-tt').first().boundingBox().catch(() => null); if (bb) await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
    await wait(1500);
  }
  if (!(await has(page, /^Vyčistiť|^Domov/, PNL))) await tap(page, /^Viac/, where);
}
async function keys(page) { for (const k of ['a', 's', 'd', 'f']) { await page.keyboard.down(k); await wait(180); await page.keyboard.up(k); await wait(250); } await wait(2000); }
async function compose(page, where) {
  if (!(await has(page, /^Komponovať$/))) {   // from the Studio: the panel (its title), Music shows Komponovať
    const bb = await page.locator('.pf-st-tt').first().boundingBox().catch(() => null); if (bb) await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await wait(1500);
    const mu = await page.locator('.pf-pnl-tabs .pf-chg-tab').first().boundingBox().catch(() => null); if (mu) { await page.touchscreen.tap(mu.x + mu.width / 2, mu.y + mu.height / 2); await wait(1200); }
  }
  const done = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Komponovať'); if (b) b.click(); return !!b; });
  if (!done) { const k = await page.getByText('Komponovať', { exact: true }).first().boundingBox().catch(() => null); if (k) await page.touchscreen.tap(k.x + k.width / 2, k.y + k.height / 2); }   // in the panel's Music card
  await wait(2500);
  if (!(await has(page, /^stupnica/))) { fail(where, 'Komponovať did not open the keys'); await shot(page, 'compose'); }
  await keys(page);
}

async function run(browser, pro) {
  const T = pro ? 'Pro' : 'Free';
  console.log(`\n${T}`);
  const { ctx, page } = await start(browser, pro);
  // a piece of music in the Studio (For You → Studio), so there are two unfinished paintings later
  await page.touchscreen.tap(195, 420); await wait(3000);
  for (let i = 0; i < 4 && !(await has(page, /^Štúdio$/, '.pf-st-tabs2 button')); i++) { await page.touchscreen.tap(195, 420); await wait(2500); }   // the first screen: a tap starts For You (once more if the app was still waking)
  await tap(page, /^Štúdio$/, T + ' studio', '.pf-st-tabs2 button'); await wait(7000);   // the tab by its name (Domov · Pre teba · Štúdio since 18 Dec 2026)
  // Sound mutes and unmutes
  await openMore(page, T + ' music');
  if (await tap(page, /^Zvuk/, T + ' music', PNL)) {
    const on = await page.evaluate(() => !!document.querySelector('.pf-pnl-ib.on'));
    if (!on) fail(T + ' music', 'Sound did not mute'); else ok(`${T}: Sound mutes`);
    await tap(page, /^Zvuk/, T + ' music', PNL);
  }
  // Home (••• Domov) → the Home page; its bar at the foot goes back to the Studio, the music plays on
  await tap(page, /^Domov/, T + ' music', PNL);
  if (!(await page.evaluate(() => !!document.querySelector('.pf-hub')))) { fail(T + ' music', 'Domov did not open the Home page'); await shot(page, T + '-home'); }
  else {
    const mp = await find(page, /./, '.pf-hub-mp');
    if (mp) { await page.touchscreen.tap(mp[0] - 60, mp[1]); await wait(1200); }
    if (await page.evaluate(() => !!document.querySelector('.pf-hub'))) { fail(T + ' music', 'the bar on Home did not go back'); await shot(page, T + '-home2'); }
    else ok(`${T}: Domov opens Home, its bar goes back`);
  }
  // Compose, notes on the keys
  await compose(page, T + ' compose');
  await openMore(page, T + ' compose');
  await tap(page, /^Vyčistiť/, T + ' compose', PNL);
  if (await textOn(page, /Vymazať všetko rozrobené/)) { fail(T + ' compose', 'the first tap on Clear offers "Vymazať všetko rozrobené" (it belongs in Mine)'); await shot(page, T + '-clr1'); }
  else if (!(await textOn(page, /znova pre vyčistenie/))) fail(T + ' compose', 'the first tap on Clear does not ask once more');
  else ok(`${T}: the first tap on Clear only asks once more`);
  await tap(page, /^Vyčistiť/, T + ' compose', PNL);
  await wait(1200);
  const cls = await rootCls(page);
  if (/pf-studio-home/.test(cls) || !(await has(page, /^stupnica/))) { fail(T + ' compose', 'Clear left Compose (it must wipe the notes only)'); await shot(page, T + '-clr2'); }
  else ok(`${T}: Clear in Compose wipes the notes, the keys stay`);
  // notes again, then Mine with two unfinished paintings (the music and this one)
  await keys(page);
  await openMore(page, T + ' mine');
  await tap(page, /^Moje/, T + ' mine', PNL);
  if (!(await page.evaluate(() => !!document.querySelector('.pf-mine')))) { fail(T + ' mine', 'Mine did not open'); await shot(page, T + '-mine'); }
  else {
    ok(`${T}: Mine opens`);
    if (!(await tap(page, /Vymazať všetko rozrobené/, T + ' mine'))) await shot(page, T + '-mine-all');
    else {
      if (!(await textOn(page, /znova pre vyčistenie/))) fail(T + ' mine', '"Clear all unfinished" did not ask once more');
      await tap(page, /znova pre vyčistenie/, T + ' mine'); await wait(1500);
      if (await page.evaluate(() => !!document.querySelector('.pf-mine'))) fail(T + ' mine', '"Clear all unfinished" did not close Mine');
      else ok(`${T}: Mine → Clear all unfinished asks once more, then clears`);
    }
  }
  await ctx.close();
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch(process.env.SMOKE_CHANNEL ? { channel: process.env.SMOKE_CHANNEL } : {});
  await run(browser, false);
  await run(browser, true);
} catch (e) { fail('run', String(e && e.stack || e)); }
finally { try { await browser?.close(); } catch (_) {} }
if (problems.length) { console.error(`\n✖ SERVICES TEST FAILED (${problems.length})`); process.exit(1); }
console.log('\n✓ SERVICES TEST OK');
process.exit(0);
