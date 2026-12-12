// api/_lib/gift.js
// The gift (Dec 2026): Pro + AI bought for someone else.
//
//   app.paintiano.gift  (iOS consumable, Android consumable) or the Paddle gift price / Pro AI with custom_data.gift
//   → a NEW key, tier 'pro_ai', status 'active', ai_until = GIFT_UNOPENED.
//     The AI year starts when the key is entered for the first time (/api/validate opens it).
//   The buyer never gets this key as their own licence: the app shows it on a card to send.
//   When the buyer gave the recipient's e-mail, the recipient gets it by e-mail too.
//
// The row's raw_event carries { gift: { to, email, lang } }.

export const GIFT_PRODUCT = 'app.paintiano.gift';
// A date no pass can reach: "a gift not opened yet". Replaced by now + 1 year at the first entry.
export const GIFT_UNOPENED = '2099-12-31T00:00:00.000Z';
export const isUnopened = (row) => !!(row && row.ai_until && Date.parse(row.ai_until) === Date.parse(GIFT_UNOPENED));

const LANGS = ['en', 'sk', 'de', 'fr', 'es', 'pt', 'zh', 'zhTW', 'ja'];
export function giftLang(l) {
  const s = String(l || '').trim();
  if (LANGS.includes(s)) return s;
  const low = s.toLowerCase();
  if (/^zh-(tw|hk|mo|hant)/.test(low)) return 'zhTW';
  const two = low.slice(0, 2);
  return LANGS.includes(two) ? two : 'en';
}
// What the buyer typed, made safe to keep and to show: one line, no markup, at most 40 characters.
export function cleanName(s) { return String(s || '').replace(/[<>"'`\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
export function cleanEmail(s) { const e = String(s || '').trim().slice(0, 200); return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e) ? e : ''; }
export function giftInfo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return { to: cleanName(raw.to), email: cleanEmail(raw.email), lang: giftLang(raw.lang) };
}
export function giftOf(row) {
  let ev = row && row.raw_event;
  if (typeof ev === 'string') { try { ev = JSON.parse(ev); } catch { ev = null; } }
  return (ev && ev.gift) || null;
}
export const isGiftRow = (row) => !!(row && (row.product_id === GIFT_PRODUCT || giftOf(row)));

// ─── e-mail ──────────────────────────────────────────────────────────────────
const TX = {
  en: { sB: 'Your gift for {to} is ready', sB0: 'Your Paintiano gift is ready', sR: '{to}, you got Paintiano Pro as a gift', sR0: 'You got Paintiano Pro as a gift',
        hi: '{to}, a gift for you', hi0: 'A gift for you', what: 'Paintiano Pro + 12 months of AI', tag: 'Music that paints. For good, no subscription.',
        leadB: 'Here is the gift key. Send it to {to} or forward this e-mail.', leadR: 'Someone gave you Paintiano Pro: all 24 painters, no watermark, and AI music for 12 months.',
        year: 'Pro is for good. The 12 months of AI start on the day the key is entered.', key: 'Gift key', how: 'How to use it',
        s1: 'Open Paintiano: paintiano.app, or the app from the App Store or Google Play.', s2: 'Open the menu ⌄, tap Paintiano Pro, then “I have a key”.', s3: 'Paste the key. Pro opens right away.',
        amt: 'Amount', ref: 'Refunds: 14 days, as long as the key has not been used. Reply to this e-mail.', help: 'Questions? Just reply to this e-mail.' },
  sk: { sB: 'Darček je pripravený: {to}', sB0: 'Tvoj darček Paintiano je pripravený', sR: '{to}, máš darček: Paintiano Pro', sR0: 'Máš darček: Paintiano Pro',
        hi: '{to}, darček pre teba', hi0: 'Darček pre teba', what: 'Paintiano Pro + 12 mesiacov AI', tag: 'Hudba, ktorá maľuje. Navždy, bez predplatného.',
        leadB: 'Tu je darčekový kľúč. Pošli ho obdarovanému alebo mu prepošli tento e-mail.', leadR: 'Niekto ti daroval Paintiano Pro: všetkých 24 maliarov, bez vodoznaku a 12 mesiacov AI hudby.',
        year: 'Pro je navždy. 12 mesiacov AI sa začne počítať v deň, keď sa kľúč zadá.', key: 'Darčekový kľúč', how: 'Ako ho použiť',
        s1: 'Otvor Paintiano: paintiano.app alebo appku z App Store či Google Play.', s2: 'Otvor menu ⌄, ťukni na Paintiano Pro a potom na „Mám kľúč“.', s3: 'Vlož kľúč. Pro sa otvorí hneď.',
        amt: 'Suma', ref: 'Vrátenie peňazí: 14 dní, kým sa kľúč nepoužil. Stačí odpísať na tento e-mail.', help: 'Otázky? Stačí odpísať na tento e-mail.' },
  de: { sB: 'Dein Geschenk für {to} ist bereit', sB0: 'Dein Paintiano-Geschenk ist bereit', sR: '{to}, du hast Paintiano Pro geschenkt bekommen', sR0: 'Du hast Paintiano Pro geschenkt bekommen',
        hi: '{to}, ein Geschenk für dich', hi0: 'Ein Geschenk für dich', what: 'Paintiano Pro + 12 Monate KI', tag: 'Musik, die malt. Für immer, ohne Abo.',
        leadB: 'Hier ist der Geschenk-Schlüssel. Schick ihn an {to} oder leite diese E-Mail weiter.', leadR: 'Jemand hat dir Paintiano Pro geschenkt: alle 24 Maler, kein Wasserzeichen und 12 Monate KI-Musik.',
        year: 'Pro ist für immer. Die 12 Monate KI beginnen am Tag, an dem der Schlüssel eingegeben wird.', key: 'Geschenk-Schlüssel', how: 'So geht’s',
        s1: 'Öffne Paintiano: paintiano.app oder die App aus dem App Store oder Google Play.', s2: 'Öffne das Menü ⌄, tippe auf Paintiano Pro und dann auf „Ich habe einen Schlüssel“.', s3: 'Füge den Schlüssel ein. Pro ist sofort offen.',
        amt: 'Betrag', ref: 'Erstattung: 14 Tage, solange der Schlüssel nicht benutzt wurde. Antworte einfach auf diese E-Mail.', help: 'Fragen? Antworte einfach auf diese E-Mail.' },
  fr: { sB: 'Ton cadeau pour {to} est prêt', sB0: 'Ton cadeau Paintiano est prêt', sR: '{to}, on t’offre Paintiano Pro', sR0: 'On t’offre Paintiano Pro',
        hi: '{to}, un cadeau pour toi', hi0: 'Un cadeau pour toi', what: 'Paintiano Pro + 12 mois d’IA', tag: 'La musique qui peint. Pour toujours, sans abonnement.',
        leadB: 'Voici la clé cadeau. Envoie-la à {to} ou transfère cet e-mail.', leadR: 'Quelqu’un t’a offert Paintiano Pro : les 24 peintres, sans filigrane, et 12 mois de musique IA.',
        year: 'Pro est à toi pour toujours. Les 12 mois d’IA commencent le jour où la clé est saisie.', key: 'Clé cadeau', how: 'Comment l’utiliser',
        s1: 'Ouvre Paintiano : paintiano.app, ou l’app de l’App Store ou de Google Play.', s2: 'Ouvre le menu ⌄, touche Paintiano Pro, puis « J’ai une clé ».', s3: 'Colle la clé. Pro s’ouvre tout de suite.',
        amt: 'Montant', ref: 'Remboursement : 14 jours, tant que la clé n’a pas été utilisée. Réponds à cet e-mail.', help: 'Des questions ? Réponds simplement à cet e-mail.' },
  es: { sB: 'Tu regalo para {to} está listo', sB0: 'Tu regalo de Paintiano está listo', sR: '{to}, te han regalado Paintiano Pro', sR0: 'Te han regalado Paintiano Pro',
        hi: '{to}, un regalo para ti', hi0: 'Un regalo para ti', what: 'Paintiano Pro + 12 meses de IA', tag: 'Música que pinta. Para siempre, sin suscripción.',
        leadB: 'Aquí tienes la clave de regalo. Envíasela a {to} o reenvía este correo.', leadR: 'Alguien te ha regalado Paintiano Pro: los 24 pintores, sin marca de agua y 12 meses de música con IA.',
        year: 'Pro es para siempre. Los 12 meses de IA empiezan el día en que se introduce la clave.', key: 'Clave de regalo', how: 'Cómo usarla',
        s1: 'Abre Paintiano: paintiano.app o la app del App Store o Google Play.', s2: 'Abre el menú ⌄, toca Paintiano Pro y luego «Tengo una clave».', s3: 'Pega la clave. Pro se abre al instante.',
        amt: 'Importe', ref: 'Reembolso: 14 días, mientras la clave no se haya usado. Responde a este correo.', help: '¿Dudas? Responde a este correo.' },
  pt: { sB: 'O teu presente para {to} está pronto', sB0: 'O teu presente Paintiano está pronto', sR: '{to}, recebeste o Paintiano Pro de presente', sR0: 'Recebeste o Paintiano Pro de presente',
        hi: '{to}, um presente para ti', hi0: 'Um presente para ti', what: 'Paintiano Pro + 12 meses de IA', tag: 'Música que pinta. Para sempre, sem assinatura.',
        leadB: 'Aqui está a chave de presente. Envia-a a {to} ou reencaminha este e-mail.', leadR: 'Alguém te ofereceu o Paintiano Pro: os 24 pintores, sem marca de água e 12 meses de música com IA.',
        year: 'O Pro é para sempre. Os 12 meses de IA começam no dia em que a chave é introduzida.', key: 'Chave de presente', how: 'Como usar',
        s1: 'Abre o Paintiano: paintiano.app ou a app da App Store ou do Google Play.', s2: 'Abre o menu ⌄, toca em Paintiano Pro e depois em «Tenho uma chave».', s3: 'Cola a chave. O Pro abre logo.',
        amt: 'Valor', ref: 'Reembolso: 14 dias, enquanto a chave não tiver sido usada. Responde a este e-mail.', help: 'Dúvidas? Responde a este e-mail.' },
  zh: { sB: '送给 {to} 的礼物已准备好', sB0: '你的 Paintiano 礼物已准备好', sR: '{to}，你收到了一份 Paintiano Pro 礼物', sR0: '你收到了一份 Paintiano Pro 礼物',
        hi: '{to}，送给你的礼物', hi0: '送给你的礼物', what: 'Paintiano Pro + 12 个月 AI', tag: '会画画的音乐。永久拥有，无需订阅。',
        leadB: '这是礼物密钥。把它发给 {to}，或转发这封邮件。', leadR: '有人送了你 Paintiano Pro：全部 24 位画家、无水印，以及 12 个月的 AI 音乐。',
        year: 'Pro 永久有效。12 个月的 AI 从输入密钥的那天开始计算。', key: '礼物密钥', how: '如何使用',
        s1: '打开 Paintiano：paintiano.app，或从 App Store、Google Play 下载的 App。', s2: '打开菜单 ⌄，点 Paintiano Pro，再点“我有密钥”。', s3: '粘贴密钥，Pro 立即开启。',
        amt: '金额', ref: '退款：14 天内且密钥尚未使用。直接回复这封邮件即可。', help: '有问题？直接回复这封邮件。' },
  zhTW: { sB: '送給 {to} 的禮物已準備好', sB0: '你的 Paintiano 禮物已準備好', sR: '{to}，你收到了一份 Paintiano Pro 禮物', sR0: '你收到了一份 Paintiano Pro 禮物',
        hi: '{to}，送給你的禮物', hi0: '送給你的禮物', what: 'Paintiano Pro + 12 個月 AI', tag: '會畫畫的音樂。永久擁有，無需訂閱。',
        leadB: '這是禮物金鑰。把它傳給 {to}，或轉寄這封郵件。', leadR: '有人送了你 Paintiano Pro：全部 24 位畫家、無浮水印，以及 12 個月的 AI 音樂。',
        year: 'Pro 永久有效。12 個月的 AI 從輸入金鑰的那天開始計算。', key: '禮物金鑰', how: '如何使用',
        s1: '打開 Paintiano：paintiano.app，或從 App Store、Google Play 下載的 App。', s2: '打開選單 ⌄，點 Paintiano Pro，再點「我有金鑰」。', s3: '貼上金鑰，Pro 立即開啟。',
        amt: '金額', ref: '退款：14 天內且金鑰尚未使用。直接回覆這封郵件即可。', help: '有問題？直接回覆這封郵件。' },
  ja: { sB: '{to} さんへのギフトの準備ができました', sB0: 'Paintiano ギフトの準備ができました', sR: '{to} さん、Paintiano Pro のギフトが届きました', sR0: 'Paintiano Pro のギフトが届きました',
        hi: '{to} さん、あなたへのギフト', hi0: 'あなたへのギフト', what: 'Paintiano Pro + AI 12 か月', tag: '絵を描く音楽。ずっと使えて、サブスクなし。',
        leadB: 'ギフトキーはこちらです。{to} さんに送るか、このメールを転送してください。', leadR: 'Paintiano Pro が贈られました：24 人の画家すべて、透かしなし、そして 12 か月の AI 音楽。',
        year: 'Pro はずっと使えます。AI の 12 か月はキーを入力した日から始まります。', key: 'ギフトキー', how: '使い方',
        s1: 'Paintiano を開く：paintiano.app、または App Store / Google Play のアプリ。', s2: 'メニュー ⌄ を開き、Paintiano Pro をタップして「キーを持っています」へ。', s3: 'キーを貼り付けると、すぐに Pro が開きます。',
        amt: '金額', ref: '返金：キーが未使用なら 14 日以内。このメールに返信してください。', help: 'ご質問はこのメールに返信してください。' },
};
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (s, to) => String(s).replace(/\{to\}/g, to);

// who: 'buyer' | 'recipient'. → { subject, html, text }
export function giftEmail({ who, key, to, lang, amount, currency, orderId }) {
  const L = giftLang(lang), t = TX[L] || TX.en;
  const name = cleanName(to), nameH = esc(name);
  const safeKey = String(key).replace(/[^A-Z0-9-]/g, '');
  const buyer = who === 'buyer';
  const subject = buyer ? (name ? fill(t.sB, name) : t.sB0) : (name ? fill(t.sR, name) : t.sR0);
  const head = name ? fill(t.hi, nameH) : t.hi0;
  const lead = buyer ? (name ? fill(t.leadB, nameH) : fill(t.leadB, '').replace(/\s+([,.。，、])/g, '$1')) : t.leadR;
  const step = (n, s) => `<tr><td style="vertical-align:top;width:36px;padding:4px 14px 0 0;"><div style="width:26px;height:26px;border-radius:50%;background:rgba(201,168,76,0.18);color:#ffd07a;font-size:13px;font-weight:700;text-align:center;line-height:26px;">${n}</div></td><td style="vertical-align:top;padding:0 0 14px;font-size:14px;color:#e8e2d4;">${esc(s)}</td></tr>`;
  const receipt = buyer ? `<div style="margin:32px 0 0;padding-top:20px;border-top:1px solid rgba(232,226,212,0.10);font-size:12px;color:rgba(232,226,212,0.55);line-height:1.7;">
    ${orderId ? `<div>Order: ${esc(orderId)}</div>` : ''}${(amount != null && currency) ? `<div>${esc(t.amt)}: ${esc(amount)} ${esc(currency)}</div>` : ''}<div>${esc(t.ref)}</div></div>` : '';
  const html = `<!doctype html><html lang="${L === 'zhTW' ? 'zh-TW' : L}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#06060c;color:#e8e2d4;font-family:-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;line-height:1.55;">
<div style="max-width:560px;margin:0 auto;padding:28px 18px 48px;">
  <div style="border-radius:18px;overflow:hidden;border:1px solid rgba(255,208,122,0.35);background:#0b0b12;">
    <img src="https://paintiano.app/gift/card.jpg" width="560" alt="" style="display:block;width:100%;height:auto;border:0;">
    <div style="padding:22px 22px 26px;">
      <div style="font-family:Georgia,'Palatino Linotype',serif;font-style:italic;font-size:17px;color:#ffd07a;">${head}</div>
      <div style="font-family:Georgia,'Palatino Linotype',serif;font-size:28px;font-weight:600;color:#f4efe2;line-height:1.2;margin-top:6px;">${esc(t.what)}</div>
      <div style="font-size:14px;color:rgba(232,226,212,0.8);margin-top:8px;">${esc(t.tag)}</div>
      <div style="margin:20px 0 0;padding:18px 14px;border:1px solid rgba(255,208,122,0.6);border-radius:12px;background:rgba(201,168,76,0.08);text-align:center;">
        <div style="font-size:11px;font-weight:600;color:rgba(255,208,122,0.85);letter-spacing:0.16em;text-transform:uppercase;margin-bottom:8px;">${esc(t.key)}</div>
        <div style="font-family:'SF Mono',Menlo,Consolas,monospace;font-size:20px;font-weight:700;color:#ffd07a;letter-spacing:0.03em;white-space:nowrap;">${safeKey}</div>
      </div>
    </div>
  </div>
  <p style="font-size:15px;margin:26px 0 6px;">${lead}</p>
  <p style="font-size:14px;color:rgba(232,226,212,0.75);margin:0 0 20px;">${esc(t.year)}</p>
  <div style="font-family:Georgia,serif;font-size:19px;font-weight:600;color:#c9a84c;margin:24px 0 12px;">${esc(t.how)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">${step(1, t.s1)}${step(2, t.s2)}${step(3, t.s3)}</table>
  ${receipt}
  <div style="margin:28px 0 0;text-align:center;font-size:13px;color:rgba(232,226,212,0.6);">${esc(t.help)}</div>
  <div style="margin:32px 0 0;padding-top:20px;border-top:1px solid rgba(232,226,212,0.08);text-align:center;font-size:11px;color:rgba(232,226,212,0.4);line-height:1.7;">
    <div style="font-family:Georgia,serif;font-size:15px;font-weight:600;color:rgba(201,168,76,0.7);margin-bottom:6px;">Paintiano</div>
    Rastislav Ďurica · sole trader · Slovakia · IČO 34 594 671<br>
    <a href="https://paintiano.app/terms.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Terms</a> ·
    <a href="https://paintiano.app/privacy.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Privacy</a> ·
    <a href="https://paintiano.app/refunds.html" style="color:rgba(232,226,212,0.5);text-decoration:none;">Refunds</a>
  </div>
</div></body></html>`;
  const text = [subject, '', t.what, t.tag, '', `${t.key}: ${safeKey}`, '', buyer ? lead.replace(/<[^>]+>/g, '') : t.leadR, t.year, '',
    t.how + ':', '1. ' + t.s1, '2. ' + t.s2, '3. ' + t.s3, '', buyer ? t.ref : '', t.help, '', 'Paintiano · https://paintiano.app'].join('\n');
  return { subject, html, text };
}

// Send one gift e-mail through Resend. Never throws. → { ok, reason? }
export async function sendGiftEmail({ who, to: address, key, name, lang, amount, currency, orderId }) {
  const RESEND = process.env.RESEND_API_KEY;
  if (!RESEND) return { ok: false, reason: 'no_api_key' };
  const addr = cleanEmail(address);
  if (!addr) return { ok: false, reason: 'no_recipient' };
  const m = giftEmail({ who, key, to: name, lang, amount, currency, orderId });
  const bcc = (process.env.EMAIL_BCC || '').split(',').map((s) => s.trim()).filter(Boolean);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Paintiano <hello@paintiano.app>', to: [addr], ...(bcc.length ? { bcc } : {}), reply_to: 'hello@paintiano.app',
        subject: m.subject, html: m.html, text: m.text, tags: [{ name: 'category', value: 'gift_' + (who === 'buyer' ? 'buyer' : 'recipient') }] }),
    });
    if (!res.ok) { console.error('gift: Resend failed', res.status, (await res.text().catch(() => '')).slice(0, 300)); return { ok: false, reason: 'resend_http_' + res.status }; }
    return { ok: true };
  } catch (e) { console.error('gift: Resend threw', String(e).slice(0, 200)); return { ok: false, reason: 'resend_exception' }; }
}
