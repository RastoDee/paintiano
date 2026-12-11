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
