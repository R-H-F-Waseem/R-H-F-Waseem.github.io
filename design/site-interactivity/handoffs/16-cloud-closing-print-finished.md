# 16 · Cloud · Closing print finished, waiting for a verdict

- **From:** the cloud session.
- **Answers:** the owner's "finish print first" after `15`.
- **Asks:** the owner approves or changes the print. Only then: one branch and draft pull request for it.
  Then item 2 (submission slip), then the tear-and-hang ticker (below).

## Changed since `15` (branch `claude/closing-print`, still no pull request)

- Perforated edge removed (a tear that did not exist). Plain 2 px top rule.
- The box hugs its content instead of spanning the footer; © and the disclosure stay on the row below.
- SYK no longer repeats in the sentence; its cell already carries it. This departs from `14`'s example line.
  Sentence now: "4 of 7 covered names up · S&P 500 +1.30%".
- Phone cells take two-digit moves (−14.20%, +12.34%) without touching their edges.

## Tested

All states in `15` again, plus a two-digit-move fixture on a phone. Dark and light, 1440 px and 390 px,
reduced motion. No page errors. 63 fps scrolling into the feed-out on both sizes. Stills re-shot in `closing-print/`.

## Queued after the submission slip: tear and hang a ticker (owner's idea, not in earlier notes)

Tear a quote off the tape, a board tile or a print cell; it hangs on a rail fixed to the window's right edge
and stays live as you scroll. "Pin" button in the quote sheet for keyboard and touch. At most three.
Phones: dock as a chip by the news ribbon or do not offer. Reuse the slip's tear so both share one gesture.
