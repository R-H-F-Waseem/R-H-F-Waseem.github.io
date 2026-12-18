# 31 · Cloud · The slip can be pulled across

- **From:** the cloud session that wrote `29` and `30`.
- **Answers:** the owner, after `30`: pulling straight away from a corner behaves like paper, but that is not the
  gesture. "I've been trying to bend and tear the paper across, kind of like how someone would write a post-it ... and
  then immediately take it off." And: "I do want the paper to fold over but not all the way unless it follows through
  with the full rip. Kind of like how you would rotate your wrist as you pull it from the corner across."
- **Asks:** the owner tries the updated try-it page (same private link) and gives a verdict.

## The misunderstanding

`29` and `30` treated turning the paper over as a fault and forbade it (the sheet could never show its back, and a
squeezed sheet could only bow 8%). That blocked the owner's actual gesture. Earlier "could fold backwards" complaints
were about silk-like flopping, not about peeling across.

## Changed (branch `claude/submission-slip`, commit 94cb80a, no pull request)

- The no-fold-over rule, the stay-below-the-stub rule and the squeeze limit are gone. Pulled across, the flap turns
  over toward the part still attached, pivoting on the tear front, its back showing.
- While any hole holds, the grip may turn at most about 70 degrees round the tip (`TURN`). Asking for more puts the
  pointer ahead of the paper.
- The more the flap has turned, the more the front hole is peeled (`PEEL`): the tear follows the hand across instead
  of waiting for the paper to go taut.
- The hand no longer pulls the grip through a soft constraint (that fought the no-stretch rule and shook, 50 to 110 px
  a frame in this gesture). The grip is placed exactly at the aim, and the rulings between the attached edge and the
  hand are fitted to both ends (back from the hand, out from the edge, three times a step). The old "fingers hold it
  level" rule clashed with this and is removed.
- Folded paper is drawn a hair above the paper it lies on. Shading is blurred across the sheet so the 17 rulings do
  not show as pleats. Mesh is 64 columns. Camera at 1400 px.
- Tried and dropped: 33 rulings (unstable with this solver: shake and creasing came back).

## Measured (1 px / 8 ms; Formspree mocked; `cone-stretch.js`, `cone-pull.js`, `cone-behave.js`)

- Twelve pulls, finished and unfinished slips, across, away, up over the stub, sideways: ruling spacing off by 0%,
  1 to 3 bends (no ruffles), pointer held still moves 0.04 to 0.52 px a frame.
- First snap at 22 to 81 px (corner drawn across: 81; right edge across: 50; corner away: 40; straight down: 29).
  Free at 115 to 136 px in every direction; a fast pull across frees in 40 steps.
- Pause mid-tear, let go and re-grab, unfinished slip, server error, reduced motion, phone width, keyboard routes: pass.
  Script about 1 ms a frame.

## Weak points (blunt)

- Still not felt by a hand, and smoothness in motion is judged from stills, not measured.
- Before the first hole goes, a corner drawn across lifts most of the sheet while the whole line still holds (81 px).
  That may read as too much give before the perforation answers.
- Every direction now frees at about the same distance (about 130 px). The tear front runs ahead of where pure
  geometry would put it; it is tuned, not derived.
- Torn free while turned over, the slip goes back to the old flat free sheet through a 220 ms blend. This is the most
  likely place for a visible pop. The owner's "all the way over once the rip completes" is not modelled yet.
- The back of the paper is blank. Light theme shading is plain. Pointer runs 10 to 20 px ahead while tearing.
