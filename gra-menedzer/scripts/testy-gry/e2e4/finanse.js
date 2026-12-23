// P84 + P88 (2.1.22): zrzuty Finansów (prawa medialne, finansowanie). NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8765/ node finanse.js <katalog>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start');
(async () => {
  const kat = process.argv[2]; fs.mkdirSync(kat, { recursive: true }); const URL = process.env.DZ_URL || 'http://localhost:8765/';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 15000 }); await l.click(); await p.waitForTimeout(500); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  await p.getByText('Więcej', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(1200); await W.nakladki(T);
  { const kk = p.getByText('Finanse', { exact: true }); const nn = await kk.count(); for (let i = nn - 1; i >= 0; i--) { if (await kk.nth(i).isVisible().catch(() => false)) { await kk.nth(i).click({ force: true }).catch(() => {}); break; } } } await p.waitForTimeout(2000);
  const pm = p.getByText('Prawa medialne — Ekstraklasa SA').first(); await pm.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(kat, 'prawa.png') });
  const fz = p.getByText('Finansowanie', { exact: true }).first(); await fz.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(500);
  const kr = p.getByText(/^Kredyt [0-9]/).first(); await kr.click().catch(() => {}); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(kat, 'finansowanie.png') });
  const dg = p.getByText('Dotacja gminy i ulga sponsoringowa').first(); await dg.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(500); await p.screenshot({ path: path.join(kat, 'dotacja.png') }); console.log('dotacja:', await dg.isVisible().catch(() => false));
  console.log('prawa:', await pm.isVisible().catch(() => false), 'finansowanie:', await fz.isVisible().catch(() => false), 'BŁĘDY JS:', bledy.slice(0, 5)); await b.close();
})();
