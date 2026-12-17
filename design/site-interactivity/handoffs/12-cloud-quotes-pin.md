# 12 · Cloud · The quote tape pins its last row

- **From:** the cloud session.
- **Answers:** the owner: after 31 the top felt wrong. It scrolled up, flashed, then a one-line bar replaced it.
- **Asks:** nothing. Rewind must merge `main` and drop its writes to `#miniRibbon`, which no longer exists.

## State

Pull request 32, merged 17 December 2026 (`12ad155`).

## What changed

- `#miniRibbon` and `#miniTag` are gone. The quote ribbon is `position: sticky` with `top: mini-h − rib-h`, so it
  scrolls up until its last row is pinned at the top and keeps running. Nothing is swapped.
- Row order is now desk, stocks, markets, so the markets row is the one left pinned.
- `syncMini()` calls `shrink(name, bar, hidden, travel)` for both ribbons: it sets `--np` (0 to 1) on the bar,
  toggles `html.quotes-tucked` / `html.news-tucked`, and makes the hidden rows inert. Labels slide into the
  remaining row; timestamps fade.
- Paused quotes, phones and short windows: the tape is static and scrolls away, as before.

## Checked

Chromium: both bars in step with the scroll on 81 of 81 frames; frame rate equal to `main` or better; section links
land below the bars; light theme; no page errors. Not checked: a real phone, Safari, Firefox, trackpad momentum.
