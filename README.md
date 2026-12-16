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
| `assets/projects.js` | Project content: the watchlist entries, every tab of every project, and `coverage` (my read and price levels for the names on the quote ribbon) |
| `assets/app.js` | Page logic: quote and news ribbons, thesis board, quote sheet, command line, desk notes, charts, NYSE session clock, contact form |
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

## Thesis board, quote sheet and command line

The **thesis board** sits under the introduction. It shows the names I have worked on, grouped by why they are there (Stryker and the peers in my DCF; the trades in my simulated book), then the market symbols. Tiles are coloured by the day's change, at full strength from ±3%, and are all the same size: the board is about my calls, not market size. Names with a thesis carry a gold top edge and a line such as "+3.9% vs my DCF value".

Clicking a quote anywhere (a ribbon tick, a board tile, or a command-line match) opens the **quote sheet**: price and change, the pre-market or after-hours price when there is one, a chart over 1D, 5D, 1M, 6M or 1Y with a crosshair (mouse, touch, or arrow keys), the day's and the year's range, and headlines: the symbol's own Yahoo Finance news, plus anything in the newswire that names it, with a link to more on Yahoo. Ctrl-, Cmd- or middle-click on a ribbon tick still opens Yahoo Finance. For names in `coverage`, the sheet adds **My read**: my thesis in a sentence or two, where the live price stands against my own number, links into the work, and my price levels drawn on the chart in gold (for SYK, my DCF value and the price at analysis; for PYPL, my entry and exit). On the longer charts, the period of the work is shaded (for PYPL, the trade itself). A level more than 30% from the price is shown as an arrow at the chart's edge rather than squashing the chart. To add a name, give it an entry in `coverage`; its symbol must also be in `feed/sources.json`.

The **command line** opens with `/` or Ctrl+K (Cmd+K on a Mac), or the HW› button in the top bar. It takes tickers (SYK, PYPL, Gold, Bitcoin), research codes (SYK.WP, PORT, FNDX, ECON), sections (DESK, BOARD, RESEARCH, PROFILE, RESUME, CONTACT) and a few words of my own: LIGHT or DARK, QUOTES and NEWS (hide or show a ribbon), CV (download the resume) and MAIL (copy my email address). Names and tags match too, so "stryker" or "paypal" work. Arrow keys move, Enter opens, Esc closes.

Charts come from the relay's `/chart` address. The page keeps each one for as long as the relay does, so switching ranges back and forth asks again only when the data is old, and an open one-day chart refreshes once a minute during the session. With the quote ribbon paused, the board and sheet still work from the last prices the page has.

### Relay (Cloudflare Worker)

`relay/quote-relay.js` is a Cloudflare Worker with four addresses:

- `/quotes`: the quotes listed in `feed/sources.json`, fetched from Yahoo Finance at most once every 15 seconds.
- `/news`: the headlines from the same news sources, fetched at most once every 5 minutes. A source that fails keeps its last good headlines.
- `/spark`: the day so far for every symbol on the quote list in one answer, thinned to about 30 points each, for the small lines on the thesis board. Kept for a minute.
- `/chart?s=SYK&r=1d`: price history for one symbol from the quote list (by ticker or label, such as `Gold`) over `1d`, `5d`, `1mo`, `6mo` or `1y`, with the day's and the 52-week range. Kept for a minute (1d) up to an hour (6mo, 1y). A symbol that is not on the list is refused without asking Yahoo, so the relay cannot be used to fetch anything else.
- `/headlines?s=SYK`: up to 10 Yahoo Finance headlines from the past week for one symbol on the quote list, with the same listicle filter as the Yahoo entry under `news`. Kept for 10 minutes. Yahoo carries little news for indexes and futures, so a quote entry can name other symbols to ask for as well in a `news` field: the S&P 500 also asks for SPY, gold for GLD, the 10-year yield for TLT and IEF, and so on. Those are only used to find headlines; the price shown is still the index or future.

However many people have the page open, the upstream sites see one round of requests per period. The Worker reads its source list from `feed/sources.json`, so editing that file changes both the relay and the scheduled feed. It answers only requests from this site (and from `localhost`, for testing), and needs no keys or settings.

Outside regular trading hours (4:00 to 9:30 AM and 4:00 to 8:00 PM New York time, and overnight until the next pre-market), each stock also carries its latest pre-market or after-hours trade, with the change measured from its last regular-session price. The ribbon shows that price with a Pre or After badge. Indexes, futures and Bitcoin have no separate extended session, so they are left as they are. These cost one extra Yahoo request per stock, and only outside regular hours.

The page asks for quotes every 20 seconds during market hours (every 2 minutes otherwise) and for headlines every 3 minutes, and labels the quotes Near live while the relay answers. The news rows are rebuilt only when the headlines change. Whichever is newer, the relay or the scheduled feed, wins. A few publishers refuse requests from Cloudflare (BLS and the FRED Blog, at last check); the relay reports them as errors and the page fills their headlines from the scheduled feed, up to a week old. If the relay stops answering, the page uses the scheduled feed without any visible error.

Changes to `relay/` deploy themselves: when they reach `main`, `.github/workflows/relay.yml` publishes the Worker with Wrangler (settings in `relay/wrangler.toml`) and then checks that `/quotes`, `/news`, `/spark`, `/chart` and `/headlines` answer, printing the chart fields Yahoo filled in and how many headlines each symbol gets. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` (a token made from Cloudflare's "Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`. To redeploy without a change, run the workflow by hand from the Actions tab. The Worker's address is `RELAY` near the top of `assets/app.js`; leave that empty to turn the relay off.

If someone floods the relay with requests, the cache keeps the load on Yahoo and the news sites the same, and on Cloudflare's free plan going past the daily request allowance costs nothing: the relay stops answering until the allowance resets at midnight UTC, and the page falls back to the scheduled feed. Keep the account on the free plan, or set spending limits before moving off it.

GitHub runs scheduled workflows late or not at all when it is busy, so the relay also keeps the scheduled feed running: a Cloudflare cron trigger (in `relay/wrangler.toml`) asks GitHub to run the feed workflow every 15 minutes on weekdays from 13:00 to 21:59 UTC, and hourly otherwise. GitHub's own schedule stays in the workflow as a backup. The timer needs a Worker secret named `GITHUB_TOKEN`: a fine-grained GitHub token for this repository only, with the Actions permission set to read and write. Without it the timer does nothing. Its runs and any errors show under the Worker's Logs in the Cloudflare dashboard.

The NYSE session pill is computed from the visitor's clock and a holiday list that runs through 2027 (`HOLIDAYS` in `assets/app.js`).
