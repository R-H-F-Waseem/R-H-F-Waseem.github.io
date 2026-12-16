# Hero hoop: build plan

How the design in `hoop.html` moves into the site. Nothing here has been built in the site's own
files yet. Each stage is its own pull request, reviewed and merged only when the owner says so.

## What the site already has that this builds on

Read from `assets/app.js` and `relay/quote-relay.js`:

| Need | Already there |
|---|---|
| Prices | `quotes()`, refreshed by `pollRelay()` every 20 s in session. Changed symbols go into `dirty`; `paintLive()` repaints them once a second. |
| Flash on a tick | `paintLive()` already adds `flash-up` / `flash-down` to ribbon ticks and skips it for reduced motion (`still.matches`). |
| Thesis board | `renderBoard()` builds tiles once and afterwards rewrites only the text that changed. |
| Open a name | `openSheet(symbol, opener)`: chart, levels, read, headlines. |
| Open research | `openProject(id, tab, scroll)`. |
| Market status | `tickClock()` sets `#session[data-state]` to open, pre, after or closed, and knows holidays. |
| My DCF value | `coverage[sym].anchor` (`price`, `label`), already used for "+3.6% vs my DCF value". |
| Day chart | `RELAY/chart?s=SYM&r=1d`, 5 minute bars, cached one minute in the relay and in `chartCache`. |

## Stages

### 1. Reactions (small, no layout change, no new requests)

- Thesis board tiles flash when their price moves: reuse the `flash-up` / `flash-down` step in
  `paintLive()` for `.tile[data-sheet]`.
- Rolling digits: replace `setText()` for `.tile-px` and the account summary with a helper that
  wraps each character in a span and animates only the digits that changed.
- Both skip the animation when `still.matches`.
- About 30 lines of JS and 20 of CSS.

### 2. The hoop and the hero layout

- Layout: the card drops by the height the hoop needs, steps in from the left, the name sits on
  the card's top edge, and the gap above the thesis board becomes 60 px. Phones: hoop across the
  top of the card, name inside.
- The hoop: 35 degrees round the lower-left corner on desktop, 11 degrees across the top on
  phones. Loose rows, names sized by the day's move, amber for the owner's names.
- Rewritten for the site, not pasted from the mockup: one block inside the existing IIFE, no
  try-out switches, no first-version code. Estimate 350 to 450 lines of JS, 120 of CSS.
- Data: `quotes()` only. Sizes are set when the hoop is built and changed only while a name is
  on the far side, so nothing jumps width in view.
- Motion: one `requestAnimationFrame` loop, paused when the hero is off screen or the tab is
  hidden. Reduced motion: the hoop is drawn but does not turn; hover and click still work.

### 3. The hub readout

- Clock: reads `#session[data-state]` and the same New York time as `tickClock()`, so it agrees
  with the nav and knows holidays. Pre-market and after hours get their own labels.
- Research rotation: the DCF gauge from `coverage.SYK.anchor`, then the other pieces from the
  site's own project list. Each "Open" calls `openProject()`.
- Hover chart: `RELAY/chart?s=SYM&r=1d` through `chartCache`, asked only after the pointer has
  rested on a name for 250 ms. This is the one place the hero makes requests the page does not
  make today: at most one per name per minute.
- Reduced motion: stays on the clock, no flicker, changes only on hover or tap.

### 4. Sparklines on the thesis board

- Each tile gets a small line of the day. Sixteen separate chart requests on load is too many.
- Recommended: one new relay address, `/spark`, returning all names' day lines thinned to about
  30 points each, cached one minute. One request when the board first comes into view, then
  every 5 minutes in session.
- This changes the relay, so it deploys through `relay.yml` and needs the owner's go-ahead on
  its own.

## Interactions

| Where | Pointer | Touch | Keyboard |
|---|---|---|---|
| A name on the hoop | Hover: it squares up and the readout shows its day chart. Click: `openSheet()`. | First tap: surfaces it and shows it on the readout. Second tap: `openSheet()`. | Tab to the hoop; left and right step through names; Enter opens. |
| The hoop itself | Drag to tug it; release throws it and it eases back to cruising speed. | Same, with a swipe along the band. | Left and right move it. |
| Readout, on research | Click "Open": `openProject()`. | Tap. | It is a real link in the tab order. |
| Readout, on the clock | Nothing. | Nothing. | Not focusable. |
| Thesis board tile | Unchanged: click opens the sheet. | Unchanged. | Unchanged. |

Screen readers: the hoop is one labelled group; each name is a button with its full label and
price. The readout is not announced as it changes (it would talk every few seconds); the same
facts are in the nav's market status and the research list.

## Checks before each merge

- 60 fps with the ribbons and newswire running, at 390, 1440 and 1920 px, in both themes.
- Reduced motion: nothing turns, flickers, flashes or rolls.
- Hidden tab and off-screen hero: the loop stops.
- No horizontal scroll at any width; the hoop does not cover the nav or the thesis board heading.
- Relay down: the hoop still draws from the scheduled feed; the hover chart shows the name and
  price without a line.

## Open points

- 1920 px and wider has not been rendered yet; the card is 1500 px wide there and the text column
  may want a maximum width.
- The research lines in the readout ("Est. 34% overvalued" and so on) need the owner's wording.
- The hub's timing is 7 s on the clock and 5 s on research; the owner may change it after living
  with it.
