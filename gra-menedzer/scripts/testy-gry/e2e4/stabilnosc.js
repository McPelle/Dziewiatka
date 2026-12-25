// 2.1.22 (sesja 2): powrót do menu startowego przy przeglądaniu klubu i zawodników — odtworzenie i test regresji.
//  1) „wstecz” (gest od krawędzi w Safari / przycisk Androida = history.back) ×2 z kariery: wcześniej menu startowe, teraz pytanie;
//  2) N kroków przeglądania (Tabela → klub → kadra → profil zawodnika, pinch-zoom CDP, przewijanie, „wstecz”) — 0 resetów,
//     pamięć JS i konteksty WebGL co 20 kroków;
//  3) przeładowanie strony przy otwartym podglądzie klubu → po starcie to samo okno.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8765/ DZ_PROFIL=se2|xr|pro DZ_KROKI=200 node stabilnosc.js <katalog>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
(async () => {
  const kat = process.argv[2]; fs.mkdirSync(kat, { recursive: true }); const URL = process.env.DZ_URL || 'http://localhost:8765/';
  const PR = PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro; const N = Number(process.env.DZ_KROKI || 200);
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage', '--enable-precise-memory-info'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  if (!process.env.DZ_3D) await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} }); // DZ_3D=1: grafika 3D jak u gracza (portrety, modele)
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 15000 }); await l.click(); await p.waitForTimeout(500); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}); await p.waitForTimeout(1500); await W.nakladki(T);
  const cdp = await ctx.newCDPSession(p); if (PR.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu });
  await p.evaluate(() => { window.__dzZnacznik = 1; });
  const wMenu = async () => (await p.getByText('Nowa kariera', { exact: true }).first().isVisible().catch(() => false)) && !(await p.getByText(/^Klub$/).last().isVisible().catch(() => false));
  const przeladowano = async () => !(await p.evaluate(() => window.__dzZnacznik === 1).catch(() => false));
  const miara = async () => p.evaluate(() => ({ heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, plotna: document.getElementsByTagName('canvas').length, webgl: window.__dzWebgl?.diag?.zywe ?? null, wezly: document.getElementsByTagName('*').length }));
  // 1) wstecz ×2
  await p.goBack().catch(() => {}); await p.waitForTimeout(700); await p.goBack().catch(() => {}); await p.waitForTimeout(900);
  const pytanie = await p.getByText(/Wyjść do menu głównego\?/).first().isVisible().catch(() => false);
  const menu1 = await wMenu(); console.log('wstecz ×2 z kariery → menu startowe:', menu1, '· pytanie o wyjście:', pytanie);
  if (pytanie) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); const anuluj = p.getByText(/^(Anuluj|Nie|Zostań)$/).last(); if (await anuluj.isVisible().catch(() => false)) await anuluj.click().catch(() => {}); await p.waitForTimeout(500); }
  // 2) pętla przeglądania
  const los = (n) => Math.floor(Math.random() * n);
  const miary = [await miara()]; let resety = 0, przelad = 0;
  for (let i = 0; i < N; i++) {
    const r = i % 7;
    try {
      if (r === 0) { await p.getByText('Tabela', { exact: true }).last().click({ timeout: 3000 }); await p.waitForTimeout(400); }
      else if (r === 1) { const w = p.getByLabel(/^\d+\. .+ pkt$/); const n = await w.count(); if (n) { await w.nth(los(n)).click({ timeout: 3000 }); await p.waitForTimeout(700); } }
      else if (r === 2) { await p.mouse.wheel(0, 400 + los(800)); await p.waitForTimeout(250); }
      else if (r === 3) { const z = p.getByLabel(/^Zawodnik /); const n = await z.count(); if (n) { await z.nth(los(n)).scrollIntoViewIfNeeded().catch(() => {}); await z.nth(los(n)).click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(700); } }
      else if (r === 4) { await cdp.send('Input.synthesizePinchGesture', { x: PR.w / 2, y: PR.h / 2, scaleFactor: i % 2 ? 1.6 : 0.7, relativeSpeed: 800, gestureSourceType: 'touch' }).catch(() => {}); await p.waitForTimeout(300); await p.touchscreen.tap(20 + los(PR.w - 40), 120 + los(PR.h - 240)).catch(() => {}); await p.waitForTimeout(300); }
      else if (r === 5) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
      else { await p.goBack().catch(() => {}); await p.waitForTimeout(500); const anuluj = p.getByText(/^(Anuluj|Nie|Zostań)$/).last(); if (await anuluj.isVisible().catch(() => false)) await anuluj.click().catch(() => {}); }
    } catch { /* element zniknął — następny krok */ }
    if (await przeladowano()) { przelad++; await p.waitForTimeout(3000); await p.evaluate(() => { window.__dzZnacznik = 1; }).catch(() => {}); }
    if (await wMenu()) { resety++; await p.screenshot({ path: path.join(kat, `reset_${i}.png`) }); await p.getByText(/^Kontynuuj/).first().click().catch(() => {}); await p.waitForTimeout(2500); await W.nakladki(T); }
    if (i % 20 === 19) miary.push(await miara());
  }
  console.log(`pętla ${N} kroków (${process.env.DZ_PROFIL || 'pro'}): resety do menu ${resety}, przeładowania ${przelad}`);
  console.log('miary (co 20 kroków):', JSON.stringify(miary.map((m) => [m.heap, m.plotna, m.webgl])));
  // 2b) 2.1.24 (G24): DZ_OBROTY=N — obrót = Tabela → klub → zawodnik → przybliżenie → zamknięcie; pomiar po 1, 20, 40, 60… obrotach
  //     (pamięć JS, płótna, żywe konteksty WebGL, renderer obrazów 3D: konteksty utworzone/zwolnione, prace, pamięć obrazów)
  if (process.env.DZ_OBROTY) { const NO = Number(process.env.DZ_OBROTY); const pomiar = async (i) => {
      // DZ_MIEDZY_PRACAMI=1 (gra z __dzPamiec3d.wstrzymaj, 2.1.25): obrazy 3D wstrzymane na czas pomiaru, a pomiar po zakończeniu bieżącej
      // pracy (≤ 60 s) — pamięć trzymana MIĘDZY pracami (bez sceny i tekstur obrazu, który właśnie się liczy); potem prace ruszają dalej
      const miedzy = process.env.DZ_MIEDZY_PRACAMI && (await p.evaluate(() => { const w = window.__dzPamiec3d?.wstrzymaj; if (!w) return false; window.__dzPuscObrazy = w(); return true; }).catch(() => false));
      if (miedzy) await p.waitForFunction(() => !window.__dzObraz3d?.stan?.()?.renderer?.zajety, null, { timeout: 60000, polling: 250 }).catch(() => {});
      try { await pomiar0(i); } finally { if (miedzy) await p.evaluate(() => { window.__dzPuscObrazy?.(); window.__dzPuscObrazy = null; }).catch(() => {}); } };
    const pomiar0 = async (i) => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await p.waitForTimeout(500); const m = await miara(); const o = await p.evaluate(() => { try { const s = window.__dzObraz3d?.stan?.() ?? {}; const r = s.renderer ?? {}; const pm = s.pamiec ?? {}; return { kont: `${r.utworzone ?? r.utworzono ?? '?'}/${r.zwolnione ?? r.zwolniono ?? '?'}`, prace: r.prace ?? null, pamiecMB: Math.round(Object.values(pm).reduce((a, x) => a + (x?.kB ?? 0), 0) / 1024), wpisy: Object.values(pm).reduce((a, x) => a + (x?.wpisy ?? 0), 0) }; } catch (e) { return { blad: String(e).slice(0, 60) }; } });
      console.log(`OBRÓT ${i}: JS ${m.heap} MB · <canvas> ${m.plotna} · WebGL żywe ${m.webgl} · węzły ${m.wezly ?? '?'} · obrazy 3D: konteksty ${o.kont}, prace ${o.prace}, pamięć ${o.pamiecMB} MB (${o.wpisy} wpisów)`); };
    let resetyO = 0, przeladO = 0, bladObrotu = 0; // 2.1.25: pierwszy nieudany obrót — zrzut ekranu (obrót_N.png) i przyczyna
    for (let i = 1; i <= NO; i++) {
      try {
        await p.getByText('Tabela', { exact: true }).last().click({ timeout: 4000 }); await p.waitForTimeout(500);
        const w = p.getByLabel(/^\d+\. .+ pkt$/); const n = await w.count(); if (n) { await w.nth(i % n).click({ timeout: 4000 }); await p.waitForTimeout(1200); }
        const z = p.getByLabel(/^Zawodnik /); const nz = await z.count(); if (nz) { await z.nth(i % nz).scrollIntoViewIfNeeded().catch(() => {}); await z.nth(i % nz).click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1500); }
        await cdp.send('Input.synthesizePinchGesture', { x: PR.w / 2, y: PR.h / 3, scaleFactor: 1.8, relativeSpeed: 800, gestureSourceType: 'touch' }).catch(() => {}); await p.waitForTimeout(600);
        for (let k = 0; k < 3; k++) { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300); }
        // 2.1.25: Escape na ekranie głównym pyta „Wyjść do menu głównego?” — bez „Anuluj” pytanie zostawało i dalsze obroty stały (prace 3D bez zmian)
        { const an = p.getByText(/^(Anuluj|Nie|Zostań)$/).last(); if (await an.isVisible().catch(() => false)) { await an.click().catch(() => {}); await p.waitForTimeout(300); } }
      } catch (e) { /* element zniknął */ if (!bladObrotu) { bladObrotu = i; console.log(`obrót ${i}: ${String(e).split('\n')[0].slice(0, 120)}`); await p.screenshot({ path: path.join(kat, `obrot_${i}.png`) }).catch(() => {}); } }
      if (await przeladowano()) { przeladO++; await p.waitForTimeout(3000); await p.evaluate(() => { window.__dzZnacznik = 1; }).catch(() => {}); }
      if (await wMenu()) { resetyO++; await p.getByText(/^Kontynuuj/).first().click().catch(() => {}); await p.waitForTimeout(2500); await W.nakladki(T); }
      if (i === 1 || i % 20 === 0) await pomiar(i);
      // DZ_MIGAWKI=katalog: migawka sterty (po odśmiecaniu) po 1., 20. i 40. obrocie (DZ_MIGAWKI_PRZY=100,160 — po wybranych) → <katalog>/sterta-<i>.heapsnapshot (analiza: sterta.mjs)
      if (process.env.DZ_MIGAWKI && (process.env.DZ_MIGAWKI_PRZY ? process.env.DZ_MIGAWKI_PRZY.split(',').map(Number) : [1, 20, 40]).includes(i)) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const f = fs.openSync(path.join(process.env.DZ_MIGAWKI, `sterta-${i}.heapsnapshot`), 'w');
        const h = (e) => fs.writeSync(f, e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', h); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', h); fs.closeSync(f); }
      // DZ_PROBKI_STERTY: próbkowanie alokacji od 20. do 40. obrotu — po odśmiecaniu zostają obiekty żywe (miejsca alokacji bez limitu)
      if (process.env.DZ_PROBKI_STERTY && i === 20) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536 }).catch(() => {});
      if (process.env.DZ_PROBKI_STERTY && i === 40) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const { profile } = await cdp.send('HeapProfiler.getSamplingProfile'); await cdp.send('HeapProfiler.stopSampling').catch(() => {});
        const agg = new Map(); const idz = (n, sciezka) => { const f = n.callFrame; const nm = `${f.functionName || 'anon'}@${(f.url || '').split('/').pop().replace(/-[0-9a-f]{16}\.js$/, '').slice(0, 20)}:${f.lineNumber}`; const sc = [...sciezka, nm]; if (n.selfSize) { const k = sc.slice(-4).join(' < '); agg.set(k, (agg.get(k) || 0) + n.selfSize); } for (const c of n.children || []) idz(c, sc); };
        idz(profile.head, []); console.log('STERTA 20→40 (żywe po GC, MB): ' + [...agg].sort((a, c) => c[1] - a[1]).slice(0, 15).map(([k, v]) => `${(v / 1048576).toFixed(1)} ${k}`).join('\n')); }
    }
    console.log(`OBROTY ${NO}: resety do menu ${resetyO}, przeładowania ${przeladO}`);
  }
  // 3) przeładowanie przy otwartym klubie → to samo okno
  for (let i = 0; i < 4; i++) { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300); const anuluj = p.getByText(/^(Anuluj|Nie|Zostań)$/).last(); if (await anuluj.isVisible().catch(() => false)) await anuluj.click().catch(() => {}); }
  await p.getByText('Tabela', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(600);
  const w = p.getByLabel(/^\d+\. .+ pkt$/); const nazwa = ((await w.nth(2).getAttribute('aria-label').catch(() => '')) || '').replace(/^\d+\. /, '').replace(/, \d+ pkt$/, '');
  await w.nth(2).click().catch(() => {}); await p.waitForTimeout(1500);
  console.log('przed przeładowaniem okno klubu otwarte:', await p.getByText('Kadra (', { exact: false }).first().isVisible().catch(() => false));
  await p.reload(); const t0 = Date.now();
  const wrocil = await p.getByText('Kadra (', { exact: false }).first().waitFor({ state: 'visible', timeout: 40000 }).then(() => true, () => false);
  console.log('okno po przeładowaniu po', Date.now() - t0, 'ms');
  await p.screenshot({ path: path.join(kat, 'po_przeladowaniu.png') });
  console.log('przeładowanie przy otwartym klubie', JSON.stringify(nazwa), '→ to samo okno:', wrocil, '· menu:', await wMenu());
  console.log('skrzynka:', JSON.stringify(await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('dz_skrzynka') || 'null'); } catch { return null; } })).slice(0, 300));
  console.log('BŁĘDY JS:', bledy.slice(0, 5)); await b.close();
})();
