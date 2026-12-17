const { chromium, devices } = require('playwright');
const S = './shots/';
require('fs').mkdirSync(S, { recursive: true });
const MSG = 'Hi Harris, I saw your Stryker DCF and would like to talk about an analyst role.';
async function run(name, { theme = 'dark', phone = false, motion = 'no-preference', fail = false, act = 'pull', fps = false } = {}) {
  const b = await chromium.launch();
  const ctx = await b.newContext(phone ? { ...devices['iPhone 13'], reducedMotion: motion } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: motion });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  let posted = 0;
  await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch (e) {} }, theme);
  await page.clock.setFixedTime(new Date('2026-12-17T15:40:18Z'));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('wss://ws-feed.exchange.coinbase.com', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { posted++; await new Promise((z) => setTimeout(z, 1200)); return fail ? r.fulfill({ status: 500, body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy(0, r.bottom - (window.innerHeight - 150)); });
  const clip = async () => { const r = await page.locator('#slip').boundingBox(); const top = Math.max(0, r.y - 50); return { x: Math.max(0, r.x - 10), y: top, width: Math.min(r.width + 20, (phone ? 390 : 1440) - Math.max(0, r.x - 10)), height: r.y + r.height - top + 70 }; };
  const shot = async (tag) => page.screenshot({ path: S + name + '-' + tag + '.png', clip: await clip() });
  const out = { name };
  if (act === 'invalid') {
    await page.type('#cf-name', 'Jordan Lee', { delay: 30 });
    const f = await page.locator('#slip .ticket-foot').boundingBox();
    await page.mouse.move(f.x + 60, f.y + 20); await page.mouse.down();
    for (let i = 1; i <= 15; i++) { await page.mouse.move(f.x + 60, f.y + 20 + i * 8); await page.waitForTimeout(16); }
    await shot('invalid-pull'); await page.mouse.up(); await page.waitForTimeout(500);
    out.rip = await page.evaluate(() => getComputedStyle(document.querySelector('#slip')).getPropertyValue('--rip'));
    out.focus = await page.evaluate(() => document.activeElement.id);
  } else {
    await page.click('#cf-name'); await page.keyboard.type('Jordan Lee', { delay: 40 });
    await page.click('#cf-email'); await page.keyboard.type('jordan@example.com', { delay: 30 });
    await page.click('#cf-message');
    if (fps) await page.evaluate(() => { window.__t = []; const f = (n) => { window.__t.push(n); if (window.__t.length < 240) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    for (const ch of MSG.slice(0, 20)) { await page.keyboard.type(ch); await page.waitForTimeout(45); }
    await page.waitForTimeout(40); await shot('strike');
    await page.keyboard.type(MSG.slice(20), { delay: 20 });
    if (fps) out.typingFrames = await page.evaluate(async () => { while (window.__t.length < 240) await new Promise((r) => setTimeout(r, 50)); const t = window.__t, d = t.slice(1).map((x, i) => x - t[i]); return { avg: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), worst: Math.round(Math.max(...d)), over20: d.filter((x) => x > 20).length }; });
    await page.waitForTimeout(1300);
    out.ready = await page.evaluate(() => document.querySelector('#slip').classList.contains('is-ready'));
    await page.waitForTimeout(500); await shot('ready');
    out.inkMatches = await page.evaluate(() => [...document.querySelectorAll('.type')].every((w) => w.querySelector('.type-ink').textContent.replace('\u200b', '') === w.querySelector('input,textarea').value));
    if (act === 'pull' || act === 'pull-twice') {
      const f = await page.locator('#slip .ticket-foot').boundingBox();
      const x = f.x + 40, y = f.y + 20;
      const go = async (px, n, tag) => { await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= n; i++) { await page.mouse.move(x + i, y + (px * i) / n); await page.waitForTimeout(16); } if (tag) await shot(tag); await page.mouse.up(); await page.waitForTimeout(400); };
      if (act === 'pull-twice') { await go(70, 15, 'half-held'); await shot('half-let-go'); }
      if (fps) await page.evaluate(() => { window.__t = []; const f = (n) => { window.__t.push(n); if (window.__t.length < 150) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= 25; i++) { await page.mouse.move(x + i, y + i * 7); await page.waitForTimeout(16); }
      await page.mouse.up();
    } else if (act === 'button') { await page.click('#formSubmit'); }
    else if (act === 'enter') { await page.focus('#cf-name'); await page.keyboard.press('Enter'); }
    await page.waitForTimeout(500); await shot('sending');
    out.sending = await page.evaluate(() => [document.querySelector('#slip').className, document.querySelector('#formSubmit').textContent]);
    await page.waitForTimeout(1000); await shot('flying');
    await page.waitForTimeout(1500); await shot('after');
    if (fps) out.tearFrames = await page.evaluate(() => { const t = window.__t, d = t.slice(1).map((x, i) => x - t[i]); return { avg: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), worst: Math.round(Math.max(...d)), over20: d.filter((x) => x > 20).length }; });
    out.after = await page.evaluate(() => ({ status: document.querySelector('#formStatus').textContent, cls: document.querySelector('#slip').className, name: document.querySelector('#cf-name').value, msgKept: document.querySelector('#cf-message').value.length, hscroll: document.documentElement.scrollWidth > window.innerWidth }));
  }
  out.posted = posted; out.errs = errs;
  console.log(JSON.stringify(out));
  await b.close();
}
(async () => { for (const j of process.argv.slice(2)) { const [n, t, p, m, a, f, x] = j.split(':'); await run(n, { theme: t || 'dark', phone: p === 'phone', motion: m || 'no-preference', act: a || 'pull', fail: f === 'fail', fps: x === 'fps' }); } })();
