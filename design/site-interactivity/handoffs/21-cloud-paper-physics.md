# 21 · Cloud · The slip tears like paper

- **From:** the cloud session.
- **Answers:** the owner's asks after `20`: no Send button; grab an edge, it tears along the line with the
  tension where the mouse holds it; real paper physics, bending included.
- **Asks:** the owner judges the feel. If the bending is not right, hand this brief to a new session (the owner
  suggested one); otherwise approve, and the slip gets its own pull request.

## Built (branch `claude/submission-slip`, no pull request)

- No visible button. "Grab an edge and tear along the line to send." Keyboard: a control that appears only on
  Tab, Enter in name/email, Ctrl/Cmd+Enter in the message.
- Grabbed (WebGL): the slip becomes a 32 x ~18 mesh in 3D, painted with its own contents (painted ahead of
  time when the slip turns ready). Edge, diagonal and two- and four-apart links: nearly unstretchable, stiff to
  bend, curls in wide arcs. The hand pins the nearest point and lifts it 22 px, so the paper curls around it.
- Top row pinned to the perforation, one pin per fibre. A pin breaks when the paper pulls it past that fibre's
  strength (random per fibre), so the tear starts under the hand: tested right, middle and left.
  Only a held, complete slip tears. Fibres under strain are drawn across the gap, amber just before they go.
- Torn free: hangs and swings from the hand, keeps the throw, falls with air drag and flutter. "Sending..."
  until Formspree answers; `res.ok` stamps the stub and prints a fresh slip; failure prints the words back.
- Perspective, light across the curl, a plain back when it flips, a shadow that separates as it lifts.
- No WebGL: the rigid sheet from `20` (same tear and throw, no bending). Keyboard sends use the rigid flick.
- An unfinished slip bends and settles back, then points to the empty field.

## Tested (Playwright, Formspree mocked; scripts in `submission-slip/`)

Tear origin by grab point; thresholds (near the line: first fibre at 9-12 px, free at 93-150 px; from the
bottom: 39-45 px); keyboard routes, error, reduced motion, unfinished slip. No page errors.

## Not tested, and known

- Frame rate on a real graphics chip: this machine renders WebGL in software, where the grab costs one
  133 ms frame and a dozen frames run long. Check on a laptop before approving.
- Real phones and touch; Safari. A slip let go half torn stays as drawn paper until grabbed again (the form
  behind it cannot be typed in meanwhile).
