// Test regresji magazynu (2.1.22): kariera w toku → przeglądarka czyści CAŁĄ pamięć plików (Cache Storage) → gra wraca,
// wykrywa wyczyszczenie (ciche ponowne pobranie), zapis kariery nienaruszony. Service worker WŁĄCZONY (jak u gracza).
// NODE_PATH=$(npm root -g) node magazyn.js <katalog_zrzutow>   (strona na http://localhost:8765)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start');
(async () => {
  const kat = process.argv[2]; fs.mkdirSync(kat, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true, locale: 'pl-PL' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledyJs = []; const bledy = [];
  p.on('pageerror', (e) => bledyJs.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async (n) => p.screenshot({ path: path.join(kat, `${n.replace(/\W+/g, '_')}.png`) }), klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 15000 }); await l.click(); await p.waitForTimeout(500); } };
  await ms(T, () => {}); await W.nakladki(T);
  for (let i = 0; i < 6; i++) { await W.nakladki(T); await p.getByText(/^Dalej ›/).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600); }
  const przed = (await p.locator('body').innerText()).match(/kolejka \d+\/\d+ · sezon [\d/]+/)?.[0];
  await p.waitForTimeout(4000); // service worker + autozapis
  const swPrzed = await p.evaluate(async () => ({ sw: !!navigator.serviceWorker?.controller, cache: await caches.keys() }));
  console.log('przed:', przed, JSON.stringify(swPrzed));
  // „przeglądarka wyczyściła pamięć plików”
  await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
  await p.reload({ waitUntil: 'load' }); await p.getByText(/^(Kontynuuj karierę|Nowa kariera|Skład)$/).first().waitFor({ timeout: 120000 }); await p.waitForTimeout(1500);
  const wKarierze = await p.getByText(/^Skład$/).first().isVisible().catch(() => false); console.log('po przeładowaniu:', wKarierze ? 'gra sama wróciła do kariery' : 'menu');
  const mag = await p.evaluate(() => (window.__dzMagazyn ? { wyczyszczony: window.__dzMagazyn.wyczyszczony } : null));
  if (!mag || !mag.wyczyszczony) bledy.push(`wyczyszczenie pamięci niewykryte: ${JSON.stringify(mag)}`);
  await T.zrzut('po wyczyszczeniu menu');
  if (!wKarierze) await p.getByText('Kontynuuj karierę').first().click({ timeout: 15000 }).catch((e) => bledy.push('brak „Kontynuuj karierę” po wyczyszczeniu: ' + e.message.split('\n')[0]));
  await p.getByText(/^Skład$/).first().waitFor({ timeout: 90000 }).catch(() => bledy.push('kariera się nie wczytała'));
  await W.nakladki(T);
  const po = (await p.locator('body').innerText()).match(/kolejka \d+\/\d+ · sezon [\d/]+/)?.[0];
  if (po !== przed) bledy.push(`stan kariery inny po wyczyszczeniu: „${przed}” → „${po}”`);
  await p.getByText(/^Dalej ›/).first().click({ timeout: 8000 }).catch(() => bledy.push('nie da się grać dalej'));
  await p.waitForTimeout(3000);
  const cachePo = await p.evaluate(async () => caches.keys());
  console.log('po:', po, 'pamięć odbudowana:', JSON.stringify(cachePo));
  await T.zrzut('po wyczyszczeniu kariera');
  console.log(`WYNIK: ${bledy.length ? 'BŁĘDY' : 'OK'}\n  ${bledy.join('\n  ')}`); console.log('BŁĘDY JS:', bledyJs.slice(0, 8));
  await b.close(); process.exit(bledy.length ? 1 : 0);
})();
