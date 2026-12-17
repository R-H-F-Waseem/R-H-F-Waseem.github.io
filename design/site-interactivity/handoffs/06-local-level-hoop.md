# 06: The hoop on narrow screens

- **From:** the local session.
- **Asks:** the owner decides on merging 25 and 26. Then the live tape mockup.

## State

Draft pull request 26, branch `claude/hoop-level`, cut from `main` at `a285c04`. Not merged.

## What the owner asked for, in order

1. Below the wide layout, level across the top instead of hanging at a slant.
2. Not seen straight on: you should look up at it. So the near side arches and the far side shows below.
3. No sharp turn at the ends. The ring was 350px long and 44px deep each way; on a phone it is now a circle.
4. Not sparse on a phone. Three rows, smaller names, 59 on the ring.

The wide layout (card 900px or wider) keeps its 35 degree slant.

Also in 26: the phone top bar took three rows in a two-row bar, so the tab underline crossed the
Newswire label. It now fits; check it again if anything is added to that bar.

## Where it lives

`shape()` in the hoop section of `assets/app.js`: `D` is the depth, `k` the lean (negative means seen
from below), `under` how far below the ring the viewer's eye is. `G.near` is how much larger the near
side looks; drags are divided by it so names stay under the finger.

## Not tested

A real phone, browsers other than Chromium.
