# How the App Preview videos were made

`ios/asc/preview/<LANG>.mp4` — 886 × 1920, 30 fps, 22 s, H.264 + AAC, one per language (EN SK DE FR ES PT zh zhTW ja).
Everything on screen comes from the app itself (a local build of `dev`, opened in a headless browser at 443 × 960):

1. `tl.js` — a painting chord by chord: the Studio paused, the progress line held and moved, the paint canvas saved at each chord
   (the canvas is rendered at 3× for this, see `lib.js`). Clair de lune as Hokusai, Klimt, Monet, Mondrian, Kandinsky.
2. `fin.js` — the finished painting of the other painters (the quick swipes and the wall at the end).
3. `ui_all.js` — the Studio's own chrome in each language (♥, the title with the painter's line under it, Share), taken once over black
   and once over white, so that it can be laid over any painting with its real transparency; and the screen of The Kiss playing as music.
   The Kiss is reached the way it is in the app today: the title → Image → a source row → the Klimt cover.
4. `kiss.js` — The Kiss played as music, the whole pass in real time (its glints), time-lapsed in the video.

Remade in December 2026 for version 1.4.2: the November videos still showed the old big "✦ Change" button, which the app no longer has.
5. `aud.js` — Clair de lune recorded from the app's own audio output.
6. `layers.js` + `texts.js` — the headlines as transparent layers, in the type of the App Store screenshots.
7. `pace.py` — how much each chord changes the picture (used to choose an even pace).
8. `mk.py` — puts it together frame by frame and encodes it (`PV_LANG=SK python3 mk.py out.mp4`).

The scripts expect a small capture rig (a Playwright page with touch input and an audio tap) that is not part of the repo.
Upload: `ios/asc/asc_preview.py`, run by a commit marked `[asc] [asc-preview]`.

## The search results video (3:2)

`ios/asc/searchvideo/<LANG>.mp4` — 2400 × 1600, 30 fps, 17 s: the search results picture come alive. Same material as the App Preview.

- `layers32.js` — its headlines (left-aligned; the first and third are the screenshots' own, from `captions.js`).
- `mk32.py` — the video (`PV_OUTW=2400 PV_LANG=SK python3 mk32.py out.mp4`); drawn at 2880 × 1920, encoded at 2400 × 1600.

Upload: `ios/asc/asc_search_video.py` (the commit that runs it is marked for the `asc` job with the script's own tag, see `ios.yml`).
