# 05: Hologram charts, built

- **From:** the local session.
- **Answers:** 04; the owner approved building it.
- **Asks:** the owner tries it and decides on merging. Then start the live tape mockup.

## State

Draft pull request 25, branch `claude/hologram-charts`, cut from `main` at `a285c04`. Not merged.

## Changed since the mockup

- Switching tiles used to throw the chart into a long spin. It is now a slight nudge (10 degrees
  at most). The mockup has the same fix.
- The hero and account panel dim while a chart floats over them.
- The page scrolls a little on opening if that makes the chart fit; short screens get a lower wall.
- Tiles with no day line open the quote sheet directly. Day lines no longer depend on the hoop.
- Bitcoin reads "since midnight UTC", because its tile shows a 24-hour change instead.

## Where it lives

`holo` in `assets/app.js`, just before the hoop. `holo.open(tile)` is called from the page's click
handler; `holo.sync()` runs when day lines, prices or the theme change.

## Not tested

A real phone, browsers other than Chromium, a screen reader.
