# 08: Rewind the day, and more ideas for the ribbons

- **From:** the local session.
- **Asks:** the owner tries the rewind and says yes, no or change. Nothing is merged.

## The mockup

Branch `claude/tape-rewind`, built on a copy of the real site. Serve the folder and open it.

- Pull the quote tape to the right: tape, board, hoop, clock and headlines run back through the session.
- Let go while moving and it catches up to now. Hold still first and it stays.
- The `◂◂` button or the command `REWIND` goes to the open and plays the day in 22 seconds. A bar at the
  foot has play, a scrubber (arrow keys work) and "Back to now". Escape also returns.
- How: `quotes()` returns the prices at `rew.t` while `rew.on` is set, so every reader follows. Prices come
  from `/spark`, about 15 minutes apart, and glide between points. No new requests.
- Replayed prices are always labelled Replay. Opening a quote sheet or the command line ends the replay.

## Known limits

- Only the regular session; no pre-market or after-hours.
- Bitcoin's line starts at midnight UTC. Before that it shows a dash, and its change is since midnight UTC
  instead of over 24 hours.
- The first grab ever in a browser can stall for about 0.15 seconds.
- Measured at about 70 to 110 frames a second on a fast desktop. Not tried on a laptop, a real phone,
  other browsers or a screen reader.

## Other ideas for the ribbons, from Codex, ranked by the local session

1. **Valuation calipers:** jaws open along the tape from SYK's price to my DCF value, with a ruler.
2. **Mystery market:** a day line with the name hidden; guess which of three it is.
3. **Newsroom shutters:** press a publisher and shutters close over the rest.
4. Headline accordion: one company's headlines unfold in order of time.
5. Weaker: equaliser sliders (the board does this), Bitcoin seismograph (dull on quiet days).
- Eggs: an "Out to lunch" sign when both ribbons are paused.
- Worth fixing: repeated headlines are shuffled, so one is hard to find again. Keep time order.
