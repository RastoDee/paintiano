# Maliari — handover (6 Dec 2026)

Written by the Appka chat from the owner's recorded decisions; section 3 was filled from the code on 6 Dec 2026.

## 1. What this chat owns
The 24 painters and how they paint: variants, the "listens" (Počúva) variants, how a fusion is drawn (Collage, Synthesis,
Genesis), the sample and showcase paintings. Code: `src/paintiano/02-draw.jsx`, pictures under `public/studio/`.
Not the Studio's controls (Appka).

## 2. State today
- All 24 painters went through the rework of November 2026 (analysis → mockup → his pick), a second "critical" round on
  26 Nov and a "same picture on every piece" round after it. He considers the set good; work now is single weak variants.
- Every painter has a "listens" variant. Most have 7 or 8 variants.
- The three fusion engines were rebuilt on 30 Nov 2026 (see Decisions) and tuned on a fixed test set per engine.
- `tests/paintings.mjs` (6 Dec 2026) compares every painter × variant with its approved picture on every push. **A variant
  changed on purpose needs its approved picture renewed in the same push** (`--approve <painter>`, see `tests/README.md`).
- Open wishes, none started: Kusama's glowing points read to him as her installation, not her painting ("not now");
  some Haring variants could use the older kind of figure from his early fusions.

## 3. How it works

**Keys.** A painter is a key in the code, and some keys are not the painter's name: `gold` Klimt, `pop` Haring, `spiral`
af Klint, `wave` Riley, `bulge` Vasarely, `arcs` Stella, `bloom` Sam Francis, `thomas` Alma Thomas, `raffel` RafFel; the
rest are plain (`picasso`, `matisse`, `pollock`, `kusama`, `miro`, `mondrian`, `bauhaus`, `kandinsky`, `rothko`,
`mitchell`, `monet`, `hokusai`, `lichtenstein`, `klee`, `delaunay`). The list is `ALL_ARTIST_KEYS` in `05-main.jsx`
(its first entry, `mosaicFamily`, is the Mosaic, not a painter).

**One painter = one function** in `02-draw.jsx`: `draw<Name>Overlay(ctx, CW, CH, chords, lim, gc, sessionSeed, mode,
phaseIndex)`. `chords` is the piece, `lim` how much of it has been played (the painting grows with it), `gc(midi, velocity)`
gives a tone's colour in the current palette, `mode` is the palette, `phaseIndex` the variant, `sessionSeed` the piece's
seed (a hash of its notes — the same piece always gives the same painting). Near the top of each function a comment headed
`VARIANT` lists the variants in order; the variant is picked as `phaseIndex % _capN(n)` (sometimes through a small order
table). **The "listens" variant** ("What it heard") is as a rule variant 0 — read the painter's `VARIANT` comment, do not
assume. `_capN` is how Free gets fewer variants.

**The number of variants** is `ARTIST_VARIANT_N` (10 per painter as each is reworked in the round of 18 Dec 2026; the others still 7 or 8). It must match the painter's own `_capN(n)`; the
paintings guard, the poster links and the fusions all read it.

**Fusions.** `ARTIST_DNA` reduces every painter to about twelve genes (ground, marks, size, edge, opacity, layout, outline,
tone, wobble, lines, layers, density); `ARTIST_VARIANTS` overrides them per variant, in the same order as the solo
variants (`ARTIST_VARIANTS_R3`: what a variant lends a crossing). `fuseDNA(keys, ph)` crosses the cast into one genome;
`drawFusionOverlay(…, keys)` paints it, by the style letter `fs`:
- **A = Collage** → `_fuCollage6`: cut-outs from each member's own painting of the piece, laid on the first one's;
- **E = Synthesis** → `_fuSynth5`: one hand, built on the first fusion engine;
- **G = Genesis** → `_fgPaint`: a new painter of the parents' best genes (form, hand, composition, colour).
`rv` is the version of the fusion rules (`_FU_RV_NOW` = 7). **Old versions stay in the code on purpose:** a saved
favourite, a poster's QR code and a hung Signature carry their own `rv` and must repaint exactly — never delete an old
rule set to tidy up.
Which variant each guest plays: `_fuVariantOf` (a hash of the first painter's variant, the guest's key and slot), unless
an exact address pins it: `globalThis.__PAINT_FU_PHS` (↑ / ← → on a fusion, a favourite) or `__PAINT_SIG_PHS` (a hung
Signature, a poster). The style comes from the same address, else from Settings › Ensemble (`__PAINT_FU_STYLE`).

**A painting's address** (what a poster's QR code opens, and what every test and render uses):
`/play.html?piece=<key>&artist=<key>&v=<variant>` and for a fusion `&with=<key>.<variant>,<key>.<variant>&fs=A|E|G&r=<rv>
&sd=<seed>`; `&p=` palette, `&t=` tone. The same address paints the same picture every time. On arrival the finished
painting stands on the screen as one `<img>` with a `data:` source — that is the image to take for a sheet or a cover.

**Pictures under `public/studio/`:** `p<i>.webp` the built-in pieces' covers (their ✦ Signatures; guarded by
`sig-covers.json`, see APP.md), `c<i>.webp` the picture covers, `s<i>.webp` the showcase paintings, `x11`–`x16.webp` the
carols' Signatures for the first screen, `first.webp` / `home.webp` the first screen. A cover is this very painting taken
from the app at its address and saved as WebP (the eleven: 264 × 352) — never drawn another way.

## 4. Decisions (his rules as they stand)

**How the work goes**
- Painter by painter, each in his own best way. Render the variants, an honest assessment, a mockup, his pick, then build.
  Old and new variants go on a yes / no page; he decides what is dropped. Nothing is retired without his yes.
- 7, at most 8 variants per painter.

**The quality bar**
- The bar is "Klimt listens": a real artwork, as if the painter drew it. Simple first-idea variants are not enough.
- A painter must stay unmistakably himself — and the colour must still come from the piece. Both, or the painter cannot stay.
- Never a caricature: no cartoon of an iconic picture, curves truly round, an iconic motif very close to the original or
  left out. But a variant too close to one original painting is a worry too (a copy), and it must carry the piece's colours.
- A variant draws progressively with the music; one that appears at once and stands still is not good enough.
- A variant's layout varies per piece, yet keeps a hand-balanced composition: the piece gives the objects and colours, then
  they are set in balance. "The same picture on every piece, only the colours change" is a fault.
- Variants of one painter do not keep repeating one subject; variants of two painters must not look like duplicates.
- Shapes or browns that read as something ugly are rejected outright. No black bare areas.
- Klimt's old robe (`klrobe`, the long rounded shape) is gone from every fusion, under every rules version, old addresses and kept
  paintings too (9 Dec 2026: "Klimt už dávno nepoužíva tie formy"). A poster or reel rendered from a `?with=` address needs `&r=7`,
  or it is painted under the rules of Oct 2026.
- Rows in Genesis (Pollock's friezes, Haring's dance) follow the piece (9 Dec 2026: "v nejakej skladbe môžu byť riadky, v nejakej nie"):
  a steady piece (`_hear().regular` ≥ `_FG_ROWED` 0.6) keeps three rows, a free one fills the canvas. Thin rows on bare canvas = bug.
- "Listens" is a style of its own, generative — "don't repeat, create": not a selector among the other variants, not a fixed
  list of motifs, not the painter's famous paintings again. The painter is not bound to his famous motifs.
- Some painters keep a tone mosaic of the piece (Matisse's Frames, Vasarely): a rework must keep it.

**Colour**
- **The Mosaic in a Synthesis (25 Dec 2026, his report: a black screen)**: the Synthesis of 22–24 Dec has pigments (`CHD`) for the 24 painters
  only; the Mosaic among them threw and took the whole app down. `on(keys)` now asks that every member is in `CHD`; a Fusion with the Mosaic
  (or Notes) keeps its earlier build. A new engine must ask the same before it takes a stage.
- **The Mosaic has four more forms (25 Dec 2026, his pick and "Dev main tflight")**: Závoj, Dym, Letokruhy, Krajina (`_MZF`,
  `drawMosaicForm` in `02-draw.jsx`). ← on the Mosaic: Mosaic → the forms → Notes, all four in Free too (30 Dec 2026, his Y; before: Závoj and Dym). In fusions Free keeps its three.
  **After Notes the Mosaic goes on without end (30 Dec 2026, his "do it as with the others"), Free too**: `_MZ_BASE`+5 … is the Mosaic with itself
  (`selfOf` in `_MZF`), each number a new painting, the same for the same piece. Five kinds in a shuffled round: hills, rings, folds, smoke, paper
  (a Collage whose sheets are stretches of the piece in order); two skins (tiles, threads). The internal critic marked down tiles from edge to
  edge without a quiet ground (7.9 against 8.4) and a blurred skin: both are gone. The sheet is shared out by area in the
  order of the music, so the order holds; a tone with no room gets a small stone. Never a heart inside the sheet (it reads as an eye) or a star. Today's Mosaic is untouched,
  opens first, and is the one in fusions, the pinch, Compose and the Mic. A form is a variant number of the plain Mosaic
  (`_MZ_BASE`+1…4), kept in `shufVariant`. His rules: the order of the tones is kept, each tone keeps its colour and is visible, a form
  paints itself tone by tone, and it must not look like one of the painters (thin lines on black are RafFel's: Dym is a surface).
  Never redraw a form whole on every note: a new chord lays only its own marks.
  Second version (30 Dec 2026, after the external review 8.18, Smoke 7.89): `selfOf` gives every kind a deck of builds (`build`: hills 5, rings 6, folds 4, smoke 5, paper 6), so a kind comes back in another composition; Smoke has no fog any more but open ground (plume, bay, breaker, two currents, drift) and is lit along its edge; loud phrases lie in large pieces, quiet ones in fine (`big9`); mist pales a tone in its own colour, never toward the average (that was the mud). Blind: new 8.36, before 8.22. External: 8.40. The Collage then got six ways to lay its sheets (one great sheet, a light band, a cascade, an open corner, sheets under an open sky, crescents) instead of three slanted ones; each sheet has its own fineness (`den`: how much of the piece its area holds). Blind: 8.32, before 8.18. An egg-shaped hollow and a target with its centre in sight were dropped.
- The Mosaic is the Mosaic and stays exactly as it is. A painting takes its colours from the Mosaic (its largest colour
  families, at a middle strength — not neon). Only Mondrian, Lichtenstein, Bauhaus, Klimt, Hokusai and Picasso keep their own.
- Mondrian is strict: only his colours, the piece decides which go where. Lichtenstein shows the piece's colours only as the
  optical effect of his inks through Ben-Day dots. Bauhaus primaries sheets keep to the primaries.

**The quality round of 18 Dec 2026** (his words: "o 2 triedy kvalitnejšie", all painters and fusions, painter by painter,
each agreed with him; from the painters' originals, our own Paintiano versions, not copies)
- Shared painting material `_pm*` in `02-draw.jsx` (pigment grain, uneven wash, watercolour edge, dry brush), deterministic.
- Klee first: from his own pictures (his screenshots) five new ones (`_klNew`: Bands, Night garden, Construction, Landscape of
  signs, Moonshine) and Castle and Polyphony reworked on the new material. He took ten: 0 Listens, 1 Klee's world,
  2 Polyphony, 3 Castle, 4 fish garden, 5–9 the new ones. Arrows, Ad Parnassum and the old Signs retired (code kept).
  Fusion genes of slots 5–7 still the old ones until the fusion round.
- From now on every painter gets 10 variants: he is shown 13 candidates (old and new, numbered, one piece) with our tips
  (artistic, quality, Gen Z) and picks ten. Free paints the first three of every painter (`FREE_VARIANTS`).
- Free variants (his rule): 1 and 2 must be attractive, but not the most attractive ones; the best stay for Pro, so Free
  makes people want Pro.
- Miró (18 Dec 2026): 0 Listens, 1 Femme et oiseaux, 2 late canvases (colours no longer neon), 3 Blue field, 4 Sun,
  5 Peinture 1933, 6 Figures, 7 Brush, 8 Night, 9 Burst (`_mrnNew` for the new ones; `_pmFinish` gives the old ones paper
  or canvas). Miró's world, the Gold of the Azure and the Biomorphs retired (code kept).
- Delaunay (18 Dec 2026): 0 Listens, 1 Rythme sans fin, 2 Formes circulaires, 3 Windows, 4 Rhythm, 5 Blériot, 6 Prismes,
  7 Tower, 8 Circles in oil, 9 Premier Disque (`_dlnNew` for the new ones; the kept old ones get oil brush marks,
  `_pmBrushFinish`). Candidates 4, 8 and 13 of his sheet retired (code kept).
- **His rule (18 Dec 2026, angry): Paintiano translates tones into colours.** Pieces must differ above all in colour (every
  surface and shape takes the colour of the tones sounding), not in the number of figures or the pose of the same figure
  in the same colours. Show every proposal on several pieces, and always with pictures next to the names.
- Matisse (18 Dec 2026): 0 Listens, 1 Polynesia, 2 Beasts of the Sea, 3 Icarus, 4 the Lagoon (each band's edge is the
  melody), 5 Harmony in Red, 6 the frames (tone mosaic), 7 Goldfish, 8 Vence, 9 La Gerbe (`_mtnNew` for 3, 4, 5, 7: the
  key gives the ground, every shape the chord sounding). Retired (code kept): the Snail, the Great Seaweed, Ivy in Flower,
  Blue Nude and the Dance (his figures "gymnastics", "golems").
- Rothko (18 Dec 2026): 0 Listens (the Chapel), 1 No. 61, 2 No. 14, 3 Orange and Yellow, 4 White Center, 5 Four Darks,
  6 Seagram, 7 Multiform, 8 Untitled on paper (cream margin), 9 No. 10. Free 0, 1, 2. Black on Grey retired ("almost
  the same on every piece"). The dark ones take the piece's hue (`_rkDark`, `_rkKeyHue`); only Seagram stays
  maroon-brown, tinted by the piece (his word). All Rothko get the soft canvas (`_pmMottle` + `_pmFinish`), no brush.
- Kusama (18 Dec 2026): 0 Listens (Infinity Mirrored Room), 1 Dot chains, 2 Infinity Net, 3 Wall of canvases, 4 Dotted
  Spheres, 5 Infinity Dots, 6 Pumpkin, 7 Flowers That Bloom, 8 Life (tentacles), 9 Tulips (`_kunNew` kinds 1–3). Free
  0, 1, 2. The Dot field retired (one colour on every piece). Her flowers are few, big, flat and dotted: a field of small
  flowers on a dark ground read as Klimt's meadow to him. The Obliteration Room was not taken (kind 0, code kept).
- ONE KUSAMA (19 Dec 2026, his idea: "the inflation of variants devalues it"). On her own she is one painter with no
  variants: the swipe is her next attempt at the piece (`_kuOne`, attempt = the swipe, Free the first 3). The piece is
  measured (`_kuEar`, 18 measures; `_KU_MID` = the library's middle) and decides, never a lot or a quota (his rule for every
  fusion too): her first picture is the way the piece calls for most (`_KU_WAYS`: room, net that tightens = `_kunNew` 6,
  dots, spheres, chains, tentacles), then all her ways once in the piece's order, and between two of them both fused inside
  her (Kusama with Kusama, `_KU_VAR` = her variant of each way): Collage where the piece cuts, Synthesis where it flows,
  Genesis where it grows (`_kuKinds`). A Genesis of a painter with herself crosses the genes of her two variants
  (`_fg9Of`). Out of her language: the dotted bodies ("potatoes") and her copies (pumpkin, flowers, tulips). Inside fusions
  with other painters her ten variants paint as before (`_kuVariant`; fusions checked pixel for pixel). The other painters
  keep their variants until he decides.
- ONE PAINTER for the others (19 Dec 2026, his "do the next ones"; main only when more of them are done): the table `_ONE`
  between `/*ONEBEGIN*/` and `/*ONEEND*/` (source and injector: project files `maliari-240/jeden-maliar/`). A painter with
  `on:1` has no variants on his own: his variants are his ways (`v`) with what in a piece calls for each (`w`), the piece
  ranks them, and after every two he paints those two together with himself (`_onePaint`; every `draw…Overlay` starts with
  the `_oneGo` guard, so adding a painter is a row in the table). Left out of the language: copies of protected works and
  what he calls childish. On: Picasso (without 2, 6, 8), Matisse (without 7, the goldfish), Pollock (without 4), Sam Francis.
  Each painter is shown to him first on a sheet of swipes (6 pieces × 10).
- EVERY SWIPE A NEW PAINTING (19 Dec 2026 evening, his correction: "not ten fixed stops; every swipe paints a new one, as fusions do").
  This replaces the ten stops of the two paragraphs above for every painter that is on in `_ONE`, Kusama too (`drawKusamaOverlay` → `_onePaint`;
  `_kuOne` is the first model, kept in the code). Swipes come in rounds of 25 (`_ONE_ROUND`): in a round every way of the painter is painted
  pure once (swipe 1 = the way the piece calls for most; his rule: all pure variants within the first 25 swipes), the other swipes are inner
  fusions of two, three or four of his ways drawn by lot (a way that fits the piece more often; the same ways in the same kind not twice in a
  round), and one in five of them is a pure way again, painted anew (his word: they may repeat). Synthesis only of two ways and seldom until the
  new Synthesis is on dev (of three or four it was mud); Collage and Genesis by what the piece calls for. All of it is a function of the piece
  and the swipe number, so a swipe can be shared and kept. In the app (`05-main.jsx`, the ← handler and the `?v=` reader) a one painter's ←
  counts on past ten; Free keeps its three (`_variantCap`). The dots still show ten and go round. When a new Synthesis or Genesis reaches dev,
  look at the one painters again and renew their approved pictures (kusama, picasso, matisse, pollock, bloom).
  On since 19 Dec 2026 evening too: Miró, Mondrian, Bauhaus, Kandinsky (Kandinsky has his own signature, so his guard is written by hand).
  Left out of their solo language with his yes: Miró's blue field (a copy of a protected work) and night figures (childish), Bauhaus's
  Homage to the Square and Itten's star (copies). Kandinsky's Cosmic scatter is `solo:1`: painted pure, never in an inner fusion, until it
  is repainted (neon noise; his yes to repaint it, old beside new first).
  Corrected the same evening by him: the Cosmic scatter is NOT noise, it is the note transcript in Kandinsky's hand (as the Mosaic is: every
  note is there, dense notes make a dense picture). It stays as it is, pure only. Beside it Kandinsky got an eleventh way, Cosmos (`_kdnNew`
  kind 5, variant number 10, only the one painter asks for it): a night sky in the piece's colour, a body for each large stretch of the piece,
  the loudest is the sun, triangles stand at the leaps, the density follows the tempo. A way of a one painter need not be one of the ten variants.
  On since 19 Dec 2026 night too: Klimt (all ten), Vasarely, Riley. His rule for near-copies of one protected work: Vega and Blaze change
  with the piece and are painted pure too; Riley's Movement in Squares and Hesitate are `mix:1` — material for inner fusions only, never
  pure. A pure way that comes again is never within four swipes of itself. Rothko is NOT a one painter yet: his inner Genesis and Collage
  are not Rothko (boxes with red blots, round cut-outs); he keeps his ten variants until the owner decides.
  Later the same night (his words: "Rothko must have fusions too, what would ten go round for when it is endless" and "OK, for all"):
  Rothko is on, with his own kinds of inner fusion (`kinds` in `_ONE`): Synthesis (his soft stacked fields) and Collage, no Genesis.
  And the near-copies left out before are back as `mix:1` ways: Picasso 2, 6, 8, Pollock's Blue Poles, Miró's blue field, Bauhaus's square
  and star, Kusama's pumpkin, flowers and tulips. A mix way is never painted pure, never the ground (first member) of a Collage and never
  alone among mix ways: in a Genesis or Synthesis it dissolves, in a Collage it is cut-outs. Fusions with other painters never lost them.
  ALL 24 painters are one painters since 19 Dec 2026 night (his yes): Stella (mix: Jasper's Dilemma, Harran), af Klint, Haring, Mitchell,
  Monet (own kinds: Synthesis and Genesis more, Collage seldom — round cut-outs break his brushwork), Hokusai, Lichtenstein (mix: the
  painting with the clef), Klee, Delaunay, Alma Thomas (mix: Resurrection, Eclipse), RafFel. Every painter's Listens (variant 0) is one
  of his ways; the first swipe is the way the piece calls for most, not always Listens (his word: that is OK).
- Alma Thomas (18 Dec 2026, the second thread, working from the end of the list): 0 Listens (her Sonata), 1 Resurrection,
  2 Concerto, 3 Starry Night, 4 Snoopy, 5 Eclipse, 6 Red Azaleas (order unchanged, so old addresses hold), 7 Air View of a
  Spring Nursery, 8 Snow Reflections on Pond, 9 her watercolours (`_thnNew` kinds 0, 3, 5). Free 0, 1, 2. Every dab is now
  painted with the brush (`_thnDab`: pooled rim, hairs, a dry end, primed canvas and pencil lines between), colours muted
  pigments, no neon. Not taken (code kept): Hydrangeas ("pompoms"), White Dogwood (blotchy white), Music Series (he:
  "like Mitchell"). His remark: soft bleeding blots read as Sam Francis, so the watercolour keeps clear brush marks in rows.
  Fusion genes of slots 7–9 not written yet (they borrow 0–2) until the fusion round.
- Lichtenstein (18 Dec 2026): 0 Listens, 1 Mosaic, 2 Perfect and Imperfect, 3 Mirrors, 4 Brushstrokes, 5 Modern Painting
  with Clef (0–5 untouched), 6 Landscape in the Chinese style (graded dots, no outline; takes the old Landscape's slot),
  7 Composition (the staff as a flying ribbon, the piece's own notes on it), 8 Haystacks (two dot screens), 9 Water lilies
  with reflections (`_lcnNew` kinds 1, 0, 3, 4). Free 0, 1, 2. Retired (code kept): the old outlined Landscape ("the Chinese
  one does it better"), and not taken: the Magnifying glass, the Still life — his reason: the same bowl on every piece,
  only the colour changes, while the Mirrors also change their number. A fixed composition loses against one the piece
  rebuilds. He also watches that a new picture does not read as another painter of the app (Thomas: Mitchell, Sam Francis).
  Fusion genes of slots 7–9 not written yet.
- Hokusai (18 Dec 2026): 0 Listens, 1 the Great Wave, 2 Red Fuji, 3 Thunderstorm, 4 Kirifuri Waterfall, 5 Fuji and its
  reflection in the lake, 6 Carp, 7 Weeping Cherry, 8 Fuji through the cooper's barrel, 9 Fuji behind the bamboo
  (`_wvnNew` kinds 5, 4, 0, 1). Free 0, 1, 2. Every print is now a print: washi fibres and the block's grain (`_wvWood`),
  bokashi wiped smooth (`_wvBok`, no more flat bands). The new prints and the Thunderstorm take a second ink, the piece's
  second tone (`_wvInk2`); the Thunderstorm's sky, summit and cloud bank now follow the piece; the Waterfall was rebuilt
  (the water parts like roots where the passages turn). He asked for the candidates ranked "from most Hokusai to least"
  and dropped the bottom three: the Cranes (a caricature), the Bridge in the Rain (Hiroshige's motif, not Hokusai's) and
  the Large flowers (read as modern decoration). **A candidate is judged first by how much it is the painter.**
  Fusion genes of slots 8–9 not written yet; slots 4 and 5 keep the genes of the old waterfall and bridge.
- Monet (18 Dec 2026, his pick of ten): 0 What he heard and 2 Impression stay as they were (the old Monet was liked as
  impressionism). The other eight are the Paintiano set `_monN` (soft touches `_monTouch` over masses of light and shadow;
  light = the piece's home tone, shadow = its farthest tone, hot note = its third): 1 Nymphéas, 3 the Parliament in the
  fog, 4 Meules, 5 Peupliers, 6 Le pont japonais (he asked for the bridge drawn clearly, with wisteria, as in the old
  one), 7 Coquelicots, 8 San Giorgio at dusk, 9 the rose path. Retired with his yes, code kept: the old Nymphéas, Rouen,
  Meules, Peupliers, Pont. Scenes of `_monN` not taken: Impression (1), Rouen (2), Étretat (8), La Pie (9), Reflets (12).
  Free: 0, 1, 2. Fusion genes of the new slots not written yet.
- Joan Mitchell (18 Dec 2026, his pick of ten): 0 What she heard, 1 Garden, 2 Bursts, 4 Dark Central Mass, 5 Sunflower stay
  as they were. He found Garden, Diptych and Late White "one picture" (knots on white): the strongest (Garden) stays, the
  other two were rebuilt in the new oil stroke `_jmnStroke`: 3 Diptych = two separate canvases, the louder half of the
  piece worked all over, the quieter one left white with tall strokes and drips (`_jmnNew` 6); 6 Late White = a few wide
  strokes on white (`_jmnNew` 7). New: 7 the Fields of the 1970s (blocks of thinned colour, `_jmnNew` 0), 8 Two Pianos
  (upright strokes: across is time, up is pitch, 2), 9 Tondo (the round canvas, 4). Not taken: Tilleul (1), Hemlock (3),
  Ici (5). The old Diptych and Late White are kept in code. Free: 0, 1, 2. Fusion genes of the new slots not written yet.
- Keith Haring (18 Dec 2026): the eight he once chose by vote stay untouched (0–7). Ten with 8 the Labyrinth (`_hrnNew`:
  his all-over line, bands that turn round one another, a band a stretch of the piece) and 9 the Signs (the retired
  Doodle brought back with his yes: without the heart, never more than four figures, the wall one of the piece's own
  tones so that two pieces do not share a wall). Tried and refused: a pyramid on a tarp ("somebody already has one"),
  echo lines round a burst (read as a 1960s flower, not Haring). New pictures for him without extra little figures.
- Frank Stella (18 Dec 2026, his yes): the old eight were neon and flat; all of Stella is now painted in pigment on canvas
  (inside `drawArcsOverlay` the painter runs with `_stSoft` and a wrapped `gc`, then `_pmFinish`; shapes and structure
  unchanged; fusions that borrow his genes are not touched). Ten with 8 Harran (the Protractor fans woven through one
  another, `_stnNew` 0) and 9 the Relief (French curves with scribble, standing off the wall, `_stnNew` 2). Tried and
  dropped by me: the metallic Running V (dull). Free: 0, 1, 2.
- Hilma af Klint (`spiral`, 18 Dec 2026, his yes): ten variants. The old ones are painted in tempera pigment on paper (the song
  colours muted in `drawSpiralOverlay`, `_pmFinish` paper). Slots: 0 Listens, 1 Evolution (new, `_hknNew` 1: a light and a dark
  half, mirrored shells), 2 The Ten Largest, 3 Altarpiece, 4 The Swan, 5 Tree of Knowledge, 6 Primordial Chaos, 7 Botanical,
  8 Adulthood (new, `_hknNew` 0), 9 the Key (new, `_hknNew` 2: slanting bands and the great black and white snail). The old
  Spiral of slot 1 (a crowd of flowers and targets) is retired, its code stays. Refused by him: a late watercolour, wet in wet
  ("blurred like Francis") — do not propose blurred or wet techniques. Tried and dropped by the thread: the Seven-Pointed Star.
- Bridget Riley (`wave`, 18 Dec 2026, his word "out 10 and 7"): ten variants. The old ones are painted in flat matte paint (the
  song colours muted in `drawWaveOverlay`, `_pmFinish` canvas). Slots: 0 Listens, 1 Fall, 2 Late Morning stripes, 3 Blaze,
  4 Cataract, 5 Crest, 6 the twisted ribbons (Zing, new, `_rynNew` 3), 7 Movement in Squares, 8 the Rhomboids of the 1990s
  (new, `_rynNew` 0), 9 the folding discs (Hesitate, new, `_rynNew` 2; his word: one tone only, the home tone, or the strongest
  other tone when home is red, deep at the edges and pale at the fold). The other new ones use the piece's five strongest tones as
  flat paint. The Triangles of slot 6 are retired (code stays). Refused by him: the Curves of the 2000s.
- Victor Vasarely (`bulge`, 18 Dec 2026, his word "6 out"): ten variants. The old ones are painted in flat matte paint (the song
  colours muted in `drawBulgeOverlay`, `_pmFinish` canvas). Slots: 0 Listens, 1 Folklore, 2 Vonal, 3 Vega, 4 Supernovae,
  5 Tridim (new, `_vsnNew` 0: great cubes, each face in tonal bands, some turned inside out), 6 Zebra, 7 Vonal tunnel,
  8 Vega-Nor (new, `_vsnNew` 1: circles in squares, the grid swells where the piece is loud), 9 Riu-Kiu (new, `_vsnNew` 2:
  great lozenges ruled with stripes). The small hexagon cubes of slot 5 are retired (code stays). Tried and dropped by the
  thread: the Belle-Isle pebbles (read as potatoes). Listens (his yes): matte pigment, the inner form the light of its own cell instead of its complement, a calmer swell (`_vsSoft`).
- **His rule (18 Dec 2026): a picture grows with the piece, never painted at once.** As the piece flows, the painting
  is painted. Check every new picture at 15, 40, 70 and 100 % (`window.__pfFull(S, lim)` with the poster tool).

**Single painters**
- Pollock: variant 1 (Classic drip) never changes in structure or density. His strength is being dense and colourful; no more
  "scribbles". The Mural is his "listens".
- Kandinsky stays as he is.
- Haring: his name stays ("inspired by"); his protected characters do not appear, also not in fusions; pure Haring, colourful.
- Lichtenstein's explosion stays as a gene in the fusions although it is no longer a solo variant.
- Mitchell keeps the old impasto stroke in oil colours; dark for minor, heavy pieces, light for major.

**Fusions**
- A fusion is one new picture, not layering, as strong as the solo variants. Three types, all kept:
  **Collage** — cut-outs from the painters' own paintings of the piece, laid on the first painter's;
  **Synthesis** — built on the original first fusion engine; no painter's literal motifs or explicit objects, only traits;
  **Genesis** — one new painter bred from each parent's best genes.
- Collage and Synthesis must not show the same shapes. Explicit shapes belong in a Collage.
- The reference look is the fusions he put on Saatchi Art. "The paintings must be beautiful."
- Synthesis (17 Dec 2026, his screenshot: "pills, terrible"): the first hand drew Alma Thomas's dab and Monet's touch as one round-capped stroke — a pill. Now Thomas lays short runs of her dabs (columns, rows, pieces of her rings, a dab alone; he asked for variety, not only columns) and Monet his two-tone touches (`mdab`). Haring's hearts in the Synthesis only one chord in five ("kitsch"), the others his radiant lines or a disc; the plan is told the heart, so the layout stays. Under every rules version.
- The Mosaic (not the Notes) is a member of fusions of every type (17 Dec 2026, his Y): Collage cuts it as before; the Synthesis paints on the piece's own Mosaic under a veil of its ground (its chords paint no mark); Genesis genes `_FG.mosaic` — no form, hand `tiles` (crisp note tiles in rows), composition `grid`, colour `mosaic` (the notes' own colours on its dark).
- Stars with five or more points, triangles, rhombuses, trapezoids and random polygons read as childish — avoid.
- A change to the fusions must not change the landing page's pictures.

**Showing them**
- Wording everywhere: "inspired by <painter>", never "by".
- Showcase and promo pictures: varied and colourful, no monochrome painting, not one painter in every spot, Matisse left
  out, Hokusai not as a featured picture; a showcase fusion is a beautiful Synthesis rather than a Collage.

- The Tone pad reaches Genesis and Synthesis too (16 Dec 2026, his iPhone: "no difference"): `_fgColour` lifts its colours by `_softAmt`, and the kept fusion paintings (`_FG_KEEP`, `_FU4/5/6`) are keyed by the tone, so a change on the pad repaints them. Pure is unchanged (approved pictures the same).

## 5. How to test
- `tests/paintings.mjs` for regressions (solo painters only — fusions and Signatures are not covered yet).
- **A sheet for his pick** (variants, Signature candidates): build, serve `dist/`, open each painting's address headlessly
  (phone size), take the `<img>`, lay the pictures out in one numbered JPG ("1a, 1b … 6c") and send it in the chat — he
  answers with the numbers. Keep it readable on a phone: at most about twelve pictures a sheet.
- **Candidates for a ✦ are new fusions, not templates:** draw the casts, variants and styles at random over the whole
  space (the last round: 198 fusions for three carols, the best few of each shown), and give every piece a different
  cast and a different look. Re-using the casts already hung on other pieces was rejected ("you repaint what you already
  made — there are millions of combinations").
- A fusion change is checked on a fixed set before and after (Genesis was tuned on 11 pieces × 12 casts on 30 Nov 2026).
- Not written down by anyone yet: the yes / no voting page for old against new variants and the "7-song sheet". The
  scripts that made the sheets lived in a cloud sandbox and were lost on 6 Dec 2026; the next ones go to `_work\` on his PC
  the day they are written.

## 6. Open
See "State today".

## The palette reaches every fusion (29 Dec 2026, his word: "systemically", "the other palettes too")
Since 23 Dec the Synthesis painted from fixed pigments (`CHD`) and did not read the palette; Genesis read it a little, and so
did the solo variants made of the two. Of 528 looks, 93 of 96 Syntheses did not change with the palette at all.
- One place for all: `_S8` → `paintSheet` → `recol` + `palMap`. A pigment gets the hue its nearest tone has in the chosen
  palette; paper, ink and greys stay. Black and white is untouched. Harmony has its own rule since 31 Dec (below). Custom takes the user's colours.
- What was already hung keeps its colours **in its own palette**: a ✦ Signature, a ♥ and a link from before. A new ♥ carries
  `cn:1`, a new link `&pn=1` (also let through in `api/og.js`). `_palOld` in `05-main.jsx` decides it, `gc.old` carries it to the painter.
- A few tones have the same colour in two palettes, so a painting built on one such tone looks alike in both. That is not a bug.
- HARMONY too (31 Dec 2026; he saw an orange Pollock beside the violet-blue Mosaic of the same piece: "fix all of it", then "they are all
  there" = every tone in the Mosaic may be used, and "optimise it"): `toneMap` in `_S8`. Each pigment stands for one tone the piece plays:
  the hue moves little, two pigments take two tones, and the piece's main colours must be in the picture (`LAM`). Lime and green are taken
  down, lemon goes to the warm side, Klimt's gold stays gold. The first try (only the most frequent tones) made Gymnopédie all green: turned down.
  Those who keep their own colours (`OWN9`: Mondrian, Lichtenstein, Bauhaus, Klimt, Hokusai, Picasso) keep them when alone, and so does a picture led by the Mosaic.
  Signatures, old ♥ and old links keep their colours by the same `cn` / `pn` marks. Paintings in the approved set (links without `pn`) do not change.

## Colour rules from the owner's critical review (18 Dec 2026)

- Colours come from the piece's tones, but never neon: muted pigments, and with restraint ("not over-coloured"). Once he says OK to a picture, it is not changed again.
- Klee: the Garden's night and the Construction's ground and blocks take the piece's colour; the Garden's blades stay white.
- Miró: no round discs and no amoeba blobs. Burst (9) = a small splash with drops, approved as it is. Brush (7) = short coloured brush strokes with drops flung past the end, as plastic as the black strokes. The red, the sun and the stroke on blue take the piece's colour.
- Delaunay: the simultaneous partner of a colour is the piece's own farthest colour family (`_DL_FAM`, set only while a solo Delaunay is painted), not the wheel's complement, so pieces no longer all show the whole rainbow; dark grounds lean to the piece; Rythme (4) is muted.
- Matisse: Vence (8) cuts each leaf in the colour of its own tone; La Gerbe (9) uses only the piece's own papers. The frames (6) were left as they are.

## Picasso: ten pictures (18 Dec 2026)

- The eight he had stay as they were (the owner: Analytic cubism and the Light line stay "for sure"), in the same slots 0–7; new are 8 Violin and sheet music (papier collé of 1912) and 9 The card table (Avignon 1914: planes dotted note by note, the ace, the glass, the pipe) — `_pcnViolin`, `_pcnCards`, on the engine of Bottle and glass.
- Turned down, do not propose again for any painter: naive figures — little hands, birds, faces, flowers, animals ("infantile, awful"). New pictures must be grown-up and as close to the painter as possible; he asks "which of these is most Picasso?" and wants that kind.
- Decided (18 Dec): the Light line stays abstract. A motif at its end (a head, a guitar, a bull) was tried and turned down — "we would be going into something we do not fully master".

## Pollock: ten pictures (18 Dec 2026)

- Slots: 0 What he heard (Mural) · 1 Classic drip (never changed) · 2 Autumn Rhythm · 3 Full Fathom Five · 4 Blue Poles · 5 Convergence · 6 Shimmering Substance (left as it is, his word) · 7 Galaxy · 8 the black pouring with islands of the piece's colour (1951–52) · 9 Greyed Rainbow (1953). New ones are `_pknNew` (kinds 0, 2, 4, 6). The Deep and White Light are retired (code kept).
- Blue Poles and Convergence throw the piece's colours a little quieter (`_pkMute`): the pure enamel read as neon.
- The owner on the first sheet: "all of one kind" — seven of twelve were dense webs of 1947–50. Rule for every painter: the ten must differ from each other at first sight, so take them from different years and techniques of the painter, not ten takes on his best-known one.
- Stay true to the build of the original: Summertime was shown in three rows to fill a tall canvas, he asked "did he really paint it in rows?" — he did not (one long band), and as one band it is too thin on a tall canvas, so it is out. Also out: Out of the Web, and a try at the late colour planes (Easter and the Totem) that did not read as Pollock.

## Bloom (the Sam Francis engine): ten pictures (18 Dec 2026)

- Slots 0–7 as they were (What he heard, Cells, Blue Balls, Edge, Big Red, Hanging, Matrix, Mandala); new are 8 the thrown canvas of the 1980s (small splashes all over, each in the tone of its note) and 9 the cascade (1958: the colour falls aslant, the corners stay white) — `_frnNew` kinds 2 and 3.
- Blue Balls stay blue ("they are blue balls"), but which blue is the tone's (`_frBlueOf`: toward turquoise or violet, cobalt or ultramarine), with a few small spots in the piece's own colour.
- His bright colours stay: the owner — "if he painted neon, leave it". Quieten a colour only where the painter himself did not use it. Only the lime green was drawn a touch toward viridian.
- Left out: a field with black cells (one more cloud, like slots 0 and 4) and a zigzag trail — the owner asked "is that pure Francis?" and it was not: his bands of the 1980s cross and knot, the tidy zigzag was ours. Say for every new candidate what is the painter's own build and what is our adaptation, before he has to ask.

## Mondrian: ten pictures (18 Dec 2026)

- Order (his: the three pale ones apart from each other): 0 What he heard · 1 Victory Boogie Woogie · 2 Composition with Red, Yellow and Blue · 3 Composition in Colour A (1917) · 4 New York City · 5 Broadway Boogie Woogie · 6 Composition in Oval (1914, new) · 7 Lozenge (left as it is, his word) · 8 Tableau I (1921, new: lines that stop short of the edge, grey and blue-grey planes beside the primaries) · 9 Checkerboard (1919). New ones are `_mdnNew` (0 oval, 1 tableau).
- His colours only: "those pastel colours are not Mondrian" was said of an oval in the pale of every tone (green, violet, pink). Pale is fine as long as it keeps to red, yellow and blue — the old pale ones (Colour A, Checkerboard) stay for that reason, and the oval now takes a faded rose-red, an ochre or a grey-blue, whichever its tone snaps to.
- Not to be proposed again: the Gray Tree and Pier and Ocean (retired earlier, code kept).

## Bauhaus: ten pictures (18 Dec 2026)

- Order: 0 What it heard · 1 Vorkurs forms · 2 Albers' Fugue · 3 Bayer poster · 4 Arches · 5 Homage to the Square · 6 Weave (Stölzl) · 7 Construction (Moholy-Nagy) — the eight it had, in their slots — · 8 Itten's colour star (new) · 9 Feininger's shards (new). Both new ones are `_bhnNew`.
- Itten's star: the shape and the seven steps from white to black are his; that the piece fills it is ours — a tone lights the next step of its own ray each time it sounds, so the rays of tones the piece never plays stay pale.
- Feininger: a shard for every phrase in its own tone, as high as the phrase climbs, with a beam of light and a dark facet beside it.
- The Weave is dyed wool: the tone's colour as a muted pigment, never a bright thread (his "mute 7").
- The black bar across the Bayer poster is the poster's own, not an empty strip.

## Genesis rules 8: the weak genes mended (18 Dec 2026, his word)
New fusions paint under rules 8 (`_FU_RV_NOW=8`, `&r=` up to 8); rules 1–7 paint exactly as before (55 pairs checked pixel for pixel).
The composition of today's Genesis stays (`_fgLayout`): he liked it, new engines without it were "tapety", "počmárané zemiaky".
Changed only where a gene was weak (audit of 55 pairs):
- Klee: forms of Castle and Sun (rectangles, roofs, now and then the sun) in place of fish and Delaunay's rainbow half-discs; his magic squares as the ground (`squares` v8).
- Miró: his blob only (no stars or eyes — infantile).
- Kusama: the infinity net as a sunflower body (`infinity` v8), not dots scattered like wallpaper.
- Kusama's hand: on a night ground the glow (slow piece) or glowing dots (lively piece); on a light ground her dots. He likes the neon glow on the night.
- **One gene per piece, never two at once** (21:53: "buď jeden alebo druhý, ale použiť"): a painter with two strong ways paints one of them, the piece decides which, so each is used. Miró: thin line, or in a loud dense piece the heavy black of the late canvases. Pollock: coloured skeins, or in a minor piece the black pourings of 1951.
- Second round (22:27, his Y): Bauhaus without Delaunay's rainbow half-discs; Haring without hearts, his colour gene on the black of the subway drawings; Francis's cells soaked into the canvas (soft edge, no outline); Monet's ground the light on water in the piece's key (it was lilac everywhere), his touches as the short strokes of his paintings (`touches8`, `_monTouch`).
- Francis × Hokusai keeps the woodblock look, the cells not soaked (22:40 his word: the old one was better, too soft now).
- Stella (23:01, his Y): his protractor whole (`protractor8`, Harran II: a half-disc of touching bands, a thin line of raw canvas between them) in place of thin quarter-arcs with gaps that read as a wifi sign. Kandinsky reviewed and strong: unchanged.
- af Klint (23:22, his Y): her petals read as little fish — in their place her disc in two halves of two colours (`klhalf8`, the Ten Largest, the Swan series); targets were tried and dropped (they read as Kandinsky).
- Klimt (23:35, his Y): his forms edged in gold leaf whatever gives the colour (without gold his curl was a snail line, like af Klint's); gold mixed into the colour turned muddy and was dropped.
- Riley and RafFel reviewed (23:45): strong, unchanged. Vasarely (00:03, his Y): `bulge` v8 is Vega — the grid fills from the middle outward as the piece plays, a form in every cell, swelling toward the middle (it was a few discs scattered on a chessboard).

## Kandinsky: ten pictures (18 Dec 2026)

- Order: 0 What he heard · 1 Cosmic scatter · 2 Composition VIII · 3 Several Circles · 4 Circles in a Circle · 5 Yellow–Red–Blue · 6 Improvisation · 7 On White II — the eight he had, in their slots — · 8 Murnau (1909, new) · 9 Dominant Curve (1936, new). Both new ones are `_kdnNew`.
- Slot 1, the Cosmic scatter, must stay in slot 1: For You opens with the Mosaic, then Kandinsky's slot 1, then the Signature (`feedStepsRef` in `05-main.jsx`). The owner reminded us of this when it was about to be retired.
- Colours: `_KD_MUTE` turns the piece's colours into oil pigment (strong, never neon) for every picture except the Cosmic scatter, Several Circles and Yellow–Red–Blue, which stay as they were.
- The Improvisation stays soft (his choice over a hard-edged rework): it got the trace of a brush inside its masses, the canvas, and room to use the whole height.
- Murnau: the village round a tower under the mountain is his; the fields take the piece's colours stretch by stretch and the mountain is as high as the piece climbs. Dominant Curve: the curve, the circles above and the steps below are his; the curve takes the piece's colours as it goes and is wide where the piece is loud.
- Tried and not taken: a hard-edged Improvisation, Composition VII, Succession (signs on stems read as childish). Thirty (1937) was not built: it is black and white and would be the same for every piece.

## Klimt: ten pictures (18 Dec 2026)

- Order: 0 What he heard · 1 The ornament dress · 2 The golden vine · 3 The golden rain · 4 The Kiss · 5 Tree of Life · 6 Farm Garden — the seven he had, in their slots — · 7 On the Attersee (1900) · 8 Apple Tree I (1912) · 9 Water Serpents (1904–07, without the figures). The three new ones are `_kmnNew`, his pictures without the gold ground.
- Attersee is a version, not a copy (the owner's word after he sent the original): his are the still pearl surface in mist and the sparse flat wavelets; ours are the far shore (its skyline is the opening's melody, the horizon as high as the piece lies, the side by its first note) and the colours, one per stretch of the piece. A loud green is pulled to his lake green.
- Brush marks are never ellipses ("pills") and never long stripes; a new picture must not read as Monet or Mitchell. Three attempts at the lake from memory missed: get the original before coding a picture after one specific work.
- `_KM_MUTE`: in What he heard, the ornament dress and The Kiss the rings and inlays take the piece's colours as enamel pigment, not neon.
- What he heard: the gold leaf is laid before the ribbon that lies on it. Before, a column of leaf laid after its ribbon had begun painted the ribbon over, and Silent Night lost its left third.
- Retired earlier and not offered again: Birch Forest, Mosaic Field.

## RafFel: ten pictures (18 Dec 2026)

- Order: 0 What it heard (Golden music) · 1 The Thread · 2 The Constellation · 3 The Sunflower · 4 Circle of fifths · 5 Tonnetz · 6 Chladni figures · 7 Penrose · 8 Harmonograph · 9 Strings. Free: 0, 1, 2 (unchanged).
- 1, 2 and 3 painted again (`_rfnNew` 6, 7, 8): the Thread a ribbon as wide as the piece is loud filling the sheet (was a small wire knot), the Constellation a sky wheel of dust with a few sharp gold-rayed stars (was blurred clumps), the Sunflower real seeds pointing to the heart (was coloured ovals, "candy"). Chladni: finer sand, sharper figures.
- New (`_rfnNew` 0, 1, 2, 4): Tonnetz (Euler's net: only the triangles the harmony passes through are lit, the other copies of a held triad half; the gold thread only between neighbouring triangles — his pick "something between" the full and the sparse version), Penrose (tiling laid outward from the heart, one colour per stretch), Harmonograph (two damped pendulums tuned to the piece's main interval), Strings (a monochord, one string per tone).
- Colours: `_rfPig` gives his own paintings the piece's colours as pigment on his night, never neon; gold stays. Fusions sample his engine with `_RF_SAMPLING` on, so their colours stay as they were.
- Retired (his word): the Fan (slot 5, a plain burst of rays). Tried and not taken: Epicycles, Surface (drops and rings).

## Bauhaus, What it heard (18 Dec 2026)

- A filled form that would lie on the great form in the great form's own colour is drawn as an outline: on Silent Night red squares ran together with the great red square into one shapeless block.

## Genesis rules 9: genes by variant (19 Dec 2026, his word, overnight; not on dev until his yes)

- His idea (00:13): every one of a painter's ten pictures has genes of its own; a painter comes into a fusion with his variant, and a
  swipe up deals the next variant with its genes. The variant is the one the fusion already deals every member (`F.phs`, the same the
  Collage cuts from), counted as his own overlay counts it (`_capN`, Free sees three).
- `_FG9[key][slot]` in `02-draw.jsx`: f = forms, h = hand, g = ground (night, deep, tonic, pale, paper, ochre — in the piece's key),
  l = how the composition is set (big, fine, mirror always; gather, spread, low, high, tilt, ring, edge, split, refl only where the
  composition builds nothing under its forms). Slot 0 keeps the rules 8 genes. Only the painter's own pictures are read: no motif,
  no other painter's form or composition. Light grounds mute the colour; glow only on the dark.
- Not used (infantile): stem (pins), leaf (fish), star, eye, heart, the arch (Delaunay's). `_FU_RV_NOW` 9, the `&r=` clamp 9 in `05-main.jsx`.
- Rules 1–8 repaint exactly as before.
- The Synthesis (rules 5 engine, `_fuSynth5`) had its own variant genes from October (`_FU0_VAR`, six to eight a painter, in the
  old order, with hearts, stars, eyes, stems). Under rules 9 it reads `_FU0_VAR9`: ten a painter, slot for slot with today's pictures;
  a picture that stayed keeps its October entry. Rules 5–8 unchanged (38 of 38 Synthesis checks pixel-identical under rules 8).
- REVISION (19 Dec 01:28, his word: "každý variant má svoje špecifiká… nezjednodušuj"; the first version gave Haring one figure and
  Hokusai one wave in every variant). Every slot, Listens too, now has the concrete elements of its own picture: about 120 new
  forms `v9*` (`_FG_FORM9`, drawn in the Genesis and, through `_fu0Mark`, in the Synthesis), each variant its ground, hand, colour
  (mono, primary, gold, grey, pastel, dark) and layout. Brush forms are `_thnDab` strokes, never ellipses. Thrown out on review:
  fog towers (chimneys), reeds (hair), a star-shaped rhomb, a pacman pad, lips, flowers, star-shaped ink splats (now soft blots).
- Genesis rules 9: the member dealt the form leads (72 %), the other members' variant forms come in at 28 % (`/*F9MIX*/`).
  Rothko's multiplying glaze burned black on a mid ground: there his fields lie flat (`/*F9VEIL*/`).
- Synthesis rules 9: the ground is the variant's own (80 % the first member's), no longer always black (`/*F9GR*/`); the song's
  colours are laid as pigment (`/*F9PIG*/`); the painter on screen paints two marks in three, the others share the third (`/*F9RR*/`).
  Weak still: Monet, Mitchell and Klee Synthesis rows look alike (the engine's dense hand); to look at in the Synthesis audit.
- 19 Dec 07:53–08:39, his word after the audit (old / new / new forms with old colour, on Pollock × Hokusai, Lichtenstein ×
  Hokusai, Picasso × Pollock): "všetko ponechať staré". The Genesis variant genes are switched off (`_FG9_ON=false` in `_fg9Of`):
  the Genesis paints every variant with the rules 8 genes, pixel-identical to rules 8. The table and forms stay in the code. The
  Synthesis by variant (rules 9) stays on. 08:45 he made it precise: only the pairs on the pictures keep the old genes
  (`_FG9_OLD`: Hokusai × Pollock, Hokusai × Lichtenstein, Picasso × Pollock); all else new, then the Genesis audit painter by painter. Lesson: every change of genes is checked against the strong pairs (landing, audit) first.
  19 Dec Genesis audit done: for all 24 painters, each variant 2-10 x Lichtenstein, Hokusai, Matisse (Picasso where needed) was judged old vs new (his tables from an outside critic, then my objections on 17 disputed cells, his word on each). Picks in `_FG9_OLDV` (slots that keep the old genes) and `_FG9_PAIR` (per-partner exceptions); other partners and fusions of three take the slot's default. Landing pairs and slot 0 stay old.
- How the Synthesis is made (for the audit): every member is cut to a dozen genes (marks, size, layout, edge, alpha, density, tone)
  of his variant; they are crossed with equal weight into ONE hand that paints the whole song on black in the song's own colours,
  each chord's mark taken in turn from a member's vocabulary. The Collage cuts the members' real paintings; the Genesis deals each
  gene (form, hand, composition, colour) to one member.
- **Synthesis, rules 9, after eighteen passes with an outside reviewer (19 Dec 2026; the first phase is closed with step 18, the reviewer's 8.99 — the frozen reference).** Step 17 rebuilt four families at once in forty minutes and the review called Francis a critical regression (hard strips instead of his translucent pigment): step 18 is a curated choice, picture by picture (`B17` / `F17` in the cells: 42 pictures back to step 16, 51 new ones stay). Eight proposals for four pictures (Francis L3 M4, Picasso M3, Haring H6; a cell's `alt`, painted with `__S9ALT` 'a' / 'b', 'k' = step 17) are candidates for the second phase and are not wired in. Lessons: one construction at most once or twice in a family; a new picture goes in only if it beats its strongest predecessor; Francis is pigment and translucency, Haring a living gesture, Picasso space that changes, Stella the law of the format. The work was
  done on Gymnopédie only. A picture is addressed as leader.variant.partner (`_FS9_CELL`, read by `_fs9Cell`; the variant is the
  link's `v`, the label on the review sheets is v + 1). A cell may name a **scene** (`scn:['name',{…}]`, `_S9_SCN` before
  `_fuSynth5`): the picture's own space, painted on the ground before the marks, which then all but step back. Nothing in a scene
  has a fixed place: `_s9Song` reads the piece (peak, quietest place, highest and lowest point of the melody, widest leap, second
  peak; the contour and the loudness in 48 steps; its most frequent tones) and `rd` says which two places a picture listens to.
  The partner changes how a picture is built (`m`: L contour and raster, H the bent line, M the cut strip), not only its colour.
  Families of scenes: pc*, mon, vega, har*, blo, ste* (passes 11–13), kan / lic / kus / kli and their second sets (14–15), pil (16),
  har2 / fra2 / pic2 / ste2 (17: Haring, Sam Francis, Picasso, Stella, five constructions each). `globalThis.__S9ALT='0'` paints
  the cell as it was before its scene (for a before / after sheet). His rules that came out of it: no quota and no lot — what a
  picture looks like is a function of the piece; a carried-over law is built anew, never a copied picture; breadth without variety
  earns nothing; weak pictures are reworked before they are shown; no soft lumps ("potatoes"). Rules 8 and older, the Genesis and
  the landing pairs are untouched (checked pixel for pixel against dev). The painters' inner Syntheses (one painter, see above)
  paint with these rules as well: Rothko's and Monet's approved pictures were renewed for that. Open for a second phase: the
  depth of single pictures (always with A / B and the state before), Für Elise, and what the last review left open.
- **Synthesis of a painter with himself (rules 9, 20 Dec 2026).** Two variants of one painter make ONE new picture by his hand; the
  two variants only say what is in it (entry in `_fuSynth5`: all keys the same → `_fs9Self`). His verdicts, one by one, old beside
  new: NEW = Miró, Klee (`_S9_SF`: the kinds' own functions take orders), Mondrian (`_fs9Mond`: lines the way of one variant, planes
  the way of the other), Picasso, Hokusai, Monet (`_fs9Told` + `_S9_PRE`: his own composing picture gets orders through `_S9_Q`;
  Monet = the motif of one variant in the light of the other, `_S9_LT`), Kandinsky (`_fs9Kan`; the Cosmic scatter stays out).
  Klimt NEW since his "1" (his listening ribbons `_kmListen` take orders through `_S9_PRE.gold`: variant A how the ribbons run, B the ground).
  Matisse OLD, but its stamped discs are his cut papers (`v9mtcut`: coral, Vence leaf, algue, feuille from `_MT_SH`) and its stars the
  broad star of Icarus (`v9mtstar`), larger, full colour, a paper that would lie on another slides down to a free place (`_FG9_MTPL`);
  9 + 4 and 6 + 9 he liked as they were and they are untouched.
  Kusama NEW since his "1": one picture of her Dot chains (`_fs9KuC`, `kusamaPhaseChains` told through `_S9_Q.kc`): variant A gives the mark
  (`_KU_MK`: the room's light, the net's loop, an eye, a dotted sphere, a tentacle tip, else her dot; `_kuMark`), variant B how the chains
  run and their ground (`_KU_RUN`); the chains swell where the piece is loudest. Pumpkin, Flowers, Tulips give only a ground colour.
  Rothko NEW since his "1": one picture, the stack of variant A (how many fields, their sizes, which is lighter) in the colour and key of
  variant B (`_fs9RotK`, `_RK9_KEY` through a hook in `_rkCss`; with the listening one the other variant paints in the Chapel's dark).
  A high-key stack (3, 4, 7) is read around its own middle light. Blue against yellow goes olive where veils overlap: No. 10 gives blue and pale.
  Bauhaus NEW since his "1": one new sheet (`_fs9Bh`): variant A gives the forms and how they are made (`_BH9_SH`), variant B the law
  they are laid out by (`_BH9_OR`: listening, grid, bands, poster axis, nesting, woven rows, diagonal, rise from the ground); equal stretches
  of the piece, colour from each stretch's leading tone, quiet stretches thinner, the loudest one great form. Homage gives the ground, Itten's circle the hues.
  Pollock NEW since his "1" (20 Dec): one poured picture (`sfPol`, on in `_fs9Cell` for him only): variant A gives the paint (`MAT`), variant B how
  the pouring is organised (`ORG`: all over, loops, dense middle, crossing diagonals, even dabs, band, islands, strata); Blue Poles gives only colour.
  Stella NEW since his "1": ONE construction (`sfSte` → `ste2`), never two side by side: variant A how the bands are made and coloured (`MA`, `PAL`),
  variant B the construction, each its own (`KB`: squares, protractors, chevrons, turned squares, shaped canvas, interlocking rings, notched L-bands,
  relief crescents; his word: no repeated builds). Jasper's Dilemma and Harran give only colour.
  RafFel NEW since his "1" (20 Dec 14:47): ONE figure (`sfRaf`): variant A the material (golden bands, thread, stars, seeds, wheel cells, Tonnetz
  triangles, Chladni sand, Penrose rhombs, harmonograph lines, a string's standing wave), variant B the law, each its own construction (golden spiral of
  squares, Lissajous, sky wheel of fifths, phyllotaxis, sectors and rings, the Tonnetz walk and its echoes, nodal lines, five-fold symmetry, damped
  pendulum, strings). The same variant twice = his own picture. 8+1 stays as it was (`_S9_RFOLD`, his word 14:58).
  Francis NEW since his "1" (20 Dec 15:55): ONE picture of stains (`_fs9Fr`): variant A is his real picture of the piece, stain by stain (read through
  `_FR9_CAP` from `_frBuild`), variant B's law re-orders it (colonies on the melody, a tissue from the loudest place, a few great balls, out to the
  edges, one heap, rows running down, matrix bands, a mirrored mandala, thrown splashes, a cascade). His word on the first try: B's layout in A's
  paint only looked like a Francis solo; a Synthesis must give a build none of his pictures has.
  Vasarely NEW since his "1" (20 Dec 16:19): ONE grid of his units (`sfVas`): variant A the unit (mixed forms, Folklore's square with lozenge or disc,
  Vonal's nested lines, Vega's checker, Supernovae's square-to-disc, Tridim's cube, Zebra's stripe, ruled lines, Vega-Nor's ovals, Riu-Kiu's bands), variant
  B the grid's law: its deformation F, its values V and the order T in which the piece's colours run (the song's grid drawn to the melody, Folklore's
  permutation, pyramids, a sphere, a wave, folded cubes, a pressing sphere, the tunnel, several bulges, crossing diagonals).
  Riley NEW since his "Y" (20 Dec 17:09): ONE field of her bands over the whole canvas (`sfRil`): variant A what a band is made of (wide flat bands, Fall's
  black line thickening and thinning, Late Morning's colour sequence, Blaze's zigzag edge, Cataract's pairs of thin lines, Crest's graded stack, the three-strand
  ribbon, the Rhomboids' lozenges), variant B the law that carries them (the melody, Fall's growing wave, verticals narrow where loud, rings round the peak,
  a travelling phase, a converging bundle, the braid, chevrons). Movement in Squares (7) and Hesitate (9) give their colour (as A the whole palette, as B every
  other tone) and their fold: the bands press together toward a fold that sways with the melody; no squares, no discs.
  af Klint NEW since his "Y" (20 Dec 17:48): ONE new diagram of hers (`sfAk`): variant A the signs (split ovals, the snail, oval with inner spiral, stepped
  triangle, lotus, leaf pairs, thin spirals, buds, almonds, the Key's ringed spiral), variant B the order (an axis that branches, two halves, a chain, a pyramid
  with rays, a horizon and its reflection, a tree, one spiral path, stems, a rosette, diagonal bands); the song places the signs in time order, loudest largest.
  Haring NEW since his "Y" (20 Dec 17:48): ONE new mural (`sfHar`) drawn with his own cast (_hrDancer…_hrCreature, round dog, pair under the heart): variant A
  who is in it and how (dancers, white chalk, hatched acrobats, the crowd with signs, the poster's two radiant ones, the giant, icons, pairs under the heart,
  pipes, signs), variant B how the wall is organised (the snake, the subway panel, the tower, a frieze, a radiant centre, the hill with its ladder, the grid,
  the heart's path, the maze, the all-over field).
  Mitchell NEW since his "Y" (20 Dec 18:30): ONE new canvas (`sfMit`) painted with her own strokes and drips (_jmnStroke, _jmnDrip) in three tiers
  (big, medium, thin whips): variant A the hand (length, angle, bursts as radiating sunflower masses, heads, dark, white, wash, vertical, horizontal, curved),
  variant B where the masses stand (along the melody, a garden, two masses, a diptych, the centre, a band with drips, two crossing, stacked fields, all-over,
  a tondo). Every stroke is at least four times longer than wide ("hovienka" were short wide strokes in brown: never again).
  Lichtenstein NEW since his "Y" (20 Dec 18:30): ONE new panel picture (`sfLic`) in his dots, hatching and black outline: variant A the motif (burst, icons,
  hatched planes, mirror bands, brushstroke, dotted hills, the staff, domes, lily pads), variant B the order (two panels, grid, diagonal planes, oval mirror,
  three sweeps, landscape, diagonal band, floor perspective, pond, the Composition's three panels); variant 5 gives only colour.
  Delaunay NEW since his "Y" (20 Dec 19:14): ONE new picture of his discs of simultaneous contrast (`sfDel`, his _pmSector, each colour beside its
  complementary): variant A how a disc is made (quadrants, half-discs, thin rings, the Windows' three rings of facets, the Rhythm's black-and-white ring, small discs,
  transparent prisms, the Tower's red lattice, the oil's open rings sliding off centre, the First Disc's quadrants), variant B where the discs stand and how large.
  Thomas NEW since his "Y" (20 Dec 19:14): ONE new canvas of her dabs (`sfTho`, _thnDab, colours muted toward olive): variant A the dab, variant B the order
  (columns, arcs from beside the canvas, bending rows, columns broken briefly by the quiet, bands with a plain stripe, a fan, a step, a quilt, a fading field, wide rows).
  Resurrection (1) and Eclipse (5) give only colour; as the second variant the order is the first's own. His rule: no two pairs may look alike (2+5 and 8+5 were).
  OLD (`_S9_OFF`, their builds stay in the code and are not entered) = Matisse. Not done yet:
   none. His rules: (1) a figure of one variant set into the world of the other is a COLLAGE, also for the same
  painter ("you paste something on something") — never again; the way that works is one composing picture taking orders from both
  variants. (2) Only TODAY's solo pictures may be used (the variant list in each `draw…Overlay` comment): no retired picture, no old
  look of a variant. (3) A copy of a protected work (`mix:1`) never shows its motif readably, only a thing or a colour of it.
  Same variant twice, or a pair a build does not cover, paints as before. Monet's approved pictures were renewed (his inner Syntheses).
- **Pollock leading a Synthesis with other painters (his yes, 20 Dec 2026):** his marks are poured and dropped with the bodies of his
  solo code (`v9skein`, `v9drop` in `_fu0Mark`; no stamped discs, no beaded line), and with Lichtenstein, Hokusai or Matisse the guest
  is in the picture through Pollock's own line (scene `gP` on the cells, five builds by variant, places from the piece): loops filled
  with Lichtenstein's dots, with Matisse's flat pigment (no black contour, the plane a little off the line — it read as leaded
  glass), waves of the pour over Hokusai's flat blues. Variants 0 (Listens), 4 and 6 keep their cells; Pollock as a guest, with
  himself, and the landing pairs paint as before. `__S9ALT` 'k18' = the state before.
- **In the code, not in the app (workshop only, `__S9ALT` 'nite'):** the guest print on the leader's own picture for other leaders
  (`_fs9Guest`, `_S9_GST`) and the self scenes `sfPol`, `sfSte`, `sfFam`. None of it has his yes: those fusions paint exactly as in
  step 18 (checked pixel for pixel). His rule for it: in a
  Synthesis a guest is never a pasted shape or layer (that is a Collage) and never only a colour; a mark is taken from the painter's
  solo code, not drawn anew simplified.

## Genesis, rules 9 — the critic's rounds K01–K06 (19–20 Dec 2026)

- **What it is.** When a painter leads a Genesis of two different painters (variant 2–10), the picture is built from that
  variant's own painting: `_FG9_POD` gives every variant a composition ("pod", drawn by `_fg9Pod`) and a second one that a trait
  of the piece calls (pace, regularity, voices, leaps, loudness, energy, minor) — never a draw, never a quota. All 24 painters
  have pods now. The critic's score went 8.15 → 8.67 on Gymnopédie (target 9.00; no single picture is above 8.9 yet).
- **Not touched, checked pixel for pixel against dev:** Listens (slot 0), the landing pairs (`_FG9_OLD`), the eight exhibition
  pieces (`_G95_KEEP`), rules 7 and 8, and `pollock.3.matisse` (`_G95_S8`, his word: the old picture stays).
- **A painter with himself** (the one-painter swipes) is outside these rounds: `_g95Lead` returns 0 when all keys are equal.
  Two more things are held back for him: the muting of colours on a dark ground (`_fg9Ground`, argument `self`) and Haring's
  genes without suns (`_FG9_SELF` keeps the ones he had). Only three of his control pictures changed with the rounds
  (bloom-v7: Francis's cell without the long stalk; kusama-v2, kusama-v5: her cluster or whole canvas by the piece's pace).
- **His rules from these rounds.** Nothing pasted on anything: no cut-out paper, no strip across the canvas, no line thrown
  over the forms. The partner is not shown by its motif; it must be necessary to the picture. Francis is a soaked stain on
  white, never an outline. Rothko leading has no forms at all: the fields are the picture (`rkF`; soft edges by the shadow
  trick, because Safari has no `ctx.filter`).
- **Trap.** All pods share one `switch`: a name used twice silently takes the first (Riley's `wb`/`wr` once hit Monet's).
- **Workshop only:** pilots `P1a/P1b` (Miró), `P2a/P2b` (Riley, the picture is her lines), `P3a/P3b` (Rothko) have no variant
  pointing at them; he likes Miró B. For the critic: one zip, Gymnopédie sheets + pilots, about 10 MB.

## Genesis, rules 9 — first phase closed (rounds K07–K28, 20 Dec 2026)

- **State.** The owner set the bar of the first phase at 8.90 from the outside critic for every painter family, Pollock the
  only exception (he holds Pollock himself: natural poured shapes only, not rebuilt; 8.78). All 23 other families are at
  8.90–9.10 on Gymnopédie. On dev and main by his word of 20 Dec 22:39.
- **How a family got there.** A family gained points only when every variant got a build of its own, taken from the
  handwriting of its solo picture, drawn by one engine in `_fg9Pod` that clears `items` and paints the whole canvas in
  `under`: `dl` Delaunay, `kl` Klee, `hrn` Haring, `bhs` Bauhaus (four variants), `mro` Miró, `ksm` Kusama, `ath` Thomas,
  `mnt` Monet, `rff` RafFel, `hks` Hokusai, `mtl` Mitchell, `sfr` Francis, `lch` Lichtenstein, `mts` Matisse, `klm` Klimt
  (four variants; the rest are the bands `kb`). Pod names are `XXn` and `XXnb` (the second form the piece calls: mirrored,
  another ground). The song sets measures (sizes, widths, counts, where it stays bare), the leading note the colour.
- **The partner** changes the law of the whole build, never adds its motif: Lichtenstein squares and prints, Hokusai pulls
  the build into a current round the loudest place, Matisse leaves few large forms, Picasso folds or faults the canvas. The
  critic's weakest mark was always the dialogue: two partner rows that share one build lose points.
- **His words from these rounds.** Hokusai × Lichtenstein is not on the landing page and was rebuilt; only Hokusai × Pollock
  and Picasso × Pollock stay locked (`_FG9_OLD`). Lichtenstein's Brushstrokes as smooth tubes were "artistically bad": the
  stroke is built from the bristles of his solo picture. Lesson: render the solo variant first and build from its hand.
  Matisse leads as a painter (flat fields edge to edge and a brush arabesque), not with cut-outs laid on paper. Kusama's
  pumpkin, flowers and tulips are never a readable object: the form is only a change of one dot lattice.
- **Left for a second phase** (the critic's notes are in the project files, `maliari-genofond/k19`–`k28/recenzia`): partner
  rows that are still close (Hokusai L/P 8 and 9, Lichtenstein P4/P6/P8/P10, Matisse P4/P8), Klimt 6 as growth, Mitchell 8/9.
- **Workshop hooks** (`__PF_POD`, `__PF_PK`, `__PF_LEAD`, `__PF_NOBIG`) and the unused Matisse pods `T1–T5` were removed
  before dev; to render a partner row in the workshop again, put a local hook back and take it out before the push.

- 20 Dec 2026 (the owner: "the quieting can go" for the painters whose Synthesis with himself is tuned, approved and on main): in `_ONE` such a painter carries `syn:1` — his inner fusions are a Synthesis as often as a Collage or a Genesis (a third each; the Synthesis always of two ways, as it is built). Today: kusama, picasso, matisse, pollock, miro, mondrian, bauhaus, kandinsky, gold, arcs, hokusai, klee (rothko and monet keep their own `kinds`). The other ten keep the rare Synthesis (12 %) until the Synthesis thread has tuned them and he has approved; then add `syn:1` and renew that painter's approved pictures.

- **Pollock with himself in the Genesis** (20 Dec 2026, the owner saw "regular flat circles" on dev): when every member is Pollock, his flat marks become his solo paint — `splat`/`cutout`/`disc` → `v9pool` (the solo drop, large), `v9pour`/`v9muralloop` → `v9skein` (`/*F9POLSELF*/` in `_fg9Of`), and the lines under the forms in the `frieze` layout are poured through `_polLineBody` instead of an even wave (`_fgLayout` gets `pk==="self"` only then). His Genesis with other painters still has the old marks: the owner wants only those shapes changed there (discs → poured paint), nothing general, in the next Genesis round; `pollock.3.matisse` stays as it is.
- **The Collage of a painter with himself** (20 Dec 2026, the owner: the old Collage's first look is better, his "2" and "1"): the old Collage (rules 6) stays, only the scissors are the painter's own (`_KOL6`, `_kol6Shape` in `_fuCollage6`, all keys equal, rv ≥ 9): torn paper with a white tear for Pollock, Mitchell, Thomas, Monet, Francis; leaning sheets for Picasso; a soft blob for Miró; triangles for Kandinsky and Bauhaus; straight sheets for Matisse (his leaves are NOT cut, his word); rectangles instead of hexagons for the rest; discs only where they are the painter's (Kusama, Delaunay, af Klint). A variant near one protected work (`mix` in `_ONE`) is never the ground. Mondrian alone gets the new Collage cut straight into his grid (`_fuCollage7`, `_KOL7_ON`); Matisse, Picasso, Thomas new-style are workshop only (`__KOL='new'`), the old look `__KOL='old'`. Sheets: project files maliari-kolaze/.
- **Collage, torn paper and the Collage with others** (20 Dec 2026 16:50–16:55, the owner: "many wavy rectangles", "only as a touch of life, sensitively"): a torn sheet is at most ONE in a whole picture and only in about half of the Collages, torn on one side or two in a shallow uneven line, the corners not square; never regular teeth all round. In a Collage with other painters every member cuts with his own scissors too (`_kol6Shape` by the member's key, `p.m`); `__KOL='old'` paints the old look.
- **Collage with himself, the critic's first wave** (20 Dec 2026 18:26–18:54, the owner picked each one): in `_fuCollage6`, when a painter meets himself, four painters lay their own paper. Rothko (`_kol6Rk`): 2–4 large soft-edged sheets stacked like his fields, no bands, no shadows. Monet (`_kol6Mo`): 2–3 wide soft planes, one warmer and one cooler (another hour of light). Pollock (`_kol6Pl`): 3–4 sheets, the first larger, a poured line runs out of a sheet in a colour the ground can see; the large sheet keeps a margin of raw canvas ONLY on a dark ground (his word: on the light ground it is better without). Mitchell (`_kol6Mi`): one tall dense sheet cut along her strokes, one wide sheet cut across them where the strokes still are (never bare paper), 0–2 small scraps. Francis stays as before (his "2": wet stains and collage work against each other); Matisse was left out (no cut leaves). Workshop pilots still behind `__KOL`: 'fr' (Francis wet pieces), 'lay', 'dom' (both refused).
- **Collage: no bands across the canvas** (20 Dec 2026 19:40, the owner's "1"; the critic's second wave): rules 6 laid a thin band right across the canvas in most Collages with others and in some inner Collages, the same bar in every picture. `_kol6NoBand` turns each band into a small sheet of the same painter (rv≥9; `__KOL='old'` still shows the bands).
- **Collage on Hokusai's print** (20 Dec 2026 20:44, the owner's "1"; the critic's review 2: "too many scraps, a stronger silhouette of the landscape"): when Hokusai is the ground (with himself or with a guest), `_kol6Hk` keeps five sheets (one large, two middle, two small), lays them wide as his prints, and slides the heap as it is to the calmer part of his print, so the wave, the mountain, the moon stay whole. The heap is not re-arranged. Review 2 (8.90, was 8.56) asks for NO further system-wide change of the Collage, only single painters; two trials of the gesture painters laying a guest's paper their own way (`__KOL='wx'`, `'gs'`) were refused by the owner and stay in the workshop.
- **Collage, Francis with himself** (20 Dec 2026 20:52, the owner's "1"; review 2: "keep the dry cut, larger intervals of white"): `_kol6Fw` keeps six dry-cut sheets and opens the heap (each sheet moves away from the heap's middle), so white runs between them. The wet-edged trial (`__KOL='fr'`) was refused ("I do not see a collage").
- **Collage, RafFel with himself** (20 Dec 2026 21:00, the owner's yes to the finer version; review 2: "the paper reads weakly, mark the fragment's edge, keep the dark pauses"): the cut edge of his paper catches the light, a thin dim pale rim just inside each sheet (`p.rim` in `_fu6Patch`). Thin on purpose: a strong rim reads as a drawn outline.
- **Collage, Haring and Thomas with themselves** (20 Dec 2026 21:21, the owner's "1"; review 3, 8.95): Haring opens as Francis does (`_kol6Fw`: six sheets, the heap spread, room between his figures). Thomas cuts two scales of her mosaic (`p.zoom` read in `_fu6Cut`): the largest sheet shows her dabs close (a small window laid large), the second shows them from far (a wide window laid small). Pollock's pour leaving the sheet (`__KOL='p3'`) made no visible difference and stays in the workshop.
- **Collage, Klee or Matisse as the ground** (20 Dec 2026 21:46, the owner's "1"; review 4: authors with themselves 9.01, pairs 8.91): a guest's sheets no longer cover his signs. `_kol6Sg` slides the heap to where less is drawn in the ground, then each sheet gives way a little. Tried on every ground (`__KOL='sg'`): no gain or worse elsewhere (Bauhaus: the heap ran into a corner), so it is on for these two only.

## The mixed state: fusions of build 1215 beside today's (21 Dec 2026, his word 07:17–07:20)

Build 1210 showed that the first phase of Genesis and of Synthesis was built and judged for a painter with himself and for
pairs with a few partners only; with another partner and with three and four painters the pictures were broken (the leading
painter alone, hosts gone). Until those are built anew — step by step: the remaining pairs, then trios, then quartets — the
app paints them as build 1215 did (commit 915d0b21, 19 Dec 09:44):

- **Today's code:** every solo painter, a painter with himself (Collage, Synthesis, Genesis), every Collage, the Genesis of a
  pair whose partner is Hokusai, Lichtenstein, Matisse or Picasso, the Synthesis of a pair whose partner (second key) is
  Hokusai, Lichtenstein or Matisse, a Synthesis led by Pollock, and everything under rules 7 and 8.
- **Build 1215's code:** the Genesis and the Synthesis of three and four different painters, and every other pair of
  different painters in Genesis (when the rules-9 leading is on) and in Synthesis.

How: `src/paintiano/02z-fusions-1215.jsx` is the whole `02-draw.jsx` of 915d0b21 inside one closed scope (`_LEG1215`), never
edited. `drawFusionOverlay` and `_fgPaint` in today's `02-draw.jsx` decide (marks `/*LEG1215*/`) and call `_leg1215`, which
hands the tone, the cap and the seed over first. Checked pixel by pixel: 22 such fusions equal a build of 915d0b21, 20
pictures that must stay equal dev d5464e4b. Cost: the app's script is about a fifth larger. When a group is built anew, take
its case out of the two `/*LEG1215*/` conditions; when none is left, delete the fragment, its line in `build-paintiano.js`
and `_leg1215`.

- 21 Dec 2026 (his report from main, Free: "empty swipes, the Free variants are damaged"): in Free (`_variantCap` set) `_onePaint` used the swipe plan of all ten ways and the inner fusions, and the painters then cut every variant down to Free's three — two swipes gave one picture, an inner fusion became a variant with itself. Now Free paints the painter's three variants 0, 1, 2 as before the one painter (straight through `_fuRealOverlay`); the endless swipe and the inner fusions are Pro. To see Free headlessly force `_variantCap=3` at the top of `_onePaint` in a throwaway build (the painting may run in a worker: a URL hook does not reach it).

## The build under a Genesis grows with the playing (21 Dec 2026, his word 08:03)

He saw on the phone that fusions did not paint with the music. Found: in a Genesis the build under the forms (`K.L.under` in
`_fgPaint` — the leader's whole build in the first-phase pairs, the pod of a painter with himself) was laid at once in `start()`;
the music only added the forms. Not from the mixed state: so since the first phase (build 1210 too). The fusions of the locked
copy of build 1215, the Syntheses, the Collages and the solo pictures grew as they should.

Now (`/*UGROW*/`, rules 9 only): the build's drawing is taken down once (`_ugRec`, a recording Proxy over a 1 px context: every
call and setting in order, a mark after each stroke that puts paint down) and replayed as far as the piece has come (`_ugPlay`)
on its own sheet `K.ucan`; the forms are laid over a copy of it. The build is whole at 9/10 of the piece (`_UG_END`); once forms
lie on it, it moves on in at most twenty steps (`_UG_STEP`), because each step lays the forms again. The finished picture is
the same to the pixel (78 + 14 renders against dev, 240 paintings). A poster and the vector export paint as before.
Not checked on a phone: how smooth it is during playback.

## Synthesis in full pigment, Pollock leading (21 Dec 2026)

- The owner: "why is the Synthesis pastel nearly always", then "I want Syntheses that are not pastel in the build". Every Synthesis (rules 9: a painter with himself, pairs, three and four painters, also the ones the locked 1215 file paints) now passes its colours through `_vivCss` while it paints (`drawFusionOverlay` → `_VIV`, `_vivInstall` in `02-draw.jsx`): saturation back, a pale tone down to a full one; greys, black, white and near-white grounds unchanged. `globalThis.__PFVIV=0` switches it off for a comparison. Collage and Genesis are not touched.
- Pollock leading a Synthesis keeps his new pouring only in the three pairs the owner approved (guest Matisse, Hokusai, Lichtenstein). With any other guest and with three or four painters his pouring turned every guest's mark into poured paint and the guests were gone (Pollock × af Klint × Bauhaus × Klee was a pure Pollock), so those paint through the locked 1215 file like the other fusions (his "Y", 21 Dec 09:20).
- Not verified on a phone: the look of the stronger colours on the iPhone screen, and the growth of the picture with the music.

## Rested swipes, thin layers, the full overview (21 Dec 2026)

- **The overview.** All of main 1e910c9e was rendered (24 painters × Synthesis, Genesis, Collage with himself / 2 / 3 / 4, plus swipes
  11–26: 672 pictures) and marked twice, by the thread and by the critic (A 228, B 233, C 96, X 110). Blocked (X): Synthesis of 3 and 4
  (21, 20), Synthesis pairs (12), Genesis of 3 and 4 (14, 14), 22 solo swipes; no Collage. Lists: project files
  `maliari-synteza-34/prehlad/` (`crit.json`, `rate.py`, the job lists). Genesis is stopped until the new year (his word 09:28).
- **Rested, not deleted** (his yes to the 22 blocked swipes; each comes back when it is repaired). A swipe number means a different
  picture for every piece, so what rests is the kind, in the `_ONE` table:
  `noG:1` = no inner Genesis for now (Francis, Matisse, Klee, Haring, Riley; Monet through his own `kinds`): 13 of the 22 were an inner
  Genesis, outlined shapes on a pale ground. A Collage takes its place.
  `hold:1` on a way = not painted pure for now, still inside fusions: Picasso's line, Mondrian's colourA,
  Klee's polyphony, Thomas's pond, af Klint's botany. Free is not touched (it paints his three variants directly).
  `no:['E4.7']` = one inner fusion that is not painted (Mitchell, fields + dark).
- **Thin layers** (`_vivA` in the full-pigment step of the Synthesis): a translucent stroke covers more (alpha 0.3 → 0.43, 0.5 → 0.65),
  both in `rgba()` colours and under `globalAlpha`. It helps, it does not cure: Francis, Riley and Mitchell leading other painters
  are still pale, because the locked 1215 copy paints them so; that goes with the rebuild of the Synthesis (pairs, then 3, then 4).
- **Kusama's tentacles anew** (`_kunLife2`, his yes 21 Dec 11:39 after three rounds): her own painting "life" bends and curls, dots in even
  rows; one tentacle has one dot colour, dark on a light body, white on a deep one (his word: the tentacles alternate, not the dots);
  the wall is plain, no dots (his word); colours from the piece so it does not read as a copy of her red room. Inside fusions
  (her variant 8) the first tentacles still paint, until he has seen those. `__KT=0` paints the first ones. Her `life` is not rested any more.

## Synthesis of a pair as one picture by the leader's hand: the first six (21 Dec 2026)

- The workshop system gx (branch `claude/project-thread-kn5y5s`) is in the app for pairs led by Matisse, Miró, Klee, Kandinsky, Hokusai,
  Lichtenstein (`_GX_ON`, his pick on a sheet of 8 leaders × 6 guests). The leader paints his Synthesis with himself; the guest picks the
  leader's variant that does what the guest does (`_GX_MAP`, `_GX_CLS`) and lays his way of making a mark over the leader's forms
  (`_gxWrap`). The guests ride in the second variant number (`_gxCode`, multiples of 27720).
- Not yet: Riley and Kusama (the guest often only picks another picture of theirs), and Mondrian, Klimt, Stella, RafFel, Mitchell,
  af Klint, Thomas, Haring, Delaunay, Francis, Rothko, Monet, Picasso, Vasarely, Bauhaus (the guest disappears: their engines paint
  past the wrapped context). Those pairs keep the locked 1215 copy (`/*LEG1215*/` skips a pair only when `_gxApp`). Pollock keeps his own.
  Three and four painters: unchanged. `__S9ALT='gx'` paints every leader through it, `'old'` none. Sheets: project files
  `maliari-synteza-34/princip/dvojice-*.jpg`.

## Synthesis of two to four different painters on composed scenes, all 24 leading (22 Dec 2026)

- `_S8` at the end of `02-draw.jsx`; `_drawFusionOverlay0` calls it first for every Synthesis of different painters (rules 9). It
  replaces the locked 1215 copy and `_GX_ON` there. Unchanged: a painter with himself, Collage, Genesis, and Pollock leading a pair
  with Matisse, Hokusai or Lichtenstein (approved 20 Dec).
- **System:** the first painter gives the composition (his variant + the song: `N8` / `KD8`, or his scored scene). The first guest paints
  the FORMS (`HAND`, q=0), the second the SPACE around them (q=1), the third one melody line through the picture (`VOICE`). A guest's
  variant sets his scale and the order of his colours.
- **Growth:** `take` takes the finished picture down as steps and `draw` lays as many as the piece has come to; complete at 92 % of it.
  A still, a poster and the vector export paint straight. Black and white and the soft tone go through `tint`.
- **Blind reviews** (sides shuffled): 48 fusions 8.17 against 7.17, then 48 with all 24 leading 8.22 against 7.36; the new one marked
  higher in all 96. None reached 9 (best 8.6). Weakest leaders: Rothko 7.85, Klimt 7.90, Mitchell 7.95. The critic's next step: the
  guest should change the form itself (edge, rhythm, structure), not only fill it.
- The owner, 22 Dec: copies of real works inside fusions are fine (Klimt's tree, Hokusai's wave, Delaunay's tower stay).
- 22 Dec 2026, the owner on Picasso's big head of two profiles (with and without the hat): "I do not want this in there". Picasso's variants 2, 4 and 6 (`KD8.picasso`) now stand on his guitar, still life and one closed line; the head's construction (`p`, `m`) stays in the code but no variant asks for it. Do not bring it back.

## Genesis of two to four different painters: one new painter who inherits genes (22 Dec 2026)

His word (22 Dec, main chat): the Genesis of different painters must reach at least the quality of the new Synthesis; on the card he chose "1 Na dev" after the blind review. The stop of 21 Dec ("Genesis in the new year") is lifted by that.

- **What it is.** Nobody keeps a part of the picture, that is the Synthesis. The new painter inherits one gene from each parent: the first gives the build (his first-phase Genesis build for his variant and the piece; when he has none, his composition of the Synthesis), the second gives the hand that paints the whole picture (forms and space), the third gives the colour (his palette recolours everything), the fourth gives the line (the melody). With two painters the hand is the partner's and the colour stays with the pair.
- **Code** (`02-draw.jsx`): `/*GN8*/` in `drawFusionOverlay` (before `/*LEG1215*/`) and in `_fgPaint`, `_gn8()` before `_fgPaint`, and inside `_S8`: `genScene` (plays the leader's recorded build through the recorder) and the `gen` branch of `paintAll`. Growth with the playing, Tone and black-and-white come from `_S8.draw`.
- **What stays as it was:** pairs with Hokusai, Lichtenstein, Matisse, Picasso as the partner (first phase, scored 8.9+), every pair with Pollock as the partner (his exception; Hokusai × Pollock and Picasso × Pollock are locked), a painter with himself, Collage, Synthesis, rules 7 and 8. The locked copy of build 1215 now serves the Genesis only where `_gn8` returns false.
- **Blind review of 48** (project files `maliari-genofond/gn8/recenzia-1/`): new 8.29, before 7.66, new higher in 43 of 48, "one new painter" 41 against 8. No picture at 8.9. Weakest leaders: Haring 7.65, Rothko and Francis 7.95; trios 8.11 (the third painter's colour reads generic). The critic asks for genes as a transformation of the shape, not a layer, and for a dramaturgy from the music.
- Checked headlessly: 78 older renders unchanged, smoke, 240 paintings, growth, Tone, black-and-white. Not checked: phone, poster and vector export of a Genesis.

## Genesis: the measure follows the piece, the hand reaches the edge — only where the build allows (22 Dec 2026)

His word on the card after the fourth blind review: "1 Áno, na dev".

- **Measure** (`/*GN9 measure*/`, `D.wx`/`D.wy`, applied in `fin()` of the recorder): the leader's build keeps its order and right angles, but is wide where the melody peaks and narrow away from it, more so in a loud piece. A small curved form moves and grows whole (a dot stays a dot), tiles of few corners follow point by point (they still meet). Off the sheet nothing moves (Rothko holds his forms there).
- **Not for every leader:** builds of pigment, growth or a delicate order keep their own proportions: af Klint, Klee, Francis, Mitchell, Miró, RafFel, Rothko, Pollock. The reviews of rounds 2 and 3 showed a loss there.
- **Edge** (`/*GN9 edge*/`, `D.ek`): one field over the sheet redraws every edge the way the second painter draws: loose (Mitchell, Pollock, Francis, Monet, Miró, Matisse, Picasso, Rothko) or as a wave (Hokusai, Riley, af Klint, Klimt, RafFel). Steps and scallops were tried and removed (they broke arcs and dots). Leaders Kusama, Riley, Haring, Matisse, Klee, Vasarely keep their edges. The edge works only together with the measure.
- **Reviews** (project files `maliari-genofond/gn9/recenzia-2..4/`): measure everywhere 8.28 against 8.25, with edges everywhere 8.29 against 8.25, selective (this state) 8.38 against 8.24 on the 33 fusions that differ (24 better, 7 worse, under 8: 3 against 7). No picture at 8.9; the critic: not a leap, invention stagnates. Deforming a finished build will not reach 9; that needs new builds.

## No lozenges, no capsules, nothing artificial (22 Dec 2026, his word 19:03)

He saw a Genesis Thomas × Rothko on the phone: "Musia to byť také lentilky?", then "Prezri všetky veci, kde sú lentilky, alebo tobolky, alebo proste umelé veci. To je škaredé." A flat, saturated oval with a clean edge is never a brush mark here.

- **Found:** in the Genesis builds of Thomas (`dab` inside `ath()` in `02-draw.jsx`) every dab was a rounded quadrilateral, a pill. His own pictures use angular pats of a flat brush.
- **Fixed** (`/*NOPILL*/`): the dab is a patch with corners, a broken end and two bristle lines, also with Lichtenstein as the partner. It changes every Genesis Thomas leads, the first-phase pairs included.
- **Audit:** Genesis of all 24 leaders (three variants each) and all 23 hands: no other capsules. Kusama's dots stay, they are hers. Synthesis, Collage and the solo pictures were not audited for this yet.
- **Audit, same evening** (240 solo pictures, 72 Syntheses, 36 Collages, by eye on reduced renders): Collages clean. Fixed on his "Y":
  Matisse as the last of four painters drew the melody as a fat flat band ("hrubé črevo") — now one brush line that swells and thins (`/*MLINE*/` in `VOICE.matisse`, Genesis and Synthesis);
  Klimt's lake in a Synthesis had flat yellow ovals — now mosaic tesserae and irregular islands; Monet's poplars in a Synthesis were lens shapes ("surfboards") under a flat guest — now a ragged crown.
- **Stays, his word:** Matisse's arched windows with vases in a Synthesis ("To sú okná Matissove. Nemeň to."). Thomas's solo variant 10 (soft oval dabs) was not changed.

## Genesis of different painters: the 9.5 loop with the inner critic (23 Dec)

- His word (23 Dec, away): the Genesis thread optimises and sends rounds to the neutral inner critic thread until 9.5, without him, to dev at most.
  Criteria, the 48 fixed settings and every round (pictures, marks, review, what changed): project files `maliari-genofond/oponentura/`.
- Marks of the rounds on the same 48 settings: 8.01 (the app before), 8.00, 8.12, 8.18, 8.31, 8.34, 8.35. No picture above 9 yet.
- What did NOT work: a focus made by fading the surroundings (reads as a spotlight or an unfinished picture); a darkened rim of the ground (reads as
  a frame); a picture in the picture (Matisse's window, his table with a bowl); joint discs at Haring's shoulders and hips (read as anatomy).
- What worked: a NEW leading build with ONE main form that cuts the edge of the sheet, an answer of another stuff (never a small copy of the main
  form) and rest; the first guest's hand is the stuff the main form is made of, the third guest's hand the stuff of the answer, the second painter
  paints the ground quietly; no line across the picture, nothing laid on top; light from one side. The first guest also sets scale, counts and where
  the form cuts the edge, so one leader does not give one outline.
- In the code (`_S8` in `02-draw.jsx`): `GB` (`/*GN12 builds*/`) holds the new builds, each only for the leader's variants named in `v`
  (Vasarely 7, 4; Haring 4, not with Rothko as first guest; Klee 5; RafFel 6; Klimt 8; Rothko 1, 4; Francis 6, 8; Miró 6; af Klint 5, 6;
  Delaunay 3, 8; Thomas 6; Riley 9; Monet 5; Picasso 2; Matisse off). All other variants paint as before. `/*GN11 focus*/`: a build with no main
  form (a field of equal forms) gets the guest's hand only in a focus set by the song, the rest stays the leader's build in full colour.
  Workshop switches: `globalThis.__GN11=0`, `globalThis.__GN12=0`.
- Open: the new builds cover only the variants of the test set — widen to all variants before the critic's control set; the critic's ceiling for flat
  filled shapes is 8.7–8.9, the next step is to paint the forms with the leader's own stroke from his solo code.
- Round 8 (the owner, 23 Dec: "one more round, but so that the mark rises"), measured on the same settings as control set 2:
  8.25 → 8.27, nothing fell. Only new builds raised marks: Mondrian variant 1 leads with one large field cut by the edges, black
  bars, and the guest owns one whole field (8.0 → 8.5); RafFel's rings have more body and three planes (a thin far band, the rings,
  a large front mass from the corner cut by two edges) — the planes are off when the first guest has a loose stroke (Mitchell,
  Francis, Monet, Pollock), there the front mass turned into a tuft. The tone moving from form to form and the underpaint along
  the shaded edge (`globalThis.__GN16=0` switches them off) are not visible at phone size: harmless, no gain. The critic's verdict:
  three planes give +0.1 to +0.2 on weak builds and never 8.6, so this is the end of this road: level about 8.25–8.3, top 8.6.

## Synthesis of different painters: five rounds with the inner critic (23 Dec 2026)

- The owner: "the Synthesis to 9.5 as well", without him, dev only. A neutral inner critic marks the same 48 pictures every round
  (16 pairs, 16 triples, 16 quads): 8.23, 8.29, 8.41, 8.45, 8.47, **8.50**. His estimate: this way of painting ends at an average of
  about 8.7–8.8, single pictures 9.0–9.2; 9.5 needs another way (several attempts and a choice, builds tuned by hand for the frequent pairs).
- What changed in `_S8`, for the Synthesis only (behind `!gen`, `!o.gx`, `!D.gen`; the Genesis stays pixel-identical):
  - `HS` = the guest's hand in a Synthesis: he is the stuff, the edge or the rhythm of the leader's form, never a sign put into it;
  - `passage()`: the guest's fabric runs on past the outline in the same lattice; loose units look like confetti;
  - `light()`: light in the leader's language, three flat steps for the flat painters, dry strokes for the brush painters. A smooth
    grey gradient always lost marks;
  - `scn5` = new builds (Picasso ribbon and open outline, Hokusai mountain, Monet sun over water, Miró, Riley, Stella and others);
  - one event with a cause between the leader and the guest, its place read from the song.
- Learned: fine tuning gives +0.1 or nothing, a new build about +0.3.
- Tested headlessly: 48 pictures, growth with the playing, black and white, Tone, poster, SVG, Genesis 78 unchanged, 240 solo pictures
  unchanged. Not seen on a phone yet.
- Rounds 6–9 (the owner, 07:10: "continue to the ceiling"): the set of 48 went to 8.56, but it was over-tuned. From round 7 on only freshly
  drawn sets of 24 count: **8.38, 8.47, 8.48** (best 8.7, worst 8.2). The critic: this is the ceiling of the method, about 8.5; stop tuning rules.
  Above it lies only another way: several attempts and a choice, or builds tuned by hand. The owner decides.
- `n6` builds (`put('painter',{variant(q,g,W,H,…)})`, they override `N5`): about 55 new builds for 18 leading painters, plus new layouts for Francis and a quieter guest for Rothko; a build reads the song
  (`q.s.ord`, `pq`, `tq`, `em`) for its place, side and size. Learned: new builds and rules carry over to unseen pictures, tuning one picture does not.
- Choosing from several attempts was tried in the workshop and is NOT worth it (23 Dec): the best of ten different builds would give 8.64
  against 8.43, but no measurable rule finds it (8.48, the same as chance), and no single picture passed 8.7.
- Matisse 7 and 8 (three windows with vases): painted blossoms instead of balls on stems, the owner's pick on 23 Dec. New foam for Hokusai's wave
  was shown at the same time and turned down: **the round foam stays**. Miró's ladder stays too.
- Care when merging `_S8`: on 23 Dec a Genesis push put back an older copy of the line that paints a form, and the Synthesis lost its flat light, the
  third guest's forms and the first form's passage, with every check still green (they look only at the Genesis and the solo painters). Restored the
  same day. After a merge render a few Syntheses and compare them with pictures from before.
- 23 Dec, the outside critic on 48 Syntheses: 8.49 (the inner critic 8.48), but on the 24 pictures both marked they do not agree which are better
  (correlation 0): do not tune by one critic's ranking. Taken from him, the owner's yes the same day (round 10): one plan that all share instead of
  a place for each guest — new builds Matisse 2 (a dancer), Thomas 2 (a current round a stone), Mondrian 1 (the guest goes on under the streets),
  Mitchell 6 (the guest inside the widest strokes), Klimt 0 (bands and storeys), and Klee's squares drink Francis's wet colour (`X.wet`).
  No brush grain (`surf`) on the exact painters: `SRF` kind `f` paints nothing, Mondrian is `f`. Mode `g2` = a form in the second guest's quiet hand.
- 24 Dec, round 11, the owner's pick from the old/new sheets: Kusama 6 (a river of dots), Thomas 7 (bands that turn at one corner), Klee 7 (one great
  square, the small ones press against it), RafFel 2 (a plait of strings), and Lichtenstein's dots inside a Rothko field grow towards its edge.
  The new af Klint 8 (rounds on a winding axis) was not taken: the old one stays.
- 24 Dec, round 12, the owner took all six from the old/new sheets; each stood on a twin's plan before: Vasarely 8 (one net round two pillars),
  Vasarely 1 (stripes that swell, no disc), RafFel 4 (frames that lean on each other and wind into an eye), Riley 5 (the striped cloth folded),
  Monet 6 (the bridge and its picture in the water close one round), Stella 1 (two frames linked like a chain).
- 24 Dec, round 13, the owner took all but Haring 7 (the old one stays): Monet 9 (a sea gate with the sun in it), Klimt 9 (an orchard of mosaic
  rounds), Delaunay 1 (one disc over a wall of windows, each window turns its colours), Vasarely 4 (the net over a disc), Hokusai 2 (a waterfall).
  Twins still there: Vasarely 0/3, Riley 0/1/4, Klimt 2/5, Hokusai 3/4, Delaunay 5/8 and 6/9, Haring 0/5.
- 24 Dec, the owner on material and light: every picture that lacks them should get them. A picture led by Mondrian or Bauhaus may stay flat like
  a poster (its art is the concept), but not when a painter of the hand is in it: then the flat one has to answer him.
- 24 Dec, round 14, the owner took all seven. Hokusai 2: the stripes of the fall turn at the foot and run off as the pool (one shape), the walls take
  their light from it (`g.src`: gold and Kusama grow away from that point; mode `g2l` = the second guest holds a whole wall), the inner critic's
  first 9.5 with Klimt on Gymnopédie: leave that build alone. RafFel 4: the arms brighten inwards. Monet 9: the gate melts into strokes.
  Material in `light()`: Stella and Mondrian a flat brush, RafFel hatching, Lichtenstein dots, Bauhaus grain; Mondrian and Bauhaus only beside a
  painter of the hand. Strokes of one tone are ONE path: thousands of clipped strokes made a poster take 11 s. Tried and dropped: a marker for
  Haring, steps of tone for Riley and Vasarely. A fresh blind set of 24: 8.63 (before 8.38, 8.47, 8.48); the goal is 9.0. The weak ones lack a
  job for the third and fourth painter, mostly in groups of four.
- Known small faults: af Klint 1 and Bauhaus 6 stand on empty paper, Francis on a chessboard, three lone discs in one Klimt; Kandinsky 8 (circle
  with rays) and Kusama's sun of dots keep the same composition for every guest.
- 23 Dec, later: the new builds were tried on every variant of their 14 painters (140 pairs old / new, project files
  `maliari-genofond/oponentura/varianty/`, the critic's table `varianty.tsv`). The new build won in 74 of 126; it is switched on only there
  (`v` lists in `GB`), plus the variants proven on the 48 settings; Picasso 5 stays old (8.6 with RafFel). Monet and Rothko: new build only for the
  variants of the test set. Lesson: one build for all ten variants of a painter is monotony (ten runners, ten guitars, ten pyramids) — Haring,
  Miró, Picasso, Klee and Klimt need a second and a third build before more is switched on. Round 7 (the leader's stroke under the guest's hand,
  wobbling edges) gave +0.01 and is not in the app. His choice on the card (23 Dec): "a new way to paint the forms" — forms laid from brush
  strokes instead of filled outlines; workshop only (`globalThis.__GN14===1`), the first try was turned down by the critic.
- 23 Dec, later still: a second and a third build so that a painter's variants do not all give one outline (`s.alt` in `GB`, set cell by cell
  from the critic's table `maliari-genofond/oponentura/stavby-2-3/tabulka-5x10.tsv`): Haring on his hands (variants 1, 9) and a dog of his own
  drawing (2), Miró's sun cut by the edge over a horizon (3), Picasso's houses on the hill in two densities (1, 4, 6, 7, 9), Klee's road of bands
  (6, 9), Klimt's birch trunks with one leaning trunk (3, 6, 7). Turned down and not in: Klee's balloon (a circle on a stick), Miró's two triangles.
  Control sets drawn by the critic (24 new settings each): 8.21 and 8.25 — the true level of the Genesis is about 8.2 (8.0 before), the 48 test
  settings were slightly overfitted (8.35). Rule from now on: measure on a freshly drawn set, never on known pictures.
- 24 Dec, round 15, the six weakest of that blind set; the owner took five, not Rothko 3 (its row of little people looked childish; the old one
  stays until a new proposal). Kusama 1: one great ball sheds its dots over an empty plain. Hokusai 1: the level bands of the sea bend into one
  breaking wave, a round sun is the third painter's. Francis 8: the stains run into one large disc. Matisse 1: two bodies and one ball.
  Vasarely 3: the net swells into a ball cut by the edge and sinks into a pit. The third and the fourth painter each hold a thing of their own.
- 24 Dec, round 16, the six weakest of the next blind set (average 8.70, before it 8.63) and a new Rothko 3; the owner took all seven.
  Lichtenstein 5: a beam comes down and breaks the grid. af Klint 9: a great and a small disc with one line from heart to heart (the old one read
  as an owl). Thomas 8: the rows squeeze through one place. Kandinsky 9: a wedge cuts a disc and both change colour. Mitchell 0: a thicket of
  strokes closes over the guest. Francis 6: colour runs along the arcs. Rothko 3: a sun on the line between his two old fields, its upper half
  the third painter's, its lower half the fourth's. Faults to avoid: discs that read as eyes, and a sheet left mostly empty.
- **Solo pictures built anew, 24 Dec 2026** (the owner: "should we not raise the solo pictures too?"; he took all six from the sheets now / new). All 240 pure
  variants were marked blind by the inner critic (average 8.55; weakest Kusama, Klimt, Thomas, af Klint, strongest Hokusai and Monet). The six weak ones done
  first: Kusama 4 (one great sphere gives itself up to the dots of the room), Thomas 2 (the rows swell into warm light), Lichtenstein 0 (one burst cut by the
  frame, or a sun over a cloud when the piece is quiet), Klimt 5 (a tree larger than the frame, coils of three sizes), af Klint 0 (a light and a dark disc
  meet), Bauhaus 0 (one slanting construction). Blind, 12 pairs: 8.83 against 7.56. Code: `_SOLO_NEW` + `_soloNew` before `_ONE`, called only from `_onePaint`
  for a pure way (Free too); every fusion, the painter with himself included, still cuts from the old variant, which stays in the code.
  What helped: one event the frame cuts in place of a grid, a row of icons or a scatter. The SVG export now knows `miterLimit`.
  The same day, his yes to three touches: no red rays behind Lichtenstein's red sun (it read as the rising sun flag; keep it so), Klimt's trunk wider with
  a denser mosaic, Kusama's sphere flat in colour, its volume only from the size of the dots.
- **Solo pictures, the second six, 24 Dec 2026** (his pick: all six, with three touches shown on a sheet): Lichtenstein 1 (one landscape through all the panels
  of a comic page), Pollock 6 (strokes turn round one place of light), Mondrian 9 (one great plane among small squares; its place, shape and colour from the
  piece), RafFel 6 (strings of light bent by one bright string, the melody), Picasso 0 (a guitar in major, a violin in minor, cut by the frame), af Klint 1
  (one great shell over the line between light and dark). Blind, 12 pairs: 8.74 against 7.67, all twelve for the new. Same table `_SOLO_NEW`; fusions unchanged.
- **Solo pictures, the third six, 24 Dec 2026** (his pick): Kusama 5 (ribs of dots out of one point), Thomas 7 (fields of arcs round a dark
  break), Klimt 8 (a meadow with a drift of blossom going to the water), Matisse 5 (a window and a painted branch), Delaunay 7 (the broken tower in rings of
  light), Haring 7 (one dancer cut by the frame, filled by one line; it takes the place of the heart; the maze and the signs stay: his word). Blind, three rounds, every pair for the new. The plan of each comes from `_svPlan`
  (peak, highest passage, rise, pace, evenness, leaps, loudness): `trend` of `_hear` is one half for nearly every piece, do not place anything by it.
  The slowest to draw is Klimt 8 (about 0.2 s a step headlessly). Fusions unchanged (36 checked).
- **Solo pictures, the fourth six, 24 Dec 2026** (his pick: all six): Lichtenstein 7 (the staff from so near that three note heads fill the sheet), Klimt 2
  (one gold spiral instead of nine; no eyes in it), Kandinsky 3 (matt discs, one cut by the frame, no glow), RafFel 2 (a river of light with a string in its rift),
  Stella 9 (wide cut plates), Vasarely 1 (the alphabet on a cloth that one wave lifts). Blind: every pair for the new, 8.6 to 8.8. Each keeps the subject of the
  old one: before a picture is replaced look at all ten of the painter, so that the only one of its kind does not go (Haring's maze, his remark).
  Dropped on the way: RafFel's plate as shaded relief (read as computer plasma), short thick rounded strokes for Pollock (capsules), af Klint's small
  second shell (a stamp). A dot screen must be drawn only inside its own panel, or the SVG grows to 24 MB.
- 24 Dec, rounds 17 and 18 (blind set 8.73); the owner took all eleven. Light on five good builds: Delaunay 5 one road from day to night, Vasarely 0 a
  lamp over the ball and a pale corner, Monet 2 a warm glow and a reflection narrow and brightest at the shore, Picasso 8 one lit plane and a shade,
  Matisse 2 the white of the paper between the cuts. Six new builds: Stella 2 two unequal flights of stripes, Thomas 4 a curtain drawn aside, Bauhaus 3
  a wave with day above and night below, Kusama 8 the dots eat the wall, Mitchell 3 one gesture (three courses, the song picks), Pollock 4 three
  unequal poles that part the sheet (with Matisse the approved Pollock stays). Light that is part of the build (a dark wedge, a core, a glow) adds; a
  grey cast shade takes away (tried on Kandinsky 2 and dropped, he stays). `g.nl=1` switches `light()` off while a build lights itself.
- 24 Dec, round 19 (blind set 8.69; seven of the 24 were a thing set before a ground, mean 8.5 against 8.76 for the rest); the owner took all six:
  Miró 3 two forms pass through each other, Miró 6 sails on three knots, Bauhaus 2 one road of quarter turns, Picasso 4 a bottle cut into three shards,
  Picasso 6 the harlequin's cloth, Thomas 5 rows torn open with the light in the tear. Rule: the thing is cut by the sheet and the guest changes its
  edge, he does not fill it. A line drawn with `q.l` must start before t 0.68, later it stays half transparent.
- 24 Dec, round 20 (round 19 judged blind: 8.74 against 8.43, only Thomas 5 lost to its older self, 8.6 to 8.8, and the owner took the old spiral back); the owner took all five: Picasso 0 one
  beam through a room of planes, Picasso 7 the side of a guitar seen close, Picasso 9 five sheets of paper with a third colour where they overlap,
  Matisse 9 noon light through shutters over wall, table and floor, Mitchell 1 two slopes with the light in the notch. Francis 3 stays: hung from
  the upper edge the colour made icicles or tongues, twice weaker than the old one.
- 24 Dec, round 21 (round 20 judged blind: 8.76 against 8.45); the owner took all nine. Four of the new builds tuned (8.86 against 8.71): Miró 6,
  Picasso 4, 6 and 9. Five built anew (8.73 against 8.30, better in all ten pairs): Picasso 1 a stair down through the sheet, Picasso 5 the ring
  half in the sun and half in the shade, Bauhaus 0 circle, square and triangle through one another with the light where all three meet, Klee 3 the
  town climbs through the whole sheet to the moon, Mitchell 4 a willow over water. Learnt: one guest goes through several houses at once, he does
  not get a house of his own; a smooth plane put between painted bands reads as a cut-out, so a shade is painted by the guest in a darker colour.

## Genesis: new builds for the leaders (24 Dec 2026, his word on the card: "Áno, na dev")

- **What it is.** In a Genesis of two to four different painters the leader gets a build of his own that holds places for the guests. The guest is
  never a second object laid on the picture: his form is seen only through what it does to the leader's own matter (Rothko's veil, Monet's reflection,
  RafFel's strings, Vasarely's net, Klimt's gold that comes off). The second painter paints with his hand, the third is the colour and a place, the
  fourth the ground or a second place.
- **Blind set of 24 newly drawn fusions** (inner critic, `ext-kritik-2/sada11-24/` in the project files): the app 8.34, the new one 8.62; the 18 fusions
  that changed 8.32 to 8.69; 16 better, 2 worse (Bauhaus v1, Kandinsky v9 × Pollock). Two tuned pictures reached 9.5. The goal of 9.0 on average is NOT
  reached. Stella, Riley, Bauhaus and Miró have no strong new build yet.
- **Unchanged, on purpose** (`_gnOn` in `02-draw.jsx`, set by `paintAll` for each picture): the variant Listens (0), a Genesis led by Pollock, the
  protected pairs (Hokusai, Lichtenstein, Matisse, Picasso, Pollock as the only partner), a painter with himself, Synthesis, Collage, solo. His word of
  24 Dec: Listens and the protected pairs are not counted in the average of 9.0.
- **Rules learnt:** no closed outline of the guest on an empty ground (a stamp), no short strokes across an edge (fur, twigs), no row of one thing from
  small to large, no crossing soft lumps, the ground is one plane; the poster painters may stay flat. After the main form of a fusion of three or more
  call `s.plain()` before further raw forms, or the third painter's colour muddies them.
- **Switches for the workshop only:** `globalThis.__GN20=0` before the first painting shows the Genesis without the new builds; `globalThis.__GN20xx=0`
  one leader's (`ho` Hokusai, `va` Vasarely, `ma` Matisse, `ra` RafFel, `ak` af Klint, `mo` Monet, `mi` Mitchell, `th` Thomas, `fr` Francis, `pk` Picasso,
  `kl` Klimt, `li` Lichtenstein).
- **Checked headlessly:** smoke, service buttons, 240 solo pictures, 86 older fusions pixel for pixel, the growth with the playing. Not checked: a phone,
  the poster, vector and video export of a new Genesis. `ios` and `android` are not level yet: they wait for the store build 1.6.2.
- **24 Dec, Thomas × Pollock** (his yes on the card): the protected pair was dark and scattered on every piece. Variants 1–9 now get Thomas's rows of dabs
  round a place where Pollock pours his paint (long looping threads, some run out between the dabs). Listens stays as it was; all other pairs with Pollock too.
  **Bauhaus** (`__GN20bh`: the light throws one thing three times), **Stella** (`__GN20st`: only bands and bare canvas, two families meet at a seam)
  and **Riley** (`__GN20ry`: over the guest's thing the bands grow thin, break and become his unit) are ON since his yes of 24 Dec (critic 8.67, 8.75, 8.77).
  **Pollock as the first painter** (`__GN20po`, all ten variants, Listens too) is ON since his yes of 24 Dec (critic 8.74): he had asked why his Synthesis and
  his Genesis are the same. Nothing is closed or filled: one web of threads, and in the place of a guest the thread runs the way the guest's hand runs. With
  Hokusai, Lichtenstein, Matisse or Picasso as the only guest the first-phase pair stays.
  Touch-ups ON since his yes of 24 Dec: Matisse with Lichtenstein alone (`__GN20ml`, variants 1-9: paint turns into print, critic 7.62 to 8.79) and `__GN20fx`:
  Klimt with Matisse (a flooded colour and one thin line under the gold), no eyes in any Genesis led by Klimt (small triangles), Rothko with Kandinsky without
  the triangle.
  How a Genesis grows with the piece (`pace` in `_S8`): a step gets time by the detail of the finished picture that comes to stand with it, not by the count of
  strokes; before, a ground of many steps left Bauhaus empty for half of the piece. The finished picture is untouched.
  Also on since 24. 12. on his word: Miro as leader `__GN20mr` (8.68), Thomas x Pollock with the poured colour in four places
  `__GN20tq` (8.83). `=0` turns either off.
- 24 Dec, round 22 (fresh blind set of 24: 8.62; the six weakest were all a readable figure or thing before a ground, 8.33 against 8.72 for the rest);
  the owner took everything. Six builds (blind 8.73 against 8.26, better in all twelve pairs): Mitchell 2 a field in the wind, Matisse 4 the
  parasol seen from under, without its pole, Klee 4 two waters meet (the fish is gone), Miró 7 three lines from edge to edge and the fields change
  colour where they cross, Haring 1 two dancers cut by the frame, Bauhaus 3 one slope and the sun away from the crest. Three touched up: Picasso 1
  three unequal treads, Picasso 5 the shade on the cloth is painted by the guest, Klee 3 one guest over several houses. Rule: also look for the
  figure nobody meant; a round disc over a rounded crest is read as a head on shoulders.
- 24 Dec, round 23: all 240 variants were listed (each once with a guest) and 35 marked as a figure or a thing before an empty ground; the owner
  chose all of them to be rebuilt and took 32 (blind 8.61 against 8.27, better in 34 of 35). Haring 0, 2, 3, 4, 5, 6, 8, 9: his bodies stay but are
  larger than the sheet and the frame cuts them (`b9`). Miró 0, 1, 2, 5 without faces and eyes. Matisse 1, 6, 7: the dancers stay, cut by the frame, 6 is
  the round dance from above. Kandinsky 1, Mitchell 8, Mondrian 6, Stella 0 and 7, Bauhaus 6, Klee 5, af Klint 3, RafFel 3 and 8, Delaunay 4 and 8,
  Riley 9, Lichtenstein 3 and 7, Thomas 3, Hokusai 5: the event goes through the whole sheet. Kept old, his word: Vasarely 0 (the ball) and Hokusai 8
  (Fuji through the ring), there the thing is the idea; Vasarely 3 lost blind and stays too. Never two triangles point to point over one
  another: it reads as the six-pointed star. The average of a fresh blind set stays at 8.55 to 8.73; rebuilding lifts the floor, not the ceiling.
- 24 Dec, round 24 (blind set on 7e7eaa09: 8.62, lowest 8.3): the six weakest made anew, blind better in 11 of 12 pairs (8.69 against 8.39). Rothko 5: the veils
  come apart along the seam and the guest burns in the gap, a wedge and never a lens (a lens reads as an eye). Klee 3: a lane with the light at its end, no
  little town and no moon. Riley 5: the folds go flat towards the foot. Kusama 8: the light stands behind the dots at the edge of the sheet. Af Klint 6:
  planes from beyond the corner, no blossom. Monet 2: with a drawing guest (Haring, Mondrian, Miró, Matisse, Kandinsky, Picasso) the sun is made of touches and the guest keeps the far bank.

## Genesis of a painter with himself (24 Dec 2026)

- The owner looked at the self fusions ("A solo somsebou su ok?"): the Synthesis and Collage were as before, the inner Genesis was weak (scattered
  signs, tiles, noodles), because `_gn8` was asked only for two or more DIFFERENT painters and a painter with himself fell to the old Genesis.
- Now `_gn8` takes him too: the first non-zero variant leads, another variant of his is the guest (`SELF` in `paintAll`). The lot of the swipe
  picks his "place" build or the build of his variant, so he does not come with one skeleton; Mitchell always gets the new build.
  `globalThis.__GNSELF=0` shows the old one (workshop only).
- It holds for the 17 painters whose swipe has an inner Genesis. Matisse, Riley, Klee, Haring and Francis (`noG`), Rothko and Monet stay without it.
- Blind, 34 pairs: 7.78 to 8.55, better in 34 of 34. His choice on the card: dev first, main and TestFlight wait. To be repaired in a second round:
  Lichtenstein's star on an empty ground, Hokusai's mountain with a zigzag path, Vasarely's tunnel of frames, Klimt's smooth wavy band.
- 73 approved pictures of the guard were renewed: all 73 are a swipe of the kind Genesis; the other 167 did not change.
- **Synthesis of a painter with himself**, the same day ("Plus synteza optim", his card "Ano, okrem Rothka a Moneta"): `_S8.on` takes a painter with
  himself too, so he gets the builds of the Synthesis of different painters, another variant of his is the guest. 22 painters; Rothko and Monet keep
  the Synthesis of 20 Dec (the inner critic marked their new one higher, 8.6 against 8.1 and 8.3; the owner's pick stands). It replaces the forms he
  picked one by one on 20 Dec, he was told. Blind, 24 pairs: 8.00 to 8.54, better in 22. `globalThis.__SYSELF=0` shows the old one (workshop only).
  26 guard pictures renewed, all 26 a swipe of the kind Synthesis.
- **Second round of the self Genesis**, the same day (his cards "Najprv viac kompozicii", "Este doladit", then "Ano, vsetko na dev"; then "Main
  testflight"). `_GN8_SELF` (by `_gn8`) names, for a painter, which variants may lead their own build (`own`), which lead the place build (`lead`)
  and how many builds of `GB.self` he has (`neu`). Gone: Lichtenstein's star, lying L with a disc and mirror, the mountain, the tunnel, the wavy band.
- **`GB.self`** = more builds for a painter with himself, because on one song three came back with one skeleton: Lichtenstein (bands broken along a
  fault; two fans that meet at a jagged seam), Vasarely (a great cube in a lattice of cubes; a disc printed on a folded screen), Miro (a black band with
  two cells; bent wedges with an oval in which the colours change, on his rubbed ground, `MR`). The lot of the swipe picks the build AND moves the
  layout (`F.sv` = 2 + build + 16 x lot; build 15 = the place build). Workshop: `globalThis.__GNV=2|3` forces a new build.
- Blind, 40 pairs, dev against new: Miro 8.46 to 8.57, Lichtenstein 8.19 to 8.55, Vasarely 8.34 to 8.53. What the critic still names: Miro's
  bent wedges share one layout. The owner wants the marks sent together with the sheets. 39 guard pictures renewed, all 39 a swipe of the kind Genesis.
- **Fusions with the Mosaic and the new Collage** (25 Dec 2026, his card "Vsetko" after sheets old beside new). The Mosaic enters the Synthesis and
  the Genesis through the new engines (`_S8.moz`) in any of its five forms: 0 tiles, 1 veil, 2 smoke, 3 rings, 4 ridges (its variant number;
  Pro is dealt 0-4 by a swipe, Free 0-2). Internal critic: Synthesis 8.53, Genesis 8.45.
- **Every Collage of different painters** (rules 9) is laid out by `_kol9`: one large sheet cut by the frame, the other painters in whole stretches
  from one edge of the picture, the skyline is the melody, at most three loose pieces, the rest is the first painter's ground. Never a heap of scraps
  in the middle, never a smooth painter as a straight card on top. `_KOL9_ON` = 0 gives the Collage without the Mosaic its old layout (workshop:
  `globalThis.__KOL9=0`, `__KOLF`).
- **In such a Collage a variant that is one readable thing or a field of noise gives its place** to another variant of the same painter: `_KOL9V`
  (all), `_KOL9W` (without the Mosaic, stricter). Haring there is his thick contour and colour seen close (`_KOL9G` for the ground), no whole figures:
  he said yes to it. Everywhere else every variant stays.
- **The Collage of few long cuts** (25 Dec 2026 evening, his card "Ano, vsetky na dev"; the outer critic's three rounds 8.12, 8.19, 8.37). Every
  Collage of rules 9, with others, with the Mosaic and of a painter with himself, is parted by `_kolA`: a few long cuts from edge to edge, one large
  sheet, the ground about two fifths and calm, the first cut leaning as the melody climbs or falls, one phrase step on the large sheet's longest edge,
  and with two papers of one painter his pattern comes back turned and nearer. `_kol9` tries 32 cuts of the song and `_kol9Thin` keeps the one
  without beaks, necks and two halves side by side. Same song + swipe = same picture. Rothko and Mondrian with themselves keep their own paper
  (`_KOLS_OWN`). `_KOLX` / `_KOLXS` say which variants a painter may bring (fields of pattern, line or colour; no gloss balls, no things to read).
  Switches: `_KOLA_ON`, `_KOLS_ON`, `_KOL9N_ON`. The 53 changed approved pictures are all Collages of a painter with himself.
- **Collages of different painters, rounds four and five** (25 Dec 2026 late evening, his "Ok dev main tflight"; the outer critic 8.43 on round four, round
  five not yet marked). `_kolB` deals one of three schemes by song and cast: the leaning cuts, a large sheet round a bay, and the melody itself as the
  edge of the sheet. `_KOLM`: the cast meets in one motif (rings, waves, uprights, blocks, facets, leaves) by the choice of variants. `_kolGlz`: the
  guests' papers take a thin glaze of the ground's colour. `_kolVel`: under a calm sheet the ground's drawing shows through along the edge; Rothko is a
  veil altogether. No loose corners and no scraps; four painters only in the two calmer schemes. A painter with himself is unchanged by all this.
  Switches: `_KOLM_ON`, `_KOLC_ON`, `_KOLV_ON`. Weakest still: four painters (8.24).
- Older note, before the evening of 25 Dec: Unchanged: a Collage of a painter with himself, Collages of older rules (the hung Signatures carry rv 7), Synthesis and Genesis without the Mosaic.
- Blind marks on fresh draws: with the Mosaic 8.31 (before 7.68), without it 8.19, 8.22, 8.27 (before 7.65). Still weak: a curved sheet that reads as
  a bird, Matisse's leaves in frames, two patterns on a loud ground. The critic expects only hundredths from more tuning of the layout.
