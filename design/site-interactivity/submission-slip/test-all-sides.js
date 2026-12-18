const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const sides = { left: (f) => [f.x + 6, f.y + f.height / 2, -0.6, 0.8], right: (f) => [f.x + f.width - 6, f.y + f.height / 2, 0.6, 0.8], bottom: (f) => [f.x + f.width / 2, f.y + f.height - 6, 0.1, 1], topLeft: (f) => [f.x + 8, f.y + 20, -0.5, 0.9], bottomRight: (f) => [f.x + f.width - 8, f.y + f.height - 8, 0.4, 1] };
  for (const [name, pick] of Object.entries(sides)) {
    for (const speed of ['slow', 'fast']) {
      const page = await b.newPage({ viewport: { width: 1100, height: 820 } });
      await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
      await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
      await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 8000)); r.fulfill({ status: 200, body: '{}' }); });
      await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(800);
      await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test message.'); await page.locator('#cf-message').dispatchEvent('input');
      await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 60, behavior: 'instant' }); });
      await page.waitForTimeout(1300);
      const f = await page.locator('#contactForm').boundingBox();
      const [x, y, dx, dy] = pick(f);
      await page.mouse.move(x, y); await page.mouse.down();
      const steps = speed === 'slow' ? 260 : 60, gap = speed === 'slow' ? 8 : 16, k = speed === 'slow' ? 1 : 4.5;
      for (let i = 1; i <= steps; i++) { await page.mouse.move(x + dx * i * k, y + dy * i * k); await page.waitForTimeout(gap); }
      await page.waitForTimeout(300);
      const log = await page.evaluate(() => window.__log || []);
      await page.mouse.up(); await page.close();
      const att = log.filter((r) => r.torn < 32 && r.torn > -1);
      const pre = log.filter((r) => r.torn === 0);
      const vmax = Math.max(0, ...att.map((r) => Math.abs(r.V[0]) + Math.abs(r.V[1])));
      const thetaPre = Math.max(0, ...pre.map((r) => r.theta));
      const tornEnd = log.length ? log[log.length - 1].torn : 0;
      console.log((name + ' ' + speed).padEnd(18), 'max speed while attached', Math.round(vmax), '| bend before 1st snap (deg)', Math.round(thetaPre * 57.3), '| torn at end', tornEnd, '| frames', log.length);
    }
  }
  await b.close();
})();
