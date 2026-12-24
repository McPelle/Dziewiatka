// G2-F (sesja 2): zapis gry gzipem na prawdziwej grze — nowa kariera menedżera, kilka dni (autozapis), w IndexedDB format
// gz1, przeładowanie strony, „Kontynuuj karierę” → ta sama gra (klub, dzień). NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=pro|se2 node zapisGzip.js
const { chromium } = require('playwright'); const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8775/'; const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro;
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  for (let i = 0; i < 6; i++) { await W.nakladki(T); const bt = p.getByText(/^(Dalej ›|Następny dzień ›)/).first(); if (await bt.isVisible().catch(() => false)) await bt.click().catch(() => {}); await p.waitForTimeout(900); }
  await p.waitForTimeout(4000); // autozapis
  const idb = () => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const st = r.result.transaction('kv').objectStore('kv'); const q = st.getAllKeys(); q.onsuccess = async () => { const out = {}; for (const k of q.result) { const v = await new Promise((o) => { const g = st.transaction.db.transaction('kv').objectStore('kv').get(k); g.onsuccess = () => o(g.result); }); out[k] = typeof v === 'string' ? `napis ${(v.length / 1048576).toFixed(2)} MB` : v && v.f ? `${v.f} ${(v.b.byteLength / 1048576).toFixed(2)} MB (z ${(v.n / 1048576).toFixed(2)} MB)` : typeof v; } ok(out); }; }; r.onerror = () => ok(null); }));
  const przed = await idb(); console.log('IndexedDB:', JSON.stringify(przed, null, 1));
  const naglowek = async () => { const t = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' '); return [t.match(/kolejka \d+\/\d+ · sezon \d+\/\d+/)?.[0], t.match(/[\d ]+ zł BUDŻET/)?.[0]].join(' | '); };
  const n0 = await naglowek(); console.log('przed przeładowaniem:', n0);
  await p.reload(); await p.waitForTimeout(3000);
  console.log('po przeładowaniu:', (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 300));
  const kont = p.getByText(/Kontynuuj karierę/i).first();
  if (await kont.isVisible({ timeout: 15000 }).catch(() => false)) await kont.click(); // menu; inaczej gra wróciła sama
  await p.waitForTimeout(4000); await W.nakladki(T);
  const n1 = await naglowek(); console.log('po wczytaniu:', n1, n0 && n0 === n1 ? '✓ ta sama gra' : '✗');
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
  if (!(n0 && n0 === n1) || !Object.values(przed || {}).some((x) => /^gz1/.test(x))) process.exit(1);
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
