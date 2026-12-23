// P86 (2.1.22): zrzut ekranu biletów (prognoza na najbliższy mecz u siebie). NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8765/ node bilety.js <katalog>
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
  const n = p.getByText('🎟 Bilety i karnety').first();
  await p.getByText('Więcej', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(1200); await W.nakladki(T);
  { const kk = p.getByText('Mój klub', { exact: true }); const nn = await kk.count(); for (let i = nn - 1; i >= 0; i--) { if (await kk.nth(i).isVisible().catch(() => false)) { await kk.nth(i).click({ force: true }).catch(() => {}); break; } } } await p.waitForTimeout(2000);
  for (let i = 0; i < 6 && !(await n.isVisible().catch(() => false)); i++) { const t = p.getByText(/^(Finanse|Stadion|Kasa|Budżet)$/).first(); await t.click().catch(() => {}); await p.waitForTimeout(800); }
  await n.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(600); await p.getByLabel('Prognoza biletów').first().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(400);
  const pr = await p.getByLabel('Prognoza biletów').first().isVisible().catch(() => false);
  await p.screenshot({ path: path.join(kat, 'bilety.png') });
  console.log('sekcja biletów:', await n.isVisible().catch(() => false), 'prognoza:', pr, 'BŁĘDY JS:', bledy.slice(0, 5)); await b.close();
})();
