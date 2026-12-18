// usage: node pull.js <name> <grab: fx,fy as fractions> <dx,dy per step> <steps> [shots every n] [theme]
const { chromium } = require('playwright');
const fs = require('fs');
const [name, grab, dir, stepsS, everyS, theme] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1100, height: 820 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(m.text()); });
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 1500)); r.fulfill({ status: 200, body: '{}' }); });
  await page.route('**/assets/app.js*', async (r) => {
    let body = fs.readFileSync(__dirname + '/../../../assets/app.js', 'utf8');
    body = body.replace("return { grab, step, pos, strain, grip,", "window.__cone = { get s() { return { k, T, lift, lag, L, bg, end, fold: fover, fPhi: fphi, ax, gp: grip().p, z: [] }; } };\n      return { grab, step, pos, strain, grip,");
    r.fulfill({ body, contentType: 'application/javascript' });
  });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(800);
  if (theme === 'light') await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  await page.fill('#cf-name', 'Jordan Lee'); await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test message.\nSecond line of it.'); await page.locator('#cf-message').dispatchEvent('input');
  await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 120, behavior: 'instant' }); });
  await page.waitForTimeout(1300);
  const f = await page.locator('#contactForm').boundingBox();
  const [gx, gy] = grab.split(',').map(Number), [dx, dy] = dir.split(',').map(Number);
  const x = f.x + gx * f.width, y = f.y + gy * f.height;
  const steps = +stepsS, every = +(everyS || 0);
  const clip = { x: Math.max(0, f.x - 60), y: Math.max(0, f.y - 110), width: Math.min(1100 - Math.max(0, f.x - 60), f.width + 260), height: Math.min(820 - Math.max(0, f.y - 110), f.height + 330) };
  await page.mouse.move(x, y); await page.mouse.down();
  const log = []; let shot = 0;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x + dx * i, y + dy * i); await page.waitForTimeout(8);
    const s = await page.evaluate(() => window.__cone && window.__cone.s);
    const torn = +(await page.evaluate(() => document.querySelector('.slip-perf').dataset.torn));
    log.push({ i, torn, f: +s.fold.toFixed(2), phi: +s.fPhi.toFixed(2), bgv: +s.bg.toFixed(2), k: s.k, T: +s.T.toFixed(2), lift: +s.lift.toFixed(3), lag: +s.lag.toFixed(1), gx: Math.round(s.gp[0] + f.x - x - dx * i), gy: Math.round(s.gp[1] + f.y - y - dy * i) });
    if (every && i % every === 0) await page.screenshot({ path: `${__dirname}/out/${name}-${String(shot++).padStart(2, '0')}.png`, clip });
    if (torn >= 32 && !log.done) { log.done = i; }
  }
  await page.waitForTimeout(200);
  if (every) await page.screenshot({ path: `${__dirname}/out/${name}-${String(shot++).padStart(2, '0')}.png`, clip });
  await page.mouse.up();
  const first = log.find((r) => r.k > 0);
  let jump = 0; for (let q = 6; q < log.length; q++) if (log[q].k < 32 && log[q-1].k < 32) jump = Math.max(jump, Math.hypot(log[q].gx - log[q-1].gx, log[q].gy - log[q-1].gy));
  console.log(name, '| first snap at step', first ? first.i : '-', '| free at', log.done || '-', '| max lift pre-snap', Math.max(...log.filter((r) => r.k === 0).map((r) => r.lift)).toFixed(2), '| biggest lurch per step', Math.round(jump), 'px | max lag', Math.max(...log.map((r) => r.lag)), '| errors', errs.length ? errs.slice(0, 3) : 0);
  console.log(log.filter((r, i) => i % Math.max(1, Math.round(steps / 26)) === 0).map((r) => `${r.i}:k${r.k} pull${r.f} lean${r.phi} T${r.T} lift${r.lift} lag${r.lag} d(${r.gx},${r.gy})`).join('\n'));
  await b.close();
})();
