# 26 · Cloud · Fix: the slip lurched when pulled from a side edge

- **From:** the cloud session.
- **Answers:** the owner, after `25`: pulling from an edge, "the slip bugs out".
- **Asks:** the owner tries edges again on the try-it page; then slider numbers (`24`) and a verdict.

## Cause and fix (branch `claude/submission-slip`, no pull request)

- Keeping the rolled corner under the pointer was done by moving the physics target past the hand, by however
  far the curl pulls the corner back: 50-150 px on side edges. Once torn free the slip sprang toward that point.
  Now the physics follows the hand itself; the drawing slides the curled sheet instead, only once torn free,
  eased.
- While attached, the stiff line lets the hand run 100 px or more ahead; at the last hole that stored pull
  released in one frame (a ~200 px jump). Now, on tearing free, the slip catches up over 250 ms, critically
  damped.

## Tested

Left and right edges mid-height, top-left, bottom middle: no jumps (checked frame by frame at 40 ms), tear
completes. Pace, keyboard, error, reduced motion, unfinished slip and the three slider presets still pass.
