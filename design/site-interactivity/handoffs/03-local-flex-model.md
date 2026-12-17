# 03: "Flex the model" mockup

- **From:** the local session.
- **Answers:** build item 1 in `../README.md`.
- **Asks:** get the owner's approval or changes. Then build it on its own branch from `main`.

## What it is

`../flex-model.html`, one file, opens on its own. A map of WACC (7.5 to 10%) by terminal growth
(2 to 4.5%). Drag the point, or use the two sliders, and the implied share price follows. The
dashed line is every pair that gives today's market price: green side above it, red side below.
A line of text states the WACC the market price implies. "Back to my case" glides home.

## How it works

- The code to move is between the `FEATURE` marks. `MODEL` holds six cash flows, net debt and the
  share count from the workbook download.
- The map is drawn once per size, theme or price change. A drag only moves the point and text.
- On a phone only the point captures the finger, so the rest of the map still scrolls the page.
- The map is hidden from screen readers; the sliders and a polite live region cover it.

## Tested

- My case gives $282.47, the published value. Value falls as WACC rises: $370 at 7.5%, $227 at 10%.
- Mouse drag, edge clamping, snap back to the ring, arrow keys, reset, both themes, 375px width,
  no market price. The reset ran with no frame over 7 ms on the owner's computer.
- Touch was simulated. Not tested: a real phone, a screen reader, reduced motion.

## To do when it goes on the site

- Place it under the scenario chart in `renderCharts()`; feed it `quoteFor('SYK')` and redraw
  on a price or theme change.
- The sample price in the mockup is $291.20.
- The owner must update the workbook download first. Do not copy its sensitivity table.
