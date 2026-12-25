// Sesja 2 (2.1.25): „Dalej” etapami — przypadki z telefonu (prośba koordynatora): 1) szybkie wielokrotne „Dalej” i przejście
// do innej zakładki w trakcie dnia; 2) schowanie gry (visibilitychange hidden + pagehide) w połowie dnia, potem przeładowanie
// strony — dzień po wznowieniu = dzień na ekranie przed schowaniem (bez utraconego i bez podwójnego dnia). Kod wyjścia 0 = OK.
// NODE_PATH=$(npm root -g) DZ_URL=… DZ_PROFIL=se2|android|pro node dalejTelefon.js <zapis.json.gz>
const { chromium } = require('playwright'); const fs = require('fs'); const zlib = require('zlib'); const { PROFILE } = require('./lib');
(async () => {
  const URL = process.env.DZ_URL || 'http://localhost:8776/'; const PR = PROFILE[process.env.DZ_PROFIL || 'se2'];
  const tekst = zlib.gunzipSync(fs.readFileSync(process.argv[2])).toString('utf8'); const s = JSON.parse(tekst), k = s.kluby[s.mojKlub];
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 160)));
  const wyniki = []; const ok = (w, opis) => { wyniki.push(w); console.log(`${w ? '✓' : '✗'} ${opis}`); };
  await p.goto(URL); await p.waitForTimeout(4000);
  await p.evaluate(async ({ tekst, meta }) => {
    const b = await new Response(new Blob([tekst]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    await new Promise((ok) => { const r = indexedDB.open('dziewiatka', 1); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put({ f: 'gz1', b, n: tekst.length }, 'menedzer-zapis-1'); tx.oncomplete = ok; }; });
    localStorage.setItem('dz_meta', JSON.stringify(meta)); localStorage.setItem('dz_animDnia', '1');
  }, { tekst, meta: { nazwa: k.nazwa, herb: k.herb } });
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: PR.cpu });
  const wejdz = async () => {
    await p.reload({ waitUntil: 'commit' });
    const kont = p.getByText(/Kontynuuj karierę/i).first(), nagl = p.getByText(/kolejka \d+\/\d+ · sezon/).first();
    const ktore = await Promise.race([kont.waitFor({ timeout: 120000 }).then(() => 'menu', () => new Promise(() => {})), nagl.waitFor({ timeout: 120000 }).then(() => 'gra', () => new Promise(() => {}))]); // przegrany czekający nie rzuca później
    if (ktore === 'menu') { await p.waitForTimeout(1500); if (!(await nagl.isVisible().catch(() => false))) await kont.click({ force: true, timeout: 5000 }).catch(() => {}); } // wznowienie może samo wrócić do kariery
    await p.getByText(/kolejka \d+\/\d+ · sezon/).first().waitFor({ timeout: 120000 }).catch(async (e) => { await p.screenshot({ path: '/tmp/dalejTelefon-wejscie.png' }); console.log((await p.evaluate(() => document.body.innerText)).slice(0, 600)); throw e; }); await p.waitForTimeout(4000);
    for (let i = 0; i < 12; i++) { if (!(await p.getByText(/Twoja odpowiedź/).first().isVisible().catch(() => false))) { const dalej = p.getByText(/^(Zakończ konferencję|Zakończ|Zamknij)$/).last(); if (await dalej.isVisible().catch(() => false)) { await dalej.click({ force: true }).catch(() => {}); await p.waitForTimeout(800); continue; } break; }
      const ok2 = await p.evaluate(() => { const el = [...document.querySelectorAll('div')].find((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && /Twoja odpowiedź/.test(n.textContent))); let x = el?.nextElementSibling; while (x && !(x.textContent || '').trim()) x = x.nextElementSibling; if (!x) return false; x.click(); return true; });
      await p.waitForTimeout(ok2 ? 1200 : 400); }
    { const pom = p.getByText(/^Pomiń samouczek$/).first(); for (let i = 0; i < 3; i++) { if (await pom.isVisible().catch(() => false)) { await pom.click({ force: true }).catch(() => {}); await p.waitForTimeout(700); } } }
  };
  // data dnia z kartki kalendarza („PONIEDZIAŁEK · 3 lipca 2026”);
  // okres przygotowawczy: „🏃 Sobota, 11 lipca 2026 — Przygotowania (dzień 20/33)”
  const data = () => p.evaluate(() => { const t = document.body.innerText; const m = t.match(/🏃 [^,\n]+, (\d{1,2} \S+ \d{4}) —/) || t.match(/[A-ZĄĆĘŁŃÓŚŹŻ]{4,} · (\d{1,2} [a-ząćęłńóśźż]+ \d{4})/); return m ? m[1] : null; });
  const dalejBtn = () => p.getByText(/^Dalej ›$/).first();
  await wejdz();
  const d0 = await data(); console.log(`start: ${d0}`);
  if (!d0 || !(await dalejBtn().isVisible().catch(() => false))) { console.log((await p.evaluate(() => document.body.innerText)).split('\n').filter((l) => /Dalej|·|20\d\d/.test(l)).slice(0, 40).join('\n')); await p.screenshot({ path: '/tmp/dalejTelefon-start.png' }); throw new Error('brak kartki dnia albo przycisku „Dalej ›” (zrzut /tmp/dalejTelefon-start.png)'); }
  // 1) szybkie „Dalej” ×6 (dotknięcia także w zasłonę kartki = dokończenie dnia), w trakcie „Więcej” i powrót
  for (let i = 0; i < 6; i++) { await p.mouse.click(PR.w / 2, PR.h / 2).catch(() => {}); await dalejBtn().click({ force: true, timeout: 300, noWaitAfter: true }).catch(() => {}); if (i === 2) await p.getByText(/^Więcej$/).last().click({ force: true, timeout: 500 }).catch(() => {}); }
  await p.waitForTimeout(3000); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(500);
  for (let i = 0; i < 4 && !(await dalejBtn().isVisible().catch(() => false)); i++) { await p.getByText(/^(Start|Pulpit|Kalendarz|Dziś|Biuro)$/).first().click({ force: true, timeout: 800 }).catch(() => {}); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(800); }
  const d1 = await data(); console.log(`po szybkim „Dalej”: ${d1}`);
  ok(!!d1 && d1 !== d0 && bledy.length === 0, `szybkie wielokrotne „Dalej” i zakładka w trakcie: gra działa, dzień poszedł naprzód (${d0} → ${d1}), bez błędów strony`);
  await p.waitForTimeout(6000); // autozapis po 1,5 s spokoju + zapis po kawałku (przy obciążonej maszynie 2,5 s bywało za mało)
  await wejdz(); const d1z = await data();
  ok(d1z === d1, `po przeładowaniu ten sam dzień co na ekranie (${d1z} = ${d1}) — szybkie klikanie nie zgubiło ani nie zdublowało dnia`);
  // 2) „Dalej” i od razu schowanie gry (visibilitychange hidden + pagehide), potem przeładowanie
  const przed = await data();
  await dalejBtn().click({ force: true, timeout: 5000, noWaitAfter: true });
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(1500); const naEkranie = await data();
  await wejdz(); const poWznowieniu = await data();
  console.log(`schowanie w trakcie dnia: przed ${przed}, na ekranie ${naEkranie}, po przeładowaniu ${poWznowieniu}`);
  ok(!!naEkranie && naEkranie !== przed && poWznowieniu === naEkranie, `schowanie gry w połowie dnia i ponowne wejście: dzień po wznowieniu = dzień na ekranie (${poWznowieniu}) — bez utraconego i podwójnego dnia`);
  console.log('błędy strony: ' + (bledy.join(' | ') || 'brak')); await b.close();
  process.exit(wyniki.every(Boolean) && bledy.length === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
