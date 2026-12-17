# 04: Hologram charts mockup

- **From:** the local session.
- **Answers:** the owner's direction: fun, physical, like the hoop.
- **Asks:** get the owner's approval or changes. Then build it on its own branch from `main`.

## What it is

`../hologram-charts.html`, one file, opens on its own, with prices saved on 16 December 2026.
Press a thesis board tile and its day line rises off it as a curved wall of light on a ring.

- Drag turns it. A flick spins it; it coasts, throws sparks if fast, then swings back to face you.
- The mouse runs a bead along the line for price and time. On touch, tap the wall or drag the bead.
- Green is above yesterday's close, red below; the dotted line is the close itself.
- Pressing another tile melts the chart into that one. Escape, the cross or a press outside closes it.
- Tiles lean toward the mouse.

## How it works

- Code to move is between the `FEATURE` marks. One 2D canvas, no library.
- It uses the `/spark` data the board already loads, so it makes no new requests.
- The loop runs only while a chart is open. It sits above the tile, or below if there is no room.

## Tested

- Mouse, simulated touch, arrow keys, Shift with an arrow to spin, Escape with focus returned,
  switching tiles, both themes, 1100px and 375px widths.
- A frame takes about 0.8 ms to draw at normal pixel density on the owner's computer.
- Not tested: a real phone, high-density screens, a screen reader, reduced motion (written for,
  not run).

## To do when it goes on the site

- A tile press now opens the hologram, and the quote sheet moves to a button on it: wire that to
  `openSheet()`. Tiles with no day line should still open the sheet directly.
- Separate the day lines from `hoop.trial` first (see 02).
- Refresh the open chart when new prices arrive. Allow for the sticky bars when placing it.
