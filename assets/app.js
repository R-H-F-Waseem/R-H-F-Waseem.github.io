/* Research Desk — page logic. Content lives in projects.js. */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const EXT = { excel: 'XLSX', word: 'DOCX', pptx: 'PPTX', ipynb: 'IPYNB' };
  const byId = {};
  projects.forEach((p) => { byId[p.id] = p; });

  const state = { filter: 'all', id: 'syk-dcf', tab: 0 };

  // ───────────────────────── Live feed ─────────────────────────
  // feed.json is built on a schedule by .github/workflows/feed.yml (feed/build_feed.py) and published
  // to the feed-data branch. Quotes are delayed; headlines link to their publishers.
  const FEED_URL = 'https://raw.githubusercontent.com/R-H-F-Waseem/R-H-F-Waseem.github.io/feed-data/feed.json';
  // Near-live quotes from the Cloudflare relay in relay/quote-relay.js. Empty means the
  // scheduled feed alone is used.
  // Cloudflare Worker (relay/quote-relay.js) with /quotes and /news. Leave empty to use the feed alone.
  const RELAY = 'https://quote-relay.rhf-h-waseem.workers.dev';
  let feed = null;
  // Which ribbons are showing; the head script applied any saved choice to <html> already.
  const on = {
    quotes: !document.documentElement.classList.contains('quotes-off'),
    news: !document.documentElement.classList.contains('news-off')
  };

  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '#');
  const fmtNum = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const quotes = () => (feed && feed.quotes && Array.isArray(feed.quotes.items) ? feed.quotes.items : []);
  // Headlines come from whichever is newer: the relay or the scheduled feed. A few publishers
  // refuse the relay (BLS, for one); their headlines are filled in from the scheduled feed.
  let relayNews = null;
  const WEEK_MS = 7 * 24 * 3600 * 1000;
  const newsSrc = () => {
    const f = feed && Array.isArray(feed.news) && feed.news.length ? { items: feed.news, generated: feed.generated } : null;
    if (!relayNews || (f && relayNews.generated < f.generated)) return f;
    if (!f || !relayNews.missing.length) return relayNews;
    const seen = new Set();
    relayNews.items.forEach((n) => { seen.add(n.link); seen.add(n.title.toLowerCase()); });
    const fill = f.items.filter((n) => relayNews.missing.includes(n.source) && Date.now() - Date.parse(n.time) < WEEK_MS &&
      !seen.has(n.link) && !seen.has(String(n.title).toLowerCase()));
    if (!fill.length) return relayNews;
    const items = relayNews.items.concat(fill).sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
    return { items, generated: relayNews.generated };
  };
  const news = () => (newsSrc() ? newsSrc().items : []);
  const quoteFor = (sym) => quotes().find((q) => q.symbol === sym);

  // Outside regular hours a stock shows its pre-market or after-hours price, with the change
  // measured from its last regular-session price.
  const EXT_BADGE = { pre: 'Pre', post: 'After' };
  function quoteParts(q) {
    if (q.ext && q.kind !== 'yield') {
      return { val: fmtNum(q.ext.price, 2), chg: Math.abs(q.ext.pct).toFixed(2) + '%', up: Number(q.ext.change) >= 0 };
    }
    const up = Number(q.change) >= 0;
    if (q.kind === 'yield') return { val: fmtNum(q.price, 2) + '%', chg: Math.abs(q.change * 100).toFixed(1) + ' bp', up };
    return { val: fmtNum(q.price, 2), chg: Math.abs(q.pct).toFixed(2) + '%', up };
  }

  function stamp(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const day = (x) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' }).format(x);
    const time = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(d) + ' ET';
    return day(d) === day(new Date()) ? time : day(d) + ', ' + time;
  }

  function ago(iso) {
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (isNaN(mins)) return '';
    if (mins < 1) return 'now';
    if (mins < 60) return mins + 'm ago';
    if (mins < 1440) return Math.round(mins / 60) + 'h ago';
    return Math.round(mins / 1440) + 'd ago';
  }

  // ───────────────────────── Ribbons ─────────────────────────
  // Two three-row ribbons. Each row loops on its own speed from a random starting point,
  // so the rows never line up. A row with too little to fill the screen repeats its items
  // in a shuffled order until new data arrives.
  const shuffle = (a) => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };
  const rotate = (a, n) => (a.length ? a.slice(n % a.length).concat(a.slice(0, n % a.length)) : a);
  const quiet = (html) => html.replace(/^(\s*<(?:a|button)\b)/, '$1 tabindex="-1" aria-hidden="true"');

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function fillRow(track, items, speed) {
    track.style.animation = 'none';
    track.innerHTML = '';
    if (!items.length) return;
    const set = document.createElement('div');
    set.className = 'rset';
    const idx = items.map((_, i) => i);
    const seq = rotate(idx, Math.floor(Math.random() * items.length));
    set.innerHTML = seq.map((i) => items[i]).join('');
    track.appendChild(set);
    // Reduced motion: one plain row that scrolls by hand. Hidden rows (zero width) wait for a resize.
    if (still.matches || !track.parentElement.clientWidth) return;
    // Repeats come back in a new order, and never start with anything just shown.
    const k = Math.min(3, Math.floor(items.length / 3));
    const target = track.parentElement.clientWidth * 1.25 + 300;
    for (let guard = 0; set.scrollWidth < target && guard < 30; guard++) {
      const recent = seq.slice(-k);
      let next = shuffle(idx);
      for (let t = 0; t < 20 && next.slice(0, k).some((i) => recent.includes(i)); t++) next = shuffle(idx);
      seq.push(...next);
      set.insertAdjacentHTML('beforeend', next.map((i) => quiet(items[i])).join(''));
    }
    const twin = set.cloneNode(true);
    twin.setAttribute('aria-hidden', 'true');
    twin.querySelectorAll('a, button').forEach((el) => { el.tabIndex = -1; });
    track.appendChild(twin);
    const dur = set.scrollWidth / speed;
    track.style.animation = '';
    track.style.setProperty('--dur', dur.toFixed(1) + 's');
    track.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';
  }

  function fillRibbon(id, rows, speeds) {
    $$('#' + id + ' .rtrack').forEach((track, i) => fillRow(track, rows[i] || [], speeds[i]));
  }

  // Deal items into three rows, round robin.
  const deal = (items) => [0, 1, 2].map((r) => items.filter((_, i) => i % 3 === r));

  // Desk items are figures taken from the reports and models on this page.
  const TAPE = [
    { sym: 'SYK', what: 'Adv. DCF implied', val: '$282.47', open: 'syk-dcf' },
    { sym: 'SYK', what: 'WACC', val: '8.76%', open: 'syk-dcf' },
    { sym: 'SYK', what: 'FY25 revenue', val: '$25.1B', chg: '+11.2% YoY', dir: 'up', open: 'syk-dcf' },
    { sym: 'SYK', what: '60-mo beta', val: '0.93', open: 'syk-dcf' },
    { sym: 'SYK.WP', what: 'Hedge strikes', val: '$290–$295', open: 'syk-swot', tab: 2 },
    { sym: 'PYPL', what: 'Swing exit', val: '$50.80', chg: '~28%', dir: 'up', open: 'portfolio-report', tab: 1 },
    { sym: 'UBER', what: 'Six adds, net', val: '', chg: '~5%', dir: 'up', open: 'portfolio-report', tab: 1 },
    { sym: 'INIIX', what: 'Gold hedge', val: '$43.18 → $51.33', chg: '18.9%', dir: 'up', open: 'portfolio-report', tab: 1 },
    { sym: 'FIQRX', what: 'Commodities', val: '$25.23 → $28.25', chg: '12.0%', dir: 'up', open: 'portfolio-report', tab: 1 },
    { sym: 'PORT', what: 'Simulated $1M book', val: '', chg: '8%+', dir: 'up', open: 'portfolio-report' },
    { sym: 'FNDX', what: 'Pro / Enterprise', val: '$20 / $75 per mo', open: 'findex-plan', tab: 2 },
    { sym: 'FNDX', what: 'Analytics market, 2030', val: '$18.7B', open: 'findex-plan', tab: 1 },
    { sym: 'ECON', what: 'Monte Carlo', val: '5,000 runs', open: 'econometrics' }
  ];

  // Notes are my own headlines about the work on this page.
  const WIRE = [
    { when: 'May 2026', id: 'syk-swot', tab: 1, hl: 'Stryker white paper: a quality compounder priced for near-perfect execution' },
    { when: 'May 2026', id: 'syk-dcf', tab: 0, hl: 'Advanced DCF puts Stryker at $282.47 a share on an 8.76% WACC' },
    { when: 'Apr 2026', id: 'portfolio-report', tab: 0, hl: 'Simulated $1M book finishes up more than 8%; the gold hedge pays during the Iran volatility spike' },
    { when: 'Apr 2026', id: 'portfolio-report', tab: 1, sym: 'PYPL', hl: 'PayPal swing closed in two tranches for roughly 20% and 28%' },
    { when: 'Apr 2026', id: 'portfolio-report', tab: 2, sym: 'UBER', hl: 'Uber post-mortem: six averaging-down orders, a 5% gain, and what the tied-up capital cost' },
    { when: 'Dec 2025', id: 'findex-deck', tab: 1, hl: 'FINDEX pitch deck: the affordable Bloomberg alternative in 13 slides' },
    { when: 'Dec 2025', id: 'econometrics', tab: 1, hl: 'Ten notebooks, from OLS written from scratch to structural-break tests on inflation' },
    { when: 'Oct 2025', id: 'findex-plan', tab: 0, hl: 'FINDEX marketing plan targets 1,500 users in 18 months' }
  ];

  const shownPrice = (q) => (q.ext ? q.ext.price : q.price);
  function tickTitle(q, source) {
    if (q.live) return q.label + ' on Coinbase, live. Change is over 24 hours.';
    if (!q.ext) return q.label + ' on ' + source;
    const when = q.ext.session === 'post' ? 'After hours' : 'Pre-market';
    const close = q.ext.session === 'post' ? "today's close" : 'the last close';
    return q.label + ' on ' + source + '. ' + when + ' ' + fmtNum(q.ext.price, 2) + ' at ' + stamp(q.ext.time) + ', ' +
      (q.ext.pct >= 0 ? '+' : '') + Number(q.ext.pct).toFixed(2) + '% from ' + close + ' of ' + fmtNum(q.price, 2) + '.';
  }
  function quoteTick(q, source) {
    const p = quoteParts(q);
    return `<a class="tick${q.live ? ' is-live' : ''}" data-q="${esc(q.symbol)}" href="${esc(safeUrl(q.link))}" target="_blank" rel="noopener noreferrer" title="${esc(tickTitle(q, source))}">${q.live ? '<span class="live-dot" aria-hidden="true"></span>' : ''}<span class="tick-sym">${esc(q.symbol)}</span>${q.label !== q.symbol ? `<span class="tick-what">${esc(q.label)}</span>` : ''}<span class="tick-ext">${q.ext ? EXT_BADGE[q.ext.session] || '' : ''}</span><span class="tick-val">${esc(p.val)}</span><span class="chg ${p.up ? 'up' : 'down'}">${p.up ? '▲' : '▼'} ${esc(p.chg)}</span></a>`;
  }

  function deskTick(t, badge) {
    return `<button type="button" class="tick" data-open="${esc(t.open)}"${t.tab != null ? ` data-tab="${t.tab}"` : ''}>${badge ? '<span class="tick-desk">Desk</span>' : ''}<span class="tick-sym">${esc(t.sym)}</span><span class="tick-what">${esc(t.what)}</span>${t.val ? `<span class="tick-val">${esc(t.val)}</span>` : ''}${t.chg ? `<span class="chg ${t.dir}">${t.dir === 'down' ? '▼' : '▲'} ${esc(t.chg)}</span>` : ''}</button>`;
  }

  function setTag(id, head, sub, title) {
    const tag = $('#' + id);
    tag.querySelector('b').textContent = head;
    tag.querySelector('span').textContent = sub;
    tag.title = title;
  }

  function renderQuotes() {
    const live = quotes();
    let rows;
    let mini;
    if (live.length) {
      const src = feed.quotes.source;
      const markets = live.filter((q) => q.label === q.symbol).map((q) => quoteTick(q, src));
      const stocks = live.filter((q) => q.label !== q.symbol).map((q) => quoteTick(q, src));
      const desk = TAPE.map((t) => deskTick(t, true));
      rows = markets.length && stocks.length ? [markets, stocks, desk] : deal(live.map((q) => quoteTick(q, src)).concat(desk));
      mini = live.map((q) => quoteTick(q, src)).concat(desk);
    } else {
      rows = deal(TAPE.map((t) => deskTick(t, false)));
      setTag('quoteTag', 'Desk', 'From my reports', 'Every figure here comes from the reports and models below.');
      setTag('miniTag', 'Desk', 'From my reports', 'Every figure here comes from the reports and models below.');
      mini = TAPE.map((t) => deskTick(t, false));
    }
    fillRibbon('quoteRibbon', rows, [34, 41, 29]);
    fillRow($('#miniRibbon .rtrack'), mini, 45);
    syncStale();
  }

  // During market hours, a quote feed older than this is called stale rather than delayed.
  const STALE_MIN = 30;
  function syncStale() {
    const sched = quotes().filter((q) => !q.live);
    if (!sched.length) return;
    const latest = sched.map((q) => q.time).sort().pop();
    const age = Math.round((Date.now() - Date.parse(latest)) / 60000);
    const open = $('#session').dataset.state === 'open';
    const stale = open && age > STALE_MIN;
    const near = relayFresh();
    const head = stale ? 'Stale' : near ? 'Near live' : 'Delayed';
    const why = stale
      ? 'The quote feed has not refreshed for ' + age + ' minutes. These prices are out of date.'
      : near
        ? 'Quotes from ' + feed.quotes.source + (open ? ', refreshed every 20 seconds; futures and some indexes are delayed 10 to 15 minutes by the exchange.' : '. Outside market hours, stocks marked Pre or After show their latest pre-market or after-hours trade; the rest show their last price.') + ' Bitcoin is live from Coinbase. Items marked Desk are figures from my own reports.'
        : 'Quotes from ' + feed.quotes.source + ', delayed and refreshed on a schedule. Bitcoin is live from Coinbase. Items marked Desk are figures from my own reports.';
    ['quoteTag', 'miniTag'].forEach((id) => setTag(id, head, stamp(latest), why));
    ['#quoteRibbon', '#miniRibbon'].forEach((sel) => $(sel).classList.toggle('is-stale', stale));
  }

  // ───────────────────────── Live crypto (Coinbase) ─────────────────────────
  // Coinbase's public ticker channel needs no account. Live prices replace the scheduled ones in
  // place, so the rows keep scrolling. The change is measured from Coinbase's 24-hour open.
  const COINBASE_WS = 'wss://ws-feed.exchange.coinbase.com';
  const LIVE = { 'BTC-USD': { symbol: 'Bitcoin', link: 'https://www.coinbase.com/price/bitcoin' } };
  const liveTicks = {};
  const relayQuotes = {};
  const painted = {};
  const dirty = new Set();
  let ws = null;
  let wsRetry = 0;
  let wsTimer = 0;
  let relayOk = false;
  let relayAt = 0;
  const relayFresh = () => relayOk && Date.now() - relayAt < 5 * 60 * 1000;
  let relayTimer = 0;

  // Newer relay quotes replace scheduled ones; Coinbase replaces both for its symbols.
  function overlayLive() {
    quotes().forEach((q) => {
      const r = relayQuotes[q.symbol];
      if (r && !(Date.parse(r.time) < Date.parse(q.time))) {
        const ext = r.ext && r.ext.price > 0 ? r.ext : null;
        if (r.price !== q.price || r.time !== q.time || JSON.stringify(ext) !== JSON.stringify(q.ext || null)) dirty.add(q.symbol);
        Object.assign(q, { price: r.price, prev: r.prev, change: r.change, pct: r.pct, time: r.time });
        if (ext) q.ext = ext; else delete q.ext;
      }
      if (liveTicks[q.symbol]) Object.assign(q, liveTicks[q.symbol]);
    });
  }

  function onTicker(m) {
    const spec = LIVE[m.product_id];
    const price = Number(m.price);
    const open = Number(m.open_24h);
    if (!spec || !(price > 0) || !(open > 0)) return;
    liveTicks[spec.symbol] = {
      price, prev: open, change: price - open, pct: (price / open - 1) * 100,
      time: m.time || new Date().toISOString(), link: spec.link, live: true
    };
    overlayLive();
    dirty.add(spec.symbol);
  }

  // Repaint changed ticks at most once a second, flashing the value when it moves.
  function paintLive() {
    if (!dirty.size) return;
    const syms = Array.from(dirty);
    dirty.clear();
    syms.forEach((sym) => {
      const q = quotes().find((x) => x.symbol === sym);
      if (!q) return;
      const p = quoteParts(q);
      const price = shownPrice(q);
      const moved = painted[sym] == null ? '' : price > painted[sym] ? 'flash-up' : price < painted[sym] ? 'flash-down' : '';
      painted[sym] = price;
      $$('.tick[data-q="' + CSS.escape(sym) + '"]').forEach((el) => {
        if (q.live && !el.classList.contains('is-live')) {
          el.classList.add('is-live');
          el.insertAdjacentHTML('afterbegin', '<span class="live-dot" aria-hidden="true"></span>');
          el.href = q.link;
          el.title = q.label + ' on Coinbase, live. Change is over 24 hours.';
        }
        if (!q.live) {
          const badge = el.querySelector('.tick-ext');
          if (badge) badge.textContent = q.ext ? EXT_BADGE[q.ext.session] || '' : '';
          el.title = tickTitle(q, feed.quotes.source);
        }
        el.querySelector('.tick-val').textContent = p.val;
        const chg = el.querySelector('.chg');
        chg.className = 'chg ' + (p.up ? 'up' : 'down');
        chg.textContent = (p.up ? '▲' : '▼') + ' ' + p.chg;
        if (moved && !still.matches) {
          el.classList.remove('flash-up', 'flash-down');
          void el.offsetWidth;
          el.classList.add(moved);
        }
      });
    });
    if (syms.includes('SYK') && redrawCharts) redrawCharts();
    syncStale();
  }

  // However often the tab is shown or the ribbon toggled, each address is asked at most this often.
  const MIN_GAP = { quotes: 15 * 1000, news: 60 * 1000 };
  const lastAsk = { quotes: 0, news: 0 };
  function tooSoon(name, retry) {
    const wait = lastAsk[name] + MIN_GAP[name] - Date.now();
    if (wait > 0) return setTimeout(retry, wait);
    lastAsk[name] = Date.now();
    return 0;
  }

  function pollRelay() {
    clearTimeout(relayTimer);
    if (!RELAY || document.hidden || !on.quotes) return;
    if ((relayTimer = tooSoon('quotes', pollRelay))) return;
    fetch(RELAY + '/quotes', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!d || !Array.isArray(d.items)) return;
        d.items.forEach((q) => { if (q && q.symbol && Number(q.price) > 0 && q.time) relayQuotes[q.symbol] = q; });
        relayOk = true;
        relayAt = Date.now();
        if (!quotes().length) {
          // The scheduled feed has not arrived (or failed): build the ribbons from the relay.
          feed = Object.assign(feed || {}, { quotes: { source: d.source || 'Yahoo Finance', items: d.items.map((q) => Object.assign({}, q)) } });
          overlayLive();
          renderQuotes();
          if (redrawCharts) redrawCharts();
          connectLive();
        } else {
          overlayLive();
        }
      })
      .catch(() => { relayOk = false; })
      .finally(() => {
        relayTimer = setTimeout(pollRelay, $('#session').dataset.state === 'open' ? 20 * 1000 : 120 * 1000);
      });
  }

  // Headlines from the relay, every 3 minutes while the page is visible. The rows are rebuilt only
  // when the set of headlines changes.
  let newsTimer = 0;
  let newsKey = '';
  function pollNews() {
    clearTimeout(newsTimer);
    if (!RELAY || document.hidden || !on.news) return;
    if ((newsTimer = tooSoon('news', pollNews))) return;
    fetch(RELAY + '/news', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!d || !Array.isArray(d.items) || !d.items.length || !d.generated) return;
        // Sources the relay could not reach (its status says "error: ...").
        const missing = Object.keys(d.status || {}).filter((k) => /^error/.test(d.status[k]));
        relayNews = { items: d.items, generated: d.generated, missing };
        const key = news().map((n) => n.link).join('|');
        if (key !== newsKey) { newsKey = key; renderNews(); } else syncNewsTag();
      })
      .catch(() => { /* the scheduled feed's headlines stay up */ })
      .finally(() => { newsTimer = setTimeout(pollNews, 3 * 60 * 1000); });
  }

  // ticker_batch sends at most one update every 5 seconds instead of one per trade (up to tens
  // a second), which cuts the data from megabytes an hour to a few hundred kilobytes.
  let wsChannel = 'ticker_batch';
  function connectLive() {
    if (ws || document.hidden || !on.quotes || !('WebSocket' in window)) return;
    if (!quotes().some((q) => Object.values(LIVE).some((s) => s.symbol === q.symbol))) return;
    try { ws = new WebSocket(COINBASE_WS); } catch (e) { ws = null; return; }
    const sock = ws;
    sock.onopen = () => {
      wsRetry = 0;
      sock.send(JSON.stringify({ type: 'subscribe', product_ids: Object.keys(LIVE), channels: [wsChannel] }));
    };
    sock.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m && m.type === 'ticker') onTicker(m);
      else if (m && m.type === 'error' && wsChannel !== 'ticker') {
        wsChannel = 'ticker'; // the batched channel was refused: fall back to the per-trade one
        sock.send(JSON.stringify({ type: 'subscribe', product_ids: Object.keys(LIVE), channels: [wsChannel] }));
      }
    };
    sock.onclose = () => {
      if (ws === sock) ws = null;
      clearTimeout(wsTimer);
      if (!document.hidden) wsTimer = setTimeout(connectLive, Math.min(60000, 2000 * 2 ** wsRetry++));
    };
    sock.onerror = () => { try { sock.close(); } catch (x) {} };
  }

  // Close the socket while the tab is hidden; reconnect when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(wsTimer);
      clearTimeout(relayTimer);
      clearTimeout(newsTimer);
      if (ws) { const s = ws; ws = null; s.onclose = null; s.close(); }
    } else {
      connectLive();
      pollRelay();
      pollNews();
    }
  });

  function renderNews() {
    const list = news();
    let rows;
    if (list.length) {
      rows = deal(list.map((n) => `<a class="tick news" href="${esc(safeUrl(n.link))}" target="_blank" rel="noopener noreferrer"><span class="news-src">${esc(n.source)}</span><span class="news-hl">${esc(n.title)}</span><span class="news-age">${esc(ago(n.time))}</span></a>`));
      syncNewsTag();
    } else {
      rows = deal(WIRE.map((w) => `<button type="button" class="tick news" data-open="${esc(w.id)}" data-tab="${w.tab}"><span class="news-src">${esc(w.sym || byId[w.id].sym)}</span><span class="news-hl">${esc(w.hl)}</span><span class="news-age">${esc(w.when)}</span></button>`));
      setTag('newsTag', 'Desk notes', 'My own headlines', 'The news feed is not available right now. These are my own headlines about the work below.');
    }
    fillRibbon('newsRibbon', rows, [58, 47, 66]);
  }

  // The tag's time follows the newest source even when the headlines themselves are unchanged.
  function syncNewsTag() {
    const list = news();
    if (!list.length) return;
    setTag('newsTag', 'Newswire', stamp(newsSrc().generated), 'Headlines link to the original article. ' + list.length + ' stories from ' + new Set(list.map((n) => n.source)).size + ' publishers.');
  }

  function renderNotes() {
    $('#notesList').innerHTML = WIRE.map((w) => `
      <li class="note-item">
        <button type="button" data-open="${esc(w.id)}" data-tab="${w.tab}">
          <span class="note-meta"><span class="note-sym">${esc(w.sym || byId[w.id].sym)}</span><span>${esc(w.when)}</span></span>
          <span class="note-hl">${esc(w.hl)}</span>
        </button>
      </li>`).join('');
  }

  let redrawCharts = null;
  let lastGenerated = null;

  function loadFeed() {
    fetch(FEED_URL, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!d || typeof d !== 'object' || d.generated === lastGenerated) return;
        lastGenerated = d.generated;
        feed = d;
        overlayLive();
        renderQuotes();
        const key = news().map((n) => n.link).join('|');
        if (key !== newsKey) { newsKey = key; renderNews(); } else syncNewsTag();
        if (redrawCharts) redrawCharts();
        connectLive();
      })
      .catch(() => { /* the page works without the feed */ });
  }

  // The one-line quotes slide in once the three-row ribbon has scrolled away.
  const miniBar = $('#miniRibbon');
  function syncMini() {
    const gone = on.quotes && $('#quoteRibbon').getBoundingClientRect().bottom <= miniBar.offsetHeight;
    miniBar.classList.toggle('on', gone);
    miniBar.inert = !gone;
  }
  window.addEventListener('scroll', syncMini, { passive: true });

  // The three-row ribbon stops animating while it is scrolled out of sight.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting));
    }).observe($('#quoteRibbon'));
  }

  // Hide-and-pause toggles. A paused ribbon stops fetching (and, for quotes, closes the Bitcoin
  // stream); the choice is kept in this browser. The page's own figures still come from the
  // scheduled feed, which is small and reloads every 5 minutes.
  function syncToggle(name) {
    const btn = $('.ribbon-toggle[data-ribbon="' + name + '"]');
    const what = name === 'quotes' ? 'quotes' : 'headlines';
    btn.setAttribute('aria-expanded', String(on[name]));
    btn.title = on[name] ? 'Hide and pause the ' + what : 'Show the ' + what;
    btn.querySelector('.rt-sr').textContent = on[name] ? 'Hide ' + what : '';
  }
  function setRibbon(name, show) {
    on[name] = show;
    document.documentElement.classList.toggle(name + '-off', !show);
    syncToggle(name);
    try { localStorage.setItem('ribbons', JSON.stringify({ quotes: on.quotes, news: on.news })); } catch (e) {}
    if (name === 'quotes') {
      if (show) { renderQuotes(); pollRelay(); connectLive(); } else {
        clearTimeout(relayTimer);
        clearTimeout(wsTimer);
        if (ws) { const s = ws; ws = null; s.onclose = null; s.close(); }
      }
      syncMini();
    } else if (show) { renderNews(); pollNews(); } else clearTimeout(newsTimer);
  }
  ['quotes', 'news'].forEach(syncToggle);
  document.querySelectorAll('.ribbon-toggle').forEach((btn) => btn.addEventListener('click', () => {
    const name = btn.dataset.ribbon;
    setRibbon(name, !on[name]);
  }));

  // Refill the rows when the window gets wider than they were built for.
  let ribbonWidth = window.innerWidth;
  let ribbonTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(ribbonTimer);
    ribbonTimer = setTimeout(() => {
      if (Math.abs(window.innerWidth - ribbonWidth) < 80) return;
      ribbonWidth = window.innerWidth;
      renderQuotes();
      renderNews();
    }, 250);
  });

  // ───────────────────────── Watchlist ─────────────────────────
  function renderWatch() {
    const list = projects.filter((p) => state.filter === 'all' || p.group === state.filter);
    $('#watchCount').textContent = list.length + (list.length === 1 ? ' item' : ' items');
    $('#watchList').innerHTML = list.map((p) => {
      const k = p.keyStats[0];
      return `
      <button type="button" class="watch-row${p.id === state.id ? ' on' : ''}" data-id="${esc(p.id)}" aria-pressed="${p.id === state.id}">
        <span class="w-sym">${esc(p.sym)}<span class="w-ext">${EXT[p.type]}</span></span>
        <span class="w-num">${esc(k.num)}</span>
        <span class="w-name">${esc(p.short)}</span>
        <span class="w-lab">${esc(p.watch || k.label)}</span>
      </button>`;
    }).join('');
  }

  // ───────────────────────── Detail ─────────────────────────
  function renderDetail() {
    const p = byId[state.id];
    const c = previewContent[p.id];
    const foot = p.file
      ? `<span class="d-file">${esc(p.file.split('/').pop())} · ${esc(p.size)}</span>
         <a class="btn btn-accent btn-sm" href="${esc(p.file)}" download>Download file</a>`
      : `<span class="d-file">No file attached</span>`;
    $('#detail').innerHTML = `
      <div class="d-head">
        <div class="d-top">
          <span class="d-sym">${esc(p.sym)}</span>
          <span class="badge">${EXT[p.type]}</span>
          ${p.course ? `<span class="badge">${esc(p.course)}</span>` : ''}
          <span class="badge">${esc(p.date)}</span>
        </div>
        <h2 class="d-title">${esc(p.title)}</h2>
        <p class="d-desc">${esc(p.desc)}</p>
      </div>
      <div class="d-stats">
        ${p.keyStats.map((s) => `<div class="d-stat"><div class="d-stat-num">${esc(s.num)}</div><div class="d-stat-lab">${esc(s.label)}</div></div>`).join('')}
      </div>
      <div class="d-tabs" role="tablist" aria-label="${esc(p.short)} views">
        ${c.tabs.map((t, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === state.tab}">${esc(t)}</button>`).join('')}
      </div>
      <div class="d-body" id="dBody" role="tabpanel" tabindex="0"></div>
      <div class="d-foot">${foot}</div>`;
    renderPane();
  }

  const isNumeric = (cell) => /^[+−-]?\$?\d/.test(cell);

  function renderPane() {
    const p = byId[state.id];
    const pane = previewContent[p.id].panes[state.tab];
    const body = $('#dBody');
    body.scrollTop = 0;

    if (pane.type === 'overview') {
      body.innerHTML = `<ul class="hl">${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`;
    } else if (pane.type === 'data') {
      const signCols = pane.signCols || [];
      body.innerHTML = `
        <div class="grid-wrap">
          <table class="grid">
            <thead><tr>${pane.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${pane.rows.map((row) => `<tr>${row.map((cell, i) => {
              const cls = [];
              if (i > 0 && !isNumeric(cell)) cls.push('txt');
              if (signCols.includes(i)) cls.push(cell.trim().charAt(0) === '+' ? 'pos' : 'neg');
              return `<td${cls.length ? ` class="${cls.join(' ')}"` : ''}>${esc(cell)}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
        ${pane.notes ? `<p class="note">${esc(pane.notes)}</p>` : ''}`;
    } else if (pane.type === 'content') {
      body.innerHTML = `<div class="rich">${pane.html}</div>`;
    } else if (pane.type === 'slides') {
      body.innerHTML = `<div class="slides">${pane.slides.map((s) => `
        <div class="slide">
          <div class="slide-n">${esc(s.num)}</div>
          <h4>${esc(s.title)}</h4>
          <p>${esc(s.body)}</p>
        </div>`).join('')}</div>`;
    } else if (pane.type === 'charts') {
      renderCharts(body);
    }
  }

  function openProject(id, tab, scroll) {
    if (!byId[id]) return;
    state.id = id;
    state.tab = Math.min(tab || 0, previewContent[id].tabs.length - 1);
    renderWatch();
    renderDetail();
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    if (scroll) {
      const target = window.matchMedia('(max-width: 760px)').matches ? $('#detail') : $('#research');
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ───────────────────────── Charts (Stryker) ─────────────────────────
  const num = (s) => parseFloat(String(s).replace(/[$,%+]/g, '').replace('−', '-'));

  function sykData() {
    const panes = previewContent['syk-dcf'].panes;
    const fin = panes.find((x) => x.type === 'data' && x.headers[0] === 'Year');
    const val = panes.find((x) => x.type === 'data' && x.headers[0] === 'Scenario');
    return {
      years: fin.rows.map((r) => r[0]),
      est: fin.rows.map((r) => /E$/.test(r[0])),
      growth: fin.rows.map((r) => r[2]),
      metrics: {
        revenue: { name: 'Revenue', unit: '$ millions', kind: 'cols', raw: fin.rows.map((r) => r[1]), v: fin.rows.map((r) => num(r[1])), axis: (x) => (x === 0 ? '0' : '$' + x / 1000 + 'B') },
        fcf: { name: 'Free cash flow', unit: '$ millions', kind: 'cols', raw: fin.rows.map((r) => r[4]), v: fin.rows.map((r) => num(r[4])), axis: (x) => (x === 0 ? '0' : '$' + x / 1000 + 'B') },
        eps: { name: 'EPS', unit: 'dollars per share', kind: 'cols', raw: fin.rows.map((r) => r[5]), v: fin.rows.map((r) => num(r[5])), axis: (x) => (x === 0 ? '0' : '$' + x) },
        margin: { name: 'EBITDA margin', unit: 'percent of revenue', kind: 'line', raw: fin.rows.map((r) => r[3]), v: fin.rows.map((r) => num(r[3])), axis: (x) => x + '%' }
      },
      scenarios: val.rows.map((r) => ({ name: r[0], ev: r[1], equity: r[3], price: num(r[4]), priceRaw: r[4], vs: r[5] })),
      valNote: val.notes,
      finNote: fin.notes
    };
  }

  let chartMetric = 'revenue';
  let chartObserver = null;

  function renderCharts(body) {
    const d = sykData();
    body.innerHTML = `
      <div class="chart-block">
        <div class="chart-head">
          <div>
            <div class="chart-title">Stryker financials, FY2019 to FY2027E</div>
            <div class="chart-sub" id="finSub"></div>
          </div>
          <div class="seg" id="metricSeg" role="group" aria-label="Metric">
            ${Object.keys(d.metrics).map((k) => `<button type="button" data-metric="${k}"${k === chartMetric ? ' class="on"' : ''}>${esc(d.metrics[k].name)}</button>`).join('')}
          </div>
        </div>
        <div class="chart" id="finChart"></div>
        <div class="legend" id="finLegend"></div>
      </div>
      <div class="chart-block">
        <div class="chart-head">
          <div>
            <div class="chart-title">Implied share price by scenario</div>
            <div class="chart-sub">Each DCF scenario against where the stock traded at the time</div>
          </div>
        </div>
        <div class="chart" id="valChart"></div>
        <div class="legend" id="valLegend"></div>
        <p class="live-line" id="valLive" hidden></p>
      </div>
      <p class="note">${esc(d.finNote)} WACC 8.76%, terminal growth 3.0%. Full tables are under Key Metrics and Valuation Data.</p>`;

    const draw = () => {
      if (!$('#finChart')) return;
      drawFinancials(d);
      drawValuation(d);
    };
    redrawCharts = draw;
    $('#metricSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-metric]');
      if (!b) return;
      chartMetric = b.dataset.metric;
      $$('#metricSeg button').forEach((x) => x.classList.toggle('on', x === b));
      drawFinancials(d);
    });
    draw();
    if (chartObserver) chartObserver.disconnect();
    if ('ResizeObserver' in window) {
      let lastW = body.clientWidth;
      chartObserver = new ResizeObserver(() => {
        if (body.clientWidth !== lastW) { lastW = body.clientWidth; draw(); }
      });
      chartObserver.observe(body);
    }
  }

  function niceStep(raw) {
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw);
  }

  function drawFinancials(d) {
    const host = $('#finChart');
    const m = d.metrics[chartMetric];
    const n = m.v.length;
    const W = Math.max(260, host.clientWidth);
    const H = 250;
    const pad = { l: 44, r: 12, t: 22, b: 26 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const band = iw / n;
    const short = band < 44;
    const xLabel = (y) => (short ? y.replace('FY 20', "'") : y.replace('FY 20', 'FY'));
    const cx = (i) => pad.l + band * i + band / 2;

    let lo = 0, hi, step;
    if (m.kind === 'line') {
      lo = Math.floor(Math.min.apply(null, m.v) - 0.5);
      hi = Math.ceil(Math.max.apply(null, m.v) + 0.5);
      step = 1;
    } else {
      step = niceStep(Math.max.apply(null, m.v) / 4);
      hi = Math.ceil(Math.max.apply(null, m.v) / step) * step;
    }
    const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;

    let g = '';
    for (let t = lo; t <= hi + 1e-9; t += step) {
      g += `<line class="${t === lo ? 'axis' : 'gridline'}" x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/>`;
      g += `<text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${m.axis(t)}</text>`;
    }
    d.years.forEach((yr, i) => {
      g += `<text x="${cx(i)}" y="${H - 8}" text-anchor="middle">${esc(xLabel(yr))}</text>`;
    });

    const lastActual = d.est.lastIndexOf(false);
    const labelled = [lastActual, n - 1];
    let marks = '';
    if (m.kind === 'cols') {
      const bw = Math.min(24, band * 0.62);
      m.v.forEach((v, i) => {
        const x0 = cx(i) - bw / 2, y0 = y(v), yb = y(0), r = Math.min(4, bw / 2, yb - y0);
        marks += `<path class="mark${d.est[i] ? ' est' : ''}" d="M${x0},${yb}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + bw - r}Q${x0 + bw},${y0} ${x0 + bw},${y0 + r}V${yb}Z"/>`;
        if (labelled.includes(i)) marks += `<text class="lab-strong" x="${short ? x0 + bw : cx(i)}" y="${y0 - 6}" text-anchor="${short ? 'end' : 'middle'}">${esc(m.raw[i])}</text>`;
      });
    } else {
      const pts = m.v.map((v, i) => [cx(i), y(v)]);
      const path = (arr) => arr.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join('');
      marks += `<path class="mark-line" d="${path(pts.slice(0, lastActual + 1))}"/>`;
      marks += `<path class="mark-line" stroke-opacity="0.45" d="${path(pts.slice(lastActual))}"/>`;
      pts.forEach((p, i) => {
        marks += `<circle class="dot${d.est[i] ? ' est' : ''}" cx="${p[0]}" cy="${p[1]}" r="4.5"/>`;
        if (labelled.includes(i)) marks += `<text class="lab-strong" x="${short ? p[0] + 6 : p[0]}" y="${p[1] - 11}" text-anchor="${short ? 'end' : 'middle'}">${esc(m.raw[i])}</text>`;
      });
    }

    let hits = '';
    d.years.forEach((yr, i) => {
      const lines = [yr + (d.est[i] ? ' (projected)' : ''), m.name + ' ' + m.raw[i] + (m.unit === '$ millions' ? 'M' : '')];
      if (chartMetric === 'revenue') lines.push('Growth ' + d.growth[i] + ' YoY');
      hits += `<rect class="hit" x="${pad.l + band * i}" y="${pad.t}" width="${band}" height="${ih}" data-tip="${esc(lines.join('|'))}"/>`;
      if (m.kind === 'line') hits += `<line class="hover-rule" x1="${cx(i)}" x2="${cx(i)}" y1="${pad.t}" y2="${pad.t + ih}"/>`;
    });

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(m.name)} by fiscal year, ${esc(d.years[0])} ${esc(m.raw[0])} to ${esc(d.years[n - 1])} ${esc(m.raw[n - 1])}. The table is under Key Metrics.">${g}<g pointer-events="none">${marks}</g>${hits}</svg>`;
    $('#finSub').textContent = m.name + ', ' + m.unit;
    $('#finLegend').innerHTML = m.kind === 'cols'
      ? '<span><i></i>Reported</span><span><i class="est"></i>Projected</span>'
      : '<span><i class="round"></i>Reported</span><span><i class="ring"></i>Projected</span>';
  }

  function drawValuation(d) {
    const host = $('#valChart');
    const live = quoteFor('SYK');
    const last = live ? Number(live.price) : null;
    const W = Math.max(260, host.clientWidth);
    const rowH = 46;
    const rows = d.scenarios.length + (last ? 1 : 0);
    const pad = { l: 6, r: 70, t: 26, b: 24 };
    const H = pad.t + rowH * rows + pad.b;
    const iw = W - pad.l - pad.r;
    const prices = d.scenarios.map((s) => s.price).concat(last ? [last] : []);
    const lo = Math.min(200, Math.floor((Math.min.apply(null, prices) - 10) / 40) * 40);
    const hi = Math.max(360, Math.ceil(Math.max.apply(null, prices) / 40) * 40);
    const step = hi - lo > 240 ? 80 : 40;
    const x = (v) => pad.l + ((v - lo) / (hi - lo)) * iw;
    const plotBottom = H - pad.b;

    const AT = 285.47;  // share price at the time of analysis, as in the white paper
    let g = `<line class="mline" x1="${x(AT)}" x2="${x(AT)}" y1="${pad.t - 6}" y2="${pad.t + rowH * d.scenarios.length + 30}"/>`;
    g += `<text x="${x(AT)}" y="${pad.t - 12}" text-anchor="middle">At analysis $${AT}</text>`;
    for (let t = lo; t <= hi; t += step) {
      g += `<text x="${x(t)}" y="${H - 6}" text-anchor="${t === lo ? 'start' : 'middle'}">$${t}</text>`;
    }
    g += `<line class="axis" x1="${pad.l}" x2="${pad.l + iw}" y1="${plotBottom}" y2="${plotBottom}"/>`;
    if (last) g += `<line class="ref" x1="${x(last)}" x2="${x(last)}" y1="${pad.t - 6}" y2="${pad.t + rowH * d.scenarios.length + 30}"/>`;

    d.scenarios.forEach((s, i) => {
      const top = pad.t + rowH * i;
      const ty = top + 30;
      const strong = /Advanced/.test(s.name);
      const tip = [s.name, 'Implied price ' + s.priceRaw, 'Enterprise value ' + s.ev + 'M', 'Equity value ' + s.equity + 'M', 'Market vs. implied at analysis ' + s.vs];
      if (last) tip.push('Last price vs. implied ' + signed((last / s.price - 1) * 100) + '%');
      g += `<text class="${strong ? 'lab-strong' : ''}" x="${pad.l}" y="${top + 16}">${esc(s.name)}</text>`;
      g += `<line class="track" x1="${pad.l}" x2="${pad.l + iw}" y1="${ty}" y2="${ty}"/>`;
      g += `<circle class="dot" cx="${x(s.price)}" cy="${ty}" r="5.5"/>`;
      // A label that would sit on the analysis-price line goes on the left of its dot.
      const near = x(AT) > x(s.price) && x(AT) - x(s.price) < 80;
      g += `<text class="lab-strong" x="${x(s.price) + (near ? -11 : 11)}" y="${ty + 4}"${near ? ' text-anchor="end"' : ''}>${esc(s.priceRaw)}</text>`;
      g += `<rect class="hit" x="0" y="${top + 2}" width="${W}" height="${rowH - 2}" data-tip="${esc(tip.join('|'))}"/>`;
    });

    if (last) {
      const top = pad.t + rowH * d.scenarios.length;
      const ty = top + 30;
      const lastRaw = '$' + fmtNum(last, 2);
      g += `<text class="lab-strong" x="${pad.l}" y="${top + 16}">Last price, delayed</text>`;
      g += `<line class="track" x1="${pad.l}" x2="${pad.l + iw}" y1="${ty}" y2="${ty}"/>`;
      g += `<circle class="dot est" cx="${x(last)}" cy="${ty}" r="5.5"/>`;
      g += `<text class="lab-strong" x="${x(last) + 11}" y="${ty + 4}">${esc(lastRaw)}</text>`;
      g += `<rect class="hit" x="0" y="${top + 2}" width="${W}" height="${rowH - 2}" data-tip="${esc(['SYK last price', lastRaw + ' · ' + stamp(live.time), 'Source: ' + feed.quotes.source + ', delayed'].join('|'))}"/>`;
    }

    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Implied share price for four DCF scenarios, from $212.85 to $355.77, against a share price of $285.47 at the time of analysis${last ? ' and a last price of $' + fmtNum(last, 2) : ''}. The table is under Valuation Data.">${g}</svg>`;

    $('#valLegend').innerHTML = `
      <span><i class="round"></i>Implied share price</span>
      <span><i class="mkey"></i>Share price at analysis</span>
      ${last ? '<span><i class="ring"></i>Last price, delayed</span>' : ''}`;
    const line = $('#valLive');
    line.hidden = !last;
    if (last) {
      const adv = d.scenarios.find((s) => /Advanced/.test(s.name));
      const gap = (last / adv.price - 1) * 100;
      line.innerHTML = `SYK last traded at <b>$${esc(fmtNum(last, 2))}</b> (${esc(stamp(live.time))}, delayed). That is <b>${esc(Math.abs(gap).toFixed(1))}% ${gap >= 0 ? 'above' : 'below'}</b> my advanced DCF value of ${esc(adv.priceRaw)}.`;
    }
  }

  const signed = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);

  // ───────────────────────── Tooltip ─────────────────────────
  const tip = $('#tip');
  function showTip(el, x, y) {
    const parts = el.dataset.tip.split('|');
    tip.innerHTML = parts.map((t, i) => (i === 0 ? `<b>${esc(t)}</b>` : `<span>${esc(t)}</span>`)).join('<br>');
    tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, top) + 'px';
  }
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
  });
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('[data-tip]');
    if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
  });
  window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true, capture: true });

  // ───────────────────────── NYSE session clock ─────────────────────────
  // Full-day NYSE closures. After 2027 the pill falls back to weekday hours only.
  const HOLIDAYS = [
    '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
    '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24'
  ];
  let nyFmt = null;
  try {
    nyFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch (e) {}

  function tickClock() {
    if (!nyFmt) return;
    const o = {};
    nyFmt.formatToParts(new Date()).forEach((p) => { o[p.type] = p.value; });
    const h = Number(o.hour) % 24;
    const mins = h * 60 + Number(o.minute);
    const closedDay = o.weekday === 'Sat' || o.weekday === 'Sun' || HOLIDAYS.includes(o.year + '-' + o.month + '-' + o.day);
    let st = 'closed', label = 'NYSE closed';
    if (!closedDay) {
      if (mins >= 570 && mins < 960) { st = 'open'; label = 'NYSE open'; }
      else if (mins >= 240 && mins < 570) { st = 'pre'; label = 'Pre-market'; }
      else if (mins >= 960 && mins < 1200) { st = 'after'; label = 'After hours'; }
    }
    $('#session').dataset.state = st;
    $('#sessionLabel').textContent = label;
    $('#sessionClock').textContent = String(h).padStart(2, '0') + ':' + o.minute + ':' + o.second + ' ET';
  }

  // ───────────────────────── Theme ─────────────────────────
  function syncThemeButton() {
    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    $('#themeBtnText').textContent = dark ? 'Light' : 'Dark';
    $('#themeBtn').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0a0d11' : '#eceae3');
  }
  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncThemeButton();
  });

  // ───────────────────────── Clicks ─────────────────────────
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      openProject(opener.dataset.open, Number(opener.dataset.tab || 0), true);
      return;
    }
    const row = e.target.closest('.watch-row');
    if (row) { openProject(row.dataset.id, 0, false); return; }
    const tab = e.target.closest('.d-tabs button');
    if (tab) {
      state.tab = Number(tab.dataset.tab);
      $$('.d-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
      renderPane();
      return;
    }
    const f = e.target.closest('#filters button');
    if (f) {
      state.filter = f.dataset.filter;
      $$('#filters button').forEach((b) => b.classList.toggle('on', b === f));
      renderWatch();
    }
  });

  // Arrow keys move between detail tabs.
  document.addEventListener('keydown', (e) => {
    const tab = e.target.closest && e.target.closest('.d-tabs button');
    if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const tabs = $$('.d-tabs button');
    const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    next.click();
  });

  // ───────────────────────── Section nav ─────────────────────────
  const NAV = ['desk', 'research', 'profile', 'resume', 'contact'];
  function syncNav() {
    const line = window.innerHeight * 0.35;
    let current = NAV[0];
    NAV.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= line) current = id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = 'contact';
    $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.nav === current));
  }
  window.addEventListener('scroll', syncNav, { passive: true });
  window.addEventListener('resize', syncNav);

  // ───────────────────────── Copy email ─────────────────────────
  $('#copyEmailBtn').addEventListener('click', () => {
    const btn = $('#copyEmailBtn');
    const done = (text) => { btn.textContent = text; setTimeout(() => { btn.textContent = 'Copy'; }, 2200); };
    if (!navigator.clipboard) { done('Select the address to copy'); return; }
    navigator.clipboard.writeText('rhf.h.waseem@gmail.com').then(() => done('Copied'), () => done('Copy failed'));
  });

  // ───────────────────────── Contact form ─────────────────────────
  $('#contactForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = $('#formSubmit');
    const status = $('#formStatus');
    if (!form.reportValidity()) return;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    status.className = 'form-status';
    status.textContent = '';
    const data = { name: form.name.value, email: form.email.value, message: form.message.value };
    try {
      const res = await fetch('https://formspree.io/f/mqejbowp', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      status.className = 'form-status ok';
      status.textContent = 'Message sent. I will reply by email.';
    } catch (err) {
      status.className = 'form-status err';
      status.textContent = 'That did not send. Try again, or email me directly.';
    }
    btn.disabled = false;
    btn.textContent = 'Send message';
  });

  // ───────────────────────── Init ─────────────────────────
  const fromHash = decodeURIComponent(location.hash.slice(1));
  if (byId[fromHash]) state.id = fromHash;

  window.addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (byId[id] && id !== state.id) openProject(id, 0, true);
  });

  $('#acctCount').textContent = projects.length;
  renderQuotes();
  renderNews();
  renderNotes();
  renderWatch();
  renderDetail();
  syncThemeButton();
  syncNav();
  syncMini();
  tickClock();
  setInterval(tickClock, 1000);
  setInterval(paintLive, 1000);
  setInterval(() => { if (quotes().length) syncStale(); }, 60 * 1000);
  loadFeed();
  setInterval(() => { if (!document.hidden) loadFeed(); }, 5 * 60 * 1000);
  pollRelay();
  pollNews();
  if (byId[fromHash]) {
    requestAnimationFrame(() => $('#research').scrollIntoView({ block: 'start' }));
  }
})();
