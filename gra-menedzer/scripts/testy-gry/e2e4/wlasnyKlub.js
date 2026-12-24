// Ścieżka „Załóż własny klub” (kreator 6 kroków: liga → formalności → klub → herb → wygląd) — wielokrotnego użytku.
// Opcje: DZ_WOJ (województwo, domyślnie Podlaskie), DZ_FORMA (np. „Spółka z o.o.”; domyślnie stowarzyszenie),
// DZ_OBIEKT=budowa|gminny|wynajem (domyślnie budowa). Po założeniu: Więcej → Finanse → sekcja „Podatek od nieruchomości”
// (punkt 108) — zrzut. Zwraca stan przez zrzuty i log.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ DZ_PROFIL=pro|se2 node wlasnyKlub.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const { PROFILE } = require('./lib');
const OBIEKT = { budowa: /Budowa nowego boiska/, gminny: /Gminny obiekt w użyczeniu/, wynajem: /Wynajem od innego klubu/ };
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'zrzut'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8766/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const dalej = async () => { const d = p.getByText(/^Dalej ›$/).last(); await d.click({ timeout: 15000 }); await p.waitForTimeout(1800); };
  await p.goto(URL, { waitUntil: 'load', timeout: 120000 }); await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 });
  await T.klik('Nowa kariera'); await p.waitForTimeout(1500); await T.klik(/^Załóż własny klub/); await p.waitForTimeout(2000);
  await p.getByText(process.env.DZ_WOJ || 'Podlaskie', { exact: true }).first().click(); await p.waitForTimeout(1800);
  await p.getByText(/›$/).first().click(); await p.waitForTimeout(2500); // pierwsza grupa najniższej klasy
  await p.getByText('Wybierz', { exact: true }).nth(1).click(); await p.waitForTimeout(1500); // archetyp: klub miejski
  await dalej(); // 2. liga (zgłoszenie)
  if (process.env.DZ_FORMA) { await p.getByText(process.env.DZ_FORMA, { exact: true }).first().click(); await p.waitForTimeout(600); }
  await p.getByText(OBIEKT[process.env.DZ_OBIEKT || 'budowa']).first().click(); await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(kat, `${prz}-formalnosci.png`) });
  await dalej(); // 3. formalności
  await T.klik(/Podpowiedz nazwę/); const inp = p.locator('input'); await inp.nth(1).fill('LZA'); await inp.nth(2).fill('Zalesie'); await p.waitForTimeout(500);
  await dalej(); // 4. klub
  await dalej(); // 5. herb
  const pods = (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | '); console.log('podsumowanie:', pods.slice(pods.lastIndexOf('PODSUMOWANIE'), pods.lastIndexOf('PODSUMOWANIE') + 260));
  await T.klik(/Zakładamy klub!/); await p.getByText('Tabela', { exact: true }).last().waitFor({ timeout: 120000 }); await p.waitForTimeout(1500); await W.nakladki(T);
  await p.getByText('Więcej', { exact: true }).last().click(); await p.waitForTimeout(1000); await p.getByText('Finanse', { exact: true }).first().click(); await p.waitForTimeout(2500);
  const sek = p.getByText(/Podatek od nieruchomości/).last();
  if (await sek.waitFor({ state: 'attached', timeout: 15000 }).then(() => true, () => false)) { await sek.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(800); console.log('sekcja podatku: jest'); }
  else console.log('sekcja podatku: brak');
  await p.screenshot({ path: path.join(kat, `${prz}-finanse.png`) });
  const tx = (await p.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | '); const i = tx.toUpperCase().lastIndexOf('PODATEK OD NIERUCHOMOŚCI'); if (i >= 0) console.log(tx.slice(i, i + 420));
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
