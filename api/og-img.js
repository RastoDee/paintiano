// /api/og-img — the link preview picture of a fusion (several painters on one painting, e.g. a Spolu link).
// One painter has its own ready picture (public/og/<piece>-<artist>.jpg); for a fusion this draws the same card:
// the song on the left, "inspired by" every painter, and on the right one painting made of a slice of each painter's.
// ?piece=<built-in piece>&a=<painter>,<painter>,… (2–4 known painters). Anything else: the plain cover.
import { ImageResponse } from '@vercel/og';
import { PIECES, SHORT } from './_lib/og-names.js';


const h = (type, style, children, extra) => ({ type, props: { style, children, ...(extra || {}) } });

// a Web handler in the Node runtime (the Edge build of @vercel/og sent an empty picture); the picture is made whole before it
// is sent, so a failure falls back to the first painter's own card instead of an empty answer
export async function GET(req) {
  const u = new URL(req.url), origin = u.origin;
  const piece = u.searchParams.get('piece');
  const cast = String(u.searchParams.get('a') || '').split(',').filter((k, i, A) => SHORT[k] && A.indexOf(k) === i).slice(0, 4);
  if (!PIECES[piece] || cast.length < 1) return Response.redirect(origin + '/og-cover.png', 302);
  const [song, composer] = PIECES[piece].split(' — ');
  const font = (f) => fetch(`${origin}/og/fonts/${f}`).then((r) => r.arrayBuffer());
  const [serif, sans, bold] = await Promise.all([font('cormorant-400.ttf'), font('outfit-400.ttf'), font('outfit-700.ttf')]);
  // the painting: the card of each painter (public/og) holds the painting at x 780–1140, y 30–600 (360 × 570)
  const W = 360, H = 570, n = cast.length, sw = W / n;
  const slices = cast.map((k, i) => h('div', { position: 'relative', width: sw, height: H, overflow: 'hidden', display: 'flex' },
    [h('img', { position: 'absolute', left: -(780 + (W - sw) / 2), top: -30, width: 1200, height: 630 }, undefined, { src: `${origin}/og/${piece}-${k}.jpg`, width: 1200, height: 630 })]));
  const who = cast.map((k) => SHORT[k]).join(' · ');
  const el = h('div', { width: 1200, height: 630, display: 'flex', position: 'relative', background: 'linear-gradient(135deg, #10121a 0%, #1a1626 55%, #12161a 100%)', fontFamily: 'Outfit' }, [
    h('div', { position: 'absolute', left: 70, top: 0, width: 660, height: 630, display: 'flex', flexDirection: 'column', justifyContent: 'center' }, [
      h('div', { fontFamily: 'Cormorant', fontSize: 64, color: '#f2eee8', lineHeight: 1.05 }, song),
      h('div', { fontSize: 24, color: 'rgba(242,238,232,.82)', marginTop: 14 }, composer || ''),
      h('div', { fontSize: 22, fontWeight: 700, color: '#d9b45a', marginTop: 44, letterSpacing: 0.5, lineHeight: 1.35 }, 'INSPIRED BY ' + who.toUpperCase()),
    ]),
    h('div', { position: 'absolute', left: 70, top: 540, fontSize: 21, color: 'rgba(242,238,232,.9)', display: 'flex' }, 'paintiano.app  ·  every song has its own painting'),
    h('div', { position: 'absolute', left: 780, top: 30, width: W, height: H, borderRadius: 18, overflow: 'hidden', display: 'flex', boxShadow: '0 10px 40px rgba(0,0,0,.55)' }, slices),
  ]);
  try {
    const png = await new ImageResponse(el, { width: 1200, height: 630,
      fonts: [{ name: 'Cormorant', data: serif, weight: 400, style: 'normal' }, { name: 'Outfit', data: sans, weight: 400, style: 'normal' }, { name: 'Outfit', data: bold, weight: 700, style: 'normal' }] }).arrayBuffer();
    if (!png || png.byteLength < 1000) throw new Error('empty picture');
    return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } });
  } catch (e) {
    console.error('og-img', e && e.message);
    return Response.redirect(`${origin}/og/${piece}-${cast[0]}.jpg`, 302);
  }
}
