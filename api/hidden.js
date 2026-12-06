// api/hidden.js
// The app's hidden tools (address chip, POSTER maker, Print A1, Gallery vector) open with a code. The repo is public,
// so the code is checked HERE and nowhere in the app: the app sends the digits, this answers yes or no.
//
// The code lives only in the hosting's environment: PF_HIDDEN_CODE (set by the owner in Vercel, never in the repo).
// A right code gets a device token back. The token is an HMAC of the code with a server key, so changing
// PF_HIDDEN_CODE locks every device that was unlocked with the old code (the app checks its token on start).
//
// Request:  POST /api/hidden { "code": "1234" }   → { ok: true, token } | { ok: false, reason: 'wrong' }
//           POST /api/hidden { "token": "H1.…" }  → { ok: true } | { ok: false, reason: 'wrong' }
// Not set:  { ok: false, reason: 'not_set' } with 503 — the app then keeps whatever state the device has.

export const config = { runtime: 'edge' };

const HITS = new Map();
// guessing: at most 10 code tries from one address in 10 minutes (the app also stops for 24 h after 5 wrong ones)
function rateLimited(ip, max, ms) {
  const now = Date.now();
  const arr = (HITS.get(ip) || []).filter((t) => now - t < ms);
  arr.push(now);
  HITS.set(ip, arr);
  if (HITS.size > 5000) HITS.clear();
  return arr.length > max;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function tokenFor(code) {
  const key = 'pf-hidden|' + code + '|' + (process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('pf-hidden-tools-v1')));
  return 'H1.' + b64u(sig);
}

function same(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  let body;
  try { body = await req.json(); } catch { return json({ ok: false, reason: 'bad_request' }, 400); }
  const CODE = String(process.env.PF_HIDDEN_CODE || '').trim();
  if (!CODE) return json({ ok: false, reason: 'not_set' }, 503);

  if (typeof body?.token === 'string') {
    if (rateLimited('t:' + ip, 60, 60 * 1000)) return json({ ok: false, reason: 'rate_limited' }, 429);
    const want = await tokenFor(CODE);
    return json(same(body.token, want) ? { ok: true } : { ok: false, reason: 'wrong' });
  }

  const code = String(body?.code ?? '');
  if (!/^\d{4,12}$/.test(code)) return json({ ok: false, reason: 'bad_request' }, 400);
  if (rateLimited('c:' + ip, 10, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited' }, 429);
  if (!same(code, CODE)) return json({ ok: false, reason: 'wrong' });
  return json({ ok: true, token: await tokenFor(CODE) });
}
