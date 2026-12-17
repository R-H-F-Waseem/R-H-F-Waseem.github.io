- **From** — Local review
- **Answers** — How can Profile through the footer feel alive without slowing a skim?
- **Asks** — Mock up the first two picks together at phone width in both themes for owner review.

## Six ideas from main at 12ad155

1. **Profile · Guess the chart** (medium). A small unlabeled day trace under About asks “SYK or ABT?” Pick either to reveal both names, date and moves, then swap traces.
   Use `sparks[sym].points` and `.base` from `drawSparks()`. Give the same high, low and last clues in text. Skip mismatched dates or absent caches. Freeze the round to avoid shifting clues.
2. **Coverage · Lift the label** (small). Press “Show the evidence” to uncover a specific destination beside each badge, like “Notebook Index” or “Acquisition Strategy”. Activate the badge to land there.
   Map rows to `previewContent[id].tabs` and existing `data-tab` handling. Put labels under the skill on phones because CSS hides cell two. Long titles could squeeze the table.
3. **Resume · Show me Python** (small). A single control beside Technical skills opens a short sample of the notebook code with a link to the full project. Leave every chip and bullet selectable.
   Use `previewContent.econometrics.panes[2]` and `openProject()`. Extract one plain snippet at source to avoid injecting a whole pane or forcing horizontal scroll.
4. **Contact · Ask about this** (small). After a visitor explores a report, offer “Ask about [short title]”. One press adds an editable topic above their draft. Undo removes just that insertion.
   Read `byId[state.id].short` and `state.tab` after explicit selection. Initial SYK is a default. Preserve edits and never submit on selection.
5. **Footer · Night shift** (small). When equities are closed, a tiny “Still trading” button reveals Bitcoin’s 24-hour move and the time of the last trade. Press again to tuck it away.
   Use `quoteFor('Bitcoin')`, `q.live`, `q.time`, `q.pct` and `tickClock()` state. Show only fresh Coinbase data. Sample on reveal so rapid ticks never shake the footer.
6. **Profile · Beat the wire** (small). Beside the FINDEX paragraph, try “Find a Stryker headline”. Reveal one dated publisher link or “Quiet wire” with a link to the FINDEX pitch.
   Use `newsFor('SYK')`, `safeUrl()` and `byId['findex-deck']`. Label it a keyword match from this site's feed. Wrap long headlines and keep the result still while reading.

## Other review, ranked

1. **Closing print — keep, small.** Above the disclosure, show “Dec 16 · 4 of 7 covered stocks up · SYK −0.6% · S&P 500 +1.3%” as an example. Keep the dated wrap overnight.
   Count strictly positive regular `q.pct` across the seven `Object.keys(coverage)`, using only finite quotes sharing an ET date from `q.time`. Flag partial coverage, omit missing figures and date-match `quoteFor('S&P 500')`. Never count the whole mixed board.
   Use “As of” with the oldest included time while delayed. A 4 pm clock cannot certify a closing price. Refresh on visible quote changes and re-entry, ignoring Bitcoin ticks.
2. **Order ticket — simplify, small.** Print “Message submitted · 10:40:18 ET” once in `#formStatus` after Formspree passes `res.ok`. Format the acknowledgement time with `nyFmt`. Keep the existing error path.
   Give the slip a perforated edge and an optional Dismiss button. Drop flick physics and “FILLED”. The response confirms submission only. Replace “Goes straight to my inbox” with “Send via Formspree”.
3. **Live Coverage — narrow, medium.** Keep all six project buttons. PORT, ECON and FNDX are project codes, SYK.WP is a paper and SYK repeats. Drop flashes and off-screen tile lighting. The last cell is nowrap.
   Try one optional SYK comparison below the table. Split the gap math out of `tileState()` and `gaugeHTML()`. Pair regular `q.price` with `coverage.SYK.anchor.price` and a date. Today `tileState().px` is regular while its gap uses `shownPrice(q)`, which prefers extended hours.
4. **Heading progress — cut.** Repeating a near-static bar looks like reading progress. Keep timing in the hero. Extract session calculation from `tickClock()` before reuse. It assumes 16:00 even on early closes and full-day holidays stop in 2027.

## Overall order

1. **Closing print** gives every visitor a changing last line and leaves Sunday readers with a dated result.
2. **Night shift** turns that same footer into a weekend discovery with a single tap.
3. **Guess the chart** rewards curiosity about the actual peer set without adding a second physics toy.
4. **Submission slip** makes the one moment visitors need confirmation a little more memorable.

## Before a mockup

- Reconcile “five peers” in Coverage and DCF stats with four named peers in `coverage`. Verify “Three scenarios” against four rows in `sykData().scenarios`. Its `vs` figures use the historical $285.47.
- Use native buttons for mouse, touch and keyboard. Keep resume HTML intact with scripts off. Respect `on.quotes` and `on.news` because `setRibbon()` stops updates.
- Gate work with IntersectionObserver and page visibility. No new requests or animation loops. Skip slip motion and override `openProject()`’s forced smooth scroll under reduced motion.
- Design review only. No site edits or runtime tests. Check 60 fps on an ordinary laptop, keyboard focus, phone wrapping and stale or missing feeds in the mockup.
