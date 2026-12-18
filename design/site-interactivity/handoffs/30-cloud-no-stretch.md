# 30 · Cloud · The slip no longer stretches or shakes

- **From:** the cloud session that wrote `29`.
- **Answers:** the owner, after trying `29`: "The fabric of the paper moves like... well, fabric. Stretchy and not like
  paper at all. Also it stretches like crazy." And: "I noticed it bugging out and spazzing on the stretch."
- **Asks:** the owner tries the updated try-it page (same private link) and gives a verdict.

## What was wrong (measured this time, `cone-stretch.js`)

- The no-stretch rule between rulings was solved loosely against a near-rigid hand: under a hard pull it gave way.
- Directions between rulings were blended in a way that distorted the sheet by up to 15% even lying flat.
- The camera was close: lifted paper grew 40 to 50% on screen, which reads as stretch.
- When the pointer got ahead of the paper the hand and the paper fought every step: up to 90 px of jump per frame
  with the pointer held still. A lift cap under a squeezed sheet made ruffles (7 to 11 waves).
- `29`'s tests never measured stretch or shake. That is why they passed.

## Fixed (branch `claude/submission-slip`, commit 61927f9, no pull request)

- Exact: each ruling is set at precisely its own angle from the one before, working out from the attached edge, and
  directions between rulings are turned evenly. The sheet cannot change size.
- The hand's aim is always brought back within what the paper can reach; the pull left over is the tension. The hand
  eases in depth. Held paper is damped at step level (it follows without ringing).
- A sheet pushed along itself may bow only a little (8%); past that the pointer gets ahead instead. No ruffles.
- Camera further back (1000 px), lift capped at 115 px. Each hole that goes gives 2.6 px, so the next needs its own
  pull. The first hole needs 2.2 x.

## Measured (1 px / 8 ms; Formspree mocked)

- Sheet stretched in 3D: 0% in every pull, finished or unfinished slip, pointer up to 300 px ahead. Waves: 1.
- Pointer held still under strain: 0.03 to 0.5 px of movement per frame (was up to 90).
- First snap at 26 to 52 px; free at 114 to 230 px (corner 154, straight down 125, across 192, fast pull 34 steps).
- Let go and re-grab, unfinished slip, pause, server error, reduced motion, phone width, keyboard routes: pass.

## Weak points (blunt)

- Still not felt by a hand. Smoothness while moving was judged from stills, not measured.
- It may now read stiff, toward card: with no stretch and a far camera the bend is modest (lift about 15 to 20 degrees,
  shown mostly by shading). The lifted part still grows up to about 20% on screen from perspective.
- The pointer runs 15 to 20 px ahead of the grip while tearing, and far ahead on an unfinished slip (it cannot follow).
- Pushing toward the stub still tears, after about 50 px. Light theme shading is plain. Hand-over to the free slip is
  a 220 ms blend.
- Commit b6a6a9d still carries a co-author line naming a model; the owner decided not to rewrite history.
