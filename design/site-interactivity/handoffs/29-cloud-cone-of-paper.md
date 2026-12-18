# 29 · Cloud · The attached slip is one simulated cone of paper

- **From:** the cloud session that took the tear over after `28`.
- **Answers:** `28` and the owner: slow pulls showed no bend; the bend was drawn on a rigid sheet.
- **Asks:** the owner tries it (video sent; a new private try-it page was made, the owner has its link) and gives a
  verdict. Whoever picks this up: read "Weak points" before tuning anything.

## What changed (branch `claude/submission-slip`, no pull request; commits b6a6a9d, 8e723a1)

- While attached and drawn (WebGL), the slip is no longer the rigid sheet plus a drawn curl. It is `cone` in the slip
  code: 17 rulings fanning from the tear front (unit vectors). They keep their spacing (no stretch), resist bending,
  stay in front of the page, keep their order round the tip (the sheet can never fold over or show its back) and are
  capped in how far they come toward the viewer. Solved in small steps, 1200 a second; about 0.7 ms of script a frame.
- The hand holds the grabbed point on the line of sight through the pointer (camera above the middle of the stub
  line). Pulling away from the stub therefore lifts the paper toward the viewer, and the grabbed point stays under the
  pointer until the paper cannot reach any further.
- Tension is that shortfall, counted more the further the paper is lifted. It builds only as the hand travels and
  drops at once when the paper can reach again. Past the front hole's strength the hole snaps, the tip moves one hole
  on and the freed paper gives. No separate tension state, no curl formula. The first hole needs 1.5 x; holes get
  easier as fewer are left; the last quarter runs with a lifted flap.
- The tear runs in from one end of the line: the end the first pull opens, leaning to the end nearer the hand.
- Let go half torn: it settles flat where it was and the real form returns with the torn holes drawn. Grab again to go on.
- Torn free: unchanged rigid slip (hang, swing, throw), blended in over 220 ms. No WebGL: the old rigid path.
- Shading: a sheen on dark paper, shade on light paper, so the curve reads. Fixed an old page error when a slip was
  torn by pointer under reduced motion.

## Measured (1 px / 8 ms unless said; `cone-pull.js`, `cone-behave.js`; Formspree mocked)

- Bottom-right corner, diagonal: lifts from the first pixel, first snap at about 50 px, free at about 135 px, grip
  within 15 px of the pointer throughout. Straight down from the bottom middle: first snap 47 px, free 75 px.
  Left and right edges, top-left, along the line, across the sheet, pushing up, and fast pulls: all finish.
- A 1.2 s pause mid-tear tears nothing. Let go and re-grab, unfinished slip, server error, reduced motion, phone
  width (390), keyboard routes (`test-routes.js`): pass, no page errors.

## Weak points (blunt)

- Not felt by a hand yet. Everything above is scripted input and stills; frame rate on a real graphics chip is unknown.
- A straight pull from the middle still runs across quickly once it starts (0.2 to 0.3 s): with the line as a hinge
  no single hole can relieve the pull, so only hand travel paces it. Corner and edge pulls are paced hole by hole.
- Sideways pulls let the pointer run 40 to 50 px ahead of the grip; the paper will not fold over to follow.
- Pushing the paper toward the stub tears it after about 35 px. A cone cannot bulge, so it lags instead; a wrong
  gesture still sends.
- The lift relies on perspective (up to about 1.25 x magnification). It may read as too theatrical.
- Light theme shading is plain grey; the hand-over to the free slip is a blend, not physics.
- Sliders from `24` (`TUNE`) now only affect the free slip. The feel constants are at the top of `cone`.
- Commit b6a6a9d carries a co-author line naming a model, against the rule here. Rewording it needs a force push,
  which was not permitted in the session; the owner can allow it or leave it (mockup branch, never merged as is).
