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

- Notes branch: `claude/hero-river-design-1797438125`. Both sessions commit these notes and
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
- No model names or IDs in commits, pull requests or files.

## Where things stand

*Read this first. Whoever finishes a working session replaces this section, so it always holds
the current state in under 20 lines. Handoffs hold the detail; keep each under 50 lines.*

- **Updated:** 16 December 2026, local session. Latest handoff: `06`.
- **Direction from the owner:** fun first. Physical, holographic things with the hoop's feel, neat
  to play with. Analysis tools are welcome when they are fun to handle. The site should not be
  overly serious. Keep this creativity going across the site, with little easter eggs. This outranks
  the verdicts in 01 and 02.
- **Now:** hologram charts (25), the level hoop for narrow screens (26) and quicker retries for the day
  lines (27) are merged and live. The live tape mockup is next.
- **Ideas after that:**
  1. Live tape: grab and throw the quote and news rows; they ripple, coast and settle.
  2. Loose tiles: board tiles lift, knock their neighbours and spring home.
  3. Research in hand: pick up a report as a 3D object, turn it over, fan its pages.
  4. Tear-off ticket: a sent message prints a ticket you tear off and flick away.
  5. Theme pull cord: pull it to switch between dark and light.
- **Parked:** Flex the model. The mockup works (`flex-model.html`, handoff `03`), but the owner is
  not sure the site needs it now. Do not build it into the site unless the owner asks.
- **Cut:** equity curve (no data), throwable chips, bell effects, career timeline.
- **Blocked on the owner:** the DCF workbook download must be updated before Flex the model goes live;
  the PayPal position figures must be confirmed before any trade replay.
- **Known problem:** the relay answers 502 for `/spark` (10 of 45) and `/chart` with `r=1d` (6 of 45).
  Not the source list (45 of 45 fine), other ranges (60 of 60 fine) or the code in local workerd. Likely
  Yahoo refusing that one request from Cloudflare; a relay copy with nothing saved then has no fallback.
