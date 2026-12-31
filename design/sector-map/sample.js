/* Mockup only. Stands in for the relay with made-up prices, and adds the bar that switches days and layouts. */
(function () {
  const W = sectors.items;
  const base = { XLK: 0.35, XLF: -0.12, XLV: 0.18, XLY: 0.24, XLC: 0.41, XLI: -0.08, XLP: -0.22, XLE: -0.55, XLU: 0.12, XLRE: -0.15, XLB: 0.06 };
  const calm = { SYK: 0.31, JNJ: 0.12, ABT: -0.24, BSX: 0.85, EW: -0.1, PYPL: 0.38, UBER: -0.42 };
  const DAYS = {
    syk: { label: 'Just Stryker', s: { ...base, XLV: -0.21 }, n: { SYK: -4.62, JNJ: 0.34, ABT: -0.58, BSX: -1.12, EW: -0.4, PYPL: 3.85, UBER: -0.3 }, m: [0.22, 0.41, 3.1, 1.2, -0.4, 0.6, 1.1] },
    hc: { label: 'All of Health Care', s: { ...base, XLV: -3.24 }, n: { SYK: -3.58, JNJ: -2.41, ABT: -2.93, BSX: -4.4, EW: -3.31, PYPL: 0.52, UBER: 0.91 }, m: [0.1, 0.35, 4.6, 0.8, 0.2, 0.4, -0.9] },
    selloff: { label: 'Broad selloff', s: { XLK: -3.12, XLF: -2.61, XLV: -1.38, XLY: -3.02, XLC: -2.47, XLI: -2.38, XLP: -0.52, XLE: -2.2, XLU: 0.31, XLRE: -1.46, XLB: -2.33 }, n: { SYK: -1.94, JNJ: -0.47, ABT: -1.21, BSX: -2.35, EW: -1.7, PYPL: -5.4, UBER: -3.46 }, m: [-2.2, -3.1, 28.4, -8.5, 1.3, -3.4, -5.2] },
    calm: { label: 'Calm', s: base, n: calm, m: [0.12, 0.3, -1.4, 0.5, 0.3, -0.7, 0.8] },
    missing: { label: 'Prices missing', s: { ...base, XLV: null, XLB: null }, n: { ...calm, ABT: null }, m: [0.12, 0.3, -1.4, 0.5, 0.3, -0.7, 0.8] }
  };
  const PX = { SYK: ['Stryker', 352], JNJ: ['J&J', 206], ABT: ['Abbott', 124], BSX: ['Boston Sci', 94], EW: ['Edwards', 84], PYPL: ['PayPal', 61], UBER: ['Uber', 82] };
  const MK = [['Dow', 48200], ['Russell 2000', 2510], ['VIX', 15.2], ['US 10Y', 4.1], ['Gold', 4300], ['WTI crude', 58], ['Bitcoin', 88000]];
  let day = 'syk';
  const spx = (s) => Object.keys(W).reduce((t, k) => t + (s[k] || 0) * W[k].weight / 100, 0);
  // Today's session in New York, 9:30 to 4:00, whatever the reader's clock says.
  function session() {
    const now = new Date(), ny = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const open = Math.floor(now / 1000) - (ny.getHours() * 3600 + ny.getMinutes() * 60 + ny.getSeconds()) + 34200;
    return { start: open, end: open + 23400 };
  }
  function make() {
    const d = DAYS[day], time = new Date().toISOString(), ses = session(), items = [], sparks = {};
    const add = (symbol, label, prev, pct, kind) => {
      if (pct == null) return;
      const price = prev * (1 + pct / 100);
      items.push({ symbol, label, price, prev, change: price - prev, pct, time, kind, link: 'https://finance.yahoo.com/' });
      let seed = symbol.length * 7 + symbol.charCodeAt(0) + day.length, wob = 0;
      const rnd = () => ((seed = (seed * 16807 + 11) % 2147483647) / 2147483647 - 0.5), points = [];
      for (let i = 0; i <= 31; i++) { const f = i / 31; wob = wob * 0.8 + rnd() * 0.35; points.push([Math.round(ses.start + f * 23400), prev * (1 + (pct * Math.pow(f, 0.6) + wob * Math.sin(f * Math.PI) * (0.6 + Math.abs(pct) / 3)) / 100)]); }
      sparks[symbol] = { base: prev, session: ses, points };
    };
    add('S&P 500', 'S&P 500', 6900, spx(d.s)); add('Nasdaq', 'Nasdaq', 23400, spx(d.s) * 1.2 + d.s.XLK * 0.2);
    MK.forEach(([n, p], i) => add(n, n, p, d.m[i], n === 'US 10Y' ? 'yield' : undefined));
    Object.keys(PX).forEach((k) => add(k, PX[k][0], PX[k][1], d.n[k]));
    const secs = {};
    Object.keys(W).forEach((k) => { if (d.s[k] != null) secs[k] = { pct: d.s[k] }; });
    return { feed: { generated: time, news: [], quotes: { source: 'sample data', items } }, sparks, secs };
  }
  // Nothing on this page reaches the network.
  window.fetch = (u) => {
    const now = make(), send = (o) => Promise.resolve(new Response(JSON.stringify(o)));
    if (/feed\.json/.test(u)) return send(now.feed);
    if (/\/quotes$/.test(u)) return send(now.feed.quotes);
    if (/\/spark$/.test(u)) return send({ items: now.sparks });
    return Promise.reject(new Error('mockup'));
  };
  try { delete window.WebSocket; } catch (e) {}
  document.documentElement.dataset.sectors = 'beside';

  const LAY = { beside: 'Beside Markets', replace: 'Instead of Markets' };
  const bar = document.createElement('div');
  bar.className = 'mock'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Mockup controls');
  const seg = (id, o, cur) => `<div class="seg" id="${id}" role="group" aria-label="${id === 'mockDay' ? 'Sample day' : 'Layout'}">${Object.keys(o).map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}" class="${k === cur ? 'on' : ''}">${o[k].label || o[k]}</button>`).join('')}</div>`;
  bar.innerHTML = `<p><b>Mockup.</b> Every price here is made up.</p>${seg('mockDay', DAYS, day)}${seg('mockLay', LAY, 'beside')}`;
  document.body.appendChild(bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    b.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    if (b.parentNode.id === 'mockDay') { day = b.dataset.k; window.sample.apply(make()); } else document.documentElement.dataset.sectors = b.dataset.k;
  });
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="downloads/"]')) e.preventDefault(); });
  window.sample = { make };
  addEventListener('load', () => { window.sample.apply(make()); requestAnimationFrame(() => document.getElementById('board').scrollIntoView({ block: 'start', behavior: 'instant' })); });
})();
