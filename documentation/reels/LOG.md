# Reels: exact recipe of every reel made

Every reel made for Paintiano is written here the day it is made: the app address of each painting, the frame used, the spec and the cards, so any reel can be made again or referred to. (Rasto, 9 Dec 2026: "ukladaj takéto veci".)

Render: `node build.cjs name=<address> ...` (poster renderer, needs `npx vite preview --port 4173`), cut: `python3 edit.py <spec>.json out.mp4`, cards: `node cards3.cjs cards3.json`.

## A new painter is born (6 Dec 2026, on FB/IG/TikTok)
- Made as a live Studio recording; the song is Chopin's Fantaisie-Impromptu (`piece=fantaisie`, found 9 Dec by comparing its sound with the app's pieces); the variants were NOT recorded. The cast matches Kandinsky v4 (circle with a band), Haring v1 (white outlines on black), Pollock v0, painted as Synthesis.
- FB reel: facebook.com/reel/29589330920686223 (1080×1920; a frame can be taken from it in the browser with a canvas).

## His first works (9 Dec 2026) — spec `A-his-first-works.json`, cards A1–A4, AE
- Opener `m700` ("Remember him?"): `MAXN=700 node build.cjs m700=/play.html?piece=fantaisie&fs=E&r=7&artist=kandinsky&v=4&with=pop.1,pollock.0` (the first 700 chords; `MAXN` caps the painting)
- Bach `d1`: `/play.html?piece=toccata&fs=A&r=7&artist=kandinsky&v=0&with=pollock.0,pop.0`
- Satie `e2`: `/play.html?piece=gymnopedie&fs=E&r=7&artist=kandinsky&v=2&with=pollock.1,pop.1`
- Liszt `e3`: `/play.html?piece=liebestraum&fs=A&r=7&artist=pollock&v=1&with=kandinsky.2,pop.1`
- Music: Fantaisie-Impromptu (opener), Toccata, Gymnopédie, Liebestraum (the app's own audio).

## They never met (9 Dec 2026, approved, to be posted 10 Dec) — spec `B-they-never-met.json`, cards B1–B4, BE
- b1 Hokusai solo, b2 Pollock solo (variants not recorded), b3: Genesis `p=kontra`, Hokusai v1 + pollock.0, `fs=G&r=7`, music Promenade.

## The Christmas painter (remade 11 Dec 2026: "all one mould" — each carol now its own fusion form, pair and background) — spec `C-christmas-painter.json`, cards C2–C4, CE
- c1 Collage `/play.html?piece=jinglebells&p=xmas&fs=A&r=7&artist=miro&v=0&with=kusama.0`
- c2 Genesis `/play.html?piece=silentnight&p=xmas&fs=G&r=7&artist=hokusai&v=0&with=monet.0`
- c3 Synthesis `/play.html?piece=deckthehalls&p=xmas&fs=E&r=7&artist=bulge&v=0&with=wave.0`
- v3 (11 Dec, "more spectacular"): same three paintings, spec `C-christmas-painter-v3.json`: 3 s build, push-in up to 1.5× to a set point (`zm`,`fx`,`fy`), transitions zoomin / circleopen / pixelize / fadewhite (`tr`), a finale with all three side by side.
- v4 (11 Dec, his order "current, 12, 5", my pick for the end): spec `C-christmas-painter-v4.json`, cards C2, D1, D2: c1 as above; Deck the Halls `s12` `/play.html?piece=deckthehalls&p=xmas&r=7&fs=E&artist=mitchell&v=0&with=kandinsky.3`; Silent Night `s05` `/play.html?piece=silentnight&p=xmas&r=7&fs=E&artist=gold&v=1&with=hokusai.0`. Other candidates he liked: Jingle Bells `fs=G&artist=pop&v=2&with=lichtenstein.0,kusama.0`, Silent Night `fs=E&artist=spiral&v=1&with=thomas.0`.
- v5 (11 Dec): v4 with Jingle Bells `s02` `/play.html?piece=jinglebells&p=xmas&r=7&fs=G&artist=pop&v=2&with=lichtenstein.0,kusama.0` (card D3 "Three pop painters.") first; spec `C-christmas-painter-v5.json`.
- v6 (11 Dec): v5 with Deck the Halls `hp1` `/play.html?piece=deckthehalls&p=xmas&r=7&fs=G&artist=hokusai&v=1&with=pollock.1` (the landing's Hokusai v1 × Pollock v1 Genesis) in the middle; spec `C-christmas-painter-v6.json`.
- v7 (11 Dec, his "Hokusai × Pollock goes to the note reel, change it in the Christmas one"): Deck the Halls `s11` `/play.html?piece=deckthehalls&p=xmas&r=7&fs=A&artist=picasso&v=2&with=lichtenstein.1,delaunay.0` (Collage), card D6 "A Christmas collage." (first "A collage of three.", changed: two "three" cards); spec `C-christmas-painter-v7.json`.
- (9 Dec version, rejected as too alike: Delaunay×Mondrian, Picasso×Lichtenstein, Kandinsky×Delaunay, all fs=E.)

## A note has a colour (11 Dec 2026, v1, his "Y" to render) — spec `M-note-has-colour.json`, cards M1–M4, NE, music Clair de lune (`aud/clairdelune.wav`, the app's own audio)
- Idea (his): back to the core of Paintiano, a note has a colour, then it turns into a fusion. Not glowing circles: the app's own **Mosaic**.
- The Mosaic cannot be chosen by URL (`artist=` refuses mosaicFamily) and the poster tool paints the ✦ Signature. Rendered with a
  LOCAL, NOT COMMITTED hook in the poster tool line of 05-main.jsx (before `window.__pfChords = ()=>`):
  `window.__pfMosaic = ()=>{ sigActiveRef.current=false; setSigActive(false); randomModeRef.current=false; setRandomMode(false); setStyle(null); setPainterStage([]); setNotesMode(false); };`
  then build + vite build, `mp2.cjs` (calls it on `/play.html?piece=clairdelune&r=7`), then restore the source with git checkout.
- m1 `seq` mlive: `mosaic-live.py` — tiles appear in time with the music (lim 1..12), zoom out from the first tile, 7.6 s, card M1.
- m2 `mz`: the Mosaic filling from chord 8 to the whole song (774 chords), card M2.
- m3 `h1s` `/play.html?piece=clairdelune&r=7&artist=hokusai&v=1`, card M3.
- m4 `h2f` `/play.html?piece=clairdelune&r=7&fs=G&artist=hokusai&v=1&with=pollock.1` (Genesis, as on the landing), card M4.
- `edit.py` got kind `seq` (a folder of 30 fps frames). Result 25.0 s.
- v2 (11 Dec, his "Hokusai is not an explicit translation of the notes", "from full order through a little mess to full mess"): the Mosaic itself is a member of every fusion
  (`with=…,mosaic.0`), so the note colours stay in the picture. Spec `M-note-has-colour-v2.json` (live part 6.6 s: `D=6.6` in mosaic-live.py), cards M1, M2, M7, M5, M6, NE:
  - mpD Genesis `/play.html?piece=clairdelune&r=7&fs=G&artist=thomas&v=1&with=mosaic.0` (Alma Thomas × the Mosaic, order)
  - mpA Collage `/play.html?piece=clairdelune&r=7&fs=A&artist=pollock&v=1&with=mosaic.0` (Pollock × the Mosaic, a little mess)
  - mpB Genesis `/play.html?piece=clairdelune&r=7&fs=G&artist=hokusai&v=1&with=pollock.1,mosaic.0` (Hokusai × Pollock × the Mosaic, full mess)
- v3 (11 Dec, his "A new one is born repeats, we had it and will have it in the other reel"): card M6 now "One more. / Pure chaos. Same notes."; otherwise v2.
- v4 (11 Dec, his "what chaos? from newborn to chaos in text; no need to repeat Debussy"): M1 without the Debussy pill; M5 "Then another. / Same notes, wilder."; M6 "And one more. / Every note still there."
- v5 (11 Dec, his "you repeat Debussy and Beethoven over and over"): the piece is now **The Entertainer** (Joplin), the only built-in piece that was in no reel yet,
  music `aud/entertainer.wav` (the app's own audio). Spec `M-note-has-colour-v5.json`, cards as v4. Chord times: `PIECE=piece=entertainer node mt.cjs`;
  Mosaic: `PIECE=piece=entertainer LIMS=24 node mp2.cjs`; live part: mosaic-live.py with 24 images, D=6.6, `p=(f/(N-1))**1.15; w=130+450*p; cx=30+232*p; cy=44+40*p`.
  - eD `/play.html?piece=entertainer&r=7&fs=G&artist=thomas&v=1&with=mosaic.0`
  - eA `/play.html?piece=entertainer&r=7&fs=A&artist=pollock&v=1&with=mosaic.0`
  - eB `/play.html?piece=entertainer&r=7&fs=G&artist=hokusai&v=1&with=pollock.1,mosaic.0`
- Pieces already used in reels (do not repeat without his word): Clair de lune, the Fifth, Ode to Joy, Für Elise, Fantaisie-Impromptu, Toccata, Gymnopédie, Liebestraum, Promenade, Mountain King, Bumblebee, The Entertainer, Silent Night, Jingle Bells, Deck the Halls.
- 11 Dec evening, his word: Hokusai × Pollock goes back into the Christmas reel (the note reel no longer uses the pair alone) → **v6 is the current Christmas reel**, v7 is set aside.

## The Spolu campaign: three reels (11 Dec 2026, v1 of each, his "all three, make it a campaign")
- Idea: one reel per angle of Spolu (painting together through a link). His order (11 Dec): first the reel that says Spolu exists (people far apart, one painting), the quarrel never first. Order: Relay, Chat, Quarrel. No carols (his word); pieces may repeat in this campaign, the three best-fitting were picked.
- Every painting is a Collage (`fs=A&r=7`): each friend's painter visibly lands on the same painting. The card at the bottom is the app's REAL round card, captured from the built app: `node spolu-cardshot.cjs <name>=<address with &sp=&ns=>` (390x844 at 3x, language EN) → `sc/<name>.png` + button boxes. Titles, the "inspired by" line, the card and the tap ring: `node spolu-ovs.cjs <cards>.json` (Inter + Cormorant Garamond 600 italic from Google Fonts; card 800 px wide, its bottom 372 px above the frame's bottom, clear of the Reels caption). Paintings: `build.cjs`; cut: `edit.py`; music: `rec.cjs <piece> <painter> <v> 30` → the app's own audio.
- **A · Relay** ("Štafeta", `spolu-A-stafeta-v1.mp4`, 19.35 s) — Liebestraum, spec `S-spolu-relay.json`, cards A1–A5, AE in `spolu-cards-AC.json`
  - a1 `/play.html?piece=liebestraum&r=7&artist=delaunay&v=0`
  - a2 `/play.html?piece=liebestraum&r=7&fs=A&artist=delaunay&v=0&with=miro.0` (card `&sp=1&ns=Mia`)
  - a3 `…&with=miro.0,mitchell.0` (card `&sp=2&ns=Mia,Kenji`)
  - a4 `…&with=miro.0,mitchell.0,gold.1` (card `&sp=3&ns=Mia,Kenji,Lola`)
- **C · Chat** (`spolu-C-chat-v1.mp4`, 19.55 s) — In the Hall of the Mountain King, spec `S-spolu-chat.json`, cards C2–C4, CE; the two chat scenes are drawn by `spolu-chat.cjs` (bubbles arriving, the link preview with the real preview title and description from `api/og.js`, the painting as its picture)
  - x1 `/play.html?piece=mountainking&r=7&artist=monet&v=0`
  - x2 `/play.html?piece=mountainking&r=7&fs=A&artist=monet&v=0&with=kusama.0` (card `&sp=1&ns=Mia`)
  - x3 `…&with=kusama.0,kandinsky.2` (card `&sp=2&ns=Mia,Kenji`)
  - x4 `…&with=kusama.0,kandinsky.2,lichtenstein.0` (card `&sp=3&ns=Mia,Kenji,Mia`)
- **B · Quarrel** ("Hádka o obraz", `spolu-B-hadka-v1.mp4`, 19.2 s) — Toccata, spec `S-spolu-fight.json`, cards `spolu-cards-B.json`
  - b1 `/play.html?piece=toccata&r=7&artist=thomas&v=1`
  - b2 `/play.html?piece=toccata&r=7&fs=A&artist=thomas&v=1&with=picasso.2` (cards `&sp=1&ns=Mia`, and `&sp=2&ns=Mia,Kenji` with the ring on Picasso's ✕)
  - b3 `…&with=wave.0` (card `&sp=2&ns=Mia,Kenji`)
  - b4 `…&with=wave.0,picasso.2,kusama.1` (card `&sp=3&ns=Mia,Kenji,Mia`)
- The proposals shown first (storyboards on Joy to the World, casts as above) and the captions (`popisy.txt`) are in project files `promo/reels/spolu/`, with the audio under `recipe/aud/`.
- v2 of all three (11 Dec, his words: the campaign is called **Together** and the three reels share one sign; of three shown he left the pick to "what draws Gen Z most" → no. 2, the glowing strip): "TOGETHER" in the Spolu button's gradient (#8b2cf5 → #f0189a → #ff8a3c, glow) sits on top of every shot (y 150, the title moved to y 290), in the chat's head, and large on the end card. Same specs and addresses; files `spolu-A-stafeta-v2.mp4`, `spolu-C-chat-v2.mp4`, `spolu-B-hadka-v2.mp4`. The other two signs shown (two linked rings; "To" + "gether" in two typefaces) are in project files `promo/reels/spolu/navrh-together-znak.png`.
- **v3 of all three (11 Dec, his "make it the best it can be, visually, for Gen Z") — the current ones:** `together-1-stafeta-v3.mp4` (23.8 s), `together-2-chat-v3.mp4` (22.3 s), `together-3-hadka-v3.mp4` (22.9 s). No longer cut by `edit.py`: `node together-play3.cjs <timeline>.js out.mp4` draws every frame (30 fps) from a timeline (`together-1-relay.js`, `together-2-chat.js`, `together-3-quarrel.js`) in a headless page and ffmpeg lays the app's audio under it. Same paintings and addresses as v1, plus `b3p` `/play.html?piece=toccata&r=7&fs=A&artist=thomas&v=1&with=wave.0,picasso.2` and the cards "before the tap" (`A2pre`… the same address without the newest painter, `B3mid` Thomas alone `&sp=2`, `B4pre`, `B4mid`). What changed and why:
  - Cause and effect is shown: the card comes up as the friend received it, a finger taps + (or ✕ on Picasso), the card changes, the painter's circle pops and the painting re-forms with a small flash and kick.
  - Every tap and cut sits on the music (onsets measured from the app's audio): Liebestraum's bars every 2.32 s from 0.15; Mountain King's bars every 1.74 s from 0.17; Toccata's hits at 4.78, 7.15 (Picasso out, with a shake), 9.15, 11.9, 14.17, its silence 17.7–19.85 holds "Round 9. Still not done." and the chord at 19.85 brings the end card.
  - Transitions mean something: between friends the painting flies away upward like a sent message and the next arrives; in Chat the link's picture opens out into the full painting and folds back into the next bubble.
  - A hook in the first two seconds: "This painting crossed the world." / "Painting with a friend. It got personal." (Chat opens on "bored").
  - Relay: each city with its local clock (Tokyo 23:04, Lisbon 14:09, New York 09:15, Cape Town 16:22) and the close "4 cities. 18 minutes. One painting."
  - Titles come in line by line; the end card builds up around the TOGETHER strip. No shot under 2 s, nothing flickers.
- 11 Dec 2026, late evening: he approved the three v3 reels ("Sú OK") and "A note has a colour" v5. The posting plan he agreed, always 19:00 Bratislava, posted by him from the iPhone: Sat 12 Dec A note has a colour · Sun 13 Dec His first works · Mon 14 Dec Together 1 Relay · Wed 16 Dec Together 2 Chat · Fri 18 Dec Together 3 Quarrel · Sun 20 Dec The Christmas painter (v6). The day after each Together reel a Story with a real Spolu link. Captions: project files `promo/reels/spolu/popisy.txt`.

## Three reels of the app playing a Christmas picture (12 Dec 2026, v1, his "make all three", "the same pictures must not repeat so all three can be used")
- His brief: a reel of the app playing from a Christmas picture, different from "This is how The Kiss sounds" (one picture playing all the time), festive, for Gen Z, beautiful. All six Christmas pictures are used, none twice.
- Every frame and sound is the app's own: `node picture-recimg.cjs <name> <address> <secs>` records the picture as the app shows it while it plays (the lit cells; phone 430 wide at 3x, about 8 pictures a second, the first 1.6 s are the app's opening and are skipped) and the app's audio; `node picture-play4.cjs <timeline>.js out.mp4` draws the reel (camera path over the picture, titles, label; neighbouring recorded pictures are blended). The sound came out quiet (peak −11 dB): raised by 9 dB with a limiter after the render.
- **1 · Christmas is hiding** (`xmas-1-skryte-vianoce-v1.mp4`, 25.9 s, timeline `xmas-1-hidden.js`): Gauguin, Christmas Night, ONE take of `/play.html?img=15&c=einaudi,rachmaninov&p=harmony` (its ✦). In that take the ground plays alone until 11.3 s and then the second composer's line comes in: the camera goes sky and steeple → the oxen → at 11.25 the nativity in the shrine → at 17.9 back to the whole picture.
- **2 · What does Christmas sound like?** (`xmas-2-ako-zneju-vianoce-v1.mp4`, 21.9 s, `xmas-2-four.js`): four pictures, each from its first second: La Tour `img=11&c=chopin,schubert`, Friedrich `img=12&c=satie,bach`, Hiroshige `img=14&c=yiruma,debussy`, Botticelli `img=16&c=bach,hisaishi` (all `&p=harmony`, their ✦).
- **3 · Duet** (`xmas-3-duet-v1.mp4`, 22.5 s, `xmas-3-duet.js`): Johansen, Merry Christmas: `img=13&c=chopin` (0–6.07 s), `img=13&c=tchaikovsky` (0–5.65 s), then the ✦ `img=13&c=chopin,tchaikovsky` from 11.6 s (the tune enters at 12.0 s over the ground).
- Proposals (storyboards) and captions with YouTube titles: project files `promo/reels/vianocny-obraz/`.

## Christmas pairs: three painter reels, each the twin of a picture reel (12 Dec 2026, v1)
- His word: on 21, 22 and 23 Dec two reels go out together, one of painters and one of composers; the Christmas painter is remade into three, each a pair of one picture reel, "not the first idea, a fine tandem". He picked the mirror: 6 pictures, 6 carols, no carol twice. Each twin answers the other in words too ("Every picture has a sound." / "Every song has a picture.").
- Made with `picture-play4.cjs` (same look as the picture reels): the painting forming comes from `build.cjs` (`b000…` + `full.png`, written as a recording: `pic/<name>/f*.jpg` + `times.json`), the sound is the app's own carol (`rec.cjs <carol> gold 0 32`), named in the timeline as `arec` / `afrom`. All addresses `/play.html?piece=<carol>&p=xmas&r=7…`. Sound raised after the render to a peak near −1.5 dB.
- **Pair 1 · 21 Dec** `xmas-par-1-ticha-noc-v1.mp4` (19.9 s, `xmas-pair-1-carol.js`): Silent Night `&fs=E&artist=gold&v=1&with=hokusai.0`, 90 steps, marks added evenly over 13.2 s, camera close on them, the whole painting at 12.9 s ("all is bright").
- **Pair 2 · 22 Dec** `xmas-par-2-ako-vyzeraju-vianoce-v1.mp4` (21.2 s, `xmas-pair-2-four.js`): Jingle Bells `&fs=G&artist=pop&v=2&with=lichtenstein.0,kusama.0` · Deck the Halls `&fs=G&artist=hokusai&v=1&with=pollock.1` · Joy to the World `&fs=E&artist=mitchell&v=0&with=kandinsky.3` · We Wish You `&fs=A&artist=picasso&v=2&with=lichtenstein.1,delaunay.0`, each from its first bar.
- **Pair 3 · 23 Dec** `xmas-par-3-dvaja-maliari-v1.mp4` (26.1 s, `xmas-pair-3-duet.js`): O Christmas Tree in one take: first line `&artist=kandinsky&v=3` (0–5.85 s), its repeat `&artist=delaunay&v=0` (to 11.6 s), the rest `&fs=E&artist=kandinsky&v=3&with=delaunay.0`.
- Captions: project files `promo/reels/vianocny-obraz/popisy-pary.txt`.
- **v2 (12 Dec, his "2 and 3 are acoustically completely off"):** v1 took each carol "from its first second" and cut by the clock. The app's carols are arrangements with an introduction, so v1 played introductions, cut in the middle of lines and let two carols in different keys sound over each other. RULE for any reel with a built-in piece: read the score first (the MIDI in `03-i18n.jsx`, `XMAS_B64_…`), find where the tune and each of its lines start and end, cut only there, never let two pieces overlap (`cut:1` in the timeline), and check the notes at every cut in the finished file. Tune starts, seconds into the arrangement: Silent Night 8.6 (lines of 4.29 s) · O Christmas Tree 4.7 (lines of 6.67 s: line, line again, middle from 18.1, last line 24.7–31.4) · Jingle Bells verse 1.4, chorus 23.2–28.5 · Deck the Halls 3.2–9.4 · Joy to the World 2.6–7.4 · We Wish You 0–10.4 (last two lines from 5.2). Carols are recorded one at a time (six at once made the recorder stop early), `a.wav` starts on the first note.
- v2 files: `xmas-par-1-ticha-noc-v2.mp4` (19.9 s, tune from 8.45 s, the whole painting on "all is bright"), `xmas-par-2-ako-vyzeraju-vianoce-v2.mp4` (24.7 s, one whole line of each carol), `xmas-par-3-dvaja-maliari-v2.mp4` (29.6 s, painters change with the lines of the carol). Sound raised by plain gain to a peak of −1.5 dB, no limiter.
- **Pair 2 v3 (12 Dec, his "better, but the start, Jingle Bells, is still not good"):** v2 began 0.1 s before the chorus, and the pedal there still holds the chord before it, so the reel opened on a foreign chord; it also faded out over the passing chord at 28.30. Now it starts on the chorus's own first chord (23.172 s, 8 ms fade, `afi`) and is silent before 28.30 (`afo`). RULE: a cut-in sits ON the first note of the line, not before it, when a pedal holds an earlier chord; look at the notes just before and just after every cut. File `xmas-par-2-ako-vyzeraju-vianoce-v3.mp4` (24.4 s).
- **Pair 2 v4 (12 Dec, his "v3 absolutely bad… for such a short stretch it is a very bad sample"):** Jingle Bells is out of this reel: its ragtime arrangement does not work as a few seconds' excerpt (do not use it for short excerpts again). Three carols now: Joy to the World first line (opens the reel, starts on its first note after 0.35 s of silence, `alead`) · Deck the Halls first line · We Wish You the whole tune 0–10.4 s. End card "Three carols. Three paintings." File `xmas-par-2-ako-vyzeraju-vianoce-v4.mp4` (24.9 s).

## "Tomorrow it begins" — the Jingle Bells reel for 20 Dec (12 Dec 2026, v1, shown as a proposal)
- His word: the old Christmas painter (v6) must not run on 20 Dec, two of its three paintings are the very ones in the pairs (Silent Night Klimt × Hokusai, Deck the Halls Hokusai × Pollock). "Make a new one from Jingle Bells only, festive or introducing the next days."
- `xmas-0-zajtra-sa-to-zacina-v1.mp4` (23.7 s, timeline `xmas-0-jingle.js`, tool `picture-play4.cjs` with the new two-panel shot `duo`): the WHOLE chorus of Jingle Bells, 23.18–45.0 s of the app's arrangement, from its first chord to the closing note (a few seconds of this ragtime sound wrong, his word). First half: the carol's painting forms, `/play.html?piece=jinglebells&p=xmas&r=7&fs=G&artist=pop&v=2&with=lichtenstein.0,kusama.0`. Second half: one day per two bars, a picture above and its carol painting below (21: Gauguin + Silent Night · 22: Hiroshige + Deck the Halls · 23: Johansen + O Christmas Tree).

## Why Jingle Bells "lost its tempo" in the reels, and the rule that follows (12 Dec 2026)
- His word: Jingle Bells is wrong in the reel even at full length, "it loses the tempo"; in the app on the phone it plays well. Find the reason.
- The reason was the RECORDING, not the piece and not the cuts. `rec.cjs` records the app's sound in a headless browser while that browser also paints and is filmed. Painting there is slow, the app's clock runs late, and notes sounded up to 0.25 s late: in the Jingle Bells chorus only 20–40 % of the notes were on time (within 30 ms of the score). Slow pieces hide it, a ragtime does not.
- RULE: sound for a reel is recorded with `sound-rec.cjs <piece> gold 0 <secs> <out>` (drawing switched off, nothing filmed, one piece at a time), then checked with `python3 sound-check.py <out>/raw.wav <piece>.mid`: every 5 s must show about 100 % of the notes on time. The picture comes from `build.cjs` separately. Never take the sound from a take that was also filmed.
- Re-made with clean sound, pictures unchanged: `xmas-0-zajtra-sa-to-zacina-v2.mp4`, `xmas-par-1-ticha-noc-v3.mp4`, `xmas-par-2-ako-vyzeraju-vianoce-v5.mp4`, `xmas-par-3-dvaja-maliari-v3.mp4`. Each reel's sound is the clean recording sample for sample (checked).
- OPEN: the three picture reels (`xmas-1/2/3`) and the Together reels took their sound from filmed takes too. A picture's music has no score to check against and is not the same twice, so it cannot be measured this way; re-record on his word.

## Three reels for the free days 15, 17 and 19 Dec (12 Dec 2026, v1; he picked all three storyboards: "exactly as shown, these pictures, these painters")
- The storyboards used the landing's stills of the Flight of the Bumble-Bee, so all three reels are that piece (and Clair de lune once). The stills' looks, found by trying: solo painters in `&p=spectral` (Kusama `&p=phi`), the Hokusai × Pollock Genesis in `&p=kontra`. Sound by `sound-rec.cjs` (clean), cuts read from the score (2/4 at 144, a bar 0.833 s: opening run 0–5.0 s, theme from 5.0 in eight-bar blocks, the theme high again from 61.67 s, last note 83.33 s). Tool `picture-play4.cjs` (new shots: `text` with bars, a still as a recording).
- **15 Dec · We didn't pick the painters** `signatura-skladba-si-vybera-v1.mp4` (22.6 s, `week-1-signature.js`): the ✦ Signature. `node signature-traits.cjs <piece>…` reads the cast, style, palette and the seven traits the app computes (its own functions, taken from the source). Bumble-Bee: E .99 B −.49 O −.5 F −.95 T .85 C .58 W −.15 → shown as bars 0–100 %; cast `/play.html?piece=bumblebee&r=7&fs=A&artist=gold&v=4&with=pollock.0&p=harmony`. Clair de lune from its first note: `/play.html?piece=clairdelune&r=7&fs=A&artist=bloom&v=0&with=matisse.1,delaunay.0&p=spectral`.
- **17 Dec · One melody. 100 years of painting** `storocie-malby-v1.mp4` (21.1 s, `week-2-century.js`): the Bumble-Bee from 0, uncut; `artist=gold&v=4` (1907) to 5.0 s, then four bars each: `kandinsky&v=5` (1923), `pollock&v=1` (1950), `kusama&v=6&p=phi` (1965), `pop&v=5` (1982).
- **19 Dec · 5 days to Christmas. No gift yet?** `darcek-na-poslednu-chvilu-v1.mp4` (24.6 s, `week-3-gift.js`): the END of the Bumble-Bee, 61.67 s to the last note; `/play.html?piece=bumblebee&r=7&fs=G&artist=hokusai&v=1&with=pollock.1&p=kontra` forming, then the wall picture `public/landing/trio-1-room.webp` on the closing run.
- Files and storyboards: project files `promo/reels/tyzden-15-19/`.

- **v2 of 17 and 19 Dec (12 Dec, his "all three play the Bumble-Bee, that is not acceptable" and "the sound of the third is weak"):** the storyboards were all made on one piece and he only found out from the sound.
  RULE: reels of one week never play the same piece (the Together reels of that week count too). Already the storyboards are made each on its own piece, and the piece is written in the proposal.
  - 17 Dec `storocie-malby-v2.mp4` (25.7 s, `week-2-century-v2.js`): Für Elise from 0, uncut; painters change where a line starts (5.0, 10.625, 15.833, 18.75), sound ends on the A minor bar 22.5–23.33. Same addresses as v1 with `piece=furelise` (solo painters `&p=spectral`, Kusama `&p=phi`).
  - 19 Dec `darcek-na-poslednu-chvilu-v2.mp4` (21.2 s, `week-3-gift-v2.js`): The Entertainer from 0, uncut; end card on the chord that closes the first strain (18.33), faded before the pickup of the repeat. `/play.html?piece=entertainer&r=7&fs=G&artist=hokusai&v=1&with=pollock.1&p=kontra`.
  - Sound of both from `sound-rec.cjs`, checked with `sound-check.py` (92–100 % of notes within 30 ms). Loudness brought level: all three reels about −16 LUFS (Für Elise +4.6 dB with a limiter). 15 Dec stays v1 (Bumble-Bee + Clair de lune).

## Gift post "A gift you can't wrap" (12 Dec 2026, v1; he picked "reel and picture" from the storyboard)

- Product: gift = Pro for life + AI Pass for 12 months, 19.99 €, in the apps and on the web. The post goes out only when the gift is really on sale; it is not in the reels plan without his yes.
- Reel `darcek-reel-a-gift-you-cant-wrap-v1.mp4` (21.3 s, `gift-card-reel.js`, `picture-play4.cjs`): Gymnopédie No. 1 uncut from the bar at 6.0 s, tune enters at 12.0, card at 18.0, end card at 24.0, faded before 27.0. Sound from `sound-rec.cjs`, notes on time; +4.5 dB with a limiter (about −16 LUFS).
- Painting: `/play.html?piece=gymnopedie&r=7&fs=A&artist=gold&v=1&with=kusama.0&p=harmony` (Klimt × Kusama, Collage). The gift card in the reel and in the stills (`darcek-obrazok-4x5-v1.png`, `darcek-story-v1.png`) is drawn by `card.cjs` in the style of the Appka thread's card A; project files `darcek/web/`.

## Four more gift reels (12 Dec 2026, v1; his order: 17 Dec "No shipping", 19 Dec "For the one", 21 Dec "Forgot a gift?", 23 Dec "In 10 seconds")

- Each has its own piece, never one that plays in another reel of the same week; all play from the first note, uncut, the end card comes where a new line starts and the sound fades there. Sound from `sound-rec.cjs`, checked against the score, about −16 LUFS. The gift card is drawn by `card.cjs` (style of the app's card A) from the reel's own painting.
- 17 Dec `darcek-reel-17-no-shipping-v1.mp4` (18.3 s, `gift-reel-17-no-shipping.js`): Promenade (the storyboard said Liebestraum, but that plays on 14 Dec, the same week). `/play.html?piece=promenade&r=7&fs=E&artist=hokusai&v=1&with=monet.0&p=harmony`.
- 19 Dec `darcek-reel-19-for-the-one-v1.mp4` (20.4 s, `gift-reel-19-for-the-one.js`): Fantaisie-Impromptu. `/play.html?piece=fantaisie&r=7&fs=A&artist=mondrian&v=0&with=kandinsky.3&p=spectral`.
- 21 Dec `darcek-reel-21-forgot-a-gift-v1.mp4` (18.9 s, `gift-reel-21-forgot-a-gift.js`): Beethoven's Fifth; the text "3 days left" fits only 21 Dec. `/play.html?piece=fifth&r=7&fs=A&artist=lichtenstein&v=1&with=mondrian.0&p=kontra`.
- 23 Dec `darcek-reel-23-in-10-seconds-v1.mp4` (17.8 s, `gift-reel-23-in-10-seconds.js`): Liebestraum; the app's own screens in English (`/play.html?piece=liebestraum&upgrade=pro` and `&upgrade=gift` with the name typed, 360×640 at 3×), card painting `/play.html?piece=liebestraum&r=7&fs=A&artist=matisse&v=1&with=delaunay.0&p=spectral`.

## Slovak Christmas greeting "Krásne Vianoce" (24 Dec 2026, v1, waiting for his verdict)
- His words: a Slovak Christmas video greeting from the app, beautiful; "a tasteful mix"; "with Paintiano branding". Not a reel: to be sent to people, nothing published. `paintiano-krasne-vianoce-v1.mp4` (44.5 s), project files `promo/vianocny-pozdrav/` (recordings and tools in `recipe/`).
- Sound (`greeting-2026-audio.py`, recordings by `sound-rec.cjs`, notes on time, −16 LUFS): Silent Night lines 1–4 (score 8.57–23.9 s, F major) → We Wish You, the whole tune (0–10.4 s, C major) → Silent Night from "sleep in heavenly peace" (42.86–59.98 s), which starts on C and comes home to F. A short silence at both joins.
- Paintings (dev cd5e030, `build.cjs`, turned to jpg, drawn by `recipe/pozdrav.cjs`; fusion rules `r=9`):
  - `v1` `/play.html?piece=silentnight&p=xmas&r=9&fs=E&artist=hokusai&v=4&with=gold.0,kusama.0` (NB=40)
  - `v2` `/play.html?piece=silentnight&p=xmas&r=9&fs=E&artist=hokusai&v=6&with=gold.0` (NB=40)
  - `w1` `/play.html?piece=wewishyou&p=xmas&r=9&artist=matisse&v=1` (NB=20)
  - `w2` `/play.html?piece=wewishyou&p=xmas&r=9&artist=kandinsky&v=3` (NB=20)
  - `w3` `/play.html?piece=wewishyou&p=xmas&r=9&fs=E&artist=kusama&v=1&with=delaunay.0` (NB=20)
  - `w4` `/play.html?piece=wewishyou&p=xmas&r=9&fs=E&artist=delaunay&v=5&with=gold.0` (NB=20)
  - `v3` `/play.html?piece=silentnight&p=xmas&r=9&fs=E&artist=monet&v=2&with=gold.0` (NB=40)
  - `e1` `/play.html?piece=wewishyou&p=xmas&r=9&fs=E&artist=raffel&v=4&with=gold.0` (NB=0)
  - `e2` `/play.html?piece=wewishyou&p=xmas&r=9&fs=E&artist=delaunay&v=0&with=kandinsky.0` (NB=0)
  - `e3` `/play.html?piece=silentnight&p=xmas&r=9&fs=E&artist=hokusai&v=1&with=gold.0` (NB=0)
- Finale: the last painting closes into a bauble, 15 baubles cut from these paintings fall into a tree on the melody's notes, the app's icon is the top one, a star, then the greeting and the logo.
- **v2 (24 Dec, his "Rasťo must be there too, and nicer pictures"), the current one:** `paintiano-krasne-vianoce-v2.mp4` (and a lighter `-v2-whatsapp.mp4`); same sound, `greeting-2026.cjs` is now v2. Signed "Rasťo" (Great Vibes) above the logo. A mix of the app's three Christmas pictures (`public/samples/sample-xmas-friedrich|johansen|latour.jpg`, cut to portrait, brightened 1.12 / 1.55 / 1.05) and paintings of the app:
  - `n1` "A takto vyzerá" = Silent Night's own ✦ `/play.html?piece=silentnight&p=spectral&fs=G&artist=gold&v=3&with=kusama.0&r=7`
  - `n2` "Každý tón má svoju farbu" `/play.html?piece=silentnight&r=9&p=harmony&artist=gold&v=5`
  - `n3` "svetla" `/play.html?piece=wewishyou&p=spectral&fs=G&artist=kusama&v=6&with=raffel.4&r=7`
  - `n4` "farieb" `/play.html?piece=silentnight&r=9&p=spectral&artist=monet&v=2`
  - `n5` "hudby" `/play.html?piece=wewishyou&r=9&p=xmas&fs=E&artist=raffel&v=4&with=gold.0`
  - only on the tree: `g1` `/play.html?piece=silentnight&r=9&p=xmas&fs=E&artist=gold&v=2&with=monet.0`, `g2` `/play.html?piece=silentnight&r=9&p=xmas&fs=E&artist=gold&v=3&with=monet.0`, `g3` `/play.html?piece=silentnight&r=9&p=harmony&artist=monet&v=2`, `w1` from v1
- **v3, the joyful one (24 Dec, his "try it more joyful"):** `paintiano-vesele-vianoce-v3.mp4` (42.8 s, and `-whatsapp.mp4`), `greeting-2026-joyful.cjs` + `greeting-2026-joyful-audio.py`. We Wish You whole tune (score 0–10.41, C) → Deck the Halls first line (3.16–9.46, A) → Joy to the World whole verse (2.61–27.36, D). Pictures bounce on the beat, confetti, a red night, baubles drop in and swing, "Veselé Vianoce", signed Rasťo. v2 (calm) stays.
  - paintings: `n1`, `n4` as v2; `w1`, `w2`, `w3` as v1; `o1` `/play.html?piece=wewishyou&p=xmas&r=9&fs=E&artist=matisse&v=1&with=kandinsky.0`; `o2` `/play.html?piece=wewishyou&p=xmas&r=9&fs=G&artist=delaunay&v=0&with=kusama.0`; `o3` `/play.html?piece=deckthehalls&p=xmas&fs=G&artist=kusama&v=6&with=raffel.4&r=7`; tree only: `n3`, `n5`, `g1` as v2, `w4` as v1, `o4` `/play.html?piece=joytotheworld&r=9&p=xmas&fs=E&artist=delaunay&v=0&with=matisse.0`
  - `sound-check.py` can settle one eighth too early on an even run of notes (Deck the Halls: it said −0.025 s, the true offset is 0.17 s). Check the offset by the pitch of one note before cutting.
- v3 was rejected ("that is not ok"; on the card: change both pictures and music, Christmas pictures and one carol whole, no confetti or bouncing).
- **v4 (24 Dec), the current one:** `paintiano-ticha-noc-v4.mp4` (56.4 s; `-whatsapp`, `-bez-zvuku`), `greeting-2026-silent-night.cjs` + `greeting-2026-silent-night-audio.py`. He asked for Tom Waits' recording of Silent Night: not used, it is protected. Instead one whole verse of the app's own Silent Night, uncut (score 8.57–59.98), as an old record: 6 % slower and lower, soft top, small room, light crackle.
  - pictures: Friedrich, Hiroshige (`m4`, crop 560,60,1180,830), Johansen, La Tour, Botticelli (`m5`, crop 130,50,790,880), Gauguin on the tree (`m6`), all from `public/samples/sample-xmas-*.jpg`, finished cuts in project files `recipe/obrazy/`; app paintings `n1`–`n4`, `g1`, `w4` as above.
- **v5 (24 Dec, his "it is not snowing outside, it is raining"), the current one:** `paintiano-ticha-noc-v5.mp4`; v4 with the snow village replaced by the app's rain on the bridge `b1` `/play.html?piece=silentnight&r=9&p=spectral&artist=hokusai&v=3` (NB=30), "Vonku síce prší, no doma svieti stromček.", moving rain over it, no falling snow anywhere (golden dust over the tree).

## Five new reels for 2027 (29 Dec 2026, v1, approved: "Super")
- His words: very attractive, very Gen Z, but for the older generation too, "brand new and disruptive". Five ideas he saw as storyboards, then "show the finished reels". Project files `promo/reels/nove-2027/hotove/`; notes, recordings and tools in `recept/final/` there, tools also in `documentation/reels/2027/`.
- The pieces are NOT in the app: own piano arrangements of public-domain tunes (`mk2.py` writes the MIDI; `prep.py` puts it into the built app in place of Gymnopédie, so app plays and paints it). `srec.cjs` records, `mix.py` joins (about −16 LUFS), `on.py` checks the notes against the finished file (all within 40 ms, 95–100 %).
- Paintings are `/play.html?piece=gymnopedie&…` in that swapped build:
  - 31 Dec `polnocny-ohnostroj.mp4` (24.2 s) Auld Lang Syne, `r=9&artist=kusama&v=5&p=spectral`; one firework for each melody note, in the app's colour of that note.
  - 2 Jan `zvonenie-1902.mp4` (22.4 s) Tárrega's Gran Vals, `r=9&fs=E&artist=gold&v=3&with=kusama.0&p=spectral`; no phone brand anywhere (the ringtone is a sound trademark in some countries).
  - 5 Jan `obraz-ktory-sa-nekonci.mp4` (22.87 s, a seamless loop, no end card) Pachelbel's Canon, `r=9&fs=E&artist=delaunay&v=5&with=kandinsky.0&p=harmony`.
  - 7 Jan `reel-bez-zvuku.mp4` (23.4 s, silent until 11.97 s on purpose) Happy Birthday, `r=9&fs=G&artist=lichtenstein&v=0&with=hokusai.1&p=harmony`.
  - 12 Jan `si-jeden-ton.mp4` (26 s) Offenbach's Can-can, `r=9&fs=E&artist=hokusai&v=2&with=gold.3&p=harmony`; the 3D land is made from the painting for the reel. The storyboard had Vivaldi's Summer; its notes could not be checked, so the piece changed.
- **"First night of 2027" (29 Dec), replaces the lullaby below, waiting for his verdict:** `prva-noc-roka-307.mp4` (27.4 s, 1 Jan at 3:07). Chopin, Nocturne op. 9 no. 2, first four bars, own arrangement (`noct.py`, 138 to the quaver); every melody note lets a paper lantern go over a night lake. Painting `r=9&artist=hokusai&v=4&p=harmony`, states 1–53 with the wandering boat taken out by a median over neighbouring states. A small camera date stamp runs from 12:00 AM and stops at 3:07 AM on the last chord, then grows to the middle, the picture turns by 180° and the digits read LOVE (the colon opens into the V). The stamp is never explained in the captions: keep it that way. Checked: 29 notes, 100 % within 40 ms, −16 LUFS; not heard on a phone.
- **"3:07 am", the lullaby, turned down (29 Dec, his "one more New Year reel with 3:07am built in, in a smart way"), waiting for his verdict:** `novorocna-uspavanka-307.mp4` (23.6 s, 1 Jan at 3:07). At 3:07 the year is 187 minutes old and won't sleep, so it gets Brahms's Lullaby (first eight bars, own arrangement in F, `lull.py`). The clock's 3:07 has exactly 16 lights (5 + 2 + 6 + 3) and the tune's first 16 notes repaint them one by one in the app's note colours; then we go in through the 0. Painting `r=9&artist=klee&v=3&p=spectral` in the swapped build, states 24–29 of 36 (the layout flips at 30).
