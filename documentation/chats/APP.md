# Appka — handover (6 Dec 2026)

## 1. What this chat owns

The app itself: first screen, For You, Studio, ✦ Signature, Solo / Fusion (painters) and Solo / Jam (composers), the picture
flow, sound and the piano, share and video, the Christmas season, the Guide and Concept texts, the paywall, licences
and refunds (`07-pro.jsx`, `api/`). Not the painters' drawing code (`02-draw.jsx` —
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

## 4. Decisions (his rules as they stand on 6 Dec 2026)

Superseded rules are left out. When he decides something new, change the line here the same day.

**The four places**
- **Silent first screen:** no tabs, no menu, one action — a tap starts For You with sound on the painting shown. Left alone it
  goes full screen by itself. The opening is one piece: first its Mosaic, then painter after painter takes it over.
  The very first picture of the app is the wordmark "Paintiano" with "PAINTINGS, PLAYED" under it (English in every language).
- **For You:** the app chooses, nothing can be chosen there and no panel opens. ↑ brings something completely new. A tap on
  the title takes the painting into the Studio. ← → on the title = another random piece / the one before. ↓ from its first
  painting, or a tap on the lit For You tab, goes back to the silent first screen. His own music and pictures are in its draw.
- **Studio:** his choices. A tap on the title opens the one panel (Music · Image · Look). There is no "Change" button anywhere.
- **Home card:** his waiting painting with its Music / Image label and the Paintiano ⌄ menu. Only a tap works there (into the
  Studio, stopped). No swipes. A For You painting never lands on it.
- A new painting plays at once; the same painting moved between tabs keeps play / pause; opening the app never starts sound.
- Cancel in a picker goes one level back, into the panel — not out to the canvas.

**White and gold (painters and composers alike, and the palette)**
- Gold = chosen by his own tap, it stays. White = drawn, it changes. ↑ changes what is white, ← → are the variants, ↓ and →
  go back. A solo painter's variants come in order (1, 2, 3 …), never at random.
- A palette is gold or white the same way; a gold palette's name is written in gold. Custom is always among the palettes,
  also on a black-and-white photo.
- From For You into the Studio, what he takes is gold: one painter gold, a fusion pinned 📌 — unless he left the Studio with
  a wide-open fusion, then it comes back open. **Free:** one painter arrives white, so ↑ shows him other painters; the locked
  painter who came with that painting stays open and in the draw until the app is closed (the same for "Try one").
- A pinned fusion is at least two painters and never carries white guests: ↑ = colours, ← → = variants. Unpinned: his gold
  painters plus white guests, ↑ adds guests. A Fusion or Jam has at most four.
- A fusion's type (Collage · Synthesis · Genesis) is switched by a tap on the small mark under the Studio title; the panel
  has no style row. Settings › Ensemble says which types are drawn.
- Free: two variants of a painter are open, the dots over the title show the Pro ones (the canvas must not shrink for
  them); a composer's first form is free, the second is Pro. Pro things are shown to Free with a lock; a tap opens the paywall.
- Everything decided for painters holds for composers.

**✦ Signature**
- A ✦ exists only for finished works (pieces, samples, pictures) — not for AI moods, Compose or the microphone. The word is
  "Signatúra" everywhere. It is a mix: a fusion of painters for a piece, a Jam of composers for a picture (a solo only rarely).
- The built-in pieces' and the carols' Signatures were picked by him, one by one. New candidates must be freshly made
  fusions, a different one for every piece, the set varied — never one fusion repainted in other colours.
- Built-in pictures' Signatures are set by hand from what the picture shows; a user's picture is read from its pixels only,
  the same for everyone.
- While a ✦ plays, the line under the painting and the share texts say so (the palette's name gives way).
- **A picked piece or picture always opens on its ✦.** ✦ off brings back what he had before (his gold painter or fusion;
  his composer or Jam). A picture never drops to Scan by itself. A ✦'s cast never passes on to the next piece or picture.
- **Solo is one painter.** A fusion stands only when Fusion is on or a ✦ put it up; a painter picked in Solo plays alone.
- **✦ Signature | Solo | Fusion is a three-way switch.** With ✦ on: Solo = ✦ off and one painter (his own solo look if one
  waits, else the ✦'s first painter he owns); Fusion = his own fusion, else the ✦'s painters as his (Free: the paywall).
- **Swipes on a ✦ (6 Dec 2026), one rule for music and pictures, Free and Pro:** ↑ = the same painters / composers in new
  colours, ← → = their variants, ↓ = back to the ✦. Free: the cast stays up, the switch shows Fusion 🔒 lit. Pro: the cast
  is pinned 📌; a tap on Fusion / Jam lets it go and ↑ then draws a new one. A gold palette is not changed by ↑.

**On the painting**
- The name over the painting is the same in For You and the Studio (words and type). The Mosaic is called "Tones → colours" there.
- Two fingers pinched = the painting's Mosaic, spread = back. Two fingers spread on a painting = full screen, which still says
  for a moment what it is inspired by.
- A finger held on the painting shows the full information in the elegant on-painting type (never a table); the dark shade
  is only under that held text; it goes the moment the finger lifts. Role lines say "his" or "her" by the artist; a Collage
  says the shared sentence once.
- Paused: a soft white ▶ that fades by itself, no black disc. Share: one row of round buttons; pressing Share stops the
  piece and Video starts from the beginning. A round button held shows its explaining text.
- His own files show composer and title taken from the file name, laid out like the built-in pieces.

**Pictures**
- Composers read the picture in rows; the direction chips (rows, columns, spirals) are for Scan only. Scan plays the picture
  as it is, yet listenable. Every composer has exactly two forms (← →).
- In the Look panel painters are canvas cards, composers round discs with their first notes as arcs; ✦ AI is a card after Scan.

**Steps and the Guide**
- The steps are Začni, Hraj sa, Tvor, Experimentuj: one Studio that shows more as he goes, forward only, by readiness, with a
  one-move "level up" card. No step buttons. The settings are called "Nastavenia".
- Guide cards are walkthroughs on real app screens, one control lit at a time. Nothing is explained twice. The only video is
  "Paintiano za 30 sekúnd" (calm, never choppy).

**Season (Christmas, 1–26 December)**
- Six carols and six Christmas pictures, three of each offered per day behind one tile ("for the Christmas season", no date).
  The app itself is not made Christmassy: the first screen, the landing and the prices stay as they are.
- In the season the silent first screen opens on a carol's ✦ and goes carol after carol, also on a device's first launch;
  a carol tapped there opens For You on its ✦ with a brush sweep, never a flicker. In the opening and in For You a carol
  keeps its ✦'s palette; in the Studio the palette is free.
- The Greeting video runs about 25 seconds; the card comes after the last chord is struck. A change to a carol must not
  forget its Greeting.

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
