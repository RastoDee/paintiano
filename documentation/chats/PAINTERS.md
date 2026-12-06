# Maliari — handover (6 Dec 2026)

Written by the Appka chat from the owner's recorded decisions. The first Maliari chat completes sections 3 and 5 from the code.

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
To be written from the code: where a painter's variants live in `02-draw.jsx`, `ARTIST_DNA`, `ARTIST_VARIANT_N`, `fuseDNA`
and the fusion addresses, how a mockup or voting page is rendered, how a sample cover in `public/studio/` is re-rendered.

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
- "Listens" is a style of its own, generative — "don't repeat, create": not a selector among the other variants, not a fixed
  list of motifs, not the painter's famous paintings again. The painter is not bound to his famous motifs.
- Some painters keep a tone mosaic of the piece (Matisse's Frames, Vasarely): a rework must keep it.

**Colour**
- The Mosaic is the Mosaic and stays exactly as it is. A painting takes its colours from the Mosaic (its largest colour
  families, at a middle strength — not neon). Only Mondrian, Lichtenstein, Bauhaus, Klimt, Hokusai and Picasso keep their own.
- Mondrian is strict: only his colours, the piece decides which go where. Lichtenstein shows the piece's colours only as the
  optical effect of his inks through Ben-Day dots. Bauhaus primaries sheets keep to the primaries.

**Single painters**
- Pollock: variant 1 (Classic drip) never changes in structure or density. His strength is being dense and colourful; no more
  "scribbles". The Mural is his "listens".
- Kandinsky stays as he is. Monet and Hokusai were not reworked.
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
- Stars with five or more points, triangles, rhombuses, trapezoids and random polygons read as childish — avoid.
- A change to the fusions must not change the landing page's pictures.

**Showing them**
- Wording everywhere: "inspired by <painter>", never "by".
- Showcase and promo pictures: varied and colourful, no monochrome painting, not one painter in every spot, Matisse left
  out, Hokusai not as a featured picture; a showcase fusion is a beautiful Synthesis rather than a Collage.

## 5. How to test
`tests/paintings.mjs` for regressions. To be written: the mockup / voting page recipe, the 7-song sheet.

## 6. Open
See "State today".
