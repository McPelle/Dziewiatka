// Sesja 2 (2.1.23): wejście w „Więcej › Mój klub” na słabym telefonie — długie zadania i profil procesora (stadion 3D).
// Zapis wstawiony do IndexedDB jak w czasWczytania.js, grafika 3D WŁĄCZONA (jak u gracza), CPU spowolnione wg profilu.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|android [DZ_PROFIL_CPU=1] node mojKlub3d.js <zapis.json.gz>
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2'];
  const tekst = zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8'); const s = JSON.parse(tekst), k = s.kluby[s.mojKlub];
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { globalThis.__dzDlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__dzDlugie.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 160)));
  await p.goto(URL); await p.waitForTimeout(4000);
  await p.evaluate(async ({ tekst, meta }) => {
    const b = await new Response(new Blob([tekst]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    await new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put({ f: 'gz1', b, n: tekst.length }, 'menedzer-zapis-1'); tx.oncomplete = ok; }; });
    localStorage.setItem('dz_meta', JSON.stringify(meta));
  }, { tekst, meta: { nazwa: k.nazwa, herb: k.herb } });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu });
  await p.reload({ waitUntil: 'commit' });
  const kont = p.getByText(/Kontynuuj karierę/i).first(), nagl = p.getByText(/kolejka \d+\/\d+ · sezon/).first();
  const ktore = await Promise.race([kont.waitFor({ timeout: 120000 }).then(() => 'menu'), nagl.waitFor({ timeout: 120000 }).then(() => 'gra')]);
  if (ktore === 'menu') await kont.click({ timeout: 60000 });
  await p.getByText(/kolejka \d+\/\d+ · sezon/).first().waitFor({ timeout: 120000 }); await p.waitForTimeout(6000);
  // konferencja prasowa zasłania ekran: pierwsza odpowiedź do skutku (najwyżej 12 pytań/kroków)
  for (let i = 0; i < 12; i++) { if (!(await p.getByText(/Twoja odpowiedź/).first().isVisible().catch(() => false))) { const dalej = p.getByText(/^(Zakończ konferencję|Zakończ|Zamknij|Dalej)$/).last(); if (await dalej.isVisible().catch(() => false)) { await dalej.click({ force: true }).catch(() => {}); await p.waitForTimeout(800); continue; } break; }
    const ok = await p.evaluate(() => { const el = [...document.querySelectorAll('div')].find((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && /Twoja odpowiedź/.test(n.textContent))); let x = el?.nextElementSibling; while (x && !(x.textContent || '').trim()) x = x.nextElementSibling; if (!x) return false; x.click(); x.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; });
    await p.waitForTimeout(ok ? 1200 : 400); }
  { const pom = p.getByText(/^Pomiń samouczek$/).first(); for (let i = 0; i < 3; i++) { if (await pom.isVisible().catch(() => false)) { await pom.click({ force: true }).catch(() => {}); await p.waitForTimeout(700); } } }
  await p.getByText(/^Więcej$/).last().click({ force: true, timeout: 60000 }); await p.waitForTimeout(1500);
  if (process.env.DZ_PROFIL_CPU && !process.env.DZ_PRZEWIN) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
  const d0 = await p.evaluate(() => globalThis.__dzDlugie.length); const tKlik = await p.evaluate(() => performance.now());
  await p.getByText(/^Mój klub$/).first().click({ force: true, timeout: 60000 }); await p.waitForTimeout(10000);
  const d = await p.evaluate(() => globalThis.__dzDlugie); const po = d.slice(d0);
  console.log(`MOJ_KLUB klik@${Math.round(tKlik)} długie zadania: ${po.map(([t, ms]) => `${t - Math.round(tKlik)}+${ms}`).join(' ')} · maks. ${Math.max(0, ...po.map((x) => x[1]))} ms · stadion: ${JSON.stringify(await p.evaluate(() => globalThis.__dzStadionInfo ?? null))}`);
  if (process.env.DZ_OBRAZY) { await p.waitForTimeout(15000); // obrazy 3D na ekranie (blob:) — skróty SHA-1 pikseli, porównanie wersji piksel w piksel
    const h = await p.evaluate(async () => { const out = []; const srcs = [...new Set([...document.querySelectorAll('img')].map((i) => i.currentSrc || i.src).filter((s) => s.startsWith('blob:')))];
      for (const s of srcs) { try { const bm = await createImageBitmap(await (await fetch(s)).blob()); const c = new OffscreenCanvas(bm.width, bm.height); const g = c.getContext('2d'); g.drawImage(bm, 0, 0); const px = g.getImageData(0, 0, bm.width, bm.height).data;
        const d = await crypto.subtle.digest('SHA-1', px); out.push(`${bm.width}x${bm.height}:` + [...new Uint8Array(d)].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('')); } catch (e) { out.push('błąd'); } }
      return out.sort(); });
    console.log(`OBRAZY ${h.length}: ${h.join(' ')}`); }
  if (process.env.DZ_PRZEWIN) { // przewinięcie do podglądu stadionu (leży nisko na liście) — budowa sceny przy zbliżeniu do ekranu
    const d1 = await p.evaluate(() => globalThis.__dzDlugie.length); const t2 = await p.evaluate(() => performance.now());
    if (process.env.DZ_PROFIL_CPU) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
    await p.getByText(/Stadion z lotu ptaka/).first().scrollIntoViewIfNeeded({ timeout: 60000 });
    await p.waitForTimeout(8000); const dd = (await p.evaluate(() => globalThis.__dzDlugie)).slice(d1);
    if (process.env.DZ_PROGRAMY) { const pr = await p.evaluate(() => { try { const r = window.__dzScena3D?.renderer; const l = r?.info?.programs ?? []; return l.map((x) => `${x.name}|${(x.cacheKey || '').length}`); } catch (e) { return ['błąd ' + e]; } });
      const agg = {}; for (const x of pr) { const n = x.split('|')[0]; agg[n] = (agg[n] || 0) + 1; } console.log(`PROGRAMY ${pr.length}: ` + Object.entries(agg).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}×${v}`).join(', ')); }
    console.log(`STADION po przewinięciu: ${dd.map(([t, ms]) => `${t - Math.round(t2)}+${ms}`).join(' ')} · maks. ${Math.max(0, ...dd.map((x) => x[1]))} ms · ${JSON.stringify(await p.evaluate(() => globalThis.__dzStadionInfo ?? null))}`);
  }
  if (process.env.DZ_PROFIL_CPU) { const { profile } = await cdp.send('Profiler.stop'); const byId = new Map(profile.nodes.map((n) => [n.id, n])); const self = new Map();
    profile.samples.forEach((id, i) => { const f = byId.get(id).callFrame; const kk = `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop().slice(0, 18)}:${f.lineNumber}:${f.columnNumber}`; self.set(kk, (self.get(kk) || 0) + (profile.timeDeltas[i] || 0) / 1000); });
    const rodzic = new Map(); for (const n of profile.nodes) for (const c of n.children || []) rodzic.set(c, n.id);
    const incl = new Map(); profile.samples.forEach((id, i) => { const d = (profile.timeDeltas[i] || 0) / 1000; const byly = new Set(); let x = id; while (x != null) { const f = byId.get(x).callFrame; const nm = f.functionName || ''; if (nm.length > 4 && !byly.has(nm)) { byly.add(nm); incl.set(nm, (incl.get(nm) || 0) + d); } x = rodzic.get(x); } });
    console.log('LACZNIE ' + [...incl].sort((a, c) => c[1] - a[1]).slice(0, 45).map(([kk, v]) => `${kk} ${Math.round(v)}`).join(' | '));
    console.log('FUNKCJE ' + [...self].sort((a, c) => c[1] - a[1]).slice(0, 30).map(([kk, v]) => `${kk} ${Math.round(v)}`).join(' | ')); }
  console.log('błędy strony: ' + (bledy.join(' | ') || 'brak'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
