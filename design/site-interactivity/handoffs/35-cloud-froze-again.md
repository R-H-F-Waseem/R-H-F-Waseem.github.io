# 35 · Cloud · It froze again; the owner questions doing this from the cloud

- **From:** the cloud session that wrote `29` to `34`.
- **Answers:** the owner, after trying `34`: "It froze again. I dunno, the idea is cool, but maybe we're stretching
  ourselves thin trying to do this on cloud?"
- **Asks:** whoever picks this up, ideally the local session on the owner's computer: reproduce the freeze in a real
  browser before changing anything else.

## State

- Code: branch `claude/submission-slip`, commit 9f8e702, no pull request. Nothing changed since `34`.
- The freeze is **not reproduced and not fixed**. `34` guessed at a missed button release and added three ways to let
  go; the owner still gets a freeze. What "froze" means is not yet known: the slip stuck on screen while the page
  still works, or the whole page hanging.
- What the owner likes and should be kept: the fold toward the viewer when dragged across, the crease starting at
  the tear front, the pull-then-give (`32`, `33`).

## Why the cloud is the wrong place for the rest of this

- Tests here run a headless browser with software rendering and scripted pointer moves. They cannot feel anything,
  cannot release a button outside the try-it page's frame, and have never shown the freeze.
- Every fix since `29` passed its tests and then failed in the owner's hand. Six rounds went that way.
- A session on the owner's computer can open the page in the real browser, watch the console when it freezes, and
  try a change in seconds.

## First steps for a local session

1. Serve the slip branch, open the contact section, fill the slip, and repeat the owner's steps: drag across, pull
   down off the bottom edge, let go inside and outside the window. Keep the console open.
2. When it freezes, note: is the page still scrolling and clickable; is the drawn sheet still on screen (a fixed
   `canvas.paper-gl` over the page); any console error; does moving or clicking the mouse wake it.
3. Likely places: the animation loop in the slip code (`run`/`tick`) stopping while the drawn sheet is shown; the
   hand-over when the last hole goes (`cone.grip`, `paper.freeze`); the free slip never leaving the screen.
