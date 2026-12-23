/* TRIAL ONLY (branch claude/project-thread-k5c695, never dev or main): the touch opening.
   Loaded by play.html only with ?dotyk=1. A dark screen with one pulsing dot; a touch plays a piano tone and its colour
   blooms under the finger. After a few touches the app's own first piece starts with the music: each of its tones blooms
   by itself in its colour, then the dark lifts and the app's painting of the same piece is there. Hooks: window.__pfDotyk.{ready,playing,start,mz} set in 05-main.jsx. */
(() => {
  const P = window.__pfDotyk || (window.__pfDotyk = {});
  const NEED = 4;            // touches before the piece joins
  const PIECE_MS = 8000;     // how long the piece's tones bloom on the dark before its painting shows
  const SCALE = [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];   // C major pentatonic, low on the left
  const NAMES = { 0: 'C', 3: 'Ds', 6: 'Fs', 9: 'A' };

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#06060c;touch-action:none;-webkit-user-select:none;user-select:none;transition:background-color 1.8s ease';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transition:opacity 5s ease';
  const dot = document.createElement('div');
  dot.style.cssText = 'position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:#e4d8bf;pointer-events:none;animation:pfDotyk 1.8s ease-in-out infinite;transition:opacity .5s ease';
  const css = document.createElement('style');
  css.textContent = '@keyframes pfDotyk{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(228,216,191,.45)}50%{transform:scale(1.3);box-shadow:0 0 0 26px rgba(228,216,191,0)}}';
  wrap.append(cv, dot);
  const mount = () => { document.head.appendChild(css); document.body.appendChild(wrap); size(); requestAnimationFrame(frame); };

  const ctx = cv.getContext('2d');
  const keep = document.createElement('canvas'), kctx = keep.getContext('2d');   // blooms that have finished growing
  let W = 0, H = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
    for (const c of [cv, keep]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  };
  window.addEventListener('resize', size);

  // one colour per tone: the circle of fifths around the rainbow, the octave sets the lightness
  const rgb = (m) => {
    if (P.col) { try { const c = P.col(m, 100); if (c && c.length >= 3) return [c[0] | 0, c[1] | 0, c[2] | 0]; } catch (_) {} }   // the app's own colour of this tone
    const h = ((m % 12) * 7 % 12) * 30, l = Math.max(0.34, Math.min(0.7, 0.36 + (m - 48) / 36 * 0.34)), s = 0.86;
    const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255 | 0; };
    return [f(0), f(8), f(4)];
  };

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
  const bloom = (x, y, m, col, born, soft) => {
    const [r, g, b] = col || rgb(m), R = (40 + (84 - Math.max(40, Math.min(90, m))) * 1.8) * (soft || 1), parts = [];
    const N = soft ? 9 : 16, A = soft ? 0.85 : 1;
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, d = i ? Math.pow(Math.random(), 0.7) * R * 1.05 : 0;
      parts.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: i ? R * (0.16 + Math.random() * 0.5) : R * 0.95, a: (i ? 0.08 + Math.random() * 0.13 : 0.5) * A, lag: i ? d / (R * 1.05) * 0.55 : 0 }); }
    blooms.push({ x, y, r, g, b, parts, t: born || performance.now(), R });
  };
  const paint = (c, B, k) => {
    c.globalCompositeOperation = 'lighter';
    for (const p of B.parts) { const e = Math.max(0, Math.min(1, (k - p.lag) / (1 - p.lag))); if (e <= 0) continue;
      const ease = 1 - Math.pow(1 - e, 3), rad = p.r * (0.25 + 0.75 * ease) * dpr, px = (B.x + p.x * ease) * dpr, py = (B.y + p.y * ease) * dpr;
      const gr = c.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, `rgba(${B.r},${B.g},${B.b},${p.a * ease})`); gr.addColorStop(0.55, `rgba(${B.r},${B.g},${B.b},${p.a * 0.45 * ease})`); gr.addColorStop(1, `rgba(${B.r},${B.g},${B.b},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(px, py, rad, 0, 6.283); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  };
  let alive = true;
  const frame = (now) => {
    if (!alive) return;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(keep, 0, 0);
    const still = [];
    for (const B of blooms) { const k = (now - B.t) / 900; if (k < 0) { still.push(B); continue; } if (k >= 1) paint(kctx, B, 1); else { paint(ctx, B, k); still.push(B);
        ctx.strokeStyle = `rgba(${B.r},${B.g},${B.b},${0.7 * (1 - k)})`; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(B.x * dpr, B.y * dpr, (10 + k * B.R * 1.5) * dpr, 0, 6.283); ctx.stroke(); } }
    blooms = still;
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
    dot.style.opacity = '0'; held = true; last = -1; downs++; at(e); }, true);
  wrap.addEventListener('pointermove', (e) => { e.stopPropagation(); if (held) at(e); }, true);
  const up = (e) => { e.stopPropagation(); if (!held) return; held = false;
    if (!started && downs >= NEED && P.ready && P.start) { let ok = false; try { ok = P.start(); } catch (_) {} if (ok) { started = true; join(); } } };
  wrap.addEventListener('pointerup', up, true); wrap.addEventListener('pointercancel', up, true);
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'click', 'mousedown', 'mouseup']) wrap.addEventListener(ev, (e) => { e.stopPropagation(); if (ev !== 'click' && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });

  // ── the piece joins: each of its tones blooms by itself, low on the left and high on the right, the page fills from the top;
  //    then the dark lifts and the app's painting of the same piece, grown meanwhile, is there
  let t0 = 0;
  P.note = (m, vel, col, wait) => {
    if (!started || !alive) return;
    if (!t0) t0 = performance.now() + (wait || 0);
    const k = Math.min(1, (performance.now() + (wait || 0) - t0) / PIECE_MS);
    const x = W * (0.08 + 0.84 * Math.max(0, Math.min(1, (m - 43) / (86 - 43))));
    const y = H * (0.16 + 0.66 * k) + (Math.random() - 0.5) * H * 0.03;
    bloom(x, y, m, col && col.length >= 3 ? [col[0] | 0, col[1] | 0, col[2] | 0] : null, performance.now() + (wait || 0), 0.4 + (vel || 80) / 127 * 0.25);
  };
  const join = () => {
    let n = 0;
    const iv = setInterval(() => {
      n++;
      if (t0 && performance.now() - t0 > PIECE_MS) { clearInterval(iv);
        wrap.style.transition = 'background-color 2.6s ease'; cv.style.transition = 'opacity 3.4s ease';
        wrap.style.backgroundColor = 'rgba(6,6,12,0)'; cv.style.opacity = '0'; wrap.style.pointerEvents = 'none';
        setTimeout(() => { alive = false; P.note = null; wrap.remove(); }, 3600); }
      else if (!t0 && n > 80) { clearInterval(iv); alive = false; P.note = null; wrap.remove(); }
    }, 100);
  };

  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
