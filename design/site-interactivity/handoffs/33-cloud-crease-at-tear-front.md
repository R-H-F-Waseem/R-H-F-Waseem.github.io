# 33 · Cloud · The crease starts at the tear front

- **From:** the cloud session that wrote `29` to `32`.
- **Answers:** the owner, after `32`: "we're getting somewhere! I really, really like the tactileness and feel here.
  However, the perforation ripping doesn't line up logically with the pulling motion. That needs fixing, especially
  where the crease meets the perforation. I like the 'pulling' or elasticity we already have, now we need to make it
  more accurate!"
- **Asks:** the owner tries the updated try-it page (same private link) and gives a verdict.

## What was wrong in `32`

To keep the tear near the hand, `32` let it run ahead of the crease (`LEAD`): holes went in paper that had not moved,
and the crease met the perforation somewhere in the already-torn stretch. A flat fold alone cannot fix that: its
crease reaches the far end of the line only after the hand has travelled about twice the sheet's width.

## Built (branch `claude/submission-slip`, commit 634da0e, no pull request)

- `aimFold` in `cone`, rewritten. The crease always starts exactly at the tear front and runs square to the drag.
  Past it the paper goes round the 24 px roll and stands up, leaning toward the viewer. The lean (0 to about 158
  degrees) is solved each step so the grabbed point lands under the pointer; nothing before the front can lift.
- The lean is the pull on the front hole: zero up to about 93 degrees (`LEAN0`), then rising (`LEANPULL`). When a hole
  goes, front and crease move on one hole together and the flap eases back a little; steady tearing sits at about
  100 to 107 degrees. Only fully leaned over and still short does the pointer get ahead of the paper.
- An edge grabbed right beside the line has no paper past the crease yet, so nothing folds: the pointer runs ahead
  (the elastic pull) until the first hole goes at about 20 px.
- The pointer is taken back through the camera to the grip's height, so the grip stays under it on screen. The flap is
  drawn at 0.6 of its true height (`FLAT`) to keep perspective modest.
- Fixed: the first frame's time step could be slightly negative on a busy machine and the solver ran with it, tearing
  holes at once. Steps are now never negative. (Found under parallel test load; likely on real laptops too.)

## Measured (1 px / 8 ms; Formspree mocked)

- Corner dragged across: first snap at about 120 to 130 px, free at about 530 to 560 px, grip within 0 to 2 px of the
  pointer throughout, biggest sudden move 3 px a step. Edge dragged across: first snap about 20 px, free about 545 px,
  biggest sudden move 8 px. Fast drag across: free in about 150 steps. Held still mid-rip: 0.00 px a frame.
- Let go mid-rip: lies back flat with 7 holes torn, form returns; grabbed again it goes on (`fold-let-go.js`). Pause,
  unfinished slip, server error, reduced motion, phone width, keyboard routes: pass. Script about 1 ms a frame.

## Weak points (blunt)

- Still not felt by a hand; this change may have cost some of the feel the owner liked in `32`. The flap now stands
  nearly upright while tearing, so less of its underside shows than in `32` (a narrower band).
- Ripping right across takes about 540 px of hand travel, up from about 450. Picking up a half-torn slip needs a long
  drag (about 250 px) before the next hole, because the bigger flap has to be stood up again.
- The crease is straight and square to the drag. Real paper's crease curves into the tear front.
- The moment of coming free is still a 220 ms blend into the old flat free slip, not a turn-over.
- Dragging the bottom edge straight up, and the light theme with the fold, were not re-checked after this change.
