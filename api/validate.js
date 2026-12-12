// api/validate.js
// Public endpoint called by the Paintiano app when a user enters or re-validates a license key.
//
// Request:  POST /api/validate   { "key": "PAINT-XXXX-XXXX-XXXX" }
// Response: { "valid": true,  "status": "active",  "email": "u@example.com", "tier": "pro" | "pro_ai",
//             "ai_until": ISO date | null, "ai_expired": bool, "refund_until": ISO date | null }
//        or { "valid": false, "reason": "not_found" | "refunded" | "disabled" | "rate_limited" }

import { getLicenseByKey, incrementActivations, patchLicense } from './_lib/supabase.js';
import { passState, plusYear } from './_lib/pass.js';
import { refundWindowEnd } from './_lib/refund.js';
import { isUnopened, isGiftRow } from './_lib/gift.js';

export const config = { runtime: 'edge' };

// Naive in-memory rate limit per IP. Edge functions are stateless across regions,
// but this still helps against a single attacker hitting one region repeatedly.
// For production-grade rate limiting use Upstash Redis or Vercel KV.
const HITS = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 20;

function rateLimited(ip) {
  const now = Date.now();
  const arr = (HITS.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  HITS.set(ip, arr);
  return arr.length > MAX_PER_WINDOW;
}

function cors(res) {
  res.headers.set('Access-Control-Allow-Origin', '*');
  res.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return res;
}

function json(body, status = 200) {
  return cors(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') return cors(new Response(null, { status: 204 }));
  if (req.method !== 'POST') return json({ valid: false, reason: 'method' }, 405);

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';

  if (rateLimited(ip)) {
    return json({ valid: false, reason: 'rate_limited' }, 429);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ valid: false, reason: 'bad_request' }, 400);
  }

  const key = (body?.key || '').trim();
  if (!key || key.length < 6 || key.length > 200) {
    return json({ valid: false, reason: 'bad_request' }, 400);
  }

  try {
    let row = await getLicenseByKey(key);
    if (!row) return json({ valid: false, reason: 'not_found' });
    // A gift key that was never entered: its 12 months of AI start now (api/_lib/gift.js).
    if (row.status === 'active' && isUnopened(row)) {
      const until = plusYear(Date.now()).toISOString();
      await patchLicense(row.key, { ai_until: until });
      row = { ...row, ai_until: until };
      console.info('validate: gift opened', { tail: String(row.key).slice(-4), until: until.slice(0, 10) });
    }
    if (row.status === 'refunded') return json({ valid: false, reason: 'refunded' });
    if (row.status === 'disabled') return json({ valid: false, reason: 'disabled' });

    // Fire-and-forget activation counter; don't block on it. The app's quiet
    // re-check on each start sends check:true and is not an activation.
    if (body?.check !== true) incrementActivations(key).catch(() => {});

    // Mask the email for privacy (return only domain part)
    // a licence bought in the iOS app has no e-mail (Apple does not pass one on); `store` tells the app where it was bought
    const fromApple = String(row.order_id || '').startsWith('apple:');
    const fromGoogle = String(row.order_id || '').startsWith('google:');   // the Android app: Google passes no e-mail on either
    const masked = (row.email && !fromApple && !fromGoogle && !isGiftRow(row)) ? maskEmail(row.email) : null;   // a gift key never shows the buyer's address

    // Tier drives entitlements in the app: 'pro' (full tool, AI only as a trial)
    // or 'pro_ai' (full tool + AI; /api/compose applies the daily fair use). Default to 'pro' for any
    // legacy/untagged row so a valid key still unlocks the paid tool.
    // The AI pass: a 'pro_ai' key whose 12 months have ended is plain Pro until it is
    // extended (ai_expired tells the app why). ai_until null = AI with no end date.
    const ps = passState(row);
    const tier = ps.ai ? 'pro_ai' : 'pro';

    // In-app refund: when its window closes (14 days from the purchase), so the app
    // knows whether to offer it. Never lets a validation fail.
    let refundUntil = null;
    try { const w = await refundWindowEnd(row); refundUntil = w ? new Date(w).toISOString() : null; } catch (_) {}

    return json({
      valid: true, status: 'active', email: masked, tier, refund_until: refundUntil, store: fromApple ? 'apple' : (fromGoogle ? 'google' : 'paddle'),
      ai_until: ps.until ? new Date(ps.until).toISOString() : null,
      ai_expired: ps.expired,
      gift: isGiftRow(row) || undefined,
    });
  } catch (err) {
    console.error('validate error', err);
    return json({ valid: false, reason: 'server_error' }, 500);
  }
}

function maskEmail(email) {
  const at = email.indexOf('@');
  if (at < 1) return email;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(1, local.length - 2))}@${domain}`;
}
