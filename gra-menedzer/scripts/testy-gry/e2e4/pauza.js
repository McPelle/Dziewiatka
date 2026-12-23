// Zrzuty menu pauzy meczu na żywo (2.1.22) — pion (iPhone 17 Pro Max) i poziom — do porównania ze wzorcem N5/N9.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ node pauza.js <katalog>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start');
(async () => {
  const kat = process.argv[2]; fs.mkdirSync(kat, { recursive: true }); const URL = process.env.DZ_URL || 'http://localhost:8765/';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 15000 }); await l.click(); await p.waitForTimeout(500); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o); // men_start używa :8765
  await ms(T, () => {}); await W.nakladki(T);
  for (let i = 0; i < 60; i++) { await W.nakladki(T); if (await p.getByText(/^📺 Na żywo$/).first().isVisible().catch(() => false)) break; await p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›)/).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500); }
  await p.getByText(/^📺 Na żywo$/).first().click(); await p.waitForTimeout(3000);
  for (const re of [/Zasymuluj przedmecz/, /^🚶 Do tunelu ›$/, /^▶ Rozpocznij mecz$/]) { const x = p.getByText(re).first(); if (await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await p.waitForTimeout(2500); } }
  const x8 = p.getByText(/^8×$/).first(); await x8.click().catch(() => {}); await p.waitForTimeout(12000); // trochę meczu — statystyki niezerowe
  await p.getByLabel('Menu pauzy').first().click(); await p.waitForTimeout(800);
  for (const [z, n] of [['STATYSTYKI', 'staty'], ['SKŁAD', 'sklad'], ['FORMACJA', 'formacja'], ['DŹWIĘK', 'dzwiek']]) { await p.getByText(z, { exact: true }).last().click(); await p.waitForTimeout(500); await p.screenshot({ path: path.join(kat, `pion_${n}.png`) }); }
  await p.setViewportSize({ width: 956, height: 440 }); await p.waitForTimeout(800);
  for (const [z, n] of [['STATYSTYKI', 'staty'], ['SKŁAD', 'sklad'], ['FORMACJA', 'formacja'], ['DŹWIĘK', 'dzwiek']]) { await p.getByText(z, { exact: true }).last().click(); await p.waitForTimeout(500); await p.screenshot({ path: path.join(kat, `poziom_${n}.png`) }); }
  await p.getByText('WZNÓW', { exact: true }).last().click(); await p.waitForTimeout(800);
  const wznowiono = !(await p.getByText('WZNÓW', { exact: true }).first().isVisible().catch(() => false));
  console.log('wznowiono:', wznowiono, 'BŁĘDY JS:', bledy.slice(0, 5)); await b.close();
})();
