#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────────────────
   tests/paintings.mjs — the paintings guard: do the painters still paint
   what was approved?

   Every painter × every one of his variants is painted from a built-in piece
   (the same link a poster's QR code opens: /play?piece=…&artist=…&v=…) and
   compared with the approved picture in tests/paintings/approved/.
   The app paints the same piece + painter + variant the same way every time,
   so a picture that differs means the code changed how that painter paints.

   Fails when
     • a painting differs from its approved picture,
     • a painter or a variant has no approved picture yet (a new one),
     • a painting did not appear at all.
   It only warns about an approved picture whose painter/variant is gone.

   The list of painters and variants is read from the sources
   (ALL_ARTIST_KEYS in 05-main.jsx, ARTIST_VARIANT_N in 02-draw.jsx), so a new
   painter or variant is picked up by itself.

   Usage (from the repo root, after `npm run build`):
     cd tests && node paintings.mjs                 compare all with the approved pictures
     cd tests && node paintings.mjs gold hokusai    only these painters (keys as in the sources; Klimt is `gold`)
     cd tests && node paintings.mjs --approve       take what the app paints now as the approved pictures
     cd tests && node paintings.mjs --approve gold  … only for these painters
   A painter is changed on purpose → look at tests/out/paintings/index.html
   (approved | now, side by side), then run --approve for that painter and
   commit tests/paintings/approved/.

   Exit 0 = all as approved. Exit 1 = something differs; the output names it.
   ───────────────────────────────────────────────────────────────────────── */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const APPROVED = path.join(HERE, 'paintings', 'approved');
const OUT = path.join(HERE, 'out', 'paintings');
const PORT = Number(process.env.PAINTINGS_PORT || 4178);
const BASE = `http://127.0.0.1:${PORT}`;
const PARALLEL = Number(process.env.PAINTINGS_PARALLEL || 4);

// the pieces the painters paint from (built-in, public domain, part of the app); a variant takes the piece by its number
const PIECES = ['furelise', 'gymnopedie', 'toccata'];
// the approved pictures are kept small (the repo is big enough): this width, the height follows the painting
const THUMB_W = 270;
// how different a painting may be and still count as the same. The pictures are compared small and softened, so a
// different browser version's edge smoothing passes and a moved shape or a changed colour does not.
const MAX_MEAN = Number(process.env.PAINTINGS_MAX_MEAN || 3.0);      // mean difference of a colour channel, 0–255
const MAX_CHANGED = Number(process.env.PAINTINGS_MAX_CHANGED || 2.0); // % of the picture that changed clearly

const args = process.argv.slice(2);
const APPROVE = args.includes('--approve');
const only = args.filter(a => !a.startsWith('--'));

// ── the list: every painter × every variant, read from the sources ─────────
function readList() {
  const main = fs.readFileSync(path.join(ROOT, 'src', 'paintiano', '05-main.jsx'), 'utf8');
  const draw = fs.readFileSync(path.join(ROOT, 'src', 'paintiano', '02-draw.jsx'), 'utf8');
  const mk = main.match(/const\s+ALL_ARTIST_KEYS\s*=\s*\[([^\]]+)\]/);
  const mv = draw.match(/const\s+ARTIST_VARIANT_N\s*=\s*\{([^}]+)\}/);
  if (!mk || !mv) {
    console.error('✖ cannot read the painters from the sources (ALL_ARTIST_KEYS in 05-main.jsx / ARTIST_VARIANT_N in 02-draw.jsx) — were they renamed? Fix readList() in tests/paintings.mjs.');
    process.exit(1);
  }
  const keys = mk[1].split(',').map(s => s.trim().replace(/['"]/g, '')).filter(k => k && k !== 'mosaicFamily');
  const n = {};
  mv[1].split(',').forEach(s => { const m = s.trim().match(/^['"]?(\w+)['"]?\s*:\s*(\d+)$/); if (m) n[m[1]] = Number(m[2]); });
  const list = [];
  for (const k of keys) for (let v = 0; v < (n[k] || 8); v++) list.push({ artist: k, v, piece: PIECES[v % PIECES.length], id: `${k}-v${v}` });
  return list;
}
let cases = readList();
const all = cases;
if (only.length) {
  const unknown = only.filter(k => !cases.some(c => c.artist === k));
  if (unknown.length) { console.error(`✖ unknown painter key: ${unknown.join(', ')}. Known: ${[...new Set(cases.map(c => c.artist))].join(', ')}`); process.exit(1); }
  cases = cases.filter(c => only.includes(c.artist));
}

if (!fs.existsSync(path.join(ROOT, 'dist', 'play.html'))) {
  console.error('✖ dist/play.html is missing — run `npm run build` in the repo root first.');
  process.exit(1);
}
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(APPROVED, { recursive: true });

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

// ── one painting ───────────────────────────────────────────────────────────
// Opens the painting's link on a clean phone and returns the whole painting the app shows on arrival.
async function paint(browser, c) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'en-US', serviceWorkers: 'block'
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e).slice(0, 200)));
  await page.route('**/*', route => {
    const u = route.request().url();
    if (!u.startsWith(BASE)) return route.abort();
    if (new URL(u).pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"test: no server"}' });
    return route.continue();
  });
  try {
    await page.goto(`${BASE}/play.html?piece=${c.piece}&artist=${c.artist}&v=${c.v}`, { waitUntil: 'load', timeout: 30000 });
    // the whole painting stands on the canvas as one picture; wait until it is there and no longer changes
    const grab = () => page.evaluate(() => {
      const im = [...document.querySelectorAll('img')].find(e => (e.src || '').startsWith('data:image/') && e.getBoundingClientRect().width > 300 && e.complete && e.naturalWidth > 300);
      return im ? im.src : null;
    });
    let src = null, last = null, same = 0;
    for (let i = 0; i < 80 && same < 3; i++) {
      await page.waitForTimeout(500);
      src = await grab();
      if (src && src === last) same++; else same = 0;
      last = src;
    }
    if (!src || same < 3) return { ok: false, why: errors[0] ? 'the app threw — ' + errors[0] : 'the painting did not appear within 40 s' };
    return { ok: true, full: src, errors };
  } catch (e) {
    return { ok: false, why: String(e && e.message || e).slice(0, 200) };
  } finally {
    await ctx.close().catch(() => {});
  }
}

// ── compare (in a page: the browser decodes and scales the pictures) ───────
// Both pictures are drawn at THUMB_W, softened by drawing through a half-size canvas, and compared pixel by pixel.
async function makeTools(browser) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('about:blank');
  const thumb = (src) => page.evaluate(async ([src, W]) => {
    const im = new Image(); im.src = src; await im.decode();
    const H = Math.round(W * im.naturalHeight / im.naturalWidth);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);
    return c.toDataURL('image/webp', 0.9);
  }, [src, THUMB_W]);
  const diff = (a, b) => page.evaluate(async ([a, b]) => {
    const load = async (s) => { const im = new Image(); im.src = s; await im.decode(); return im; };
    const A = await load(a), B = await load(b);
    if (Math.abs(A.naturalWidth / A.naturalHeight - B.naturalWidth / B.naturalHeight) > 0.02) return { shape: true, mean: 255, changed: 100 };
    const W = Math.round(A.naturalWidth / 2), H = Math.round(A.naturalHeight / 2);
    const px = (im) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
    const da = px(A), db = px(B);
    let sum = 0, changed = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3;
      sum += d; if (d > 32) changed++;
    }
    const n = da.length / 4;
    return { shape: false, mean: sum / n, changed: 100 * changed / n };
  }, [a, b]);
  return { thumb, diff, close: () => ctx.close() };
}

const toFile = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
const fromFile = (file) => 'data:image/webp;base64,' + fs.readFileSync(file).toString('base64');

// ── run ────────────────────────────────────────────────────────────────────
const results = [];   // { c, state: 'same'|'differs'|'new'|'failed'|'approved', mean, changed, why }
let browser;
try {
  await waitForServer();
  browser = await chromium.launch(process.env.SMOKE_CHANNEL ? { channel: process.env.SMOKE_CHANNEL } : {});
  const tools = await makeTools(browser);
  console.log(`${APPROVE ? 'Approving' : 'Checking'} ${cases.length} paintings (${new Set(cases.map(c => c.artist)).size} painters)…`);
  let next = 0;
  const worker = async () => {
    while (next < cases.length) {
      const c = cases[next++];
      const file = path.join(APPROVED, c.id + '.webp');
      const r = await paint(browser, c);
      if (!r.ok) { results.push({ c, state: 'failed', why: r.why }); console.error(`  ✖ ${c.id} (${c.piece}): ${r.why}`); continue; }
      const now = await tools.thumb(r.full);
      if (APPROVE) { toFile(file, now); results.push({ c, state: 'approved' }); continue; }
      if (!fs.existsSync(file)) {
        toFile(path.join(OUT, c.id + '-now.webp'), now);
        results.push({ c, state: 'new' }); console.error(`  ✖ ${c.id}: no approved picture yet (a new painter or variant) — look at it and approve it`); continue;
      }
      const d = await tools.diff(fromFile(file), now);
      if (d.shape || d.mean > MAX_MEAN || d.changed > MAX_CHANGED) {
        fs.copyFileSync(file, path.join(OUT, c.id + '-approved.webp'));
        toFile(path.join(OUT, c.id + '-now.webp'), now);
        results.push({ c, state: 'differs', mean: d.mean, changed: d.changed });
        console.error(`  ✖ ${c.id} (${c.piece}): paints differently than approved — ${d.shape ? 'another shape of the picture' : `${d.changed.toFixed(1)} % of the picture changed`}`);
      } else results.push({ c, state: 'same', mean: d.mean, changed: d.changed });
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, cases.length) }, worker));
  await tools.close();
} catch (e) {
  console.error('✖ the test itself broke: ' + String(e && e.stack || e).slice(0, 600));
  results.push({ c: { id: 'test' }, state: 'failed', why: 'the test itself broke' });
} finally {
  if (browser) await browser.close().catch(() => {});
  stop();
}

// approved pictures of painters/variants that no longer exist: say so, never delete by itself
const known = new Set(all.map(c => c.id + '.webp'));
const orphans = fs.readdirSync(APPROVED).filter(f => f.endsWith('.webp') && !known.has(f));
if (orphans.length) console.log(`  ! approved pictures with no painter/variant in the app any more: ${orphans.join(', ')} (delete them once the removal is meant)`);

// the page to look at: approved | now, side by side
const bad = results.filter(r => r.state === 'differs' || r.state === 'new');
if (bad.length) {
  const rows = bad.sort((a, b) => a.c.id.localeCompare(b.c.id)).map(r => `<section><h2>${r.c.id} <small>${r.c.piece}${r.state === 'new' ? ' · new' : ` · ${r.changed.toFixed(1)} % changed`}</small></h2><div>${r.state === 'new' ? '<figure><div class="none">—</div><figcaption>approved</figcaption></figure>' : `<figure><img src="${r.c.id}-approved.webp"><figcaption>approved</figcaption></figure>`}<figure><img src="${r.c.id}-now.webp"><figcaption>now</figcaption></figure></div></section>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paintings that differ</title><style>body{margin:0;padding:16px;background:#0b0b10;color:#eee;font:15px system-ui,sans-serif}h1{font-size:18px}h2{font-size:15px;margin:24px 0 8px}small{color:#999;font-weight:400}div{display:flex;gap:10px}figure{margin:0;flex:1}img,.none{width:100%;border-radius:8px;display:block}.none{aspect-ratio:.618;background:#191920;display:grid;place-items:center;color:#555}figcaption{color:#999;font-size:12px;margin-top:4px;text-align:center}</style><h1>${bad.length} painting(s) differ from the approved ones</h1>\n${rows}\n`);
}

const count = (s) => results.filter(r => r.state === s).length;
if (APPROVE) {
  const failed = count('failed');
  console.log(`\n${failed ? '✖' : '✓'} approved ${count('approved')} painting(s) → tests/paintings/approved/${failed ? ` — ${failed} could not be painted` : ''}`);
  process.exit(failed ? 1 : 0);
}
if (count('differs') + count('new') + count('failed')) {
  console.error(`\n✖ PAINTINGS GUARD FAILED — ${count('differs')} differ, ${count('new')} new, ${count('failed')} not painted (${count('same')} as approved).`);
  if (bad.length) console.error('  Look: tests/out/paintings/index.html (approved | now). Meant? → node paintings.mjs --approve <painter> and commit tests/paintings/approved/.');
  process.exit(1);
}
const worst = results.reduce((m, r) => Math.max(m, r.changed || 0), 0);
console.log(`\n✓ PAINTINGS GUARD OK — ${count('same')} paintings as approved (largest difference ${worst.toFixed(2)} % of a picture)`);
process.exit(0);
