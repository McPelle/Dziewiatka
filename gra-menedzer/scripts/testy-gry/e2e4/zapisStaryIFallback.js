// G2-F (sesja 2), warunek sesji głównej: na nowym buildzie (1) zapis z 2.1.18 (stary format: zwykły napis) wczytuje się i gra
// dalej, a następny zapis przechodzi na gz1; (2) przeglądarka bez CompressionStream (starsze Safari) — zapis napisem, wczytanie OK.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|pro DZ_TRYB=stary|bezgzip node zapisStaryIFallback.js [zapis-2.1.18.json.gz]
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8775/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2'] || PROFILE.se2; const TRYB = process.env.DZ_TRYB || 'stary';
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  if (TRYB === 'bezgzip') await ctx.addInitScript(() => { delete window.CompressionStream; delete window.DecompressionStream; });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  const idb = () => p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onerror = () => ok(null); r.onsuccess = () => { const tx = r.result.transaction('kv'); const st = tx.objectStore('kv'); const q = st.getAll(), kq = st.getAllKeys();
    tx.oncomplete = () => { const out = {}; kq.result.forEach((k, i) => { const v = q.result[i]; out[k] = typeof v === 'string' ? (v.length > 5000 ? 'napis' : 'napis-maly') : v && v.f ? v.f : typeof v; }); ok(out); }; tx.onerror = () => ok(null); }; }));
  const naglowek = async () => { const t = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' '); return [t.match(/kolejka \d+\/\d+ · sezon \d+\/\d+/)?.[0], t.match(/(\d[\d ]*) zł BUDŻET/)?.[1]?.trim()].join(' | '); };
  const kont = async () => { const k = p.getByText(/Kontynuuj karierę/i).first(); if (await k.isVisible({ timeout: 15000 }).catch(() => false)) await k.click(); await p.waitForTimeout(4000); await W.nakladki(T); };
  const dzien = async (n) => { for (let i = 0; i < n; i++) { await W.nakladki(T); const bt = p.getByText(/^(Dalej ›|Następny dzień ›)/).first(); if (await bt.isVisible().catch(() => false)) await bt.click().catch(() => {}); await p.waitForTimeout(900); } await p.waitForTimeout(4000); };
  const etap = (x) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${x}`);
  let ok = false;
  if (TRYB === 'stary') {
    const tekst = zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8'); const s = JSON.parse(tekst), k = s.kluby[s.mojKlub];
    etap('start kariery'); await ms(T, () => {}); etap('kariera gotowa'); await p.waitForTimeout(1500); // baza i menu istnieją; podmieniamy zapis na stary napis z 2.1.18
    await p.evaluate(({ tekst, meta }) => new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put(tekst, 'menedzer-zapis-1'); tx.oncomplete = () => { localStorage.setItem('dz_meta', JSON.stringify(meta)); ok(); }; }; }), { tekst, meta: { nazwa: k.nazwa, herb: k.herb } });
    console.log('IndexedDB przed:', JSON.stringify(await idb()), '· w zapisie 2.1.18:', k.nazwa, `kolejka ${s.kolejka}, sezon ${s.sezon}`);
    etap('przeładowanie'); await p.reload(); await p.waitForTimeout(3000); etap('kontynuuj'); await kont(); etap('po wczytaniu');
    const n1 = await naglowek(), txt = await p.evaluate(() => document.body.innerText);
    const tenKlub = txt.toUpperCase().includes(k.nazwa.toUpperCase());
    console.log('po wczytaniu:', n1, tenKlub ? `✓ klub ${k.nazwa}` : '✗ inny klub');
    await dzien(3); const po = await idb(); console.log('po 3 dniach gry IndexedDB:', JSON.stringify(po));
    ok = tenKlub && /^kolejka/.test(n1) && po['menedzer-zapis-1'] === 'gz1';
  } else {
    console.log('CompressionStream w przeglądarce:', await p.evaluate(() => typeof window.CompressionStream));
    etap('start kariery'); await ms(T, () => {}); etap('kariera gotowa'); await p.waitForTimeout(1500); await W.nakladki(T); await dzien(4); etap('4 dni');
    const przed = await idb(); console.log('IndexedDB:', JSON.stringify(przed)); const n0 = await naglowek();
    await p.reload(); await p.waitForTimeout(3000); await kont(); const n1 = await naglowek();
    console.log('przed:', n0, '· po wczytaniu:', n1, n0 === n1 ? '✓ ta sama gra' : '✗');
    ok = n0 === n1 && przed['menedzer-zapis-1'] === 'napis' && !Object.values(przed).includes('gz1');
  }
  console.log('błędy strony:', bledy.length ? bledy : 'brak', '· WYNIK:', ok && !bledy.length ? '✓' : '✗'); await b.close(); if (!ok || bledy.length) process.exit(1);
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
