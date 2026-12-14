// Quote relay for the Research Desk site — a Cloudflare Worker.
//
// GET /quotes returns Yahoo Finance quotes for the symbols listed under "quotes" in
// feed/sources.json, in the same shape as feed.json's quotes. Results are kept for
// 15 seconds, so Yahoo sees a handful of requests a minute however many people visit.
// Browsers may read it only from the site itself (CORS).
//
// Deploy: Cloudflare dashboard → Workers → Create Worker → paste this file → Deploy.

const SOURCES = 'https://raw.githubusercontent.com/R-H-F-Waseem/R-H-F-Waseem.github.io/main/feed/sources.json';
const SITE = 'https://r-h-f-waseem.github.io';
const TTL_MS = 15 * 1000;          // how long one round of quotes is reused
const LIST_TTL_MS = 60 * 60 * 1000; // how long the symbol list is reused
const UA = 'Mozilla/5.0 (compatible; site-quote-relay/1.0)';

let list = null;
let listAt = 0;
let snap = null;
let snapAt = 0;
let pending = null;

async function symbols() {
  if (list && Date.now() - listAt < LIST_TTL_MS) return list;
  try {
    const r = await fetch(SOURCES, { headers: { 'User-Agent': UA } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const cfg = await r.json();
    if (Array.isArray(cfg.quotes) && cfg.quotes.length) { list = cfg.quotes; listAt = Date.now(); }
  } catch (e) {
    if (!list) throw e;  // keep the last good list if GitHub is unreachable
  }
  return list;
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
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  return {
    symbol: /^[A-Z.]{1,6}$/.test(sym) ? sym : entry.label || sym,
    label: entry.label || sym,
    kind: entry.kind || 'price',
    price: r4(price),
    prev: r4(prev),
    change: r4(price - prev),
    pct: Math.round((price / prev - 1) * 1e4) / 100,
    time: new Date(Number(meta.regularMarketTime) * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    link: 'https://finance.yahoo.com/quote/' + encodeURIComponent(sym)
  };
}

async function build() {
  const entries = await symbols();
  const results = await Promise.allSettled(entries.map(quote));
  const old = {};
  (snap ? snap.items : []).forEach((q) => { old[q.label] = q; });
  const items = [];
  let ok = 0;
  results.forEach((res, i) => {
    if (res.status === 'fulfilled') { items.push(res.value); ok++; }
    else if (old[entries[i].label || entries[i].symbol]) items.push(old[entries[i].label || entries[i].symbol]);
  });
  if (!ok) throw new Error('no quotes');
  return { generated: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), source: 'Yahoo Finance', ok, total: entries.length, items };
}

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const allow = origin === SITE || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE;
    const headers = {
      'Access-Control-Allow-Origin': allow,
      'Vary': 'Origin',
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=10'
    };
    const path = new URL(request.url).pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    }
    if (request.method !== 'GET' || path !== '/quotes') {
      return new Response(JSON.stringify({ error: 'Not found. Try /quotes.' }), { status: 404, headers });
    }

    if (!snap || Date.now() - snapAt > TTL_MS) {
      // One refresh at a time; everyone else waits for it rather than calling Yahoo again.
      pending = pending || build().then((s) => { snap = s; snapAt = Date.now(); }).finally(() => { pending = null; });
      try {
        await pending;
      } catch (e) {
        if (!snap) return new Response(JSON.stringify({ error: 'Quotes are unavailable right now.' }), { status: 502, headers });
      }
    }
    return new Response(JSON.stringify(snap), { headers });
  }
};
