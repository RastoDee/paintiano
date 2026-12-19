# Poistky — handover

Written by the chat "Optimalizácia práce s Claudom", 6 Dec 2026.

## 1. What this chat owns
What keeps quality without the owner's eyes: tests, CI, audits, `CLAUDE.md` and this documentation, skills for repeated
procedures, repo hygiene. Files: `tests/`, `.github/workflows/ci.yml` and `paintings.yml`, `check-paintiano.js`,
`documentation/`, `CLAUDE.md`, `.gitignore`.

Not this chat's: the fragments in `src/paintiano/`, `play.html`, `api/`, `public/`, the `ios` and `android` branches and
their workflows. When a net finds a bug there, the fix belongs to the chat that owns the file; this chat adds the test.

## 2. State today (6 Dec 2026)
- On **main and dev**: both nets below, green on GitHub.
- **Pre-build guard** — `check-paintiano.js`, older than this chat, runs inside `npm run build` (so Vercel refuses a deploy
  that fails it). It checks: fixes that must not come back (a list of patterns per fragment), every language object holds
  the same keys as EN in all 9 languages, bracket balance, no mixed line endings.
- **Smoke test** — `tests/smoke.mjs`, workflow `ci.yml` ("CI"), on every push to dev and main and on pull requests.
- **Service buttons** — `tests/services.mjs` (17 Dec 2026), a step in `ci.yml` after the smoke test: Clear, Mine, Sound and Home under ••• in Compose and on music, Free and Pro (port 4181). Added after Clear's first tap offered the red "Clear all unfinished", which read as the confirm.
  The built app opens on a phone-sized screen without an uncaught error and without a missing file of its own, a painting
  is on the first screen, the footer version line is there, the first tap opens For You, the landing and the Concept page
  open. About 1 minute on GitHub.
- **Paintings guard** — `tests/paintings.mjs`, workflow `paintings.yml` ("Paintings guard"), on every push to dev and main.
  All 24 painters in all their variants (185 paintings) against the approved pictures in `tests/paintings/approved/`.
  About 5 minutes on GitHub. The approved pictures are the app as it painted on main on 6 Dec 2026 (commit `2156ef6`); the owner
  got a review page of all 185 in the chat and has not objected to any — he has not gone through them one by one either.
- **A red run does not block anything by itself.** GitHub only shows it; Vercel still deploys. The rule "a red run never
  goes to main" is kept by the chats (`CLAUDE.md`), not by a setting.
- **PC folder:** `tests/` (scripts and the README) is there. The 185 approved pictures and `.github/` were not written
  by this chat — `.github/` is refused by the PC bridge as a protected place; both arrive with a `git pull` on the PC.

## 3. How it works
- Both tests serve `dist/` with `vite preview` on their own port (smoke 4179, paintings 4178) and drive a headless
  Chromium through Playwright: 390 × 844, device scale 2, touch, locale en-US, service workers blocked, a clean context
  per case.
- **Nothing leaves the local server.** Every request to another host is aborted (analytics, fonts, Battle, AI); `/api/*`
  does not exist in a static preview and is answered with 503. The tests give the same answer with or without the
  internet and send no traffic to the live services.
- `tests/` has its own `package.json` (Playwright only), apart from the app's, so the app's install and the Vercel build
  are untouched.
- **Paintings guard, the model:** a painting has an address — `/play.html?piece=<key>&artist=<key>&v=<n>`, the link a
  poster's QR code opens. The app paints the same address the same way every time (all drawing randomness is seeded from
  the piece). On arrival the whole painting stands on the screen as one `<img>` with a `data:image/jpeg` source — that
  image is what the guard takes, not a `<canvas>` (the canvases under it are empty until the piece plays).
- The list of cases is read from the sources: `ALL_ARTIST_KEYS` in `05-main.jsx` (without `mosaicFamily`) ×
  `ARTIST_VARIANT_N` in `02-draw.jsx`. Variant `v` paints from `['furelise','gymnopedie','toccata'][v % 3]`.
  A new painter or variant is picked up by itself and fails as "no approved picture yet". If either constant is renamed,
  the guard stops with a message naming `readList()`.
- Approved pictures are kept small (270 px wide, WebP, 4.6 MB for all). Comparison: both pictures drawn at half size,
  pixel by pixel; it fails above a mean channel difference of 3.0 or when more than 2.0 % of the picture changed clearly.
  Measured: 0.00 % between two runs and between Chrome 158 (cloud sandbox) and Playwright's own Chromium (GitHub);
  77 % for a different variant of the same painter.
- On a failure `tests/out/paintings/index.html` shows approved | now side by side; on GitHub it is kept with the run as
  the artifact `paintings-that-differ` (smoke: `smoke-screenshots`).

## 4. Decisions (the owner's, 6 Dec 2026)
- He wants to move from "just chatting" to working as a professional AI developer, and asked to be led there.
- His own reading of where he stands: the nets are the weak spot ("poistky, to je horšie"), automated tests "vôbec
  nemáme"; working in parallel already happens (several chats); independence from a chat "tam to treba"; AI inside the
  product exists (composing from a picture, Atmosphere, Melody).
- "Y" to an audit of the repo and of the way of working.
- "Y" to finishing the audit and putting the smoke test and CI on dev.
- He asked for the paintings guard himself after it was explained ("A čo ten strážca obrazov?").
- Main only on his word; while another chat is working on dev he waits with it.
- "Y" to git-ignoring the two folders with Google Play material in the PC folder (they stay on the PC as they are).
- "B": the repo stays public, after seeing what a private one would cost with today's iOS builds.

## 5. How to test
```
npm ci
npm run build
git checkout HEAD -- src/paintianoRef.jsx
cd tests
npm ci
npx playwright install chromium
node smoke.mjs
node paintings.mjs                    all 185
node paintings.mjs gold hokusai       only these painters
node paintings.mjs --approve gold     take what the app paints now as approved, for this painter
```
Traps:
- In Claude's cloud sandbox the Playwright browser cannot be downloaded. Use the installed Chrome:
  `SMOKE_CHANNEL=chrome node smoke.mjs` (the same variable works for `paintings.mjs`).
- The first screen reacts to a touch, not to a mouse click: `page.touchscreen.tap`, never `page.mouse.click`.
- `npm run build` rewrites `src/paintianoRef.jsx`; restore it before committing.
- Never `--approve` without a painter key to turn a red run green. Approve only the painter that was changed on purpose
  and that the owner has seen.
- `paintings.yml` cancels its own run in progress when a newer push to the same branch arrives: a "cancelled" run is not
  a failure, look at the newest one.
- A net is proved only when it has been seen to fail: both were run against a deliberately broken build (a throw at
  the start of the bundle; a swapped and a missing approved picture) before they went to dev.

## 6. Open
**Audit of 6 Dec 2026 — findings, in the order they should be dealt with**
1. *Done 6 Dec 2026, on his "Y":* the two folders with Google Play material that sit
   in the PC folder next to the repo files are git-ignored (`_google-play/`, `_kluce-google-play/`). *Still open, for
   Obchody:* the `ios` and `android` branches keep their own `.gitignore`, which ignores neither these two folders nor
   `_work/`. If the PC folder is ever switched to one of those branches, a careless `git add` there would still publish them.
2. *Decided 6 Dec 2026: the repo stays public ("B").* The reason is cost. Automatic runs are free on a public repo;
   on a private one they are paid per minute beyond a small monthly allowance, and a minute on a Mac costs about ten
   times a minute on Linux. Measured 18 Nov – 6 Dec 2026: iOS 598 runs / about 2 445 minutes (it builds on every push to
   `ios`), Android 293 / 594, everything else under 350 minutes. As a private repo that would be roughly 240 USD a month
   (an upper estimate from wall-clock times). Going private becomes cheap only if the iOS build stops running on every
   push — Obchody's call, not asked for.
   *What follows from "public":* whatever is in the client code can be read by anyone, so nothing that must stay closed
   may rely on a code or a switch inside the fragments. Such checks belong on the server (`api/`) — for Appka. *Done 6 Dec 2026:* the hidden tools' code is checked in `api/hidden.js` (see APP.md).
3. No leaked keys were found in the repo; `api/` reads its secrets from the environment. The AI endpoint has an origin
   allow-list, a burst limit and usage caps; the payment webhooks check signatures; the two AI usage tables in
   `supabase/ai_usage.sql` have row level security on, server only. The other tables (licences, Battle) are not
   described in the repo and were not checked.
4. `src/paintianoRef.jsx` is a generated file kept in git and differs from what the build writes. Harmless today
   (`CLAUDE.md` says to restore it); cleaner would be to stop tracking it — to be agreed with Appka.
5. Going back after a bad release on main means pushing an older commit by hand. No one-step way is written down.
6. The repo is about 400 MB, mostly media under `public/` and their history.

**Next nets — proposals, not yet decided by him**
- Paintings guard does not cover: fusions and ✦ Signatures, palettes other than the default, Image mode (composers).
- Tests of licences, refunds and AI caps (`api/`), against a test database, never the live one.
- Appka's headless helpers and state hooks are only in an archive on his PC (`_work\app-tools\`): bring them into `tests/`.
- A deploy skill (check → build → test → dev → PC → ios / android → "OK main?" → main → production check).
- Make a red run block main by a GitHub setting instead of by a rule in `CLAUDE.md`.
