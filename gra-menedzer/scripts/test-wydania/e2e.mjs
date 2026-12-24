// PROTOKÓŁ TESTU WYDANIA — część przeglądarkowa (Playwright na ZBUDOWANEJ stronie albo na opublikowanej grze).
//   node scripts/test-wydania/e2e.mjs --katalog ../strona [--wyjscie K] [--profile iphone,android] [--dni 14]
//   node scripts/test-wydania/e2e.mjs --url https://mcpelle.github.io/Dziewiatka/ …
// Scenariusz (profil iPhone — pełny): menu → Nowa kariera → Ekstraklasa → klub → samouczek → umówiony sparing →
//   ~2 tygodnie „Dalej” z rozegranym meczem (Rozpocznij → Dograj do końca → Zakończ i zapisz) → autozapis → przeładowanie
//   strony → wznowienie kariery (albo „Kontynuuj karierę”), potem menu → „Kontynuuj karierę” (data musi się zgadzać) → ekrany: Klub, Stadion 3D (canvas WebGL), Terminarz,
//   Kadra, Taktyka, Transfery, Reprezentacje, Tabela, Więcej.
// Profil Android (Pixel 7, krótszy): menu → kariera w niższej lidze województwa → kilka dni → te same ekrany + Stadion 3D dwa razy (odmontowanie sceny).
// Błąd = wyjątek strony, console.error, awaria karty, nieudane żądanie zasobu gry (JS/JSON/obraz z tego samego źródła),
//   nieoczekiwany powrót do menu startowego, krok, który nie doszedł do celu. Wynik: <wyjście>/raport.json, zrzuty; kod 1 przy błędzie.
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import os from "node:os";
import { createRequire } from "node:module";
// limity kroków × TEST_WYDANIA_MNOZNIK (przeciążona maszyna: obciążenie > 2× rdzeni — ten sam mnożnik co limity faz w pelny.sh)
const MN_E2E = Math.max(1, +(process.env.TEST_WYDANIA_MNOZNIK || 1)); const T = (ms) => Math.round(ms * MN_E2E);

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const URL_ARG = arg("url"), KATALOG = arg("katalog");
const WYJ = path.resolve(arg("wyjscie", path.join(process.env.TMPDIR || "/tmp", "dziewiatka-test-wydania", "e2e")));
const PROFILE = arg("profile", "iphone,android").split(",").map((x) => x.trim()).filter(Boolean);
const DNI = Number(arg("dni", "14"));
const LIMIT_MIN = Number(arg("limit-min", "11"));
// numer wersji dla gracza — jedno źródło: src/data/wersja.json; menu musi pokazać dokładnie „Wersja <numer>” (krok „numer wersji w menu”)
const NUMER_WERSJI = (() => { try { return String(JSON.parse(fs.readFileSync(new URL("../../src/data/wersja.json", import.meta.url), "utf8")).numer); } catch { return null; } })();
fs.mkdirSync(WYJ, { recursive: true });

const PROFILE_DEF = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
  desktop: { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};

/** Serwer statyczny builda (SPA: nieznana ścieżka → index.html; brak pliku z rozszerzeniem → 404, żeby wyłapać brakujące części paczki). */
function serwuj(katalog) {
  const typy = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".webmanifest": "application/manifest+json", ".ttf": "font/ttf", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".bin": "application/octet-stream" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(katalog, p);
    if (!f.startsWith(katalog)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      if (path.extname(p)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "content-type": typy[".html"] }); fs.createReadStream(path.join(katalog, "index.html")).pipe(res); return;
    }
    res.writeHead(200, { "content-type": typy[path.extname(f).toLowerCase()] ?? "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, zamknij: () => srv.close() })));
}

// Szum, który nie jest błędem gry (autoodtwarzanie dźwięku przed dotknięciem, brak GPU w headless itp.).
const SZUM = [
  /favicon/i,
  /play\(\) (request|failed)|NotAllowedError|user didn't interact|AudioContext was not allowed/i,
  /GPU stall due to ReadPixels|GL_CLOSE_PATH_NV|WebGL: too many errors|Automatic fallback to software WebGL/i,
  /Download the React DevTools/i,
];
const zaszumione = (t) => SZUM.some((r) => r.test(t));

const MIESIACE = "stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia";
const RE_DZIS = new RegExp(`(poniedziałek|wtorek|środa|czwartek|piątek|sobota|niedziela),? (\\d{1,2}) (${MIESIACE}) (20\\d\\d)\\b`, "i");
const RE_DATA = new RegExp(`\\b(\\d{1,2}) (${MIESIACE}) (20\\d\\d)\\b`, "i");

async function testProfilu(przegl, url, profil, pelny) {
  const wynik = { profil, kroki: [], bledy: [], ostrzezenia: [] }; wyniki.push(wynik); // od razu na liście — przy przekroczeniu limitu raport ma kroki cząstkowe
  const kat = path.join(WYJ, profil); fs.mkdirSync(kat, { recursive: true });
  const kontekst = await przegl.newContext({ ...PROFILE_DEF[profil], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  const strona = await kontekst.newPage();
  if (process.env.DZ_E2E_CPU) { const cdp = await kontekst.newCDPSession(strona); await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.DZ_E2E_CPU) }); } // pomiar na wolnym telefonie (np. 4 = SE2), domyślnie bez spowolnienia
  let krokNazwa = "start", padla = false;
  const zrodlo = new URL(url).origin;
  strona.on("pageerror", (e) => wynik.bledy.push({ krok: krokNazwa, tekst: `wyjątek: ${e.message}\n${(e.stack ?? "").split("\n").slice(1, 5).join("\n")}` }));
  strona.on("console", (m) => { if (m.type() === "error" && /Failed to load resource: the server responded with a status of 50[234]/.test(m.text())) return; if (m.type() === "error" && !zaszumione(m.text())) wynik.bledy.push({ krok: krokNazwa, tekst: `console.error: ${m.text().slice(0, 500)}` }); });
  strona.on("crash", () => { padla = true; }); strona.on("crash", () => { let oom = ""; try { const d = require("child_process").execSync("dmesg 2>/dev/null | tail -40", { encoding: "utf8" }); const ost = d.split("\n").filter((x) => /out of memory: Killed process \d+ \(chrome/.test(x)).pop(); if (ost) oom = ` · OOM-KILLER systemu (dmesg: ${ost.trim().slice(0, 140)}) — to wina maszyny testowej, nie gry; powtórz test przy wolnej pamięci`; } catch { /* brak dmesg */ } wynik.bledy.push({ krok: krokNazwa, oom: !!oom, tekst: `awaria karty przeglądarki (Page crashed) — pamięć albo WebGL; maszyna: wolne ${Math.round(os.freemem() / 1048576)} MB, obciążenie ${os.loadavg()[0].toFixed(1)}${oom}` }); });
  strona.on("dialog", (d) => { wynik.ostrzezenia.push({ krok: krokNazwa, tekst: `okno dialogowe: ${d.message().slice(0, 200)}` }); d.accept().catch(() => {}); });
  strona.on("requestfailed", (r) => { const u = r.url(); if (u.startsWith(zrodlo) && !/\.(mp3|ogg|wav)(\?|$)/.test(u) && !/net::ERR_ABORTED/.test(r.failure()?.errorText ?? "")) wynik.bledy.push({ krok: krokNazwa, tekst: `nieudane żądanie: ${u.slice(zrodlo.length)} (${r.failure()?.errorText})` }); });
  // 502/503/504 = chwilowa niedostępność hostingu (GitHub Pages) — sprawdzane ponownie na końcu; błąd tylko, gdy plik dalej nie przychodzi
  const serwer5xx = new Map();
  strona.on("response", (r) => { const u = r.url(); if (!u.startsWith(zrodlo) || r.status() < 400 || /favicon/.test(u)) return; if ([502, 503, 504].includes(r.status())) { if (!serwer5xx.has(u)) serwer5xx.set(u, { krok: krokNazwa, status: r.status() }); return; } wynik.bledy.push({ krok: krokNazwa, tekst: `HTTP ${r.status()}: ${u.slice(zrodlo.length)}` }); });

  let nrZrzutu = 0;
  const zrzut = async (nazwa) => { const f = path.join(kat, `${String(++nrZrzutu).padStart(2, "0")}-${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`); await strona.screenshot({ path: f, timeout: T(15000) }).catch(() => {}); return f; };
  const naMenuStartowym = async () => (await strona.getByText("Nowa kariera").first().isVisible().catch(() => false)) && !(await strona.getByText(/^Więcej$/).last().isVisible().catch(() => false));
  const krok = async (nazwa, f, { wymagaGry = true } = {}) => {
    if (padla) { wynik.kroki.push({ nazwa, ok: false, ms: 0, uwagi: "pominięty — karta przeglądarki padła wcześniej" }); return false; }
    krokNazwa = nazwa; const t = Date.now(); const przed = wynik.bledy.length;
    try {
      const uw = await f();
      await strona.waitForTimeout(300);
      if (wymagaGry && (await naMenuStartowym())) throw new Error("gra wróciła do menu startowego (wyrzuciło z kariery)");
      const z = await zrzut(nazwa);
      const mb = await strona.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)).catch(() => 0); // sterta JS (iOS ubija karty ~1–1,5 GB)
      wynik.kroki.push({ nazwa, ok: wynik.bledy.length === przed, ms: Date.now() - t, uwagi: [uw, mb ? `JS ${mb} MB` : ""].filter(Boolean).join(" · ") || undefined, zrzut: z, pamiecMB: mb || undefined });
      return true;
    } catch (e) {
      const z = await zrzut(`BLAD-${nazwa}`);
      const linie = String(e.message).split("\n").map((x) => x.replace(/\x1b\[[0-9;]*m/g, "").trim()).filter(Boolean);
      const powod = linie.filter((x) => /intercepts|not visible|detached|outside/.test(x)).slice(-1)[0];
      const tekst = (linie[0] + (powod ? ` — ${powod}` : "")).slice(0, 400);
      wynik.kroki.push({ nazwa, ok: false, ms: Date.now() - t, uwagi: tekst, zrzut: z });
      wynik.bledy.push({ krok: nazwa, tekst: `krok nieudany: ${tekst}` });
      return false;
    }
  };
  // nakładki (samouczek, prezentacje, konferencje, komunikaty) zasłaniają ekran
  const zamknijNakladki = async () => {
    for (let i = 0; i < 6; i++) {
      const sam = strona.getByText("Pomiń samouczek").first();
      if (await sam.isVisible().catch(() => false)) { await sam.click({ timeout: T(3000) }).catch(() => {}); await strona.waitForTimeout(300); continue; }
      const konf = strona.getByText(/^Odmów dalszych odpowiedzi/).first();
      if (await konf.isVisible().catch(() => false)) { await konf.click({ timeout: T(3000) }).catch(() => {}); await strona.waitForTimeout(400); continue; }
      const n = strona.getByText(/^(Zamknij|Rozumiem|OK|✕|Zaczynamy!)$/).last();
      if (!(await n.isVisible().catch(() => false))) return;
      await n.click({ timeout: T(3000) }).catch(() => {}); await strona.waitForTimeout(300);
    }
  };
  // kliknięcie odporne na chwilowe zasłonięcie (animacje, nakładki, wolna maszyna): do 3 prób po 15 s
  const klik = async (l) => {
    for (let i = 0; ; i++) {
      try { await l.scrollIntoViewIfNeeded({ timeout: T(10000) }).catch(() => {}); await l.click({ timeout: T(15000) }); return; }
      catch (e) { if (i >= 2) throw e; await strona.keyboard.press("Escape").catch(() => {}); await zamknijNakladki(); await strona.waitForTimeout(1500); }
    }
  };
  const kliknij = async (re, timeout = T(15000)) => { await zamknijNakladki(); const l = strona.getByText(re).first(); await l.waitFor({ state: "visible", timeout }); await klik(l); await strona.waitForTimeout(400); };
  const zakladka = async (z) => {
    await zamknijNakladki();
    const l = strona.getByText(new RegExp(`^${z}$`)).last(); await l.waitFor({ state: "visible", timeout: T(15000) });
    await klik(l);
    await strona.waitForTimeout(500);
  };
  // pozycja menu „Więcej” — zawsze od listy (otwarta wcześniej pozycja zostaje po przełączeniu zakładek)
  const wiecej = async (re) => {
    await zakladka("Więcej");
    for (let i = 0; i < 3; i++) { const w = strona.getByText(/^Wstecz$/).first(); if (!(await w.isVisible().catch(() => false))) break; await w.click({ timeout: T(5000) }).catch(() => {}); await strona.waitForTimeout(500); }
    await kliknij(re);
  };
  const czekajNaTekst = async (re, timeout = T(20000)) => { await strona.getByText(re).first().waitFor({ state: "visible", timeout }); };
  const sygnatura = async () => { const t = await strona.innerText("body").catch(() => ""); const d = RE_DZIS.exec(t) ?? RE_DATA.exec(t); return d ? d[0].toLowerCase() : null; }; // dzisiejsza data gry (z dniem tygodnia), inaczej pierwsza na ekranie

  // Rozgrywa mecz, jeśli jest otwarty ekran meczu: Rozpocznij → Dograj do końca → Zakończ i zapisz.
  const dograjMecz = async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 150000) {
      const zak = strona.getByText(/^✅ Zakończ i zapisz wynik/).first();
      if (await zak.isVisible().catch(() => false)) { await klik(zak); await strona.waitForTimeout(1200); await zamknijNakladki(); return true; }
      for (const re of [/^⏭⏭ Dograj do końca/, /^▶ Rozpocznij mecz/, /^(▶ )?Wznów/]) {
        const b = strona.getByText(re).first();
        if (await b.isVisible().catch(() => false)) { await b.click({ timeout: T(8000) }).catch(() => {}); await strona.waitForTimeout(800); break; }
      }
      await strona.waitForTimeout(700);
    }
    throw new Error("mecz nie dobiegł końca w 150 s (brak „Zakończ i zapisz wynik”)");
  };

  // ——— 1. Start i nowa kariera ———
  const tStart = Date.now();
  await krok("menu startowe", async () => { await strona.goto(url, { waitUntil: "load", timeout: T(120000) }); await czekajNaTekst("Nowa kariera", 90000); return `${Date.now() - tStart} ms do menu`; }, { wymagaGry: false });
  if (!wynik.kroki.at(-1).ok && !(await strona.getByText("Nowa kariera").first().isVisible().catch(() => false))) { await kontekst.close(); return wynik; }
  if (NUMER_WERSJI) await krok("numer wersji w menu", async () => {
    const t = await strona.innerText("body").catch(() => "");
    const m = /Wersja (\d+\.\d+(?:\.\d+)?)/.exec(t);
    if (!m) throw new Error(`brak „Wersja ${NUMER_WERSJI}” w stopce menu`);
    if (m[1] !== NUMER_WERSJI) throw new Error(`menu pokazuje „Wersja ${m[1]}”, a wersja.json ma ${NUMER_WERSJI}`);
    return `Wersja ${m[1]} = wersja.json`;
  }, { wymagaGry: false });
  await krok("nowa kariera — wybór ligi", async () => { await kliknij("Nowa kariera"); await czekajNaTekst("PKO BP Ekstraklasa", 60000); }, { wymagaGry: false });
  const okStart = await krok("start kariery", async () => {
    if (pelny) await kliknij("PKO BP Ekstraklasa");
    else {
      await kliknij(/^Pomorskie$/); await strona.waitForTimeout(800);
      const kl = strona.getByText(/^Klasa okręgowa|^Klasa A/).first(); if (await kl.isVisible().catch(() => false)) await klik(kl); else await klik(strona.getByText("›").nth(2));
      await strona.waitForTimeout(800);
      const gr = strona.getByText(/Grupa \d|Grupa$/).last(); // „Wybierz grupę” (kilka grup na szczeblu)
      if (await gr.isVisible().catch(() => false)) await klik(gr);
    }
    const w = strona.getByText("Wybierz ›"); await w.first().waitFor({ timeout: T(60000) });
    if (process.env.DZ_E2E_CZASY) await strona.evaluate(() => { globalThis.__dzCzasyMigracji = {}; });
    if (process.env.DZ_E2E_TYLKO_START) await strona.evaluate(() => { globalThis.__dzDlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__dzDlugie.push(Math.round(e.duration)); }).observe({ type: "longtask" }); } catch { /* brak longtask */ } });
    const n = await w.count(); const tKlub = Date.now(); await klik(w.nth(Math.min(3, n - 1)));
    await czekajNaTekst(/^Więcej$/, 90000); const msKariera = Date.now() - tKlub; await zamknijNakladki();
    if (process.env.DZ_E2E_CZASY) { await strona.waitForTimeout(T(8000)); const c = await strona.evaluate(() => globalThis.__dzCzasyMigracji); console.log("CZASY " + JSON.stringify(Object.entries(c ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 12))); } // pomiar kroków przygotowania nowej kariery
    if (process.env.DZ_E2E_TYLKO_START) { const d0 = await strona.evaluate(() => globalThis.__dzDlugie.length); await strona.waitForTimeout(T(8000)); const d = await strona.evaluate(() => globalThis.__dzDlugie); const po = d.slice(d0); console.log(`START klub→kariera ${msKariera} ms · długie zadania do „Więcej”: ${d.slice(0, d0).length} (maks. ${Math.max(0, ...d.slice(0, d0))} ms) · po „Więcej” 8 s: ${po.length} (maks. ${Math.max(0, ...po)} ms)`); } // pomiar startu kariery (sesja 2, B5)
    return `${n} klubów do wyboru · klub → kariera ${msKariera} ms`;
  });
  if (!okStart || process.env.DZ_E2E_TYLKO_START) { await kontekst.close(); return wynik; }

  // ——— 2. Dni gry z meczem ———
  let mecze = 0, dni = 0, przewiniete = false, zaslon = 0;
  await krok(`gra: ${pelny ? DNI : 4} dni z meczem`, async () => {
    await zakladka("Klub");
    if (pelny) { const um = strona.getByText("✔ Umów").first(); if (await um.isVisible().catch(() => false)) { await um.scrollIntoViewIfNeeded().catch(() => {}); await um.click({ timeout: T(8000) }).catch(() => {}); await strona.waitForTimeout(500); } }
    const cel = pelny ? DNI : 4;
    const dataPrzed = await sygnatura();
    for (let i = 0; i < cel + 40 && (dni < cel || (pelny && mecze === 0)); i++) {
      await zamknijNakladki();
      if (await strona.getByText(/^(⏭⏭ Dograj do końca|▶ Rozpocznij mecz|✅ Zakończ i zapisz wynik)/).first().isVisible().catch(() => false)) { await dograjMecz(); mecze++; continue; }
      if (pelny && dni >= cel && mecze === 0 && !przewiniete) {
        const p = strona.getByText(/^⏩ Do startu rozgrywek/).first();
        if (await p.isVisible().catch(() => false)) { await klik(p); przewiniete = true; await strona.waitForTimeout(1500); continue; }
      }
      const b = strona.getByText(/^(⚽ Rozegraj mecz|🏆 Rozegraj mecz pucharowy|⭐ Rozegraj mecz europejski|🤝 Sparing dziś|📺 Sparing na żywo|Dalej ›)/).first();
      if (!(await b.isVisible().catch(() => false))) {
        // 2.1.5: część danych świata dochodzi po wyborze klubu (paczka startowa mniejsza) — na żywej stronie przy pierwszym wejściu
        // ekran Klub pokazuje chwilę kółko ładowania; czekamy na niego (do 60 s), zamykając samouczek, zanim uznamy brak przycisku
        await zakladka("Klub").catch(() => {});
        for (const t0 = Date.now(); Date.now() - t0 < 60000 && !(await b.isVisible().catch(() => false)); await strona.waitForTimeout(500)) await zamknijNakladki().catch(() => {});
        if (!(await b.isVisible().catch(() => false))) throw new Error(`brak przycisku „Dalej” (dzień ${dni}, 60 s)`);
      }
      const t = (await b.innerText()).trim();
      await b.scrollIntoViewIfNeeded().catch(() => {});
      try { await b.click({ timeout: T(10000) }); } catch (e) { // coś zasłoniło przycisk (nakładka, animacja) — zamykamy i próbujemy jeszcze raz
        if (++zaslon > 5) throw e; await strona.keyboard.press("Escape").catch(() => {}); await zamknijNakladki(); await strona.waitForTimeout(1000); continue;
      }
      await strona.waitForTimeout(700);
      if (/Rozegraj|Sparing/.test(t)) { await strona.waitForTimeout(800); if (await strona.getByText(/^(▶ Rozpocznij mecz|⏭⏭ Dograj do końca|✅ Zakończ i zapisz wynik)/).first().isVisible().catch(() => false)) { await dograjMecz(); mecze++; } else if (/Rozegraj/.test(t)) mecze++; }
      else dni++;
      if (await naMenuStartowym()) throw new Error(`po kliknięciu „${t}” gra wróciła do menu startowego`);
    }
    await zakladka("Klub"); await zamknijNakladki();
    const dataPo = await sygnatura();
    if (pelny && mecze === 0) throw new Error(`w ${dni} dniach nie rozegrano żadnego meczu`);
    if (dataPrzed && dataPo && dataPrzed === dataPo) throw new Error(`data w grze nie zmieniła się (${dataPo})`);
    return `dni: ${dni}${przewiniete ? " + przewinięcie do startu rozgrywek" : ""}, mecze: ${mecze}, ${dataPrzed} → ${dataPo}`;
  });

  // ——— 3. Zapis i wczytanie (prawdziwy autozapis gry, przeładowanie strony) ———
  if (pelny) {
    await krok("zapis → przeładowanie → Kontynuuj karierę", async () => {
      await zakladka("Klub"); await zamknijNakladki();
      const przed = await sygnatura();
      await strona.waitForTimeout(4000); // autozapis gry po 1,5 s spokoju + zapis IndexedDB
      await strona.reload({ waitUntil: "load", timeout: T(120000) });
      // Po przeładowaniu W TRAKCIE kariery gra sama wznawia karierę (src/ui/stabilnosc/wznowienie.ts, „Wznawianie kariery…” →
      // ta sama zakładka) — menu z „Kontynuuj karierę” mignie wtedy tylko pod kurtyną przejścia (~0,4 s). Dawniej test czekał na to
      // mignięcie i klikał znikający przycisk (zaliczał dopiero przez Esc → menu po 15 s); od 1.6.4 skrypty startowe ładują się po
      // zdarzeniu „load” i mignięcie przestało trafiać w okno testu. Teraz: stan USTALONY — kariera (wznowienie) albo menu
      // (przycisk widoczny ≥ 1,5 s bez „Wznawianie”), potem data gry; ścieżkę menu („Kontynuuj karierę”) sprawdzamy osobno niżej.
      // którykolwiek WIDOCZNY element (nie tylko .first()/.last() — ukryty duplikat zakładki albo okna pod obciążeniem dawał 90 s czekania)
      const widoczny = (re) => ({ isVisible: async () => { for (const l of await strona.getByText(re).all().catch(() => [])) if (await l.isVisible().catch(() => false)) return true; return false; } });
      const wiecejL = widoczny(/^Więcej$/), kontL = widoczny("Kontynuuj karierę"), wznL = widoczny(/^Wznawianie kariery/);
      let sposob = null, kontOd = 0;
      for (const t0 = Date.now(); !sposob && Date.now() - t0 < T(90000); await strona.waitForTimeout(250)) {
        if (await wiecejL.isVisible().catch(() => false) && !(await kontL.isVisible().catch(() => false))) sposob = "wznowienie";
        else if (await kontL.isVisible().catch(() => false) && !(await wznL.isVisible().catch(() => false))) { kontOd ||= Date.now(); if (Date.now() - kontOd > 1500) sposob = "menu"; }
        else kontOd = 0;
      }
      if (!sposob) throw new Error("po przeładowaniu ani wznowienia kariery, ani „Kontynuuj karierę” w menu (90 s)");
      // „menu”: klikamy „Kontynuuj karierę”, ALE na wolnym urządzeniu gra może w tym czasie sama wznowić karierę (menu znika) —
      // wtedy zamiast czekać na znikający przycisk przyjmujemy wznowienie (i tak dalej sprawdzamy tę samą datę)
      if (sposob === "menu") for (const t0 = Date.now(); ; await strona.waitForTimeout(250)) {
        if (await wiecejL.isVisible() && !(await kontL.isVisible())) break;
        let k = false; for (const l of await strona.getByText("Kontynuuj karierę").all().catch(() => [])) if (await l.isVisible().catch(() => false)) { await klik(l).catch(() => {}); k = true; break; }
        if (Date.now() - t0 > T(90000)) throw new Error("„Kontynuuj karierę” w menu nie wczytuje kariery (90 s)");
        if (k) await strona.waitForTimeout(1000);
      }
      await czekajNaTekst(/^Więcej$/, 90000); await zamknijNakladki(); await zakladka("Klub");
      let po = await sygnatura();
      for (const t0 = Date.now(); !po && Date.now() - t0 < 60000; ) { await strona.waitForTimeout(500); await zamknijNakladki().catch(() => {}); po = await sygnatura(); }
      if (!po) throw new Error("po wczytaniu brak daty gry na ekranie Klub");
      if (przed && po !== przed) throw new Error(`wczytany zapis z innego dnia: przed ${przed}, po ${po}`);
      // menu główne → „Kontynuuj karierę” (Esc na zakładce Klub = wyjście do menu, jak „‹ Menu”)
      if (sposob === "wznowienie") {
        await strona.waitForTimeout(1500); await strona.keyboard.press("Escape");
        // od 2.1.18 wyjście do menu pyta „Wyjść do menu głównego?” → „Wyjdź”
        // okno „Wyjść do menu głównego?” bywa pod obciążeniem po kilku sekundach — czekamy dłużej i klikamy widoczny przycisk
        for (const t0 = Date.now(); Date.now() - t0 < T(15000); await strona.waitForTimeout(250)) {
          if (await kontL.isVisible()) break;
          let klikniete = false; for (const l of await strona.getByText(/^Wyjdź$/).all().catch(() => [])) if (await l.isVisible().catch(() => false)) { await klik(l); klikniete = true; break; }
          if (klikniete) break;
        }
        await czekajNaTekst("Kontynuuj karierę", 30000); await strona.waitForTimeout(1000);
        await kliknij("Kontynuuj karierę", 60000);
        await czekajNaTekst(/^Więcej$/, 90000); await zamknijNakladki(); await zakladka("Klub");
        const po2 = await sygnatura();
        if (przed && po2 !== przed) throw new Error(`„Kontynuuj karierę” wczytało inny dzień: przed ${przed}, po ${po2}`);
      }
      // czarna skrzynka (src/ui/stabilnosc/czarnaSkrzynka.ts): zwykłe przeładowanie ≠ awaria; „awaria” = strona zginęła na ekranie
      const r = await strona.evaluate(() => window.__dzSkrzynka?.ostatniRestart?.() ?? null).catch(() => null);
      if (r && r.przyczyna === "awaria") throw new Error(`czarna skrzynka: przeładowanie zapisane jako awaria (${r.opis})`);
      return `data ${po} · ${sposob === "wznowienie" ? "wznowienie automatyczne + menu → Kontynuuj" : "menu → Kontynuuj"}${r ? ` · restart: ${r.przyczyna}` : ""}`;
    }, { wymagaGry: false });
  }

  // ——— 4. Kluczowe ekrany ———
  await krok("ekran: Klub", async () => { await zakladka("Klub"); await czekajNaTekst(/FINANSE|Finanse/); });
  await krok("ekran: Terminarz", async () => { await zakladka("Mecze"); await czekajNaTekst(/kolejka|Kolejka|KOLEJKA/); });
  await krok("ekran: Kadra", async () => { await zakladka("Skład"); await kliknij(/^(👥 )?Kadra$/); await czekajNaTekst(/\b(BR|OBR|POM|NAP)\b/); });
  // 2.1.24 (sesja 2): kliknięcie zawodnika na liście kadry otwiera jego profil i NIE cofa do menu startowego (zgłoszenie z audytu)
  await krok("kadra → kliknięcie zawodnika (profil, bez powrotu do menu)", async () => {
    await zakladka("Skład"); await kliknij(/^(👥 )?Kadra$/); await czekajNaTekst(/\b(BR|OBR|POM|NAP)\b/);
    const w = strona.getByText(/^(BR|OBR|POM|NAP)$/).nth(1); await klik(w); await strona.waitForTimeout(T(2500));
    if (await naMenuStartowym()) throw new Error("kliknięcie zawodnika cofnęło grę do menu startowego");
    const t = (await strona.innerText("body").catch(() => "")).replace(/\s+/g, " ");
    await zamknijNakladki(); await strona.keyboard.press("Escape").catch(() => {}); await strona.waitForTimeout(600);
    return /Kariera jest zapisana i gra działa dalej/.test(t) ? "granica błędu" : "gra dalej w karierze (bez powrotu do menu)";
  });
  await krok("ekran: Taktyka", async () => { await zakladka("Skład"); await kliknij(/^(📋 )?Taktyka$/); await czekajNaTekst(/Ustawienie|Formacja|formacja|1-4-|4-4-2|4-3-3|4-2-3-1/); });
  await krok("ekran: Transfery", async () => { await zakladka("Transfery"); await strona.waitForTimeout(800); });
  await krok("ekran: Tabela", async () => { await zakladka("Tabela"); await czekajNaTekst(/pkt|Pkt|PKT|M\b/); });
  await krok("ekran: Reprezentacje", async () => {
    await wiecej(/^Reprezentacje$/);
    await czekajNaTekst(/Kadry|Terminarz|Powołani|Ranking/, 45000);
  });
  await krok("ekran: Więcej → powrót do Klub", async () => { await zakladka("Więcej"); await zakladka("Klub"); await czekajNaTekst(/FINANSE|Finanse/); });
  // Stadion 3D na obu profilach; na Androidzie dwa razy (wejście → wyjście → wejście): odmontowanie sceny w trakcie kompilacji
  // shaderów nie może rzucić wyjątku („isReady”), a konteksty WebGL muszą być zwalniane
  for (const runda of pelny ? [1] : [1, 2]) await krok(`ekran: Stadion 3D (Mój klub)${runda > 1 ? ` — ponownie` : ""}`, async () => {
    if (runda > 1) { await strona.keyboard.press("Escape").catch(() => {}); await strona.waitForTimeout(800); await zakladka("Klub"); await strona.waitForTimeout(1500); }
    const n0 = await strona.locator("canvas").count(); // płótna spoza stadionu (np. nagłówek) nie liczą się
    await wiecej(/^Mój klub$/);
    const nag = strona.getByText("🏟 Stadion z lotu ptaka").first();
    await nag.waitFor({ state: "attached", timeout: T(30000) }); await nag.scrollIntoViewIfNeeded({ timeout: T(15000) });
    await strona.waitForTimeout(1500);
    const webgl = await strona.evaluate(() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } });
    if (!webgl) { wynik.ostrzezenia.push({ krok: krokNazwa, tekst: "brak WebGL w przeglądarce testowej — sprawdzony plan 2D" }); return "bez WebGL"; }
    let n = 0; const t0 = Date.now();
    while (Date.now() - t0 < 30000) { n = await strona.locator("canvas").count() - n0; if (n > 0) break; await strona.waitForTimeout(700); }
    if (!n) throw new Error("stadion 3D nie narysował się w 30 s (brak nowego <canvas>)");
    await strona.waitForTimeout(1500);
    const wym = await strona.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => `${c.width}×${c.height}`).join(", "));
    const d = await strona.evaluate(() => ({ w: window.__dzWebgl?.diag, k: window.__dzKompilacja, j: window.__dzAutoJakosc?.decyzja })).catch(() => ({}));
    if (d.k && d.k.wToku > 3) throw new Error(`zawieszone kompilacje shaderów w tle: ${d.k.wToku}`);
    return `canvas: ${wym}${d.w ? ` · WebGL żywe ${d.w.zywe}/${d.w.limit}` : ""}${d.k ? ` · kompilacje ${d.k.kompilacje} (bez KHR ${d.k.bezRozszerzenia}, w toku ${d.k.wToku})` : ""}${d.j ? ` · grafika ${d.j}` : ""}`;
  });
  await strona.goto("about:blank").catch(() => {}); // zatrzymanie renderowania 3D przed zamknięciem
  await kontekst.close();
  for (const [u, o] of serwer5xx) {
    let kod = "";
    for (let i = 0; i < 3 && kod !== "200"; i++) { try { kod = require("child_process").execSync(`curl -s -o /dev/null -w "%{http_code}" --max-time 30 ${JSON.stringify(u)}`, { encoding: "utf8" }).trim(); } catch { kod = "błąd"; } if (kod !== "200") await new Promise((z) => setTimeout(z, 3000)); }
    if (kod === "200") wynik.ostrzezenia.push({ krok: o.krok, tekst: `chwilowe HTTP ${o.status} hostingu, ponownie 200: ${u.slice(zrodlo.length)}` });
    else wynik.bledy.push({ krok: o.krok, tekst: `HTTP ${o.status}: ${u.slice(zrodlo.length)} (ponownie: ${kod})` });
  }
  return wynik;
}

function wypiszRaport(uwaga) {
  let bledow = 0;
  const linie = [];
  for (const w of wyniki) {
    linie.push(`  [${w.profil}]`);
    for (const k of w.kroki) linie.push(`   ${k.ok ? "✔" : "✘"} ${k.nazwa} (${(k.ms / 1000).toFixed(1)} s)${k.uwagi ? ` — ${k.uwagi}` : ""}`);
    // ten sam błąd z wielu kroków raportujemy raz
    const unik = new Map(); for (const b of w.bledy) { const kl = b.tekst.split("\n")[0]; if (!unik.has(kl)) unik.set(kl, b); }
    for (const b of unik.values()) linie.push(`   ✘ BŁĄD [${b.krok}] ${b.tekst.split("\n")[0].slice(0, 300)}`);
    for (const o of w.ostrzezenia.slice(0, 5)) linie.push(`   ⚠ [${o.krok}] ${o.tekst.slice(0, 200)}`);
    bledow += unik.size;
  }
  fs.writeFileSync(path.join(WYJ, "raport.json"), JSON.stringify({ url, uwaga, czasS: Math.round((Date.now() - start) / 1000), bledow, wyniki }, null, 1));
  console.log(`E2E ${url} — ${uwaga ? `${uwaga}, ` : ""}${bledow ? `BŁĘDY: ${bledow}` : uwaga ? "" : "OK"} (${Math.round((Date.now() - start) / 1000)} s, zrzuty: ${WYJ})`);
  console.log(linie.join("\n"));

  return bledow;
}

const start = Date.now();
let serwer, url = URL_ARG;
if (!url) {
  const k = path.resolve(KATALOG || path.join(path.dirname(new URL(import.meta.url).pathname), "..", "..", "..", "strona"));
  if (!fs.existsSync(path.join(k, "index.html"))) { console.error(`Brak zbudowanej strony: ${k}/index.html`); process.exit(2); }
  serwer = await serwuj(k); url = serwer.url;
}
const przegl = await chromium.launch({ headless: true, args: ["--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
const straznik = setTimeout(() => { wypiszRaport(`PRZEKROCZONO LIMIT ${LIMIT_MIN} min`); process.exit(3); }, LIMIT_MIN * 60000);
const wyniki = [];
try {
  for (const [i, p] of PROFILE.entries()) {
    if (!PROFILE_DEF[p]) { console.error(`nieznany profil: ${p}`); continue; }
    await testProfilu(przegl, url, p, i === 0);
  }
} finally { clearTimeout(straznik); await przegl.close().catch(() => {}); serwer?.zamknij(); }

process.exit(wypiszRaport() ? 1 : 0);
