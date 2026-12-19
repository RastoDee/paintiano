# Web a promo — handover (6 Dec 2026)

Written by the Appka chat from the owner's recorded decisions; sections 3, 5 and 6 were filled on 6 Dec 2026 from the
code and from the press work — what could not be known from there is named as such.
Business matters (prices, press contacts, campaign plans) are not in this public repo: they are in the owner's Claude memory.

## 1. What this chat owns
The landing page (`index.html`, `public/landing/`), the pricing and legal pages, the Concept page, the press page, the
app-link pages (`paintiano.app/c/<code>`), reels and social posts, the book. Not the app.

## 2. State today
- The landing is the **app-like landing** that went live on 4 Dec 2026 (after a first Gen Z redo was rejected and the old
  page was reworked step by step). He considers it done; changes now are single fixes.
- Social channels exist: Instagram `@paintiano.app`, YouTube `@Paintiano-app`, TikTok `@paintiano_app`, a Facebook page linked
  with the Instagram account. The first Shorts were made and scheduled in early December 2026.
- The Christmas "edition" of the landing and the app was built and dropped ("too Christmassy"): only the carols and
  Christmas pictures inside the app remain, until 26 Dec.

## 3. How it works

**Pages.** `index.html` (the landing, one file with its styles and script), `concept.html`, and under `public/`:
`pricing.html`, `privacy.html`, `terms.html`, `refunds.html`, `press/` (the press page and its downloads), `c/` (the
app-link page behind `paintiano.app/c/<code>`). Routes are in `vercel.json` (`/play` → the app, `/concept`, `/press`,
`/c/:code`, the book's short links `/k/…`).

**Languages.** The landing's texts are keys on the elements (`data-i18n`, `data-i18n-html`) filled from one dictionary in
the page's script, nine languages (the opening's English text also stands in the HTML itself). A new text = a new key in all nine.

**Media** are under `public/landing/` (the current page uses `public/landing/n/`): for every screen a short video
(`.mp4`) with a still (`.webp`) and, where it sounds, its music (`.mp3`) — `bb-sig` and `bb-fu-hp` (the Bumble-Bee's
Signature and a fusion), `keys`, `scream`, `ai-tokyo`, `ai-pearl`, the painter stills `t-<painter><n>.webp`, the wall
pictures `trio-*-room.webp`, the book covers `book-<LANG>.webp`. They are recordings of the real app, so a change to a
painter, a fusion or the Bumble-Bee's Signature makes them out of date — that is what "state of the art relative to the
app" means in practice. *How exactly they were recorded is not written down* (it was done in an earlier chat): write the
recipe here the next time one is re-made.

**Who sees what.** The landing reads the visitor's licence from the browser and shows only what is relevant: new visitor —
Free and Pro; Free — Pro; Pro — the AI screens and the AI Pass; Pro with AI — the opening, the stores, the end.

**Link previews.** A shared painting link (`/play?piece=…&artist=…`) is answered for crawlers only by `api/og.js` with a
card from `public/og/<piece>-<painter>.jpg` — one per built-in piece and carol × 24 painters (408 files), each a picture
of that very painting made in the app. A new built-in piece needs its 24 cards and its line in `api/og.js`.

**Counting visits.** PostHog, cookieless, EU. Every saved insight filters out internal traffic (switched on 6 Dec 2026; new ones get it by default). The line after `posthog.init` in `index.html` and `play.html` marks the
team's own devices (`pf_internal`, see APP.md); it must survive any rewrite of the page's head. The landing hands the app
one random id per visit (`?pv=`) so both count as one anonymous visit.

**Press.** The outreach lives in his mailbox under one label; replies are checked twice a day until mid-December and
summarised for him with a proposed answer. Nothing is sent without his "y"; a Pro code for a journalist is sent by him.
Names, lists and the plan itself are not in this repo.

**What the press wrote (state 14 Dec 2026).** Two articles, both of 7 Dec 2026: Synthtopia (USA, its own article,
"Paintiano Turns Music Into Paintings And Photos Into Music") and Mac4Ever (France, in "Les apps des lecteurs du jour";
its editor wrote to him and he thanked him). Neither was among the outlets written to by e-mail. Reminders went to all
37 outlets on 9 Dec; no real answer since, only an automatic one. **A new article shows in the visits before it shows
in the mail:** look at the exact referring pages in PostHog (`$referrer`, not only the domain) — Synthtopia was found
that way, two days late, after a report had said "no article yet".

**"In the press" on the landing** (14 Dec 2026, his pick "A"): one line above the footer in `index.html` (`#wrote`, key
`press_kicker` in nine languages) — the outlets' names in the serif face, each a link to its article, no logos, no quotes.
A new article = one more `<a>` in that line (it wraps by itself). The same change goes to `ios` and `android`.

**The weekly impact review** (Mondays, the last one on 4 Jan 2027): visits to paintiano.app by country and by referrer,
the last 7 days against the 7 before (without `vercel.app`, `localhost` and `pf_internal`), the exact referring pages, the
articles found (mailbox label, mail to rasto@ / hello@, a web search for "Paintiano"), real answers from outlets named as
answers. Short, in Slovak. Week to 7 Dec: 216 visits, 45 from outside Slovakia. Week to 14 Dec: 245 visits, 207 from
outside (USA 66, France 46); Synthtopia sent 50, Mac4Ever 13. Slovakia fell from 171 to 38 only because his own devices
are no longer counted. Store figures (downloads, installs) are not part of this review: they are refreshed every morning
by their own scheduled task into his private dashboard "Paintiano Stats", which also keeps the key that decrypts them —
read them there. (A copy of that key kept in a sandbox was lost on 6 Dec 2026; the dashboard's own is the one in use.)

**A post for the channels from an article** (14 Dec 2026): `_work\promo\` on his PC — `paintiano-pisali-o-nas-4x5.jpg`
(Instagram, Facebook) and `-9x16.jpg` (TikTok, Stories), and under `src\` the page and the two scripts that made them
(`g.js` takes a finished painting from the built app at its address, `r.js` renders `post.html` in both sizes; the fonts
come from the npm packages `@fontsource/cormorant-garamond` and `@fontsource/outfit`, because Google Fonts cannot be
reached from a sandbox). The painting is the Bumble-Bee's ✦ Signature; the text is the article's own headline with the
outlet's name. Captions (EN and SK) were given to him in the chat; nothing was posted.

## 4. Decisions (his rules as they stand)

**Landing**
- The gift strip (12 Dec 2026, his pick "A"): one strip under the Free and Pro tiers on the landing (`#gift`, keys `gift_t`, `gift_s`, `gift_b`) and the same strip in every language block of `public/pricing.html`. The button opens `/play?upgrade=gift` (the app's gift window, Appka). Web only: hidden when `window.__PF_NATIVE` is set. The price on the pricing page comes from Paddle (`.px-gift`).
- One continuous strip: no snapping to screens, no black space between parts. One painting per screen, like the app.
- Nothing on the landing moves without sound. The button says "▶ Pusti hudbu" until the music starts; after that it is the
  sound off / on switch, and with the sound off the paintings keep painting in silence.
- It plays one piece, the Flight of the Bumble-Bee, once; at its end everything stands finished. The piano is the app's real
  piano. Switching painters keeps painting from where the music is.
- On the keys screen a tap on the keys really paints.
- The wordmark is the app's (not italic). The Free card says "no registration, no card".
- AI content is shown only to visitors known as Pro; Pro with AI sees just the opening, the stores and the end.
- A painting shown on a wall is at true A3 size (what the app exports).
- No carousel whose next card is cut at the screen edge: grids instead. No monochrome painting in a showcase spot.
- Only hello@paintiano.app appears on public pages. 9 languages for every public text.
- The landing must be "state of the art relative to the app": when the app moves on, its screenshots and media are re-made.

**Reels and Shorts**
- Every reel has its own idea, a story or a hook — never a slideshow, never the last idea again with another song.
- A reel is a real recording of the app: a built-in public-domain piece on the app's piano, full-screen paintings, about
  20 seconds, 1080×1920, no shot under 2 seconds, the music even and uncut, "inspired by <painter>" on every label.
  The order of painters is chosen, not random. Nothing "epileptic".
- How a reel is made (9 Dec 2026, "Guess the painter"): `documentation/reels/` — `rec.cjs` records the built app (`npx vite preview --port 4173`) through a phone-sized headless Chrome at 1080×1920 (CDP screencast) and taps the app's own audio; `asm.py` joins frames and sound; `ov.cjs` renders the text cards, laid over with ffmpeg. The painter's name can be hidden until a set second (`REVEAL=27`). Hokusai + Symphony No. 5 (v=0) needs about 26 s before the wave is clear.
- Sharp recording (9 Dec 2026): `rec2.cjs` runs a headed Chrome on Xvfb (`Xvfb :99 -screen 0 2160x4400x24`) and grabs the screen with ffmpeg x11grab at 1080×1920 (`SC=6` → 2160×3840 for zooms); `rec.cjs` (CDP screencast) only gives 360×640, upscaled and blurry. `asm2.py` adds the sound, `comp.sh` cuts a segment and lays the cards (`ov2.cjs`, Inter + Cormorant like earlier reels). `ode.cjs` + `pinch.js` play Ode to Joy on the Compose keys (Enter = Compose, two pinches = full screen).
- Reel ideas already used: guess the painter, left or right, a new painter is born, a picture that sounds (The Kiss), song as a wallpaper, 2 and 3 painters, and (9 Dec) Grieg speeds up, Silent Night painted, tap a key, up close. He does not want riddles any more.
- What works (his favourite, "A new painter is born"): full paintings, a new chapter every 3–5 s, a bold line + an italic gold line on top, an "inspired by" pill, an end card (Free on iPhone, Android & web · paintiano.app · a question). Real-time recordings of the Studio look empty in 25 s, so paintings come from the app's own poster renderer: `build.cjs` (localStorage `paintiano_postermaker`=1, then `__pfFull(S, lim)` → the full painting and the painting forming chord by chord), the music from `rec.cjs` (the app's own audio), `edit.py` + a JSON spec (`A.json`, `B.json`, `C.json`) cut it. 9 Dec 2026: "His first works", "They never met" (Hokusai × Pollock), "The Christmas painter". No Sam Francis.
- Fusion addresses (`?with=`) for reels and posters always carry `&r=7` (the current fusion rules); without it the app paints under the Oct 2026 rules and old shapes (Klimt's long robes) come back. Verdict 9 Dec: "They never met" (Hokusai × Pollock) approved; "His first works" rejected (Haring's figures too explicit); the Christmas reel remade with r=7 casts.
- Every reel's exact recipe (app addresses, frame, spec, cards) goes into `documentation/reels/LOG.md` the day it is made, and the video into project files and his Pictures. Rasto 9 Dec: we must always be able to refer back to something already made.
- The Spolu campaign, named **Together** by him (11 Dec 2026; its sign is "TOGETHER" in the Spolu button's glowing gradient strip, on every shot and the end card): three reels, Relay (four friends, four cities), Chat, Quarrel — in that order: the first reel must say that Spolu exists, the quarrel is never first. No carols; pieces may repeat here. The app's real round card sits on every painting. Recipe in `documentation/reels/LOG.md`.
- Uploading: the built-in browser on his PC cannot pick a file (no file dialog), so the finished reel and its captions go to his Pictures folder and the thread, and he posts from his iPhone.
- Claude uploads and schedules the posts. Replies to comments: Claude drafts, he approves before anything is posted.
- Themes he asked to keep for later: "Your song as a wallpaper", "Left or right?", "Guess the painter", "A picture that plays".

**Showcase taste**
- Varied and colourful; not dominated by one colour or one painter; Matisse left out; Hokusai not as a featured picture;
  a showcase fusion is a beautiful Synthesis rather than a Collage.

**Christmas**
- Unobtrusive: the app is global and not everyone is Christian. Pictures mostly neutral, a little religious is fine.
- A partner's or charity's name is never published before its consent.

**The book**
- "Kniha 3.0": the Slovak master first, the other eight languages only after his OK.

## 5. How to test
- Build and serve `dist/`, open `/` as a phone (390 × 844, touch). The CI smoke test only checks that the landing and the
  Concept page open — everything below is by hand or by a script of your own.
- **Sound off (as it loads):** nothing moves. **"▶ Pusti hudbu":** the Bumble-Bee plays once on the app's piano, the
  paintings paint with it, at the end everything stands finished. Switch the sound off mid-way: painting goes on in silence.
- Switch painters while it plays: painting continues from where the music is. Tap the keys on the keys screen: it paints.
- Scroll the whole strip: no snapping, no black gaps, no card cut at the screen's edge.
- **Three visitors:** no licence, a Pro licence, a Pro licence with an AI pass (seed `paintiano_license_v1` before load) —
  each sees only its own screens (see section 3).
- All nine languages: no empty text, no key showing, no line breaking the layout (German and French are the long ones).
- Headless Chrome does not tell whether a video really shows its first frame on an iPhone, or whether the sound starts
  there after the tap: those two need his phone.

## 6. Open
- Press replies: a scheduled check runs twice a day (08:49 and 17:19 Bratislava) until 17 Dec 2026, reports in the project
  thread "Web a promo"; on 9 Dec 2026 a one-off run proposes follow-ups to those who have not answered (drafts only on his "y").
  hello@ is delivered to the same mailbox as rasto@.
- Synthtopia's article opens with an older picture of the app (his remark). A short request to swap it was written and
  put into their feedback form (synthtopia.com/feedback: name, his rasto@ address, the title "Paintiano article – updated
  image", the text pointing to paintiano.app/press) but **not sent**: the form asks a question against robots, which
  Claude must not answer — he types the site's name and presses Submit. Not known whether he has sent it.
- The post "Písali o nás" (see section 3) waits for him to publish it or to ask for changes (Slovak text in the picture,
  another painting).
- The weekly impact review ran in an old chat outside the project until 14 Dec 2026 and was stopped there on his word
  ("everything belongs in the project"): it has to be scheduled in the project, Mondays 9:30, the last on 4 Jan 2027.
- The landing's media were last touched on 4–5 Dec 2026; the ✦ and fusion rules moved on 5–6 Dec. Not compared since:
  hold each against the app as it paints now and re-make what differs.
- From the Christmas plan, not confirmed again by him: a painting as a gift, short clips through 24 Dec.
- The recording recipe for the landing's media and for a Short (section 3) is still to be written down.

