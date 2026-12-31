// Builds sector-map.html: the real page on this branch in one file, with sample prices. Run: node design/sector-map/build.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('expected once: ' + a); return s.replace(a, () => b); };
const css = read('assets/styles.css').replace(/url\((fonts\/[^)]+)\)/g, (m, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'assets', f)).toString('base64')})`) + `
.mock { position: fixed; z-index: 60; left: 50%; bottom: calc(var(--news-pad) + 10px); transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 14px; width: max-content; max-width: calc(100vw - 16px); padding: 8px 12px; background: var(--panel); border: 1px dashed var(--accent); border-radius: 6px; box-shadow: var(--shadow); font-size: 13px; }
.mock .seg { flex-wrap: nowrap; border: 0; padding: 0; max-width: 100%; overflow-x: auto; }
.mock .seg button { flex: none; white-space: nowrap; }
@media (max-width: 760px) { body { padding-bottom: 130px; } .mock { flex-direction: column; align-items: stretch; width: calc(100vw - 16px); gap: 4px; bottom: 8px; padding: 6px 8px; } }`;
let app = read('assets/app.js');
app = app.replace(/'(Stale|Near live|Delayed)'/g, "'Sample'");                  // the ribbon must not claim these are live
app = app.replace(/\}\)\(\);\s*$/, `
  window.sample.apply = (d) => {
    const old = {}, went = {}; quotes().forEach((q) => { old[q.symbol] = q.pct; });
    Object.keys(relayQuotes).forEach((k) => delete relayQuotes[k]);
    feed = d.feed; sparks = d.sparks; sparkAt = Date.now();
    quotes().forEach((q) => { if (old[q.symbol] != null && old[q.symbol] !== q.pct) went[q.symbol] = q.pct > old[q.symbol] ? 'flash-up' : 'flash-down'; });
    renderQuotes(); sectorMap.set(d.secs); renderBoard(went);
  };
})();`);
let html = read('index.html').replace(/\s*<link rel="pre(load|connect)"[^>]*>/g, '');
html = swap(html, '<link rel="stylesheet" href="assets/styles.css" />', `<style>${css}</style>`);
html = swap(html, '<title>Harris Waseem — Research Desk</title>', '<title>Sector map mockup</title>\n  <meta name="claude:search" content="Mockup of a portfolio site with an S&amp;P 500 sector map on its thesis board, on made-up prices. Press a sector and the map stands up in 3D; switch between sample days and two layouts. A treemap or market heat map that compares stocks with their sector." />');
html = html.replace(/<script src="assets\/projects\.js[^>]*><\/script>/, () => `<script>${read('assets/projects.js')}</script>\n<script>${fs.readFileSync(path.join(__dirname, 'sample.js'), 'utf8')}</script>`);
html = html.replace(/<script src="assets\/app\.js[^>]*><\/script>/, () => `<script>${app}</script>`);
if (/src="assets|href="assets/.test(html)) throw new Error('an asset was left out');
fs.writeFileSync(path.join(__dirname, 'sector-map.html'), html);
console.log((html.length / 1024).toFixed(0) + ' KB');
