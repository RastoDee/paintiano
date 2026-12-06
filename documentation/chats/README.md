# The chats — who owns what

Paintiano is developed in several chats of the Claude project **Paintiano 3.0**. Each chat has one area, one handover file
here, and stays inside its files. The rules common to all are in `/CLAUDE.md`.

| Chat | Area | Mostly touches | Handover |
|---|---|---|---|
| **Rozcestník** | the chat above the others: he says a problem, a question or a task, it says which chat it belongs to and hands him the message for it. Changes no code. A chat with no area named is the Rozcestník | nothing | `ROUTER.md` |
| **Appka** | Studio, For You, first screen, ✦ Signature, Solo / Fusion / Jam, pictures and composers, sound and the piano, share and video, seasons (Christmas), Guide and Concept texts, app texts, the paywall, licences and refunds | `src/paintiano/05-main.jsx`, `04-songs.jsx`, `03-i18n.jsx`, `01-core-head.jsx`, `07-pro.jsx`, `play.html`, `api/` | `APP.md` |
| **Maliari** | painter variants, the "listens" variants, how fusions are drawn, sample and showcase paintings | `src/paintiano/02-draw.jsx`, `public/studio/` | `PAINTERS.md` |
| **Obchody** | iOS and Android apps: Capacitor shells, TestFlight, App Store and Google Play, in-app purchases, store texts and screenshots | branches `ios`, `android` | `STORES.md` |
| **Battle** | Paintiano Battle (battle.paintiano.app, its own repo) and the Battle tab inside Paintiano | repo `paintoff`; the Battle parts of `05-main.jsx` | `BATTLE.md` |
| **Poistky** | tests, CI, audits, this documentation, skills, repo hygiene | `tests/`, `.github/`, `check-paintiano.js`, `documentation/` | `SAFETY-NETS.md` |
| **Web a promo** | landing page, pricing and legal pages, Concept page, reels and social, the book | `index.html`, `concept.html`, `public/landing/`, `public/book/` | `WEB-PROMO.md` |

## How the chats work side by side

- **One writer per file at a time.** Appka and Maliari can run in parallel because they sit in different fragments. Two chats
  that both need `05-main.jsx` (Appka and Battle) go one after the other: say so to the owner before you start.
- **Everyone** rebuilds on the newest dev, keeps the PC folder level, and brings `ios` / `android` level with the web files
  after a web change. **Only Obchody** changes anything else on `ios` / `android` or sends something to a store review.
  A TestFlight upload is started by the chat he asks, after checking that no other upload is running.
- **A decision of his is written down the same day** in the area's handover file ("Decisions"), in his words where possible.
- **A chat that gets long** (slow, forgetful) is closed: update the handover file, and the next chat of the same area starts
  from it. A new chat's first message can be just the area's name; with no area named, the chat is the Rozcestník.

## The shape of a handover file

1. **What this chat owns** — and what it must not touch.
2. **State today** — commit on dev / main, what is live, what is waiting for his test.
3. **How it works** — the model in the code: the few states, refs and functions everything hangs on.
4. **Decisions** — his rules for the area, newest last, with the date.
5. **How to test** — the scenarios, the selectors, the traps of the test setup.
6. **Open** — what is unfinished, unverified, or waiting for his yes.

## What only the owner can do

Type passwords and verification codes; approve a store submission, a price, a removal; test on his iPhone and his Android
phone; set the project's own instructions and memory in Claude.
