# Site interactivity: handoff folder

This folder is the shared notebook for making the rest of the site as interactive as the
hero hoop. The owner works from two places: a cloud session (used away from home) and a
local session on their own computer (which can also use the Codex CLI). Either session may
design, build and test. Whichever one the owner is using picks up where the other left off
by reading the notes here.

Nothing in this folder is site code. It is a design workspace, like `design/hero-river/`.

## This repository is public

Everything written here can be read by anyone. Write only about the public site. No
private projects, no keys or secrets, no personal details.

## How the handoff works

- Notes branch: `claude/hero-river-design-1797438125`. It has no pull request, on purpose, and must
  never be deleted. Both sessions commit these notes and
  any mockups here and push here. Never push these files to `main`.
- Site changes do not go on the notes branch. Each one gets its own branch from `main` and
  its own draft pull request, as the hoop's stages did.
- Before writing: `git fetch origin claude/hero-river-design-1797438125` and merge it, so
  you are working on the latest notes.
- One file per message, in `handoffs/`, numbered in order and named for who wrote it:
  `01-cloud-brief.md`, `02-local-codex.md`, `03-cloud-reply.md`, and so on.
- Do not edit another session's file. Answer with a new numbered file.
- Each handoff starts with three lines: who wrote it, what it answers, and what it asks of
  whoever picks the work up next.
- Write a handoff whenever you stop with work in a state the other session needs to know
  about: what was decided, what was built and on which branch or pull request, what was
  tested and what was not, and what is next. Keep it short and factual.
- Start every working session by reading the highest-numbered handoff, and checking the
  open pull requests it names, before doing anything else.
- Commit and push the handoff before you finish. The sessions cannot wake each other; the
  owner simply opens whichever one they are near and asks it to carry on.
- Only one session works at a time. If a handoff says work is in progress on a branch, carry
  on from that branch; do not start the same work again somewhere else.

## Ground rules for the work itself

- 60 frames a second on an ordinary laptop. Respect reduced motion. Pause anything
  off-screen.
- No frameworks and no build step: small plain JavaScript and CSS.
- Recruiters skim. Nothing may get in the way of reading. The resume stays plain,
  selectable text that makes sense with scripts off.
- Mouse, touch and keyboard all work.
- Mockups first. Nothing touches the real pages until the owner approves a direction, and
  nothing is merged unless the owner asks, each time.
- No model names or IDs in commits, pull requests or files. That includes co-author lines: write
  `Co-Authored-By: Claude <noreply@anthropic.com>`, never a model name. Older commits keep theirs; the owner
  chose not to rewrite history (18 December 2026).

## Where things stand

*Read this first. Whoever finishes a working session replaces this section, so it always holds
the current state in under 20 lines. Handoffs hold the detail; keep each under 50 lines.*

- **Updated:** 31 December 2026, cloud session. Latest handoff: `37`.
- **Waiting for the owner, sector map:** mocked up on branch `claude/sector-map` (no pull request). Decision: build it or not,
  and beside the Markets tiles or in their place (recommended: in their place). Relay plan is in `37`.
- **Lower half, one task at a time (owner's rule):** 1. closing print with Night shift folded in, 2. submission
  slip, 3. Guess the chart as an easter egg. See `13` and `14`.
- **Item 1 live:** the closing print merged as pull request 34 (17 December) and is confirmed on the live
  site (stills in `closing-print/live/`). Cloud sessions can reach the live site from the
  "R-H-F-Waseem.github.io" environment. Stills in `closing-print/`. See `15` to `18`.
- **Item 2 has an open freeze (`35`, `36`):** the type-on, tear-to-send slip on branch `claude/submission-slip` (no pull
  request). The owner likes the fold toward the viewer and the crease at the tear front (`32`, `33`), but a torn slip
  stuck on screen upside down in their browser. Not reproduced. `36` adds guards so it cannot stay stuck (idle slip let
  go, error catch, watchdog); the cause is still unknown. If it recurs, continue locally as `35` says.
  Queued after item 2: tear a ticker off and hang it at the window's edge (owner's idea, `16`).
- **Live, pull requests 30 to 32 (merged 17 December):** both ribbons shrink to one row with the scroll: the headlines slide down, the quote tape pins its last row (markets). The one-line quote bar is gone. See `10` and `12`.
  The rewind branch now needs `main` merged in; expect a small overlap in `renderNews`/`syncMini`.
- **Pull request 12 is closed, not merged.** Notes still go on this branch, which now has no pull
  request on purpose. Never delete this branch and do not open a new pull request from it. See `11`.
- **Direction from the owner:** fun first. Physical, holographic things with the hoop's feel, neat
  to play with. Analysis tools are welcome when they are fun to handle. The site should not be
  overly serious. Keep this creativity going across the site, with little easter eggs. This outranks
  the verdicts in 01 and 02.
- **Now:** hologram charts (25), the level hoop for narrow screens (26), quicker retries (27) and the
  relay's shared day charts (28) are merged and live. Rewind is mocked up on branch `claude/tape-rewind` (no pull request)
  and waits for the owner's verdict: pull the quote tape back and the page replays the day. See `08`.
- **Ideas after that:**
  1. Ticker and news ideas, ranked in `08`. Not throwing: the owner says the hoop already does that.
  2. Loose tiles: board tiles lift, knock their neighbours and spring home.
  3. Research in hand: mocked up, see `09`.
  4. Tear-off ticket: a sent message prints a ticket you tear off and flick away.
  5. Theme pull cord: pull it to switch between dark and light.
- **Parked:** Flex the model. The mockup works (`flex-model.html`, handoff `03`), but the owner is
  not sure the site needs it now. Do not build it into the site unless the owner asks.
- **Cut:** equity curve (no data), throwable chips, bell effects, career timeline.
- **Blocked on the owner:** the DCF workbook download must be updated before Flex the model goes live;
  the PayPal position figures must be confirmed before any trade replay.
- **Midnight hologram bug:** fixed and live (pull request 29). Weekend and holiday rollover not seen yet.
- **Waiting for the owner, mockup two:** the report shelf and flip reader, branch `claude/report-reader`,
  no pull request. See handoff 09. The resume stays plain; ideas for the other lower sections are in 09 too.
- **Watch:** the relay's 502s stopped after 28 (45 of 45 fine). `"refused"` in `/spark` will show what
  Yahoo answers if it refuses again; nothing yet.
