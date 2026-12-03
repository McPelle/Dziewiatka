// Pomiar okna „Zdjęcia drużyny” w pełnej grze: iPhone (390×844, DPR 3), CPU 4×. node pomiar_gra.js <url> <etykieta>
const { chromium, devices } = require('playwright');
const D = process.env.ZDJECIE_TMP || require('os').tmpdir() + '/zdjecie-druzyny'; require('fs').mkdirSync(D, { recursive: true });
const [url, et = 'x'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const err = []; p.on('pageerror', e => err.push(e.message)); p.on('dialog', d => d.dismiss());
  await p.goto(url, { timeout: 180000 });
  for (let i = 0; i < 60; i++) { if (await p.getByText('Nowa kariera').count()) break; await p.waitForTimeout(2000); }
  const klik = async (t, ex) => { try { await (ex ? p.getByText(t, { exact: true }).last() : p.getByText(t).first()).click({ timeout: 8000, force: true }); await p.waitForTimeout(1500); return true; } catch { console.log('brak:', t); return false; } };
  await klik('Nowa kariera'); await klik('Śląskie', true); await klik('Klasa C', true); await p.waitForTimeout(500);
  await klik('Racibórz'); await klik('Wybierz ›'); await p.waitForTimeout(6000); await klik('Pomiń samouczek');
  await p.waitForTimeout(4000);
  const cdp = await ctx.newCDPSession(p);
  const zimne = process.env.ZIMNE === '1';
  if (zimne) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THR || 4) });
  await klik('Więcej', true);
  await p.waitForTimeout(zimne ? 200 : 9000); // ZIMNE: okno od razu; inaczej ekran klubu chwilę otwarty (wstępne ładowanie w tle)
  if (!zimne) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THR || 4) });
  const t0 = Date.now();
  await p.getByText('Zdjęcia drużyny', { exact: true }).first().click({ force: true });
  // stan: ile obrazów 3D (webp/png) w oknie; dla nowej wersji — gotowe zdjęcie (data-zdjecie3d="gotowe")
  const stan = () => p.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')].filter((i) => /^data:image\/(webp|png)/.test(i.src) && i.getBoundingClientRect().width > 8 && i.complete);
    const bg = [...document.querySelectorAll('div')].filter((d) => /url\("?data:image\/(webp|png)/.test(d.style.backgroundImage || '')).length;
    return { obrazy: imgs.length, tla: bg, gotowe: !!document.querySelector('[data-zdjecie3d="gotowe"]'), szkic: !!document.querySelector('[data-zdjecie3d="szkic"]') };
  }).catch(() => ({}));
  const seria = []; let ost = -1, stab = 0, pierwszy = null, koniec = null;
  for (let k = 0; k < 400; k++) {
    const s = await stan(); const t = Date.now() - t0; const n = (s.obrazy || 0) + (s.tla || 0);
    if (s.szkic && pierwszy == null) pierwszy = t;
    if (n !== ost) { seria.push([t, n]); ost = n; stab = 0; } else stab++;
    if ([1000, 3000].some((m) => t >= m && !seria['z' + m])) { for (const m of [1000, 3000]) if (t >= m && !seria['z' + m]) { seria['z' + m] = 1; await p.screenshot({ path: `${D}/${et}_${m}ms.png` }); } }
    if (s.gotowe) { koniec = t; break; }
    if (n > 0 && stab > 40) { koniec = seria[seria.length - 1][0]; break; } // 40 × ~250 ms bez zmian
    await p.waitForTimeout(200);
  }
  await p.screenshot({ path: `${D}/${et}_koniec.png` });
  console.log(JSON.stringify({ et, szkic_ms: pierwszy, koniec_ms: koniec, seria: seria.slice(0, 60), err: err.slice(0, 5) }));
  // drugie otwarcie (cache)
  await klik('Zamknij', true); await p.waitForTimeout(1500);
  const t1 = Date.now(); await p.getByText('Zdjęcia drużyny', { exact: true }).first().click({ force: true });
  let k2 = null; for (let k = 0; k < 200; k++) { const s = await stan(); const n = (s.obrazy || 0) + (s.tla || 0); if (s.gotowe || n >= ost) { k2 = Date.now() - t1; break; } await p.waitForTimeout(100); }
  console.log(JSON.stringify({ et, drugie_otwarcie_ms: k2 }));
  await p.screenshot({ path: `${D}/${et}_drugie.png` });
  await b.close();
})();
