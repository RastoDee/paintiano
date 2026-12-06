# Appka — handover (6 Dec 2026)

## 1. What this chat owns

The app itself: first screen, For You, Studio, ✦ Signature, Solo / Fusion (painters) and Solo / Jam (composers), the picture
flow, share and video, the Christmas season, the Guide and Concept texts. Not the painters' drawing code (`02-draw.jsx` —
Maliari), not the store shells (Obchody), not Battle's own repo.

## 2. State today

- App code: dev = main = `2156ef6`, live on paintiano.app (later commits on dev are tests and documentation). `ios` and `android` are level with it. TestFlight: Paintiano and Paintiano
  Beta were uploaded from that state (version 1.4.5).
- Waiting for his eyes on the iPhone (headless Chrome cannot tell): the Greeting video's end card ("Krásne sviatky") on
  iOS; his own photo opening on its ✦; the three-way switch; the swipes on a ✦ in Free; how O Tannenbaum sounds.

## 3. How it works

**✦ Signature of a piece (music).** `songSigRef` = the piece's own look `{keys:[painters], ph, mode}`. `_applySig()` puts it
on; `sigActive` / `sigActiveRef` say it is on. `sigPrevRef` = the look before the ✦ (what ✦ off returns to), `sigOwnRef` =
his own look carried across pieces. A **latch effect** lets the ✦ go as soon as painter, stage, variant or palette differ.
`_sigOff(held)` goes back to `sigPrevRef`. Painters: `style` (the first one), `painterStage` (the guests), `jamOn` (Fusion
on), `jamAll` + `jamPins` + `jamFixed` (the draw, the gold pins, the 📌 lock), `fuRoll` (a fusion's rolled variants).

**✦ Signature of a picture.** The mirror: `imgSigRef`, `_applyImgSig()`, `imgSigActive`, `imgSigPrevRef`, `imgOwnRef`,
`_imgSigOff()`, `_imgSigRelease()` (unseats composers who are locked or not in his Setup). Composers: `imgComposer`,
`composerStage`, `crOn` (Jam session), `crPins`, `crFixed`, `composerDice` (true = white, drawn).

**Free has no Ensemble.** `ensembleActive` is false, so `jamOn` / `crOn` never turn on. A ✦ with several painters still
paints as a fusion: the stage is up with no Fusion behind it. That state is the source of most Signature bugs — check
every change in Free.

**Swipes in the Studio.** `_stNext` (↑), `_stPrev` (↓, through `stLookHistRef`), `_stVariant` → `_variantNext` /
`_variantBack` (← →, through `varHistRef`; pictures: `_jamVarStep`). `_stLookNow()` / `_stLookApply()` save and restore a
whole look; `_stHoldOk()` decides which earlier looks ↓ may return to.

**Season.** `play.html` sets `window.__pfXm = {on, c}` in its head script (on from 1 to 26 December; `c` = which of the six
carols, counted in `localStorage.pf_xm_n`). The carols are built-in pieces 11–16. The Greeting ("Pozdrav") video is in
`05-main.jsx` (`PF_XMAS_TAIL`, `PF_HI_*`, `_vidStart`, `_vidStop`, `_pfWkRec` for the iOS recorder).

## 4. Decisions (his rules, newest last)

- A ✦ exists only for finished works (pieces, samples, pictures) — not for AI moods, Compose or the microphone.
- The term is "Signatúra" everywhere.
- A carol tapped on the silent first screen opens For You on its ✦; the change is a brush sweep, never a flicker.
- In the season the silent first screen plays carol after carol, also on a device's very first launch. The tiles say
  "for the Christmas season", no date.
- The Greeting video runs about 25 seconds; the card comes after the last chord is struck.
- **A picked piece or picture always opens on its ✦.** ✦ off brings back what he had before (his gold painter or fusion;
  his composer or Jam). A picture never drops to Scan by itself.
- **Solo is one painter.** A fusion stands only when Fusion is on or a ✦ put it up; a painter picked in Solo plays alone.
- **✦ Signature | Solo | Fusion is a three-way switch.** With ✦ on: Solo = ✦ off and one painter (his own solo look if one
  waits, else the ✦'s first painter he owns); Fusion = his own fusion, else the ✦'s painters as his (Free: the paywall).
- **Swipes on a ✦ (6 Dec 2026), one rule for music and pictures, Free and Pro:** ↑ = the same painters / composers in new
  colours, ← → = their variants, ↓ = back to the ✦. Free: the cast stays up, the switch shows Fusion 🔒 lit. Pro: the cast
  is pinned 📌; a tap on Fusion / Jam lets it go and ↑ then draws a new one. A gold (chosen) palette is not changed by ↑.
- For You → Studio: what he takes is gold (a fusion arrives pinned 📌); a single painter taken by Free arrives white.

## 5. How to test

- Build, `npx vite preview --port 4173`, drive it with Playwright as a phone (390×844, touch). Seed `localStorage` before
  load: `paintiano_license_v1` for Pro, nothing for Free; `paintiano_step=3` skips the first steps; `pf_xm_n` fixes the carol.
- A second throwaway build with test hooks (`window.__T` exposing state and the swipe handlers) answers "what state is it
  in" far faster than reading the title. The hook and helper scripts are on his PC in `_work\app-tools\` (not yet in the repo).
- Always run: Free and Pro × a piece taken from For You, a piece picked in the Studio, a picture picked in the Studio.
- Selectors: `.pf-st-tt` title (tap = into the Studio / opens the tray), `.pf-chg-tab` tray tabs (Music, Image, Look or
  Composer), `.pf-chg-row`, `.pf-pk-xm` Christmas tile, `.pf-pk-cov` covers, `.pf-artist` painter / composer cards (`-on` =
  chosen), `.pf-tray-tg button` the switch (`.pf-sig` = ✦, `.cur` = lit, `.lk` = locked), `.pf-tab` palettes, `.pf-st-act`
  ♥ and share, `.pf-shr-b[data-k]` share rows, `.pf-lh` first-screen words.
- Traps: the first screen goes quiet after about 12 s (the first tap only wakes it); the tray does not close on a tap on
  the painting — swipe on the painting above it instead; four or more browsers at once give false audio errors; a preview
  server started in the background dies between replies.

## 6. Open

- His iPhone checks listed in "State today".
- After 26 December the season must switch itself off — look at the first screen and the tiles on the 27th.
- The old "✦'s painters one by one" tour (`sigTourRef`) can no longer be reached. Removing it needs his yes.
- Free: after a ✦ fusion that stayed, picking another piece and switching its ✦ off returns the first painter alone.
- The test helpers should move from the PC archive into `tests/` (with Poistky), so every chat has them.
