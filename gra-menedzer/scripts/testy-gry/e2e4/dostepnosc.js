// G2-C (sesja 2): panel „Dostępność” — rozmiar tekstu (Systemowy / presety / suwak) i tryb dla daltonistów.
// Kariera menedżera → Więcej → Dostępność: zrzut, przeciągnięcie suwaka do ~130%, sprawdzenie powiększenia dokumentu, powrót.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8768/ DZ_PROFIL=pro|se2 node dostepnosc.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'p'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8768/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); localStorage.removeItem('dz_dostepnosc'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  await p.getByText('Więcej', { exact: true }).last().click(); await p.waitForTimeout(1200);
  const nag = p.getByText(/^Dostępność$/i).last(); await nag.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(800);
  const zoom = () => p.evaluate(() => (document.getElementById('root') ?? document.body).style.zoom || '1');
  console.log('domyślnie:', await p.getByText(/^Rozmiar tekstu:/).first().innerText(), '· zoom', await zoom());
  await p.screenshot({ path: path.join(kat, `${prz}-panel.png`) });
  const tor = p.getByLabel('Rozmiar tekstu', { exact: true }); const bb = await tor.boundingBox();
  // 130% = (1,3 − 0,85) / (1,6 − 0,85) = 0,6 toru
  await p.touchscreen.tap(bb.x + bb.width * 0.6, bb.y + bb.height / 2); await p.waitForTimeout(1200);
  console.log('po dotknięciu suwaka:', await p.getByText(/^Rozmiar tekstu:/).first().innerText(), '· zoom', await zoom());
  await p.getByText(/^Dostępność$/i).last().evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(kat, `${prz}-panel-130.png`) });
  await p.getByLabel('Większy tekst').click(); await p.waitForTimeout(800); console.log('A+:', await p.getByText(/^Rozmiar tekstu:/).first().innerText());
  await p.getByText(/^Systemowy/).first().click(); await p.waitForTimeout(800); console.log('Systemowy:', await p.getByText(/^Rozmiar tekstu:/).first().innerText(), '· zoom', await zoom());
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
