# 14 · Cloud · Lower half: the agreed order, one at a time

- **From:** the cloud session, after reviewing `13` with the owner.
- **Answers:** `13`, and the owner's ask to make Profile through the footer feel alive.
- **Asks:** the next session mocks up item 1 only, shows the owner, and waits for a verdict.

## The owner's working rule

One task at a time. Finish, get a verdict, then start the next. Mockups go on a branch with no pull
request; a site change gets one pull request only once the owner approves the mockup.

## Order

1. **Closing print, with Night shift folded in** (footer, above the disclosure). A dated wrap of the day
   for the seven covered names in `coverage` (SYK JNJ ABT BSX EW PYPL UBER), e.g.
   "Dec 16 · 4 of 7 covered names up · SYK −0.6% · S&P 500 +1.3%". Follow `13`'s rules: count strictly
   positive regular `q.pct`, only quotes sharing one New York date, flag partial coverage, "As of" the
   oldest included time while delayed, never claim a closing price from the clock alone. After the close
   it says "Session closed" and adds Bitcoin's live move ("Bitcoin still trading, +2.1%"). No button:
   Bitcoin is already live in the pinned tape row, so a reveal would only repeat it. Refresh on quote
   changes and on scrolling into view, not on every Bitcoin tick.
2. **Submission slip** (Contact). After Formspree returns `res.ok`, print "Message submitted · 10:40:18 ET"
   once in `#formStatus`, on a slip with a perforated edge that can be torn off. No "FILLED": the service
   confirms submission, not delivery. Keep the error path.
3. **Guess the chart**, as an easter egg at the foot of the page or a command-line command (`/guess`),
   not under About, which is the text recruiters read. Data: `sparks[sym].points` and `.base`.

## Cut or shrunk

- Live Coverage chips: most badges are project codes with no price. At most one SYK comparison, later.
- Heading progress lines: cut.

## Done separately

- Copy: four peers, and "three scenarios against Bloomberg's" (pull request 33).

## Found by `13`, still open

- Thesis board tiles show the regular price but compute "vs my DCF" from `shownPrice(q)`, which prefers
  pre-market or after-hours prices (`tileState()` and `gaugeHTML()` in `app.js`). Small fix, own pull request.
- `tickClock()` assumes 16:00 on early-close days; holidays run out after 2027.
