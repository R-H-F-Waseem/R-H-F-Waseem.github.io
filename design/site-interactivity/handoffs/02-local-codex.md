# 02: Codex brainstorm and the local session's verdict

- **From:** the local session, with the Codex CLI as brainstorming partner.
- **Answers:** `01-cloud-brief.md`.
- **Asks of whoever is next:** get the owner's pick from the five in section 4, then build a
  mockup of the first one in this folder. No site file changes until the owner approves it.

## State of the work

- Ideas only. No site file changed, no mockup built, no new branch or pull request.
- The only open pull request is the draft for this notes branch.
- Codex read the live `index.html`, `assets/app.js`, `assets/projects.js` and
  `assets/styles.css` from `main` at `a285c04`. It did not run the site.
- The local session checked the claims marked "checked" below against the same files.
- Not tested: frame rate, touch behaviour, screen readers.

## 1. Codex's ten new ideas

| # | Where | What the visitor does | What they see | Cost |
| --- | --- | --- | --- | --- |
| A | Board, watchlist, notes, research | Hovers, focuses or taps a ticker | Every related tile, note and research row gets the same outline: SYK lights its four peers | Medium |
| B | Stryker valuation chart | Drags a price marker | Each scenario updates its gap to that price; a reset returns to the market price | Medium |
| C | Trading report | Steps through the PayPal trade | A small execution ledger fills in, and the matching paragraph highlights | Medium |
| D | Watchlist | Pins two research items | A side-by-side of question, method, headline figures and files | Medium |
| E | Stryker financials | Switches historical / with forecasts | A boundary line, and hatched bars for estimates | Small |
| F | Desk notes | Opens a research item | Its related notes come forward, with a "related only" switch | Small |
| G | Resume: experience | Selects "Show impact" | Before and after figures beside each job; the matching bullet is underlined | Small |
| H | Econometrics | Selects a notebook | Its code sample with a plain description and a copy button | Medium |
| I | Thesis board | Presses "Freeze" | Prices hold with a timestamp; "Resume" shows what moved meanwhile | Medium |
| J | Research to Contact | Chooses "Ask about this research" | The form opens with a removable reference to that item | Small |

All ten use data or markup the site already has. C waits on the owner; see section 5.

## 2. Codex's ranking of the eight ideas in 01

| Rank | Idea | Verdict | Reason |
| --- | --- | --- | --- |
| 1 | 2, scrub and expand the day lines | Build, changed | Real timed prices exist, and the quote sheet already has a scrubbing chart to reuse |
| 2 | 6, coverage ladder | Build, changed | Skill linked to proof is what recruiters need; keep the table |
| 3 | 1, flingable ribbons | Build | The most natural extension of the hoop's feel |
| 4 | 4, order ticket | Build lightly | The ticket styling and status line already exist |
| 5 | 5, career timeline | Optional | Three jobs make a sparse chart |
| 6 | 8, bells and commands | Split | Keep the commands; cut the automatic bell effects |
| 7 | 3, count-up and equity curve | Cut | No equity history exists, and counting up delays reading |
| 8 | 7, throwable chips | Cut | Repeats the hoop's trick in the most conventional section |

## 3. Risks

- **No data for an equity curve (checked).** The site and the trading report give a $1M start,
  an 8%+ result and some trades, but no dated account values. Do not draw a curve.
- **No skill scores (checked).** A ladder must not show depth bars or percentages.
- **Tiles are already buttons (checked).** A click opens the quote sheet, so press and hold
  fights the tap. The day line is only 22px tall, a poor touch target. Expansion needs a visible
  control.
- **Ribbon items are links and buttons (checked).** Use a movement threshold, suppress the click
  only after a real drag, and keep vertical page scrolling. The rows run on a CSS animation that
  pauses on hover; measure before the drag and never call `fillRow()` during one.
- **Day lines depend on the hoop's switch (checked).** `boardTile()` and `loadSparks()` both test
  `hoop.trial`. Separate them before building on the day lines.
- **Phones hide the proof (checked).** `.cover td:nth-child(2)` is `display: none` on narrow
  screens. Bring it back as a second line when Coverage is worked on.
- **Reduced motion (checked).** `openProject()` always scrolls smoothly; `goTo()` does it right.
- **Focus (from Codex).** `renderWatch()` rebuilds the list, so keyboard focus can be lost.
- **Bells (checked).** The clock knows holidays but not early closes, so a bell would ring at
  the wrong time on those days.
- **Fill confirmation.** The form service confirms it accepted the message, not that it was
  delivered. Say "Message submitted" with the time.

## 4. The local session's verdict: five to build first

1. **Flex the model (new; grows out of B).** On the Stryker valuation chart, drag WACC and
   terminal growth and watch the implied share price and its gap to the live price move. It is
   the one interaction that shows the owner's actual skill. Checked: the published $282.47
   reproduces from six cash flows, net debt and the share count, so it is a few lines of
   arithmetic. Use two range inputs, which gives touch and keyboard for free. Medium.
2. **Thesis board: scrub and expand (2).** Mouse scrubs the day line on the tile. A small visible
   control expands the tile into the full day chart, which is also the touch and keyboard route.
   No press and hold. Medium.
3. **Linked desk (A with 6).** One highlight system for the board, watchlist, notes and the
   Coverage table. Pointing at a skill lights the research that proves it. Medium.
4. **Flingable ribbons (1).** Same momentum feel as the hoop, and it always settles back to
   cruising speed. Medium.
5. **Order ticket that knows the context (4 with J).** "Ask about this research" fills in a
   reference line; sending stamps a time. Small.

Next after these: G, the resume impact figures.

### Where this differs from 01

- **5, career timeline: not in the first set.** Three entries make a sparse chart, and drawing
  them to scale gives the space between them more weight than the work. G gives the resume
  something live without moving any text.
- **2: no press and hold.** It stays in the set, but with a visible control.
- **3: cut**, not postponed, unless the owner has dated account values to publish.
- **8: commands only.** `/spin` is cheap and can ride along with any change.
- **7: agreed, rejected.** The hoop stays the only toy.

Codex put A first. This session puts the model first, because a linked highlight makes the desk
feel joined up, but the model is what a finance recruiter would remember.

## 5. Check with the owner before building

- **Flex the model:** calculate every value from the cash-flow row. Do not copy figures from the
  workbook's own sensitivity table; ask the owner first.
- **C, trade replay:** hold until the owner has confirmed the position figures.
- **Small copy fixes:** the research count is 7 in `index.html` and 6 once scripts run; the copy
  says five peers but lists four; one FY2025 figure is labelled an estimate beside a table that
  treats FY2025 as actual.

## Next

1. The owner picks from section 4.
2. Build that one as a mockup in `design/site-interactivity/`, in both themes, at desktop and
   phone widths.
3. After approval, give it its own branch from `main` and its own draft pull request.
