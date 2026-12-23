/* TRIAL ONLY (branch claude/project-thread-k5c695, never dev or main): the touch opening with a living Mosaic.
   Loaded by play.html only with ?dotyk=1 | 2 | 3 (the Mosaic's look: 1 glass, 2 watercolour, 3 brush).
   A dark screen with one pulsing dot; a touch plays a piano tone and its colour blooms under the finger. After a few
   touches the app's own first piece starts with the music and every tone lands as a large tile of the Mosaic in the
   app's own colour, tone by tone, in the order it sounds (a chord = one tile in bands). Then the Mosaic lifts and the
   app's painting of the same piece is there. Hooks: window.__pfDotyk.{ready,playing,start,col,note} set in 05-main.jsx. */
(() => {
  const P = window.__pfDotyk || (window.__pfDotyk = {});
  const V = Math.max(1, Math.min(3, +((location.search.match(/[?&]dotyk=(\d)/) || [])[1] || 1)));
  const NEED = 4;             // touches before the piece joins
  const MOSAIC_MS = 11000;    // how long the Mosaic grows before the painting shows
  const COLS = 6;             // tiles of one beat in a row: large enough to read each tone
  const SCALE = [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];   // C major pentatonic, low on the left
  const NAMES = { 0: 'C', 3: 'Ds', 6: 'Fs', 9: 'A' };
  const GROUND = V === 2 ? [239, 231, 214] : V === 3 ? [16, 14, 13] : [6, 6, 12];   // paper for the watercolour

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:'+(V===2?'#efe7d6':'#06060c')+';touch-action:none;-webkit-user-select:none;user-select:none';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const dot = document.createElement('div');
  dot.style.cssText = 'position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:'+(V===2?'#5a4a36':'#e4d8bf')+';pointer-events:none;animation:pfDotyk 1.8s ease-in-out infinite;transition:opacity .5s ease';
  const css = document.createElement('style');
  css.textContent = '@keyframes pfDotyk{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba('+(V===2?'90,74,54':'228,216,191')+',.45)}50%{transform:scale(1.3);box-shadow:0 0 0 26px rgba('+(V===2?'90,74,54':'228,216,191')+',0)}}';
  wrap.append(cv, dot);
  const mount = () => { document.head.appendChild(css); document.body.appendChild(wrap); size(); requestAnimationFrame(frame); };

  const ctx = cv.getContext('2d');
  const keep = document.createElement('canvas'), kctx = keep.getContext('2d');   // blooms that have finished growing
  const done = document.createElement('canvas'), dctx = done.getContext('2d');   // tiles that have landed
  const grain = document.createElement('canvas');
  let W = 0, H = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
    for (const c of [cv, keep, done, grain]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    if (V === 2) { const g = grain.getContext('2d'); for (let i = 0; i < W * H / 26; i++) { const d = Math.random() < 0.5; g.fillStyle = d ? `rgba(90,70,40,${0.03 + Math.random() * 0.05})` : `rgba(255,255,255,${0.1 + Math.random() * 0.2})`; g.fillRect(Math.random() * grain.width, Math.random() * grain.height, (1 + Math.random() * 2) * dpr, (1 + Math.random() * 1.4) * dpr); } }   // the paper's tooth
  };
  window.addEventListener('resize', size);

  // one colour per tone: the app's own (harmCol); a plain circle of fifths until the app is there
  const rgb = (m) => {
    if (P.col) { try { const c = P.col(m, 100); if (c && c.length >= 3) return [c[0] | 0, c[1] | 0, c[2] | 0]; } catch (_) {} }
    const h = ((m % 12) * 7 % 12) * 30, l = Math.max(0.34, Math.min(0.7, 0.36 + (m - 48) / 36 * 0.34)), s = 0.86;
    const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255 | 0; };
    return [f(0), f(8), f(4)];
  };
  const mix = (c, to, k) => [c[0] + (to[0] - c[0]) * k | 0, c[1] + (to[1] - c[1]) * k | 0, c[2] + (to[2] - c[2]) * k | 0];
  const css3 = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // ── the piano: the app's own samples ──────────────────────────────────────
  let ac = null; const bufs = {};
  const sampleOf = (m) => { let best = null; for (let d = 0; d <= 2 && best === null; d++) for (const k of [m - d, m + d]) if (NAMES[((k % 12) + 12) % 12] !== undefined) { best = k; break; } return best; };
  const load = () => {
    if (ac) return;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
    const want = new Set(SCALE.map(sampleOf));
    want.forEach((k) => { const nm = NAMES[k % 12] + (Math.floor(k / 12) - 1);
      fetch('/salamander/' + nm + '.mp3').then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then((b) => { bufs[k] = b; }).catch(() => {}); });
  };
  const tone = (m) => {
    if (!ac) return; if (ac.state !== 'running') { try { ac.resume(); } catch (_) {} }
    const k = sampleOf(m), b = bufs[k]; if (!b) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = Math.pow(2, (m - k) / 12);
    g.gain.setValueAtTime(0.9, ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime + 1.6, 0.6);
    s.connect(g).connect(ac.destination); s.start(); s.stop(ac.currentTime + 5);
  };
  load();

  // ── the bloom: colour that spreads from the finger like ink in water ─────────
  let blooms = [];
  const bloom = (x, y, m) => {
    const [r, g, b] = rgb(m), R = 40 + (84 - m) * 1.8, parts = [];
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, d = i ? Math.pow(Math.random(), 0.7) * R * 1.05 : 0;
      parts.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: i ? R * (0.16 + Math.random() * 0.5) : R * 0.95, a: i ? 0.08 + Math.random() * 0.13 : 0.5, lag: i ? d / (R * 1.05) * 0.55 : 0 }); }
    blooms.push({ x, y, r, g, b, parts, t: performance.now(), R });
  };
  const paintBloom = (c, B, k) => {
    c.globalCompositeOperation = V === 2 ? 'multiply' : 'lighter'; const am = V === 2 ? 1.9 : 1;
    for (const p of B.parts) { const e = Math.max(0, Math.min(1, (k - p.lag) / (1 - p.lag))); if (e <= 0) continue;
      const ease = 1 - Math.pow(1 - e, 3), rad = p.r * (0.25 + 0.75 * ease) * dpr, px = (B.x + p.x * ease) * dpr, py = (B.y + p.y * ease) * dpr;
      const gr = c.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, `rgba(${B.r},${B.g},${B.b},${Math.min(1, p.a * am * ease)})`); gr.addColorStop(V === 2 ? 0.8 : 0.55, `rgba(${B.r},${B.g},${B.b},${Math.min(1, p.a * am * (V === 2 ? 0.8 : 0.45) * ease)})`); gr.addColorStop(1, `rgba(${B.r},${B.g},${B.b},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(px, py, rad, 0, 6.283); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  };

  // ── the Mosaic: one tile per tone, in the order the tones sound ─────────────
  let cells = [], cx = 0, row = 0, t0 = 0, lift = 0;
  const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
  const back = (k) => { const s = 1.70158; k = k - 1; return 1 + (s + 1) * k * k * k + s * k * k; };   // lands a little past its size, then settles
  const tile = (c, T, k, baked) => {
    const n = T.n.length, g = V === 2 ? 3 : 5, x0 = T.x + g / 2, y0 = T.y + g / 2, w = T.w - g, h = T.h - g, R = rnd(T.seed);
    const hs = n === 1 ? [h] : [h * 0.56].concat(Array(n - 1).fill(h * 0.44 / (n - 1))), ys = hs.map((_, i) => hs.slice(0, i).reduce((a, b) => a + b, 0));   // a chord: the melody's tone is the tile, the tones under it are its narrow bands
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (V === 1) {   // glass: a lit pane with its own glow; it flashes white the moment its tone sounds
      const s = 0.55 + 0.45 * back(Math.min(1, k * 1.15)); c.translate(x0 + w / 2, y0 + h / 2); c.scale(s, s); c.translate(-w / 2, -h / 2);
      c.globalAlpha *= Math.min(1, k * 4);
      c.shadowColor = css3(T.n[0].c, 0.75); c.shadowBlur = 20 * dpr; rr(c, 0, 0, w, h, 11); c.fillStyle = css3(T.n[0].c, 1); c.fill(); c.shadowBlur = 0;
      rr(c, 0, 0, w, h, 11); c.clip();
      T.n.forEach((N, i) => { const bh = hs[i], gr = c.createLinearGradient(0, ys[i], 0, ys[i] + bh);
        gr.addColorStop(0, css3(mix(N.c, [255, 255, 255], 0.38), 1)); gr.addColorStop(0.45, css3(N.c, 1)); gr.addColorStop(1, css3(mix(N.c, [0, 0, 0], 0.32), 1));
        c.fillStyle = gr; c.fillRect(0, ys[i], w, bh + 0.5); });
      const hl = c.createLinearGradient(0, 0, w, h); hl.addColorStop(0, 'rgba(255,255,255,.28)'); hl.addColorStop(0.35, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.fillRect(0, 0, w, h);
      if (!baked && k < 1) { c.fillStyle = `rgba(255,255,255,${0.75 * (1 - k)})`; c.fillRect(0, 0, w, h); }
    } else if (V === 2) {   // watercolour: a wash that spreads on paper, darker where the pigment pools at its edge
      const e = 1 - Math.pow(1 - k, 3); c.globalCompositeOperation = 'multiply';
      T.n.forEach((N, i) => { const bh = hs[i], yy = y0 + ys[i], j = () => (R() - 0.5) * 7, cxm = x0 + w / 2, cym = yy + bh / 2;
        const pts = [[x0, yy], [x0 + w / 2, yy], [x0 + w, yy], [x0 + w, yy + bh / 2], [x0 + w, yy + bh], [x0 + w / 2, yy + bh], [x0, yy + bh], [x0, yy + bh / 2]].map(([px, py]) => [cxm + (px + j() - cxm) * (0.2 + 0.8 * e), cym + (py + j() - cym) * (0.2 + 0.8 * e)]);
        const path = (inset) => { c.beginPath(); pts.forEach(([px, py], q) => { const ax = px + (cxm - px) * inset, ay = py + (cym - py) * inset; const [nx, ny] = pts[(q + 1) % 8], bx = nx + (cxm - nx) * inset, by = ny + (cym - ny) * inset;
          if (!q) c.moveTo((ax + bx) / 2, (ay + by) / 2); const [ox, oy] = pts[(q + 2) % 8], dx = ox + (cxm - ox) * inset, dy = oy + (cym - oy) * inset; c.quadraticCurveTo(bx, by, (bx + dx) / 2, (by + dy) / 2); }); c.closePath(); };
        const wet = Math.sin(Math.min(1, k * 1.2) * 3.1416); if (!baked && wet > 0.02) { path(-0.22 * wet - 0.04); c.fillStyle = css3(mix(N.c, [255, 255, 255], 0.35), 0.28 * wet); c.fill(); }   // the water runs ahead of the pigment
        path(-0.03); c.fillStyle = css3(mix(N.c, [255, 255, 255], 0.3), 0.3 * e); c.fill();
        const rg = c.createRadialGradient(cxm, cym, 0, cxm, cym, Math.max(w, bh) * 0.62); rg.addColorStop(0, css3(mix(N.c, [255, 255, 255], 0.2), 0.62 * e)); rg.addColorStop(0.7, css3(N.c, 0.74 * e)); rg.addColorStop(1, css3(mix(N.c, [0, 0, 0], 0.12), 0.86 * e));
        path(0); c.fillStyle = rg; c.fill();
        path(0.16); c.fillStyle = css3(N.c, 0.3 * e); c.fill();
        path(0); c.strokeStyle = css3(mix(N.c, [0, 0, 0], 0.25), 0.4 * e); c.lineWidth = 1.4; c.stroke();
        for (let q = 0; q < 14; q++) { c.fillStyle = css3(mix(N.c, [0, 0, 0], 0.22), 0.22 * e); c.beginPath(); c.arc(x0 + R() * w, yy + R() * bh, 0.6 + R() * 1.6, 0, 6.283); c.fill(); } });
    } else {   // brush: each tone is one stroke, drawn from left to right while it sounds
      c.lineCap = 'round';
      T.n.forEach((N, i) => { const bh = hs[i], yy = y0 + ys[i], hairs = Math.max(5, Math.round(bh / 4.2)), lw = bh / hairs * 1.25;
        c.fillStyle = css3(mix(N.c, [0, 0, 0], 0.18), 0.55); const L0 = Math.max(0, w * k - 6); if (L0 > 2) { rr(c, x0 + 2, yy + 1, L0, bh - 2, bh / 3); c.fill(); }
        for (let q = 0; q < hairs; q++) { const a = 0.35 + R() * 0.6, sx = x0 + 2 + R() * 7, ex = x0 + w - 2 - R() * R() * 16, len = (ex - sx) * Math.min(1, k * (0.9 + R() * 0.3)), sh = (R() - 0.5) * 0.36;
          const lwq = lw * (0.6 + R() * 0.7), bow = (R() - 0.5) * 3, dy = (R() - 0.5) * 1.5; if (len <= 0) continue;
          c.strokeStyle = css3(mix(N.c, sh > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(sh)), a); c.lineWidth = lwq;
          const y1 = yy + (q + 0.5) * bh / hairs; c.beginPath(); c.moveTo(sx, y1); c.quadraticCurveTo(sx + len / 2, y1 + bow, sx + len, y1 + dy); c.stroke(); } });
    }
    c.restore();
  };

  let alive = true;
  const frame = (now) => {
    if (!alive) return;
    const u = dpr; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    const k0 = t0 ? Math.max(0, Math.min(1, (now - t0 + 500) / 900)) : 0;   // the piece has joined: the ground of its Mosaic comes, the finger's blooms step back
    const out = lift ? Math.max(0, 1 - (now - lift) / 2600) : 1;            // the Mosaic lifts off the app's painting
    ctx.globalAlpha = out; ctx.fillStyle = css3(V === 2 ? GROUND : mix([6, 6, 12], GROUND, k0), 1); ctx.fillRect(0, 0, cv.width, cv.height);
    if (V === 2) ctx.drawImage(grain, 0, 0);
    ctx.globalAlpha = out * (1 - k0 * (V === 2 ? 0.8 : 0.72)); ctx.drawImage(keep, 0, 0);
    const still = [];
    for (const B of blooms) { const k = (now - B.t) / 900; if (k >= 1) paintBloom(kctx, B, 1); else { paintBloom(ctx, B, k); still.push(B);
        ctx.strokeStyle = `rgba(${B.r},${B.g},${B.b},${0.7 * (1 - k)})`; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.arc(B.x * u, B.y * u, (10 + k * B.R * 1.5) * u, 0, 6.283); ctx.stroke(); } }
    blooms = still;
    ctx.globalAlpha = out; ctx.drawImage(done, 0, 0);
    for (const T of cells) { if (T.baked) continue; const k = (now - T.t) / T.ms; if (k < 0) continue;
      ctx.globalAlpha = out;
      if (k >= 1) { tile(dctx, T, 1, true); T.baked = true; tile(ctx, T, 1, true); continue; }
      tile(ctx, T, k, false);
      if (V !== 3) { const c = T.n[0].c; ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = out * (1 - k) * 0.8; ctx.strokeStyle = css3(V === 2 ? mix(c, [0, 0, 0], 0.2) : mix(c, [255, 255, 255], 0.5), 1); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(T.x + T.w / 2, T.y + T.h / 2, T.h * (0.35 + k * 0.75), 0, 6.283); ctx.stroke(); ctx.restore(); } }
    ctx.globalAlpha = 1;
    if (lift && out <= 0) { alive = false; P.note = null; wrap.remove(); return; }
    requestAnimationFrame(frame);
  };

  // ── touches ────────────────────────────────────────────────────────────────
  let downs = 0, started = false, last = -1, held = false;
  const at = (e) => {
    const m = SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.floor(e.clientX / W * SCALE.length)))];
    if (m === last) return; last = m; tone(m); bloom(e.clientX, e.clientY, m);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
  };
  wrap.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); load(); if (ac && ac.state !== 'running') { try { ac.resume(); } catch (_) {} }
    dot.style.opacity = '0'; if (t0) return; held = true; last = -1; downs++; at(e); }, true);
  wrap.addEventListener('pointermove', (e) => { e.stopPropagation(); if (held && !t0) at(e); }, true);
  const up = (e) => { e.stopPropagation(); if (!held) return; held = false;
    if (!started && downs >= NEED && P.ready && P.start) { let ok = false; try { ok = P.start(); } catch (_) {} if (ok) { started = true; join(); } } };
  wrap.addEventListener('pointerup', up, true); wrap.addEventListener('pointercancel', up, true);
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'click', 'mousedown', 'mouseup']) wrap.addEventListener(ev, (e) => { e.stopPropagation(); if (ev !== 'click' && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });

  // ── the piece joins: every tone it plays lands as a tile ─────────────────────
  P.note = (m, vel, col, wait, dur) => {
    if (!started || !alive || lift) return;
    const born = performance.now() + (wait || 0);
    if (!t0) t0 = born;
    if (born - t0 > MOSAIC_MS) return;
    const c = (col && col.length >= 3) ? [col[0] | 0, col[1] | 0, col[2] | 0] : rgb(m), prev = cells[cells.length - 1];
    if (prev && born - prev.t < 45) { if (prev.n.length < 4 && !prev.baked) { prev.n.push({ m, c }); prev.n.sort((a, b) => b.m - a.m); } return; }   // a chord: one tile in bands, the highest tone on top
    const u = W / COLS, top = Math.max(54, H * 0.09); let w = Math.max(1, Math.min(3, Math.round((dur || 300) / 300)));
    if (cx + w > COLS) { cx = 0; row++; }
    if (top + (row + 1) * u > H - 24) return;   // the screen is full
    cells.push({ t: born, ms: V === 3 ? Math.max(260, Math.min(900, (dur || 300) * 0.8)) : 620, x: cx * u, y: top + row * u, w: w * u, h: u, n: [{ m, c }], seed: (Math.random() * 4294967295) >>> 0 });
    cx += w;
  };
  const join = () => {
    let n = 0;
    const iv = setInterval(() => {
      n++;
      if (t0 && performance.now() - t0 > MOSAIC_MS + 700) { clearInterval(iv); lift = performance.now(); wrap.style.background = 'transparent'; wrap.style.pointerEvents = 'none'; }
      else if (!t0 && n > 80) { clearInterval(iv); alive = false; P.note = null; wrap.remove(); }
    }, 100);
  };

  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
