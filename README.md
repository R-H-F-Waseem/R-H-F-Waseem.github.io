# R-H-F-Waseem.github.io

Harris Waseem's portfolio, laid out like a brokerage workstation: a three-row quote ribbon, a watchlist of projects with desk notes, a detail pane with charts and tables, and a three-row news ribbon.

Website created with Claude.

## Layout

```
index.html            the page
assets/               styles and scripts
assets/fonts/         the IBM Plex fonts, served from this site
relay/                the Cloudflare Worker for near-live quotes and headlines
downloads/            the documents the page links to (resume, models, reports, deck, notebooks)
feed/                 the live feed builder and its list of sources
.github/workflows/    the feed builder's schedule and the relay's deploy
```

| File | What it holds |
|---|---|
| `index.html` | Page structure, profile, resume and contact sections |
| `assets/styles.css` | Design tokens (dark and light themes) and all styling |
| `assets/projects.js` | Project content: the watchlist entries and every tab of every project |
| `assets/app.js` | Page logic: quote and news ribbons, desk notes, charts, NYSE session clock, contact form |
| `assets/fonts/` | IBM Plex Sans (variable, Latin and extended Latin), Mono 400/500/600 and Sans Condensed 600/700, under the SIL Open Font License (`OFL.txt`). Mono and Condensed are cut down to basic Latin and the symbols the site uses |
| `downloads/` | Every downloadable file. Nothing else in the repository is meant to be downloaded |
| `feed/sources.json` | The quote symbols and news sources for the live feed |
| `feed/build_feed.py` | Builds `feed.json` from those sources |

The fonts load from this site rather than Google Fonts, so the page asks no third party for anything before it can draw text, and visitors' browsers don't contact Google. If Mono or Condensed text ever needs a character outside its cut-down set, that one character falls back to a system font; to add characters, re-cut the files from the full IBM Plex fonts with `pyftsubset` (fontTools) using the `unicode-range` in `assets/styles.css`.

To add a project, put its file in `downloads/`, then add one entry to `projects` (with `file: 'downloads/<name>'`) and one to `previewContent` in `assets/projects.js`.

## Live quotes and news

The quote ribbon and the news ribbon read one file, `feed.json`, from the `feed-data` branch. A GitHub Actions workflow (`.github/workflows/feed.yml`) rebuilds it every 15 minutes around US market hours and hourly otherwise, by running `feed/build_feed.py`.

| To change | Edit |
|---|---|
| Which headlines appear | `news` in `feed/sources.json`: a name, an RSS or Atom URL, a `max` per source, and an optional `skip` pattern for titles to drop |
| Which quotes appear | `quotes` in `feed/sources.json` (Yahoo Finance symbols) |
| How often it refreshes | the `cron` lines in the workflow |

Saving `feed/sources.json` reruns the workflow straight away. A source that fails keeps its last good items, and `status` inside `feed.json` shows which sources answered on the last run.

Quotes are delayed, except Bitcoin, which streams live from Coinbase's public batched ticker in the visitor's browser: one update every 5 seconds, no account or key, and the change shown is over 24 hours. If Coinbase refuses the batched channel, the page falls back to its per-trade ticker. During market hours, a feed older than 30 minutes is labelled Stale instead of Delayed. Headlines show the publisher's name and link to the original article; no article text is copied. If the feed cannot be loaded, the page falls back to the desk figures and desk notes.

Each ribbon has a button at its right end that hides and pauses it. A paused quote ribbon stops asking the relay for quotes, closes the Bitcoin stream and turns off the one-line bar; a paused news ribbon stops asking for headlines. The choice is kept in the visitor's browser (`ribbons` in local storage) and applied before the page first paints. However often the ribbons are toggled or the tab is switched, the page asks the relay for quotes at most once every 15 seconds and for headlines at most once a minute. The three-row quote ribbon also stops animating while it is scrolled out of sight, and the one-line bar until it slides in.

What the ribbons cost a visitor: the quote, news and feed downloads come to about 275 KB an hour, and the Bitcoin stream to a few hundred kilobytes an hour. The scrolling animation is the expensive part. In a test browser without a graphics card (the worst case) both ribbons together used about half of one CPU core, one ribbon about a tenth, and none about 1%. With a graphics card, most of that work moves off the processor.

Each ribbon has three rows. The quote rows hold markets, stocks, and figures from the reports; the news rows share the headlines between them. Every row scrolls at its own speed from a random starting point, so the rows never line up. A row with too little to fill the screen repeats its items in a shuffled order until the next feed arrives. With reduced motion turned on, the rows stop and scroll by hand.

### Relay (Cloudflare Worker)

`relay/quote-relay.js` is a Cloudflare Worker with two addresses:

- `/quotes`: the quotes listed in `feed/sources.json`, fetched from Yahoo Finance at most once every 15 seconds.
- `/news`: the headlines from the same news sources, fetched at most once every 5 minutes. A source that fails keeps its last good headlines.

However many people have the page open, the upstream sites see one round of requests per period. The Worker reads its source list from `feed/sources.json`, so editing that file changes both the relay and the scheduled feed. It answers only requests from this site (and from `localhost`, for testing), and needs no keys or settings.

Outside regular trading hours (4:00 to 9:30 AM and 4:00 to 8:00 PM New York time, and overnight until the next pre-market), each stock also carries its latest pre-market or after-hours trade, with the change measured from its last regular-session price. The ribbon shows that price with a Pre or After badge. Indexes, futures and Bitcoin have no separate extended session, so they are left as they are. These cost one extra Yahoo request per stock, and only outside regular hours.

The page asks for quotes every 20 seconds during market hours (every 2 minutes otherwise) and for headlines every 3 minutes, and labels the quotes Near live while the relay answers. The news rows are rebuilt only when the headlines change. Whichever is newer, the relay or the scheduled feed, wins. A few publishers refuse requests from Cloudflare (BLS and the FRED Blog, at last check); the relay reports them as errors and the page fills their headlines from the scheduled feed, up to a week old. If the relay stops answering, the page uses the scheduled feed without any visible error.

Changes to `relay/` deploy themselves: when they reach `main`, `.github/workflows/relay.yml` publishes the Worker with Wrangler (settings in `relay/wrangler.toml`) and then checks that `/quotes` and `/news` answer. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` (a token made from Cloudflare's "Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`. To redeploy without a change, run the workflow by hand from the Actions tab. The Worker's address is `RELAY` near the top of `assets/app.js`; leave that empty to turn the relay off.

If someone floods the relay with requests, the cache keeps the load on Yahoo and the news sites the same, and on Cloudflare's free plan going past the daily request allowance costs nothing: the relay stops answering until the allowance resets at midnight UTC, and the page falls back to the scheduled feed. Keep the account on the free plan, or set spending limits before moving off it.

GitHub runs scheduled workflows late or not at all when it is busy, so the relay also keeps the scheduled feed running: a Cloudflare cron trigger (in `relay/wrangler.toml`) asks GitHub to run the feed workflow every 15 minutes on weekdays from 13:00 to 21:59 UTC, and hourly otherwise. GitHub's own schedule stays in the workflow as a backup. The timer needs a Worker secret named `GITHUB_TOKEN`: a fine-grained GitHub token for this repository only, with the Actions permission set to read and write. Without it the timer does nothing. Its runs and any errors show under the Worker's Logs in the Cloudflare dashboard.

The NYSE session pill is computed from the visitor's clock and a holiday list that runs through 2027 (`HOLIDAYS` in `assets/app.js`).
