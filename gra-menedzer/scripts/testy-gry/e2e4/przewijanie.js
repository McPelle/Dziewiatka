// Z18 (2.1.26, sesja 2): płynność przewijania największych list piłkarzy na słabym profilu (lib.js: se2 ×4 CPU, android ×6 CPU).
// Kariera menedżera (Ekstraklasa), grafika 3D wyłączona jak w e2e4; listy: Skład (kadra), Transfery (rynek, „Z klubów”, „Bez klubu”).
// Pomiar: 40 kroków kółkiem po 280 px co 60 ms; klatki z requestAnimationFrame (śr. fps, p50/p95/max), long tasks (PerformanceObserver).
// BLOKUJ_WSTRZYMANIE=1 — bez wstrzymania obrazów 3D przy przewijaniu (obraz3d/wstrzymanie: przewijanieListy) — porównanie A/B.
//   NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ DZ_PROFIL=android node przewijanie.js <wynik.json>
const { chromium } = require('playwright'); const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
const URL = process.env.DZ_URL || 'http://localhost:8792/';
(async () => { const PR = PROFILE[process.env.DZ_PROFIL || 'se2']; const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  if (process.env.BLOKUJ_WSTRZYMANIE) await ctx.addInitScript(() => { const o = Document.prototype.addEventListener; Document.prototype.addEventListener = function (typ, f, opc) { if (typ === 'scroll' && opc && opc.capture && opc.passive) return; return o.call(this, typ, f, opc); }; });
  const p = await ctx.newPage(); const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  await ms(T, () => {}); await p.waitForTimeout(2000); await W.nakladki(T);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu });
  const wyniki = [];
  let nrz = 0; const zmierz = async (nazwa) => {
    await p.waitForTimeout(2500); ++nrz;
    const cel = await p.evaluate(() => { let best = null; for (const el of document.querySelectorAll('div')) { const cs = getComputedStyle(el); if (!/(auto|scroll)/.test(cs.overflowY)) continue; const r = el.getBoundingClientRect(); if (r.width < 200 || r.height < 200 || el.scrollHeight <= el.clientHeight + 50) continue; const cx = r.left + r.width / 2, cy = Math.min(innerHeight - 80, r.top + r.height / 2); const hit = document.elementFromPoint(cx, cy); if (!hit || !el.contains(hit)) continue; if (!best || el.scrollHeight > best.h) best = { h: el.scrollHeight, x: r.left + r.width / 2, y: r.top + r.height / 2, wiersze: el.querySelectorAll('[aria-label^="Zawodnik"], [role="button"]').length }; } return best; });
    if (!cel) { wyniki.push({ nazwa, brak: true }); console.log(nazwa, 'brak listy'); return; }
    await p.evaluate(() => { window.__kl = []; window.__dl = []; let ost = performance.now(); window.__stop = false; const f = (t) => { window.__kl.push(t - ost); ost = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f);
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dl.push(e.duration); }).observe({ type: 'longtask', buffered: false }); } catch {} });
    const prof = process.env.PROFIL_CPU && nazwa.includes(process.env.PROFIL_CPU); if (prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
    await p.mouse.move(cel.x, cel.y); const t0 = Date.now();
    for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, 280); await p.waitForTimeout(60); }
    await p.waitForTimeout(800); const czas = Date.now() - t0;
    if (prof) { const { profile } = await cdp.send('Profiler.stop'); require('fs').writeFileSync(process.argv[2] + '.cpuprofile', JSON.stringify(profile)); }
    const r = await p.evaluate(() => { window.__stop = true; const k = window.__kl.slice(2).sort((a, b) => a - b); const q = (x) => k[Math.min(k.length - 1, Math.floor(k.length * x))]; return { klatek: k.length, sr: k.reduce((a, b) => a + b, 0) / k.length, p50: q(0.5), p95: q(0.95), max: k[k.length - 1], ponad50: k.filter((x) => x > 50).length, dlugie: window.__dl.length, dlugieMax: Math.max(0, ...window.__dl) }; });
    const fps = 1000 / r.sr; wyniki.push({ nazwa, wysokosc: cel.h, ...r, fps, czas }); console.log(`${nazwa}: wysokość listy ${cel.h} px · klatek ${r.klatek} · śr. ${fps.toFixed(1)} fps · p50 ${r.p50.toFixed(1)} ms · p95 ${r.p95.toFixed(1)} ms · max ${r.max.toFixed(0)} ms · klatek > 50 ms: ${r.ponad50} · long tasks ${r.dlugie} (max ${r.dlugieMax.toFixed(0)} ms)`);
  };
  const zakl = async (z) => { for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -4000); await p.waitForTimeout(80); } await p.waitForTimeout(1200); await p.getByRole('tab', { name: z, exact: true }).first().tap().catch((e) => console.log('klik', z, e.message.slice(0, 80))); await p.waitForTimeout(800); await p.waitForTimeout(1500); await W.nakladki(T); };
  await zakl('Skład'); await zmierz('Skład — kadra');
  await zakl('Transfery'); await zmierz('Transfery — lista');
  for (const pod of (process.env.PODZAKL || 'Z klubów,Bez klubu').split(',')) { const l = p.getByText(pod, { exact: true }).first(); if (await l.isVisible().catch(() => false)) { await l.click().catch(() => {}); await zmierz('Transfery — ' + pod); } }
  require('fs').writeFileSync(process.argv[2], JSON.stringify({ profil: process.env.DZ_PROFIL || 'se2', ...PR, wyniki }, null, 1)); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
