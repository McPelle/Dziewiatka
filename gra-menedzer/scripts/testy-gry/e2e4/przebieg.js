// 2.1.22 (sesja 2, punkt 194): przebieg sezonu — miejsce w tabeli po każdej kolejce w „Kariera trenera”.
// Kariera menedżera (Ekstraklasa), kilka kolejek symulacją, potem Więcej → Kariera trenera → zrzut wykresu.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ DZ_PROFIL=pro|se2 DZ_MECZE=4 node przebieg.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'zrzut'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8766/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro; const ILE = Number(process.env.DZ_MECZE || 4);
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  let mecze = 0, stoj = 0;
  for (let i = 0; i < 400 && mecze < ILE; i++) {
    await W.nakladki(T);
    const bt = p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|Następny dzień ›|Zagraj mecz ›|🏆 Rozegraj mecz pucharowy ›)/).first();
    if (!(await bt.isVisible().catch(() => false))) { if (++stoj > 15) { console.log('stoi:', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 300)); break; } await p.keyboard.press('Escape').catch(() => {}); await p.getByText('Pulpit', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(700); continue; }
    stoj = 0; const tx = await bt.innerText();
    await bt.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(/Rozegraj|Zagraj/.test(tx) ? 2500 : 600);
    if (/Rozegraj mecz ›|Zagraj mecz ›/.test(tx)) mecze++;
    const wr = p.getByText(/^(Wróć|Zakończ|Zamknij relację)$/).first(); if (await wr.isVisible().catch(() => false)) await wr.click().catch(() => {});
  }
  console.log('rozegranych meczów ligowych:', mecze);
  await W.nakladki(T); await p.getByText('Więcej', { exact: true }).last().click(); await p.waitForTimeout(1000);
  await p.getByText('Kariera trenera', { exact: true }).first().click(); await p.waitForTimeout(2500);
  const nag = p.getByText(/^Przebieg sezonu/).last();
  if (await nag.waitFor({ state: 'attached', timeout: 15000 }).then(() => true, () => false)) await nag.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  else { console.log('sekcji „Przebieg sezonu” brak (wersja przed)'); await p.getByText('Zamknij', { exact: true }).last().evaluate((e) => e.scrollIntoView({ block: 'end' })).catch(() => {}); }
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(kat, `${prz}-przebieg.png`) });
  const opis = await p.getByLabel(/^Przebieg sezonu:/).first().getAttribute('aria-label').catch(() => null);
  // G2-E: dotknięcie wykresu — podpowiedź „Kolejka N: X. miejsce” (pierwszy punkt: lewy brzeg rysunku za podpisami osi)
  const wyk = p.getByLabel(/^Przebieg sezonu:/).first(); const bb = await wyk.boundingBox().catch(() => null);
  if (bb) { await p.touchscreen.tap(bb.x + 26 + 6, bb.y + 40); await p.waitForTimeout(700); const pod = await p.getByText(/^Kolejka \d+: \d+\. miejsce$/).first().innerText().catch(() => null); console.log('podpowiedź po dotknięciu:', pod); await p.screenshot({ path: path.join(kat, `${prz}-przebieg-dotyk.png`) }); }
  console.log('wykres:', opis); console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
