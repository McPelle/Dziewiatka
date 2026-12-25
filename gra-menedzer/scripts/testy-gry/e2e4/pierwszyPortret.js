// Sesja 2 (2.1.25, G24): pierwszy portret 3D zawodnika po zwolnieniu pamięci obrazów 3D (karta w tle / bezczynność) — najdłuższe
// zadanie i czas do obrazu, na słabym telefonie. Zapis wstawiony do IndexedDB (jak mojKlub3d.js), grafika 3D włączona, CPU wg profilu.
// Kroki: Tabela → klub → zawodnik (rozgrzanie), potem A) następny zawodnik bez zwolnienia, B) po __dzPamiec3d.zwolnij() (to samo, co
// robi gra w tle i po bezczynności) + zwolnienie kontekstu obrazów (2,5 s bez pracy), C) jak B, ale z prawdziwym zejściem karty w tle.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=android node pierwszyPortret.js <zapis.json.gz>
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'android'];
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
  const konferencja = async () => {
  for (let i = 0; i < 14; i++) { if (!(await p.getByText(/Twoja odpowiedź/).first().isVisible().catch(() => false))) { const dalej = p.getByText(/^(Zakończ konferencję|Zakończ|Zamknij|Dalej)$/).last(); if (await dalej.isVisible().catch(() => false)) { await dalej.click({ force: true }).catch(() => {}); await p.waitForTimeout(800); continue; } break; }
    const ok = await p.evaluate(() => { const el = [...document.querySelectorAll('div')].find((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && /Twoja odpowiedź/.test(n.textContent))); let x = el?.nextElementSibling; while (x && !(x.textContent || '').trim()) x = x.nextElementSibling; if (!x) return false; x.click(); x.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; });
    await p.waitForTimeout(ok ? 1200 : 400); }
  };
  await konferencja();
  { const pom = p.getByText(/^Pomiń samouczek$/).first(); for (let i = 0; i < 3; i++) { if (await pom.isVisible().catch(() => false)) { await pom.click({ force: true }).catch(() => {}); await p.waitForTimeout(700); } } }
  const zamknij = async () => { for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300); const an = p.getByText(/^(Anuluj|Nie|Zostań)$/).last(); if (await an.isVisible().catch(() => false)) { await an.click().catch(() => {}); await p.waitForTimeout(300); break; } } };
  // jeden pomiar: klub nr `nk` z tabeli → zawodnik nr `nz`; długie zadania od kliknięcia zawodnika przez `ms`, czas do nowego obrazu
  // (blob: z obrazów 3D albo data:image portretu twarzy 3D)
  const portret = async (nazwa, nk, nz, ms = 15000) => {
    await konferencja(); await zamknij(); await p.getByText('Tabela', { exact: true }).last().click({ timeout: 20000, force: true }); await p.waitForTimeout(1500);
    const w = p.getByLabel(/^\d+\. .+ pkt$/); const nw = await w.count(); if (!nw) { if (process.env.DZ_KAT) await p.screenshot({ path: `${process.env.DZ_KAT}/brak_tabeli_${nazwa.replace(/\W+/g, '_')}.png` }); throw new Error(`${nazwa}: brak wierszy tabeli`); }
    await w.nth(nk % nw).click({ timeout: 20000 }); await p.waitForTimeout(3000);
    const z = p.getByLabel(/^Zawodnik /); const n = await z.count(); await z.nth(nz % n).scrollIntoViewIfNeeded().catch(() => {});
    const obrazy = () => [...document.querySelectorAll('img')].map((i) => i.currentSrc || i.src).filter((s) => s.startsWith('blob:') || (/^data:image\/(jpeg|webp|png)/.test(s) && s.length > 4000)).map((s) => s.slice(0, 200));
    const blobyPrzed = await p.evaluate(`(${obrazy})()`);
    const d0 = await p.evaluate(() => globalThis.__dzDlugie.length); const t0 = await p.evaluate(() => performance.now());
    await z.nth(nz % n).click({ timeout: 20000 });
    const tObraz = await p.waitForFunction(`(() => { const stare = ${JSON.stringify(blobyPrzed)}; const nowe = (${obrazy})().filter((s) => !stare.includes(s)); return nowe.length ? performance.now() : null; })()`, null, { timeout: ms, polling: 100 }).then((h) => h.jsonValue()).catch(() => null);
    const zostalo = ms - (tObraz ? tObraz - t0 : ms); if (zostalo > 0) await p.waitForTimeout(Math.min(zostalo, 6000));
    if (process.env.DZ_KAT) await p.screenshot({ path: `${process.env.DZ_KAT}/portret_${nazwa.replace(/\W+/g, '_')}.png` });
    const dl = (await p.evaluate(() => globalThis.__dzDlugie)).slice(d0); const maks = Math.max(0, ...dl.map((x) => x[1]));
    const st = await p.evaluate(() => { try { const o = window.__dzObraz3d?.stan?.() ?? {}; return { renderer: o.renderer, morfy: o.morfy, pamiec: window.__dzPamiec3d?.stan?.() }; } catch { return null; } });
    console.log(`${nazwa}: obraz po ${tObraz ? Math.round(tObraz - t0) : '—'} ms · najdłuższe zadanie ${maks} ms · długie: ${dl.map(([t, m]) => `${t - Math.round(t0)}+${m}`).join(' ')} · ${JSON.stringify(st).slice(0, 400)}`);
    return maks;
  };
  await portret('ROZGRZANIE', 1, 0, 40000);
  await portret('A bez zwolnienia', 2, 1);
  await zamknij(); await p.evaluate(() => window.__dzPamiec3d?.zwolnij?.('pomiar')); await p.waitForTimeout(4000);
  await portret('B po zwolnieniu pamięci 3D', 3, 2);
  // C: prawdziwe zejście karty w tło (visibilitychange → hidden) i powrót
  // (przeglądarka bez okna nie chowa karty — zdarzenie visibilitychange z document.visibilityState = "hidden", potem z powrotem "visible")
  await zamknij();
  const widocznosc = (v) => p.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await widocznosc('hidden'); await p.waitForTimeout(3000); await widocznosc('visible'); await p.waitForTimeout(1500);
  console.log('stan po powrocie z tła: ' + JSON.stringify(await p.evaluate(() => window.__dzPamiec3d?.stan?.() ?? null)));
  await portret('C po zejściu karty w tło', 4, 3);
  console.log('błędy strony: ' + (bledy.join(' | ') || 'brak'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
