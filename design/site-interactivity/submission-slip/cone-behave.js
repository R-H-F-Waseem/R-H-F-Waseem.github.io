const { chromium } = require('playwright');
const fs = require('fs');
async function open(b, opt = {}) {
  const ctx = await b.newContext({ viewport: opt.vp || { width: 1100, height: 820 }, reducedMotion: opt.reduce ? 'reduce' : 'no-preference', hasTouch: !!opt.touch });
  const page = await ctx.newPage();
  page.errs = []; page.posts = 0; page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { page.posts++; await new Promise((z) => setTimeout(z, 700)); r.fulfill({ status: opt.fail ? 500 : 200, body: '{}' }); });
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cost = []; window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__cost.push(performance.now() - a); }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(700);
  await page.fill('#cf-name', 'Jordan Lee'); if (!opt.unfinished) await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test message.'); await page.locator('#cf-message').dispatchEvent('input');
  await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 120, behavior: 'instant' }); });
  await page.waitForTimeout(1200);
  page.f = await page.locator('#contactForm').boundingBox();
  return page;
}
const state = (page) => page.evaluate(() => ({ torn: +document.querySelector('.slip-perf').dataset.torn, away: document.querySelector('#contactForm').classList.contains('is-away'), gl: !!document.querySelector('.paper-gl'), status: document.querySelector('#formStatus').textContent, name: document.querySelector('#cf-name').value, tf: document.querySelector('#contactForm').style.transform }));
async function drag(page, x, y, dx, dy, steps, gap = 8) { for (let i = 1; i <= steps; i++) { await page.mouse.move(x + dx * i, y + dy * i); await page.waitForTimeout(gap); } return [x + dx * steps, y + dy * steps]; }
(async () => {
  const b = await chromium.launch();
  let page, f, p, s;
  // a: let go half torn, settle, grab again, finish
  page = await open(b); f = page.f;
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  p = await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 80); s = await state(page); const mid = s.torn;
  await page.mouse.up(); await page.waitForTimeout(1500); s = await state(page);
  console.log('a let go half torn  ', 'torn', mid, '-> after settle', JSON.stringify(s), 'posts', page.posts);
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 200); await page.mouse.up(); await page.waitForTimeout(2500); s = await state(page);
  console.log('a grab again, finish', JSON.stringify(s), 'posts', page.posts, 'errs', page.errs.length);
  await page.context().close();
  // b: unfinished slip
  page = await open(b, { unfinished: true }); f = page.f;
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 180); s = await state(page); await page.mouse.up(); await page.waitForTimeout(1500);
  console.log('b unfinished        ', 'held', JSON.stringify(s), '| after', JSON.stringify(await state(page)), 'posts', page.posts, 'invalid focus', await page.evaluate(() => document.activeElement && document.activeElement.id));
  await page.context().close();
  // c: pause a second while taut
  page = await open(b); f = page.f;
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  p = await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 75); const t0 = (await state(page)).torn; await page.waitForTimeout(1200); const t1 = (await state(page)).torn;
  console.log('c pause 1.2 s       ', 'torn before', t0, 'after', t1); await page.mouse.up(); await page.context().close();
  // d: server error after a pointer tear
  page = await open(b, { fail: true }); f = page.f;
  await page.mouse.move(f.x + f.width * 0.5, f.y + f.height * 0.97); await page.mouse.down();
  await drag(page, f.x + f.width * 0.5, f.y + f.height * 0.97, 0, 1, 130); await page.mouse.up(); await page.waitForTimeout(3000);
  console.log('d server error      ', JSON.stringify(await state(page)), 'posts', page.posts); await page.context().close();
  // e: reduced motion pointer tear
  page = await open(b, { reduce: true }); f = page.f;
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 200); await page.mouse.up(); await page.waitForTimeout(2000);
  console.log('e reduced motion    ', JSON.stringify(await state(page)), 'posts', page.posts, 'errs', page.errs.length); await page.context().close();
  // f: frame cost during a tear
  page = await open(b); f = page.f; await page.evaluate(() => { window.__cost.length = 0; });
  await page.mouse.move(f.x + f.width * 0.97, f.y + f.height * 0.95); await page.mouse.down();
  await drag(page, f.x + f.width * 0.97, f.y + f.height * 0.95, 0.6, 0.8, 120);
  const cost = await page.evaluate(() => window.__cost.slice().sort((a, b2) => a - b2));
  console.log('f script per frame  ', 'median', cost[cost.length >> 1].toFixed(2), 'ms, p95', cost[Math.floor(cost.length * 0.95)].toFixed(2), 'ms, max', cost[cost.length - 1].toFixed(2), 'ms over', cost.length, 'frames (software GL)');
  await page.mouse.up(); await page.context().close();
  // g: phone width
  page = await open(b, { vp: { width: 390, height: 780 } }); f = page.f;
  await page.mouse.move(f.x + f.width * 0.95, f.y + f.height * 0.97); await page.mouse.down();
  await drag(page, f.x + f.width * 0.95, f.y + f.height * 0.97, 0.3, 0.95, 60); await page.screenshot({ path: __dirname + '/out/phone.png' });
  await drag(page, f.x + f.width * 0.95 + 18, f.y + f.height * 0.97 + 57, 0.3, 0.95, 200); await page.mouse.up(); await page.waitForTimeout(2200);
  console.log('g phone 390         ', JSON.stringify(await state(page)), 'posts', page.posts, 'errs', page.errs.length); await page.context().close();
  await b.close();
})();
