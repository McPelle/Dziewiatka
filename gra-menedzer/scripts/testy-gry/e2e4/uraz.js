// G2-D (sesja 2): przebieg urazu w szatni — kariera menedżera: mecze aż do urazu kogoś z kadry (🚑 w Składzie), potem
// Więcej → Mój klub → profil tego zawodnika → sekcja „Uraz — przebieg i powrót” (zrzut).
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8769/ DZ_PROFIL=pro|se2 DZ_MECZE=8 node uraz.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'p'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8769/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro; const ILE = Number(process.env.DZ_MECZE || 8);
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  const kontuzjowany = async () => { await p.getByText('Skład', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(1200);
    return p.evaluate(() => { const el = [...document.querySelectorAll('div')].find((d) => /^🚑 /.test(d.textContent || '') && (d.textContent || '').length < 120); if (!el) return null; let r = el; for (let i = 0; i < 4 && r.parentElement; i++) r = r.parentElement; const tx = r.textContent || ''; const k = tx.indexOf('🚑'); return tx.slice(Math.max(0, k - 220), k + 40); }); };
  let mecze = 0, wiersz = null;
  for (let i = 0; i < 600 && mecze < ILE && !wiersz; i++) {
    await W.nakladki(T); await p.getByText('Klub', { exact: true }).last().click().catch(() => {});
    const bt = p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|Następny dzień ›|Zagraj mecz ›|🏆 Rozegraj mecz pucharowy ›)/).first();
    if (!(await bt.isVisible().catch(() => false))) { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(600); continue; }
    const tx = await bt.innerText(); await bt.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(/Rozegraj|Zagraj/.test(tx) ? 2500 : 500);
    const wr = p.getByText(/^(Wróć|Zakończ|Zamknij relację)$/).first(); if (await wr.isVisible().catch(() => false)) await wr.click().catch(() => {});
    if (/Rozegraj|Zagraj/.test(tx)) { mecze++; wiersz = await kontuzjowany(); }
  }
  console.log('meczów:', mecze, '· wiersz z urazem:', wiersz);
  if (!wiersz) { console.log('BRAK URAZU w kadrze po', mecze, 'meczach'); await b.close(); return; }
  await p.getByText('Więcej', { exact: true }).last().click(); await p.waitForTimeout(900); await p.getByText('Mój klub', { exact: true }).first().click(); await p.waitForTimeout(2500);
  const etyk = await p.getByLabel(/^Zawodnik /).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  // kandydaci: wszyscy z kadry wymienieni w wierszu (kolejność od najbliższego przed 🚑); pierwszy z sekcją urazu wygrywa
  const przed = wiersz.slice(0, wiersz.indexOf('🚑') >= 0 ? wiersz.indexOf('🚑') : wiersz.length);
  const kand = etyk.map((l) => ({ l, i: wiersz.indexOf(l.replace(/^Zawodnik /, '')), j: przed.lastIndexOf(l.replace(/^Zawodnik /, '')) })).filter((x) => x.i >= 0).sort((a, b) => b.j - a.j).map((x) => x.l);
  let sek = null;
  for (const kto of kand) {
    await p.getByLabel(kto, { exact: true }).first().evaluate((e) => e.click()); await p.waitForTimeout(2000);
    const l = p.getByText(/^Uraz — przebieg i powrót$/i).last();
    if (await l.isVisible({ timeout: 2500 }).catch(() => false)) { console.log('profil:', kto); sek = l; break; }
    await p.getByText('Więcej', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(800); await p.getByText('Mój klub', { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(2000);
  }
  if (!sek) { console.log('BRAK sekcji urazu u kandydatów', kand); await b.close(); return; }
  await sek.evaluate((e) => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(kat, `${prz}-uraz.png`) });
  const opis = await p.getByLabel(/^Etap: /).first().getAttribute('aria-label').catch(() => null); console.log('wykres:', opis);
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
