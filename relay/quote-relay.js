// Quote and news relay for the Research Desk site — a Cloudflare Worker.
//
// GET /quotes  Yahoo Finance quotes for the symbols under "quotes" in feed/sources.json, in the
//              same shape as feed.json's quotes. Kept for 15 seconds. Outside regular trading
//              hours, stocks also carry "ext": their pre-market or after-hours price.
// GET /news    Headlines from the feeds under "news" in feed/sources.json, in the same shape as
//              feed.json's news. Kept for 5 minutes.
// GET /chart?s=SYK&r=1d
//              Price history for one symbol from that list (by ticker or label) over 1d, 5d,
//              1mo, 6mo or 1y, with the day's and the year's range. Kept for 2 minutes (1d, see
//              "Day charts" below) to 1 hour (6mo, 1y). Symbols not on the list are refused
//              without asking Yahoo.
// GET /spark   The day so far for every symbol on that list, thinned to about 30 points each, for the
//              small lines on the site's thesis board. One request draws them all. Cut from the day
//              charts. "store" says whether the shared copy is in use, and "refused" describes the
//              last time Yahoo turned a day chart down.
// GET /headlines?s=SYK
//              Yahoo Finance headlines for one symbol from that list, newest first. An entry's
//              "news" field can name other symbols to ask for as well (an index's ETF, say), since
//              Yahoo carries more news for funds than for indexes and futures. Kept for 10 minutes.
//
// However many people visit, the upstream sites see one round of requests per period. A source
// that fails keeps its last good items. Browsers may read the relay only from the site (CORS).
//
// Timer: GitHub's own schedule for the feed workflow is unreliable, so a Cloudflare cron trigger
// (relay/wrangler.toml) asks GitHub to run it: every 15 minutes on weekdays from 13:00 to 21:59 UTC
// (around US market hours in both summer and winter), hourly otherwise. It needs the Worker secret
// GITHUB_TOKEN: a fine-grained GitHub token for this repository only, with Actions read and write.
//
// Deploy: Cloudflare dashboard → Workers & Pages → the Worker → Edit code → paste this file → Deploy.

const SOURCES = 'https://raw.githubusercontent.com/R-H-F-Waseem/R-H-F-Waseem.github.io/main/feed/sources.json';
const SITE = 'https://r-h-f-waseem.github.io';
const UA = 'Mozilla/5.0 (compatible; site-quote-relay/1.0)';
const CONFIG_TTL_MS = 60 * 60 * 1000; // how long the source list is reused
const QUOTES_TTL_MS = 15 * 1000;
const NEWS_TTL_MS = 5 * 60 * 1000;
const FEED_TIMEOUT_MS = 8000;
const FEED_MAX_BYTES = 400000;        // the newest items sit at the top of a feed
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const MAX_NEWS = 48;
const TITLE_LIMIT = 170;
const HEADLINES_TTL_MS = 10 * 60 * 1000;
const MAX_HEADLINES = 10;

const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

// ───────────── Source list ─────────────
let config = null;
let configAt = 0;
async function sources() {
  if (config && Date.now() - configAt < CONFIG_TTL_MS) return config;
  try {
    const r = await fetch(SOURCES, { headers: { 'User-Agent': UA } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const cfg = await r.json();
    if (cfg && (Array.isArray(cfg.quotes) || Array.isArray(cfg.news))) { config = cfg; configAt = Date.now(); }
  } catch (e) {
    if (!config) throw e; // keep the last good list if GitHub is unreachable
  }
  return config;
}

// ───────────── Quotes ─────────────
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const STOCK = /^[A-Z.]{1,6}$/; // indexes, futures and crypto have no separate extended session

// The latest pre-market or after-hours trade, from Yahoo's 5-minute chart with extended hours.
// Its change is measured from the last regular-session price, as brokers show it. Returns null
// during regular hours, or when there is no extended-hours trade for the current session.
async function extended(sym, meta) {
  const tp = meta.currentTradingPeriod;
  const now = Date.now() / 1000;
  if (!tp || !tp.regular || (now >= tp.regular.start && now < tp.regular.end)) return null;
  const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(sym) + '?range=1d&interval=5m&includePrePost=true';
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) return null;
  const d = (await r.json()).chart.result[0];
  const ts = d.timestamp || [];
  const close = (((d.indicators || {}).quote || [])[0] || {}).close || [];
  let i = Math.min(ts.length, close.length) - 1;
  while (i >= 0 && !(Number(close[i]) > 0)) i--;
  if (i < 0) return null;
  const t = Number(ts[i]);
  const p = (d.meta && d.meta.currentTradingPeriod) || tp;
  const session = p.post && t >= p.regular.end && t < p.post.end ? 'post'
    : p.pre && t >= p.pre.start && t < p.regular.start ? 'pre' : null;
  const base = Number(meta.regularMarketPrice);
  const price = Number(close[i]);
  if (!session || !(base > 0)) return null;
  return { session, price: r4(price), change: r4(price - base), pct: Math.round((price / base - 1) * 1e4) / 100, time: iso(t * 1000) };
}

// Mirrors yahoo_quote() in feed/build_feed.py, so the site sees the same fields either way.
async function quote(entry) {
  const sym = entry.symbol;
  const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(sym) + '?range=1d&interval=1d';
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error(sym + ': HTTP ' + r.status);
  const meta = (await r.json()).chart.result[0].meta;
  const price = Number(meta.regularMarketPrice);
  const prev = Number(meta.chartPreviousClose || meta.previousClose);
  if (!(price > 0) || !(prev > 0)) throw new Error(sym + ': no price');
  const q = {
    symbol: /^[A-Z.]{1,6}$/.test(sym) ? sym : entry.label || sym,
    label: entry.label || sym,
    kind: entry.kind || 'price',
    price: r4(price),
    prev: r4(prev),
    change: r4(price - prev),
    pct: Math.round((price / prev - 1) * 1e4) / 100,
    time: iso(Number(meta.regularMarketTime) * 1000),
    link: 'https://finance.yahoo.com/quote/' + encodeURIComponent(sym)
  };
  if (STOCK.test(sym)) {
    try {
      const ext = await extended(sym, meta);
      if (ext) q.ext = ext;
    } catch (e) { /* the regular quote stands on its own */ }
  }
  return q;
}

async function buildQuotes(last) {
  const entries = (await sources()).quotes || [];
  const results = await Promise.allSettled(entries.map(quote));
  const old = {};
  (last ? last.items : []).forEach((q) => { old[q.label] = q; });
  const items = [];
  let ok = 0;
  results.forEach((res, i) => {
    const key = entries[i].label || entries[i].symbol;
    if (res.status === 'fulfilled') { items.push(res.value); ok++; }
    else if (old[key]) items.push(old[key]);
  });
  if (!ok) throw new Error('no quotes');
  return { generated: iso(Date.now()), source: 'Yahoo Finance', ok, total: entries.length, items };
}

// ───────────── Charts ─────────────
// Each range has a bar size that gives 60 to 250 points, and its own cache life.
const RANGES = {
  '1d': { interval: '5m', maxAge: 30 },     // kept with the day charts below
  '5d': { interval: '15m', ttl: 5 * 60 * 1000, maxAge: 120 },
  '1mo': { interval: '60m', ttl: 15 * 60 * 1000, maxAge: 300 },
  '6mo': { interval: '1d', ttl: 60 * 60 * 1000, maxAge: 600 },
  '1y': { interval: '1d', ttl: 60 * 60 * 1000, maxAge: 600 }
};
const shownSymbol = (e) => (STOCK.test(e.symbol) ? e.symbol : e.label || e.symbol);

async function chartEntry(s) {
  const want = String(s || '').trim().toLowerCase();
  if (!want || want.length > 32) return null;
  return ((await sources()).quotes || []).find((e) =>
    [e.symbol, e.label, shownSymbol(e)].some((v) => v && String(v).toLowerCase() === want)) || null;
}

// The trading session a day's points belong to. Yahoo's "current" period moves on to the next session at midnight
// New York time while the points are still the last session's, so the periods sent with the points come first.
// Null when neither fits: the chart then simply runs from its first point to its last.
function sessionOf(m, points) {
  if (!points.length) return null;
  const tp = m.tradingPeriods, last = points[points.length - 1][0];
  const given = [].concat((tp && (tp.regular || tp)) || []).flat(), now = m.currentTradingPeriod && m.currentTradingPeriod.regular;
  const s = given.concat(now || []).filter((p) => p && Number(p.end) > Number(p.start) && Number(p.start) <= last).sort((a, b) => b.start - a.start)[0];
  return s ? { start: Number(s.start), end: Number(s.end) } : null;
}

// "extended" asks for the same chart with pre-market and after-hours trades and cuts them off again. Yahoo
// sometimes refuses the plain one-day request while answering this one.
async function buildChart(entry, range, extended) {
  const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(entry.symbol) +
    '?range=' + range + '&interval=' + RANGES[range].interval + (extended ? '&includePrePost=true' : '');
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const res = (await r.json()).chart.result[0];
  const m = res.meta || {};
  const ts = res.timestamp || [];
  const close = (((res.indicators || {}).quote || [])[0] || {}).close || [];
  let points = [];
  for (let i = 0; i < Math.min(ts.length, close.length); i++) {
    if (Number(close[i]) > 0 && Number(ts[i]) > 0) points.push([Number(ts[i]), r4(Number(close[i]))]);
  }
  const pos = (v) => (Number(v) > 0 ? r4(Number(v)) : null);
  const reg = sessionOf(m, points);
  if (extended) {
    points = reg ? points.filter((p) => p[0] >= reg.start && p[0] < reg.end) : [];   // only pre-market trades so far: no day line yet
    // The plain chart ends on the closing price; here the bar at the close is already after-hours trading.
    if (points.length && Number(m.regularMarketTime) >= reg.end && pos(m.regularMarketPrice)) points.push([reg.end, pos(m.regularMarketPrice)]);
  }
  if (!points.length) throw new Error('no points');
  return {
    symbol: shownSymbol(entry),
    label: entry.label || entry.symbol,
    kind: entry.kind || 'price',
    range,
    interval: RANGES[range].interval,
    generated: iso(Date.now()),
    source: 'Yahoo Finance',
    name: String(m.longName || m.shortName || entry.label || entry.symbol).slice(0, 80),
    exchange: String(m.fullExchangeName || m.exchangeName || '').slice(0, 40),
    currency: String(m.currency || '').slice(0, 8),
    base: pos(m.chartPreviousClose),          // the close before the first point
    prevClose: pos(m.previousClose) || (range === '1d' ? pos(m.chartPreviousClose) : null),
    dayHigh: pos(m.regularMarketDayHigh),
    dayLow: pos(m.regularMarketDayLow),
    yearHigh: pos(m.fiftyTwoWeekHigh),
    yearLow: pos(m.fiftyTwoWeekLow),
    volume: Number(m.regularMarketVolume) > 0 ? Math.round(Number(m.regularMarketVolume)) : null,
    session: range === '1d' ? reg : null,
    points
  };
}

// One cache entry per symbol and range; the allowlist keeps it to a few dozen.
const charts = new Map();
async function chart(entry, range) {
  const key = entry.symbol + '|' + range;
  let c = charts.get(key);
  if (!c) { c = { snap: null, at: 0, pending: null }; charts.set(key, c); }
  if (!c.snap || Date.now() - c.at > RANGES[range].ttl) {
    c.pending = c.pending || buildChart(entry, range)
      .then((s) => { c.snap = s; c.at = Date.now(); })
      .finally(() => { c.pending = null; });
    try { await c.pending; } catch (e) { if (!c.snap) throw e; }
  }
  return c.snap;
}

// ───────────── Day charts ─────────────
// Cloudflare runs several copies of this Worker, each with its own memory, and starts fresh ones as it likes.
// So the one-day charts of every symbol are also kept in a store that all copies share (Workers KV, bound as
// DAY_LINES in wrangler.toml). A copy uses its own memory first, then the store, and only asks Yahoo when both
// are old. If Yahoo refuses, the last good charts stand in. Only this Worker writes to the store. The timer
// refreshes it too, so a copy is there for the first visitor after a quiet spell.
// The free plan allows 1,000 writes a day; every 2 minutes around market hours and 5 minutes otherwise is
// about 470 at most, with room for two copies refreshing at once. Without the store, memory still works.
const DAY_KEY = 'day-charts';
const DAY_MAX_AGE_MS = 6 * 60 * 60 * 1000; // older than this, a chart no longer stands in
const DAY_RETRY_MS = 20 * 1000;            // after a refusal, how long a copy waits before asking Yahoo again
let day = null;                            // { at, charts: { symbol: chart }, refused }
let dayRefused = null;
let dayRetryAt = 0;
let dayPending = null;
function dayFresh() {
  const now = new Date(), busy = now.getUTCDay() % 6 !== 0 && now.getUTCHours() >= 13 && now.getUTCHours() < 22;
  return !!day && now - day.at < (busy ? 2 : 5) * 60 * 1000;
}
async function refreshDay(env, ctx) {
  const store = env && env.DAY_LINES;
  if (store) {
    try {
      const saved = await store.get(DAY_KEY, { type: 'json', cacheTtl: 30 });
      if (saved && saved.charts && (!day || saved.at > day.at)) day = saved;
    } catch (e) { console.error('Day charts: the store did not answer: ' + e.message); }
    if (dayFresh()) return;
  }
  if (Date.now() < dayRetryAt) return;
  const entries = (await sources()).quotes || [];
  const why = {};
  let refused = 0, rescued = 0, ok = 0;
  const results = await Promise.allSettled(entries.map(async (e) => {
    try { return await buildChart(e, '1d'); } catch (err) {
      const empty = err.message === 'no points';   // a new day with no trades yet, which is not a refusal
      if (!empty) { refused++; why[err.message] = (why[err.message] || 0) + 1; }
      const c = await buildChart(e, '1d', true);
      if (!empty) rescued++;
      return c;
    }
  }));
  if (refused) {
    dayRefused = { at: iso(Date.now()), why, rescued };
    console.error('Day charts: Yahoo refused ' + refused + ' of ' + entries.length + ': ' + JSON.stringify(dayRefused));
  }
  const charts = {};
  results.forEach((res, i) => {
    const key = shownSymbol(entries[i]), old = day && day.charts[key];
    if (res.status === 'fulfilled') { charts[key] = res.value; ok++; }
    else if (old && Date.now() - Date.parse(old.generated) < DAY_MAX_AGE_MS) charts[key] = old;
  });
  if (!ok) { dayRetryAt = Date.now() + DAY_RETRY_MS; return; }
  day = { at: Date.now(), charts, refused: dayRefused || (day && day.refused) || null };
  if (store) {
    const put = store.put(DAY_KEY, JSON.stringify(day)).catch((e) => console.error('Day charts: not saved: ' + e.message));
    if (ctx) ctx.waitUntil(put); else await put;
  }
}
async function dayCharts(env, ctx) {
  if (!dayFresh()) {
    dayPending = dayPending || refreshDay(env, ctx).finally(() => { dayPending = null; });
    // Finish the refresh even if the visitor who started it leaves, since others may be waiting for it.
    if (ctx) ctx.waitUntil(dayPending.catch(() => {}));
    try { await dayPending; } catch (e) { if (!day) throw e; }
  }
  if (!day || Date.now() - day.at > DAY_MAX_AGE_MS) throw new Error('no day charts' + (dayRefused ? ', Yahoo: ' + Object.keys(dayRefused.why).join(', ') : ''));
  return day;
}

// The day's line for every symbol at once: the day charts, cut down to every few points plus the last, since
// a line a hundred pixels wide cannot show more.
const SPARK_TTL_MS = 15 * 1000;
const SPARK_POINTS = 32;
async function buildSpark(last, env, ctx) {
  const entries = (await sources()).quotes || [];
  const now = await dayCharts(env, ctx);
  const items = {};
  let ok = 0;
  entries.forEach((entry) => {
    const key = shownSymbol(entry), c = now.charts[key];
    if (!c) return;
    const step = Math.max(1, Math.ceil(c.points.length / SPARK_POINTS));
    const points = c.points.filter((p, j) => j % step === 0 || j === c.points.length - 1);
    items[key] = { base: c.prevClose || c.base, session: c.session, points };
    ok++;
  });
  if (!ok) throw new Error('no charts');
  return { generated: iso(now.at), source: 'Yahoo Finance', ok, total: entries.length, store: env && env.DAY_LINES ? 'shared' : 'memory', refused: dayRefused || now.refused || null, items };
}

// ───────────── News ─────────────
// Mirrors parse_feed() in feed/build_feed.py with a small tag scanner (Workers have no XML parser).
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', bull: '•', middot: '·',
  copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', times: '×'
};
function unescape(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    const v = ENTITIES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
// XML text: CDATA is literal, anything else is entity-escaped once.
const xmlText = (s) => s.split(/(<!\[CDATA\[[\s\S]*?\]\]>)/).map((p) => (p.startsWith('<![CDATA[') ? p.slice(9, -3) : unescape(p))).join('');

// The first child element with one of these names (namespace prefix ignored) that has text.
function child(block, names) {
  const re = new RegExp('<(?:[\\w.-]+:)?(' + names + ')\\b[^>]*?(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?\\1\\s*>)', 'gi');
  let m;
  while ((m = re.exec(block))) {
    const text = m[2] ? xmlText(m[2]).trim() : '';
    if (text) return text;
  }
  return '';
}

function cleanTitle(text) {
  let t = unescape(text.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  if (t.length > TITLE_LIMIT) t = t.slice(0, TITLE_LIMIT - 1).replace(/\s+\S*$/, '') + '…';
  return t;
}

function entryLink(block) {
  const tags = block.match(/<(?:[\w.-]+:)?link\b[^>]*>/gi) || [];
  for (const tag of tags) { // Atom: <link rel="alternate" href="..."/>
    const href = /\bhref\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
    const rel = /\brel\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag);
    if (href && (!rel || (rel[2] || rel[3]) === 'alternate')) return unescape(href[2] || href[3] || '').trim();
  }
  return child(block, 'link'); // RSS: <link>...</link>
}

function parseFeed(xml, source, limit, now, skip) {
  const skipRe = skip ? new RegExp(skip, 'i') : null;
  const items = [];
  const re = /<(?:[\w.-]+:)?(item|entry)\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?\1\s*>/gi;
  let m;
  let scanned = 0;
  while ((m = re.exec(xml)) && scanned++ < 80) {
    const block = m[2];
    const title = cleanTitle(child(block, 'title'));
    const link = entryLink(block);
    const when = Date.parse(child(block, 'pubDate|published|updated|date'));
    if (!title || isNaN(when) || !/^https?:\/\//i.test(link)) continue;
    if (skipRe && skipRe.test(title)) continue;
    if (when > now + 3600 * 1000 || now - when > MAX_AGE_MS) continue;
    items.push({ source, title, link, time: iso(when) });
  }
  items.sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
  return items.slice(0, limit);
}

async function fetchFeed(url) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/atom+xml, application/xml, */*' },
    signal: AbortSignal.timeout(FEED_TIMEOUT_MS)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  // Read at most FEED_MAX_BYTES, then stop downloading.
  const reader = r.body.getReader();
  const chunks = [];
  let size = 0;
  while (size < FEED_MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  const buf = new Uint8Array(Math.min(size, FEED_MAX_BYTES));
  let at = 0;
  for (const c of chunks) {
    const part = c.subarray(0, buf.length - at);
    buf.set(part, at);
    at += part.length;
    if (at >= buf.length) break;
  }
  return new TextDecoder().decode(buf);
}

async function buildNews(last) {
  const feeds = (await sources()).news || [];
  const now = Date.now();
  const old = {};
  (last ? last.items : []).forEach((n) => { (old[n.source] = old[n.source] || []).push(n); });
  const results = await Promise.allSettled(feeds.map(async (f) =>
    parseFeed(await fetchFeed(f.url), f.name, Number(f.max) || 6, now, f.skip)));
  const status = {};
  let all = [];
  let ok = 0;
  results.forEach((res, i) => {
    const f = feeds[i];
    const limit = Number(f.max) || 6;
    let items;
    if (res.status === 'fulfilled') { items = res.value; ok++; status[f.name] = 'ok ' + items.length; }
    else {
      items = (old[f.name] || []).filter((n) => now - Date.parse(n.time) <= MAX_AGE_MS).slice(0, limit);
      status[f.name] = 'error: ' + String((res.reason && res.reason.message) || res.reason).slice(0, 80) + ' (kept ' + items.length + ')';
    }
    all = all.concat(items);
  });
  if (!ok && !all.length) throw new Error('no news');
  all.sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
  const seen = new Set();
  const items = [];
  for (const n of all) {
    const key = n.title.toLowerCase();
    if (seen.has(key) || seen.has(n.link)) continue;
    seen.add(key); seen.add(n.link);
    items.push(n);
    if (items.length >= MAX_NEWS) break;
  }
  return { generated: iso(now), ok, total: feeds.length, items, status };
}

// ───────────── Headlines for one symbol ─────────────
// Yahoo's per-symbol feed, filtered with the same skip pattern as the Yahoo entry under "news".
async function buildHeadlines(entry) {
  const cfg = await sources();
  const yahoo = (cfg.news || []).find((f) => /feeds\.finance\.yahoo\.com/.test(f.url || ''));
  const syms = String(entry.news || entry.symbol).split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4);
  const url = 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=' + syms.map(encodeURIComponent).join(',') + '&region=US&lang=en-US';
  const now = Date.now();
  const items = parseFeed(await fetchFeed(url), 'Yahoo Finance', MAX_HEADLINES, now, yahoo && yahoo.skip);
  return { symbol: shownSymbol(entry), asked: syms.join(','), generated: iso(now), source: 'Yahoo Finance', items };
}

const headlineCache = new Map();
async function headlines(entry) {
  let c = headlineCache.get(entry.symbol);
  if (!c) { c = { snap: null, at: 0, pending: null }; headlineCache.set(entry.symbol, c); }
  if (!c.snap || Date.now() - c.at > HEADLINES_TTL_MS) {
    c.pending = c.pending || buildHeadlines(entry)
      .then((s) => { c.snap = s; c.at = Date.now(); })
      .finally(() => { c.pending = null; });
    try { await c.pending; } catch (e) { if (!c.snap) throw e; }
  }
  return c.snap;
}

// ───────────── Feed timer ─────────────
const FEED_WORKFLOW = 'https://api.github.com/repos/R-H-F-Waseem/R-H-F-Waseem.github.io/actions/workflows/feed.yml/dispatches';

function feedDue(ms) {
  const t = new Date(ms);
  const day = t.getUTCDay();
  const hour = t.getUTCHours();
  const market = day >= 1 && day <= 5 && hour >= 13 && hour <= 21;
  return market || t.getUTCMinutes() < 15; // outside market hours, only the run at the top of the hour
}

async function runFeed(env) {
  if (!env.GITHUB_TOKEN) { console.log('Feed timer: the GITHUB_TOKEN secret is not set, so nothing was run.'); return; }
  const r = await fetch(FEED_WORKFLOW, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': UA,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ ref: 'main' })
  });
  if (r.status === 204) console.log('Feed timer: asked GitHub to rebuild the feed.');
  else console.error('Feed timer: GitHub answered HTTP ' + r.status + ': ' + (await r.text()).slice(0, 300));
}

// ───────────── Routing and caching ─────────────
// One refresh at a time per route; everyone else waits for it rather than calling upstream again.
const routes = {
  '/quotes': { ttl: QUOTES_TTL_MS, maxAge: 10, build: buildQuotes, snap: null, at: 0, pending: null },
  '/news': { ttl: NEWS_TTL_MS, maxAge: 60, build: buildNews, snap: null, at: 0, pending: null },
  '/spark': { ttl: SPARK_TTL_MS, maxAge: 30, build: buildSpark, snap: null, at: 0, pending: null }
};

export default {
  async scheduled(event, env, ctx) {
    if (feedDue(event.scheduledTime)) ctx.waitUntil(runFeed(env));
    ctx.waitUntil(dayCharts(env, ctx).catch((e) => console.error('Day charts: ' + e.message)));
  },

  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const allow = origin === SITE || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE;
    const headers = {
      'Access-Control-Allow-Origin': allow,
      'Vary': 'Origin',
      'Content-Type': 'application/json; charset=utf-8'
    };
    const url = new URL(request.url);
    const route = routes[url.pathname];
    const json = (body, status, extra) => new Response(JSON.stringify(body), { status: status || 200, headers: { ...headers, ...(extra || {}) } });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    }
    if (request.method === 'GET' && url.pathname === '/chart') {
      const range = url.searchParams.get('r') || '1d';
      if (!Object.prototype.hasOwnProperty.call(RANGES, range)) return json({ error: 'Range must be one of ' + Object.keys(RANGES).join(', ') + '.' }, 400);
      let entry;
      try { entry = await chartEntry(url.searchParams.get('s')); } catch (e) { return json({ error: 'Unavailable right now.' }, 502); }
      if (!entry) return json({ error: 'Unknown symbol. Charts cover the symbols on the quote ribbon.' }, 400);
      try {
        const c = range === '1d' ? (await dayCharts(env, ctx)).charts[shownSymbol(entry)] : await chart(entry, range);
        if (!c) throw new Error('no chart');
        return json(c, 200, { 'Cache-Control': 'public, max-age=' + RANGES[range].maxAge });
      } catch (e) {
        return json({ error: 'Unavailable right now.', reason: e.message }, 502);
      }
    }
    if (request.method === 'GET' && url.pathname === '/headlines') {
      let entry;
      try { entry = await chartEntry(url.searchParams.get('s')); } catch (e) { return json({ error: 'Unavailable right now.' }, 502); }
      if (!entry) return json({ error: 'Unknown symbol. Headlines cover the symbols on the quote ribbon.' }, 400);
      try {
        return json(await headlines(entry), 200, { 'Cache-Control': 'public, max-age=300' });
      } catch (e) {
        return json({ error: 'Unavailable right now.' }, 502);
      }
    }
    if (request.method !== 'GET' || !route) {
      return new Response(JSON.stringify({ error: 'Not found. Try /quotes, /news, /spark, /chart?s=SYK&r=1d or /headlines?s=SYK.' }), { status: 404, headers });
    }

    if (!route.snap || Date.now() - route.at > route.ttl) {
      route.pending = route.pending || route.build(route.snap, env, ctx)
        .then((s) => { route.snap = s; route.at = Date.now(); })
        .finally(() => { route.pending = null; });
      try {
        await route.pending;
      } catch (e) {
        if (!route.snap) return new Response(JSON.stringify({ error: 'Unavailable right now.', reason: e.message }), { status: 502, headers });
      }
    }
    return new Response(JSON.stringify(route.snap), { headers: { ...headers, 'Cache-Control': 'public, max-age=' + route.maxAge } });
  }
};
