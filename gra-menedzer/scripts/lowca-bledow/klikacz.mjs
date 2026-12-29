#!/usr/bin/env node
// ŁOWCA BŁĘDÓW — KLIKACZ: Playwright przechodzi wszystkie ekrany kariery z wstrzykniętego zapisu (z kariery.ts — klasa C,
// IV liga, II liga, Ekstraklasa, UEFA, selekcjoner) na profilach telefonów (iPhone, słaby Android z CPU ×4) i szuka:
//  • wyjątków strony, console.error, awarii karty, nieudanych żądań;
//  • NaN / undefined / null / [object Object] / „${” i błędnej odmiany w tekście ekranu (korektor.ts — te same reguły co w silniku);
//  • przycisków bez reakcji (klik nie zmienia DOM, nie otwiera okna, nie zmienia stylu) — z pominięciem przycisków zmieniających stan;
//  • wolnych ekranów (otwarcie > 4 s na profilu telefonu), zawieszeń „Dalej” i meczu (limit czasu), wzrostu sterty JS;
//  • zapisu i wczytania w przeglądarce (autozapis → przeładowanie → ta sama data i klub).
// Nawigacja i podzakładki — wspólne z audytem przewijania (scripts/przewijanie/wykrywacz.mjs → znajdzPodzakladki).
//   node scripts/lowca-bledow/klikacz.mjs --katalog <strona> --zapisy a.json,b.json [--profile iphone,android-slaby]
//        [--wyjscie K] [--dni 10] [--bez-przyciskow] [--z-3d] [--tylko "Klub,Więcej › Puchar"]
import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import os from "node:os";
import { PROFILE, kontekstProfilu, wybierzProfile } from "../studio-grafiki/profile.mjs";
import { znajdzPodzakladki } from "../przewijanie/wykrywacz.mjs";
import { tsImport } from "tsx/esm/api";
const { sprawdzTekst } = await tsImport("./korektor.ts", import.meta.url);
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : d; };
const KATALOG = path.resolve(arg("--katalog", path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../strona")));
const WY = path.resolve(arg("--wyjscie", path.join(fs.existsSync(SCR) ? SCR : os.tmpdir(), "lowca", "klikacz"))); fs.mkdirSync(WY, { recursive: true });
const ZAPISY = (arg("--zapisy", "") || "").split(",").filter(Boolean);
const PROF = wybierzProfile(arg("--profile"), ["iphone", "android-slaby"]);
const DNI = Number(arg("--dni", "10"));
const PRZYCISKI = !process.argv.includes("--bez-przyciskow");
const Z3D = process.argv.includes("--z-3d");
const TYLKO = arg("--tylko") ? new RegExp(arg("--tylko"), "i") : null;
const LIMIT_EKRANU = Number(arg("--limit-ekranu", "4000"));
if (!ZAPISY.length) { console.error("Podaj --zapisy (pliki JSON z kariery.ts)"); process.exit(2); }

const ZAKAZ = /^(‹|←|✕|×|Dalej|Menu|Nowa|Zapisz|Sprzedaj|Kup|Zwolnij|Usuń|Graj|Rozpocznij|Podpisz|Przyjmij|Odrzuć|Zatrudnij|Wyślij|Złóż|Zamów|Akceptuj|Wycofaj|Anuluj|Rozwiąż|Przedłuż|Wczytaj|Eksport|Import|Kopiuj|Wklej|Odejdź|Zakończ|Potwierdź|Zgłoś|Opłać|Zarejestruj|Zrób|Wstecz|Zamknij|Pomiń|OK|Rozumiem|Przewiń|Wypożycz|Negocjuj|Oferta|Obserwuj|Zagraj|Symuluj|Zasymuluj|Losuj|Nagraj|Odtwórz|Stop|Pobierz|Udostępnij|Zbuduj|Rozbuduj|Wynajmij|Włącz|Wyłącz|Resetuj|Przywróć|Kontynuuj|Zacznij|Start|Dodaj|Rezygn|Sprzedaż|Rozwiąz|Odwołaj|Zerwij|Wypowiedz|Umów|Zwolnienie|Transfer|Licytuj|Podnieś|Obniż|Zmień|Zmiana|Ustaw|Wybierz|\+|−|-|⚡|💾|▶|⏩|⏸|⏭|🔊|🔇|🎙|✔|✅|❌|🗑)/;
const WPISY_WIECEJ = ["Trening", "Akademia", "Sztab", "Stroje", "Album kart", "Zdjęcia drużyny", "Finanse", "Muzyka", "Głosy", "Historia transferów", "Życie klubu", "Sprawy związkowe", "Sponsorzy", "Murawa", "Sklep kibica", "Dziennik kariery", "Muzeum klubu", "Mój klub", "Kariera trenera", "Puchar", "Przepisy i regulaminy", "Reprezentacje", "Wszystkie ligi", "Encyklopedia", "Gra wieloosobowa"];
const SZUM = [/favicon/i, /play\(\) (request|failed)|NotAllowedError|AudioContext/i, /GPU stall|GL_CLOSE_PATH_NV|WebGL: too many errors|fallback to software WebGL/i, /React DevTools/i];

function serwuj(k) {
  const typy = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".webmanifest": "application/manifest+json", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".ttf": "font/ttf", ".woff2": "font/woff2", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".bin": "application/octet-stream" };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent((q.url ?? "/").split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(k, p);
    if (!f.startsWith(k) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": typy[path.extname(f).toLowerCase()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, zamknij: () => srv.close() })));
}

const serwer = await serwuj(KATALOG);
const wynik = { katalog: KATALOG, czas: new Date().toISOString(), przebiegi: [] };
const zapiszWynik = () => fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));

for (const plik of ZAPISY) for (const prof of PROF) {
  const nazwaZap = path.basename(plik, ".json");
  const tekstZapisu = fs.readFileSync(plik, "utf8");
  const stan = JSON.parse(tekstZapisu);
  const P = { zapis: nazwaZap, profil: prof, klub: stan.kluby[stan.mojKlub]?.nazwa, ekrany: [], bledy: [], tekst: [], martwe: [], wolne: [], gra: null, wczytanie: null, pamiec: [] };
  wynik.przebiegi.push(P);
  const kat = path.join(WY, `${nazwaZap}__${prof}`); fs.mkdirSync(kat, { recursive: true });
  const b = await chromium.launch({ args: ["--disable-dev-shm-usage", "--renderer-process-limit=1", ...(Z3D ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--disable-gpu"])] });
  const ctx = await b.newContext({ ...kontekstProfilu(prof), locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  await ctx.addInitScript((z3d) => { try { localStorage.setItem("dz_samouczek", "1"); if (!z3d) localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_animDnia", "0"); } catch {} }, Z3D);
  const p = await ctx.newPage();
  let ekran = "start"; let padla = false;
  p.on("pageerror", (e) => P.bledy.push({ ekran, tekst: `wyjątek: ${e.message.slice(0, 300)} ${(e.stack ?? "").split("\n").slice(1, 4).join(" | ").slice(0, 300)}` }));
  p.on("console", (m) => { if (m.type() === "error" && !SZUM.some((r) => r.test(m.text()))) P.bledy.push({ ekran, tekst: `console.error: ${m.text().slice(0, 400)}` }); });
  p.on("crash", () => { padla = true; P.bledy.push({ ekran, tekst: `awaria karty (wolne ${Math.round(os.freemem() / 1048576)} MB)` }); });
  p.on("dialog", (d) => d.accept().catch(() => {}));
  p.on("requestfailed", (r) => { const u = r.url(); if (u.startsWith(serwer.url) && !/\.(mp3|ogg|wav)/.test(u) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? "")) P.bledy.push({ ekran, tekst: `nieudane żądanie ${u.slice(serwer.url.length)}` }); });
  const cpu = PROFILE[prof]?.cpu;
  const cdp = await ctx.newCDPSession(p);
  const czekaj = (ms) => p.waitForTimeout(ms);
  const tekst = () => p.evaluate(() => document.body.innerText).catch(() => "");
  const okien = () => p.evaluate(() => [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50).length).catch(() => 0);
  const sterta = () => p.evaluate(() => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)).catch(() => 0);
  const zamknijNakladki = async () => {
    for (let i = 0; i < 5; i++) {
      const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!|Odmów dalszych odpowiedzi.*)$/).last();
      if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 2000 }).catch(() => {}); await czekaj(300);
    }
  };
  const klikTekst = async (t, { ostatni = false, timeout = 10000 } = {}) => {
    const re = t instanceof RegExp ? t : new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
    const l = ostatni ? p.getByText(re).last() : p.getByText(re).first();
    await l.waitFor({ state: "attached", timeout }); await l.evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {});
    await l.click({ timeout, force: true }); await czekaj(600);
  };
  const zakladka = async (z) => { await zamknijNakladki(); await klikTekst(z, { ostatni: true }); await czekaj(400); };
  const escAz = async () => { for (let i = 0; i < 5 && (await okien()) > 0; i++) { await p.keyboard.press("Escape").catch(() => {}); await czekaj(400); } };
  const doHubu = async () => { await escAz(); for (let i = 0; i < 3; i++) { await zakladka("Więcej").catch(() => {}); if (/Centrum klubu/i.test(await tekst())) return true; await p.keyboard.press("Escape").catch(() => {}); await czekaj(500); } return /Centrum klubu/i.test(await tekst()); };
  // tekst najwyższej warstwy (okno aria-modal albo cały #root)
  const warstwa = () => p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root"); return w ? w.innerText : ""; }).catch(() => "");
  const widzianeLinie = new Set();
  const badajTekst = async (nazwa) => {
    const t = await warstwa();
    for (const linia of t.split("\n")) {
      const l = linia.trim(); if (l.length < 3 || widzianeLinie.has(l)) continue; widzianeLinie.add(l);
      for (const u of sprawdzTekst(l)) P.tekst.push({ ekran: nazwa, kod: u.kod, waga: u.waga, opis: u.opis, linia: l.slice(0, 220) });
    }
  };
  // martwe przyciski: klik → brak zmiany DOM (tekst + HTML warstwy), liczby okien i przewinięcia
  const sygnatura = () => p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root");
    let h = 0; const s = (w?.outerHTML ?? "") + "|" + o.length + "|" + location.href; for (let i = 0; i < s.length; i += 7) h = (h * 31 + s.charCodeAt(i)) | 0; return `${h}:${s.length}`; }).catch(() => "");
  const kandydaci = () => p.evaluate((zakaz) => {
    const re = new RegExp(zakaz);
    const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root");
    const H = innerHeight; const out = [];
    for (const e of w.querySelectorAll('[role="button"],[tabindex="0"],button,a[href]')) {
      if (e.querySelector('[role="button"],[tabindex="0"],button')) continue; // tylko „liście”
      if (e.getAttribute("aria-disabled") === "true" || e.disabled || e.getAttribute("role") === "tab") continue;
      const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.top < 60 || r.bottom > H - 70) continue;
      const t = (e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
      if (!t || t.length > 60 || re.test(t)) continue;
      if (getComputedStyle(e).cursor !== "pointer" && !e.getAttribute("role")) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2; const naw = document.elementFromPoint(x, y); if (!naw || !(e === naw || e.contains(naw))) continue;
      out.push({ t, x, y });
    }
    const uniq = new Map(); for (const k of out) if (!uniq.has(k.t)) uniq.set(k.t, k);
    return [...uniq.values()].slice(0, 10);
  }, ZAKAZ.source).catch(() => []);
  const badajPrzyciski = async (nazwa, idz) => {
    if (!PRZYCISKI) return;
    const lista = await kandydaci();
    // łatka 1.3: przycisk musi nadal być pod wskazanym punktem — poprzedni klik mógł przełączyć widok wewnątrz ekranu
    // (np. Tabela → „Czyste konta”), a wtedy klik w nieaktualne współrzędne dawał fałszywe „martwe” przyciski
    const naMiejscu = (k) => p.evaluate(({ t, x, y }) => { const n = document.elementFromPoint(x, y); let e = n;
      while (e && !(e.matches?.('[role="button"],[role="switch"],[tabindex="0"],button,a[href]'))) e = e.parentElement;
      return !!e && (e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim() === t; }, k).catch(() => false);
    for (const k of lista) {
      if (!(await naMiejscu(k))) { try { await idz(); } catch { return; } if (!(await naMiejscu(k))) continue; }
      const s0 = await sygnatura(); const ok0 = await okien(); const bl0 = P.bledy.length;
      await p.mouse.click(k.x, k.y).catch(() => {}); await czekaj(900);
      const s1 = await sygnatura();
      if (s1 === s0 && P.bledy.length === bl0) P.martwe.push({ ekran: nazwa, przycisk: k.t });
      if (s1 !== s0) { // coś się zmieniło — wracamy na ekran
        if ((await okien()) > ok0) { await p.keyboard.press("Escape").catch(() => {}); await czekaj(500); }
        if ((await sygnatura()) !== s0) { try { await idz(); } catch { return; } }
      }
    }
  };
  const ekranOdwiedz = async (nazwa, idz, { podz = true } = {}) => {
    if (padla) return; if (TYLKO && !TYLKO.test(nazwa)) return;
    ekran = nazwa; const t0 = Date.now(); const bl0 = P.bledy.length;
    try {
      await idz(); await zamknijNakladki();
      // czekamy na ustabilizowanie (leniwe ładowanie)
      let pop = ""; for (let i = 0; i < 20; i++) { const s = await sygnatura(); if (s === pop) break; pop = s; await czekaj(250); }
      const ms = Date.now() - t0;
      if (ms > LIMIT_EKRANU + 2000) P.wolne.push({ ekran: nazwa, ms });
      await badajTekst(nazwa);
      const mb = await sterta(); P.pamiec.push([nazwa, mb]);
      P.ekrany.push({ nazwa, ms, bledy: P.bledy.length - bl0, mb });
      if (P.bledy.length > bl0) await p.screenshot({ path: path.join(kat, `${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60)}.png`) }).catch(() => {});
      await badajPrzyciski(nazwa, async () => { await idz(); await zamknijNakladki(); });
      if (podz) {
        try { await idz(); } catch {}
        const rzedy = await p.evaluate(znajdzPodzakladki, { zakaz: ZAKAZ.source }).catch(() => []);
        for (const rzad of rzedy.slice(0, 2)) for (const et of rzad.slice(0, 8)) {
          ekran = `${nazwa} › ${et}`;
          const pkt = await p.evaluate(({ et }) => { const o = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50); const w = o[o.length - 1] || document.getElementById("root");
            const el = [...w.querySelectorAll('[tabindex="0"],[role="tab"]')].find((e) => (e.textContent || "").replace(/\s+/g, " ").trim() === et && !e.querySelector('[tabindex="0"]'));
            if (!el) return null; el.scrollIntoView({ block: "nearest", inline: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, { et }).catch(() => null);
          if (!pkt) continue;
          const t1 = Date.now(); await p.mouse.click(pkt.x, pkt.y).catch(() => {}); await czekaj(700);
          let pop2 = ""; for (let i = 0; i < 16; i++) { const s = await sygnatura(); if (s === pop2) break; pop2 = s; await czekaj(250); }
          const ms2 = Date.now() - t1; if (ms2 > LIMIT_EKRANU + 2000) P.wolne.push({ ekran, ms: ms2 });
          await badajTekst(ekran); P.ekrany.push({ nazwa: ekran, ms: ms2 });
          if ((await okien()) > 0 && !/okno/.test(nazwa)) { /* okno z chipa */ }
        }
      }
    } catch (e) {
      const m = String(e.message).split("\n")[0].slice(0, 200);
      P.ekrany.push({ nazwa, blad: m });
      await p.screenshot({ path: path.join(kat, `BLAD_${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60)}.png`) }).catch(() => {});
    }
    await escAz();
  };
  const dataGry = async () => { const t = await tekst(); const m = /(\d{1,2}) (stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia) (20\d\d)/.exec(t); return m ? m[0] : null; };
  const dograjMecz = async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 180000) {
      const zak = p.getByText(/^✅ Zakończ i zapisz wynik/).first();
      if (await zak.isVisible().catch(() => false)) { await zak.click({ timeout: 10000 }).catch(() => {}); await czekaj(1200); await zamknijNakladki(); return Date.now() - t0; }
      for (const re of [/^⏭⏭ Dograj do końca/, /^▶ Rozpocznij mecz/, /^(▶ )?Wznów/, /^Zasymuluj przedmecz/]) { const x = p.getByText(re).first(); if (await x.isVisible().catch(() => false)) { await x.click({ timeout: 8000 }).catch(() => {}); await czekaj(800); break; } }
      await czekaj(700);
    }
    throw new Error("mecz nie dobiegł końca w 180 s");
  };

  try {
    const tS = Date.now();
    await p.goto(serwer.url, { timeout: 180000 });
    for (let i = 0; i < 120 && !/Nowa kariera/.test(await tekst()); i++) await czekaj(1000);
    await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
      r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), tekstZapisu);
    await p.reload({ timeout: 180000 });
    if (cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu }).catch(() => {});
    for (let i = 0; i < 120 && !/Kontynuuj/.test(await tekst()); i++) await czekaj(1000);
    ekran = "wczytanie zapisu";
    const tW = Date.now();
    await klikTekst(/^Kontynuuj karierę/, { timeout: 60000 }); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 180000 });
    P.wczytanie = { msDoMenu: tW - tS, msWczytania: Date.now() - tW, data: await dataGry() };
    if (Date.now() - tW > 20000) P.wolne.push({ ekran: "wczytanie zapisu", ms: Date.now() - tW });
    await czekaj(1500); await zamknijNakladki(); await escAz();
    await p.screenshot({ path: path.join(kat, "00_start.png") }).catch(() => {});
    // ——— zakładki i „Więcej” ———
    for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"]) await ekranOdwiedz(`Zakładka ${z}`, async () => { await escAz(); await zakladka(z); await czekaj(600); });
    for (const n of WPISY_WIECEJ) await ekranOdwiedz(`Więcej › ${n}`, async () => { if (!(await doHubu())) throw new Error("nie wrócono do Centrum klubu"); await klikTekst(n); await czekaj(1200); for (let i = 0; i < 16 && /Centrum klubu/i.test(await tekst()) && !(await okien()); i++) await czekaj(500); });
    // ——— gra: N dni „Dalej” z meczami (limit czasu na dzień) ———
    ekran = "gra"; const G = { dni: 0, mecze: 0, maxDzienMs: 0, maxMeczMs: 0, zawieszenia: [] };
    P.gra = G;
    if (!padla) {
      await escAz(); await zakladka("Klub").catch(() => {});
      for (let i = 0; i < DNI * 3 && G.dni < DNI && !padla; i++) {
        await zamknijNakladki();
        if (await p.getByText(/^(⏭⏭ Dograj do końca|▶ Rozpocznij mecz|✅ Zakończ i zapisz wynik|Zasymuluj przedmecz)/).first().isVisible().catch(() => false)) {
          try { const ms = await dograjMecz(); G.mecze++; G.maxMeczMs = Math.max(G.maxMeczMs, ms); } catch (e) { G.zawieszenia.push(`mecz: ${e.message}`); break; } continue;
        }
        const bt = p.getByText(/^(⚽ Rozegraj mecz|🏆 Rozegraj mecz pucharowy|⭐ Rozegraj mecz europejski|🤝 Sparing dziś|📺 Sparing na żywo|Dalej ›)/).first();
        if (!(await bt.isVisible().catch(() => false))) { await escAz(); await zakladka("Klub").catch(() => {}); await czekaj(500); if (!(await bt.isVisible().catch(() => false))) { G.zawieszenia.push(`brak przycisku „Dalej” (dzień ${G.dni}) — ekran: ${(await warstwa()).slice(0, 160).replace(/\n/g, " / ")}`); await p.screenshot({ path: path.join(kat, `brak_dalej_${G.dni}.png`) }).catch(() => {}); break; } }
        const etyk = (await bt.innerText().catch(() => "")).trim(); const d0 = await dataGry(); const t0 = Date.now();
        await bt.click({ timeout: 10000 }).catch(async () => { await p.keyboard.press("Escape").catch(() => {}); });
        // dzień skończony, gdy zmieni się data albo pojawi się mecz/okno
        let ok = false; for (let k = 0; k < 120; k++) { await czekaj(250); if ((await dataGry()) !== d0 || (await okien()) > 0 || /Rozegraj|Sparing/.test(etyk)) { ok = true; break; } }
        const ms = Date.now() - t0; G.maxDzienMs = Math.max(G.maxDzienMs, ms);
        if (!ok) { G.zawieszenia.push(`„${etyk}” — data nie zmieniła się w 30 s (${d0})`); await p.screenshot({ path: path.join(kat, `zawieszenie_${G.dni}.png`) }).catch(() => {}); }
        G.dni++;
        await badajTekst(`gra: dzień ${G.dni}`);
      }
      P.pamiec.push(["po grze", await sterta()]);
      // ——— zapis → przeładowanie → wczytanie ———
      ekran = "zapis i wczytanie";
      const dPrzed = await dataGry();
      await czekaj(3000); // autozapis
      await p.reload({ timeout: 180000 }); for (let i = 0; i < 120 && !/Kontynuuj/.test(await tekst()); i++) await czekaj(1000);
      await klikTekst(/^Kontynuuj karierę/, { timeout: 60000 }).catch((e) => P.bledy.push({ ekran, tekst: `brak „Kontynuuj karierę” po przeładowaniu: ${e.message.split("\n")[0]}` }));
      await p.getByText(/^Więcej$/).last().waitFor({ timeout: 180000 }).catch(() => {});
      await czekaj(1500); await zamknijNakladki(); await escAz(); await zakladka("Klub").catch(() => {});
      const dPo = await dataGry();
      G.zapis = { przed: dPrzed, po: dPo };
      if (dPrzed && dPo && dPrzed !== dPo) P.bledy.push({ ekran, tekst: `po przeładowaniu inna data gry: ${dPrzed} → ${dPo} (autozapis nie zapisał postępu?)` });
      await ekranOdwiedz("po wczytaniu: Klub", async () => { await zakladka("Klub"); }, { podz: false });
    }
  } catch (e) { P.bledy.push({ ekran, tekst: `przebieg przerwany: ${String(e.message).split("\n")[0].slice(0, 200)}` }); await p.screenshot({ path: path.join(kat, "przerwany.png") }).catch(() => {}); }
  await ctx.close().catch(() => {}); await b.close().catch(() => {});
  console.log(`■ ${nazwaZap} / ${prof}: ekranów ${P.ekrany.length}, błędy JS ${P.bledy.length}, tekst ${P.tekst.length}, martwe ${P.martwe.length}, wolne ${P.wolne.length}, gra ${JSON.stringify(P.gra)}, wczytanie ${JSON.stringify(P.wczytanie)}`);
  zapiszWynik();
}
serwer.zamknij();

// ——— raport ———
let r = `KLIKACZ ŁOWCY BŁĘDÓW — ${wynik.czas}\nbuild: ${KATALOG}\n`;
for (const P of wynik.przebiegi) {
  r += `\n== ${P.zapis} · ${P.profil} · ${P.klub}: ekranów ${P.ekrany.length}, błędy JS ${P.bledy.length}, teksty ${P.tekst.length}, martwe przyciski ${P.martwe.length}, wolne ${P.wolne.length}\n`;
  r += `   wczytanie: ${JSON.stringify(P.wczytanie)}; gra: ${JSON.stringify(P.gra)}; sterta MB: ${P.pamiec.map((x) => x[1]).filter(Boolean).slice(-1)[0] ?? "?"} (max ${Math.max(0, ...P.pamiec.map((x) => x[1] || 0))})\n`;
  const uniq = (a, k) => [...new Map(a.map((x) => [k(x), x])).values()];
  for (const x of uniq(P.bledy, (x) => x.tekst.slice(0, 120)).slice(0, 30)) r += `  ! [${x.ekran}] ${x.tekst}\n`;
  for (const x of uniq(P.tekst, (x) => x.linia).slice(0, 40)) r += `  T [${x.ekran}] ${x.kod}: ${x.opis} — „${x.linia}”\n`;
  for (const x of P.martwe.slice(0, 40)) r += `  M [${x.ekran}] „${x.przycisk}”\n`;
  for (const x of P.wolne) r += `  W [${x.ekran}] ${x.ms} ms\n`;
  for (const x of P.ekrany.filter((e) => e.blad)) r += `  ? [${x.nazwa}] ${x.blad}\n`;
}
fs.writeFileSync(path.join(WY, "raport.txt"), r); console.log("\n" + r + `\nWynik: ${WY}`);
