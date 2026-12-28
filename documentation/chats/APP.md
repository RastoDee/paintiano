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
24 Dec 2026: the eleven pieces (not the carols) got new Signatures, `rv:9`, chosen from 308 fresh fusions; the critic marked them blind
8.7 against 7.5 for the old ones (no Collage among them: the critic found pasted pieces the weakest first impression). His word: dev, main, build.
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
address goes on as the fusion's own, `_setFuRoll(_sigPin(s))`, and the Free cap of variants does not touch it), the ✦ mark goes.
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

**Season.** `pfXmasSeason()` (`03-i18n.jsx`) is true from 1 to 26 December. On the dev preview (`*.vercel.app`) it ends a day earlier, on the 25th (his word, 26 Dec 2026: off on dev, main keeps it to the end of the 26th; same line in `play.html`). `play.html` sets `window.__pfXm = {on, c}` in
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

**Two formats, upright and wide (27 Dec 2026, thread "Appka — zvýrazniť Syntézu a Genézu v Spolu").** His words: "Treba 2 mody - landscape a portrait. Nezavisle. Kazdy kresli obrazy po svojom", "prepinac do setupu. Default portrait. Nezaisle od akt orientacie screenu"; his Y to both mockups (phone, computer). Settings › Format under Tone, `paintiano_format` = tall | wide. All of it in one place, 01-core-head `PF_FMT`: the setting, the format of the painting in hand when it has its own, a link's. `pfPort()` = φ or 1/φ, so `computeGrid` lays the sheet out and every painter composes for it. A ♥ and a look carry `wd`, a link `&wide=1`; one without a word is upright (everything kept before). On an upright screen a wide painting stays whole: in the Studio on black, in For You (and the first screen, the opening, Battle's 720×1165 sheet) over its own blurred colours (`_pfCover`). On a computer the frame widens (`.pf-desk-shell.wide`); in that frame the app is a phone at every width (`_pfShape`, `PF_STYLE`). Prints of a wide painting lie on their side. 02-draw: the own Genesis of Bauhaus, Delaunay, Hokusai, Kandinsky and Thomas is drawn from further away on a wide sheet (`_S8`, `wideOn`), Klimt's Kiss keeps its slender figures (his "roztiahnutý"). Known weaker wide ones, left as they are: Haring 2, 6, 8, RafFel 6, Mitchell 5, a few collages.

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

## 4. Decisions (his rules as they stand on 6 Dec 2026)

- **An approved mockup is built exactly as approved** (17 Dec 2026, his word, after the bubbles came out with rows instead of arcs): same layout, same order, same look. If something cannot be done that way, ask him BEFORE building it — never change it quietly and tell him after the push.

Superseded rules are left out. When he decides something new, change the line here the same day.

**The four places**
- **Silent first screen:** no tabs, no menu, one action — a tap starts For You with sound on the painting shown. Left alone it
  goes full screen by itself. The opening is one piece: first its Mosaic, then painter after painter takes it over.
  The very first picture of the app is the wordmark "Paintiano" with "PAINTINGS, PLAYED" under it (English in every language).
- **The opening wordmark (26 Dec 2026, his idea, his pick "blue and pink"):** the two dots fly in from the sides, meet above the word,
  bounce off each other, turn gold and land on the two i's; then the word rises (`dots()` in `play.html`; the word waits 1.75 s, before 0.8).
  Not at Christmas (the snowflake), not with reduced motion; a tap skips it.
- **After "Tap to hear it" (26 Dec 2026, his word: relatives heard a "background track" and did not connect it with the painting):**
  the tapped piece starts as the Mosaic of its opening bars, a tile per tone as it sounds, in the upper half; the caption "Every note
  has its colour" stands on the dark under it. At 6.6 s the very same cloth goes over into the Mosaic's Smoke form (Dym), at 12.2 s it
  unfurls in one piece into the painting the first screen showed, which goes over into the live one without a seam and stays under its
  strokes. Nothing new was to be invented: only what the app already has, made perfect. To the second build he said no for main, then
  "smer ok, krajšie, viac profi, atraktívnejšie": the third is silk and light (`pfOpenCloth`, `pfOpenGL`, `PfOpening` in 05-main.jsx;
  WebGL, no libraries; no WebGL = straight to the painting; a slow phone gets two veils of smoke instead of four). A cover over the
  card (`op`); it follows the music, so a pause stops it; ↑ or a changed look ends it. The first minute's card waits for its end.
  Rejected on the way: brush, ink, big single tiles, a 3D wall of tones, hard strips, the Fifth.
- **↑ after the opening: a new painting full of colour at once, then ✦, then the shuffle** (his pick, 26 Dec 2026). Before: the Mosaic
  again, Kandinsky, ✦. Step `color` in `_feedNextLook`, from the piece's own list.
- **The first screen shows paintings full of colour, never two or three colours** (26 Dec 2026, his word). How many colours come out
  is the music's doing as much as the painter's, so each built-in piece has its own list (`PF_REEL_OF`; yours: `PF_REEL`), picked by
  counting the hues in every painter × variant. A new built-in piece needs its list. The Promenade opens instead of the Fifth ("Osudovú
  už nie"): it begins with single tones. Its picture is `public/studio/first-promenade.webp`, painted by the app (`PF_FIRST`).
- **The painting on the first screen and the one the tap starts must be ONE painting** (26 Dec 2026): the reel paints in the player's
  own frame (`_lhPrep`), with the tones from the top down (`_liveChords`) and the player's own seed (`_noteSeed`). When Vasarely's
  cubes or the frame change, make the first picture anew.
- **The paint comes with its own tone** (26 Dec 2026, a bug found on the way): the player's step set the painted count after the index
  had moved on, so the picture and the lit names were one chord ahead of the sound everywhere. Now the chord's own number, at the
  sound's moment (`_atMoment` in `startPlay`).
- **For You:** the app chooses, nothing can be chosen there and no panel opens. ↑ brings something completely new. A tap on
  the title takes the painting into the Studio. ← → on the title = another random piece / the one before. ↓ from its first
  painting, or a tap on the lit For You tab, goes back to the silent first screen. His own music and pictures are in its draw.
- **Studio:** his choices. A tap on the title opens the one panel (Music · Image · Look). There is no "Change" button anywhere.
- **Home card: GONE (20 Dec 2026, his word "to sme zrušili, už máme domov" and his pick "2").** `_homeCurV()` returns null, so after the intro (and whenever the still home would come back) the silent first screen plays; Domov is the only home. The card's code and `paintiano_home_art` stay, unused. What it was:
  his waiting painting with its Music / Image label and the Paintiano ⌄ menu. Only a tap works there (into the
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
- Free: three variants of a painter are open (`FREE_VARIANTS`, 3 since 18 Dec 2026, his pick; two before), the dots over the title show the Pro ones (the canvas must not shrink for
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
- 27 Dec 2026 (his "it still makes old collages", "not too many choices, the app itself gives the type", "more Syntheses and Geneses", "the Collage stays,
  reduced, the new one of course"): the card gets no style choice. Every change of the cast writes the style into the link (`_spStyle`, `&fs=`): about nine in
  ten a Synthesis or a Genesis, one a Collage, always under today's rules (`&r=_FU_RV_NOW`; before: always `r=7` without a style = the Collage of 11 Dec).
  The app picks it from the piece (picture) and the cast, so everyone who opens the link gets the same. Pictures with composers the same (`&fs=` = the Jam's style).
  A Spolu link made before (`r=7`, no `fs`, no `sd`) opens as a Synthesis or a Genesis (`_spFresh`); links with a style or a seed stay as sent.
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

- 16 Dec 2026 evening, after the Platter was parked (his word), ideas from it brought to the running app, each on his pick from the page https://claude.ai/artifact/F1yc7WvnF9MkoJYSbhk9J6: AI is pink everywhere (Atmosphere and Melody discs as the AI tile; "Sound is the purple one"); a palette tap in the Studio recolours in place, no dip to black (D1); an empty Mine shows a pink heart, "Empty for now" (mnEmptyT, 9 languages) and the tab's old line under it (D5). Not now: all 11 pieces/pictures (D2), gold INSPIRED (D3), Sir GawAIn (D4). Open: the panel's first look (A, all palettes must stay in sight), the small card on Music/Image (C, after A).

- 17 Dec 2026 (his C2, mockups in project files appka/plocha/): the middle size (one spread) has no panel any more — a tap on the title brings round see-through bubbles onto the painting (Music · Image · Painter · Palette · Sound · AI with a picture · More), each opens its choices in an arc; Painter and Palette are the look tray drawn see-through (stBub 'who' / 'pal'). The lower part darkens a little. A tap on the painting closes them. The second spread is the painting alone, like For You. The normal size keeps its panel; A2 for it is NOT to be built until he says (17 Dec 06:59).
- 17 Dec 2026: the Studio opens in the size it was left in (panel, controls on the painting, or the painting alone); music and pictures share it (paintiano_st_fill, paintiano_st_quiet).
- 17 Dec 2026 (his pick, mockup appka/nastavenia/): Settings on one screen — rows Painters / Composers / Palettes (count + a few faces, › opens the grid with All / None; no ticks, off = grey), Tone (Pure · Vivid · Pastel, for the whole app; a saved painting or link keeps its own), Ensemble with Collage · Synthesis · Genesis as round pictures, Battle. Gone with his yes: How it works, the two notes, the Done button (✕ closes). Tone left the Studio (panel and the palettes' arc) — it was off-centre in the arc.
- 17 Dec 2026 (his picks, mockups appka/zjednotit/ and appka/nastavenia/): the panel's Look and Sound tabs are one tab "Vibe" (never translated): painters as round discs (like the arc), palettes, the 6 instruments; the Sound tab only shows while a sound change is open. Top row Music · Picture · Vibe · ••• as round icons without frames, gold ring on the chosen one, centred under the grab line. Tone circles in Settings are a small mosaic of a painting, not palette discs. On the painting (one spread) the painter bubble is called "Painters" ("Composers" with a picture), his pick: "Vibe" is only the panel's tab, never a bubble. Painters' arc: every painter of a Fusion sits in the middle with a gold ring, in Fusion order; with Signature on only Signature shines (not Fusion); a pinned Fusion is a small gold pin badge on its disc, the disc stays on the arc; a guard zone round the arcs (a turn or a missed tap there never closes them). Music / Picture in the panel: round discs in one row (his A), AI with a pink ring, the same panel height for both, room left at the bottom for the iPhone's own round buttons.
- 17 Dec 2026: Settings and its three grids keep the iPhone's safe area (the back ‹ and ✕ were under the status bar). Painters' arc: a painter un-gilded stays where it was, nobody moves (keyed by name; the order is kept). Holding an instrument on the painting's Sound arc opens its fine-tuning in the panel.
- 17 Dec 2026 (his ask: Gen Z, clear, nothing left out; he does not read the texts): the Guide revised in 9 languages for today's Studio — Vibe card (painters, palettes, instruments; Tone lives in Settings), new card st_bubbles "Controls on the painting" (bubbles, arcs, turning, pin badge, guard zone, the clean third size), Settings on one screen, ••• More (Mine · Sound · Clear · Home · Show), Two fingers = three sizes. Guide screenshots look/panelM/panelI/panel regenerated for all languages (m.json v3).
- 17 Dec 2026 (his y, mockups appka/hear/): Hear / See is a fifth circle beside Vibe in the panel (the line under the tabs is gone) and its own bubble beside More on the painting (no longer inside •••); both only once the piece has played to its end. Fine-tuning on the painting (his B): holding an instrument on the Sound arc opens a round surface with a gold edge right above the arc, the Studio stays in the middle size; a tap beside it goes back to the arc. The disc is mapped onto the square, so every sound of the panel's pad stays in reach.
- 20 Dec 2026 (his ask: make clear why the Studio has two modes, Gen Z, his "urob best"): new Guide card `st_modes` "Vibe or Focus" in 9 languages, a wide tile in Create after Vibe (drawn art `@two`). Names (his words): never "small Studio" (it is the big one), never "arc": Vibe = the panel, everything at once (combos painter + palette + instrument); Focus = full screen with the bubbles, one thing at a time. Focus/Vibe are not translated.
- 17 Dec 2026 (his ask: check every Guide card against the app): Vibe §3 and the Sound card now say a hold opens the fine-tuning surface under the instruments and a second hold closes it (no more "card Sound"); Mosaic and the Ensemble cards say Mosaic can join a Fusion, Notes cannot. 9 languages.
- 17 Dec 2026 (his picks, main 6e807a4c): earthy controls everywhere: a coloured control icon is a dark disc with a soft tint of its colour (`_pfEarth` in 05-main; Guide topics likewise), never a solid bright fill; paintings, palettes and pictures keep their colours; gold stays the accent, the active Signature is a soft gold outline. Text and icons are warm cream #e4d8bf, not white (canvas exports unchanged). Bubbles: Palette ring in the playing palette's colours, Sound = the playing instrument (new icons for all six). Palette editor on the painting sits on a glass card.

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
- 17 Dec 2026 (his words, bubbles): labels lean away from the next disc; the mode that plays (Music / Picture) has a fine gold ring inside its icon; Sound arc = 3 + 3 with a gap in the middle, the playing instrument just left of it, no tick (also no tick in the panel); Cancel in a picker opened from a bubble goes back to that arc; swipes work with any arc open (on the Painters / Palette arc a sideways move turns it); Fusion guests sit in the middle with the gold; a tap may wander 10 px; painter names on the painting keep one size (as with four, also two and Solo); with an arc open they sit above it.
- 17 Dec 2026 (his pick 1): Pro, ↑ on a ✦ fusion keeps its painters — the first ↑ a new fusion of the same cast, then new colours; never a new painter, also after Fusion was on before ✦. Free unchanged (colours only).
- Free: after a ✦ fusion that stayed, picking another piece and switching its ✦ off returns the first painter alone.
- The test helpers should move from the PC archive into `tests/` (with Poistky), so every chat has them.
- 17 Dec 2026 (his pick): the first tap on Clear only asks once more at the bin; "Clear all unfinished" lives at the bottom of Mine (two taps). Compose: the synth and Rhodes voices start ≥80 ms ahead (live keys were silent / popped on an iPhone in their own sound). Mic Stop is a clear warm red.
- 17 Dec 2026 evening (his ask: check the paywall, the Guide and the landing for old icons and colours, renew the screenshots): the paywall's Sound discs use the new instrument icons; Guide screenshots renewed in all 9 languages — menu (AI Pass row, Together bar, earthy icons), the five palettes and the Mosaic now on the Vibe card (pal_* / mosaic in m.json point at the palette circle and the Mosaic circle). share, studio, home, fy and p_* still match the app. The landing shows no old app controls. Open question for him: the Together bar (menu and Share) is still the bright purple-pink gradient.
- 17 Dec 2026 21:31 (his Y on vibe-popisy-navrh.png): the Vibe card names painters, palettes and instruments alike — one size (11 px × text size), cream, the chosen one gold (a palette tapped again to white: cream), names start with a capital (Mozaika, Harmónia; φ / Phi and CJK as written; `_pfCap`). On the painting's arcs the names stay white, the chosen one gold. Japanese/Chinese instrument names a little smaller so six fit.
- 17 Dec 2026 22:25 (his picks 1 and 1): a pinned fusion 📌 with a GOLD palette — ↑ is the next fusion type (Collage → Synthesis → Genesis) with new variants of the same painters, colours kept (`_fuUpGold`, Pro). White palette: ↑ new colours as before. ← → stay the variants. Guide "Pin the cast" updated in 9 languages.
- 17 Dec 2026 (his pick 1): a gold painter alone (Solo) with a GOLD palette — ↑ is a random other variant of the same painter, colours kept (the ↑ handler, after `_fuUpGold`). Before, ↑ did nothing there. ← → stay its variants in order. Guide "Shuffle" (Gold) updated in 9 languages. Swipe overview page: https://claude.ai/artifact/77ncHiqwb6RSKnWGVuW6uv
- 18 Dec 2026 (his picks 1 2 4 5 from the swipe review https://claude.ai/artifact/JFq2LbMpapWFERG7xJswZ4): (1) four gold painters in an unpinned Fusion are held exactly as a pinned 📌 (↑ colours, or with a gold palette the next fusion type). (2) ← never changes the colours anywhere — it is the shape only; colours change with ↑ alone. (4) a gold composer with a gold palette: ↑ = his other form. (5) a pinned Jam 📌 with a gold palette: ↑ = the next jam style with a new variant (`_jamUpGold`). `_stUpWorks` follows. Guide (palettes, Pin the cast, On a picture) in 9 languages. PF_APP_VER 1.6 (his "Urob 1.6").
- 17 Dec 2026 (his pick "2 Stories" + his word: no "Try it", the app is installed): menu Paintiano ⌄ has a row "What Paintiano can do" under Language. It opens `PfTour` (05-main.jsx, texts `PF_TOUR_TX` in 03-i18n.jsx, taken from the landing's own nine languages): 10 full-screen stories of 4.6 s (Signature, 24 painters, fusion, photo as music, keys, AI mood, AI picture, share, wall, concept wheel), tap right = next, left = back, hold = pause, ✕ closes. No prices, no web purchase, no store badges. The only button: Free "✦ Unlock Pro", Pro "✦ AI Pass" (both open the app's own paywall), Pro + AI none. Media = the landing's recordings under /landing/n/; the store apps load them from https://paintiano.app (ios-web.mjs leaves /landing out of the bundle), so the tour needs the network. Opening it pauses the painting. Guide card st_menu got the row; menu screenshots renewed in 9 languages (m.json has a `tour` rect). Mockups: project files appka-landing-v-menu/.
- 18 Dec 2026 (his test of TestFlight 1099: the live stories flickered and cut the music; his word: "just that video, without sound"): `PfTour` now plays the approved film "Stories v2 Pro" itself, one per language, silent, once, stopping on the concept: `public/stories/tour-<lang>.mp4` (~3 MB each, shipped in the app, no network) + its poster. Only the ✕ and the paywall button are live, laid over the places the film keeps free; the film is fitted whole into the safe area, its blurred copy fills any side room. To change a text or a story: edit `documentation/stories/` (stories.html = the film's page, texts.json = its nine languages, from `PF_TOUR_TX`) and re-record with record.cjs. The Guide's menu line says "in one short video".
- 18 Dec 2026 (his "Karty sú fajn", "Ok"; mockups `appka/domov/domov-1-2.jpg` variant 1 and `appka/menu-zo-studia/C2-roleta.jpg`): **Domov** is a page of cards (`homeHub`, `_hubOpen` in 05-main.jsx, CSS `.pf-hub*`): Today (today's three pieces and three pictures, a tap loads it in the Studio; For You gives way), Mine (newest thumbnails, ♥ count → Mine), With others (Battle tile with "yours in Battle: n" from `btlMine.count`, only when `_btlOn()`; Together tile, same action as the menu's bar), and a bar at the foot with what plays (canvas thumbnail + title, refreshed every 2 s) — a tap goes back where you were, ❚❚ pauses; the music never stops. The tabs everywhere are **Domov · Pre teba · Štúdio** (For You row, Studio row, Battle's head row). The permanent Battle tab is gone (his yes): it shows in the Studio row only while a painting is carried (`btlDrag`), so the hold-and-carry drop still works; Battle is reached from the Domov tile. Gone too (his yes): ⌄ to the still home in the Studio, and the Paintiano ⌄ word on For You (the word stays on the first screen). ••• More → Domov (panel, bubbles, chips) now opens this page, not the still home. **The menu is a roleta from the top** (`.pf-st-top`): a thin handle (`.pf-grab`, `_grabProps`) above the tabs in For You, the Studio and Domov — a tap or a pull down opens it, a push up closes it. The menu, Domov and the Studio's language sheet render on `.pf-app-root` through `createPortal` (the top bar is hidden in the Studio); the menu's outside-tap closer ignores `.pf-st-sheet, .pf-grab`. Guide: new card `st_hub` (Domov, shot `hub.webp`), st_canvas ① = the handle, ② = three tabs, st_menu/setup say "menu (handle on top)", the For You card is titled For You; shots fy/studio/menu/hub renewed in 9 languages (m.json: studio `grab`, menu `i_settings/i_lang/i_tour`, hub `tabs/today/mine/others/bar`). tests/services.mjs finds the Studio tab by name and checks ••• Domov opens Home.
- 18 Dec 2026 later (his picks on `appka/domov/menu-kachlicka.jpg` "1" and `appka/domov/domov-vianoce.jpg` "Y tf"): **the handle is gone everywhere**; the menu opens from a **Menu tile** at the foot of Domov (`.pf-hub-mn`, under With others). The menu lost Mine and the Together bar (both live on Domov); its tiles are Guide · Concept and a wide Book. Domov's tiles are small, six to a row (`.pf-hub-g` grid): **Today** = one row, three pieces then three pictures, each three under its word (hbPc/hbIm); **Christmas** (only while `pfXmasSeason()`, until 26 Dec) = the six carols (`/studio/x<n>.webp`) and below them the six Christmas paintings (`/studio/c<n>.webp`); **Mine** = one endless sideways row of the same small tiles (`.pf-hub-row.sm`). Guide in 9 languages: st_canvas without the handle (① tabs … ④ share), st_hub with Christmas and Menu (crops hub#xmas, hub#menu), st_menu/setup = Home → Menu; tours updated; shots fy/studio/hub/menu renewed (m.json without grab/brand).
- 18 Dec 2026 midday, fixes for 1.6 from his test of TF 1113: Home's Mine row shows all saved things and a tile opens that very painting / piece (✕ goes back to Home); Spolu from For You moves the painting into the Studio, then the invite; Reset closes Home and goes to the first screen; fewer than five palettes stand in the middle (his A); in the Studio one palette (B/W too) and one painter still show their disk, never only a name (his word); the AI disc among the composers is Sir GawAIn, AI pink (his word; Guide in 9 languages); a Spolu round card shows the composers' records, not initials. Link previews: a built-in picture link (?img=) shows the picture itself (api/og.js picture(), vercel.json route on "img"); a fusion's card is drawn before the crawler gets the page (a slow first draw made iMessage show the app icon). After Christmas (from 27 Dec, by the date, no new release) Home's Today shows the three pieces and the three pictures under each other, three bigger tiles a row (his word). While a Signature plays in the Studio its painters stand first, marked ✦ (no numbers), a gap after them, then his own painters (his A). Settings has Instruments under Palettes (his Y): the six instruments on / off like the palettes (paintiano_setup_insts, none = all); Vibe and the Sound bubble show only those, the playing one always; fewer stand in the middle. ✕ on a card opened from the Menu (Settings, Guide, Concept, Book, Language, Pro, the stories) goes back to the Menu (menuRetRef); ✕ in Mine goes back where Mine was opened (Home or what was under it). The Language sheet carries its own CSS (it looked broken over the Studio, where For You's stylesheet is absent). Settings' Battle line now speaks of the Battle tile on Home. The chosen painter / composer, palette and instrument in the Vibe card wear ONE ring a little apart from the disc, as on the arc (his word: not a double ring; a white palette's ring cream), for 1.6. Two chosen painters side by side must not touch (his test of TF 1119): the chosen painter's and instrument's disc shrinks to 90 % inside its ring (2 px gap, 2 px gold), so the row's spacing stays. The three tabs Home · For You · Studio stand at one height everywhere, safe area + 14 px (his word 18 Dec: For You's sat 34 px lower); the free painter-of-the-day chip in For You goes under them. He decided: composers outside his set may show when the picture's Signature plays them.

- 19 Dec 2026 (changed by the Painters thread, agreed with the coordinator): a painter who is "one painter" (`_oneOn(k)` in `02-draw.jsx`, see PAINTERS.md) has no round of ten variants. In the ← handler his swipe counts on (`cur+1`, no wrap) and the `?v=` reader accepts numbers past ten for him. Free keeps `FREE_VARIANTS`. The variant dots: his decision the same evening ("1") — for a one painter with all swipes open (Pro) the dots are not shown, they count nothing; in Free they stay (they show what is open and what Pro holds), and the composers' two dots stay.

- 23 Dec 2026 (his report from a small iPhone: "I have a key" is at the very bottom and cannot be pressed; his pick "2"): on the
  Pro page (`PwSheet`, 07-pro.jsx) **"I have a key" stands at the top right, in gold, on the web and in the store apps**; in the
  apps "Restore purchases" moved under the purchase buttons, beside "No subscription". The old pair of links at the page's end
  stays. Why it could not be pressed: a message ("no purchases found") makes the fixed buttons taller and they covered the last
  links. The page's bottom padding now follows the real height of those buttons (ResizeObserver).

- 24 Dec 2026 (fix, Save › Gallery, the vector file): the SVG now shows the painting that is on the screen. Before, eight painters
  on their own could not be saved at all ("createPattern is not a function"), cuts moved with the turned element (black floors,
  missing stones in fusions), and a Synthesis came out paler. In `createSvgCtx` (05-main.jsx): a clip stays where it was made and
  nested clips add up, `evenodd`, repeated tiles as `<pattern>`, dashes, a path that starts with a line, and the full pigment of a
  Synthesis (`_vivCss`, on a canvas it sits in the setters). `_lcPattern` (02-draw.jsx) leaves its tile on the pattern (`__cv`).
  **A canvas method or a step newly used by a painter must be known to `createSvgCtx` too.** Checked in the browser against the canvas on
  24 solos and 11 fusions; not opened in Illustrator or at a print shop. Monet and Rothko make files of about 10 MB.
- 24 Dec 2026: Home's opening reel could come up blurred and squashed (iPhone, for a while after opening): it measured its frame while the page was still low and only a window resize put it right. It now watches its own frame (ResizeObserver beside `setLhRz` in 05-main.jsx).
- 26 Dec 2026 (his words: with a painter or a fusion the variants flipped with every tone at the Mic; "standard painting, as with a music file"): a Mic take is painted on a fixed **score** of 384 chords made once from the take's first note (`_micScore`, `_micPaint` in 05-main.jsx), because the painters read the whole piece before they paint. The score settles the shapes and the variant; the heard notes fill it one after another in their own colours: chord n reaches slot `384·n/(n+24)`, so 24 chords fill about half and a short take stays unfinished. Live canvas, Favorites, posters and exports use the same way; new Mic Favorites carry `mf:2`, older ones keep their old picture. The plain Mosaic at the Mic is unchanged; Compose works the same way since the same evening (below). Klee's landscape with signs: its signs moved with every new wash, from a file too; now they stay (`_klSignsLand`, the finished picture is the same). A painter's random numbers must never depend on how far the painting has got.
- 26 Dec 2026 (his words: "swiping must work the standard way" at the Mic): ↑ ↓ ← → work while the Mic listens, as with a piece from a file (before, only after Stop); the listening goes on and the new look is painted from the notes heard so far. The `!micActive` guards are gone from `_stPrev`, `_stNext`, `_stVariant`.
- 26 Dec 2026 (his "Y" to the mockup): **the Mic records no sound**, it only listens and paints. One blue button: Listen → Pause → Continue (`.pf-mic-rec`, `micLis/micPau/micGo`); no clock, no REC, no "As a song", no playback of the original sound. A take is titled "Heard 19:58". ▶ plays the heard notes on the piano and repaints the same picture. A new Mic ♥ keeps notes only and plays from them (`_favHow` → `notes`, needs `mf:2`); an older ♥ keeps and plays its own recording. The same picture comes back because the ♥ gives back its seed and its DNA (null) and `applyEvents` does not sort a Mic chord's notes (the first note is the seed of the score). The refs of the old recording (`listenPCMRef`, `micTakeBlobRef`, `useOriginalListen`) are still in the code but always empty. Camera and video are unchanged.
- 26 Dec 2026 (his report: the pinch to the Mosaic did not work at the Mic): two fingers together at the normal size turn a Mic take into its Mosaic, a spread brings the same painting back, also while it listens. In full screen a pinch still goes a step back first.
- 26 Dec 2026 (his words: the same in Compose, "standard painting, as with a music file", swipes and the pinch to the Mosaic too): a composition with a painter or a fusion is painted on the same score (`_isScoreTake` = every take without `old`), so the variant holds from the first tone and the tones fill the picture in. The seed is the first note without its length (a key's length is known only when it is let go). Undo gives the earlier picture back, ▶ repaints the same one, a new Compose ♥ carries `mf:2`. A Compose ♥ saved before keeps the painting it was saved with: its chords get `old:1` in `_favOpenSong`, and only those still use the take plan and `_TAKE_ORIG` (Kandinsky, the tile painters). Monet's cathedral and Delaunay's tower no longer stand from the first tone, they grow like the rest. ↓ and the pinch work in Compose, except while the notes are shown for editing. Colours (his word, 26 Dec, on a Riley in green and blue only while red, pink and violet were played: "this is wrong"): a palette is made of the tones really played, the most played first (`ord` in `_micPaint`, Mic and Compose); a tone moves up only when it clearly leads, so painted places change colour a few times in the first tones and then settle. Painters with fixed pigments (Hokusai's ochres) keep them, as with a file. A long take goes on painting (his "?", 327 and 485 chords with one and the same picture): after 48 chords (`_MIC_HOLD`) every new one also takes over its fair share of the painted places, picked by its number, so the whole take shows in the colours, not only its first tones. The Collage kept its cut-outs with the colours of the moment they were cut: for a take they are now kept by its colours (`_sig`), painted from the whole take (`_held`), cut where its bare score says (`_fu6TakeLook`), and while tones come in the last ones stay until 0.7 s without a tone (`__PAINT_TAKE_HOLD`, `takeTick`), or the sheet would hold up the next key. A cache in 02-draw that keeps pixels of a take must have `chords._sig` in its key.
- 26 Dec 2026 (his screenshot, "Sa t…" beside Mic): "Save to My Music" / "Save to My Images" in the panel stands on a line of its own under the round choices, never beside them.

**Mic, a sound card or a microphone on the phone's socket (27 Dec 2026, his "Y" + "Alebo ext mic cez usb c"):** the Mic takes it by
itself, no button. iPhone app: `PfAudioIn` in `ios/App/App/AppDelegate.swift` (branch `ios`) reads the USB input natively and hands the
samples to `window.__pfIn`, because the web view often stays on the built-in microphone (WebKit bug 211192). Android: the page picks the
input named "USB" (`_micUsbId`). Plugged in or out while listening, the sound moves over and the painting goes on (`swapIn`); no data
from the adapter = the built-in microphone. For a connected input the threshold adapts (`lineFloor`) and its hum is learned and taken
off (`lineHum`). In Safari on the web nothing can be done about the bug. Tried only with a simulated adapter; a real one is still to try.
The screen stays on while the Mic listens (his "Y", for a guitar in and a projector out): `_keepAwake`, natively `PfAudioIn.awake` (iPhone)
and `PfNative.awake` (Android), a wake lock in a browser. With two inputs connected the iPhone app keeps the one the phone itself chose.
For a projector: Settings › Format wide, the phone on its side, two spreads = the painting alone on the screen, still listening.

**MIDI keyboard at the Mic (27 Dec 2026, his "Daj midi do app"):** a digital piano by USB (or paired Bluetooth) paints exactly the keys
pressed, all of them, at once; keys within 45 ms are one chord, its length is put right on letting go. No button: the Mic listens, the
first key takes over and the microphone is not painted until the instrument is unplugged. `_micMidi` in 05-main.jsx; the bytes come from
the native `PfMidiIn` (iPhone: AppDelegate.swift, CoreMIDI; Android: PfMidiInPlugin.java, MidiManager) through `window.__pfMidi`. Store
apps only: a browser would ask everyone for a MIDI permission, and Safari has none. The first chord's own `durMs` is never changed (it
names the painting, see `_micScore`). Compose does not take MIDI. Tried only with simulated bytes.

**Whole chords at the Mic (27 Dec 2026, his "Ok vylepsi"):** a chord from sound used to give its three loudest peaks, often cut into two or
three blocks. `pickChord` + `micEar` (04-songs.jsx) take the tones one by one, each with its overtones (up to six), from the last 8192
samples, find the strokes in the last 4096, and keep a chord as one block until the next stroke or a new tone. Measured on chords, melodies
and a voice mixed from recorded piano and guitar tones (a tone counts by its name, not its octave): tones of a guitar chord heard 62 -> 98 %,
of a piano chord 67 -> 82 %, blocks for one chord 2.2 -> 1.0, melodies and a voice as good as before. The numbers in `_EAR` were searched
for, do not change them by feel. Limits: an octave doubled in the chord is often heard as one tone; a piano chord that lies exactly on the
overtones of its loud bass (F2 + C4 F4 A4) may be heard as the bass alone. MP3s and videos keep `pickPitches`. Not tried on a real instrument.
- 27 Dec 2026 (his "Y" after hearing old and new): composers' false notes. A pitch class was added to a base that is not a C (`52+third`, `snap(40+root)`), so it was counted from E or G: 13 of the 30 forms closed on a false chord, and the left hand of Yiruma, Einaudi, Hisaishi and Rachmaninov stood beside its chord. Rule: a pitch class goes on the keyboard only through `_fmIn(pc, lo)`; `N+pc` is right only when N is a C (24, 36, 48, 60, 72). Debussy's `43+root` is a fifth on purpose. The quality loop (a blind music critic, solos 6.5, jams 6.1 of 10, criteria) lives in the project files `appka-jamy-kritik/`; next: a motif that comes back, a form chosen by the picture, and in a Synthesis / Genesis of three or four every composer heard.
- 27 Dec 2026 (he heard all 30, "Nové skladby: všetky áno"): a composer ALONE plays new pieces, both forms of all 15 (`composeImage<X>N` / `N2` in `02-draw.jsx`, maps `COMPOSER_ENGINES` / `COMPOSER_FORMS2`; the internal critic gives every form 8.5 or more). They are written in scale degrees on one theme that returns changed (`_tKey`, `_tVoice`, `_tMel`, `_tSong`). The external critic: 7.5 of 10 (the pieces before: 6.2); next round: a climax that changes the theme instead of only louder and higher, more character. The JAMS still use the old engines (`JAM_ENGINES` / `JAM_FORMS2`) until their own round. `05-main.jsx` picks the engine only through the maps, never by name.
- 28 Dec 2026 (his "Áno, na dev teraz"): the first three pieces written from the THEME (`_fTheme` and the other `_f…` helpers, player `_tSong`, in `02-draw.jsx`): Schubert 1, Mozart 2, Hisaishi 2. A tune is searched in the picture's line and judged (`_fJudge`), the harmony is set under it (`_fSet`), it returns transformed. The external critic, notes only: 8.48 (7.5 for the first round), his goal is 8.5 from the EXTERNAL critic. His standing rule for every composer and Jam: the music stays tied to the colours, a dark picture plays lower, a light one higher (`_fCol`; the tonic is the strongest / second / third colour for Schubert / Mozart / Hisaishi). The other 27 forms are to follow the same way, then the Jams; they have not changed yet, not by a note. `_tVoice` searches over tables now (same notes, faster). Not heard on a phone yet.
- 28 Dec 2026, later (his "Áno, na dev teraz" for the other 27 forms): all 30 forms of a composer alone are now written from the THEME of the picture, one player (`_tSong`, its `ev` flag switches the later rules on: the tune in another key before the summit `_mKey`, a left hand that grows `_mRise`, a voice that answers after the summit `_mAfter`, how loud the end is `_mOut`). The external critic, notes only, three pictures each: 8.47 on average for the 27 (8.26 before), 13 of them at 8.5 or more; the weakest are Mozart 1 and Gershwin 2 (8.30), Satie 1 and Bach 2 (8.37). Lightness and pitch go together in every form (r 0.91 to 0.98). 200 to 500 ms for a piece. The Jams still play the first engines (`JAM_ENGINES` / `JAM_FORMS2`) and have not changed by a note. Not heard on a phone yet.
- 28 Dec 2026, 11:22 (his "Áno, na dev teraz"): the next round of the composers alone. The tune comes back longer and exact, the left hand answers it after the summit (`_mSay`), every picture has its own few rhythms (`_mOwn`), Mozart 1 has a second tune that goes the other way and comes home in the first key, Gershwin 2 three openings and three places for its top, Bach 2 a figure that follows the harmony and a bass that answers. The external critic, notes only: 8.54 on average (8.47 before), no form worse, 25 of 28 at 8.5 or more; below are Satie 1 (8.43), Tchaikovsky 1 and Schubert 2 (8.47), and he asked for these three to be tuned. The Jams have not changed. Not heard on a phone yet.
- 28 Dec 2026, 12:01 (his "Áno, na dev teraz"): those three tuned: Tchaikovsky 1 (Barcarolle) and Schubert 2 (Serenade) bring their tune back longer after the summit, Satie 1 (Gymnopédie) recolours up to three bars under the returning tune (`cH`). The external critic, notes only: 8.60, 8.60 and 8.47 (8.46 before, together 8.56), none of the nine pieces worse. Satie 1 is held back by its harmony. Lightness against the pitch of the tune over 20 or more pictures: 0.89 to 0.96. Not heard on a phone yet.
