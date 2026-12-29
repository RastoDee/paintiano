// /api/og — the link preview for a shared painting (/play?piece=…&artist=…).
// Only crawlers land here (vercel.json routes them by User-Agent); people get play.html straight away.
// Returns a small HTML head with Open Graph tags: the title of the song, who paints it, and a picture of
// that very painting (public/og/<piece>-<artist>.jpg, rendered in the app) — the cover when there is none.

import { PIECES, ARTISTS, SHORT, castOf, spNames, IMAGES, CNAME } from './_lib/og-names.js';

const SITE = 'https://paintiano.app';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async function handler(req, res) {
  const q = req.query || {};
  if (q.img != null && q.piece == null) return picture(q, res);
  if (q.piece === 'metamorphosis') q.piece = 'mountainking';   // older links open the piece that took its place
  const piece = PIECES[q.piece] ? q.piece : (q.piece === 'today' ? 'today' : null);
  const cast = castOf(q), artist = cast[0] || null;
  const song = piece === 'today' ? 'Song of the day' : (piece ? PIECES[piece] : 'Paintiano');
  // a fusion names every painter on it (a Spolu link has up to four), one painter keeps the full name
  const who = cast.length > 1 ? cast.map((k) => SHORT[k]).join(', ').replace(/, ([^,]*)$/, ' & $1') : (artist ? ARTISTS[artist] : '');
  const title = piece
    ? (who ? `${song} · inspired by ${who}` : song) + ' · Paintiano'
    : 'Paintiano — music → φ painting';
  const sp = parseInt(q.sp || '', 10), names = spNames(q);
  const desc = !piece ? 'Turn any song, MIDI, audio, or image into a golden-ratio colour painting.'
    : (sp >= 1) ? `${names.length ? names.join(' → ') + ' · ' : ''}Round ${sp + 1}: add a painter or take one out, then send it back. Painted together in Paintiano.`
    : 'Every song has its own painting. Open the link and watch this one paint itself — the same for everyone.';
  const img = (piece && piece !== 'today' && cast.length > 1) ? `${SITE}/api/og-img?piece=${piece}&a=${cast.join(',')}&i=2`
    : (piece && piece !== 'today' && artist) ? `${SITE}/og/${piece}-${artist}.jpg` : `${SITE}/og-cover.png`;
  // the address itself, cleaned to what we know
  const qs = new URLSearchParams();
  for (const k of ['piece', 'artist', 'v', 'with', 'fs', 'r', 'p', 't', 'wide', 'pn', 'sp', 'ns', 'n', 'n2']) if (q[k] != null && String(q[k]).length < 80) qs.set(k, String(q[k]));
  const url = `${SITE}/play?${qs.toString()}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Paintiano">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=${esc('/play.html?' + qs.toString())}">
</head><body><a href="${esc(url)}">${esc(title)}</a></body></html>`;
  // a fusion's card is drawn on the first ask (seconds): draw it now, so the messenger that reads this page gets it from the cache
  // in time; too slow, and iMessage showed the app's icon instead (18 Dec 2026)
  if (img.includes('/api/og-img')) { try { const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 7000); await fetch(img, { signal: ac.signal }).then((r) => r.arrayBuffer()); clearTimeout(tm); } catch (_) {} }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  res.status(200).send(html);
}

// a built-in picture played by composers (?img=<place>&c=<composers>, a Spolu link too): the picture itself is the preview (18 Dec 2026)
function picture(q, res) {
  const i = parseInt(q.img, 10), P = (i >= 0 && IMAGES[i]) ? IMAGES[i] : null;
  const cs = String(q.c || '').split(',').map((k) => k.replace(/[^a-z]/g, '')).filter(Boolean).slice(0, 4);
  const who = cs.map(CNAME).join(', ').replace(/, ([^,]*)$/, ' & $1');
  const title = P ? (who ? `${P[1]} · played by ${who}` : P[1]) + ' · Paintiano' : 'Paintiano — music → φ painting';
  const sp = parseInt(q.sp || '', 10), names = spNames(q);
  const desc = !P ? 'Turn any song, MIDI, audio, or image into a golden-ratio colour painting.'
    : (sp >= 1) ? `${names.length ? names.join(' → ') + ' · ' : ''}Round ${sp + 1}: add a composer or take one out, then send it back. Played together in Paintiano.`
    : 'Every picture has its own music. Open the link and hear this one play itself.';
  const img = P ? SITE + P[0] : `${SITE}/og-cover.png`;
  const qs = new URLSearchParams();
  for (const k of ['img', 'c', 'p', 'sp', 'ns', 'n', 'n2']) if (q[k] != null && String(q[k]).length < 80) qs.set(k, String(q[k]));
  const url = `${SITE}/play?${qs.toString()}`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Paintiano">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=${esc('/play.html?' + qs.toString())}">
</head><body><a href="${esc(url)}">${esc(title)}</a></body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
  res.status(200).send(html);
}
