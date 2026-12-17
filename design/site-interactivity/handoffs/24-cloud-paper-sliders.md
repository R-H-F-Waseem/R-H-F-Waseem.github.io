# 24 · Cloud · Paper feel on sliders

- **From:** the cloud session.
- **Answers:** the owner, after `23`: still too stiff; the silky version felt better.
- **Asks:** the owner dials stiffness, spring and reach on the private try-it page and sends the three numbers;
  the next session bakes them into `TUNE` in the slip code. Then a verdict on the slip.

## Changed (branch `claude/submission-slip`, no pull request)

- The bend is one arc whatever the settings: reach (how much of the sheet bends), stiffness (total turn:
  silk ~130 degrees, card ~25), radius derived. It grows with the pull and the torn share.
- The bend is a damped spring: it overshoots and settles; a jerk of the hand flexes it (spring setting).
- `TUNE = { stiff: 0.35, spring: 0.5, reach: 0.6 }` in the slip code holds the feel; the try-it page sets it
  live from sliders with Silk / Middle / Card presets. `feel-presets.png` shows the three mid-tear.
- The tear itself is unchanged from `23` (paced by the hand).
