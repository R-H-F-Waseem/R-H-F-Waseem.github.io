# 37 · Cloud · Sector map mockup

- **From:** the cloud session.
- **Answers:** the owner's "let's make a new session and mock up the sector map."
- **Asks:** the owner's verdict: build it or not, and does it sit beside the Markets tiles or replace them?

## What it is (branch `claude/sector-map`, no pull request)

Eleven plates sized by share of the S&P 500 and coloured by the day, on the same ±3% scale as the stock tiles.
The seven covered names are amber pins on their sectors. Written into the real page; `design/sector-map/sector-map.html`
is that page in one file with made-up prices, five sample days and both layouts. The owner has a private link.

- Each stock tile gains one line, its sector's move, so "Stryker or all of Health Care?" is answered without touching the map.
- Press a plate and the map stands up: plates rise or sink by their move, pins stand at their own. Drag or flick turns it.
- Below it (or beside it, in the other layout), a sentence and one row per name: gap to the sector, and a plain tag.
- The sectors with covered names are laid out along the front edge, so a falling pin is never hidden by its plate.

## Recommendation: replace Markets

At 1366 px the board is 611 px tall with the map in place of Markets, 821 px beside it; on a phone 1554 against 2011.
The Markets figures stay in the quote ribbon. The cost: their day-chart holograms go.

## Weak points

- Calm days look nearly blank, because sectors rarely move 3%. A stronger scale would break the match with the stock tiles.
- The gap is a plain subtraction, not adjusted for beta. The stocks are also part of their own sectors.
- On a deep drop a neighbour can cover part of a sunken plate's name.

## Data

- Weights: State Street's SPY fund, 29 December 2026, summing to 100. Read from a web search summary, because the fund page
  is blocked from cloud sessions. Check them against the page before going live, and refresh them by hand now and then.
- Prices, moves and day lines in the mockup are all invented.

## Plan for the real build (not started)

- Cloudflare's free plan allows 50 outgoing requests per call (checked in a search of its docs). `/quotes` uses up to about 23
  outside market hours; adding 11 funds there could mean about 45. They would also spill into the ribbons and `/spark`.
- So: a separate `"sectors"` list in `feed/sources.json` and a `/sectors` address on the relay, 11 requests, no extended hours,
  kept about 5 minutes. The page asks when the board is in view, then calls `sectorMap.set({ XLK: { pct } })`.
- Pick one layout, then delete the `data-sectors` switch and `design/sector-map/`.

## Tested

Chromium at 1366, 1000 and 375 px, dark and light, keyboard, reduced motion, missing prices, old holograms and quote sheet: no
page errors. Not tested: a real phone, Safari, Firefox, a screen reader, frame rate.
