// api/paddle-webhook.js
// Endpoint Paddle calls when a Paintiano Pro purchase completes (or is refunded).
//
// Setup checklist (Paddle dashboard → Developer Tools → Notifications):
//   • Destination URL: https://paintiano.app/api/paddle-webhook
//   • Usage type:      Both (Platform + Simulation)
//   • Events:          transaction.completed, transaction.paid,
//                      transaction.canceled, adjustment.created,
//                      adjustment.updated
//
// What this does on each event:
//   • transaction.completed / transaction.paid
//       → generate a fresh license key (PAINT-XXXX-XXXX-XXXX)
//       → INSERT into Supabase licenses table with status='active'
//       → email the buyer their license key + activation steps via Resend
//   • adjustment.created (action=refund)
//       → SET status='refunded' on the license that matches transaction id
//       → the /api/validate endpoint already returns reason='refunded' for
//         this status, and the app deactivates Pro on next session.
//   • adjustment.updated (action=refund, status=rejected)
//       → Paddle did not approve the refund: the licence switched off when the
//         refund was asked for works again (a pass gets its year back) and the
//         buyer is told by e-mail.
//   • transaction.canceled
//       → no-op; we just 200 OK so Paddle doesn't retry.
//
// THE AI PASS (Nov 2026): Pro is for life; AI runs for 12 months from each
// purchase and never renews by itself (licenses.ai_until, see _lib/pass.js).
//   • Pro AI price → a new key, tier 'pro_ai', ai_until = now + 12 months.
//   • Upgrade price (PADDLE_PRICE_ID_UPGRADE) = "AI for 12 months" for a key
//     the buyer already has. The app opens it with customData
//     { upgrade_from: <key> }:
//       – a Pro key, or a key whose pass has ended → tier 'pro_ai',
//         ai_until = now + 12 months;
//       – a key whose pass is running → ai_until moves 12 months further
//         (the year is added at the end, nothing is lost).
//     A record row (key UPGRADE-…, status 'disabled', never a working key)
//     keeps the transaction so a refund can find it.
//   • refund of such a purchase → that year is taken back; with no AI time
//     left the key is plain Pro again.
//   • a key with AI and no end date (sold before the pass) is not extended;
//     no / unknown key → the buyer paid about the Pro price, so a fresh Pro
//     licence is issued instead (logged for a manual look).
//   Paddle sends both transaction.paid and transaction.completed; a second
//   event for an order_id we already stored is acknowledged and ignored.
//
// Security: every request is HMAC-SHA256 verified against PADDLE_WEBHOOK_SECRET.
// Signature format Paddle uses (header `paddle-signature`):
//     ts=1234567890;h1=<hex>
// We reconstruct the signed payload as `${ts}:${rawBody}` and HMAC it with
// the secret. If the digest doesn't match → 401, no DB writes happen.

import { insertLicense, setLicenseStatus, getLicenseByKey, getLicenseByOrderId, patchLicense } from './_lib/supabase.js';
import { passState, extendedUntil, plusYear, minusYear } from './_lib/pass.js';
import { aiCountOf } from './_lib/refund.js';
import { bookCodeFor } from './_lib/book.js';
import { GIFT_PRODUCT, GIFT_UNOPENED, giftInfo, sendGiftEmail } from './_lib/gift.js';

export const config = { runtime: 'edge' };

const WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET;
// Two paid tiers (3-tier model, Jun 2026). Each maps a Paddle price ID → tier.
// Set both in Vercel env. If a tier's env is unset, that tier simply won't be
// recognized (purchases of it fall back to 'pro' with a logged warning).
//   PADDLE_PRICE_ID_PRO    → 'pro'    (full tool, AI only as a trial)
//   PADDLE_PRICE_ID_PRO_AI → 'pro_ai' (full tool + AI, fair use 30 pieces & melodies a day)
// Back-compat: the legacy single PADDLE_PRICE_ID, if present, is treated as Pro.
const PRICE_ID_PRO    = process.env.PADDLE_PRICE_ID_PRO    || process.env.PADDLE_PRICE_ID || null;
const PRICE_ID_PRO_AI = process.env.PADDLE_PRICE_ID_PRO_AI || null;
// Upgrade price (Pro → Pro AI). Price IDs are public (the app ships them), so a
// literal fallback is fine; the env var wins when set.
const PRICE_ID_UPGRADE = process.env.PADDLE_PRICE_ID_UPGRADE || 'pri_01m5zep41d8kv3m6tcxbbnxsb2';
// The book sold on its own (Nov 2026): no licence row — the buyer is e-mailed a stateless book code (_lib/book.js).
// The gift (Dec 2026): Pro + AI bought for someone else (api/_lib/gift.js). Its own 19.99 € price under the Pro AI product; Pro AI with custom_data.gift counts as a gift too.
const PRICE_ID_GIFT = process.env.PADDLE_PRICE_ID_GIFT || 'pri_01m9na0ezb7985sfd79jmrd3xb';
const PRICE_ID_BOOK = process.env.PADDLE_PRICE_ID_BOOK || 'pri_01m86ytn6fpae4hzgtdc9vyp3n';
const RESEND_API_KEY = process.env.RESEND_API_KEY;     // for emailing the license
const EMAIL_FROM = 'Paintiano <hello@paintiano.app>';  // verified Resend sender
const EMAIL_REPLY_TO = 'hello@paintiano.app';
// BCC copy of every license email for archive + customer-service visibility:
// env EMAIL_BCC (comma-separated). Unset = no BCC. Never an address in the code (public repo).
const EMAIL_BCC = (process.env.EMAIL_BCC || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const PADDLE_API_KEY = process.env.PADDLE_API_KEY;     // server-side, for fetching customer email
const PADDLE_API_BASE = 'https://api.paddle.com';

// ─── helpers ────────────────────────────────────────────────────────────────

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Paddle's transaction.* webhooks include `customer_id` but NOT the customer's
// email directly. We fetch it from /customers/{id} so we can store it in our
// licenses table (email is NOT NULL) and email the license to the buyer.
async function fetchPaddleCustomer(customerId) {
  if (!customerId) return null;
  if (!PADDLE_API_KEY) {
    console.warn('paddle-webhook: PADDLE_API_KEY not set — cannot fetch customer');
    return null;
  }
  try {
    const r = await fetch(`${PADDLE_API_BASE}/customers/${customerId}`, {
      headers: {
        'Authorization': `Bearer ${PADDLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.warn('paddle-webhook: customer fetch failed', r.status, body.slice(0, 200));
      return null;
    }
    const body = await r.json().catch(() => ({}));
    return body?.data || null;
  } catch (err) {
    console.error('paddle-webhook: customer fetch threw', err);
    return null;
  }
}

// Hex-encode an ArrayBuffer
function bufToHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Verify Paddle's `paddle-signature` header against the raw body.
// Header looks like: ts=1700000000;h1=abc123...
async function verifyPaddleSignature(signatureHeader, rawBody, secret) {
  if (!signatureHeader || !rawBody || !secret) return false;
  // Parse header
  const parts = Object.fromEntries(
    signatureHeader.split(';').map((kv) => {
      const i = kv.indexOf('=');
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    })
  );
  const ts = parts.ts;
  const h1 = parts.h1;
  if (!ts || !h1) return false;

  // Reject signatures older than 5 minutes (replay protection)
  const ageMs = Date.now() - parseInt(ts, 10) * 1000;
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > 5 * 60 * 1000) return false;

  // HMAC-SHA256 over `${ts}:${rawBody}`
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${ts}:${rawBody}`));
  const want = bufToHex(sig);
  // Constant-time compare
  if (want.length !== h1.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ h1.charCodeAt(i);
  return diff === 0;
}

// Generate a Paintiano license key: PAINT-XXXX-XXXX-XXXX (uppercase alphanumeric)
function generateLicenseKey() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // omit confusable chars (I, O, 0, 1)
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return `PAINT-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

// Map a Paddle price ID to our entitlement tier. Returns 'pro' | 'pro_ai' | 'upgrade' | null.
// null means the price isn't one of ours (caller treats as price_mismatch).
function priceIdToTier(priceId) {
  if (!priceId) return null;
  if (PRICE_ID_BOOK && priceId === PRICE_ID_BOOK) return 'book';
  if (PRICE_ID_GIFT && priceId === PRICE_ID_GIFT) return 'gift';
  if (PRICE_ID_UPGRADE && priceId === PRICE_ID_UPGRADE) return 'upgrade';
  if (PRICE_ID_PRO_AI && priceId === PRICE_ID_PRO_AI) return 'pro_ai';
  if (PRICE_ID_PRO    && priceId === PRICE_ID_PRO)    return 'pro';
  return null;
}

// ─── email template ─────────────────────────────────────────────────────────
//
// Inline-styled HTML for max email-client compatibility (Gmail strips <style>
// blocks, Outlook is finicky with web fonts). We use system serif/sans
// fallbacks that approximate Cormorant Garamond / Outfit. Dark Paintiano
// palette: bg #06060c, ink #e8e2d4, gold #c9a84c, gold-soft #ffd07a.

function fmtDay(iso) { try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); } catch (_) { return String(iso || '').slice(0, 10); } }
function buildLicenseEmailHtml({ licenseKey, tier, amount, currency, orderId, aiUntil }) {
  const safeKey = String(licenseKey).replace(/[^A-Z0-9-]/g, '');
  const isAI = tier === 'pro_ai';
  const tierName = isAI ? 'Pro + AI Pass' : 'Pro';
  // What unlocks — Pro is the full deterministic tool, AI only as a trial;
  // Pro AI adds AI composition under fair use (30 pieces & melodies a day,
  // counted in /api/compose).
  const unlockLine = isAI
    ? 'print exports, the full style library, no watermark, plus AI composition from text and images for 12 months (up to 30 AI pieces & melodies a day, 500 over the 12 months).'
    : 'high-resolution exports, the full style library, and no watermark.';
  const priceLine = (amount != null && currency)
    ? `${amount} ${currency}`
    : (isAI ? '€19.99' : '€9.99');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Your Paintiano ${tierName} license</title>
</head>
<body style="margin:0;padding:0;background:#06060c;color:#e8e2d4;font-family:'Outfit',-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;line-height:1.55;-webkit-font-smoothing:antialiased;">
<div style="max-width:560px;margin:0 auto;padding:40px 24px 56px;">

  <!-- Header -->
  <div style="text-align:center;padding-bottom:32px;border-bottom:1px solid rgba(232,226,212,.12);">
    <div style="font-family:'Cormorant Garamond',Georgia,'Palatino Linotype',serif;font-size:34px;font-weight:600;color:#c9a84c;letter-spacing:-0.5px;line-height:1;">Paintiano</div>
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:16px;color:#e8e2d4;margin-top:10px;letter-spacing:0.3px;">your ${tierName} license is ready</div>
  </div>

  <!-- Greeting -->
  <p style="font-size:15px;color:#e8e2d4;margin:32px 0 10px;">Hi,</p>
  <p style="font-size:15px;color:#e8e2d4;margin:0 0 8px;">Thank you for supporting Paintiano. You're one of the early supporters of this little solo art project — it genuinely means a lot.</p>
  <p style="font-size:15px;color:#e8e2d4;margin:0 0 28px;">Your ${tierName} license is below. ${isAI ? ('Pro is yours for life; the AI Pass runs for 12 months' + (aiUntil ? (', until ' + fmtDay(aiUntil)) : '') + ' and never renews by itself — another year is a one-time payment, only if you want it. ') : 'It is yours for life. '}Keep this email — it's the only place this key lives outside our database.</p>

  <!-- License key box -->
  <div style="margin:28px 0 32px;padding:26px 22px;background:linear-gradient(135deg,rgba(201,168,76,0.10),rgba(255,208,122,0.04));border:1px solid rgba(255,208,122,0.55);border-radius:14px;text-align:center;">
    <div style="font-family:'Outfit',Arial,sans-serif;font-size:11px;font-weight:600;color:rgba(255,208,122,0.85);letter-spacing:0.18em;text-transform:uppercase;margin-bottom:14px;">your license key</div>
    <div style="font-family:'SF Mono','Menlo','Consolas',monospace;font-size:22px;font-weight:600;color:#ffd07a;letter-spacing:0.06em;word-break:break-all;line-height:1.4;">${safeKey}</div>
  </div>

  <!-- How to activate -->
  <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;font-weight:600;color:#c9a84c;margin:36px 0 16px;">How to activate</div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
    <tr>
      <td style="vertical-align:top;width:36px;padding:4px 14px 0 0;">
        <div style="width:26px;height:26px;border-radius:50%;background:rgba(201,168,76,0.18);color:#ffd07a;font-family:'Outfit',Arial,sans-serif;font-size:13px;font-weight:700;text-align:center;line-height:26px;">1</div>
      </td>
      <td style="vertical-align:top;padding:0 0 14px;">
        <div style="font-size:14px;color:#e8e2d4;">Open <a href="https://paintiano.app" style="color:#ffd07a;text-decoration:none;border-bottom:1px solid rgba(255,208,122,0.4);">paintiano.app</a> in your browser.</div>
      </td>
    </tr>
    <tr>
      <td style="vertical-align:top;width:36px;padding:4px 14px 0 0;">
        <div style="width:26px;height:26px;border-radius:50%;background:rgba(201,168,76,0.18);color:#ffd07a;font-family:'Outfit',Arial,sans-serif;font-size:13px;font-weight:700;text-align:center;line-height:26px;">2</div>
      </td>
      <td style="vertical-align:top;padding:0 0 14px;">
        <div style="font-size:14px;color:#e8e2d4;">Open the Pro panel, then tap <strong style="color:#ffd07a;font-weight:600;">"I already have a key"</strong>.</div>
      </td>
    </tr>
    <tr>
      <td style="vertical-align:top;width:36px;padding:4px 14px 0 0;">
        <div style="width:26px;height:26px;border-radius:50%;background:rgba(201,168,76,0.18);color:#ffd07a;font-family:'Outfit',Arial,sans-serif;font-size:13px;font-weight:700;text-align:center;line-height:26px;">3</div>
      </td>
      <td style="vertical-align:top;padding:0 0 14px;">
        <div style="font-size:14px;color:#e8e2d4;">Paste the key above. ${tierName} unlocks immediately — ${unlockLine}</div>
      </td>
    </tr>
  </table>

  <!-- Tip -->
  <div style="margin:28px 0 0;padding:18px 20px;background:rgba(255,255,255,0.025);border:1px solid rgba(232,226,212,0.08);border-radius:10px;">
    <div style="font-size:13px;color:rgba(232,226,212,0.78);line-height:1.5;"><strong style="color:#ffd07a;font-weight:600;">Tip:</strong> Add Paintiano to your home screen — on iPhone tap the share icon → "Add to Home Screen". It runs full-screen like a native app.</div>
  </div>

  <!-- Receipt info -->
  <div style="margin:36px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,0.10);font-size:12px;color:rgba(232,226,212,0.55);line-height:1.7;">
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Order:</strong> ${orderId || '—'}</div>
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Amount:</strong> ${priceLine} (one-time${isAI ? '; Pro for life, AI for 12 months' : ', lifetime'})</div>
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Refunds:</strong> 14 days under fair use (see the Refund Policy) — reply to this email and we'll handle it.</div>
  </div>

  <!-- Support + footer -->
  <div style="margin:32px 0 0;text-align:center;font-size:13px;color:rgba(232,226,212,0.6);">
    Need help? Just reply to this email — it goes straight to <a href="mailto:hello@paintiano.app" style="color:#ffd07a;text-decoration:none;">hello@paintiano.app</a>.
  </div>

  <!-- Legal footer -->
  <div style="margin:40px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,0.08);text-align:center;font-size:11px;color:rgba(232,226,212,0.4);letter-spacing:0.02em;line-height:1.7;">
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:15px;font-weight:600;color:rgba(201,168,76,0.7);letter-spacing:0;margin-bottom:8px;">Paintiano</div>
    Rastislav Ďurica · sole trader · Slovakia · IČO 34 594 671<br>
    Payments processed by Paddle.com Market Limited (Merchant of Record)<br>
    <a href="https://paintiano.app/terms.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Terms</a> ·
    <a href="https://paintiano.app/privacy.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Privacy</a> ·
    <a href="https://paintiano.app/refunds.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Refunds</a>
  </div>

</div>
</body>
</html>`;
}

// Plain-text fallback for clients that prefer text (or that auto-generate
// previews). Keep it short and friendly with the same key + steps.
function buildLicenseEmailText({ licenseKey, tier, amount, currency, orderId, aiUntil }) {
  const isAI = tier === 'pro_ai';
  const tierName = isAI ? 'Pro + AI Pass' : 'Pro';
  const unlockLine = isAI
    ? 'high-res exports, full style library, no watermark, plus AI composition from text and images'
    : 'high-res exports, full style library, and no watermark';
  const priceLine = (amount != null && currency) ? `${amount} ${currency}` : (isAI ? '€19.99' : '€9.99');
  return [
    'Hi,',
    '',
    `Thank you for supporting Paintiano. Your ${tierName} license is below — keep this email safe.`,
    isAI ? `Pro is yours for life. The AI Pass runs for 12 months${aiUntil ? ' (until ' + fmtDay(aiUntil) + ')' : ''} and never renews by itself; another year is a one-time payment, only if you want it.` : 'It is yours for life.',
    '',
    `LICENSE KEY: ${licenseKey}`,
    '',
    'How to activate:',
    '  1. Open https://paintiano.app',
    '  2. Open the Pro panel and tap "I already have a key"',
    `  3. Paste the key — ${tierName} unlocks immediately (${unlockLine})`,
    '',
    `Order: ${orderId || '—'}`,
    `Amount: ${priceLine} (one-time${isAI ? '; Pro for life, AI for 12 months' : ', lifetime'})`,
    'Refunds: 14 days under fair use (see the Refund Policy). Just reply to this email.',
    '',
    'Need help? hello@paintiano.app',
    '',
    '—',
    'Paintiano · Rastislav Ďurica · Slovakia · IČO 34 594 671',
    'Payments by Paddle.com Market Limited (Merchant of Record).',
    'Terms: https://paintiano.app/terms.html',
    'Privacy: https://paintiano.app/privacy.html',
    'Refunds: https://paintiano.app/refunds.html',
  ].join('\n');
}

// ─── upgrade email (Pro → Pro + AI Pass) ───────────────────────────────────────────
// The buyer keeps their key, so this mail has no key box: it names the key by
// its last four characters and says there is nothing to enter.
function keyTail(key) {
  return String(key || '').replace(/[^A-Z0-9]/g, '').slice(-4) || '????';
}

function buildUpgradeEmailHtml({ fromKey, amount, currency, orderId, aiUntil, renewed }) {
  const tail = keyTail(fromKey);
  const priceLine = (amount != null && currency) ? `${amount} ${currency}` : '€9.99';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Your Paintiano AI Pass</title>
</head>
<body style="margin:0;padding:0;background:#06060c;color:#e8e2d4;font-family:'Outfit',-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;line-height:1.55;-webkit-font-smoothing:antialiased;">
<div style="max-width:560px;margin:0 auto;padding:40px 24px 56px;">

  <div style="text-align:center;padding-bottom:32px;border-bottom:1px solid rgba(232,226,212,.12);">
    <div style="font-family:'Cormorant Garamond',Georgia,'Palatino Linotype',serif;font-size:34px;font-weight:600;color:#c9a84c;letter-spacing:-0.5px;line-height:1;">Paintiano</div>
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:16px;color:#e8e2d4;margin-top:10px;letter-spacing:0.3px;">${renewed ? 'your AI Pass is extended' : 'your AI Pass is on'}</div>
  </div>

  <p style="font-size:15px;color:#e8e2d4;margin:32px 0 10px;">Hi,</p>
  <p style="font-size:15px;color:#e8e2d4;margin:0 0 8px;">Thank you. It genuinely means a lot to this little solo art project.</p>

  <div style="margin:28px 0 32px;padding:24px 22px;background:linear-gradient(135deg,rgba(169,127,245,0.12),rgba(220,150,255,0.04));border:1px solid rgba(220,150,255,0.5);border-radius:14px;text-align:center;">
    <div style="font-size:15px;color:#e8e2d4;line-height:1.6;">Your key ending in <strong style="font-family:'SF Mono','Menlo','Consolas',monospace;color:#dcb4ff;letter-spacing:0.06em;">${tail}</strong> has <strong style="color:#dcb4ff;">AI${aiUntil ? ' until ' + fmtDay(aiUntil) : ' for 12 months'}</strong>.<br>There is nothing to enter.</div>
  </div>

  <p style="font-size:14px;color:#e8e2d4;margin:0 0 10px;">Open <a href="https://paintiano.app/play" style="color:#ffd07a;text-decoration:none;border-bottom:1px solid rgba(255,208,122,0.4);">Paintiano</a> as usual. Up to 30 AI pieces &amp; melodies a day, 500 over the 12 months: a piece from a feeling you name, a piece from a photo's mood, AI compose from your picture, atmosphere and a sung melody.</p>
  <p style="font-size:14px;color:rgba(232,226,212,0.78);margin:0 0 8px;">The pass never renews by itself, and Pro stays yours for life either way. On your other devices AI appears the next time Paintiano opens there.</p>

  <div style="margin:36px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,0.10);font-size:12px;color:rgba(232,226,212,0.55);line-height:1.7;">
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Order:</strong> ${orderId || '—'}</div>
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Amount:</strong> ${priceLine} (one-time, AI for 12 months)</div>
    <div><strong style="color:rgba(232,226,212,0.78);font-weight:600;">Refunds:</strong> 14 days under fair use (see the Refund Policy) — that year of AI is simply taken back. Reply to this email.</div>
  </div>

  <div style="margin:32px 0 0;text-align:center;font-size:13px;color:rgba(232,226,212,0.6);">
    Need help? Just reply to this email — it goes straight to <a href="mailto:hello@paintiano.app" style="color:#ffd07a;text-decoration:none;">hello@paintiano.app</a>.
  </div>

  <div style="margin:40px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,0.08);text-align:center;font-size:11px;color:rgba(232,226,212,0.4);letter-spacing:0.02em;line-height:1.7;">
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:15px;font-weight:600;color:rgba(201,168,76,0.7);letter-spacing:0;margin-bottom:8px;">Paintiano</div>
    Rastislav Ďurica · sole trader · Slovakia · IČO 34 594 671<br>
    Payments processed by Paddle.com Market Limited (Merchant of Record)<br>
    <a href="https://paintiano.app/terms.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Terms</a> ·
    <a href="https://paintiano.app/privacy.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Privacy</a> ·
    <a href="https://paintiano.app/refunds.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Refunds</a>
  </div>

</div>
</body>
</html>`;
}

function buildUpgradeEmailText({ fromKey, amount, currency, orderId, aiUntil, renewed }) {
  const priceLine = (amount != null && currency) ? `${amount} ${currency}` : '€9.99';
  return [
    'Hi,',
    '',
    renewed ? 'Thank you — your AI Pass is extended.' : 'Thank you — your AI Pass is on.',
    '',
    `Your key ending in ${keyTail(fromKey)} has AI${aiUntil ? ' until ' + fmtDay(aiUntil) : ' for 12 months'}. There is nothing to enter.`,
    'Open https://paintiano.app/play as usual — up to 30 AI pieces & melodies a day, 500 over the 12 months.',
    'The pass never renews by itself. Pro stays yours for life either way.',
    'On your other devices AI appears the next time Paintiano opens there.',
    '',
    `Order: ${orderId || '—'}`,
    `Amount: ${priceLine} (one-time, AI for 12 months)`,
    'Refunds: 14 days under fair use (see the Refund Policy) — that year of AI is simply taken back. Just reply to this email.',
    '',
    'Need help? hello@paintiano.app',
    '',
    '—',
    'Paintiano · Rastislav Ďurica · Slovakia · IČO 34 594 671',
    'Payments by Paddle.com Market Limited (Merchant of Record).',
  ].join('\n');
}

// Send license email via Resend HTTPS API. Best-effort: never throws — if
// Resend is down or the API key is missing we log and continue. The license
// is already in Supabase so we can recover via a manual resend / lookup
// endpoint.
async function sendLicenseEmail({ to, licenseKey, tier, amount, currency, orderId, subject, html, text, category, aiUntil }) {
  if (!RESEND_API_KEY) {
    console.warn('paddle-webhook: RESEND_API_KEY not set — skipping email send');
    return { ok: false, reason: 'no_api_key' };
  }
  if (!to) {
    console.warn('paddle-webhook: no buyer email — skipping email send');
    return { ok: false, reason: 'no_recipient' };
  }
  const tierName = tier === 'pro_ai' ? 'Pro AI' : 'Pro';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        bcc: EMAIL_BCC,
        reply_to: EMAIL_REPLY_TO,
        subject: subject || `Your Paintiano ${tierName} license`,
        html: html || buildLicenseEmailHtml({ licenseKey, tier, amount, currency, orderId, aiUntil }),
        text: text || buildLicenseEmailText({ licenseKey, tier, amount, currency, orderId, aiUntil }),
        tags: [
          { name: 'category', value: category || 'license_delivery' },
          { name: 'provider', value: 'paddle' },
        ],
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error('paddle-webhook: Resend failed', res.status, errBody.slice(0, 500));
      return { ok: false, reason: 'resend_http_' + res.status };
    }
    const body = await res.json().catch(() => ({}));
    return { ok: true, messageId: body?.id };
  } catch (err) {
    console.error('paddle-webhook: Resend threw', err);
    return { ok: false, reason: 'resend_exception', detail: String(err?.message || err) };
  }
}

// ─── the book's e-mail ───────────────────────────────────────────────────────
function buildBookEmailHtml({ code, amount, currency, orderId }) {
  const priceLine = (amount != null && currency) ? `${amount} ${currency}` : '€4.99';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your Paintiano book</title></head>
<body style="margin:0;padding:0;background:#06060c;color:#e8e2d4;font-family:'Outfit',-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;line-height:1.55;">
<div style="max-width:560px;margin:0 auto;padding:40px 24px 56px;">
  <div style="text-align:center;padding-bottom:32px;border-bottom:1px solid rgba(232,226,212,.12);">
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;font-weight:600;color:#c9a84c;line-height:1;">Paintiano</div>
    <div style="font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:16px;color:#e8e2d4;margin-top:10px;">The Book of Golden Music is yours</div>
  </div>
  <p style="font-size:15px;margin:32px 0 10px;">Hi,</p>
  <p style="font-size:15px;margin:0 0 8px;">Thank you. Here is your book code — keep this email safe.</p>
  <div style="margin:24px 0 28px;padding:22px;background:rgba(201,168,76,.08);border:1px solid rgba(201,168,76,.5);border-radius:12px;text-align:center;">
    <div style="font-size:11px;letter-spacing:.18em;color:rgba(232,226,212,.6);">BOOK CODE</div>
    <div style="font-family:'SF Mono','Menlo','Consolas',monospace;font-size:16px;color:#ffd07a;letter-spacing:.5px;margin-top:8px;white-space:nowrap;">${code}</div>
    <a href="https://paintiano.app/play?bookcode=${code}" style="display:inline-block;margin-top:18px;padding:13px 26px;border-radius:26px;background:#c9a84c;color:#1a1408;font-weight:700;font-size:15px;text-decoration:none;">Open my book</a>
    <div style="font-size:12px;color:rgba(232,226,212,.6);margin-top:10px;">One tap — the code is entered for you.</div>
  </div>
  <p style="font-size:14px;margin:0 0 8px;"><strong style="color:#ffd07a;">On another device, or in the iPhone / Android app:</strong> menu → Book → “I have a code”, and paste the code. It works on every device, in all nine languages.</p>
  <p style="font-size:14px;margin:18px 0 10px;"><strong style="color:#ffd07a;">Want the file too?</strong> Reply to this email with your language and we will send you the e-book (EPUB), free of charge.</p>
  <div style="margin:32px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,.10);font-size:12px;color:rgba(232,226,212,.55);line-height:1.7;">
    <div><strong style="color:rgba(232,226,212,.78);">Order:</strong> ${orderId || '—'}</div>
    <div><strong style="color:rgba(232,226,212,.78);">Amount:</strong> ${priceLine} (one-time)</div>
    <div><strong style="color:rgba(232,226,212,.78);">Refunds:</strong> see the Refund Policy — just reply to this email.</div>
  </div>
  <div style="margin:32px 0 0;text-align:center;font-size:13px;color:rgba(232,226,212,.6);">Need help? Reply to this email — it goes straight to <a href="mailto:hello@paintiano.app" style="color:#ffd07a;text-decoration:none;">hello@paintiano.app</a>.</div>
  <div style="margin:40px 0 0;padding-top:24px;border-top:1px solid rgba(232,226,212,.08);text-align:center;font-size:11px;color:rgba(232,226,212,.4);line-height:1.7;">
    Rastislav Ďurica · sole trader · Slovakia · IČO 34 594 671<br>
    Payments processed by Paddle.com Market Limited (Merchant of Record)<br>
    <a href="https://paintiano.app/terms.html" style="color:rgba(232,226,212,.5);text-decoration:none;">Terms</a> ·
    <a href="https://paintiano.app/privacy.html" style="color:rgba(232,226,212,.5);text-decoration:none;">Privacy</a> ·
    <a href="https://paintiano.app/refunds.html" style="color:rgba(232,226,212,.5);text-decoration:none;">Refunds</a>
  </div>
</div></body></html>`;
}
function buildBookEmailText({ code, amount, currency, orderId }) {
  const priceLine = (amount != null && currency) ? `${amount} ${currency}` : '€4.99';
  return ['Hi,', '', 'Thank you. The Book of Golden Music is yours — keep this email safe.', '', `BOOK CODE: ${code}`, '',
    `Open your book (the code is entered for you): https://paintiano.app/play?bookcode=${code}`, '',
    'On another device, or in the iPhone / Android app: menu → Book → "I have a code", and paste the code.', '',
    'Want the file too? Reply to this email with your language and we will send you the e-book (EPUB), free of charge.', '',
    `Order: ${orderId || '—'}`, `Amount: ${priceLine} (one-time)`, 'Refunds: see the Refund Policy. Just reply to this email.', '',
    'Need help? hello@paintiano.app', '', '—', 'Paintiano · Rastislav Ďurica · Slovakia · IČO 34 594 671', 'Payments by Paddle.com Market Limited (Merchant of Record).'].join('\n');
}
async function sendBookEmail({ to, code, amount, currency, orderId }) {
  if (!RESEND_API_KEY) return { ok: false, reason: 'no_api_key' };
  if (!to) return { ok: false, reason: 'no_recipient' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': 'book-' + String(orderId || code) },
      body: JSON.stringify({ from: EMAIL_FROM, to: [to], bcc: EMAIL_BCC, reply_to: EMAIL_REPLY_TO, subject: 'Your Paintiano book',
        html: buildBookEmailHtml({ code, amount, currency, orderId }), text: buildBookEmailText({ code, amount, currency, orderId }),
        tags: [{ name: 'category', value: 'book_delivery' }, { name: 'provider', value: 'paddle' }] }),
    });
    if (!res.ok) { const e = await res.text().catch(() => ''); console.error('paddle-webhook: Resend (book) failed', res.status, e.slice(0, 300)); return { ok: false, reason: 'resend_http_' + res.status }; }
    return { ok: true };
  } catch (err) { console.error('paddle-webhook: Resend (book) threw', err); return { ok: false, reason: 'resend_exception' }; }
}

// ─── handler ────────────────────────────────────────────────────────────────

export default async function handler(req) {
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);

  // We need the raw body bytes for signature verification — DO NOT use req.json() first.
  const rawBody = await req.text();
  const signature = req.headers.get('paddle-signature');

  const verified = await verifyPaddleSignature(signature, rawBody, WEBHOOK_SECRET);
  if (!verified) {
    console.warn('paddle-webhook: signature verification failed');
    return json({ ok: false, reason: 'invalid_signature' }, 401);
  }

  let evt;
  try {
    evt = JSON.parse(rawBody);
  } catch {
    return json({ ok: false, reason: 'bad_json' }, 400);
  }

  const type = evt?.event_type;
  const data = evt?.data;
  if (!type || !data) return json({ ok: false, reason: 'no_event' }, 400);

  try {
    switch (type) {
      case 'transaction.completed':
      case 'transaction.paid': {
        // Sanity check + tier resolution: find the FIRST line item whose price
        // maps to one of our tiers. If none match, this isn't a Paintiano
        // purchase (or env price IDs aren't set) → acknowledge & ignore so
        // Paddle doesn't retry.
        const items = Array.isArray(data.items) ? data.items : [];
        let tier = null;
        let matchedItem = null;
        for (const it of items) {
          const t = priceIdToTier(it?.price?.id);
          if (t) { tier = t; matchedItem = it; break; }
        }
        if (!tier) {
          console.info('paddle-webhook: ignoring transaction with non-Paintiano price', data.id);
          return json({ ok: true, ignored: 'price_mismatch' });
        }

        // Avoid duplicate issuance if Paddle re-delivers the same event (or
        // sends both transaction.paid and transaction.completed): if a row
        // with this order_id already exists, do nothing.
        const orderId = data.id;
        const customerId = data?.customer_id || null;
        if (orderId) {
          const seen = await getLicenseByOrderId(orderId);
          if (seen) return json({ ok: true, ignored: 'duplicate' });
        }

        // Resolve buyer email. Paddle's transaction.* webhooks include
        // `customer_id` but the email is NOT included by default. Try the
        // payload shapes first (some Paddle flows do embed it), then fall
        // back to a server-side fetch of /customers/{id}.
        let email =
          data?.customer?.email ||
          data?.billing_details?.email ||
          data?.payments?.[0]?.customer?.email ||
          null;

        if (!email && customerId) {
          const customer = await fetchPaddleCustomer(customerId);
          email = customer?.email || null;
        }

        if (!email) {
          // Email is NOT NULL in the licenses table — and we can't deliver
          // the license without it. Return 500 so Paddle retries; gives the
          // operator time to check PADDLE_API_KEY in Vercel env vars.
          console.error('paddle-webhook: could not resolve buyer email', { orderId, customerId });
          return json({
            ok: false,
            reason: 'no_email',
            detail: 'Could not resolve buyer email — check PADDLE_API_KEY env var.',
          }, 500);
        }

        // Extract amount + currency for the receipt section in the email
        // AND for the licenses row. Paddle wraps amounts as minor units in
        // `details.totals.total` and `currency_code` on the data; fall back
        // gracefully if shape changes.
        const totalMinor = data?.details?.totals?.total ?? data?.details?.totals?.grand_total ?? null;
        const currencyCode = data?.currency_code || data?.details?.totals?.currency_code || null;
        const amountCents = totalMinor != null ? parseInt(totalMinor, 10) : null;
        const amountMajor = (amountCents != null && currencyCode)
          ? (amountCents / 100).toFixed(2)
          : null;

        // Extract product / price ids from the first Paddle line item that
        // Use the line item we matched to a tier above (not blindly items[0],
        // which could be a different product if a cart ever bundles things).
        const productId = matchedItem?.price?.product_id || null;
        const variantId = matchedItem?.price?.id || null;

        // ── The book on its own ───────────────────────────────────────────
        // No licence is written (a book must never read as Pro anywhere): the buyer gets a book code by e-mail.
        // The code is the same for every delivery of this transaction, and Resend drops a second copy of the mail.
        if (tier === 'book') {
          const code = await bookCodeFor(orderId);
          if (!code) {
            console.error('paddle-webhook: book code could not be made (no secret / no order id)', { orderId });
            return json({ ok: false, reason: 'no_book_secret' }, 500);
          }
          const sent = await sendBookEmail({ to: email, code, amount: amountMajor, currency: currencyCode, orderId });
          if (!sent.ok) {
            console.error('paddle-webhook: book e-mail not sent', sent);
            return json({ ok: false, reason: 'book_email_failed', detail: sent.reason }, 500);   // Paddle retries
          }
          // The sale is remembered as a row that is never a licence (status 'disabled', like the AI-pass rows): a second
          // delivery of this transaction finds it (no second e-mail), and a refund flips it to 'refunded' — /api/book then
          // stops serving that code. Written only after the e-mail went out; a failure here never fails the sale.
          try {
            await insertLicense({ key: code, email, status: 'disabled', tier: 'pro', order_id: orderId, provider: 'paddle', activations: 0,
              customer_id: customerId, product_id: productId, variant_id: variantId, amount_cents: amountCents, currency: currencyCode, raw_event: evt });
          } catch (e) { console.error('paddle-webhook: book row not written (the code works; a refund will not switch it off)', e); }
          return json({ ok: true, book: true });
        }

        // ── A gift (Dec 2026): a new Pro + AI key for someone else, its AI year starting at the first entry ──
        // The gift price, or Pro AI bought with custom_data.gift (the web's "Give" button), either way.
        const cdGift = data?.custom_data?.gift;
        if (tier === 'gift' || (tier === 'pro_ai' && cdGift)) {
          const g = giftInfo(typeof cdGift === 'object' && cdGift ? cdGift : { to: data?.custom_data?.gift_to, email: data?.custom_data?.gift_email, lang: data?.custom_data?.lang }) || { to: '', email: '', lang: 'en' };
          const giftKey = generateLicenseKey();
          await insertLicense({
            key: giftKey, email, status: 'active', tier: 'pro_ai', ai_until: GIFT_UNOPENED, order_id: orderId, provider: 'paddle', activations: 0,
            customer_id: customerId, product_id: GIFT_PRODUCT, variant_id: variantId, amount_cents: amountCents, currency: currencyCode,
            raw_event: { ...evt, gift: g },
          });
          console.info('paddle-webhook: gift key issued', { orderId, toRecipient: !!g.email });
          const mb = await sendGiftEmail({ who: 'buyer', to: email, key: giftKey, name: g.to, lang: g.lang, amount: amountMajor, currency: currencyCode, orderId });
          if (!mb.ok) console.warn('paddle-webhook: gift e-mail to the buyer NOT sent', mb);
          let mr = { ok: false };
          if (g.email) { mr = await sendGiftEmail({ who: 'recipient', to: g.email, key: giftKey, name: g.to, lang: g.lang }); if (!mr.ok) console.warn('paddle-webhook: gift e-mail to the recipient NOT sent', mr); }
          return json({ ok: true, issued: true, gift: true, emailed: !!mb.ok, recipient: !!mr.ok });
        }

        // ── Pro → Pro AI upgrade ──────────────────────────────────────────
        if (tier === 'upgrade') {
          const rawFrom = data?.custom_data?.upgrade_from;
          const fromKey = (typeof rawFrom === 'string') ? rawFrom.trim() : '';
          const orig = (fromKey && fromKey.length >= 6 && fromKey.length <= 200)
            ? await getLicenseByKey(fromKey) : null;
          // Eligible: an active key that is Pro, or Pro AI on a pass (running or ended).
          // AI with no end date (sold before the pass) has nothing to extend.
          const ps = orig ? passState(orig) : null;
          const eligible = !!orig && orig.status === 'active' && !(ps && ps.lifetime);
          if (eligible) {
            const renewed = !!(ps && ps.ai);            // a running pass gets a further year
            const aiUntil = extendedUntil(orig);
            // Record row first (keeps the transaction for refunds; never a working key).
            // Its ai_pieces is the key's AI count at this moment, so an in-app refund of
            // the pass counts only what was composed since (api/_lib/refund.js).
            const aiAtPurchase = await aiCountOf(orig.key);
            await insertLicense({
              key: 'UPGRADE-' + generateLicenseKey().slice(6),
              email,
              status: 'disabled',
              tier: 'pro_ai',
              ai_pieces: aiAtPurchase,
              order_id: orderId,
              provider: 'paddle',
              activations: 0,
              customer_id: customerId,
              product_id: productId,
              variant_id: variantId,
              amount_cents: amountCents,
              currency: currencyCode,
              raw_event: evt,
            });
            await patchLicense(orig.key, { tier: 'pro_ai', ai_until: aiUntil });
            console.info('paddle-webhook: AI Pass set', { orderId, tail: keyTail(orig.key), renewed, until: aiUntil.slice(0, 10) });
            const mail = await sendLicenseEmail({
              to: email, tier: 'pro_ai', amount: amountMajor, currency: currencyCode, orderId,
              subject: renewed ? 'Your Paintiano AI Pass is extended' : 'Your Paintiano AI Pass is on',
              html: buildUpgradeEmailHtml({ fromKey: orig.key, amount: amountMajor, currency: currencyCode, orderId, aiUntil, renewed }),
              text: buildUpgradeEmailText({ fromKey: orig.key, amount: amountMajor, currency: currencyCode, orderId, aiUntil, renewed }),
              category: renewed ? 'ai_pass_renewal' : 'license_upgrade',
            });
            if (!mail.ok) console.warn('paddle-webhook: upgrade email NOT sent', mail);
            return json({ ok: true, upgraded: true, emailed: !!mail.ok });
          }
          // Not a key the pass can go on: the buyer paid about the Pro price, so they get Pro.
          console.warn('paddle-webhook: AI Pass without an eligible key — issuing Pro instead', {
            orderId, hadKey: !!fromKey, found: !!orig, status: orig?.status || null, tier: orig?.tier || null,
          });
          tier = 'pro';
        }

        const licenseKey = generateLicenseKey();
        // Pro AI = Pro for life + the AI Pass: 12 months from now.
        const newAiUntil = (tier === 'pro_ai') ? plusYear(Date.now()).toISOString() : null;

        await insertLicense({
          key: licenseKey,
          email,
          status: 'active',
          tier, // 'pro' | 'pro_ai' — drives entitlements in the app
          ...(newAiUntil ? { ai_until: newAiUntil } : {}),
          order_id: orderId,
          provider: 'paddle',
          activations: 0,
          // Optional enrichment — useful for refunds, support, reporting.
          customer_id: customerId,
          product_id: productId,
          variant_id: variantId,
          amount_cents: amountCents,
          currency: currencyCode,
          raw_event: evt,
        });

        console.info('paddle-webhook: issued license', { orderId, tier, email: email.replace(/(.).+(@.+)/, '$1***$2') });

        // Fire the license email. Even if this fails we still return 200
        // — the license exists in Supabase and can be re-sent manually.
        const mail = await sendLicenseEmail({
          to: email,
          licenseKey,
          tier,
          amount: amountMajor,
          currency: currencyCode,
          orderId,
          aiUntil: newAiUntil,
        });
        if (mail.ok) {
          console.info('paddle-webhook: email sent', { messageId: mail.messageId });
        } else {
          console.warn('paddle-webhook: email NOT sent', mail);
        }

        return json({ ok: true, issued: true, tier, emailed: !!mail.ok });
      }

      case 'adjustment.created': {
        // Paddle sends this for refunds (and credits/chargebacks).
        // We treat any adjustment that affects a Pro transaction as a revoke.
        const action = data?.action; // "refund" | "chargeback" | "credit"
        if (action !== 'refund' && action !== 'chargeback') {
          return json({ ok: true, ignored: 'non_revoking_adjustment' });
        }
        const orderId = data?.transaction_id;
        if (!orderId) return json({ ok: true, ignored: 'no_transaction_id' });

        // Was this transaction a Pro → Pro AI upgrade? Then the original key
        // steps back to 'pro' instead of losing Pro altogether.
        let rec = null;
        try { rec = await getLicenseByOrderId(orderId); } catch (e) { console.warn('paddle-webhook: refund lookup failed', e); }

        await setLicenseStatus(orderId, 'refunded', {
          refunded_at: new Date().toISOString(),
        });

        // A word from us too (Paddle sends its own receipt): what was refunded and what it means in the app.
        // Only for a refund the buyer asked for (not a chargeback), only when we know the buyer; never fails the webhook.
        if (action === 'refund' && rec && rec.key) {
          try {
            const k = String(rec.key || '');
            // the buyer's address is on the full row (the look-up by order carries only key, status and tier)
            const full = await getLicenseByKey(k);
            const toAddr = full?.email || null;
            if (!toAddr) throw new Error('no e-mail on the licence row');
            const kind = k.startsWith('BOOK-') ? 'book' : k.startsWith('UPGRADE-') ? 'pass' : 'licence';
            const done = data?.status === 'approved';
            const line1 = done
              ? 'Your refund has been issued. Paddle, our payment provider, is returning the money — it can take a few days to appear on your statement.'
              : 'We have your refund request. Paddle, our payment provider, is processing it — you will hear from them as soon as the money is on its way.';
            const line2 = kind === 'book'
              ? 'The Book of Golden Music is switched off for this purchase: its book code no longer opens the book in the app.'
              : kind === 'pass'
                ? 'The year of AI from this purchase is taken back. Pro stays yours for life.'
                : 'Your Paintiano licence key is no longer active, so the app is back to the free version on your devices.';
            const line3 = 'If this was a mistake, or you would like to tell us what did not work for you, just reply to this e-mail — it goes straight to a person.';
            const what = kind === 'book' ? 'book' : kind === 'pass' ? 'AI Pass' : 'licence';
            const mail = await sendLicenseEmail({
              to: toAddr, tier: rec.tier, orderId, category: 'refund_notice',
              subject: `Your Paintiano ${what} refund`,
              text: ['Hi,', '', line1, '', line2, '', line3, '', `Order: ${orderId}`, '', 'Paintiano'].join('\n'),
              html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#222;max-width:520px">
<p>Hi,</p><p>${line1}</p><p>${line2}</p><p>${line3}</p><p style="color:#777;font-size:13px">Order: ${orderId}</p><p>Paintiano</p></div>`,
            });
            if (!mail.ok) console.warn('paddle-webhook: refund e-mail NOT sent', mail);
          } catch (e) { console.warn('paddle-webhook: refund e-mail threw', e); }
        }

        if (rec && String(rec.key || '').startsWith('UPGRADE-')) {
          let ev = rec.raw_event;
          if (typeof ev === 'string') { try { ev = JSON.parse(ev); } catch { ev = null; } }
          const from = ev?.data?.custom_data?.upgrade_from;
          if (typeof from === 'string' && from.trim()) {
            // Take that year back. With AI time still left the pass simply ends a year
            // sooner; otherwise (or for an upgrade sold before the pass) the key is Pro again.
            let orig = null;
            try { orig = await getLicenseByKey(from.trim()); } catch (e) { console.warn('paddle-webhook: refund key lookup failed', e); }
            const u = orig && orig.ai_until ? Date.parse(orig.ai_until) : null;
            const back = (u != null && Number.isFinite(u)) ? minusYear(u) : null;
            if (back && back.getTime() > Date.now()) {
              await patchLicense(from.trim(), { ai_until: back.toISOString() });
              console.info('paddle-webhook: AI Pass year refunded — pass shortened', { orderId, tail: keyTail(from), until: back.toISOString().slice(0, 10) });
              return json({ ok: true, revoked: true, shortened: true });
            }
            await patchLicense(from.trim(), { tier: 'pro', ai_until: null });
            console.info('paddle-webhook: AI Pass refunded — key back to pro', { orderId, tail: keyTail(from) });
            return json({ ok: true, revoked: true, downgraded: true });
          }
        }

        console.info('paddle-webhook: license revoked', { orderId, action });
        return json({ ok: true, revoked: true });
      }

      case 'adjustment.updated': {
        // A refund Paddle did not approve: undo what adjustment.created switched off.
        if (data?.action !== 'refund' || data?.status !== 'rejected') {
          return json({ ok: true, ignored: 'adjustment_update' });
        }
        const orderId = data?.transaction_id;
        if (!orderId) return json({ ok: true, ignored: 'no_transaction_id' });
        let rec = null;
        try { rec = await getLicenseByOrderId(orderId); } catch (e) { console.warn('paddle-webhook: rejected-refund lookup failed', e); }
        if (!rec || rec.status !== 'refunded') return json({ ok: true, ignored: 'not_refunded' });

        const isPass = String(rec.key || '').startsWith('UPGRADE-');
        const isBook = String(rec.key || '').startsWith('BOOK-');   // a book's row is never a licence: it goes back to 'disabled', and its code works again
        await setLicenseStatus(orderId, (isPass || isBook) ? 'disabled' : 'active', { refunded_at: null });
        if (isBook) return json({ ok: true, restored: true, book: true });

        let key = rec.key, aiUntil = null;
        if (isPass) {
          let ev = rec.raw_event;
          if (typeof ev === 'string') { try { ev = JSON.parse(ev); } catch { ev = null; } }
          const from = ev?.data?.custom_data?.upgrade_from;
          key = (typeof from === 'string' && from.trim()) ? from.trim() : null;
          if (key) {
            const orig = await getLicenseByKey(key);
            // The year comes back at the end of a pass still running, otherwise from now.
            if (orig && !passState(orig).lifetime) {
              aiUntil = extendedUntil(orig);
              await patchLicense(key, { tier: 'pro_ai', ai_until: aiUntil });
            }
          }
        }
        console.info('paddle-webhook: refund rejected by Paddle — licence restored', { orderId, tail: keyTail(key), pass: isPass });

        let to = null;
        try { const row = key ? await getLicenseByKey(key) : null; to = row?.email || null; } catch (_) {}
        const what = isPass ? 'your AI Pass' : 'your Paintiano licence';
        const line1 = `Paddle, our payment provider, did not approve the refund you asked for, so ${what} is active again.`;
        const line2 = isPass && aiUntil ? `Your AI Pass runs until ${fmtDay(aiUntil)}.` : 'Enter your licence key in the app again (Menu → Paintiano Pro → I already have a key) to switch it back on.';
        const line3 = 'If you think the refund should have gone through, just reply to this e-mail and we will look at it in person.';
        const mail = await sendLicenseEmail({
          to, tier: rec.tier, orderId, category: 'refund_rejected',
          subject: 'Your Paintiano refund was not approved — your licence works again',
          text: [line1, '', line2, '', ...(key && !isPass ? ['Licence key: ' + key, ''] : []), line3, '', 'Paintiano'].join('\n'),
          html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#222;max-width:520px">
<p>${line1}</p><p>${line2}</p>${key && !isPass ? `<p>Licence key: <b style="font-family:monospace">${key}</b></p>` : ''}<p>${line3}</p><p>Paintiano</p></div>`,
        });
        if (!mail.ok) console.warn('paddle-webhook: refund-rejected email NOT sent', mail);
        return json({ ok: true, restored: true, emailed: !!mail.ok });
      }

      case 'transaction.canceled':
        // User abandoned the checkout. Nothing to do — just acknowledge.
        return json({ ok: true, ignored: 'canceled' });

      default:
        // Other events we subscribed to (or that slipped through) — ack & ignore.
        return json({ ok: true, ignored: type });
    }
  } catch (err) {
    console.error('paddle-webhook handler error', err);
    // Returning 500 makes Paddle retry — usually what we want for transient DB errors.
    return json({ ok: false, reason: 'server_error', detail: String(err?.message || err) }, 500);
  }
}
