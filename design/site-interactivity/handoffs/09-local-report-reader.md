# 09 · Local · Report shelf and flip reader (mockup)

17 December 2026. Branch `claude/report-reader`, from `main` after pull request 29. Not approved, no pull request.

## Why
The owner finds everything below the thesis board bland next to the top of the page.

## What it does
- **Shelf** above the research desk: six solid documents, each as thick as its real page, sheet or notebook count
  (`leaves` in `projects.js`). Picking one up leaves a gap and opens it below.
- **Flip reader**, FINDEX deck only: real slides hinged at the lower edge, falling into a tray. Turned by a thumbwheel,
  dragging, clicking, buttons or keys. A loupe enlarges small print. Pull past the last page and it rewinds.
- The other five open the details they have today. Nothing was removed; the old slide text is still a tab.

## How
- `shelf` and `reader` modules in `app.js`, just before the watchlist. One number, `pos`, drives everything.
- Images in `assets/reader/findex-deck/`: 342 KB, loaded as needed; `large/` (547 KB) is for the loupe only.
- **Trap:** exporting from PowerPoint stamps today's date on seven slides. Set it back to 12/15/2025 first.
- `#research` is now a wrapper; the two-pane desk is `#workspace`.

## Checked
Mouse, keys, phone-size touch, reduced motion, light and dark, 1000 px wide, old links, no page errors.
Not tried: a real phone, an ordinary laptop, other browsers, a screen reader.

## If approved
Pages for the two Stryker and trading reports and the FINDEX plan (8 or 9 each), then the workbook and notebooks.

## Ideas for the other lower sections, none approved
- Profile: a trader's desk phone whose lit keys are the skills; each opens its proof.
- Resume: leave it plain.
- Contact: a ticket feeds out and tears off, only after a message really sends.
- Very bottom: a desk drawer with a crumpled Uber ticket that opens to the owner's own post-mortem.
- No new toy: shrink the newswire to one line below the board.
