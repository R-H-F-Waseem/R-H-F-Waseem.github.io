# 27 · Cloud · Fix: the slip spazzed while attached

- **From:** the cloud session.
- **Answers:** the owner, after `26`: grabbing from any side, the paper did not bend and "spazzed out" until
  fully torn.
- **Asks:** the owner tries it again on the try-it page; then slider numbers (`24`) and a verdict.

## Cause and fix (branch `claude/submission-slip`, no pull request)

- The intact holes' damping (CF 14) was too heavy for the integration step: the moment the slip was grabbed
  its simulation went unstable (logged speeds up to 70,000 px/s, spin 440 rad/s) until enough holes tore.
  The bend kept resetting, so the paper never visibly bent. Earlier scripted tests moved the pointer in coarse
  steps and missed it; realistic 1 px / 8 ms input showed it at once.
- CF 4, steps of 1/720 s, and a cap on speed (4000 px/s) and spin (30 rad/s) as a guard.

## Tested

Left, right, bottom, top-left, bottom-right, each slow (1 px / 8 ms) and fast: attached speeds a few hundred
px/s at most; 42-56 degrees of bend before the first snap; every tear completes. Pace, keyboard, error,
reduced motion, unfinished slip, slider presets and the try-it page pass. `test-all-sides.js` needs a build
with a per-frame log in `paper.draw`; the shipped code has none.
