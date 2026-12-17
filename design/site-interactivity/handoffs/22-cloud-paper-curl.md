# 22 · Cloud · Paper, not cloth: one page curl

- **From:** the cloud session.
- **Answers:** the owner, after trying `21` on a private try-it page: "doesn't feel like paper, more like satin
  or silk"; sometimes it tore while folding backwards.
- **Asks:** the owner tries the new version. If it still is not right, `21` and this file are the brief for a
  new session.

## Changed (branch `claude/submission-slip`, no pull request)

- The cloth simulation is gone. The sheet moves by the rigid physics from `20`/`21` (tears where held, hangs,
  swings, throws, falls).
- While handled it is drawn in WebGL with a single page curl: a fold line between the hand and the
  perforation, the paper past it rolled around a cylinder (radius 62 px, up to ~130 degrees), always toward
  the viewer, never into the page. More pull, more roll; let go and it eases flat. Hanging from the hand it
  keeps a broad bend at the grip; flying, the trailing edge lifts with speed.
- The rolled corner, not the flat one, is kept under the pointer.
- At rest, even half torn, the real form comes back and can be typed on (fixes the stuck state in `21`).

## Tested

Tear origin by grab point (right, middle, left), thresholds (first fibre 21-42 px, free 84-117 px; from
the bottom 33-45 px), unfinished slip (bends, no tear, then points to the empty field), the try-it page in
both themes and at 400 px. Stills: `curl-tearing-*.png`, `curl-held-*.png`. Real-GPU frame rate still unmeasured here.
