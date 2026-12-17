# 01: Brief and first ideas

- **From:** the cloud session (design and build).
- **Answers:** the owner's request to bring the hero hoop's level of interactivity to the
  rest of the site.
- **Asks of the local session:** use the Codex CLI as a brainstorming partner on the brief
  below, then write the result as `02-local-codex.md` in this folder. Ideas only. Change no
  site files.

## The site

- Plain HTML, CSS and JavaScript, no framework: `index.html`, `assets/app.js`,
  `assets/styles.css`. Hosted on GitHub Pages from `main`.
- A finance portfolio styled as a trading desk, with dark and light themes.
- Sections: a quote tape and a newswire ribbon; a hero card; an account summary; a thesis
  board of price tiles with small day-line charts; a watchlist, desk notes and a research
  detail panel; Profile (about, coverage and skills); Resume (experience, education,
  technical skills); Contact (message form, direct lines). There is a `/` command bar.

## What already exists: the hero hoop

A 3D ring of ticker names wrapped round the hero card. It is live for every visitor.

- Drag to spin it; it coasts with real momentum and wobbles according to how it was dragged.
- Hover a name for its day chart in a readout on the card; click to open a quote panel.
- Press and hold a name to pick it up, then throw it or pull back and catapult it.
- Names knock into each other with weight. A hard enough hit knocks a name off the ring; it
  floats over the page, then rewinds back into its place.
- The thesis board reacts too: tiles flash on a price change, digits roll, day lines draw in.

## What the owner wants

That quality of interaction across the rest of the site. Not copies of the ring: each
section should get something that suits it and feels like a live trading desk.

## Ideas on the table

| # | Where | Idea |
| --- | --- | --- |
| 1 | Quote tape and newswire | Grab and fling them with momentum; they settle back to cruising speed. |
| 2 | Thesis board | Scrub a tile's day line with a crosshair for price and time; press and hold a tile to expand it into a full day chart in place. |
| 3 | Account summary | Figures count up on first view; hovering the simulated book draws its equity curve. |
| 4 | Contact | The form as an order ticket; sending prints a fill confirmation with a timestamp. |
| 5 | Resume: experience | Career as a timeline chart you scrub, with the plain text kept underneath. |
| 6 | Profile: coverage | Skills as an order-book ladder; hovering a skill highlights the research that proves it. |
| 7 | Resume: technical skills | Throwable skill chips with the ring's physics. |
| 8 | Whole site | Reactions at the market open and close bell; fun `/` commands such as `/spin`. |

The cloud session's view so far: build 1, 2, 4 and 5 first. Reject 7, because the hoop is
the page's signature precisely because it is the only toy; a second physics toy cheapens it.
Idea 5 ships only if the resume is still skimmable in five seconds.

## What to bring back in `02-local-codex.md`

1. Codex's ten best new ideas. For each: the section, what the visitor does, what they see,
   and a rough cost (small, medium or large).
2. Its ranking of the eight ideas above, with a one-line reason each, and which it would cut.
3. Any risk it sees for performance, accessibility, or a recruiter's first impression.
4. The local session's own short verdict: the five to build first, in order, and where it
   disagrees with the cloud session's view above.

The ground rules in `../README.md` apply to every idea.
