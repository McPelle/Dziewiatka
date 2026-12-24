// Sesja 2 (po G2-G): czas wczytania zapisu i pierwszego ekranu na słabym telefonie. Zapis (sezon 1 albo 10) wstawiony do IndexedDB
// w formacie gry (gz1 przez CompressionStream), jakość grafiki najniższa, CPU spowolnione jak w profilu (se2 ×4, android ×6).
// Mierzy: (a) od nawigacji do gotowego menu („Kontynuuj karierę”), (b) od kliknięcia do pierwszego ekranu kariery (nagłówek).
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|android node czasWczytania.js <zapis.json.gz> [prób=3]
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2']; const N = Number(process.argv[3] || 3);
  let tekst = zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8'); const s = JSON.parse(tekst), k = s.kluby[s.mojKlub];
  if (process.env.DZ_PO_MIGRACJI) { s.migracjaMarek = 1; tekst = JSON.stringify(s); } // kolejne wczytania (migracje jednorazowe już wykonane)
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] }); const wyn = { menu: [], ekran: [] }; const bledy = [];
  for (let i = 0; i < N; i++) {
    const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); localStorage.setItem('dz_jakosc3d_ustalona', '0'); } catch {} globalThis.__dzCzasyWczytania = {}; globalThis.__dzDlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__dzDlugie.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {} globalThis.__dzCzasyMigracji = {}; });
    const p = await ctx.newPage(); p.on('pageerror', (e) => bledy.push(e.message.slice(0, 160)));
    await p.goto(URL); await p.waitForTimeout(4000); // baza gry istnieje
    await p.evaluate(async ({ tekst, meta }) => {
      const b = await new Response(new Blob([tekst]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      await new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put({ f: 'gz1', b, n: tekst.length }, 'menedzer-zapis-1'); tx.oncomplete = ok; }; });
      localStorage.setItem('dz_meta', JSON.stringify(meta));
    }, { tekst, meta: { nazwa: k.nazwa, herb: k.herb } });
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu });
    const t0 = Date.now(); await p.reload({ waitUntil: 'commit' });
    const kont = p.getByText(/Kontynuuj karierę/i).first(), nagl = p.getByText(/kolejka \d+\/\d+ · sezon/).first();
    const ktore = await Promise.race([kont.waitFor({ timeout: 120000 }).then(() => 'menu'), nagl.waitFor({ timeout: 120000 }).then(() => 'gra')]);
    const t1 = Date.now(); wyn.menu.push(t1 - t0);
    if (ktore === 'menu' && process.env.DZ_CZEKAJ_MS) { await p.waitForTimeout(Number(process.env.DZ_CZEKAJ_MS)); } // gracz nie klika od razu: silnik wczytuje się w tle po pokazaniu menu
    const tKlik = await p.evaluate(() => performance.now()).catch(() => 0);
    if (process.env.DZ_PROFIL_CPU) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
    const t1k = Date.now(); if (ktore === 'menu') { await kont.click(); await nagl.waitFor({ timeout: 120000 }); wyn.ekran.push(Date.now() - t1k); } else wyn.ekran.push(0);
    const fz = await p.evaluate(() => ({ f: globalThis.__dzCzasyWczytania, m: Object.entries(globalThis.__dzCzasyMigracji || {}).sort((a, b) => b[1] - a[1]).slice(0, 6) }));
    if (process.env.DZ_PROFIL_CPU) { const { profile } = await cdp.send('Profiler.stop'); const byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; const self = new Map(); const pliki = new Map();
      profile.samples.forEach((id, i) => { const n = byId.get(id); const f = n.callFrame; const k = `${f.functionName || "(anon)"} ${(f.url || "").split("/").pop().slice(0, 18)}:${f.lineNumber}:${f.columnNumber}`; const d = (dt[i] || 0) / 1000; self.set(k, (self.get(k) || 0) + d); const u = (f.url || f.functionName || '?').split('/').pop().slice(0, 40); pliki.set(u, (pliki.get(u) || 0) + d); });
      console.log('PLIKI ' + [...pliki].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${Math.round(v)}`).join(' | '));
      console.log('FUNKCJE ' + [...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k} ${Math.round(v)}`).join(' | ')); }
    if (process.env.DZ_DLUGIE) { const d = await p.evaluate(() => globalThis.__dzDlugie); console.log(`DLUGIE klik@${Math.round(tKlik)}: ` + d.filter(([, ms]) => ms >= 100).map(([t, ms]) => `${t}+${ms}`).join(' ')); }
    (wyn.fazy ??= []).push(`fazy ${JSON.stringify(fz.f)} · migracje ${fz.m.map(([k, v]) => `${k} ${v}`).join(', ')}`);
    await ctx.close();
  }
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log(`${process.argv[2].split('/').pop()} · ${(tekst.length / 1048576).toFixed(2)} MB · profil ${process.env.DZ_PROFIL || 'se2'} (CPU ×${PR.cpu}), jakość 0: menu ${med(wyn.menu)} ms, wczytanie do pierwszego ekranu ${med(wyn.ekran)} ms, razem ${med(wyn.menu) + med(wyn.ekran)} ms (próby: ${wyn.menu.map((x, i) => x + '+' + wyn.ekran[i]).join(', ')})`);
  for (const f of wyn.fazy ?? []) console.log('  ' + f);
  console.log('błędy strony:', bledy.length ? [...new Set(bledy)] : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
