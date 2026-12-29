// ═════════════════════════════════════════════════════════════════════════════
// §7  PAINTIANO PRO  —  monetization (license keys, paywall, AI trial, watermark)
// ─────────────────────────────────────────────────────────────────────────────
// Concatenated module (no imports/exports — same style as 01-core-head.jsx).
// React hooks (useState/useEffect/useCallback) are already imported at the top
// of the bundle by 01-core-head.jsx, so they're in scope here.
//
// What this module provides to 05-main.jsx:
//   • useProStatus()        → { proStatus, isPro, licenseKey, maskedEmail,
//                               activateLicense, deactivateLicense, openCheckout }
//   • useAiTrial()          → { trialUsed, trialLeft, trialExhausted,
//                               consumeTrial, resetTrial } (free-tier AI counter)
//   • applyWatermark(canvas, isPro)  → stamps "paintiano.app" on free exports
//   • <ProPaywall .../>      → the modal (gold-themed, matches app aesthetic)
//   • <ProBadge t={t}/>      → small gold "PRO" pill for the header
//   • PRO_CFG               → endpoints, checkout URL, price, trial size
//
// Networking goes ONLY through our own /api/validate (same origin). The Supabase
// service-role key never touches the browser. AI cost coverage: free users get
// PRO_CFG.trialMax (5) heavy AI compositions (aiCompose + composeFromImage),
// counted in localStorage; helper calls (morph pool, ping) are never counted.
// ═════════════════════════════════════════════════════════════════════════════

const PRO_CFG = {
  // ── Checkout provider: Paddle Billing (Merchant of Record) ────────────────
  // We migrated from Lemon Squeezy → Paddle in early 2026 after LS declined
  // the store application. Paddle is approved as of the verification email
  // referenced in chat history. The flow is similar to LS: client-side token
  // opens the overlay, our /api/paddle-webhook receives transaction.completed,
  // we generate a license key into Supabase, the existing /api/validate
  // endpoint then verifies activation requests from the app.
  //
  // Set checkoutDisabled=true to force "Coming soon" tile (kill switch).
  // Flipped to FALSE on 4 Jun 2026 after Paddle "you're live" email — they
  // resolved the earlier 400 "Something went wrong" on transaction-checkout.
  // Account is now activated and ready to take payments.
  checkoutDisabled: false,
  // Paddle's client-side token. PUBLIC — safe to ship in the bundle.
  // Used by Paddle.js to open the overlay checkout. Production token.
  paddleClientToken: 'live_3ab34fef52eea1baa3656517dec',
  // Paddle environment: 'production' (live) or 'sandbox' (test).
  paddleEnv: 'production',
  // Price IDs — TWO paid tiers since the 3-tier model (Jun 2026):
  //   Pro    = full deterministic tool, NO AI (lifetime). €9.99.
  //   Pro AI = Pro for life + the AI pass: AI composition for 12 months (30 pieces &
  //            melodies a day, 500 over the 12 months). €19.99. A further year of AI
  //            is the upgrade price (€10); nothing renews by itself.
  // The legacy single price ID below is the original "Paintiano Pro Lifetime"
  // (€9.99). It is REUSED as the Pro tier price for now; the Pro AI price must
  // be created in the Paddle catalog and its ID pasted into paddlePriceIdProAI.
  // NOTE: until the Pro AI price exists in Paddle (step C), paddlePriceIdProAI
  // is null and openCheckout('pro_ai') will fall back to the Pro price.
  paddlePriceIdPro:   'pri_01kt6s053namfk25tvvdw2eaey',
  paddlePriceIdProAI: 'pri_01ktkmf6ghq0kk3vkg2dtnjd7q',
  paddlePriceIdGift:  'pri_01m9na0ezb7985sfd79jmrd3xb',   // the gift (Dec 2026): Pro + 12 months of AI for someone else, 19.99 €
  // Pro → Pro AI upgrade (€10, so Pro €9.99 + upgrade = the Pro AI €19.99).
  // Opened with customData.upgrade_from = the buyer's Pro key; the webhook then
  // turns that same key into Pro AI. Until the ID is set, a Pro user's upgrade
  // falls back to the full Pro AI price.
  paddlePriceIdUpgrade: 'pri_01m5zep41d8kv3m6tcxbbnxsb2',
  // Our own Vercel Edge validation endpoint (same origin as the app).
  // Provider-agnostic — reads licenses table that Paddle webhook writes into.
  validateEndpoint: '/api/validate',
  // localStorage keys
  licenseStoreKey: 'paintiano_license_v1',
  trialStoreKey: 'paintiano_ai_trial_v1',
  // Trust a cached "valid" verdict this long before re-validating online
  revalidateAfterMs: 30 * 24 * 60 * 60 * 1000, // 30 days
  // Free-tier heavy-AI allowance before the paywall. Small + non-renewing:
  // the trial exists to let Free AND Pro users taste AI a few times, then
  // funnels them to Pro AI. Lowered 5→3 with the 3-tier model (Jun 2026).
  trialMax: 3,
  // Display prices (informational; real price + VAT come from Paddle checkout).
  // No early-bird window any more (Oct 2026): these are the prices, plain.
  displayPricePro:   '€9.99',
  displayPriceProAI: '€9.99 + €9.99',   // Pro + the AI Pass (Dec 2026: Pro AI is no longer sold as one)
  // The book on its own (web only; the store apps sell Pro alone). The buyer gets a book code by e-mail (api/_lib/book.js).
  paddlePriceIdBook: 'pri_01m86ytn6fpae4hzgtdc9vyp3n',
  displayPriceBook: '€4.99',
  bookCodeStoreKey: 'paintiano_book_code_v1',
};

// Accent colour used to brand AI features across the paywall (Pro AI tier card,
// PRO AI badge, ✓ checks, price line, CTA). Same hex as the in-app AI accent
// (AI Compose chip, MFI button, mood-AI text) so the paywall reads as a clear
// continuation of those features — gold = Pro tier, purple = Pro AI tier.
const AI_PURPLE = '#dcb4ff';
const AI_PURPLE_DEEP = 'rgba(220,150,255,1)';
const AI_PURPLE_BORDER = 'rgba(220,150,255,.5)';
const AI_PURPLE_GLOW = 'rgba(220,150,255,.25)';
const AI_PURPLE_BG = 'rgba(220,150,255,.06)';

// ─── license storage helpers ────────────────────────────────────────────────
function _proReadCache() {
  try {
    const raw = localStorage.getItem(PRO_CFG.licenseStoreKey);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return (p && typeof p.key === 'string') ? p : null;
  } catch (_) { return null; }
}
function _proWriteCache(key, extra) {
  try {
    localStorage.setItem(PRO_CFG.licenseStoreKey,
      JSON.stringify(Object.assign({ key, validatedAt: Date.now() }, extra || {})));
  } catch (_) {}
}
function _proClearCache() {
  try { localStorage.removeItem(PRO_CFG.licenseStoreKey); } catch (_) {}
}

// The current anonymous PostHog visit id as '&pv=…' (funnel across a page change;
// PostHog runs cookieless, so a new page would otherwise start a new visit).
// ─── the book on its own ─────────────────────────────────────────────────────
const _pfBookApi = ()=> (PF_STORE ? 'https://paintiano.app' : '') + '/api/book';
function pfBookCodeRead(){ try{ const c=String(localStorage.getItem(PRO_CFG.bookCodeStoreKey)||''); return /^BOOK-[A-Z2-9]{8}-[A-Z2-9]{12}$/.test(c) ? c : null; }catch(_){ return null; } }
// is this code good? (the server signs book codes; nothing is stored there)
async function pfBookCodeTry(raw){
  const code=String(raw||'').trim().toUpperCase().replace(/\s+/g,'');
  if(!/^BOOK-[A-Z2-9]{8}-[A-Z2-9]{12}$/.test(code)) return {ok:false, reason:'format'};
  try{ const r=await fetch(_pfBookApi(), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({code, check:true})}); const d=await r.json().catch(()=>null);
    if(d && d.ok){ try{ localStorage.setItem(PRO_CFG.bookCodeStoreKey, code); }catch(_){} return {ok:true, code}; }
    return {ok:false, reason:(d && d.reason) || 'server'}; }catch(_){ return {ok:false, reason:'offline'}; }
}
// the server no longer gives the book: the texts kept on the device go, and (for a book code) the code itself
function pfBookForget(codeToo){ try{ for(const l of ['EN','SK','DE','FR','ES','PT','zh','zhTW','ja']) localStorage.removeItem('paintiano_book_c_'+l); if(codeToo) localStorage.removeItem(PRO_CFG.bookCodeStoreKey); }catch(_){} }
// a quiet look on start: does this device's book code still hold? (false only on the server's clear no)
async function pfBookCodeStill(code){ try{ const r=await fetch(_pfBookApi(), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({code, check:true})}); const d=await r.json().catch(()=>null); if(d && d.ok===false && (d.reason==='no_access' || d.reason==='refunded')){ pfBookForget(true); return false; } }catch(_){} return true; }
// the book's text for the reader: with a licence key (Pro, Pro AI) or a book code; kept on the device after the first time
async function pfBookFetch(lang, key, code){
  const ck='paintiano_book_c_'+lang;
  try{ const r=await fetch(_pfBookApi(), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({lang, ...(key?{key}:{}), ...(code?{code}:{})})}); const d=await r.json().catch(()=>null);
    if(d && d.ok && d.book && d.book.ch){ try{ localStorage.setItem(ck, JSON.stringify(d.book)); }catch(_){} return d.book; }
    if(d && d.ok===false && (d.reason==='no_access' || d.reason==='refunded')){ pfBookForget(!!code); return {denied:true}; } }catch(_){}   // the server said no (a refunded book, a key that no longer holds): nothing is read from the device's copy either
  try{ const c=JSON.parse(localStorage.getItem(ck)||'null'); if(c && c.ch && c.ch.length) return c; }catch(_){}
  return null;
}
// the Paddle window for the book (the web only)
function pfBookBuy(){
  if(PF_STORE || typeof window==='undefined') return;
  const go=(Paddle)=>{ try{ window.posthog && window.posthog.capture('checkout_opened', { tier:'book' }); }catch(_){}
    Paddle.Environment.set(PRO_CFG.paddleEnv); Paddle.Initialize({ token: PRO_CFG.paddleClientToken });
    Paddle.Checkout.open({ items:[{ priceId:PRO_CFG.paddlePriceIdBook, quantity:1 }], settings:{ displayMode:'overlay', theme:'dark', locale:_pfPayLocale(), successUrl:window.location.origin+'/play?book=1'+_pfVisitParam() } }); };
  if(window.Paddle) return go(window.Paddle);
  let s=document.querySelector('script[data-paintiano-paddle]');
  if(!s){ s=document.createElement('script'); s.src='https://cdn.paddle.com/paddle/v2/paddle.js'; s.async=true; s.setAttribute('data-paintiano-paddle','1'); document.head.appendChild(s); }
  s.addEventListener('load', ()=>{ if(window.Paddle) go(window.Paddle); });
  s.addEventListener('error', ()=>{ try{ window.location.href='mailto:hello@paintiano.app?subject=Paintiano book - checkout issue'; }catch(_){} });
}
// the language of the Paddle checkout = the app's language (kept in paintiano_lang), else the phone's; the same two-letter codes as before
function _pfPayLocale() {
  try { const l = localStorage.getItem('paintiano_lang'); if (l) return String(l).slice(0, 2).toLowerCase(); } catch (_) {}
  return (typeof navigator !== 'undefined' && navigator.language) ? navigator.language.slice(0, 2) : 'en';
}
function _pfVisitParam() {
  try {
    const d = window.posthog && window.posthog.get_distinct_id && window.posthog.get_distinct_id();
    return (typeof d === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(d)) ? '&pv=' + d : '';
  } catch (_) { return ''; }
}

// ─── AI fair use (Nov 2026) ─────────────────────────────────────────────────
// /api/compose counts AI on the server: a key with the AI Pass gets 30 pieces & melodies
// a day, everyone else a small allowance per network. Every AI call in the app
// goes through pfAiFetch, which sends the licence key to OUR endpoint only
// (never to a third party) and turns the server's 429 "pf_daily_limit" into
// one recognisable error + a 'pf-ai-limit' window event (the app shows a note
// and does NOT latch "AI is down"). Other endpoints in the same try-loop are
// skipped for a moment so the limit error is the one that surfaces.
const PF_AI_LIMIT = { at: 0, info: null };
function pfAiLimitRecent() { return Date.now() - PF_AI_LIMIT.at < 15000; }
async function pfAiFetch(ep, init) {
  const own = typeof ep === 'string' && ep.charAt(0) === '/';
  if (!own && pfAiLimitRecent()) { const e = new Error('pf_daily_limit'); e._aiLimit = true; throw e; }
  const opt = Object.assign({}, init || {});
  // A body from pfPromptBody carries pf = { kind, args }: our endpoint gets ONLY that (it builds the
  // prompt itself — it composes music and nothing else); a direct call (claude.ai preview) gets the full body.
  if (typeof opt.body === 'string' && opt.body.indexOf('"pf"') >= 0) {
    try { const b = JSON.parse(opt.body); if (b && b.pf) { const pf = b.pf; delete b.pf; opt.body = JSON.stringify(own ? { kind: pf.kind, args: pf.args } : b); } } catch (_) {}
  }
  if (own) {
    const h = Object.assign({}, opt.headers || {});
    try { const c = _proReadCache(); if (c && c.key) h['X-Paintiano-Key'] = c.key; } catch (_) {}
    opt.headers = h;
  }
  const r = await fetch(ep, opt);
  if (own && r.status === 429) {
    let d = null; try { d = await r.clone().json(); } catch (_) {}
    if (d && d.error && (d.error.type === 'pf_daily_limit' || d.error.type === 'pf_year_limit')) {
      PF_AI_LIMIT.at = Date.now(); PF_AI_LIMIT.info = d.pf || null;
      try { window.dispatchEvent(new CustomEvent('pf-ai-limit', { detail: d.pf || {} })); } catch (_) {}
      const e = new Error('pf_daily_limit'); e._aiLimit = true; throw e;
    }
  }
  return r;
}

// ─── refund fair use (Nov 2026) ──────────────────────────────────────────────
// A full refund is given while the key has made few watermark-free exports, so the
// app tells our server "one more" per Web / Print export made with a licence — the
// key and a number, never the picture. Offline it waits in a small local queue.
const PF_EXP_Q = 'paintiano_exp_q';
let _pfExpBusy = false;
async function pfExportFlush() {
  if (_pfExpBusy) return;
  let q = 0, key = null;
  try { q = parseInt(localStorage.getItem(PF_EXP_Q) || '0', 10) || 0; const c = _proReadCache(); key = c && c.key; } catch (_) {}
  if (!q || !key) return;
  _pfExpBusy = true;
  try {
    const n = Math.min(q, 50);
    const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, n }) });
    if (r.ok) { try { const now = parseInt(localStorage.getItem(PF_EXP_Q) || '0', 10) || 0; localStorage.setItem(PF_EXP_Q, String(Math.max(0, now - n))); } catch (_) {} }
  } catch (_) {} finally { _pfExpBusy = false; }
}
function pfExportHit() {
  try { const c = _proReadCache(); if (!c || !c.key) return; localStorage.setItem(PF_EXP_Q, String((parseInt(localStorage.getItem(PF_EXP_Q) || '0', 10) || 0) + 1)); } catch (_) { return; }
  pfExportFlush();
}
try { if (typeof window !== 'undefined') { window.addEventListener('online', () => { pfExportFlush(); }); setTimeout(pfExportFlush, 9000); } } catch (_) {}

// ─── local prices (Nov 2026) ─────────────────────────────────────────────────
// Paddle can carry a price per country (Catalog › price › Country specific
// prices). The app's texts say the base price (€9.99 / €19.99 / €10); when the
// paywall opens, Paddle is asked once what THIS visitor will pay (it places the
// visitor by network, as its checkout does) and the price in every paywall text
// is swapped for it — so the label and the checkout never disagree. No answer
// (offline, blocked) → the base prices stay.
const PF_PX = { map: null, busy: null };

// ─── the iOS app: purchases go through Apple (In-App Purchase) ────────────────
// Inside the iOS app (window.__PF_NATIVE === 'ios', set by the app's own start page) nothing is sold
// through Paddle. Two Apple products exist: Pro (bought once) and the AI pass (12 months, bought again
// for each further year); "Pro AI" is the two bought one after the other. Apple's transaction ids go to
// /api/apple, which checks them at Apple and answers with the licence key — from there on the app works
// with the key exactly as on the web. A key bought on the web can still be entered.
const PF_IOS = (typeof window !== 'undefined' && window.__PF_NATIVE === 'ios');
// The Android app (window.__PF_NATIVE === 'android') does the same through Google Play: the same two products,
// both bought once (the pass is used up after each purchase, so a further year can be bought). Google's purchase
// tokens go to /api/google, which checks them at Google, answers with the licence key and confirms the purchase.
const PF_AND = (typeof window !== 'undefined' && window.__PF_NATIVE === 'android');
const PF_STORE = PF_IOS || PF_AND;   // inside a store app: no Paddle, the store's own prices and purchase window
const PF_IAP = { pro: 'app.paintiano.pro', pass: 'app.paintiano.aipass12m', gift: 'app.paintiano.gift' };   // the pass is a non-renewing subscription; the gift is a consumable (Dec 2026)
function _pfNP() { try { const C = window.Capacitor; return (C && C.Plugins && C.Plugins.NativePurchases) || null; } catch (_) { return null; } }
// items: [{ id, pid }] — id = Apple's transaction id / Google's purchase token, pid = the product
async function _pfIosReport(items, key, gift) {
  try {
    const body = PF_AND ? { purchases: items.map((x) => ({ productId: x.pid, token: x.id })), key: key || '' } : { transactions: items.map((x) => x.id), key: key || '' };
    if (gift) body.gift = gift;
    const r = await fetch(PF_AND ? '/api/google' : '/api/apple', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    return (j && typeof j === 'object') ? j : { ok: false, reason: 'server_error' };
  } catch (_) { return { ok: false, reason: 'network' }; }
}
// The prices as the App Store shows them to this buyer (Apple requires its own prices on screen).
function _pfIosPrices() {
  const NP = _pfNP(); if (!NP) return Promise.reject(new Error('no store'));
  return NP.getProducts({ productIdentifiers: [PF_IAP.pro, PF_IAP.pass, PF_IAP.gift], productType: 'inapp' }).then((r) => {
    const by = {}; ((r && r.products) || []).forEach((p) => { if (p) by[p.identifier || p.productIdentifier] = p; });
    const a = by[PF_IAP.pro], b = by[PF_IAP.pass], m = {};
    if (by[PF_IAP.gift] && by[PF_IAP.gift].priceString) m.gift = by[PF_IAP.gift].priceString;
    if (a && a.priceString) m.pro = a.priceString;
    if (b && b.priceString) m.up = b.priceString;
    if (a && b && typeof a.price === 'number' && typeof b.price === 'number' && a.currencyCode && a.currencyCode === b.currencyCode) {
      // the sum written the way Apple wrote the single price ("$8.99" → "$17.98", "9,99 €" → "19,98 €")
      try {
        const mm = String(a.priceString || '').match(/\d[\d\s.,\u00a0\u202f]*\d|\d/);
        if (mm) { const sep = (mm[0].match(/[.,](?=\d{1,2}$)/) || [''])[0]; const sum = a.price + b.price;
          m.pro_ai = a.priceString.replace(mm[0], sep ? sum.toFixed(2).replace('.', sep) : String(Math.round(sum))); }
        else m.pro_ai = new Intl.NumberFormat(undefined, { style: 'currency', currency: a.currencyCode }).format(a.price + b.price);
      } catch (_) {}
    }
    if (!m.pro && !m.up) throw new Error('no prices');
    return m;
  });
}
// Google Play only: what the server gave is confirmed on the device too (the server has done it already;
// this is the second hand on the same rope) — Pro is acknowledged, the pass is used up so it can be bought again.
async function _pfAndSettle(items, r) {
  const NP = _pfNP(); if (!PF_AND || !NP || !(r && r.ok && Array.isArray(r.granted))) return;
  for (const x of items) {
    if (!r.granted.some((g) => g && g.id === String(x.id).slice(-8))) continue;
    try { if (x.pid === PF_IAP.pass) await NP.consumePurchase({ purchaseToken: x.id }); else await NP.acknowledgePurchase({ purchaseToken: x.id }); } catch (_) {}
  }
}
// ── The gift (Dec 2026): Pro + 12 months of AI for someone else, bought in the store app (a consumable).
// The server answers with a NEW key for the recipient (gifts: [{ key, to, mailed }]); the app's own key never changes.
// A purchase that could not be reported yet is kept here and reported again on the next try (a consumable is not restored by the store).
const PF_GIFT_PENDING = 'pf_gift_pending_v1';
function _pfGiftPending() { try { const a = JSON.parse(localStorage.getItem(PF_GIFT_PENDING) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } }
function _pfGiftKeep(a) { try { if (a.length) localStorage.setItem(PF_GIFT_PENDING, JSON.stringify(a.slice(-5))); else localStorage.removeItem(PF_GIFT_PENDING); } catch (_) {} }
async function _pfGiftReport(items, key, gift) {
  const r = await _pfIosReport(items.map((x) => ({ id: x.id, pid: x.pid })), key, gift);
  if (r && r.ok && Array.isArray(r.gifts) && r.gifts.length) {
    _pfGiftKeep(_pfGiftPending().filter((p) => !items.some((x) => x.id === p.id)));
    const NP = _pfNP();
    if (PF_AND && NP) for (const x of items) { try { await NP.consumePurchase({ purchaseToken: x.id }); } catch (_) {} }
    return { ok: true, gifts: r.gifts };
  }
  return { ok: false, reason: (r && r.reason) || 'not_granted', detail: r && r.detail };
}
// gift = { to, email, lang } → { ok:true, gifts } | { ok:false, cancelled:true } | { ok:false, reason }
async function pfGiftBuy(gift, key) {
  const NP = _pfNP(); if (!NP) return { ok: false, reason: 'no_store' };
  let t;
  try { t = await NP.purchaseProduct(PF_AND ? { productIdentifier: PF_IAP.gift, productType: 'inapp', quantity: 1, autoAcknowledgePurchases: false } : { productIdentifier: PF_IAP.gift, productType: 'inapp', quantity: 1 }); }
  catch (e) { const m = String((e && (e.message || e.errorMessage)) || e || ''), c = String((e && e.code) || '');
    return (/cancel/i.test(m) || /cancel/i.test(c)) ? { ok: false, cancelled: true } : { ok: false, reason: (c && !/^\d*$/.test(c) ? c : m) || 'failed' }; }
  if (PF_AND && t && String(t.purchaseState) !== '1') return { ok: false, reason: 'pending' };
  if (!(t && t.transactionId)) return { ok: false, reason: 'failed' };
  const it = { id: String(t.transactionId), pid: PF_IAP.gift, gift };
  _pfGiftKeep(_pfGiftPending().filter((p) => p.id !== it.id).concat([it]));
  return _pfGiftReport([it], key, gift);
}
// A gift bought earlier whose key never arrived (no connection at that moment): ask again.
async function pfGiftRetry(key) {
  const p = _pfGiftPending(); if (!p.length || !PF_STORE) return null;
  const r = await _pfGiftReport(p, key, p[p.length - 1].gift || null);
  return r.ok ? r : null;
}
// The purchases the store account holds: [{ id, pid }] (Google Play: only paid ones — a pending payment is not a purchase yet).
async function _pfStoreOwned() {
  const NP = _pfNP(); if (!NP) return [];
  let list = [];
  try { const r = await NP.getPurchases(PF_AND ? { productType: 'inapp' } : {}); list = (r && r.purchases) || []; } catch (_) {}
  const seen = {};
  return list.filter((t) => t && t.transactionId && (t.productIdentifier === PF_IAP.pro || t.productIdentifier === PF_IAP.pass) && (!PF_AND || String(t.purchaseState) === '1'))
    .map((t) => ({ id: String(t.transactionId), pid: t.productIdentifier })).filter((t) => (seen[t.id] ? false : (seen[t.id] = true)));
}
// Buy. tier 'pro' | 'pro_ai' (Pro, then the pass) | 'upgrade' (the pass on the key in use).
// → { ok:true, key } | { ok:false, cancelled:true } | { ok:false, reason }
async function pfIosBuy(tier, key) {
  const NP = _pfNP(); if (!NP) return { ok: false, reason: 'no_store' };
  const ids = []; let cancelled = false, failed = null, owned = false;
  const one = async (pid) => {
    try {
      const t = await NP.purchaseProduct(PF_AND ? { productIdentifier: pid, productType: 'inapp', quantity: 1, autoAcknowledgePurchases: false } : { productIdentifier: pid, productType: 'inapp', quantity: 1 });
      if (PF_AND && t && String(t.purchaseState) !== '1') { failed = 'pending'; return false; }   // a payment still on its way (cash, a slow card): "Restore purchases" picks it up once paid
      if (t && t.transactionId) ids.push({ id: String(t.transactionId), pid });
      return true;
    }
    catch (e) { const m = String((e && (e.message || e.errorMessage)) || e || ''), c = String((e && e.code) || '');
      if (/cancel/i.test(m) || /cancel/i.test(c)) cancelled = true; else if (/ALREADY_OWNED/i.test(c + ' ' + m)) owned = true; else failed = (c && !/^\d*$/.test(c) ? c : m) || 'failed';
      return false; }
  };
  let go = true;
  if (tier === 'pro' || tier === 'pro_ai') go = await one(PF_IAP.pro);
  if (go && (tier === 'pro_ai' || tier === 'upgrade')) await one(PF_IAP.pass);
  // Google Play says the product is held already (bought before, on another device, or not confirmed yet): what the account holds is reported instead
  if (PF_AND && owned) { for (const o of await _pfStoreOwned()) if (!ids.some((x) => x.id === o.id)) ids.push(o); }
  if (!ids.length) return cancelled ? { ok: false, cancelled: true } : { ok: false, reason: failed || 'failed' };
  const r = await _pfIosReport(ids, key);
  await _pfAndSettle(ids, r);
  if (r && r.ok && r.key) return { ok: true, key: r.key };
  return { ok: false, reason: (r && r.reason) || 'not_granted', detail: r && r.detail };
}
// "Restore purchases": everything this Apple ID / Google account has bought → the licence key.
async function pfIosRestore(key) {
  const NP = _pfNP(); if (!NP) return { ok: false, reason: 'no_store' };
  try { await NP.restorePurchases(); } catch (_) {}
  const ids = await _pfStoreOwned();
  if (!ids.length) return { ok: false, reason: 'none' };
  const r = await _pfIosReport(ids, key);
  await _pfAndSettle(ids, r);
  if (r && r.ok && r.key) return { ok: true, key: r.key };
  return { ok: false, reason: (r && r.ok) ? 'none' : ((r && r.reason) || 'server_error'), detail: r && r.detail };
}
// A short code after a failed-purchase message, e.g. " (server_error · apple_401)".
function _pfIosWhy(r) { const a = r && r.reason ? String(r.reason).slice(0, 60) : '', b = r && r.detail ? String(r.detail).slice(0, 40) : ''; return a ? ' (' + a + (b ? ' \u00b7 ' + b : '') + ')' : ''; }
// The Apple purchases this Apple ID holds: [{ product:'pro'|'pass', id }].
async function pfIosPurchases() {
  const NP = _pfNP(); if (!NP || PF_AND) return [];
  try { const r = await NP.getPurchases({}); const seen = {};
    return ((r && r.purchases) || []).filter((t) => t && t.transactionId && (t.productIdentifier === PF_IAP.pro || t.productIdentifier === PF_IAP.pass))
      .map((t) => ({ product: t.productIdentifier === PF_IAP.pro ? 'pro' : 'pass', id: String(t.transactionId) }))
      .filter((t) => (seen[t.id] ? false : (seen[t.id] = true)));
  } catch (_) { return []; }
}
// Apple's own refund request sheet for one purchase (Apple decides; our server hears of a refund from Apple).
// → { ok:true } (sent) | { ok:false, cancelled:true } | { ok:false, reason }
async function pfIosRefund(transactionId, product) {
  try {
    const C = window.Capacitor; const P = C && C.Plugins && C.Plugins.PfRefund;
    if (!P || typeof P.request !== 'function') return { ok: false, reason: 'no_plugin' };
    const o = { transactionId: String(transactionId), productId: product === 'pass' ? PF_IAP.pass : PF_IAP.pro };
    // No time limit here: Apple's sheet stays open as long as the person needs to pick a reason.
    const r = await P.request(o);
    if (r && r.status === 'requested') return { ok: true };
    if (r && r.status === 'cancelled') return { ok: false, cancelled: true };
    return { ok: false, reason: (r && r.status) || 'unknown' };
  } catch (e) { return { ok: false, reason: String((e && e.message) || e || 'failed').slice(0, 80) }; }
}
function _pfPxTidy(v) { return typeof v === 'string' ? v.replace(/[.,]00(?=\D*$)/, '').trim() : null; }
function pfPxLoad() {
  if (PF_PX.map) return Promise.resolve(PF_PX.map);
  if (PF_PX.busy) return PF_PX.busy;
  if (PF_STORE) {   // in the iOS / Android app the prices are the store's
    PF_PX.busy = _pfIosPrices().then((m) => { PF_PX.map = m; return m; });
    PF_PX.busy.catch(() => { PF_PX.busy = null; });
    return PF_PX.busy;
  }
  PF_PX.busy = new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('no window'));
    const go = () => {
      try {
        const P = window.Paddle; if (!P || !P.PricePreview) return reject(new Error('no paddle'));
        P.Environment.set(PRO_CFG.paddleEnv); P.Initialize({ token: PRO_CFG.paddleClientToken });
        const ids = { pro: PRO_CFG.paddlePriceIdPro, pro_ai: PRO_CFG.paddlePriceIdProAI, up: PRO_CFG.paddlePriceIdUpgrade, book: PRO_CFG.paddlePriceIdBook, gift: PRO_CFG.paddlePriceIdGift };
        const items = Object.keys(ids).filter(k => ids[k]).map(k => ({ priceId: ids[k], quantity: 1 }));
        P.PricePreview({ items }).then(r => {
          const m = {};
          ((r && r.data && r.data.details && r.data.details.lineItems) || []).forEach(li => {
            const id = li && li.price && li.price.id; const k = Object.keys(ids).find(x => ids[x] === id);
            const v = li && li.formattedTotals && _pfPxTidy(li.formattedTotals.total || li.formattedTotals.subtotal);
            if (k && v) m[k] = v;
          });
          if (!m.pro && !m.pro_ai) return reject(new Error('no prices'));
          PF_PX.map = m; resolve(m);
        }).catch(reject);
      } catch (e) { reject(e); }
    };
    if (window.Paddle) return go();
    let sc = document.querySelector('script[data-paintiano-paddle]');
    if (!sc) { sc = document.createElement('script'); sc.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'; sc.async = true; sc.setAttribute('data-paintiano-paddle', '1'); document.head.appendChild(sc); }
    sc.addEventListener('load', go); sc.addEventListener('error', () => reject(new Error('paddle script load failed')));
  });
  PF_PX.busy.catch(() => { PF_PX.busy = null; });
  return PF_PX.busy;
}
// A text with the base price in it → the same text with the visitor's price.
function pfPx(s) {
  const m = PF_PX.map; if (!m || typeof s !== 'string' || s.indexOf('€') < 0) return s;
  let o = s;
  if (m.pro_ai) o = o.replace(/€\s?19[.,]99|19[.,]99\s?€/g, () => m.pro_ai);
  if (m.pro)    o = o.replace(/€\s?0(?![\d.,])/g, () => m.pro.replace(/\d[\d.,\s]*\d|\d/, '0'));   // Free: zero in the same currency
  if (m.pro)    o = o.replace(/€\s?9[.,]99|9[.,]99\s?€/g, () => m.pro);
  if (m.up)     o = o.replace(/€\s?10(?![\d.,])/g, () => m.up).replace(/(^|[^\d.,])10\s?€/g, (x, pre) => pre + m.up);   // (no lookbehind: old Safari cannot parse it)
  return o;
}

// ─── server validation (through our own endpoint) ────────────────────────────
async function _proValidate(key, check = false) {
  const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const tm = ac ? setTimeout(() => { try { ac.abort(); } catch (_) {} }, 15000) : null;
  try {
    const r = await fetch(PRO_CFG.validateEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(check ? { key, check: true } : { key }),
      signal: ac ? ac.signal : undefined,
    });
    // A backend outage (5xx / 429) is not a verdict on the key — treat it like
    // being offline so a cached paid tier is kept, never demoted.
    if (!r.ok) return { valid: false, reason: 'http_' + r.status, offline: (r.status >= 500 || r.status === 429) };
    return await r.json();
  } catch (_) {
    return { valid: false, reason: 'network', offline: true };
  } finally {
    if (tm) clearTimeout(tm);
  }
}

// A day in the app's language (the AI pass: "until 10 November 2027").
const PF_DATE_LOC = { EN:'en-GB', DE:'de-DE', FR:'fr-FR', ES:'es-ES', SK:'sk-SK', PT:'pt-PT', zh:'zh-CN', zhTW:'zh-TW', ja:'ja-JP' };
// Money as the buyer paid it (Paddle amounts are in the currency's smallest unit).
const PF_ZERO_DEC = { JPY:1, KRW:1, VND:1, CLP:1, ISK:1, UGX:1, PYG:1, XAF:1, XOF:1 };
function pfMoney(minor, cur, lang) {
  if (minor == null || !cur) return '';
  const v = PF_ZERO_DEC[cur] ? Number(minor) : Number(minor) / 100;
  if (!Number.isFinite(v)) return '';
  try { return new Intl.NumberFormat(PF_DATE_LOC[lang] || 'en-GB', { style: 'currency', currency: cur, minimumFractionDigits: Number.isInteger(v) ? 0 : 2 }).format(v); }
  catch (_) { return v + ' ' + cur; }
}
// The in-app refund (api/refund.js): a preview, and — with confirm — the request itself.
async function pfRefundCall(key, confirm) {
  try {
    const r = await fetch('/api/refund', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(confirm ? { key, confirm: true } : { key }) });
    const j = await r.json().catch(() => null);
    return j && typeof j === 'object' ? j : { ok: false, reason: 'server_error' };
  } catch (_) { return { ok: false, reason: 'network' }; }
}
function pfFmtDay(ms, lang) {
  try { return new Date(ms).toLocaleDateString(PF_DATE_LOC[lang] || 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  catch (_) { try { return new Date(ms).toISOString().slice(0, 10); } catch (__) { return ''; } }
}

// ─── Pro status hook ──────────────────────────────────────────────────────────
function useProStatus() {
  // proStatus: 'loading' | 'free' | 'pro' | 'pro_ai'
  //   'pro'    = paid, full tool, NO AI beyond the trial (AI runs on trial like free)
  //   'pro_ai' = paid, full tool + AI (server fair use: 30 pieces & melodies a day)
  // isPro stays true for BOTH paid tiers (watermark/DPI300 gating unchanged);
  // isProAI is the new flag that unlocks AI beyond the trial.
  const [proStatus, setProStatus] = useState('loading');
  const [licenseKey, setLicenseKey] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState(null);
  // true once a just-paid upgrade (/play?upgraded=1) is confirmed as Pro AI.
  const [justUpgraded, setJustUpgraded] = useState(false);

  // Map a validated tier string to a proStatus value. Defaults to 'pro' for
  // any unknown/missing tier so a valid-but-untagged key still unlocks the
  // paid tool (safe: AI stays gated behind pro_ai).
  const _tierToStatus = (tier) => (tier === 'pro_ai' ? 'pro_ai' : 'pro');
  // THE AI PASS (Nov 2026): Pro is for life, AI runs for 12 months from each purchase.
  //   aiUntil   ms | null — when this key's AI ends (null: no pass, or AI with no end date)
  //   aiExpired a pass that has ended: the key is plain Pro until another year is added
  // The server decides (validate: ai_until, ai_expired); the device's own clock also
  // ends a pass, so it does not outlive its date while offline.
  const [aiUntil, setAiUntil] = useState(null);
  const [aiExpired, setAiExpired] = useState(false);
  // In-app refund: when its 14-day window closes (ms | null). From validate (refund_until).
  const [refundUntil, setRefundUntil] = useState(null);
  const _refOf = (r) => { const u = r && r.refund_until ? Date.parse(r.refund_until) : NaN; return Number.isFinite(u) ? u : null; };
  const _passOf = (r) => { const u = r && r.ai_until ? Date.parse(r.ai_until) : NaN; return Number.isFinite(u) ? u : null; };
  const _apply = (tier, until, expired, refund) => {
    let st = _tierToStatus(tier), ex = !!expired;
    if (st === 'pro_ai' && until && Date.now() > until) { st = 'pro'; ex = true; }
    setProStatus(st); setAiUntil(until || null); setAiExpired(ex); setRefundUntil(refund || null);
    return st;
  };
  const _cacheOf = (res) => ({ email: res.email, tier: res.tier, aiUntil: _passOf(res), aiExpired: !!res.ai_expired, refundUntil: _refOf(res) });

  useEffect(() => {
    // Back from the upgrade checkout? Strip the flag so a reload doesn't repeat it.
    let upgraded = false;
    try {
      const u = new URLSearchParams(window.location.search);
      upgraded = u.get('upgraded') === '1';
      if (upgraded) {
        u.delete('upgraded'); const qs = u.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
        try { window.posthog && window.posthog.capture('upgrade_return'); } catch (_) {}
      }
    } catch (_) {}
    const cached = _proReadCache();
    if (!cached) { setProStatus('free'); return; }
    let alive = true;
    const stale = Date.now() - (cached.validatedAt || 0) > PRO_CFG.revalidateAfterMs;
    // A paid year has landed when the key has AI and its end date moved on (a first pass has no earlier date).
    const _upOk = (res) => res.tier === 'pro_ai' && !(cached.aiUntil && _passOf(res) && _passOf(res) <= cached.aiUntil);
    if (!stale) {
      _apply(cached.tier, cached.aiUntil || null, cached.aiExpired, cached.refundUntil || null); setLicenseKey(cached.key); setMaskedEmail(cached.email || null);
      // Every paid key is re-checked quietly on each start (the cache only
      // decides what shows first), so a tier change on the server reaches every
      // device: an upgrade to Pro AI, a refunded upgrade back to Pro, or a
      // refunded licence. Offline or a server hiccup keeps the cached tier.
      // Right after paying for an upgrade the webhook can lag, so retry ~20 s.
      (async () => {
        const tries = upgraded ? 8 : 1;
        for (let i = 0; i < tries && alive; i++) {
          if (i) await new Promise((r) => setTimeout(r, 2500));
          const res = await _proValidate(cached.key, true);
          if (!alive) return;
          if (res.valid) {
            _proWriteCache(cached.key, _cacheOf(res));
            _apply(res.tier, _passOf(res), res.ai_expired, _refOf(res)); setMaskedEmail(res.email || null);
            if (_upOk(res) || !upgraded) {
              if (upgraded) { setJustUpgraded(true); try { window.posthog && window.posthog.capture('upgrade_confirmed'); } catch (_) {} }
              return;
            }
          } else if (!res.offline && (res.reason === 'refunded' || res.reason === 'disabled' || res.reason === 'not_found')) {
            _proClearCache(); setProStatus('free'); setLicenseKey(null); setMaskedEmail(null); setAiUntil(null); setAiExpired(false); setRefundUntil(null);
            return;
          } else if (res.offline) {
            return;
          }
        }
      })();
      return () => { alive = false; };
    }
    _proValidate(cached.key, true).then((res) => {
      if (!alive) return;
      if (res.valid) {
        _proWriteCache(cached.key, _cacheOf(res));
        _apply(res.tier, _passOf(res), res.ai_expired, _refOf(res)); setLicenseKey(cached.key); setMaskedEmail(res.email || null);
        if (upgraded && _upOk(res)) setJustUpgraded(true);
      } else if (res.offline) {
        // Network down during re-check → trust the cache (stay paid) until online.
        _apply(cached.tier, cached.aiUntil || null, cached.aiExpired, cached.refundUntil || null); setLicenseKey(cached.key); setMaskedEmail(cached.email || null);
      } else {
        // Authoritative revoke (refunded/disabled/not_found)
        _proClearCache(); setProStatus('free'); setLicenseKey(null); setMaskedEmail(null); setAiUntil(null); setAiExpired(false); setRefundUntil(null);
      }
    });
    return () => { alive = false; };
  }, []);

  const activateLicense = useCallback(async (raw) => {
    const key = (raw || '').trim();
    if (!key) return { ok: false, reason: 'empty' };
    const res = await _proValidate(key);
    if (res.valid) {
      _proWriteCache(key, _cacheOf(res));
      const st = _apply(res.tier, _passOf(res), res.ai_expired, _refOf(res)); setLicenseKey(key); setMaskedEmail(res.email || null);
      return { ok: true, tier: st };
    }
    return { ok: false, reason: res.reason || 'unknown' };
  }, []);

  // Ask the server again about the key in use (after an in-app refund: the licence is
  // switched off by Paddle's webhook a moment later, so this is tried a few times).
  const recheckLicense = useCallback(async (tries = 1) => {
    const cached = _proReadCache();
    if (!cached) return;
    for (let i = 0; i < tries; i++) {
      if (i) await new Promise((r) => setTimeout(r, 3000));
      const res = await _proValidate(cached.key, true);
      if (res.valid) {
        _proWriteCache(cached.key, _cacheOf(res));
        _apply(res.tier, _passOf(res), res.ai_expired, _refOf(res)); setMaskedEmail(res.email || null);
        if (!_refOf(res)) return;                    // the window is gone → the refund has landed (a pass)
      } else if (!res.offline && (res.reason === 'refunded' || res.reason === 'disabled' || res.reason === 'not_found')) {
        _proClearCache(); setProStatus('free'); setLicenseKey(null); setMaskedEmail(null); setAiUntil(null); setAiExpired(false); setRefundUntil(null);
        return;
      } else if (res.offline) return;
    }
  }, []);

  const deactivateLicense = useCallback(() => {
    _proClearCache(); setProStatus('free'); setLicenseKey(null); setMaskedEmail(null); setAiUntil(null); setAiExpired(false); setRefundUntil(null);
  }, []);

  // ── Paddle checkout ────────────────────────────────────────────────────────
  // Lazy-loads Paddle.js once, initializes it with our public client-side
  // token, then opens the Paddle overlay for the configured price ID. The
  // overlay handles the entire payment UX (card, PayPal, local methods,
  // tax/VAT, billing address). On success Paddle sends transaction.completed
  // to our /api/paddle-webhook, which provisions the license. The buyer
  // receives an email from Paddle with their license key.
  const loadPaddleScript = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') return reject(new Error('no window'));
      if (window.Paddle) return resolve(window.Paddle);
      const existing = document.querySelector('script[data-paintiano-paddle]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Paddle));
        existing.addEventListener('error', () => reject(new Error('paddle script load failed')));
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      s.async = true;
      s.setAttribute('data-paintiano-paddle', '1');
      s.onload = () => resolve(window.Paddle);
      s.onerror = () => reject(new Error('paddle script load failed'));
      document.head.appendChild(s);
    });
  }, []);

  const openCheckout = useCallback(async (tier = 'pro', gift = null) => {
    if (PF_STORE) {   // the iOS / Android app: the store's purchase window; the answer is the licence key
      try { window.posthog && window.posthog.capture('checkout_opened', { tier, store: PF_AND ? 'google' : 'apple' }); } catch (_) {}
      if (tier === 'gift') return pfGiftBuy(gift, licenseKey);   // a key for someone else: this app's own key stays as it is
      const r = await pfIosBuy(tier, licenseKey);
      if (r.ok && r.key) { const a = await activateLicense(r.key); return { ok: !!a.ok, reason: a.ok ? null : 'key' }; }
      return r;
    }
    try {
      try { window.posthog && window.posthog.capture('checkout_opened', { tier }); } catch (_) {}
      const Paddle = await loadPaddleScript();
      if (!Paddle) throw new Error('Paddle not available');
      // Pick the price for the requested tier. Pro AI falls back to the Pro
      // price until its Paddle price ID exists (step C) — so the button never
      // dead-ends; worst case it sells Pro instead of Pro AI.
      // 'upgrade' = a key holder buying AI for 12 months at the upgrade price (a first
      // pass on a Pro key, or a further year on a pass). It needs both the upgrade
      // price and the key; otherwise it is a plain Pro AI sale.
      const isUpgrade = tier === 'upgrade' && !!PRO_CFG.paddlePriceIdUpgrade && !!licenseKey;
      const wantsAI = tier === 'pro_ai' || tier === 'upgrade';
      const isGift = tier === 'gift';   // Pro + AI for someone else: the webhook makes a gift key and e-mails the card (api/_lib/gift.js)
      const priceId = isGift ? (PRO_CFG.paddlePriceIdGift || PRO_CFG.paddlePriceIdProAI) : isUpgrade
        ? PRO_CFG.paddlePriceIdUpgrade
        : (wantsAI && PRO_CFG.paddlePriceIdProAI)
          ? PRO_CFG.paddlePriceIdProAI
          : PRO_CFG.paddlePriceIdPro;
      // Initialize is idempotent — calling twice is safe.
      Paddle.Environment.set(PRO_CFG.paddleEnv); // 'production' or 'sandbox'
      Paddle.Initialize({ token: PRO_CFG.paddleClientToken });
      Paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        ...(isUpgrade ? { customData: { upgrade_from: licenseKey } } : isGift ? { customData: { gift: gift || {} } } : {}),
        settings: {
          displayMode: 'overlay',
          theme: 'dark',
          locale: _pfPayLocale(),   // the checkout speaks the app's language, not the phone's
          // ?pv= keeps the same anonymous visit across the return page (funnel; nothing stored)
          successUrl: typeof window !== 'undefined'
            ? window.location.origin + (isUpgrade ? '/play?upgraded=1' : isGift ? '/play?gifted=1' : '/?paid=1') + _pfVisitParam()
            : undefined,
        },
      });
    } catch (err) {
      console.error('Paddle checkout failed', err);
      // Soft fallback: open a mailto so users can still reach us if checkout breaks.
      try {
        if (typeof window !== 'undefined') {
          window.location.href = 'mailto:hello@paintiano.app?subject=Paintiano Pro - checkout issue';
        }
      } catch (_) {}
    }
  }, [loadPaddleScript, licenseKey, activateLicense]);

  const clearJustUpgraded = useCallback(() => setJustUpgraded(false), []);

  return { proStatus,
           isPro: proStatus === 'pro' || proStatus === 'pro_ai',
           isProAI: proStatus === 'pro_ai',
           licenseKey, maskedEmail, justUpgraded, clearJustUpgraded,
           aiUntil, aiExpired, refundUntil, recheckLicense,
           activateLicense, deactivateLicense, openCheckout };
}

// ─── AI trial counter hook (free tier: PRO_CFG.trialMax heavy AI calls) ────────
// trialUsed is a FLOAT — full AI calls (composeFromImage, aiCompose) consume
// 1.0, while lighter calls (atmosphere detect) consume 0.5. trialLeft is
// rounded UP for user-facing display via Math.ceil at the callsite.
// ─── AI trial hook — PER-MODE credits (no shared pool) ───────────────────────
// Each heavy AI mode gets its own single free try: 'mood', 'mfi', 'compose'.
// 'atmomelody' is ONE shared credit for the atmo + melody pair together
// (2×atmo, 2×melody, or 1+1 all exhaust the same single credit). We persist a
// small map of how many times each key was used.
const AI_TRIAL_LIMITS = { mood:1, mfi:1, compose:1, atmomelody:1 };
function useAiTrial() {
  const [used, setUsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem(PRO_CFG.trialStoreKey) || '{}') || {}; }
    catch (_) { return {}; }
  });
  // Consume one unit of a specific mode's credit. amount kept for atmo/melody
  // (0.5 each → two uses exhaust the shared 1.0).
  const consumeTrial = useCallback((key, amount = 1) => {
    setUsed((m) => {
      const next = { ...m, [key]: (m[key] || 0) + amount };
      try { localStorage.setItem(PRO_CFG.trialStoreKey, JSON.stringify(next)); } catch (_) {}
      return next;
    });
  }, []);
  const resetTrial = useCallback(() => {
    try { localStorage.removeItem(PRO_CFG.trialStoreKey); } catch (_) {}
    setUsed({});
  }, []);
  // Has this specific mode's credit run out?
  const modeExhausted = useCallback((key) => {
    const lim = AI_TRIAL_LIMITS[key] || 1;
    return (used[key] || 0) >= lim;
  }, [used]);
  return {
    trialUsedMap: used,
    modeExhausted,
    consumeTrial,
    resetTrial,
  };
}

// ─── Unified entitlements (single source of truth for gating) ─────────────────
// Combines useProStatus + useAiTrial so every caller asks ONE thing instead of
// re-deriving "free && exhausted → paywall; else consume" at each site (which
// is where races and inconsistencies creep in). Exposes everything the two
// hooks did, plus:
//   ready        — true once Pro status is resolved (not 'loading')
//   gateAI(amt)  — the single decision for a heavy AI action. Returns
//                  { allow, reason }:
//                    • while loading  → { allow:false, reason:'loading' }   (caller waits/no-ops; never silently pays or charges a trial)
//                    • pro            → { allow:true }                       (no trial spend)
//                    • free, credits  → { allow:true } and consumes `amt`
//                    • free, no credit→ { allow:false, reason:'ai_trial' }   (caller opens paywall)
// Centralizing the loading check fixes the race where a callsite tested
// proStatus==='free' (false during 'loading') and let an action slip through.
function useEntitlements() {
  const pro = useProStatus();
  const trial = useAiTrial();
  // gateAI(key, amount, consume) — key is the AI mode: 'mood'|'mfi'|'compose'|
  // 'atmomelody'. Each mode has its own credit (atmomelody shared for the pair).
  const gateAI = useCallback((key, amount = 1, consume = true) => {
    if (pro.proStatus === 'loading') return { allow: false, reason: 'loading' };
    if (pro.proStatus === 'pro_ai')  return { allow: true };
    // free OR pro tier → per-mode trial credit
    if (trial.modeExhausted(key))    return { allow: false, reason: 'ai_trial' };
    if (consume) trial.consumeTrial(key, amount);
    return { allow: true };
  }, [pro.proStatus, trial.modeExhausted, trial.consumeTrial]);
  return {
    ...pro,            // proStatus, isPro, licenseKey, maskedEmail, activate/deactivate/openCheckout
    ...trial,          // trialUsedMap, modeExhausted, consumeTrial, resetTrial
    ready: pro.proStatus !== 'loading',
    gateAI,
  };
}

// ─── φ signature for Pro exports (bottom-right of the canvas) ──────────────
// Small italic φ in the paintiano gold, drawn in 3 layers so it reads on both
// dark and light grounds without probing the pixels underneath: a hairline dark
// ductus for legibility on gold/paper areas, the main gold glyph (#c9a84c) and
// a warm highlight so the mark feels engraved rather than painted on top. Size
// is 2.6% of the shorter edge and the margin 2.8%, so vertical Story exports
// (1596×2604) and square feed exports get an identically proportioned mark.
function _drawPhiSignature(canvas) {
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    const minEdge = Math.min(w, h);
    // 3.2% of the shorter edge — comfortably visible on 5544×7420 A1 exports
    // while staying discreet on square feed exports.
    const fontPx = Math.max(18, Math.round(minEdge * 0.032));
    const margin = Math.round(minEdge * 0.030);
    ctx.save();
    // Reset any active transform (scale/rotate) left by the chord-grid
    // renderer — without this our draw lands in scaled coords and misses the
    // export canvas entirely. This was the root cause of ‘no φ in PNG’.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cx = w - margin;
    const cy = h - margin;
    // Canvas 2D does NOT honour the CSS font fallback chain like HTML does:
    // if the first family isn't loaded yet, the whole rule may be ignored.
    // Use system serifs (Georgia + Times) that are guaranteed to be present
    // and render φ beautifully in italic. No webfont dependency.
    ctx.font = 'italic 600 ' + fontPx + 'px Georgia, "Times New Roman", Times, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const OP = 0.72;
    // Dark outline stroke — keeps the glyph legible on gold/paper grounds
    // without needing to sample the pixels underneath.
    ctx.lineWidth = Math.max(2, Math.round(fontPx * 0.06));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,' + (OP * 0.55).toFixed(2) + ')';
    ctx.strokeText('φ', cx, cy);
    // Main gold glyph — paintiano brand colour.
    ctx.globalAlpha = OP;
    ctx.fillStyle = '#c9a84c';
    ctx.fillText('φ', cx, cy);
    // Warm highlight above-left — engraved feel on dark grounds.
    ctx.globalAlpha = OP * 0.35;
    ctx.fillStyle = '#ffdc8c';
    ctx.fillText('φ', cx - Math.max(1, fontPx * 0.02), cy - Math.max(1, fontPx * 0.03));
    ctx.restore();
  } catch (_) {}
}

// ─── watermark: diagonal tile on Free, discreet φ signature on Pro/Pro AI ────
function applyWatermark(canvas, isPro) {
  if (!canvas) return canvas;
  if (isPro) { _drawPhiSignature(canvas); return canvas; }
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    const w = canvas.width, h = canvas.height;
    // Diagonal repeating watermark — like stock-photo previews. The mark sits
    // on top of the painting at moderate opacity and at a -30° angle, tiled
    // densely so cropping any region still carries the brand and the pattern
    // reads as a watermark (not a single label). Font scales with the
    // SHORTER edge so vertical-format Story exports don't get an oversized
    // font; values are tuned so a typical 1596×2604 export shows ~4 rows ×
    // ~3 cols of marks across the painting.
    const text = 'paintiano.app';
    const minEdge = Math.min(w, h);
    const fontPx = Math.max(20, Math.round(minEdge * 0.04));
    const stepX = Math.round(fontPx * 7);    // ~3 columns per typical export
    const stepY = Math.round(fontPx * 3.2);  // ~4 rows per typical export
    const angle = -Math.PI / 6;              // -30°
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);     // the export context carries a scale() — tile in pixel space
    ctx.translate(w / 2, h / 2);
    ctx.rotate(angle);
    ctx.font = '700 ' + fontPx + 'px "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    // Diagonal of rotated canvas needs to cover the original — use the
    // diagonal length so the grid extends past every corner of the rotated
    // viewport. A small safety margin (+3) keeps the corners filled.
    const diag = Math.ceil(Math.sqrt(w * w + h * h));
    const cols = Math.ceil(diag / stepX) + 3;
    const rows = Math.ceil(diag / stepY) + 3;
    for (let r = -Math.floor(rows / 2); r <= Math.ceil(rows / 2); r++) {
      // Offset every other row by half a step so the grid feels organic
      // (avoids a regimented "matrix" look while still being clearly tiled).
      const offset = (r % 2 === 0) ? 0 : stepX / 2;
      for (let c = -Math.floor(cols / 2); c <= Math.ceil(cols / 2); c++) {
        const x = c * stepX + offset;
        const y = r * stepY;
        // Dark stroke first → readable on bright areas. Subtle: visible if
        // you look for it, but doesn't dominate the artwork.
        ctx.globalAlpha = 0.14;
        ctx.lineWidth = Math.max(2, Math.round(fontPx * 0.07));
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.strokeText(text, x, y);
        // Light fill on top → readable on dark areas
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  } catch (_) {}
  return canvas;
}

// ─── ProBadge — small gold PRO pill ────────────────────────────────────────────
// `size`: 'md' (default — header beside Paintiano title), 'sm' (inline beside
// labels like the locked-partner name or inside small chip/tab buttons).
// `tier`: 'pro' (default — gold, used for non-AI Pro features like 19 artists,
// 300 DPI, Custom palette) or 'ai' (purple, "PRO AI" label — used for AI
// features locked to the Pro AI tier: How do you feel? mood input, MFI,
// AI Compose, Atmosphere).
function ProBadge({ t, readScale = 1, size = 'md', tier = 'pro' }) {
  const isAI = tier === 'ai';
  const label = isAI
    ? ((t && t('proAiBadge')) || 'PRO AI')
    : ((t && t('proBadge')) || 'PRO');
  const isSm = size === 'sm';
  // a small badge marks something locked: everywhere the same 🔒 (the paywall says which tier)
  if (isSm) return (<span role="img" aria-label={label} title={label} style={{ display: 'inline-block', marginLeft: 5, fontSize: '.85em', lineHeight: 1, verticalAlign: 'middle', opacity: .85 }}>🔒</span>);
  const fg = isAI ? '#dcb4ff' : GOLD;
  const bgCol = isAI ? 'rgba(220,150,255,.16)' : 'rgba(201,168,76,.15)';
  const borderCol = isAI ? 'rgba(220,150,255,.5)' : 'rgba(201,168,76,.45)';
  return (
    <span style={{
      display: 'inline-block',
      marginLeft: isSm ? 5 : 8,
      padding: isSm ? '1px 5px' : '2px 7px',
      fontSize: (isSm ? .42 : .5) * readScale + 'rem',
      fontWeight: 600, letterSpacing: '.14em',
      color: fg, background: bgCol,
      border: '1px solid ' + borderCol, borderRadius: 999,
      textTransform: 'uppercase', verticalAlign: 'middle',
      lineHeight: 1.2,
    }}>{label}</span>
  );
}

// ─── The paywall's own words (Dec 2026), in the 9 languages ───────────────────
// Written for someone who opens it for the first time: what a Fusion, a Jam or an AI mode does is said, not named.
// {t} title · {m} the millions · {p} a price · {n} a number · {a} {b} names · {d} a date · {x} names
const PW_TX = {
EN:{sndH:'instruments and a fine-tuned sound',sndS:'Piano, Rhodes and Analog play in Free too. Pro adds the Organ B3, a real pipe organ and a real vibraphone. And you fine-tune every instrument with a finger: from lo-fi to bright, from a dry room to a cathedral, with an echo.',kSong:'Your song · {t}',kImg:'Your picture · {t}',h1a:'One song.',h1b:'{m} paintings.',
rowFree:'9 painters, endless swipes',rowPro:'24 painters, endless swipes',rowFu:'2–4 painters together on one painting',rowBook:'The Book of Golden Music, 9 languages',rowBookN:'14 chapters',bookIn:'+ The Book of Golden Music included',bookInS:'14 chapters · 9 languages',bookAlone:'on its own',
chFu:'Fusion',chFuS:'2–4 painters on 1 painting',chJam:'Jam',chJamS:'2–4 composers play your photo',chA3S:'on your wall, no watermark',more:'See everything you get ↓',
fuH:'Fusion — 2 to 4 painters on one painting',fuS:'Pick painters and they paint your song together.',fuStyles:'One song in the 3 ways of fusing:',
stA:'Collage',stAs:'each their own way',stE:'Synthesis',stEs:'one shared work',stG:'Genesis',stGs:'a new artist from their genes',
bigN:'different paintings from one song: 2–4 of the 24 painters, each one’s version and 3 ways of fusing',
jamH:'Jam — 2 to 4 composers at once',jamS:'Paintiano works the other way too: it turns a photo into music. In a Jam 2 to 4 composers play it together. Pro adds 12 composers to the 3 you have.',photo:'your photo',haveC:'{x} — you have these',
wallH:'Your song on the wall',wallS:'A3 export without a watermark — ready to print.',wallN:'3 songs',
pntH:'painters',pntS:'For example these — each paints your song their own way.',varH:'versions of each',varS:'Swipe sideways and {a} paints it again — differently.',dotsFree:'Free {n} painters + painter of the day (a different one each day)',
palH:'Your own palette',palS:'Each of the 12 notes has its colour. In Pro you set them your way.',
all:'All of this',once:'Once. And it’s yours for good.',why:'For every song and every photo you ever open. No monthly payments, nothing renews by itself.',
t1:'No subscription',t1s:'you pay once',t2a:'Paid via the App Store',t2g:'Paid via Google Play',t2s:'restore it on a new device',t2w:'14 days to get your money back',t2ws:'with one tap in the app',t3:'2 to 4 together',t3s:'painters on a painting, composers on a photo',t4:'Independent project',t4s:'made by one person',
addH:'Later you can add the AI Pass',addS:'An add-on to Pro: write a mood or give a photo, AI composes music and it paints itself. {p} for 12 months, nothing renews by itself.',
write:'you write',aiComp:'↓ AI composes music',aiPaint:'↓ and it paints itself',demoQ:'morning coffee on the balcony',
m1:'Mood in words',m1s:'write a few words, AI composes music and it paints itself',m2:'Mood from a photo',m2s:'AI writes a piece from your photo’s mood',m3:'Atmosphere',m3s:'AI senses the photo’s atmosphere and adds it to the music playing from your photo',m4:'Melody',m4s:'AI adds a melody to the music playing from your photo',
haveKey:'I have a key',cmp:'Compare Free and Pro',ctaPro:'Unlock Pro',ctaProS:'{p} · once, for good',subA:'No subscription · paid via the App Store',subG:'No subscription · paid via Google Play',subW:'No subscription · 14 days to get your money back',
pK:'{n} versions · one song',pH1:'This is how {a} paints it.',pH2:'And {n} more are waiting.',pLead:'Pro has all 24 painters. And they can paint together too — 2 to 4 on one painting.',cap:'{a} · your song',
fK:'Fusion · 2 to 4 painters at once',fH1:'{a} and {b}.',fH2:'Together on your song.',fLead:'Pick 2 to 4 painters and one of 3 ways they fuse. From one song, over {m} paintings.',
aiK:'Your free try with AI',aiWrote:'you wrote',aiFromImg:'from your photo',aiMade:'AI composed the music',aiH1:'AI composed this from your words.',aiH1i:'AI composed this from your photo.',aiH1n:'Music from your words and photos.',aiH2:'Want more?',
forGood:'for good',m12:'12 months',s1s:'24 painters, 15 composers',s2s:'30 AI pieces a day',aiLead:'The AI Pass is an add-on to Pro. Right after you buy Pro, you add it with one tap.',subAi:'Then we offer you the AI Pass · nothing renews by itself',
haveK:'✓ You have Pro',passH1:'Add the AI Pass.',passH2:'Music from your words.',f1:'30 pieces & melodies a day',f1s:', 500 over 12 months',f2:'After 12 months the AI Pass ends,',f2s:' nothing renews by itself',f3:'Pro stays yours for good',ctaPass:'Add the AI Pass',ctaPassS:'{p} · for 12 months',
renK:'Your AI Pass · until {d}',renSoon:'Your AI Pass ends in {n} days.',renRun:'Your AI Pass runs until {d}.',renEnd:'Your AI Pass has ended.',renH2:'Pro stays yours.',
rf1:'Another year: ',rf1b:'30 pieces & melodies a day',rf1s:', 500 in all',rf2:'The new year is added ',rf2b:'at the end',rf2s:' — until {d}, you lose nothing',rf2e:'The new year starts the day you pay — until {d}',rf3:'You pay once, ',rf3b:'nothing renews by itself',rf4:'If you don’t renew, the AI Pass ends — painters, fusions, Jam and everything in Pro stay',
ctaRen:'AI Pass for another year',ctaRenS:'{p} · until {d}',later:'Not now',
doneK:'✓ Done',doneH1:'Pro is yours.',doneH2:'For good.',doneLead:'All 24 painters, fusions, Jam and 15 composers are unlocked.',offH:'Add the AI Pass too?',offS:'Write a mood or give a photo, AI composes music and your painters paint it. 30 pieces & melodies a day, for 12 months. Nothing renews by itself.',laterPaint:'Not now — let’s paint',
passOkH:'The AI Pass is on',passOkS:'Up to 30 AI pieces & melodies a day, for 12 months.'},
SK:{sndH:'nástroje a doladený zvuk',sndS:'Klavír, Rhodes a Analog hrajú aj vo Free. V Pro pribudne Organ B3, skutočný píšťalový organ a skutočný vibrafón. A každý nástroj doladíš prstom: od lo-fi po jasný, od suchej izby po katedrálu, k tomu ozvena.',kSong:'Tvoja pieseň · {t}',kImg:'Tvoj obrázok · {t}',h1a:'Jedna pieseň.',h1b:'{m} obrazov.',
rowFree:'9 maliarov, swipe bez konca',rowPro:'24 maliarov, swipe bez konca',rowFu:'2–4 maliari spolu na jednom obraze',rowBook:'Kniha o zlatej hudbe, 9 jazykov',rowBookN:'14 kapitol',bookIn:'+ Kniha o zlatej hudbe v cene',bookInS:'14 kapitol · 9 jazykov',bookAlone:'samostatne',
chFu:'Fúzia',chFuS:'2–4 maliari na 1 obraze',chJam:'Jam',chJamS:'2–4 skladatelia hrajú tvoju fotku',chA3S:'na stenu, bez watermarku',more:'Pozri, čo všetko dostaneš ↓',
fuH:'Fúzia — 2 až 4 maliari na jednom obraze',fuS:'Vyber maliarov a namaľujú tvoju pieseň spolu.',fuStyles:'Jedna pieseň v 3 spôsoboch fúzie:',
stA:'Koláž',stAs:'každý po svojom',stE:'Syntéza',stEs:'spoločné dielo',stG:'Genéza',stGs:'nový umelec z génov',
bigN:'rôznych obrazov z jednej piesne: 2–4 z 24 maliarov, podoba každého a 3 spôsoby spojenia',
jamH:'Jam — 2 až 4 skladatelia naraz',jamS:'Paintiano vie aj opačne: z fotky urobí hudbu. V Jame ju zahrajú 2 až 4 skladatelia naraz. V Pro máš 12 skladateľov navyše k trom, ktorých máš.',photo:'tvoja fotka',haveC:'{x} máš',
wallH:'Tvoja pieseň na stene',wallS:'Export A3 bez watermarku — pripravený na tlač.',wallN:'3 piesne',
pntH:'maliarov',pntS:'Napríklad títo — každý maľuje tvoju pieseň po svojom.',varH:'podôb každého',varS:'Potiahni do boku a {a} ju namaľuje znova — inak.',dotsFree:'Free {n} maliarov + maliar dňa (každý deň iný)',
palH:'Vlastná paleta',palS:'Každý z 12 tónov má svoju farbu. V Pro si ich nastavíš po svojom.',
all:'Všetko toto',once:'Raz. A je to tvoje navždy.',why:'Na každú pieseň a každú fotku, ktorú kedy otvoríš. Žiadne mesačné platby, nič sa samo neobnoví.',
t1:'Bez predplatného',t1s:'zaplatíš raz',t2a:'Platba cez App Store',t2g:'Platba cez Google Play',t2s:'obnovíš ju na novom zariadení',t2w:'14 dní na vrátenie',t2ws:'jedným ťuknutím v appke',t3:'Spolu 2 až 4',t3s:'maliari na obraze, skladatelia na fotke',t4:'Nezávislý projekt',t4s:'robí ho jeden človek',
addH:'Neskôr si môžeš pridať AI Pass',addS:'Doplnok k Pro: napíšeš náladu alebo dáš fotku, AI zloží hudbu a tá sa namaľuje. {p} na 12 mesiacov, nič sa samo neobnoví.',
write:'napíšeš',aiComp:'↓ AI zloží hudbu',aiPaint:'↓ a tá sa namaľuje',demoQ:'ranná káva na balkóne',
m1:'Nálada slovami',m1s:'napíšeš pár slov, AI zloží hudbu a tá sa namaľuje',m2:'Nálada z fotky',m2s:'AI napíše skladbu podľa nálady tvojej fotky',m3:'Atmosféra',m3s:'AI vycíti atmosféru fotky a pridá ju do hudby, ktorá hrá z tvojej fotky',m4:'Melódia',m4s:'AI pridá melódiu k hudbe, ktorá hrá z tvojej fotky',
haveKey:'Mám kľúč',cmp:'Porovnať Free a Pro',ctaPro:'Odomknúť Pro',ctaProS:'{p} · raz a navždy',subA:'Bez predplatného · platba cez App Store',subG:'Bez predplatného · platba cez Google Play',subW:'Bez predplatného · 14 dní na vrátenie platby',
pK:'{n} podôb · jedna pieseň',pH1:'Takto ju maľuje {a}.',pH2:'A ďalších {n} čaká.',pLead:'V Pro máš všetkých 24 maliarov. A môžu maľovať aj spolu — 2 až 4 na jednom obraze.',cap:'{a} · tvoja pieseň',
fK:'Fúzia · 2 až 4 maliari naraz',fH1:'{a} a {b}.',fH2:'Spolu na tvojej piesni.',fLead:'Vyber 2 až 4 maliarov a jeden z 3 spôsobov, ako sa spoja. Z jednej piesne vyše {m} obrazov.',
aiK:'Tvoj bezplatný pokus s AI',aiWrote:'napísal si',aiFromImg:'z tvojej fotky',aiMade:'AI zložila hudbu',aiH1:'Toto zložila AI z tvojich slov.',aiH1i:'Toto zložila AI z tvojej fotky.',aiH1n:'Hudba z tvojich slov aj fotiek.',aiH2:'Chceš ďalšie?',
forGood:'navždy',m12:'12 mesiacov',s1s:'24 maliarov, 15 skladateľov',s2s:'30 AI skladieb denne',aiLead:'AI Pass je doplnok k Pro. Hneď po kúpe Pro si ho pridáš jedným ťuknutím.',subAi:'Potom hneď ponúkneme AI Pass · nič sa samo neobnoví',
haveK:'✓ Pro už máš',passH1:'Pridaj AI Pass.',passH2:'Hudba z tvojich slov.',f1:'30 skladieb a melódií denne',f1s:', spolu 500 za 12 mesiacov',f2:'Po 12 mesiacoch AI Pass skončí,',f2s:' nič sa samo neobnoví',f3:'Pro ostáva tvoje navždy',ctaPass:'Pridať AI Pass',ctaPassS:'{p} · na 12 mesiacov',
renK:'Tvoj AI Pass · do {d}',renSoon:'AI Pass ti končí o {n} dní.',renRun:'Tvoj AI Pass beží do {d}.',renEnd:'Tvoj AI Pass skončil.',renH2:'Pro ostáva tvoje.',
rf1:'Ďalší rok AI Passu: ',rf1b:'30 skladieb a melódií denne',rf1s:', spolu 500',rf2:'Nový rok sa pridá ',rf2b:'na koniec',rf2s:' — do {d}, nič nestratíš',rf2e:'Nový rok začne dňom platby — do {d}',rf3:'Platíš raz, ',rf3b:'nič sa samo neobnoví',rf4:'Ak nepredĺžiš, AI Pass skončí — maliari, fúzie, Jam a všetko z Pro ostávajú',
ctaRen:'AI Pass na ďalší rok',ctaRenS:'{p} · do {d}',later:'Teraz nie',
doneK:'✓ Hotovo',doneH1:'Pro je tvoje.',doneH2:'Navždy.',doneLead:'Všetkých 24 maliarov, fúzie, Jam a 15 skladateľov máš odomknutých.',offH:'Pridať aj AI Pass?',offS:'Napíšeš náladu alebo dáš fotku, AI zloží hudbu a tvoji maliari ju namaľujú. 30 skladieb a melódií denne, 12 mesiacov. Nič sa samo neobnoví.',laterPaint:'Teraz nie — ideme maľovať',
passOkH:'AI Pass je zapnutý',passOkS:'Až 30 AI skladieb a melódií denne, 12 mesiacov.'},
DE:{sndH:'Instrumente und fein abgestimmter Klang',sndS:'Klavier, Rhodes und Analog spielen auch in Free. Pro bringt die Orgel B3, eine echte Pfeifenorgel und ein echtes Vibrafon dazu. Und jedes Instrument stimmst du mit dem Finger ab: von Lo-fi bis hell, vom trockenen Raum bis zur Kathedrale, dazu ein Echo.',kSong:'Dein Song · {t}',kImg:'Dein Bild · {t}',h1a:'Ein Song.',h1b:'{m} Bilder.',
rowFree:'9 Maler, Swipen ohne Ende',rowPro:'24 Maler, Swipen ohne Ende',rowFu:'2–4 Maler zusammen auf einem Bild',rowBook:'Das Buch der goldenen Musik, 9 Sprachen',rowBookN:'14 Kapitel',bookIn:'+ Das Buch der goldenen Musik inklusive',bookInS:'14 Kapitel · 9 Sprachen',bookAlone:'einzeln',
chFu:'Fusion',chFuS:'2–4 Maler auf 1 Bild',chJam:'Jam',chJamS:'2–4 Komponisten spielen dein Foto',chA3S:'für die Wand, ohne Wasserzeichen',more:'Sieh dir an, was du bekommst ↓',
fuH:'Fusion — 2 bis 4 Maler auf einem Bild',fuS:'Wähle Maler, und sie malen deinen Song gemeinsam.',fuStyles:'Ein Song auf die 3 Arten der Fusion:',
stA:'Collage',stAs:'jeder auf seine Art',stE:'Synthese',stEs:'ein gemeinsames Werk',stG:'Genese',stGs:'ein neuer Künstler aus ihren Genen',
bigN:'verschiedene Bilder aus einem Song: 2–4 der 24 Maler, die Fassung jedes einzelnen und 3 Arten der Fusion',
jamH:'Jam — 2 bis 4 Komponisten zugleich',jamS:'Paintiano geht auch umgekehrt: Aus einem Foto wird Musik. In einer Jam spielen es 2 bis 4 Komponisten zusammen. Pro bringt 12 Komponisten zu deinen 3 dazu.',photo:'dein Foto',haveC:'{x} hast du schon',
wallH:'Dein Song an der Wand',wallS:'A3-Export ohne Wasserzeichen — bereit zum Drucken.',wallN:'3 Songs',
pntH:'Maler',pntS:'Zum Beispiel diese — jeder malt deinen Song auf seine Art.',varH:'Fassungen von jedem',varS:'Wisch zur Seite, und {a} malt ihn neu — anders.',dotsFree:'Free {n} Maler + Maler des Tages (jeden Tag ein anderer)',
palH:'Eigene Palette',palS:'Jeder der 12 Töne hat seine Farbe. In Pro stellst du sie selbst ein.',
all:'Das alles',once:'Einmal. Und es gehört dir für immer.',why:'Für jeden Song und jedes Foto, das du je öffnest. Keine Monatszahlungen, nichts verlängert sich von selbst.',
t1:'Kein Abo',t1s:'du zahlst einmal',t2a:'Bezahlt über den App Store',t2g:'Bezahlt über Google Play',t2s:'auf einem neuen Gerät wiederherstellbar',t2w:'14 Tage Geld zurück',t2ws:'mit einem Tippen in der App',t3:'2 bis 4 zusammen',t3s:'Maler auf einem Bild, Komponisten auf einem Foto',t4:'Unabhängiges Projekt',t4s:'von einem einzigen Menschen gemacht',
addH:'Später kannst du den AI Pass dazunehmen',addS:'Eine Ergänzung zu Pro: Schreib eine Stimmung oder gib ein Foto, die KI komponiert Musik, und sie malt sich selbst. {p} für 12 Monate, nichts verlängert sich von selbst.',
write:'du schreibst',aiComp:'↓ die KI komponiert Musik',aiPaint:'↓ und sie malt sich selbst',demoQ:'Morgenkaffee auf dem Balkon',
m1:'Stimmung in Worten',m1s:'schreib ein paar Worte, die KI komponiert Musik, und sie malt sich selbst',m2:'Stimmung aus einem Foto',m2s:'die KI schreibt ein Stück zur Stimmung deines Fotos',m3:'Atmosphäre',m3s:'die KI spürt die Atmosphäre des Fotos und fügt sie der Musik deines Fotos hinzu',m4:'Melodie',m4s:'die KI fügt der Musik deines Fotos eine Melodie hinzu',
haveKey:'Ich habe einen Schlüssel',cmp:'Free und Pro vergleichen',ctaPro:'Pro freischalten',ctaProS:'{p} · einmal, für immer',subA:'Kein Abo · bezahlt über den App Store',subG:'Kein Abo · bezahlt über Google Play',subW:'Kein Abo · 14 Tage Geld zurück',
pK:'{n} Fassungen · ein Song',pH1:'So malt ihn {a}.',pH2:'Und {n} weitere warten.',pLead:'In Pro hast du alle 24 Maler. Und sie können auch zusammen malen — 2 bis 4 auf einem Bild.',cap:'{a} · dein Song',
fK:'Fusion · 2 bis 4 Maler zugleich',fH1:'{a} und {b}.',fH2:'Zusammen auf deinem Song.',fLead:'Wähle 2 bis 4 Maler und eine von 3 Arten, wie sie verschmelzen. Aus einem Song über {m} Bilder.',
aiK:'Dein kostenloser KI-Versuch',aiWrote:'du hast geschrieben',aiFromImg:'aus deinem Foto',aiMade:'Die KI hat die Musik komponiert',aiH1:'Das hat die KI aus deinen Worten komponiert.',aiH1i:'Das hat die KI aus deinem Foto komponiert.',aiH1n:'Musik aus deinen Worten und Fotos.',aiH2:'Willst du mehr?',
forGood:'für immer',m12:'12 Monate',s1s:'24 Maler, 15 Komponisten',s2s:'30 KI-Stücke am Tag',aiLead:'Der AI Pass ist eine Ergänzung zu Pro. Gleich nach dem Kauf von Pro fügst du ihn mit einem Tippen hinzu.',subAi:'Danach bieten wir dir den AI Pass an · nichts verlängert sich von selbst',
haveK:'✓ Du hast Pro',passH1:'Nimm den AI Pass dazu.',passH2:'Musik aus deinen Worten.',f1:'30 Stücke & Melodien am Tag',f1s:', 500 in 12 Monaten',f2:'Nach 12 Monaten endet der AI Pass,',f2s:' nichts verlängert sich von selbst',f3:'Pro bleibt für immer deins',ctaPass:'AI Pass hinzufügen',ctaPassS:'{p} · für 12 Monate',
renK:'Dein AI Pass · bis {d}',renSoon:'Dein AI Pass endet in {n} Tagen.',renRun:'Dein AI Pass läuft bis {d}.',renEnd:'Dein AI Pass ist abgelaufen.',renH2:'Pro bleibt deins.',
rf1:'Ein weiteres Jahr: ',rf1b:'30 Stücke & Melodien am Tag',rf1s:', 500 insgesamt',rf2:'Das neue Jahr wird ',rf2b:'hinten angehängt',rf2s:' — bis {d}, du verlierst nichts',rf2e:'Das neue Jahr beginnt am Tag der Zahlung — bis {d}',rf3:'Du zahlst einmal, ',rf3b:'nichts verlängert sich von selbst',rf4:'Ohne Verlängerung endet der AI Pass — Maler, Fusionen, Jam und alles aus Pro bleiben',
ctaRen:'AI Pass für ein weiteres Jahr',ctaRenS:'{p} · bis {d}',later:'Jetzt nicht',
doneK:'✓ Fertig',doneH1:'Pro gehört dir.',doneH2:'Für immer.',doneLead:'Alle 24 Maler, Fusionen, Jam und 15 Komponisten sind freigeschaltet.',offH:'Auch den AI Pass dazu?',offS:'Schreib eine Stimmung oder gib ein Foto, die KI komponiert Musik, und deine Maler malen sie. 30 Stücke & Melodien am Tag, 12 Monate. Nichts verlängert sich von selbst.',laterPaint:'Jetzt nicht — lass uns malen',
passOkH:'Der AI Pass ist aktiv',passOkS:'Bis zu 30 KI-Stücke & Melodien am Tag, 12 Monate lang.'},
FR:{sndH:'instruments et un son réglé',sndS:'Le piano, le Rhodes et l’Analogique jouent aussi en Free. Pro ajoute l’Orgue B3, un vrai orgue à tuyaux et un vrai vibraphone. Et tu règles chaque instrument du doigt : du lo-fi au brillant, d’une pièce sèche à une cathédrale, avec un écho.',kSong:'Ta chanson · {t}',kImg:'Ton image · {t}',h1a:'Une chanson.',h1b:'{m} millions de tableaux.',
rowFree:'9 peintres, swipe sans fin',rowPro:'24 peintres, swipe sans fin',rowFu:'2–4 peintres ensemble sur un seul tableau',rowBook:'Le Livre de la musique dorée, 9 langues',rowBookN:'14 chapitres',bookIn:'+ Le Livre de la musique dorée inclus',bookInS:'14 chapitres · 9 langues',bookAlone:'à l’unité',
chFu:'Fusion',chFuS:'2–4 peintres sur 1 tableau',chJam:'Jam',chJamS:'2–4 compositeurs jouent ta photo',chA3S:'pour ton mur, sans filigrane',more:'Vois tout ce que tu obtiens ↓',
fuH:'Fusion — 2 à 4 peintres sur un tableau',fuS:'Choisis des peintres, et ils peignent ta chanson ensemble.',fuStyles:'Une chanson, de 3 façons de fusionner :',
stA:'Collage',stAs:'chacun à sa façon',stE:'Synthèse',stEs:'une œuvre commune',stG:'Genèse',stGs:'un nouvel artiste né de leurs gènes',
bigN:'tableaux différents d’une seule chanson : 2–4 des 24 peintres, la version de chacun et 3 façons de fusionner',
jamH:'Jam — 2 à 4 compositeurs à la fois',jamS:'Paintiano marche aussi dans l’autre sens : une photo devient musique. Dans une Jam, 2 à 4 compositeurs la jouent ensemble. Pro ajoute 12 compositeurs aux 3 que tu as.',photo:'ta photo',haveC:'{x} : tu les as déjà',
wallH:'Ta chanson au mur',wallS:'Export A3 sans filigrane — prêt à imprimer.',wallN:'3 chansons',
pntH:'peintres',pntS:'Par exemple ceux-ci — chacun peint ta chanson à sa façon.',varH:'versions de chacun',varS:'Glisse sur le côté et {a} la repeint — autrement.',dotsFree:'Free {n} peintres + peintre du jour (un autre chaque jour)',
palH:'Ta propre palette',palS:'Chacune des 12 notes a sa couleur. Dans Pro, tu les règles à ta façon.',
all:'Tout ceci',once:'Une fois. Et c’est à toi pour toujours.',why:'Pour chaque chanson et chaque photo que tu ouvriras. Pas de paiement mensuel, rien ne se renouvelle tout seul.',
t1:'Sans abonnement',t1s:'tu paies une fois',t2a:'Payé via l’App Store',t2g:'Payé via Google Play',t2s:'à restaurer sur un nouvel appareil',t2w:'14 jours pour être remboursé',t2ws:'d’une touche dans l’app',t3:'2 à 4 ensemble',t3s:'peintres sur un tableau, compositeurs sur une photo',t4:'Projet indépendant',t4s:'fait par une seule personne',
addH:'Plus tard, tu peux ajouter l’AI Pass',addS:'Un complément à Pro : écris une ambiance ou donne une photo, l’IA compose la musique et elle se peint. {p} pour 12 mois, rien ne se renouvelle tout seul.',
write:'tu écris',aiComp:'↓ l’IA compose la musique',aiPaint:'↓ et elle se peint',demoQ:'café du matin sur le balcon',
m1:'Ambiance en mots',m1s:'écris quelques mots, l’IA compose la musique et elle se peint',m2:'Ambiance d’une photo',m2s:'l’IA écrit un morceau selon l’ambiance de ta photo',m3:'Atmosphère',m3s:'l’IA sent l’atmosphère de la photo et l’ajoute à la musique qui joue de ta photo',m4:'Mélodie',m4s:'l’IA ajoute une mélodie à la musique qui joue de ta photo',
haveKey:'J’ai une clé',cmp:'Comparer Free et Pro',ctaPro:'Débloquer Pro',ctaProS:'{p} · une fois, pour toujours',subA:'Sans abonnement · payé via l’App Store',subG:'Sans abonnement · payé via Google Play',subW:'Sans abonnement · 14 jours pour être remboursé',
pK:'{n} versions · une chanson',pH1:'Voici comment {a} la peint.',pH2:'Et {n} autres attendent.',pLead:'Pro a les 24 peintres. Et ils peuvent aussi peindre ensemble — 2 à 4 sur un tableau.',cap:'{a} · ta chanson',
fK:'Fusion · 2 à 4 peintres à la fois',fH1:'{a} et {b}.',fH2:'Ensemble sur ta chanson.',fLead:'Choisis 2 à 4 peintres et l’une des 3 façons de les fondre. D’une chanson, plus de {m} millions de tableaux.',
aiK:'Ton essai gratuit avec l’IA',aiWrote:'tu as écrit',aiFromImg:'de ta photo',aiMade:'L’IA a composé la musique',aiH1:'L’IA a composé ceci à partir de tes mots.',aiH1i:'L’IA a composé ceci à partir de ta photo.',aiH1n:'De la musique à partir de tes mots et de tes photos.',aiH2:'Tu en veux encore ?',
forGood:'pour toujours',m12:'12 mois',s1s:'24 peintres, 15 compositeurs',s2s:'30 morceaux IA par jour',aiLead:'L’AI Pass est un complément à Pro. Juste après l’achat de Pro, tu l’ajoutes d’une touche.',subAi:'Ensuite, on te propose l’AI Pass · rien ne se renouvelle tout seul',
haveK:'✓ Tu as Pro',passH1:'Ajoute l’AI Pass.',passH2:'De la musique à partir de tes mots.',f1:'30 morceaux & mélodies par jour',f1s:', 500 sur 12 mois',f2:'Après 12 mois, l’AI Pass s’arrête,',f2s:' rien ne se renouvelle tout seul',f3:'Pro reste à toi pour toujours',ctaPass:'Ajouter l’AI Pass',ctaPassS:'{p} · pour 12 mois',
renK:'Ton AI Pass · jusqu’au {d}',renSoon:'Ton AI Pass se termine dans {n} jours.',renRun:'Ton AI Pass court jusqu’au {d}.',renEnd:'Ton AI Pass est terminé.',renH2:'Pro reste à toi.',
rf1:'Une année de plus : ',rf1b:'30 morceaux & mélodies par jour',rf1s:', 500 en tout',rf2:'La nouvelle année s’ajoute ',rf2b:'à la fin',rf2s:' — jusqu’au {d}, tu ne perds rien',rf2e:'La nouvelle année commence le jour du paiement — jusqu’au {d}',rf3:'Tu paies une fois, ',rf3b:'rien ne se renouvelle tout seul',rf4:'Sans renouvellement, l’AI Pass s’arrête — peintres, fusions, Jam et tout Pro restent',
ctaRen:'AI Pass pour une année de plus',ctaRenS:'{p} · jusqu’au {d}',later:'Pas maintenant',
doneK:'✓ C’est fait',doneH1:'Pro est à toi.',doneH2:'Pour toujours.',doneLead:'Les 24 peintres, les fusions, la Jam et les 15 compositeurs sont débloqués.',offH:'Ajouter aussi l’AI Pass ?',offS:'Écris une ambiance ou donne une photo, l’IA compose la musique et tes peintres la peignent. 30 morceaux & mélodies par jour, pendant 12 mois. Rien ne se renouvelle tout seul.',laterPaint:'Pas maintenant — on peint',
passOkH:'L’AI Pass est actif',passOkS:'Jusqu’à 30 morceaux & mélodies IA par jour, pendant 12 mois.'},
ES:{sndH:'instrumentos y un sonido ajustado',sndS:'El piano, el Rhodes y el Analógico suenan también en Free. Pro añade el Órgano B3, un órgano de tubos real y un vibráfono real. Y ajustas cada instrumento con el dedo: del lo-fi al brillante, de una sala seca a una catedral, con eco.',kSong:'Tu canción · {t}',kImg:'Tu imagen · {t}',h1a:'Una canción.',h1b:'{m} millones de cuadros.',
rowFree:'9 pintores, swipe sin fin',rowPro:'24 pintores, swipe sin fin',rowFu:'2–4 pintores juntos en un solo cuadro',rowBook:'El libro de la música dorada, 9 idiomas',rowBookN:'14 capítulos',bookIn:'+ El libro de la música dorada incluido',bookInS:'14 capítulos · 9 idiomas',bookAlone:'por separado',
chFu:'Fusión',chFuS:'2–4 pintores en 1 cuadro',chJam:'Jam',chJamS:'2–4 compositores tocan tu foto',chA3S:'para tu pared, sin marca de agua',more:'Mira todo lo que obtienes ↓',
fuH:'Fusión — de 2 a 4 pintores en un cuadro',fuS:'Elige pintores y pintan tu canción juntos.',fuStyles:'Una canción en las 3 formas de fusión:',
stA:'Collage',stAs:'cada uno a su manera',stE:'Síntesis',stEs:'una obra común',stG:'Génesis',stGs:'un artista nuevo de sus genes',
bigN:'cuadros distintos de una sola canción: 2–4 de los 24 pintores, la versión de cada uno y 3 formas de fusión',
jamH:'Jam — de 2 a 4 compositores a la vez',jamS:'Paintiano también funciona al revés: convierte una foto en música. En una Jam la tocan juntos de 2 a 4 compositores. Pro suma 12 compositores a los 3 que tienes.',photo:'tu foto',haveC:'{x}: ya los tienes',
wallH:'Tu canción en la pared',wallS:'Exportación A3 sin marca de agua — lista para imprimir.',wallN:'3 canciones',
pntH:'pintores',pntS:'Por ejemplo estos — cada uno pinta tu canción a su manera.',varH:'versiones de cada uno',varS:'Desliza de lado y {a} la vuelve a pintar — distinta.',dotsFree:'Free {n} pintores + pintor del día (cada día otro)',
palH:'Tu propia paleta',palS:'Cada una de las 12 notas tiene su color. En Pro los eliges a tu manera.',
all:'Todo esto',once:'Una vez. Y es tuyo para siempre.',why:'Para cada canción y cada foto que abras. Sin pagos mensuales, nada se renueva solo.',
t1:'Sin suscripción',t1s:'pagas una vez',t2a:'Pago con el App Store',t2g:'Pago con Google Play',t2s:'lo recuperas en un dispositivo nuevo',t2w:'14 días para devolverte el dinero',t2ws:'con un toque en la app',t3:'De 2 a 4 juntos',t3s:'pintores en un cuadro, compositores en una foto',t4:'Proyecto independiente',t4s:'lo hace una sola persona',
addH:'Más adelante puedes añadir el AI Pass',addS:'Un complemento de Pro: escribe un estado de ánimo o da una foto, la IA compone música y se pinta sola. {p} por 12 meses, nada se renueva solo.',
write:'escribes',aiComp:'↓ la IA compone música',aiPaint:'↓ y se pinta sola',demoQ:'café de la mañana en el balcón',
m1:'Estado de ánimo en palabras',m1s:'escribe unas palabras, la IA compone música y se pinta sola',m2:'Estado de ánimo de una foto',m2s:'la IA escribe una pieza según el ánimo de tu foto',m3:'Atmósfera',m3s:'la IA percibe la atmósfera de la foto y la añade a la música que suena desde tu foto',m4:'Melodía',m4s:'la IA añade una melodía a la música que suena desde tu foto',
haveKey:'Tengo una clave',cmp:'Comparar Free y Pro',ctaPro:'Desbloquear Pro',ctaProS:'{p} · una vez, para siempre',subA:'Sin suscripción · pago con el App Store',subG:'Sin suscripción · pago con Google Play',subW:'Sin suscripción · 14 días para devolverte el dinero',
pK:'{n} versiones · una canción',pH1:'Así la pinta {a}.',pH2:'Y {n} más esperan.',pLead:'En Pro tienes los 24 pintores. Y también pueden pintar juntos — de 2 a 4 en un cuadro.',cap:'{a} · tu canción',
fK:'Fusión · de 2 a 4 pintores a la vez',fH1:'{a} y {b}.',fH2:'Juntos en tu canción.',fLead:'Elige de 2 a 4 pintores y una de 3 formas de fundirse. De una canción, más de {m} millones de cuadros.',
aiK:'Tu prueba gratis con IA',aiWrote:'escribiste',aiFromImg:'de tu foto',aiMade:'La IA compuso la música',aiH1:'La IA compuso esto con tus palabras.',aiH1i:'La IA compuso esto con tu foto.',aiH1n:'Música de tus palabras y tus fotos.',aiH2:'¿Quieres más?',
forGood:'para siempre',m12:'12 meses',s1s:'24 pintores, 15 compositores',s2s:'30 piezas IA al día',aiLead:'El AI Pass es un complemento de Pro. Justo después de comprar Pro, lo añades con un toque.',subAi:'Después te ofrecemos el AI Pass · nada se renueva solo',
haveK:'✓ Ya tienes Pro',passH1:'Añade el AI Pass.',passH2:'Música de tus palabras.',f1:'30 piezas y melodías al día',f1s:', 500 en 12 meses',f2:'Tras 12 meses el AI Pass termina,',f2s:' nada se renueva solo',f3:'Pro sigue siendo tuyo para siempre',ctaPass:'Añadir el AI Pass',ctaPassS:'{p} · por 12 meses',
renK:'Tu AI Pass · hasta el {d}',renSoon:'Tu AI Pass termina en {n} días.',renRun:'Tu AI Pass dura hasta el {d}.',renEnd:'Tu AI Pass ha terminado.',renH2:'Pro sigue siendo tuyo.',
rf1:'Otro año: ',rf1b:'30 piezas y melodías al día',rf1s:', 500 en total',rf2:'El año nuevo se suma ',rf2b:'al final',rf2s:' — hasta el {d}, no pierdes nada',rf2e:'El año nuevo empieza el día del pago — hasta el {d}',rf3:'Pagas una vez, ',rf3b:'nada se renueva solo',rf4:'Si no renuevas, el AI Pass termina — pintores, fusiones, Jam y todo Pro se quedan',
ctaRen:'AI Pass por otro año',ctaRenS:'{p} · hasta el {d}',later:'Ahora no',
doneK:'✓ Listo',doneH1:'Pro es tuyo.',doneH2:'Para siempre.',doneLead:'Los 24 pintores, las fusiones, la Jam y los 15 compositores están desbloqueados.',offH:'¿Añadir también el AI Pass?',offS:'Escribe un estado de ánimo o da una foto, la IA compone música y tus pintores la pintan. 30 piezas y melodías al día, 12 meses. Nada se renueva solo.',laterPaint:'Ahora no — a pintar',
passOkH:'El AI Pass está activo',passOkS:'Hasta 30 piezas y melodías IA al día, durante 12 meses.'},
PT:{sndH:'instrumentos e um som afinado',sndS:'O piano, o Rhodes e o Analógico tocam também no Free. O Pro junta o Órgão B3, um órgão de tubos verdadeiro e um vibrafone verdadeiro. E afinas cada instrumento com o dedo: do lo-fi ao brilhante, de uma sala seca a uma catedral, com eco.',kSong:'Sua música · {t}',kImg:'Sua imagem · {t}',h1a:'Uma música.',h1b:'{m} milhões de pinturas.',
rowFree:'9 pintores, swipe sem fim',rowPro:'24 pintores, swipe sem fim',rowFu:'2–4 pintores juntos numa só pintura',rowBook:'O Livro da Música Dourada, 9 idiomas',rowBookN:'14 capítulos',bookIn:'+ O Livro da Música Dourada incluído',bookInS:'14 capítulos · 9 idiomas',bookAlone:'em separado',
chFu:'Fusão',chFuS:'2–4 pintores em 1 pintura',chJam:'Jam',chJamS:'2–4 compositores tocam sua foto',chA3S:'para a parede, sem marca d’água',more:'Veja tudo o que você ganha ↓',
fuH:'Fusão — de 2 a 4 pintores numa pintura',fuS:'Escolha pintores e eles pintam sua música juntos.',fuStyles:'Uma música nos 3 jeitos de fundir:',
stA:'Colagem',stAs:'cada um à sua maneira',stE:'Síntese',stEs:'uma obra em comum',stG:'Gênese',stGs:'um artista novo dos seus genes',
bigN:'pinturas diferentes de uma só música: 2–4 dos 24 pintores, a versão de cada um e 3 jeitos de fundir',
jamH:'Jam — de 2 a 4 compositores de uma vez',jamS:'O Paintiano também funciona ao contrário: transforma uma foto em música. Numa Jam, de 2 a 4 compositores a tocam juntos. O Pro soma 12 compositores aos 3 que você tem.',photo:'sua foto',haveC:'{x}: você já tem',
wallH:'Sua música na parede',wallS:'Exportação A3 sem marca d’água — pronta para imprimir.',wallN:'3 músicas',
pntH:'pintores',pntS:'Por exemplo estes — cada um pinta sua música do seu jeito.',varH:'versões de cada um',varS:'Deslize para o lado e {a} a pinta de novo — diferente.',dotsFree:'Free {n} pintores + pintor do dia (um diferente a cada dia)',
palH:'Paleta própria',palS:'Cada uma das 12 notas tem sua cor. No Pro você as define do seu jeito.',
all:'Tudo isso',once:'Uma vez. E é seu para sempre.',why:'Para cada música e cada foto que você abrir. Sem mensalidade, nada se renova sozinho.',
t1:'Sem assinatura',t1s:'você paga uma vez',t2a:'Pago pela App Store',t2g:'Pago pelo Google Play',t2s:'restaure num aparelho novo',t2w:'14 dias para ter o dinheiro de volta',t2ws:'com um toque no app',t3:'De 2 a 4 juntos',t3s:'pintores numa pintura, compositores numa foto',t4:'Projeto independente',t4s:'feito por uma só pessoa',
addH:'Depois você pode adicionar o AI Pass',addS:'Um complemento do Pro: escreva um clima ou dê uma foto, a IA compõe a música e ela se pinta sozinha. {p} por 12 meses, nada se renova sozinho.',
write:'você escreve',aiComp:'↓ a IA compõe a música',aiPaint:'↓ e ela se pinta sozinha',demoQ:'café da manhã na varanda',
m1:'Clima em palavras',m1s:'escreva algumas palavras, a IA compõe a música e ela se pinta sozinha',m2:'Clima de uma foto',m2s:'a IA escreve uma peça a partir do clima da sua foto',m3:'Atmosfera',m3s:'a IA sente a atmosfera da foto e a acrescenta à música que toca da sua foto',m4:'Melodia',m4s:'a IA acrescenta uma melodia à música que toca da sua foto',
haveKey:'Tenho uma chave',cmp:'Comparar Free e Pro',ctaPro:'Desbloquear o Pro',ctaProS:'{p} · uma vez, para sempre',subA:'Sem assinatura · pago pela App Store',subG:'Sem assinatura · pago pelo Google Play',subW:'Sem assinatura · 14 dias para ter o dinheiro de volta',
pK:'{n} versões · uma música',pH1:'É assim que {a} a pinta.',pH2:'E mais {n} esperam.',pLead:'No Pro você tem os 24 pintores. E eles também pintam juntos — de 2 a 4 numa pintura.',cap:'{a} · sua música',
fK:'Fusão · de 2 a 4 pintores de uma vez',fH1:'{a} e {b}.',fH2:'Juntos na sua música.',fLead:'Escolha de 2 a 4 pintores e um de 3 jeitos de se fundirem. De uma música, mais de {m} milhões de pinturas.',
aiK:'Seu teste grátis com IA',aiWrote:'você escreveu',aiFromImg:'da sua foto',aiMade:'A IA compôs a música',aiH1:'A IA compôs isto com as suas palavras.',aiH1i:'A IA compôs isto com a sua foto.',aiH1n:'Música das suas palavras e fotos.',aiH2:'Quer mais?',
forGood:'para sempre',m12:'12 meses',s1s:'24 pintores, 15 compositores',s2s:'30 peças de IA por dia',aiLead:'O AI Pass é um complemento do Pro. Logo depois de comprar o Pro, você o adiciona com um toque.',subAi:'Depois oferecemos o AI Pass · nada se renova sozinho',
haveK:'✓ Você já tem o Pro',passH1:'Adicione o AI Pass.',passH2:'Música das suas palavras.',f1:'30 peças e melodias por dia',f1s:', 500 em 12 meses',f2:'Depois de 12 meses o AI Pass termina,',f2s:' nada se renova sozinho',f3:'O Pro continua seu para sempre',ctaPass:'Adicionar o AI Pass',ctaPassS:'{p} · por 12 meses',
renK:'Seu AI Pass · até {d}',renSoon:'Seu AI Pass termina em {n} dias.',renRun:'Seu AI Pass vale até {d}.',renEnd:'Seu AI Pass terminou.',renH2:'O Pro continua seu.',
rf1:'Mais um ano: ',rf1b:'30 peças e melodias por dia',rf1s:', 500 no total',rf2:'O ano novo é somado ',rf2b:'no fim',rf2s:' — até {d}, você não perde nada',rf2e:'O ano novo começa no dia do pagamento — até {d}',rf3:'Você paga uma vez, ',rf3b:'nada se renova sozinho',rf4:'Se não renovar, o AI Pass termina — pintores, fusões, Jam e tudo do Pro continuam',
ctaRen:'AI Pass por mais um ano',ctaRenS:'{p} · até {d}',later:'Agora não',
doneK:'✓ Pronto',doneH1:'O Pro é seu.',doneH2:'Para sempre.',doneLead:'Os 24 pintores, as fusões, a Jam e os 15 compositores estão desbloqueados.',offH:'Adicionar também o AI Pass?',offS:'Escreva um clima ou dê uma foto, a IA compõe a música e seus pintores a pintam. 30 peças e melodias por dia, 12 meses. Nada se renova sozinho.',laterPaint:'Agora não — vamos pintar',
passOkH:'O AI Pass está ativo',passOkS:'Até 30 peças e melodias de IA por dia, durante 12 meses.'},
ja:{sndH:'つの楽器と、細かく調整できる音',sndS:'ピアノ、ローズ、アナログは Free でも弾けます。Pro では B3 オルガン、本物のパイプオルガン、本物のビブラフォンが加わります。どの楽器も指で調整できます：lo-fi から明るい音まで、響かない部屋から大聖堂まで、エコーも。',kSong:'あなたの曲 · {t}',kImg:'あなたの画像 · {t}',h1a:'ひとつの曲。',h1b:'{m}枚の絵。',
rowFree:'画家9人、スワイプは無限',rowPro:'画家24人、スワイプは無限',rowFu:'2〜4人の画家が1枚の絵をいっしょに',rowBook:'黄金の音楽の書・9言語',rowBookN:'全14章',bookIn:'+ 黄金の音楽の書つき',bookInS:'全14章・9言語',bookAlone:'単品',
chFu:'フュージョン',chFuS:'2〜4人の画家で1枚の絵',chJam:'ジャム',chJamS:'2〜4人の作曲家があなたの写真を演奏',chA3S:'壁に飾れる、透かしなし',more:'手に入るものをすべて見る ↓',
fuH:'フュージョン — 1枚の絵に2〜4人の画家',fuS:'画家を選ぶと、あなたの曲をいっしょに描きます。',fuStyles:'1曲を3つの融合のしかたで：',
stA:'コラージュ',stAs:'それぞれのやり方で',stE:'合成',stEs:'ひとつの共同作品',stG:'創生',stGs:'遺伝子から生まれた新しい作家',
bigN:'通りの異なる絵がひとつの曲から：24人から2〜4人、それぞれの表現、3つの融合のしかた',
jamH:'ジャム — 2〜4人の作曲家がいっしょに',jamS:'Paintianoは逆もできます。写真を音楽にします。ジャムでは2〜4人の作曲家がいっしょに演奏します。Proなら、今の3人に12人の作曲家が加わります。',photo:'あなたの写真',haveC:'{x}はもう使えます',
wallH:'あなたの曲を壁に',wallS:'透かしなしのA3書き出し — そのまま印刷できます。',wallN:'3曲',
pntH:'人の画家',pntS:'たとえばこの画家たち — それぞれのやり方であなたの曲を描きます。',varH:'つの表現、ひとりずつ',varS:'横にスワイプすると、{a}がもう一度描きます — 別のやり方で。',dotsFree:'Free 画家{n}人 + 今日の画家（毎日ちがう画家）',
palH:'自分のパレット',palS:'12の音にはそれぞれ色があります。Proでは自分の好みに設定できます。',
all:'これがすべて',once:'一度だけ。ずっとあなたのもの。',why:'これから開くすべての曲と写真に。月額払いなし、自動更新もありません。',
t1:'サブスクなし',t1s:'支払いは一度だけ',t2a:'App Storeで支払い',t2g:'Google Playで支払い',t2s:'新しい端末で復元できます',t2w:'14日以内なら返金',t2ws:'アプリでワンタップ',t3:'2〜4人いっしょに',t3s:'絵には画家、写真には作曲家',t4:'インディープロジェクト',t4s:'ひとりで作っています',
addH:'あとからAI Passを追加できます',addS:'Proの追加機能：ムードを書くか写真を渡すと、AIが音楽を作り、それが絵になります。12か月で{p}、自動更新はありません。',
write:'書く',aiComp:'↓ AIが音楽を作る',aiPaint:'↓ それが絵になる',demoQ:'バルコニーの朝のコーヒー',
m1:'言葉でムード',m1s:'いくつか言葉を書くと、AIが音楽を作り、それが絵になります',m2:'写真からムード',m2s:'AIが写真のムードから曲を書きます',m3:'アトモスフィア',m3s:'AIが写真の雰囲気を感じとり、写真から流れる音楽に加えます',m4:'メロディー',m4s:'AIが写真から流れる音楽にメロディーを加えます',
haveKey:'キーを持っています',cmp:'FreeとProをくらべる',ctaPro:'Proを解放',ctaProS:'{p} · 一度だけ、ずっと',subA:'サブスクなし · App Storeで支払い',subG:'サブスクなし · Google Playで支払い',subW:'サブスクなし · 14日以内なら返金',
pK:'{n}つの表現 · ひとつの曲',pH1:'{a}ならこう描きます。',pH2:'あと{n}人が待っています。',pLead:'Proでは24人の画家すべてが使えます。いっしょに描くこともできます — 1枚の絵に2〜4人。',cap:'{a} · あなたの曲',
fK:'フュージョン · 2〜4人の画家がいっしょに',fH1:'{a}と{b}。',fH2:'あなたの曲をいっしょに。',fLead:'2〜4人の画家と、3つの融合のしかたからひとつを選びます。ひとつの曲から{m}枚以上の絵。',
aiK:'AIの無料おためし',aiWrote:'あなたが書いた言葉',aiFromImg:'あなたの写真から',aiMade:'AIが作った音楽',aiH1:'あなたの言葉からAIが作りました。',aiH1i:'あなたの写真からAIが作りました。',aiH1n:'あなたの言葉と写真から音楽を。',aiH2:'もっと作りたい？',
forGood:'ずっと',m12:'12か月',s1s:'画家24人、作曲家15人',s2s:'1日30曲のAI作曲',aiLead:'AI PassはProの追加機能です。Proを買ったあと、ワンタップで追加できます。',subAi:'そのあとAI Passをご案内します · 自動更新なし',
haveK:'✓ Proをお持ちです',passH1:'AI Passを追加。',passH2:'あなたの言葉から音楽を。',f1:'1日30曲とメロディー',f1s:'、12か月で合計500',f2:'12か月でAI Passは終わり、',f2s:'自動更新はありません',f3:'Proはずっとあなたのもの',ctaPass:'AI Passを追加',ctaPassS:'{p} · 12か月',
renK:'あなたのAI Pass · {d}まで',renSoon:'AI Passはあと{n}日で終わります。',renRun:'AI Passは{d}まで使えます。',renEnd:'AI Passは終了しました。',renH2:'Proはずっとあなたのもの。',
rf1:'もう1年：',rf1b:'1日30曲とメロディー',rf1s:'、合計500',rf2:'新しい1年は',rf2b:'今の期間のあと',rf2s:'に追加 — {d}まで、なにも失いません',rf2e:'新しい1年は支払いの日から — {d}まで',rf3:'支払いは一度だけ、',rf3b:'自動更新はありません',rf4:'延長しなければAI Passは終わります — 画家、フュージョン、ジャムなどProのすべてはそのまま',
ctaRen:'AI Passをもう1年',ctaRenS:'{p} · {d}まで',later:'今はしない',
doneK:'✓ 完了',doneH1:'Proはあなたのもの。',doneH2:'ずっと。',doneLead:'24人の画家、フュージョン、ジャム、15人の作曲家がすべて使えます。',offH:'AI Passも追加しますか？',offS:'ムードを書くか写真を渡すと、AIが音楽を作り、あなたの画家たちがそれを描きます。1日30曲とメロディー、12か月。自動更新はありません。',laterPaint:'今はしない — 描こう',
passOkH:'AI Passが有効になりました',passOkS:'1日最大30曲とメロディーのAI作曲、12か月。'},
zh:{sndH:'件乐器，加上细调的声音',sndS:'钢琴、Rhodes 和模拟合成器在 Free 里也能弹。Pro 加入 B3 风琴、真实的管风琴和真实的颤音琴。每件乐器都能用手指细调：从 lo-fi 到明亮，从干燥的小房间到大教堂，还有回声。',kSong:'你的歌 · {t}',kImg:'你的图片 · {t}',h1a:'一首歌。',h1b:'{m}幅画。',
rowFree:'9 位画家，无限滑动',rowPro:'24 位画家，无限滑动',rowFu:'2–4 位画家合画一幅',rowBook:'《金色音乐之书》，9 种语言',rowBookN:'14 章',bookIn:'+ 含《金色音乐之书》',bookInS:'14 章 · 9 种语言',bookAlone:'单独购买',
chFu:'融合',chFuS:'2–4 位画家画 1 幅画',chJam:'Jam',chJamS:'2–4 位作曲家演奏你的照片',chA3S:'挂上墙，无水印',more:'看看你能得到的一切 ↓',
fuH:'融合 — 一幅画 2 到 4 位画家',fuS:'选好画家，他们一起画你的歌。',fuStyles:'同一首歌，3 种融合方式：',
stA:'拼贴',stAs:'各展所长',stE:'合成',stEs:'一件共同的作品',stG:'创生',stGs:'由基因诞生的新艺术家',
bigN:'种不同的画，来自一首歌：24 位画家中选 2–4 位，每位的画法，再加 3 种融合方式',
jamH:'Jam — 2 到 4 位作曲家同时演奏',jamS:'Paintiano 也能反过来：把照片变成音乐。在 Jam 里，2 到 4 位作曲家一起演奏它。Pro 在你已有的 3 位之外再加 12 位作曲家。',photo:'你的照片',haveC:'{x}：你已经有了',
wallH:'把你的歌挂上墙',wallS:'A3 导出，无水印 — 可直接打印。',wallN:'3首歌',
pntH:'位画家',pntS:'比如这些 — 每位都用自己的方式画你的歌。',varH:'种画法，每位都有',varS:'左右滑动，{a} 就重画一遍 — 换一种画法。',dotsFree:'Free {n} 位画家 + 每日画家（每天不同）',
palH:'自己的调色板',palS:'12 个音各有颜色。在 Pro 里你可以按自己的喜好设定。',
all:'这一切',once:'一次付款。永远属于你。',why:'适用于你打开的每一首歌和每一张照片。没有月费，也不会自动续费。',
t1:'无订阅',t1s:'只付一次',t2a:'通过 App Store 支付',t2g:'通过 Google Play 支付',t2s:'换新设备可恢复',t2w:'14 天内可退款',t2ws:'在应用里一键完成',t3:'2 到 4 位一起',t3s:'画家合画一幅，作曲家合奏一张照片',t4:'独立项目',t4s:'由一个人制作',
addH:'之后可以加上 AI Pass',addS:'Pro 的附加功能：写下一种心情或给一张照片，AI 作曲，音乐自己画出来。12 个月 {p}，不会自动续费。',
write:'你写下',aiComp:'↓ AI 作曲',aiPaint:'↓ 音乐自己画出来',demoQ:'阳台上的早晨咖啡',
m1:'用文字写心情',m1s:'写几个词，AI 作曲，音乐自己画出来',m2:'照片里的心情',m2s:'AI 按照片的心情写一首曲子',m3:'氛围',m3s:'AI 感受照片的氛围，把它加进照片奏出的音乐里',m4:'旋律',m4s:'AI 为照片奏出的音乐加上一段旋律',
haveKey:'我有密钥',cmp:'比较 Free 和 Pro',ctaPro:'解锁 Pro',ctaProS:'{p} · 一次付款，永久拥有',subA:'无订阅 · 通过 App Store 支付',subG:'无订阅 · 通过 Google Play 支付',subW:'无订阅 · 14 天内可退款',
pK:'{n} 种画法 · 一首歌',pH1:'{a} 这样画它。',pH2:'还有 {n} 位在等你。',pLead:'Pro 有全部 24 位画家。他们还能合画 — 一幅画 2 到 4 位。',cap:'{a} · 你的歌',
fK:'融合 · 2 到 4 位画家同时',fH1:'{a} 和 {b}。',fH2:'一起画你的歌。',fLead:'选 2 到 4 位画家，再从 3 种融合方式中选一种。一首歌，超过 {m} 幅画。',
aiK:'你的 AI 免费试用',aiWrote:'你写下的',aiFromImg:'来自你的照片',aiMade:'AI 作的曲',aiH1:'这是 AI 根据你的文字作的。',aiH1i:'这是 AI 根据你的照片作的。',aiH1n:'用你的文字和照片作曲。',aiH2:'还想要更多？',
forGood:'永久',m12:'12 个月',s1s:'24 位画家，15 位作曲家',s2s:'每天 30 首 AI 作曲',aiLead:'AI Pass 是 Pro 的附加功能。买下 Pro 之后，一键就能加上。',subAi:'之后我们会提供 AI Pass · 不会自动续费',
haveK:'✓ 你已拥有 Pro',passH1:'加上 AI Pass。',passH2:'用你的文字作曲。',f1:'每天 30 首曲子和旋律',f1s:'，12 个月共 500 首',f2:'12 个月后 AI Pass 结束，',f2s:'不会自动续费',f3:'Pro 永远属于你',ctaPass:'加上 AI Pass',ctaPassS:'{p} · 12 个月',
renK:'你的 AI Pass · 到 {d}',renSoon:'你的 AI Pass 还有 {n} 天结束。',renRun:'你的 AI Pass 有效期到 {d}。',renEnd:'你的 AI Pass 已结束。',renH2:'Pro 仍然属于你。',
rf1:'再一年：',rf1b:'每天 30 首曲子和旋律',rf1s:'，共 500 首',rf2:'新的一年',rf2b:'接在最后',rf2s:' — 到 {d}，什么都不损失',rf2e:'新的一年从付款当天开始 — 到 {d}',rf3:'只付一次，',rf3b:'不会自动续费',rf4:'不续期的话 AI Pass 会结束 — 画家、融合、Jam 和 Pro 的一切都保留',
ctaRen:'AI Pass 再续一年',ctaRenS:'{p} · 到 {d}',later:'以后再说',
doneK:'✓ 完成',doneH1:'Pro 是你的了。',doneH2:'永远。',doneLead:'全部 24 位画家、融合、Jam 和 15 位作曲家都已解锁。',offH:'也加上 AI Pass 吗？',offS:'写下一种心情或给一张照片，AI 作曲，你的画家们把它画出来。每天 30 首曲子和旋律，12 个月。不会自动续费。',laterPaint:'以后再说 — 去画画',
passOkH:'AI Pass 已开启',passOkS:'每天最多 30 首 AI 曲子和旋律，为期 12 个月。'},
zhTW:{sndH:'件樂器，加上細調的聲音',sndS:'鋼琴、Rhodes 和類比合成器在 Free 裡也能彈。Pro 加入 B3 風琴、真實的管風琴和真實的顫音琴。每件樂器都能用手指細調：從 lo-fi 到明亮，從乾燥的小房間到大教堂，還有回聲。',kSong:'你的歌 · {t}',kImg:'你的圖片 · {t}',h1a:'一首歌。',h1b:'{m}幅畫。',
rowFree:'9 位畫家，無限滑動',rowPro:'24 位畫家，無限滑動',rowFu:'2–4 位畫家合畫一幅',rowBook:'《金色音樂之書》，9 種語言',rowBookN:'14 章',bookIn:'+ 含《金色音樂之書》',bookInS:'14 章 · 9 種語言',bookAlone:'單獨購買',
chFu:'融合',chFuS:'2–4 位畫家畫 1 幅畫',chJam:'Jam',chJamS:'2–4 位作曲家演奏你的照片',chA3S:'掛上牆，無浮水印',more:'看看你能得到的一切 ↓',
fuH:'融合 — 一幅畫 2 到 4 位畫家',fuS:'選好畫家，他們一起畫你的歌。',fuStyles:'同一首歌，3 種融合方式：',
stA:'拼貼',stAs:'各展所長',stE:'合成',stEs:'一件共同的作品',stG:'創生',stGs:'由基因誕生的新藝術家',
bigN:'種不同的畫，來自一首歌：24 位畫家中選 2–4 位，每位的畫法，再加 3 種融合方式',
jamH:'Jam — 2 到 4 位作曲家同時演奏',jamS:'Paintiano 也能反過來：把照片變成音樂。在 Jam 裡，2 到 4 位作曲家一起演奏它。Pro 在你已有的 3 位之外再加 12 位作曲家。',photo:'你的照片',haveC:'{x}：你已經有了',
wallH:'把你的歌掛上牆',wallS:'A3 匯出，無浮水印 — 可直接列印。',wallN:'3首歌',
pntH:'位畫家',pntS:'例如這些 — 每位都用自己的方式畫你的歌。',varH:'種畫法，每位都有',varS:'左右滑動，{a} 就重畫一遍 — 換一種畫法。',dotsFree:'Free {n} 位畫家 + 每日畫家（每天不同）',
palH:'自己的調色盤',palS:'12 個音各有顏色。在 Pro 裡你可以照自己的喜好設定。',
all:'這一切',once:'一次付款。永遠屬於你。',why:'適用於你打開的每一首歌和每一張照片。沒有月費，也不會自動續訂。',
t1:'無訂閱',t1s:'只付一次',t2a:'透過 App Store 付款',t2g:'透過 Google Play 付款',t2s:'換新裝置可恢復',t2w:'14 天內可退款',t2ws:'在 App 裡一鍵完成',t3:'2 到 4 位一起',t3s:'畫家合畫一幅，作曲家合奏一張照片',t4:'獨立專案',t4s:'由一個人製作',
addH:'之後可以加上 AI Pass',addS:'Pro 的附加功能：寫下一種心情或給一張照片，AI 作曲，音樂自己畫出來。12 個月 {p}，不會自動續訂。',
write:'你寫下',aiComp:'↓ AI 作曲',aiPaint:'↓ 音樂自己畫出來',demoQ:'陽台上的早晨咖啡',
m1:'用文字寫心情',m1s:'寫幾個詞，AI 作曲，音樂自己畫出來',m2:'照片裡的心情',m2s:'AI 依照片的心情寫一首曲子',m3:'氛圍',m3s:'AI 感受照片的氛圍，把它加進照片奏出的音樂裡',m4:'旋律',m4s:'AI 為照片奏出的音樂加上一段旋律',
haveKey:'我有金鑰',cmp:'比較 Free 和 Pro',ctaPro:'解鎖 Pro',ctaProS:'{p} · 一次付款，永久擁有',subA:'無訂閱 · 透過 App Store 付款',subG:'無訂閱 · 透過 Google Play 付款',subW:'無訂閱 · 14 天內可退款',
pK:'{n} 種畫法 · 一首歌',pH1:'{a} 這樣畫它。',pH2:'還有 {n} 位在等你。',pLead:'Pro 有全部 24 位畫家。他們還能合畫 — 一幅畫 2 到 4 位。',cap:'{a} · 你的歌',
fK:'融合 · 2 到 4 位畫家同時',fH1:'{a} 和 {b}。',fH2:'一起畫你的歌。',fLead:'選 2 到 4 位畫家，再從 3 種融合方式中選一種。一首歌，超過 {m} 幅畫。',
aiK:'你的 AI 免費試用',aiWrote:'你寫下的',aiFromImg:'來自你的照片',aiMade:'AI 作的曲',aiH1:'這是 AI 根據你的文字作的。',aiH1i:'這是 AI 根據你的照片作的。',aiH1n:'用你的文字和照片作曲。',aiH2:'還想要更多？',
forGood:'永久',m12:'12 個月',s1s:'24 位畫家，15 位作曲家',s2s:'每天 30 首 AI 作曲',aiLead:'AI Pass 是 Pro 的附加功能。買下 Pro 之後，一鍵就能加上。',subAi:'之後我們會提供 AI Pass · 不會自動續訂',
haveK:'✓ 你已擁有 Pro',passH1:'加上 AI Pass。',passH2:'用你的文字作曲。',f1:'每天 30 首曲子和旋律',f1s:'，12 個月共 500 首',f2:'12 個月後 AI Pass 結束，',f2s:'不會自動續訂',f3:'Pro 永遠屬於你',ctaPass:'加上 AI Pass',ctaPassS:'{p} · 12 個月',
renK:'你的 AI Pass · 到 {d}',renSoon:'你的 AI Pass 還有 {n} 天結束。',renRun:'你的 AI Pass 有效期到 {d}。',renEnd:'你的 AI Pass 已結束。',renH2:'Pro 仍然屬於你。',
rf1:'再一年：',rf1b:'每天 30 首曲子和旋律',rf1s:'，共 500 首',rf2:'新的一年',rf2b:'接在最後',rf2s:' — 到 {d}，什麼都不損失',rf2e:'新的一年從付款當天開始 — 到 {d}',rf3:'只付一次，',rf3b:'不會自動續訂',rf4:'不續期的話 AI Pass 會結束 — 畫家、融合、Jam 和 Pro 的一切都保留',
ctaRen:'AI Pass 再續一年',ctaRenS:'{p} · 到 {d}',later:'以後再說',
doneK:'✓ 完成',doneH1:'Pro 是你的了。',doneH2:'永遠。',doneLead:'全部 24 位畫家、融合、Jam 和 15 位作曲家都已解鎖。',offH:'也加上 AI Pass 嗎？',offS:'寫下一種心情或給一張照片，AI 作曲，你的畫家們把它畫出來。每天 30 首曲子和旋律，12 個月。不會自動續訂。',laterPaint:'以後再說 — 去畫畫',
passOkH:'AI Pass 已開啟',passOkS:'每天最多 30 首 AI 曲子和旋律，為期 12 個月。'},
};

// ─── The paywall's sheet (Dec 2026) ───────────────────────────────────────────
// One scrolling page with the gold button always at the bottom. Every picture on it is the piece in hand (else the
// Promenade) painted on the device: the painters, a painter's variants, fusions, the fusion styles, the same fusion
// framed on a wall. Pro is sold here; the AI Pass (12 months of AI) only to someone who has Pro.
//   sit 'main'  the general page (its top: the wall of paintings · a locked painter · a fusion)
//       'ai'    a Free user whose free AI try is used up — the piece AI made, then Pro → AI Pass in two steps
//       'pass'  Pro, no AI Pass — what the AI Pass does
//       'renew' an AI Pass running or ended — another year, added at the end
//       'done'  Pro just bought — and the AI Pass offered once
const PW_FREE = ['picasso','pollock','kusama','kandinsky','gold','bulge','spiral','pop','monet'];
const PW_LOCK = ['hokusai','matisse','rothko','miro','klee','mondrian','lichtenstein','delaunay','thomas','mitchell','wave','arcs','bloom','bauhaus','raffel'];
const PW_GRID = ['delaunay','klee','miro','rothko','raffel','lichtenstein','mondrian','wave','thomas','hokusai'];   // the 15's examples (Matisse is never shown here: his call, Dec 2026)
const PW_WALL = [['bloom','hokusai','lichtenstein','kusama','rothko','miro','klee'],['mondrian','delaunay','F:hp','thomas','F:hpE','wave','arcs'],['monet','F:kks','raffel','F:lkb','pop','kandinsky','pollock']];
const PW_FU = {
  hp:  { keys:['hokusai','pollock'], phs:[1,0], fs:'G', rv:7, pal:'kontra' },   // the one he picked (a Genesis in Kontra)
  hpE: { keys:['hokusai','pollock'], phs:[1,0], fs:'E', rv:7, pal:'spectral' },
  kks: { keys:['klee','kusama','spiral'], phs:[0,0,0], fs:'E', rv:7, pal:'spectral' },
  lkb: { keys:['lichtenstein','kandinsky','bloom'], phs:[0,1,0], fs:'E', rv:7, pal:'spectral' },
};
const PW_NAME = { gold:'Klimt', spiral:'af Klint', pop:'Haring', bulge:'Vasarely', arcs:'Stella', bloom:'Sam Francis', wave:'Bridget Riley', thomas:'Alma Thomas', mitchell:'Joan Mitchell',
  raffel:'RafFel', bauhaus:'Bauhaus', hokusai:'Hokusai', lichtenstein:'Lichtenstein', klee:'Klee', delaunay:'Delaunay', mondrian:'Mondrian', miro:'Miró', rothko:'Rothko', kusama:'Kusama',
  kandinsky:'Kandinsky', picasso:'Picasso', pollock:'Pollock', monet:'Monet', matisse:'Matisse' };
const PW_CN = { bach:'J. S. Bach', beethoven:'Beethoven', mozart:'Mozart', debussy:'Debussy', rachmaninov:'Rachmaninov', tchaikovsky:'Tchaikovsky', schubert:'Schubert', einaudi:'Einaudi',
  hisaishi:'Hisaishi', yiruma:'Yiruma', glass:'Philip Glass', vine:'Carl Vine', chopin:'Chopin', satie:'Satie', gershwin:'Gershwin' };
const PW_LOCALE = { EN:'en', SK:'sk', DE:'de', FR:'fr', ES:'es', PT:'pt-BR', ja:'ja', zh:'zh-CN', zhTW:'zh-TW' };
const PW_IMG = new Map();   // song|picture → data URL ('' = could not paint) — kept while the app is open
const _pwVN = (k) => (typeof ARTIST_VARIANT_N !== 'undefined' && ARTIST_VARIANT_N[k]) || 8;
// how many painters on Free and on Pro (a painter alone paints without end on both, 29 Dec 2026) — and how many fusions — 2 to 4 of the 24, each in any of
// its variants, in 3 styles (the elementary sums of the variant counts, 2nd to 4th)
function pwCounts() {
  let e1 = 0, e2 = 0, e3 = 0, e4 = 0;
  for (const k of PW_FREE.concat(PW_LOCK)) { const x = _pwVN(k); e4 += e3 * x; e3 += e2 * x; e2 += e1 * x; e1 += x; }
  return { free: PW_FREE.length, solo: PW_FREE.length + PW_LOCK.length, fu: (e2 + e3 + e4) * 3 };
}
function pwMil(L, n) {   // the millions as the sentence wants them
  const m = Math.floor(n / 1e6);
  if (L === 'ja') return Math.floor(n / 1e8) + '億' + (Math.floor((n % 1e8) / 1e6) * 100) + '万';
  if (L === 'zh') return (n / 1e8).toFixed(2) + '亿';
  if (L === 'zhTW') return (n / 1e8).toFixed(2) + '億';
  if (L === 'SK') return m + ' miliónov';
  if (L === 'DE') return m + ' Millionen';
  if (L === 'EN') return m + ' million';
  return String(m);   // FR · ES · PT: "millions de", "millones de", "milhões de" stand in the sentence
}
function pwMilShort(L, n) {
  const m = Math.floor(n / 1e6), y = (n / 1e8).toFixed(2);
  return ({ EN: m + 'M', SK: m + ' mil.', DE: m + ' Mio.', FR: m + ' M', ES: m + ' M', PT: m + ' mi', ja: y + '億', zh: y + '亿', zhTW: y + '億' })[L] || (m + 'M');
}
function pwFmt(L, n) { try { return new Intl.NumberFormat(PW_LOCALE[L] || 'en').format(n); } catch (_) { return String(n); } }
// the price before the store / Paddle has told it: written the way the language writes euros
// ── The gift (Dec 2026): texts of the gift window and of the card, 9 languages.
const GF_TX = {
  EN: { btn: 'Buy as a gift', h: 'Gift', s: 'Pro for good + 12 months of AI. The AI year starts when they open the gift.', to: 'To (name)', toPh: 'e.g. Mum', mail: 'Their e-mail (optional)', mailPh: 'name@…',
        noteS: 'You get the gift card: send it, print it, or give it any way you like.', noteW: 'The gift card with the key comes to your e-mail: send it, print it, or give it any way you like.', go: 'Give · {p}',
        okH: 'The gift is ready', okS: 'Send the card or save it. The key works in the app and on paintiano.app.', mailed: 'We also e-mailed it to them.', send: 'Send', save: 'Save picture', copy: 'Copy key', copied: 'Copied',
        webH: 'Thank you!', webS: 'The gift card with the key is on its way to your e-mail.', back: 'Back',
        cFor: 'A gift for you', cForN: '{to}, a gift for you', c1: 'Paintiano Pro', c2: '+ 12 months of AI', cTag: 'Music that paints. For good, no subscription.', cPath: 'Paintiano → Menu ⌄ → Paintiano Pro → I have a key',
        shareTx: 'A gift for you: Paintiano Pro + 12 months of AI. Key: {k} · paintiano.app', key: 'Key' },
  SK: { btn: 'Kúpiť ako darček', h: 'Darček', s: 'Pro navždy + 12 mesiacov AI. Rok AI sa začne, keď si darček otvorí.', to: 'Komu (meno)', toPh: 'napr. Mama', mail: 'Jeho e-mail (nepovinné)', mailPh: 'meno@…',
        noteS: 'Dostaneš darčekovú kartu: pošli ju, vytlač alebo daruj, ako chceš.', noteW: 'Darčeková karta s kľúčom ti príde e-mailom: pošli ju, vytlač alebo daruj, ako chceš.', go: 'Darovať · {p}',
        okH: 'Darček je pripravený', okS: 'Pošli kartu alebo ju ulož. Kľúč funguje v appke aj na paintiano.app.', mailed: 'Poslali sme mu ju aj e-mailom.', send: 'Poslať', save: 'Uložiť obrázok', copy: 'Kopírovať kľúč', copied: 'Skopírované',
        webH: 'Ďakujeme!', webS: 'Darčeková karta s kľúčom ti príde e-mailom.', back: 'Späť',
        cFor: 'Darček pre teba', cForN: '{to}, darček pre teba', c1: 'Paintiano Pro', c2: '+ 12 mesiacov AI', cTag: 'Hudba, ktorá maľuje. Navždy, bez predplatného.', cPath: 'Paintiano → Menu ⌄ → Paintiano Pro → Mám kľúč',
        shareTx: 'Darček pre teba: Paintiano Pro + 12 mesiacov AI. Kľúč: {k} · paintiano.app', key: 'Kľúč' },
  DE: { btn: 'Als Geschenk kaufen', h: 'Geschenk', s: 'Pro für immer + 12 Monate KI. Das KI-Jahr beginnt, wenn das Geschenk geöffnet wird.', to: 'Für (Name)', toPh: 'z. B. Mama', mail: 'Ihre/seine E-Mail (optional)', mailPh: 'name@…',
        noteS: 'Du bekommst die Geschenkkarte: schick sie, druck sie aus oder schenk sie, wie du willst.', noteW: 'Die Geschenkkarte mit dem Schlüssel kommt per E-Mail zu dir: schick sie, druck sie aus oder schenk sie, wie du willst.', go: 'Schenken · {p}',
        okH: 'Das Geschenk ist bereit', okS: 'Schick die Karte oder speichere sie. Der Schlüssel gilt in der App und auf paintiano.app.', mailed: 'Wir haben sie auch per E-Mail geschickt.', send: 'Senden', save: 'Bild speichern', copy: 'Schlüssel kopieren', copied: 'Kopiert',
        webH: 'Danke!', webS: 'Die Geschenkkarte mit dem Schlüssel kommt per E-Mail zu dir.', back: 'Zurück',
        cFor: 'Ein Geschenk für dich', cForN: '{to}, ein Geschenk für dich', c1: 'Paintiano Pro', c2: '+ 12 Monate KI', cTag: 'Musik, die malt. Für immer, ohne Abo.', cPath: 'Paintiano → Menü ⌄ → Paintiano Pro → Ich habe einen Schlüssel',
        shareTx: 'Ein Geschenk für dich: Paintiano Pro + 12 Monate KI. Schlüssel: {k} · paintiano.app', key: 'Schlüssel' },
  FR: { btn: 'Acheter en cadeau', h: 'Cadeau', s: 'Pro pour toujours + 12 mois d’IA. L’année d’IA commence quand le cadeau est ouvert.', to: 'Pour (prénom)', toPh: 'p. ex. Maman', mail: 'Son e-mail (facultatif)', mailPh: 'nom@…',
        noteS: 'Tu reçois la carte cadeau : envoie-la, imprime-la ou offre-la comme tu veux.', noteW: 'La carte cadeau avec la clé arrive dans ton e-mail : envoie-la, imprime-la ou offre-la comme tu veux.', go: 'Offrir · {p}',
        okH: 'Le cadeau est prêt', okS: 'Envoie la carte ou enregistre-la. La clé marche dans l’app et sur paintiano.app.', mailed: 'On la lui a aussi envoyée par e-mail.', send: 'Envoyer', save: 'Enregistrer l’image', copy: 'Copier la clé', copied: 'Copié',
        webH: 'Merci !', webS: 'La carte cadeau avec la clé arrive dans ton e-mail.', back: 'Retour',
        cFor: 'Un cadeau pour toi', cForN: '{to}, un cadeau pour toi', c1: 'Paintiano Pro', c2: '+ 12 mois d’IA', cTag: 'La musique qui peint. Pour toujours, sans abonnement.', cPath: 'Paintiano → Menu ⌄ → Paintiano Pro → J’ai une clé',
        shareTx: 'Un cadeau pour toi : Paintiano Pro + 12 mois d’IA. Clé : {k} · paintiano.app', key: 'Clé' },
  ES: { btn: 'Comprar como regalo', h: 'Regalo', s: 'Pro para siempre + 12 meses de IA. El año de IA empieza cuando abra el regalo.', to: 'Para (nombre)', toPh: 'p. ej. Mamá', mail: 'Su correo (opcional)', mailPh: 'nombre@…',
        noteS: 'Recibes la tarjeta regalo: envíala, imprímela o regálala como quieras.', noteW: 'La tarjeta regalo con la clave llega a tu correo: envíala, imprímela o regálala como quieras.', go: 'Regalar · {p}',
        okH: 'El regalo está listo', okS: 'Envía la tarjeta o guárdala. La clave funciona en la app y en paintiano.app.', mailed: 'También se la enviamos por correo.', send: 'Enviar', save: 'Guardar imagen', copy: 'Copiar clave', copied: 'Copiado',
        webH: '¡Gracias!', webS: 'La tarjeta regalo con la clave llega a tu correo.', back: 'Volver',
        cFor: 'Un regalo para ti', cForN: '{to}, un regalo para ti', c1: 'Paintiano Pro', c2: '+ 12 meses de IA', cTag: 'Música que pinta. Para siempre, sin suscripción.', cPath: 'Paintiano → Menú ⌄ → Paintiano Pro → Tengo una clave',
        shareTx: 'Un regalo para ti: Paintiano Pro + 12 meses de IA. Clave: {k} · paintiano.app', key: 'Clave' },
  PT: { btn: 'Comprar como presente', h: 'Presente', s: 'Pro para sempre + 12 meses de IA. O ano de IA começa quando o presente for aberto.', to: 'Para (nome)', toPh: 'ex.: Mãe', mail: 'E-mail dele/dela (opcional)', mailPh: 'nome@…',
        noteS: 'Recebes o cartão-presente: envia-o, imprime-o ou oferece-o como quiseres.', noteW: 'O cartão-presente com a chave chega ao teu e-mail: envia-o, imprime-o ou oferece-o como quiseres.', go: 'Oferecer · {p}',
        okH: 'O presente está pronto', okS: 'Envia o cartão ou guarda-o. A chave funciona na app e em paintiano.app.', mailed: 'Também o enviámos por e-mail.', send: 'Enviar', save: 'Guardar imagem', copy: 'Copiar chave', copied: 'Copiado',
        webH: 'Obrigado!', webS: 'O cartão-presente com a chave chega ao teu e-mail.', back: 'Voltar',
        cFor: 'Um presente para ti', cForN: '{to}, um presente para ti', c1: 'Paintiano Pro', c2: '+ 12 meses de IA', cTag: 'Música que pinta. Para sempre, sem assinatura.', cPath: 'Paintiano → Menu ⌄ → Paintiano Pro → Tenho uma chave',
        shareTx: 'Um presente para ti: Paintiano Pro + 12 meses de IA. Chave: {k} · paintiano.app', key: 'Chave' },
  ja: { btn: 'ギフトとして購入', h: 'ギフト', s: 'Pro はずっと + AI 12 か月。AI の 1 年はギフトを開いた日から。', to: '贈る相手（名前）', toPh: '例：ママ', mail: '相手のメール（任意）', mailPh: 'name@…',
        noteS: 'ギフトカードが届きます。送る、印刷する、好きな方法で贈ってください。', noteW: 'キー付きのギフトカードがメールで届きます。送る、印刷する、好きな方法で贈ってください。', go: '贈る · {p}',
        okH: 'ギフトの準備ができました', okS: 'カードを送るか保存してください。キーはアプリでも paintiano.app でも使えます。', mailed: '相手にもメールで送りました。', send: '送る', save: '画像を保存', copy: 'キーをコピー', copied: 'コピーしました',
        webH: 'ありがとうございます！', webS: 'キー付きのギフトカードがメールで届きます。', back: '戻る',
        cFor: 'あなたへのギフト', cForN: '{to} さん、あなたへのギフト', c1: 'Paintiano Pro', c2: '+ AI 12 か月', cTag: '絵を描く音楽。ずっと使えて、サブスクなし。', cPath: 'Paintiano → メニュー ⌄ → Paintiano Pro → キーを持っています',
        shareTx: 'あなたへのギフト：Paintiano Pro + AI 12 か月。キー：{k} · paintiano.app', key: 'キー' },
  zh: { btn: '作为礼物购买', h: '礼物', s: 'Pro 永久 + 12 个月 AI。AI 的一年从对方打开礼物时开始。', to: '送给（名字）', toPh: '例如：妈妈', mail: '对方邮箱（可选）', mailPh: 'name@…',
        noteS: '你会收到礼物卡片：发送、打印，或用任何方式送出。', noteW: '带密钥的礼物卡片会发到你的邮箱：发送、打印，或用任何方式送出。', go: '赠送 · {p}',
        okH: '礼物已准备好', okS: '发送卡片或保存。密钥在 App 和 paintiano.app 上都能用。', mailed: '我们也已发到对方邮箱。', send: '发送', save: '保存图片', copy: '复制密钥', copied: '已复制',
        webH: '谢谢！', webS: '带密钥的礼物卡片正发往你的邮箱。', back: '返回',
        cFor: '送给你的礼物', cForN: '{to}，送给你的礼物', c1: 'Paintiano Pro', c2: '+ 12 个月 AI', cTag: '会画画的音乐。永久拥有，无需订阅。', cPath: 'Paintiano → 菜单 ⌄ → Paintiano Pro → 我有密钥',
        shareTx: '送给你的礼物：Paintiano Pro + 12 个月 AI。密钥：{k} · paintiano.app', key: '密钥' },
  zhTW: { btn: '作為禮物購買', h: '禮物', s: 'Pro 永久 + 12 個月 AI。AI 的一年從對方打開禮物時開始。', to: '送給（名字）', toPh: '例如：媽媽', mail: '對方信箱（選填）', mailPh: 'name@…',
        noteS: '你會收到禮物卡片：傳送、列印，或用任何方式送出。', noteW: '附金鑰的禮物卡片會寄到你的信箱：傳送、列印，或用任何方式送出。', go: '贈送 · {p}',
        okH: '禮物已準備好', okS: '傳送卡片或儲存。金鑰在 App 和 paintiano.app 上都能用。', mailed: '我們也已寄到對方信箱。', send: '傳送', save: '儲存圖片', copy: '複製金鑰', copied: '已複製',
        webH: '謝謝！', webS: '附金鑰的禮物卡片正寄往你的信箱。', back: '返回',
        cFor: '送給你的禮物', cForN: '{to}，送給你的禮物', c1: 'Paintiano Pro', c2: '+ 12 個月 AI', cTag: '會畫畫的音樂。永久擁有，無需訂閱。', cPath: 'Paintiano → 選單 ⌄ → Paintiano Pro → 我有金鑰',
        shareTx: '送給你的禮物：Paintiano Pro + 12 個月 AI。金鑰：{k} · paintiano.app', key: '金鑰' },
};
const _GF_LANG = { EN: 'en', SK: 'sk', DE: 'de', FR: 'fr', ES: 'es', PT: 'pt', ja: 'ja', zh: 'zh', zhTW: 'zhTW' };
function gfT(L, k, o) { let v = (GF_TX[L] || GF_TX.EN)[k]; if (v == null) v = GF_TX.EN[k] || ''; if (o) for (const x in o) v = v.split('{' + x + '}').join(o[x]); return v; }
// The gift card as a picture (1080 × 1350): the painting, a dark band, the key in a gold box. → Promise<Blob>
function pfGiftCard(L, key, to) {
  return new Promise((resolve, reject) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onerror = () => reject(new Error('card image'));
    im.onload = async () => {
      try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load("600 90px 'Cormorant Garamond'"), document.fonts.load("italic 500 50px 'Cormorant Garamond'"), document.fonts.load("600 40px 'Outfit'")]).catch(() => {}); } catch (_) {}
      const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.drawImage(im, 0, 0, W, H);
      let g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, 'rgba(6,6,12,.75)'); g.addColorStop(1, 'rgba(6,6,12,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 200);
      g = x.createLinearGradient(0, 620, 0, H); g.addColorStop(0, 'rgba(6,6,12,0)'); g.addColorStop(.32, 'rgba(6,6,12,.86)'); g.addColorStop(1, 'rgba(6,6,12,.97)'); x.fillStyle = g; x.fillRect(0, 620, W, H - 620);
      const serif = "'Cormorant Garamond','Palatino Linotype',Georgia,serif", sans = "'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif";
      x.textAlign = 'center'; x.fillStyle = '#d9b45a'; x.font = '600 58px ' + serif; x.fillText('Paintiano', W / 2, 92);
      x.textAlign = 'left'; const m = 64;
      const fit = (t, f, px, maxW) => { let s = px; do { x.font = f.replace('{s}', s); if (x.measureText(t).width <= maxW) break; s -= 2; } while (s > 20); };
      const nm = String(to || '').trim(); const line0 = nm ? gfT(L, 'cForN', { to: nm }) : gfT(L, 'cFor');
      x.fillStyle = '#ffd07a'; fit(line0, 'italic 500 {s}px ' + serif, 50, W - 2 * m); x.fillText(line0, m, 860);
      x.fillStyle = '#f6f1e4'; fit(gfT(L, 'c1'), '600 {s}px ' + serif, 92, W - 2 * m); x.fillText(gfT(L, 'c1'), m, 958);
      fit(gfT(L, 'c2'), '600 {s}px ' + serif, 80, W - 2 * m); x.fillText(gfT(L, 'c2'), m, 1046);
      x.fillStyle = 'rgba(242,238,232,.82)'; fit(gfT(L, 'cTag'), '400 {s}px ' + sans, 30, W - 2 * m); x.fillText(gfT(L, 'cTag'), m, 1100);
      const bx = m, by = 1138, bw = W - 2 * m, bh = 118, r = 24;
      x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.closePath();
      x.fillStyle = 'rgba(201,168,76,.12)'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,208,122,.75)'; x.stroke();
      x.textAlign = 'center'; x.fillStyle = '#ffd07a'; fit(String(key), '700 {s}px ' + sans, 62, bw - 40); x.fillText(String(key), W / 2, by + 80);
      x.fillStyle = 'rgba(242,238,232,.6)'; fit(gfT(L, 'cPath'), '400 {s}px ' + sans, 25, W - 2 * m); x.fillText(gfT(L, 'cPath'), W / 2, 1306);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png');
    };
    im.src = '/gift/card-a.jpg';
  });
}
function pwEur(L) { return (L === 'EN' || L === 'ja' || L === 'zh' || L === 'zhTW') ? '€9.99' : '9,99 €'; }
function pwEurBook(L) { return (L === 'EN' || L === 'ja' || L === 'zh' || L === 'zhTW') ? '€4.99' : '4,99 €'; }   // the book on its own (web): its local price when Paddle gives one

function PwIm({ u, cls, style }) { return (<div className={'pw-im' + (cls ? ' ' + cls : '')} style={style}>{u ? <img src={u} alt="" /> : null}</div>); }

const PW_CSS = `
.pw-ov{position:fixed;inset:0;z-index:100000;background:rgba(2,2,6,.72);display:flex;justify-content:center;font-family:'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}
.pw-sh{position:relative;width:100%;max-width:440px;height:100%;background:#07070d;color:#e4d8bf;overflow:hidden;font-variant-numeric:lining-nums}
@media (min-width:600px){.pw-sh{border-left:1px solid rgba(214,178,92,.18);border-right:1px solid rgba(214,178,92,.18)}}
.pw-top{position:absolute;left:0;right:0;top:0;z-index:20;display:flex;justify-content:space-between;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 8px;background:linear-gradient(#07070d 55%,rgba(7,7,13,0));pointer-events:none}
.pw-top>*{pointer-events:auto}
.pw-x{width:36px;height:36px;border-radius:50%;background:rgba(10,10,16,.6);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.85);font-size:15px;display:grid;place-items:center;cursor:pointer;padding:0;font-family:inherit}
.pw-rl{font-size:13px;font-weight:500;line-height:1;color:rgba(228,216,191,.55);padding:9px 12px;border-radius:20px;background:rgba(10,10,16,.6);border:0;cursor:pointer;font-family:inherit}
.pw-rl.k{color:#f0d78a;font-size:14.5px;font-weight:600;padding:12px 14px;margin-right:-6px}
.pw-rs{background:none;border:0;margin:-12px -6px;padding:12px 6px;color:rgba(228,216,191,.7);font:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.pw-rs[disabled]{opacity:.55;cursor:default}
.pw-sc{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 150px)}
.pw-cta{position:absolute;left:0;right:0;bottom:0;z-index:30;padding:26px 16px calc(env(safe-area-inset-bottom,0px) + 14px);background:linear-gradient(rgba(7,7,13,0),rgba(7,7,13,.94) 24%,#07070d)}
.pw-btn{width:100%;height:62px;border:0;border-radius:19px;background:linear-gradient(180deg,#f3dc92,#d6b25c);color:#1d160a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-shadow:0 10px 34px rgba(214,178,92,.32),inset 0 1px 0 rgba(255,255,255,.5);cursor:pointer;font-family:inherit}
.pw-btn b{font-size:18px;font-weight:700;line-height:1.1}.pw-btn span{font-size:12.5px;font-weight:500;line-height:1;opacity:.8}
.pw-btn[disabled]{opacity:.55;cursor:default}
.pw-gift{width:100%;height:48px;margin-top:10px;border-radius:16px;border:1px solid rgba(214,60,80,.6);background:linear-gradient(180deg,rgba(120,14,34,.55),rgba(60,6,18,.7));color:#fbe9c4;font:700 15.5px/1 inherit;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:9px;cursor:pointer}
.pw-gift[disabled]{opacity:.55;cursor:default}.pw-sc.g{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 226px)}
.pw-sub{margin-top:9px;text-align:center;font-size:11.5px;line-height:1.3;color:rgba(228,216,191,.46)}
.pw-msg{margin:0 0 10px;padding:9px 12px;border-radius:12px;border:1px solid rgba(240,180,138,.35);background:rgba(240,180,138,.08);color:#f0b48a;font-size:12.5px;line-height:1.4;text-align:center}
.pw-k{font-size:10.5px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:#d6b25c}
.pw-h1{margin:10px 0 0;font:600 38px/1.02 'Cormorant Garamond','Palatino Linotype',Georgia,serif;text-wrap:balance;letter-spacing:-.005em}
.pw-h1 em{display:block;font-style:italic;color:#f0d78a}
.pw-lead{margin:12px auto 0;max-width:340px;font-size:14.5px;line-height:1.45;color:rgba(228,216,191,.72);text-wrap:pretty}
.pw-lead b{color:#e4d8bf;font-weight:600}
.pw-hd{position:relative;z-index:2;padding:0 20px;text-align:center}
.pw-wall{position:relative;height:430px;overflow:hidden}
.pw-wall .rot{position:absolute;left:-80px;right:-80px;top:84px;transform:rotate(-7deg);display:flex;flex-direction:column;gap:8px}
.pw-row{display:flex;gap:8px;animation:pwDrift 26s ease-in-out infinite alternate}
.pw-row:nth-child(1){margin-left:-30px}.pw-row:nth-child(2){margin-left:-88px;animation-direction:alternate-reverse}.pw-row:nth-child(3){margin-left:-12px}
@keyframes pwDrift{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
@media (prefers-reduced-motion:reduce){.pw-row{animation:none}}
.pw-wall:before{content:"";position:absolute;left:0;right:0;top:0;height:150px;z-index:1;background:linear-gradient(#07070d 30%,rgba(7,7,13,0))}
.pw-wall:after{content:"";position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(rgba(7,7,13,0),#07070d 88%)}
.pw-t{position:relative;flex:0 0 auto;width:102px;height:136px;border-radius:10px;overflow:hidden;background:#15131c;box-shadow:0 6px 18px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.06)}
.pw-t.fu{width:124px;box-shadow:0 0 0 1.5px rgba(240,215,138,.85),0 8px 22px rgba(0,0,0,.5)}
.pw-t.own{opacity:.55}
.pw-t img,.pw-im img{width:100%;height:100%;object-fit:cover;display:block}
.pw-t b{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 5px;font-size:9.5px;line-height:1.15;font-weight:600;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75))}
.pw-t .fb{position:absolute;top:6px;left:6px;padding:3px 6px;border-radius:6px;background:rgba(240,215,138,.95);color:#1d160a;font-size:8px;font-weight:700;letter-spacing:.12em}
.pw-t .lk{position:absolute;top:5px;right:5px;width:17px;height:17px;border-radius:50%;background:rgba(8,8,14,.62);display:grid;place-items:center}
.pw-im{background:#15131c;overflow:hidden}
.pw-eq{margin:14px auto 0;max-width:353px;border-radius:14px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);overflow:hidden}
.pw-eq div{display:grid;grid-template-columns:52px 1fr auto;align-items:center;gap:6px;padding:9px 12px;font-size:12.5px;line-height:1.2;color:rgba(228,216,191,.46);text-align:left}
.pw-eq div+div{border-top:1px solid rgba(228,216,191,.08)}
.pw-eq span:first-child{font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase}
.pw-eq b{font-size:14px;color:rgba(228,216,191,.72);white-space:nowrap}
.pw-eq .p{background:rgba(214,178,92,.07);color:rgba(228,216,191,.72)}.pw-eq .p span:first-child{color:#d6b25c}.pw-eq .p b{color:#f0d78a}
.pw-eq .bg{background:rgba(214,178,92,.14)}.pw-eq .bg b{font-size:15px}
.pw-chips{display:flex;justify-content:center;gap:8px;margin-top:14px}
.pw-chip{flex:1;max-width:116px;padding:8px 6px;border-radius:12px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);font-size:11px;line-height:1.2;color:rgba(228,216,191,.72);text-align:center}
.pw-chip b{display:block;font-size:15px;color:#e4d8bf;margin-bottom:4px}
.pw-more{margin-top:18px;font-size:12.5px;letter-spacing:.04em;color:rgba(228,216,191,.46);background:none;border:0;cursor:pointer;font-family:inherit}
.pw-ph{padding-top:calc(env(safe-area-inset-top,0px) + 66px);text-align:center}
.pw-big{position:relative;margin:0 auto;border-radius:16px;overflow:hidden;background:#15131c;box-shadow:0 0 0 1px rgba(214,178,92,.35),0 24px 60px rgba(0,0,0,.65),0 0 80px rgba(214,178,92,.14)}
.pw-big img{width:100%;height:100%;object-fit:cover;display:block}
.pw-cap{position:absolute;left:10px;right:10px;bottom:10px;padding:7px 10px;border-radius:12px;background:rgba(7,7,13,.62);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:11.5px;line-height:1.25;color:rgba(228,216,191,.72)}
.pw-cap b{color:#e4d8bf}
.pw-strip{display:flex;justify-content:center;gap:5px;margin-top:12px}
.pw-strip .pw-im{width:36px;height:48px;border-radius:5px;box-shadow:0 0 0 1px rgba(255,255,255,.08)}
.pw-strip .on{box-shadow:0 0 0 2px #f0d78a}
.pw-who{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:12px}
.pw-who .pw-im{width:40px;height:53px;border-radius:6px}
.pw-who i{font-style:normal;font-weight:600;color:#f0d78a}
.pw-fs3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px auto 0;max-width:340px}
.pw-fs3 button{padding:7px 4px;border-radius:12px;border:1px solid rgba(214,178,92,.28);background:none;color:rgba(228,216,191,.72);font-family:inherit;font-size:12px;font-weight:600;line-height:1.15;cursor:pointer}
.pw-fs3 button small{display:block;margin-top:2px;font-weight:400;font-size:10px;color:rgba(228,216,191,.46)}
.pw-fs3 .on{background:rgba(214,178,92,.16);border-color:#f0d78a;color:#f0d78a}
.pw-sec{padding:34px 20px 0}
.pw-sh2{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.pw-sh2 .n{font-size:30px;font-weight:600;letter-spacing:-.02em;color:#f0d78a}
.pw-sh2 h2{margin:0;font:600 23px/1.1 'Cormorant Garamond','Palatino Linotype',Georgia,serif}
.pw-sp{margin:6px 0 0;font-size:13.5px;line-height:1.45;color:rgba(228,216,191,.72)}
.pw-sp b{color:#e4d8bf;font-weight:600}
.pw-fu{display:grid;grid-template-columns:1fr 1.3fr;gap:10px;margin-top:14px;align-items:center}
.pw-fu .pr{display:flex;flex-direction:column;gap:6px}
.pw-fu .pr>div{display:flex;align-items:center;gap:8px;font-size:12.5px;color:rgba(228,216,191,.72)}
.pw-fu .pr .pw-im{width:38px;height:50px;border-radius:6px;flex:0 0 auto}
.pw-fu .pr .pl{font-size:17px;font-weight:600;color:#f0d78a;padding-left:13px}
.pw-fu .res{border-radius:12px;overflow:hidden;aspect-ratio:.618;box-shadow:0 0 0 1px rgba(214,178,92,.35),0 14px 40px rgba(0,0,0,.5)}
.pw-st3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.pw-st3>div{text-align:center;font-size:12px;font-weight:600;color:rgba(228,216,191,.72)}
.pw-st3 .pw-im{aspect-ratio:3/4;border-radius:9px;margin-bottom:7px}
.pw-st3 small{display:block;margin-top:3px;font-weight:400;font-size:10.5px;color:rgba(228,216,191,.46)}
.pw-bign{margin-top:14px;padding:12px 14px;border-radius:14px;background:rgba(214,178,92,.08);border:1px solid rgba(214,178,92,.28);display:flex;align-items:center;gap:12px}
.pw-bign b{font-size:23px;font-weight:600;letter-spacing:-.01em;color:#f0d78a;white-space:nowrap}
.pw-bign span{font-size:12px;line-height:1.35;color:rgba(228,216,191,.72)}
.pw-jam{display:grid;grid-template-columns:118px 1fr;gap:12px;margin-top:14px;padding:12px;border-radius:16px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035)}
.pw-jam .ph2{position:relative;border-radius:10px;overflow:hidden;aspect-ratio:3/4}
.pw-jam .ph2 img{width:100%;height:100%;object-fit:cover;display:block}
.pw-jam .ph2 span{position:absolute;left:6px;bottom:6px;padding:3px 7px;border-radius:7px;background:rgba(7,7,13,.65);font-size:9.5px;color:rgba(228,216,191,.72)}
.pw-jam .cs{display:flex;flex-direction:column;justify-content:center;gap:9px}
.pw-jam .c{display:grid;grid-template-columns:78px 1fr;align-items:center;gap:6px;font-size:12px;font-weight:600}
.pw-bars{display:flex;align-items:flex-end;gap:2px;height:18px}
.pw-bars i{flex:1;border-radius:1.5px}
.pw-cmp{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.pw-cmp span{padding:7px 11px;border-radius:20px;border:1px solid rgba(228,216,191,.14);font-size:12.5px;line-height:1;color:rgba(228,216,191,.72)}
.pw-cmp span.f{color:rgba(228,216,191,.46);border-style:dashed}
.pw-room{position:relative;margin-top:14px;border-radius:16px;overflow:hidden;aspect-ratio:860/700;background:#15131c}
.pw-room img{width:100%;height:100%;object-fit:cover;display:block}
.pw-room .pw-cap{right:auto}
.pw-g5{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:14px}
.pw-g5>div{position:relative;aspect-ratio:3/4;border-radius:8px;overflow:hidden}
.pw-g5 b{position:absolute;left:0;right:0;bottom:0;padding:10px 4px 4px;font-size:8.5px;font-weight:600;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75))}
.pw-var{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:14px}
.pw-var .pw-im{aspect-ratio:3/4;border-radius:8px}
.pw-dots{margin-top:14px;padding:14px 12px 12px;border-radius:16px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035)}
.pw-dg{display:grid;grid-template-columns:repeat(24,1fr);justify-items:center}
.pw-dc{display:flex;flex-direction:column;gap:3px}
.pw-dc i{width:9px;height:9px;border-radius:50%}
.pw-dc i.on{background:rgba(228,216,191,.46)}.pw-dc i.pro{background:#f0d78a;box-shadow:0 0 6px rgba(240,215,138,.45)}.pw-dc i.no{visibility:hidden}
.pw-dl{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:12px;line-height:1.25;color:rgba(228,216,191,.46)}
.pw-dl b{color:#e4d8bf}.pw-dl .g{white-space:nowrap}.pw-dl .g b{color:#f0d78a}
.pw-pal{display:flex;gap:6px;margin-top:14px}.pw-pal i{flex:1;height:34px;border-radius:7px}
[data-pw-sound],[data-pw-first]{scroll-margin-top:calc(env(safe-area-inset-top,0px) + 34px)}
.pw-snd{margin-top:14px;padding:14px 12px 12px;border-radius:18px;border:1px solid rgba(240,215,138,.18);background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.01))}
.pw-snd-g{display:grid;grid-template-columns:repeat(6,1fr);gap:3px}
.pw-snd-d{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;color:#d9d2c6}
.pw-snd-d>i{position:relative;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;border:2px solid rgba(228,216,191,.14);color:#efe9df;font-style:normal}
.pw-snd-d.pro>i{border-color:#e2bf62;box-shadow:0 0 0 3px rgba(201,168,76,.16);color:#f6e2a4}
.pw-snd-d.pro>span{color:#e2bf62}
.pw-snd-d>span{font-size:9px;font-weight:600;line-height:1.15;text-align:center;white-space:nowrap;margin:0 -2px}
.pw-snd-pad{position:relative;height:150px;margin-top:12px;border-radius:14px;overflow:hidden;border:1px solid rgba(228,216,191,.12);background:linear-gradient(0deg,rgba(20,16,28,.2),rgba(77,107,214,.32)),linear-gradient(90deg,rgba(123,79,208,.30),rgba(40,30,60,.2) 50%,rgba(201,168,76,.22))}
.pw-snd-pad::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(228,216,191,.1)}
.pw-snd-pad>span{position:absolute;font-size:11px;font-weight:600;color:rgba(228,216,191,.62);white-space:nowrap}
.pw-snd-pad>.t{top:8px;left:50%;transform:translateX(-50%)}.pw-snd-pad>.b{bottom:8px;left:50%;transform:translateX(-50%)}.pw-snd-pad>.l{left:10px;top:50%;transform:translateY(-50%)}.pw-snd-pad>.r{right:10px;top:50%;transform:translateY(-50%)}
.pw-snd-dot{position:absolute;left:0;top:0;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#f3dfa0;box-shadow:0 0 0 8px rgba(243,223,160,.16),0 2px 10px rgba(0,0,0,.4);animation:pwSndW 9s ease-in-out infinite;z-index:1}
.pw-snd-dot>em{position:absolute;inset:0;border-radius:50%;border:1.5px solid rgba(243,223,160,.55);animation:pwSndE 2.4s ease-out infinite}
.pw-snd-dot>em:nth-child(2){animation-delay:.8s}.pw-snd-dot>em:nth-child(3){animation-delay:1.6s}
@keyframes pwSndW{0%,100%{left:30%;top:66%}25%{left:72%;top:34%}50%{left:62%;top:72%}75%{left:22%;top:30%}}
@keyframes pwSndE{0%{transform:scale(1);opacity:.9}100%{transform:scale(3.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.pw-snd-dot,.pw-snd-dot>em{animation:none}.pw-snd-dot{left:64%;top:38%}}
.pw-price{margin:38px 20px 0;padding:24px 18px 18px;border-radius:22px;text-align:center;border:1px solid rgba(214,178,92,.45);background:radial-gradient(120% 90% at 50% 0%,rgba(214,178,92,.16),rgba(214,178,92,.02) 60%),#0b0b12}
.pw-amt{margin-top:10px;font:600 58px/1 'Cormorant Garamond','Palatino Linotype',Georgia,serif;color:#e4d8bf}
.pw-once{margin-top:6px;font-size:15px;font-weight:600;color:#f0d78a}
.pw-why{margin:10px auto 0;max-width:300px;font-size:13.5px;line-height:1.45;color:rgba(228,216,191,.72)}
.pw-book{display:flex;align-items:center;gap:12px;margin:14px 0 2px;padding:11px 12px;border-radius:14px;border:1px solid rgba(201,168,76,.35);background:rgba(201,168,76,.07);text-align:left}
.pw-book i{flex-shrink:0;width:36px;height:36px;border-radius:10px;background:rgba(201,168,76,.12);display:inline-flex;align-items:center;justify-content:center}
.pw-book span{flex:1;display:flex;flex-direction:column;gap:2px;line-height:1.3}
.pw-book b{font-size:15px;font-weight:600;color:#f0d78a}
.pw-book small{font-size:12.5px;color:rgba(228,216,191,.62)}
.pw-book em{flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;font-style:normal;line-height:1.25;font-size:13px;color:rgba(228,216,191,.7)}
.pw-book em small{font-size:11.5px;color:rgba(228,216,191,.5)}
.pw-tr{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px;text-align:left}
.pw-tr div{padding:10px 11px;border-radius:13px;background:rgba(255,255,255,.04);font-size:11.5px;line-height:1.35;color:rgba(228,216,191,.46)}
.pw-tr b{display:block;font-size:13px;line-height:1.2;color:#e4d8bf;margin-bottom:2px}
.pw-demo{display:grid;grid-template-columns:1fr 112px;gap:12px;margin-top:14px;padding:12px;border-radius:16px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);align-items:center}
.pw-demo small{display:block;font-size:9.5px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#d6b25c}
.pw-demo q{display:block;margin-top:5px;font:italic 600 19px/1.15 'Cormorant Garamond','Palatino Linotype',Georgia,serif;quotes:"\\201E" "\\201C"}
.pw-demo .ar{margin:9px 0;font-size:11px;color:rgba(228,216,191,.46)}
.pw-pl{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:12px;background:rgba(255,255,255,.05)}
.pw-pl>i{flex:0 0 auto;width:26px;height:26px;border-radius:50%;background:#f0d78a;color:#1d160a;display:grid;place-items:center;font-style:normal;font-size:10px}
.pw-pl .pw-bars{flex:1;min-width:0;height:16px;overflow:hidden}
.pw-demo .pw-im{border-radius:10px;aspect-ratio:.618}
.pw-modes{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:14px auto 0;max-width:353px;text-align:left}
.pw-modes div{padding:9px 10px;border-radius:12px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);font-size:11px;line-height:1.3;color:rgba(228,216,191,.46)}
.pw-modes b{display:block;font-size:12.5px;line-height:1.2;color:#e4d8bf;margin-bottom:3px}
.pw-foot{margin:8px 20px 0;text-align:center;font-size:12.5px;line-height:1.6;color:rgba(228,216,191,.46)}
.pw-foot button{padding:11px 8px!important}
.pw-foot button,.pw-later{background:none;border:0;padding:0 6px;color:rgba(228,216,191,.5);font-family:inherit;font-size:12.5px;font-weight:500;line-height:1.6;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(228,216,191,.25);cursor:pointer}
.pw-later{display:block;margin:14px auto 0}
.pw-aic{position:relative;margin:0 auto;width:206px;height:333px;border-radius:16px;overflow:hidden;background:#15131c;box-shadow:0 0 0 1px rgba(214,178,92,.35),0 24px 60px rgba(0,0,0,.65)}
.pw-aic img{width:100%;height:100%;object-fit:cover;display:block}
.pw-aic .q{position:absolute;left:10px;right:10px;top:10px;padding:9px 11px;border-radius:12px;background:rgba(7,7,13,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);text-align:left}
.pw-aic .q small{display:block;font-size:9.5px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#d6b25c;margin-bottom:5px}
.pw-aic .q span{font:italic 600 18px/1.15 'Cormorant Garamond','Palatino Linotype',Georgia,serif;color:#e4d8bf;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pw-aic .pw-pl{position:absolute;left:10px;right:10px;bottom:10px;background:rgba(7,7,13,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);cursor:pointer;border:0;color:#e4d8bf;font-family:inherit;text-align:left}
.pw-aic .pw-pl div{flex:1;min-width:0;font-size:11px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pw-steps{display:flex;align-items:center;gap:8px;margin:14px auto 0;max-width:353px}
.pw-steps>div:not(.ar){flex:1;display:flex;gap:9px;align-items:center;padding:10px;border-radius:14px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);text-align:left}
.pw-steps b{flex:0 0 auto;width:24px;height:24px;border-radius:50%;background:#f0d78a;color:#1d160a;display:grid;place-items:center;font-size:12px}
.pw-steps span{font-size:12px;line-height:1.3;color:rgba(228,216,191,.72)}
.pw-steps em{display:block;font-style:normal;font-weight:600;font-size:13.5px;color:#e4d8bf}
.pw-steps small{color:rgba(228,216,191,.46);font-size:10.5px}
.pw-steps .ar{color:#f0d78a;font-size:16px}
.pw-mt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 20px 0}
.pw-mt .t{position:relative;border-radius:14px;overflow:hidden;aspect-ratio:1/1.12;border:1px solid rgba(228,216,191,.1);background:#15131c}
.pw-mt .t img{width:100%;height:100%;object-fit:cover;display:block}
.pw-mt .lb{position:absolute;left:0;right:0;bottom:0;padding:22px 10px 9px;background:linear-gradient(transparent,rgba(0,0,0,.82));font-size:12.5px;font-weight:600;line-height:1.2;text-align:left}
.pw-mt .lb span{display:block;font-weight:400;font-size:10.5px;color:rgba(228,216,191,.72);margin-top:2px}
.pw-mt .qq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:14px 14px 54px;background:radial-gradient(circle at 30% 20%,rgba(214,178,92,.22),rgba(7,7,13,.95));font:italic 600 19px/1.2 'Cormorant Garamond','Palatino Linotype',Georgia,serif;text-align:center}
.pw-mt .ov{position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,196,120,.45),rgba(60,40,120,.25) 60%,transparent)}
.pw-mt svg{position:absolute;left:8%;top:30%;width:84%;height:30%}
.pw-facts{margin:14px 20px 0;padding:12px 14px;border-radius:14px;border:1px solid rgba(214,178,92,.28);background:rgba(255,255,255,.035);display:grid;gap:7px}
.pw-facts div{display:flex;gap:9px;font-size:12.5px;line-height:1.35;color:rgba(228,216,191,.72);text-align:left}
.pw-facts div:before{content:"✓";color:#d6b25c;font-weight:700}
.pw-facts b{color:#e4d8bf;font-weight:600}
.pw-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:20px;background:rgba(214,178,92,.12);border:1px solid rgba(214,178,92,.28);font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#f0d78a}
.pw-mine{display:flex;justify-content:center;gap:6px;margin-top:14px}
.pw-mine .pw-im{width:62px;height:100px;border-radius:8px;box-shadow:0 0 0 1px rgba(255,255,255,.1)}
.pw-offer{padding:16px 14px;border-radius:18px;border:1px solid rgba(214,178,92,.45);background:radial-gradient(120% 90% at 50% 0%,rgba(214,178,92,.12),rgba(214,178,92,.02) 60%),#0b0b12}
`;

// the paywall's Sound: the five instruments as in the Studio and the surface, its dot wandering and its echo ringing (14 Dec 2026)
const PW_SX = [['piano','#c9a84c','#f0d78a',<><rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M6.3 5v14M10.1 5v14M13.9 5v14M17.7 5v14"/><rect x="5" y="5" width="2.6" height="8" rx=".5" fill="currentColor" stroke="none"/><rect x="8.8" y="5" width="2.6" height="8" rx=".5" fill="currentColor" stroke="none"/><rect x="16.4" y="5" width="2.6" height="8" rx=".5" fill="currentColor" stroke="none"/></>],
  ['ep','#b5523b','#ff9d7a',<><rect x="2.5" y="11" width="19" height="9" rx="1.2"/><path d="M6.3 11v9M10.1 11v9M13.9 11v9M17.7 11v9"/><rect x="5" y="11" width="2.6" height="5" rx=".4" fill="currentColor" stroke="none"/><rect x="8.8" y="11" width="2.6" height="5" rx=".4" fill="currentColor" stroke="none"/><rect x="16.4" y="11" width="2.6" height="5" rx=".4" fill="currentColor" stroke="none"/><path d="M13 2l-3 4.5h4L11 9"/></>],
  ['synth','#a0368c','#ff86de',<><rect x="2.5" y="4" width="19" height="16" rx="2"/><circle cx="7" cy="8.5" r="1.6"/><circle cx="12" cy="8.5" r="1.6"/><circle cx="17" cy="8.5" r="1.6"/><path d="M5 16.5h3v-3h4v3h4v-3h3"/></>],
  ['hammond','#9a5b24','#f0b06a',<><path d="M6 3v4M9.5 3v6M13 3v3M16.5 3v5"/><rect x="2.5" y="11" width="19" height="4" rx="1"/><rect x="2.5" y="16.5" width="19" height="4" rx="1"/><path d="M7 11v4M11.5 11v4M16 11v4M7 16.5v4M11.5 16.5v4M16 16.5v4"/></>],
  ['organ','#4d6bd6','#8aa6ff',<><path d="M2.5 21h19"/><rect x="3" y="11" width="3" height="10" rx="1.5"/><rect x="7.3" y="7" width="3" height="14" rx="1.5"/><rect x="11.6" y="3" width="3" height="18" rx="1.5" fill="currentColor"/><rect x="15.9" y="7" width="3" height="14" rx="1.5"/><path d="M19.8 21V12.5" strokeWidth="3"/></>],
  ['vibes','#2f8f8a','#7fd8cf',<><rect x="3" y="4" width="3.2" height="15" rx="1"/><rect x="7.6" y="5.5" width="3.2" height="12" rx="1"/><rect x="12.2" y="7" width="3.2" height="9" rx="1"/><rect x="16.8" y="8.5" width="3.2" height="6" rx="1"/><path d="M14 22l6-4"/><circle cx="20.6" cy="17.6" r="1.6" fill="currentColor"/></>]];   // the same icons as the Studio's Sound (redrawn 17 Dec 2026)
function PwSound({ L }){
  const S = (typeof STUDIO_I18N !== 'undefined') ? (STUDIO_I18N[L] || STUDIO_I18N.EN || {}) : {};
  const w = (k, d) => S[k] || d;
  return (<div className="pw-snd">
    <div className="pw-snd-g">{PW_SX.map(([k, c0, c1, ic]) => (<div key={k} className={'pw-snd-d' + (PF_INST_PRO.indexOf(k) >= 0 ? ' pro' : '')}><i style={{ background: 'radial-gradient(circle at 35% 30%,' + c1 + '55,' + c0 + '33 60%,#15111d)' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ic}</svg></i><span>{w('sx_' + k, k)}</span></div>))}</div>
    <div className="pw-snd-pad" aria-hidden="true"><span className="t">↑ {w('sxUp', 'cathedral')}</span><span className="b">{w('sxDn', 'dry')} ↓</span><span className="l">← {w('sxL', 'lo-fi')}</span><span className="r">{w('sxB', 'bright')} →</span><i className="pw-snd-dot"><em /><em /><em /></i></div>
  </div>);
}

function PwSheet({ restoreLabel, L, sit, ctx, pwPaint, pwSong, pwAi, onAiPlay, pxPro, pxPass, pxBook, store, busy, msg, onBuyPro, onBuyPass, onClose, onKey, onCompare, onRestore, aiUntil, aiExpired, onGift, giftLabel }) {
  const tx = PW_TX[L] || PW_TX.EN;
  const T = (k, o) => { let v = tx[k]; if (v == null) v = PW_TX.EN[k] || ''; if (o) for (const x in o) v = v.split('{' + x + '}').join(o[x]); return v; };
  const N = pwCounts();
  const sk = (pwSong && pwSong.key) || 'none';
  const [, setTick] = useState(0);
  const qRef = useRef([]);
  const scRef = useRef(null);
  // the pictures: asked for while the page is drawn, painted one by one in the gaps (the top ones first)
  const img = (id, spec) => {
    const k = sk + '|' + id;
    if (PW_IMG.has(k)) return PW_IMG.get(k) || null;
    if (pwPaint && !qRef.current.some((j) => j.k === k)) qRef.current.push({ k, spec });
    return null;
  };
  useEffect(() => {
    let dead = false, tm = null;
    for (const k of Array.from(PW_IMG.keys())) if (!k.startsWith(sk + '|')) PW_IMG.delete(k);   // another piece: its pictures go
    qRef.current = qRef.current.filter((j) => j.k.startsWith(sk + '|'));
    const step = () => {
      if (dead) return;
      const j = qRef.current.shift();
      if (!j) { tm = setTimeout(step, 160); return; }
      if (!PW_IMG.has(j.k)) { let u = null; try { u = pwPaint ? pwPaint(j.spec) : null; } catch (_) {} PW_IMG.set(j.k, u || ''); setTick((n) => n + 1); }
      tm = setTimeout(step, 24);
    };
    tm = setTimeout(step, 90);
    return () => { dead = true; clearTimeout(tm); };
  }, [sk]);
  const tileSpec = (k) => ({ st: k, w: 204, h: 272, pal: 'spectral' });
  const fuSpec = (f, w, h) => Object.assign({ st: PW_FU[f].keys[0], fa: { keys: PW_FU[f].keys, phs: PW_FU[f].phs, fs: PW_FU[f].fs, rv: PW_FU[f].rv }, pal: PW_FU[f].pal }, { w, h });
  // The agreed fusion (Hokusai × Pollock, Genesis, Kontra — his favourite from "No Batidao", 4 Dec 2026) is a fixed picture,
  // the same everywhere it appears (fusion section, the fusion top, the wall, the 'Pro is yours' strip), as in the approved mockup.
  const fuBig = '/paywall/fu-hp.webp';
  const room = '/paywall/room-trio.webp';   // three songs, one fusion (Hokusai × Pollock) framed over the sofa — the landing's wall (Dec 2026)
  const lock = (<span className="lk"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#f0d78a" strokeWidth="3" strokeLinecap="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg></span>);
  const bars = (c, seed, n = 16) => { let x = seed; const out = []; for (let i = 0; i < n; i++) { x = (x * 9301 + 49297) % 233280; out.push(<i key={i} style={{ height: (30 + Math.round(x / 233280 * 70)) + '%', background: c }} />); } return <div className="pw-bars">{out}</div>; };
  const modes = (
    <div className="pw-modes">
      <div><b>“ ” {T('m1')}</b>{T('m1s')}</div>
      <div><b>▣ {T('m2')}</b>{T('m2s')}</div>
      <div><b>☀ {T('m3')}</b>{T('m3s')}</div>
      <div><b>♪ {T('m4')}</b>{T('m4s')}</div>
    </div>);
  const tiles = (
    <div className="pw-mt">
      <div className="t"><div className="qq">„{T('demoQ')}“</div><div className="lb">{T('m1')}<span>{T('m1s')}</span></div></div>
      <div className="t"><img src="/samples/sample-seurat.jpg" alt="" /><div className="lb">{T('m2')}<span>{T('m2s')}</span></div></div>
      <div className="t"><img src="/samples/sample-monet.jpg" alt="" /><div className="ov" /><div className="lb">{T('m3')}<span>{T('m3s')}</span></div></div>
      <div className="t"><PwIm u={img("p:delaunay", tileSpec('delaunay'))}   style={{ width: '100%', height: '100%' }} />
        <svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M0 20 C10 5,20 5,30 15 S50 28,60 12 S80 2,100 14" fill="none" stroke="#f0d78a" strokeWidth="2.2" /><circle cx="30" cy="15" r="2.2" fill="#f0d78a" /><circle cx="60" cy="12" r="2.2" fill="#f0d78a" /><circle cx="85" cy="7" r="2.2" fill="#f0d78a" /></svg>
        <div className="lb">{T('m4')}<span>{T('m4s')}</span></div></div>
    </div>);
  useEffect(() => { if (!(ctx && ctx.k === 'sound')) return; const tm = setTimeout(() => { try { const el = scRef.current && scRef.current.querySelector('[data-pw-sound]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {} }, 380); return () => clearTimeout(tm); }, [ctx]);   // from the Sound tab: straight to its section
  const toSec = () => { try { const el = scRef.current && scRef.current.querySelector('[data-pw-first]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {} };
  const title = (pwSong && pwSong.title) || '';
  const day = (ms) => pfFmtDay(ms, L);

  // ── the top of the page
  let hero = null;
  if (sit === 'main' && ctx && ctx.k === 'painter' && ctx.a && PW_NAME[ctx.a]) {
    const a = ctx.a, vn = _pwVN(a);
    hero = (<div className="pw-ph">
      <div className="pw-big" style={{ width: 236, height: 315 }}><PwIm u={img('pb:' + a, { st: a, w: 440, h: 587, pal: 'spectral' })}   style={{ width: '100%', height: '100%' }} /><div className="pw-cap">{(() => { const q = T('cap', { a: '\u0001' }).split('\u0001'); return <>{q[0]}<b>{PW_NAME[a]}</b>{q[1] || ''}</>; })()}</div></div>
      <div className="pw-strip">{Array.from({ length: vn }, (_, i) => <PwIm u={img('v:' + a + ':' + i, { st: a, ph: i, w: 96, h: 128, pal: 'spectral' })} key={i}   cls={i ? '' : 'on'} />)}</div>
      <div className="pw-hd" style={{ marginTop: 14 }}><div className="pw-k">{T('pK', { n: vn })}</div>
        <h1 className="pw-h1" style={{ fontSize: 32 }}>{T('pH1', { a: PW_NAME[a] })}<em>{T('pH2', { n: PW_LOCK.length - (PW_LOCK.includes(a) ? 1 : 0) })}</em></h1>
        <p className="pw-lead">{T('pLead')}</p></div>
    </div>);
  } else if (sit === 'main' && ctx && ctx.k === 'fusion') {
    hero = (<div className="pw-ph">
      <div className="pw-big" style={{ width: 190, height: 307 }}>{fuBig ? <img src={fuBig} alt="" /> : null}<div className="pw-cap"><b>Hokusai × Pollock</b> · {T('stG')}</div></div>
      <div className="pw-who"><PwIm u={img("p:hokusai", tileSpec('hokusai'))}   /><i>×</i><PwIm u={img("p:pollock", tileSpec('pollock'))}   /></div>
      <div className="pw-hd" style={{ marginTop: 14 }}><div className="pw-k">{T('fK')}</div>
        <h1 className="pw-h1" style={{ fontSize: 32 }}>{T('fH1', { a: 'Hokusai', b: 'Pollock' })}<em>{T('fH2')}</em></h1>
        <div className="pw-fs3"><button type="button" onClick={toSec}>{T('stA')}<small>{T('stAs')}</small></button><button type="button" onClick={toSec}>{T('stE')}<small>{T('stEs')}</small></button><button type="button" className="on" onClick={toSec}>{T('stG')}<small>{T('stGs')}</small></button></div>
        <p className="pw-lead" style={{ fontSize: 14 }}>{T('fLead', { m: pwMil(L, N.fu) })}</p></div>
    </div>);
  } else if (sit === 'main') {
    hero = (<>
      <div className="pw-wall"><div className="rot">{PW_WALL.map((r, i) => (<div className="pw-row" key={i}>{r.map((k) => {
        if (k.slice(0, 2) === 'F:') { const f = k.slice(2), F = PW_FU[f]; return (<div className="pw-t fu" key={k}><PwIm u={f === 'hp' ? fuBig : img('ft:' + f, fuSpec(f, 248, 272))}   style={{ width: '100%', height: '100%' }} /><span className="fb">{(tx.chFu || 'Fusion').toUpperCase()}</span><b>{F.keys.map((x) => PW_NAME[x]).join(' × ')}</b></div>); }
        const own = PW_FREE.includes(k);
        return (<div className={'pw-t' + (own ? ' own' : '')} key={k}><PwIm u={img('p:' + k, tileSpec(k))}   style={{ width: '100%', height: '100%' }} />{own ? null : lock}<b>{PW_NAME[k]}</b></div>); })}</div>))}</div></div>
      <div className="pw-hd" style={{ marginTop: -66 }}>
        <div className="pw-k">{T(pwSong && pwSong.img ? 'kImg' : 'kSong', { t: title })}</div>
        <h1 className="pw-h1">{T('h1a')}<em>{T('h1b', { m: pwMil(L, N.fu) })}</em></h1>
        <div className="pw-eq">
          <div><span>Free</span><span>{T('rowFree')}</span><b>{N.free}</b></div>
          <div className="p"><span>Pro</span><span>{T('rowPro')}</span><b>{N.solo}</b></div>
          <div className="p bg"><span>Pro</span><span>{T('rowFu')}</span><b>{pwMilShort(L, N.fu)}</b></div>
          <div className="p"><span>Pro</span><span>{T('rowBook')}</span><b>{T('rowBookN')}</b></div>
        </div>
        <div className="pw-chips"><div className="pw-chip"><b>{T('chFu')}</b>{T('chFuS')}</div><div className="pw-chip"><b>{T('chJam')}</b>{T('chJamS')}</div><div className="pw-chip"><b>A3</b>{T('chA3S')}</div></div>
        <button type="button" className="pw-more" onClick={toSec}>{T('more')}</button>
      </div>
    </>);
  } else if (sit === 'ai') {
    const has = !!(pwAi && pwAi.has);
    hero = (<div className="pw-ph">
      <div className="pw-k" style={{ marginBottom: 12 }}>{T('aiK')}</div>
      {has ? (<div className="pw-aic"><PwIm u={img("ai:cur", { st: pwAi.st, w: 380, h: 615 })}   style={{ width: '100%', height: '100%' }} />
        <div className="q"><small>{pwAi.img ? T('aiFromImg') : T('aiWrote')}</small><span>„{pwAi.quote}“</span></div>
        <button type="button" className="pw-pl" onClick={() => onAiPlay && onAiPlay()}><i>▶</i><div>{T('aiMade')}</div>{bars('#f0d78a', 7, 7)}</button></div>)
        : tiles}
      <div className="pw-hd" style={{ marginTop: 18 }}>
        <h1 className="pw-h1" style={{ fontSize: 30 }}>{has ? T(pwAi.img ? 'aiH1i' : 'aiH1') : T('aiH1n')}<em>{T('aiH2')}</em></h1>
        <div className="pw-steps"><div><b>1</b><span><em>Pro</em>{pxPro} · {T('forGood')}<br /><small>{T('s1s')}</small></span></div><div className="ar">→</div><div><b>2</b><span><em>✦ AI Pass</em>{pxPass} · {T('m12')}<br /><small>{T('s2s')}</small></span></div></div>
        <p className="pw-lead" style={{ fontSize: 13.5 }}>{T('aiLead')}</p>
      </div></div>);
  } else if (sit === 'pass') {
    hero = (<div className="pw-ph"><div className="pw-hd"><span className="pw-badge">{T('haveK')}</span>
      <h1 className="pw-h1" style={{ marginTop: 14 }}>{T('passH1')}<em>{T('passH2')}</em></h1></div>
      {tiles}
      <div className="pw-facts"><div><span><b>{T('f1')}</b>{T('f1s')}</span></div><div><span>{T('f2')}<b>{T('f2s')}</b></span></div><div><span>{T('f3')}</span></div></div>
    </div>);
  } else if (sit === 'renew') {
    const now = Date.now(), run = !!(aiUntil && aiUntil > now && !aiExpired), left = run ? Math.max(1, Math.ceil((aiUntil - now) / 864e5)) : 0;
    const next = (run ? aiUntil : now) + 365 * 864e5;
    hero = (<div className="pw-ph"><div className="pw-hd">{run ? <span className="pw-badge">{T('renK', { d: day(aiUntil) })}</span> : null}
      <h1 className="pw-h1" style={{ marginTop: 14 }}>{!run ? T('renEnd') : left <= 30 ? T('renSoon', { n: left }) : T('renRun', { d: day(aiUntil) })}<em>{T('renH2')}</em></h1>
      <div className="pw-mine">{['p:hokusai', 'p:delaunay', 'p:kandinsky', 'p:thomas'].map((id) => <PwIm u={img(id, tileSpec(id.slice(2)))} key={id}   />)}</div></div>
      <div className="pw-facts"><div><span>{T('rf1')}<b>{T('rf1b')}</b>{T('rf1s')}</span></div>
        <div><span>{run ? <>{T('rf2')}<b>{T('rf2b')}</b>{T('rf2s', { d: day(next) })}</> : T('rf2e', { d: day(next) })}</span></div>
        <div><span>{T('rf3')}<b>{T('rf3b')}</b></span></div><div><span>{T('rf4')}</span></div></div>
      <button type="button" className="pw-later" onClick={onClose}>{T('later')}</button>
    </div>);
  } else if (sit === 'done') {
    hero = (<div className="pw-ph"><div className="pw-hd"><span className="pw-badge">{T('doneK')}</span>
      <h1 className="pw-h1" style={{ marginTop: 14 }}>{T('doneH1')}<em>{T('doneH2')}</em></h1>
      <p className="pw-lead">{T('doneLead')}</p>
      <div className="pw-mine" style={{ marginTop: 12 }}><PwIm u={img("p:hokusai", tileSpec('hokusai'))}   /><PwIm u={img("p:delaunay", tileSpec('delaunay'))}   /><div className="pw-im" style={{ width: 62, height: 100, borderRadius: 8 }}>{fuBig ? <img src={fuBig} alt="" /> : null}</div><PwIm u={img("p:miro", tileSpec('miro'))}   /><PwIm u={img("p:lichtenstein", tileSpec('lichtenstein'))}   /></div></div>
      <div className="pw-sec" style={{ paddingTop: 22 }}><div className="pw-offer"><div className="pw-sh2"><h2><span style={{ color: '#f0d78a' }}>✦</span> {T('offH')}</h2></div>
        <p className="pw-sp">{T('offS')}</p>{modes}</div></div>
      <button type="button" className="pw-later" onClick={onClose}>{T('laterPaint')}</button>
    </div>);
  }

  // ── what Pro gives, under the top (the general page, and after the AI's two steps)
  const showSecs = sit === 'main' || sit === 'ai';
  const lockedC = Object.keys(PW_CN).filter((k) => !(typeof FREE_COMPOSER_KEYS !== 'undefined' ? FREE_COMPOSER_KEYS : ['chopin', 'satie', 'gershwin']).includes(k));
  const freeC = (typeof FREE_COMPOSER_KEYS !== 'undefined' ? FREE_COMPOSER_KEYS : ['chopin', 'satie', 'gershwin']).map((k) => PW_CN[k] || k).join(' · ');
  const dots = []; for (const k of PW_FREE.concat(PW_LOCK)) { const n = _pwVN(k), cs = []; for (let i = 0; i < 8; i++) cs.push(<i key={i} className={i >= n ? 'no' : PW_FREE.includes(k) ? 'on' : 'pro'} />); dots.push(<div className="pw-dc" key={k}>{cs}</div>); }
  const secs = showSecs ? (<>
    <div className="pw-sec" data-pw-first="1"><div className="pw-sh2"><h2>{T('fuH')}</h2></div>
      <p className="pw-sp">{T('fuS')}</p>
      <div className="pw-fu"><div className="pr"><div><PwIm u={img("p:hokusai", tileSpec('hokusai'))}   />Hokusai</div><div className="pl">+</div><div><PwIm u={img("p:pollock", tileSpec('pollock'))}   />Pollock</div></div>
        <div className="res">{fuBig ? <img src={fuBig} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : null}</div></div>
      {/* one song in the 3 ways of fusing: No Batidao as he picked them (4 Dec 2026) — Collage Riley × Pollock × Stella × Matisse, Synthesis Hokusai × Monet, Genesis the big picture above */}
      <p className="pw-sp" style={{ marginTop: 16 }}>{T('fuStyles')}</p>
      <div className="pw-st3">{[['A', 'stA', 'stAs'], ['E', 'stE', 'stEs'], ['G', 'stG', 'stGs']].map(([f, a, b]) => (
        <div key={f}><PwIm u={'/paywall/fs-' + f + '.webp'} />{T(a)}<small>{T(b)}</small></div>))}</div>
      <div className="pw-bign"><b>{pwFmt(L, N.fu)}</b><span>{T('bigN')}</span></div></div>
    <div className="pw-sec"><div className="pw-sh2"><h2>{T('jamH')}</h2></div>
      <p className="pw-sp">{T('jamS')}</p>
      <div className="pw-jam"><div className="ph2"><img src="/samples/sample-klimt.jpg" alt="" /><span>{T('photo')}</span></div>
        <div className="cs"><div className="c">J. S. Bach{bars('#f0d78a', 3)}</div><div className="c">Satie{bars('#a97ff5', 11)}</div><div className="c">Hisaishi{bars('#f06aa6', 29)}</div><div className="c">Philip Glass{bars('#5fc3e4', 47)}</div></div></div>
      <div className="pw-cmp">{lockedC.map((k) => <span key={k}>{PW_CN[k]}</span>)}<span className="f">{T('haveC', { x: freeC })}</span></div></div>
    <div className="pw-sec"><div className="pw-sh2"><h2>{T('wallH')}</h2></div>
      <p className="pw-sp">{T('wallS')}</p>
      <div className="pw-room">{room ? <img src={room} alt="" /> : null}<div className="pw-cap"><b>{T('wallN')}</b> · Hokusai × Pollock · A3</div></div></div>
    <div className="pw-sec"><div className="pw-sh2"><span className="n">+{PW_LOCK.length}</span><h2>{T('pntH')}</h2></div>
      <p className="pw-sp">{T('pntS')}</p>
      <div className="pw-g5">{PW_GRID.map((k) => (<div key={k}><PwIm u={img('p:' + k, tileSpec(k))}   style={{ width: '100%', height: '100%' }} /><b>{PW_NAME[k]}</b></div>))}</div></div>
    <div className="pw-sec"><div className="pw-sh2"><span className="n">7–8</span><h2>{T('varH')}</h2></div>
      <p className="pw-sp">{T('varS', { a: 'Kandinsky' })}</p>
      <div className="pw-var">{Array.from({ length: Math.min(8, _pwVN('kandinsky')) }, (_, i) => <PwIm u={img('v:kandinsky:' + i, { st: 'kandinsky', ph: i, w: 180, h: 240, pal: 'spectral' })} key={i}   />)}</div>
      <div className="pw-dots"><div className="pw-dg">{dots}</div><div className="pw-dl"><span>{T('dotsFree', { n: N.free })}</span><span className="g">Pro <b>{N.solo}</b></span></div></div></div>
    <div className="pw-sec"><div className="pw-sh2"><h2>{T('palH')}</h2></div>
      <p className="pw-sp">{T('palS')}</p>
      <div className="pw-pal">{['#e8473c', '#f07a3a', '#f2b33d', '#e7d84a', '#8fcf4f', '#3fae6a', '#3cb2b0', '#3d8fd6', '#4a5fd0', '#7c4fd0', '#b54bc4', '#d9467e'].map((c) => <i key={c} style={{ background: c }} />)}</div></div>
    <div className="pw-sec" data-pw-sound="1"><div className="pw-sh2"><span className="n">+{PF_INST_PRO.length}</span><h2>{T('sndH')}</h2></div>
      <p className="pw-sp">{T('sndS')}</p>
      <PwSound L={L} /></div>
    <div className="pw-price"><div className="pw-k">{T('all')}</div><div className="pw-amt">{pxPro}</div><div className="pw-once">{T('once')}</div>
      <p className="pw-why">{T('why')}</p>
      <div className="pw-book"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5A2.5 2.5 0 0 1 4 18.5" /></svg></i>
        <span><b>{T('bookIn')}</b><small>{T('bookInS')}</small></span>{!store && pxBook ? <em><small>{T('bookAlone')}</small>{pxBook}</em> : null}</div>
      <div className="pw-tr"><div><b>{T('t1')}</b>{T('t1s')}</div>
        {store ? <div><b>{T(store === 'google' ? 't2g' : 't2a')}</b>{T('t2s')}</div> : <div><b>{T('t2w')}</b>{T('t2ws')}</div>}
        <div><b>{T('t3')}</b>{T('t3s')}</div><div><b>{T('t4')}</b>{T('t4s')}</div></div></div>
    <div className="pw-sec"><div className="pw-sh2"><h2><span style={{ color: '#f0d78a' }}>✦</span> {T('addH')}</h2></div>
      <p className="pw-sp">{T('addS', { p: pxPass })}</p>
      <div className="pw-demo"><div><small>{T('write')}</small><q>{T('demoQ')}</q><div className="ar">{T('aiComp')}</div><div className="pw-pl"><i>▶</i><b style={{ fontSize: 11 }}>0:48</b>{bars('#f0d78a', 5, 12)}</div><div className="ar">{T('aiPaint')}</div></div>
        <PwIm u={img("p:monet", { st: 'monet', w: 200, h: 324, pal: 'spectral' })}   /></div>
      {modes}</div>
    <div className="pw-foot">{onKey ? <button type="button" onClick={onKey}>{T('haveKey')}</button> : null}·<button type="button" onClick={onCompare}>{T('cmp')}</button></div>
  </>) : null;

  // ── the gold button
  let cta = null;
  if (sit === 'main' || sit === 'ai') cta = { b: T('ctaPro'), s: T('ctaProS', { p: pxPro }), go: onBuyPro, sub: sit === 'ai' ? T('subAi') : T(store === 'google' ? 'subG' : store ? 'subA' : 'subW') };
  else if (sit === 'pass' || sit === 'done') cta = { b: T('ctaPass'), s: T('ctaPassS', { p: pxPass }), go: onBuyPass, sub: T(store === 'google' ? 'subG' : store ? 'subA' : 'subW') };
  else if (sit === 'renew') { const run = !!(aiUntil && aiUntil > Date.now() && !aiExpired); cta = { b: T('ctaRen'), s: T('ctaRenS', { p: pxPass, d: day((run ? aiUntil : Date.now()) + 365 * 864e5) }), go: onBuyPass, sub: T(store === 'google' ? 'subG' : store ? 'subA' : 'subW') }; }
  // the page always ends above the fixed buttons: a message ("no purchases found") makes them taller, and they covered the last links on a small phone
  const ctaRef = useRef(null);
  useEffect(() => {
    const c = ctaRef.current, sc = scRef.current; if (!c || !sc) return;
    const fit = () => { sc.style.paddingBottom = (c.offsetHeight + 24) + 'px'; };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit); ro.observe(c);
    return () => ro.disconnect();
  }, [sit, msg]);
  const keyTop = !!(onKey && (sit === 'main' || sit === 'ai'));   // "I have a key" stands at the top everywhere; in the store apps Restore purchases then sits under the buttons (his pick "2", 23 Dec 2026)
  const topLink = keyTop ? <button type="button" className="pw-rl k" onClick={onKey}>{T('haveKey')}</button> : (store && onRestore) ? ( <button type="button" className="pw-rl" onClick={onRestore}>{restoreLabel || 'Restore purchases'}</button>) : null;

  return (
    <div className="pw-ov" onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}>
      <style>{PW_CSS}</style>
      <div className="pw-sh" role="dialog" aria-modal="true">
        <div className={'pw-sc' + (onGift && cta ? ' g' : '')} ref={scRef}>{hero}{secs}</div>
        <div className="pw-top"><button type="button" className="pw-x" aria-label="Close" onClick={onClose}>✕</button>{topLink}</div>
        {cta && (<div className="pw-cta" ref={ctaRef}>
          {msg ? <p className="pw-msg">{msg}</p> : null}
          <button type="button" className="pw-btn" disabled={!!busy} onClick={() => cta.go && cta.go()}><b>{cta.b}</b><span>{cta.s}</span></button>
          {onGift ? <button type="button" className="pw-gift" disabled={!!busy} onClick={onGift}><span style={{ fontSize: 20, lineHeight: 1 }}>🎁</span>{giftLabel}</button> : null}
          <div className="pw-sub">{cta.sub}{store && keyTop && onRestore ? <> · <button type="button" className="pw-rs" disabled={!!busy} onClick={onRestore}>{restoreLabel || 'Restore purchases'}</button></> : null}</div>
        </div>)}
      </div>
    </div>
  );
}

// ─── ProPaywall — the modal ────────────────────────────────────────────────────
// Props: { t, reason, onClose, onActivated, openCheckout, activateLicense, trialLeft }
function ProPaywall({ t, reason, proStatus, onClose, onActivated, openCheckout, activateLicense, trialLeft, readScale = 1, isDesktop = false, aiUntil = null, aiExpired = false, lang = 'EN', refundUntil = null, licenseKey = null, onRefunded = null, ctx = null, pwPaint = null, pwSong = null, pwAi = null, onAiPlay = null }) {
  // reason 'upgraded' = back from a confirmed Pro → Pro AI upgrade: open straight
  // on the success note and close by itself.
  const [view, setView] = useState(reason === 'upgraded' ? 'success' : reason === 'refund' ? 'refund' : reason === 'gift' ? 'gift' : reason === 'gifted' ? 'giftWeb' : 'intro'); // 'intro'|'key'|'about'|'success'
  // A Pro owner is only ever offered the upgrade to Pro AI, never Pro again.
  // A key on a running AI pass is offered only its further year (added at the end).
  const renew = proStatus === 'pro_ai' && !!aiUntil;
  const upgradeOnly = proStatus === 'pro' || renew;
  // Until the upgrade price exists in Paddle, a Pro owner is shown (and charged)
  // the plain Pro AI price — never a €10 label on a €19.99 checkout.
  const upTier = PRO_CFG.paddlePriceIdUpgrade ? 'upgrade' : 'pro_ai';
  useEffect(() => {
    if (reason !== 'upgraded') return;
    const tm = setTimeout(() => { onClose && onClose(); }, 2800);
    return () => clearTimeout(tm);
  }, [reason]);
  // In-app refund (opened from the Refunds page, reason 'refund'): the server decides everything.
  const [rf, setRf] = useState(null);          // the server's answer
  const [rfBusy, setRfBusy] = useState(false);
  const [rfErr, setRfErr] = useState(false);
  const openRefund = async () => {
    setView('refund'); setRf(null); setRfErr(false); setRfBusy(true);
    const r = await pfRefundCall(licenseKey, false);
    setRfBusy(false);
    if (r && r.ok) setRf(r); else setRfErr(true);
  };
  const doRefund = async () => {
    if (rfBusy) return;
    setRfBusy(true); setRfErr(false);
    const r = await pfRefundCall(licenseKey, true);
    setRfBusy(false);
    if (r && r.ok) { setRf(r); if (r.done && onRefunded) onRefunded(); } else setRfErr(true);
  };
  // Opened from the Refunds page: straight to the refund, and "back" closes the window.
  useEffect(() => { if (reason === 'refund') { if (licenseKey) openRefund(); else setView('intro'); } }, []);
  const [keyInput, setKeyInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [, _setPxTick] = useState(0);   // the visitor's own prices arrived → paint the texts again
  useEffect(() => { let on = true; pfPxLoad().then(() => { if (on) _setPxTick(n => n + 1); }).catch(() => {}); return () => { on = false; }; }, []);
  const tr = (k, fb) => { const v = t && t(k); return pfPx((v && v !== k) ? v : fb); };   // t() returns the key when missing; prices in the visitor's own currency

  // The iOS app: a purchase answers here (on the web the checkout leaves the page and comes back).
  const [buyBusy, setBuyBusy] = useState(false);
  const [buyMsg, setBuyMsg] = useState('');
  const [okKind, setOkKind] = useState(reason === 'upgraded' ? 'pass' : 'pro');   // what the success note speaks of
  const done = (kind) => { setOkKind(kind || 'pro'); setView('success'); if (onActivated) onActivated(); setTimeout(() => onClose && onClose(), 1700); };
  // Pro bought in the store app: the page turns to "Pro is yours" and offers the AI Pass once (it closes by itself only after that)
  const buyPro = async () => {
    if (!PF_STORE) return openCheckout('pro');   // the web: Paddle's window; the key comes by e-mail
    if (buyBusy) return;
    setBuyBusy(true); setBuyMsg('');
    const r = await openCheckout('pro');
    setBuyBusy(false);
    if (r && r.ok) { setView('proDone'); if (onActivated) onActivated(); }
    else if (!(r && r.cancelled)) setBuyMsg(tr('iosBuyFail', 'The purchase could not be completed. Please try again.') + _pfIosWhy(r));
  };
  // the AI Pass — only ever on a key that has Pro (12 months; a further year is added at the end)
  const buyPass = async () => {
    if (!PF_STORE) return openCheckout(upTier);
    if (buyBusy) return;
    setBuyBusy(true); setBuyMsg('');
    const r = await openCheckout('upgrade');
    setBuyBusy(false);
    if (r && r.ok) done('pass');
    else if (!(r && r.cancelled)) setBuyMsg(tr('iosBuyFail', 'The purchase could not be completed. Please try again.') + _pfIosWhy(r));
  };
  const restore = async () => {
    if (buyBusy) return;
    setBuyBusy(true); setBuyMsg('');
    const r = await pfIosRestore(licenseKey);
    let ok = false;
    if (r && r.ok && r.key) { const a = await activateLicense(r.key); ok = !!(a && a.ok); }
    setBuyBusy(false);
    if (ok) done(); else setBuyMsg(r && r.reason === 'none' ? (PF_AND ? tr('andRestoreNone', 'No purchases found for this Google account.') : tr('iosRestoreNone', 'No purchases found for this Apple ID.')) : tr('iosBuyFail', 'The purchase could not be completed. Please try again.') + _pfIosWhy(r));
  };
  const submit = async () => {
    setBusy(true); setErrMsg('');
    const r = await activateLicense(keyInput);
    setBusy(false);
    if (r.ok) { if (r.tier === 'pro') { setView('proDone'); if (onActivated) onActivated(); } else done('pro'); }
    else { setErrMsg(tr('proInvalidKey', 'This key is not valid. Check your email for the correct key.')); }
  };

  const overlay = {
    position: 'fixed', inset: 0, zIndex: 100000,
    background: 'rgba(4,4,10,.78)', backdropFilter: 'blur(8px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 'calc(env(safe-area-inset-top, 0px) + 16px) 16px calc(env(safe-area-inset-bottom, 0px) + 16px)', boxSizing: 'border-box',
    fontFamily: 'inherit',
  };
  const card = {
    position: 'relative', width: '100%', maxWidth: 360,
    background: '#0e0b16', border: '1px solid rgba(255,255,255,.08)',
    borderRadius: 24, padding: '26px 20px 20px', color: '#f5f5f5',
    boxShadow: '0 20px 60px rgba(0,0,0,.6)',
    maxHeight: 'calc(100vh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 32px)', overflowY: 'auto',
  };
  const cardWide = Object.assign({}, card, { maxWidth: 460 });
  const btnGold = {
    width: '100%', background: 'linear-gradient(135deg,#f0d78a,#c9a84c)', color: '#1a1408', border: 'none',
    padding: '14px 12px', borderRadius: 24, fontSize: (.74*readScale)+'rem', fontWeight: 700,
    letterSpacing: '.01em', cursor: 'pointer',
    fontFamily: 'inherit', marginBottom: 8,
  };
  // Secondary CTA — same shape as btnGold but outlined (gold border, transparent
  // bg). Used to offer the OTHER tier alongside the primary CTA.
  const btnGoldOutline = {
    width: '100%', background: 'transparent', color: '#f0d78a',
    border: '1px solid rgba(240,215,138,.5)', padding: '13px 12px', borderRadius: 24,
    fontSize: (.7*readScale)+'rem', fontWeight: 700, letterSpacing: '.01em',
    cursor: 'pointer', fontFamily: 'inherit',
    marginBottom: 8,
  };
  const btnGhost = {
    width: '100%', background: 'rgba(255,255,255,.06)', color: 'rgba(228,216,191,.75)',
    border: '1px solid rgba(255,255,255,.1)', padding: '12px 12px',
    borderRadius: 24, fontSize: (.66*readScale)+'rem', fontWeight: 600, letterSpacing: '.01em',
    cursor: 'pointer', fontFamily: 'inherit',
  };

  // ── The gift (Dec 2026): who it is for → the purchase → the card to send (store apps) / the e-mail (web)
  const GL = GF_TX[lang] ? lang : 'EN';
  const [gTo, setGTo] = useState('');
  const [gMail, setGMail] = useState('');
  const [gRes, setGRes] = useState(null);      // { key, to, mailed }
  const [gUrl, setGUrl] = useState('');
  const [gBlob, setGBlob] = useState(null);
  const [gCopied, setGCopied] = useState(false);
  const gMailOk = !gMail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(gMail.trim());
  const gPrice = (PF_PX.map && PF_PX.map.gift) || (PF_STORE ? '' : ((PF_PX.map && PF_PX.map.pro_ai) || ((lang === 'EN' || lang === 'ja' || lang === 'zh' || lang === 'zhTW') ? '€19.99' : '19,99 €')));
  const gShow = (g) => { setGRes({ key: g.key, to: g.to || '', mailed: !!g.mailed }); setView('giftDone'); };
  useEffect(() => {   // a gift paid earlier whose key did not arrive (no connection then): it comes now
    if (view !== 'gift' || !PF_STORE) return; let on = true;
    pfGiftRetry(licenseKey).then((r) => { if (on && r && r.gifts && r.gifts[0]) gShow(r.gifts[r.gifts.length - 1]); }).catch(() => {});
    return () => { on = false; };
  }, [view]);
  useEffect(() => {   // the card as a picture, made once the key is here
    if (view !== 'giftDone' || !gRes) return; let on = true, u = '';
    pfGiftCard(GL, gRes.key, gRes.to).then((b) => { if (!on) return; u = URL.createObjectURL(b); setGBlob(b); setGUrl(u); }).catch(() => {});
    return () => { on = false; if (u) { try { URL.revokeObjectURL(u); } catch (_) {} } };
  }, [view, gRes]);
  const buyGift = async () => {
    if (buyBusy || !gMailOk) return;
    const gift = { to: gTo.trim().slice(0, 40), lang: _GF_LANG[GL] || 'en' };
    try { window.posthog && window.posthog.capture('gift_checkout', { store: PF_AND ? 'google' : PF_IOS ? 'apple' : 'web', mail: !!gift.email }); } catch (_) {}
    if (!PF_STORE) return openCheckout('gift', gift);   // the web: Paddle's window; the card comes by e-mail
    setBuyBusy(true); setBuyMsg('');
    const r = await openCheckout('gift', gift);
    setBuyBusy(false);
    if (r && r.ok && r.gifts && r.gifts[0]) gShow(r.gifts[r.gifts.length - 1]);
    else if (!(r && r.cancelled)) setBuyMsg(tr('iosBuyFail', 'The purchase could not be completed. Please try again.') + _pfIosWhy(r));
  };
  const gFile = () => (gBlob ? new File([gBlob], 'paintiano-gift.png', { type: 'image/png' }) : null);
  const gSend = async () => {
    const f = gFile(), text = gfT(GL, 'shareTx', { k: gRes.key });
    try { if (f && navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) { await navigator.share({ files: [f], text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); setGCopied(true); } catch (_) {}
  };
  const gSave = async () => {
    const f = gFile(); if (!f) return;
    const fine = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (!fine || PF_STORE) { try { if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { const a = document.createElement('a'); a.href = gUrl; a.download = 'paintiano-gift.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a); } catch (_) {}
  };
  const gCopy = async () => { try { await navigator.clipboard.writeText(gRes.key); setGCopied(true); setTimeout(() => setGCopied(false), 1600); } catch (_) { try { window.prompt('', gRes.key); } catch (__) {} } };
  if (view === 'gift' || view === 'giftDone' || view === 'giftWeb') {
    const serif = "'Cormorant Garamond','Palatino Linotype',Georgia,serif";
    const lab = { display: 'block', fontSize: 12.5, color: 'rgba(228,216,191,.62)', margin: '14px 0 6px' };
    const inp = { width: '100%', boxSizing: 'border-box', padding: '13px 14px', borderRadius: 14, border: '1px solid rgba(255,255,255,.16)', background: 'rgba(255,255,255,.05)', color: '#e4d8bf', fontSize: 16, fontFamily: 'inherit', outline: 'none' };
    return (
      <div style={overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}>
        <button onClick={onClose} aria-label="Close" style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', right: 16, zIndex: 100001, width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.14)', color: '#ddd', fontSize: 22, cursor: 'pointer', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        <div style={Object.assign({}, card, { maxWidth: 380, fontFamily: "'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif" })}>
          {view === 'gift' && (<>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ fontSize: 30, lineHeight: 1 }}>🎁</span><span style={{ font: '600 32px/1 ' + serif, color: '#f0d78a' }}>{gfT(GL, 'h')}</span></div>
            <p style={{ margin: '12px 0 4px', fontSize: 14.5, lineHeight: 1.45, color: 'rgba(228,216,191,.86)' }}>{gfT(GL, 's')}</p>
            <label style={lab}>{gfT(GL, 'to')}</label>
            <input type="text" value={gTo} maxLength={40} autoComplete="off" placeholder={gfT(GL, 'toPh')} onChange={(e) => setGTo(e.target.value)} style={inp} />
            <p style={{ margin: '9px 0 18px', fontSize: 12.5, lineHeight: 1.4, color: 'rgba(228,216,191,.55)' }}>{gfT(GL, PF_STORE ? 'noteS' : 'noteW')}</p>
            {buyMsg ? <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#f0b48a', textAlign: 'center' }}>{buyMsg}</p> : null}
            <button type="button" disabled={buyBusy || !gMailOk} onClick={buyGift} style={Object.assign({}, btnGold, { height: 54, fontSize: 17, borderRadius: 17, marginBottom: 4, opacity: (buyBusy || !gMailOk) ? .55 : 1 })}>{gfT(GL, 'go', { p: gPrice }).replace(/\s·\s$/, '')}</button>
            <button type="button" onClick={() => { setBuyMsg(''); setView('intro'); }} style={Object.assign({}, btnGhost, { marginTop: 6, border: 'none', background: 'none' })}>{gfT(GL, 'back')}</button>
          </>)}
          {view === 'giftDone' && gRes && (<>
            <div style={{ textAlign: 'center', font: '600 30px/1.1 ' + serif, color: '#f0d78a' }}>{gfT(GL, 'okH')}</div>
            <p style={{ margin: '8px 0 14px', fontSize: 13.5, lineHeight: 1.45, color: 'rgba(228,216,191,.78)', textAlign: 'center' }}>{gfT(GL, 'okS')}</p>
            <div style={{ borderRadius: 16, overflow: 'hidden', aspectRatio: '4 / 5', background: '#111', border: '1px solid rgba(255,208,122,.3)' }}>{gUrl ? <img src={gUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button type="button" onClick={gSend} disabled={!gBlob} style={Object.assign({}, btnGold, { flex: 1, marginBottom: 0, fontSize: 16, borderRadius: 16 })}>{gfT(GL, 'send')}</button>
              <button type="button" onClick={gSave} disabled={!gBlob} style={Object.assign({}, btnGoldOutline, { flex: 1, marginBottom: 0, fontSize: 15, borderRadius: 16 })}>{gfT(GL, 'save')}</button>
            </div>
            <button type="button" onClick={gCopy} style={{ display: 'block', width: '100%', marginTop: 12, background: 'none', border: 'none', color: 'rgba(228,216,191,.62)', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer' }}>{gfT(GL, 'key')}: <b style={{ color: '#ffd07a', letterSpacing: '.03em' }}>{gRes.key}</b> · {gCopied ? gfT(GL, 'copied') : gfT(GL, 'copy')}</button>
          </>)}
          {view === 'giftWeb' && (<>
            <div style={{ textAlign: 'center', fontSize: 40 }}>🎁</div>
            <div style={{ textAlign: 'center', font: '600 30px/1.1 ' + serif, color: '#f0d78a', marginTop: 6 }}>{gfT(GL, 'webH')}</div>
            <p style={{ margin: '10px 0 18px', fontSize: 14.5, lineHeight: 1.45, color: 'rgba(228,216,191,.82)', textAlign: 'center' }}>{gfT(GL, 'webS')}</p>
            <button type="button" onClick={onClose} style={Object.assign({}, btnGold, { marginBottom: 0 })}>OK</button>
          </>)}
        </div>
      </div>
    );
  }

  // The page itself (Dec 2026): one scrolling sheet, its top made for what opened it (see PwSheet). The key entry,
  // the Free/Pro comparison, the refund and the short notes keep the small card below.
  if (view === 'intro' || view === 'proDone') {
    const sit = view === 'proDone' ? 'done' : (renew || (proStatus === 'pro' && aiExpired)) ? 'renew' : upgradeOnly ? 'pass' : reason === 'ai_trial' ? 'ai' : 'main';
    const m = PF_PX.map || {};
    return (<PwSheet L={PW_TX[lang] ? lang : 'EN'} sit={sit} ctx={ctx} pwPaint={pwPaint} pwSong={pwSong} pwAi={pwAi} onAiPlay={onAiPlay}
      pxPro={m.pro || pwEur(lang)} pxPass={m.up || pwEur(lang)} pxBook={m.book || pwEurBook(lang)} store={PF_AND ? 'google' : PF_IOS ? 'apple' : null}
      busy={buyBusy} msg={PF_STORE ? buyMsg : ''} onBuyPro={buyPro} onBuyPass={buyPass} onClose={onClose}
      onKey={() => setView('key')} onCompare={() => setView('about')} onRestore={PF_STORE ? restore : null} restoreLabel={tr('iosRestore', 'Restore purchases')}
      aiUntil={aiUntil} aiExpired={aiExpired} onGift={() => { setBuyMsg(''); setView('gift'); }} giftLabel={gfT(GF_TX[lang] ? lang : 'EN', 'btn')} />);
  }

  return (
    <div style={overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose(); }}>
      {view !== 'success' && (
        <button onClick={onClose} aria-label="Close" style={{
          position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', right: 16, zIndex: 100001,   // below the status bar: under it the tap never arrives (the iOS app)
          width: 38, height: 38, borderRadius: '50%',
          background: 'rgba(255,255,255,.1)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,.14)',
          color: '#ddd', fontSize: 22, cursor: 'pointer', lineHeight: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(0,0,0,.5)',
        }}>×</button>
      )}
      <div style={view === 'about' ? cardWide : card}>
        {view === 'key' && (
          <>
            <p style={{ fontSize: (.85*readScale)+'rem', fontWeight: 600, margin: '0 0 14px' }}>
              {tr('proEnterKey', 'Enter your license key')}
            </p>
            <input
              type="text" value={keyInput} autoFocus
              onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              style={{
                width: '100%', boxSizing: 'border-box', background: '#04040a',
                border: '1px solid rgba(255,255,255,.18)', borderRadius: 5,
                padding: '10px 12px', fontSize: (.78*readScale)+'rem', color: '#f5f5f5',
                fontFamily: 'monospace', letterSpacing: '.06em', marginBottom: 10,
              }}
            />
            {errMsg && <p style={{ color: '#e57373', fontSize: (.62*readScale)+'rem', margin: '0 0 10px' }}>{errMsg}</p>}
            <button style={Object.assign({}, btnGold, { opacity: (busy || !keyInput) ? .5 : 1, cursor: busy ? 'wait' : 'pointer' })}
                    disabled={busy || !keyInput} onClick={submit}>
              {busy ? '…' : tr('proActivate', 'Activate')}
            </button>
            <button style={btnGhost} onClick={() => { setView('intro'); setErrMsg(''); }}>
              {tr('proBack', 'Back')}
            </button>
          </>
        )}

        {view === 'about' && (
          <>
            <p style={{ margin: '0 0 4px' }}>
              <span onClick={() => setView('intro')} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setView('intro'); } }}
                style={{ color: '#888', fontSize: (.62*readScale)+'rem', letterSpacing: '.04em', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 0' }}>
                ← {tr('proBack', 'Back')}
              </span>
            </p>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <div style={{
                display: 'inline-flex', width: 46, height: 46, borderRadius: '50%',
                alignItems: 'center', justifyContent: 'center',
                background: 'rgba(201,168,76,.12)', color: GOLD, fontSize: 22, marginBottom: 10,
              }}>✦</div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0 0 4px', fontFamily: "'Cormorant Garamond',serif" }}>
                {tr('proAboutTitle3', 'Paintiano Pro · Pro AI')}
              </p>
              <p style={{ fontSize: (.72*readScale)+'rem', color: GOLD, margin: 0, letterSpacing: '.04em', fontStyle: 'italic', opacity: .9 }}>
                {tr('proAboutLead3', 'Two ways to unlock — pick what fits how you create.')}
              </p>
            </div>

            {/* ─── 3-column comparison table (Free · Pro · Pro AI) ─────────
                Mirrors the one in the ? help popup so the user sees the same
                tier hierarchy in both places. Pro column tinted gold, Pro AI
                column tinted purple. AI features collapsed to one row with a
                credits-note footnote. */}
            <p style={{ fontSize: (.66*readScale)+'rem', color: GOLD, letterSpacing: '.18em', textTransform: 'uppercase', margin: '0 0 10px', opacity: .8 }}>
              {tr('proAboutCompareTitle3', 'Free · Pro · Pro AI')}
            </p>
            {(() => {
              const GOLD_BG = 'rgba(201,168,76,.08)';
              const GOLD_BG_HDR = 'rgba(201,168,76,.16)';
              const PURPLE_BG = 'rgba(220,150,255,.07)';
              const PURPLE_BG_HDR = 'rgba(220,150,255,.14)';
              const FREE_FG = 'rgba(228,216,191,.6)';
              const CELL_TXT = 'rgba(228,216,191,.85)';
              const cellSty = {
                padding: '7px 4px', textAlign: 'center',
                fontSize: (.62*readScale)+'rem',
                borderBottom: '1px solid rgba(255,255,255,.06)', lineHeight: 1.25,
              };
              const labelSty = Object.assign({}, cellSty, {
                textAlign: 'left', color: 'rgba(228,216,191,.78)',
                fontSize: (.62*readScale)+'rem', paddingLeft: 2,
              });
              const hdrBase = {
                padding: '8px 4px', textAlign: 'center',
                fontSize: (.58*readScale)+'rem', fontWeight: 700,
                letterSpacing: '.1em', textTransform: 'uppercase',
                borderBottom: '1px solid rgba(255,255,255,.12)', lineHeight: 1.2,
              };
              const yes = '✓';
              const no = '—';
              const allWord = tr('tierAll', 'all');
              const inf = tr('tierUnlimited', '30/day');
              const ronly = tr('tierReadOnly', 'preview only');
              const credits3 = tr('tier3Credits', '1 try per mode');
              const rows = [
                [tr('tierRowArtists', 'Artists'),       '9',     '24',     '24',  null],
                [tr('tierRowComposers', 'Composers'),   '3',     '15',     '15',  null],
                [tr('tierRowDaily', 'Artist & composer of the day'), yes,   no,       no,    '✦'],
                [tr('tierRowTypes', 'Paint types'),     '∞',     '∞',  '∞', null],
                [tr('tierRowSig', 'Signature'),         yes,     yes,      yes,   null],
                [tr('tierRowFusion', 'Fusion & Jam session'), no, yes,     yes,   null],
                [tr('tierRowPalette', 'Custom palette'),ronly,   yes,      yes,   null],
                [tr('tierRowMine', 'My Music · My Images'), '1 + 1', '5 + 5', '5 + 5', null],
                [tr('tierRowDpi', 'A3 export'),    no,      yes,      yes,   null],
                [tr('tierRowWmark', 'Watermark'),       yes,     no,       no,    null],
                [tr('tierRowBook', 'The Book of Golden Music'), tr('tierBookSum', 'summary'), yes, yes, null],
                [tr('tierRowAi', 'AI features'),        credits3, credits3, inf,  '✦'],
                [tr('proValueLife', 'Lifetime access'), no,      yes,      yes,   null],
              ];
              return (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 8 }}>
                  <thead>
                    <tr>
                      <th style={Object.assign({}, hdrBase, { textAlign: 'left', color: 'rgba(228,216,191,.6)', paddingLeft: 2 })}></th>
                      <th style={Object.assign({}, hdrBase, { color: FREE_FG })}>{tr('tierFreeName', 'Free')}</th>
                      <th style={Object.assign({}, hdrBase, { color: GOLD, background: GOLD_BG_HDR })}>{tr('tierProName', 'Pro')}</th>
                      <th style={Object.assign({}, hdrBase, { color: AI_PURPLE, background: PURPLE_BG_HDR })}>{tr('tierProAiName', 'Pro AI')}</th>
                    </tr>
                    <tr>
                      <th style={Object.assign({}, cellSty, { textAlign: 'left' })}></th>
                      <th style={Object.assign({}, cellSty, { color: FREE_FG, fontWeight: 500 })}>{pfPx('€0')}</th>
                      <th style={Object.assign({}, cellSty, { color: GOLD, fontWeight: 600, background: GOLD_BG })}>{(PF_PX.map && PF_PX.map.pro) || pwEur(lang)}</th>
                      <th style={Object.assign({}, cellSty, { color: AI_PURPLE, fontWeight: 600, background: PURPLE_BG })}>{((PF_PX.map && PF_PX.map.pro) || pwEur(lang)) + ' + ' + ((PF_PX.map && PF_PX.map.up) || pwEur(lang))}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([label, f, p, a, icon], i) => (
                      <tr key={i}>
                        <td style={labelSty}>
                          {icon && <span style={{ color: AI_PURPLE, marginRight: 5 }}>{icon}</span>}
                          {label}
                        </td>
                        <td style={Object.assign({}, cellSty, { color: FREE_FG })}>{f}</td>
                        <td style={Object.assign({}, cellSty, { color: CELL_TXT, background: GOLD_BG })}>{p}</td>
                        <td style={Object.assign({}, cellSty, { color: CELL_TXT, background: PURPLE_BG })}>{a}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })()}
            <p style={{ fontSize: (.58*readScale)+'rem', color: 'rgba(228,216,191,.45)', fontStyle: 'italic', letterSpacing: '.04em', textAlign: 'center', margin: '0 0 22px', lineHeight: 1.45 }}>
              {tr('tierAiCreditsNote', 'One free try per AI mode: text mood · Mood-from-image · AI Compose · Atmosphere + Melody share two.')}
            </p>

            {/* ─── How Free tier actually behaves ─────────────────────────
                Three short explainer paragraphs that map to the things the
                user will hit immediately on the canvas. Helps clarify why
                certain buttons show a PRO badge or a small "preview only"
                state before the upgrade. */}
            <p style={{ fontSize: (.66*readScale)+'rem', color: GOLD, letterSpacing: '.18em', textTransform: 'uppercase', margin: '0 0 10px', opacity: .8 }}>
              {tr('proAboutHowFreeTitle', 'How Free tier behaves')}
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px' }}>
              {[
                ['proAboutHowFree1', 'Eight artists are unlocked from day one. Each unlocked artist has a Pro partner — tap them to see who it is, but only Pro paints with that partner.'],
                ['proAboutHowFree2', 'Custom palette shows the default 12 colours; editing your own colours is Pro.'],
                ['proAboutHowFree3', 'Each AI feature (✦) has 1 free try — text mood, Mood-from-image, AI Compose; Atmosphere + Melody share two — then the AI Pass gives you up to 30 pieces & melodies a day. Exports always carry a watermark on Free.'],
              ].map(([k, fb], i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '0 0 11px', fontSize: (.68*readScale)+'rem', lineHeight: 1.5, color: '#cccccc' }}>
                  <span style={{ color: GOLD, flexShrink: 0, marginTop: 1, fontSize: (.7*readScale)+'rem' }}>·</span>
                  <span>{tr(k, fb)}</span>
                </li>
              ))}
            </ul>

            {/* ─── Honest about the tiers ────────────────────────────────
                The original "Honest about what Pro isn't" updated for the
                two-tier upgrade path. Sets expectations: no subscriptions,
                no cloud, license is one-device-at-a-time. */}
            <p style={{ fontSize: (.66*readScale)+'rem', color: GOLD, letterSpacing: '.18em', textTransform: 'uppercase', margin: '0 0 10px', opacity: .8 }}>
              {tr('proAboutHonestTitle3', 'Honest about Pro and the AI Pass')}
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px' }}>
              {[
                ['proAboutHonest3_1', 'Both tiers are one-time payments. No subscription, ever. The price you pay today stays valid forever.'],
                ['proAboutHonest3_2', 'Plain Pro removes the watermark and unlocks all artists, paint types and the custom palette — but AI features keep the same one free try per mode as Free.'],
                ['proAboutHonest3_3', 'Pro AI is for people who actually use the ✦ AI features regularly. If you mostly play your own music or load files, plain Pro is the better fit.'],
                ['proAboutHonest3_4', 'No cloud storage. Paintings save to your own device. Your license key works on up to 5 devices, one at a time.'],
              ].map(([k, fb], i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '0 0 9px', fontSize: (.66*readScale)+'rem', lineHeight: 1.5, color: '#a8a8a8' }}>
                  <span style={{ color: '#666', flexShrink: 0, marginTop: 1 }}>·</span>
                  <span>{tr(k, fb)}</span>
                </li>
              ))}
            </ul>

            {/* ─── Dual CTAs (Pro gold, Pro AI purple) ──────────────────── */}
            {PRO_CFG.checkoutDisabled ? (
              <>
                <div style={{...btnGold, opacity:.45, cursor:'default', pointerEvents:'none', display:'flex', flexDirection:'column', gap:2, padding:'14px 18px'}}>
                  <span>{tr('proComingSoon', 'Checkout returns in a few days')}</span>
                  <span style={{fontSize:(.6*readScale)+'rem', fontWeight:400, opacity:.75, letterSpacing:'.02em'}}>
                    {tr('proCheckoutMoving', 'we\u2019re switching payment providers')}
                  </span>
                </div>
                <p style={{ color: GOLD, fontSize: (.58*readScale)+'rem', textAlign: 'center', margin: '0 0 10px', letterSpacing: '.04em', opacity: .65 }}>
                  {tr('proCheckoutETA', 'expected back in a few days')}
                </p>
              </>
            ) : (
              <>
                {/* Free: Pro (the AI Pass comes after it) · Pro: the AI Pass */}
                {!upgradeOnly ? (
                <button style={Object.assign({}, btnGold, { marginBottom: 10 })} onClick={buyPro}>
                  {(PW_TX[lang] || PW_TX.EN).ctaPro} — {(PF_PX.map && PF_PX.map.pro) || pwEur(lang)}
                </button>
                ) : (
                <button style={Object.assign({}, btnGold, { marginBottom: 10 })} onClick={buyPass}>
                  {(renew || aiExpired) ? (PW_TX[lang] || PW_TX.EN).ctaRen : (PW_TX[lang] || PW_TX.EN).ctaPass} — {(PF_PX.map && PF_PX.map.up) || pwEur(lang)}
                </button>
                )}
              </>
            )}
            <button style={btnGhost} onClick={() => setView('key')}>
              {tr('proHaveKey', 'I already have a key')}
            </button>
            <p style={{ textAlign: 'center', margin: '10px 0 0' }}>
              <span onClick={() => setView('intro')} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setView('intro'); } }}
                style={{ color: '#888', fontSize: (.6*readScale)+'rem', letterSpacing: '.04em', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 2 }}>
                ← {tr('proBack', 'Back')}
              </span>
            </p>
          </>
        )}

        {view === 'refund' && (() => {
          const MAIL = 'hello@paintiano.app';
          const GREEN = '#9be0b8', AMBER = '#f0b48a';
          const head = (ic, bg, title, sub) => (
            <>
              <div style={{ textAlign: 'center', marginBottom: 14 }}>
                <div style={{ display: 'inline-flex', width: 64, height: 64, borderRadius: '50%', alignItems: 'center', justifyContent: 'center', background: bg, color: '#fff', fontSize: 28 }}>{ic}</div>
              </div>
              <p style={{ fontSize: (1.05*readScale)+'rem', fontWeight: 800, textAlign: 'center', margin: '0 0 6px', lineHeight: 1.2 }}>{title}</p>
              <p style={{ fontSize: (.66*readScale)+'rem', color: 'rgba(228,216,191,.66)', textAlign: 'center', margin: '0 0 18px', lineHeight: 1.45 }}>{sub}</p>
            </>
          );
          const rows = (list) => (
            <div style={{ border: '1px solid rgba(255,255,255,.1)', borderRadius: 18, padding: '6px 16px', background: 'rgba(255,255,255,.03)', marginBottom: 14 }}>
              {list.filter(Boolean).map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', fontSize: (.72*readScale)+'rem', borderTop: i ? '1px solid rgba(255,255,255,.07)' : 0 }}>
                  <span style={{ color: 'rgba(228,216,191,.66)' }}>{r[0]}</span>
                  <span style={{ fontWeight: 700, textAlign: 'right', color: r[2] || '#f5f5f5' }}>{r[1]}</span>
                </div>
              ))}
            </div>
          );
          const pill = (label, onClick, gold) => (
            <button type="button" onClick={onClick} disabled={rfBusy} style={{ display: 'block', width: '100%', border: 0, borderRadius: 999, padding: 14, textAlign: 'center', fontWeight: 800, fontSize: (.8*readScale)+'rem', fontFamily: 'inherit', cursor: 'pointer', opacity: rfBusy ? .55 : 1,
              background: gold ? 'linear-gradient(135deg,#f0d78a,#c9a84c)' : 'rgba(255,255,255,.12)', color: gold ? '#0a0a12' : '#f5f5f5' }}>{label}</button>
          );
          const note = (txt) => (<p style={{ fontSize: (.6*readScale)+'rem', color: 'rgba(228,216,191,.5)', textAlign: 'center', margin: '12px 0 0', lineHeight: 1.5 }}>{txt}</p>);
          const rfBack = () => { if (reason === 'refund') { onClose && onClose(); } else setView('intro'); };
          const of = (n, m) => tr('refundOf', '{n} of {m}').replace('{n}', n).replace('{m}', m);
          const back = (
            <p style={{ textAlign: 'center', margin: '14px 0 0' }}>
              <span onClick={rfBack} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rfBack(); } }}
                style={{ color: 'rgba(228,216,191,.6)', fontSize: (.62*readScale)+'rem', cursor: 'pointer' }}>← {tr('proBack', 'Back')}</span>
            </p>
          );
          if (!rf) return (
            <>
              {head('↩', 'rgba(255,255,255,.1)', tr('refundAskT', 'Get a refund?'), rfErr ? tr('refundErr', 'Could not connect. Try again in a moment.') : '…')}
              {rfErr && pill(tr('refundDoPlain', 'Ask for the refund'), openRefund, false)}
              {back}
            </>
          );
          const name = rf.kind === 'pass' ? tr('refundPassName', 'AI pass') : rf.kind === 'pro_ai' ? 'Paintiano Pro AI' : 'Paintiano Pro';
          const money = pfMoney(rf.amount_cents, rf.currency, lang);
          const bought = rf.bought ? pfFmtDay(Date.parse(rf.bought), lang) : '';
          const exRow = (rf.exports != null) ? [tr('refundRowExports', 'Watermark-free exports'), of(rf.exports, rf.max_exports), rf.exports > rf.max_exports ? AMBER : GREEN] : null;
          const aiRow = (rf.kind !== 'pro' || rf.ai > 0) ? [tr('refundRowAi', 'AI pieces & melodies'), of(rf.ai, rf.max_ai), rf.ai > rf.max_ai ? AMBER : GREEN] : null;
          if (rf.done) return (
            <>
              {head('✓', 'radial-gradient(circle at 35% 30%, rgba(155,224,184,.34), rgba(63,169,122,.2) 60%, #15111d)', tr('refundOkT', 'Request received'), tr('refundOkSub', 'The money goes back to the same payment method, usually within a few days.'))}
              {rows([money ? [tr('refundRowAmount', 'We refund'), money] : null, [tr('refundRowConfirm', 'Confirmation'), tr('refundByPaddle', 'by e-mail from Paddle')]])}
              {pill(tr('refundOkBtn', 'Got it'), () => onClose && onClose(), true)}
              {note(tr('refundOkNote', 'Thank you for trying Paintiano.'))}
            </>
          );
          if (rf.eligible) return (
            <>
              {head('↩', 'rgba(255,255,255,.1)', tr('refundAskT', 'Get a refund?'), tr('refundBought', '{p} · bought {d}').replace('{p}', name).replace('{d}', bought))}
              {rows([money ? [tr('refundRowAmount', 'We refund'), money] : null, exRow, aiRow,
                [tr('refundRowOff', 'Switched off on this key'), rf.kind === 'pass' ? tr('refundOffPass', 'AI · Pro stays') : rf.kind === 'pro_ai' ? tr('refundOffProAi', 'Pro and AI') : tr('refundOffPro', 'Pro')]])}
              {pill(money ? tr('refundDo', 'Refund {a}').replace('{a}', money) : tr('refundDoPlain', 'Ask for the refund'), doRefund, false)}
              {rfErr && note(tr('refundErr', 'Could not connect. Try again in a moment.'))}
              {note(rf.kind === 'pass' ? tr('refundAskNotePass', 'Pro stays yours, and so do the pieces you already have.') : tr('refundAskNote', 'The key stops working on all devices. Paintings and pieces you already have stay yours.'))}
              {back}
            </>
          );
          const byRule = rf.reason === 'late' || rf.reason === 'exports' || rf.reason === 'ai';
          const mailHref = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Refund') + '&body=' + encodeURIComponent('Licence key: ' + (licenseKey || ''));
          return (
            <>
              {head('!', 'radial-gradient(circle at 35% 30%, rgba(240,180,138,.34), rgba(217,113,61,.2) 60%, #15111d)', tr('refundNoT', 'This one needs a person'), byRule ? tr('refundNoSub', 'A refund by itself is for the first 14 days and ordinary trying out.') : tr('refundNoSubOther', 'This refund cannot be done by itself.'))}
              {byRule && rows([exRow, aiRow, bought ? [tr('refundRowBought', 'Bought'), bought, rf.reason === 'late' ? AMBER : GREEN] : null])}
              <a href={mailHref} style={{ display: 'block', borderRadius: 999, padding: 14, textAlign: 'center', fontWeight: 800, fontSize: (.8*readScale)+'rem', background: 'rgba(255,255,255,.12)', color: '#f5f5f5', textDecoration: 'none' }}>{tr('refundWrite', 'Write to us')}</a>
              {note(tr('refundNoNote', 'If you think a refund is due, write to {e} — we will look at it in person.').replace('{e}', MAIL))}
              {back}
            </>
          );
        })()}

        {view === 'success' && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div style={{
              display: 'inline-flex', width: 46, height: 46, borderRadius: '50%',
              alignItems: 'center', justifyContent: 'center',
              background: 'rgba(201,168,76,.15)', color: GOLD, fontSize: 22, marginBottom: 12,
            }}>✓</div>
            <p style={{ fontSize: (.9*readScale)+'rem', fontWeight: 600, margin: '0 0 6px' }}>
              {okKind === 'pass' ? (PW_TX[lang] || PW_TX.EN).passOkH : tr('proWelcomeTitle', 'Welcome to Pro')}
            </p>
            <p style={{ fontSize: (.7*readScale)+'rem', color: '#9a9a9a', margin: 0, lineHeight: 1.5 }}>
              {okKind === 'pass' ? (PW_TX[lang] || PW_TX.EN).passOkS : tr('proWelcomeBody', 'All features unlocked on this device.')}
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
