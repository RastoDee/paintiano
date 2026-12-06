# Battle — handover (6 Dec 2026)

## 1. What this chat owns
Paintiano Battle: battle.paintiano.app (its own private repo `paintoff`, its own Supabase project) and the Battle parts of
Paintiano — the Battle tab with the nested page, the hold-and-carry gesture that sends a painting, the switch's state, the
per-user "Battle off" setting. Those parts are in `src/paintiano/05-main.jsx`: this chat edits them only after agreeing
the turn with Appka.

## 2. Where the handover is
In the `paintoff` repo: `CLAUDE.md` (the rules) and `documentation/HANDOVER.md` (state, his decisions, what is open).
A Battle chat attaches both repos.

## 3. What every Paintiano chat must know about Battle
- "Paintiano Battle" and "battle" are never translated.
- The switch has four positions (off · test · web · on) and stands at **web**: Battle shows on paintiano.app, not in the
  store apps. It is flipped only in Battle's own admin place; Paintiano only shows its state.
- Battle is not public yet; the first live round is planned for 1 March 2027.
- Battle under the Battle tab and Battle as its own page must not differ. Battle plays no music; Paintiano pauses its piece
  when the Battle tab opens and continues on return only if it was playing.
- A painting goes to Battle by holding it and carrying it onto the Battle tab. No extra buttons for Battle in the Studio.
