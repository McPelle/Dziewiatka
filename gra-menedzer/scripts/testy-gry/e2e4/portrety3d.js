// Sesja 2 (2.1.25): czas do gotowych obrazów 3D (portrety postaci, zdjęcie drużyny) po wejściu w ekran z „Więcej” — porównanie wersji.
// Mierzy chwile, w których obraz trafia do pamięci (URL.createObjectURL z obrazem — portret/zdjęcie gotowe do pokazania), i długie zadania od kliknięcia. Grafika 3D włączona, CPU wg profilu.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|android|pro DZ_EKRAN="Kariera trenera" [DZ_SEK=40] [DZ_SKROTY=1] node portrety3d.js <zapis.json.gz>
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2']; const EKRAN = process.env.DZ_EKRAN || 'Kariera trenera'; const SEK = Number(process.env.DZ_SEK || 40);
  const tekst = zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8'); const s = JSON.parse(tekst), k = s.kluby[s.mojKlub];
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    globalThis.__dzDlugie = []; globalThis.__dzObrazy = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__dzDlugie.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {}
    const tb = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, ...r) { const w = this.width, h = this.height; return tb.call(this, (bl) => { globalThis.__dzObrazy.push([Math.round(performance.now()), w, h]); cb(bl); }, ...r); };
    const cu = URL.createObjectURL; URL.createObjectURL = function (o) { if (o && /^image\//.test(o.type || '')) { globalThis.__dzSkroty = globalThis.__dzSkroty || []; o.arrayBuffer().then((ab) => crypto.subtle.digest('SHA-256', ab)).then((h) => globalThis.__dzSkroty.push(o.type + ':' + o.size + ':' + [...new Uint8Array(h)].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join(''))).catch(() => {}); globalThis.__dzUrle = (globalThis.__dzUrle || 0) + 1; globalThis.__dzObrazy.push([Math.round(performance.now()), o.size, 0]); } return cu.call(URL, o); };
  });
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
  for (let i = 0; i < 12; i++) { if (!(await p.getByText(/Twoja odpowiedź/).first().isVisible().catch(() => false))) { const dalej = p.getByText(/^(Zakończ konferencję|Zakończ|Zamknij|Dalej)$/).last(); if (await dalej.isVisible().catch(() => false)) { await dalej.click({ force: true }).catch(() => {}); await p.waitForTimeout(800); continue; } break; }
    const ok = await p.evaluate(() => { const el = [...document.querySelectorAll('div')].find((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && /Twoja odpowiedź/.test(n.textContent))); let x = el?.nextElementSibling; while (x && !(x.textContent || '').trim()) x = x.nextElementSibling; if (!x) return false; x.click(); x.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; });
    await p.waitForTimeout(ok ? 1200 : 400); }
  { const pom = p.getByText(/^Pomiń samouczek$/).first(); for (let i = 0; i < 3; i++) { if (await pom.isVisible().catch(() => false)) { await pom.click({ force: true }).catch(() => {}); await p.waitForTimeout(700); } } }
  await p.getByText(/^Więcej$/).last().click({ force: true, timeout: 60000 }); await p.waitForTimeout(3000);
  const [d0, o0] = await p.evaluate(() => [globalThis.__dzDlugie.length, globalThis.__dzObrazy.length]); const tKlik = await p.evaluate(() => performance.now());
  await p.getByText(new RegExp(`^${EKRAN}$`)).first().click({ force: true, timeout: 60000 }); await p.waitForTimeout(SEK * 1000);
  const [d, o] = await p.evaluate(() => [globalThis.__dzDlugie, globalThis.__dzObrazy]); const dl = d.slice(d0).filter(([t]) => t >= tKlik), ob = o.slice(o0).map(([t, w, h]) => [Math.round(t - tKlik), w, h]);
  console.log(`EKRAN „${EKRAN}” (${process.env.DZ_PROFIL || 'se2'}): obrazów ${ob.length}; pierwszy ${ob[0]?.[0] ?? '—'} ms, ostatni ${ob.at(-1)?.[0] ?? '—'} ms · [${ob.map((x) => x.join('/')).join(' ')}]`);
  console.log(`DŁUGIE ${dl.length}: maks. ${Math.max(0, ...dl.map((x) => x[1]))} ms, łącznie ${dl.reduce((a, x) => a + x[1], 0)} ms · ${dl.map(([t, ms]) => `${Math.round(t - tKlik)}+${ms}`).join(' ')}`);
  if (process.env.DZ_FOTO) await p.screenshot({ path: process.env.DZ_FOTO });
  console.log(`adresów obrazów (createObjectURL): ${await p.evaluate(() => globalThis.__dzUrle || 0)}`);
  if (process.env.DZ_SKROTY) console.log(`SKROTY ${JSON.stringify((await p.evaluate(() => globalThis.__dzSkroty || [])).sort())}`); // obrazy 3D bajt w bajt (porównanie wersji)
  console.log('błędy strony: ' + (bledy.join(' | ') || 'brak')); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
