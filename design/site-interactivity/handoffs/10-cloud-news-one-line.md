# 10 · Cloud · Headlines shrink to one line

- **From:** the cloud session.
- **Answers:** the owner's request to have the newswire shrink to one line on scroll, as the quote tape does.
- **Asks:** the owner tries pull request 30 and decides on merging. Rewind (08) stays with the local session.

## State

Draft pull request 30, branch `claude/news-one-line-17975186571085`, cut from `main` at `29b6ac0` (after 29). Not merged.

## What it does

- Wide screens only. Once the quote tape has scrolled away, the three-row newswire slides down out of
  sight and a one-line bar, `#newsMini`, slides up in its place. Back at the top, the three rows return.
- `syncMini()` drives both bars from one check. `html.news-tucked` marks the one-line state and sets
  `--news-pad`, the page's bottom padding. `--news-h` is unchanged, so the desk height never jumps.
- `renderNews()` fills the one-line bar with every headline; `setNewsTag()` keeps both tags the same.
- Not tucked while a headline has keyboard focus. Phones and short windows are unchanged.
- `holo.place()` measures whichever bar is showing.

## Checked

Chromium at 1440×900 in both themes, quotes or headlines paused, a 390px phone, a 520px-tall window,
reduced motion. The frame rate matches `main`. No page errors.
Not checked: a real phone, Safari, Firefox, a screen reader, the hologram with the bar collapsed (the
relay is unreachable from the cloud test machine).

## For rewind

`claude/tape-rewind` touches the same three files. This change is in `renderNews`, `syncMini` and the
news markup, so expect a small merge there.

## Update: pull request 31 replaced the approach (merged 17 December)

The owner found 30 jarring: the top tape moves with the finger, the bottom bar snapped on a timer and swapped
its headlines. 31 removes `#newsMini`. The three-row bar now slides down 1:1 with the scroll (`--np`, 0 to 1,
set on `#newsRibbon` in `syncMini()`) until only its first row shows; the label slides into that row and the
timestamp fades. The one-line quotes at the top now fade in instead of dropping in. `holo.place()` is back to
reading the bar's top. Rewind must merge `main` again; the overlap is in `syncMini()` and the ribbon CSS.
