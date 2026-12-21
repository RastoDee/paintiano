#!/usr/bin/env node
/* ───────────────────────────────────────────────────────────────────────────
   Paintiano build — stitches src/paintiano/*.jsx fragments into src/paintiano.jsx
   ───────────────────────────────────────────────────────────────────────────
   • The fragments are raw text slices (NO import/export between them), so the
     concatenation is byte-identical to a hand-maintained single file.
   • Output is written with CRLF line endings to match this Windows repo, so git
     shows only the lines you actually changed (no LF→CRLF whole-file churn).
   • Validation: the merged output must fully parse as JSX via @babel/parser.

   Source of truth = the modules in src/paintiano/.
   Do NOT edit src/paintiano.jsx by hand — it is generated and will be overwritten.

   Usage:   node build-paintiano.js
   Needs:   npm i -D @babel/parser   (one time)
   ─────────────────────────────────────────────────────────────────────────── */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let parser;
try {
  parser = (await import('@babel/parser')).default ?? (await import('@babel/parser'));
} catch (e) {
  console.error('Missing dependency. Run once:  npm i -D @babel/parser');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const SRC  = path.join(ROOT, 'src', 'paintiano');
const OUT  = path.join(ROOT, 'src', 'paintiano.jsx');
const REF  = path.join(ROOT, 'src', 'paintianoRef.jsx');

// Fragment order — must stay in this sequence to reproduce the single file.
// Files NOT listed are ignored even if present in SRC.
const ORDER = [
  '01-core-head.jsx', // imports + §1 constants/math + §2 parsers
  '02-draw.jsx',      // §3 canvas draw functions
  '02z-fusions-1215.jsx', // the painters' file of build 1215 in a closed scope: the fusions that go back to that state (see its head)
  '03-i18n.jsx',      // §4 i18n / concept / guide
  '04-songs.jsx',     // §5 song data / library / moods
  '06-demo-reel.jsx', // §6b demo-reel data + phase timeline (used by main)
  '07-pro.jsx',       // §7 Pro: license/paywall/trial/watermark (used by main → must precede 05)
  '05-main.jsx',      // §6 sub-components + §8 main component
];

const readLF = f => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

for (const f of ORDER) {
  if (!fs.existsSync(path.join(SRC, f))) {
    console.error(`BUILD FAILED — missing module: src/paintiano/${f}`);
    process.exit(1);
  }
}

const mergedLF = ORDER.map(readLF).join('');

function parse(code, label) {
  try {
    parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  } catch (e) {
    console.error(`BUILD FAILED — ${label} JSX parse error:`);
    console.error('  ' + e.message);
    process.exit(1);
  }
}
parse(mergedLF, 'src/paintiano.jsx');

let prevCRLF = null;
if (fs.existsSync(OUT)) prevCRLF = fs.readFileSync(OUT, 'utf8');

const mergedCRLF = mergedLF.replace(/\n/g, '\r\n');
fs.writeFileSync(OUT, mergedCRLF);
if (prevCRLF !== null) fs.writeFileSync(REF, prevCRLF);

const lines = mergedLF.split('\n').length - 1;
console.log(`OK  src/paintiano.jsx written — ${lines} lines, JSX parse OK, CRLF endings`);
if (prevCRLF !== null) console.log('OK  src/paintianoRef.jsx rotated (previous build)');
console.log('Now:  git add . && git commit -m "..." && git push');
