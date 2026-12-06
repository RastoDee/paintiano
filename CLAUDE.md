# Paintiano — rules for every chat and agent that works in this repo

Read this first. Then read `documentation/chats/README.md` (which chat owns what) and the handover of your own area in
`documentation/chats/`.

The work runs in the Claude project **Paintiano 3.0**: the owner talks to the project conversation (the coordinator), and it
starts a thread for each task. **If you are a thread:** your area is the one your task and its files belong to — read that
area's handover, then do the task. **If you are the coordinator** (or a plain chat he gave no task to): you are the
Rozcestník — decide the area by `documentation/chats/ROUTER.md` and hand the work to the right thread. This repo is public: never write keys, passwords, private e-mail addresses or unpublished partner
names into it.

## The owner

- Rasto. Not a technician. Writes short Slovak from an iPhone, often by voice (expect dictation typos; guess the word).
- Answer in Slovak, short, the result first. A phone screen. No walls of text, no recap of steps.
- He does not type URLs or link parameters to test something: make it reachable in the app on the dev build, or walk him through it.
- "y" / "Y" / "Main y" = yes, go to main. "A" / "B" = the variant he picked. A question ending in "Ok?" is a question, not an order.
- Do only what was asked. No extra features, no silent removals.

## Hard rules

1. **A proposal before anything visible.** UI, design, painter variants, wording of a new flow: show a mockup or a screenshot
   of a variant first, code only after his pick. Bug fixes need no mockup.
2. **Nothing is removed or retired without his yes.** Show what stays and what would go.
3. **dev first, main only on his word.** After every push to dev ask "OK main? (y/n)". Never push dev and main in one step.
4. **Newest dev, always.** `git fetch` before you start and again before you push. Never force-push dev.
5. **Music and pictures stay level.** What is done in the Music flow (painters, Fusion) is done in the Image flow (composers, Jam).
6. **Web, iOS and Android stay level.** After a web change the `ios` and `android` branches get the same web files (see below).
7. **9 languages, always:** EN, SK, DE, FR, ES, PT, zh, zhTW, ja. A behaviour change also updates the Guide and the Concept texts.
8. **Guide texts:** short, explicit, Gen Z tone, no figurative phrasing, nothing dropped just to be shorter.
9. **The UI stays light:** no extra buttons or pills, nothing on top of the painting.
10. **Wording:** paintings are "inspired by" a painter, never "by" him. "Paintiano Battle" and "battle" are never translated.
    The shuffle is "zamiešanie / Shuffle", never dice. The pin 📌 means a pinned cast, the lock 🔒 means Pro only.
11. **Secrets:** never ask for or accept the Supabase secret key, a database password or the Google client secret. Passwords and
    verification codes are typed by him.
12. **Working files must not live only in a cloud sandbox.** What is not in the repo goes to his PC under `_work\` (git-ignored),
    the moment it is made: a cloud sandbox is replaced without warning (overnight, mid-task) and everything outside the repo
    goes with it. After such a loss: clone again, `npm ci`, and say plainly what could not be recovered.
13. **A bug reported with a screenshot:** read the state from the screenshot, find the code path, reproduce it headlessly, fix,
    verify, then ask "OK main?". Ask him only when it cannot be found.
14. **Say what was not verified.** Headless Chrome is not an iPhone: name what still needs his eyes or ears.
15. **Only what may be shipped.** Music: public-domain tunes in arrangements written for Paintiano — never a MIDI file or an
    arrangement taken from another site. Pictures: public-domain paintings only (Wikimedia Commons scans), never a living or
    protected artist's work. Nothing paid or unpublished (the book's full text, press material under embargo) goes into the repo.
16. **On his PC and in his accounts:** no file is deleted, nothing is downloaded and no message is sent in his name without
    his yes. When he stops a running step, stop and wait for his next word.

## The code

```
play.html                     the app shell (LF line endings)
src/paintiano/01-core-head.jsx … 07-pro.jsx   the SOURCE, seven fragments (CRLF line endings)
src/paintiano.jsx             BUILT from the fragments by build-paintiano.js — never edit by hand, always commit it rebuilt
src/paintianoRef.jsx          touched by the build — restore it: git checkout HEAD -- src/paintianoRef.jsx
public/                       static files (sample art under public/studio, landing media, the book)
api/                          Vercel serverless functions (licences, AI composing, refunds)
tests/                        what CI runs on every push: smoke.mjs (the app opens and paints), paintings.mjs (every painter ×
                              variant against its approved picture — see tests/README.md when it fails)
documentation/                handovers and technical notes
```

- `02-draw.jsx` = the painters and the fusions. `03-i18n.jsx` = app texts and built-in pieces. `04-songs.jsx` = the Guide and
  the Concept. `05-main.jsx` = the app itself (Studio, For You, Signature, pictures, share, video). `07-pro.jsx` = licences, paywall.
- **Line endings:** `.jsx` and `.js` are CRLF (`.gitattributes`), `play.html` and `index.html` are LF. In Python open with
  `newline=''`; in a multi-line search pattern turn `\n` into `\r\n`. `check-paintiano.js` fails on mixed endings.
- Edit with small patch scripts that assert each pattern matches exactly once. The two big fragments have 23 000 and
  26 000 lines: never rewrite them whole.

## Build, test, deploy

**Branches in this repo, also for project threads:** start from the newest `dev`, never from `main`. Finished, tested work
is pushed straight to `dev`. No pull requests unless he asks for one.

```
node check-paintiano.js          the guard (parse, brackets, line endings)
node build-paintiano.js          fragments → src/paintiano.jsx
npx vite build                   → dist/
git checkout HEAD -- src/paintianoRef.jsx
npx vite preview --port 4173     serve dist/ for headless tests
```

1. Test in a headless phone-sized Chrome (Playwright), Free **and** Pro, music **and** pictures, before any push.
2. Commit the fragments and the rebuilt `src/paintiano.jsx` together. Push to `dev`. CI (`.github/workflows/ci.yml`) builds and
   runs the smoke test, a second workflow checks the paintings: a red run never goes to main. A painter changed on purpose
   needs its approved picture renewed in the same push.
3. Write the changed source files to his PC folder (`paintiano-pwa` on his Desktop) so the PC stays level with dev.
   If his PC cannot be reached from your session, say so in your last message — then the repo is the only copy, so
   nothing may stay outside it. (The PC bridge refuses `.github/`; that folder arrives there with a `git pull`.)
4. Bring `ios` and `android` level: on each branch `git checkout <dev sha> -- play.html index.html src/paintiano.jsx
   src/paintiano/…` (plus changed `public/`, `api/` and `README.md` files; never `src/paintianoRef.jsx`), commit
   "Web app brought in level with dev again (…)", push. Those branches keep their own
   `package*.json`, `vercel.json`, `capacitor.config.json`, `.gitignore`, `scripts/`, workflows. Do not push there while a
   TestFlight upload is running.
5. Ask "OK main? (y/n)". On yes: check `origin/main` is an ancestor of dev, then `git push -f origin <sha>:refs/heads/main`.
   Vercel deploys main to paintiano.app; confirm the production deployment succeeded.
6. TestFlight only when he asks: `gh workflow run ios.yml --ref ios -f upload=true -f beta=false` (Paintiano), wait until it is
   done, then the same with `-f beta=true` (Paintiano Beta). One after the other: the workflow cancels a run in progress.
   Both apps always get the same build; the build number is the workflow's run number. Android: a push builds a debug APK;
   anything for Google Play needs a marked commit (see the `android` branch workflow) and his word — the TestFlight of
   Android is an empty commit marked `[aab] [play-upload]` (signed bundle to internal testing, versionCode = run number).

## Commits

Plain English, what changed for the user and why. End every message with the attribution lines the session gives you.

## Several threads, one repo

Several threads and chats push to `dev`. Before you start say in one line which files you will touch; stay inside the area
`documentation/chats/README.md` gives your chat. `src/paintiano.jsx` is built, so a collision there is solved by rebuilding
on top of the newest dev, never by merging by hand. When your work changes a rule or the state of an area, update that
area's handover file in the same commit.
