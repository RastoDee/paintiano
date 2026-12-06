# Poistky — handover (to be completed by the chat "Optimalizácia práce s Claudom")

## 1. What this chat owns
What keeps quality without the owner's eyes: tests, CI, audits, `CLAUDE.md` and this documentation, skills for repeated
procedures, repo hygiene.

## 2. State today
- 6 Dec 2026: `tests/smoke.mjs` (the built app opens and paints) and CI on every push to dev and main
  (`.github/workflows/ci.yml`). A red run never goes to main.
- 6 Dec 2026: the paintings guard — `tests/paintings.mjs` paints every painter in every variant (185 paintings) and compares
  each with its approved picture in `tests/paintings/approved/`; it runs on every push (`.github/workflows/paintings.yml`).
  When a painter is changed on purpose, the new picture is approved with `--approve <painter>` (see `tests/README.md`).
- To be written: the audit's findings and their order.

## 4. Decisions (from the owner, collected so far)
- The aim: quality held by the system, not by him looking at every change; rules live in the repo, not in a chat's memory.
- Proposed next nets, in this order: a check of the 9 languages, tests of licences / refunds / AI caps.

## 6. Open
- Appka's headless helpers and state hooks are only in an archive on his PC (`_work\app-tools\`): bring them into `tests/`.
- A deploy skill (check → build → test → dev → PC → ios / android → "OK main?" → main → production check).
- The repo is public: decide with the owner whether that is intended.
