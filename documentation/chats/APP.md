# Appka — handover (6 Dec 2026)

## 1. What this chat owns

The app itself: first screen, For You, Studio, ✦ Signature, Solo / Fusion (painters) and Solo / Jam (composers), the picture
flow, sound and the piano, share and video, the Christmas season, the Guide and Concept texts, the paywall, licences
and refunds (`07-pro.jsx`, `api/`). Not the painters' drawing code (`02-draw.jsx` —
Maliari), not the store shells (Obchody), not Battle's own repo.

## 2. State today

- App code: dev = main = `2156ef6`, live on paintiano.app (later commits on dev are tests and documentation). `ios` and `android` are level with it. TestFlight: Paintiano and Paintiano
  Beta were uploaded from that state (version 1.4.5).
- Waiting for his eyes on the iPhone (headless Chrome cannot tell): the Greeting video's end card ("Krásne sviatky") on
  iOS; his own photo opening on its ✦; the three-way switch; the swipes on a ✦ in Free; how O Tannenbaum sounds.
- Waiting for his ears: the six carols on the phone's speaker (no distortion at the loud places); the hand-set Signatures
  of the Christmas pictures (Johansen, Hiroshige, Gauguin, Botticelli) — they were set by reasoning, not by listening.
- Reported by him on 5 Dec 2026 and **not reproduced**: a picked Christmas picture "does not start playing by itself —
  sometimes yes, sometimes no". The ✦ part of that report is fixed; the autoplay part is open (see Open).

## 3. How it works

**✦ Signature of a piece (music).** `songSigRef` = the piece's own look `{keys:[painters], ph, mode}`. `_applySig()` puts it
on; `sigActive` / `sigActiveRef` say it is on. `sigPrevRef` = the look before the ✦ (what ✦ off returns to), `sigOwnRef` =
his own look carried across pieces. A **latch effect** lets the ✦ go as soon as painter, stage, variant or palette differ.
`_sigOff(held)` goes back to `sigPrevRef`. Painters: `style` (the first one), `painterStage` (the guests), `jamOn` (Fusion
on), `jamAll` + `jamPins` + `jamFixed` (the draw, the gold pins, the 📌 lock), `fuRoll` (a fusion's rolled variants).

**✦ Signature of a picture.** The mirror: `imgSigRef`, `_applyImgSig()`, `imgSigActive`, `imgSigPrevRef`, `imgOwnRef`,
`_imgSigOff()`, `_imgSigRelease()` (unseats composers who are locked or not in his Setup). Composers: `imgComposer`,
`composerStage`, `crOn` (Jam session), `crPins`, `crFixed`, `composerDice` (true = white, drawn).

**The Signature tables (`05-main.jsx`).** `SIG_CURATED` — one line per built-in piece and carol:
`{keys:[painters], ph, phs:[each painter's variant], mode:<palette>, fs:'A'|'E'|'G', rv:7, sd:0}` (`fs`: A Collage,
E Synthesis, G Genesis; `rv` the fusion rules' version; `sd` the seed). `ISIG_CURATED` — one line per built-in picture, by
its title: `{keys:[composers], fms:[each composer's form, 0 or 1], fs, mode}`; in a Synthesis the first composer is the
ground (the accompaniment), the second the tune. A user's picture gets its ✦ from `_isig5Rank` (pixels only).
The covers in the Music sheet (`public/studio/p<i>.webp`) are pictures of the eleven pieces' Signatures:
`check-paintiano.js` refuses a build whose `SIG_CURATED` line differs from `sig-covers.json` — re-make the cover, then
`node check-paintiano.js --covers-made`. The carols' covers (p11–p16) and the first screen's carol pictures
(`x11`–`x16.webp`) are guarded by `carol-covers.json` (12 Dec 2026): a carol whose notes or ✦ change fails the check until its
covers are painted anew FROM THE APP at an iPhone's size (393×852, ✦ on, the piece played to the end, the canvas cropped; 3:4 middle
for p, the whole canvas for x), then `node check-paintiano.js --carol-covers-made`. Picture covers are `c<i>.webp`.
12 Dec 2026: the carol pictures stay the original ones (re-made ones were taken back on his word: a painting's layout depends on
the canvas size, and pictures painted in a 360×640 browser did not match his iPhone, the originals do). We Wish You is red again: the carol fix of 6 Dec tipped its most-heard
note from C to G and Haring's ground (the tonic's colour) went gold; its MIDI now names its home note C in a silent meta event
(FF 7F "PFtn" + pitch class, read by parseMidi → the first chord's `_tn` → `_kd2Analyze`'s tonic). The notes are unchanged.
Later on 12 Dec (his pick "only the 3 that differ"): Jingle Bells, We Wish You and Deck the Halls got new covers painted by the app at
iPhone size — their originals were painted from the notes before the 6 Dec fix. Silent Night, O Tannenbaum, Joy to the World kept theirs.
FREE + ✦ (12 Dec 2026, his word): ↑ (or a palette) from a piece's ✦ fusion changes the colours only — the painting stays the ✦'s (its
address goes on as the fusion's own, `_setFuRoll(_sigPin(s))`, and the Free cap of 2 variants does not touch it), the ✦ mark goes.
Before, the same painters came back as another painting (Free's 2-variant cap re-read their variants). Pro is unchanged.

**The picture's ✦ latch — two traps that cost a day (5 Dec 2026).** (1) The latch lets go when composer, stage, form, palette
or play mode differ from the ✦. He keeps a **gold palette** (`paintiano_pal_gold=1`), so a ✦ whose palette is not his was
let go the moment it was put on — on his phone only, never in a clean test profile. Since then a gold palette kept over a ✦
counts as the ✦'s palette (in `loadImage`, before `_applyImgSig`). (2) The cast of the picture before must not be read as
"his gold composers": `_sigCastHeld` in `loadImage` recognises a stage that is only the previous ✦'s cast and clears it.
`imgSigAwayRef` remembers a ✦ left by changing the view (Music ↔ Image) so that coming back puts it on again.

**The carols (`03-i18n.jsx`, `XMAS_B64_*`).** Real-time MIDI (960 ticks a second, no tempo map), written by a generator
— not edited by hand. Each carol has a style of its own: Silent Night a nocturne, Jingle Bells a rag, We Wish You baroque,
O Tannenbaum a salon waltz, Deck the Halls an étude, Joy to the World a hymn. Two limits found by measuring: nothing under
A2 except a last chord, and the summed level in the app's piano stays under full scale (about 0.75 at the loudest place) —
the first versions distorted on the phone. What is left of the generator is on his PC in `_work\xmas\` (the six `.mid`
files as in the app, their notes as JSON, the last arrangement script); the core script and the piano emulator used for
measuring were lost with a sandbox and are rebuilt when a carol is next changed.
**The carols mended (6 Dec 2026, his word: "väčšina z nich je falošná").** Three causes, all in the five carols other than
O Tannenbaum (left as it was, at his word): (1) grace notes — the app groups notes that start within 55 ms (`CWIN`) into one
chord, so a grace note 44–52 ms before its note was struck WITH it (Eb+F, G#+A) and pulled the beat early; and every note rings
at least 1.5 s, so an upper grace over a held note (We Wish You, every bar) rang against it. All 76 are gone: no carol may have
an ornament. (2) Wrong notes in the accompaniment: a bass run struck against the oom-pah (Jingle Bells), scale runs through the
held chord (Deck, Joy), passing tones struck with a semitone or a seventh in the left hand, the D of "happy NEW year" on C
(now G), "good ti-dings for Christ-mas" one note a syllable. (3) The 1.5 s tail is a pedal held through the whole piece:
where chords change every beat, the last one rang under the next. The carols now carry the sustain pedal (MIDI controller 64,
lifted where the harmony changes); `parseMidi` reads it and `pfPedalTails` (`01-core-head.jsx`) gives each note its own tail
(`n.tl`, used by `playNote` and `renderAudioOffline`). A file without the pedal plays as before. The mending scripts and the
before/after recordings (made with the app's piano samples, outside the app) are on the project files under `appka-koledy/`.
The note changes are small; the first screen's carol pictures (`x11`–`x16`) and covers were not re-made. On main `96fec5d` (his "Y", 6 Dec 2026), `ios` and `android` level with it; the 1.5 store builds 812/813 and Android 422 still have the old carols. He listened to the new recordings and approved them ("Nové sú super", 6 Dec 2026) — the pedal and the no-ornament rule stand for every carol.

**Internal traffic.** A device with the hidden tools unlocked (the "Paintiano" wordmark held about a second, then the code:
`paintiano_hid_ok=1`) sends `pf_internal:true` with every PostHog event — registered in `play.html` and `index.html`
right after `posthog.init`, and in `05-main.jsx` when the tools are unlocked. The PostHog project's internal-traffic filter
leaves those events, `vercel.app` and `localhost` out, and is on by default in new insights.

**The hidden tools' code is checked on the server (6 Dec 2026).** The repo is public, so the app holds nothing about the code: the four digits go to `api/hidden.js`, which compares them with `PF_HIDDEN_CODE` in Vercel (set by the owner; never in the repo) and gives back a device token (`paintiano_hid_tok`, an HMAC of the code with a server key). On every start the app asks about its token again; a clear "wrong" locks the device (offline or a missing variable keep it as it is). So a new code in Vercel locks every device unlocked with the old one, and `paintiano_hid_ok=1` set by hand opens nothing. The server allows 10 code tries per address in 10 minutes; the app still stops for 24 h after 5 wrong ones. The old code's hash stays in git history: that is why the owner chose a new code. The variable is set in Vercel; main 887d57ab answered from the server, and he confirmed the new code works on paintiano.app (6 Dec 2026). The store apps get it with the next 1.5 builds (`ios` / `android` already level). Battle (`paintoff`, private) still checks the old code in its own client. Still open: in the Atelier, 4 taps on the wordmark switch the POSTER maker on without any code (`_pmLogoTap`) — not changed, waiting for the owner.

**Free has no Ensemble.** `ensembleActive` is false, so `jamOn` / `crOn` never turn on. A ✦ with several painters still
paints as a fusion: the stage is up with no Fusion behind it. That state is the source of most Signature bugs — check
every change in Free.

**Swipes in the Studio.** `_stNext` (↑), `_stPrev` (↓, through `stLookHistRef`), `_stVariant` → `_variantNext` /
`_variantBack` (← →, through `varHistRef`; pictures: `_jamVarStep`). `_stLookNow()` / `_stLookApply()` save and restore a
whole look; `_stHoldOk()` decides which earlier looks ↓ may return to.

**Season.** `pfXmasSeason()` (`03-i18n.jsx`) is true from 1 to 26 December. `play.html` sets `window.__pfXm = {on, c}` in
its head script (`c` = which of the six carols, counted in `localStorage.pf_xm_n`). The carols are built-in pieces 11–16
(`PF_XMAS_PIECES`), the Christmas pictures sample pictures 11–16 (`PF_XMAS_IMGS`); the piece of the day and today's three
are drawn only from the first eleven (`PF_CORE_PIECES`, `PF_CORE_IMGS`). `_dayOf()` gives the first three one day and the
other three the next (`xmasPieces`, `xmasImages`), the same on dev and on the live site. **All six at once (6 Dec 2026, his word):** through the whole season all six carols and all six Christmas paintings are offered (`xmasPieces` = `PF_XMAS_PIECES`, `xmasImages` = `PF_XMAS_IMGS`), no longer three a day. **Christmas first (6 Dec 2026):** the first start in the season (`pf_xm_hi` = the year) opens on the Christmas first screen even when a painting left under 30 minutes ago would come back ("where you were"), and forgets that painting; later starts resume as before. His report: after an update from Google Play his friend landed in her unfinished painting and never saw Christmas. Reaches store users with the new 1.5 build. **New version ↻ (6 Dec 2026, his pick A of three):** in the store apps a round gold ↻ with "Nová verzia" (9 languages, `updNew`) stands top right on the first screen only, while the App Store / Google Play has a newer version than `PF_APP_VER` (05-main.jsx, now '1.5'); a tap opens the store. The store versions come from `/api/app-version` (Apple lookup, Google Play production track, kept an hour). **Obchody raises `PF_APP_VER` with every new store version**, or users of that version see ↻ forever. Versions before this 1.5 (his word: the 1.5 waiting for review was pulled and replaced) cannot show it. `PF_XMAS_LOOKS` holds the
paintings he picked for each carol's opening (always painted with seed 0), `PF_XMAS_PAL` the Christmas palette. The Greeting ("Pozdrav") video is in
`05-main.jsx` (`PF_XMAS_TAIL`, `PF_HI_*`, `_vidStart`, `_vidStop`, `_pfWkRec` for the iOS recorder).

**The piano's sound (14 Dec 2026, his ask after a Synthtopia reader wrote "it just does piano sounds").** He heard 8 samples (Gymnopédie) and picked all of them, A and B, "it must be good"; then the place: its own tab **Sound** next to Music · Image · Look (variant 1, not a row in Look). Eight sounds: A the same piano (Piano, Hall, Soft, Lo-fi, Echo), B another instrument (Piano + pad, E-piano FM, Synth). Engine in `01-core-head.jsx` (`PF_SOUNDS`, `_pfSoundChain`, `pfPiano`): the samplers play into a bus, the bus through the chosen chain to the speakers; one choice for the whole app (`pf_sound_v1`), taken by every piano built (live, Audio / Story + sound offline render, the video records the destination); `_pfSoundSet` switches the live pianos at once, the old chain rings out and is disposed. Rooms are convolution with an impulse built in code (seeded, no file). Levels: every sound measured to the plain piano's loudness (Gymnopédie −21 LUFS, Entertainer −15.5); all but Piano end in a limiter at −1 dB (a loud piece peaks ~1.0 as the plain piano does). Synth voices take the note's own length (5th argument `raw` of `triggerAttackRelease`). The Sound tab: round discs (as the composers' in Settings), the playing one gold with ✓; a pick while stopped plays a short chord. Four tabs: icon over word, 11.5 px, so Compositeur fits on 375 px. Free and Pro alike (no price decision taken). Guide: card `st_sound` (+ more cards in Create); the Guide's screen shots (public/guide/shots) still show three tabs. Not checked on a phone: how the sounds sound on the iPhone speaker, CPU of E-piano / Synth on a weak Android. Samples: project files `appka-zvuk/`.

**The sound, version 2 (14 Dec 2026, the same day).** His words: a sound of his own with settings; then "no Vlastný: Piano, Synth, Pad, E-piano and the trimmers"; every setting must come back to its own state with ONE tap (no double tap, "nie 4-krát"); "pretrimerované a prebatonované, nejde to cez gestá?"; echo apart from the room but no slider; "1" = echo by holding the dot; "Daj plný organ" (a real pipe organ, VCSL CC0, not synthesis); "dajme preč pad"; "Y" to removing the discs Hall, Soft, Lo-fi, Echo, Piano + pad. Now: four instruments (Piano, E-piano, Synth, Organ) and one surface (`PfSoundPad` in `05-main.jsx`): one finger drags the dot, across = colour (← lo-fi: low-pass down to 2.4 kHz, high-pass, tape wobble · bright → a high shelf), up = room (dry … cathedral: wet 0 … 0.75, 1.5 … 6.9 s); held still 0.38 s, rings grow = echo (0 … 1 in 2.6 s, then from none again). Each instrument keeps its own place (`pf_sound_v2`); a tap on the gold instrument = its own place (`PF_SND_DEF`). The Piano in its own place is today's piano exactly: no chain at all (`plain`). The old `pf_sound_v1` becomes a place (`PF_SND_V1`, Hall = y 0.83). Live moves change the chain's parameters without a rebuild (`setTone`, a new room impulse only when the room changes by 0.3 s, debounced). Levels (`_pfSndLook().trim`, measured, Gymnopédie −21 LUFS ±0.3; the cathedral with full echo +1.6). The organ: `public/organ/` 21 notes (manual 3, open stops, 8 s, 128 kb/s, named one octave up from the VCSL files: their C3 is middle C), 2.7 MB, fetched only when picked, cached by the service worker (`pf-organ`); an offline render waits for it. Guide `st_sound` rewritten in 9 languages. Candidates heard and not taken: music box, vibraphone, synth organ, harpsichord (VCSL French), quiet organ. Then his words "tie plochy sa budú otvárať len vtedy, keď sa urobí nejaké gesto … lebo by to strašne zmenšovalo ten kanvas": the surface is shut by default; HOLD an instrument (0.45 s) = it plays and the surface opens under the discs, the gold one held again shuts it; a tap stays as it was. Look's tone surface (thread "Appka — tón paliet gestom") opens the same way. His "pridať ten vibrafón ako 5. inštrument": the VCSL vibraphone (CC0, soft mallets, 2 strengths, 11 notes, `public/vibes/`, 2.1 MB, fetched when picked; notes under F3 go an octave up). His iPhone did not keep up at the most room + the most echo: the room is at most 6 s (as the Hall he heard), the echo at most lower (wet 0.25), the wobble, the echo and the room are taken out of the path while unused, the room's impulse is rebuilt only when the finger is up. Echo by holding: past the most it drops to none and stays there 1.2 s (his words: else the no-echo state is never hit), then grows again. 18:04 his words: the cathedral is not heard with Synth and E-piano, it should be recognisable on every instrument but not over the edge. Cause: a comment put on the same line in `_pfSndLook` (f8a46d3d) swallowed `pre`, `ew`, `fb` — the room's impulse failed (NaN) and the echo was off, so the surface only changed loudness. Fixed; the extra level that had been added for it taken out; a held-note instrument is taken down a little in a big room (`C.roomLvl`: synth 0.3, organ 0.4, E-piano 0.15, others 0.12). Check after any edit there: render y 0 and y 1 and compare the tails. Not checked on a phone: the finger on the surface, iPhone speaker, the organ's download on mobile data.

**The E-piano is a real Rhodes (14 Dec 2026).** His words: the FM E-piano and the Synth do not please him, he wants real recordings like the organ and the vibraphone; he heard Rhodes, Wurlitzer, CP80, FM piano, Clavisynth ("otrasný"), Pianet; his "1" = Rhodes; "musí byť trošku hlasnejší … mám naplno telefón". The Synth stays as it is (his pick "Nechať dnešný"; no free analog-synth multisample with an app licence was found). `public/rhodes/`: jRhodes3d by Jeff Learman (1977 Rhodes Mark I, CC BY 4.0 — credited in `public/terms.html`, 9 languages, with the VCSL organ and vibraphone), 15 notes F1…C7 in layers 2 (soft, gain < 0.55) and 4, mono 96 kb/s, 2.3 MB, fetched when picked (also in Free). For the phone's speaker: high-pass 90 Hz, +4 dB at 2.5 kHz, compressor 3:1 at −20 dB, light chorus; `RH_GAIN` 0.32 = The Entertainer −13.1 LUFS (piano −15.5), Gymnopédie −15.4 (piano −21: the Rhodes rings longer). Not checked on a phone: the loudness from the iPhone speaker.

**Six instruments (14 Dec 2026, his "Y").** His words: "urob šestku … toho najlepšieho … best reprezentatívne". Piano, E-piano (Rhodes), Synth, Hammond, Organ, Vibraphone; Free = the first three, Pro = Hammond, Organ, Vibraphone (`PF_INST_PRO`, the paywall's "+N" counts it). Not taken: Clavisynth, Wurlitzer, CP80 (close to the Rhodes). The Synth is now a classic analog one (his "keby znel ako klasický analógový"; his pick Moog; then "s 3 oscilátormi, ale tak, aby to bolo OK"): `fatsawtooth` ×2 in one voice (one filter for both) + a square an octave below, resonant 24 dB low-pass with its envelope, a little drive; 16 voices. The Hammond is built, not sampled (no free recordings may be shipped; a tonewheel organ is sine waves): one voice on the octave below with partials 1, 2, 3 (drawbars 16' 8' 5⅓'), third-harmonic percussion, Leslie (vibrato 5.8 Hz, tremolo 0.8 Hz across the sides), a little drive. Levels (The Entertainer): Synth −14.5 LUFS, Hammond −13.7, Rhodes −13.1, piano −15.5. Discs 48 px, labels 10 px in six columns (Syntetizátor must not touch Hammond). Not checked on a phone: the load of the Synth and Hammond on a weak Android, the sound from the iPhone speaker.

**Names (14 Dec 2026, his words).** Discs: Klavír · Rhodes · Analog · Organ B3 · Organ · Vibrafón (keys `sx_ep`, `sx_synth`, `sx_hammond`, 9 languages). Rhodes stays a brand name because the sound is recordings of a real Rhodes (credited). Moog and Hammond are trademarks and ours are imitations, so no brand on them: "Analog" and "Organ B3" (his pick: "orgán B3 … nebude také nebezpečné").

**Organ B3, faithful (15 Dec 2026, his pick B "najvernejší pre špecialistu").** Registration 888000000 (16' 5 1/3' 8'), soft fast 3rd-harmonic percussion, key click (one pink-noise voice per chord), Leslie at the slow speed as two rotors split at 800 Hz (drum: tremolo only; horn: tremolo, pan, small pitch bend). The old 5.8 Hz vibrato on everything sounded out of tune and is gone. HM_GAIN 0.33 = same loudness as before (-16.4 LUFS in Deck the Halls). Samples: project files appka-zvuk/organ-b3/. Same evening on his iPhone: "puká to tam, praská" → the key click is gone again, tones start in 10 ms and end in 80 ms, the percussion starts in 4 ms (sample E).


**Atmosphere and Melody over "Who plays" (15 Dec 2026).** His words on a screenshot of the Composer tab: "Je to strašne prešpikované … najmä čo sa týka tej atmosféry a melódie. Kľudne si otvorme, ako to bolo, ten ďalší riadok." One action beside "Who paints" / "Who plays" (Show, Hear image) stays the small circle there (his "2" of 14 Dec); two or more (a picture's Atmosphere and Melody) are the row they were before 14 Dec: round icons with a small label OVER the "Who plays" line (`_bar(true)`, `.pf-pnl-acts`). A first try put them as pills under that line; he: "Toto si dal opačne, daj to tak, ako to bolo pôvodne." Lesson: "as it was" means the earlier layout exactly — look it up in the history, do not redraw it.

**AI tile beside Sound, Hear / See as a line (16 Dec 2026, thread "Appka — dlaždica AI vedľa Zvuku").** His words: "vedľa soundu ďalšia dlaždica AI, tam atmosféra a melódia, otvorí sa podobne ako zvuk, užšie" — his "2": while a picture plays (Atmosphere and Melody exist only there, not in AI Compose) a fifth tab AI (pink swatch, word AI/KI/IA) opens a short panel like Sound: two round discs, the one that plays gold with ✓, 🔒 once the shared free try is used. The row of the two over "Who plays" is gone; taps are the same _atmoTap/_melodyTap, so Free / Pro / AI Pass gates are unchanged (his condition). The panel is its own piece (_aiPane), not Sound's _sxPane, which the Platňa branch reuses. Five tabs: .pf-pnl-tabs.four.five (10 px words, ⋯ 34 px; "Compositeur" whole from 320 px). Then Hear / See: he found the small capital "HEAR" beside "Who paints" not matching the tiles, not into ⋯ ("important, the bridge"), his "2": a whole line under the tabs, drawn like them (.pf-hear-ln, "Hear image ›" / "See music ›"), still only once the piece has played to its end.

**◐ Tone, one for the whole app, and Show off "Who paints" (15 Dec 2026, thread "Appka — tón pre celú appku").** His words: the pad under the 12 notes' colours, tinted by the chosen note, "evokuje, že každú farbu si vieš nastaviť a jej tón" — but the idea was one tone for the whole app. His own design: the palettes' row shows each wheel with its name under it (white; the chosen one white or gold as its ring), no big name on the left, and a sixth round button ◐ "tón" (a dark disc, gold ◐, his "2"). As the Sound tab: closed, a tap or a hold opens the Tone pad right under the row; open, a tap = the original tone (pure), a hold shuts it. No small home ring on the pad ("Malé koliečka. Žiadne."). The pad shows the painting itself as seen when it opens (`tnImg`: every layer over the painting's place, a picture's photo too), saturated left → pastel right, its upper part greyer when the music is quiet. Holding a palette shows only its notes' colours (no pad, no gold note); hint "Podrž paletu = farby tónov". Show: the gold wheel by "Who paints" is gone (his "1"); Show is a round button in ⋯ (after Home, while a painting plays) and stays in full screen. Sketches: project files appka-ton/cela-appka/, appka-show/navrh-show-v2-1-2-3.png.

**The palettes' tone as a pad (14 Dec 2026, thread "Appka — tón paliet gestom").** His words: "Real, Pure a Pastel sú už len výsledky nejakých nastavení … tie by sa mali nastavovať, nie konkrétne tóny"; "Tie tóny môžeš vyhodiť" (his yes to removing the three tone buttons); the pad shut by default and opened by a gesture, as the sound's; "vyber si nejakú farbu": the pad in ONE colour, the note picked above it with a fine gold ring, another note tapped = the pad in its colour; across continuous saturated → pastel; up "podľa hlasitosti", down "stále rovnaké"; the original marked exactly as on the sound pad (thin gold ring, no icon — "preikonované"); back to the original = tap the gold colour again (no tap on the pad). Approved picture: project files `appka-ton/navrh-ton-v13-modra.png`; then "Y". Now: hold a palette (its 12 colours, as before) or hold ✎ Custom (the editor) → `PfTonePad` under them. The model: two numbers in the old `tone` string — `_toneXY` / `_toneKey` in `05-main.jsx`: `pure` = (0,0) the original, `pastel` = (1,0), `real` = (0.5,1), any other point `x0.62y0.30`; so Favorites, looks, links (`&t=`) and `paintiano_tone` keep working and old ones paint as before. In `_gcMake` the pastel sibling's share is `(1-y)·x + y·((0.85 − 0.75·energy) + (x − 0.5))` (exactly the old Real at (0.5,1)); `_setMixOn(y)` in `02-draw.jsx` is now a number: the Mosaic's and the note names' quiet notes lose colour by that much (the browns of Real). The pad's upper part moves with the chord playing now (`_pfLiveE`, from `chords[disp-1]._E` or its velocities); still when nothing plays. Removed with his yes: Settings → Tone and the tone chips over the canvas (left as `false &&`), the Setup tour's tone step, the old fallback to the tone ticked in Settings. Grey hint under the palettes: "Podrž paletu = dolaď tón". Guide (`st_look`, `setup`, the short cards) in 9 languages. Not checked on a phone: the finger on the pad, how the moving top looks on an iPhone. Fix the same day (his "naopak", screenshots with Matisse and Harmony): the painters that push every colour to full saturation (Mondrian, Rothko, Matisse, Kusama, Haring's pigments) ignored pastel, so only the hue shifted; now `_setSoftAmt(x)` in `02-draw.jsx` holds their push back by the pad's left-right (`_soften`, `_mtPastel`, `_hgPastel`, `_mdSnap`); at x = 0 nothing changes (the painting guard is level). His word: no Done button under the palette's colours or the Custom editor; a tap on a palette (or on the head of the view) closes it. Second fix (his "Z modrej je červená?", Matisse Polynesia): a chord's colour is an average of its notes, and the soft average drifted in hue, so Matisse snapped to another paper; `_picChord` now keeps the hue the chord has in Pure (`_gcPureNow` makes gc give Pure) and the tone moves only saturation and light; Matisse judges its papers' darkness before the pastel lightening (`_mtRaw`). Show / Hear image / See music / the AI toggles (his "2", 14 Dec 2026): no row of their own any more — small circles with a tiny label right after "Who paints" / "Who plays" in the look tray (`whoSlot`, `.pf-who-a`; short labels shHear/shSee). Free and Pro of the new sound (14 Dec 2026, his "1" and "Y"; "Nenechal by som ho ani skúšať"): Free = Piano, E-piano, Synth in their own sound and the Tone pad; Pro = Organ, Vibraphone and the fine-tuning (the surface, the echo). `PF_INST_PRO` + `_pfSndSetFree` in `01-core-head.jsx`: without Pro `_pfSndCur` plays a locked choice as the plain piano and every instrument in its own sound, the stored choice stays for when Pro comes back. In the Sound tab Free sees 🔒 on Organ and Vibraphone, the hint ends in 🔒, and a tap on a locked one or a hold on any opens the paywall at its new section "+2 instruments and a fine-tuned sound" (`PwSound` in `07-pro.jsx`, `ctx {k:'sound'}`, a live surface: the dot wanders, the echo rings). Landing prices: n_f4 / n_r4 in 9 languages. Guide: a 🔒 Pro line in the Sound card.

**The piano on slow phones (12 Dec 2026, his report: on a weaker Android the piano drags, loses tempo, notes pile up and skip; his iPhone 16 is fine).** Cause, measured headless with the CPU slowed: not the piano or the number of voices but the step loop — every chord repaints the picture and the lit keys, and when that takes longer than the gap to the next chord the timers come late (Flight of the Bumble-Bee at 3x slower CPU: 3 notes/s instead of 14). Fix (dev a5637a1, his Y): the step loop counts chords whose timer woke at their moment; 8 of the last 40 (after the first 3 s, page visible) switch the device for good (`paintiano_steady`) to the steady player: notes scheduled `PF_STEADY_LEAD` 1.2 s ahead on the audio clock, picture and keys redrawn at most every 180 ms. No note is removed; a phone that is never late keeps the old loop. `?steady=1/0` forces it for tests; PostHog event `steady_player` counts the phones that switch. Measured after: 12.6 notes/s at 3x, 9 at 6x. Only the music step loop (not the picture-to-music loop). If a slow phone still crackles, the next step he was offered is shorter ringing tails there. Android 487 built for him to test.

**The sound on Android (10 Dec 2026, his report: a tap on the first screen opened For You silent, with 🔇, the music came only with a
second tap).** In the Android app's WebView the AudioContext is `running` from the start: it needs no waking. The iPhone's waking tricks
(`wakeAudio` / `unlockAudio`: suspend → resume of a running context, the double cycle and the rebuilt context after a return from the
background) put it to sleep there: For You's start retries call `wakeAudio` while the piano is still loading, so the resume came outside
the tap. Since then those tricks run on iOS only (`_pfAudioIosFix()`); elsewhere the sound is only resumed when it really sleeps.
Checked in an Android emulator (API 34, the debug APK with a logger of the AudioContext): no suspend after the fix, For You plays on the
first tap. The probe workflow lives on the thread branch only (`.github/workflows/emu-probe.yml` there), not on `android`.

**Android Back and share (10 Dec 2026, his pick "1 a 2" after the Android/iOS audit):** the Android shell sends a window
event `pfback` on the system Back button (MainActivity, OnBackPressedCallback). 05-main.jsx `pfBackRef` closes the topmost
thing (paywall, legal, reader, menus, drawers, Studio sheets through `stBackRef`), else leaves For You for the first screen, and
on the first screen calls `Capacitor.Plugins.PfNative.leave()` (the app goes to the background, it is not killed). The Android
WebView has no `navigator.share`: the `android` branch polyfills it in `scripts/ios-web.mjs` through the native plugin PfNative
(system share sheet with an extra "Save to gallery" entry, 9 languages, files saved to Pictures/Movies/Music/Paintiano).
The web and iOS never get `pfback`, so nothing changes there.

**PARKED (16 Dec 2026 21:24, his word):** the Platter's architecture "fails, is built upside down"; it is parked and work goes back to improving the interface of the running app (dev). All Platter code stays on branch `claude/project-thread-qvu7st` (last 6aa33692: a finger on the discs turns the record, the edge band only to a disc's upper third, no iPhone panning on the edge drag; not in any Beta, last Beta 1033 from 1a52ca99). Nothing of it goes to dev without his yes.

**The Platter (Platňa, 14 Dec 2026, his "5", "Začni to robiť, prerob to celé v deve"):** on a phone in portrait, once the Studio
has a painting, its controls lie on one turning record at the bottom (mockups: artifact XM5xn4tfA1Bd9CLzsMm3Gp, project files
appka-ui/platna/v3/). It is the look tray itself, worn differently (`pf-plat` + `pf-plat-look|pal|snd` on `.pf-strip-grid.pf-tray`,
CSS `PLAT_CSS` in 05-main, head `_platHead()` in the ✦ Change block): the same buttons, taps and holds as before. `_platOk` /
`_platShow` decide when it shows; it opens by itself (stChg 'paint') and a tap beside the painting does not close it. The faces
(palettes, instruments) are laid on the arc by an effect that writes `--py`/`--ps`; the big name under the record is the face in
the middle while it turns, the chosen one(s) once it stands. Rim: Pre teba · Štúdio · Battle (Battle only when `_btlOn()`); the old
top tabs, ⌄, and the bottom bar (♥, title, share) are off on the platter (♥ = two taps, share in the circle). Hold the name (or the
middle face in Solo / ✦) = the circle: Maliari/Skladatelia, Paleta, Zvuk, Show (when the painting can be heard / seen), Zdieľať,
Viac. ••• (top right) and Viac = one sheet with Music, Image, This painting and Mine · sound · clear · home. The line under the
name (song · Signatúra/Sólo/Fúzia) tapped = today's Music / Image panel. Full screen (spread) lets the painting lie under the
record; a second spread (quiet) hides the record. Name size (his picks 15 Dec): 22 px on the record (20/17/15 for long names), 15 px in both spreads like the For You title. Since 15 Dec (his pick) the first spread shows a small record at the foot (`pf-plat-mini`, scaled .58, no chips, no song line) and the second only the name and song (`pf-plat-q`; a tap on it = back to the record). For You is unchanged. A phone now starts on the record (no spread) by default. The record comes from step 1 on (his "1", 15 Dec): a newcomer's Studio and For You's rim already wear it; step 0 (the first minute's coach) keeps its own screen. First time on the record (`pf_plat_hint_v1`): it turns one face on and back by itself and the name pulses in a gold ring with "👆 Hold" (`platHold`, 9 languages); the first touch after that, or opening the circle, ends it for good. Landscape, Compose and Mic keep the old UI. The empty Studio (after ✕ Clear, `_platE`) shows the songs' record only (Dnes · Vianoce · Moje · Vytvor · Obraz), no circle and no way to painters; a pick paints and the record turns back to the painters. Naming rule (his):
where a new name would be needed, use the one the app already has. Translations of the new words were left for after his test
(SK + EN written, the rest filled plainly). Still to do after his test: the songs as a record (today the panel), Pre teba's own rim. On the record the palettes' row ends with dev's ◐ Tone (15 Dec): its pad opens under the record, the big name reads "Tón", Back or "‹ Maliari" shuts it; hold a palette = its notes' colours only.

**Platter, 16 Dec 2026 (branch `claude/project-thread-qvu7st`, Beta 1029):** holding the name opens ONE record (his "1"): ◐ Tone
at the far left, the palettes, a gold divider in the middle, the six instruments; the palette in use stands just left of the
divider, the instrument in use just right, and the name reads e.g. "Harmónia · Klavír". The Painters · Palette · Sound record is
no longer opened; a tap on the name goes back; holding an instrument opens its fine-tuning (Free → Pro). Pictures: the AI disc
among the composers answers a tap while the picture plays (it stops it and AI composes), shows "1 try" while the free try is
left, and its name is **Sir GawAIn** (his pick, the same in every language) with the gold "AI composer" above it. While a picture
plays the left corner is a purple **AI** ring (no fill; pale when off, brighter when on; Share again once it has played); a tap
shows Atmosphere · Melody in the row of Signature · Solo · Jam (the right corner swaps them back). Atmosphere and Melody are also
in •••. Everything AI is drawn in the pink-violet AI colour. The Signature star in the right corner is 17 px (was 22).
The piece's progress is only a small gold dot riding the record's gold edge (his word: not green, no line); only a finger drawn
along the edge seeks, a tap on the edge does nothing except on Pre teba / Štúdio, which switch (his pick of four, 16 Dec 2026).
The edge's band reaches down to the discs' middles: a drag from a disc's upper half seeks, from its middle down it spins (a tap
still picks the disc). In the first spread the dot rides the small record; in the second the bottom line is thin gold with the dot.
Music and pictures share ONE record (his Y, 16 Dec 2026, so it is not empty after Christmas): Vybrať skladbu · Ukážky · Vianoce,
♥ Moje in the middle as the divide (my music and my pictures), then Vianoce · Ukážky · Vybrať obraz; a gold HUDBA / OBRAZ above
the name says the side. The Studio's top on its own is gone (his Y, 16 Dec 2026: four discs were weak): Mikro · Komponovať
open the music end of this record and ✦ Nálada z obrazu closes the pictures' end; this record is the top (a tap on the name stays).
Compose and the Mic sit on the record too (his Y, 16 Dec 2026): no ⌄ and no top tabs; the record's gold edge with Pre teba /
Štúdio on its rim lies behind the Mic's Zmeniť · REC · Kamera (labels gone) and behind Compose's ♥ · share above the keys;
the name (gold HUDBA, then Mikro / Komponovať) replaces the palette, and a tap on it goes one level up, to the one record.

## 4. Decisions (his rules as they stand on 6 Dec 2026)

Superseded rules are left out. When he decides something new, change the line here the same day.

**The four places**
- **Silent first screen:** no tabs, no menu, one action — a tap starts For You with sound on the painting shown. Left alone it
  goes full screen by itself. The opening is one piece: first its Mosaic, then painter after painter takes it over.
  The very first picture of the app is the wordmark "Paintiano" with "PAINTINGS, PLAYED" under it (English in every language).
- **For You:** the app chooses, nothing can be chosen there and no panel opens. ↑ brings something completely new. A tap on
  the title takes the painting into the Studio. ← → on the title = another random piece / the one before. ↓ from its first
  painting, or a tap on the lit For You tab, goes back to the silent first screen. His own music and pictures are in its draw.
- **Studio:** his choices. A tap on the title opens the one panel (Music · Image · Look). There is no "Change" button anywhere.
- **Home card:** his waiting painting with its Music / Image label and the Paintiano ⌄ menu. Only a tap works there (into the
  Studio, stopped). No swipes. A For You painting never lands on it.
- A new painting plays at once; the same painting moved between tabs keeps play / pause; opening the app never starts sound.
- Cancel in a picker goes one level back, into the panel — not out to the canvas.

**White and gold (painters and composers alike, and the palette)**
- Gold = chosen by his own tap, it stays. White = drawn, it changes. ↑ changes what is white, ← → are the variants, ↓ and →
  go back. A solo painter's variants come in order (1, 2, 3 …), never at random.
- A palette is gold or white the same way; a gold palette's name is written in gold. Custom is always among the palettes,
  also on a black-and-white photo.
- From For You into the Studio, what he takes is gold: one painter gold, a fusion pinned 📌 — unless he left the Studio with
  a wide-open fusion, then it comes back open. **Free:** one painter arrives white, so ↑ shows him other painters; the locked
  painter who came with that painting stays open and in the draw until the app is closed (the same for "Try one").
- A pinned fusion is at least two painters and never carries white guests: ↑ = colours, ← → = variants. Unpinned: his gold
  painters plus white guests, ↑ adds guests. A Fusion or Jam has at most four.
- A fusion's type (Collage · Synthesis · Genesis) is switched by a tap on the small mark under the Studio title; the panel
  has no style row. Settings › Ensemble says which types are drawn.
- Free: two variants of a painter are open, the dots over the title show the Pro ones (the canvas must not shrink for
  them); a composer's first form is free, the second is Pro. Pro things are shown to Free with a lock; a tap opens the paywall.
- Everything decided for painters holds for composers.

**✦ Signature**
- A ✦ exists only for finished works (pieces, samples, pictures) — not for AI moods, Compose or the microphone. The word is
  "Signatúra" everywhere. It is a mix: a fusion of painters for a piece, a Jam of composers for a picture (a solo only rarely).
- The built-in pieces' and the carols' Signatures were picked by him, one by one. New candidates must be freshly made
  fusions, a different one for every piece, the set varied — never one fusion repainted in other colours.
- Built-in pictures' Signatures are set by hand from what the picture shows; a user's picture is read from its pixels only,
  the same for everyone.
- While a ✦ plays, the line under the painting and the share texts say so (the palette's name gives way).
- **A picked piece or picture always opens on its ✦.** ✦ off brings back what he had before (his gold painter or fusion;
  his composer or Jam). A picture never drops to Scan by itself. A ✦'s cast never passes on to the next piece or picture.
- **Solo is one painter.** A fusion stands only when Fusion is on or a ✦ put it up; a painter picked in Solo plays alone.
- **✦ Signature | Solo | Fusion is a three-way switch.** With ✦ on: Solo = ✦ off and one painter (his own solo look if one
  waits, else the ✦'s first painter he owns); Fusion = his own fusion, else the ✦'s painters as his (Free: the paywall).
- **Swipes on a ✦ (6 Dec 2026), one rule for music and pictures, Free and Pro:** ↑ = the same painters / composers in new
  colours, ← → = their variants, ↓ = back to the ✦. Free: the cast stays up, the switch shows Fusion 🔒 lit. Pro: the cast
  is pinned 📌; a tap on Fusion / Jam lets it go and ↑ then draws a new one. A gold palette is not changed by ↑.

**On the painting**
- The name over the painting is the same in For You and the Studio (words and type). The Mosaic is called "Tones → colours" there.
- Two fingers pinched = the painting's Mosaic, spread = back. Two fingers spread on a painting = full screen, which still says
  for a moment what it is inspired by.
- A finger held on the painting shows the full information in the elegant on-painting type (never a table); the dark shade
  is only under that held text; it goes the moment the finger lifts. Role lines say "his" or "her" by the artist; a Collage
  says the shared sentence once.
- Paused: a soft white ▶ that fades by itself, no black disc. Share: one row of round buttons; pressing Share stops the
  piece and Video starts from the beginning. A round button held shows its explaining text.
- His own files show composer and title taken from the file name, laid out like the built-in pieces.

**Pictures**
- Composers read the picture in rows; the direction chips (rows, columns, spirals) are for Scan only. Scan plays the picture
  as it is, yet listenable. Every composer has exactly two forms (← →).
- In the Look panel painters are canvas cards, composers round discs with their first notes as arcs; ✦ AI is a card after Scan.

**Steps and the Guide**
- The steps are Začni, Hraj sa, Tvor, Experimentuj: one Studio that shows more as he goes, forward only, by readiness, with a
  one-move "level up" card. No step buttons. The settings are called "Nastavenia".
- Guide cards are walkthroughs on real app screens, one control lit at a time. Nothing is explained twice. The only video is
  "Paintiano za 30 sekúnd" (calm, never choppy).

**Season (Christmas, 1–26 December)**
- Six carols and six Christmas pictures, three of each offered per day behind one tile ("for the Christmas season", no date).
  The app itself is not made Christmassy: the first screen, the landing and the prices stay as they are.
- In the season the silent first screen opens on a carol's ✦ and goes carol after carol, also on a device's first launch;
  a carol tapped there opens For You on its ✦ with a brush sweep, never a flicker. In the opening and in For You a carol
  keeps its ✦'s palette; in the Studio the palette is free.
- The Greeting video runs about 25 seconds; the card comes after the last chord is struck. A change to a carol must not
  forget its Greeting.
- The carols: "advanced and varied", each in its own style, none sounding like another.
- The Christmas pictures: Christmas, not winter postcards — and not sport (skaters were dropped). A little religious is
  welcome when it is half hidden, "like the cross among Friedrich's firs" — not an explicit Nativity in every picture.
  No Russian painting for now. The six: La Tour (SK "Novorodeniatko"), Friedrich, Johansen, Hiroshige, Gauguin's
  Christmas Night, Botticelli.
- A picture's Jam must not swing between very calm and very fast passages: when two composers alternate like that as a
  Collage, make it a Synthesis (Johansen).

**Spolu — painting together through a link (11 Dec 2026)**
- His pick from the ideas (no. 5). Step 1 is a link: no account, the name is optional, asked once and kept on the phone
  (`pf_spolu_name`). Live painting together (step 2) only later.
- Flow: you send the painting with your painter (`&sp=1&n=Name`) → the friend opens it, a card shows the invite and
  "Add your painter" (Free: free painters, others 🔒 open the paywall) → the app reloads as a fusion of both (`with=…&r=7`,
  `&sp=2&n=A&n2=B`) → "Send back". The same for pictures with composers (his wish): `?img=<sample index>&c=<composers>&p=<palette>`, opened as the
  picture's ✦ so a Pro composer plays for a Free friend too; only built-in pictures have an address (your own photos: no Spolu).
- Placement "A and B": a Spolu bar in the ⌄ menu above Pro, and Share redesigned as "V3 One big": the painting large with
  Video and Story on it, the glowing Spolu bar under it, Clip 15 s / Greeting / Link / Save small below. Nothing removed.
  He rejected Spolu as one more icon in the old Share ("already too much there").
- More rounds (his wish 11 Dec, his pick "A · tap and change"): the link goes back and forth as long as they like. The card
  shows "Round N", who sent it before ("Rasto → Jana → now you"), the painters on it as circles with ✕ (take out, at least
  one stays) and + (put one in, at most 4 = STAGE_MAX); every change reloads the painting at once; "Send it back" adds your
  name. Link: `&sp=<times sent>&ns=<names, comma-separated>`; older links with `&n=`/`&n2=` still open. Same for composers.
- Links open in the apps (his wish 11 Dec): whoever has the iOS or Android app gets paintiano.app/play links in the app,
  everyone else in the browser. paintiano.app serves `/.well-known/apple-app-site-association` (both iOS bundle ids,
  `/play*`) and `/.well-known/assetlinks.json` (the Play app-signing certificate, SHA-256 from `play.py certs`). iOS: Associated
  Domains turned on for both bundle ids (`[asc-domains]`), `App.entitlements` put on the archive before the export
  (ios.yml), SceneDelegate/PfBridgeViewController load `capacitor://localhost/?<query>`. Android: verified intent filter for
  `/play`, MainActivity loads `https://localhost/?<query>` (cold start and when running). Works only from the store builds that
  carry it, and only once the files are live on main.
- "Send it back" to WhatsApp (his pick "B", 12 Dec): on Android, a link that came from WhatsApp (MainActivity reads
  `getReferrer()`, adds `&pfsrc=wa` or `wab` for WhatsApp Business) shows the WhatsApp mark on the button and goes straight to
  WhatsApp's chat list (`PfNative.shareTo`, an ACTION_SEND to that package). `pfsrc` is never put in the link sent on. Anywhere
  else (iPhone: iOS does not tell an app where a link came from; the web; a link from another app) the share sheet as before.

- 12 Dec 2026, the gift (his "nový produkt všade"): Pro screen → "Buy as a gift" (🎁, under the gold button) → window
  "To (name)" (his word 12 Dec: no recipient e-mail, "it would only lure people") → store purchase `app.paintiano.gift` (web: Paddle gift price, customData.gift) →
  the server makes a NEW pro_ai key with ai_until 2099-12-31 = "not opened"; /api/validate starts the 12 months of AI at
  the first entry. The buyer's own key never changes. Store apps show card A (painting, key in a gold box) to send or save;
  the web e-mails it to the buyer. With the recipient's e-mail we e-mail them too (api/_lib/gift.js, 9 languages).
  A gift key has no in-app refund (the buyer asks by e-mail). /play?upgrade=gift opens the gift window (web "Darovať").
  Card choice A/B/C still open (built with A).
- 12 Dec 2026, his "Y": Settings → Composers shows the same discs (platne) as the Look panel, not initials. The discs come
  from the last picture played in the Studio and are kept in localStorage (pf_cmp_faces_v1); before the first picture: initials.

## 5. How to test

- Build, `npx vite preview --port 4173`, drive it with Playwright as a phone (390×844, touch). Seed `localStorage` before
  load: `paintiano_license_v1` for Pro, nothing for Free; `paintiano_step=3` skips the first steps; `pf_xm_n` fixes the carol.
  Also `paintiano_onboarded`, `paintiano_tour_seen`, `paintiano_swiped_up` (no first-run hints) and `paintiano_lang=SK`.
- **Test in his state, not only a clean one:** `paintiano_pal_gold=1` (he holds a gold palette), a painting already in the
  Studio, a ✦ on the picture before. Two Signature bugs showed only that way.
- Only three carols and three Christmas pictures are offered a day. To reach the other three, set the browser's clock one
  day on (Playwright `page.clock`), not a link parameter — and for him: they come by themselves the next day.
- A second throwaway build with test hooks (`window.__T` exposing state and the swipe handlers) answers "what state is it
  in" far faster than reading the title. The hook and helper scripts are on his PC in `_work\app-tools\` (not yet in the repo).
- Always run: Free and Pro × a piece taken from For You, a piece picked in the Studio, a picture picked in the Studio.
- Selectors: `.pf-st-tt` title (tap = into the Studio / opens the tray), `.pf-chg-tab` tray tabs (Music, Image, Look or
  Composer), `.pf-chg-row`, `.pf-pk-xm` Christmas tile, `.pf-pk-cov` covers, `.pf-artist` painter / composer cards (`-on` =
  chosen), `.pf-tray-tg button` the switch (`.pf-sig` = ✦, `.cur` = lit, `.lk` = locked), `.pf-tab` palettes, `.pf-st-act`
  ♥ and share, `.pf-shr-b[data-k]` share rows, `.pf-lh` first-screen words.
- Traps: the first screen goes quiet after about 12 s (the first tap only wakes it); the tray does not close on a tap on
  the painting — swipe on the painting above it instead; four or more browsers at once give false audio errors; a preview
  server started in the background dies between replies.

## 6. Open

- His iPhone checks listed in "State today".
- After 26 December the season must switch itself off — look at the first screen and the tiles on the 27th.
- Autoplay of a picked Christmas picture (his report, see State today): try it on a real iPhone state — sound unlocked or
  not, coming from For You or from the home card — before calling it done.
- PostHog: it was not checked on live data that `pf_internal` events are really left out; the insights and dashboards
  made before 6 Dec 2026 do not have the internal-traffic filter switched on (his yes is needed to change them).
- The old "✦'s painters one by one" tour (`sigTourRef`) can no longer be reached. Removing it needs his yes.
- Free: after a ✦ fusion that stayed, picking another piece and switching its ✦ off returns the first painter alone.
- The test helpers should move from the PC archive into `tests/` (with Poistky), so every chat has them.
