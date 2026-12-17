# 02: Codex brainstorm and verdict

- **From:** the local session, with the Codex CLI.
- **Answers:** `01-cloud-brief.md`.
- **Asks:** nothing further; the build order now lives in `../README.md`.

## Codex's new ideas

| Idea | Cost | Status |
| --- | --- | --- |
| A. Linked instruments: one ticker highlights its tiles, notes and research | Medium | Build, item 3 |
| B. Price marker on the Stryker scenarios | Medium | Became item 1 |
| C. Step through the PayPal trade as an execution ledger | Medium | Waits on the owner |
| D. Compare two research items side by side | Medium | Later |
| E. Historical / with forecasts switch on the Stryker financials | Small | Later |
| F. Desk notes follow the open research item | Small | Part of item 3 |
| G. "Show impact": before and after figures beside each job | Small | Next after the five |
| H. Code sample inspector for the notebooks | Medium | Later |
| I. Freeze the board, then see what moved | Medium | Later |
| J. "Ask about this research" fills in the contact form | Small | Part of item 5 |

Codex's ranking of the ideas in 01: 2, 6, 1, 4, 5, 8, 3, 7. It would cut 3, 7 and the bells.

## Where the verdict differs from 01

- Career timeline (5) is out: three jobs make a sparse chart. Idea G does the job better.
- Thesis board (2) gets a visible expand button instead of press and hold, because a tile is
  already a button that opens the quote sheet.
- Equity curve (3) is cut: the site and the report hold no dated account values.

## Traps in the code (checked on `main` at `a285c04`)

- `boardTile()` and `loadSparks()` depend on `hoop.trial`. Separate them before item 2.
- Ribbon items are links: use a drag threshold and never call `fillRow()` during a drag.
- `.cover td:nth-child(2)`, the proof of each skill, is hidden on phones. Fix with item 3.
- `openProject()` ignores reduced motion; `goTo()` does it right.
- `renderWatch()` rebuilds the list, so focus can be lost (from Codex, not checked).
- The clock knows holidays but not early closes.
- The form service confirms a message was accepted, not delivered: say "Message submitted".
- Copy mismatches: research count 7 in the HTML, 6 with scripts; "five peers" but four listed.
