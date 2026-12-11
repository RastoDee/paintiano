// api/app-version.js
// The versions in the stores now: the store apps ask on start, and when the store has a newer version than their own
// (PF_APP_VER in the app) they show a round ↻ "New version" on the first screen, which opens the store.
//
// Request:  GET /api/app-version
// Response: { ios: { v: '1.5.1', url } | null, android: { v: '1.5.1', vc: 445, url } | null, nudge: { ios: '1.5.2' | '', android: 446 | 0 } }
// The ↻ comes by itself for a new second number; for a smaller update only as far as nudge says (see _lib/update-nudge.js).
// iOS from Apple's public lookup; Android from Google Play's production track (the service account, as for purchases).
// Kept an hour here and at the edge; a store that does not answer gives null, and the app then shows nothing.

import { googleLiveVersion, googleConfigured } from './_lib/google.js';
import { NUDGE } from './_lib/update-nudge.js';

export const config = { runtime: 'edge' };

const IOS_URL = 'https://apps.apple.com/app/id6832993159';
const AND_URL = 'https://play.google.com/store/apps/details?id=app.paintiano';
const okVer = (v) => (/^\d+(\.\d+){0,3}$/.test(String(v || '')) ? String(v) : null);

let memo = null, memoAt = 0;

async function ios() {
  for (const c of ['sk', 'us']) {
    try {
      const r = await fetch(`https://itunes.apple.com/lookup?bundleId=app.paintiano&country=${c}&t=${Date.now()}`);
      if (!r.ok) continue;
      const a = ((await r.json()).results || [])[0];
      const v = a && okVer(a.version);
      if (v) return { v, url: IOS_URL };
    } catch (_) {}
  }
  return null;
}
async function android() {
  if (!googleConfigured()) return null;
  try { const b = await googleLiveVersion(); const v = b && okVer(b.v); return v ? { v, vc: Number(b.vc) || 0, url: AND_URL } : null; }
  catch (e) { console.warn('app-version: google', String(e).slice(0, 160)); return null; }
}

export default async function handler(req) {
  if (req.method !== 'GET') return new Response('{}', { status: 405, headers: { 'Content-Type': 'application/json' } });
  if (!memo || Date.now() - memoAt > 60 * 60 * 1000) {
    const [a, b] = await Promise.all([ios(), android()]);
    memo = { ios: a, android: b, nudge: { ios: okVer(NUDGE.ios) || '', android: Number(NUDGE.android) || 0 } }; memoAt = Date.now();
  }
  return new Response(JSON.stringify(memo), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400' } });
}
