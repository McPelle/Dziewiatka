// 2.1.22 (sesja 2): rezerwy II/III mają kibiców pierwszej drużyny — zrzuty nagłówka (herb) i sekcji „📣 Kibice” w profilu ŁKS II Łódź i Jagiellonii II Białystok
// (kariera menedżera w klubie IV ligi łódzkiej — świat regionu łódzkiego; wyszukiwarka → klub → przewinięcie do sekcji „Kibice”).
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8765/ DZ_PROFIL=pro|se2 node rezerwyKibice.js <katalog> <przedrostek>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'zrzut'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8765/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  await p.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 });
  await T.klik('Nowa kariera'); await p.waitForTimeout(1200); await T.klik(/^Betclic 3\. Liga$/); await p.waitForTimeout(1500); // III liga gr. I (Łódź): ŁKS II i Widzew II w tej samej lidze
  await p.getByText(/gr(\.|upa) I$/).first().click(); await p.waitForTimeout(1500); await p.getByText('Wybierz ›').first().waitFor({ timeout: 60000 });
  await p.getByText('Wybierz ›').nth(2).click(); // klub bez rezerw w tle (trzeci na liście)
  await p.getByText('Tabela', { exact: true }).last().waitFor({ timeout: 120000 }); await p.waitForTimeout(1500); await W.nakladki(T);
  const kibice = async (nazwa, plik) => {
    await p.getByText('Tabela', { exact: true }).last().click(); await p.waitForTimeout(1200);
    const w = p.getByLabel(new RegExp('^\\d+\\. ' + nazwa + ', .*pkt$')); await w.first().scrollIntoViewIfNeeded(); await w.first().click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(kat, `${prz}-${plik}-naglowek.png`) });
    const sek = p.getByText('📣 Kibice', { exact: true }).last(); await sek.waitFor({ state: 'attached', timeout: 30000 }).catch(async (e) => { await p.screenshot({ path: path.join(kat, prz + '-blad.png') }); console.log((await p.evaluate(() => document.body.innerText)).slice(0, 800)); throw e; }); await sek.scrollIntoViewIfNeeded(); await p.mouse.wheel(0, -60); await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(kat, `${prz}-${plik}.png`) });
    const tekst = await p.evaluate(() => { const h = [...document.querySelectorAll('div')].find((d) => d.textContent?.startsWith('📣 Kibice') && d.textContent.length < 3000); return h?.textContent?.slice(0, 600) ?? ''; });
    console.log(nazwa, '→', tekst.replace(/\s+/g, ' ').slice(0, 700));
    await p.keyboard.press('Escape'); await p.waitForTimeout(600); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  };
  await kibice('ŁKS II Łódź', 'lks2'); await kibice('Jagiellonia II Białystok', 'jaga2');
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
