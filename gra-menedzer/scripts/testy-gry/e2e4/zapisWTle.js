// Autozapis w tle bez zacięć: ile autozapis (ui/zapis.ts zapisz) blokuje główny wątek. Profil Android (360×740, telefon,
// dotyk, CPU ×4 przez CDP). Zapis gry (plik JSON stanu, np. z kariery po sezonie) wstrzyknięty do IndexedDB jak stary zapis,
// „Kontynuuj karierę”, potem N zapisów przez window.__dzPrzedPrzeladowaniem (ta sama funkcja zapisz co autozapis po 1,5 s).
// Mierzy: najdłuższą klatkę (przerwa między requestAnimationFrame) od startu zapisu do ostatniego zapisu w IndexedDB, czas
// całego zapisu, fazy w wątku (JSON.stringify > 1 MB, postMessage do workera, IDBObjectStore.put, meta w localStorage).
// Pierwsze 3 zapisy (rozgrzewka) poza podsumowaniem; osobno zwykłe i co 10. (kopia + pierścień autozapisów).
// node zapisWTle.js <adres strony> <zapis.json> <etykieta> [N=11]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [URL, plik, etykieta] = process.argv.slice(2); const N = Number(process.argv[5] || 11);
  const tekst = fs.readFileSync(plik, 'utf8');
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block',
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 6a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('dz_3d', '0'); } catch {}
    globalThis.__dzCzasyZapisu = []; // ui/zapis.ts: ścieżka zapisu (kawałki+worker / całość)
    const L = (window.__L = []); const now = () => performance.now();
    const oS = JSON.stringify; JSON.stringify = function (...a) { const t = now(); const r = oS.apply(this, a); const d = now() - t; if (r && r.length > 1e6) L.push({ f: 'stringify', t, d, n: r.length }); return r; };
    const oP = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { const t = now(); const r = oP.call(this, v, k); L.push({ f: 'put', k: String(k), t, d: now() - t, gz: !!(v && v.f), n: typeof v === 'string' ? v.length : v && v.b ? v.b.byteLength : 0 }); return r; };
    const oM = Worker.prototype.postMessage; Worker.prototype.postMessage = function (...a) { const t = now(); const r = oM.apply(this, a); const m = a[0]; L.push({ f: 'post', t, d: now() - t, n: m && m.t ? m.t.length : m && m.b ? m.b.byteLength : 0 }); return r; };
    const oL = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const t = now(); const r = oL.call(this, k, v); if (String(k).startsWith('dz_meta')) L.push({ f: 'ls', t, d: now() - t }); return r; };
    window.__klatki = []; let ost = 0; const tik = (x) => { if (ost) window.__klatki.push([ost, x - ost]); ost = x; requestAnimationFrame(tik); }; requestAnimationFrame(tik);
    window.__dl = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dl.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch {}
  });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const cdp = await ctx.newCDPSession(p);
  await p.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await p.getByText('Nowa kariera').first().waitFor({ timeout: 120000 });
  // wstrzyknięcie zapisu (stary format: zwykły napis, bez znacznika — wczytaj() go przyjmuje)
  await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open('dziewiatka', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put(t, 'menedzer-zapis-1'); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = zle; }; r.onerror = zle; }), tekst);
  await p.evaluate(() => { localStorage.setItem('dz_meta', JSON.stringify({ nazwa: 'Test', liga: 'x', sezon: 1 })); localStorage.removeItem('dz_wznow'); });
  await p.reload({ waitUntil: 'load' });
  const kont = p.getByText(/Kontynuuj karierę/i).first(); await kont.waitFor({ timeout: 120000 }); await kont.click();
  await p.getByText(/^Skład$/).first().waitFor({ timeout: 180000 }).catch(() => {});
  await p.waitForTimeout(8000);
  for (let i = 0; i < 6; i++) { const s = p.getByText(/^(Pomiń samouczek|Zamknij|Rozumiem|OK|Jasne)$/).last(); if (await s.isVisible().catch(() => false)) { await s.click().catch(() => {}); await p.waitForTimeout(500); } }
  await p.waitForTimeout(6000); // autozapis po wczytaniu (nr 0, z kopią)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.waitForTimeout(3000);
  const wyniki = [];
  for (let i = 0; i < N; i++) {
    const t0 = await p.evaluate(() => { window.__L.length = 0; const t = performance.now(); window.__dzPrzedPrzeladowaniem(); return t; });
    // koniec zapisu: 2 s bez nowych zapisów do IndexedDB
    let ost = 0; for (;;) { await p.waitForTimeout(500); const x = await p.evaluate(() => (window.__L.filter((e) => e.f === 'put').pop() || {}).t || 0); if (x && x === ost && (await p.evaluate(() => performance.now())) - x > 2000) break; ost = x; }
    const r = await p.evaluate((t0) => {
      const L = window.__L; const puty = L.filter((e) => e.f === 'put'); const koniec = puty[puty.length - 1].t + puty[puty.length - 1].d;
      const kl = window.__klatki.filter(([t, d]) => t + d >= t0 && t <= koniec + 50).map((x) => x[1]);
      const dl = window.__dl.filter(([t, d]) => t + d >= t0 && t <= koniec);
      const suma = (f) => Math.round(L.filter((e) => e.f === f).reduce((a, e) => a + e.d, 0));
      return { kopia: puty.some((e) => /kopia/.test(e.k)), czas: Math.round(koniec - t0), klatka: Math.round(Math.max(0, ...kl)), longtask: Math.round(dl.reduce((a, x) => a + x[1], 0)), lt_max: Math.round(Math.max(0, ...dl.map((x) => x[1]))),
        stringify: suma('stringify'), n_stringify: L.filter((e) => e.f === 'stringify').length, post: suma('post'), n_post: L.filter((e) => e.f === 'post' && e.n > 1e5).length, put: suma('put'), ls: suma('ls'), MB: L.find((e) => e.f === 'stringify') ? (L.find((e) => e.f === 'stringify').n / 1048576).toFixed(2) : '— (po kawałku)', klucze: puty.map((e) => e.k + (e.gz ? '(gz)' : '')).join(','), sciezka: ((globalThis.__dzCzasyZapisu || []).slice(-1)[0] || {}).sciezka || '—' };
    }, t0);
    wyniki.push(r); console.log(etykieta, i, JSON.stringify(r));
    await p.waitForTimeout(1000);
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  for (const k of [false, true]) { const w = wyniki.slice(3).filter((x) => x.kopia === k); if (!w.length) continue;
    console.log(`PODSUMOWANIE ${etykieta} ${k ? 'z kopią (co 10.)' : 'zwykły'} n=${w.length}: najdłuższa klatka ${med(w.map((x) => x.klatka))} ms, longtask suma ${med(w.map((x) => x.longtask))} ms (max ${med(w.map((x) => x.lt_max))}), czas zapisu ${med(w.map((x) => x.czas))} ms | stringify ${med(w.map((x) => x.stringify))} ms ×${w[0].n_stringify}, postMessage ${med(w.map((x) => x.post))} ms ×${w[0].n_post}, put ${med(w.map((x) => x.put))} ms, meta ${med(w.map((x) => x.ls))} ms, stan ${w[0].MB} MB`); }
  // zapis w przeglądarce: gz1 w IndexedDB, rozpakowany tekst = poprawny JSON stanu, znacznik (długość + FNV-1a) zgodny
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const spr = await p.evaluate(() => new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const st = r.result.transaction('kv').objectStore('kv'); const g = st.get('menedzer-zapis-1'), z = st.get('menedzer-zapis-1-znacznik');
    st.transaction.oncomplete = async () => { const v = g.result; const t = await new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); const zn = JSON.parse(z.result);
      let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } let json = false; try { const s = JSON.parse(t); json = !!s.kluby && !!s.ligi; } catch {}
      ok({ f: v.f, n: v.n === t.length, dl: zn.dl === t.length, suma: zn.suma === (h >>> 0).toString(36), json }); }; }; }));
  console.log('zapis w IndexedDB:', JSON.stringify(spr));
  await p.reload({ waitUntil: 'load' });
  const k2 = p.getByText(/Kontynuuj karierę/i).first();
  if (await k2.isVisible({ timeout: 20000 }).catch(() => false)) await k2.click({ timeout: 60000 }).catch(() => {}); // inaczej gra wraca sama (wznowienie)
  const wczytana = await p.getByText(/^Skład$/).first().waitFor({ timeout: 180000 }).then(() => true).catch(() => false);
  console.log('po przeładowaniu kariera wczytana:', wczytana ? '✓' : '✗');
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
  if (!(spr.f === 'gz1' && spr.n && spr.dl && spr.suma && spr.json && wczytana)) process.exit(1);
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
