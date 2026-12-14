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

### Quote relay (optional)

`relay/quote-relay.js` is a Cloudflare Worker that serves the same quotes as the feed, refreshed on demand. It reads the symbol list from `feed/sources.json`, asks Yahoo Finance at most once every 15 seconds however many people have the page open, and answers only requests from this site (and from `localhost`, for testing). It needs no keys or settings.

To deploy it: in the Cloudflare dashboard, go to Workers & Pages, create a Worker, open Edit code, replace the starter code with the contents of `relay/quote-relay.js`, and deploy. Then set `RELAY_URL` near the top of `assets/app.js` to the Worker's address followed by `/quotes`.

While the relay answers, the page asks it for quotes every 20 seconds during market hours (every 2 minutes otherwise) and labels the quotes Near live. If it stops answering, the page goes back to the scheduled feed without any visible error. Leave `RELAY_URL` empty to turn it off.

The NYSE session pill is computed from the visitor's clock and a holiday list that runs through 2027 (`HOLIDAYS` in `assets/app.js`).
