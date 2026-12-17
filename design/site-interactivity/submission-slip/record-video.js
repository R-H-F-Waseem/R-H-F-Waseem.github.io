const { chromium } = require('playwright');
const MSG = 'Hi Harris, I saw your Stryker DCF and would like to talk about an analyst role on our team.';
(async () => {
  const mode = process.argv[2], theme = process.argv[3] || 'dark';
  const b = await chromium.launch();
  const opts = { viewport: { width: 1100, height: 820 } };
  if (mode === 'video') opts.recordVideo = { dir: 'vid2/', size: { width: 1100, height: 820 } };
  const ctx = await b.newContext(opts); const page = await ctx.newPage();
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 700)); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1200);
  await page.evaluate(() => { const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy(0, r.top - 70); document.querySelector('#newsRibbon').style.visibility = 'hidden'; });
  await page.waitForTimeout(400);
  const human = async (sel, text, d) => { await page.click(sel); for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout(d + Math.random() * d); } };
  if (mode === 'video') { await human('#cf-name', 'Jordan Lee', 60); await human('#cf-email', 'jordan@example.com', 40); await human('#cf-message', MSG, 32); }
  else { await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', MSG); await page.locator('#cf-message').dispatchEvent('input'); }
  await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 70, behavior: 'instant' }); }); await page.waitForTimeout(2600);
  const f = await page.locator('#contactForm').boundingBox();
  const x = f.x + f.width - 14, y = f.y + 60;   // grab the right edge, near the line
  console.log('grab', mode, JSON.stringify(f), await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName + '.' + e.className + ' scrollY=' + scrollY : 'none'; }, [x, y]));
  await page.mouse.move(x - 120, y - 60, { steps: 12 }); await page.mouse.move(x, y, { steps: 10 }); await page.waitForTimeout(250);
  if (mode === 'fps') await page.evaluate(() => { window.__t = []; const g = (n) => { window.__t.push(n); if (window.__t.length < 330) requestAnimationFrame(g); }; requestAnimationFrame(g); });
  await page.mouse.down();
  for (let i = 1; i <= 30; i++) { await page.mouse.move(x + i * 0.5, y + i * 0.5); await page.waitForTimeout(30); }   // take up the slack: fibres strain
  await page.waitForTimeout(500);
  for (let i = 1; i <= 50; i++) { await page.mouse.move(x + 15 - i * 3, y + 15 + i * 3.4); await page.waitForTimeout(26); } // it gives, down and across
  await page.waitForTimeout(300);
  for (let i = 1; i <= 25; i++) { await page.mouse.move(x - 135 - i * 6, y + 185 - i * 3); await page.waitForTimeout(20); }   // swing it about
  for (let i = 1; i <= 8; i++) { await page.mouse.move(x - 285 + i * 45, y + 110 - i * 25); await page.waitForTimeout(14); }  // and throw
  const mid = await page.evaluate(() => ({ torn: document.querySelector('.slip-perf').dataset.torn, ghost: !!document.querySelector('.slip-ghost') }));
  await page.mouse.up();
  await page.waitForTimeout(3000);
  const end = await page.evaluate(() => ({ status: document.querySelector('#formStatus').textContent, ghost: !!document.querySelector('.slip-ghost'), sel: String(getSelection()).length }));
  console.log(mode, theme, JSON.stringify({ mid, end }));
  if (mode === 'fps') console.log(theme, JSON.stringify(await page.evaluate(() => { const t = window.__t, d = t.slice(1).map((v, i) => v - t[i]); return { frames: d.length, avg: +(d.reduce((a, c) => a + c, 0) / d.length).toFixed(1), worst: Math.round(Math.max(...d)), over20: d.filter((v) => v > 20).length }; })));
  await ctx.close(); await b.close();
})();
