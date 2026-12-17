const { chromium } = require('playwright');
const MSG = 'Hi Harris, I saw your Stryker DCF and would like to talk about an analyst role on our team.';
(async () => {
  const mode = process.argv[2]; // 'fps' or 'video'
  const theme = process.argv[3] || 'dark';
  const b = await chromium.launch();
  const opts = { viewport: { width: 1000, height: 760 } };
  if (mode === 'video') opts.recordVideo = { dir: 'vid/', size: { width: 1000, height: 760 } };
  const ctx = await b.newContext(opts); const page = await ctx.newPage();
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 900)); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1200);
  await page.evaluate(() => { const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy(0, r.top - 40); document.querySelector('.news-ribbon, #newsRibbon') && (document.querySelector('#newsRibbon').style.visibility = 'hidden'); });
  await page.waitForTimeout(500);
  const human = async (sel, text, d) => { await page.click(sel); for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout(d + Math.random() * d); } };
  if (mode === 'video') { await human('#cf-name', 'Jordan Lee', 70); await human('#cf-email', 'jordan@example.com', 45); await human('#cf-message', MSG, 38); }
  else { await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', MSG); await page.locator('#cf-message').dispatchEvent('input'); }
  await page.mouse.click(5, 5); await page.waitForTimeout(2600);
  const f = await page.locator('#slip .ticket-foot').boundingBox(); const x = f.x + 60, y = f.y + 22;
  if (mode === 'video') { // a first tug that stops halfway, then the full tear
    await page.mouse.move(x, y, { steps: 8 }); await page.mouse.down();
    for (let i = 1; i <= 18; i++) { await page.mouse.move(x + i, y + i * 4); await page.waitForTimeout(20); }
    await page.mouse.up(); await page.waitForTimeout(900);
  }
  if (mode === 'fps') await page.evaluate(() => { window.__t = []; const g = (n) => { window.__t.push(n); if (window.__t.length < 200) requestAnimationFrame(g); }; requestAnimationFrame(g); });
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 26; i++) { await page.mouse.move(x + i, y + i * 6); await page.waitForTimeout(18); }
  await page.mouse.up();
  await page.waitForTimeout(3200);
  if (mode === 'fps') console.log(theme, JSON.stringify(await page.evaluate(() => { const t = window.__t, d = t.slice(1).map((v, i) => v - t[i]); return { avg: +(d.reduce((a, c) => a + c, 0) / d.length).toFixed(1), worst: Math.round(Math.max(...d)), over20: d.filter((v) => v > 20).length }; })));
  const v = page.video(); await ctx.close(); if (v) console.log(await v.path()); await b.close();
})();
