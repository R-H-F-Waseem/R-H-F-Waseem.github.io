const { chromium, devices } = require('playwright');
const fs = require('fs');
const S = './';
const real = JSON.parse(fs.readFileSync(S + 'feed.json'));
const FEED = 'https://raw.githubusercontent.com/R-H-F-Waseem/R-H-F-Waseem.github.io/feed-data/feed.json';
const COVER = ['SYK','JNJ','ABT','BSX','EW','PYPL','UBER'];
const PCT = { SYK: -0.61, JNJ: 0.42, ABT: 1.12, BSX: -0.18, EW: 0.95, PYPL: 2.31, UBER: 0, 'S&P 500': 1.3 };
function fixture(time, opts = {}) {
  const d = JSON.parse(JSON.stringify(real));
  d.generated = time;
  d.quotes.items.forEach((q) => { q.time = time; if (PCT[q.symbol] != null) q.pct = PCT[q.symbol]; delete q.ext; });
  if (opts.drop) d.quotes.items = d.quotes.items.filter((q) => !opts.drop.includes(q.symbol));
  if (opts.old) d.quotes.items.forEach((q) => { if (opts.old.includes(q.symbol)) q.time = opts.oldTime; });
  if (opts.empty) d.quotes.items = [];
  if (opts.big) d.quotes.items.forEach((q) => { if (opts.big[q.symbol] != null) q.pct = opts.big[q.symbol]; });
  return d;
}
const STATES = {
  real:     { clock: null, feed: null },
  open:     { clock: '2026-12-16T16:31:00Z', feed: fixture('2026-12-16T16:15:04Z') },
  after:    { clock: '2026-12-16T23:20:00Z', feed: fixture('2026-12-16T21:00:03Z'), btc: 2.14 },
  weekend:  { clock: '2026-12-19T19:00:00Z', feed: fixture('2026-12-18T21:00:02Z'), btc: -1.37 },
  partial:  { clock: '2026-12-16T23:20:00Z', feed: fixture('2026-12-16T21:00:03Z', { drop: ['EW'], old: ['JNJ'], oldTime: '2026-12-15T21:00:01Z' }), btc: 2.14 },
  early:    { clock: '2026-12-16T22:10:00Z', feed: fixture('2026-12-16T20:30:00Z') },
  none:     { clock: '2026-12-16T23:20:00Z', feed: fixture('2026-12-16T21:00:03Z', { empty: true }) },
  big:      { clock: '2026-12-16T23:20:00Z', feed: fixture('2026-12-16T21:00:03Z', { big: { PYPL: 12.34, UBER: -10.87, SYK: -14.2 } }), btc: 2.14 },
  paused:   { clock: '2026-12-16T23:20:00Z', feed: fixture('2026-12-16T21:00:03Z'), btc: 2.14, paused: true },
};
async function shoot(name, { theme = 'dark', phone = false, motion = 'no-preference', fps = false } = {}) {
  const st = STATES[name];
  const browser = await chromium.launch();
  const ctx = await browser.newContext(phone ? { ...devices['iPhone 13'], reducedMotion: motion } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: motion });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript(([theme, paused]) => {
    try { localStorage.setItem('theme', theme); if (paused) localStorage.setItem('ribbons', JSON.stringify({ quotes: false, news: true })); } catch (e) {}
  }, [theme, !!st.paused]);
  if (st.clock) await page.clock.setFixedTime(new Date(st.clock));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  if (st.feed) await page.route(FEED, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(st.feed) }));
  await page.routeWebSocket('wss://ws-feed.exchange.coinbase.com', (ws) => {
    ws.onMessage((m) => {
      if (st.btc == null) return;
      const open = 90000, price = open * (1 + st.btc / 100);
      ws.send(JSON.stringify({ type: 'ticker', product_id: 'BTC-USD', price: String(price), open_24h: String(open), time: new Date(st.clock).toISOString() }));
    });
  });
  await page.goto('http://localhost:8765/index.html');
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  let frames = null;
  if (fps) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    frames = await page.evaluate(() => new Promise((res) => {
      const t = []; let s = performance.now(); const end = s + 3000;
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      (function f(n) { t.push(n); if (n < end) requestAnimationFrame(f); else {
        const d = t.slice(1).map((x, i) => x - t[i]); res({ fps: Math.round(d.length / 3), worst: Math.round(Math.max(...d)), over20: d.filter((x) => x > 20).length }); } })(s);
    }));
  }
  await page.waitForTimeout(1200);
  const info = await page.evaluate(() => {
    const b = document.querySelector('#closingPrint');
    return { hidden: b.hidden, text: b.hidden ? '' : b.innerText.replace(/\n+/g, ' | '), session: document.querySelector('#session').dataset.state, feeding: b.classList.contains('is-feeding') };
  });
  const file = S + 'shots/' + [name, theme, phone ? 'phone' : '1440', motion === 'reduce' ? 'still' : ''].filter(Boolean).join('-') + '.png';
  await page.locator('.foot').screenshot({ path: file });
  await browser.close();
  console.log(JSON.stringify({ name, theme, phone, motion, ...info, frames, errs }));
}
(async () => {
  const which = process.argv.slice(2);
  for (const job of which) { const [n, t, p, m, f] = job.split(':'); await shoot(n, { theme: t || 'dark', phone: p === 'phone', motion: m || 'no-preference', fps: f === 'fps' }); }
})();
