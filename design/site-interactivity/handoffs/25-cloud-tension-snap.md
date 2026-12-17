# 25 · Cloud · Tension builds, then snaps

- **From:** the cloud session.
- **Answers:** the owner's model after `24`: a light pull tore at once, a jolt. The bend should load the
  perforation, tension rising multiplicatively with the curve, peaking at the curve's apex on the line, until a
  hole snaps; the snap releases some tension (not all, the paper is still curved) and the curve follows
  through; then it builds for the next hole.
- **Asks:** the owner tries it and, if happy, sends stiffness / spring / reach from the sliders (`24`).

## Built (branch `claude/submission-slip`, no pull request)

- Tension `T` at the tear front. Work in = hand movement away from the stub (along the line 0.6, toward it 0),
  times `exp(1.5 * bend)`; bend = how far the hand is beyond the paper's own distance from the front.
  A still hand (over 80 ms) lets `T` relax. Snap when `T` passes 1.5 x the hole's strength; the first hole
  needs 2.4 x, the last few less (the flap hangs on them), and near the end any pull counts.
- On a snap: `T` keeps two thirds, the curve gets a follow-through kick, the sheet lurches a touch.
- The curve's apex sits on the tear front; the fold is angled so the attached part stays flat.
- Intact holes hold firm both ways (physics step halved to stay stable). Fixed: grabbing at the edge bent
  the wrong side of the sheet.

## Measured

First snap after 36-39 px of pull; free after 100-132 px; a one-second pause tears nothing. Diagonal and
sideways pulls finish at every slider preset. Keyboard, error, reduced motion and unfinished slip pass.
`snap-sequence-*.png`: before the first snap, early, mid.
