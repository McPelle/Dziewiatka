// Sesja 2 (2.1.23): praca w tle po wejściu do kariery — długie zadania i profil procesora, gdy gracz stoi na pulpicie (bez klikania).
// Zapis wstawiony jak w czasWczytania.js, grafika 3D włączona, CPU wg profilu. Wypisuje długie zadania i funkcje o największym czasie łącznym.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|android|pro [DZ_SEK=40] node tloKariery.js <zapis.json.gz>
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2']; const SEK = Number(process.env.DZ_SEK || 40);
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
  await nagl.waitFor({ timeout: 120000 });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  const d0 = await p.evaluate(() => globalThis.__dzDlugie.length), t0 = await p.evaluate(() => performance.now());
  await p.waitForTimeout(SEK * 1000);
  const d = (await p.evaluate(() => globalThis.__dzDlugie)).slice(d0);
  console.log(`TLO ${SEK} s po pierwszym ekranie: długie zadania ≥ 300 ms: ${d.filter((x) => x[1] >= 300).map(([t, ms]) => `${Math.round((t - t0) / 100) / 10}s+${ms}`).join(' ')} · maks. ${Math.max(0, ...d.map((x) => x[1]))} ms`);
  const { profile } = await cdp.send('Profiler.stop'); const byId = new Map(profile.nodes.map((n) => [n.id, n])); const rodzic = new Map(); for (const n of profile.nodes) for (const c of n.children || []) rodzic.set(c, n.id);
  const incl = new Map(); profile.samples.forEach((id, i) => { const dd = (profile.timeDeltas[i] || 0) / 1000; const byly = new Set(); let x = id; while (x != null) { const nm = byId.get(x).callFrame.functionName || ''; if (nm.length > 4 && !byly.has(nm)) { byly.add(nm); incl.set(nm, (incl.get(nm) || 0) + dd); } x = rodzic.get(x); } });
  console.log('LACZNIE ' + [...incl].sort((a, c) => c[1] - a[1]).slice(0, 45).map(([kk, v]) => `${kk} ${Math.round(v)}`).join(' | '));
  const lan = new Map(); profile.samples.forEach((id, i) => { const dd = (profile.timeDeltas[i] || 0) / 1000; let x = id, w = []; let jest = false; while (x != null) { const f = byId.get(x).callFrame; const nm = f.functionName || ''; if (nm === '_e.stworzPostac') jest = true; if (jest) w.push((nm || 'anon') + ':' + (f.url || '').split('/').pop().slice(0, 14) + ':' + f.lineNumber + ':' + f.columnNumber); x = rodzic.get(x); } if (jest) { const k = w.slice(0, 9).join(' < '); lan.set(k, (lan.get(k) || 0) + dd); } });
  console.log('WYWOLANIA ' + [...lan].sort((a, c) => c[1] - a[1]).slice(0, 6).map(([kk, v]) => `${Math.round(v)} ms: ${kk}`).join('\n'));
  { const dl = d.filter((x) => x[1] >= 2500)[0]; if (dl) { let tt = 0; const okno = new Map(); const st = [];
    profile.samples.forEach((id, i) => { tt += (profile.timeDeltas[i] || 0) / 1000; const tw = t0 + tt; if (tw < dl[0] || tw > dl[0] + dl[1]) return; const dd = (profile.timeDeltas[i] || 0) / 1000; const byly = new Set(); let x = id; const ch = []; while (x != null) { const f = byId.get(x).callFrame; const nm = (f.functionName || 'anon') + '@' + (f.url || '').split('/').pop().replace(/-[0-9a-f]{16}\.js$/, '').slice(0, 16) + ':' + f.lineNumber + ':' + f.columnNumber; ch.push(nm); if (!byly.has(nm)) { byly.add(nm); okno.set(nm, (okno.get(nm) || 0) + dd); } x = rodzic.get(x); } st.push(ch.reverse().slice(1, 7).join(' > ')); });
    console.log(`OKNO ${dl[1]} ms od ${Math.round((dl[0] - t0) / 100) / 10}s: ` + [...okno].filter(([k]) => !/^\((root|program|idle|garbage)/.test(k)).sort((a, c) => c[1] - a[1]).slice(0, 25).map(([k, v]) => `${k} ${Math.round(v)}`).join(' | '));
    const sc = new Map(); for (const z of st) sc.set(z, (sc.get(z) || 0) + 1); console.log('KORZENIE ' + [...sc].sort((a, c) => c[1] - a[1]).slice(0, 5).map(([k, v]) => `${v}: ${k}`).join('\n')); } }
  if (process.env.DZ_POD) { const pod = new Map(); profile.samples.forEach((id, i) => { const dd = (profile.timeDeltas[i] || 0) / 1000; const ch = []; let x = id; while (x != null) { ch.push(byId.get(x).callFrame.functionName || 'anon'); x = rodzic.get(x); } const j = ch.indexOf(process.env.DZ_POD); if (j > 0) { const dz = ch.slice(Math.max(0, j - 3), j).reverse().join(' > '); pod.set(dz, (pod.get(dz) || 0) + dd); } });
    console.log('POD ' + process.env.DZ_POD + ': ' + [...pod].sort((a, c) => c[1] - a[1]).slice(0, 15).map(([k, v]) => `${Math.round(v)} ${k}`).join(' | ')); }
  console.log('błędy strony: ' + (bledy.join(' | ') || 'brak'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
