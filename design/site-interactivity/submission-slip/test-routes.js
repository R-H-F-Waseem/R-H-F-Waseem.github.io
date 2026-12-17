const { chromium } = require('playwright');
async function go(label, { fail = false, motion = 'no-preference', how }) {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: motion }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
  let posts = 0;
  await page.route('https://formspree.io/**', async (r) => { posts++; await new Promise((z) => setTimeout(z, 500)); r.fulfill(fail ? { status: 500, body: '{}' } : { status: 200, body: '{}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1200);
  await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test.'); await page.locator('#cf-message').dispatchEvent('input');
  let keyVisible = null;
  if (how === 'tab') { await page.focus('#cf-message'); await page.keyboard.press('Tab'); keyVisible = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return document.activeElement.id + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }); await page.keyboard.press('Enter'); }
  if (how === 'enter') { await page.focus('#cf-email'); await page.keyboard.press('Enter'); }
  if (how === 'ctrlenter') { await page.focus('#cf-message'); await page.keyboard.press('Control+Enter'); }
  await page.waitForTimeout(400);
  const mid = await page.evaluate(() => document.querySelector('#formStatus').textContent);
  await page.waitForTimeout(3000);
  const end = await page.evaluate(() => ({ status: document.querySelector('#formStatus').textContent, name: document.querySelector('#cf-name').value, ghosts: document.querySelectorAll('.slip-ghost').length, away: document.querySelector('#contactForm').classList.contains('is-away'), visibleButtons: [...document.querySelectorAll('#contactForm button')].filter((b) => b.getBoundingClientRect().width > 2).length }));
  console.log(label.padEnd(22), JSON.stringify({ keyVisible, mid, ...end, posts, errs }));
  await b.close();
}
(async () => {
  await go('Tab to control, Enter', { how: 'tab' });
  await go('Enter in email', { how: 'enter' });
  await go('Ctrl+Enter in message', { how: 'ctrlenter' });
  await go('server error', { how: 'enter', fail: true });
  await go('reduced motion', { how: 'enter', motion: 'reduce' });
})();
