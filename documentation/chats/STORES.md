# Obchody — handover (6 Dec 2026)

Written by the Appka chat from the owner's recorded decisions and the workflows. The first Obchody chat completes it from
App Store Connect, Google Play Console and the `ios` / `android` branches.

## 1. What this chat owns
The iOS app (App Store, TestFlight, Paintiano Beta) and the Android app (Google Play): the Capacitor shells on the `ios` and
`android` branches, signing, store texts, screenshots and videos, in-app purchases, reviews. Other chats only bring the web
files on those branches level with dev.

## 2. State today
- **iOS:** "Paintiano: Music to Painting" is in the App Store worldwide, the EU included (since 30 Nov 2026), mainland China
  excluded on purpose. Version 1.4.4 was approved on 5 Dec 2026. The Christmas version is **1.5** (it was 1.4.5 until
  6 Dec 2026, never sent to review): Paintiano 1.5 build 818 and Paintiano Beta 1.5 build 819 went to TestFlight on
  6 Dec 2026 (web state of main `96fec5d`, the mended carols; earlier 1.5: 808/809, 812/813). Version 1.5 exists in App
  Store Connect (prepare for submission, manual release) with build 818 attached;
  its "What's New" (short, his pick A) is in all languages. **Sent to App Review on his "Odošli" on 6 Dec 2026 14:45
  (CET) with 818; taken back on his word at 19:50 and sent again at 20:05 with build 825 (Paintiano Beta 826: New
  version ↻, Christmas first), released automatically after approval** (his pick). At 20:45 taken back again on his
  word; build 832 (Beta 833, Android internal 431: all six carols and paintings open the whole season) is attached,
  **sent on his "Odošli" at 21:25 (CET): iOS 832 waiting for review, Android 431 replaced 428 in Google's review; both
  release by themselves once approved.** Google's API cannot pull a release out of review: the next production release
  replaces it. `[asc-v15-attach]` sets the release
  back to manual: run `[asc-auto15]` after it.
- **Android:** public on Google Play since 2 Dec 2026; the version name follows the iPhone's (1.5 in
  `android/app/build.gradle`). Internal testing holds 1.5 build 425 (6 Dec 2026, the same web state as iOS 818/819),
  with 1.5's What's New (`android/play/notes/<lang>.txt`; `[play-notes] [vc:N]` puts it on internal release N, and
  `prod` / `release` carry it). 1.5 (425) went to production and Google's review on his
  "Odošli" on 6 Dec 2026; on his word at 20:10 it was replaced by 1.5 (428: New version ↻, Christmas first), in review
  now; it rolls out once Google approves.
- `ios` and `android` are level with dev's app code (`2156ef6`).
- To verify at the start: what is live in each store right now, and whether a review is running.

## 3. How it works
- The apps are the web app in a Capacitor shell. `scripts/ios-web.mjs` (run after `npm run build`; `PF_NATIVE=android` for
  Android) makes the bundle the app ships: `dist/` with `play.html` as its start page `index.html`, and a small script put
  into its head that sets `window.__PF_NATIVE` (`'ios'` / `'android'`) and sends `/api/…` calls to paintiano.app through
  the native HTTP plugin. The store apps have the Studio only.
- **The slim bundle:** the same script leaves out what only the website needs — the service worker, the landing page and
  its media, the link-preview cards (`og/`), the book, the showcase, mockups, demo, the press kit, the pricing page.
  A new web-only folder under `public/` must be added to that list, or the app grows by its size.
- `ios` / `android` keep their own `package*.json`, `vercel.json`, `capacitor.config.json`, `.gitignore`, `scripts/`, workflows.
- **Paintiano Beta** (`app.paintiano.beta`) is a second app for test builds, so the real Paintiano on his iPhone stays on the
  store version. Both get every TestFlight build, always the same code.
- iOS workflow (`.github/workflows/ios.yml` on `ios`): a push builds for the simulator; "Run workflow" with `upload=true`
  uploads to TestFlight, `beta=true` as Paintiano Beta. One run at a time — a new run cancels the one in progress, so wait
  for the first upload before starting the second. A commit marked `[metadata]` sends the store texts (`ios/fastlane/metadata`).
- Android workflow (on `android`): a push builds a debug APK; Google Play actions run only on commits marked `[aab]`,
  `[play-…]` (`android/play/play.py`). Read the workflow's header before using one.
- **Purchases** (`07-pro.jsx`, from `PF_IOS` / `PF_AND` on): inside a store app nothing is sold through Paddle. Two
  products, the same ids in both stores: `app.paintiano.pro` (bought once) and `app.paintiano.aipass12m` (12 months of AI,
  bought again for a further year; on Google it is used up after each purchase so it can be bought again). "Pro AI" is the
  two bought one after the other. The plugin is `NativePurchases`. The store's transaction ids / purchase tokens go to
  `/api/apple` or `/api/google`, which check them at the store and answer with the licence key — from there the app works
  with the key exactly as on the web. Prices on the paywall are the store's own (`_pfIosPrices`).
- "Restore purchases" reports everything the store account holds and gets the key back (new phone, reinstall). A payment
  still pending on Google is not a purchase yet; Restore picks it up once paid.
- **Refunds:** Apple's own refund sheet through the app's `PfRefund` plugin (Apple decides); a purchase taken back reaches
  the server by `api/apple-webhook.js` (App Store Server Notifications) and `api/google-voided.js` (daily cron) and
  switches the licence off — both look the purchase up at the store again and believe nothing in the call itself.
- **A key bought on the web** can be entered in the apps as on the web (the paywall's "I have a key" view); `/api/validate`
  answers the same way everywhere. Only the book's "I have a code" link is hidden on the iPhone.
- **Numbers:** iOS build number and Android versionCode are the workflow's run number, so they only ever grow; the version
  name is set by hand on both branches together.
- **New version ↻:** `PF_APP_VER` in `05-main.jsx` must equal the version name of the store build it ships in (1.5 now).
  The app shows ↻ when `/api/app-version` reports a newer store version; a value ahead of the store (1.5.1 while 1.5 is
  sent) would hide ↻ when that next version really comes out. Raise it together with the version name.

## 4. Decisions (his rules as they stand)
- **Nothing goes to a store review without his word.** His word is "Odošli". Raising a version, preparing texts and uploading
  TestFlight builds do not need it; sending to review, pulling from review and releasing do.
- Release after approval is automatic when he said so for that version.
- After a version is released, the next TestFlight builds get the next version number (iOS and Android together).
- Before a review: a thorough technical test by Claude plus his own run in Paintiano Beta — "no skeletons". A bug found is
  fixed in that version, not the next.
- "What's New" in 9 languages: only what a user sees, worded so it cannot confuse the reviewer; Chinese and Japanese checked
  at native level.
- No feature difference between the web and the store apps. Atelier and Lite do not return to the apps.
- Purchases in the apps go through Apple / Google: Pro (lifetime) and a 12-month AI pass. The "I have a code" link for the
  book is hidden in the iPhone app (Apple's rule on codes).
- On Apple devices the piano plays only its middle sample layer (the layers popped on the iPhone).
- Battle is switched to "Web": on paintiano.app, not in the store apps. In test position it may show in TestFlight builds only.
- Store pictures: the painting edge to edge with the caption on it; App Preview videos in 9 languages; calm, nothing choppy.
- Android: he tests by hand on his own phone or an emulator, not only through Google's automated tests.
- 12 Dec 2026, the Christmas gift (his words, in this order: web only at 15.99 € → in the apps too → full price, no
  discount → "a new product everywhere, also on the web"): **Pro + AI Pass 12 months for 19.99 €**, bought "as a gift"
  with the recipient named, the recipient gets a pro_ai key. Products: App Store `app.paintiano.gift` (consumable,
  `ios/asc/asc_gift.py`, `[asc-gift]`; needs `ios/asc/iap-gift.png` and goes to review with the version), Google Play
  `app.paintiano.gift` (`play.py gift`, `[play-gift]`, twice the AI pass's price in each country), Paddle price
  `pri_01m9na0ezb7985sfd79jmrd3xb` under product Paintiano Pro AI. Pro itself cannot be the gift in the stores: it is
  bought once per store account and Restore gives it to the buyer. Apple 3.1.1 allows gifts of in-app items and gift
  vouchers sold by in-app purchase; outside the US an app must not link to buying on the web. Code: Appka.
- 6 Dec 2026: the Christmas version is called **1.5** (not 1.4.5), in the App Store and on Google Play alike.
- 6 Dec 2026, "What's New": short, a few lines on what people can do — "people care about what it does, not technical
  things". No fixes, switches or internals listed.

## 5. How to test
TestFlight in Paintiano Beta on his iPhone; on Android the internal-testing build from Google Play (an empty commit on
`android` marked `[aab] [play-upload]`), the debug APK, or the `[emu]` run (screenshots of the app in an emulator).

**His short phone round** (proposed 6 Dec 2026 from what he has been checking — he has not confirmed the list):
1. Open the app: the first screen paints, a tap starts For You **with sound**.
2. ↑ a few times in For You, then a tap on the title: the same painting stands in the Studio and keeps playing.
3. Studio › Music: pick a piece — it opens on its ✦ Signature and plays by itself. The same with a picture.
4. In the season: the Christmas tile, a carol, a Christmas picture; Share › Greeting to the end card.
5. Sound: a loud piece on the phone's speaker — no crackle; silent switch on and off.
6. Share › Video saves and plays in Photos; Save puts the painting into Photos.
7. The paywall opens with the store's own prices; "Restore purchases" answers. (No real purchase is needed for a round.)
8. Leave the app and come back: the same painting, no sound starting by itself.

## 6. Open
- **1.5.1 (9 Dec 2026):** 1.5 is out in both stores. On his word: `PF_APP_VER = '1.5.1'` (main c0b3c49, with the Klimt and
  Genesis fusion fixes), TestFlight Paintiano 841 / Beta 842, Android internal 438. Version 1.5.1 is in App Store Connect with build 841
  and What's New (his OK, one line on the Klimt and Genesis fusions, 9 languages); Android 438 carries the same text.
  Next, only on his "Odošli": `[asc-auto151]`, then `[asc-submit151] [build:841]`; Android `[play-release] [vc:438]`.
- **Android internal 440 (10 Dec 2026, his "Hned daj aj na google play"):** 1.5.1 with the Android sound fix (For You starts with
  sound on the first tap, no 🔇). It replaces 438 for an Android release: `[play-release] [vc:440]`, with What's New put on 440 first
  (`[play-notes] [vc:440]`). Main 5442d56 on his "Y"; on his "odošli" (10 Dec 2026, 21:10 CET) `[play-release] [vc:440]`:
  production has 1.5.1 (440) with 438's What's New, in Google's review. iOS 1.5.1 (841) not sent (this fix changes nothing on iOS).
- Android 442 (10 Dec 2026, his "Urob ostrý android build"): 1.5.1 + Back one step back + share sheet with "Save to gallery"
  (PfNative plugin). Internal 442, then `[play-release] [vc:442]`: production has 442 in Google's review, it replaces 440.
- **1.5.1, a check of the ↻ (his wish, 6 Dec 2026):** once 1.5 is out in both stores, a 1.5.1 with no new features, so
  that phones on 1.5 show ↻ "New version". Steps: `PF_APP_VER = '1.5.1'` in `05-main.jsx` (dev, then main on his "y"),
  `MARKETING_VERSION` / `versionName` 1.5.1 on `ios` / `android`, web files level, TestFlight Paintiano + Beta, Android
  internal; version 1.5.1 in App Store Connect (an `[asc-v151-attach]` step like 1.5's), What's New one line in 9
  languages shown to him first; to review only on his "Odošli". **Started only on his word** (6 Dec 2026: "we must give
  people time to download 1.5"; Android 1.5 was out that evening, iOS 1.5 still in review). If the stores stand apart
  then, `PF_APP_VER` can become `{ios, android}` so one store's 1.5.1 does not touch the other.
- 1.5 (iOS 818, Android 425) is in review since 6 Dec 2026. Both release by themselves once approved.
  Apple refuses the ✦ sign in What's New: write "Signature".
- The ↻ "New version" check (11 Dec 2026, his report: 442 came to Google Play and the open app said nothing). Causes: it was
  asked only at the app's start (an app kept in the background never asked again), and it compared only the version name, so
  438 → 440 → 442 (all 1.5.1) looked the same. Now it asks again whenever the app comes back to the front (at most every 20 min),
  and Android asks Google Play on the phone itself (PfNative.updateInfo, Play's in-app update API, by versionCode). iOS stays on
  Apple's lookup by version: every App Store release needs a new version anyway (still raise PF_APP_VER).
- Android 445 (11 Dec 2026, his pick "Áno, do produkcie"): 442 + the new update check. Internal 445, then `[play-release] [vc:445]`:
  production has 445 in Google's review, it replaces 442.
- **The ↻ rule (Rasto, 11 Dec 2026):** a new second number (1.5 → 1.6) shows the ↻ by itself. A smaller update (third number, or a
  new build of the same version) shows it only on his yes: with every such release ask him "↻ áno/nie?", and on yes set
  `api/_lib/update-nudge.js` (ios: the App Store version, android: the Play build) and bring it to main. The apps know their own
  version from their build (window.__PF_APPVER from Xcode's MARKETING_VERSION / build.gradle's versionName). On Android a tap on
  the ↻ runs Google Play's own immediate update (PfNative.startUpdate), then the app starts again; on iPhone it opens the App Store.
  No dialog, only the ↻ (his word). Works from the builds that carry it (Android after 445, iOS after 841).
- **1.5.2 (11 Dec 2026, his "Odošli obe 1.5.2", What's New his OK):** PF_APP_VER '1.5.2' (dev c4fbec5), MARKETING_VERSION /
  versionName 1.5.2. iOS: TestFlight Paintiano 850 / Beta 851; App Store Connect's unsent 1.5.1 renamed to 1.5.2 (PF_RENAME_FROM),
  build 850, released automatically after approval, in App Review (WAITING_FOR_REVIEW). Android: 448 internal with What's New,
  `[play-release] [vc:448]` in Google's review (replaces 445). What's New differs per store (iOS from 1.5, Android from 1.5.1).
  Then (his "Stiahni build z review ios") 850 was taken out of review ([asc-cancel]) for a build with Spolu; TestFlights 860/861,
  866/867, 871/872, 876/877. On his "odošli" (11 Dec, 21:36): build 876 (Spolu in more rounds, paintiano.app links open in the
  app) attached ([asc-v152-attach]), sent ([asc-submit152]), released after approval ([asc-auto152]); Android 459
  `[play-release] [vc:459]` (replaces 448). iOS Associated Domains are on for both bundle ids ([asc-domains]).
  Then (his "zastav ten build") 876 was withdrawn ([asc-cancel]) for the Mosaic palette fix (main 32af4622). On his "Y" (11 Dec,
  22:47): TestFlight 884/885, build 884 attached and sent, released after approval; Android 466 `[play-release] [vc:466]` (replaces 459).

12 Dec 2026 (his "stiahni z App Store … a daj tam potom tú opravenú", "Y"): 1.5.2 with build 884 withdrawn ([asc-cancel]); main 4f1a8900
(We Wish You red, three carol covers re-painted from the app, Free: a swipe from the Signature changes only the palette, the muted
Together bar). TestFlight Paintiano 897, Beta 898. App Store 1.5.2 with build 897 WAITING_FOR_REVIEW, AFTER_APPROVAL. Google Play 466
(in review) does not have these fixes yet.
Then (his "Trochu ignoruješ popisy" + "Y"): What's New of 1.5.2 rewritten in every language (Together, the new Share, links open in
the app, Klimt/Genesis fusions, ↻), the same text on Google Play (android/play/notes). 1.5.2 taken out of review, the text put in,
sent again with build 897 (WAITING_FOR_REVIEW, AFTER_APPROVAL). Android 474 `[play-release] [vc:474]` in Google's review (replaces 466).
RULE: every new build that goes to a store gets its What's New checked against what changed since the store's last version.

12 Dec 2026 (his "Y tflights android a 1.5.3 build app store"): version 1.5.3 (PF_APP_VER, iOS MARKETING_VERSION, Android
versionName). Brings the "e.g. Mama" hint of the gift window and the composer discs in Settings. TestFlight + Android internal +
App Store Connect 1.5.3 with the new build; submitting for review only on his "Odošli" with an approved What's New.
Done: main 3030a369, TestFlight Paintiano 926 / Beta 927, Android 485 internal. What's New (his pick 1: "Settings: composers have
discs instead of initials, the same as in Look" + "Gift: a clearer hint in the To field") in ios fastlane metadata and
android/play/notes. App Store Connect 1.5.3 made (MANUAL) with build 926 and the text ([asc-notes153]); not submitted.
On "Odošli": [asc-submit153] [build:926], then [asc-auto153] if he wants it out on approval; Google: [play-release] [vc:485].

## State 24 Dec 2026 (1.6.1 out, 1.6.2 in review)
- 1.6.1 is out: App Store build 1264, Google Play 728. 1.6.2 ("I have a key" at the top of the Pro page) is in review:
  App Store build 1283 (released by itself on approval), Google Play 741. Both are web from main a6e0f7fd.
- **Before any new store build:** the ios and android branches were brought level with dev (cc55cbec: new Syntheses that are
  not on main). A build from them now would ship fusions he has not let onto main. So first take the web files from main
  (a6e0f7fd or newer) onto ios/android, or wait for his "main y".
- The ↻ nudge for 1.6.1 is on dev only (22c541bd). It goes to main alone, never with the rest of dev, and only on his y.
- New workflow marks: [asc-state] (read-only: versions, their build, submissions), [asc-cancel-waiting] (takes the
  version out of review only while it is still WAITING_FOR_REVIEW; IN_REVIEW is left alone).
- Do not push to ios while a TestFlight is queued or running (the concurrency group cancels it); an [asc-notes] run waits
  for Apple to process the new build, so wait for that run to finish (by its head_sha) before the next push.

**1.6.4 (26 Dec 2026, his "Odosli", What's New his "Y"):** web = main 8518f455 (Mic only listens and paints, Mic and Compose paint
one picture in the colours of the notes). App Store build 1364 WAITING_FOR_REVIEW, AFTER_APPROVAL. Google Play 804 in production,
in Google's review. The ↻ for 1.6.4: his "Y" 27 Dec, `NUDGE` = 1.6.4 / 804; each phone sees it only once
its own store has the version.

**1.6.5 (29 Dec 2026, his "Odosli" after he was shown the What's New):** web = main c6d2941f (new opening, nine Free painters
without end, every palette recolours every fusion, Format, new pieces of the composers). 1.6.4 was still WAITING_FOR_REVIEW at Apple
since 26 Dec, so it was taken out and renamed to 1.6.5 ([asc-cancel-waiting], [asc-rename165]): the App Store goes from 1.6.3 to 1.6.5,
and its text has one line more (Mic and Compose). App Store build 1412 WAITING_FOR_REVIEW, AFTER_APPROVAL. Google Play 832 in
production, in Google's review (replaces 804). The ↻ for 1.6.5: his yes 30 Dec, `NUDGE` = 1.6.5 / 832. If the previous version is already out, use
[asc-notes165]-style steps instead of the rename.

**1.6.5, second build (30 Dec 2026, his card "App Store aj Google Play"):** web = main 170bc2ef (live onboarding, the two-minute guide,
Compose without the black square). What's New = the 1.6.5 text with two lines on top. App Store build 1429 (replaces 1412, which was
still waiting: [asc-cancel-waiting], [asc-notes165] [build:1429], [asc-auto165], [asc-submit165] [build:1429]), out by itself after
approval; Google Play 839 in production, in review (replaces 832). The ↻: his yes 30 Dec, `NUDGE` = 1.6.5 / 839. Upload the new build first and only then take the old one out of the
queue. When a run gets no Mac within 15 minutes it is cancelled: start it again.

**1.6.5, third and fourth build:** 30 Dec 2026: App Store 1440, Google Play 844 (web = main c1440804, the Mosaic without end, What's New with
the Mosaic line). 1 Jan 2027, his "Odosli" and "Aj android": App Store build 1447 (1440 was still waiting and was taken back)
WAITING_FOR_REVIEW, AFTER_APPROVAL; Google Play 847 in production, in review (replaces 844). Both = main e46d0d2c (Harmony: fusions take
their colours from the piece), What's New unchanged. The ↻ for Android 847: his yes 1 Jan, `NUDGE` = 1.6.5 / 847.

**1.6.5, fifth build (1 Jan 2027, his "Main tflights odosli"):** web = main 3eee2a93 (every start opens on another piece and painter). App Store
build 1455 (1447 was still waiting and was taken back) WAITING_FOR_REVIEW, AFTER_APPROVAL; Google Play 849 in production, in review
(replaces 847). What's New unchanged. The ↻ for Android 849: his yes 1 Jan, `NUDGE` = 1.6.5 / 849. Every swap puts the App Store version at the end of Apple's
queue again; the App Store has been on 1.6.3 since 25 Dec.
