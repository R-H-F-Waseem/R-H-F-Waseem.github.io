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
    if (live.length) {
      const src = feed.quotes.source;
      const markets = live.filter((q) => q.label === q.symbol).map((q) => quoteTick(q, src));
      const stocks = live.filter((q) => q.label !== q.symbol).map((q) => quoteTick(q, src));
      const desk = TAPE.map((t) => deskTick(t, true));
      // Markets go last: that is the row left pinned at the top once the page scrolls.
      rows = markets.length && stocks.length ? [desk, stocks, markets] : deal(live.map((q) => quoteTick(q, src)).concat(desk));
    } else {
      rows = deal(TAPE.map((t) => deskTick(t, false)));
      setTag('quoteTag', 'Desk', 'From my reports', 'Every figure here comes from the reports and models below.');
    }
    fillRibbon('quoteRibbon', rows, [34, 41, 29]);
    syncStale();
    renderBoard();
    hoop.sync();
    closingPrint.sync();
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
    setTag('quoteTag', head, stamp(latest), why);
    $('#quoteRibbon').classList.toggle('is-stale', stale);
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
    const went = {};
    dirty.clear();
    syms.forEach((sym) => {
      const q = quotes().find((x) => x.symbol === sym);
      if (!q) return;
      const p = quoteParts(q);
      const price = shownPrice(q);
      const moved = painted[sym] == null ? '' : price > painted[sym] ? 'flash-up' : price < painted[sym] ? 'flash-down' : '';
      painted[sym] = price;
      if (moved) went[sym] = moved;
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
    if (syms.some(closingPrint.covers)) closingPrint.sync();
    syncStale();
    renderBoard(went);
    hoop.sync();
    if (sheet.open && syms.includes(sh.sym)) {
      paintSheetQuote();
      if (sh.range === '1d' && sh.hover < 0) drawSheetChart();
    }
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
    let items;
    if (list.length) {
      items = list.map((n) => `<a class="tick news" href="${esc(safeUrl(n.link))}" target="_blank" rel="noopener noreferrer"><span class="news-src">${esc(n.source)}</span><span class="news-hl">${esc(n.title)}</span><span class="news-age">${esc(ago(n.time))}</span></a>`);
      syncNewsTag();
    } else {
      items = WIRE.map((w) => `<button type="button" class="tick news" data-open="${esc(w.id)}" data-tab="${w.tab}"><span class="news-src">${esc(w.sym || byId[w.id].sym)}</span><span class="news-hl">${esc(w.hl)}</span><span class="news-age">${esc(w.when)}</span></button>`);
      setTag('newsTag', 'Desk notes', 'My own headlines', 'The news feed is not available right now. These are my own headlines about the work below.');
    }
    fillRibbon('newsRibbon', deal(items), [58, 47, 66]);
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

  // Both ribbons shrink to one row as the page scrolls, tied to the scroll rather than a timer. The
  // quotes scroll up with the page until their last row is pinned at the top (CSS, position: sticky);
  // the headlines along the foot slide down by the same distance until only their first row shows.
  // Each label slides into the row that stays. Small or short screens are left alone: there both
  // ribbons scroll with the page.
  const quoteBar = $('#quoteRibbon'), newsBar = $('#newsRibbon');
  const quoteHidden = [...quoteBar.querySelectorAll('.rrow')].slice(0, 2), newsHidden = [...newsBar.querySelectorAll('.rrow')].slice(1);
  const cramped = window.matchMedia('(max-width: 760px), (max-height: 560px)');
  const shift = { quotes: -1, news: -1 };
  function shrink(name, bar, hidden, travel) {
    // A keyboard user reading the headlines keeps all three rows until they tab away.
    const free = on[name] && !cramped.matches && !(name === 'news' && bar.querySelector(':focus-visible'));
    const p = free && travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 0;
    if (p === shift[name]) return;
    shift[name] = p;
    bar.style.setProperty('--np', p.toFixed(3));
    const tuck = p === 1;
    if (tuck === document.documentElement.classList.contains(name + '-tucked')) return;
    document.documentElement.classList.toggle(name + '-tucked', tuck);
    hidden.forEach((r) => { r.inert = tuck; });
  }
  function syncMini() {
    shrink('quotes', quoteBar, quoteHidden, quoteHidden[1].offsetTop + quoteHidden[1].offsetHeight + 1);
    shrink('news', newsBar, newsHidden, newsBar.offsetHeight - newsHidden[0].offsetTop);
  }
  window.addEventListener('scroll', syncMini, { passive: true });
  newsBar.addEventListener('focusout', () => setTimeout(syncMini));
  if (cramped.addEventListener) cramped.addEventListener('change', syncMini);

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
      closingPrint.sync();
    } else if (show) { renderNews(); pollNews(); } else clearTimeout(newsTimer);
    syncMini();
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

  // ───────────────────────── Quote sheet ─────────────────────────
  // Click a quote (ribbon, board or command line) for its chart, stats, headlines and, for names I
  // have worked on, my own read and price levels. Ctrl- or Cmd-click a ribbon quote for Yahoo.
  const sheet = $('#sheet');
  const RANGE_LIST = [['1d', '1D'], ['5d', '5D'], ['1mo', '1M'], ['6mo', '6M'], ['1y', '1Y']];
  const CHART_TTL = { '1d': 60 * 1000, '5d': 5 * 60 * 1000, '1mo': 15 * 60 * 1000, '6mo': 60 * 60 * 1000, '1y': 60 * 60 * 1000 };
  const chartCache = new Map();
  const sh = { sym: null, range: '1d', data: null, err: false, hover: -1, opener: null, timer: 0, seq: 0 };
  // Headlines on the sheet: the symbol's own Yahoo Finance feed (from the relay's /headlines), plus
  // anything in the newswire that names it. These words tie a wire headline to a symbol; they are
  // kept narrow, since a loose word ("stocks") pulls in listicles. Tickers match in capitals only.
  const NEWS_WORDS = {
    SYK: ['Stryker'], JNJ: ['Johnson & Johnson', 'J&J'], ABT: ['Abbott'], BSX: ['Boston Scientific'],
    EW: ['Edwards Lifesciences'], PYPL: ['PayPal'], UBER: ['Uber'],
    'S&P 500': ['S&P 500', 'S&P', 'Wall Street', 'stock market'], Nasdaq: ['Nasdaq Composite', 'Nasdaq 100'], Dow: ['Dow Jones', 'the Dow'],
    'Russell 2000': ['Russell 2000', 'small caps', 'small-cap'], VIX: ['VIX', 'volatility index'],
    'US 10Y': ['Treasury', 'Treasuries', '10-year', 'bond yields'], Gold: ['gold', 'bullion'], 'WTI crude': ['oil', 'crude', 'OPEC'],
    Bitcoin: ['Bitcoin', 'BTC', 'crypto']
  };
  // Other names people type for the market symbols, for the command line only.
  const CMD_ALIASES = {
    'S&P 500': ['SPX', 'SPY'], Nasdaq: ['QQQ', 'COMP'], Dow: ['DJIA', 'DIA'], 'Russell 2000': ['RUT', 'IWM'],
    VIX: ['VIXY'], 'US 10Y': ['TNX', 'treasury'], Gold: ['GLD', 'XAU'], 'WTI crude': ['CL', 'USO', 'oil'], Bitcoin: ['BTC']
  };
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function newsFor(sym) {
    const words = (NEWS_WORDS[sym] || []).map((w) => new RegExp('(^|[^A-Za-z])' + reEsc(w) + '($|[^A-Za-z])', 'i'));
    if (/^[A-Z]{1,5}$/.test(sym)) words.push(new RegExp('(^|[^A-Za-z])' + sym + '($|[^A-Za-z])'));
    return news().filter((n) => words.some((re) => re.test(n.title)));
  }
  const HEAD_TTL = 10 * 60 * 1000;
  const headCache = new Map(); // symbol -> { at, items } or { at, err }
  function loadHeadlines() {
    const sym = sh.sym;
    const hit = headCache.get(sym);
    if (hit && Date.now() - hit.at < HEAD_TTL) { paintHeadlines(); return; }
    headCache.set(sym, { at: 0, loading: true, items: hit && hit.items });
    paintHeadlines();
    if (!RELAY) { headCache.set(sym, { at: Date.now(), err: true }); paintHeadlines(); return; }
    fetch(RELAY + '/headlines?s=' + encodeURIComponent(sym), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { headCache.set(sym, { at: Date.now(), items: Array.isArray(d.items) ? d.items : [] }); })
      .catch(() => { headCache.set(sym, { at: Date.now() - HEAD_TTL + 60 * 1000, err: true, items: hit && hit.items }); })
      .finally(() => { if (sheet.open && sh.sym === sym) paintHeadlines(); });
  }
  function paintHeadlines() {
    const box = $('#shNewsBody');
    if (!box) return;
    const c = headCache.get(sh.sym) || {};
    const seen = new Set();
    const list = [];
    (c.items || []).concat(newsFor(sh.sym)).forEach((n) => {
      const key = String(n.title).toLowerCase();
      if (!n || seen.has(n.link) || seen.has(key)) return;
      seen.add(n.link); seen.add(key);
      list.push(n);
    });
    list.sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
    const q = quoteFor(sh.sym);
    const more = q && /finance\.yahoo\.com\/quote\//.test(q.link || '') ? q.link.replace(/\/?$/, '/news/') : '';
    const moreLink = more ? ` <a class="mono-link" href="${esc(safeUrl(more))}" target="_blank" rel="noopener noreferrer">More on Yahoo Finance ↗</a>` : '';
    if (list.length) {
      box.innerHTML = `<ul>${list.slice(0, 8).map((n) => `<li><a href="${esc(safeUrl(n.link))}" target="_blank" rel="noopener noreferrer"><span class="news-src">${esc(n.source)}</span> ${esc(n.title)} <span class="news-age">${esc(ago(n.time))}</span></a></li>`).join('')}</ul>${moreLink ? `<p class="sh-more">${moreLink}</p>` : ''}`;
    } else if (c.loading) {
      box.innerHTML = '<p class="sh-empty">Loading headlines…</p>';
    } else {
      box.innerHTML = `<p class="sh-empty">${c.err ? 'Headlines are not available right now.' : 'No headlines for ' + esc(sh.sym) + ' in the past week.'}${moreLink}</p>`;
    }
  }

  const known = () => {
    const syms = quotes().map((q) => q.symbol);
    Object.keys(coverage).forEach((s) => { if (!syms.includes(s)) syms.push(s); });
    return syms;
  };
  const fmtPx = (q, v) => (q && q.kind === 'yield' ? fmtNum(v, 3) + '%' : fmtNum(v, 2));
  const pctTxt = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '%';
  function fmtVol(v) {
    if (!(v > 0)) return '';
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(v);
  }
  const nyTime = (sec, opts) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'America/New_York' }, opts)).format(new Date(sec * 1000));

  function openSheet(sym, opener) {
    if (!known().includes(sym)) return;
    if (cmd.open) cmd.close();
    sh.sym = sym;
    sh.hover = -1;
    sh.opener = opener || document.activeElement;
    renderSheet();
    if (!sheet.open) sheet.showModal();
    $('.sh-close', sheet).focus();
    loadChart();
    loadHeadlines();
  }

  function renderSheet() {
    const q = quoteFor(sh.sym);
    const c = coverage[sh.sym];
    const name = q && q.label !== q.symbol ? q.label : '';
    const links = c ? c.links.map((l) => `<button type="button" class="btn btn-sm" data-open="${esc(l.open)}" data-tab="${l.tab || 0}">${esc(l.label)}</button>`).join('') : '';
    $('#sheetIn').innerHTML = `
      <header class="sh-head">
        <div class="sh-id">
          <h2 class="sh-sym" id="sheetSym">${esc(sh.sym)}</h2>
          <span class="sh-name" id="shName">${esc(name)}</span>
        </div>
        <button type="button" class="sh-close" aria-label="Close the quote sheet">
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="1.6"/></svg>
        </button>
      </header>
      <div class="sh-quote" id="shQuote"></div>
      <div class="sh-chartbox">
        <div class="sh-bar">
          <p class="sh-readout" id="shReadout" aria-live="polite"></p>
          <div class="seg sh-ranges" role="group" aria-label="Chart range">
            ${RANGE_LIST.map(([r, t]) => `<button type="button" data-range="${r}" aria-pressed="${r === sh.range}"${r === sh.range ? ' class="on"' : ''}>${t}</button>`).join('')}
          </div>
        </div>
        <div class="sh-chart chart" id="shChart" tabindex="0" aria-describedby="shReadout"></div>
        <div class="legend sh-legend" id="shLegend"></div>
      </div>
      <dl class="sh-stats" id="shStats"></dl>
      ${c ? `
      <section class="sh-read" aria-labelledby="shReadH">
        <div class="sh-read-head"><h3 id="shReadH">My read</h3><span class="sh-role">${esc(c.role)}</span></div>
        <p>${esc(c.read)}</p>
        <p class="sh-vs" id="shVs" hidden></p>
        ${links ? `<div class="sh-links">${links}</div>` : ''}
      </section>` : ''}
      <section class="sh-news" aria-labelledby="shNewsH">
        <h3 id="shNewsH">Headlines</h3>
        <div id="shNewsBody"></div>
      </section>
      <footer class="sh-foot">
        ${q && q.link ? `<a class="mono-link" href="${esc(safeUrl(q.link))}" target="_blank" rel="noopener noreferrer">Full quote on ${q.live ? 'Coinbase' : 'Yahoo Finance'} ↗</a>` : ''}
        <span id="shSrc"></span>
      </footer>`;
    paintSheetQuote();
    drawSheetChart();
  }

  function paintSheetQuote() {
    const q = quoteFor(sh.sym);
    const box = $('#shQuote');
    if (!box) return;
    if (!q) {
      box.innerHTML = '<p class="sh-empty">Prices are not available right now.</p>';
      return;
    }
    const up = Number(q.change) >= 0;
    const chg = q.kind === 'yield' ? (up ? '+' : '−') + Math.abs(q.change * 100).toFixed(1) + ' bp' : (up ? '+' : '−') + fmtNum(Math.abs(q.change), 2) + ' (' + pctTxt(q.pct) + ')';
    const when = q.live ? 'Live on Coinbase · change over 24 hours' : (q.ext ? 'Close' : 'Last') + ' · ' + stamp(q.time) + (relayFresh() ? '' : ' · delayed');
    let ext = '';
    if (q.ext && !q.live) {
      const eu = Number(q.ext.change) >= 0;
      ext = `<p class="sh-ext"><span class="tick-ext">${EXT_BADGE[q.ext.session] || ''}</span> <b>${esc(fmtNum(q.ext.price, 2))}</b> <span class="chg ${eu ? 'up' : 'down'}">${esc(pctTxt(q.ext.pct))}</span> <span class="sh-when">${esc(stamp(q.ext.time))}</span></p>`;
    }
    box.innerHTML = `
      <p class="sh-px"><b>${esc(fmtPx(q, q.price))}</b> <span class="chg ${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${esc(chg)}</span></p>
      <p class="sh-when">${esc(when)}</p>${ext}`;
    const c = coverage[sh.sym];
    const vs = $('#shVs');
    if (c && c.anchor && vs) {
      const px = shownPrice(q);
      const gap = (px / c.anchor.price - 1) * 100;
      vs.hidden = false;
      vs.innerHTML = `At <b>${esc(fmtNum(px, 2))}</b>, ${esc(sh.sym)} is <b class="${gap >= 0 ? 'above' : 'below'}">${esc(Math.abs(gap).toFixed(1))}% ${gap >= 0 ? 'above' : 'below'}</b> ${esc(c.anchor.label)} of $${esc(fmtNum(c.anchor.price, 2))}.`;
    }
  }

  function loadChart() {
    clearTimeout(sh.timer);
    const key = sh.sym + '|' + sh.range;
    const hit = chartCache.get(key);
    const seq = ++sh.seq;
    sh.err = false;
    if (hit && Date.now() - hit.at < CHART_TTL[sh.range]) {
      sh.data = hit.data;
      drawSheetChart();
      scheduleChart();
      return;
    }
    sh.data = hit ? hit.data : null;
    drawSheetChart();
    if (!RELAY) { sh.err = true; drawSheetChart(); return; }
    fetch(RELAY + '/chart?s=' + encodeURIComponent(sh.sym) + '&r=' + sh.range, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => {
        if (!d || !Array.isArray(d.points) || !d.points.length) throw new Error('empty');
        chartCache.set(key, { at: Date.now(), data: d });
        if (seq !== sh.seq) return;
        sh.data = d;
      })
      .catch(() => { if (seq === sh.seq && !sh.data) sh.err = true; })
      .finally(() => {
        if (seq !== sh.seq || !sheet.open) return;
        drawSheetChart();
        scheduleChart();
      });
  }

  // While the sheet is open, the one-day chart refreshes every minute during the session.
  function scheduleChart() {
    clearTimeout(sh.timer);
    if (sh.range === '1d' && sheet.open && $('#session').dataset.state === 'open') {
      sh.timer = setTimeout(() => { if (!document.hidden && sheet.open) loadChart(); else scheduleChart(); }, CHART_TTL['1d']);
    }
  }

  function chartModel() {
    const d = sh.data;
    if (!d || d.symbol !== sh.sym || d.range !== sh.range) return null;
    const q = quoteFor(sh.sym);
    const pts = d.points.slice();
    // The live or relay price extends the one-day line between chart refreshes.
    if (sh.range === '1d' && q && !q.ext) {
      const t = Math.floor(Date.parse(q.time) / 1000);
      const last = pts[pts.length - 1][0];
      if (t > last && (!d.session || t <= d.session.end + 60 || q.live)) pts.push([t, Number(q.price)]);
    }
    const base = sh.range === '1d' ? d.prevClose || d.base || pts[0][1] : d.base || pts[0][1];
    return { d, q, pts, base, timeX: sh.range === '1d' };
  }

  function drawSheetChart() {
    const host = $('#shChart');
    if (!host) return;
    const m = chartModel();
    const readout = $('#shReadout');
    const src = $('#shSrc');
    if (!m) {
      host.innerHTML = `<div class="sh-wait">${sh.err ? 'The chart is not available right now.' : 'Loading the chart…'}</div>`;
      readout.textContent = '';
      $('#shLegend').innerHTML = '';
      paintStats(null);
      return;
    }
    const { d, q, pts, base, timeX } = m;
    const c = coverage[sh.sym];
    const W = Math.max(260, host.clientWidth);
    const H = window.matchMedia('(max-width: 760px)').matches ? 190 : 230;
    const pad = { l: 8, r: 58, t: 14, b: 24 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const n = pts.length;
    const t0 = timeX && d.session ? Math.min(d.session.start, pts[0][0]) : pts[0][0];
    const t1 = timeX && d.session ? Math.max(d.session.end, pts[n - 1][0]) : pts[n - 1][0];
    const xAt = (i) => (timeX ? pad.l + ((pts[i][0] - t0) / Math.max(1, t1 - t0)) * iw : pad.l + (n > 1 ? (i / (n - 1)) * iw : iw / 2));
    const last = pts[n - 1][1];

    // Levels near the price share the scale; far ones get an arrow at the edge instead.
    const vals = pts.map((p) => p[1]);
    if (sh.range === '1d') vals.push(base);
    const levels = (c && c.levels) || [];
    const inLevels = levels.filter((l) => Math.abs(l.price / last - 1) <= 0.3);
    inLevels.forEach((l) => vals.push(l.price));
    let lo = Math.min.apply(null, vals);
    let hi = Math.max.apply(null, vals);
    const span = hi - lo || Math.abs(hi) * 0.01 || 1;
    lo -= span * 0.08;
    hi += span * 0.08;
    const y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;
    const step = niceStep((hi - lo) / 4);
    const fmtAxis = (v) => (step < 1 ? v.toFixed(2) : step < 10 ? v.toFixed(1) : fmtNum(v, 0));

    let g = '';
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
      g += `<line class="gridline" x1="${pad.l}" x2="${pad.l + iw}" y1="${y(v)}" y2="${y(v)}"/>`;
      g += `<text x="${W - 4}" y="${y(v) + 4}" text-anchor="end">${esc(fmtAxis(v))}</text>`;
    }
    // Time labels.
    const ticks = [];
    if (timeX) {
      const hours = (t1 - t0) / 3600;
      const every = hours > 12 ? 4 : hours > 7 ? 2 : 1;
      for (let t = Math.ceil(t0 / 3600) * 3600; t <= t1; t += 3600) {
        const h = Number(nyTime(t, { hour: 'numeric', hourCycle: 'h23' }));
        if (h % every === 0) ticks.push([pad.l + ((t - t0) / Math.max(1, t1 - t0)) * iw, nyTime(t, { hour: 'numeric' })]);
      }
    } else {
      const key = (t) => (sh.range === '5d' ? nyTime(t, { day: 'numeric' }) : sh.range === '1mo' ? nyTime(t, { day: 'numeric' }) : nyTime(t, { month: 'numeric' }));
      const fmt = sh.range === '5d' ? { weekday: 'short' } : sh.range === '1mo' ? { month: 'short', day: 'numeric' } : { month: 'short' };
      const marks = [];
      for (let i = 1; i < n; i++) if (key(pts[i][0]) !== key(pts[i - 1][0])) marks.push(i);
      let keep = marks;
      if (sh.range === '1mo') keep = marks.filter((_, k) => k % 5 === 0);
      if (sh.range === '1y') keep = marks.filter((_, k) => k % 2 === 1);
      keep.forEach((i) => ticks.push([xAt(i), nyTime(pts[i][0], fmt)]));
    }
    ticks.forEach(([x, t]) => {
      if (x < pad.l + 14 || x > pad.l + iw - 14) return;
      g += `<text x="${x}" y="${H - 6}" text-anchor="middle">${esc(t)}</text>`;
    });
    g += `<line class="axis" x1="${pad.l}" x2="${pad.l + iw}" y1="${pad.t + ih}" y2="${pad.t + ih}"/>`;

    // When I did the work, shaded, if it falls in this range.
    let shade = '';
    if (c && c.span && !timeX) {
      const from = Date.parse(c.span.from + 'T00:00:00Z') / 1000;
      const to = Date.parse(c.span.to + 'T23:59:59Z') / 1000;
      const inside = pts.map((p, i) => (p[0] >= from && p[0] <= to ? i : -1)).filter((i) => i >= 0);
      if (inside.length) {
        const a = xAt(inside[0]);
        const b = xAt(inside[inside.length - 1]);
        shade = `<rect class="sh-span" x="${a}" y="${pad.t}" width="${Math.max(2, b - a)}" height="${ih}"/>`;
        shade += `<text class="sh-span-lab" x="${Math.min(a + 4, pad.l + iw - 4)}" y="${pad.t + 11}"${a + 4 > pad.l + iw - 120 ? ' text-anchor="end"' : ''}>${esc(c.span.label)}</text>`;
      }
    }

    const up = last >= base;
    const line = pts.map((p, i) => (i ? 'L' : 'M') + xAt(i).toFixed(1) + ',' + y(p[1]).toFixed(1)).join('');
    const area = line + `L${xAt(n - 1).toFixed(1)},${pad.t + ih}L${xAt(0).toFixed(1)},${pad.t + ih}Z`;
    let marks = `<path class="sh-area ${up ? 'up' : 'down'}" d="${area}"/><path class="sh-line ${up ? 'up' : 'down'}" d="${line}"/>`;
    if (sh.range === '1d') {
      marks += `<line class="ref" x1="${pad.l}" x2="${pad.l + iw}" y1="${y(base)}" y2="${y(base)}"/>`;
    }
    // My price levels.
    // Labels sit above their line; one that would collide with the label above goes below its line.
    let lv = '';
    let prevLab = -Infinity;
    inLevels.slice().sort((a, b) => b.price - a.price).forEach((l) => {
      const ly = y(l.price);
      const labY = ly - 5 - prevLab < 13 ? ly + 14 : ly - 5;
      prevLab = labY;
      lv += `<line class="sh-level" x1="${pad.l}" x2="${pad.l + iw}" y1="${ly}" y2="${ly}"/>`;
      lv += `<text class="sh-level-lab" x="${pad.l + 4}" y="${labY}">${esc(l.label)} ${esc(fmtNum(l.price, 2))}</text>`;
    });
    levels.forEach((l) => {
      if (!inLevels.includes(l)) {
        const above = l.price > last;
        lv += `<text class="sh-level-lab" x="${pad.l + 4}" y="${above ? pad.t + 24 : pad.t + ih - 8}">${above ? '↑' : '↓'} ${esc(l.label)} ${esc(fmtNum(l.price, 2))}, ${esc(Math.abs((l.price / last - 1) * 100).toFixed(0))}% ${above ? 'above' : 'below'}</text>`;
      }
    });
    const lx = xAt(n - 1);
    marks += `<circle class="sh-last ${up ? 'up' : 'down'}" cx="${lx}" cy="${y(last)}" r="3.5"/>`;
    const cross = `<g class="sh-cross" id="shCross" hidden><line x1="0" x2="0" y1="${pad.t}" y2="${pad.t + ih}"/><circle r="4" cx="0" cy="0"/></g>`;
    const label = `${sh.sym}, ${RANGE_LIST.find((r) => r[0] === sh.range)[1]}: ${fmtPx(q, pts[0][1])} to ${fmtPx(q, last)}, ${pctTxt((last / base - 1) * 100)}` +
      (levels.length ? '. ' + levels.map((l) => l.label + ' ' + fmtNum(l.price, 2)).join('; ') : '') + '. Arrow keys step through the points.';
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(label)}">${shade}${g}<g pointer-events="none">${marks}${lv}${cross}</g><rect class="hit" x="${pad.l}" y="${pad.t}" width="${iw}" height="${ih}" id="shHit"/></svg>`;

    const legend = [];
    if (sh.range === '1d') legend.push('<span><i class="mkey dash"></i>Previous close</span>');
    if (levels.length) legend.push('<span><i class="mkey level"></i>My price levels</span>');
    if (shade) legend.push('<span><i class="sq span"></i>When I did the work</span>');
    $('#shLegend').innerHTML = legend.join('');

    const point = (i) => {
      const p = pts[i];
      const when = timeX || sh.range === '5d' || sh.range === '1mo'
        ? nyTime(p[0], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET'
        : nyTime(p[0], { month: 'short', day: 'numeric', year: 'numeric' });
      return `${when} · ${fmtPx(q, p[1])} · ${pctTxt((p[1] / base - 1) * 100)} ${sh.range === '1d' ? 'from the previous close' : 'over the range'}`;
    };
    const rest = `${RANGE_LIST.find((r) => r[0] === sh.range)[1]} ${pctTxt((last / base - 1) * 100)} · ${sh.range === '1d' ? 'previous close' : 'range start'} ${fmtPx(q, base)}`;
    const show = (i) => {
      const crossEl = $('#shCross');
      if (i < 0 || i >= n) {
        crossEl.setAttribute('hidden', '');
        readout.textContent = rest;
        return;
      }
      crossEl.removeAttribute('hidden');
      crossEl.setAttribute('transform', `translate(${xAt(i)},0)`);
      crossEl.querySelector('circle').setAttribute('cy', y(pts[i][1]));
      readout.textContent = point(i);
    };
    const nearest = (px) => {
      let best = 0;
      for (let i = 1; i < n; i++) if (Math.abs(xAt(i) - px) < Math.abs(xAt(best) - px)) best = i;
      return best;
    };
    const hit = $('#shHit');
    const fromEvent = (e) => {
      const r = hit.getBoundingClientRect();
      return pad.l + ((e.clientX - r.left) / r.width) * iw;
    };
    hit.addEventListener('pointermove', (e) => { sh.hover = nearest(fromEvent(e)); show(sh.hover); });
    hit.addEventListener('pointerdown', (e) => { sh.hover = nearest(fromEvent(e)); show(sh.hover); });
    hit.addEventListener('pointerleave', () => { sh.hover = -1; show(-1); });
    host.onkeydown = (e) => {
      const keys = { ArrowLeft: -1, ArrowRight: 1, Home: -1e9, End: 1e9 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      sh.hover = Math.max(0, Math.min(n - 1, (sh.hover < 0 ? n - 1 : sh.hover) + keys[e.key]));
      show(sh.hover);
    };
    host.onblur = () => { sh.hover = -1; show(-1); };
    show(sh.hover < n ? sh.hover : -1);
    if (src) src.textContent = d.source + ' · ' + d.interval + ' bars · ' + stamp(d.generated);
    paintStats(m);
  }

  function paintStats(m) {
    const box = $('#shStats');
    if (!box) return;
    const q = quoteFor(sh.sym);
    const d = m && m.d;
    const rows = [];
    const px = (v) => fmtPx(q, v);
    if (d) {
      const nm = d.name && d.name.toUpperCase() !== sh.sym.toUpperCase() ? d.name : q && q.label !== q.symbol ? q.label : '';
      $('#shName').textContent = [nm, d.exchange].filter(Boolean).join(' · ');
    }
    if (q && q.prev) rows.push(['Previous close', px(q.prev)]);
    if (d && d.dayLow && d.dayHigh) rows.push(["Day's range", px(d.dayLow) + ' – ' + px(d.dayHigh)]);
    if (d && d.yearLow && d.yearHigh) rows.push(['52-week range', px(d.yearLow) + ' – ' + px(d.yearHigh)]);
    if (d && d.volume) rows.push(['Volume', fmtVol(d.volume)]);
    if (m) rows.push([RANGE_LIST.find((r) => r[0] === sh.range)[1] + ' change', pctTxt((m.pts[m.pts.length - 1][1] / m.base - 1) * 100)]);
    box.innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  }

  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('.sh-close')) { sheet.close(); return; }
    const r = e.target.closest('[data-range]');
    if (r && r.dataset.range !== sh.range) {
      sh.range = r.dataset.range;
      sh.hover = -1;
      $$('.sh-ranges button', sheet).forEach((b) => { const onNow = b === r; b.classList.toggle('on', onNow); b.setAttribute('aria-pressed', String(onNow)); });
      loadChart();
    }
  });
  sheet.addEventListener('close', () => {
    clearTimeout(sh.timer);
    sh.seq++;
    const back = sh.opener;
    sh.opener = null;
    if (back && back.isConnected && !back.closest('[aria-hidden="true"]') && typeof back.focus === 'function') back.focus({ preventScroll: true });
  });
  let sheetWidth = 0;
  window.addEventListener('resize', () => {
    if (!sheet.open || sheet.clientWidth === sheetWidth) return;
    sheetWidth = sheet.clientWidth;
    drawSheetChart();
  });

  // ───────────────────────── Thesis board ─────────────────────────
  // The names I have worked on, coloured by today's move, each with where it stands against my
  // own numbers. Equal tiles: this is about my calls, not market size.
  const BOARD = [
    { key: 'stryker', title: 'Stryker and the peers in my DCF' },
    { key: 'traded', title: 'Traded in my simulated book' },
    { key: 'markets', title: 'Markets' }
  ];
  const HEAT_FULL = 3; // a 3% move gets the strongest colour
  function tileState(sym) {
    const q = quoteFor(sym);
    const c = coverage[sym];
    const pct = q ? Number(q.pct) : 0;
    const strength = q ? Math.min(1, Math.abs(pct) / HEAT_FULL) : 0;
    const heat = q && Math.abs(pct) >= 0.01 ? `--heat:${Math.round(8 + strength * 47)}%;--heat-c:var(--${pct >= 0 ? 'up' : 'down'})` : '--heat:0%;--heat-c:var(--panel-2)';
    let thesis = '';
    if (c && c.anchor && q) {
      const gap = (shownPrice(q) / c.anchor.price - 1) * 100;
      thesis = `${gap >= 0 ? '+' : '−'}${Math.abs(gap).toFixed(1)}% vs ${c.anchor.label}`;
    } else if (c) thesis = c.role;
    const chg = q ? (q.kind === 'yield' ? (q.change >= 0 ? '+' : '−') + Math.abs(q.change * 100).toFixed(1) + ' bp' : pctTxt(pct)) : '';
    const label = [sym, q && q.label !== q.symbol ? q.label : '', q ? fmtPx(q, q.price) + ', ' + chg + ' today' : 'no price right now',
      q && q.ext ? (q.ext.session === 'post' ? 'after hours ' : 'pre-market ') + fmtNum(q.ext.price, 2) : '', thesis].filter(Boolean).join(', ') + '. Open the day chart.';
    return { heat, chg, px: q ? fmtPx(q, q.price) : '—', thesis, label, read: !!c };
  }
  function boardTile(sym) {
    const t = tileState(sym);
    return `<button type="button" class="tile${t.read ? ' has-read' : ''}" data-sheet="${esc(sym)}" style="${t.heat}" aria-label="${esc(t.label)}">
      <span class="tile-top"><span class="tile-sym">${esc(sym)}</span><span class="tile-chg">${esc(t.chg)}</span></span>
      <span class="tile-px">${esc(t.px)}</span>
      ${t.thesis ? `<span class="tile-thesis">${esc(t.thesis)}</span>` : ''}
      <svg class="tile-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><line/><polyline/></svg>
    </button>`;
  }
  // The tiles are built once; after that, a price change only rewrites the text and colour that
  // moved. They are rebuilt only when the set of symbols changes.
  let boardKey = '';
  const setText = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
  // A number that changes rolls only the digits that changed, upward for a rise and downward for a fall.
  // With reduced motion, or when the text changes length, it is simply replaced.
  function rollText(el, v, up) {
    if (!el || el.textContent === v) return;
    const old = el.textContent;
    if (still.matches || !old || old.length !== v.length) { el.textContent = v; return; }
    el.innerHTML = Array.from(v).map((ch, i) => (ch !== old[i] && /\d/.test(ch) ? `<span class="roll-${up ? 'up' : 'down'}">${ch}</span>` : esc(ch))).join('');
  }
  function renderBoard(went) {
    const host = $('#boardBody');
    const markets = quotes().filter((q) => q.label === q.symbol).map((q) => q.symbol);
    const groups = BOARD.map((b) => [b, b.key === 'markets' ? markets : Object.keys(coverage).filter((s) => coverage[s].group === b.key)]).filter((g) => g[1].length);
    const key = groups.map((g) => g[0].key + ':' + g[1].map((sym) => sym + (tileState(sym).thesis ? '+' : '')).join(',')).join('|');
    if (key !== boardKey) {
      boardKey = key;
      const focused = document.activeElement && document.activeElement.closest && document.activeElement.closest('#boardBody [data-sheet]');
      const keep = focused ? focused.dataset.sheet : null;
      host.innerHTML = groups.map(([b, syms]) => `<div class="board-group bg-${b.key}"><h3>${esc(b.title)}</h3><div class="tiles">${syms.map(boardTile).join('')}</div></div>`).join('');
      if (keep) { const el = host.querySelector('[data-sheet="' + CSS.escape(keep) + '"]'); if (el) el.focus({ preventScroll: true }); }
    } else {
      host.querySelectorAll('.tile').forEach((el) => {
        const t = tileState(el.dataset.sheet);
        if (el.getAttribute('style') !== t.heat) el.setAttribute('style', t.heat);
        if (el.getAttribute('aria-label') !== t.label) el.setAttribute('aria-label', t.label);
        const dir = went && went[el.dataset.sheet];
        if (dir) {
          rollText(el.querySelector('.tile-chg'), t.chg, dir === 'flash-up');
          rollText(el.querySelector('.tile-px'), t.px, dir === 'flash-up');
          if (!still.matches) { el.classList.remove('flash-up', 'flash-down'); void el.offsetWidth; el.classList.add(dir); }
        } else {
          setText(el.querySelector('.tile-chg'), t.chg);
          setText(el.querySelector('.tile-px'), t.px);
        }
        setText(el.querySelector('.tile-thesis'), t.thesis);
      });
    }
    const list = quotes();
    const meta = list.length ? '<span class="bm-scale">Day change, full colour at ±' + HEAT_FULL + '% · </span>' + esc(stamp(list.map((q) => q.time).sort().pop())) : 'Prices not available right now';
    const metaEl = $('#boardMeta');
    if (metaEl.innerHTML !== meta) metaEl.innerHTML = meta;
    drawSparks();
  }

  // Each tile's day as a small line: one request to the relay's /spark draws them all. Asked for when the board
  // first comes into view, then every five minutes while the market is open and the page is showing.
  let sparks = null, sparkAt = 0, sparkBusy = false, sparkTries = 0;
  function drawSparks() {
    if (!sparks) return;
    $$('#boardBody .tile-spark').forEach((svg) => {
      const d = sparks[svg.closest('.tile').dataset.sheet];
      if (!d || !d.points || d.points.length < 2) return;
      const stamp = d.points.length + ':' + d.points[d.points.length - 1].join(',');
      if (svg.dataset.at === stamp) return;
      const ys = d.points.map((q) => q[1]), base = d.base || ys[0], lo = Math.min(base, ...ys), hi = Math.max(base, ...ys), Y = (v) => (22 - (v - lo) / (hi - lo || 1) * 20).toFixed(1);
      const span = d.session && d.session.end > d.session.start ? [d.session.start, d.session.end] : [d.points[0][0], d.points[d.points.length - 1][0]];
      const X = (t) => (Math.max(0, Math.min(1, (t - span[0]) / (span[1] - span[0] || 1))) * 100).toFixed(1);
      const ln = svg.querySelector('line'), pl = svg.querySelector('polyline');
      ln.setAttribute('x1', 0); ln.setAttribute('x2', 100); ln.setAttribute('y1', Y(base)); ln.setAttribute('y2', Y(base));
      pl.setAttribute('points', d.points.map((q) => X(q[0]) + ',' + Y(q[1])).join(' '));
      if (!svg.dataset.at && !still.matches) svg.classList.add('draw');   // the first time, the line draws itself in
      svg.dataset.at = stamp;
    });
    holo.sync();
  }
  function loadSparks() {
    if (!RELAY || sparkBusy || document.hidden) return;
    if (sparks && (Date.now() - sparkAt < 5 * 60 * 1000 || $('#session').dataset.state !== 'open')) return;
    sparkBusy = true;
    fetch(RELAY + '/spark', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (d && d.items) { sparks = d.items; sparkAt = Date.now(); sparkTries = 0; drawSparks(); } })
      // The relay fails now and then. With no lines yet the tiles have no hologram, so ask again soon: after 2, 4, 8 and 16 seconds.
      .catch(() => { if (!sparks && sparkTries < 4) setTimeout(loadSparks, 2000 * 2 ** sparkTries++); })
      .finally(() => { sparkBusy = false; });
  }
  if ('IntersectionObserver' in window) new IntersectionObserver((en) => { if (en[0].isIntersecting) loadSparks(); }).observe($('#boardBody'));
  setInterval(() => { const b = $('#boardBody').getBoundingClientRect(); if (b.bottom > 0 && b.top < window.innerHeight) loadSparks(); }, 60 * 1000);

  // ───────────────────────── Hologram charts ─────────────────────────
  // Press a tile and its day line lifts off the board as a curved wall of light standing on a ring. Drag turns
  // it, a flick spins it, and the pointer runs a bead along it to read price and time. Green is above the
  // previous close, red below. It draws the lines the board already has, so it asks the network for nothing,
  // and its animation runs only while a chart is open.
  const holo = (() => {
    const board = $('#board'), tiles = $('#boardBody'), box = $('#holo'), cv = $('#holoC'), c = cv.getContext && cv.getContext('2d');
    if (!c || !window.requestAnimationFrame) return { open: () => false, sync() {} };
    const pxEl = $('#holoPx'), atEl = $('#holoAt');
    const N = 97, ARC = 2.5, TAU = Math.PI * 2, FLOOR = -16;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
    const ny = (sec) => nyTime(sec, { hour: 'numeric', minute: '2-digit' });
    const change = (v) => (data.yield ? signed((v - data.base) * 100) + ' bp' : pctTxt((v / data.base - 1) * 100));

    // The day of one symbol, from the lines the board has already fetched.
    function dayOf(sym) {
      const d = sparks && sparks[sym];
      if (!d || !d.points || d.points.length < 2) return null;
      const p = d.points, s = d.session && d.session.end > d.session.start ? [d.session.start, d.session.end] : [p[0][0], p[p.length - 1][0]], q = quoteFor(sym);
      const base = d.base || p[0][1];
      // Bitcoin never closes: its line starts at midnight UTC, while its tile shows the change over 24 hours.
      return { sym, p, s, base, up: p[p.length - 1][1] >= base, yield: !!q && q.kind === 'yield', since: sym === 'Bitcoin' ? 'since midnight UTC' : 'vs previous close' };
    }

    let tile = null, data = null, from = null, to = null, cur = null, morph = 1;
    let k = 0, kv = 0, leaving = false, seen = 0;            // k: 0 flat in the tile, 1 fully up. seen: how much of the line has been drawn
    let yaw = 0, vy = 0, tilt = 0, vt = 0;                   // turning, with momentum
    let bead = 0, beadAt = 0, hover = false, drag = null;
    let hours = [], font = '';
    let raf = 0, last = 0, clock = 0, bits = [], S = null, col = null, light = false;

    // A day line as N evenly spaced samples, so one line can melt into another. Heights run 0 to 1.
    function shape(d) {
      const ys = d.p.map((q) => q[1]), lo = Math.min(d.base, ...ys), hi = Math.max(d.base, ...ys), w = hi - lo || 1, span = d.s[1] - d.s[0];
      const t0 = d.p[0][0], t1 = d.p[d.p.length - 1][0], a = [], v = [];
      for (let i = 0, j = 0; i < N; i++) {
        const t = t0 + (t1 - t0) * i / (N - 1);
        while (j < d.p.length - 2 && d.p[j + 1][0] < t) j++;
        const p = d.p[j], q = d.p[j + 1];
        a.push((t - d.s[0]) / span); v.push((mix(p[1], q[1], clamp((t - p[0]) / (q[0] - p[0] || 1), 0, 1)) - lo) / w);
      }
      return { a, v, base: (d.base - lo) / w };
    }
    function colours() {
      const css = getComputedStyle(document.documentElement), rgb = (n) => { const h = css.getPropertyValue(n).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(','); };
      col = { up: rgb('--up'), down: rgb('--down'), text: rgb('--text'), muted: rgb('--muted'), panel: rgb('--panel') };
      light = document.documentElement.dataset.theme === 'light';
    }

    function ticks(d) {
      const span = d.s[1] - d.s[0], hop = span > 43200 ? 4 : span > 25000 ? 2 : 1;
      hours = [];
      for (let t = Math.ceil(d.s[0] / 3600) * 3600, n = 0; t <= d.s[1]; t += 3600, n++) hours.push([(t - d.s[0]) / span, n % hop ? '' : ny(t).replace(':00', '')]);
      font = '10.5px ' + getComputedStyle(tile).fontFamily;
    }

    // Where the stage goes: above the tile if there is room between the bars, otherwise on the side with more.
    // On opening, the page scrolls a little if that makes it fit; on a short screen the wall is lower as well.
    function place(opening) {
      const b = board.getBoundingClientRect(), t = tile.getBoundingClientRect(), sp = $('.tile-spark', tile).getBoundingClientRect();
      const vw = document.documentElement.clientWidth, w = Math.min(600, vw - 12), th = t.height, full = Math.min(165, w * 0.36);
      // The top of the headlines along the foot, wherever the scroll has slid them. On a phone they scroll with the page.
      const news = $('#newsRibbon'), foot = getComputedStyle(news).position === 'fixed' ? news.getBoundingClientRect().top : window.innerHeight;
      const room = [t.top - $('.topbar').getBoundingClientRect().bottom, foot - t.bottom];
      const need = [full + 222, full + 262], above = room[0] >= need[0] || need[0] - room[0] <= need[1] - room[1], side = above ? 0 : 1;
      const short = Math.max(0, need[side] - room[side]), move = opening ? Math.min(short, Math.max(0, room[1 - side] - 8)) : 0;
      if (move > 2) window.scrollBy({ top: above ? -move : move, behavior: still.matches ? 'auto' : 'smooth' });
      const H = full - clamp(opening ? short - move : S ? S.full - S.H : 0, 0, full * 0.45), cy = above ? H + 98 : th + H + 106, h = above ? cy + 124 + th : cy + 112;
      const left = clamp(t.left + t.width / 2 - w / 2, 6, vw - w - 6), top = above ? t.bottom - h : t.top;
      box.style.cssText = `left:${left - b.left - board.clientLeft}px;top:${top - b.top - board.clientTop}px;width:${w}px;height:${h}px;--holo-top:${above ? 4 : th + 10}px`;
      board.style.setProperty('--lit', `var(--${data.up ? 'up' : 'down'})`);
      $('#desk').classList.toggle('dimmed', top < $('.intro').getBoundingClientRect().bottom);   // the lights go down on whatever it floats over
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr; cv.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = { w, h, above, cx: w / 2, cy, R: Math.min(205, w * 0.39), H, full, tx: t.left + t.width / 2 - left, ty: sp.top + sp.height / 2 - top, tw: t.width, sl: sp.left - left, st: sp.top - top, sw: sp.width, sh: sp.height };
    }

    // One point of the wall: angle in the arc (0 to 1), height, radius. Gives screen x, y and how near it is.
    function at(a, y, r) {
      const f = (a - 0.5) * ARC + yaw, X = r * Math.sin(f), Z = r * Math.cos(f), p = 0.3 + tilt, s = 820 / (820 - Z * Math.cos(p) - y * Math.sin(p));
      return [S.cx + X * s, S.cy + (Z * Math.sin(p) - y * Math.cos(p)) * s, Math.cos(f)];
    }
    // The same point while it is still on its way up from the tile's own little line.
    function rise(a, v, y, r) {
      const p = at(a, y, r);
      if (k === 1) return p;
      return [mix(S.sl + a * S.sw, p[0], k), mix(S.st + (22 - v * 20) / 24 * S.sh, p[1], k), p[2]];
    }

    function draw() {
      const { w, h } = S, on = clamp(k, 0, 1), glow = light ? 'source-over' : 'lighter', lit = data.up ? col.up : col.down;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, h);
      // A soft patch of the panel colour keeps the chart readable over whatever it floats on.
      c.save(); c.translate(S.cx, S.cy - 45); c.scale(1, 0.56);
      let g = c.createRadialGradient(0, 0, 40, 0, 0, w * 0.5);
      g.addColorStop(0, `rgba(${col.panel},${0.95 * on})`); g.addColorStop(0.8, `rgba(${col.panel},${0.9 * on})`); g.addColorStop(1, `rgba(${col.panel},0)`);
      c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore();

      // Beam: from the tile up to the ring the chart stands on.
      const flick = still.matches ? 1 : 0.92 + 0.08 * Math.sin(clock * 23) * Math.sin(clock * 7.3), L = at(0.5 - (Math.PI / 2 + yaw) / ARC, FLOOR, S.R), Q = at(0.5 + (Math.PI / 2 - yaw) / ARC, FLOOR, S.R);
      g = c.createLinearGradient(0, S.ty, 0, S.cy);
      g.addColorStop(0, `rgba(${lit},${(light ? 0.3 : 0.4) * on * flick})`); g.addColorStop(1, `rgba(${lit},0.03)`);
      c.globalCompositeOperation = glow; c.fillStyle = g;
      c.beginPath(); c.moveTo(S.tx - S.tw * 0.42, S.ty); c.lineTo(S.tx + S.tw * 0.42, S.ty); c.lineTo(Q[0], Q[1]); c.lineTo(L[0], L[1]); c.fill();

      // The ring, with a tick for each hour of the session.
      const ring = (r, al, lw) => { c.beginPath(); for (let i = 0; i <= 72; i++) { const p = at(i / 72 * TAU / ARC, FLOOR, r); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } c.strokeStyle = `rgba(${lit},${al * on})`; c.lineWidth = lw; c.stroke(); };
      ring(S.R, 0.6, 1.4); ring(S.R * 1.07, 0.22, 1); ring(S.R * 0.6, 0.12, 1);
      c.globalCompositeOperation = 'source-over'; c.font = font; c.textAlign = 'center';
      for (const [a, name] of hours) {
        const p = at(a, FLOOR, S.R), q = at(a, FLOOR, S.R * 1.07), al = clamp(p[2] + 0.35, 0, 1) * on;
        c.strokeStyle = `rgba(${col.muted},${al})`; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
        if (name && p[2] > 0.25) { const m = at(a, FLOOR, S.R * 1.17); c.fillStyle = `rgba(${col.muted},${al})`; c.fillText(name, m[0], m[1] + 4); }
      }

      // The wall: panes between the line and yesterday's close, far ones first.
      const top = [], foot = [], inn = [], H = S.H;
      for (let i = 0; i < N; i++) {
        const a = cur.a[i], v = cur.v[i];
        top.push(rise(a, v, v * H, S.R)); foot.push(rise(a, cur.base, cur.base * H, S.R)); inn.push(rise(a, v, v * H, S.R - 18));
      }
      const upto = Math.floor(seen * (N - 1)), order = [];
      for (let i = 0; i < upto; i++) order.push(i);
      order.sort((x, y) => top[x][2] - top[y][2]);
      c.globalCompositeOperation = glow;
      for (const i of order) {
        const p = top[i], q = top[i + 1], b = foot[i], d = foot[i + 1], m = inn[i], n = inn[i + 1], near = 0.45 + 0.55 * clamp((p[2] + 1) / 2, 0, 1);
        const rgb = (cur.v[i] + cur.v[i + 1]) / 2 >= cur.base ? col.up : col.down, quad = (A, B, C, D, al) => { c.fillStyle = `rgba(${rgb},${al * near})`; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(D[0], D[1]); c.fill(); };
        quad(p, q, d, b, (i % 2 ? 0.24 : 0.3) * flick);
        quad(p, q, n, m, 0.5);
        c.strokeStyle = `rgba(${rgb},${0.28 * near})`; c.lineWidth = 7; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
        c.strokeStyle = light ? `rgba(${rgb},${near})` : `rgba(${col.text},${0.95 * near})`; c.lineWidth = 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
      }
      // Yesterday's close, dotted along the wall.
      c.globalCompositeOperation = 'source-over'; c.setLineDash([2, 4]); c.strokeStyle = `rgba(${col.text},${0.55 * on})`; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i <= 40; i++) { const p = rise(i / 40, cur.base, cur.base * H, S.R); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }
      c.stroke(); c.setLineDash([]);

      // The bead, with a drop line to the ring. While the line is first drawn, the bead leads it.
      const bp = beadPos();
      if (bp) {
        const f = at(bp.a, FLOOR, S.R);
        c.strokeStyle = `rgba(${col.text},${0.5 * on})`; c.beginPath(); c.moveTo(bp.p[0], bp.p[1]); c.lineTo(f[0], f[1]); c.stroke();
        g = c.createRadialGradient(bp.p[0], bp.p[1], 0, bp.p[0], bp.p[1], 18); g.addColorStop(0, `rgba(${lit},0.8)`); g.addColorStop(1, `rgba(${lit},0)`);
        c.fillStyle = g; c.beginPath(); c.arc(bp.p[0], bp.p[1], 18, 0, TAU); c.fill();
        c.fillStyle = `rgb(${light ? col.panel : col.text})`; c.strokeStyle = `rgb(${lit})`; c.lineWidth = 2; c.beginPath(); c.arc(bp.p[0], bp.p[1], 5, 0, TAU); c.fill(); c.stroke();
      }
      c.globalCompositeOperation = glow;
      for (const s of bits) { c.fillStyle = `rgba(${s.c},${s.life})`; c.fillRect(s.x, s.y, 2.2, 2.2); }
    }
    function beadPos() {
      const a = seen < 1 ? mix(cur.a[0], cur.a[N - 1], seen) : beadAt, u = clamp((a - cur.a[0]) / (cur.a[N - 1] - cur.a[0]), 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(u)), v = mix(cur.v[i], cur.v[i + 1], u - i);
      return { a, p: rise(a, v, v * S.H, S.R) };
    }

    function frame(t) {
      const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; clock += dt;
      // Up and down on a spring; the line draws itself on the way.
      if (still.matches) { k = leaving ? 0 : 1; seen = 1; }
      else {
        const goal = leaving ? 0 : 1; kv += ((goal - k) * (leaving ? 190 : 120) - kv * (leaving ? 27 : 15)) * dt; k += kv * dt;
        if (Math.abs(goal - k) < 0.002 && Math.abs(kv) < 0.02) { k = goal; kv = 0; }
        if (!leaving && k > 0.5) seen = Math.min(1, seen + dt / 0.95);
      }
      if (leaving && k <= 0.02) return shut();
      if (morph < 1) { morph = still.matches ? 1 : Math.min(1, morph + dt / 0.45); const e = 1 - Math.pow(1 - morph, 3); cur = { a: to.a.map((v, i) => mix(from.a[i], v, e)), v: to.v.map((v, i) => mix(from.v[i], v, e)), base: mix(from.base, to.base, e) }; }
      const goal = data.p[bead] ? (data.p[bead][0] - data.s[0]) / (data.s[1] - data.s[0]) : 1;
      beadAt = still.matches ? goal : mix(beadAt, goal, 1 - Math.exp(-dt * 26));
      if (!(drag && drag.turn)) {
        if (still.matches) { yaw = 0; vy = 0; tilt = 0; }
        else {
          yaw += vy * dt; vy *= Math.exp(-dt * 1.1);
          // Once it has run down, it swings round to face you and rocks gently there.
          if (Math.abs(vy) < 2.4) { const home = Math.round(yaw / TAU) * TAU + (hover || document.activeElement === cv && cv.matches(':focus-visible') ? 0 : 0.1 * Math.sin(clock * 0.8)); vy += ((home - yaw) * 11 - vy * 3.2) * dt; }
          vt += (-tilt * 60 - vt * 9) * dt; tilt += vt * dt;
        }
      }
      if (Math.abs(vy) > 8 && bits.length < 70 && !still.matches) for (let n = 0; n < 2; n++) { const i = Math.floor(Math.random() * N), p = at(cur.a[i], cur.v[i] * S.H, S.R); bits.push({ x: p[0], y: p[1], vx: vy * 16 * p[2] + (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, life: 0.9, c: cur.v[i] >= cur.base ? col.up : col.down }); }
      bits = bits.filter((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 170 * dt; s.life -= dt * 1.3; return s.life > 0; });
      draw();
      // With reduced motion nothing moves by itself, so one frame per change is enough.
      raf = still.matches && !leaving ? 0 : requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && tile && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    function read() {
      const q = data.p[bead], v = q[1];
      const price = fmtPx({ kind: data.yield ? 'yield' : 'price' }, v), moved = change(v);
      pxEl.innerHTML = `${esc(price)} <i class="${v >= data.base ? 'up' : 'down'}">${esc(moved)}</i>`;
      atEl.textContent = `${data.sym} · ${ny(q[0])} ET`; atEl.insertAdjacentHTML('beforeend', ` <em>${esc(data.since)}</em>`);
      cv.setAttribute('aria-valuenow', bead); cv.setAttribute('aria-valuetext', `${ny(q[0])} New York time, ${price}, ${moved} ${data.since.replace('vs', 'against the')}`);
    }
    // Opens the chart on a tile. False means there is no day line for it, and the caller opens the quote sheet instead.
    function open(el) {
      if (el === tile && !leaving) { close(); return true; }
      const day = dayOf(el.dataset.sheet);
      if (!day) { close(); return false; }
      const swap = tile && !leaving;
      if (tile) tile.classList.remove('lit');
      tile = el; data = day;
      colours(); ticks(data); to = shape(data);
      if (swap) { from = cur; morph = 0; seen = 1; vy = clamp(vy, -0.8, 0.8) + 0.6; }   // already up: melt into the new line with a slight nudge, well short of a free spin
      else { cur = from = to; morph = 1; k = 0; kv = 0; seen = 0; yaw = -0.9; vy = 0; tilt = 0; bits = []; }
      leaving = false; bead = data.p.length - 1; beadAt = swap ? beadAt : 1;
      box.hidden = false; box.classList.remove('leaving');
      place(true); read();
      board.classList.add('has-holo'); tile.classList.add('lit');
      cv.setAttribute('aria-label', data.sym + ' day chart. Left and right arrows move through the day, Shift with an arrow spins it, Escape closes it.');
      cv.setAttribute('aria-valuemax', data.p.length - 1);
      cv.focus({ preventScroll: true });
      wake();
      return true;
    }
    function close() { if (!tile || leaving) return; leaving = true; drag = null; box.classList.add('leaving'); box.classList.remove('is-drag'); board.classList.remove('has-holo'); $('#desk').classList.remove('dimmed'); if (box.contains(document.activeElement)) tile.focus({ preventScroll: true }); wake(); }
    function shut() { cancelAnimationFrame(raf); raf = 0; box.hidden = true; tile.classList.remove('lit'); tile = null; leaving = false; k = 0; }

    // The point of the day nearest the pointer, among the parts of the wall that face you.
    function nearest(x, y) {
      let best = -1, dist = 1e9;
      data.p.forEach((q, i) => { const a = (q[0] - data.s[0]) / (data.s[1] - data.s[0]), p = at(a, 0, S.R); if (p[2] < 0.05) return; const d = Math.abs(p[0] - x); if (d < dist) { dist = d; best = i; } });
      return best;
    }
    const spot = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const onWall = (x, y) => Math.abs(x - S.cx) < S.R * 1.3 && y > S.cy - S.H - 50 && y < S.cy + S.R * 0.5;
    const toBead = (i) => { if (i >= 0 && i !== bead) { bead = i; read(); } wake(); };

    cv.addEventListener('pointerdown', (e) => {
      if (e.button || !tile || leaving) return;
      const [x, y] = spot(e), b = beadPos().p, onBead = Math.hypot(x - b[0], y - b[1]) < (e.pointerType === 'mouse' ? 14 : 28);
      drag = { id: e.pointerId, x, y, x0: x, y0: y, t: e.timeStamp, turn: !onBead && onWall(x, y), bead: onBead, far: false };
      if (drag.turn || drag.bead) { cv.setPointerCapture(e.pointerId); if (drag.turn) { vy = 0; box.classList.add('is-drag'); } }
      wake();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!tile || leaving) return;
      const [x, y] = spot(e);
      if (drag && e.pointerId === drag.id) {
        if (Math.hypot(x - drag.x0, y - drag.y0) > 5) drag.far = true;
        if (drag.bead) return toBead(nearest(x, y));
        if (drag.turn) {
          const dt = Math.max(0.004, (e.timeStamp - drag.t) / 1000), dx = (x - drag.x) / (S.R * 0.9);
          yaw += dx; tilt = clamp(tilt + (y - drag.y) * 0.004, -0.25, 0.75); vy = mix(vy, clamp(dx / dt, -26, 26), 0.45);
          drag.x = x; drag.y = y; drag.t = e.timeStamp;
          return wake();
        }
        return;
      }
      if (e.pointerType !== 'mouse') return;
      hover = onWall(x, y); cv.classList.toggle('off', !hover);
      const b = beadPos().p; cv.classList.toggle('on-bead', hover && Math.hypot(x - b[0], y - b[1]) < 14);
      if (hover && seen === 1 && Math.abs(vy) < 3) toBead(nearest(x, y));
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, [x, y] = spot(e); drag = null; box.classList.remove('is-drag');
      if (e.type === 'pointerup' && !d.far) {
        if (d.turn) toBead(nearest(x, y));
        else if (!d.bead) { const el = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest('.tile')).find(Boolean); if (!el) close(); else if (!open(el)) openSheet(el.dataset.sheet, el); }   // a tap beside the chart goes to the tile underneath, or closes it
      }
      if (e.timeStamp - d.t > 90) vy = 0;   // held still before letting go: no throw
      wake();
    };
    cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
    cv.addEventListener('pointerleave', () => { if (hover && !drag) { hover = false; toBead(data ? data.p.length - 1 : -1); } });
    cv.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -1e9, End: 1e9 }[e.key];
      if (!step) return;
      e.preventDefault();
      if (e.shiftKey && Math.abs(step) === 1) { if (!still.matches) vy += step * 11; return wake(); }
      toBead(clamp(bead + step, 0, data.p.length - 1));
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    $('#holoX').addEventListener('click', close);
    $('#holoSheet').addEventListener('click', () => { const el = tile; close(); if (el) openSheet(el.dataset.sheet, el); });
    document.addEventListener('pointerdown', (e) => { if (tile && !box.contains(e.target) && !e.target.closest('#boardBody .tile')) close(); });
    addEventListener('resize', () => { if (tile) { place(); wake(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { if (!en[0].isIntersecting && tile) { close(); shut(); } }).observe(board);

    // Tiles lean toward the mouse.
    tiles.addEventListener('pointermove', (e) => {
      const el = e.pointerType === 'mouse' && e.target.closest('.tile'); if (!el) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.classList.add('lean');
      for (const [n, v] of [['--mx', x * 100 + '%'], ['--my', y * 100 + '%'], ['--ry', (x - 0.5) * 16 + 'deg'], ['--rx', (0.5 - y) * 16 + 'deg']]) tiles.style.setProperty(n, v);
    });
    tiles.addEventListener('pointerout', (e) => { const el = e.target.closest('.tile'); if (el && !el.contains(e.relatedTarget)) el.classList.remove('lean'); });

    // Called when the board is redrawn, new day lines arrive or the theme changes. An open chart takes on the new
    // line, and its tile is found again if the board was rebuilt.
    function sync() {
      if (!tile || leaving) return;
      if (!tile.isConnected) {
        const el = $$('.tile', tiles).find((x) => x.dataset.sheet === data.sym);
        if (!el) { close(); return; }
        tile = el; tile.classList.add('lit'); place();
      }
      colours();
      const day = dayOf(data.sym);
      if (day && (day.p !== data.p || day.yield !== data.yield)) {
        const latest = bead === data.p.length - 1;
        from = cur; to = shape(day); morph = 0; data = day;
        bead = latest ? day.p.length - 1 : Math.min(bead, day.p.length - 1);
        board.style.setProperty('--lit', `var(--${day.up ? 'up' : 'down'})`);
        cv.setAttribute('aria-valuemax', day.p.length - 1);
        ticks(day); read();
      }
      wake();
    }
    return { open, sync };
  })();

  // ───────────────────────── Hero hoop ─────────────────────────
  // A ring of today's names hung on the identity card. On a wide card it wraps the lower-left corner at
  // 35°; on a narrow one it hangs level over the top edge, seen from below. The ring is a rigid ellipse: its near side floats over
  // the card and its far side passes behind it, drawn in a layer under the card. Names sit in loose rows,
  // sized by the day's move; mine are amber. Hover or tap one and it lights up and holds still; click and
  // it opens the quote sheet; drag the ring and it coasts. Nothing here asks the network for anything.
  const hoop = (() => {
    const card = $('#hero');
    if (!card || !window.requestAnimationFrame) return { sync() {} };
    const intro = card.parentNode, text = $('.intro-text', card), grip = $('#hoopGrip');
    const back = $('.hoop-back', card), front = $('.hoop-front', card), sB = $('.hoop-scene', back), sF = $('.hoop-scene', front);
    const SHORT = { 'S&P 500': 'SPX', Nasdaq: 'COMP', Dow: 'DJIA', 'Russell 2000': 'RUT', 'US 10Y': 'US10Y', Gold: 'GOLD', 'WTI crude': 'WTI', Bitcoin: 'BTC' };
    const mine = (sym) => { const c = coverage[sym]; return !!c && (c.group === 'traded' || !!c.anchor); };
    const M = 90, NT = 160, CRUISE = 26, LIFT = 8, EYE = 1250;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const norm = (a) => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
    const narrow = window.matchMedia('(max-width: 900px)');
    // On for everyone. Opening the page with ?hoop=0 turns it off for that browser (remembered) and gives the hero
    // as it was before the hoop; ?hoop=1 turns it back on.
    let trial = true;
    try {
      const want = new URLSearchParams(location.search).get('hoop');
      if (want === '0') localStorage.setItem('hoop', '0'); else if (want === '1') localStorage.removeItem('hoop');
      trial = localStorage.getItem('hoop') !== '0';
    } catch (e) {}
    let G = null, items = [], key = '', builtAt = 0, travel = 0, vel = 0, target = 0, last = 0, raf = 0, seen = true, dragging = false;
    let spin = 0, panels = [];         // how fast the ring is being turned, and its panels

    // Which hoop this card gets. Wide: round the lower-left corner. Otherwise level over the top edge, with smaller names on a phone;
    // its lean k is turned round there, so you look up at it: the near side arches and the far side shows beneath.
    function shape() {
      const w = card.clientWidth;
      if (!narrow.matches && w >= 900) return { kind: 'corner', ang: 35, rows: 3, row: 30, fs: [13, 25], gap: 14, D: 110, k: 0.6, K: 40 };
      // As deep as it is wide on a phone, and deep enough anywhere that names swing round the ends instead of snapping.
      const small = w < 560, D = Math.min(w / 2 + 5, 210);
      return { kind: 'top', ang: 0, rows: 3, row: small ? 25 : 28, fs: small ? [11, 16] : [12, 21], gap: small ? 6 : 14, D, k: (small ? -21 : -26) / D, K: small ? 36 : 48, under: small ? 85 : 100 };
    }

    // Card space: x right, y down, z toward the reader. d runs along the band, n across it. The ring is an
    // ellipse in the d–z plane (half-length a, depth D) leaning by k, with square ends that clear the card.
    function geometry(S) {
      const w = card.clientWidth, h = card.clientHeight, t = S.ang * Math.PI / 180;
      const d = [Math.cos(t), -Math.sin(t), 0], n = [Math.sin(t), Math.cos(t), 0];
      const W = 10 + S.rows * S.row, c0 = S.kind === 'corner' ? Math.max(20, Math.min(146, h * Math.cos(t) - 0.6 * W)) : 6 - W / 2 - S.under - (W / 2 - S.k * S.D - S.under) * EYE / (EYE + S.D);   // capped, so a tall card does not grow the hoop and squeeze its own text. Level: only the far side's lower edge dips behind the card
      let uT = S.ang ? -1e9 : w, uB = S.ang ? 1e9 : 0;
      for (let i = 0; S.ang && i <= 20; i++) {
        const o = c0 + W * i / 20;
        uB = Math.min(uB, Math.max(-o * n[0] / d[0], (h - o * n[1]) / d[1]));
        uT = Math.max(uT, Math.min((w - o * n[0]) / d[0], -o * n[1] / d[1]));
      }
      uT += 5; uB -= 5;
      const a = (uT - uB) / 2, tab = new Float32Array(NT + 1);
      let L = 0, q = null;
      for (let i = 0; i <= NT; i++) {
        const f = i / NT * 2 * Math.PI, c = [a * Math.cos(f), S.D * Math.sin(f)];
        if (q) L += Math.hypot(c[0] - q[0], (c[1] - q[1]) * Math.hypot(1, S.k));
        tab[i] = L; q = c;
      }
      const uc = (uT + uB) / 2, mid = add(mul(n, c0 + W / 2), mul(d, uc));
      const top = S.kind === 'top', eye = top ? [w / 2, c0 + W / 2 + S.under] : [Math.min(w * 0.3, 360), h * 0.72];   // the point on the card the viewer is level with
      G = { S, w, h, d, n, W, c0, a, uc, tab, L, eye, near: top ? EYE / (EYE - S.D) : 1, rowH: (W - 10) / S.rows, rows: [], mid: [mid[0] + M, mid[1] + M, 0] };
    }
    // A point on the ring: o is the distance across the band, f the angle (0 to π is the near side).
    function at(o, f) {
      const z = G.S.D * Math.sin(f), p = add(mul(G.n, o + G.S.k * z), mul(G.d, G.uc + G.a * Math.cos(f)));
      return [p[0] + M, p[1] + M, z];
    }
    // The same by distance s along the ring, with the direction of travel T and the outward normal N.
    function along(o, s) {
      s = ((s % G.L) + G.L) % G.L;
      let lo = 0, hi = NT;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (G.tab[m] <= s) lo = m; else hi = m; }
      const f = (lo + (s - G.tab[lo]) / (G.tab[hi] - G.tab[lo])) / NT * 2 * Math.PI, cf = Math.cos(f), sf = Math.sin(f);
      const T = norm(add(add(mul(G.d, -G.a * sf), [0, 0, G.S.D * cf]), mul(G.n, G.S.k * G.S.D * cf)));
      return { pos: at(o, f), T, N: norm(cross(G.n, T)) };
    }
    // A flat w × h element centred on pos, reading along -T and facing N.
    function m3(pos, T, N, w, h, sc) {
      const X = mul(T, -sc), Y = mul(cross(N, mul(T, -1)), sc), o = add(add(pos, mul(X, -w / 2)), mul(Y, -h / 2));
      return `matrix3d(${X[0]},${X[1]},${X[2]},0,${Y[0]},${Y[1]},${Y[2]},0,${N[0]},${N[1]},${N[2]},0,${o[0].toFixed(2)},${o[1].toFixed(2)},${o[2].toFixed(2)},1)`;
    }

    // Make room for the hoop: the card drops so the far side clears the nav, steps in so the screen edge
    // does not cut it, and the text moves beside it (corner) or below it (top).
    function fit() {
      let minX = 0, minY = 0, maxX = 0, maxY = 0, lowest = -1e9;
      for (let i = 0; i <= 80; i++) [G.c0, G.c0 + G.W].forEach((o) => {
        const p = at(o, i / 80 * 2 * Math.PI);
        if (G.S.kind === 'top') { p[1] = M + G.eye[1] + (p[1] - M - G.eye[1]) * EYE / (EYE - p[2]); if (i <= 40) lowest = Math.max(lowest, p[1] - M); }   // as seen, not as built
        minX = Math.min(minX, p[0] - M); minY = Math.min(minY, p[1] - M);
        if (i <= 40) { maxX = Math.max(maxX, p[0] - M); maxY = Math.max(maxY, p[1] - M); }
      });
      G.S.seen = [minY, lowest];
      card.style.marginTop = Math.ceil(-minY + 5) + 'px';
      if (G.S.kind === 'corner') {
        card.style.marginLeft = -minX > 22 ? Math.ceil(-minX - 22) + 'px' : '';
        text.style.paddingLeft = Math.round(maxX + 30) + 'px';
        intro.style.setProperty('--hoop-x', Math.round(maxX + 30) + 'px');
        // The readout fills the corner the hoop leaves. Find the hoop's outer edge on the card, then the largest
        // size at which the readout's lines (which shorten downwards) still stop short of it, and how long the
        // bar and the day line can run at their own height.
        const edge = Array.from({ length: 41 }, (_, i) => { const q = at(G.c0, i / 40 * Math.PI); return [q[0] - M, q[1] - M]; });
        const free = (y) => { let x = maxX; for (let i = 0; i < 40; i++) { const a = edge[i], b = edge[i + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) x = Math.min(x, a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } return x - 18; };
        const lines = [[176, 50], [152, 70], [112, 92], [112, 108]];   // right end and bottom of each line at normal size
        let k = 0.9; while (k < 1.7 && lines.every(([x, y]) => 20 + (k + 0.05) * x <= free(15 + (k + 0.05) * y))) k += 0.05;
        read.style.zoom = k.toFixed(2);
        read.style.setProperty('--hr-w', Math.round(Math.max(96, Math.min(230, (free(15 + k * 108) - 20) / k))) + 'px');
      } else { read.style.zoom = ''; read.style.removeProperty('--hr-w'); }
    }
    function unfit() {
      card.style.marginTop = card.style.marginLeft = text.style.paddingLeft = text.style.paddingTop = '';
      intro.classList.remove('hoop-corner');
    }

    const parts = (q) => { const p = quoteParts(q); return { code: SHORT[q.symbol] || q.symbol, up: p.up, val: p.val, chg: (p.up ? '+' : '−') + p.chg }; };
    function fill(it) {
      const q = quoteFor(it.sym);
      if (!q) return;
      const p = parts(q), sig = p.val + p.chg;
      if (sig === it.sig) return;
      it.sig = sig;
      const arrow = it.el.querySelector('.hi-s i');
      arrow.className = p.up ? 'up' : 'down'; arrow.textContent = p.up ? '▲' : '▼';
      it.el.setAttribute('aria-label', `${p.code}${q.label !== q.symbol ? ' ' + q.label : ''}, ${p.val}, ${p.up ? 'up' : 'down'} ${p.chg.slice(1)} today. Open the quote sheet.`);
    }

    function build() {
      sB.innerHTML = ''; sF.innerHTML = ''; items = []; panels = []; ta = tb = va = vb = 0; tilted = false; unfit();
      const qs = quotes().filter((q) => Number(q.price) > 0);
      const on = trial && qs.length >= 6;
      card.classList.toggle('has-hoop', on); grip.hidden = !on; read.hidden = !on;
      if (!on) { G = null; clearTimeout(rTimer); return; }
      const S = shape();
      intro.classList.toggle('hoop-corner', S.kind === 'corner');
      // In the corner layout the readout sits in the card's top-left corner; otherwise it is a strip above the text.
      if (S.kind === 'corner') { if (read.parentNode !== card) card.insertBefore(read, text); } else if (read.parentNode !== text) text.insertBefore(read, text.firstChild);
      // The card's size depends on where the text goes, which depends on the hoop: settle it in a few passes.
      for (let i = 0; i < 4; i++) { geometry(S); fit(); if (card.clientWidth === G.w && Math.abs(card.clientHeight - G.h) < 2) break; }
      geometry(S);
      [back, front].forEach((el) => Object.assign(el.style, { left: -M + 'px', top: -M + 'px', width: G.w + 2 * M + 'px', height: G.h + 2 * M + 'px', perspective: EYE + 'px' }));

      // The ring: identical flat panels, so every seam meets. Edge-on panels glow brighter; the far side is dimmer.
      for (let i = 0; i < S.K; i++) {
        const f0 = i / S.K * 2 * Math.PI, f1 = (i + 1) / S.K * 2 * Math.PI, el = document.createElement('div'), near = Math.sin((f0 + f1) / 2) > 0;
        const A = at(G.c0, f0), X = [at(G.c0 + G.W, f0), A], Y = [at(G.c0, f1), A], N = norm(cross([X[0][0] - A[0], X[0][1] - A[1], X[0][2] - A[2]], [Y[0][0] - A[0], Y[0][1] - A[1], Y[0][2] - A[2]]));
        el.className = 'hoop-panel';
        el.style.setProperty('--lit', ((near ? 1 : 0.42) * (0.7 + 0.3 * (1 - Math.abs(N[2])))).toFixed(3));
        (near ? sF : sB).appendChild(el);
        panels.push({ el, f0, f1 });
      }
      panelsPaint();

      // The names. Each loose row is filled all the way round, so the ring is evenly covered, but every name
      // sits at its own height in the row and the gaps are uneven. Size is the day's move. The next name is
      // always the one whose nearest copy on the ring is furthest away. A fixed seed keeps the arrangement.
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const L = G.L, Wi = G.W - 10, rowH = Wi / S.rows, GAP = S.gap;
      const top = Math.max(0.01, ...qs.map((q) => Math.abs(Number(q.pct) || 0)));
      const make = (q) => {
        const p = parts(q), el = document.createElement('button');
        el.type = 'button'; el.tabIndex = -1; el.className = 'hoop-it' + (mine(q.symbol) ? ' mine' : '');
        el.style.setProperty('--fs', Math.round(S.fs[0] + (S.fs[1] - S.fs[0]) * Math.sqrt(Math.abs(Number(q.pct) || 0) / top)) + 'px');
        el.innerHTML = `<span class="hi-s">${esc(p.code)}<i></i></span>`;
        sF.appendChild(el);
        return el;
      };
      const size = {};
      qs.forEach((q) => { const el = make(q); size[q.symbol] = [el.offsetWidth, el.offsetHeight]; el.remove(); });
      const placed = [];
      const arc = (a, b) => { const x = Math.abs(a - b) % L; return Math.min(x, L - x); };
      const far = (sym, s) => Math.min(L, ...placed.filter((p) => p.sym === sym).map((p) => arc(p.s, s)));
      const clear = (s, v, w, h) => placed.every((p) => arc(p.s, s) > (p.w + w) / 2 + 6 || v + h <= p.v + 1 || p.v + p.h <= v + 1);
      for (let r = 0; r < S.rows; r++) {
        const row = [], start = rnd() * L, n0 = placed.length;
        let cur = 0;
        for (;;) {
          const here = (q) => (start + cur + size[q.symbol][0] / 2) % L;
          const q = qs.map((x) => [far(x.symbol, here(x)) + rnd() * L * 0.04, x]).sort((x, y) => y[0] - x[0])[0][1];
          const w = size[q.symbol][0], h = size[q.symbol][1];
          if (cur + w + GAP > L) break;
          row.push({ q, w, h, at: cur });
          placed.push({ sym: q.symbol, s: here(q), v: -999, w: 0, h: 0 });
          cur += w + GAP * (0.45 + rnd() * 1.2);
        }
        placed.length = n0;
        const slip = (L - cur) / Math.max(1, row.length);   // what is left over is shared out, so the row closes evenly
        row.forEach((x, i) => {
          const s = (start + x.at + slip * i + x.w / 2) % L, mid = r * rowH + (rowH - x.h) / 2, slack = Math.max(2, (rowH - x.h) / 2 + 4);
          let v = mid;
          for (let t = 0; t < 8; t++) { const v1 = Math.min(Wi - x.h, Math.max(0, mid + (rnd() * 2 - 1) * slack)); if (clear(s, v1, x.w, x.h)) { v = v1; break; } }
          placed.push({ sym: x.q.symbol, s, v, w: x.w, h: x.h });
          const it = { el: make(x.q), sym: x.q.symbol, o: G.c0 + 5 + v + x.h / 2, s, row: r, gap: 1, jit: v + x.h / 2 - (r + 0.5) * rowH, hs: s, ho: G.c0 + 5 + v + x.h / 2, vs: 0, vv: 0, kick: null, free: false, stuck: 0, mass: 0.55 + rnd() * 0.7, skew: rnd() - 0.5, held: false, lift: 0, liftTo: 0, front: true, isUp: false, wd: x.w, ht: x.h, sig: '' };
          fill(it); items.push(it);
        });
        const mineRow = items.filter((it) => it.row === r).sort((x, y) => x.s - y.s);
        mineRow.forEach((it, i) => { const nx = mineRow[(i + 1) % mineRow.length]; it.gap = Math.max(2, (((nx.s - nx.wd / 2) - (it.s + it.wd / 2)) % L + L) % L); });
        G.rows[r] = { items: mineRow, start: mineRow.length ? mineRow[0].s - mineRow[0].wd / 2 : 0 };
        lay(r);
      }

      // The grab area lies along the near side.
      const g0 = S.kind === 'top' ? [G.uc - G.a, S.seen[0]] : add(mul(G.n, G.c0 + G.S.k * G.S.D * 0.5), mul(G.d, G.uc - G.a));
      const tall = S.kind === 'top' ? S.seen[1] - S.seen[0] : G.W + G.S.k * G.S.D * 0.5;
      Object.assign(grip.style, { left: g0[0] + 'px', top: g0[1] + 'px', width: 2 * G.a + 'px', height: tall + 'px', transform: `rotate(${-S.ang}deg)` });
      builtAt = Date.now();
      aim(0); paint(); cruise();
      rHold = false; rStep = 0; cycle();
    }

    // The ring's tilt, about its own length (ta) and about the line across it (tb), turns every point round the
    // ring's centre. Flat is the usual case and costs nothing.
    const rot = (v, k, c, s) => add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
    let ta = 0, tb = 0, va = 0, vb = 0, tilted = false;
    const lean = (v) => (tilted ? rot(rot(v, G.d, Math.cos(ta), Math.sin(ta)), G.n, Math.cos(tb), Math.sin(tb)) : v);
    const leanAt = (p) => (tilted ? add(G.mid, lean([p[0] - G.mid[0], p[1] - G.mid[1], p[2]])) : p);
    function panelsPaint() {
      panels.forEach((q) => {
        const A = leanAt(at(G.c0, q.f0)), A1 = leanAt(at(G.c0, q.f1)), C = leanAt(at(G.c0 + G.W, q.f0));
        const X = mul([C[0] - A[0], C[1] - A[1], C[2] - A[2]], 0.01), Y = mul([A1[0] - A[0], A1[1] - A[1], A1[2] - A[2]], 0.01), N = norm(cross(X, Y));
        q.el.style.transform = `matrix3d(${X[0]},${X[1]},${X[2]},0,${Y[0]},${Y[1]},${Y[2]},0,${N[0]},${N[1]},${N[2]},0,${A[0].toFixed(2)},${A[1].toFixed(2)},${A[2].toFixed(2)},1)`;
      });
    }

    function paint() {
      if (!G) return;
      items.forEach((it) => {
        const s = it.s + travel, half = it.wd / 2, el = it.el;
        // A rigid plate on the ring: both ends on it, so round a turn it spans the chord.
        const a = leanAt(along(it.o, s - half).pos), c = leanAt(along(it.o, s + half).pos);
        const ch = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], T = mul(ch, 1 / Math.hypot(ch[0], ch[1], ch[2]));
        const N0 = lean(along(it.o, s).N), N = norm(add(N0, mul(T, -dot(N0, T)))), lift = it.lift, facing = N[2];
        const out = it.out, pos = add(mul(add(a, c), 0.5), mul(N, 2 + LIFT * lift + (out ? out.z : 0)));
        let Tt = T;
        if (out) { const B = cross(N, T), cs = Math.cos(out.rot), sn = Math.sin(out.rot); Tt = add(mul(T, cs), mul(B, sn)); }   // knocked out: it tumbles as it floats
        el.style.transform = m3(pos, Tt, N, it.wd, it.ht, 1 + 0.06 * lift + (out ? out.z / 420 : 0));   // lifted: a touch nearer and larger, still lying in the ring
        el.style.opacity = out ? '1' : facing > 0 ? (0.35 + 0.65 * facing * facing).toFixed(3) : (0.4 * (G.near > 1 ? facing * facing : -facing)).toFixed(3);   // on the round ring the far names fade out before they meet the near ones at the ends
        const inFront = out ? true : pos[2] >= 0;
        if (inFront !== it.front) { (inFront ? sF : sB).appendChild(el); it.front = inFront; }
        const live = !out && facing > 0.55;
        if (live !== it.live) { it.live = live; el.classList.toggle('live', live); }
        const z = out ? '3' : lift > 0.01 ? '2' : '';
        if (z !== it.z) { it.z = z; el.style.zIndex = z; }
        it.facing = facing; it.sx = pos[0];
      });
    }

    // The viewpoint drifts a very little, so the ring never looks frozen. It does not follow the pointer.
    function aim(t) {
      if (!G) return;
      const sway = still.matches ? 0 : 1;
      const o = `${(M + G.eye[0] + Math.sin(t / 3100) * 46 * sway).toFixed(1)}px ${(M + G.eye[1] + Math.cos(t / 4300) * 20 * sway).toFixed(1)}px`;
      back.style.perspectiveOrigin = o; front.style.perspectiveOrigin = o;
    }

    // Wobble. Nobody turns a hoop dead straight: whatever sideways push there was in the drag tips the ring, and
    // pushing near an end tips it end over end as well. While the ring spins, its tilt swings round like a
    // spun coin's, faster for a faster spin, on a loose spring that lets it die away.
    function rock(dt) {
      if (still.matches) { ta = tb = va = vb = 0; }
      else {
        va += (-34 * ta - 1.7 * va) * dt; vb += (-34 * tb - 1.7 * vb) * dt;
        ta += va * dt; tb += vb * dt;
        const w = Math.max(-6, Math.min(6, spin / 300)) * dt, c = Math.cos(w), s = Math.sin(w);
        [ta, tb] = [ta * c - tb * s, ta * s + tb * c]; [va, vb] = [va * c - vb * s, va * s + vb * c];
        ta = Math.max(-0.24, Math.min(0.24, ta)); tb = Math.max(-0.16, Math.min(0.16, tb));
      }
      const now = Math.abs(ta) > 0.0006 || Math.abs(tb) > 0.0006 || Math.abs(va) > 0.004 || Math.abs(vb) > 0.004;
      if (!now) ta = tb = va = vb = 0;
      if (now || tilted) { tilted = now; panelsPaint(); }
    }

    function frame(t) {
      raf = 0;
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      let moved = 0;
      if (!turning) {
        // The ring coasts on its own momentum: a steady rub plus drag that grows with speed, so a hard throw runs
        // for seconds and a nudge stops almost at once. Then it settles into its cruising speed.
        const over = vel - target, lose = (70 + 0.55 * Math.abs(over)) * dt;
        vel = Math.abs(over) <= lose ? target : vel - Math.sign(over) * lose;
        moved = vel * dt; travel += moved; spin = vel;
      } else { const now = performance.now(); samples = samples.filter((p) => now - p[0] < 90); spin = samples.reduce((a, p) => a + p[1], 0) / 0.09; }
      items.forEach((it) => {
        if (it.held || it === carried) { it.s -= moved; it.vs = it.vv = 0; }   // a lifted name stays under the pointer while the ring turns
        it.lift += (it.liftTo - it.lift) * Math.min(1, dt * 20);
      });
      shake(dt); jostle(dt); aim(t); rock(dt); paint(); schedule();
    }
    // The loop runs only while there is something to move and the hero can be seen.
    function schedule() {
      if (raf || !G || !seen || document.hidden) return;
      const busy = items.some((it) => loose(it) || Math.abs(it.lift - it.liftTo) > 0.01);
      if (still.matches && !dragging && !busy && Math.abs(vel) < 0.05) { last = 0; return; }
      raf = requestAnimationFrame(frame);
    }
    let keyOn = false;
    function cruise() { target = still.matches || keyOn ? 0 : CRUISE; if (still.matches) vel = 0; schedule(); }

    // Places. Each row keeps its names in order round the ring, and a name's place follows from that order. So
    // when a name is set down somewhere new, the names either side move apart to take it in and the gap it left
    // closes. Nothing ever has to travel back across the ring.
    const wrap = (x) => ((x + G.L / 2) % G.L + G.L) % G.L - G.L / 2;
    const rowMid = (r) => G.c0 + 5 + (r + 0.5) * G.rowH;
    function lay(r) {
      const row = G.rows[r], n = row.items.length;
      if (!n) return;
      const spare = G.L - row.items.reduce((t, it) => t + it.wd, 0), gs = row.items.reduce((t, it) => t + it.gap, 0);
      const set = () => { let at = row.start; row.items.forEach((it) => { it.hs = at + it.wd / 2; at += it.wd + spare * it.gap / gs; }); };
      set();
      row.start += row.items.reduce((t, it) => t + wrap(it.s - it.hs), 0) / n;   // slide the whole row to where its names already are
      set();
    }
    function seat(it) {
      const old = it.row, want = Math.max(0, Math.min(G.S.rows - 1, Math.floor((it.o - G.c0 - 5) / G.rowH)));
      G.rows[old].items = G.rows[old].items.filter((x) => x !== it);
      const full = (r) => G.L - G.rows[r].items.reduce((t, x) => t + x.wd, 0) - it.wd < (G.rows[r].items.length + 1) * 6;
      const r = full(want) ? old : want, row = G.rows[r];
      row.items.push(it);
      row.items.sort((x, y) => (((x.s - row.start) % G.L + G.L) % G.L) - (((y.s - row.start) % G.L + G.L) % G.L));
      it.row = r; it.ho = Math.max(G.c0 + 5 + it.ht / 2, Math.min(G.c0 + G.W - 5 - it.ht / 2, rowMid(r) + it.jit));
      lay(r); if (old !== r) lay(old);
    }

    // Hover lights a name at once and lifts it clear of the ring, so the others pass beneath it.
    const itemOf = (el) => { const b = el && el.closest && el.closest('.hoop-it'); return b ? items.find((it) => it.el === b) : null; };
    function surface(it) {
      if (!it || it.held) return;
      items.forEach((o) => { if (o.held) sink(o); });
      it.held = true; it.heldAt = performance.now(); it.kick = null; it.free = false; it.ghost = 0; it.liftTo = 1; it.el.classList.add('up'); readHold(it.sym); schedule();
    }
    function sink(it) {
      if (!it || !it.held) return;
      it.held = false; it.liftTo = 0; it.el.classList.remove('up');
      if (!items.some((o) => o.held)) readFree();
      if (it.kick && !still.matches) { it.vs = it.kick[0]; it.vv = it.kick[1]; it.free = true; }   // thrown: it finds a place when it lands
      else seat(it);                                                                             // set down: it takes a place here
      it.kick = null;
      schedule();
    }
    let sinkT = 0;
    card.addEventListener('pointerover', (e) => {
      const it = itemOf(e.target);
      if (it && it.held) clearTimeout(sinkT);
      if (it && !dragging && !it.free && e.pointerType !== 'touch') surface(it);   // a name in flight cannot be caught
    });
    card.addEventListener('pointerout', (e) => {
      const it = itemOf(e.target);
      if (!it || itemOf(e.relatedTarget) === it || dragging) return;
      // A name the pointer rested on follows the way the pointer leaves, gently. Ones it only crossed stay put.
      const t = performance.now(), tr = trail.filter((q) => t - q[0] < 90);
      if (it.held && tr.length && t - it.heldAt > 220) {
        const dt = Math.max(16, t - tr[0][0]) / 1000, vx = (e.clientX - tr[0][1]) / dt, vy = (e.clientY - tr[0][2]) / dt;
        const lim = (v) => Math.max(-520, Math.min(520, v * 0.4));
        it.kick = [lim(-(vx * G.d[0] + vy * G.d[1])), lim(vx * G.n[0] + vy * G.n[1])];
      }
      clearTimeout(sinkT); sinkT = setTimeout(() => sink(it), 50);
    });
    let trail = [];
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !itemOf(e.target)) { trail = []; return; }
      const t = performance.now(); trail.push([t, e.clientX, e.clientY]); if (trail.length > 12) trail.shift();
    });

    // Spin the ring and the names are slow to follow: each is thrown back against the turn by the ring's change
    // of speed, by its own amount, and a little sideways. A light turn barely stirs them; a hard throw sends
    // them into each other.
    let spun = 0;
    function shake(dt) {
      const was = spun;
      spun += (spin - spun) * Math.min(1, dt * 18);
      const jolt = spun - was;
      if (still.matches || Math.abs(jolt) < 2.5) return;
      items.forEach((it) => {
        if (it.held || it === carried || it.out) return;
        it.vs = Math.max(-760, Math.min(760, it.vs - jolt * 0.65 * it.mass));
        it.vv = Math.max(-420, Math.min(420, it.vv + jolt * 0.42 * it.skew));
      });
    }

    // Names have weight. Each is held to its place by a soft spring. Names that meet always knock: they part,
    // and pass speed to each other with some lost. A thrown name flies free until it slows, then takes a place
    // where it lands; a name that cannot reach its place takes one where it is.
    // Two names meeting: a bigger name is heavier, and one thrown by hand carries through like a shot. Some speed is lost.
    const heft = (it) => it.wd * it.ht / 1500 * (it.free ? 2.6 : 1);
    const knock = (a, b, u, w) => { const ma = heft(a), mb = heft(b), p = ma * u + mb * w, e = 0.7 * (u - w); return [(p - mb * e) / (ma + mb), (p + ma * e) / (ma + mb)]; };
    // Hit hard enough, a name on the near side is knocked clean out of the ring. It floats off toward the reader,
    // tumbling, while its place stays open; then the tape runs backwards and it returns the way it came.
    const BREAK = 620, AWAY = 1.9, BACK = 0.55;
    function burst(it) {
      if (it.out || it.free || it.held || it === carried || still.matches || !(it.facing > 0.3) || items.filter((x) => x.out).length >= 4) return;
      const speed = Math.hypot(it.vs, it.vv);
      it.out = { t: 0, z: 0, vz: Math.min(330, speed * 0.3), rot: 0, w: (it.skew < 0 ? -1 : 1) * (2 + speed / 400), back: false, n: 0, tape: [] };
      // Most of the blow carries it off the band across its nearer edge, and a little on round the ring.
      const side = it.vv !== 0 && Math.abs(it.vv) > 120 ? Math.sign(it.vv) : it.o > G.c0 + G.W / 2 ? 1 : -1;
      it.vs *= 0.3; it.vv = side * Math.min(560, 240 + speed * 0.22);
      it.el.classList.add('out');
      va += (it.skew < 0 ? -1 : 1) * 0.5;               // the ring feels it go
    }
    // A knock breaks a name out when it leaves it moving fast and much faster than it was: a blow, not a jostle.
    const hard = (it, was) => { const now = Math.hypot(it.vs, it.vv); if (now > BREAK && now > was + 250) burst(it); };
    function float(it, dt) {
      const o = it.out;
      if (!o.back) {
        const k = Math.max(0, 1 - 1.6 * dt);
        it.vs *= k; it.vv *= k; o.vz *= Math.max(0, 1 - 2.2 * dt); o.w *= Math.max(0, 1 - 0.9 * dt);
        it.s += it.vs * dt; it.o += it.vv * dt; o.z += o.vz * dt; o.rot += o.w * dt; o.t += dt;
        o.tape.push([wrap(it.s - it.hs), it.o - it.ho, o.z, o.rot]);
        if (o.t > AWAY) { o.back = true; o.n = o.tape.length - 1; it.el.classList.add('rewind'); }
        return;
      }
      o.n -= Math.max(1, o.tape.length * dt / BACK);
      const q = o.tape[Math.max(0, Math.floor(o.n))];
      it.s = it.hs + q[0]; it.o = it.ho + q[1]; o.z = q[2]; o.rot = q[3];
      if (o.n <= 0) { it.out = null; it.vs = it.vv = 0; it.el.classList.remove('out', 'rewind'); }   // back on the ring; its spring takes it the last of the way
    }
    const loose = (it) => !it.held && it !== carried && (it.out || it.free || Math.abs(it.vs) > 1.5 || Math.abs(it.vv) > 1.5 || Math.abs(wrap(it.s - it.hs)) > 0.4 || Math.abs(it.o - it.ho) > 0.4);
    function jostle(dt) {
      const live = items.filter(loose);
      if (!live.length) return;
      const lo = G.c0 + 5, hi = G.c0 + G.W - 5;
      live.forEach((it) => {
        if (it.out) { float(it, dt); return; }
        const speed = Math.hypot(it.vs, it.vv);
        if (it.free) {
          // Launched from a pull: it springs back to where it was picked up first, touching nothing and losing no
          // speed, and only from there does it fly as a thrown name.
          if (it.ghost > 0) it.ghost -= speed * dt;
          else {
            const k = Math.max(0, 1 - 1.5 * dt); it.vs *= k; it.vv *= k;
            if (speed < 70) { it.free = false; seat(it); }
          }
        } else {
          const ds = wrap(it.s - it.hs);
          it.vs += (-18 * ds - 4.2 * it.vs) * dt; it.vv += (-18 * (it.o - it.ho) - 4.2 * it.vv) * dt;
          if (Math.abs(ds) > 24 && speed < 14) { it.stuck += dt; if (it.stuck > 0.8) { it.stuck = 0; seat(it); } } else it.stuck = 0;
        }
        it.s += it.vs * dt; it.o += it.vv * dt;
        const top = lo + it.ht / 2, bot = hi - it.ht / 2;                        // the band's edges turn it back
        // A name let go off the band is left to come back in; the edges only turn back one that is heading out.
        if (it.o < top && it.vv <= 0) { if (it.o > top - 8) it.o = top; it.vv = Math.abs(it.vv) * 0.5 + (top - it.o) * 6 * dt; }
        else if (it.o > bot && it.vv >= 0) { if (it.o < bot + 8) it.o = bot; it.vv = -Math.abs(it.vv) * 0.5 - (it.o - bot) * 6 * dt; }
        if (!loose(it)) { it.s = it.hs; it.o = it.ho; it.vs = it.vv = 0; }
      });
      live.forEach((a) => {
        if (a.ghost > 0 || a.out) return;
        items.forEach((b) => {
          if (b === a || b.held || b === carried || b.ghost > 0 || b.out) return;
          const dx = wrap(b.s - a.s), dy = b.o - a.o, px = (a.wd + b.wd) / 2 - 3 - Math.abs(dx), py = (a.ht + b.ht) / 2 - 3 - Math.abs(dy);
          if (px <= 0 || py <= 0) return;
          if (px < py) {                                 // they meet end to end: part them and swap speed along the ring
            const sg = dx >= 0 ? 1 : -1; a.s -= sg * px / 2; b.s += sg * px / 2;
            if ((a.vs - b.vs) * sg > 0) { const was = [Math.hypot(a.vs, a.vv), Math.hypot(b.vs, b.vv)]; [a.vs, b.vs] = knock(a, b, a.vs, b.vs); hard(a, was[0]); hard(b, was[1]); }
          } else {                                       // one above the other: the same, across the ring
            const sg = dy >= 0 ? 1 : -1; a.o -= sg * py / 2; b.o += sg * py / 2;
            if ((a.vv - b.vv) * sg > 0) { const was = [Math.hypot(a.vs, a.vv), Math.hypot(b.vs, b.vv)]; [a.vv, b.vv] = knock(a, b, a.vv, b.vv); hard(a, was[0]); hard(b, was[1]); }
          }
        });
      });
    }

    // Grab. Press and drag the ring to turn it; let go and it coasts. Press and drag a name the pointer has
    // pressed and held to pick it up and carry it; let go and it is thrown with the speed of the hand.
    let downEl = null, downTouch = false, downX = 0, downY = 0, lastX = 0, lastY = 0, movedPx = 0, samples = [], turning = false, carried = null, carry = [], pull = [0, 0], gone = [0, 0];
    let armT = 0;
    const sling = document.createElement('div'); sling.className = 'hoop-sling'; sling.hidden = true; card.appendChild(sling);
    card.addEventListener('pointerdown', (e) => {
      if (!G || e.button !== 0 || !e.target.closest('.hoop-it, .hoop-grip')) return;
      downEl = itemOf(e.target); downTouch = e.pointerType === 'touch';
      downX = lastX = e.clientX; downY = lastY = e.clientY; movedPx = 0; samples = []; carry = []; pull = [0, 0]; gone = [0, 0];
      // Press a name and move at once, and the ring turns. Press and keep still for a moment, and the name comes
      // away in the hand: it swells to show it, and from then on it is carried.
      carried = null; clearTimeout(armT);
      const want = downEl;
      if (want && !still.matches) armT = setTimeout(() => {
        if (!dragging || turning || movedPx > 5 || downEl !== want || want.out) return;
        if (!want.held) surface(want);
        carried = want; want.liftTo = 2.6; grip.classList.add('drag'); schedule();
      }, 160);
      dragging = true; turning = false; schedule();
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const t = performance.now(), dx = e.clientX - lastX, dy = e.clientY - lastY, du = dx * G.d[0] + dy * G.d[1], dn = dx * G.n[0] + dy * G.n[1];
      movedPx = Math.max(movedPx, Math.hypot(e.clientX - downX, e.clientY - downY));
      if (movedPx > 5) {
        if (carried) {
          grip.classList.add('drag'); clearTimeout(sinkT);
          carried.s -= du / (G.near > 1 ? G.near * Math.max(0.5, carried.facing) : 1); carried.o += dn / G.near;                // in the hand it goes where the hand goes, off the band too
          gone[0] += du; gone[1] += dn;
          carry.push([t, -du, dn]); carry = carry.filter((p) => t - p[0] < 90);
          // The pull so far, drawn as a line back to where the name was picked up: hold it there and let go, and
          // the name is launched back along that line, harder for a longer pull.
          pull[0] += du; pull[1] += dn;
          const b = card.getBoundingClientRect(), len = Math.hypot(e.clientX - downX, e.clientY - downY);
          Object.assign(sling.style, { left: downX - b.left + 'px', top: downY - b.top + 'px', width: len + 'px', transform: `rotate(${Math.atan2(e.clientY - downY, e.clientX - downX)}rad)` });
          sling.hidden = len < 14;
        } else {
          if (!turning) { turning = true; clearTimeout(armT); grip.classList.add('drag'); items.forEach(sink); }
          travel -= du / G.near; samples.push([t, -du]); samples = samples.filter((p) => t - p[0] < 90);
          if (!still.matches) {                         // the sideways part of the pull tips the ring; near an end it also pitches it
            const b = card.getBoundingClientRect(), reach = Math.max(-1, Math.min(1, (((e.clientX - b.left) * G.d[0] + (e.clientY - b.top) * G.d[1]) - G.uc) / G.a));
            va += dn * 0.026; vb += dn * reach * 0.018;
          }
        }
        paint();
      }
      lastX = e.clientX; lastY = e.clientY;
    });
    const release = (tap) => {
      if (!dragging) return;
      dragging = false; grip.classList.remove('drag');
      const it = carried; carried = null; sling.hidden = true; clearTimeout(armT);
      if (it && it.held) it.liftTo = 1;
      if (movedPx <= 5 && tap) {
        // On a touch screen the first tap lights a name and the second opens it.
        if (downEl && downTouch && !downEl.held) surface(downEl);
        else if (downEl) openSheet(downEl.sym, downEl.el);   // focus comes back to the name, not to the whole ring
        else if (downTouch) items.forEach(sink);
      } else if (it) {
        // The hand's speed over the last moments before letting go. A hand that is only trembling counts as still.
        const now = performance.now(), lim = (v, m) => Math.max(-m, Math.min(m, v));
        const late = carry.filter((p) => now - p[0] < 90), hand = [late.reduce((a, p) => a + p[1], 0) / 0.09, late.reduce((a, p) => a + p[2], 0) / 0.09];
        const far = Math.hypot(pull[0], pull[1]), back = Math.hypot(gone[0], gone[1]);
        // Let go in mid-swing and it is thrown with the hand. Let go while holding it back and it is launched the
        // other way, like a catapult: aimed through the point it was picked up from, harder for a longer pull.
        it.ghost = 0;
        if (Math.hypot(hand[0], hand[1]) > 420) it.kick = [lim(hand[0], 1500), lim(hand[1], 900)];
        else if (far > 14 && back > 4) {
          const power = Math.min(1700, 260 + far * 10);
          it.kick = [gone[0] / back * power, -gone[1] / back * power];
          if (!still.matches) it.ghost = back;             // the way back to where it was picked up is clear
        } else it.kick = null;
        sink(it);
      } else if (turning && samples.length) {
        const span = Math.max(16, performance.now() - samples[0][0]);
        vel = Math.max(-2600, Math.min(2600, samples.reduce((a, p) => a + p[1], 0) / span * 1000));
      }
      turning = false;
      schedule();
    };
    window.addEventListener('pointerup', () => release(true));
    window.addEventListener('pointercancel', () => release(false));

    // ── The readout ──
    // The space on the card that the hoop leaves free. It rests on the session clock, and every so often flickers
    // over to something from the research and back. Point at a name on the hoop and it shows that name's day.
    const read = $('#hoopRead');
    const RES = projects.filter((p) => p.id !== 'syk-dcf' && p.keyStats && p.keyStats.length);
    let rMode = '', rArg = null, rStep = 0, rRes = 0, rTimer = 0, rHold = false, rAsk = 0;
    const dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const bar = (fr, tick, label) => `<div class="hr-bar"><u style="width:${(fr * 100).toFixed(1)}%"></u>${tick == null ? '' : `<i style="left:${(tick * 100).toFixed(1)}%"></i><em style="left:${(tick * 100).toFixed(1)}%">${esc(label)}</em>`}<b style="left:${(fr * 100).toFixed(1)}%"></b></div>`;
    function clockHTML() {
      const o = {}; dayFmt.formatToParts(new Date()).forEach((p) => { o[p.type] = p.value; });
      const mins = (Number(o.hour) % 24) * 60 + Number(o.minute), state = $('#session').dataset.state || 'closed', left = 960 - mins, wait = 570 - mins;
      const note = state === 'open' ? `closes in ${Math.floor(left / 60)}h ${left % 60}m` : state === 'pre' ? `opens in ${Math.floor(wait / 60)}h ${wait % 60}m` : 'Session 9:30 to 4:00';
      const fr = state === 'open' ? (mins - 570) / 390 : state === 'after' ? 1 : 0;
      return `<div class="hr-a"><div class="hr-k"><span class="hr-dot ${state}">●</span> ${esc($('#sessionLabel').textContent)}</div>`
        + `<div class="hr-big hr-time">${String(Number(o.hour) % 24).padStart(2, '0')}:${o.minute}<span>:${o.second}</span><small>ET</small></div></div>`
        + `<div class="hr-b"><div class="hr-sub">${note}</div>${bar(fr)}<div class="hr-k hr-ends"><span>9:30</span><span>4:00</span></div></div>`;
    }
    function gaugeHTML() {
      const q = quoteFor('SYK'), c = coverage.SYK;
      if (!q || !c || !c.anchor) return clockHTML();
      const px = shownPrice(q), gap = (px / c.anchor.price - 1) * 100, lo = c.anchor.price * 0.93, hi = c.anchor.price * 1.07, x = (v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
      return `<div class="hr-a"><div class="hr-k mine">From my research</div><div><span class="hr-big mine">SYK</span><span class="hr-px">${esc(fmtNum(px, 2))}</span></div></div>`
        + `<div class="hr-b"><div class="hr-sub"><span class="${gap >= 0 ? 'down' : 'up'}">${gap >= 0 ? '+' : '−'}${Math.abs(gap).toFixed(1)}%</span> vs ${esc(c.anchor.label)}</div>`
        + `<div class="hr-gauge">${bar(x(px), x(c.anchor.price), 'DCF ' + Math.round(c.anchor.price))}</div><button type="button" class="hr-go" data-open="syk-dcf">Open →</button></div>`;
    }
    function resHTML(i) {
      const p = RES[i % RES.length], k = p.keyStats[0];
      return `<div class="hr-a"><div class="hr-k mine">From my research</div><div class="hr-t">${esc(p.short)}</div></div>`
        + `<div class="hr-b"><div class="hr-sub"><b>${esc(k.num)}</b> ${esc(k.label)}</div><button type="button" class="hr-go" data-open="${esc(p.id)}">Open →</button></div>`;
    }
    // A name's day: the line comes from the relay's one-day chart, shared with the quote sheet's cache.
    function line(sym) {
      const hit = chartCache.get(sym + '|1d'), d = hit && hit.data;
      if (!d || !d.points || d.points.length < 2) return '<svg class="hr-line" viewBox="0 0 104 30" preserveAspectRatio="none"></svg>';
      const ys = d.points.map((p) => p[1]), base = d.prevClose || d.base || ys[0], lo = Math.min(base, ...ys), hi = Math.max(base, ...ys), Y = (v) => (30 - (v - lo) / (hi - lo || 1) * 30).toFixed(1);
      // During the session the line fills the day from left to right; afterwards it spans the whole width.
      const span = d.session && d.session.end > d.session.start ? [d.session.start, d.session.end] : [d.points[0][0], d.points[d.points.length - 1][0]];
      const X = (t) => (Math.max(0, Math.min(1, (t - span[0]) / (span[1] - span[0] || 1))) * 104).toFixed(1);
      return `<svg class="hr-line ${ys[ys.length - 1] >= base ? 'up' : 'down'}" viewBox="0 0 104 30" preserveAspectRatio="none"><line x1="0" x2="104" y1="${Y(base)}" y2="${Y(base)}"/><polyline points="${d.points.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ')}"/></svg>`;
    }
    function chartHTML(sym) {
      const q = quoteFor(sym);
      if (!q) return clockHTML();
      const p = parts(q);
      return `<div class="hr-a"><div><span class="hr-big${mine(sym) ? ' mine' : ''}">${esc(p.code)}</span><span class="hr-chg ${p.up ? 'up' : 'down'}">${p.up ? '▲' : '▼'} ${esc(p.chg.slice(1))}</span></div>`
        + `<div class="hr-px2">${esc(p.val)}</div><div class="hr-sub">${esc(q.label)}${mine(sym) ? ' · mine' : ''}</div></div><div class="hr-b">${line(sym)}</div>`;
    }
    function askLine(sym) {
      clearTimeout(rAsk);
      const hit = chartCache.get(sym + '|1d');
      if (!RELAY || (hit && Date.now() - hit.at < CHART_TTL['1d'])) return;
      rAsk = setTimeout(() => {                         // only once the pointer has settled on the name
        if (rMode !== 'chart' || rArg !== sym) return;
        fetch(RELAY + '/chart?s=' + encodeURIComponent(sym) + '&r=1d', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((d) => { if (!d || !Array.isArray(d.points) || !d.points.length) return; chartCache.set(sym + '|1d', { at: Date.now(), data: d }); if (rMode === 'chart' && rArg === sym) read.innerHTML = chartHTML(sym); })
          .catch(() => {});
      }, 250);
    }
    function show(mode, arg, quick) {
      rMode = mode; rArg = arg;
      const put = () => { read.innerHTML = rMode === 'clock' ? clockHTML() : rMode === 'gauge' ? gaugeHTML() : rMode === 'res' ? resHTML(rArg) : chartHTML(rArg); };
      if (quick || still.matches) { read.classList.remove('flick'); put(); return; }
      read.classList.remove('flick'); void read.offsetWidth; read.classList.add('flick'); setTimeout(put, 120);
    }
    // Clock for 7 seconds, something of mine for 5, and round again. With reduced motion it stays on the clock.
    function cycle() {
      clearTimeout(rTimer);
      if (!G || rHold) return;
      if (still.matches || document.hidden || !seen) { show('clock', null, true); rTimer = setTimeout(cycle, 4000); return; }
      const m = ['clock', 'gauge', 'clock', 'res'][rStep++ % 4];
      show(m, m === 'res' ? rRes++ : null);
      rTimer = setTimeout(cycle, m === 'clock' ? 7000 : 5000);
    }
    function readHold(sym) { rHold = true; clearTimeout(rTimer); show('chart', sym, true); askLine(sym); }
    function readFree() { if (!rHold) return; rHold = false; clearTimeout(rTimer); clearTimeout(rAsk); rTimer = setTimeout(() => { rStep = 0; cycle(); }, 2500); }
    function readSync() {                               // prices moved: refresh what is showing, without a flicker
      if (!G || read.hidden || read.classList.contains('flick')) return;
      if (rMode === 'chart') read.innerHTML = chartHTML(rArg); else if (rMode === 'gauge') read.innerHTML = gaugeHTML();
    }
    setInterval(() => { if (G && rMode === 'clock' && !read.hidden && !document.hidden && seen && !read.classList.contains('flick')) read.innerHTML = clockHTML(); }, 1000);
    read.addEventListener('animationend', () => read.classList.remove('flick'));
    read.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openProject(b.dataset.open, 0, true); });

    // Keyboard: the ring is one stop in the tab order. Arrows turn it; Enter opens the name at the front.
    const lead = () => items.filter((it) => it.facing > 0.55).sort((a, b) => Math.abs(a.sx - M - G.w * 0.25) - Math.abs(b.sx - M - G.w * 0.25))[0];
    grip.addEventListener('keydown', (e) => {
      if (!G) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { items.forEach(sink); travel += e.key === 'ArrowLeft' ? 80 : -80; paint(); surface(lead()); }
      else if (e.key === 'Enter' || e.key === ' ') { const it = lead(); if (it) openSheet(it.sym, grip); }
      else return;
      e.preventDefault();
    });
    grip.addEventListener('focus', () => { keyOn = true; vel = 0; cruise(); paint(); surface(lead()); });
    grip.addEventListener('blur', () => { keyOn = false; items.forEach(sink); cruise(); });

    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { seen = en[0].isIntersecting; schedule(); }).observe(card);
    still.addEventListener('change', cruise);
    // Names keep the sizes they were built with, so nothing changes width in view. They are sized afresh
    // when the page is returned to after a while, and whenever the layout changes.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && builtAt && Date.now() - builtAt > 5 * 60 * 1000) key = ''; sync(); schedule(); });
    let wide = intro.clientWidth, rz = 0;
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      if (intro.clientWidth === wide) return;
      wide = intro.clientWidth; clearTimeout(rz); rz = setTimeout(() => { key = ''; sync(); }, 120);
    }).observe(intro);

    // Called whenever prices are drawn. A new set of names rebuilds the ring; otherwise only the text that changed is rewritten.
    function sync() {
      const k = quotes().filter((q) => Number(q.price) > 0).map((q) => q.symbol).join(',');
      if (k !== key) { key = k; build(); } else { items.forEach(fill); readSync(); }
    }
    return { sync };
  })();

  // ───────────────────────── Command line ─────────────────────────
  // Press / (or Ctrl+K) anywhere: a ticker opens its quote sheet, a research code opens the work,
  // and a few words of my own run the page.
  const cmd = $('#cmd');
  const cmdInput = $('#cmdInput');
  const cmdList = $('#cmdList');
  let cmdHits = [];
  let cmdAt = 0;
  let cmdOpener = null;
  const goTo = (id) => () => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); };
  function cmdItems() {
    const dark = document.documentElement.getAttribute('data-theme') !== 'light';
    const items = [];
    known().forEach((s) => {
      const q = quoteFor(s);
      const c = coverage[s];
      items.push({ code: s, name: (q && q.label !== q.symbol ? q.label : c ? '' : 'Market') + (c ? (q && q.label !== q.symbol ? ' · ' : '') + c.role : ''), kind: 'Quote', words: (NEWS_WORDS[s] || []).concat(CMD_ALIASES[s] || []), run: () => openSheet(s, cmdOpener) });
    });
    projects.forEach((p) => items.push({ code: p.sym, name: p.short, kind: 'Research', words: p.tags, run: () => openProject(p.id, 0, true) }));
    [['DESK', 'Back to the top', 'desk'], ['BOARD', 'Thesis board', 'board'], ['RESEARCH', 'Watchlist and detail', 'research'],
      ['PROFILE', 'About me and coverage', 'profile'], ['RESUME', 'Experience and education', 'resume'], ['CONTACT', 'Write to me', 'contact']]
      .forEach(([code, name, id]) => items.push({ code, name, kind: 'Go to', words: [], run: goTo(id) }));
    items.push({ code: dark ? 'LIGHT' : 'DARK', name: 'Switch to the ' + (dark ? 'light' : 'dark') + ' theme', kind: 'Page', words: ['theme'], run: () => $('#themeBtn').click() });
    items.push({ code: 'QUOTES', name: (on.quotes ? 'Hide and pause' : 'Show') + ' the quote ribbon', kind: 'Page', words: ['ribbon', 'pause'], run: () => setRibbon('quotes', !on.quotes) });
    items.push({ code: 'NEWS', name: (on.news ? 'Hide and pause' : 'Show') + ' the headlines', kind: 'Page', words: ['ribbon', 'pause', 'headlines'], run: () => setRibbon('news', !on.news) });
    items.push({ code: 'CV', name: 'Download my resume (PDF)', kind: 'File', words: ['resume', 'pdf'], run: () => { const a = $('.topbar-right a[download]'); if (a) a.click(); } });
    items.push({ code: 'MAIL', name: 'Copy my email address', kind: 'Page', words: ['email', 'contact'], run: () => { goTo('profile')(); $('#copyEmailBtn').click(); } });
    return items;
  }
  function score(it, q) {
    const code = it.code.toUpperCase();
    const Q = q.toUpperCase();
    if (code === Q) return 100;
    if (code.startsWith(Q)) return 80 - code.length;
    const words = [it.name].concat(it.words).join(' ').toUpperCase();
    if (new RegExp('(^|[^A-Z0-9])' + reEsc(Q)).test(words)) return 50;
    if (Q.length > 1 && code.includes(Q)) return 40;
    if (Q.length > 2 && words.includes(Q)) return 30;
    return 0;
  }
  function renderCmd() {
    const q = cmdInput.value.trim();
    const all = cmdItems();
    cmdHits = q ? all.map((it) => [score(it, q), it]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).map((x) => x[1]).slice(0, 9) : all;
    cmdAt = Math.min(cmdAt, Math.max(0, cmdHits.length - 1));
    cmdList.innerHTML = cmdHits.length
      ? cmdHits.map((it, i) => `<li role="option" id="cmdOpt${i}" data-i="${i}" aria-selected="${i === cmdAt}"><span class="cmd-code">${esc(it.code)}</span><span class="cmd-name">${esc(it.name)}</span><span class="cmd-kind">${esc(it.kind)}</span></li>`).join('')
      : `<li class="cmd-none" role="presentation">No match for “${esc(q)}”. Try a ticker such as SYK, or RESUME.</li>`;
    cmdInput.setAttribute('aria-activedescendant', cmdHits.length ? 'cmdOpt' + cmdAt : '');
    const sel = $('#cmdOpt' + cmdAt);
    if (sel) sel.scrollIntoView({ block: 'nearest' });
  }
  function openCmd(opener) {
    if (sheet.open) sheet.close();
    cmdOpener = opener || document.activeElement;
    cmdInput.value = '';
    cmdAt = 0;
    renderCmd();
    if (!cmd.open) cmd.showModal();
    cmdInput.focus();
  }
  function runCmd(i) {
    const it = cmdHits[i];
    if (!it) return;
    const back = cmdOpener;
    cmd.close();
    cmdOpener = back;
    it.run();
  }
  cmdInput.addEventListener('input', () => { cmdAt = 0; renderCmd(); });
  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!cmdHits.length) return;
      cmdAt = (cmdAt + (e.key === 'ArrowDown' ? 1 : cmdHits.length - 1)) % cmdHits.length;
      renderCmd();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCmd(cmdAt);
    }
  });
  cmdList.addEventListener('click', (e) => {
    const li = e.target.closest('[data-i]');
    if (li) runCmd(Number(li.dataset.i));
  });
  cmd.addEventListener('click', (e) => { if (e.target === cmd) cmd.close(); });
  cmd.addEventListener('close', () => {
    const back = cmdOpener;
    cmdOpener = null;
    if (back && back.isConnected && !sheet.open && typeof back.focus === 'function') back.focus({ preventScroll: true });
  });
  $('#cmdBtn').addEventListener('click', (e) => openCmd(e.currentTarget));
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]');
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey) {
      e.preventDefault();
      if (cmd.open) cmd.close(); else openCmd();
    } else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !cmd.open) {
      e.preventDefault();
      openCmd();
    }
  });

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
    const was = $('#session').dataset.state;
    $('#session').dataset.state = st;
    if (was !== st) closingPrint.sync();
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
    holo.sync();
  });

  // ───────────────────────── Clicks ─────────────────────────
  document.addEventListener('click', (e) => {
    // A plain click on a ribbon quote opens its sheet; Ctrl, Cmd, Shift or middle click still follow the link.
    const qt = e.target.closest('a.tick[data-q]');
    if (qt && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && known().includes(qt.dataset.q)) {
      e.preventDefault();
      openSheet(qt.dataset.q, qt);
      return;
    }
    const tile = e.target.closest('[data-sheet]');
    if (tile) { if (!tile.closest('#boardBody') || !holo.open(tile)) openSheet(tile.dataset.sheet, tile); return; }
    const opener = e.target.closest('[data-open]');
    if (opener) {
      if (sheet.open) sheet.close();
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

  // ───────────────────────── Contact form: the message slip ─────────────────────────
  // The form is a paper slip. Typed letters strike like a typewriter's (the real inputs sit underneath
  // with transparent text, so selection, autofill and screen readers work as usual). Once every field is
  // valid and the writer pauses, the perforation flashes and the corner curls: tear along the line to
  // send. Send and Enter tear it too. The slip lifts while Formspree answers and flies off only once it
  // accepts (res.ok); otherwise it settles back with the text intact. The stub keeps the receipt.
  (() => {
    const slipEl = $('#slip');
    const form = $('#contactForm');
    const btn = $('#formSubmit');
    const status = $('#formStatus');
    const fields = $$('.type', form).map((wrap) => ({ wrap, box: wrap.querySelector('input, textarea'), ink: wrap.querySelector('.type-ink'), was: '' }));
    let clock = null;
    try { clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) {}

    // ── Typewriter ink ──
    function ink(f, strike) {
      const v = f.box.value;
      let html;
      if (strike && !still.matches && v.length > f.was.length && v.length - f.was.length <= 3) {
        // Only freshly typed letters strike; pastes and deletions just appear.
        let i = 0;
        while (i < f.was.length && v[i] === f.was[i]) i++;
        const added = v.length - f.was.length;
        html = esc(v.slice(0, i)) + '<span class="strike">' + esc(v.slice(i, i + added)) + '</span>' + esc(v.slice(i + added));
        slipEl.classList.remove('is-struck');
        void slipEl.offsetWidth;
        slipEl.classList.add('is-struck');
      } else html = esc(v);
      f.ink.innerHTML = html + (f.box.tagName === 'TEXTAREA' ? '\u200b' : '');
      f.was = v;
      if (f.box.tagName === 'TEXTAREA') { f.box.style.height = 'auto'; f.box.style.height = f.box.scrollHeight + 'px'; }
      else f.ink.scrollLeft = f.box.scrollLeft;
    }
    fields.forEach((f) => {
      f.box.addEventListener('input', (e) => { ink(f, !e.isComposing); hint(); });
      ['change', 'scroll', 'keyup', 'select', 'focus'].forEach((t) => f.box.addEventListener(t, () => { if (f.box.value !== f.was) ink(f, false); else if (f.box.tagName !== 'TEXTAREA') f.ink.scrollLeft = f.box.scrollLeft; }));
      ink(f, false);
    });
    $('#cf-message').addEventListener('blur', () => hint(0));

    // ── Ready: flash the perforation, curl the corner ──
    let hintTimer = 0, ready = false;
    function hint(wait) {
      clearTimeout(hintTimer);
      const ok = form.checkValidity();
      if (!ok) { ready = false; slipEl.classList.remove('is-ready'); return; }
      hintTimer = setTimeout(() => {
        if (ready || !form.checkValidity()) return;
        ready = true;
        slipEl.classList.add('is-ready');
        const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
        idle(() => paper.prepaint());
      }, wait == null ? 900 : wait);
    }

    // ── The tear: a small paper simulation ──
    // The slip is a rigid sheet held to the stub by fibres along the perforation. The pointer pulls the
    // point it grabbed through a spring. Each fibre's strain is how far its end has moved, plus the share of
    // the pull that sits under the pointer, so the paper gives first where it is held. A fibre breaks
    // past its own strength (each a little different, so the tear runs raggedly). Torn free, the sheet hangs
    // from the hand, swings under its weight, and when let go keeps its throw, tumbles and leaves the page.
    const perf = $('.slip-perf', slipEl), cvs = $('.slip-fibres', slipEl), g2 = cvs.getContext('2d');
    const N = 32, G = 1500, KP = 520, CP = 32, KF = 850, CF = 4; // light hole damping: heavier damping made the stiff line unstable
    const paperTune = () => paper.tune;
    let W = 0, H = 0, I = 1, strength = [], broken = [], seed = [];
    let st = null;          // { C:[x,y], V:[x,y], th, om, free, held, g:[x,y], p:[x,y], el }
    let raf = 0, last = 0, busy = false, breaksThisFrame = 0;

    function measure() {
      W = form.offsetWidth; H = form.offsetHeight;
      I = (W * W + H * H) / 12;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = Math.round(perf.offsetWidth * dpr); cvs.height = Math.round(48 * dpr);
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function fresh() {
      strength = []; broken = []; seed = [];
      for (let i = 0; i < N; i++) { strength.push(6.5 * (0.7 + Math.random() * 0.6)); broken.push(false); seed.push(Math.random()); }
      st = null; form.style.transform = ''; drawPerf(null);
    }
    const fx = (i) => ((i + 0.5) / N) * W;                 // where fibre i sits along the line
    const rot = (th, x, y) => [Math.cos(th) * x - Math.sin(th) * y, Math.sin(th) * x + Math.cos(th) * y];
    // Where a point of the sheet (in its rest coordinates) is now, relative to its rest position.
    const at = (s, q) => { const r = rot(s.th, q[0] - W / 2, q[1] - H / 2); return [s.C[0] + r[0], s.C[1] + r[1]]; };
    const velAt = (s, q) => { const r = rot(s.th, q[0] - W / 2, q[1] - H / 2); return [s.V[0] - s.om * r[1], s.V[1] + s.om * r[0]]; };
    function colours() { const cs = getComputedStyle(slipEl); return { gap: cs.getPropertyValue('--panel').trim(), line: cs.getPropertyValue('--line-strong').trim(), fibre: cs.getPropertyValue('--muted').trim(), hot: cs.getPropertyValue('--accent').trim() }; }
    let col = null;
    new MutationObserver(() => { col = null; drawPerf(st); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // The perforation, drawn: holes, the torn stretches, and fibres stretched across the gap under strain.
    function drawPerf(s, strain, offs) {
      if (!W) measure();
      col = col || colours();
      const w = perf.offsetWidth;
      g2.clearRect(0, 0, w, 48);
      g2.fillStyle = col.line;
      for (let x = 0; x < w; x += 6) if ((x / 6) % 2 === 0) g2.fillRect(x, 4.5, 3, 1);
      g2.fillStyle = col.gap;
      for (let x = 6; x < w; x += 12) { g2.beginPath(); g2.arc(x, 5, 2.6, 0, 7); g2.fill(); }
      const step = W / N, off = (w - W) / 2;
      perf.dataset.torn = broken.filter(Boolean).length;
      for (let i = 0; i < N; i++) {
        const x0 = off + i * step;
        if (broken[i]) {
          // A torn stretch: a ragged gap down to the stub's edge.
          g2.fillStyle = col.gap;
          g2.beginPath(); g2.moveTo(x0, 4 + seed[i] * 2);
          g2.lineTo(x0 + step * 0.5, 3 + seed[(i + 7) % N] * 3); g2.lineTo(x0 + step + 0.5, 4 + seed[(i + 1) % N] * 2);
          g2.lineTo(x0 + step + 0.5, 10); g2.lineTo(x0, 10); g2.fill();
          // The ragged edge left on the stub, so the tear reads even where paper and panel are alike.
          g2.strokeStyle = col.line; g2.lineWidth = 1;
          g2.beginPath(); g2.moveTo(x0, 4 + seed[i] * 2); g2.lineTo(x0 + step * 0.5, 3 + seed[(i + 7) % N] * 3); g2.lineTo(x0 + step + 0.5, 4 + seed[(i + 1) % N] * 2); g2.stroke();
        } else if (s && strain && strain[i] > 1.2 && (broken[i - 1] || broken[i + 1] || !broken.some(Boolean))) {
          // Under strain: fibres stretch from the stub to the sheet, brighter the closer they are to giving.
          const k0 = Math.min(1, strain[i] / strength[i]);
          const d = offs ? offs(i) : s.held ? [0, 1 + 7 * k0] : (() => { const e2 = at(s, [fx(i), 0]); return [e2[0] - fx(i), e2[1]]; })();
          const k = Math.min(1, strain[i] / strength[i]);
          g2.strokeStyle = k > 0.75 ? col.hot : col.fibre;
          g2.globalAlpha = 0.35 + 0.6 * k;
          g2.lineWidth = 1;
          for (let f = 0; f < 3; f++) {
            const x = x0 + step * (0.2 + 0.3 * f);
            g2.beginPath(); g2.moveTo(x, 5); g2.lineTo(x + d[0] + (f - 1) * 0.6, 10 + Math.max(0, d[1])); g2.stroke();
          }
          g2.globalAlpha = 1;
        }
      }
    }

    function begin(e, mv) {
      measure();
      if (!st) restPage = null;
      if (!st) st = { C: [W / 2, H / 2], V: [0, 0], th: 0, om: 0, free: false, el: form };
      // Where on the sheet it was grabbed, in the sheet's own coordinates.
      const rest = restCorner();
      const rel = [e.clientX - rest[0], e.clientY - rest[1]];
      const d = rot(-st.th, rel[0] - st.C[0], rel[1] - st.C[1]);
      st.g = [d[0] + W / 2, d[1] + H / 2];
      st.p = rel;
      st.held = true; st.T = 0; st.hp = null; st.hand = null;
      st.ok = form.checkValidity();
      slipEl.classList.add('is-held');
      if (!still.matches) paper.show();
      if (paper.on && !st.free) {
        // Drawn paper: the attached slip is the simulated cone, held where it was grabbed in its rest frame.
        st.g = [Math.max(0, Math.min(W, rel[0])), Math.max(0, Math.min(H, rel[1]))];
        cone.grab(st.g, mv ? [mv.clientX - e.clientX, mv.clientY - e.clientY] : [0, 1], !!st.cone);
        st.cone = true; st.hand = [rel[0], rel[1]]; st.hv = [0, 0];
      }
      run();
    }
    // The sheet's untransformed top-left corner on screen. Measured once per grab, then kept in page
    // coordinates so nothing forces a layout while the paper moves.
    let restPage = null;
    function restCorner() {
      if (!restPage || !st) {
        const t = form.style.transform; form.style.transform = 'none';
        const r = form.getBoundingClientRect(); form.style.transform = t;
        restPage = [r.left + window.scrollX, r.top + window.scrollY];
      }
      return [restPage[0] - window.scrollX, restPage[1] - window.scrollY];
    }

    function step(dt) {
      const s = st;
      const F = [0, G, 0]; // force x, y (mass 1, so also acceleration) and torque about the centre
      if (s.held) {
        const pg = at(s, s.g), vg = velAt(s, s.g);
        // Just torn free, the slip catches up with a hand that ran ahead of it, over a quarter of a second and
        // fully damped, instead of springing across like a stretched band.
        let aim = s.p, cp = CP;
        if (s.catchUp) {
          const k = Math.min(1, (performance.now() - s.catchUp.t0) / 250), e = k * k * (3 - 2 * k);
          aim = [s.catchUp.from[0] + (s.p[0] - s.catchUp.from[0]) * e, s.catchUp.from[1] + (s.p[1] - s.catchUp.from[1]) * e];
          cp = 2 * Math.sqrt(KP);
          if (k >= 1) s.catchUp = null;
        }
        const f = [KP * (aim[0] - pg[0]) - cp * vg[0], KP * (aim[1] - pg[1]) - cp * vg[1]];
        const r = rot(s.th, s.g[0] - W / 2, s.g[1] - H / 2);
        F[0] += f[0]; F[1] += f[1]; F[2] += r[0] * f[1] - r[1] * f[0];
        s.pull = f;
      } else s.pull = [0, 0];
      const strain = s.free ? null : [];
      if (!s.free) {
        let left = 0;
        for (let i = 0; i < N; i++) {
          if (broken[i]) continue;
          left++;
          const q = [fx(i), 0], p = at(s, q), v = velAt(s, q);
          const e = [p[0] - q[0], p[1] - q[1]];
          // An intact hole is the same paper as the stub: it holds firm whichever way it is pushed or pulled.
          // Only tension, at the tear front, ever rips it.
          const f = [-KF * e[0] - CF * v[0], -KF * e[1] - CF * v[1]];
          const r = rot(s.th, q[0] - W / 2, q[1] - H / 2);
          F[0] += f[0]; F[1] += f[1]; F[2] += r[0] * f[1] - r[1] * f[0];
          // Strain: the fibre's own stretch, plus the pull that sits under the hand.
          const near = s.held ? Math.exp(-Math.pow((q[0] - s.g[0]) / (W * 0.16), 2)) : 0;
          const tug = Math.max(0, Math.hypot(s.pull[0], s.pull[1]) / KP - 8) * near * 0.09;
          strain[i] = Math.max(0, e[1]) + 0.3 * Math.abs(e[0]) + tug;
        }
        // Tension at the tear front. Pulling bends the paper first; the tension the bend puts on the front
        // grows with the hand's pull and exponentially with the curve. Past a hole's strength it snaps:
        // part of the tension goes (not all, the paper is still curved), the curve follows through, and it
        // builds again for the next hole. A still hand lets it relax, so the tear stops. Only a held,
        // complete slip tears, never under its own weight.
        if (s.held) {
          // The front: the hole nearest the hand to begin with, then the hole at whichever torn end is nearer it.
          let front = -1;
          if (!broken.some(Boolean)) {
            const g = Math.max(0, Math.min(N - 1, Math.floor((s.g[0] / W) * N)));
            front = g < 3 ? 0 : g > N - 4 ? N - 1 : g;
          } else {
            let best = Infinity;
            for (let i = 0; i < N; i++) if (!broken[i] && (broken[i - 1] || broken[i + 1])) { const d = Math.abs(fx(i) - s.g[0]); if (d < best) { best = d; front = i; } }
          }
          s.front = front;
          // Which way the torn part lies from the front. Starting at an end hole, the tear runs in from that end.
          s.side = front < 0 ? 1 : broken[front + 1] ? 1 : broken[front - 1] ? -1 : front === N - 1 ? 1 : front === 0 ? -1 : (s.g[0] >= fx(front) ? 1 : -1);
          // The pull that counts is the hand moving away from the tear front: how much further the hand is from
          // the front than the paper's own grip point is. That excess makes the bend, and each step of it adds
          // tension, more the tighter the bend already is. When a hole goes, the front moves on, the paper's
          // own distance grows and part of the tension is released; a still hand adds nothing and it relaxes.
          const hand = s.hand || s.p;
          const hl = rot(-s.th, hand[0] - s.C[0], hand[1] - s.C[1]); hl[0] += W / 2; hl[1] += H / 2;
          const F = front >= 0 ? [fx(front), 0] : [s.g[0], 0];
          const E = Math.max(0, Math.hypot(hl[0] - F[0], hl[1] - F[1]) - Math.hypot(s.g[0] - F[0], s.g[1] - F[1]) - 2);
          s.B = (2.3 - paperTune().stiff * 1.85) * (1 - Math.exp(-E / 40)) * (s.ok ? 1 : 0.45);
          // Work put in: pulling the slip away from the stub. Movement away from the line counts fully, along it
          // a little over half, back toward it not at all. Measured on the page, not against the paper (which
          // sags toward the hand as holes go).
          const hp = s.hp || hand; s.hp = [hand[0], hand[1]];
          const mx = hand[0] - hp[0], my = hand[1] - hp[1];
          const intact = broken.reduce((n2, b2) => n2 + (b2 ? 0 : 1), 0);
          // Near the end the whole flap hangs on the last holes: any pull counts.
          const work = intact <= 4 ? Math.hypot(mx, my) : Math.max(0, my + 0.6 * Math.abs(mx));
          s.T = s.T || 0;
          if (s.ok && work > 0.01) s.T += work * 0.24 * Math.exp(1.5 * s.B);
          else if (performance.now() - (s.moved || 0) > 80) s.T *= Math.exp(-dt * 1.6); // relaxes once the hand is still
          const first = !broken.some(Boolean) ? 2.4 : 0.35 + 0.65 * (intact / N); // the first hole takes the most building up; the last go easily
          if (front >= 0 && s.ok && s.T >= strength[front] * 1.5 * first && breaksThisFrame < 1) {
            broken[front] = true; breaksThisFrame++; left--;
            s.T *= 0.66;                                       // part of the tension goes with the snap
            s.Bv = (s.Bv || 0) + 0.9;                          // and the curve follows through
            const pm = Math.hypot(s.pull[0], s.pull[1]) || 1;  // the sheet lurches a touch toward the hand
            s.V[0] += (s.pull[0] / pm) * 22; s.V[1] += (s.pull[1] / pm) * 22;
          }
          for (let i = 0; i < N; i++) strain[i] = 0;
          if (front >= 0) strain[front] = 1.2 + (s.T / (strength[front] * 1.5 * first)) * strength[front];
        }
        if (left === 0) detach();
      } else {
        F[0] -= 1.1 * s.V[0]; F[1] -= 1.1 * s.V[1]; F[2] -= 2.5 * I * s.om;
        // In the hand the slip is pinched, not pinned: it swings, but the grip keeps it from flopping right over
        // (held by its bottom edge it would otherwise hang upside down).
        if (s.held) { let w = s.th % (2 * Math.PI); if (w > Math.PI) w -= 2 * Math.PI; else if (w < -Math.PI) w += 2 * Math.PI; F[2] -= I * (14 * w + 1.5 * s.om); }
        if (!s.held) F[2] += Math.sin(performance.now() / 140 + (s.g ? s.g[0] : 0)) * 0.0009 * I * Math.hypot(s.V[0], s.V[1]); // flutter
      }
      s.V[0] += F[0] * dt; s.V[1] += F[1] * dt; s.om += (F[2] / I) * dt;
      if (!s.free) { s.V[0] *= 0.985; s.V[1] *= 0.985; s.om *= 0.97; } // paper is light: the air takes a lot
      // A guard, never reached in normal use: no hiccup (a slow frame, a stray event) can throw the paper about.
      const sp = Math.hypot(s.V[0], s.V[1]); if (sp > 4000) { s.V[0] *= 4000 / sp; s.V[1] *= 4000 / sp; }
      if (Math.abs(s.om) > 30) s.om = Math.sign(s.om) * 30;
      s.C[0] += s.V[0] * dt; s.C[1] += s.V[1] * dt; s.th += s.om * dt;
      return strain;
    }

    function paint(strain) {
      const s = st;
      const t = at(s, [0, 0]);
      const lift = s.free ? Math.max(-14, Math.min(14, s.V[1] * 0.012)) : Math.max(0, Math.min(12, (s.pull ? s.pull[1] : 0) / KP * 0.25));
      const yaw = s.free ? Math.max(-18, Math.min(18, -s.V[0] * 0.012)) : 0;
      if (paper.on) paper.draw(s);
      else s.el.style.transform = `translate3d(${t[0].toFixed(2)}px, ${t[1].toFixed(2)}px, 0) rotate(${s.th.toFixed(4)}rad) rotateX(${lift.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`;
      if (!s.free) drawPerf(s, strain);
    }

    function run() {
      if (raf) return;
      last = performance.now();
      const tick = (now) => {
        raf = 0;
        if (!st) { if (paper.on) paper.hide(busy); return; }
        try { frame(now); } catch (err) {
          // Whatever went wrong, never leave a dead drawing over the page: put the real form back.
          if (window.console) console.error('slip:', err);
          paper.hide(); form.classList.remove('is-away'); form.style.transform = ''; st = null; slipEl.classList.remove('is-held');
        }
      };
      const frame = (now) => {
        // The frame's own clock can read a hair earlier than the moment the loop was started: never step backwards.
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
        breaksThisFrame = 0;
        let strain = null;
        if (st.cone) {
          const n = Math.ceil(dt * 1200);
          for (let k = 0; k < n && st.cone; k++) {
            cone.step(dt / n, st.held, st.hand, st.ok);
            if (cone.k >= N) {
              // The last hole went: the sheet leaves the cone and becomes the free, rigid slip in the hand.
              const gp = cone.grip(), folded = cone.folded;
              st.th = folded || !isFinite(gp.th) ? 0 : Math.max(-0.6, Math.min(0.6, gp.th));
              const r = rot(st.th, st.g[0] - W / 2, st.g[1] - H / 2), at0 = st.held && st.hand ? st.hand : gp.p;
              st.C = [at0[0] - r[0], at0[1] - r[1]]; st.om = 0;
              const hv = Math.hypot(st.hv[0], st.hv[1]) || 1, cap = Math.min(1, 1800 / hv); st.V = [st.hv[0] * cap, st.hv[1] * cap];
              paper.freeze(st);
              st.cone = false; detach();
            }
          }
          if (!st) return;
          if (st.cone) { paper.draw(st); drawPerf(st, st.held ? cone.strain() : null); }
          else paint(null);
          if (st.cone && !st.held && cone.still()) {
            // Let go and settled: what is still attached lies flat where it was, and the real form comes back.
            cone.flat(); paper.hide(); form.style.transform = ''; st = null; drawPerf(null);
            if (askAfter) { askAfter = false; form.reportValidity(); }
            return;
          }
          raf = requestAnimationFrame(tick);
          return;
        }
        const n = Math.ceil(dt / (1 / 720)); // small steps: the intact line is stiff
        for (let k = 0; k < n && st; k++) strain = step(dt / n) || strain;
        if (!st) return; // reduced motion: the torn slip is simply gone
        paint(strain);
        // A torn slip cannot stay on screen for ever. If the hand has not moved for a while (or the page missed
        // the release), it is let go; and however it got there, a loose slip is cleared after twelve seconds.
        if (st.free && st.held && now - Math.max(st.moved || 0, st.since || 0) > 2500) { st.held = false; slipEl.classList.remove('is-held'); }
        if (st.free && performance.now() - st.since > 12000) { finishFlight(); return; }
        if (st.free && !st.held && gone()) { finishFlight(); return; }
        // An attached sheet at rest stops the loop; nothing runs while nothing moves.
        if (!st.free && !st.held && Math.abs(st.om) < 0.002 && Math.hypot(st.V[0], st.V[1]) < 0.5 && (st.L || 0) < 0.5 && Math.abs(st.Lv || 0) < 1) {
          // At rest: the real form comes back (moved to where the paper lies, if it is half torn).
          if (paper.on) { paper.hide(); paint(null); }
          if (!broken.some(Boolean)) { form.style.transform = ''; st = null; drawPerf(null); }
          if (askAfter) { askAfter = false; form.reportValidity(); }
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    function gone() {
      const corner = restCorner();
      const pts = [[0, 0], [W, 0], [0, H], [W, H]].map((q) => { const p = at(st, q); return [corner[0] + p[0], corner[1] + p[1]]; });
      const vw = window.innerWidth, vh = window.innerHeight;
      return pts.every((p) => p[1] > vh + 20) || pts.every((p) => p[0] > vw + 20) || pts.every((p) => p[0] < -20) || pts.every((p) => p[1] < -20) || performance.now() - st.since > 6000;
    }

    // Torn free: the real form stays put (hidden) and a stand-in sheet carries on in the hand.
    function detach() {
      const s = st;
      if (s.held) s.catchUp = { from: at(s, s.g), t0: performance.now() };
      if (paper.on) {
        s.free = true; s.since = performance.now();
        drawPerf(s);
        if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
        if (still.matches) { paper.hide(true); st = null; }
        send();
        return;
      }
      const ghost = form.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      ghost.querySelectorAll('[name]').forEach((n) => n.removeAttribute('name'));
      ghost.querySelectorAll('[placeholder]').forEach((n) => n.removeAttribute('placeholder')); // the ink layer carries the words
      ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
      ghost.classList.add('slip-ghost');
      ghost.style.left = form.offsetLeft + 'px'; ghost.style.top = form.offsetTop + 'px'; ghost.style.width = W + 'px';
      slipEl.appendChild(ghost);
      form.style.transform = ''; form.classList.add('is-away');
      s.el = ghost; s.free = true; s.since = performance.now();
      drawPerf(s);
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
      if (still.matches) { ghost.remove(); st = null; }
      send();
    }
    function finishFlight() {
      if (paper.on) paper.hide(busy);
      else if (st && st.el !== form) st.el.remove();
      st = null;
    }
    let askAfter = false;


    // ── The bend, simulated: a cone of paper around the tear front ──
    // While the slip is still attached it is one physical thing: a sheet that cannot stretch, fixed to the
    // stub along the holes still intact, bending as a cone whose tip is the tear front. The cone is a chain
    // of directions (unit vectors, one per ruling fanning out from the tip) that keeps its spacing (paper
    // does not stretch), resists bending, and cannot pass behind the page. The hand holds the grabbed point
    // on the line of sight through the pointer, so pulling away from the stub brings the paper toward the
    // viewer. When the paper can no longer reach the hand, the shortfall is the tension on the front hole;
    // past its strength the hole snaps, the tip moves on one hole, the freed paper gives, and it builds again.
    const cone = (() => {
      const M = 17, DB = Math.PI / (M - 1), D0 = 2 * Math.sin(DB / 2), C2 = 2 * Math.cos(DB), CD = Math.cos(DB), SD = Math.sin(DB);
      const FCAM = 1400;            // camera distance: how much a lift toward the viewer shows
      const BEND = 3e-6;          // bending compliance: lower is stiffer (card), higher is floppier (silk)
      const HANDC = 0.01, DAMP = 30, PINCH = 10, PACE = 6, HOLD = 9, RISE = 0.5, ZCAP = 115, GIVE = 2.6, PEEL = 12, ROLL = 24, CROSS = 1, OVER = 2.75, LEANPULL = 26, FLAT = 0.6, STEP = 7, FIRSTX = 12;
      const c = new Float64Array(M * 3), v = new Float64Array(M * 3), x = new Float64Array(M * 3), bw = new Float64Array(M), zc = new Float64Array(M);
      const c2 = new Float64Array(M * 3), v2 = new Float64Array(M * 3);
      let end = 1, k = 0, ax = 0, a = -1, L = 100, bg = 1, gj = 0, gu = 0, g = [0, 0];
      let T = 0, load = 0, lift = 0, lag = 0, lastSnap = 0, ph = null, behind = 0, sHold = -1, given = 0, turned = 0;
      // The fold, for a pull across the sheet: a line (point fp, unit normal fn toward the folded side), how far the
      // grip lies past it (ft), how strongly it is on (fon, eased), and how far it has run past the tear front (fover).
      let fpx = 0, fpy = 0, fnx = 1, fny = 0, fon = 0, fover = 0, folding = false, fD = 0, fphi = 0, fshort = 0, gz = 0;
      const o3 = [0, 0, 0];
      const pitch = () => W / N;
      function flat() { for (let i = 0; i < M; i++) { c[i * 3] = a * Math.cos(i * DB); c[i * 3 + 1] = Math.sin(i * DB); c[i * 3 + 2] = 0; v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0; } }
      // How much paper lies along each ruling: where there is little, the chain is free to hinge.
      function reach(beta, ax0, a0, k0) {
        const att = W - k0 * pitch(), torn = k0 * pitch();
        const cs = Math.cos(beta), sn = Math.max(1e-4, Math.sin(beta));
        const side = cs >= 0 ? att : torn;
        return Math.min(side / Math.max(1e-4, Math.abs(cs)), H / sn);
      }
      function weights() { for (let i = 0; i < M; i++) { const r = reach(i * DB, ax, a, k); bw[i] = Math.max(0.3, Math.min(1, r / 110)); zc[i] = Math.min(0.75, 2.2 * ZCAP / Math.max(60, r)); } }
      function setGrip() {
        const dx = a * (g[0] - ax), dy = Math.max(0, g[1]);
        L = Math.max(36, Math.hypot(dx, dy));
        bg = Math.max(2.2 * DB, Math.min(Math.PI - 0.5 * DB, Math.atan2(dy, dx)));
        gj = Math.min(M - 2, Math.floor(bg / DB)); gu = bg / DB - gj;
      }
      function tip() { ax = end > 0 ? W - k * pitch() : k * pitch(); a = end > 0 ? -1 : 1; }
      // Direction of the ruling at angle beta: turned evenly between the two nodes either side, so every part
      // of the sheet keeps its true size (neighbouring nodes are always exactly one step of angle apart).
      function dir(arr, beta, out) {
        const t = Math.max(0, Math.min(M - 1 - 1e-6, beta / DB)), i = Math.floor(t), u = t - i;
        const w0 = Math.sin((1 - u) * DB) / SD, w1 = Math.sin(u * DB) / SD;
        for (let d = 0; d < 3; d++) out[d] = w0 * arr[i * 3 + d] + w1 * arr[(i + 1) * 3 + d];
      }
      // Where a point of the flat sheet is now: [x, y, z] in the sheet's rest frame, z toward the viewer.
      function pos(px, py, out, flatOnly) {
        let qx = px, qy = py, zf = 0;
        if (!flatOnly && fon > 0.002) {
          // Past the fold line the paper goes round a roll (radius ROLL) and stands up from it, leaning over toward
          // the viewer and the part still attached: turned, but not laid flat (that waits for the last hole).
          const t = (px - fpx) * fnx + (py - fpy) * fny;
          if (t > 0) {
            const R = ROLL, bx = px - fnx * t, by = py - fny * t, u = t / R;
            if (u < fphi) { const sn = R * Math.sin(u); qx = bx + fnx * sn; qy = by + fny * sn; zf = R * (1 - Math.cos(u)); }
            else { const cf = Math.cos(fphi), sf = Math.sin(fphi), e = t - fphi * R, sn = R * sf + cf * e; qx = bx + fnx * sn; qy = by + fny * sn; zf = R * (1 - cf) + sf * e; }
            zf *= FLAT; // drawn a little lower than it stands, so the camera's perspective does not pull it off the pointer
          }
        }
        const dx = qx - ax, r = Math.hypot(dx, qy);
        if (r < 1e-6 || qy < 0) { out[0] = qx; out[1] = qy; out[2] = zf; return; }
        const beta = Math.atan2(qy, a * dx);
        dir(c, beta, out);
        const m = r / (Math.hypot(out[0], out[1], out[2]) || 1);
        out[0] = ax + out[0] * m; out[1] *= m; out[2] = Math.max(0, out[2] * m) + zf;
      }
      // A pull across the sheet. The sheet folds over a crease that always starts exactly at the tear front (holes
      // still intact are paper still joined to the stub, so nothing before the front can lift) and runs square to
      // the way the hand has gone. Past the crease the paper goes round a small roll and stands up, leaning toward
      // the viewer; how far it leans is whatever puts the grabbed point under the pointer. The lean is what pulls
      // on the front hole: the further the flap is drawn over, the harder it peels. When the hole goes, the front
      // and the crease move on one hole together and the flap eases back a little. Only fully leaned over and still
      // short does the pointer get ahead of the paper.
      function leanAt(tg, phi) { const R = ROLL; return tg > R * phi ? R * Math.sin(phi) + Math.cos(phi) * (tg - R * phi) : R * Math.sin(tg / R); }
      function aimFold(held, hand, h) {
        let want = 0, phiWant = 0, short2 = 0;
        if (held && hand) {
          // The pointer, taken back through the camera to the height the grip stands at, so the grip sits under it on screen.
          const sc = FCAM / (FCAM - Math.min(gz, 0.4 * FCAM));
          const hx = W / 2 + (hand[0] - W / 2) / sc, hy = hand[1] / sc, dx = g[0] - hx, dy = g[1] - hy, D = Math.hypot(dx, dy);
          fD = D;
          if (D > 3) {
            const nx = dx / D, ny = dy / D;
            // Across means toward the part still attached. Anything else is a pull away, and the cone handles it.
            // It must go clearly along the line, and not away from the stub: a pull down off the bottom edge is not across.
            if (a * nx < (folding ? -0.18 : -0.3) && ny > (folding ? -0.62 : -0.45) && k < N) {
              want = 1;
              const tg = (g[0] - ax) * nx + g[1] * ny, an = tg - D; // the grip past the crease, and where it must land
              if (tg > 3) {
                if (an <= leanAt(tg, OVER)) { phiWant = OVER; short2 = leanAt(tg, OVER) - an; }
                else { let lo = 0, hi = OVER; for (let q = 0; q < 22; q++) { const md = (lo + hi) / 2; if (leanAt(tg, md) > an) lo = md; else hi = md; } phiWant = (lo + hi) / 2; }
              } else short2 = D;            // the grip is not past the crease yet: nothing can fold until a hole goes
              const e2 = fon < 0.5 ? 1 : 1 - Math.exp(-h / 0.018);
              let mx = fnx + (nx - fnx) * e2, my = fny + (ny - fny) * e2; const mm = Math.hypot(mx, my) || 1; fnx = mx / mm; fny = my / mm;
            }
          }
        }
        folding = want > 0;
        if (folding) {
          fon = 1; fpy = 0;
          fpx += (ax - fpx) * (fphi < 0.02 ? 1 : 1 - Math.exp(-h / 0.014));   // the crease starts at the tear front
          fphi += (phiWant - fphi) * (1 - Math.exp(-h / 0.014));
          fshort += (short2 - fshort) * (1 - Math.exp(-h / 0.008));
        } else {
          // Let go, or no longer pulled across: the flap lies back down.
          fphi *= Math.exp(-h / 0.06); fshort *= Math.exp(-h / 0.02);
          if (fphi < 0.01) { fphi = 0; fon = 0; }
        }
        // What pulls on the front hole: the pointer having gone past it along the line, counted only as far as the
        // flap has really been lifted (or the hand is really ahead of the paper). So wherever the slip is held, by
        // the corner or right beside the line, the tear keeps pace with the hand. Drawn right over and still short,
        // or leaned almost flat, it peels as well.
        const along = held && hand && folding ? a * (hand[0] - ax) : 0, lifted = Math.min(1, (k === 0 ? Math.max(0, fphi - 0.5) / 0.6 : fphi / 0.9) + fshort / 10); // the first hole wants the flap properly up
        fover = Math.max(lifted * Math.max(0, along - (k === 0 ? FIRSTX : 0)) * (HOLD / STEP), 0.6 * fshort, Math.max(0, fphi - 2.3) * LEANPULL);
        if (fon) { pos(g[0], g[1], o3); gz += (o3[2] - gz) * (1 - Math.exp(-h / 0.05)); } else gz = 0;
      }
      // The tip moves (a hole went, or the tear starts from the other end): describe the same surface, and
      // its motion, as a cone around the new tip.
      function retip(end1, k1) {
        const ax1 = end1 > 0 ? W - k1 * pitch() : k1 * pitch(), a1 = end1 > 0 ? -1 : 1;
        const pv = [0, 0, 0];
        for (let i = 0; i < M; i++) {
          const beta = i * DB, rho = Math.max(24, Math.min(360, 0.7 * reach(beta, ax1, a1, k1)));
          const qx = ax1 + a1 * rho * Math.cos(beta), qy = rho * Math.sin(beta);
          pos(qx, qy, o3, true);
          let nx = o3[0] - ax1, ny = o3[1], nz = o3[2]; const m = Math.hypot(nx, ny, nz) || 1;
          c2[i * 3] = nx / m; c2[i * 3 + 1] = ny / m; c2[i * 3 + 2] = nz / m;
          const dx = qx - ax, r = Math.hypot(dx, qy);
          dir(v, Math.atan2(Math.max(0, qy), a * dx), pv);
          v2[i * 3] = pv[0] * r / m; v2[i * 3 + 1] = pv[1] * r / m; v2[i * 3 + 2] = pv[2] * r / m;
        }
        end = end1; k = k1; tip();
        c.set(c2); v.set(v2);
        for (let i = 1; i < M; i++) {
          const p0 = i * 3, q0 = p0 - 3, d = c[p0] * c[q0] + c[p0 + 1] * c[q0 + 1] + c[p0 + 2] * c[q0 + 2];
          const ex = c[p0] - d * c[q0], ey = c[p0 + 1] - d * c[q0 + 1], ez = c[p0 + 2] - d * c[q0 + 2], m = Math.hypot(ex, ey, ez) || 1;
          if (i === 1) { c[0] = a1; c[1] = 0; c[2] = 0; }
          c[p0] = CD * c[q0] + SD * ex / m; c[p0 + 1] = CD * c[q0 + 1] + SD * ey / m; c[p0 + 2] = CD * c[q0 + 2] + SD * ez / m;
        }
        // What is still attached stays exactly on the page.
        c[0] = a; c[1] = 0; c[2] = 0; v[0] = v[1] = v[2] = 0;
        weights(); setGrip();
      }
      // Take hold. The tear runs in from one end of the line: the one the first pull opens, with a lean
      // toward the end nearer the hand.
      function grab(grip, pull, live) {
        g = [grip[0], grip[1]];
        let e1 = 0, k1 = 0;
        if (broken[N - 1]) { e1 = 1; while (k1 < N && broken[N - 1 - k1]) k1++; }
        else if (broken[0]) { e1 = -1; while (k1 < N && broken[k1]) k1++; }
        else {
          const m = Math.hypot(pull[0], pull[1]) || 1;
          const tq = ((g[0] - W / 2) * pull[1] - g[1] * pull[0]) / (m * W / 2);
          e1 = tq + 1.3 * (g[0] - W / 2) / (W / 2) >= 0 ? 1 : -1;
        }
        if (live && e1 === end && k1 === k) { setGrip(); return; }
        end = e1; k = k1; tip(); flat(); weights(); setGrip(); T = 0; load = 0; lag = 0; fon = 0; fover = 0; folding = false; fphi = 0; fshort = 0;
      }
      // How far short the paper falls of a point on the line of sight. Too far to reach counts in full; a hand
      // that has crossed back over the sheet (peeling it across) counts for a little over half.
      function short(hand, ux, uy, uz, sq) {
        const px = hand[0] + sq * ux - ax, py = hand[1] + sq * uy, pz = sq * uz, rT = Math.hypot(px, py, pz) || 1;
        const psi = Math.acos(Math.max(-1, Math.min(1, a * px / rT)));
        return Math.hypot(rT > L ? rT - L : 0.6 * (L - rT), Math.max(0, psi - bg) * L);
      }
      function step(h, held, hand, ok) {
        // In the hand the paper is light and stiff: it follows without ringing. Let go, it settles a little more freely.
        aimFold(held, hand, h);
        const damp = Math.exp(-h * (held ? DAMP * 9 : DAMP));
        for (let i = 0; i < M * 3; i++) { v[i] *= damp; x[i] = c[i] + v[i] * h; }
        const pinned = (W - k * pitch()) > 1.5 * pitch() ? 2 : 1;
        let tx = 0, ty = 0, tz = 0, wx = 0, wy = 0, wz = 0, has = false, ux = 0, uy = 0, uz = 1, sLo = 0, sHi = 0, over = 0;
        if (held) {
          // The hand: the nearest point to the grip on the line of sight through the pointer.
          const j = gj * 3;
          let nx = (1 - gu) * x[j] + gu * x[j + 3], ny = (1 - gu) * x[j + 1] + gu * x[j + 4], nz = (1 - gu) * x[j + 2] + gu * x[j + 5];
          const Gx = ax + L * nx, Gy = L * ny, Gz = L * nz;
          ux = W / 2 - hand[0]; uy = -hand[1]; uz = FCAM; const um = Math.hypot(ux, uy, uz); ux /= um; uy /= um; uz /= um;
          sLo = PINCH / uz; sHi = Math.max(sLo, Math.min(RISE * L, ZCAP) / uz);
          // Where along the line of sight the hand holds the paper: the depth the paper can best reach, and of
          // those the one nearest where it already is.
          const sG = Math.max(sLo, Math.min(sHi, (Gx - hand[0]) * ux + (Gy - hand[1]) * uy + Gz * uz));
          let lo = sLo, hi = sHi, s0 = sG; over = short(hand, ux, uy, uz, sG);
          if (over > 0.01) {
            let best = over;
            for (let q = 0; q <= 12; q++) { const sq = sLo + (sHi - sLo) * q / 12, o = short(hand, ux, uy, uz, sq); if (o < best - 1e-9) { best = o; s0 = sq; } }
            lo = Math.max(sLo, s0 - (sHi - sLo) / 12); hi = Math.min(sHi, s0 + (sHi - sLo) / 12);
            for (let q = 0; q < 14; q++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (short(hand, ux, uy, uz, m1) < short(hand, ux, uy, uz, m2)) hi = m2; else lo = m1; }
            const sm = (lo + hi) / 2, om = short(hand, ux, uy, uz, sm); if (om <= best) { best = om; s0 = sm; }
            over = best;
          }
          // The hand does not jump in depth: it eases to the depth it wants.
          sHold = sHold < 0 ? s0 : sHold + (s0 - sHold) * (1 - Math.exp(-h / 0.04));
          sHold = Math.max(sLo, Math.min(sHi, sHold));
          tx = hand[0] + sHold * ux; ty = hand[1] + sHold * uy; tz = sHold * uz; has = true;
          wx = tx; wy = ty; wz = tz; // where the hand actually is, before the aim is brought within reach
          // The hand never asks the paper for a place it cannot be: the aim is brought back onto what the sheet
          // can reach (its own length from the tip, no further round than it lies flat). The pull that is left
          // over is the tension, measured below; it never fights the paper, so nothing shakes.
          { let rx = a * (tx - ax), ry = ty, rz = Math.max(0, tz), rT = Math.hypot(rx, ry, rz) || 1;
            rx /= rT; ry /= rT; rz /= rT;
            if (Math.acos(Math.max(-1, Math.min(1, rx))) > bg) { const m = Math.hypot(ry, rz) || 1; rx = Math.cos(bg); ry = Math.sin(bg) * ry / m; rz = Math.sin(bg) * rz / m; }
            tx = ax + a * L * rx; ty = L * ry; tz = L * rz; }
        }
        // Bending: each ruling wants to lie on the great circle through its neighbours (a flat sheet).
        for (let i = 1; i < M - 1; i++) {
          const p0 = (i - 1) * 3, p1 = i * 3, p2 = (i + 1) * 3;
          const bx = x[p0] + x[p2] - C2 * x[p1], by = x[p0 + 1] + x[p2 + 1] - C2 * x[p1 + 1], bz = x[p0 + 2] + x[p2 + 2] - C2 * x[p1 + 2];
          const C = Math.hypot(bx, by, bz); if (C < 1e-9) continue;
          const wa = i - 1 < pinned ? 0 : 1, wb = i < pinned ? 0 : 1, wc = 1;
          const dl = -1 / (wa + wc + C2 * C2 * wb + (BEND / bw[i]) / (h * h));
          x[p0] += wa * dl * bx; x[p0 + 1] += wa * dl * by; x[p0 + 2] += wa * dl * bz;
          x[p2] += wc * dl * bx; x[p2 + 1] += wc * dl * by; x[p2 + 2] += wc * dl * bz;
          x[p1] -= wb * C2 * dl * bx; x[p1 + 1] -= wb * C2 * dl * by; x[p1 + 2] -= wb * C2 * dl * bz;
        }
        for (let it = 0; it < 4; it++) {
          // Attached paper lies on the page, flat.
          x[0] = a; x[1] = 0; x[2] = 0;
          if (pinned > 1) { x[3] = a * Math.cos(DB); x[4] = Math.sin(DB); x[5] = 0; }
          // Paper does not stretch: neighbouring rulings keep their angle.
          for (let i = 0; i < M - 1; i++) {
            const p0 = i * 3, p1 = p0 + 3;
            const dx = x[p1] - x[p0], dy = x[p1 + 1] - x[p0 + 1], dz = x[p1 + 2] - x[p0 + 2], d = Math.hypot(dx, dy, dz) || 1;
            const wa = i < pinned ? 0 : 1, wb = i + 1 < pinned ? 0 : 1; if (!(wa + wb)) continue;
            const f = (d - D0) / d / (wa + wb);
            x[p0] += wa * f * dx; x[p0 + 1] += wa * f * dy; x[p0 + 2] += wa * f * dz;
            x[p1] -= wb * f * dx; x[p1 + 1] -= wb * f * dy; x[p1 + 2] -= wb * f * dz;
          }
          // Every ruling keeps its length, and nothing goes behind the page.
          for (let i = pinned; i < M; i++) {
            const p0 = i * 3; if (x[p0 + 2] < 0) x[p0 + 2] = 0; else if (x[p0 + 2] > zc[i]) x[p0 + 2] = zc[i]; // nor rears up at the viewer
            const m = Math.hypot(x[p0], x[p0 + 1], x[p0 + 2]) || 1; x[p0] /= m; x[p0 + 1] /= m; x[p0 + 2] /= m;
          }
        }
        // The hand holds the grip exactly where it aims (the aim is always within reach), and the paper between
        // the attached edge and the hand is fitted to both ends: back from the hand, then out from the edge,
        // a few times over. Nothing pulls against anything, so nothing shakes.
        if (held && has && fon < 0.5) {
          const nx = a * (tx - ax) / L * a, ny = ty / L, nz = tz / L; // unit direction of the grip from the tip
          const j = gj * 3, k2 = j + 3;
          for (let rep2 = 0; rep2 < 3; rep2++) {
            // the two rulings either side of the grip, set about the aimed direction along the sheet's own run
            let ex = x[k2] - x[j], ey = x[k2 + 1] - x[j + 1], ez = x[k2 + 2] - x[j + 2];
            const dn = ex * nx + ey * ny + ez * nz; ex -= dn * nx; ey -= dn * ny; ez -= dn * nz;
            let m = Math.hypot(ex, ey, ez);
            if (m < 1e-7) { ex = -ny * a; ey = nx * a; ez = 0; m = Math.hypot(ex, ey) || 1; }
            ex /= m; ey /= m; ez /= m;
            const a0 = gu * DB, a1 = (1 - gu) * DB;
            x[j] = Math.cos(a0) * nx - Math.sin(a0) * ex; x[j + 1] = Math.cos(a0) * ny - Math.sin(a0) * ey; x[j + 2] = Math.cos(a0) * nz - Math.sin(a0) * ez;
            x[k2] = Math.cos(a1) * nx + Math.sin(a1) * ex; x[k2 + 1] = Math.cos(a1) * ny + Math.sin(a1) * ey; x[k2 + 2] = Math.cos(a1) * nz + Math.sin(a1) * ez;
            // back from the hand toward the attached edge
            for (let i = gj - 1; i >= pinned; i--) {
              const p0 = i * 3, q0 = p0 + 3;
              const d = x[p0] * x[q0] + x[p0 + 1] * x[q0 + 1] + x[p0 + 2] * x[q0 + 2];
              let fx2 = x[p0] - d * x[q0], fy2 = x[p0 + 1] - d * x[q0 + 1], fz2 = x[p0 + 2] - d * x[q0 + 2]; const m2 = Math.hypot(fx2, fy2, fz2) || 1;
              x[p0] = CD * x[q0] + SD * fx2 / m2; x[p0 + 1] = CD * x[q0 + 1] + SD * fy2 / m2; x[p0 + 2] = Math.max(0, CD * x[q0 + 2] + SD * fz2 / m2);
            }
            // and out from the attached edge to the hand
            for (let i = pinned; i <= gj; i++) {
              const p0 = i * 3, q0 = p0 - 3;
              const d = x[p0] * x[q0] + x[p0 + 1] * x[q0 + 1] + x[p0 + 2] * x[q0 + 2];
              let fx2 = x[p0] - d * x[q0], fy2 = x[p0 + 1] - d * x[q0 + 1], fz2 = x[p0 + 2] - d * x[q0 + 2]; const m2 = Math.hypot(fx2, fy2, fz2) || 1;
              x[p0] = CD * x[q0] + SD * fx2 / m2; x[p0 + 1] = CD * x[q0 + 1] + SD * fy2 / m2; x[p0 + 2] = CD * x[q0 + 2] + SD * fz2 / m2;
            }
          }
        }
        // Paper does not stretch, exactly: working out from the attached edge, each ruling is set at precisely its
        // own angle from the one before, in the direction the solve left it. Whatever the hand does, the sheet
        // keeps its size; a hand that asks for more simply gets ahead of the paper.
        for (let i = pinned; i < M; i++) {
          const p0 = i * 3, q0 = p0 - 3;
          const d = x[p0] * x[q0] + x[p0 + 1] * x[q0 + 1] + x[p0 + 2] * x[q0 + 2];
          let ex = x[p0] - d * x[q0], ey = x[p0 + 1] - d * x[q0 + 1], ez = x[p0 + 2] - d * x[q0 + 2], m = Math.hypot(ex, ey, ez);
          if (m < 1e-7) { ex = c[p0] - c[q0]; ey = c[p0 + 1] - c[q0 + 1]; ez = c[p0 + 2] - c[q0 + 2]; const d2 = ex * x[q0] + ey * x[q0 + 1] + ez * x[q0 + 2]; ex -= d2 * x[q0]; ey -= d2 * x[q0 + 1]; ez -= d2 * x[q0 + 2]; m = Math.hypot(ex, ey, ez) || 1; }
          x[p0] = CD * x[q0] + SD * ex / m; x[p0 + 1] = CD * x[q0 + 1] + SD * ey / m; x[p0 + 2] = CD * x[q0 + 2] + SD * ez / m;
        }
        for (let i = 0; i < M * 3; i++) { v[i] = (x[i] - c[i]) / h; c[i] = x[i]; }
        // Tension on the front hole: how far the hand is beyond what the paper can reach, counted more the
        // further the paper has been pulled off the page (a perforation peels more easily than it shears).
        let snapped = false;
        if (held && has) {
          const j = gj * 3; lift = Math.max(0, (1 - gu) * c[j + 2] + gu * c[j + 5]);
          // The paper also falls short when it simply cannot follow (it will not fold over or rear up): what is
          // left between the grip and the hand, once it has had a moment to move, counts like a hand crossed back.
          pos(g[0], g[1], o3);
          const gap = folding ? 0 : Math.hypot(o3[0] - wx, o3[1] - wy, o3[2] - wz);
          behind += (gap - behind) * (1 - Math.exp(-h / 0.05));
          over = Math.max(over, 0.25 * Math.max(0, behind - 40));
          // Each hole that goes lets the paper give a little: the pull already spent on it no longer counts, so
          // the next hole needs its own few pixels of pull. Ease the hand back and the count starts again.
          given = Math.min(given, over); over -= given;
          lag = over;
          load = over * (1 + 1.4 * lift);
          // Peeled across: the more of the flap has turned over toward the part still attached, the more the
          // front hole is being peeled rather than pulled, and a perforation peels easily.
          // Folding across: the pull on the front hole is how far the fold wants to run past it. The corner has to
          // curl a little before the first hole takes any of it.
          if (folding) { over = 0; lag = fover; load = CROSS * fover; if (k > 0 && N - k <= N / 4 && fphi > 0.8) load = Math.max(load, HOLD * 1.2); }
          // With most of the line gone the flap's leverage does the rest: a lifted flap keeps the last quarter tearing as the hand moves.
          if (k > 0 && N - k <= N / 4) load = Math.max(load, HOLD * 1.2 * Math.min(1, lift / 0.3));
          // Tension follows the hand: it builds only as the hand travels, and eases as soon as the paper can reach again.
          const ds = ph ? Math.hypot(hand[0] - ph[0], hand[1] - ph[1]) : 0; ph = [hand[0], hand[1]];
          if (load > T) T += (load - T) * (1 - Math.exp(-ds / (folding ? 0.8 : PACE))); else T = load + (T - load) * Math.exp(-h / 0.03);
          if (ok && k < N) {
            const idx = end > 0 ? N - 1 - k : k, left = N - k;
            const need = HOLD * (strength[idx] / 6.5) * (k === 0 ? 2.2 : 0.45 + 0.55 * left / N);
            if (T >= need && breaksThisFrame < 1 && performance.now() - lastSnap > 24) {
              lastSnap = performance.now();
              broken[idx] = true; breaksThisFrame++; snapped = true;
              T *= 0.5;                       // part of the tension goes with the hole
              given += GIVE;
              if (k + 1 < N) retip(end, k + 1); else k = N;
            }
          }
        } else { T *= Math.exp(-h * 12); load = 0; lag = 0; ph = null; behind = 0; sHold = -1; given = 0; }
        return snapped;
      }
      function strain() {
        const out = new Array(N).fill(0);
        if (k < N) { const idx = end > 0 ? N - 1 - k : k; out[idx] = 1.2 + Math.min(1, T / (HOLD * (strength[idx] / 6.5) * (k === 0 ? 2.2 : 1))) * strength[idx]; }
        return out;
      }
      function still2() {
        let m = 0; for (let i = 0; i < M; i++) m = Math.max(m, Math.abs(c[i * 3 + 2]), Math.abs(v[i * 3]) + Math.abs(v[i * 3 + 1]) + Math.abs(v[i * 3 + 2]));
        return m < 0.004 && fon === 0;
      }
      // The grip point on screen (sheet frame, with the camera's perspective), and the flap's turn in the page.
      function grip() {
        pos(g[0], g[1], o3);
        const sc = FCAM / (FCAM - Math.min(o3[2], 0.6 * FCAM));
        const p = [W / 2 + (o3[0] - W / 2) * sc, o3[1] * sc];
        const f0 = Math.atan2(g[1], g[0] - ax), f1 = Math.atan2(o3[1], o3[0] - ax);
        let th = f1 - f0; while (th > Math.PI) th -= 2 * Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
        return { p, th };
      }
      return { grab, step, pos, strain, grip, still: still2, flat, FCAM, get k() { return k; }, get T() { return T; }, get lift() { return lift; }, get lag() { return lag; }, get end() { return end; }, get folded() { return fon > 0 && fphi > 0.3; } };
    })();


    // ── Paper, drawn (WebGL) ──
    // While the slip is handled it is drawn rather than laid out, so it can bend. Paper bends one way at a
    // time, in one smooth roll: between the hand and the perforation runs a fold line, and the paper past it
    // rolls up around a wide cylinder, always toward the viewer, never back into the page. Pull harder and
    // more of it rolls; let go and it lies flat again. Flying, the trailing edge lifts a little in the air.
    // That roll is the free slip (torn off, in the hand or in the air), whose motion is the rigid physics
    // above. While the slip is still attached, the drawing is the simulated cone instead. At rest (even half
    // torn) the real form comes back. Without WebGL the rigid sheet is moved by a CSS transform instead.
    const paper = (() => {
      const COLS = 64;
      // How the paper feels, 0 to 1: stiffness (silk to card), spring (calm to bouncy), reach (corner to sheet).
      const TUNE = { stiff: 0.35, spring: 0.5, reach: 0.6 };
      let cv = null, gl = null, prog = null, bufP = null, bufUV = null, bufL = null, bufS = null, bufI = null, tex = null, nIdx = 0, SP = null;
      let ok = null, on = false, ROWS = 0, n = 0, Wm = 0, Hm = 0, POS = null, L = null, LOC = null;
      let backRGB = [0.8, 0.8, 0.8], vw = 0, vh = 0;
      function canGL() {
        if (ok !== null) return ok;
        try {
          cv = document.createElement('canvas');
          cv.className = 'paper-gl'; cv.setAttribute('aria-hidden', 'true');
          gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
          ok = !!gl && setup();
        } catch (e) { ok = false; }
        return ok;
      }
      function sh(type, src) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
      function setup() {
        const vs = sh(gl.VERTEX_SHADER, `
          attribute vec3 p; attribute vec2 uv; attribute float l; attribute float sp;
          uniform vec2 view; uniform vec2 vp; uniform float f; uniform mediump float shadow;
          varying vec2 vUV; varying float vL; varying float vS;
          void main() {
            vec3 q = p;
            if (shadow > 0.5) { q.xy += q.z * vec2(0.22, 0.38); q.z = 0.0; }
            float s = f / (f - q.z);
            vec2 c = vp;
            vec2 xy = c + (q.xy - c) * s;
            gl_Position = vec4(xy / view * 2.0 - 1.0, -q.z / 2000.0, 1.0);
            gl_Position.y = -gl_Position.y;
            vUV = uv; vL = l; vS = sp;
          }`);
        const fs = sh(gl.FRAGMENT_SHADER, `
          precision mediump float;
          uniform sampler2D tex; uniform mediump float shadow; uniform vec3 back;
          varying vec2 vUV; varying float vL; varying float vS;
          void main() {
            if (shadow > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.2); return; }
            vec3 c = gl_FrontFacing ? back : texture2D(tex, vUV).rgb; // the mesh winds clockwise on screen
            gl_FragColor = vec4(c * vL + vec3(vS), 1.0);
          }`);
        prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
        bufP = gl.createBuffer(); bufUV = gl.createBuffer(); bufL = gl.createBuffer(); bufS = gl.createBuffer(); bufI = gl.createBuffer();
        tex = gl.createTexture();
        return true;
      }

      // The slip as it looks right now, painted onto a texture: paper, rules, labels and the typed words.
      // Painted ahead of time, while the writer pauses, so grabbing it costs nothing; repainted if stale.
      let cache = null;
      function prepaint() {
        if (!canGL() || on) return;
        const t0 = form.style.transform; form.style.transform = 'none';
        const r = form.getBoundingClientRect(); form.style.transform = t0;
        if (!r.width) return;
        cache = { key: key(), c: render(r), w: r.width, h: r.height };
      }
      const key = () => fields.map((f) => f.box.value).join('\u0000') + '|' + form.offsetWidth + 'x' + form.offsetHeight + '|' + document.documentElement.dataset.theme;
      function paint() {
        const t0 = form.style.transform; form.style.transform = 'none';
        const r = form.getBoundingClientRect();
        const c = cache && cache.key === key() ? cache.c : render(r);
        const dpr = c.width / r.width;
        const px = c.getContext('2d').getImageData(Math.round(6 * dpr), c.height - 4, 1, 1).data;
        backRGB = [Math.min(1, px[0] / 255 * 1.18 + 0.03), Math.min(1, px[1] / 255 * 1.18 + 0.03), Math.min(1, px[2] / 255 * 1.18 + 0.03)].map((v2) => v2 > 0.6 ? v2 * 0.93 : v2); // the back: same paper, in its own shade
        PALE = Math.max(0, Math.min(1, ((px[0] + px[1] + px[2]) / 765 - 0.35) / 0.4));
        SHEEN = 0.2 * (1 - PALE);                                              // dark paper shows a sheen; light paper shows shade
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        form.style.transform = t0;
        return r;
      }
      function render(r) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const c = document.createElement('canvas');
        c.width = Math.ceil(r.width * dpr); c.height = Math.ceil(r.height * dpr);
        const x = c.getContext('2d'); x.scale(dpr, dpr);
        const cs = getComputedStyle(slipEl);
        const paper = cs.getPropertyValue('--paper').trim() || '#222';
        x.fillStyle = getComputedStyle(form).backgroundColor || paper; x.fillRect(0, 0, r.width, r.height);
        x.strokeStyle = cs.getPropertyValue('--line').trim(); x.lineWidth = 1;
        x.strokeRect(0.5, -1, r.width - 1, r.height + 0.5);
        // Blanks and the ruled message area.
        $$('input', form).forEach((el) => { const b = el.getBoundingClientRect(); x.strokeStyle = cs.getPropertyValue('--line-strong').trim(); x.beginPath(); x.moveTo(b.left - r.left, b.bottom - r.top - 0.5); x.lineTo(b.right - r.left, b.bottom - r.top - 0.5); x.stroke(); });
        $$('textarea', form).forEach((el) => {
          const b = el.getBoundingClientRect(); x.strokeStyle = cs.getPropertyValue('--line').trim();
          for (let y = b.top - r.top + 6 + 25.5; y < b.bottom - r.top; y += 26) { x.beginPath(); x.moveTo(b.left - r.left, y); x.lineTo(b.right - r.left, y); x.stroke(); }
        });
        // Every visible word, line by line, where the page put it.
        const walk = document.createTreeWalker(form, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let t = walk.nextNode(); t; t = walk.nextNode()) {
          const host = t.parentElement;
          if (!host || host.closest('textarea, .slip-key, .sr-only') || !t.data.trim()) continue;
          const st2 = getComputedStyle(host);
          x.font = st2.fontWeight + ' ' + st2.fontSize + ' ' + st2.fontFamily;
          x.fillStyle = st2.color;
          try { x.letterSpacing = st2.letterSpacing === 'normal' ? '0px' : st2.letterSpacing; } catch (e) {}
          x.textBaseline = 'middle';
          const up = st2.textTransform === 'uppercase';
          let line = '', top = null, left = 0, mid = 0;
          const flush = () => { if (line.trim()) x.fillText(up ? line.toUpperCase() : line, left, mid); line = ''; };
          for (let k = 0; k < t.data.length; k++) {
            range.setStart(t, k); range.setEnd(t, k + 1);
            const b = range.getBoundingClientRect();
            if (!b.width && t.data[k] !== ' ') continue;
            if (top === null || Math.abs(b.top - top) > 4) { flush(); top = b.top; left = b.left - r.left; mid = b.top - r.top + b.height / 2; }
            line += t.data[k];
          }
          flush();
        }
        // Empty fields show their placeholders.
        $$('input, textarea', form).forEach((el) => {
          if (el.value) return;
          const b = el.getBoundingClientRect(), st2 = getComputedStyle(el);
          x.font = st2.fontSize + ' ' + st2.fontFamily; x.fillStyle = cs.getPropertyValue('--faint').trim(); x.textBaseline = 'middle';
          x.fillText(el.placeholder, b.left - r.left + 2, b.top - r.top + 6 + 13);
        });
        return c;
      }

      function build(r) {
        Wm = r.width; Hm = r.height;
        ROWS = Math.max(8, Math.round((COLS - 1) * Hm / Wm) + 1);
        n = COLS * ROWS;
        POS = new Float32Array(n * 3); L = new Float32Array(n); SP = new Float32Array(n); LOC = new Float32Array(n * 2);
        const UV = new Float32Array(n * 2);
        for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
          const k = j * COLS + i;
          LOC[k * 2] = (i / (COLS - 1)) * Wm; LOC[k * 2 + 1] = (j / (ROWS - 1)) * Hm;
          UV[k * 2] = i / (COLS - 1); UV[k * 2 + 1] = j / (ROWS - 1);
        }
        const idx = [];
        for (let j = 0; j + 1 < ROWS; j++) for (let i = 0; i + 1 < COLS; i++) { const k = j * COLS + i; idx.push(k, k + 1, k + COLS, k + 1, k + COLS + 1, k + COLS); }
        nIdx = idx.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, bufUV); gl.bufferData(gl.ARRAY_BUFFER, UV, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      }
      function size() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        vw = document.documentElement.clientWidth; vh = window.innerHeight;
        cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
        cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
        gl.viewport(0, 0, cv.width, cv.height);
      }
      function show() {
        if (on || !canGL()) return on;
        build(paint());
        if (!cv.parentNode) document.body.appendChild(cv);
        size();
        form.classList.add('is-away');
        on = true;
        return true;
      }
      function hide(keepForm) {
        if (!on) return;
        on = false;
        if (cv && cv.parentNode) cv.remove();
        if (!keepForm) form.classList.remove('is-away');
      }

      // One roll of paper: where a point of the flat sheet ends up once the part past the fold line has
      // rolled up around a cylinder of radius RAD. Returns [x, y, z] in the sheet's own coordinates.
      let RAD = 84, PHIMAX = Math.PI * 0.72;
      function roll(x, y, g, nx, ny, len, out) {
        const t = (x - g[0]) * nx + (y - g[1]) * ny + len;
        if (t <= 0 || len <= 0.5) { out[0] = x; out[1] = y; out[2] = 0; return; }
        const bx = x - nx * t, by = y - ny * t;
        const tc = RAD * PHIMAX;
        if (t <= tc) {
          const ph = t / RAD, a = RAD * Math.sin(ph);
          out[0] = bx + nx * a; out[1] = by + ny * a; out[2] = RAD * (1 - Math.cos(ph));
        } else {
          const a = RAD * Math.sin(PHIMAX), za = RAD * (1 - Math.cos(PHIMAX)), e = t - tc, c = Math.cos(PHIMAX);
          out[0] = bx + nx * (a + c * e); out[1] = by + ny * (a + c * e); out[2] = za + Math.sin(PHIMAX) * e;
        }
      }
      // How much of the sheet wants to bend now. The bend itself is a damped spring: it overshoots and
      // settles, and a jerk of the hand flexes it, so the paper feels springy rather than eased.
      function curl(s) {
        const now = performance.now(), dt = Math.min(0.05, ((now - (s.tc || now)) / 1000) || 0.016); s.tc = now;
        const diag = Math.hypot(Wm, Hm), maxL = (0.18 + TUNE.reach * 0.72) * diag;
        let len = 0, dir = s.n || [0, 1], engage = 0;
        let thetaT = 0;
        if (s.held && s.g && !s.free && s.front >= 0) {
          // Attached: the curve runs from the tear front to the hand, its apex on the line. The fold is angled
          // so the part still attached stays flat.
          const F = [fx(s.front) + s.side * (W / N) * 0.5, 0];
          let nx = s.g[0] - F[0], ny = Math.max(0, s.g[1] - F[1]);
          let m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
          nx = s.side * Math.max(s.side * nx, 0.68); ny = Math.max(ny, 0.2);
          m = Math.hypot(nx, ny); nx /= m; ny /= m;
          dir = [nx, ny];
          len = Math.max(20, (s.g[0] - F[0]) * nx + (s.g[1] - F[1]) * ny);
          thetaT = s.B || 0;
          engage = 1;
        } else if (s.held && s.g) {
          const pull = s.pull ? Math.hypot(s.pull[0], s.pull[1]) / KP : 0;
          engage = Math.min(1, (s.free ? 0.75 : 0.12) + pull / 160);
          len = maxL * (0.25 + 0.75 * engage);
          const dx = s.g[0] - Wm / 2, dy = s.g[1] - Hm / 2, m = Math.hypot(dx, dy) || 1;
          dir = [dx / m, dy / m];
          thetaT = Math.min(0.95, Math.max(0.05, (2.3 - TUNE.stiff * 1.85) * Math.max(0.2, engage)));
        } else if (s.free) {
          const sp = Math.hypot(s.V[0], s.V[1]);
          engage = Math.min(0.6, sp / 1500);
          len = maxL * (0.3 + engage);
          if (sp > 30) { const v = rot(-s.th, -s.V[0], -s.V[1]); dir = [v[0] / sp, v[1] / sp]; } // the trailing edge lifts
          thetaT = Math.max(0.05, (2.3 - TUNE.stiff * 1.85) * Math.max(0.2, engage));
        }
        // The curve is a damped spring: it overshoots, settles, and takes the follow-through of each snap.
        const kb = 140, zb = 1 - TUNE.spring * 0.85, cb = 2 * Math.sqrt(kb) * zb;
        s.theta = s.theta || 0; s.Bv = s.Bv || 0;
        s.Bv += (kb * (thetaT - s.theta) - cb * s.Bv) * dt;
        s.theta = Math.max(0.0001, s.theta + s.Bv * dt);
        // Spring toward the wanted bend; low damping when the paper is springy.
        const snug = s.front >= 0 && !s.free && s.held; // attached: the curve's length is geometry, kept snug
        const k = snug ? 900 : 120, zeta = snug ? 1 : 1 - TUNE.spring * 0.88, c = 2 * Math.sqrt(k) * zeta;
        s.L = s.L || 0; s.Lv = s.Lv || 0;
        const pv = s.pv || [s.V[0], s.V[1]], jerk = Math.hypot(s.V[0] - pv[0], s.V[1] - pv[1]); s.pv = [s.V[0], s.V[1]];
        s.Lv += jerk * 0.35 * TUNE.spring; // a flick of the hand flexes it
        s.Lv += (k * (len - s.L) - c * s.Lv) * dt;
        s.L = Math.max(0, Math.min(diag, s.L + s.Lv * dt));
        PHIMAX = Math.max(0.0001, s.theta); RAD = Math.max(18, s.L / PHIMAX);
        const n0 = s.n || dir, nx = n0[0] + (dir[0] - n0[0]) * 0.2, ny = n0[1] + (dir[1] - n0[1]) * 0.2, m = Math.hypot(nx, ny) || 1;
        s.n = [nx / m, ny / m];
        // Where the rolled grip point lands, so the curled corner, not the flat one, stays under the hand.
        if (s.g) { const o = [0, 0, 0]; roll(s.g[0], s.g[1], s.g, s.n[0], s.n[1], s.L, o); s.off = [s.g[0] - o[0], s.g[1] - o[1]]; }
      }

      const LD = (() => { const v = [-0.25, -0.72, 0.64], m = Math.hypot(...v); return v.map((a) => a / m); })();
      const HV = (() => { const v = [LD[0], LD[1], LD[2] + 1], m = Math.hypot(...v); return v.map((a) => a / m); })();
      const HV0 = Math.pow(HV[2], 16);
      let SHEEN = 0.2, PALE = 0;
      const tmp = [0, 0, 0], A2 = new Float32Array(256), A3 = new Float32Array(256);
      function draw(s) {
        if (!on) return;
        const rc = restCorner(), g = s.g || [Wm / 2, Hm / 2];
        if (s.cone) {
          for (let k = 0; k < n; k++) {
            cone.pos(LOC[k * 2], LOC[k * 2 + 1], tmp);
            POS[k * 3] = rc[0] + tmp[0]; POS[k * 3 + 1] = rc[1] + tmp[1]; POS[k * 3 + 2] = tmp[2];
          }
          return shade(rc);
        }
        curl(s);
        const cs = Math.cos(s.th), sn = Math.sin(s.th);
        // Once torn free, slide the drawn sheet so the rolled grip point sits where the flat one is: the curled
        // corner stays in the hand. While still attached the line wins and nothing slides. Eased, so nothing jumps.
        const want = s.held && s.free && s.off ? s.off : [0, 0];
        s.shift = s.shift || [0, 0];
        s.shift[0] += (want[0] - s.shift[0]) * 0.25; s.shift[1] += (want[1] - s.shift[1]) * 0.25;
        const shx = cs * s.shift[0] - sn * s.shift[1], shy = sn * s.shift[0] + cs * s.shift[1];
        for (let k = 0; k < n; k++) {
          roll(LOC[k * 2], LOC[k * 2 + 1], g, s.n[0], s.n[1], s.L, tmp);
          const lx = tmp[0] - Wm / 2, ly = tmp[1] - Hm / 2;
          POS[k * 3] = rc[0] + s.C[0] + cs * lx - sn * ly + shx;
          POS[k * 3 + 1] = rc[1] + s.C[1] + sn * lx + cs * ly + shy;
          POS[k * 3 + 2] = tmp[2];
        }
        if (s.melt) {
          // Just torn free: the bent sheet eases into the free one over a fifth of a second, carried with the hand.
          const u = Math.min(1, (performance.now() - s.melt.t0) / 220), e = u * u * (3 - 2 * u);
          const gp = at(s, s.g || [Wm / 2, Hm / 2]), ox = gp[0] - s.melt.gp[0], oy = gp[1] - s.melt.gp[1];
          for (let k = 0; k < n; k++) {
            POS[k * 3] = (s.melt.from[k * 3] + ox) * (1 - e) + POS[k * 3] * e;
            POS[k * 3 + 1] = (s.melt.from[k * 3 + 1] + oy) * (1 - e) + POS[k * 3 + 1] * e;
            POS[k * 3 + 2] = s.melt.from[k * 3 + 2] * (1 - e) + POS[k * 3 + 2] * e;
          }
          if (u >= 1) s.melt = null;
        }
        shade(rc);
      }
      function freeze(s) { s.melt = { t0: performance.now(), from: new Float32Array(POS), gp: at(s, s.g) }; }
      function shade(rc) {
        for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
          const k = j * COLS + i;
          const l = (j * COLS + Math.min(COLS - 1, i + 1)) * 3, r = (j * COLS + Math.max(0, i - 1)) * 3;
          const d = (Math.min(ROWS - 1, j + 1) * COLS + i) * 3, u = (Math.max(0, j - 1) * COLS + i) * 3;
          const ax = POS[l] - POS[r], ay = POS[l + 1] - POS[r + 1], az = POS[l + 2] - POS[r + 2];
          const bx = POS[d] - POS[u], by = POS[d + 1] - POS[u + 1], bz = POS[d + 2] - POS[u + 2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const m = Math.hypot(nx, ny, nz) || 1;
          const sg = nz < 0 ? -1 : 1, dn = sg * (nx * LD[0] + ny * LD[1] + nz * LD[2]) / m, hn = Math.max(0, sg * (nx * HV[0] + ny * HV[1] + nz * HV[2]) / m);
          // Dark paper brightens as it turns to the light; light paper has no headroom, so any turn away from flat shades it instead.
          const dd = dn - LD[2];
          L[k] = Math.max(sg < 0 ? 0.82 : 0.5, Math.min(1.35, (1 + 1.1 * dd) * (1 - PALE) + (1 - 0.5 * Math.abs(dd)) * PALE));
          // A soft sheen where the paper turns to face the light: it is what shows a curve on a plain sheet.
          const h2 = hn * hn, h4 = h2 * h2, h8 = h4 * h4;
          SP[k] = Math.max(0, h8 * h8 - HV0) * SHEEN;
        }
        // The bend is solved on a few rulings, so its light falls in facets; two soft passes across the sheet
        // turn them back into one smooth curve.
        for (let pass = 0; pass < 2; pass++) for (const A of [L, SP]) {
          for (let j = 0; j < ROWS; j++) { let prev = A[j * COLS], cur = prev; for (let i = 0; i < COLS; i++) { const k = j * COLS + i, nx2 = A[j * COLS + Math.min(COLS - 1, i + 1)], nn = A[j * COLS + Math.min(COLS - 1, i + 2)], pp = i > 1 ? A2[i - 2] : prev; cur = A[k]; A2[i] = cur; A3[i] = (pp + 2 * prev + 3 * cur + 2 * nx2 + nn) / 9; prev = cur; } for (let i = 0; i < COLS; i++) A[j * COLS + i] = A3[i]; }
          for (let i = 0; i < COLS; i++) { let prev = A[i]; for (let j = 0; j < ROWS; j++) { const k = j * COLS + i, cur = A[k], nx2 = A[Math.min(ROWS - 1, j + 1) * COLS + i]; A[k] = (prev + 2 * cur + nx2) / 4; prev = cur; } }
        }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(prog);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const attr = (name, buf, data, k2) => { const loc = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, buf); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k2, gl.FLOAT, false, 0, 0); };
        attr('p', bufP, POS, 3); attr('uv', bufUV, null, 2); attr('l', bufL, L, 1); attr('sp', bufS, SP, 1);
        gl.uniform2f(gl.getUniformLocation(prog, 'view'), vw, vh);
        gl.uniform1f(gl.getUniformLocation(prog, 'f'), cone.FCAM);
        gl.uniform2f(gl.getUniformLocation(prog, 'vp'), rc[0] + Wm / 2, rc[1]);
        gl.uniform3f(gl.getUniformLocation(prog, 'back'), backRGB[0], backRGB[1], backRGB[2]);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufI);
        gl.disable(gl.DEPTH_TEST);
        gl.uniform1f(gl.getUniformLocation(prog, 'shadow'), 1);
        gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        gl.uniform1f(gl.getUniformLocation(prog, 'shadow'), 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(gl.getUniformLocation(prog, 'tex'), 0);
        gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      }
      window.addEventListener('resize', () => { if (on) size(); });
      return { show, hide, draw, freeze, prepaint, canGL, tune: TUNE, get on() { return on; } };
    })();

    // ── Pointer ──
    let pending = null;
    const grabbable = (t) => !t.closest('input, textarea, button, a, kbd');
    form.addEventListener('pointerdown', (e) => {
      if (busy || e.button !== 0 || !grabbable(e.target) || (st && st.free)) return;
      pending = { id: e.pointerId, x: e.clientX, y: e.clientY, e };
    });

    window.addEventListener('pointermove', (e) => {
      if (pending && e.pointerId === pending.id && Math.hypot(e.clientX - pending.x, e.clientY - pending.y) > 4) {
        const p = pending; pending = null;
        try { form.setPointerCapture(p.id); } catch (x) {}
        begin(p.e, e);
      }
      if (!st || !st.held) return;
      if (e.pointerType === 'mouse' && e.buttons === 0) { letGo(e); return; } // let go somewhere the page did not hear it
      const rest = restCorner();
      // The physics follows the hand itself; keeping the rolled corner under the pointer is done in the drawing,
      // so it can never feed back into the motion.
      const was = st.hand, wasT = st.moved || 0, nowT = performance.now();
      st.hand = [e.clientX - rest[0], e.clientY - rest[1]]; st.moved = nowT;
      if (was && st.hv && nowT > wasT) { const q = 1000 / Math.max(4, nowT - wasT); st.hv = [st.hv[0] * 0.6 + (st.hand[0] - was[0]) * q * 0.4, st.hv[1] * 0.6 + (st.hand[1] - was[1]) * q * 0.4]; }
      st.p = [st.hand[0], st.hand[1]];
      run();
    });
    const letGo = (e) => {
      if (pending && e.pointerId === pending.id) pending = null;
      if (!st || !st.held) return;
      st.held = false;
      slipEl.classList.remove('is-held');
      if (!st.free && !st.ok) { if (paper.on) askAfter = true; else form.reportValidity(); }
      run();
    };
    window.addEventListener('pointerup', letGo);
    window.addEventListener('pointercancel', letGo);
    form.addEventListener('lostpointercapture', (e) => { if (st && st.held && e.pointerType !== 'mouse') letGo(e); });
    window.addEventListener('blur', () => { if (st && st.held) letGo({ pointerId: -1 }); });

    // ── Keyboard: Enter (Ctrl/Cmd+Enter in the message) or the focus-only control tears it for you ──
    $('#cf-message').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : btn.click(); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (busy || (st && st.free)) return;
      if (!form.reportValidity()) return;
      measure(); restPage = null; restCorner();
      if (still.matches) { for (let i = 0; i < N; i++) broken[i] = true; st = { C: [W / 2, H / 2], V: [0, 0], th: 0, om: 0, el: form, g: [W, H] }; status.tabIndex = -1; status.focus({ preventScroll: true }); return detach(); }
      // A quick rip from the left, then a flick off to the right.
      st = st || { C: [W / 2, H / 2], V: [0, 0], th: 0, om: 0, free: false, el: form };
      st.held = false; st.g = st.g || [W, H];
      status.tabIndex = -1; status.focus({ preventScroll: true }); // a keyboard user hears the outcome there
      let i = 0;
      const rip = () => {
        if (!st || st.free) return;
        for (let k = 0; k < 3 && i < N; k++, i++) { broken[i] = true; st.om += 0.05; }
        st.V[1] += 25;
        if (i >= N) { detach(); st && (st.V = [1100, -420], st.om = 2.2); run(); return; }
        run();
        setTimeout(rip, 16);
      };
      rip();
    });

    // ── Send ──
    async function send() {
      if (busy) return;
      busy = true;
      clearTimeout(hintTimer);
      slipEl.classList.remove('is-ready');
      status.className = 'form-status';
      status.textContent = 'Sending…';
      const data = { name: form.name.value, email: form.email.value, message: form.message.value };
      let ok = false;
      try {
        const res = await fetch('https://formspree.io/f/mqejbowp', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        ok = res.ok;
      } catch (err) { ok = false; }
      if (ok) {
        status.className = 'form-status ok';
        status.textContent = 'Message submitted' + (clock ? ' \u00b7 ' + clock.format(new Date()) + ' ET' : '');
        form.reset();
        fields.forEach((f) => { f.was = ''; ink(f, false); });
        ready = false;
      } else {
        status.className = 'form-status err';
        status.textContent = 'That did not send. Try again, or email me directly.';
      }
      // A fresh slip (or, after a failure, the same words) prints out under the stub.
      const keep = st && st.free ? st : null;
      fresh();
      st = keep; if (keep) run();
      form.classList.remove('is-away');
      if (!still.matches) { slipEl.classList.remove('is-printing'); void slipEl.offsetWidth; slipEl.classList.add('is-printing'); }
      busy = false;
      if (!ok) hint(0);
    }
    slipEl.addEventListener('animationend', (e) => { if (e.animationName === 'slip-print') slipEl.classList.remove('is-printing'); });
    window.addEventListener('resize', () => { if (!st) { restPage = null; measure(); drawPerf(null); } });
    // Last line of defence: a drawn sheet with no animation behind it is either restarted or taken down.
    setInterval(() => { if (paper.on && !raf) { if (st) run(); else paper.hide(busy); } }, 1000);
    measure(); fresh();
  })();

  // ───────────────────────── Closing print ─────────────────────────
  // A dated wrap of the day for the seven names in `coverage`, above the disclosure. It counts only
  // regular-session changes (q.pct, never pre-market or after-hours), only from quotes that share one
  // New York date, and says "As of" the oldest quote it used. The clock alone never makes a price a
  // close: "Closing print" needs every quote used to be stamped at or after 4 pm ET. After the bell it
  // adds Bitcoin, sampled when the print refreshes (quote changes, scrolling into view), not per tick.
  const closingPrint = (() => {
    const box = $('#closingPrint');
    const foot = $('.foot');
    const COVER = Object.keys(coverage);
    const INDEX = 'S&P 500';
    let dayFmt = null, minFmt = null, headFmt = null, timeFmt = null;
    try {
      dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
      minFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' });
      headFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' });
      timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
    } catch (e) {}
    let seen = !('IntersectionObserver' in window);
    let pending = true, shownKey = '', drawnKey = '';
    const valid = (q) => !!q && Number(q.price) > 0 && Number.isFinite(Number(q.pct)) && !isNaN(Date.parse(q.time));
    const nyDay = (iso) => dayFmt.format(new Date(iso));
    const nyMins = (iso) => { const [h, m] = minFmt.format(new Date(iso)).split(':').map(Number); return (h % 24) * 60 + m; };
    const signed = (v) => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(2) + '%';
    const dir = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');

    function read() {
      if (!dayFmt) return null;
      const priced = COVER.map((s) => quoteFor(s)).filter(valid);
      if (!priced.length) return null;
      const day = priced.map((q) => nyDay(q.time)).sort().pop();
      const used = priced.filter((q) => nyDay(q.time) === day);
      const spx = quoteFor(INDEX);
      const idx = valid(spx) && nyDay(spx.time) === day ? spx : null;
      const all = idx ? used.concat(idx) : used;
      const oldest = all.map((q) => q.time).sort((a, b) => Date.parse(a) - Date.parse(b))[0];
      const sess = $('#session').dataset.state;
      const today = nyDay(new Date().toISOString()) === day;
      const open = sess === 'open';
      const settled = all.every((q) => nyMins(q.time) >= 960);
      const name = open && today ? 'Intraday print' : settled ? 'Closing print' : 'Last print';
      const up = used.filter((q) => Number(q.pct) > 0).length;
      const missing = COVER.filter((s) => !used.some((q) => q.symbol === s));
      const btc = quoteFor('Bitcoin');
      const btcLive = !open && on.quotes && btc && btc.live && Number.isFinite(Number(btc.pct)) && Date.now() - Date.parse(btc.time) < 2 * 60 * 1000;
      return {
        name, date: headFmt.format(new Date(Date.parse(oldest))), sess: open ? 'Market open' : 'Session closed',
        cells: COVER.map((s) => { const q = used.find((x) => x.symbol === s); return { s, v: q ? Number(q.pct) : null }; }),
        words: [
          up + ' of ' + used.length + (missing.length ? ' priced' : ' covered') + ' names up',
          missing.length ? missing.join(', ') + ' not priced for this date' : '',
          idx ? 'S&P 500 ' + signed(Number(idx.pct)) : ''
        ].filter(Boolean),
        asof: 'As of ' + timeFmt.format(new Date(Date.parse(oldest))) + ' ET' + (relayFresh() ? '' : ' \u00b7 delayed'),
        btc: btcLive ? Number(btc.pct) : null
      };
    }

    function draw(r) {
      $('#printName').textContent = r.name;
      $('#printDate').textContent = r.date;
      $('#printSession').textContent = r.sess;
      $('#printSession').dataset.state = r.sess === 'Market open' ? 'open' : 'closed';
      $('#printTally').innerHTML = r.cells.map((c, i) => `<button type="button" class="pt ${c.v == null ? 'none' : dir(c.v)}" style="--i:${i}" data-sheet="${esc(c.s)}" aria-label="${esc(c.s + (c.v == null ? ', not priced for this date' : ', ' + (c.v > 0 ? 'up ' : c.v < 0 ? 'down ' : 'unchanged ') + Math.abs(c.v).toFixed(2) + ' percent') + '. Open its quote sheet.')}"><span class="pt-sym">${esc(c.s)}</span><span class="pt-chg" aria-hidden="true">${c.v == null ? '\u2014' : esc(signed(c.v))}</span></button>`).join('');
      $('#printWords').innerHTML = r.words.map((w) => `<span>${esc(w)}</span>`).join('');
      $('#printFoot').innerHTML = `<span>${esc(r.asof)}</span>` + (r.btc == null ? '' :
        `<span class="print-btc"><span class="live-dot" aria-hidden="true"></span>Bitcoin still trading, <b class="${dir(r.btc)}">${esc(signed(r.btc))}</b> over 24 hours</span>`);
    }

    function sync() {
      if (!seen) { pending = true; return; }
      pending = false;
      const r = read();
      box.hidden = !r;
      if (!r) return;
      const key = JSON.stringify(r);
      if (key === drawnKey) return;
      drawnKey = key;
      draw(r);
      // The paper feeds out again only when the stocks moved since it was last shown, not for Bitcoin.
      const feedKey = JSON.stringify(Object.assign({}, r, { btc: null }));
      if (feedKey !== shownKey && !still.matches) {
        box.classList.remove('is-feeding');
        void box.offsetWidth;
        box.classList.add('is-feeding');
      }
      shownKey = feedKey;
    }
    box.addEventListener('animationend', (e) => { if (e.target.classList.contains('print-foot')) box.classList.remove('is-feeding'); });
    if (!seen) new IntersectionObserver((en) => { seen = en[0].isIntersecting; if (seen) sync(); }).observe(foot);
    return { sync, covers: (sym) => sym === INDEX || COVER.includes(sym) };
  })();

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
