// 2.1.22 (sesja 2): historia kariery — tylko herb przy klubie, „cz.k.” bramkarza, wykres „Rozwój umiejętności” z jednym pomiarem.
// Kariera menedżera (Ekstraklasa) → Tabela → klub → bramkarz i zawodnik z pola → zrzuty wykresu i historii kariery.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8765/ DZ_PROFIL=pro|se2 node historiaHerby.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'zrzut'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8765/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  await p.getByText('Tabela', { exact: true }).last().click(); await p.waitForTimeout(1200);
  await p.getByLabel(/^\d+\. .+, \d+ pkt$/).nth(2).click(); await p.waitForTimeout(2500);
  const profil = async (bramkarz, plik) => {
    const z = p.getByLabel(/^Zawodnik /); const n = await z.count();
    for (let i = bramkarz ? 0 : 8; i < n; i++) {
      await z.nth(i).scrollIntoViewIfNeeded(); await z.nth(i).click(); await p.waitForTimeout(2200);
      const tx0 = await p.evaluate(() => document.body.innerText); const tx = tx0.slice(tx0.toUpperCase().lastIndexOf('PROFIL ·'));
      const hist = tx.slice(tx.toUpperCase().lastIndexOf('HISTORIA KARIERY'));
      const br = /czyste konta/i.test(tx), maHist = /cz\.k\.|gol\./.test(hist) && /\d{4}/.test(hist);
      if (br === bramkarz && maHist) break;
      await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    }
    const wyk = p.getByText('Rozwój umiejętności', { exact: true }).last(); await wyk.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(kat, `${prz}-${plik}-wykres.png`) });
    const h = p.getByText('Historia kariery', { exact: true }).last(); await h.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(kat, `${prz}-${plik}-historia.png`) });
    const t = await p.evaluate(() => { const x = document.body.innerText; const i = x.toUpperCase().lastIndexOf('HISTORIA KARIERY'); return x.slice(i, i + 500); });
    console.log(plik, '→', t.replace(/\s+/g, ' ').slice(0, 300));
    await p.keyboard.press('Escape'); await p.waitForTimeout(800);
  };
  await profil(true, 'bramkarz'); await profil(false, 'pole');
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
