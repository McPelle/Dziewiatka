// Zrzuty menu pauzy meczu na żywo (2.1.22) — pion (iPhone 17 Pro Max) i poziom — do porównania ze wzorcem N5/N9.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ [DZ_PROFIL=pro|se2|xr|android] [DZ_3D=1] node pauza.js <katalog>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start');
(async () => {
  const kat = process.argv[2]; fs.mkdirSync(kat, { recursive: true }); const URL = process.env.DZ_URL || 'http://localhost:8765/';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const PR = require('./lib').PROFILE[process.env.DZ_PROFIL || 'pro'] || { w: 440, h: 956 };
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  if (process.env.DZ_3D === '1') await ctx.addInitScript(() => { globalThis.__dz3d = 1; });
  await ctx.addInitScript(() => { try { if (!globalThis.__dz3d) localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 15000 }); await l.click(); await p.waitForTimeout(500); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o); // men_start używa :8765
  await ms(T, () => {}); await W.nakladki(T);
  const rozg = async (k) => console.log('rozgrzewka', k + ':', JSON.stringify(await p.evaluate(() => window.__dzRozgrzewka)));
  await rozg('kariera');
  for (let i = 0; i < 60; i++) { await W.nakladki(T); if (await p.getByText(/^📺 Na żywo$/).first().isVisible().catch(() => false)) break; await p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›)/).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500); }
  await p.getByText(/^📺 Na żywo$/).first().click(); await p.waitForTimeout(3000);
  await p.evaluate(() => { window.__dlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dlugie.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: false }); } catch {} });
  for (const re of [/Zasymuluj przedmecz/, /^🚶 Do tunelu ›$/, /^▶ Rozpocznij mecz$/]) { const x = p.getByText(re).first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await p.waitForTimeout(2500); } }
  await p.waitForTimeout(1200); await rozg('mecz'); console.log('długie zadania przy starcie meczu (ms):', JSON.stringify(await p.evaluate(() => (window.__dlugie || []).sort((a, b) => b - a).slice(0, 8))));
  const x8 = p.getByText(/^8×$/).first(); await x8.click().catch(() => {}); await p.waitForTimeout(12000); // trochę meczu — statystyki niezerowe
  await p.getByLabel('Menu pauzy').first().click(); await p.waitForTimeout(800);
  // klatki przy otwartym menu (rozmycie tła) z dławieniem CPU profilu — tło nie może dusić słabych telefonów
  { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu || 1 });
    const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
    console.log('fps menu pauzy:', fps, '(cpu ×' + (PR.cpu || 1) + ')', 'planer:', JSON.stringify(await p.evaluate(() => window.__dzPlaner)), 'płótna:', await p.evaluate(() => document.querySelectorAll('canvas').length)); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
  for (const [z, n] of [['STATYSTYKI', 'staty'], ['SKŁAD', 'sklad'], ['FORMACJA', 'formacja'], ['DŹWIĘK', 'dzwiek']]) { await p.getByText(z, { exact: true }).last().click(); await p.waitForTimeout(500); if (n === 'sklad') { const t0 = Date.now(); await p.getByText('Wczytuję portrety…').waitFor({ state: 'hidden', timeout: 90000 }); console.log('portrety gotowe po', Date.now() - t0, 'ms'); await p.waitForTimeout(800); } await p.screenshot({ path: path.join(kat, `pion_${n}.png`) }); }
  await p.setViewportSize({ width: PR.h, height: PR.w }); await p.waitForTimeout(800);
  for (const [z, n] of [['STATYSTYKI', 'staty'], ['SKŁAD', 'sklad'], ['FORMACJA', 'formacja'], ['DŹWIĘK', 'dzwiek']]) { await p.getByText(z, { exact: true }).last().click(); await p.waitForTimeout(500); if (n === 'sklad') { const t0 = Date.now(); await p.getByText('Wczytuję portrety…').waitFor({ state: 'hidden', timeout: 90000 }); console.log('portrety gotowe po', Date.now() - t0, 'ms'); await p.waitForTimeout(800); } await p.screenshot({ path: path.join(kat, `poziom_${n}.png`) }); }
  await p.getByText('WZNÓW', { exact: true }).last().click(); await p.waitForTimeout(800);
  const wznowiono = !(await p.getByText('WZNÓW', { exact: true }).first().isVisible().catch(() => false));
  if (process.env.DZ_PRZERWA === '1') { // P48: ekran przerwy (analiza 1. połowy) — zrzut
    await p.setViewportSize({ width: PR.w, height: PR.h }); await p.waitForTimeout(500);
    await p.getByText(/^⏭ Do przerwy$/).first().click().catch(() => {}); await p.waitForTimeout(2500);
    const a = p.getByText('📋 Analiza 1. połowy').first(); await a.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(600);
    console.log('analiza przerwy widoczna:', await a.isVisible().catch(() => false)); await p.screenshot({ path: path.join(kat, 'przerwa.png') });
  }
  console.log('wznowiono:', wznowiono, 'BŁĘDY JS:', bledy.slice(0, 5)); await b.close();
})();
