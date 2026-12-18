// usage: node stretch.js <name> <fx,fy> <dx,dy> <steps> [unfinished]
const { chromium } = require('playwright'); const fs = require('fs');
const [name, grab, dir, stepsS, unf] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1100, height: 820 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.route('**/quote-relay.rhf-h-waseem.workers.dev/**', (r) => r.abort());
  await page.route('https://formspree.io/**', async (r) => { await new Promise((z) => setTimeout(z, 1500)); r.fulfill({ status: 200, body: '{}' }); });
  await page.route('**/assets/app.js*', async (r) => {
    let body = fs.readFileSync(__dirname + '/../../../assets/app.js', 'utf8');
    body = body.replace("return { grab, step, pos, strain, grip,", "window.__cone = { get s() { return { k, T, lift, lag, c: Array.from(c), gp: grip().p.concat([fpx, fpy]), DB, pos: (x, y) => { const o = [0, 0, 0]; pos(x, y, o); return o; }, W, H, F: FCAM }; } };\n      return { grab, step, pos, strain, grip,");
    r.fulfill({ body, contentType: 'application/javascript' });
  });
  await page.goto('http://localhost:8765/index.html#contact'); await page.waitForTimeout(800);
  await page.fill('#cf-name', 'Jordan Lee'); if (!unf) await page.fill('#cf-email', 'jordan@example.com'); await page.fill('#cf-message', 'Hello, a test message.'); await page.locator('#cf-message').dispatchEvent('input');
  await page.evaluate(() => { document.activeElement.blur(); const r = document.querySelector('#slip').getBoundingClientRect(); window.scrollBy({ top: r.top - 120, behavior: 'instant' }); });
  await page.waitForTimeout(1300);
  const f = await page.locator('#contactForm').boundingBox();
  const [gx, gy] = grab.split(',').map(Number), [dx, dy] = dir.split(',').map(Number);
  const x = f.x + gx * f.width, y = f.y + gy * f.height, steps = +stepsS;
  await page.mouse.move(x, y); await page.mouse.down();
  let worst = { ang: 0, true3d: 0, screen: 0, waves: 0, lagpx: 0 }, done = null;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x + dx * i, y + dy * i); await page.waitForTimeout(8);
    const m = await page.evaluate(([cx, cy]) => {
      const s = window.__cone.s; if (s.k >= 32 || Math.hypot(s.c[0], s.c[1]) < 0.5 || !document.querySelector('.paper-gl')) return null;
      const c = s.c, M = c.length / 3; let ang = 0, waves = 0, prev = 0;
      for (let i = 0; i + 1 < M; i++) { const d = Math.acos(Math.max(-1, Math.min(1, c[i * 3] * c[i * 3 + 3] + c[i * 3 + 1] * c[i * 3 + 4] + c[i * 3 + 2] * c[i * 3 + 5]))); ang = Math.max(ang, Math.abs(d / s.DB - 1)); }
      for (let i = 1; i + 1 < M; i++) { const z = c[i * 3 - 1] + c[i * 3 + 5] - 2 * c[i * 3 + 2]; const sg = Math.abs(z) < 0.004 ? 0 : Math.sign(z); if (sg && prev && sg !== prev) waves++; if (sg) prev = sg; }
      // true 3D and on-screen length of grid edges against their flat length
      let t3 = 0, sc = 0; const n = 12, pr = (p) => { const k = s.F / (s.F - Math.min(p[2], 0.6 * s.F)); return [s.W / 2 + (p[0] - s.W / 2) * k, p[1] * k]; };
      const P = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(s.pos(i / n * s.W, j / n * s.H));
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) for (const [a, b2] of [[1, 0], [0, 1]]) {
        if (i + a > n || j + b2 > n) continue; const p = P[j * (n + 1) + i], q = P[(j + b2) * (n + 1) + i + a], flat = a ? s.W / n : s.H / n;
        t3 = Math.max(t3, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / flat - 1);
        const u = pr(p), v = pr(q); sc = Math.max(sc, Math.hypot(u[0] - v[0], u[1] - v[1]) / flat - 1);
      }
      const fr = document.querySelector('#contactForm'); const t0 = fr.style.transform; fr.style.transform = 'none'; const r = fr.getBoundingClientRect(); fr.style.transform = t0;
      return { ang, waves, t3, sc, lagpx: Math.hypot(s.gp[0] + r.left - cx, s.gp[1] + r.top - cy) };
    }, [x + dx * i, y + dy * i]);
    if (!m) { if (i > 12) done = done || i; continue; }
    worst.ang = Math.max(worst.ang, m.ang); worst.true3d = Math.max(worst.true3d, m.t3); worst.screen = Math.max(worst.screen, m.sc); worst.waves = Math.max(worst.waves, m.waves); if (i > 3) worst.lagpx = Math.max(worst.lagpx, m.lagpx);
  }
  let jit = 0, pg = null; await page.waitForTimeout(250); for (let q = 0; q < 30; q++) { const g = await page.evaluate(() => { const s = window.__cone.s; return s.k >= 32 ? null : s.gp.concat(s.c[20], s.c[32], s.c[44]); }); if (g && pg) jit = Math.max(jit, Math.hypot(g[0] - pg[0], g[1] - pg[1]), Math.hypot(g[2] - pg[2], g[3] - pg[3]), 300 * Math.abs(g[4] - pg[4]), 300 * Math.abs(g[5] - pg[5]), 300 * Math.abs(g[6] - pg[6])); pg = g; await page.waitForTimeout(16); }
  await page.mouse.up();
  console.log('held still, moves', jit.toFixed(2), 'px/frame |',name.padEnd(18), 'ruling spacing off by', (worst.ang * 100).toFixed(0) + '%', '| sheet stretched (3D)', (worst.true3d * 100).toFixed(0) + '%', '| grows on screen', (worst.screen * 100).toFixed(0) + '%', '| waves', worst.waves, '| pointer ahead', Math.round(worst.lagpx), 'px | free at', done || '-', '| errs', errs.length);
  await b.close();
})();
