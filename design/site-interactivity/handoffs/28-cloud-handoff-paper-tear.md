# 28 · Cloud · Handing the paper tear to a new session

- **From:** the cloud session that built `19` to `27`.
- **Answers:** the owner, after `27`: "When I slowly pull, there is no bend to the paper now. I feel like we're
  not handling this well." The owner asked for a new session to take this over.
- **Asks:** the new session owns item 2's tear feel. Read this file, then `25`, `24`, `21`; try the current
  build; then rethink rather than tune.

## What the owner wants (their words, condensed)

- The contact form is a paper slip you type on (typewriter strikes; that part is liked) and tear off along a
  perforation to send. No Send button (keyboard: focus-only control, Enter, Ctrl/Cmd+Enter; keep these).
- The tear must feel like paper and be satisfying. Their model (`25`): pulling first **curves** the paper; the
  curve loads the perforation, tension rising multiplicatively with the curve and peaking at the curve's apex
  on the line; at a critical point a hole **snaps**, releasing some tension (not all, the paper stays curved),
  the curve follows through, and tension builds again for the next hole. Pull from any edge.
- Bend toward the viewer only, never into the page. Not silk/satin (too flowy), not card (too stiff). After
  tearing free: hangs from the hand, swings, can be thrown, flies off. That free phase works and is liked.

## History of attempts (all on branch `claude/submission-slip`, no pull request)

1. `20` rigid DOM sheet, CSS transforms. Liked the swing; no bending.
2. `21` 3D cloth (Verlet mesh, WebGL). Felt like satin/silk; could fold backwards; tear zipped.
3. `22` rigid sheet + one page-curl roll (WebGL). Felt like card.
4. `23` tear paced by hand travel; flap peels. Still too stiff.
5. `24` sliders for stiffness / spring / reach on a private try-it page (the owner has its link).
6. `25` tension model at the front (work x exp(bend)), apex on the line, partial release per snap.
7. `26` fixed a fling when pulling side edges (corner-under-cursor offset fed the physics).
8. `27` fixed attached-state physics instability (damping too heavy for the step). After this the owner reports:
   **slow pulls show no visible bend**, and the overall approach is not landing.

## Honest assessment

- The code layers a rigid-body sim (stiff fibre springs, 1/720 s steps), a separate tension state, and a purely
  visual page curl whose amount is derived from the tension inputs. The bend is drawn, not simulated, so it can
  disagree with what the hand does; every fix added coupling and new failure modes.
- Tests drove the pointer in coarse scripted steps and measured numbers, which missed what the owner feels.
  Two serious bugs (`26`, `27`) were only found once realistic 1 px / 8 ms input was used. Judge by realistic
  input and by watching frames, then by the owner's hand.
- Suggested direction (not tested): one coherent model where the bend is physical, for example a strip of
  hinged paper segments (or a developable-surface peel) whose bending stiffness and the perforation's breaking
  tension come from the same simulation, rendered with the existing WebGL texture/mesh code. Keep the free
  phase (rigid hang/swing/throw), the keyboard routes, Formspree handling and reduced motion.

## Where things are

- Code: `assets/app.js`, section "Contact form: the message slip" (typing ink, ready hint, rigid physics,
  tension, `paper` WebGL renderer with `TUNE`), `assets/styles.css` "Message slip", markup in `index.html`.
- Tests in `design/site-interactivity/submission-slip/` (scripts expect a local server on 8765 and mock
  Formspree; `test-all-sides.js` needs a debug log in `paper.draw`).
- Headless Chromium renders WebGL in software here: frame timings are not representative.
