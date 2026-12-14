# R-H-F-Waseem.github.io

Harris Waseem's portfolio, laid out like a brokerage workstation: a three-row quote ribbon, a watchlist of projects with desk notes, a detail pane with charts and tables, and a three-row news ribbon.

Website created with Claude.

## Layout

```
index.html            the page
assets/               styles and scripts
downloads/            the documents the page links to (resume, models, reports, deck, notebooks)
feed/                 the live feed builder and its list of sources
.github/workflows/    the schedule that runs the feed builder
```

| File | What it holds |
|---|---|
| `index.html` | Page structure, profile, resume and contact sections |
| `assets/styles.css` | Design tokens (dark and light themes) and all styling |
| `assets/projects.js` | Project content: the watchlist entries and every tab of every project |
| `assets/app.js` | Page logic: quote and news ribbons, desk notes, charts, NYSE session clock, contact form |
| `downloads/` | Every downloadable file. Nothing else in the repository is meant to be downloaded |
| `feed/sources.json` | The quote symbols and news sources for the live feed |
| `feed/build_feed.py` | Builds `feed.json` from those sources |

To add a project, put its file in `downloads/`, then add one entry to `projects` (with `file: 'downloads/<name>'`) and one to `previewContent` in `assets/projects.js`.

## Live quotes and news

The quote ribbon and the news ribbon read one file, `feed.json`, from the `feed-data` branch. A GitHub Actions workflow (`.github/workflows/feed.yml`) rebuilds it every 15 minutes around US market hours and hourly otherwise, by running `feed/build_feed.py`.

| To change | Edit |
|---|---|
| Which headlines appear | `news` in `feed/sources.json`: a name, an RSS or Atom URL, a `max` per source, and an optional `skip` pattern for titles to drop |
| Which quotes appear | `quotes` in `feed/sources.json` (Yahoo Finance symbols) |
| How often it refreshes | the `cron` lines in the workflow |

Saving `feed/sources.json` reruns the workflow straight away. A source that fails keeps its last good items, and `status` inside `feed.json` shows which sources answered on the last run.

Quotes are delayed, except Bitcoin, which streams live from Coinbase's public ticker in the visitor's browser (no account or key; the change shown is over 24 hours). During market hours, a feed older than 30 minutes is labelled Stale instead of Delayed. Headlines show the publisher's name and link to the original article; no article text is copied. If the feed cannot be loaded, the page falls back to the desk figures and desk notes.

Each ribbon has three rows. The quote rows hold markets, stocks, and figures from the reports; the news rows share the headlines between them. Every row scrolls at its own speed from a random starting point, so the rows never line up. A row with too little to fill the screen repeats its items in a shuffled order until the next feed arrives. With reduced motion turned on, the rows stop and scroll by hand.

### Relay (Cloudflare Worker)

`relay/quote-relay.js` is a Cloudflare Worker with two addresses:

- `/quotes`: the quotes listed in `feed/sources.json`, fetched from Yahoo Finance at most once every 15 seconds.
- `/news`: the headlines from the same news sources, fetched at most once every 5 minutes. A source that fails keeps its last good headlines.

However many people have the page open, the upstream sites see one round of requests per period. The Worker reads its source list from `feed/sources.json`, so editing that file changes both the relay and the scheduled feed. It answers only requests from this site (and from `localhost`, for testing), and needs no keys or settings.

The page asks for quotes every 20 seconds during market hours (every 2 minutes otherwise) and for headlines every 3 minutes, and labels the quotes Near live while the relay answers. The news rows are rebuilt only when the headlines change. Whichever is newer, the relay or the scheduled feed, wins. A few publishers refuse requests from Cloudflare (BLS and the FRED Blog, at last check); the relay reports them as errors and the page fills their headlines from the scheduled feed, up to a week old. If the relay stops answering, the page uses the scheduled feed without any visible error.

Changes to `relay/` deploy themselves: when they reach `main`, `.github/workflows/relay.yml` publishes the Worker with Wrangler (settings in `relay/wrangler.toml`) and then checks that `/quotes` and `/news` answer. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` (a token made from Cloudflare's "Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`. To redeploy without a change, run the workflow by hand from the Actions tab. The Worker's address is `RELAY` near the top of `assets/app.js`; leave that empty to turn the relay off.

GitHub runs scheduled workflows late or not at all when it is busy, so the relay also keeps the scheduled feed running: a Cloudflare cron trigger (in `relay/wrangler.toml`) asks GitHub to run the feed workflow every 15 minutes on weekdays from 13:00 to 21:59 UTC, and hourly otherwise. GitHub's own schedule stays in the workflow as a backup. The timer needs a Worker secret named `GITHUB_TOKEN`: a fine-grained GitHub token for this repository only, with the Actions permission set to read and write. Without it the timer does nothing. Its runs and any errors show under the Worker's Logs in the Cloudflare dashboard.

The NYSE session pill is computed from the visitor's clock and a holiday list that runs through 2027 (`HOLIDAYS` in `assets/app.js`).
