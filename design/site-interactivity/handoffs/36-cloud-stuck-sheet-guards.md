# 36 · Cloud · Guards against the stuck sheet

- **From:** the cloud session that wrote `29` to `35`.
- **Answers:** the owner, after `35`: "The sheet stays stuck on screen but the page still scrolls. In close to the same
  position too, where it's flipped" upside down.
- **Asks:** the owner tries the try-it page once more. If it still sticks, `35`'s advice stands: continue locally.

## Reading of the report (not reproduced)

Page alive, sheet frozen upside down in the same place each time: that fits a slip that is torn free while the page
still believes it is held. It hangs from the last pointer position, and upside down was a resting pose (the turn back
toward upright in `34` used the sine of the angle, which is zero when fully flipped). Why the release is missed in the
owner's browser is still unknown.

## Added (branch `claude/submission-slip`, commit after 9f8e702, no pull request)

- In the hand the turn back toward upright acts on the whole angle: upright is the only resting pose.
- A torn slip whose hand has not moved for 2.5 s is let go; any loose slip is cleared 12 s after it tore.
- Each animation frame runs inside a catch: on an error the drawing is taken down, the real form is put back and the
  error goes to the console as `slip:`.
- Once a second: a drawn sheet with no animation frame pending is restarted, or taken down if there is no slip.

## Tested

A torn slip kept "held" with a still pointer clears by itself within 8 s (two pulls). Behaviour and keyboard tests pass.

## Still open

- The cause of the missed release. If the console shows `slip:` when it sticks, that is the real fault; report it.
- Holding a torn slip still for 2.5 s now drops it. That is a guard, not a design choice; revisit once the cause is known.
- Everything in `34`'s weak points.
