# 34 · Cloud · The tear keeps pace with the hand; bottom pull and held slip fixed

- **From:** the cloud session that wrote `29` to `33`.
- **Answers:** the owner, after `33`, with a screenshot of a wrecked sheet: "It feels like it lags behind a bit, still.
  Also, when I rip from the perforated edge, the speed doesn't match when I rip directly at the source. Also, I tried
  to pull directly from the bottom and... well..." and "It's... uh... stuck like that."
- **Asks:** the owner tries the updated try-it page (same private link) and gives a verdict.

## Causes found

- **Bottom pull:** a pull down off the bottom edge with a few pixels of sideways drift counted as a pull across. With
  no paper past the crease it tore the whole line in about 20 px, then handed a turned sheet to the free slip.
- **Held slip:** the free slip hangs from the grip like a pendulum. Held by its bottom edge it fell over and hung
  upside down, mostly off screen, with a tall curl. That is the wreck in the screenshot.
- **Stuck:** nothing ended the hold if the button was released where the page could not hear it (outside the frame
  the try-it page runs in, or the window losing focus).
- **Speed:** in `33` the pull on the front hole came from the flap's lean, so the tear's pace depended on how far the
  grip was from the line. Beside the perforation and at a corner it ran at different speeds.
- **Lag:** crease, lean and tension were each eased over 20 to 55 ms, and tension built over hand travel on top.

## Fixed (branch `claude/submission-slip`, commit 9f8e702, no pull request)

- A pull across must go clearly along the line and not away from the stub (with a little stickiness). Anything else is
  the cone's pull away.
- The pull on the front hole is the pointer having passed it along the line (`STEP` 7 px a hole), counted only as far
  as the flap is lifted or the hand is ahead of the paper. First hole: 12 px more, and the flap properly up. Fully
  leaned over and short, or leaned nearly flat, still peels. The crease still starts at the tear front (`33`).
- Torn free, the slip starts square at the pointer (not from the bend's own idea of where the grip was), with its
  speed capped. A held slip gets a restoring turn toward upright; its curl in the hand is capped.
- A mouse move with no button down, a lost touch capture or the window losing focus lets go.
- Easing cut to 8 to 18 ms; tension follows the pull almost at once while folding.

## Measured (1 px / 8 ms; Formspree mocked)

- Free at 427 to 436 px from a corner, a side edge, right beside the perforation, and the opposite corner: the same
  pace everywhere. First snap at 18 to 29 px. Biggest sudden move 1 px a step from corners, 13 to 14 px from edges.
- Down off the bottom, straight or drifting: first snap 34 to 37 px, free at 114 px, as a pull away should.
- Held by the bottom edge after tearing: upright and readable at the pointer (`held-after-bottom-pull.png`).
- Pause, let go and re-grab (cone and fold), unfinished slip, server error, reduced motion, phone width, keyboard
  routes: pass. Script about 1.1 ms a frame.

## Weak points (blunt)

- Still not felt by a hand. "Lag" was reduced by cutting easing, not measured against a hand; the owner may mean
  something else (for example the tear front trailing the pointer by one or two holes, which it still does).
- Edge drags still have one 13 to 14 px catch-up when the first hole goes.
- The first hole now goes after about 20 to 30 px of drag from anywhere. That is early; `33` needed about 120 px from
  a corner. It may read as too easy.
- The release fix for the try-it page's frame is untested there: scripted tests cannot release outside a frame.
- The restoring turn makes the slip in the hand swing less than before. The owner liked the old swing.
- Coming free is still a 220 ms blend. Light theme and dragging the bottom edge straight up: not re-checked.
