const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const where of ['right', 'middle', 'left', 'bottomMid']) {
    const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
    await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
    await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 3000)); r.fulfill({ status: 200, body: '{}' }); });
    await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1000);
    await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test.'); await page.locator('#cf-message').dispatchEvent('input');
    await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 60, behavior: 'instant' }); });
    await page.waitForTimeout(300);
    const f = await page.locator('#contactForm').boundingBox();
    const x = where === 'right' ? f.x + f.width - 12 : where === 'left' ? f.x + 12 : f.x + f.width / 2;
    const y = where === 'bottomMid' ? f.y + f.height - 8 : f.y + 40;
    await page.mouse.move(x, y); await page.mouse.down();
    let first = null, snap = null, done = null;
    for (let d = 0; d <= 200; d += 3) {
      await page.mouse.move(x, y + d); await page.waitForTimeout(30);
      const t = +(await page.evaluate(() => document.querySelector('.slip-perf').dataset.torn || 0));
      if (t > 0 && first == null) first = d;
      if (t >= 4 && !snap) snap = await page.evaluate(() => { const c = document.querySelector('.slip-fibres'), g = c.getContext('2d'), w = c.width, sc = c.height / 48; const row = g.getImageData(0, Math.round(9.5 * sc), w, 1).data; let s = ''; for (let k = 0; k < 32; k++) { const xm = Math.floor((k + 0.5) * w / 32); s += row[xm * 4 + 3] > 200 ? '#' : '.'; } return s; });
      if (t >= 32 || (await page.evaluate(() => document.querySelector('#formStatus').textContent)) === 'Sending…') { done = d; break; }
    }
    const gl = await page.evaluate(() => !!document.querySelector('.paper-gl'));
    await page.mouse.up(); await page.close();
    console.log(where.padEnd(9), JSON.stringify({ cloth: gl, firstBreakPx: first, tornFreeAtPx: done, earlyPattern: snap, errs }));
  }
  await b.close();
})();
