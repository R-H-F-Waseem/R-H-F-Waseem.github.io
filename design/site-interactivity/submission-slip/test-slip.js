const { chromium, devices } = require('playwright');
const S = './shots/';
require('fs').mkdirSync(S, { recursive: true });
async function run(name, { theme = 'dark', phone = false, motion = 'no-preference', fail = false, act = 'none', fps = false } = {}) {
  const b = await chromium.launch();
  const ctx = await b.newContext(phone ? { ...devices['iPhone 13'], reducedMotion: motion } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: motion });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  let posted = null;
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
  await page.clock.setFixedTime(new Date('2026-12-17T15:40:18Z'));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('https://formspree.io/**', (r) => { posted = r.request().postDataJSON(); return fail ? r.fulfill({ status: 500, body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1500);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com');
  await page.fill('#cf-message', 'Hi Harris, I saw your Stryker DCF and would like to talk about an analyst role on our healthcare team.');
  await page.click('#formSubmit'); await page.waitForTimeout(1200);
  const panel = page.locator('#contactForm').locator('xpath=..');
  await page.evaluate(() => { const r = document.querySelector('#contactForm').parentElement.getBoundingClientRect(); window.scrollBy(0, r.bottom - (window.innerHeight - 150)); });
  await page.waitForTimeout(400);
  const clipOf = async () => { const r = await panel.boundingBox(); const top = Math.max(0, r.y + r.height - 520); return { x: r.x - 4, y: top, width: r.width + 8, height: r.y + r.height - top + 60 }; };
  let frames = null;
  const pull = async (go, shot) => {
    const box = await page.locator('.slip .slip-body').boundingBox();
    const x = box.x + box.width / 2, y = box.y + 20;
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 20; i++) { await page.mouse.move(x + i * 1.5, y + (go * i) / 20); await page.waitForTimeout(16); }
    if (shot) await page.screenshot({ path: S + name + '-mid.png', clip: await clipOf() });
    await page.mouse.up(); await page.waitForTimeout(500);
  };
  if (act === 'twice') { await pull(55, true); await page.screenshot({ path: S + name + '-after1.png', clip: await clipOf() }); await pull(55, false); }
  if (act === 'drag-short' || act === 'drag' ) {
    const box = await page.locator('.slip .slip-body').boundingBox();
    const x = box.x + box.width / 2, y = box.y + 20;
    await page.mouse.move(x, y); await page.mouse.down();
    const go = act === 'drag' ? 160 : 50;
    if (fps) await page.evaluate(() => { window.__t = []; const f = (n) => { window.__t.push(n); if (window.__t.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (let i = 1; i <= 20; i++) { await page.mouse.move(x + i * 1.5, y + (go * i) / 20); await page.waitForTimeout(16); }
    await page.screenshot({ path: S + name + '-mid.png', clip: await clipOf() });
    await page.mouse.up(); await page.waitForTimeout(700);
    if (fps) frames = await page.evaluate(() => { const t = window.__t, d = t.slice(1).map((x, i) => x - t[i]); return { n: d.length, avg: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), worst: Math.round(Math.max(...d)), over20: d.filter((x) => x > 20).length }; });
  }
  if (act === 'key') { await page.focus('.slip-tear'); await page.keyboard.press('Enter'); await page.waitForTimeout(700); }
  const info = await page.evaluate(() => ({ status: document.querySelector('#formStatus').textContent, cls: document.querySelector('#formStatus').className, slip: !!document.querySelector('.slip'), slipText: (document.querySelector('.slip') || {}).innerText || '', focus: document.activeElement.id || document.activeElement.className, meta: document.querySelector('#contact .panel-meta').textContent, formEmpty: document.querySelector('#cf-name').value === '' }));
  await page.screenshot({ path: S + name + '.png', clip: await clipOf() });
  console.log(JSON.stringify({ name, posted: !!posted, ...info, slipText: info.slipText.replace(/\n+/g, ' | '), frames, errs }));
  await b.close();
}
(async () => {
  for (const j of process.argv.slice(2)) { const [n, t, p, m, a, f] = j.split(':'); await run(n + '-' + (t || 'dark') + (p === 'phone' ? '-phone' : ''), { theme: t || 'dark', phone: p === 'phone', motion: m || 'no-preference', fail: a === 'fail', act: a || 'none', fps: f === 'fps' }); }
})();
