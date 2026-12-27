import * as Tone from "tone";
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, memo, Fragment } from "react";
import { createPortal } from "react-dom";
import { pfPromptBody } from "./ai-prompts.js";   // the AI prompts (shared with /api/compose)

// ─────────────────────────────────────────────────────────────────────────────
// §1  CONSTANTS & MATH UTILITIES
// ─────────────────────────────────────────────────────────────────────────────
const PHI = 1.6180339887;
const IMG_TARGET_MS = 120000; // fallback duration only; real length now scales with image energy (~1:30–2:40)
const CWIN = 55;
const KB_WIN = 65;
const DN = 25, DB = 16, DH = 26;
const GOLD = '#c9a84c';
// ── Feature flag: first-visit onboarding (v3 "show, don't tell") ─────────────
// When true, first-time visitors see a hero canvas preview ("Liebestraum × Miró")
// with a big play button instead of the standard setup tile grid. After the
// sample plays — or the user taps "skip" — we set localStorage so they never
// see it again. Setting this to `false` disables the entire onboarding flow
// instantly: the app falls back to the current setup screen for everyone. No
// other code paths change.
const ONBOARDING_V3 = false;
// ── Playful design tokens (added v2.6.0) ────────────────────────────────────
// Layered dark surfaces + bright cream text + saturated accents. Used across
// the redesigned control panel. Buttons lift + glow on interaction.
//
// GOLD ROLES (two intentional golds — keep them distinct, don't blend):
//   • goldQuiet  #c9a84c (= GOLD, = rgba(201,168,76,a)) — the calm ochre used
//     for borders, hairlines, muted labels, resting UI. The workhorse gold.
//   • gold       #f0c040 — the BRIGHT gold reserved for emphasis: the wordmark,
//     active/primary accents, focus glow. Use sparingly so it stays special.
//   • gold2      #ffd96e — the lightest gold, for glow/hover highlights only.
const PF = {
  bg:'#0e0c14', card:'#161320', card2:'#1d1929', card3:'#231f31',
  gold:'#f0c040', gold2:'#ffd96e', goldQuiet:'#c9a84c', goldQuietRGB:'201,168,76',
  cream:'#f2eee8', muted:'rgba(242,238,232,0.42)', faint:'rgba(242,238,232,0.1)',
  blue:'#5b9cf6', purple:'#a97ff5', green:'#4ecb8d', orange:'#f47c3c', pink:'#f06292',
};
// Built once at module load — referenced by the render so the style string
// isn't re-interpolated on every React render (which thrashes during playback
// when setDisp fires many times per second).
const PF_STYLE_ALL = `
        /* Stop iOS Safari from auto-inflating rem-based text in landscape
           orientation (which blew up the version footer on mobile-landscape).
           100% = no change to desktop; just disables automatic text scaling. */
        html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
        @keyframes pfStagePulse { 0%,100% { box-shadow:0 0 0 0 rgba(226,196,119,.35);} 50% { box-shadow:0 0 0 6px rgba(226,196,119,0);} }
        @keyframes pf-fadeUp { from { opacity:0; transform:translateY(14px);} to { opacity:1; transform:translateY(0);} }
        @keyframes pf-flip-nudge {
          0%,100% { opacity:.6; transform:scale(1); }
          50% { opacity:1; transform:scale(1.035); }
        }
        @keyframes pf-artist-glow {
          0%   { opacity:.4; text-shadow:0 0 0 rgba(240,192,64,0); }
          35%  { opacity:1;  text-shadow:0 0 12px rgba(240,192,64,.6); }
          100% { opacity:1;  text-shadow:0 0 0 rgba(240,192,64,0); }
        }
        .pf-artist-glow { animation: pf-artist-glow .55s ease both; }
        @keyframes pf-breathe {
          0%,100% { transform:scale(1);    box-shadow:0 0 0 0 rgba(220,180,90,.30); }
          50%     { transform:scale(1.06); box-shadow:0 0 0 12px rgba(220,180,90,0); }
        }
        .pf-breathe { animation: pf-breathe 2.4s ease-in-out infinite; }
        @keyframes pf-cockpit-nudge {
          0%,100% { color:rgba(201,168,76,.55); text-shadow:0 0 0 rgba(201,168,76,0); }
          50%     { color:rgba(220,190,110,1); text-shadow:0 0 10px rgba(201,168,76,.7); }
        }
        .pf-cockpit-nudge { animation: pf-cockpit-nudge 2.2s ease-in-out infinite; }
        .pf-fade { animation: pf-fadeUp .5s ease both; }
        /* MODE TINT — the page's top glow takes the colour of the mode on screen (05-main tintCol). Registered as a colour so a
           mode change cross-fades instead of snapping (browsers without @property just switch). */
        @property --pf-tint { syntax: '<color>'; inherits: false; initial-value: #0e0b16; }
        .pf-app-root { transition: --pf-tint .6s ease; }
        @media (prefers-reduced-motion: reduce) { .pf-app-root { transition: none; } }
        .pf-setup-stage { display: none; }
        .pf-tool { transition: all .18s; }
        .pf-tool, .pf-morph, .pf-vary, .pf-lift { -webkit-tap-highlight-color:transparent; }
        .pf-tool:focus, .pf-tool:focus-visible { outline:none!important; }
        .pf-tool .pf-glyph { transition: transform .18s; display:inline-block; }
        .pf-lift { transition: all .18s; }
        .pf-midi, .pf-audio, .pf-score, .pf-image, .pf-compose, .pf-mic, .pf-moodtile, .pf-mfitile { transition: all .18s; }
        .pf-chip { transition: all .18s; }

        /* ─── SETUP SCREEN · VARIANT A · UNIVERSAL VISUAL ───────────────────
           These rules apply across ALL layouts (mobile portrait, mobile
           landscape, tablet portrait, tablet landscape, desktop). Layout-
           specific bits (flex direction, height, grid columns) live in the
           per-breakpoint @media blocks below. The premise is that the chip's
           VISUAL identity — subtle white border, subtle tint background,
           sentence case, no caps, 16px radius — should be consistent
           regardless of orientation. Color stays only in the icon + text. */
        .pf-setup-create-import-wrap {
          background: rgba(20,18,30,.55) !important;
          border-color: rgba(255,255,255,.04) !important;
          border-radius: 24px !important;
        }
        .pf-setup-create-import-wrap .pf-moodtile,
        .pf-setup-create-import-wrap .pf-mfitile,
        .pf-setup-create-import-wrap .pf-compose,
        .pf-setup-create-import-wrap .pf-mic,
        .pf-setup-create-import-wrap .pf-tool {
          border-radius: 16px !important;
          text-transform: none !important;
          letter-spacing: 0 !important;
          font-weight: 500 !important;
          background-color: rgba(255,255,255,.015) !important;
          background-image: none !important;
          border: 1px solid rgba(255,255,255,.06) !important;
          box-shadow: none !important;
        }
        /* Section labels (TVORBA / IMPORT): subtle uppercase across layouts. */
        .pf-setup-create-import-wrap .pf-setup-col > div > div:first-child {
          text-transform: uppercase !important;
          letter-spacing: .14em !important;
          font-weight: 500 !important;
          color: rgba(242,238,232,.45) !important;
        }
        /* Uniform icon size across all layouts. */
        .pf-setup-create-import-wrap .pf-chip-icon {
          font-size: 1.2rem !important;
          line-height: 1 !important;
          flex-shrink: 0 !important;
        }
        .pf-setup-create-import-wrap .pf-chip-icon > svg {
          width: 1.2rem !important;
          height: 1.2rem !important;
        }
        .pf-setup-create-import-wrap .pf-chip-icon:has(> svg) {
          width: 1.2rem !important;
          height: 1.2rem !important;
        }
        /* ── Picker frame tint — GLOBAL (applies on the centered MOBILE modal
           too, not only the desktop pinned column). Each source keeps its colour
           identity. border-color only; positioning is layout-specific elsewhere. */
        .pf-app-root .pf-picker-overlay.pf-picker-music .pf-picker-dialog { border-color: rgba(91,156,246,.5) !important; }
        .pf-app-root .pf-picker-overlay.pf-picker-image .pf-picker-dialog { border-color: rgba(244,124,60,.5) !important; }
        .pf-app-root .pf-picker-overlay.pf-picker-mfi   .pf-picker-dialog { border-color: rgba(220,150,255,.5) !important; }
        .pf-app-root .pf-picker-overlay.pf-picker-mic   .pf-picker-dialog { border-color: rgba(240,106,166,.5) !important; }
        .pf-app-root .pf-recent-overlay.pf-picker-mood    .pf-mood-dialog,
        .pf-app-root .pf-recent-overlay.pf-picker-mood    .pf-recent-dialog { border-color: rgba(201,168,76,.5) !important; }
        .pf-app-root .pf-recent-overlay.pf-picker-compose .pf-recent-dialog { border-color: rgba(78,203,141,.5) !important; }
        .pf-app-root .pf-recent-overlay.pf-picker-mic     .pf-recent-dialog { border-color: rgba(240,106,166,.5) !important; }
        /* All hover affordances gated to real pointers. On touch screens :hover
           "sticks" after a tap — which made SOURCE tiles (Score/Image) keep their
           coloured glow as if active. (hover:hover) keeps lifts/glows for mouse
           users only; touch taps no longer leave a tile stuck highlighted. */
        @media (hover:hover) and (pointer:fine) {
        /* wrap tile hover (gated: was sticking on touch as a faint grey frame) */
        .pf-setup-create-import-wrap .pf-moodtile:hover,
        .pf-setup-create-import-wrap .pf-mfitile:hover,
        .pf-setup-create-import-wrap .pf-compose:hover,
        .pf-setup-create-import-wrap .pf-mic:hover,
        .pf-setup-create-import-wrap .pf-tool:hover {
          background-color: rgba(255,255,255,.045) !important;
          border-color: rgba(255,255,255,.12) !important;
          transition: background-color .18s ease, border-color .18s ease;
        }
        .pf-tool:hover { transform: translateY(-2px); }
        .pf-tool:hover .pf-glyph { transform: scale(1.2); }
        .pf-lift:hover { transform: translateY(-1px); }
        .pf-chip:hover { transform: translateY(-1px); }
        .pf-dice:hover { transform: translateY(-50%) rotate(20deg) !important; border-color: rgba(255,200,120,.4) !important; }
        .pf-midi:hover  { transform: translateY(-2px); box-shadow:0 5px 18px rgba(91,156,246,.22) !important; }
        .pf-audio:hover { background:rgba(244,124,60,.12)!important; border-color:${PF.orange}!important; box-shadow:0 4px 16px rgba(244,124,60,.22); }
        .pf-score:hover { background:rgba(169,127,245,.12)!important; border-color:${PF.purple}!important; box-shadow:0 4px 16px rgba(169,127,245,.22); }
        .pf-image:hover { transform: translateY(-2px); box-shadow:0 5px 18px rgba(244,124,60,.22) !important; }
        .pf-compose:hover { transform: translateY(-2px); box-shadow:0 5px 18px rgba(78,203,141,.25) !important; }
        .pf-moodtile:hover { transform: translateY(-2px); box-shadow:0 5px 18px rgba(201,168,76,.22) !important; }
        .pf-mfitile:hover { transform: translateY(-2px); box-shadow:0 5px 18px rgba(220,150,255,.22) !important; }
        .pf-mic:hover { transform: translateY(-2px); box-shadow:0 5px 18px rgba(240,106,166,.22) !important; }
        .pf-morph:hover { transform: translateY(-1px); box-shadow:0 4px 16px rgba(169,127,245,.4); }
        .pf-vary:hover { transform: translateY(-1px); box-shadow:0 4px 16px rgba(244,124,60,.4); }
        .pf-moodcta:hover { border-color:${PF.gold2}!important; transform: translateY(-1px); box-shadow:0 6px 24px rgba(240,192,64,.18); }
        .pf-tab:hover:not(.pf-tab-on) { background:${PF.card3}!important; color:${PF.cream}!important; }
        .pf-artist:hover:not(.pf-artist-on) { color:${PF.cream}!important; border-color:rgba(242,238,232,.25)!important; transform:translateY(-1px); }
        /* Guide modal up/down nav arrows — DESKTOP ONLY (mouse pointer).
           Tight vertical rail on the left, just above + below the progress
           dots stack with ~14px breathing room. Touch devices (mobile/tablet
           in any orientation) get no arrows — they use swipe gesture. */
        .pf-guide-panel .pf-guide-nav {
          display: block !important;
          position: absolute !important;
          left: 24px !important;
          right: auto !important;
          top: 0 !important;
          bottom: 0 !important;
          width: 28px !important;
          pointer-events: none !important;
          z-index: 5 !important;
        }
        .pf-guide-panel .pf-guide-nav > button {
          pointer-events: auto !important;
          position: absolute !important;
          left: 50% !important;
          transform: translateX(-50%) !important;
          width: 24px !important;
          height: 24px !important;
          border-radius: 50% !important;
          background: transparent !important;
          border: 1px solid rgba(255,255,255,.1) !important;
          color: rgba(230,222,196,.55) !important;
          font-size: .75rem !important;
          transition: border-color .18s, color .18s !important;
        }
        .pf-guide-panel .pf-guide-nav > button:hover:not(:disabled) {
          border-color: rgba(220,180,90,.6) !important;
          color: rgba(220,180,90,.95) !important;
        }
        .pf-guide-panel .pf-guide-nav > .pf-guide-nav-prev { top: calc(50% - 140px) !important; }
        .pf-guide-panel .pf-guide-nav > .pf-guide-nav-next { top: calc(50% + 140px) !important; }
        .pf-guide-panel .pf-guide-nav > .pf-guide-nav-pos { display: none !important; }
        }
        /* Mosaic while Shuffle is drawing an artist: stays muted/grey, no hover
           lift — it is NOT the active choice (the drawn style's outline is). */
        .pf-art-shuf, .pf-art-shuf:hover { color:${PF.muted}!important; border-color:rgba(242,238,232,.08)!important; transform:none!important; box-shadow:none!important; }
        .pf-artist, .pf-dice { outline:none!important; -webkit-tap-highlight-color:transparent; }
        .pf-artist:focus, .pf-artist:focus-visible, .pf-dice:focus, .pf-dice:focus-visible { outline:none!important; box-shadow:none; }
        .pf-artist-on:focus, .pf-artist-on:focus-visible { box-shadow:0 3px 10px rgba(240,192,64,.3)!important; }
        /* Fullscreen exit button: on MOBILE only, hang above the canvas when
           immersive (in the surrounding dark area). On desktop the shell media
           query below keeps the button inside the canvas (default top:8). */
        .pf-fs-btn-immersive { top: -44px !important; }
        /* ── Desktop landscape shell — STAGE 1A (widened column) ──────────────
           Paintiano is designed mobile-first. On wider screens we previously
           framed the whole app inside a narrow 480px phone column. Stage 1A
           widens that column to a comfortable landscape width so the canvas and
           controls can breathe on a PC, while keeping the app's single-column
           JSX layout untouched. (A later stage splits this into a true two-pane
           tools-left / stage-right grid.)
           Mobile (<769px): no changes, app fills the viewport edge-to-edge. */
        /* INSPIRED BY row (artist palette header) — on DESKTOP only, restack
           from "label-centered + dice-absolute-right" to "label on top, dice
           below, centered". Avoids the dice button overlapping or hugging the
           label in narrow palette columns. Mobile keeps the absolute layout. */
        /* SETUP modal — 2-col layout applied UNIVERSALLY (mobile portrait,
           mobile landscape, tablet portrait, tablet landscape, desktop). The
           layout splits PALETTES left, ARTISTS right. Checkboxes sit on outer
           edges (2-thumb ergonomics: left thumb hits palette checks at left
           edge, right thumb hits artist checks at right edge). Locks (🔒) ride
           with artist names inside the label span, so they stay next to names
           regardless of row direction. */
        /* Setup modal body: vertical stack (Palettes → Artists → Tones)
           for all viewports (mobile, tablet, desktop). Layout is driven by
           the inline flex column in the JSX; no grid overrides here. Chip
           grid columns per section are also driven by inline styles so the
           section-specific grids don't get clobbered by an old 1fr rule. */
        /* the wide-screen Atelier grid follows the screen's shape, like _pfShape in 05-main: wide and on its side →
           the grid, touchscreen or not; upright → only a computer without a touchscreen keeps it (an upright tablet
           gets the Studio's own layout); a short window on its side → only without a touchscreen (a phone stays a phone) */
        @media (min-width: 769px) and (min-height: 501px) and (orientation: landscape),
               (min-width: 769px) and (min-height: 501px) and (orientation: portrait) and (not (any-pointer: coarse)),
               (max-height: 500px) and (orientation: landscape) and (not (any-pointer: coarse)) {
          html, body {
            background: #050507 !important;
            min-height: 100vh;
            height: 100vh;
            overflow: hidden;
          }
          body {
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 0;
          }
          #root {
            width: min(1600px, calc(100vw - 48px));
            height: 100vh;
            max-height: 100vh;
            background: radial-gradient(ellipse at 50% -10%, #0e0b16, #06060c 55%);
            box-shadow: 0 18px 60px rgba(0,0,0,.6), 0 0 0 1px rgba(242,238,232,.06);
            overflow-y: auto;
            overflow-x: hidden;
            position: relative;
            scrollbar-width: thin;
            scrollbar-color: rgba(201,168,76,.35) transparent;
          }
          #root::-webkit-scrollbar { width: 6px; }
          #root::-webkit-scrollbar-track { background: transparent; }
          #root::-webkit-scrollbar-thumb { background: rgba(201,168,76,.3); border-radius: 3px; }
          #root::-webkit-scrollbar-thumb:hover { background: rgba(201,168,76,.5); }
          /* The Paintiano root div has min-height:100vh which would overflow
             the shell on desktop. Override to fit the shell instead. */
          #root > div[style*="minHeight:100vh"],
          #root > div:first-child {
            min-height: auto !important;
          }
          /* On desktop, keep the fullscreen exit button inside the canvas —
             the mobile "hang above" position would land outside the shell. */
          .pf-fs-btn-immersive { top: 8px !important; }
          /* ── STAGE 3.4: two-pane landscape layout (tools-left / stage-right) ──
             The app root is normally a centered flex-column. On desktop we turn
             it into a CSS grid: a full-width top bar + header, then a 380px tools
             column on the left and the canvas stage on the right. Only the 5
             normal-flow blocks below get a grid-area; the ~43 position:fixed/
             absolute siblings (modals, overlays, hidden file inputs, the fixed
             transport dock, the immersive canvas) are taken out of grid flow by
             the spec, so they keep their own positioning untouched. Mobile
             (<769px) never sees this — the app stays a single column. */
          .pf-app-root {
            position: relative;
            display: grid !important;
            grid-template-columns: 180px minmax(0, 1fr) 180px;
            grid-template-rows: auto auto auto auto auto 1fr auto auto auto;
            grid-template-areas:
              "topbar   topbar topbar"
              "header   header header"
              "controls stage  rtop"
              "colors   stage  styles"
              "ltrans   stage  styles"
              ".        stage  styles"
              ".        stage  rfab"
              "vfooter  vfooter vfooter"
              "legal    legal  legal";
            align-content: start !important;
            align-items: start !important;
            justify-items: stretch !important;
            column-gap: 24px;
            max-width: 100% !important;
            width: 100% !important;
            padding: 14px 24px 28px !important;
          }
          /* PLAY SCREEN — 3-column grid for LANDSCAPE viewports ≥769px
             AND height ≥501px (tablet landscape, desktop). Mobile landscape
             height ≤500px stays on the 3-col tablet-portrait grid inherited
             from the parent block. */
          @media (orientation: landscape) and (min-height: 501px) {
            .pf-app-root:not(.pf-mode-setup) {
              grid-template-columns: 180px minmax(0, 1fr) 180px !important;
              grid-template-rows: auto auto auto auto auto 1fr auto auto auto !important;
              grid-template-areas:
                "topbar   topbar  topbar"
                "header   header  header"
                "controls trkhd   rtop"
                "colors   stage   styles"
                "ltrans   stage   styles"
                ".        stage   styles"
                ".        stage   rfab"
                "vfooter  vfooter vfooter"
                "legal    legal   legal" !important;
              column-gap: 24px !important;
            }
          }
          /* TABLET PORTRAIT (≥769px portrait): keep the original 3-column grid
             — canvas needs the full middle. The L/R transport split happens via
             a DIFFERENT mechanism (controls inside the side columns), not via
             new grid columns. So no override here; the default 3-col rule above
             already applies. */
          .pf-app-root > .pf-topbar {
            grid-area: topbar;
            max-width: 100% !important;
            position: relative;
            z-index: 2;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
          }
          /* Wordmark + PRO AI badge sit centered on the top bar's level (between
             the hamburger menu and the AA/lang control) instead of as a large
             standalone header below. Sits ABOVE the topbar's blur layer (z-index
             4 > 2) so the gold text stays crisp, not frosted; pointer-events:none
             lets clicks pass through to the hamburger / lang controls beneath. */
          .pf-app-root > header {
            grid-area: topbar;
            align-self: center;
            justify-self: center;
            margin: 0 !important;
            z-index: 4;
            pointer-events: none;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            gap: 10px !important;
          }
          .pf-app-root > header h1 { font-size: 1.6rem !important; margin: 0 !important; line-height: 1 !important; }
          .pf-app-root > header > div { margin: 0 !important; display: inline-flex !important; align-items: center; transform: scale(.82); transform-origin: left center; }
          /* Lite (basicMode): stack flip subtitle UNDER the title, re-enable
             pointer events so the flip toggle is clickable on desktop. */
          .pf-app-root.pf-mode-lite > header { grid-area: header !important; flex-direction: column !important; align-items: center !important; justify-self: center !important; align-self: center !important; width: max-content !important; max-width: 100% !important; margin: 0 auto !important; text-align: center !important; pointer-events: auto !important; gap: 2px !important; position: static !important; transform: none !important; }
          .pf-app-root.pf-mode-lite > header > div { pointer-events: auto !important; transform: none !important; transform-origin: center center !important; display: flex !important; }
          /* Help (?) button moves from the bottom-right FAB up next to the
             hamburger menu in the top-left, where help conventionally lives. */
          /* Help (?) sits next to the hamburger. position:absolute (NOT fixed) so
             it scrolls away with the top bar — fixed kept it pinned to the
             viewport, overlapping the left buttons when the page scrolled on
             short (phone-landscape) viewports. */
          .pf-app-root .pf-help-fab {
            position: static !important;
            grid-area: rfab !important;
            justify-self: end !important;
            align-self: start !important;
            margin: 18px 0 0 0 !important;
            top: auto !important;
            left: auto !important;
            right: auto !important;
            bottom: auto !important;
            width: 34px !important;
            height: 34px !important;
            font-size: 17px !important;
            z-index: 100001 !important;
            pointer-events: auto !important;
          }
          /* SPÄŤ + NOVÁ HUDBA sit together in a row, top-left above the palettes. */
          .pf-app-root .pf-controls-inner { grid-area: controls; align-self: start; gap: 8px; margin-bottom: 10px; }
          /* Track head — mood title + library/AI badge — sits in its own row
             above the stage in the 5-col layout. Spans the stage column width
             so long morph chains ("yearning → calm → joy") read in full
             without truncation. Aligned to the bottom of its row so it nests
             snugly against the canvas. */
          .pf-app-root > .pf-track-head { grid-area: trkhd; align-self: end; justify-self: center; max-width: 100% !important; margin: 0 0 6px !important; }
          /* Progress/seek bar sits above the artists in the right column. */
          .pf-app-root > .pf-seek-block { grid-area: rtop; align-self: start; max-width: 100% !important; margin: 0 0 10px !important; }
          /* The active-view strip (pf-panel-part) and its inner grid wrapper are
             flattened with display:contents so their two inner columns —
             pf-colors-inner (left) and pf-styles-inner (right) — become direct
             grid items of the root, landing in the colors/styles areas with the
             canvas stage between them. Mobile (<769px) never hits this block, so
             the strip stays a normal stacked column there. */
          .pf-app-root > .pf-panel-part { display: contents !important; }
          /* Favorites viewer open: the strip, the stage and the dock step aside and
             the viewer takes the middle of the grid (rows of the stage, all columns). */
          .pf-app-root.pf-fav-open > .pf-panel-part,
          .pf-app-root.pf-fav-open > .pf-stage-part,
          .pf-app-root.pf-fav-open > .pf-transport-dock { display: none !important; }
          .pf-app-root > .pf-fav-stage { grid-column: 1 / -1; grid-row: 3 / span 5; justify-self: center; max-width: 640px !important; }
          .pf-app-root .pf-strip-grid { display: contents !important; }
          .pf-app-root .pf-inspired-label { text-align: left !important; padding-right: 32px !important; }
          .pf-app-root .pf-colors-inner {
            grid-area: colors;
            align-self: start;
            background: var(--pf-card, #161320);
            border: 1px solid rgba(242,238,232,.08);
            border-radius: 18px;
            padding: 12px;
            gap: 14px !important;
          }
          /* Palettes stack vertically in the narrow left column, comfortably
             tall so each reads as a full-width choice (not a cramped chip). */
          .pf-app-root .pf-color-tabs {
            grid-template-columns: 1fr !important;
            gap: 7px !important;
          }
          .pf-app-root .pf-color-tabs > button { padding: 7px 6px !important; letter-spacing: .08em !important; font-size: calc(.56rem * var(--pf-read-scale, 1)) !important; }
          .pf-app-root .pf-styles-inner {
            grid-area: styles;
            align-self: start;
            background: var(--pf-card, #161320);
            border: 1px solid rgba(242,238,232,.08);
            border-radius: 18px;
            padding: 12px;
            gap: 14px !important;
          }
          /* Image-scan mode: the artist picker is hidden (the picture dictates
             colour), so the right column would be empty. Hide the empty styles
             box; the colour/scan panel stays in the left column, image centre. */
          /* Image-scan mode keeps the standard three columns: colours left (same
             as every mode), scan/AI + scan-direction right (where artists sit in
             other modes). Both panels are populated, so no special hiding needed. */
          /* Artists stack in a single column on the right, mirroring the
             palettes on the left — 9 pair chips + mosaic fit comfortably
             vertically and read cleaner than a squeezed multi-column grid. */
          .pf-app-root .pf-styles-inner [title^="painting style"] {
            grid-template-columns: 1fr !important;
            gap: 7px !important;
            row-gap: 7px !important;
          }
          .pf-app-root .pf-styles-inner .pf-artist { padding: 7px 6px !important; letter-spacing: .06em !important; font-size: calc(.56rem * var(--pf-read-scale, 1)) !important; }
          /* Composers stack in one column too (four squeezed columns ran out of the 180px column). */
          .pf-app-root .pf-strip-grid:not(.pf-tray):not(.pf-skin) .pf-styles-inner .pf-art-grid { grid-template-columns: 1fr !important; gap: 7px !important; row-gap: 7px !important; }
          /* The "inspired by" word on its own line above ✦ Signature and the 🔀 / Ensemble buttons — in the narrow column they sat on top of it. */
          .pf-app-root .pf-strip-grid:not(.pf-tray):not(.pf-skin) .pf-styles-inner .pf-inspired-row { padding-top: 18px !important; min-height: 40px !important; }
          .pf-app-root .pf-strip-grid:not(.pf-tray):not(.pf-skin) .pf-styles-inner .pf-inspired-row > .pf-inspired-label { position: absolute !important; top: 0; left: 0; right: 0; text-align: center !important; padding-right: 0 !important; }
          .pf-app-root .pf-strip-grid:not(.pf-tray):not(.pf-skin) .pf-styles-inner .pf-inspired-row > *:not(.pf-inspired-label) { top: auto !important; bottom: 0 !important; transform: none !important; }
          /* Setup view (pre-load) has no colors/styles split — its single panel
             part spans the left+stage area so the setup tiles + hero read well. */
          /* Setup view (pre-load): a single narrow left-column panel (mirrors the
             canvas-view tools column) so every control is one thumb-reach wide.
             Import + Create tiles stack vertically instead of 2-up. The PRIDAŤ
             HUDBU / mood dialogs are fixed-position modals, unaffected. */
          .pf-app-root > .pf-panel-part.pf-fade {
            display: contents !important;
          }
          /* The setup card wrapper is flattened so its two columns become direct
             grid items; each column then carries its own card chrome and lands in
             the colors (left) / styles (right) areas, with the stage between. */
          .pf-app-root > .pf-panel-part.pf-fade > div:not(.pf-setup-col-left):not(.pf-setup-col-right) { display: contents !important; }
          .pf-app-root > .pf-panel-part.pf-fade > button.pf-lift { grid-area: controls; align-self: start; justify-self: start; }
          .pf-app-root .pf-setup-col-left {
            grid-area: colors;
            align-self: start;
            background: var(--pf-card, #161320);
            border: 1px solid rgba(242,238,232,.08);
            border-radius: 18px;
            padding: 14px;
          }
          .pf-app-root .pf-setup-col-right {
            grid-area: styles;
            align-self: start;
            background: var(--pf-card, #161320);
            border: 1px solid rgba(242,238,232,.08);
            border-radius: 18px;
            padding: 14px;
          }
          .pf-app-root .pf-setup-import,
          .pf-app-root .pf-setup-create { grid-template-columns: 1fr !important; }
          /* All 6 setup source chips (mood · compose · mic · mood-from-image ·
             music · image) the SAME height in desktop/landscape — matched to the
             IMAGE chip (48px). Without this the two-line chips (How do you feel? /
             Mood from image) and the single-line ones came out different heights. */
          .pf-app-root .pf-moodtile,
          .pf-app-root .pf-mfitile,
          .pf-app-root .pf-compose,
          .pf-app-root .pf-mic,
          .pf-app-root .pf-setup-import .pf-tool {
            min-height: 48px !important;
            height: 48px !important;
            box-sizing: border-box !important;
            flex-direction: row !important;   /* 48px holds one row: dot · icon · label (stacked, the label fell out the bottom) */
            gap: 8px !important;
          }
          .pf-app-root > .pf-stage-part {
            grid-area: stage;
            max-width: 100% !important;
            margin-left: 0; margin-right: 0;
            /* top of the stage, not its middle: the stage spans the rows of the
               long artist column, so a centred painting sank far below the
               header whenever it was shorter than that column (landscape phone) */
            align-self: start;
            justify-self: center;
          }
          /* Image-scan mode: the <img> overlay (position:absolute, inset:0) fills
             the stage wrap, but the scan <canvas> is capped at 560px inline. On a
             wide landscape column the wrap stretched well past 560px, so the
             painting and the scan canvas no longer lined up. Pin BOTH wrap and
             canvas to the same width so they always overlap. */
          .pf-mode-imagescan > .pf-stage-part {
            max-width: min(100%, 560px) !important;
            width: 100% !important;
          }
          .pf-mode-imagescan > .pf-stage-part > canvas {
            max-width: 100% !important;
          }
          /* The painting's own shape: the stage is as wide as the picture standing in the room under the header
             (--pf-ar = its width / height). It was the whole column: the φ portrait sat at its left edge, its two
             overlay canvases were stretched across the column, and a tall picture ran below the screen. */
          .pf-app-root:not(.pf-mode-lite):not(.pf-mode-live):not(.pf-mode-setup):not(.pf-immersive) > .pf-stage-part {
            max-width: min(100%, calc((100dvh - var(--pf-top, 150px) - 20px) * var(--pf-ar, 1))) !important;   /* --pf-top: the stage's measured top */
          }
          .pf-app-root:not(.pf-mode-lite):not(.pf-mode-live):not(.pf-mode-setup):not(.pf-immersive) > .pf-stage-part > canvas {
            max-width: 100% !important;
          }
          /* Setup-view centre placeholder (desktop): a quiet golden-ratio frame
             that fills the stage column before any source is loaded. */
          .pf-app-root > .pf-setup-stage {
            grid-area: stage;
            align-self: center;
            justify-self: stretch;
            width: 100%;
            max-width: 720px;
            margin: 0 auto;
          }
          /* SETUP mode: the placeholder stays in the centre column. The right
             column now holds the IMPORT panel (mood-from-image / music / image),
             so the placeholder must NOT span into it (that caused an overlap). */
          .pf-mode-setup > .pf-setup-stage {
            grid-column: 2 / 3;
            max-width: 720px;
            height: min(calc(100vh - 170px), 82vh);
            border: 1px solid rgba(201,168,76,.10);
            border-radius: 10px;
            background:
              linear-gradient(rgba(201,168,76,.012), rgba(201,168,76,.012)),
              repeating-linear-gradient(0deg, transparent, transparent 38px, rgba(201,168,76,.03) 38px, rgba(201,168,76,.03) 39px),
              repeating-linear-gradient(90deg, transparent, transparent 38px, rgba(201,168,76,.03) 38px, rgba(201,168,76,.03) 39px);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .pf-setup-stage-inner { text-align: center; padding: 24px; }
          .pf-setup-stage-mark {
            font-family: 'Cormorant Garamond', serif;
            font-size: 2.4rem;
            font-weight: 600;
            letter-spacing: .04em;
            background: linear-gradient(135deg, rgba(255,217,110,.28), rgba(201,168,76,.18));
            -webkit-background-clip: text; background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 12px;
          }
          .pf-setup-stage-hint {
            font-size: .8rem;
            letter-spacing: .04em;
            color: rgba(242,238,232,.32);
            font-style: italic;
            max-width: 280px;
            margin: 0 auto;
            line-height: 1.5;
          }
          /* SETUP-VIEW PICKER: when a source mode is chosen in setup, the
             sample/file picker appears in the RIGHT column (where artists sit in
             active view) instead of as a full-screen modal — contextual, keeps
             the two-thumb layout. The dim full-screen backdrop is dropped; the
             dialog flows into the styles area. Mobile keeps the modal. */
          .pf-app-root .pf-picker-overlay {
            position: absolute !important;
            inset: 0 !important;
            background: transparent !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            display: block !important;
            padding: 0 !important;
            pointer-events: none !important;
            z-index: 100002 !important;
          }
          .pf-app-root .pf-picker-overlay .pf-picker-dialog {
            position: absolute !important;
            top: 150px !important;
            right: 24px !important;
            left: auto !important;
            width: 180px !important;
            max-width: 180px !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            background: linear-gradient(180deg, rgb(24,21,34), rgb(14,12,20)) !important;   /* opaque: the panel under it showed through */
            border: 1px solid rgba(201,168,76,.28) !important;
            border-radius: 18px !important;
            padding: 16px 12px !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4) !important;
            pointer-events: auto !important;
          }
          /* Per-mode picker frame tint — matches the source colour identity
             so the picker visually reads as "this is the music / image / etc.
             input". Default (mood) keeps gold; the four import / mic sources
             get their own colour. */
          .pf-app-root .pf-picker-overlay.pf-picker-music .pf-picker-dialog {
            border-color: rgba(91,156,246,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(91,156,246,.08) !important;
          }
          .pf-app-root .pf-picker-overlay.pf-picker-image .pf-picker-dialog {
            border-color: rgba(244,124,60,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(244,124,60,.08) !important;
          }
          .pf-app-root .pf-picker-overlay.pf-picker-mfi .pf-picker-dialog {
            border-color: rgba(220,150,255,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(220,150,255,.08) !important;
          }
          .pf-app-root .pf-picker-overlay.pf-picker-mic .pf-picker-dialog {
            border-color: rgba(240,106,166,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(240,106,166,.08) !important;
          }
          /* Recent / mood pickers share the same per-mode tinting scheme via
             a .pf-picker-{mood,compose,mic} class on the overlay. The dialog
             child gets the colored border + a subtle outer 1px glow. */
          .pf-app-root .pf-recent-overlay.pf-picker-mood .pf-recent-dialog,
          .pf-app-root .pf-recent-overlay.pf-picker-mood .pf-mood-dialog {
            border-color: rgba(201,168,76,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(201,168,76,.08) !important;
          }
          .pf-app-root .pf-recent-overlay.pf-picker-compose .pf-recent-dialog {
            border-color: rgba(78,203,141,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(78,203,141,.08) !important;
          }
          .pf-app-root .pf-recent-overlay.pf-picker-mic .pf-recent-dialog {
            border-color: rgba(240,106,166,.45) !important;
            box-shadow: 0 12px 40px rgba(0,0,0,.4), 0 0 0 1px rgba(240,106,166,.08) !important;
          }
          /* IMPORT-source pickers (mood-from-image / music / image) sit in the
             RIGHT column, so their picker opens on the LEFT to avoid covering the
             panel it came from. Mood (left column) keeps its right-side picker. */
          .pf-app-root .pf-picker-overlay.pf-picker-left .pf-picker-dialog {
            left: 24px !important;
            right: auto !important;
          }
          /* A picker pinned over a column: that column's own panel steps aside while it is open
             (it peeked out under the shorter picker and its words showed through it). */
          .pf-app-root:has(.pf-picker-overlay.pf-picker-left) :is(.pf-setup-col-left, .pf-colors-inner, .pf-transport-dock),
          .pf-app-root:has(.pf-picker-overlay:not(.pf-picker-left), .pf-recent-overlay) :is(.pf-setup-col-right, .pf-styles-inner) { visibility: hidden !important; }
          .pf-app-root .pf-recent-overlay .pf-recent-dialog { background: linear-gradient(180deg, rgb(24,21,34), rgb(14,12,20)) !important; }
          /* the tiles' second line ("Liszt · Rimsky-Korsakov · Glass") wraps instead of ending in … */
          .pf-app-root .pf-picker-overlay .pf-picker-dialog button span { white-space: normal !important; overflow: visible !important; text-overflow: clip !important; }
          /* Picker buttons wrap their label instead of overflowing the 180px column. */
          .pf-app-root .pf-picker-overlay .pf-picker-dialog button {
            white-space: normal !important;
            word-break: break-word !important;
            padding-left: 8px !important;
            padding-right: 8px !important;
          }
          /* Compose / Mic are live play — no import picker belongs there. If one is
             somehow open, hide it (it shouldn't overlay the canvas). */
          .pf-mode-live .pf-picker-overlay { display: none !important; }
          /* Recent + mood pickers (compose-recent, mic-recent, new-mood) — unify
             with the source picker: on desktop the dialog is pinned into the
             RIGHT column (same 180px / right:24px slot as the artists), instead of
             a centered fullscreen modal. The overlay backdrop is made transparent
             and click-through; only the dialog itself catches clicks. */
          .pf-app-root .pf-recent-overlay {
            position: absolute !important;
            inset: 0 !important;
            background: transparent !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            display: block !important;
            padding: 0 !important;
            pointer-events: none !important;
            z-index: 100002 !important;
          }
          .pf-app-root .pf-recent-overlay .pf-recent-dialog {
            position: absolute !important;
            top: 150px !important;
            right: 24px !important;
            left: auto !important;
            width: 180px !important;
            max-width: 180px !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            pointer-events: auto !important;
          }
          /* The mood menu is taller (input + preset list) — a touch wider + capped
             height so it stays usable pinned in the right column. */
          .pf-app-root .pf-mood-overlay .pf-mood-dialog {
            width: 220px !important;
            max-width: 220px !important;
            max-height: calc(100vh - 175px) !important;
            overflow-y: auto !important;
          }
          /* Fullscreen (immersive) control bar — HARMONY / NEXT / SHOW / SAVE.
             Position is set inline in JSX (it needs the live canvas width CW/CH to
             land in the black space just right of the centered portrait canvas).
             Here we only size the buttons compactly. */
          .pf-immersive .pf-fs-controls > button {
            width: 100% !important;
            padding: 10px 12px !important;
            font-size: .58rem !important;
          }
          /* SETUP modal — three-column override for desktop: insert empty
             middle column between PALETTES and ARTISTS so they breathe on
             wider screens. The base 2-col layout + 2-thumb rules apply
             globally; here we just swap to 3-col grid and pin DONE. */
          .pf-setup-dialog { max-width: 860px !important; }
          /* Setup modal body: same vertical stack on desktop as on mobile.
             The old 2-col pal|art grid was replaced by a single-column stack
             (Palettes → Artists → Tones) driven by inline flex in the JSX.
             HOTOVO chip stays pinned in the modal footer. */
          .pf-setup-done-pal { display: none !important; }
          /* Version footer + legal links span all three columns at the very
             bottom of the grid (it's a version/legal footer, so it belongs at the
             page foot — not floating in the middle of the layout). */
          .pf-app-root > .pf-version-footer { grid-area: vfooter; width: 100%; }
          .pf-app-root > .pf-legal-links { grid-area: legal; width: 100%; }
          /* ── Guide / Concept / Book modal — two-thumb desktop layout.
             Panel widens to a comfortable reading width; categories move to a
             vertical list on the RIGHT (right thumb), progress bars sit on the
             LEFT (mirror of Concept), and up/down nav buttons appear bottom
             left+right so both thumbs can page through cards. Mobile keeps the
             narrow swipe deck untouched. */
          .pf-guide-panel {
            max-width: 920px !important;
            border-left: 1px solid rgba(201,168,76,.12) !important;
            border-right: 1px solid rgba(201,168,76,.12) !important;
          }
          /* Categories → vertical column pinned to the right, vertically centered */
          .pf-guide-panel .pf-guide-cats {
            position: absolute !important;
            right: 24px !important;
            top: 50% !important;
            transform: translateY(-50%) !important;
            flex-direction: column !important;
            width: 132px !important;
            max-height: 70vh !important;
            overflow-y: auto !important;
            padding: 0 !important;
            gap: 7px !important;
            z-index: 4 !important;
          }
          .pf-guide-panel .pf-guide-cats > button { width: 100% !important; text-align: center !important; }
          /* Progress dots → vertical bars on the LEFT (like Concept's rhythm) */
          .pf-guide-panel .pf-guide-progress {
            left: 24px !important;
            right: auto !important;
          }
          .pf-guide-panel .pf-guide-progress > button {
            width: 6px !important;
            border-radius: 3px !important;
          }
          /* Give the swipe deck breathing room either side so the card sits
             centered between the progress bars (left) and categories (right). */
          .pf-guide-panel .pf-guide-deck:not(.pf-guide-cats) > .pf-guide-card {
            padding-left: 80px !important;
            padding-right: 170px !important;
          }
          /* Hide the old bottom-left position indicator (nav has its own) */
          .pf-guide-panel > div[style*="bottom: 18px"] { display: none !important; }
          /* Mood-from-image source thumbnail: centered at the TOP of the stage
             column, above the big canvas (same as mobile) — not floating in the
             left tools column where grid auto-placement would otherwise drop it. */
          /* Mood-from-image source thumbnail: it sits deep in the tree (not a
             direct grid child), so grid-area won't move it. Instead pin it
             centered horizontally over the stage column, just below the header,
             like mobile shows it above the canvas. */
          .pf-app-root .pf-mood-thumb {
            position: absolute;
            left: 50%;
            top: 132px;
            transform: translateX(-50%);
            z-index: 6;
            margin: 0 !important;
            pointer-events: none;
          }
          /* ── Two-thumb ergonomics: transport flows in the LEFT column directly
             under the palettes (one continuous tools column), so it sits where
             the left thumb rests. Not fixed — it's a grid item, no overlap. Its
             control row stacks vertically. Mobile keeps the bottom dock. ── */
          .pf-app-root > .pf-transport-dock {
            position: static !important;
            grid-area: ltrans;
            align-self: start;
            margin-top: 12px;
            left: auto !important; right: auto !important; bottom: auto !important; top: auto !important;
            width: auto !important;
            background: var(--pf-card, #161320) !important;
            border-top: none !important;
            border: 1px solid rgba(242,238,232,.08) !important;
            border-radius: 18px !important;
            padding: 12px !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
          }
          /* Play screen LANDSCAPE: now uses the SAME 3-column grid as tablet
             portrait. The transport dock stays at ltrans (the left column, under the palettes)
             in the left column (see the .pf-transport-dock rule above), so no
             right-edge (txR) relocation is needed. The left-edge wrapper
             (.pf-tx-edge-l) stays hidden; the dock shows all controls. */
          .pf-transport-dock .pf-transport-row {
            flex-direction: column !important;
            flex-wrap: nowrap !important;
            gap: 7px !important;
            align-items: stretch !important;
            margin-bottom: 0 !important;
          }
          .pf-transport-dock .pf-transport-row > button { width: 100% !important; justify-content: center !important; }
          /* Recording save row inside the dock: on desktop ≥769px (both
             orientations) the dock is a narrow vertical column, so the inner
             horizontal flex row (name + size + share + ×) squeezes into a
             garbled red blob. Stack everything vertically so the input,
             share button, and × button each get a full row. Mobile (<769px,
             dock fixed at the bottom across the full viewport) keeps the
             horizontal layout — that's where it reads correctly. */
          .pf-rec-save-row > div:first-child {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 6px !important;
          }
          .pf-rec-save-row > div:first-child > span { width: 100% !important; }
          .pf-rec-save-row > div:first-child > button { width: 100% !important; }
          /* Compose / Mic: the transport stays in the LEFT column under the
             palettes (same as every mode). Only the piano keyboard docks at the
             bottom as a clean full-width strip. The grid content (panels + canvas)
             gets bottom room equal to the keyboard height so everything can be
             reached "above" the keyboard without scrolling inside panels. */
          .pf-mode-live .pf-piano-dock {
            position: fixed !important;
            left: 0 !important; right: 0 !important; bottom: 0 !important;
            z-index: 50;
            background: rgba(4,3,8,0.97);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            border-top: 1px solid rgba(201,168,76,.15);
            padding: 8px;
            margin: 0 !important;
          }
          /* The fixed keyboard at the bottom covers ~190px. Pad the whole grid so
             the left column's lowest buttons (Save / Clear) sit ABOVE it and stay
             reachable — the grid's own desktop padding would otherwise be only
             28px and leave them hidden behind the keys. */
          .pf-mode-live.pf-app-root { padding-bottom: 210px !important; }
          /* Compose/Mic canvas: the stage is normally align-self:center, which in a
             short (mobile-landscape) viewport drops the canvas into the lower half —
             right under the fixed piano keyboard, so you can't see what you paint
             while playing. Pin it to the TOP of the stage column and cap its height
             to the room above the keyboard, so the live painting always sits in
             clear view above the keys. */
          .pf-mode-live > .pf-stage-part {
            align-self: start !important;
            margin-top: 0 !important;
            max-height: calc(100vh - 230px) !important;
            width: fit-content !important;
            max-width: 100% !important;
            justify-self: center !important;
          }
          /* Lite live mic/compose keeps the portrait canvas (Advanced uses the
             wide landscape layout above; Lite must not). Higher specificity +
             these caps hold the canvas tall and centred on desktop/tablet. */
          .pf-app-root.pf-mode-lite.pf-mode-live > .pf-stage-part {
            align-self: center !important;
            justify-self: center !important;
            width: auto !important;
            max-width: 100% !important;
            max-height: calc(100vh - 200px) !important;
            margin-left: auto !important;
            margin-right: auto !important;
          }
          .pf-app-root.pf-mode-lite.pf-mode-live > .pf-stage-part > canvas {
            width: auto !important;
            height: auto !important;
            max-width: 100% !important;
            max-height: calc(100vh - 200px) !important;
          }
          .pf-mode-live > .pf-stage-part > canvas {
            max-height: calc(100vh - 230px) !important;
            max-width: 100% !important;
            display: block !important;
          }
          /* Compose transport button order (vertical, left column):
             undo · play · mute · save · clear · scale. */
          .pf-mode-live .pf-transport-row { display: flex !important; flex-direction: column !important; }
          .pf-mode-live .pf-transport-row .pf-tx-undo  { order: 1 !important; }
          .pf-mode-live .pf-transport-row .pf-tx-play  { order: 2 !important; }
          .pf-mode-live .pf-transport-row .pf-tx-mute  { order: 3 !important; }
          .pf-mode-live .pf-transport-row .pf-tx-save  { order: 4 !important; }
          .pf-mode-live .pf-transport-row .pf-tx-clear { order: 5 !important; }
          .pf-mode-live .pf-transport-row .pf-tx-scale { order: 6 !important; }
          /* ── LITE MODE on desktop/tablet-landscape ──────────────────────────
             Lite has no left/right tool columns (no palettes, no artist picker,
             no transport dock) — only the canvas + an "inspired by" caption +
             three CTAs. The 3-col grid would leave two empty side columns and
             centre the canvas vertically. Override back to a simple centered
             flex column so the canvas sits high, just under the header, with the
             inspired-by caption above it. CTAs + picker are fixed-positioned
             (top-right / top-left) in JSX, so they sit clear of this flow. */
          .pf-app-root.pf-mode-lite {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: flex-start !important;
            padding: 14px 24px 28px !important;
            gap: 0 !important;
          }
          .pf-app-root.pf-mode-lite:not(.pf-immersive) > .pf-stage-part {
            margin-top: 4px !important;
            align-self: center !important;
            max-width: calc(100vw - 420px) !important;
            width: 100% !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            outline: none !important;
          }
          /* Catch-all for any descendant .pf-stage-part inside Lite (covers
             extra wrappers that the direct-child selector above misses). */
          .pf-app-root.pf-mode-lite:not(.pf-immersive) .pf-stage-part,
          .pf-app-root.pf-mode-lite:not(.pf-immersive) .pf-stage-part > canvas {
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            outline: none !important;
          }
          .pf-app-root.pf-mode-lite:not(.pf-immersive) > .pf-stage-part > canvas {
            max-width: 100% !important;
            width: 100% !important;
            height: auto !important;
          }
          /* …and the whole painting stays in view: the stage as wide as the picture standing in the room under
             the title (--pf-ar = its width / height) — it was the full width, so the growing painting ran far below the screen. */
          .pf-app-root.pf-mode-lite:not(.pf-immersive):not(.pf-mode-live) > .pf-stage-part {
            max-width: min(calc(100vw - 420px), calc((100dvh - var(--pf-top, 172px) - 28px) * var(--pf-ar, 1))) !important;
          }
          /* Seek/title row spans the same width as the canvas. */
          .pf-app-root.pf-mode-lite:not(.pf-immersive) > .pf-seek-block {
            max-width: calc(100vw - 420px) !important;
            margin: 0 auto 7px !important;
          }
          /* Hide the #root scrollbar in Lite — the canvas can be tall and
             scrollable, but the visible scrollbar track is distracting. */
          #root:has(.pf-mode-lite) { scrollbar-width: none !important; }
          #root:has(.pf-mode-lite)::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; }
        }
        /* MOBILE LANDSCAPE (phone on its side). Detect via low viewport HEIGHT
           (≤500px) instead of width, because modern iPhones in landscape are
           700–932px wide and so a max-width:768px never matched them — they
           fell through to the desktop 5-col rule and rendered as tablet/desktop.
           A landscape phone is ALWAYS short (≤430px tall typically), so
           max-height:500px catches every phone-in-landscape and excludes
           tablets (which are ≥768px tall in landscape too). */
        /* DESKTOP/TABLET LANDSCAPE chip styling (≥769px landscape only — the
           5-col grid is only active there). Taller chips so long labels (MELODY,
           VARIATION, ATM/MELODY combos) wrap to two lines instead of being cut.
           MORF + VARIÁCIA buttons stack vertically instead of side-by-side
           (uniform with the edge columns). Tablet PORTRAIT (3-col) and
           MOBILE LANDSCAPE (also 3-col now) are untouched. */
        @media (min-width: 769px) and (min-height: 501px) and (orientation: landscape) {
          .pf-app-root:not(.pf-mode-setup) .pf-transport-dock .pf-transport-row > button {
            min-height: 56px;
            padding: 8px 5px !important;
            white-space: normal !important;
            line-height: 1.15 !important;
            word-break: keep-all;
          }
          /* MORF + VARIÁCIA: their parent is an inline-styled 2-col grid (set in
             JSX at the MORF button site). :has() lets us target that parent
             without touching JSX. In landscape, collapse to a single column so
             the two action buttons stack — consistent with the vertical edge
             stacks left and right. */
          .pf-app-root:not(.pf-mode-setup) .pf-controls-inner ~ * div:has(> .pf-morph),
          .pf-app-root:not(.pf-mode-setup) div:has(> .pf-morph),
          .pf-app-root:not(.pf-mode-setup) div:has(> .pf-vary) {
            grid-template-columns: 1fr !important;
          }
          /* INSPIRED BY label: left-align on 5-col desktop only, so the dice
             button (absolute right) has clear space and doesn't crowd the
             text in the narrow palette column. Mobile/tablet-portrait keep
             centered. */
          .pf-inspired-label { text-align: left !important; padding-right: 32px !important; }
        }
        /* Save picker on landscape (all widths): shift the modal toward the
           right edge so a thumb holding the tablet can reach it (centered
           modals on wide screens sit dead-center and are unreachable). Portrait
           keeps the centered default. */
        @media (orientation: landscape) {
          .pf-save-overlay {
            justify-content: flex-end !important;
            padding-right: clamp(40px, 12vw, 160px) !important;
          }
        }
        /* MOBILE PORTRAIT setup screen: re-flow the CREATE / IMPORT panels
           from vertically-stacked (default) into a side-by-side 2-column
           layout, where each panel holds 3 SQUARE chips stacked vertically
           (icon on top, text below). Tablet portrait (≥769px) untouched.
           — Wrap: row, gap tightened.
           — Inner chip grids: 1 column instead of 2.
           — All 6 chips: square aspect-ratio, vertical flex, icon scaled up. */
        @media (max-width: 768px) and (orientation: portrait) {
          .pf-setup-create-import-wrap {
            flex-direction: row !important;
            gap: 10px !important;
            padding: 14px !important;
          }
          .pf-setup-create-import-wrap .pf-setup-col {
            flex: 1 1 0 !important;
            min-width: 0 !important;
            gap: 8px !important;
          }
          /* Inner chip grids (compose+mic, music+image) — stack vertically
             instead of side-by-side, so each chip gets the full column width. */
          .pf-setup-create-import-wrap .pf-setup-create,
          .pf-setup-create-import-wrap .pf-setup-import {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
          /* Chip layout for mobile portrait: square 96px tile, icon over text. */
          .pf-setup-create-import-wrap .pf-moodtile,
          .pf-setup-create-import-wrap .pf-mfitile,
          .pf-setup-create-import-wrap .pf-compose,
          .pf-setup-create-import-wrap .pf-mic,
          .pf-setup-create-import-wrap .pf-tool {
            aspect-ratio: auto !important;
            height: 96px !important;
            min-height: 0 !important;
            flex-direction: column !important;
            gap: 8px !important;
            padding: 12px 8px !important;
            overflow: hidden !important;
            text-align: center !important;
            line-height: 1.2 !important;
            white-space: normal !important;
            word-break: keep-all !important;
          }
        }
`;
// In the computer's frame (PfDeskFrame) the app is a phone at every width: a wide frame (the wide format) takes none of the big screen's rules
const PF_STYLE = (()=>{ try{ if(window.top!==window.self && window.frameElement && window.frameElement.id==='pf-desk-frame') return PF_STYLE_ALL.replace(/\(min-width: 769px\)/g,'(min-width: 99999px)').replace(/\(orientation: landscape\)/g,'(orientation: landscape) and (max-width: 1px)'); }catch(_){} return PF_STYLE_ALL; })();
// Anthropic model used by aiCompose. Pinned to the version prescribed by the
// "API in artifacts" feature; bump here when Anthropic publishes a newer one.
const CLAUDE_MODEL = 'claude-sonnet-4-20250514';
// ── Defensive JSON extraction for AI responses ──────────────────────────────
// Model output can be wrapped in ```json fences, prefixed with prose, or — most
// commonly — TRUNCATED when the response hits max_tokens (a long 8-language
// title pushes the notes array past the cap, cutting it mid-object). A naive
// /\{[\s\S]*\}/ + JSON.parse then throws and the user sees a false "not found".
// This tries, in order: (1) direct parse, (2) fenced/first-object slice,
// (3) repair a truncated tail by trimming to the last complete array element
// and closing any open brackets. Returns the parsed object or null.
function extractAiJson(raw){
  if(!raw || typeof raw!=='string') return null;
  let s = raw.trim();
  // Strip ```json … ``` or ``` … ``` fences if present.
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if(fence) s = fence[1].trim();
  // Narrow to the first {...} span if there's surrounding prose.
  const open = s.indexOf('{');
  if(open>0) s = s.slice(open);
  // 1) straight parse
  try{ return JSON.parse(s); }catch(_){}
  // 2) greedy first-object slice
  const m = s.match(/\{[\s\S]*\}/);
  if(m){ try{ return JSON.parse(m[0]); }catch(_){} }
  // 3) repair a truncated tail: cut back to the last complete array element
  //    (a `]` or a `}` or a number/quote close) and re-balance brackets.
  let t = s;
  // drop a dangling partial token after the last comma/closer
  const lastClose = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
  if(lastClose>0) t = t.slice(0, lastClose+1);
  // count unclosed brackets and append the right closers
  let curly=0, square=0, inStr=false, esc=false;
  for(const ch of t){
    if(esc){ esc=false; continue; }
    if(ch==='\\'){ esc=true; continue; }
    if(ch==='"'){ inStr=!inStr; continue; }
    if(inStr) continue;
    if(ch==='{') curly++; else if(ch==='}') curly--;
    else if(ch==='[') square++; else if(ch===']') square--;
  }
  if(inStr) t+='"';
  while(square-->0) t+=']';
  while(curly-->0) t+='}';
  try{ return JSON.parse(t); }catch(_){}
  return null;
}
// Body 5: baked AI result for the built-in "mood from image" sample. Generated
// once on the deployed app and frozen here 1:1 so the sample plays offline and
// always free — _imgMoodCacheGet returns this whenever the hash matches. The
// hash is the _imgMoodHash of the downsampled sample image.
const SAMPLE_IMGMOOD = { hash: 0, result: {"title":"A Glance in Pearl Light","tempo":63,"key":"G major","notes":[["G2",2,0,50],["D3",2,2,46],["D4",1.5,1,40],["G4",1.5,3,38],["B4",1,0,58],["D5",1,1,54],["G5",1.5,2,54],["F#5",0.5,3.5,54],["E2",2,4,50],["B2",2,6,46],["G4",1.5,5,40],["B4",1.5,7,38],["E5",1,4,58],["G5",1,5,54],["B4",2,6,54],["C3",2,8,50],["G3",2,10,46],["E4",1.5,9,40],["G4",1.5,11,38],["C5",1,8,58],["E5",1,9,54],["G5",1,10,54],["A5",1,11,54],["D3",2,12,50],["A3",2,14,46],["F#4",1.5,13,40],["A4",1.5,15,38],["F#5",1.5,12,58],["E5",0.5,13.5,54],["D5",2,14.0,54],["G2",2,16,50],["D3",2,18,46],["D4",1.5,17,40],["G4",1.5,19,38],["G5",1,16,58],["B5",1,17,54],["A5",1,18,54],["G5",1,19,54],["C3",2,20,50],["G3",2,22,46],["E4",1.5,21,40],["G4",1.5,23,38],["E5",1,20,58],["G5",0.5,21,54],["A5",0.5,21.5,54],["G5",2,22.0,54],["D3",2,24,50],["C4",2,26,46],["C4",1.5,25,40],["F#4",1.5,27,38],["F#5",1,24,58],["A5",1,25,54],["C5",1,26,54],["B4",1,27,54],["G2",2,28,50],["D3",2,30,46],["B3",1.5,29,40],["D4",1.5,31,38],["G4",4,28,58],["B4",4,28,44],["D5",4,28,42]]} };
// A test link (?exp=1, for trying a build on the owner's phone) is a new device to the browser: it starts as an experienced user,
// not in the beginner's steps. Nothing changes without it.
const PF_EXP = (() => { try { return new URLSearchParams(location.search).get('exp') === '1'; } catch(_) { return false; } })();
try { if (PF_EXP && localStorage.getItem('paintiano_step') == null) { localStorage.setItem('paintiano_step', '3'); localStorage.setItem('paintiano_onboarded', '1'); localStorage.setItem('paintiano_tour_seen', '1'); localStorage.setItem('paintiano_swiped_up', '1'); } } catch(_) {}
const S_BASE = "/salamander/";   // the piano (Salamander, 30 notes in 3 strengths of touch, 4 MB) ships with the app and sits in the service worker's precache: it plays offline and does not depend on a CDN
const S_URLS = {"A0":"A0.mp3","C1":"C1.mp3","D#1":"Ds1.mp3","F#1":"Fs1.mp3","A1":"A1.mp3","C2":"C2.mp3","D#2":"Ds2.mp3","F#2":"Fs2.mp3","A2":"A2.mp3","C3":"C3.mp3","D#3":"Ds3.mp3","F#3":"Fs3.mp3","A3":"A3.mp3","C4":"C4.mp3","D#4":"Ds4.mp3","F#4":"Fs4.mp3","A4":"A4.mp3","C5":"C5.mp3","D#5":"Ds5.mp3","F#5":"Fs5.mp3","A5":"A5.mp3","C6":"C6.mp3","D#6":"Ds6.mp3","F#6":"Fs6.mp3","A6":"A6.mp3","C7":"C7.mp3","D#7":"Ds7.mp3","F#7":"Fs7.mp3","A7":"A7.mp3","C8":"C8.mp3"};
// The piano has three layers of touch — the same 30 notes recorded struck softly (X-p.mp3), normally (X.mp3) and hard (X-f.mp3).
// A note is played from the layer of its velocity: a soft one is rounder, a loud one brighter, as on the instrument; the
// files carry their level, so the gain stays velocity/127 in every layer. The middle layer loads first and the piano is ready
// with it; the other two follow in the background (all:true waits for them — the offline render), and until one of them is
// there, or if it fails, its notes play from the middle one. It answers to what the app calls on a Tone.Sampler.
// The soft and the hard layer are the first 6 s of each note (a third of the memory of whole notes): a note that sounds longer
// than S_LAYER_MAX_S is played from the middle layer, which is whole.
const S_LAYER_MAX_S = 5.3;
const S_SOFT_BELOW = 52, S_LOUD_FROM = 96;   // a piece with no dynamics of its own (velocity 88–90 throughout) stays on the middle layer
const _sLayerUrls = (suf) => { const o = {}; for (const k in S_URLS) o[k] = S_URLS[k].replace('.mp3', suf + '.mp3'); return o; };
// Every sample begins with a 3 ms fade-in once it is decoded. A sample whose first value is far from zero clicks at every note
// played from it: Fs2.mp3's strike starts right at the file's start, and the iPhone's MP3 decoder cuts a little more off a file's
// start than other browsers do, so on the iPhone that note began inside its strike, with a jump. Carl Vine's Toccata repeats
// G2 (played from Fs2) through its first ~22 s, and the owner's recording (3 Dec 2026) has a pop on every one of those notes and
// nowhere else. On a sample that starts in silence (nearly all of them, and all of them in other browsers) the fade changes nothing.
const S_FADE_IN_S = 0.003;
const _sFadeIn = (smp) => { try {
  const m = smp && smp._buffers && smp._buffers._buffers; if (!m || typeof m.forEach !== 'function') return;
  m.forEach((tb) => { try {
    const ab = tb && typeof tb.get === 'function' ? tb.get() : null; if (!ab || ab.__pfFaded) return;
    const n = Math.min(ab.length, Math.max(1, Math.round(ab.sampleRate * S_FADE_IN_S)));
    for (let c = 0; c < ab.numberOfChannels; c++) { const d = ab.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / n); }
    ab.__pfFaded = 1;
  } catch(_) {} });
} catch(_) {} };
// The steady player (see the step loop in 05-main): a phone that keeps waking late for its chords gets its notes scheduled
// PF_STEADY_LEAD ahead and its picture redrawn at most every PF_STEADY_FRAME. Measured while it plays, never by a list of models;
// once found the device keeps it (paintiano_steady). ?steady=1 / ?steady=0 force it for a test.
const PF_STEADY_LEAD = 1200, PF_STEADY_FRAME = 180;
const _pfSteadyQ = (() => { try { const v = new URLSearchParams(location.search).get('steady'); return v === '1' ? true : v === '0' ? false : null; } catch(_) { return null; } })();
let _pfSteady = (() => { if (_pfSteadyQ != null) return _pfSteadyQ; try { return localStorage.getItem('paintiano_steady') === '1'; } catch(_) { return false; } })();
const _pfSteadyOn = () => _pfSteady;
const _pfSteadySet = () => { if (_pfSteadyQ === false) return; _pfSteady = true; try { localStorage.setItem('paintiano_steady', '1'); } catch(_) {} try { window.__pfSteadyAt = Date.now(); } catch(_) {}
  try { window.posthog && window.posthog.capture('steady_player', { cores: navigator.hardwareConcurrency || 0, mem: navigator.deviceMemory || 0 }); } catch(_) {} };   // how many phones need it (PostHog)
// late: the last 40 chords, 1 for one whose timer woke at (or after) its moment; 8 of them make the phone a slow one
const _pfSteadyMiss = (late) => { if (_pfSteadyQ === false) return false; let n = 0; for (const x of late) n += x; return n >= 8; };
// ── The sound (14 Dec 2026). First 8 fixed sounds (his pick A+B, "it must be good"); the same day, on his words "pretrimerované a
// prebatonované … nejde to cez gestá?", "Daj plný organ", "dajme preč pad": an instrument (Piano, E-piano, Synth, Organ) and one
// surface for the finger: across = colour (← lo-fi … clean … bright →), up = room (dry … cathedral), held = echo. Each instrument keeps
// its own place; a tap on the chosen instrument brings back its own sound. The Piano in its own place is today's piano exactly (no
// chain at all). One choice for the whole app, kept on the device (pf_sound_v2; the old pf_sound_v1 becomes a place on the surface),
// taken by every piano the app builds: the live one, the offline render of Audio / Story + sound and the video. The rooms are
// convolution with an impulse made here (no file, no CDN, the same on every device); loudness is kept level with the plain piano.
// The organ is a real pipe organ (VCSL, CC0: Versilian Studios, sampled by Simon Dalzell), 21 notes, fetched only when it is picked.
const PF_INSTS = ['piano','ep','synth','hammond','organ','vibes'];
const PF_SOUNDS = PF_INSTS;
const PF_SND_KEY = 'pf_sound_v2';
const PF_SND_DEF = { piano:{x:0,y:0,e:0}, ep:{x:0,y:0.33,e:0}, synth:{x:0,y:0.4,e:0.5}, hammond:{x:0,y:0.3,e:0}, organ:{x:0,y:0.67,e:0}, vibes:{x:0,y:0.35,e:0} };
// the eight sounds of the first version, as places on the surface
const PF_SND_V1 = { hall:['piano',{x:0,y:0.83,e:0}], felt:['piano',{x:-0.55,y:0.3,e:0}], lofi:['piano',{x:-1,y:0.27,e:0}],
  echo:['piano',{x:0,y:0.3,e:0.88}], pad:['piano',{x:0,y:0.5,e:0}], ep:['ep',null], synth:['synth',null] };
const _pfSndClamp = (q) => { const n = (v, a, b) => (typeof v === 'number' && isFinite(v)) ? Math.max(a, Math.min(b, v)) : 0;
  return { x:n(q && q.x, -1, 1), y:n(q && q.y, 0, 1), e:n(q && q.e, 0, 1) }; };
let _pfSnd = (() => { const S = { inst:'piano', p:{} };
  try { const j = JSON.parse(localStorage.getItem(PF_SND_KEY) || 'null');
    if (j && PF_INSTS.indexOf(j.inst) >= 0) { S.inst = j.inst; PF_INSTS.forEach(k => { if (j.p && j.p[k]) S.p[k] = _pfSndClamp(j.p[k]); }); }
    else { const m = PF_SND_V1[localStorage.getItem('pf_sound_v1')]; if (m) { S.inst = m[0]; if (m[1]) S.p[m[0]] = m[1]; } } } catch(_) {}
  return S; })();
const _pfSoundLive = new Set();   // the pianos playing now (pfPiano adds itself, dispose takes it away)
const _pfSndAt = (inst) => _pfSnd.p[inst] || PF_SND_DEF[inst];
// Free (14 Dec 2026, his word): Piano, E-piano and Synth in their own sound; the organ, the vibraphone and the fine-tuning are Pro.
// A choice made in Pro stays stored: without Pro it plays as the plain piano / the instrument's own sound, and comes back with Pro.
const PF_INST_PRO = ['hammond','organ','vibes'];
let _pfSndFree = false;
const _pfSndCur = () => { const i = (_pfSndFree && PF_INST_PRO.indexOf(_pfSnd.inst) >= 0) ? 'piano' : _pfSnd.inst; return Object.assign({ inst:i }, _pfSndFree ? PF_SND_DEF[i] : _pfSndAt(i)); };
const _pfSndSetFree = (b) => { b = !!b; if (b === _pfSndFree) return; _pfSndFree = b; const s = _pfSndCur(); _pfSoundLive.forEach(p => { try { p.setSound(s); } catch(_) {} }); };
const _pfSndIsDef = (s) => { const d = PF_SND_DEF[s.inst] || PF_SND_DEF.piano; return Math.abs(s.x - d.x) < 0.02 && Math.abs(s.y - d.y) < 0.02 && Math.abs(s.e - d.e) < 0.02; };
// 'piano' = today's plain piano; otherwise the instrument (the offline render lets a room or an echo ring longer)
const _pfSoundGet = () => { const s = _pfSndCur(); return (s.inst === 'piano' && _pfSndIsDef(s)) ? 'piano' : s.inst; };
const _pfSndSave = () => { try { localStorage.setItem(PF_SND_KEY, JSON.stringify(_pfSnd)); } catch(_) {} };
const _pfSndTell = (ev, o) => { try { window.posthog && window.posthog.capture(ev, o); } catch(_) {} };
// pick an instrument (it keeps its own place); reset = its own sound again; move = the finger on the surface (done = the finger is up)
const _pfSndPick = (inst) => { if (PF_INSTS.indexOf(inst) < 0) return; _pfSnd.inst = inst; _pfSndSave();
  try { _pfInstLoad(inst); } catch(_) {}
  const s = _pfSndCur(); _pfSoundLive.forEach(p => { try { p.setSound(s); } catch(_) {} }); _pfSndTell('sound_pick', { sound:inst }); };
const _pfSndReset = (inst) => { if (PF_INSTS.indexOf(inst) < 0) return; delete _pfSnd.p[inst]; _pfSnd.inst = inst; _pfSndSave();
  const s = _pfSndCur(); _pfSoundLive.forEach(p => { try { p.setSound(s); } catch(_) {} }); _pfSndTell('sound_reset', { sound:inst }); };
const _pfSndMove = (q, done) => { const s = _pfSndClamp(Object.assign({}, _pfSndAt(_pfSnd.inst), q)); _pfSnd.p[_pfSnd.inst] = s;
  const c = _pfSndCur(); _pfSoundLive.forEach(p => { try { p.setTone(c, done); } catch(_) {} });
  if (done) { _pfSndSave(); _pfSndTell('sound_shape', { sound:_pfSnd.inst, x:+s.x.toFixed(2), y:+s.y.toFixed(2), e:+s.e.toFixed(2) }); } };
const _pfSoundSet = _pfSndPick;
// a room: stereo noise falling off exponentially, darker as it fades (a one-pole low-pass that closes over the tail); seeded, so every
// device builds the very same impulse
const _pfRoomIR = (ctx, secs, pre) => {
  const sr = ctx.sampleRate, n = Math.max(1, Math.round(sr * (secs + pre))), p0 = Math.round(sr * pre);
  const b = ctx.createBuffer(2, n, sr); let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  // the same curve as before, without a pow and an exp per sample (an iPhone builds a 5 s room while the finger moves)
  const dk = Math.pow(0.001, 1 / (sr * secs)), dr = Math.exp(-400 / sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0, env = 1, rise = 1;
    for (let i = p0; i < n; i++) { const a = 0.9 - 0.5 * Math.min(1, (i - p0) / (sr * secs));
      lp += a * (rnd() - lp); d[i] = lp * env * (1 - rise); env *= dk; rise *= dr; } }
  return b;
};
// the organ's notes: fetched and decoded once, kept for every piano after (also the offline ones)
const ORG_BASE = '/organ/';
const VIB_GAIN = 2.5;
const ORG_NOTES = ['C2','D#2','F#2','A2','C3','D#3','F#3','A3','C4','D#4','F#4','A4','C5','D#5','F#5','A5','C6','D#6','F#6','A6','C7'];
// the vibraphone (his "pridať ten vibrafón ako 5. inštrument"): a real one too, VCSL CC0, soft mallets, two strengths, 11 notes
const VIB_BASE = '/vibes/';
const VIB_NOTES = ['F3','A3','C4','E4','G4','B4','D5','F5','A5','C6','E6'];
const _pfSets = {};
const _pfSamples = (key, base, notes, end) => _pfSets[key] || (_pfSets[key] = Promise.all(notes.map(n => Tone.ToneAudioBuffer.fromUrl(base + n.replace('#', 's') + end + '.mp3').then(b => [n, b])))
  .then(a => { const o = {}; a.forEach(([n, b]) => { o[n] = b; }); return o; })
  .catch(e => { delete _pfSets[key]; throw e; }));
const _pfOrgan = () => _pfSamples('organ', ORG_BASE, ORG_NOTES, '');
const _pfVibes = () => Promise.all([_pfSamples('vib1', VIB_BASE, VIB_NOTES, '-v1'), _pfSamples('vib2', VIB_BASE, VIB_NOTES, '-v2')]);
// the electric piano: a real 1977 Rhodes (jRhodes3d by Jeff Learman, CC BY 4.0 — credited in Terms), 15 notes in 2 strengths, mono
const RH_BASE = '/rhodes/';
const RH_NOTES = ['F1','B1','E2','A2','D3','G3','B3','D4','F4','B4','E5','A5','D6','G6','C7'];
const RH_GAIN = 0.32;
const SY_GAIN = 0.165;   // the Moog synth
const HM_GAIN = 0.33;    // the Hammond
const _pfRhodes = () => Promise.all([_pfSamples('rh2', RH_BASE, RH_NOTES, '-2'), _pfSamples('rh4', RH_BASE, RH_NOTES, '-4')]);
const _pfInstLoad = (inst) => inst === 'organ' ? _pfOrgan() : inst === 'vibes' ? _pfVibes() : inst === 'ep' ? _pfRhodes() : null;
// the colour, the room and the echo from a place on the surface
const _pfSndLook = (s) => { const t = Math.max(0, -s.x), w = 0.75 * s.y;
  return { lp: 18000 * Math.pow(2400 / 18000, t), hp: 20 + 120 * t * t, vib: 0.06 * Math.max(0, (t - 0.4) / 0.6), shelf: 7 * Math.max(0, s.x),
    // the room at most 6 s (the Hall that was heard on his iPhone; 6.9 s with the most echo was too much for it); the most echo lower
    // than at first (his words: it need not go so far, the phone could not keep up)
    wet: w, secs: 1.5 + 4.5 * s.y, pre: 0.01 + 0.03 * s.y, ew: 0.25 * s.e, fb: 0.15 + 0.17 * s.e,
    // a room takes the dry sound down (equal power), a closed colour takes the top away: level them to the plain piano
    trim: Math.pow(1 / Math.max(0.2, Math.cos(w * Math.PI / 2)), 0.6) * (1 - 0.08 * Math.sqrt(t)) }; };
// the chain of a sound: where the piano's samplers play into (inp), what else it plays (extra: the other instrument's voices, given the
// note's own length without the piano's tail); piano:false = the samplers are silent; apply = move to another place without a rebuild
function _pfSoundChain(s, out){
  s = Object.assign({ inst:'piano' }, _pfSndClamp(s), { inst:(s && PF_INSTS.indexOf(s.inst) >= 0) ? s.inst : 'piano' });
  const N = []; const keep = (...a) => { a.forEach(x => N.push(x)); return a[0]; };
  const C = { inp:out, vel:1, tail:1, piano:true, extra:null, nodes:N, plain:false, apply:null, ready:null };
  if (s.inst === 'piano' && _pfSndIsDef(s)) { C.plain = true; return C; }   // today's piano, untouched
  // samplers / voices → vibrato → high-pass → low-pass → shelf → echo → room → trim → limiter → out
  const lim = keep(new Tone.Limiter(-1)); lim.connect(out);
  const trim = keep(new Tone.Gain(1)); trim.connect(lim);
  const rin = keep(new Tone.Gain(1)), dry = keep(new Tone.Gain(1)), wg = keep(new Tone.Gain(0)), cv = keep(new Tone.Convolver());
  rin.connect(dry); dry.connect(trim); cv.connect(wg); wg.connect(trim);
  const dl = keep(new Tone.PingPongDelay({ delayTime:(s.inst === 'synth' ? 0.5 : 0.375), feedback:0.3, wet:1 })); dl.connect(rin);
  const dlg = keep(new Tone.Gain(0)); dlg.connect(dl);
  const shelf = keep(new Tone.Filter({ type:'highshelf', frequency:2500, gain:0 })); shelf.connect(rin);
  const lp = keep(new Tone.Filter({ type:'lowpass', frequency:18000, rolloff:-24, Q:0.5 })); lp.connect(shelf);
  const hp = keep(new Tone.Filter({ type:'highpass', frequency:20 })); hp.connect(lp);
  const vb = keep(new Tone.Vibrato({ frequency:0.55, depth:0 }));
  const gin = keep(new Tone.Gain(1));
  C.inp = gin;
  // what is not used is not in the path (an iPhone pays for every node that runs): the wobble, the echo, the room
  let onV = null, onE = null, onR = null;
  const route = (L) => { const v = L.vib > 0.0005, e = L.ew > 0.003, r = L.wet > 0.01;
    if (v !== onV) { try { gin.disconnect(); } catch(_) {} try { vb.disconnect(); } catch(_) {} if (v) { gin.connect(vb); vb.connect(hp); } else gin.connect(hp); onV = v; }
    if (e !== onE) { try { e ? shelf.connect(dlg) : shelf.disconnect(dlg); } catch(_) {} onE = e; }
    if (r !== onR) { try { r ? rin.connect(cv) : rin.disconnect(cv); } catch(_) {} onR = r; } };
  let room = -1, roomT = null;
  const setRoom = (secs, pre) => { room = secs; try { cv.buffer = new Tone.ToneAudioBuffer(_pfRoomIR(Tone.getContext().rawContext, secs, pre)); } catch(_) {} };
  C.apply = (q, now, done) => { const L = _pfSndLook(_pfSndClamp(q)), r = (p, v) => { try { now ? (p.value = v) : p.rampTo(v, 0.06); } catch(_) {} };
    route(L);
    r(lp.frequency, L.lp); r(hp.frequency, L.hp); r(vb.depth, L.vib); r(shelf.gain, L.shelf); r(dlg.gain, Math.sin(L.ew * Math.PI / 2)); r(dl.feedback, L.fb);
    r(dry.gain, Math.cos(L.wet * Math.PI / 2)); r(wg.gain, Math.sin(L.wet * Math.PI / 2)); r(trim.gain, L.trim * C.lvl * (1 - (C.roomLvl == null ? 0.12 : C.roomLvl) * Math.min(1, q.y || 0)));
    // a new impulse only when the finger is up and the room changed enough to hear (never while it moves)
    if (now || room < 0) setRoom(L.secs, L.pre);
    else if (done && Math.abs(L.secs - room) > 0.3) { clearTimeout(roomT); roomT = setTimeout(() => setRoom(L.secs, L.pre), 30); } };
  C.lvl = 1;
  if (s.inst === 'ep') { C.piano = false; C.roomLvl = 0.3;
    // a real Rhodes (his "1", 14 Dec 2026: the FM e-piano did not please him), two strengths of touch. Lifted for a phone's speaker,
    // which hardly plays its low body (his words: "musí byť trošku hlasnejší … mám naplno telefón"): the lows thinned, the bell
    // brought forward, a gentle compressor, about 3 dB over the piano
    const cmp = keep(new Tone.Compressor({ threshold:-20, ratio:3, attack:0.005, release:0.12 })); cmp.connect(gin);
    const pk = keep(new Tone.Filter({ type:'peaking', frequency:2500, Q:0.7, gain:4 })); pk.connect(cmp);
    const hp0 = keep(new Tone.Filter({ type:'highpass', frequency:90 })); hp0.connect(pk);
    const ch = keep(new Tone.Chorus({ frequency:0.6, delayTime:2.5, depth:0.25, wet:0.22 })); ch.connect(hp0); ch.start();
    const g = keep(new Tone.Gain(RH_GAIN)); g.connect(ch); let r2 = null, r4 = null;
    C.ready = _pfRhodes().then(([a, b]) => { if (C.dead) return; r2 = keep(new Tone.Sampler({ urls:a, release:0.9 })); r2.connect(g);
      r4 = keep(new Tone.Sampler({ urls:b, release:0.9 })); r4.connect(g); }).catch(() => {});
    C.extra = (note, midi, dur, time, gain) => { if (!r2) return; const soft = gain < 0.55;
      try { (soft ? r2 : r4).triggerAttackRelease(note, Math.max(0.15, dur + 0.15), time, soft ? Math.min(1, gain * 1.05) : gain); } catch(_) {} };
    C.release = (t) => { try { r2 && r2.releaseAll(t); r4 && r4.releaseAll(t); } catch(_) {} }; }
  else if (s.inst === 'synth') { C.piano = false; C.roomLvl = 0.3;   // held notes fill a big room more than the piano's falling ones
    // a classic analog synth (his words 14 Dec 2026: "keby znel ako klasický analógový syntetizátor"; his pick: Moog; then "s 3 oscilátormi,
    // ale tak, aby to bolo OK"): two detuned saws in one voice (one filter for both, so a phone keeps up) and a square an octave below, a resonant 24 dB low-pass that opens on each note, a little drive
    const ch = keep(new Tone.Chorus({ frequency:0.5, delayTime:3.5, depth:0.7, wet:0.15 })); ch.connect(gin); ch.start();
    const hb = keep(new Tone.Filter({ type:'highpass', frequency:75 })); hb.connect(ch);   // his phone's recording: the buzz sat under 100 Hz
    const dr = keep(new Tone.Distortion({ distortion:0.25, wet:0.5 })); dr.connect(hb);
    const g = keep(new Tone.Gain(SY_GAIN)); g.connect(dr);
    const o = { filter:{ Q:5, type:'lowpass', rolloff:-24 }, envelope:{ attack:0.005, decay:0.6, sustain:0.6, release:0.35 },
      filterEnvelope:{ attack:0.003, decay:0.35, sustain:0.25, release:0.4, baseFrequency:200, octaves:4.2 } };
    const g1 = keep(new Tone.Gain(1.3)); g1.connect(g); const g2 = keep(new Tone.Gain(0.55)); g2.connect(g);
    // his words 15 Dec 2026: "v appke to brní" while the render was clean = a phone not keeping up live. So the square below is a plain
    // voice through ONE shared low-pass (no filter and filter envelope of its own per note), and fewer voices ring at once
    const sy = keep(new Tone.PolySynth(Tone.MonoSynth, Object.assign({ oscillator:{ type:'fatsawtooth', count:2, spread:12 } }, o))); sy.maxPolyphony = 10; sy.connect(g1);
    const sl = keep(new Tone.Filter({ type:'lowpass', frequency:480, Q:1 })); sl.connect(g2);
    const sb = keep(new Tone.PolySynth(Tone.Synth, { oscillator:{ type:'square' }, detune:5, envelope:o.envelope })); sb.maxPolyphony = 10; sb.connect(sl);
    C.extra = (note, midi, dur, time, gain) => { const d = Math.max(0.1, dur);
      try { sy.triggerAttackRelease(note, d, time, gain); if (midi >= 48) sb.triggerAttackRelease(Tone.Frequency(midi - 12, 'midi').toFrequency(), d, time, gain); } catch(_) {} };   // no square under C2: a phone's speaker buzzes
    C.release = (t) => { try { sy.releaseAll(t); sb.releaseAll(t); } catch(_) {} }; }
  else if (s.inst === 'hammond') { C.piano = false; C.roomLvl = 0.3;
    // a tonewheel organ (his "Y" 14 Dec 2026; no free recordings may be shipped, and a Hammond is electric sine waves from the start)
    // his words on the iPhone (14 Dec 2026): "chrapčí" — no drive, the lows under 100 Hz cut (a phone's speaker cannot play them)
    // his pick 15 Dec 2026 ("najvernejší pre špecialistu", sample B): the classic jazz registration 888000000 (16' 5 1/3' 8' on one
    // tone built on the octave below), a soft fast third-harmonic percussion, the key click, and a Leslie of two rotors at the slow
    // speed: the bass drum under 800 Hz only swells, the treble horn swells, sweeps across the sides and bends the pitch a little.
    // The old fast vibrato (5.8 Hz on everything) is gone: it sounded out of tune
    const lp = keep(new Tone.Filter({ type:'lowpass', frequency:6000 })); lp.connect(gin);
    const hp0 = keep(new Tone.Filter({ type:'highpass', frequency:100 })); hp0.connect(lp);
    const dTr = keep(new Tone.Tremolo({ frequency:0.64, depth:0.18, spread:90 })); dTr.connect(hp0); dTr.start();
    const dF = keep(new Tone.Filter({ type:'lowpass', frequency:800, rolloff:-12 })); dF.connect(dTr);
    const pan = keep(new Tone.AutoPanner({ frequency:0.75, depth:0.45 })); pan.connect(hp0); pan.start();
    const hTr = keep(new Tone.Tremolo({ frequency:0.75, depth:0.3, spread:180 })); hTr.connect(pan); hTr.start();
    const hVi = keep(new Tone.Vibrato({ frequency:0.75, depth:0.25 })); hVi.connect(hTr);
    const hF = keep(new Tone.Filter({ type:'highpass', frequency:800, rolloff:-12 })); hF.connect(hVi);
    const g = keep(new Tone.Gain(HM_GAIN)); g.connect(dF); g.connect(hF);
    const hm = keep(new Tone.PolySynth(Tone.Synth, { oscillator:{ type:'custom', partials:[0.35, 1, 0.8] }, envelope:{ attack:0.01, decay:0.05, sustain:1, release:0.08 } }));
    hm.maxPolyphony = 24; hm.connect(g);
    const pc = keep(new Tone.PolySynth(Tone.Synth, { oscillator:{ type:'sine' }, envelope:{ attack:0.004, decay:0.2, sustain:0, release:0.05 } }));
    pc.maxPolyphony = 16; const pg = keep(new Tone.Gain(0.3)); pg.connect(g); pc.connect(pg);
    // his words on the iPhone (15 Dec 2026): "puká to tam, praská" — the key click and the sharp starts popped on a phone's speaker:
    // no key click, a softer start and end of each tone and of the percussion
    C.extra = (note, midi, dur, time, gain) => { const d = Math.max(0.12, dur), v = 0.7 + 0.3 * gain;
      try { hm.triggerAttackRelease(Tone.Frequency(midi - 12, 'midi').toFrequency(), d, time, v); pc.triggerAttackRelease(Tone.Frequency(midi + 19, 'midi').toFrequency(), 0.2, time, v);
      } catch(_) {} };
    C.release = (t) => { try { hm.releaseAll(t); pc.releaseAll(t); } catch(_) {} }; }
  else if (s.inst === 'organ') { C.piano = false;
    C.roomLvl = 0.4; const g = keep(new Tone.Gain(4.1)); g.connect(gin); let org = null;
    C.ready = _pfOrgan().then(bufs => { if (C.dead) return; org = keep(new Tone.Sampler({ urls:bufs, release:0.5 })); org.connect(g); }).catch(() => {});
    // a pipe sounds as long as the key is down, with the same strength for every touch
    C.extra = (note, midi, dur, time, gain) => { if (org) { try { org.triggerAttackRelease(note, Math.max(0.2, dur), time, 0.45); } catch(_) {} } };
    C.release = (t) => { try { org && org.releaseAll(t); } catch(_) {} }; }
  else if (s.inst === 'vibes') { C.piano = false;
    // the bars ring under the pedal and are damped when the note ends; the motor's slow beat; a bar below the instrument's range
    // (F3) plays an octave up, as a vibraphonist would
    const tr = keep(new Tone.Tremolo({ frequency:4.6, depth:0.18, spread:60 })); tr.connect(gin); tr.start();
    const g = keep(new Tone.Gain(VIB_GAIN)); g.connect(tr); let v1 = null, v2 = null;
    C.ready = _pfVibes().then(([a, b]) => { if (C.dead) return; v1 = keep(new Tone.Sampler({ urls:a, release:0.7 })); v1.connect(g);
      v2 = keep(new Tone.Sampler({ urls:b, release:0.7 })); v2.connect(g); }).catch(() => {});
    C.extra = (note, midi, dur, time, gain) => { if (!v1) return; let m = midi; while (m < 53) m += 12;
      const n = Tone.Frequency(m, 'midi').toNote(), soft = gain < 0.55;
      try { (soft ? v1 : v2).triggerAttackRelease(n, Math.max(0.35, dur + 0.25), time, soft ? Math.min(1, gain * 1.6) : gain * 0.85); } catch(_) {} };
    C.release = (t) => { try { v1 && v1.releaseAll(t); v2 && v2.releaseAll(t); } catch(_) {} }; }
  C.apply(s, true);
  return C;
}
function pfPiano(opts){
  opts = opts || {};
  const P = { mid:null, soft:null, loud:null, okS:false, okL:false, dead:false };
  // the samplers play into a bus; the bus goes through the chosen sound's chain to the output, the output to the speakers
  const bus = new Tone.Gain(1), out = new Tone.Gain(1); out.toDestination();
  let C = null;
  let S0 = null;
  const setSound = (q) => {
    if (P.dead) return; const old = C;
    S0 = (typeof q === 'string') ? Object.assign({ inst:(PF_INSTS.indexOf(q) >= 0 ? q : 'piano') }, PF_SND_DEF[q] || PF_SND_DEF.piano) : (q || _pfSndCur());
    try { bus.disconnect(); } catch(_) {}
    try { C = _pfSoundChain(S0, out); } catch(_) { C = { inp:out, vel:1, tail:1, piano:true, extra:null, nodes:[], plain:true }; }
    bus.connect(C.inp);
    // the old chain rings out (its room, its echo) and goes
    if (old) { old.dead = true; try { old.release && old.release(); } catch(_) {} setTimeout(() => { old.nodes.forEach(x => { try { x.dispose(); } catch(_) {} }); }, 5000); }
  };
  // the finger on the surface: the same chain moves; only the plain piano (no chain) is rebuilt once
  const setTone = (q, done) => { if (P.dead) return; if (!C || C.plain || !C.apply || (q && q.inst && S0 && q.inst !== S0.inst)) { setSound(q); return; }
    S0 = q; try { C.apply(q, false, done); } catch(_) {} };
  setSound(opts.sound || _pfSndCur());
  const mk = (urls, onload, onerror) => new Tone.Sampler({ urls, baseUrl:S_BASE, onload, onerror }).connect(bus);
  let left = 2;
  const one = () => { left--; if (left === 0 && opts.all && !P.dead && opts.onload) opts.onload(); };
  // the organ waits for its own notes too (an offline render must not start before them)
  if (C && C.ready) { left++; C.ready.then(one, one); }
  P.mid = mk(S_URLS, () => {
    if (P.dead) return;
    _sFadeIn(P.mid);
    if (!opts.all && opts.onload) opts.onload();
    try { P.soft = mk(_sLayerUrls('-p'), () => { _sFadeIn(P.soft); P.okS = true; one(); }, one); } catch(_) { one(); }
    try { P.loud = mk(_sLayerUrls('-f'), () => { _sFadeIn(P.loud); P.okL = true; one(); }, one); } catch(_) { one(); }
  }, () => { if (!P.dead && opts.onerror) opts.onerror(); });
  const each = (fn) => { [P.mid, P.soft, P.loud].forEach(x => { if (x) { try { fn(x); } catch(_) {} } }); };
  const api = {
    get loaded(){ return !!(P.mid && P.mid.loaded); },
    get sound(){ return (C && !C.plain && S0) ? S0.inst : 'piano'; },
    setSound, setTone,
    toDestination(){ return api; },
    // raw: the note's own length, without the tail the caller added for the piano (the synth voices take it); unknown → about half
    triggerAttackRelease(note, dur, time, gain, raw){
      const c = C || { vel:1, tail:1, piano:true };
      const g0 = (gain == null ? 1 : gain), g = Math.min(1, g0 * c.vel);
      // a key played live (Compose) starts at Tone.now(): with a room and an echo in the chain an iPhone renders its sound in larger
      // steps, the moment is already gone when the voice starts — the analog synth stayed silent, the Rhodes popped (his words,
      // 17 Dec 2026, only in their own sound). The other voices start at least 80 ms ahead; a piece's notes are scheduled earlier anyway
      if (c.extra) { try { const m = Tone.Frequency(note).toMidi(); let tx = time; try { const ac = Tone.getContext().rawContext, t0 = ac.currentTime + 0.08; if (!(typeof tx === 'number') || tx < t0) tx = t0; } catch(_) {}
        c.extra(note, m, (typeof raw === 'number') ? raw : (typeof dur === 'number' ? dur * 0.55 : 0.5), tx, g0); } catch(_) {} }
      if (!c.piano) return;
      const d = (typeof dur === 'number') ? dur * c.tail : dur;
      const v = g * 127;
      const whole = !(typeof d === 'number' && d <= S_LAYER_MAX_S);
      const L = whole ? P.mid : (v >= 2 && v < S_SOFT_BELOW && P.okS) ? P.soft : (v >= S_LOUD_FROM && P.okL) ? P.loud : P.mid;
      return L.triggerAttackRelease(note, d, time, g);
    },
    triggerRelease(note, time){ each(x => x.triggerRelease(note, time)); },
    releaseAll(time){ each(x => x.releaseAll(time)); try { C && C.release && C.release(time); } catch(_) {} },
    dispose(){ P.dead = true; _pfSoundLive.delete(api); each(x => x.dispose()); try { if (C) { C.dead = true; C.nodes.forEach(x => { try { x.dispose(); } catch(_) {} }); } } catch(_) {} try { bus.dispose(); out.dispose(); } catch(_) {} },
  };
  let _off = !!opts.offline; try { if (Tone.getContext().isOffline) _off = true; } catch(_) {}
  if (!_off) _pfSoundLive.add(api);   // an offline render keeps the sound it was built with
  return api;
}


const octL = m => 12 + Math.max(0,Math.min(8,Math.floor(m/12)-1))/8*76;
const toHsl = (r,g,b) => {
  r/=255;g/=255;b/=255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;
  if(!d)return[0,0,l*100];
  const s=d/(1-Math.abs(2*l-1));
  let h=mx===r?(g-b)/d:mx===g?(b-r)/d+2:(r-g)/d+4;
  return[(((h%6)+6)%6)/6*360,s*100,l*100];
};
const COF=[0,210,60,270,120,330,180,30,240,90,300,150];
const fromHsl=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>Math.round((l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))))*255);return[f(0),f(8),f(4)];};
const harmCol=(m,v=100)=>{const[r,g,b]=fromHsl(COF[m%12],75+(v/127)*15,octL(m));return[r,g,b,0.72+(v/127)*0.28];};
// Spectral mode = chromatic rainbow. Each pitch class gets an evenly-spaced
// hue (30° steps) so the 12 PCs span the entire color wheel without gaps or
// duplicates. Replaces the previous wavelength-folding approach which
// clustered D#/E/F at violet and F#/G/G# at red with a discontinuous jump.
const SPEC_HUE=Array.from({length:12},(_,pc)=>pc*30);
const specCol=(m,v=100)=>{const h=SPEC_HUE[m%12];const s=75+(v/127)*15;const[r,g,b]=fromHsl(h,s,octL(m));return[r,g,b,0.65+(v/127)*0.35];};
// Golden-angle hue map (φ). Each pitch class advances by 360°/φ² ≈ 137.5°
// — the same maths sunflowers use for seed spacing. Twelve points land
// maximally scattered around the wheel: no two PCs near each other.
const PHI_HUE=Array.from({length:12},(_,pc)=>(pc*137.50776)%360);
const phiCol=(m,v=100)=>{const h=PHI_HUE[m%12];const s=75+(v/127)*15;const[r,g,b]=fromHsl(h,s,octL(m));return[r,g,b,0.65+(v/127)*0.35];};
// Kontra mode — the "inverse-Harmony" aesthetic that was originally the
// Custom palette default. Promoted to its own chip so users can pick it
// without losing their custom edits. Consonant intervals get FAR hues,
// dissonant ones get CLOSE hues (the inverse of harmCol's circle-of-fifths).
const KONTRA_HUE=[0, 30, 60, 240, 270, 210, 330, 180, 90, 120, 300, 150];
const kontraCol=(m,v=100)=>{const h=KONTRA_HUE[m%12];const s=75+(v/127)*15;const[r,g,b]=fromHsl(h,s,octL(m));return[r,g,b,0.65+(v/127)*0.35];};
// ── PASTEL palette variants ────────────────────────────────────────────────
// For each palette mode (Harmony/Spectral/Phi/Kontra), a pastel variant uses
// the SAME hue identity per pitch class but locks saturation + lightness into
// a fixed pastel range. The result is a genuine pastel palette, not an HSL
// post-filter: every pitch class keeps its harmonic relationship to the
// others, but every colour reads as a true pastel — calibrated against the
// user-supplied 20-colour pastel reference card.
//   • Lightness:   range 65-78 % (lifted band sitting comfortably above the
//                  dark canvas, no near-black pastels)
//   • Saturation:  HUE-AWARE — base 45-75 % (modulated by velocity), plus
//                  +15 boost for warm hues (red/orange/yellow). This mirrors
//                  the reference card where the warm top row reads as
//                  vivid-but-pastel coral/peach while the cool rows
//                  (blues/greens) sit softer.
//   • Lightness:   HUE-AWARE — warm hues anchor lower (~60 %), greens mid
//                  (~65 %), cool hues higher (~74 %). Without this every
//                  pastel pitch class read at the same lightness (~70 %)
//                  and visually merged into a lavender-cream blur — warm
//                  reds lost their identity. Octave + velocity still
//                  modulate ±5 % around each hue's anchor.
//   • Alpha unchanged from Pure (consistent block density across tones)
const _pastelHueL = h => {
  // Warm zone (red/orange/yellow ~ h<60 or h>320) → 60 % anchor
  // Green zone (h 60..180) → 65 % anchor
  // Cool zone (h 180..320) → 74 % anchor
  if(h < 60 || h > 320) return 60;
  if(h < 180) return 65;
  return 74;
};
const _octLPastel = (m, h) => {
  const anchor = _pastelHueL(h);
  return anchor + Math.max(0,Math.min(8,Math.floor(m/12)-1))/8*8;   // anchor..anchor+8
};
// Hue-aware saturation: warm side of the wheel (red→yellow, h<60 or h>320)
// gets +15 boost; the rest follow the base curve. Velocity still modulates
// inside each band so soft notes sit a little less saturated.
const _pastelSat  = (h, v) => {
  let base = 45 + (v/127)*30;                        // 45..75
  const warm = (h < 60) || (h > 320);
  if(warm) base += 15;                                // warm bump → up to ~90 at vel=127
  return Math.min(95, base);
};
const harmColPastel  =(m,v=100)=>{const h=COF[m%12];        const[r,g,b]=fromHsl(h, _pastelSat(h,v), _octLPastel(m,h));return[r,g,b,0.72+(v/127)*0.28];};
const specColPastel  =(m,v=100)=>{const h=SPEC_HUE[m%12];   const[r,g,b]=fromHsl(h, _pastelSat(h,v), _octLPastel(m,h));return[r,g,b,0.65+(v/127)*0.35];};
const phiColPastel   =(m,v=100)=>{const h=PHI_HUE[m%12];    const[r,g,b]=fromHsl(h, _pastelSat(h,v), _octLPastel(m,h));return[r,g,b,0.65+(v/127)*0.35];};
const kontraColPastel=(m,v=100)=>{const h=KONTRA_HUE[m%12]; const[r,g,b]=fromHsl(h, _pastelSat(h,v), _octLPastel(m,h));return[r,g,b,0.65+(v/127)*0.35];};
// Custom pastel: respects the user's hue choices (their picked hex per pitch
// class is the artistic intent), but moves saturation + lightness into the
// pastel band. Grey swatches stay grey (hue-less, same as Pure customCol).
const customColPastel=(m,v=100,palette)=>{
  const pc=m%12;
  const hex=(palette&&palette[pc])||'#888888';
  const[r0,g0,b0]=hexToRgb(hex);
  const[h0,s0]=toHsl(r0,g0,b0);
  // Grey hex (s≈0) → keep neutral, pastel lightness around mid range
  const isGrey = s0<=0.5;
  const sat = isGrey ? 0 : _pastelSat(h0, v);
  // Lightness anchored on the pastel octave curve (hue-aware anchor), with
  // velocity nudge so softer notes sit slightly lighter (matches Real piano
  // direction).
  const l = _octLPastel(m, h0) + (v/127-0.5)*4;     // ±2 around hue-aware anchor
  const[rr,gg,bb]=fromHsl(h0,sat,Math.max(54,Math.min(82,l)));
  return[rr,gg,bb,0.7+(v/127)*0.3];
};
// ── DARK palette variants ──────────────────────────────────────────────────
// Mirror to Pastel: same hue identity per pitch class, but locked into a
// deep/forte band. Used by Real mode for the extreme forte chord band
// (only the loudest ~20 % of chords route here). Mezzo chords stay in the
// Pure variant and get continuous _energyTint modulation; this dark
// variant gives the visual punctuation Mosaic Real needs.
//   • Saturation:  55-75 %  (slightly less than Pure so darks read as
//                  "deep" rather than "vivid + dark")
//   • Lightness:   35-55 %  (rich shadow band, not crushed — chocolate /
//                  burgundy / forest range, hue stays clearly identifiable)
//   • Octave + velocity still modulate within the dark window
// most famous synaesthete in music history actually saw each pitch class
// as a specific colour. Follows the circle of fifths around a rainbow:
//   C  → red                G → rose/orange       D  → yellow
//   A  → green               E → pearly blue       B  → pearly blue (shift)
//   F# → bright blue        Db → violet            Ab → purple
//   Eb → steel (metallic)   Bb → steel (metallic)  F  → deep red
// "Pearly" (E, B) and "metallic steel" (Eb, Bb) are Scriabin's own marks —
// honoured here through lower saturation in CUSTOM_DEFAULT_SAT below.
const CUSTOM_DEFAULT_HUE=[
  // C    C#   D    D#   E    F    F#   G    G#   A    A#   B
       0, 280,  60, 210, 200, 350, 230,  30, 290, 120, 210, 215
];
// Per-pitch-class saturation for the Scriabin Prometheus default palette.
// Eb (pc=3) and Bb (pc=10) are Scriabin's "metallic steel" tones — 25%.
// E (pc=4) and B (pc=11) are his "pearly" tones — 60% (medium-low).
// Other pitch classes get bold rainbow saturation (85-95%).
const CUSTOM_DEFAULT_SAT=[
  // C   C#  D   D#  E   F   F#  G   G#  A   A#  B
     95, 80, 90, 25, 60, 85, 95, 90, 80, 85, 25, 60
];

// Fast RGBA string helper — avoids repeated template-string + toFixed allocations
// in the hot inner draw loops. Rounds alpha to 3 decimal places inline.
// Guards against non-finite alpha (undefined/NaN) which would produce an invalid
// CSS color string and silently blank the fill — clamps to a valid 0..1 range.
const _rgbaStr=(r,g,b,a)=>{
  let A=Math.round((a*1000))/1000;
  if(!Number.isFinite(A)) A=1;
  else if(A<0) A=0; else if(A>1) A=1;
  return `rgba(${r|0},${g|0},${b|0},${A})`;
};
const hexToRgb=(hex)=>{
  if(typeof hex!=='string')return[128,128,128];
  let h=hex.replace('#','');
  if(h.length===3)h=h.split('').map(c=>c+c).join('');
  if(!/^[0-9a-f]{6}$/i.test(h))return[128,128,128];
  return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
};

// Custom mode color: the user's picked colour per pitch class (hue + saturation
// stay theirs), with the SAME octave lightness curve as Harmony / Spectral /
// Phi / Kontra, and gentle velocity modulation (saturation ±7.5). The pick is
// shown exactly at middle C; deep notes sink into shadow and high ones rise
// into light just as in the built-in palettes. (Until Nov 2026 the octave
// moved lightness only -12..+9 points, so a bass line C1–C2 in Scriabin's
// palette painted almost as bright as the swatches — Harmony C1 22 %, Custom
// C1 43 %.)
const customCol=(m,v=100,palette)=>{
  const pc=m%12;
  const hex=(palette&&palette[pc])||'#888888';
  const[r,g,b]=hexToRgb(hex);
  const[h0,s0,l0]=toHsl(r,g,b);
  // Octave: octL (12 % deep bass … 50 % middle C … 88 % top) re-anchored on
  // the pick: 0..50 → 0..l0 below middle C, 50..100 → l0..100 above. A swatch
  // at 50 % follows octL exactly; Scriabin's default swatches sit at 55 %, so
  // C1 ≈ 24 % (Harmony 22 %), C8 ≈ 89 % (Harmony 88 %). No clipping for very
  // light or very dark picks — the curve compresses instead.
  const L=octL(m);
  const l=Math.max(6,Math.min(94, L<=50 ? l0*L/50 : l0+(100-l0)*(L-50)/50));
  // Velocity: gentle saturation modulation around user's chosen saturation.
  // BUT if the swatch is greyscale (s0===0, e.g. the unset #888888 default or a
  // deliberately grey pick), keep it grey — adding saturation to a hue-less
  // color resurrects hue 0 (red) and renders as stray pink. Grey stays grey.
  const velMod=(v/127-0.5)*15;  // -7.5..+7.5
  const s=s0<=0.5 ? 0 : Math.max(0,Math.min(100,s0+velMod));
  const[rr,gg,bb]=fromHsl(h0,s,l);
  return[rr,gg,bb,0.7+(v/127)*0.3];
};

// B/W mode: pitch class drives lightness chromatically — C is darkest, B is
// lightest, 12 evenly-spaced shades from black to white. Octave provides a
// subtle additional ±10% lightness offset so the same pitch class at different
// octaves is visually distinguishable. Velocity controls alpha (existing
// pattern). Saturation = 0 → pure grayscale, no colour.
const BW_LIGHT=Array.from({length:12},(_,pc)=>12+(pc/11)*76);
const bwCol=(m,v=100)=>{
  const pc=m%12;
  const octDelta=(Math.max(0,Math.min(8,Math.floor(m/12)-1))-5)*2;  // -10..+6
  const l=Math.max(6,Math.min(94,BW_LIGHT[pc]+octDelta));
  const[r,g,b]=fromHsl(0,0,l);
  return[r,g,b,0.7+(v/127)*0.3];
};

// ─────────────────────────────────────────────────────────────────────────────
// §1.5  MY MUSIC ARCHIVE — IndexedDB helper (5 slots, audio blob + meta)
// ─────────────────────────────────────────────────────────────────────────────
// A tiny audio-only save/load archive backed by IndexedDB. Shared between Lite
// and Advanced. Stores 5 slots max (manual delete, not FIFO). Each slot holds
// the original blob (mp3/wav/m4a — no conversion, playback goes through <audio>
// which handles all common formats cross-browser) plus a display name + date.
// No chords, no thumbnail, no style/palette — the piece is re-painted live on
// each load. All functions are Promise-based and safe to call before init.
const MY_MUSIC_DB   = 'paintiano-mymusic';
const MY_MUSIC_STORE= 'songs';
const MY_MUSIC_MAX  = 5;
let _mymusicDbPromise = null;
function myMusicOpen(){
  if(_mymusicDbPromise) return _mymusicDbPromise;
  _mymusicDbPromise = new Promise((resolve, reject)=>{
    try{
      const req = indexedDB.open(MY_MUSIC_DB, 1);
      req.onupgradeneeded = (e)=>{
        const db = req.result;
        if(!db.objectStoreNames.contains(MY_MUSIC_STORE)){
          // keyPath='id' where id is slot index 1..5 so we can address slots
          // directly and enforce the max cleanly (a put with id=6 is a bug).
          db.createObjectStore(MY_MUSIC_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = ()=> resolve(req.result);
      req.onerror   = ()=> reject(req.error);
    }catch(err){ reject(err); }
  });
  return _mymusicDbPromise;
}
// list() → sorted Array<{id, name, blob, addedAt, sizeBytes, mime}>. Always
// returns 5 entries with `empty:true` placeholders so the drawer can render a
// fixed grid without extra logic.
async function myMusicList(){
  try{
    const db = await myMusicOpen();
    return await new Promise((resolve)=>{
      const tx = db.transaction(MY_MUSIC_STORE, 'readonly');
      const st = tx.objectStore(MY_MUSIC_STORE);
      const req= st.getAll();
      req.onsuccess = ()=>{
        const raw = req.result || [];
        const byId = new Map(raw.map(r=>[r.id, r]));
        const out  = [];
        for(let i=1; i<=MY_MUSIC_MAX; i++){
          const r = byId.get(i);
          if(r) out.push(r);
          else  out.push({ id:i, empty:true });
        }
        resolve(out);
      };
      req.onerror = ()=> resolve([]);
    });
  }catch(_){ return []; }
}
// saveToSlot(id, {name, blob, mime, kind}) → writes to a specific slot. If a
// record already exists at that id, it's overwritten (put semantics). `kind`
// records the source type ('audio' | 'midi' | 'score') so the load path knows
// how to re-open it. Returns the saved record on success or null on failure.
// an MP3 in My Music keeps its notes once read (a few % of the file): it opens at once next time.
// Bump when transcribeAudio changes — the kept notes are then read again from the sound.
const AUDIO_EV_VER = 1;
const _evCopy = (e)=>{ try{ return typeof structuredClone==='function' ? structuredClone(e) : JSON.parse(JSON.stringify(e)); }catch(_){ return null; } };
async function myMusicPatch(id, obj){
  try{ const db=await myMusicOpen(); return await new Promise((resolve)=>{ const tx=db.transaction(MY_MUSIC_STORE,'readwrite'); const st=tx.objectStore(MY_MUSIC_STORE); const g=st.get(id);
    g.onsuccess=()=>{ const r=g.result; if(r) st.put({...r, ...obj}); }; tx.oncomplete=()=>resolve(true); tx.onerror=()=>resolve(false); }); }catch(_){ return false; }
}
async function myMusicSaveToSlot(id, {name, blob, mime, kind, thumb, ev}){
  if(!Number.isInteger(id) || id<1 || id>MY_MUSIC_MAX) return null;
  if(!(blob instanceof Blob)) return null;
  try{
    const db  = await myMusicOpen();
    const rec = {
      id,
      name: (name || 'Untitled').toString().slice(0, 120),
      blob,
      mime: mime || blob.type || 'audio/mpeg',
      kind: kind || 'audio',
      thumb: typeof thumb==='string' ? thumb : null,   // the painting at the moment it was saved, small (Mine shows it)
      ...(ev && Array.isArray(ev.e) ? {ev} : {}),       // an MP3's notes, already read
      sizeBytes: blob.size,
      addedAt: Date.now(),
    };
    await new Promise((resolve, reject)=>{
      const tx = db.transaction(MY_MUSIC_STORE, 'readwrite');
      tx.objectStore(MY_MUSIC_STORE).put(rec);
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> reject(tx.error);
    });
    return rec;
  }catch(_){ return null; }
}
// deleteSlot(id) → removes a record. Silent success even if the slot was empty.
async function myMusicDelete(id){
  try{
    const db = await myMusicOpen();
    await new Promise((resolve)=>{
      const tx = db.transaction(MY_MUSIC_STORE, 'readwrite');
      tx.objectStore(MY_MUSIC_STORE).delete(id);
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> resolve();
    });
    return true;
  }catch(_){ return false; }
}
// firstEmptySlot() → returns 1..5 for the first empty slot, or null if full.
// Used by the save flow to auto-assign a slot when the user hasn't picked one.
async function myMusicFirstEmpty(){
  const list = await myMusicList();
  const slot = list.find(r => r.empty);
  return slot ? slot.id : null;
}
// compact() → re-numbers occupied records so their ids are contiguous 1..N.
// Called after every delete: the drawer should always show occupied slots at
// the top (ids 1, 2, 3...) and empty placeholders at the bottom, matching a
// natural "list" mental model instead of leaving gaps where records used to
// live. No-op when the store is already compact.
async function myMusicCompact(){
  try{
    const db  = await myMusicOpen();
    const raw = await new Promise((resolve)=>{
      const tx = db.transaction(MY_MUSIC_STORE, 'readonly');
      const req= tx.objectStore(MY_MUSIC_STORE).getAll();
      req.onsuccess = ()=> resolve(req.result || []);
      req.onerror   = ()=> resolve([]);
    });
    const occupied = raw.slice().sort((a,b)=> a.id - b.id);
    // Already compact? bail without touching the store.
    const isCompact = occupied.every((r, i)=> r.id === i+1);
    if(isCompact) return true;
    await new Promise((resolve)=>{
      const tx = db.transaction(MY_MUSIC_STORE, 'readwrite');
      const st = tx.objectStore(MY_MUSIC_STORE);
      st.clear();
      occupied.forEach((r, i)=>{
        const rec = { ...r, id: i + 1 };
        st.put(rec);
      });
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> resolve();
    });
    return true;
  }catch(_){ return false; }
}

// ─────────────────────────────────────────────────────────────────────────────
// §1.5b  MY IMAGES — IndexedDB (5 slots: the picture as a JPEG blob + a small thumb), the twin of My Music
// ─────────────────────────────────────────────────────────────────────────────
const MY_IMG_DB='paintiano-myimages', MY_IMG_STORE='images', MY_IMG_MAX=5;
let _myImgDbPromise=null;
function myImgOpen(){
  if(_myImgDbPromise) return _myImgDbPromise;
  _myImgDbPromise = new Promise((resolve, reject)=>{ try{ const req=indexedDB.open(MY_IMG_DB, 1);
    req.onupgradeneeded=()=>{ const db=req.result; if(!db.objectStoreNames.contains(MY_IMG_STORE)) db.createObjectStore(MY_IMG_STORE, { keyPath:'id' }); };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error); }catch(err){ reject(err); } });
  return _myImgDbPromise;
}
// rename(id, name) → a new name for a saved song / picture / favorite (Mine). Returns the record or null.
async function _idbRename(open, store, id, field, name){
  try{
    const db = await open();
    return await new Promise((resolve)=>{
      const tx = db.transaction(store, 'readwrite'); const st = tx.objectStore(store); const g = st.get(id); let out = null;
      g.onsuccess = ()=>{ const r = g.result; if(!r) return; r[field] = String(name||'').trim().slice(0,120); st.put(r); out = r; };
      tx.oncomplete = ()=> resolve(out); tx.onerror = ()=> resolve(null);
    });
  }catch(_){ return null; }
}
async function myMusicRename(id, name){ return _idbRename(myMusicOpen, MY_MUSIC_STORE, id, 'name', name); }
async function myImgRename(id, name){ return _idbRename(myImgOpen, MY_IMG_STORE, id, 'name', name); }
async function favRename(id, name){ return _idbRename(favOpen, 'favs', id, 'name', name); }
async function myImgList(){
  try{ const db=await myImgOpen(); return await new Promise((resolve)=>{ const req=db.transaction(MY_IMG_STORE,'readonly').objectStore(MY_IMG_STORE).getAll();
    req.onsuccess=()=>{ const byId=new Map((req.result||[]).map(r=>[r.id,r])); const out=[]; for(let i=1;i<=MY_IMG_MAX;i++) out.push(byId.get(i)||{id:i, empty:true}); resolve(out); };
    req.onerror=()=>resolve([]); }); }catch(_){ return []; }
}
async function myImgSaveToSlot(id, {name, blob, thumb}){
  if(!Number.isInteger(id) || id<1 || id>MY_IMG_MAX || !(blob instanceof Blob)) return null;
  try{ const db=await myImgOpen(); const rec={ id, name:(name||'Untitled').toString().slice(0,120), blob, thumb:thumb||'', sizeBytes:blob.size, addedAt:Date.now() };
    await new Promise((resolve, reject)=>{ const tx=db.transaction(MY_IMG_STORE,'readwrite'); tx.objectStore(MY_IMG_STORE).put(rec); tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error); });
    return rec; }catch(_){ return null; }
}
async function myImgDelete(id){
  try{ const db=await myImgOpen(); await new Promise((resolve)=>{ const tx=db.transaction(MY_IMG_STORE,'readwrite'); tx.objectStore(MY_IMG_STORE).delete(id); tx.oncomplete=()=>resolve(); tx.onerror=()=>resolve(); }); return true; }catch(_){ return false; }
}
async function myImgFirstEmpty(){ const l=await myImgList(); const e=l.find(r=>r.empty); return e ? e.id : null; }
async function myImgCompact(){
  try{ const db=await myImgOpen(); const raw=await new Promise((resolve)=>{ const req=db.transaction(MY_IMG_STORE,'readonly').objectStore(MY_IMG_STORE).getAll(); req.onsuccess=()=>resolve(req.result||[]); req.onerror=()=>resolve([]); });
    const occ=raw.slice().sort((a,b)=>a.id-b.id); if(occ.every((r,i)=>r.id===i+1)) return true;
    await new Promise((resolve)=>{ const tx=db.transaction(MY_IMG_STORE,'readwrite'); const st=tx.objectStore(MY_IMG_STORE); st.clear(); occ.forEach((r,i)=>st.put({...r, id:i+1})); tx.oncomplete=()=>resolve(); tx.onerror=()=>resolve(); });
    return true; }catch(_){ return false; }
}

// ─────────────────────────────────────────────────────────────────────────────
// §1.5c  RETIRED PAINTER KEYS — what was saved under an old key reads as its heir
// ─────────────────────────────────────────────────────────────────────────────
// The pseudo-painter "One Million Dollar Page" (key 'oneM', for a while also a
// third state of the Mosaic chip, the look flag `om`) gave its seat to Alma
// Thomas (key 'thomas', Nov 2026). Everything saved before — a Favorite, a
// put-aside draft's look, the home card's look, a poster's ?artist= — opens as
// Thomas. Pure functions: they never throw and return a fresh object.
const _PAINTER_HEIR = {oneM:'thomas'};
function _painterKeyNow(k){ return (typeof k==='string' && Object.prototype.hasOwnProperty.call(_PAINTER_HEIR, k)) ? _PAINTER_HEIR[k] : k; }
// a look {st, sg, nt, om, …} (drafts, the home card): the painter, the stage, and the old Mosaic-chip flag
function _lookMigrate(L){
  if(!L || typeof L!=='object') return L;
  const o={...L};
  if(o.om && !o.st){ o.st=_PAINTER_HEIR.oneM; o.nt=false; }
  delete o.om;
  o.st=_painterKeyNow(o.st);
  if(Array.isArray(o.sg)) o.sg=o.sg.map(_painterKeyNow);
  return o;
}
// a Favorite: its painter, its fusion members, and its address key (the painter
// is part of the key — see _favAddrKey — so the ♥ still finds the painting)
function _favMigrate(f){
  if(!f || typeof f!=='object') return f;
  const k=(a)=>Array.isArray(a) ? a.map(_painterKeyNow) : a;
  const o={...f, style:_painterKeyNow(f.style), keys:k(f.keys)};
  if(f.fa && typeof f.fa==='object') o.fa={...f.fa, keys:k(f.fa.keys)};
  if(typeof f.ak==='string'){ const q=f.ak.split('|'); if(q.length>2){ q[1]=_painterKeyNow(q[1]); q[2]=q[2].split('+').map(_painterKeyNow).join('+'); } o.ak=q.join('|'); }
  return o;
}

// ─────────────────────────────────────────────────────────────────────────────
// §1.6  FAVORITES — IndexedDB (painting addresses, no limit)
// ─────────────────────────────────────────────────────────────────────────────
// A favorite is a painting's ADDRESS, not a picture: the song's notes (kept once
// per song in `pieces`, shared by every favorite of that song) and the knobs that
// choose the painting — painter(s), variants, palette, tone, seed. The Favorites
// viewer paints it from that address on the screen it is opened on, exactly as
// the live canvas would paint it there; no thumbnail, no canvas size stored.
// Shared by Lite and Advanced. Promise-based, never throws.
const FAV_DB = 'paintiano-favs';
let _favDbPromise = null;
function favOpen(){
  if(_favDbPromise) return _favDbPromise;
  _favDbPromise = new Promise((resolve, reject)=>{
    try{
      const req = indexedDB.open(FAV_DB, 1);
      req.onupgradeneeded = ()=>{
        const db = req.result;
        if(!db.objectStoreNames.contains('favs'))   db.createObjectStore('favs',   { keyPath:'id' });
        if(!db.objectStoreNames.contains('pieces')) db.createObjectStore('pieces', { keyPath:'pk' });
      };
      req.onsuccess = ()=> resolve(req.result);
      req.onerror   = ()=> reject(req.error);
    }catch(err){ reject(err); }
  });
  _favDbPromise.catch(()=>{ _favDbPromise = null; });   // a failed open may be retried later
  return _favDbPromise;
}
// favList() → every favorite, newest first. Light records: the notes stay in
// `pieces` until a favorite is opened.
async function favList(){
  try{
    const db = await favOpen();
    return await new Promise((resolve)=>{
      const req = db.transaction('favs','readonly').objectStore('favs').getAll();
      req.onsuccess = ()=> resolve((req.result || []).map(_favMigrate).sort((a,b)=> (b.at||0) - (a.at||0)));
      req.onerror   = ()=> resolve([]);
    });
  }catch(_){ return []; }
}
// favPiece(pk) → {pk, chords} behind a favorite, or null.
async function favPiece(pk){
  try{
    const db = await favOpen();
    return await new Promise((resolve)=>{
      const req = db.transaction('pieces','readonly').objectStore('pieces').get(pk);
      req.onsuccess = ()=> resolve(req.result || null);
      req.onerror   = ()=> resolve(null);
    });
  }catch(_){ return null; }
}
// favAdd(fav, chords, pc) → saves one favorite in one transaction. The notes are
// written only for a song not stored yet. A Mic take brings its recording too
// (pc = {au:{buf, mime}}) — it is kept nowhere else. A picture favorite (Image mode) brings
// its picture instead: pc = {buf: the original file's bytes, mime, name}, kept
// once per picture like a song. Returns the record, or null (private mode, quota).
async function favAdd(fav, chords, pc){
  try{
    const db = await favOpen();
    await new Promise((resolve, reject)=>{
      const tx = db.transaction(['favs','pieces'], 'readwrite');
      const ps = tx.objectStore('pieces');
      const g  = ps.get(fav.pk);
      g.onsuccess = ()=>{
        if(!g.result) ps.put((pc && pc.buf) ? { pk:fav.pk, buf:pc.buf, mime:pc.mime||'', name:pc.name||'' } : (pc && pc.img) ? { pk:fav.pk, img:pc.img, name:pc.name||'' } : ((pc && pc.au) ? { pk:fav.pk, chords, au:pc.au } : { pk:fav.pk, chords }));   // a Mic take keeps its own sound (au: {buf, mime}) beside its notes
        tx.objectStore('favs').put(fav);
      };
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> reject(tx.error);
      tx.onabort    = ()=> reject(tx.error);
    });
    return fav;
  }catch(_){ return null; }
}
// favRemove(id) → deletes one favorite; its song goes too once no favorite uses it.
async function favRemove(id){
  try{
    const db = await favOpen();
    await new Promise((resolve)=>{
      const tx = db.transaction(['favs','pieces'], 'readwrite');
      const fs = tx.objectStore('favs');
      const g  = fs.get(id);
      g.onsuccess = ()=>{
        const rec = g.result; if(!rec) return;
        fs.delete(id);
        const all = fs.getAll();
        all.onsuccess = ()=>{ if(!(all.result || []).some(r=> r.id!==id && r.pk===rec.pk)) tx.objectStore('pieces').delete(rec.pk); };
      };
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> resolve();
    });
    return true;
  }catch(_){ return false; }
}

// favClear() → removes every favorite and every song behind them, at once.
async function favClear(){
  try{
    const db = await favOpen();
    await new Promise((resolve)=>{
      const tx = db.transaction(['favs','pieces'], 'readwrite');
      tx.objectStore('favs').clear();
      tx.objectStore('pieces').clear();
      tx.oncomplete = ()=> resolve();
      tx.onerror    = ()=> resolve();
    });
    return true;
  }catch(_){ return false; }
}


function parseMidi(buf){
  const d=new Uint8Array(buf);let p=0;
  const u8=()=>d[p++];
  const u16=()=>{const v=(d[p]<<8)|d[p+1];p+=2;return v;};
  const u32=()=>{const v=(d[p]<<24)|(d[p+1]<<16)|(d[p+2]<<8)|d[p+3];p+=4;return v;};
  const vl=()=>{let v=0,b;do{b=u8();v=(v<<7)|(b&0x7f);}while(b&0x80);return v;};
  // Validate "MThd" header before parsing — otherwise a non-MIDI file produces
  // garbage track counts and divisions, then loops billions of times reading
  // junk bytes. Fail cleanly with a useful message instead.
  if(d.length<14||d[0]!==0x4d||d[1]!==0x54||d[2]!==0x68||d[3]!==0x64){
    throw new Error('Not a MIDI file (missing MThd header).');
  }
  p+=4;u32();u16();
  const nT=u16(); let div=u16();
  if(!div || (div&0x8000)) div=480;   // 0 → division by zero; SMPTE time division → treat as 480 ppq (timing stays sane)
  const temps=[{tick:0,uspb:500000}],raw=[],skipped=[],ped=[];
  for(let t=0;t<nT;t++){
    // Scan forward to next MTrk header
    while(p+4<d.length&&!(d[p]===0x4d&&d[p+1]===0x54&&d[p+2]===0x72&&d[p+3]===0x6b))p++;
    if(p+8>d.length)break;
    p+=4;
    const tLen=u32(),tEnd=Math.min(p+tLen,d.length);
    const trackStart=p;
    try{
      let tick=0,st=0,held={};
      while(p<tEnd){
        tick+=vl();
        let s=d[p];if(s>=0x80){st=s;p++;}
        const tp=st&0xf0;
        if(tp===0x90){const pitch=u8(),vel=u8();if(vel>0)held[pitch]=[tick,vel];else if(held[pitch]){raw.push([pitch,held[pitch][0],held[pitch][1],tick]);delete held[pitch];}}
        else if(tp===0x80){const pitch=u8();u8();if(held[pitch]){raw.push([pitch,held[pitch][0],held[pitch][1],tick]);delete held[pitch];}}
        else if(st===0xff){const mt=u8(),ml=vl();if(mt===0x51&&ml===3){const uspb=(u8()<<16)|(u8()<<8)|u8();temps.push({tick,uspb});}else if(mt===0x7f&&ml===5&&d[p]===0x50&&d[p+1]===0x46&&d[p+2]===0x74&&d[p+3]===0x6e){raw._tn=d[p+4]%12;p+=ml;}else p+=ml;}
        else if(st===0xf0||st===0xf7){p+=vl();}
        else if(tp===0xb0){const cc=u8(),cv=u8();if(cc===64)ped.push([tick,cv>=64]);}   // the sustain pedal (only the carols carry it, see toChords)
        else if(tp===0xe0||tp===0xa0){u8();u8();}
        else if(tp===0xc0||tp===0xd0){u8();}
      }
      // Flush any held notes at track end
      for(const pi in held)raw.push([parseInt(pi),held[pi][0],held[pi][1],tick]);   // notes still held at track end end at the last tick (tEnd is a BYTE offset)
    }catch(err){
      skipped.push(t+1); // 1-based track number for the user
    }
    p=tEnd; // always advance past the track regardless
  }
  raw.sort((a,b)=>a[1]-b[1]);
  temps.sort((a,b)=>a.tick-b.tick);
  if(ped.length){ ped.sort((a,b)=>a[0]-b[0]); raw.ped=ped; }
  return{raw,div,temps,skipped};
}
function t2ms(ticks,div,temps){let ms=0,prev=0,uspb=500000;for(const{tick:tc,uspb:u}of temps){if(tc>=ticks)break;ms+=(tc-prev)*uspb/div/1000;prev=tc;uspb=u;}return ms+(ticks-prev)*uspb/div/1000;}

// Shared normalizer: takes a flat array of {m, startMs, durMs, v}, groups
// simultaneous notes (within CWIN ms) into chord events, and computes durQ.
// Both toChords (MIDI ticks) and noteArr2events (beat/BPM) resolve their
// format first, then delegate here.
function groupToEvents(flat,quarterMs){
  if(!flat.length)return[];
  flat.sort((a,b)=>a.startMs-b.startMs);
  const out=[];let i=0;
  while(i<flat.length){
    const bt=flat[i].startMs,g=[];
    while(i<flat.length&&flat[i].startMs-bt<=CWIN){g.push(flat[i]);i++;}
    const maxDur=Math.max(...g.map(n=>n.durMs));
    out.push({n:g.map(({m,v,durMs,tl})=>(tl!=null ? {m,v,durMs,tl} : {m,v,durMs})),startMs:bt,durQ:snapDurQ(maxDur/(quarterMs||500))});
  }
  return out;
}

function toChords(raw,div,temps){
  if(!raw.length)return[];
  const uspb=temps[temps.length-1]?.uspb||500000,quarterMs=uspb/1000;
  const flat=raw.map(([m,st,v,et])=>({m,v,startMs:t2ms(st,div,temps),durMs:Math.max(80,t2ms(et,div,temps)-t2ms(st,div,temps))}));
  if(raw.ped) pfPedalTails(flat, raw.ped.map(([tk,dn])=>[t2ms(tk,div,temps),dn]));
  // a built-in piece may name its home note (Paintiano's own meta event FF 7F "PFtn" + pitch class): the painters' tonic is then that note,
  // not the most-heard one. We Wish You (12 Dec 2026, his pick): the carol fix of 6 Dec tipped the most-heard note from C to G — Haring's
  // ground turned from red to gold; C is its home and red is what he chose. Carried on the first chord (copies of it keep it)
  const out=groupToEvents(flat,quarterMs); if(raw._tn!=null && out.length) out[0]._tn=raw._tn;
  return out;
}
// THE SUSTAIN PEDAL (6 Dec 2026, the carols: "väčšina z nich je falošná"). The app lets every note ring 1.5–3 s after its
// written end (playNote's tail) — a pedal held down through the whole piece. Where the chords change every beat (a hymn, a
// rag, a march) the last chord was still ringing under the next one: D major under A7, A under E — heard as wrong notes.
// A file that carries the sustain pedal (controller 64) is played as a pianist plays it: a note let go while the pedal is
// down rings on until the pedal is lifted (80 ms into the next chord, never longer than the usual tail); let go while it is
// up, it stops at once (PF_PED_DRY). n.tl = that tail in ms. A file without the pedal (every other piece) is not touched.
const PF_PED_DRY = 150, PF_PED_OVER = 80;
function pfPedalTails(flat, ped){
  for(const n of flat){
    const end=n.startMs+n.durMs, own=Math.min(Math.max(n.durMs*0.4,1500),3000);
    let down=false, k=0; while(k<ped.length && ped[k][0]<=end){ down=ped[k][1]; k++; }
    if(!down){ n.tl=PF_PED_DRY; continue; }
    while(k<ped.length && ped[k][1]) k++;
    n.tl = k<ped.length ? Math.max(PF_PED_DRY, Math.min(own, ped[k][0]-end+PF_PED_OVER)) : own;
  }
}

const PAINT_SCALES = {
  off:  {label:'free',  root:0, scale:null},
  cmaj: {label:'C maj', root:0, scale:[0,2,4,5,7,9,11]},
  amin: {label:'A min', root:9, scale:[0,2,3,5,7,8,10]},
  gmaj: {label:'G maj', root:7, scale:[0,2,4,5,7,9,11]},
  emin: {label:'E min', root:4, scale:[0,2,3,5,7,8,10]},
  dmaj: {label:'D maj', root:2, scale:[0,2,4,5,7,9,11]},
  fmaj: {label:'F maj', root:5, scale:[0,2,4,5,7,9,11]},
  dmin: {label:'D min', root:2, scale:[0,2,3,5,7,8,10]},
};
const PAINT_SCALE_KEYS = ['off','cmaj','amin','gmaj','emin','dmaj','fmaj','dmin'];

// Cache of pitch-class arrays per scale key. There are only 8 possible scales
// (PAINT_SCALE_KEYS), each maps to a stable PC array. Pre-computing once at
// module load avoids 88+ per-render `.map()` allocations during keyboard render
// (paintSnapMidi → paintScalePCs runs per-key) and the 5-15Hz playback tick.
const _PAINT_SCALE_PC_CACHE = {};
function paintScalePCs(scaleKey){
  if(scaleKey in _PAINT_SCALE_PC_CACHE) return _PAINT_SCALE_PC_CACHE[scaleKey];
  const s = PAINT_SCALES[scaleKey];
  const pcs = (!s || !s.scale) ? null : s.scale.map(o => (o + s.root) % 12);
  _PAINT_SCALE_PC_CACHE[scaleKey] = pcs;
  return pcs;
}
function paintSnapMidi(midi, scaleKey){
  const pcs = paintScalePCs(scaleKey);
  if(!pcs) return midi;
  const oct = Math.floor(midi/12), pc = midi%12;
  let best=pcs[0], bestD=12;
  for(const sp of pcs){
    const d = Math.min(Math.abs(pc-sp), 12-Math.abs(pc-sp));
    if(d<bestD){bestD=d; best=sp;}
  }
  const cands = [oct*12+best, (oct-1)*12+best, (oct+1)*12+best];
  return cands.reduce((a,b)=>Math.abs(b-midi)<Math.abs(a-midi)?b:a);
}

function snapDurQ(q){const t=[0.25,0.5,0.75,1,1.5,2,3,4];let b=1,bd=Infinity;for(const x of t){const d=Math.abs(q-x);if(d<bd){bd=d;b=x;}}return b;}

// Decompress a .mxl (zipped MusicXML) ArrayBuffer to the inner XML text.
// Uses inline ZIP parsing + browser's built-in DecompressionStream — no library, ~50 LOC.
// Works on iOS Safari 16.4+, Chrome 80+, Firefox 113+.
async function mxlToXml(buf){
  const bytes=new Uint8Array(buf);
  const dv=new DataView(buf);
  // Find End-of-Central-Directory record (EOCD signature 0x06054b50), scanning from file end backwards
  let eocd=-1;
  for(let i=bytes.length-22;i>=0&&i>=bytes.length-65557;i--){
    if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}
  }
  if(eocd<0) throw new Error('Not a valid .mxl (no EOCD record)');
  const cdEntries=dv.getUint16(eocd+10,true);
  const cdOffset=dv.getUint32(eocd+16,true);
  // Walk the central directory
  const files=[];
  let p=cdOffset;
  for(let i=0;i<cdEntries;i++){
    if(dv.getUint32(p,true)!==0x02014b50) throw new Error('Corrupt .mxl central directory');
    const method=dv.getUint16(p+10,true);
    const compSize=dv.getUint32(p+20,true);
    const fnameLen=dv.getUint16(p+28,true);
    const extraLen=dv.getUint16(p+30,true);
    const commentLen=dv.getUint16(p+32,true);
    const lfh=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(bytes.slice(p+46,p+46+fnameLen));
    files.push({name,method,compSize,lfh});
    p+=46+fnameLen+extraLen+commentLen;
  }
  // Pick the main score file: prefer .musicxml or .xml not in META-INF.
  // If META-INF/container.xml exists we could parse it for the rootfile path, but the heuristic below works for all musescore.com / MuseScore Studio exports.
  const main=files.find(f=>!f.name.startsWith('META-INF')&&(f.name.endsWith('.musicxml')||f.name.endsWith('.xml')))
           ||files.find(f=>f.name.endsWith('.xml'));
  if(!main) throw new Error('No score file inside .mxl');
  // Local file header → actual data offset
  if(dv.getUint32(main.lfh,true)!==0x04034b50) throw new Error('Corrupt .mxl file header');
  const lfnLen=dv.getUint16(main.lfh+26,true);
  const lexLen=dv.getUint16(main.lfh+28,true);
  const dataAt=main.lfh+30+lfnLen+lexLen;
  const compressed=bytes.slice(dataAt,dataAt+main.compSize);
  let xmlBytes;
  if(main.method===0){
    // Stored, no compression
    xmlBytes=compressed;
  }else if(main.method===8){
    // Deflate (raw, no zlib header)
    if(typeof DecompressionStream==='undefined'){
      throw new Error('This browser is too old to read compressed .mxl. Update Safari/Chrome, or re-export as uncompressed .musicxml.');
    }
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    xmlBytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }else{
    throw new Error('Unsupported .mxl compression method: '+main.method);
  }
  return new TextDecoder('utf-8').decode(xmlBytes);
}

// MusicXML parser — converts MuseScore/Finale/Dorico XML exports into Paintiano events.
// Reads pitches, durations, voices, chords, multi-staff piano directly — no OMR guessing.
// Accepts uncompressed .musicxml / .xml only (compressed .mxl needs unzip and is not supported here).
function parseMusicXml(xmlText){
  const doc=new DOMParser().parseFromString(xmlText,'application/xml');
  const err=doc.querySelector('parsererror');
  if(err) throw new Error('Invalid MusicXML: '+(err.textContent||'').replace(/\s+/g,' ').slice(0,80));
  if(!doc.querySelector('score-partwise, score-timewise')) throw new Error('Not a MusicXML score (no <score-partwise> root). If you exported .mxl, re-export as uncompressed .musicxml.');
  const stepSemi={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const notes=[]; // [{startQ, durQ, midi, vel}]
  let lastNoteStartQ=0;
  // Dynamic markings live in <direction><direction-type><dynamics><X/></dynamics>
  // and propagate forward until the next dynamic. Legacy exports sometimes put
  // them inside <note><notations><dynamics> — we keep that as a per-note fallback.
  const DYN_MAP={ppp:30,pp:42,p:55,mp:70,mf:85,f:100,ff:115,fff:115,ffff:115,sf:110,sfz:115,sffz:115,fz:108,rfz:108,fp:80,pf:90,n:85};
  const clampVel=v=>Math.max(30,Math.min(115,v));
  const readDynamicsFrom=(parent)=>{
    if(!parent)return null;
    const d=parent.querySelector(':scope > dynamics');
    if(!d)return null;
    const child=d.children[0]?.tagName;
    if(child&&DYN_MAP[child.toLowerCase()]!=null) return DYN_MAP[child.toLowerCase()];
    return null;
  };
  for(const part of doc.querySelectorAll('score-partwise > part')){
    let divisions=4;
    let curTimeQ=0;
    let curVel=85; // neutral mf at the start of each part
    for(const measure of part.querySelectorAll(':scope > measure')){
      for(const elem of measure.children){
        const tag=elem.tagName;
        if(tag==='attributes'){
          const div=elem.querySelector(':scope > divisions');
          if(div) divisions=parseInt(div.textContent)||divisions;
        }else if(tag==='direction'){
          // Dynamic marking — update the running velocity for subsequent notes
          const dt=elem.querySelector(':scope > direction-type');
          const newVel=readDynamicsFrom(dt);
          if(newVel!=null) curVel=clampVel(newVel);
        }else if(tag==='sound'){
          // <sound dynamics="N"> is an explicit playback-velocity override (0–127 in MusicXML;
          // 100 = mf in the spec). MuseScore emits these alongside markings.
          const sdAttr=elem.getAttribute('dynamics');
          if(sdAttr){const n=parseFloat(sdAttr); if(isFinite(n)) curVel=clampVel(Math.round(n*0.85));}
        }else if(tag==='note'){
          if(elem.querySelector(':scope > grace')) continue; // skip grace notes
          const isChord=elem.querySelector(':scope > chord')!==null;
          const isRest=elem.querySelector(':scope > rest')!==null;
          const durEl=elem.querySelector(':scope > duration');
          const duration=durEl?parseFloat(durEl.textContent):0;
          const durQ=duration/divisions;
          if(isRest){
            if(!isChord) curTimeQ+=durQ;
            continue;
          }
          const pitchEl=elem.querySelector(':scope > pitch');
          if(!pitchEl){
            if(!isChord) curTimeQ+=durQ;
            continue;
          }
          const step=pitchEl.querySelector(':scope > step')?.textContent||'C';
          const octave=parseInt(pitchEl.querySelector(':scope > octave')?.textContent||'4');
          const alter=parseFloat(pitchEl.querySelector(':scope > alter')?.textContent||'0');
          const midi=Math.round((octave+1)*12+(stepSemi[step]||0)+alter);
          // Velocity: running dynamic (from <direction>), with a per-note
          // override if the legacy notations/dynamics path carries one.
          let vel=curVel;
          const localDyn=readDynamicsFrom(elem.querySelector(':scope > notations'));
          if(localDyn!=null) vel=clampVel(localDyn);
          // For chord notes: same startQ as the previous note in this voice/part; curTimeQ wasn't advanced
          const noteStartQ=isChord?lastNoteStartQ:curTimeQ;
          if(midi>=0&&midi<128) notes.push({startQ:noteStartQ,durQ,midi,vel});
          if(!isChord){
            lastNoteStartQ=curTimeQ;
            curTimeQ+=durQ;
          }
        }else if(tag==='backup'){
          const dur=parseFloat(elem.querySelector(':scope > duration')?.textContent||'0');
          curTimeQ=Math.max(0,curTimeQ-dur/divisions);
        }else if(tag==='forward'){
          const dur=parseFloat(elem.querySelector(':scope > duration')?.textContent||'0');
          curTimeQ+=dur/divisions;
        }
      }
    }
  }
  if(!notes.length) throw new Error('No playable notes found in MusicXML.');
  // Sort by start time, then pitch (for stable chord rendering low→high)
  notes.sort((a,b)=>a.startQ-b.startQ||a.midi-b.midi);
  // Group simultaneous notes into chord events
  const events=[];
  const EPS=0.005;
  for(const n of notes){
    const last=events[events.length-1];
    if(last&&Math.abs(last.startQ-n.startQ)<EPS){
      last.notes.push({m:n.midi,v:n.vel,durMs:Math.round(n.durQ*500)});
      last.maxDurQ=Math.max(last.maxDurQ,n.durQ);
    }else{
      events.push({startQ:n.startQ,maxDurQ:n.durQ,notes:[{m:n.midi,v:n.vel,durMs:Math.round(n.durQ*500)}]});
    }
  }
  // Deduplicate identical pitches within each chord (multi-voice unisons)
  for(const ev of events){
    const seen=new Set();
    ev.notes=ev.notes.filter(n=>seen.has(n.m)?false:(seen.add(n.m),true));
  }
  // Build Paintiano events. Fixed 100 BPM means 600 ms per quarter; durations scale from durQ.
  const QUARTER_MS=600;
  return events.map((c,idx)=>{
    const dms=Math.max(120,Math.round(c.maxDurQ*QUARTER_MS));
    return{
      n:c.notes.map(n=>({m:n.m,v:n.v,durMs:dms})),
      startMs:Math.round(c.startQ*QUARTER_MS),
      idx,
      durQ:snapDurQ(c.maxDurQ)
    };
  });
}
// ─── computeSongCharacter ────────────────────────────────────────────────────
// A piece's fingerprint, derived ONLY from its chords (velocities + MIDI pitch +
// note counts). Deterministic: same chords → same character, every time. It does
// NOT touch audio — it's pure render metadata, read by computeGrid (Mosaic block
// sizing) and, progressively, by the artist overlays so a Liszt nocturne and a
// Led Zeppelin riff stop looking alike.
//
// Returns:
//   energy   0..1  overall loudness (mean velocity)
//   dynRange 0..1  how much the dynamics swing (loud vs soft contrast)
//   register 0..1  mean pitch height (0 = bass-heavy, 1 = treble-heavy)
//   density  0..1  mean simultaneous notes per chord (sparse → thick)
//   weights  []    per-chord size multiplier (loud/bass → bigger, soft/high →
//                  smaller), MEAN-NORMALISED to ~1 so total canvas fill is
//                  preserved (the grid still fills exactly).
//
// MusicDNA extension (Jul 2026) — four additive dimensions for the overlay
// tuning pass; existing consumers are untouched (fields above are computed
// exactly as before). All 0..1, 0.5 = neutral midpoint unless noted:
//   tempo      0..1  chord onsets per second via the median onset interval
//                    (1200 ms = slow ballad → 0, 150 ms = rapid-fire → 1)
//   regularity 0..1  1 − coefficient of variation of the onset intervals
//                    (metronomic pulse → 1, rubato / chaos → 0)
//   tension    0..1  share of dissonant in-chord intervals (m2/M2/tritone/M7),
//                    doubled so real repertoire spans the range; 0 = consonant
//   contour    0..1  linear trend of the mean chord pitch over the piece
//                    (0 = falling line, 0.5 = flat, 1 = rising line)
// Memoised per chords array (identity + length): every overlay painter calls
// this on every repaint, and the answer only changes when the piece changes.
const _songCharCache = new WeakMap();
// THE FORM OF A PIECE IS KEY-FREE. _keyD: the key of a piece (Krumhansl–Schmuckler over its notes' pitch classes, weighted by
// length) — its tonic (a minor key's: its relative major's) in the octave nearest the piece's middle — as the distance of that
// note from middle C. Exact for any transposition (a semitone or an octave: the same distance moves along), so the form never
// jumps. How high a piece sounds stays real: in the colours' lightness and in the register the DNA, the character and the
// ✦ Signature read (a piece a few semitones away: the same seed, the same shapes, a register a hair apart). The painters, the Music DNA,
// the ✦ Signature, the song's character and the painting's seed read the piece moved by it into C (_keyNorm); its colours
// put the key back (_gcMake ks). So one piece in any key is one form, and the key colours it. A live take (Compose, Mic:
// recorded) and a picture's scan (band) stay as they are (0): the first is painted while it grows, the second is the picture's.
// The sound, the keyboard, the notes and the files always keep the real notes.
const _KS_MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
const _KS_MIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const _keyDCache = new WeakMap();
function _keyD(chords){
  if(!Array.isArray(chords) || !chords.length) return 0;
  const hit=_keyDCache.get(chords); if(hit!==undefined) return hit;
  let d=0;
  try{
    const c0=chords[0];
    if(!(c0 && (c0.recorded || c0.band!=null))){
      const h=[0,0,0,0,0,0,0,0,0,0,0,0]; let tot=0;
      for(const c of chords){ if(!c || !Array.isArray(c.n)) continue;
        for(const n of c.n){ const m=(n && n.m!==undefined) ? n.m : n; if(typeof m!=='number' || !isFinite(m)) continue;
          const w=Math.max(60, Math.min(4000, (n && n.durMs) || 250)); h[((Math.round(m)%12)+12)%12]+=w; tot+=w; } }
      if(tot>0){
        let mu=0, mw=0;   // the piece's middle (length-weighted)
        for(const c of chords){ if(!c || !Array.isArray(c.n)) continue; for(const n of c.n){ const m=(n && n.m!==undefined) ? n.m : n; if(typeof m!=='number' || !isFinite(m)) continue; const w=Math.max(60, Math.min(4000, (n && n.durMs) || 250)); mu+=m*w; mw+=w; } }
        mu = mw>0 ? mu/mw : 60;
        const mx=tot/12;
        const corr=(P, k)=>{ let my=0; for(let i=0;i<12;i++) my+=P[i]; my/=12; let num=0, dx=0, dy=0;
          for(let i=0;i<12;i++){ const x=h[(i+k)%12]-mx, y=P[i]-my; num+=x*y; dx+=x*x; dy+=y*y; } return (dx>0 && dy>0) ? num/Math.sqrt(dx*dy) : -2; };
        let best=-3, tonic=0;
        for(let k=0;k<12;k++){ const a=corr(_KS_MAJ,k); if(a>best+1e-9){ best=a; tonic=k; } const b=corr(_KS_MIN,k); if(b>best+1e-9){ best=b; tonic=(k+3)%12; } }
        d = (tonic + 12*Math.round((mu - tonic)/12)) - 60;   // its tonic nearest its middle → middle C
      }
    }
  }catch(_){ d=0; }
  _keyDCache.set(chords, d); return d;
}
function _keyNorm(chords, d){
  if(!d || !Array.isArray(chords)) return chords;
  const out=chords.map(c=> (c && Array.isArray(c.n)) ? {...c, n:c.n.map(n=> (n && typeof n.m==='number') ? {...n, m:n.m-d} : n)} : c);
  for(const k of Object.keys(chords)) if(!/^\d+$/.test(k)) out[k]=chords[k];   // the take's own marks (_livePad, _exactTone…)
  _keyDCache.set(out, 0);   // already in C
  return out;
}
function _keyNormOf(chords){ return _keyNorm(chords, _keyD(chords)); }
function computeSongCharacter(chords){
  const _kdR=_keyD(chords);   // key-free (see _keyD) — but how high it sounds (register) is the real height
  chords=_keyNorm(chords, _kdR);
  // A LIVE take (Compose / Mic) is painted against a padded, still-growing array
  // (see the draw effect's _livePad): its character is held neutral so every new
  // note ADDS to the painting instead of re-shaping what is already there.
  if(chords && chords._livePad){ return { energy:0.5, dynRange:0.3, register:0.5, density:0.3, weights:new Array(chords.length).fill(1), tempo:0.5, regularity:0.5, tension:0, contour:0.5 }; }
  if(Array.isArray(chords) && chords.length){
    const hit=_songCharCache.get(chords);
    if(hit && hit.n===chords.length) return hit.v;
    const v=_computeSongCharacter(chords, _kdR);
    _songCharCache.set(chords,{n:chords.length,v});
    return v;
  }
  return _computeSongCharacter(chords, _kdR);
}
// kdR: the piece's real height (see computeSongCharacter). Passed in — a bare _kdR here would be 02-draw's Kandinsky dice
// (a function), and the register would come out NaN: every painter that places by it drew nothing.
function _computeSongCharacter(chords, kdR=0){
  const empty = { energy:0.5, dynRange:0.3, register:0.5, density:0.3, weights:null, tempo:0.5, regularity:0.5, tension:0, contour:0.5 };
  if(!Array.isArray(chords) || chords.length===0) return empty;
  let vSum=0, vN=0, vMin=127, vMax=0, mSum=0, mN=0, nSum=0, nN=0;
  let disPairs=0, totPairs=0;
  const perChordV=[], perChordM=[], onsets=[];
  for(const c of chords){
    if(c && typeof c.startMs==='number') onsets.push(c.startMs);
    if(!c || !c.n || !c.n.length){ perChordV.push(null); perChordM.push(null); continue; }
    // in-chord dissonance pairs — minor/major second, tritone, major seventh
    for(let i=0;i<c.n.length;i++)for(let j=i+1;j<c.n.length;j++){
      const a=(typeof c.n[i].m==='number')?c.n[i].m:60, b=(typeof c.n[j].m==='number')?c.n[j].m:60;
      const d=Math.abs(a-b)%12; totPairs++; if(d===1||d===2||d===6||d===11) disPairs++;
    }
    let cv=0, cvN=0, cm=0, cmN=0;
    for(const n of c.n){
      const v=(typeof n.v==='number')?n.v:80;
      const m=(typeof n.m==='number')?n.m:60;
      vSum+=v; vN++; cv+=v; cvN++;
      if(v<vMin) vMin=v; if(v>vMax) vMax=v;
      mSum+=m; mN++; cm+=m; cmN++;
    }
    nSum+=c.n.length; nN++;
    perChordV.push(cvN?cv/cvN:null);
    perChordM.push(cmN?cm/cmN:null);
  }
  const meanV = vN?vSum/vN:80;
  const meanM = mN?mSum/mN:60;
  const meanN = nN?nSum/nN:1;
  const energy   = Math.max(0, Math.min(1, meanV/127));
  const dynRange = Math.max(0, Math.min(1, (vMax-vMin)/127));
  // MIDI 36 (C2) .. 84 (C6) spans most musical registers; normalise into it.
  const register = Math.max(0, Math.min(1, (meanM+(+kdR||0)-36)/48));
  const thick    = Math.max(0, Math.min(1, (meanN-1)/5)); // notes per chord: 1 note → 0, 6+ → 1
  // DENSITY = how much music sounds per second (log: 1.8 notes/s → 0, 15/s → 1), plus a little of the chord's thickness.
  // Notes per chord alone read Chopin's torrent of single notes (12/s) as sparser than Satie's slow chords (2/s).
  let density = thick;
  if(onsets.length>5){ let o0=Infinity,o1=-Infinity; for(const o of onsets){ if(o<o0)o0=o; if(o>o1)o1=o; } const span=(o1-o0)/1000;
    if(span>=3){ const nps=nSum/span; const rate=Math.max(0, Math.min(1, Math.log(nps/1.8)/Math.log(15/1.8))); density=Math.min(1, 0.85*rate+0.15*thick); } }
  // Per-chord size weight: louder than the mean → bigger; lower (bass) than the
  // mean → bigger; softer/higher → smaller. Kept gentle (±~55%) so phrasing
  // shows without shredding the grid, then mean-normalised to 1.
  const weights = new Array(chords.length).fill(1);
  let wSum=0, wN=0;
  for(let i=0;i<chords.length;i++){
    const v=perChordV[i], m=perChordM[i];
    if(v==null || m==null){ weights[i]=1; wSum+=1; wN++; continue; }
    const vRel=(v-meanV)/127;            // -1..1-ish
    const mRel=(meanM-m)/48;             // bass below mean → positive
    let w = 1 + 0.55*vRel + 0.35*mRel;   // loud & low → larger
    w = Math.max(0.45, Math.min(1.8, w));
    weights[i]=w; wSum+=w; wN++;
  }
  const wMean = wN?wSum/wN:1;
  if(wMean>0){ for(let i=0;i<weights.length;i++) weights[i]/=wMean; } // normalise → mean 1
  // ── MusicDNA extension — tempo / regularity / tension / contour ──
  let tempo=0.5, regularity=0.5;
  if(onsets.length>2){
    const so=[...onsets].sort((a,b)=>a-b); const iv=[];
    for(let i=1;i<so.length;i++){ const d=so[i]-so[i-1]; if(d>1) iv.push(d); }
    if(iv.length){
      const s2=[...iv].sort((a,b)=>a-b); const med=s2[s2.length>>1];
      tempo=Math.max(0, Math.min(1, (1200-med)/1050));
      if(iv.length>2){
        const mi=iv.reduce((s,x)=>s+x,0)/iv.length;
        const sd=Math.sqrt(iv.reduce((s,x)=>s+(x-mi)*(x-mi),0)/iv.length);
        regularity=Math.max(0, Math.min(1, 1-sd/Math.max(1,mi)));
      }
    }
  }
  const tension = totPairs ? Math.max(0, Math.min(1, disPairs/totPairs*2)) : 0;
  let contour=0.5;
  { // linear trend of the (already collected) per-chord mean pitches
    const ys=[]; for(const y of perChordM){ if(y!=null) ys.push(y); }
    if(ys.length>3){
      const mx=(ys.length-1)/2; let my=0; for(const y of ys) my+=y; my/=ys.length;
      let num=0,den=0; for(let i=0;i<ys.length;i++){ num+=(i-mx)*(ys[i]-my); den+=(i-mx)*(i-mx); }
      contour=Math.max(0, Math.min(1, 0.5+(den?num/den:0)*0.5));
    }
  }
  return { energy, dynRange, register, density, weights, tempo, regularity, tension, contour };
}
// The canvas: one portrait golden-ratio frame (1 : φ) for every piece — the ratio the whole concept stands on (Nov 2026; it was 3:4 before,
// and landscape φ for short pieces before that). Print and story exports keep their own frames.
// Music decides once by its chord count (as the Mic: 41); a take (Compose, Mic) grows — it starts landscape and flips ONCE to portrait
// when its plan first doubles (Mic 48→96 at its 41st chord, Compose 96→192 at its 82nd), never back.
// TWO FORMATS (27 Dec 2026, his word): upright (1 : φ, as ever) and wide (φ : 1), chosen in Settings › Format, never by how the device is held. A painter
// composes afresh for each. PF_FMT.set = the setting, .as = the format of the painting in hand when it has its own (a ♥, a link), .pend = a link's, waiting for its piece.
const PF_FMT = { set:(()=>{ try{ return localStorage.getItem('paintiano_format')==='wide'; }catch(_){ return false; } })(), as:null, pend:null, on:null };
function pfWide(){ return PF_FMT.as!=null ? PF_FMT.as : PF_FMT.set; }
function _pfFmtTell(){ try{ PF_FMT.on && PF_FMT.on(pfWide()); }catch(_){} }
function _pfFmtSet(w){ PF_FMT.set=!!w; PF_FMT.as=null; try{ localStorage.setItem('paintiano_format', w ? 'wide' : 'tall'); }catch(_){} _pfFmtTell(); }   // Settings: from now on, and the painting in hand too
function _pfFmtAs(w){ PF_FMT.as=(w==null || !!w===PF_FMT.set) ? null : !!w; _pfFmtTell(); }        // the painting in hand has this format (null: the setting's)
function _pfFmtNew(){ const w=PF_FMT.pend; PF_FMT.pend=null; _pfFmtAs(w); }                       // a new piece: the setting's format — or the one its link says
function _pfFmtIn(w, fn){ const k=PF_FMT.as; if(w!=null) PF_FMT.as=!!w; try{ return fn(); } finally { PF_FMT.as=k; } }   // lay something out in a given format
// A painting on a screen (or a sheet) of another shape: covering it from the middle — but a WIDE painting on an upright one stays whole, in the middle, over its own blurred colours
function _pfCover(x, src, W, H, sw, sh){ sw=sw||src.width; sh=sh||src.height; if(!sw || !sh) return;
  const cv=(g,w,h)=>{ const k=Math.max(w/sw, h/sh); g.drawImage(src, (w-sw*k)/2, (h-sh*k)/2, sw*k, sh*k); };
  if(!(sw>sh*1.2 && W/H<1.35)){ cv(x,W,H); return; }
  const B=_pfCover.b||(_pfCover.b=[document.createElement('canvas'),document.createElement('canvas')]), a=B[0], b=B[1], h1=Math.max(6,Math.round(9*H/W)); if(a.width!==9||a.height!==h1){ a.width=9; a.height=h1; } if(b.width!==54||b.height!==h1*6){ b.width=54; b.height=h1*6; }   // small and stretched in two steps: a soft blur in every browser
  const ga=a.getContext('2d'), gb=b.getContext('2d'); ga.imageSmoothingEnabled=gb.imageSmoothingEnabled=true; try{ ga.imageSmoothingQuality=gb.imageSmoothingQuality='high'; }catch(_){}
  ga.fillStyle='#07060c'; ga.fillRect(0,0,9,h1); cv(ga,9,h1); gb.drawImage(a,0,0,54,h1*6);
  x.save(); x.globalAlpha=1; x.imageSmoothingEnabled=true; try{ x.imageSmoothingQuality='high'; }catch(_){} x.drawImage(b,-W*.06,-H*.06,W*1.12,H*1.12); x.fillStyle='rgba(6,6,12,.5)'; x.fillRect(0,0,W,H);
  const h=W*sh/sw; x.drawImage(src, 0, Math.round((H-h)*0.47), W, h); x.restore(); }
// ONE frame everywhere (Nov 2026): the Studio, Battle (its picture and stages), the QR poster's art, the song a scanned poster
// opens and every print and vector — a painting never changes shape between Paintiano, Battle and the wall (prints were 3:4 before).
function pfPort(evs){ return pfWide() ? 1/PHI : PHI; }   // the frame's height / width
const PF_LONG_SONG = 41;   // ONE rule for Music and the Mic: up to 40 chords landscape φ, from the 41st portrait φ (Compose: twice — from its 82nd)
// the Mic's take starts on a plan of 48, Compose's on 96 (twice as long on the landscape frame); each flips at the first doubling
function _pfTakeBase(arr){ return (arr && arr[0] && arr[0].mic) ? 48 : 96; }
function _pfTakePortrait(n, arr){ return n > _pfTakeBase(arr)*0.85; }
// a portrait frame on a wide (desktop) screen is held to the screen's height
function _pfFrameW(portrait, w, ratio){
  if(!portrait || typeof window==='undefined' || !(window.innerWidth>=769)) return w;
  const vh=window.innerHeight||900; return Math.max(300, Math.min(w, Math.floor((vh-260)/(ratio || pfPort()))));
}
function computeGrid(arg, opts){
  const evs=Array.isArray(arg)?arg:new Array(arg).fill(null).map(()=>({durQ:1}));
  const liveMode = !!(opts && opts.liveMode);
  // a loaded piece (Music, a mood, a sample, a song opened from the Mic) paints on a FIXED frame too — Lite keeps its growing canvas
  const _fixedLoaded = !liveMode && !(opts && (opts.portraitGrow || opts.liteWide)) && !(typeof window!=='undefined' && window.__pfBasic);
  // STAGE 2: a loaded piece on a wide desktop screen uses a FIXED landscape
  // golden-ratio frame (see the loaded-mode branch below). `fixedFrame` marks
  // any mode that keeps a declared CH and stretches the last row to fill it —
  // i.e. live-mode OR desktop-landscape. Mobile loaded-mode stays grow-canvas.
  // Desktop loaded-mode now uses the SAME grow-canvas engine as mobile (square
  // blocks, BH=BW*PHI), NOT a fixed frame — so it must NOT be treated as a fixed
  // frame. Only live-mode (compose/sing/listen) keeps the fixed picture frame.
  // (Previously desktop forced a fixed landscape/portrait frame whose row-stretch
  // logic deformed circles into ellipses and made the paint lag the leading note.)
  const desktopLandscape = false;
  const fixedFrame = liveMode || desktopLandscape;
  // Song-character block weighting (Mosaic differentiation): scale each event's
  // durQ by its character weight (loud/bass cells grow, soft/high shrink) so two
  // different pieces lay out differently. Weights are mean-normalised to 1, so
  // the weighted total ≈ the unweighted total and the canvas still fills exactly.
  // Only the live arrays (real chord objects) carry notes; the numeric-arg path
  // (placeholder durQ:1 events) has no character, so weights stay absent there.
  const _char = Array.isArray(arg) ? computeSongCharacter(arg) : null;
  const _wts = (_char && _char.weights && _char.weights.length===evs.length) ? _char.weights : null;
  const _effDurQ0 = (i)=>{
    const base = (evs[i] && evs[i].durQ!=null) ? evs[i].durQ : 1;
    return _wts ? base * _wts[i] : base;
  };
  // a take's quick taps carry tiny durQ — on its fixed frame they would all crowd one row of thin stripes;
  // lay the take out by its chord COUNT (durQ keeps the proportions between its notes)
  const _tq0=evs.reduce((s,e,i)=>s+_effDurQ0(i),0);
  const _qNorm=(liveMode && !(opts && opts.portraitGrow) && _tq0>0 && _tq0<evs.length) ? evs.length/_tq0 : 1;
  const _effDurQ = (i)=> _effDurQ0(i)*_qNorm;
  const totalQ=_tq0*_qNorm;
  // Live mic commits chords with very small durQ, so totalQ stays ~1–2 even
  // after many chords → N=2, rows=1 → a wide 1-row landscape strip. For
  // portraitGrow we size the column/row grid by the CHORD COUNT instead, which
  // grows 1,2,3… so rows climb and the canvas becomes a tall portrait. (totalQ
  // still drives per-cell widths below; only N/rows use the count.)
  const _layoutQ = (opts && opts.portraitGrow) ? Math.max(evs.length, totalQ) : totalQ;
  // the frame's shape: a take by its chord count (it flips once, at 41), a loaded piece by how many blocks it paints
  const _PR = pfPort(liveMode ? null : (Array.isArray(arg) ? arg : null));   // the portrait frame (φ)
  const _port = (liveMode && opts && opts.livePortrait===false) ? false : true;   // ONE frame everywhere: portrait φ (Music, Compose, Mic, a song from the Mic) — a phone is held upright; no flip while a take grows
  // Smart N (column count) picker — minimizes wasted space in the last row.
  // Same as before; this just chooses a column count, not the canvas shape.
  const _portrait = !!(opts && opts.portraitGrow);
  const N0 = _portrait
    ? Math.max(2, Math.ceil(Math.sqrt(_layoutQ)/1.15))
    : Math.max(2,Math.ceil(Math.sqrt(_layoutQ)));
  let bestN=N0, bestScore=-1;
  for(let dn=-1; dn<=2; dn++){
    const n=Math.max(2, N0+dn);
    const r=Math.max(1,Math.ceil(_layoutQ/n));
    const fillRatio=_layoutQ/(n*r);
    const score=fillRatio*100 - r*0.5;
    if(score>bestScore){bestScore=score; bestN=n;}
  }
  // A fixed frame (landscape φ or portrait φ): columns × rows chosen so the blocks keep a Music block's shape (about φ tall),
  // not the widest-row pick — a short take would otherwise be one row of thin stripes.
  if(liveMode || _fixedLoaded){
    let bN=1, bS=-1e9;
    const fA=_port ? _PR : 1/PHI;   // the frame's height / width
    const nMax=Math.max(2, Math.ceil(Math.sqrt(_layoutQ)*1.6)+4);
    for(let n=1;n<=nMax;n++){
      const r=Math.max(1,Math.ceil(_layoutQ/n));
      const fill=_layoutQ/(n*r);
      const asp=fA*n/r;   // a block's height / width in the frame
      const sc=fill*100 - Math.abs(Math.log(asp/PHI))*40;
      if(sc>bS){ bS=sc; bN=n; }
    }
    bestN=bN;
  }
  const N=bestN;
  const rows=Math.max(1,Math.ceil(_layoutQ/N));
  // Uniform global scale so the totals fill exactly N*rows width-units.
  // Every block keeps the SAME unit width across the canvas (no per-row stretching).
  const scale=(N*rows)/_layoutQ;
  let BW, BH, CW, CH;
  if(liveMode || _fixedLoaded){
    // FIXED CANVAS FRAME — compose / sing / listen AND loaded pieces. Width AND height stay constant as
    // chords are added; the blocks get smaller. Landscape φ for a short piece, portrait φ for a long one
    // (a take flips once, at its 41st chord). The frame is taken from the target width, not N×BW, so it
    // never shifts by a pixel. On a desktop the loaded piece sits in the centre lane.
    const vp=(typeof window!=='undefined'&&window.innerWidth)?window.innerWidth:540;
    let targetCW=Math.min(820,Math.max(360,vp-32));
    if(!liveMode && vp>=769){ const paneW=Math.max(320, vp - 2*180 - 2*24 - 56 - 12); targetCW=Math.min(900, paneW); }
    targetCW=_pfFrameW(_port, targetCW, _PR);
    BW=Math.max(2,targetCW/N);
    CW=Math.round(targetCW);
    CH=_port ? Math.round(targetCW*_PR) : Math.max(140,Math.round(targetCW/PHI));
    BH=Math.max(4,Math.floor(CH/rows));
  } else if(typeof window!=='undefined' && window.innerWidth>=769 && !(opts&&opts.portraitGrow)){
    // LOADED-MODE DESKTOP (PC ≥769px) — uses the SAME grow-canvas engine as
    // mobile (square-ish blocks: BH = BW*PHI, CW = N*BW, CH = rows*BH). This is
    // what makes circles render as circles and the paint keep pace with the
    // leading note. The ONLY difference from mobile is the target width: instead
    // of the full viewport, we cap it to the centre column of the three-column
    // grid (tools left ~180px, artists right ~180px, gaps + page padding). The
    // result is the identical painting, just sized to the middle lane.
    // (portraitGrow bypasses this branch — see the mobile grow branch below —
    //  so Lite live mic paints a tall portrait canvas on desktop too, instead of
    //  a wide 900px frame that goes landscape when rows are few.)
    const vpW=(typeof window!=='undefined'&&window.innerWidth)?window.innerWidth:960;
    const SIDE_W=180, GAPS=2*24, PAGE_PAD=56, SLACK=12;
    const paneW=Math.max(320, vpW - 2*SIDE_W - GAPS - PAGE_PAD - SLACK);
    const targetCWL=Math.min(900, paneW);
    BW=Math.max(2,Math.floor(targetCWL/N));
    BH=Math.round(BW*PHI);
    CW=N*BW;
    CH=rows*BH;
  } else {
    // LOADED-MODE GROW CANVAS — MIDI / audio / score / image / mood (MOBILE).
    // Block height = BW * PHI (golden ratio per block), canvas height grows
    // with row count. This is the original behavior pre-treemap experiment;
    // imported content should display naturally per-chord without being
    // squished to fit a fixed frame.
    // Width is bounded to the viewport so the canvas never exceeds the screen,
    // no matter how many columns N a piece has (e.g. a long AI-composed mood).
    // Height still grows with row count (the "grow canvas" behaviour).
    const vpL=(typeof window!=='undefined'&&window.innerWidth)?window.innerWidth:540;
    // portraitGrow (Lite live mic on desktop) caps the width to a portrait lane
    // so the canvas stays tall — a wide viewport would otherwise make it landscape.
    const _capW=(opts&&opts.portraitGrow)?560:820;
    const _liteWide = !!(opts&&opts.liteWide);
    // Lite-only: stretch the canvas closer to the screen edges (smaller side
    // margin) for a bolder, fuller painting. To keep the SAME height while
    // widening, BH is derived from the ORIGINAL (-32 margin) block width, so
    // only the width grows — cells get a touch wider (slight, intentional φ
    // break). Advanced / pure pipelines never pass liteWide, so they are
    // completely untouched.
    const targetCWL=Math.min(_liteWide?900:_capW,Math.max(320,vpL-(_liteWide?12:32)));
    BW=Math.max(2,targetCWL/N);
    const _bwForHeight = _liteWide ? Math.max(2,(Math.min(_capW,Math.max(320,vpL-32)))/N) : BW;
    BH=Math.round(_bwForHeight*PHI);
    CW=Math.round(targetCWL);
    CH=rows*BH;
  }
  const cells=[];
  let curX=0,curY=0;
  for(let i=0;i<evs.length;i++){
    const dq=_effDurQ(i)*scale;
    let remaining=dq*BW;
    const segments=[];
    while(remaining>0.5){
      const availableInRow=CW-curX;
      const segW=Math.min(remaining,availableInRow);
      segments.push({x:Math.round(curX),y:curY,w:Math.max(2,Math.round(segW)),h:BH});
      curX+=segW;
      remaining-=segW;
      if(curX>=CW-0.5){curX=0;curY+=BH;}
    }
    if(!segments.length){
      segments.push({x:Math.round(curX),y:curY,w:Math.max(2,Math.round(BW)),h:BH});
    }
    const f=segments[0];
    cells.push({idx:i,x:f.x,y:f.y,w:f.w,h:f.h,segments});
  }
  // Ensure the very last segment reaches the right edge (clean bottom-right corner
  // after rounding). Applies to both modes.
  if(cells.length>0){
    const finalSegs=cells[cells.length-1].segments;
    const finalLast=finalSegs[finalSegs.length-1];
    if(finalLast.x+finalLast.w<CW){finalLast.w=CW-finalLast.x;}
    // Fixed-frame modes (live-mode OR desktop-landscape): stretch the last row
    // vertically to reach the bottom edge. Integer flooring of BH=CH/rows can
    // leave 1-Nrows pixels short; stretch every segment in the last row to cover
    // that gap. In mobile grow-mode the canvas height matches content exactly so
    // no stretch is needed.
    if(fixedFrame){
      const lastY=finalLast.y;
      if(lastY+finalLast.h<CH){
        const extraH=CH-(lastY+finalLast.h);
        for(const c of cells){
          for(const s of c.segments){
            if(s.y===lastY) s.h+=extraH;
          }
        }
      }
    }
  }
  // Mobile grow-mode: recompute CH from actual cell positions in case rounding
  // created a tiny mismatch. Fixed-frame modes (live / desktop-landscape) keep
  // the declared CH.
  if(!fixedFrame && cells.length>0){
    const lastSeg=cells[cells.length-1].segments[cells[cells.length-1].segments.length-1];
    CH=lastSeg.y+BH;
  }
  return{N,BW,BH,CW,CH,cells,rows,totalQ};
}
// ─────────────────────────────────────────────────────────────────────────────
