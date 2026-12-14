# R-H-F-Waseem.github.io

Harris Waseem's portfolio, laid out like a brokerage workstation: a tape, a watchlist of projects, a detail pane with charts and tables, and a research wire.

Website created with Claude.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page structure, profile, resume and contact sections |
| `assets/styles.css` | Design tokens (dark and light themes) and all styling |
| `assets/projects.js` | Project content: the watchlist entries and every tab of every project |
| `assets/app.js` | Page logic: tape, news crawl, wire, charts, NYSE session clock, contact form |
| `feeds.json` | The quote symbols and news sources for the live feed |
| `scripts/build_feed.py` | Builds `feed.json` from those sources |

To add a project, add one entry to `projects` and one to `previewContent` in `assets/projects.js`.

## Live quotes and news

The quote tape, the news crawl and the Newswire tab read one file, `feed.json`, from the `feed-data` branch. A GitHub Actions workflow (`.github/workflows/feed.yml`) rebuilds it every 15 minutes around US market hours and hourly otherwise, by running `scripts/build_feed.py`.

| To change | Edit |
|---|---|
| Which headlines appear | `news` in `feeds.json`: a name, an RSS or Atom URL, a `max` per source, and an optional `skip` pattern for titles to drop |
| Which quotes appear | `quotes` in `feeds.json` (Yahoo Finance symbols) |
| How often it refreshes | the `cron` lines in the workflow |

Saving `feeds.json` reruns the workflow straight away. A source that fails keeps its last good items, and `status` inside `feed.json` shows which sources answered on the last run.

Quotes are delayed. Headlines show the publisher's name and link to the original article; no article text is copied. If the feed cannot be loaded, the page falls back to the desk figures and desk notes.

The NYSE session pill is computed from the visitor's clock and a holiday list that runs through 2027 (`HOLIDAYS` in `assets/app.js`).
