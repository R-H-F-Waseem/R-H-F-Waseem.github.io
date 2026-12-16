# Hero band: design brief

A holographic band of tickers wrapped round the top-left corner of the identity card on the
Research Desk home page (the card with the name, lede and buttons). This folder is a design
workspace, not shipped code: nothing here is linked from the site, and the site's own files are
untouched.

- `mockup.html`: open it in a browser. Self-contained: fonts and sample quotes are inlined.
- `template.html`: the source. Edit this, then run `python3 design/hero-river/build.py`.
- `sample-quotes.json`: a snapshot of the site's 16 quotes, so the mockup works offline.
- `stills-*.png`: screenshots of the current state.

## What the owner asked for, in order

1. A holographic band in the top-left of the hero, with tickers floating in one direction,
   clickable and interactive. Cyberpunk feel, inspired by the curved Nasdaq screen in Times
   Square. "A band around the edge before my name; push it to the side unless you think the
   overlap would look good."
2. After a drum (a cylinder on the card's left edge) and a diagonal sash: "Think of it like the
   drum, turned INTO the sash. A round wrap that covers the edge of the square, wrapping the edge
   diagonally like the sash, with a 3D illusion that the drum section wraps behind the square's
   edge." Then: "Think of a ribbon or band tied around a wrist. The wrist is the edge of the
   square, diagonally positioned."
3. Chose **32°** and **3 lanes** (their first idea was 42° with names only).
4. "Can we turn it more 3D? Like an actual holographic screen that spins around that edge-point
   at an angle?"
5. "The three lanes would be part of one band; drop the boxes round the tickers and their
   prices; everything floating in one direction of the band like a river, moving diagonally
   along the length from right to left. Hover a ticker and it should surface and be held in
   place while the others move on by, until you move away. You should be able to grab the river
   or band and tug it, and it shifts with momentum."
6. "Can we hyperpopulate the ribbon so it looks like it's always full? Or do we need more
   tickers?"

The owner is a former graphic designer and reads things thematically and aesthetically. They
want the band to feel like *theirs*, not a generic ticker.

## Where the mockup stands

- **Geometry.** One band at 32°, looped round the card's corner. The front run floats at
  z = +B over the card face. At the top edge and left edge it turns over (half-turns of radius
  B) and the back run passes behind the card at z = -B. Each turn is built from slats laid
  along the card edge, so the band folds cleanly along the diagonal. Where the band leaves
  through a card corner (phones), the cut splits there.
- **Occlusion.** Two 3D layers with the same perspective: one above the card (z-index 5) and
  one below it (z-index -1). Anything with z < 0 goes in the lower layer, so the opaque card
  really hides the back run. **The card must not create a stacking context** (no z-index,
  transform, filter or opacity on `.intro-id`), or the lower layer stops sitting under it.
- **Camera.** The pointer moves the perspective origin (lower right of the band only, so the
  band always shifts away from the text). When idle it drifts slowly; with reduced motion it
  holds still.
- **The current.** Four lanes, names only (14px condensed), each with a green or red day arrow.
  The owner's own names (SYK, PYPL, UBER) are amber with a diamond. Items are rigid plates
  riding the loop: both ends stay on the loop, so round a turn a plate spans the chord.
- **Always full.** Lanes are packed with more slots than names (26 slots for 16 names on
  desktop). A slot swaps its name while it is hidden on the back run, choosing a name that is not
  already on the face or coming over the top edge. Measured: about 10 names on the face at once,
  never fewer than 7, no repeats on view, all 16 come round. No extra tickers needed.
- **Hover.** The name surfaces: it rises 16px, scales 1.22× and a glass plate appears with the
  price, change and company name. It holds still while the current runs under it. On leave it
  sinks into the middle of the gap in its lane.
- **Grab.** Pointer drag anywhere on the band; only the part of the drag along the band counts.
  A release throws it with momentum, and it eases back to cruise speed.
- **Text.** A floated element with `shape-outside` follows the band's inner edge, so the
  eyebrow, name, lede and buttons step in along the diagonal. On phones the band is nearly
  flat (11°, 2 lanes) and the text starts below it.
- **Cost.** 49 elements in the 3D scene, 60 fps in headless Chromium. Repainting large surfaces
  every frame (an animated background on the band) cost 20 fps, so the surfaces are static and
  only transforms change per frame.

## Second pass: three directions

`mockup.html` now has a Direction switch (or `?v=a`, `?v=b`, `?v=c`); with none it is the first
version, unchanged. Stills: `stills-direction-a.png`, `-b.png`, `-c.png` (dark at rest above,
light with a name surfaced below).

Changes shared by all three, each answering a fault in the first version:

- **One text axis.** The stepped wrap gave four lines four different left edges. The text now
  holds a single left edge clear of the band. The lede runs to three lines and the card is
  24 px taller.
- **The corner shows.** The band sits further in from the corner (c0 54 to 66, was 30), so the
  card's corner is visible on the far side of it. That is what makes it read as tied round.
- **Surfacing squares up.** A hovered name turns out of the band's plane to face the reader,
  on an opaque plate, so the price is read level and not at 32°.
- **Lanes drift at different speeds** (0.8 to 1.18 of the band's speed), and each turn has a lit crest.
- Fixed: the left and right arrow keys threw an error in the first version.

The directions:

- **A · Desk glass.** The site's own graphite and amber. Amber means the owner's names; all
  other names are cool white. In the light theme the band becomes a paper ticker tape.
- **B · Marquee.** Two lanes of 26 px dot-matrix type on a black screen. Only three or four
  names are on view at once: the band is too short for type this size to look full.
- **C · Pure light.** No slab: two lit edges and scanlines, with the card showing through.
  In the light theme it becomes tinted acetate with ink on it.

All three hold 60 fps in headless Chromium with 30 to 43 elements in the scene.

## Third pass: D, the arc

The owner asked for C's material in A's palette, and for the band to be curved, like a circular
ticker screen. `?v=d`, stills `stills-direction-d.png` and `stills-direction-d-phone.png`.

- **Material and palette.** No slab: cool-white haze and fine lines, an amber outer edge, amber
  for the owner's names. Light theme: grey acetate with ink.
- **The curve.** The face is still one sheet, cut to an arc, with every line on it drawn as an
  arc of the same radius (so short lines near the corner sag less than long ones). Names ride
  the arcs and narrow and dim toward the turns, as on a drum.
- **Tried and dropped:** a true 3D ring built from flat panels. The band meets the card's edges
  at a slant, so every panel needed a different size and the ring came out jagged and fanned.
  A ring with square ends would have to overshoot the card by about 97 px at the top and 60 px
  at the left, which the page has no room for.
- **Parked:** moving the name back under the see-through band.

## Fourth pass: E, the hoop

The owner laughed at D ("a deformed piece of glass") and was right: D bends a flat sheet, so it
reads as bent glass. They asked for a ring that wraps the edge, as large as it needs to be.
`?v=e`, stills `stills-direction-e.png` and `stills-direction-e-phone.png`.

- **A rigid elliptical hoop**, the same width all the way round, made of identical panels so
  every seam meets. Its near side crosses the card face, it leaves the card past the top and
  left edges, and its far side shows dim and mirrored above the card before passing behind it.
- **One lane on desktop.** The hoop's ends are square to the band, so the whole width must clear
  the card's edge before it can turn behind. Each extra pixel of width pushes the hoop about
  0.53 px further left and 0.85 px further up; the page has 28 px of margin on the left.
  A 44 px band is what fits. Phones keep two lanes.
- The hoop rises about 40 px above the card, so the hero needs that much room above it.

## Fifth pass: the large hoop

The owner liked the hoop and asked for it much bigger and fully populated, free to move it or
change the angle. `?v=e` is now this version.

- **16°, not 32°.** A shallower hoop needs less room on the left (width x sin of the angle), which
  is what lets it carry three lanes: 100 px wide, about 540 px long, 17 px names.
- **It needs about 115 px of clear space above the card**, where the far side of the hoop shows.
- **Text stands to the right of the hoop** on one left edge. The column is about 480 px wide, so
  the lede runs to three lines and the third button wraps.
- **About 40 slots for 16 names**, so each name is on the hoop two or three times. Front and far
  side can show the same name at once. No repeats would need about 40 symbols.
- 76 elements in the scene, 60 fps in headless Chromium.
- At 1440 px the hoop's left tip is cut by the screen edge by a few px.

## Sixth pass: no lanes

The owner asked for the names to flow with no lanes, filling gaps while staying readable.

- **Packing.** Names in four sizes (24 px for the owner's three, then 19, 15, 12) are dropped onto
  the unrolled hoop biggest first. Random drops jam at about half full, so after 40 tries each
  name sweeps the whole hoop for any gap it fits. The seed is fixed, so the arrangement is the
  same on every load.
- **45 names on the hoop** from the 16 symbols; the same symbol is kept at least 16% of the way
  round from its twin.
- The arrangement is fixed, so names no longer swap as they pass behind, and the whole hoop
  turns at one speed. A surfaced name swims back to its own gap on release.
- 85 elements in the scene, 60 fps in headless Chromium.

## Seventh pass: loose rows, sized by the day's move

The owner found the free packing uneven (names bunched toward the top) and liked the mixed sizes,
asking for size to follow the day's move.

- **Three loose rows.** Each row is filled all the way round, so coverage is even. Within its row
  every name sits at a random height and the gaps between names are uneven.
- **Size is the day's move:** 13 px for a flat name up to 25 px for the day's biggest mover
  (square-root scale against the largest move among the 16). Amber still marks the owner's names.
- **Twins kept apart:** each next name is the one whose nearest copy on the hoop is furthest away.
- 51 names, 91 elements, 60 fps in headless Chromium.
- When this ships, sizes must be set from the feed at load and only change while a name is on
  the far side, or names will jump width in view.

**Measured on the live page at 1440 px:** ribbons 69 px, nav 52 px, then a 14 px gap; the hero
card is 1022 x 223 at x 28; text starts at x 55; the thesis board starts at y 370.
`stills-direction-e-page.png` shows the hoop in that frame. The hoop needs 128 px above the card
(live: 14) and the card grows to 307 px, so the thesis board moves down about 200 px.

## Eighth pass: layout change, the name as a masthead

The owner agreed the previous layout wasted space and asked for the hoop to hang on the card
with a solid presence, with a mocked-up layout change. `stills-direction-e-page.png`.

- **The card hangs lower** (about 125 px under the nav's 14 px gap) so the hoop wraps its
  top-left corner and spans nearly the card's full height: it crosses the left edge mid-card
  and the top edge about 150 to 470 px along.
- **The name leaves the card** and sits in the space above it, beside the hoop, as a masthead
  (3.9rem). The card keeps the eyebrow, lede and buttons in the column to the right of the hoop.
- **The account summary runs the full height** of the row beside both.
- Hoop at 17 degrees, 96 px wide. Card 197 px tall (live: 223). The thesis board starts about
  100 px lower than on the live page (the earlier layout cost about 200).
- Names are now placed at their true positions as each row fills, so the same symbol no longer
  ends up stacked above itself.

## Ninth pass: page mockups for the name

The owner liked the hoop's new position but was unsure about the name above the card, and asked
for page mockups showing the edits. `page-0-live.png` is the live page today; `page-1.png` to
`page-3.png` put the mocked hero between the live page's real header and thesis board (1440 px).
The mockup takes `?name=inside` or `?name=edge`; with neither the name is above.

| | Name | Card height | Thesis board starts |
|---|---|---|---|
| Live | inside | 223 px | 370 px |
| 1 | above the card, as a masthead | 197 px | 471 px |
| 2 | inside the card; the eyebrow sits above it | 224 px | 498 px |
| 3 | on the card's top edge, breaking the border | 227 px | 501 px |

## Try-out: wrapping the lower-left corner

The owner chose option 3 (name on the card's top edge) and asked to see the hoop wrap the
card's lower-left corner. `try-corner.png`, or `?v=e&name=edge&ang=35&c0=138` (`ang` and `c0`
are try-out overrides for the hoop's angle and position).

- It needs about 35 degrees to get from the lower-left corner to the top edge in a reasonable
  length; at 17 degrees the hoop would be about 940 px long.
- The hoop's lower tip hangs about 55 px below the card, over the thesis board's heading, and
  the screen edge trims its left side.

**Larger, with a 60 px gap** (`try-corner-big.png`,
`?v=e&name=edge&ang=35&c0=100&lane=40&fmin=15&fmax=31&D=125&gap=60`): band 130 px wide (was 96),
names 15 to 31 px, 60 px between the hero row and the thesis board. The hero card steps in about
40 px from the left, worked out from the hoop, so the screen edge no longer cuts it. With c0 at
100 the hoop's lower tip clears the thesis board; at 118 it touched the heading. Thesis board
starts at 503 px (live: 370).

**Back to the earlier size, and a second band** (the owner felt the larger band added little
presence). `band-reverted.png`: `?v=e&name=edge&ang=35&c0=128&gap=60`, band 96 px wide, card
inset worked out from the hoop, thesis board at 476 px. `band-second.png` adds `&r2=1`: a slim
second hoop nearer the top-left corner, turning the other way, all amber, carrying the owner's
five pieces of work as short labels. A hoop's length is set by how far it sits from the corner,
so this one is about 150 px long and shows one label on its face at a time. News headlines will
not fit on it.

**A readout in the corner** (the owner dropped the second band and asked what could fill the
card's top-left corner above the hoop). `fill-readout.png`, `fill-readout-hover.png`, `&read=1`.
The corner shows one name large: symbol, day change, price, label and a small intraday line.
At rest it is SYK, the flagship; pointing at a name on the band puts that name on the readout,
and the surfaced name on the band then shows only its symbol. The readout's lines shorten going
down to follow the hoop's edge. The intraday line in the mockup is a stand-in (a fixed random
walk ending on the day change); the site would draw it from the relay's chart data.

**Six ideas for the corner** (`fill-ideas.png`; the owner liked the readout and asked for a batch
to go through). Add one of these to `?v=e&name=edge&ang=35&c0=128&gap=60`:

| | Parameter | What it is | Data |
|---|---|---|---|
| 1 | `read=1` | Readout: the name you point at; SYK at rest | relay quotes and chart |
| 2 | `fill=dcf` | SYK against the owner's DCF value, on a scale | relay quote; DCF value from the site (282.47) |
| 3 | `fill=movers` | The four biggest moves, in falling sizes | relay quotes |
| 4 | `fill=pulse` | All 16 names as a heat grid, best to worst; pointing at a name on the band outlines its cell | relay quotes |
| 5 | `fill=session` | Session clock: time, time to close, progress through the day | clock only (the time shown is fixed in the mockup) |
| 6 | `fill=latest` | Latest research: title, one line, a link | the site's own research list |

## The hub readout and reactions

`hoop.html` opens straight on the current design (`mockup.html` with
`?v=e&name=edge&ang=35&c0=128&gap=60&read=hub` built in). `hub-demo.mp4` is a 30 second recording.

**The readout is a hub** (the owner's idea). It rests on the session clock (live New York time,
time to close, progress through the day). Every 7 seconds it flickers to something from the
research for 5 seconds and back: the SYK DCF gauge, then in turn the M&A white paper, the trading
report, the FINDEX plan and the econometrics notebooks. Pointing at a name on the band interrupts
with that name's day chart; 2.5 seconds after the pointer leaves, the clock returns. Clicking a
name opens it (the mockup shows a stand-in popover; the site would call `openSheet(symbol)`).
With reduced motion it stays on the clock and only changes on hover, with no flicker.

**Reactions**, shown on a stand-in thesis board under the hero:
- a tile flashes green or red when its price ticks;
- only the digits that changed roll into place;
- each tile has a sparkline (a small chart of the day with no axes) that draws itself in.

The mockup ticks prices on a timer and its chart lines are invented; the site would use the feed
and the relay's chart data. The clock treats weekdays 9:30 to 16:00 New York time as open and
does not know holidays; the site's own market-status logic should drive it.

## Phones

`phone-hub.png`. The hoop lies across the top of the card at 11 degrees with two rows. The
readout is a strip under it, headline on the left and detail on the right, with a fixed height so
the page does not jump as it changes. The name stays inside the card. The card drops far enough
that the hoop's far side clears the nav. Touch: the first tap on a name surfaces it and puts it
on the readout; a second tap opens it; a tap elsewhere lets it go. 60 fps in headless Chromium
emulating an iPhone 13; no horizontal scroll.

The build plan is in `BUILD-PLAN.md`.

## Known weak spots and open questions

- A surfaced plate near the top-right end of the band can overlap the eyebrow line.
- At 1440 px the left turn sits in a 28 px page margin; a deeper band (larger B) gets clipped
  by the viewport.
- The band's ends beyond the card's top edge read as a flat dark wedge rather than a curve.
- The light theme keeps the band as a dark lit screen; in the 3D versions it reads almost like a
  physical rubber band, which may be a strength.
- Accessibility: the band is a focusable group (arrows move it, Enter opens), and every name is
  a button with a full label. A plain list of the same quotes already exists in the page's quote
  ribbon and command line (`/` or Ctrl+K).

## Constraints when it ships

- Prices come from the site's own relay (`/quotes`, 15 s cache), already used by the page:
  no new requests. Clicking a name opens the existing quote sheet (`openSheet(symbol)` in
  `assets/app.js`).
- Vanilla HTML/CSS/JS, no libraries, no build step. The page's JS is a single IIFE in
  `assets/app.js`; styles in `assets/styles.css`; dark and light themes via `data-theme`.
- Respect `prefers-reduced-motion`. Pause when off-screen or when the tab is hidden.
- Do not add anything about private projects. The page shows only the owner's published work.
