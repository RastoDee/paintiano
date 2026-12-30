# The video guide (Guide → "Paintiano in 2 minutes")

`public/tour/guide_<LANG>.mp4`, 9 languages, 2:08, 720×1280. Captions are in the picture. Player: `TourPlayer` / `TOUR_VIDEOS.reel` in `05-main.jsx`
(chapter times and `end` must match `node build.cjs EN plan`).

How it is made (paths assume a work folder `/tmp/w` and a COPY of the repo in `/tmp/pw`, never the repo itself):
1. `hook.py` adds a log of every played note and an offline renderer to the copy's `src/paintiano.jsx`; `npx vite build`, preview on port 4180.
2. `LG=EN bash runv.sh A C D E N R B P F G H` records the takes (`takes.cjs`) in slowed time, with the notes and the finger.
3. `bash post.sh EN`: `aud.cjs` renders the whole soundtrack offline from the notes (never recorded live: live timers make notes late, his
   "zvuk nech neseká"), `build.cjs` + `comp.html` draw the frames, ffmpeg joins them. Texts: `texts.json`.
4. Check: `ver.py` (notes against the plan), `gap.py` (holes), a contact sheet per language.

The songs and pictures on offer change every day: a set recorded on another day looks different. The set from 30 Dec 2026 was recorded in one day.
Music: Promenade, In the Hall of the Mountain King (its last chord ends the video), Ode to Joy on the keys: all from the app's own arrangements.
