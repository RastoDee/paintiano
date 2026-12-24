// The ↻ "New version" for a small update (only the third number or the build changes: 1.5.1 → 1.5.2, or a new Android build of
// 1.5.1). A new second number (1.5 → 1.6) shows the ↻ by itself; a small update shows it only when Rasto said yes to it
// (Obchody asks him with every such release, then writes it here and it goes out with main).
//   ios:     the App Store version the ↻ asks for: apps older than it see the ↻ (once the App Store has it)
//   android: the Google Play build (versionCode) the ↻ asks for: apps with a lower build see the ↻ (once Play offers it to them)
export const NUDGE = { ios: '1.6.1', android: 728 };
