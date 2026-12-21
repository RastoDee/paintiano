#!/usr/bin/env node
/* ────────────────────────────────────────────────────────────────────────
   tests/fusions.mjs — the fusion guard: is every painter of a Genesis in the picture?

   On 21 Dec 2026 a Genesis of three and four painters went live in which only the
   leading painter painted: the builds of the leading painter knew one partner, the
   checks before the push painted pairs and solo pictures only, and nothing went red.
   This guard paints, for every painter as the leading one, a Genesis (rules 9) of
   two, three and four painters and fails when adding a painter does not change the
   picture — a painter who is named under the painting and is not in it.

   The painters and their number are read from the sources (ARTIST_VARIANT_N).
   It compares the app with itself, so it needs no approved pictures.

   Usage (from the repo root, after `npm run build`):
     cd tests && node fusions.mjs                 all leading painters
     cd tests && node fusions.mjs bloom hokusai   only these (keys as in the sources)
   BASE_URL=http://127.0.0.1:4173 uses a server that already runs.
   Exit 0 = every added painter changes the picture. Exit 1 = the output names who is missing.
   ──────────────────────────────────────────────────────────────────────── */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PORT = Number(process.env.FUSIONS_PORT || 4179);
const BASE = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
const PARALLEL = Number(process.env.FUSIONS_PARALLEL || 4);
const MIN_SHARE = 0.01;      // at least 1 % of the picture must change when a painter is added
const PIECE = process.env.FUSIONS_PIECE || 'gymnopedie', VARIANT = Number(process.env.FUSIONS_VARIANT || 3);   // FUSIONS_VARIANT=1…9 and FUSIONS_PIECE=<a built-in piece> look at other pictures

const src = fs.readFileSync(path.join(ROOT, 'src', 'paintiano', '02-draw.jsx'), 'utf8');
const m = src.match(/const ARTIST_VARIANT_N\s*=\s*\{([^}]*)\}/);
if (!m) { console.error('ARTIST_VARIANT_N not found in 02-draw.jsx'); process.exit(1); }
const ALL = m[1].split(',').map(s => s.split(':')).filter(a => Number(a[1]) >= 10).map(a => a[0].trim());
const only = process.argv.slice(2).filter(a => !a.startsWith('-'));
// Pollock as the leading painter is the owner's exception (20 Dec): his pictures are not rebuilt, and with him leading only
// the painter who gives the colour enters. Named here so that it is not forgotten; taken out of the list until he decides.
const KNOWN = ['pollock'];
const LEADS = only.length ? ALL.filter(k => only.includes(k)) : ALL.filter(k => !KNOWN.includes(k));
// the three painters added one after another: none of the four partners the builds have a law of their own for comes first,
// so the pair, too, is a pair that once showed the leading painter alone
const guestsFor = (k) => ['wave', 'pop', 'rothko', 'kusama', 'thomas', 'klee'].filter(g => g !== k).slice(0, 3);

let server = null;
async function up() {
  if (process.env.BASE_URL) return;
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { const r = await fetch(BASE + '/play.html'); if (r.ok) return; } catch (_) {} await new Promise(r => setTimeout(r, 500)); }
  throw new Error('the preview server did not start');
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });
async function paint(q) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-US', serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.abort(); if (new URL(u).pathname.startsWith('/api/')) return r.fulfill({ status: 503, body: '{}' }); return r.continue(); });
  await p.goto(`${BASE}/play.html?${q}`, { waitUntil: 'load' });
  let last = null, same = 0, s = null;
  for (let i = 0; i < 80 && same < 3; i++) {
    await p.waitForTimeout(500);
    s = await p.evaluate(() => { const im = [...document.querySelectorAll('img')].find(e => (e.src || '').startsWith('data:image/') && e.getBoundingClientRect().width > 300 && e.complete && e.naturalWidth > 300); return im ? im.src : null; });
    if (s && s === last) same++; else same = 0; last = s;
  }
  await ctx.close(); return s;
}
// share of pixels that differ between two pictures, counted in a page (no image library needed)
const diffPage = await (await browser.newContext()).newPage();
async function share(a, b) {
  return diffPage.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
    const A = await load(a), B = await load(b), w = 195, h = Math.round(w * A.naturalHeight / A.naturalWidth);
    const px = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    const d1 = px(A), d2 = px(B); let n = 0;
    for (let i = 0; i < d1.length; i += 4) if (Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]) > 36) n++;
    return n / (w * h);
  }, [a, b]);
}

let bad = 0;
try {
  await up();
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < LEADS.length) {
      const k = LEADS[next++], G = guestsFor(k), pics = [];
      for (let n = 1; n <= 3; n++) pics.push(await paint(`piece=${PIECE}&artist=${k}&v=${VARIANT}&with=${G.slice(0, n).map(g => g + '.' + VARIANT).join(',')}&fs=G&r=9`));
      if (pics.some(x => !x)) { bad++; console.log(`✗ ${k}: a Genesis did not appear`); continue; }
      const s23 = await share(pics[0], pics[1]), s34 = await share(pics[1], pics[2]), miss = [];
      if (s23 < MIN_SHARE) miss.push(`${G[1]} (third painter) changes ${(s23 * 100).toFixed(2)} %`);
      if (s34 < MIN_SHARE) miss.push(`${G[2]} (fourth painter) changes ${(s34 * 100).toFixed(2)} %`);
      if (miss.length) { bad++; console.log(`✗ ${k} × ${G.join(' × ')}: ${miss.join('; ')}`); }
      else console.log(`✓ ${k} × ${G.join(' × ')}: +${(s23 * 100).toFixed(0)} %, +${(s34 * 100).toFixed(0)} %`);
    }
  }));
} finally {
  await browser.close(); if (server) server.kill();
}
if (bad) { console.log(`\n✗ FUSION GUARD: in ${bad} of ${LEADS.length} a named painter is not in the picture`); process.exit(1); }
console.log(`\n✓ FUSION GUARD OK: ${LEADS.length} leading painters, every added painter changes the Genesis`);
