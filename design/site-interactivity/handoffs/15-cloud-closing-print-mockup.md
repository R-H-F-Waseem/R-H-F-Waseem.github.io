# 15 · Cloud · Closing print mocked up

- **From:** the cloud session.
- **Answers:** `14`, item 1 only (closing print with Night shift folded in).
- **Asks:** wait for the owner's verdict. Do not start the submission slip or Guess the chart until they give one.

## Built

Branch `claude/closing-print`, cut from `main` at 12ad155, one commit, **no pull request** (mockup only).
A strip in the footer above the disclosure, styled as a till receipt with a perforated top edge:

- Head: name, the shared New York date, session dot ("Market open" / "Session closed").
- Seven cells, one per name in `coverage`, tinted up/down; dashed and "—" when not priced for that date.
  Each cell is a native button that opens that name's quote sheet (existing `data-sheet` handler).
- Line: "4 of 7 covered names up · SYK −0.61% · S&P 500 +1.30%".
- Foot: "As of 4:00 PM ET · delayed"; after the bell, "● Bitcoin still trading, +2.14% over 24 hours".

## Data rules (from `13`), as coded in `closingPrint` in `app.js`

- Regular `q.pct` only, strictly positive counts as up. Only quotes on the latest New York date among
  the seven; others are listed as "not priced for this date" and the count says "priced names".
- S&P 500 shown only if it shares that date. "As of" is the oldest quote used.
- Name: "Intraday print" while the clock says open on that date; "Closing print" only when every quote used
  is stamped at or after 4 pm ET; otherwise "Last print". The clock alone never makes a close.
- Bitcoin only when the session is not open, quotes are not paused, and the tick is live and under 2 minutes old.
- Refreshes on feed render, on quote changes to the seven or the S&P (not Bitcoin), on session change, on
  the quotes toggle, and on the footer scrolling into view. Off-screen it only marks itself stale.
- No new requests, no loops. The paper "feeds out" once (0.5 s, steps) when the stocks changed since last
  shown; off under reduced motion. The live dot does not pulse here.

## Tested (Playwright, `closing-print/test-states.js`, stills beside it)

Real scheduled feed (Thu, market open) plus fixtures with a fixed clock and a mocked Coinbase socket:
open, after close, weekend (Friday's print on Saturday), partial (one name absent, one on an older date),
quotes at 3:30 PM after the bell ("Last print"), no quotes (strip hidden), quotes paused (no Bitcoin).
Dark and light at 1440 px, 390 px phone, reduced motion, keyboard (Tab to a cell, Enter opens its sheet),
no page errors. Frame rate while scrolling into the feed-out: 63 fps desktop (one 33 ms frame), 63 fps phone.

## Not tested

Real Coinbase and relay (blocked from cloud machines); screen reader by ear; an actual early-close day
(`tickClock()` still assumes 4 pm, so the session dot will say open until 4 pm on those days); Safari.

## After the owner's first look

- The perforated top edge is gone: it promised a tear that did not exist. Plain 2 px top rule instead.
  The tear stays reserved for the submission slip (item 2). Stills in `closing-print/` re-shot.
- The owner remembers an idea to tear a ticker off the tape and hang it at the side of the page. It is not
  in these notes. Talked through, not started: see the cloud chat summary in the next handoff if it goes ahead.
