// Audyt menu i ekranów po wczytaniu STARYCH zapisów (2.1.15+): kariera menedżera i kariera zawodnika.
// Zapis z katalogu (<wersja>-<tryb>.json.gz, scripts/zapis-migracje/generuj.mjs) wstrzyknięty do IndexedDB jak zapis gry
// (gz1 pod kluczem menedzer-zapis-1 / zawodnik-zapis-1 + wizytówka dz_meta / dz_meta_kz), menu → „Kontynuuj karierę”,
// potem po kolei: dolny pasek (z zakładkami wewnątrz ekranu), hub „Więcej” i każdy jego dział (u zawodnika też hub „Świat”).
// Listy działów czytane ze źródeł (ui/Wiecej.tsx, ui/ds/menuKariery.ts, ui/zawodnik/SwiatZawodnika.tsx) — nowy dział = od razu w audycie.
// Na każdym ekranie: brak pageerror / console.error, brak granicy błędu („Kariera jest zapisana i gra działa dalej…”),
// treść zamiast wiecznego „Wczytywanie”. Wynik: <wyj>/audyt.json, tabela w konsoli, zrzut każdego ✘. Kod 1 przy ✘.
//   node audytEkranow.js <adres strony> <katalog zapisów> <katalog wyjściowy> [wersje=2.1.15,...] [tryby=menedzer,zawodnik]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [URL, KAT, WYJ = '/tmp/dz-audyt', WERSJE_ARG, TRYBY_ARG] = process.argv.slice(2);
const WERSJE = (WERSJE_ARG || '2.1.15,2.1.16,2.1.17,2.1.18,2.1.19,2.1.20').split(',');
const TRYBY = (TRYBY_ARG || 'menedzer,zawodnik').split(',');
const ZRODLA = path.resolve(__dirname, '../../../src/ui');
fs.mkdirSync(WYJ, { recursive: true });

// działy z listy w źródle: { key: "...", ikona: "...", nazwa: "...", opis: "..." }
const dzialy = (plik, od, doo) => { let t = fs.readFileSync(path.join(ZRODLA, plik), 'utf8'); if (od) t = t.slice(t.indexOf(od)); if (doo) t = t.slice(0, t.indexOf(doo)); const re = /\{ key: "([^"]+)", ikona: "[^"]*", nazwa: "([^"]+)", opis: "([^"]+)"/g; const w = []; let m; while ((m = re.exec(t))) w.push({ key: m[1], nazwa: m[2], opis: m[3] }); return w; };
const WIECEJ_MEN = dzialy('Wiecej.tsx', 'const WPISY', 'const GRUPY');
const WIECEJ_ZAW = dzialy('ds/menuKariery.ts', 'DZIALY_ZAWODNIKA', 'GRUPY_DZIALOW');
const SWIAT_ZAW = dzialy('zawodnik/SwiatZawodnika.tsx', 'WPISY_SWIATA', '];');
const PASEK = { menedzer: ['Klub', 'Skład', 'Tabela', 'Mecze', 'Transfery'], zawodnik: ['Kalendarz', 'Profil', 'Tabela', 'Mecze', 'Kontrakt'] };
const PIERWSZA = { menedzer: 'Klub', zawodnik: 'Kalendarz' };
const SZUM = [/favicon/i, /play\(\) (request|failed)|NotAllowedError|user didn't interact|AudioContext was not allowed/i, /GPU stall|GL_CLOSE_PATH_NV|WebGL|software WebGL|THREE\.WebGLRenderer/i, /React DevTools/i, /Failed to load resource/i];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

(async () => {
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const wyniki = [];
  for (const wersja of WERSJE) for (const tryb of TRYBY) {
    const plik = path.join(KAT, `${wersja}-${tryb}.json.gz`);
    if (!fs.existsSync(plik)) { console.log(`${wersja} ${tryb}: brak pliku ${plik}`); continue; }
    const gz = fs.readFileSync(plik); const n = require('zlib').gunzipSync(gz).toString('utf8').length;
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', timezoneId: 'Europe/Warsaw', serviceWorkers: 'block',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
    const p = await ctx.newPage(); let bledy = [];
    p.on('pageerror', (e) => bledy.push(`wyjątek: ${e.message.slice(0, 300)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !SZUM.some((r) => r.test(m.text()))) bledy.push(`console.error: ${m.text().slice(0, 400)}`); });
    p.on('dialog', (d) => d.accept().catch(() => {}));
    const etykieta = `${wersja}-${tryb}`; const kat = path.join(WYJ, etykieta); fs.mkdirSync(kat, { recursive: true });
    const ekrany = []; let przeladowania = 0; const t0 = Date.now(); wyniki.push({ wersja, tryb, ekrany });
    const nakladki = async () => {
      for (let i = 0; i < 6; i++) {
        const s = p.getByText(/^(Pomiń samouczek|Odmów dalszych odpowiedzi.*)$/).first();
        if (await s.isVisible().catch(() => false)) { await s.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300); continue; }
        const z = p.getByText(/^(Zamknij|Rozumiem|OK|Jasne|Zaczynamy!)$/).last();
        if (!(await z.isVisible().catch(() => false))) return; await z.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300);
      }
    };
    const wejdz = async () => {
      const kont = p.getByText(tryb === 'zawodnik' ? /^Kontynuuj karierę zawodnika$/ : /^Kontynuuj karierę$/).first();
      const juz = p.getByRole('tab', { name: 'Więcej' }).last();
      if (tryb === 'zawodnik') { const przel = p.getByText(/^Zawodnik$/).first(); await p.getByText(/^(Zawodnik|Kontynuuj karierę zawodnika)$/).first().waitFor({ timeout: 60000 }).catch(() => {}); if (await przel.isVisible().catch(() => false)) await przel.click({ timeout: 5000 }).catch(() => {}); } // menu: przełącznik „Kariera Menedżer / Zawodnik”
      await Promise.race([kont.waitFor({ timeout: 120000 }), juz.waitFor({ timeout: 120000 })]).catch(() => {});
      if (await kont.isVisible().catch(() => false)) await kont.click({ timeout: 10000 }).catch(() => {});
      await juz.waitFor({ timeout: 180000 }); await p.waitForTimeout(2500); await nakladki();
    };
    // dolny pasek chowa się przy przewijaniu w dół (ds/chowanyPasek) — przed kliknięciem pokazujemy go zdarzeniem gry
    const pokazPasek = () => p.evaluate(() => window.dispatchEvent(new Event('dz-pokaz-pasek'))).catch(() => {});
    const zakladka = async (nazwa) => {
      await nakladki(); const t = p.getByRole('tab', { name: nazwa, exact: true }).last();
      for (let i = 0; ; i++) { await pokazPasek(); await p.waitForTimeout(i ? 600 : 150); try { await t.click({ timeout: 4000 }); break; } catch (e) { if (i >= 2) throw e; await p.mouse.wheel(0, -3000).catch(() => {}); } }
      await p.waitForTimeout(600);
    };
    // sprawdzenie ekranu: błędy od początku kroku, granica błędu, treść (nie „Wczytywanie”)
    const sprawdz = async (nazwa, f) => {
      const przed = bledy.length; let uwaga = ''; const t0 = Date.now();
      try { await f(); } catch (e) { uwaga = `krok nieudany: ${String(e.message).split('\n')[0].slice(0, 200)}`; }
      let tekst = '';
      for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); tekst = await p.innerText('body').catch(() => ''); if (!/Wczytywanie|Ładowanie/.test(tekst) || i > 24) break; }
      if (!uwaga && /Kariera jest zapisana i gra działa dalej/.test(tekst)) uwaga = 'granica błędu (ekran się nie wyświetlił)';
      if (!uwaga && /Wczytywanie|Ładowanie/.test(tekst)) uwaga = 'wieczne „Wczytywanie” (15 s)';
      if (!uwaga && tekst.replace(/\s+/g, ' ').trim().length < 60) uwaga = 'pusty ekran';
      const bl = bledy.slice(przed); const ok = !uwaga && !bl.length;
      let zrzut; if (!ok) { zrzut = path.join(kat, `${String(ekrany.length + 1).padStart(2, '0')}-${nazwa.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 50)}.png`); await p.screenshot({ path: zrzut }).catch(() => {}); }
      ekrany.push({ nazwa, ok, uwaga: uwaga || undefined, bledy: bl.length ? bl : undefined, ms: Date.now() - t0, zrzut });
      console.log(`${etykieta} ${ok ? '✔' : '✘'} ${nazwa}${ok ? '' : ` — ${[uwaga, ...bl].filter(Boolean).join(' | ').slice(0, 500)}`}`);
      return ok;
    };
    // zakładki wewnątrz ekranu (ui/komponenty Zakladki: role=tab poza dolnym paskiem)
    // Zakładki zagnieżdżone: po kliknięciu zestaw może się zmienić (np. „Poza boiskiem / Wokół piłki” → inne podzakładki) —
    // za każdym razem czytamy widoczne zakładki od nowa i klikamy pierwszą nieodwiedzoną (najwyżej 16 na ekran).
    const wewnetrzne = async (prefiks) => {
      const nazwyPaska = [...PASEK[tryb], 'Więcej']; const byly = new Set(); const tabs = p.getByRole('tab');
      const widoczne = () => tabs.evaluateAll((el) => el.map((e, i) => [i, e.offsetParent !== null, (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim()]));
      for (let k = 0; k < 16; k++) {
        const nast = (await widoczne().catch(() => [])).find(([, w, n]) => w && n && !nazwyPaska.includes(n) && !byly.has(n)); if (!nast) break;
        const [i, , z] = nast; byly.add(z);
        await sprawdz(`${prefiks} › ${z}`, async () => { const el = tabs.nth(i); await el.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); await el.click({ timeout: 8000 }); await p.waitForTimeout(600); });
      }
    };
    // powrót do kafli huba: Esc (okna / belka „Wstecz”), potem dolny pasek; gdy coś dalej zasłania — przeładowanie i wejście od nowa
    const doHuba = async (sciezka) => {
      for (let i = 0; i < 2; i++) { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300); }
      for (let i = 0; i < 4; i++) { const z = p.getByRole('button', { name: /^(Zamknij|Wstecz)$/ }).last(); if (!(await z.isVisible().catch(() => false))) break; await z.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(500); }
      try { await zakladka(PIERWSZA[tryb]); await zakladka('Więcej'); }
      catch { przeladowania++; await p.reload({ waitUntil: 'load' }); await wejdz(); await zakladka('Więcej'); }
      for (const s of sciezka) { await kafel(s); }
    };
    const kafel = async (d) => { await nakladki(); const k = p.getByRole('button', { name: `${d.nazwa}: ${d.opis}`, exact: true }).first(); await k.scrollIntoViewIfNeeded({ timeout: 8000 }); await k.click({ timeout: 10000 }); await p.waitForTimeout(900); };

    try {
      await p.goto(URL, { waitUntil: 'load', timeout: 120000 });
      await p.getByText('Nowa kariera').first().waitFor({ timeout: 120000 });
      await p.evaluate(({ b, n, tryb }) => new Promise((ok, zle) => { const r = indexedDB.open('dziewiatka', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); st.clear(); st.put({ f: 'gz1', b: Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, n }, tryb === 'zawodnik' ? 'zawodnik-zapis-1' : 'menedzer-zapis-1'); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = zle; }; r.onerror = zle; }), { b: gz.toString('base64'), n, tryb });
      await p.evaluate((tryb) => { localStorage.setItem(tryb === 'zawodnik' ? 'dz_meta_kz' : 'dz_meta', JSON.stringify({ nazwa: 'Audyt', liga: 'x', sezon: 1 })); localStorage.removeItem('dz_wznow'); }, tryb);
      await p.reload({ waitUntil: 'load' });
      await sprawdz('wczytanie kariery', wejdz);
      for (const z of PASEK[tryb]) { if (await sprawdz(z, () => zakladka(z))) await wewnetrzne(z); }
      await sprawdz('Więcej', () => zakladka('Więcej'));
      const hub = tryb === 'zawodnik' ? WIECEJ_ZAW : WIECEJ_MEN;
      for (const d of hub) {
        await doHuba([]);
        if (await sprawdz(`Więcej › ${d.nazwa}`, () => kafel(d)) && !(tryb === 'zawodnik' && d.key === 'swiat')) await wewnetrzne(`Więcej › ${d.nazwa}`);
        if (tryb === 'zawodnik' && d.key === 'swiat') for (const s of SWIAT_ZAW) { await doHuba([d]); if (await sprawdz(`Więcej › Świat › ${s.nazwa}`, () => kafel(s))) await wewnetrzne(`Świat › ${s.nazwa}`); }
      }
    } catch (e) { ekrany.push({ nazwa: 'przebieg', ok: false, uwaga: `przerwany: ${String(e.message).split('\n')[0]}` }); console.log(`${etykieta} ✘ przebieg przerwany: ${e.message.split('\n')[0]}`); await p.screenshot({ path: path.join(kat, 'przerwany.png') }).catch(() => {}); }
    console.log(`${etykieta}: ${ekrany.length} ekranów w ${Math.round((Date.now() - t0) / 1000)} s, przeładowań przy powrocie do huba: ${przeladowania}`);
    await ctx.close();
    fs.writeFileSync(path.join(WYJ, 'audyt.json'), JSON.stringify(wyniki, null, 1));
  }
  await b.close();
  console.log('\nwersja   tryb      ekranów  ✔   ✘');
  for (const w of wyniki) { const ok = w.ekrany.filter((e) => e.ok).length; console.log(`${w.wersja.padEnd(8)} ${w.tryb.padEnd(9)} ${String(w.ekrany.length).padStart(5)} ${String(ok).padStart(4)} ${String(w.ekrany.length - ok).padStart(3)}`); }
  const zle = wyniki.flatMap((w) => w.ekrany.filter((e) => !e.ok).map((e) => `${w.wersja} ${w.tryb} · ${e.nazwa}: ${[e.uwaga, ...(e.bledy || [])].filter(Boolean).join(' | ').slice(0, 300)}`));
  if (zle.length) { console.log('\n✘:'); for (const z of zle) console.log(' ', z); process.exit(1); }
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
