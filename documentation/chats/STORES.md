# Obchody — handover (6 Dec 2026)

Written by the Appka chat from the owner's recorded decisions and the workflows. The first Obchody chat completes it from
App Store Connect, Google Play Console and the `ios` / `android` branches.

## 1. What this chat owns
The iOS app (App Store, TestFlight, Paintiano Beta) and the Android app (Google Play): the Capacitor shells on the `ios` and
`android` branches, signing, store texts, screenshots and videos, in-app purchases, reviews. Other chats only bring the web
files on those branches level with dev.

## 2. State today
- **iOS:** "Paintiano: Music to Painting" is in the App Store worldwide, the EU included (since 30 Nov 2026), mainland China
  excluded on purpose. Version 1.4.4 was approved on 5 Dec 2026. The project stands at **1.4.5**: Paintiano and Paintiano
  Beta were uploaded to TestFlight on 6 Dec 2026 from web state `2156ef6`. 1.4.5 has not been sent to review.
- **Android:** public on Google Play since 2 Dec 2026; the version name follows the iPhone's.
- `ios` and `android` are level with dev's app code (`2156ef6`).
- To verify at the start: what is live in each store right now, and whether a review is running.

## 3. How it works
- The apps are the web app in a Capacitor shell; the iOS app starts on `dist/play.html`. The store apps have the Studio only.
- `ios` / `android` keep their own `package*.json`, `vercel.json`, `capacitor.config.json`, `.gitignore`, `scripts/`, workflows.
- **Paintiano Beta** (`app.paintiano.beta`) is a second app for test builds, so the real Paintiano on his iPhone stays on the
  store version. Both get every TestFlight build, always the same code.
- iOS workflow (`.github/workflows/ios.yml` on `ios`): a push builds for the simulator; "Run workflow" with `upload=true`
  uploads to TestFlight, `beta=true` as Paintiano Beta. One run at a time — a new run cancels the one in progress, so wait
  for the first upload before starting the second. A commit marked `[metadata]` sends the store texts (`ios/fastlane/metadata`).
- Android workflow (on `android`): a push builds a debug APK; Google Play actions run only on commits marked `[aab]`,
  `[play-…]` (`android/play/play.py`). Read the workflow's header before using one.
- To be written: the purchases (Apple, Google), how a web licence key is entered in the apps, the slim bundle.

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

## 5. How to test
TestFlight in Paintiano Beta on his iPhone; the Android debug APK or the `[emu]` run. To be written: his short phone checklist.

## 6. Open
- 1.4.5 (iOS and Android): to review only on his "Odošli", with "What's New" for what changed since 1.4.4 (the Christmas
  carols and pictures, the Greeting video, the ✦ Signature rules of 6 Dec 2026).
