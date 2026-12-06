# Obchody — handover (started 6 Dec 2026, to be completed by the first Obchody chat)

## 1. What this chat owns
The iOS app (App Store, TestFlight, Paintiano Beta) and the Android app (Google Play): the Capacitor shells on the `ios` and
`android` branches, signing, store texts and screenshots, in-app purchases, reviews. Other chats only bring the web files
on those branches level with dev.

## 2. State today
- `ios` and `android` are level with dev `2156ef6`. iOS project version 1.4.5; Paintiano and Paintiano Beta were uploaded to
  TestFlight from that state on 6 Dec 2026.
- To be written: what is live in the App Store and in Google Play, what is in review, what waits.

## 3. How it works
- The apps are the web app in a Capacitor shell; the iOS app starts on `dist/play.html`.
- `ios` / `android` keep their own `package*.json`, `vercel.json`, `capacitor.config.json`, `.gitignore`, `scripts/`, workflows.
- iOS workflow (`.github/workflows/ios.yml` on `ios`): a push builds for the simulator; "Run workflow" with `upload=true`
  uploads to TestFlight, `beta=true` as Paintiano Beta. One run at a time (a new run cancels the one in progress).
  A commit marked `[metadata]` sends the store texts.
- Android workflow (on `android`): a push builds a debug APK; Google Play actions run only on commits marked `[aab]`,
  `[play-…]` — read the workflow's header before using one.
- To be written: purchases (Apple, Google), how a web licence key is entered in the apps, the slim bundle.

## 4. Decisions (from the owner, collected so far)
- The store apps have the Studio only: Atelier and Lite do not return there.
- No feature difference between the web and the store apps. The App Store version in preparation and Paintiano Beta are
  always the same build.
- Nothing is sent to a store review without his word.
- Purchases in the apps go through Apple / Google: Pro (lifetime) and a 12-month AI pass.

## 5. How to test
To be written: what he checks on TestFlight, the Android phone, the emulator screenshots.

## 6. Open
To be written.
