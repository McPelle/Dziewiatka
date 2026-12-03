// node zrzut.cjs <nazwa> [query] — harness zdjęcia 3D: iPhone 13, CPU THR× (domyślnie 4)
const { chromium, devices } = require('playwright');
const D = process.env.ZDJECIE_TMP || require('os').tmpdir() + '/zdjecie-druzyny';
(async () => {
  const [nazwa, q = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); const err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THR || 4) });
  const t0 = Date.now();
  await p.goto('file://' + D + '/index.html?' + q, { timeout: 300000 });
  const t1 = Date.now();
  await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
  const w = await p.evaluate(() => window.wynik);
  await p.screenshot({ path: `${D}/${nazwa}.png`, fullPage: true });
  console.log(nazwa, 'wczytanie_strony', t1 - t0, 'od_wczytania', Date.now() - t1, JSON.stringify(w), err.slice(0, 5).join(' | '));
  await b.close();
})();
