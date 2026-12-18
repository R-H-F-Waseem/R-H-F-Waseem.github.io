const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1100, height: 820 } });
  const errs = []; let posts = 0; page.on('pageerror', (e) => errs.push(String(e)));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { posts++; await new Promise((z) => setTimeout(z, 600)); r.fulfill({ status: 200, body: '{}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(700);
  await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello'); await page.locator('#cf-message').dispatchEvent('input');
  await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 120, behavior: 'instant' }); });
  await page.waitForTimeout(1200); const f = await page.locator('#contactForm').boundingBox();
  const st = () => page.evaluate(() => ({ torn: +document.querySelector('.slip-perf').dataset.torn, away: document.querySelector('#contactForm').classList.contains('is-away'), gl: !!document.querySelector('.paper-gl'), status: document.querySelector('#formStatus').textContent }));
  const drag = async (x, y, dx, dy, n) => { await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= n; i++) { await page.mouse.move(x + dx * i, y + dy * i); await page.waitForTimeout(8); } };
  const x = f.x + f.width * 0.97, y = f.y + f.height * 0.95;
  await drag(x, y, -1, -0.45, 260); const mid = await st(); await page.mouse.up(); await page.waitForTimeout(1500);
  console.log('let go mid-rip  ', JSON.stringify(mid), '-> settled', JSON.stringify(await st()), 'posts', posts);
  await drag(x, y, -1, -0.45, 560); await page.mouse.up(); await page.waitForTimeout(2500);
  console.log('grab again, rip ', JSON.stringify(await st()), 'posts', posts, 'errs', errs.length);
  await b.close();
})();
