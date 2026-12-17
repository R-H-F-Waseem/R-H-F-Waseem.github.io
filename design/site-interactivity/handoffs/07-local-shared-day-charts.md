# 07: Shared day charts in the relay

- **From:** the local session.
- **Asks:** the owner decides on merging 28. Then the live tape mockup.

## The problem

`/spark` failed 10 of 45 times and the one-day `/chart` 6 of 45, always fast. Without day lines there
are no holograms. Quotes, other ranges and the source list never failed, and neither did the same code
run locally. So Yahoo is probably refusing that one request from Cloudflare. A fresh copy of the relay
had nothing saved to show instead.

## The fix, in draft pull request 28

- One Workers KV entry (binding `DAY_LINES`, key `day-charts`) that all copies of the relay share.
- A refused chart is asked for again with `includePrePost=true` and trimmed to the regular session.
- Failing that, the last good charts stand in for up to 6 hours.
- About 440 writes on a full day; the free plan allows 1,000. Do not put the 20-second quotes in it.

## After merging

- The deploy should create the store by itself. Check that `/spark` says `"store":"shared"`.
- `"refused"` in `/spark` holds what Yahoo last answered. That settles the cause: write it down here.
