# tests — the automatic checks

Run from the repo root after `npm run build`. Both open the built app (`dist/`) in a headless phone-sized
browser; nothing leaves the local server (no analytics, no AI, no Battle).

| | what it guards | how to run |
|---|---|---|
| `smoke.mjs` | the app opens, a painting is on the first screen, the first tap opens For You, the landing and the concept page open | `cd tests && node smoke.mjs` |
| `paintings.mjs` | every painter × every variant still paints the approved picture (`paintings/approved/`) | `cd tests && node paintings.mjs` |
| `fusions.mjs` | in a Genesis of two, three and four painters every named painter is in the picture (adding a painter must change it) | `cd tests && node fusions.mjs` |

First time on a machine: `cd tests && npm ci && npx playwright install chromium`.

The browser version matters: a painter's inner Collage is cut where his painting is busiest, read from its pixels, so another
Chromium can cut elsewhere. Playwright here is pinned to 1.63.0 (Chromium build 1243), the one the cloud sandboxes carry
(`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`), so a local run and the GitHub run paint the same. Approve pictures only with that build.

## When the paintings guard fails

It names the paintings that differ and writes `tests/out/paintings/index.html` — the approved picture and
the current one side by side.

- **Not meant** (another painter changed while you worked on something else): it is a bug — fix the code.
- **Meant** (the painter was changed on purpose and the owner approved the new look):
  `cd tests && node paintings.mjs --approve <painter key>` and commit `tests/paintings/approved/`.
  Approve only the painters that were meant to change; never `--approve` everything to make a red run green.
- **A new painter or variant** has no approved picture yet: show it to the owner, then approve it the same way.

Painter keys are the ones in the sources (`ALL_ARTIST_KEYS`): Klimt is `gold`, Haring `pop`, af Klint `spiral`,
Riley `wave`, Vasarely `bulge`, Stella `arcs`, Sam Francis `bloom`, Alma Thomas `thomas`.

Not covered yet: how a fusion looks (only that every painter is in a Genesis), Collage and Synthesis, ✦ Signatures, palettes other than the default, Image mode, payments.
