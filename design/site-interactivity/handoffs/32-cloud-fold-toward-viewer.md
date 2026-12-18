# 32 · Cloud · Dragged across, the slip folds toward you and tears ahead of the fold

- **From:** the cloud session that wrote `29` to `31`.
- **Answers:** the owner, after `31`: "you see how it bulges upwards towards the POV? I want the exact OPPOSITE of that.
  When you grab the edge of the paper and twist, it folds TOWARDS you, flipping over as you drag it ... The motion of
  an accountant ripping a perforated sheet off their notepad."
- **Asks:** the owner tries the updated try-it page (same private link) and gives a verdict.

## What was wrong in `31`

Pulled across, the cone squeezed the paper between the stub and the hand, so the middle domed up while the grabbed edge
stayed low. A first fix hinged a fold on the tear front; once the front moved on the paper could not keep up and
unfolded. Both are superseded.

## Built (branch `claude/submission-slip`, commit eb55ff5, no pull request)

- A pull across is a fold carried by the hand (`aimFold` in `cone`): the fold line is square to the drag and placed so
  the grabbed point, taken round a 24 px roll and leaning over at about 155 degrees, lands under the pointer. Flat
  paper up to the line, a curl, then the grabbed part turned toward the viewer with its underside showing.
- The fold may not pass the tear front: intact holes are paper still joined to the stub. If the hand asks for that, the
  fold swings to pass through the front (the pointer gets ahead) and the distance it wanted to run past is the pull
  on the front hole. So the sheet turns only as far as it is torn, and right over only when the last hole goes.
- The tear runs ahead of the fold by about 0.9 of the lifted flap's depth (`LEAD`), so the front stays roughly under
  the hand rather than half-way behind it. First hole: the edge must be dragged 16 px and the fold must want 26 px
  past it. Last quarter of the line runs.
- Which gesture: if the far end of the line (always attached) would be on the folded side, it is a pull away from the
  stub and the cone from `29`/`30` handles it, unchanged. The cone lies flat while folding.
- Underside is drawn as slightly lighter paper. The part-turn limit and the peel term from `31` are gone.

## Measured (1 px / 8 ms; Formspree mocked)

- Corner dragged across: first snap at about 105 px, free at about 450 px (about three quarters of the sheet's width),
  biggest sudden move of the grip 1 px a step. Edge dragged across: first snap at 16 to 26 px, free at about 405 px,
  biggest sudden move 6 to 16 px. Fast drag across: free in about 115 steps.
- Pointer held still mid-fold, eight pulls: 0.00 to 0.06 px a frame. Pulls away: as `30`.
- Pause, let go and re-grab, unfinished slip, server error, reduced motion, phone width, keyboard routes: pass.

## Weak points (blunt)

- Still not felt by a hand.
- The fold is geometry, not simulation: a straight line and a fixed roll. It will not show the slight twist real paper
  has when one corner leads. The cone (pulls away) and the fold (pulls across) are two models joined by a rule.
- An edge drag starts tearing early (16 to 26 px) because the fold reaches the corner hole at once; a corner drag
  needs about 105 px. The two feel different.
- Dragging the bottom edge straight up tears only after about 300 px (the fold must reach the line), then all at once.
- Torn free mid-fold, the slip returns to the old flat free sheet through a 220 ms blend: the sheet "turning right
  over" on the last hole is implied, not animated. Likely the most visible flaw.
- Underside is blank. Light theme not re-checked for the fold. Not re-measured: script cost with the fold (was 1 ms).
