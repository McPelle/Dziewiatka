#!/usr/bin/env node
// AUDYT PRZEWIJANIA CAŁEJ GRY (Playwright, profile iPhone 390×844 i Pixel 7 412×915, dotyk).
//   node scripts/przewijanie/tester.mjs [--katalog <szybki build>] [--zapis <zapis.json>] [--profile iphone,android] [--wyjscie <katalog>]
//        [--tylko klub,sklad,…|wiecej|arkusze|profile|menu|pasek] [--bez-podzakladek]
// Build: bash scripts/studio-grafiki/szybki.sh <katalog>   Zapis: npx tsx scripts/przewijanie/zapis.ts <zapis.json>
// Wchodzi w: 6 zakładek kariery, każdy wpis „Więcej” (inline i okna), podzakładki każdego ekranu (role="tab" i rzędy chipów,
// do 2 poziomów), arkusze (Przewiń…, Zapisz jako…), profil zawodnika i klubu, kartę meczu, reprezentacje, akademię, stadion,
// trening, ekrany menu (Szybki mecz, Wyzwania, Wczytaj, Nowa kariera). Na każdym ekranie wykrywacz.mjs + gest dotyku
// (CDP synthesizeScrollGesture) i kółko myszy. Wynik: <wyjście>/wynik.json, raport.txt, zrzuty ekranów z problemami
// (<profil>__<ekran>.png) i zrzut sklepu (Towar) przewiniętego do końca. Kod wyjścia 1, gdy są nieprzewijalne ekrany.
import { createRequire } from "node:module";
import fs from "node:fs"; import http from "node:http"; import path from "node:path";
import { PROFILE, kontekstProfilu, wybierzProfile } from "../studio-grafiki/profile.mjs";
import { wykryj, znajdzPodzakladki } from "./wykrywacz.mjs";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : d; };
const KATALOG = path.resolve(arg("--katalog", path.join(SCR, "przewijanie", "build")));
const WY = path.resolve(arg("--wyjscie", path.join(SCR, "przewijanie", "wynik"))); fs.mkdirSync(WY, { recursive: true });
const PLIK_ZAPISU = arg("--zapis", path.join(SCR, "przewijanie", "zapis.json"));
const PROF = wybierzProfile(arg("--profile"), ["iphone", "android"]);
const TYLKO = arg("--tylko") ? arg("--tylko").split(",") : null;
const PODZAKL = !process.argv.includes("--bez-podzakladek");
const FILTR = arg("--ekrany") ? new RegExp(arg("--ekrany"), "i") : null; // tylko wpisy „Więcej” pasujące do wzorca
const chce = (grupa) => !TYLKO || TYLKO.includes(grupa);
// strefa paska „home” iPhone'a (Chromium nie emuluje env(safe-area-inset-bottom)) — treść okien nie może kończyć się pod nim
const STREFA = { iphone: 34, "iphone-se": 0, "iphone-max": 34, ipad: 20, "ipad-poziom": 20 };
// napisy przycisków, których NIE klikamy przy szukaniu podzakładek (zmieniają stan gry albo wychodzą z ekranu)
const ZAKAZ = "^(‹|←|✕|×|Dalej|Menu|Nowa|Zapisz|Sprzedaj|Kup|Zwolnij|Usuń|Graj|Rozpocznij|Podpisz|Przyjmij|Odrzuć|Zatrudnij|Wyślij|Złóż|Zamów|Akceptuj|Wycofaj|Anuluj|Rozwiąż|Przedłuż|Wczytaj|Eksport|Import|Kopiuj|Wklej|Odejdź|Zakończ|Potwierdź|Zgłoś|Opłać|Zarejestruj|Zrób|Wstecz|Zamknij|Pomiń|OK|Rozumiem|Przewiń|Wypożycz|Negocjuj|Oferta|Złóż ofertę|Obserwuj|Zagraj|Symuluj|Zasymuluj|Losuj|Nagraj|Odtwórz|Stop|Pobierz|Udostępnij|Zbuduj|Rozbuduj|Wynajmij|Ustaw|Włącz|Wyłącz|Resetuj|Przywróć|Kontynuuj|Zacznij|Start|Wybierz|Dodaj|\\+|−|-|⚡|💾|▶|⏩|⏸|🔊|🔇|🎙)";
const WPISY_WIECEJ = ["Trening", "Akademia", "Sztab", "Stroje", "Album kart", "Zdjęcia drużyny", "Finanse", "Muzyka", "Głosy", "Historia transferów", "Życie klubu", "Sprawy związkowe", "Sponsorzy", "Murawa", "Sklep kibica", "Dziennik kariery", "Muzeum klubu", "Mój klub", "Kariera trenera", "Puchar", "Przepisy i regulaminy", "Reprezentacje", "Wszystkie ligi", "Encyklopedia", "Licencje i autorzy zdjęć"];

function serwuj(k) {
  const typy = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".ttf": "font/ttf", ".wasm": "application/wasm", ".svg": "image/svg+xml" };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent((q.url ?? "/").split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(k, p);
    if (!f.startsWith(k) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "content-type": typy[path.extname(f).toLowerCase()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, zamknij: () => srv.close() })));
}
const zapis = fs.readFileSync(PLIK_ZAPISU, "utf8");
const stan = JSON.parse(zapis);
const mojKlub = stan.kluby[stan.mojKlub];
const zawodnik = stan.zawodnicy?.[mojKlub.zawodnicy?.[0]] ?? null;
const innyKlub = Object.values(stan.kluby).find((k) => k.poziom === mojKlub.poziom && k.id !== mojKlub.id);
const serwer = await serwuj(KATALOG);
const uruchom = () => chromium.launch({ args: ["--disable-dev-shm-usage", "--disable-gpu", "--renderer-process-limit=1"] });
const wynik = { katalog: KATALOG, czas: new Date().toISOString(), profile: {} };

for (const prof of PROF) {
  let b = null, ctx = null, p = null, cdp = null; const bledy = [];
  // sesja przeglądarki: przy awarii karty (mało pamięci w kontenerze) — nowa przeglądarka, zapis wstrzyknięty od nowa
  const nowaSesja = async (proba = 0) => { try { await nowaSesja1(); } catch (e) { if (proba >= 3) throw e; console.log(`${prof} ↻ start sesji: ${String(e.message).split("\n")[0].slice(0, 80)}`); await new Promise((r) => setTimeout(r, 5000)); return nowaSesja(proba + 1); } };
  const nowaSesja1 = async () => {
    try { await b?.close(); } catch {}
    b = await uruchom();
    ctx = await b.newContext({ ...kontekstProfilu(prof), locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
    await ctx.addInitScript(() => { try { localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_animDnia", "0"); localStorage.setItem("dz_lekka", "1"); } catch {} });
    p = await ctx.newPage();
    p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200))); p.on("dialog", (d) => d.accept().catch(() => {}));
    p.on("crash", () => bledy.push("awaria karty"));
    cdp = await ctx.newCDPSession(p);
    await p.goto(serwer.url, { timeout: 120000 });
    for (let i = 0; i < 90 && !/Nowa kariera/.test(await tekst()); i++) await czekaj(1000);
    await p.evaluate((t) => new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
      r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; }), zapis);
    await p.reload({ timeout: 120000 });
    for (let i = 0; i < 90 && !/Kontynuuj/.test(await tekst()); i++) await czekaj(1000);
  };
  const ekrany = []; const widziane = new Set();
  wynik.profile[prof] = { opis: PROFILE[prof].opis, ekrany, bledy };
  const czekaj = (ms) => p.waitForTimeout(ms);
  const tekst = () => p.evaluate(() => document.body.innerText).catch(() => "");
  const okien = () => p.evaluate(() => [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50).length).catch(() => 0);
  const zamknijNakladki = async () => {
    for (let i = 0; i < 5; i++) {
      const n = p.getByText(/^(Pomiń samouczek|Rozumiem|Zaczynamy!|Odmów dalszych odpowiedzi.*)$/).last();
      if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 2000 }).catch(() => {}); await czekaj(300);
    }
  };
  const klikTekst = async (t, { ostatni = false, timeout = 8000 } = {}) => {
    const re = t instanceof RegExp ? t : new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
    const l = ostatni ? p.getByText(re).last() : p.getByText(re).first();
    await l.waitFor({ state: "attached", timeout }); await l.evaluate((e) => e.scrollIntoView({ block: "center" })).catch(() => {});
    await l.click({ timeout, force: true }); await czekaj(700);
  };
  // schowany dolny pasek (ds/chowanyPasek) — przed kliknięciem zakładki pokazujemy go jak palec przewijający w górę
  const pokazPasek = async () => { await p.evaluate(() => dispatchEvent(new Event("dz-pokaz-pasek"))).catch(() => {}); await czekaj(380); };
  const zakladka = async (z) => { await zamknijNakladki(); await pokazPasek(); await klikTekst(z, { ostatni: true }); await czekaj(500); };
  const escAz = async () => { for (let i = 0; i < 5 && (await okien()) > 0; i++) { await p.keyboard.press("Escape").catch(() => {}); await czekaj(500); } };
  const doHubu = async () => {
    await escAz();
    for (let i = 0; i < 3; i++) {
      await zakladka("Więcej").catch(() => {});
      if (/Centrum klubu/i.test(await tekst())) return true;
      await p.keyboard.press("Escape").catch(() => {}); await czekaj(600);
    }
    return /Centrum klubu/i.test(await tekst());
  };
  const doKariery = async () => { await klikTekst(/^Kontynuuj karierę/, { timeout: 60000 }); await p.getByText(/^Więcej$/).last().waitFor({ timeout: 120000 }); await czekaj(2500); await zamknijNakladki(); await escAz();
    await p.screenshot({ path: path.join(WY, `${prof}__start_kariery.png`) }).catch(() => {}); };

  // ——— pomiar jednego ekranu: wykrywacz + gest palca + kółko myszy ———
  const audyt = async (nazwa) => {
    await czekaj(900);
    let w; try { w = await p.evaluate(wykryj, { strefaDomu: STREFA[prof] ?? 0 }); } catch (e) { if (/crash|closed|Target/i.test(e.message)) throw e; ekrany.push({ nazwa, blad: String(e.message).slice(0, 160) }); return; }
    const sygn = `${nazwa}|${w.naglowek.join("/")}`; if (widziane.has(sygn)) return; widziane.add(sygn);
    const gesty = {};
    if (w.gest && w.gest.max > 8) {
      const odl = Math.max(60, Math.min(300, w.gest.zakres * 0.6));
      // przesunięcie = suma scrollTop wszystkich przewijanych przodków ostatniego elementu (zagnieżdżone listy też się liczą)
      const pozycja = () => p.evaluate(() => [...document.querySelectorAll("[data-prz-przodek]")].reduce((a, e) => a + e.scrollTop, 0));
      const zeruj = () => p.evaluate(() => { for (const k of document.querySelectorAll("[data-prz-przodek]")) k.scrollTop = 0; });
      await zeruj(); await czekaj(100); const t0 = await pozycja();
      // punkty: wskazany środek kontenera, potem lewy brzeg (poza ewentualną sceną 3D/mapą, która celowo bierze kółko do przybliżania)
      const pkty = [[w.gest.x, w.gest.y], [w.gest.lewo, w.gest.gora], [w.gest.lewo, w.gest.dol]];
      gesty.dotyk = 0; gesty.kolko = 0;
      for (const [x, y] of pkty) { // palec: touchStart → 10 ruchów w górę → touchEnd (CDP Input.dispatchTouchEvent; synthesizeScrollGesture nie działa w headless)
        const dot = (type, yy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: Math.round(yy) }] }).catch(() => {});
        await zeruj(); await czekaj(80);
        await dot("touchStart", y); for (let i = 1; i <= 10; i++) { await dot("touchMove", y - (odl * i) / 10); await czekaj(16); } await dot("touchEnd");
        await czekaj(500); gesty.dotyk = Math.round((await pozycja()) - t0); if (gesty.dotyk >= 5) break;
      }
      for (const [x, y] of pkty) {
        await zeruj(); await czekaj(80); await p.mouse.move(x, y); await p.mouse.wheel(0, 300); await czekaj(450);
        gesty.kolko = Math.round((await pozycja()) - t0); if (gesty.kolko >= 5) break;
      }
      await zeruj();
      if (gesty.dotyk < 5 || gesty.kolko < 5) gesty.diagnoza = await p.evaluate(({ x, y }) => { // co leży pod palcem i które kontenery mogą się przewinąć
        const ch = []; for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) { const c = getComputedStyle(e); if (c.overflowY !== "visible" || c.touchAction !== "auto" || e.hasAttribute("data-prz-przodek")) ch.push(`${e.tagName}${e.hasAttribute("data-prz-przodek") ? "*" : ""} oy=${c.overflowY} ta=${c.touchAction} ${e.scrollTop}/${e.scrollHeight - e.clientHeight}`); }
        return ch.slice(0, 8); }, w.gest).catch(() => null);
      if (gesty.dotyk < 5) w.problemy.push({ rodzaj: "gest dotyku zablokowany", przesuniecie: gesty.dotyk, punkt: [w.gest.x, w.gest.y] });
      if (gesty.kolko < 5) w.problemy.push({ rodzaj: "kółko zablokowane", przesuniecie: gesty.kolko });
    }
    // rząd przewijany w poziomie (chipy, karuzele): palec w lewo → rząd się przesuwa, a gest zmiany zakładki (PrzejscieZakladki) go nie przejmuje
    const rzad = await p.evaluate((granica) => {
      document.querySelectorAll("[data-prz-poziom]").forEach((e) => e.removeAttribute("data-prz-poziom"));
      const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
      const war = okna[okna.length - 1] || document.getElementById("root");
      const r0 = [...war.querySelectorAll("div")].find((e) => { const c = getComputedStyle(e); if (!(c.overflowX === "auto" || c.overflowX === "scroll") || e.scrollWidth <= e.clientWidth + 20) return false;
        const r = e.getBoundingClientRect(); return r.height > 20 && r.height < 160 && r.top > 0 && r.bottom < granica && r.width > 100; });
      if (!r0) return null; r0.scrollLeft = 0; r0.setAttribute("data-prz-poziom", "1"); const r = r0.getBoundingClientRect();
      return { x: Math.round(r.left + r.width * 0.75), y: Math.round(r.top + r.height / 2), tekst: war.innerText.length };
    }, w.granica).catch(() => null);
    if (rzad) {
      const dot = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: Math.round(x), y: rzad.y }] }).catch(() => {});
      const zakl0 = await p.evaluate(() => document.body.innerText.slice(0, 4000)).catch(() => "");
      await dot("touchStart", rzad.x); for (let i = 1; i <= 10; i++) { await dot("touchMove", rzad.x - 18 * i); await czekaj(12); } await dot("touchEnd");
      await czekaj(700);
      const po = await p.evaluate(() => { const e = document.querySelector("[data-prz-poziom]"); const v = e ? e.scrollLeft : -1; if (e) e.scrollLeft = 0; return v; }).catch(() => -1);
      gesty.poziom = Math.round(po);
      if (po < 0 || (await p.evaluate(() => document.body.innerText.slice(0, 4000)).catch(() => "")) !== zakl0 && po < 5) w.problemy.push({ rodzaj: "rząd poziomy przejęty przez gest zakładki" });
      else if (po < 5) w.problemy.push({ rodzaj: "rząd poziomy nie przewija się palcem", przesuniecie: po });
    }
    const e = { nazwa, okno: w.okno, granica: w.granica, liscie: w.liscie, przewijanych: w.przewijanych, gesty, ostatni: w.ostatni, problemy: w.problemy };
    if (w.problemy.length) { const f = `${prof}__${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 70)}.png`; await p.screenshot({ path: path.join(WY, f) }).catch(() => {}); e.zrzut = f; }
    ekrany.push(e);
    console.log(`${prof} ${w.problemy.length ? "✘" : "✓"} ${nazwa}${w.problemy.length ? " — " + w.problemy.map((x) => x.rodzaj + (x.przyklady ? ` [${x.przyklady.join(" | ")}]` : x.opis ? ` [${x.opis} dół ${x.dol}/${x.granica}${x.zaslania ? ", zasłania: " + x.zaslania : ""}]` : "")).join("; ") : ""}`);
  };
  // ——— chowany dolny pasek zakładek (paczka 6, ds/chowanyPasek): palec w górę (treść w dół) → pasek znika poza ekran razem ze
  //     strefą „home”, treść dostaje miejsce; krótki ruch w dół (treść w górę) → pasek wraca. Tylko gdy lista ma zapas przewijania. ———
  const audytPaska = async (nazwa) => {
    const stanPaska = () => p.evaluate(() => {
      const H = innerHeight; const w = [...document.querySelectorAll("#root div")].filter((e) => e.childElementCount === 0 && e.textContent === "Więcej" && e.getBoundingClientRect().top > H * 0.5);
      if (!w.length || document.querySelector('[aria-modal="true"]')) return null;
      let x = w[w.length - 1]; while (x && x.getBoundingClientRect().width < innerWidth * 0.9) x = x.parentElement;
      const r = x.getBoundingClientRect();
      const sc = [...document.querySelectorAll("#root div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1 && e.getBoundingClientRect().height > H * 0.3; }).sort((a, b) => b.clientHeight - a.clientHeight)[0];
      const sr = sc?.getBoundingClientRect();
      return { top: Math.round(r.top), dol: Math.round(r.bottom), H, zapas: sc ? sc.scrollHeight - sc.clientHeight : 0, x: sr ? Math.round(sr.left + sr.width / 2) : innerWidth / 2, y: sr ? Math.round(sr.top + sr.height * 0.6) : H / 2, dolListy: sr ? Math.round(sr.bottom) : 0 };
    }).catch(() => null);
    const palec = async (x, y, dy) => { const dot = (type, yy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: Math.round(yy) }] }).catch(() => {});
      await dot("touchStart", y); for (let i = 1; i <= 12; i++) { await dot("touchMove", y - (dy * i) / 12); await czekaj(16); } await dot("touchEnd"); await czekaj(650); };
    const s0 = await stanPaska(); if (!s0) return;
    const wynikP = { nazwa: `${nazwa} — chowany pasek`, problemy: [], pasek: { start: s0 } };
    if (s0.zapas > 200) {
      await palec(s0.x, s0.y, 260); const s1 = await stanPaska();
      wynikP.pasek.wDol = s1;
      if (!s1 || s1.top < s1.H - 1) wynikP.problemy.push({ rodzaj: "pasek nie chowa się przy przewijaniu w dół", top: s1?.top, H: s1?.H });
      else if (s1.dolListy < s0.dolListy + 20) wynikP.problemy.push({ rodzaj: "treść nie dostała miejsca po schowaniu paska", przed: s0.dolListy, po: s1.dolListy });
      await palec(s0.x, s0.y - 120, -90); const s2 = await stanPaska();
      wynikP.pasek.wGore = s2;
      if (!s2 || s2.dol > s2.H + 1 || s2.top > s2.H - 30) wynikP.problemy.push({ rodzaj: "pasek nie wraca przy przewijaniu w górę", top: s2?.top, H: s2?.H });
    } else wynikP.pasek.pominiety = "krótka lista — pasek zostaje";
    ekrany.push(wynikP);
    console.log(`${prof} ${wynikP.problemy.length ? "✘" : "✓"} ${wynikP.nazwa}${wynikP.problemy.length ? " — " + wynikP.problemy.map((x) => x.rodzaj).join("; ") : wynikP.pasek.pominiety ? ` (${wynikP.pasek.pominiety})` : ""}`);
    if (wynikP.problemy.length) await p.screenshot({ path: path.join(WY, `${prof}__pasek_${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`) }).catch(() => {});
    else if (s0.zapas > 200) await p.screenshot({ path: path.join(WY, `${prof}__pasek_schowany_${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`) }).catch(() => {});
  };
  // ——— podzakładki (rzędy tabów/chipów), rekurencyjnie do 2 poziomów; okna otwarte przez chip też audytujemy ———
  const podzakladki = async (nazwa, poziom = 1, znane = new Set()) => {
    if (!PODZAKL || poziom > 2) return;
    const rzedy = await p.evaluate(znajdzPodzakladki, { zakaz: ZAKAZ }).catch(() => []);
    for (const rzad of rzedy) {
      const klucz = rzad.join("|"); if (znane.has(klucz)) continue; znane.add(klucz);
      for (const et of rzad.slice(0, 10)) {
        const okna0 = await okien();
        const pkt = await p.evaluate(({ et, rzad }) => {
          const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
          const war = okna[okna.length - 1] || document.getElementById("root");
          const el = [...war.querySelectorAll('[tabindex="0"],[role="tab"]')].filter((e) => (e.textContent || "").replace(/\s+/g, " ").trim() === et && !e.querySelector('[tabindex="0"]'))
            .find((e) => rzad.every((t) => [...e.parentElement.children].some((s) => (s.textContent || "").replace(/\s+/g, " ").trim() === t)));
          if (!el) return null; el.scrollIntoView({ block: "nearest", inline: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }, { et, rzad }).catch(() => null);
        if (!pkt) continue;
        await p.mouse.click(pkt.x, pkt.y).catch(() => {}); await czekaj(800);
        const sub = `${nazwa} › ${et}`;
        if ((await okien()) > okna0) { await audyt(`${sub} (okno)`); await p.keyboard.press("Escape").catch(() => {}); await czekaj(500); continue; }
        await audyt(sub);
        await podzakladki(sub, poziom + 1, znane);
      }
    }
  };
  const ekran = async (nazwa, idz, proba = 0) => {
    try { await idz(); await zamknijNakladki(); await audyt(nazwa); await podzakladki(nazwa); }
    catch (e) {
      const m = String(e.message).split("\n")[0];
      const awaria = /crash|closed|Target/i.test(m);
      if (awaria) { console.log(`${prof} ↻ ${nazwa} — awaria karty, nowa sesja`); await nowaSesja(); if (!/^Menu/.test(nazwa)) await doKariery(); if (proba < 1) return ekran(nazwa, idz, proba + 1); }
      ekrany.push({ nazwa, blad: m.slice(0, 160) }); console.log(`${prof} ? ${nazwa} — ${m.slice(0, 120)}`);
      if (!awaria) await p.screenshot({ path: path.join(WY, `${prof}__NIE_OTWARTO_${nazwa.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60)}.png`) }).catch(() => {}); // zrzut stanu, w którym ekran się nie otworzył
    }
  };

  try {
    await nowaSesja();
    if (chce("menu")) {
      await ekran("Menu główne", async () => {});
      for (const [n, przycisk] of [["Szybki mecz", /^Szybki mecz/], ["Wyzwania", /^Wyzwania/], ["Wczytaj grę", /^Wczytaj grę/], ["Nowa kariera", /^Nowa kariera/]]) {
        await ekran(`Menu › ${n}`, async () => { await klikTekst(przycisk, { ostatni: true }); await czekaj(1500); });
        await p.keyboard.press("Escape").catch(() => {}); await czekaj(1200);
        for (let i = 0; i < 30 && !/Kontynuuj/.test(await tekst()); i++) await czekaj(500);
      }
    }
    await doKariery();
    // ——— zakładki ———
    for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"]) if (chce("zakladki") || chce(z)) await ekran(`Zakładka ${z}`, async () => { await escAz(); await zakladka(z); await czekaj(800); });
    // chowany dolny pasek na każdej zakładce (osobno: po audycie listy, od góry ekranu)
    if (chce("zakladki") || chce("pasek")) for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"]) {
      try { await escAz(); await zakladka(z); await czekaj(900); await audytPaska(`Zakładka ${z}`); } catch (e) { console.log(`${prof} ? pasek ${z} — ${String(e.message).split("\n")[0].slice(0, 100)}`); }
    }
    // ——— arkusze ———
    if (chce("arkusze")) {
      await ekran("Arkusz Przewiń kalendarz", async () => { await escAz(); await zakladka("Klub"); await klikTekst(/^⏩ Przewiń…$/); });
      await escAz();
      await ekran("Okno Zapisz jako…", async () => { await doHubu(); await klikTekst(/^(💾 )?Zapisz jako…$/); });
      await escAz();
    }
    // ——— profile, karta meczu ———
    if (chce("profile")) {
      if (zawodnik) { await ekran(`Profil zawodnika (${zawodnik.nazwisko})`, async () => { await escAz(); await zakladka("Skład"); await klikTekst(new RegExp(`${zawodnik.nazwisko}`)); await czekaj(1200); }); await escAz(); }
      if (innyKlub) { await ekran(`Profil klubu (${innyKlub.nazwa})`, async () => { await escAz(); await zakladka("Tabela"); await klikTekst(new RegExp(`^${innyKlub.nazwa}$`)); await czekaj(1500); }); await escAz(); }
      await ekran("Karta meczu", async () => {
        await escAz(); await zakladka("Mecze");
        const pkt = await p.evaluate(() => { const e = [...document.querySelectorAll("#root div")].filter((x) => x.childElementCount === 0 && /^\d{1,2}\s*[:–-]\s*\d{1,2}$/.test((x.textContent || "").trim()) && x.getBoundingClientRect().width > 0)[0]; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        if (!pkt) throw new Error("brak rozegranego meczu na liście"); await p.mouse.click(pkt.x, pkt.y); await czekaj(1500);
      });
      await escAz();
    }
    // ——— każdy wpis „Więcej” ———
    if (chce("wiecej")) for (const n of WPISY_WIECEJ.filter((x) => !FILTR || FILTR.test(x))) {
      await ekran(`Więcej › ${n}`, async () => { if (!(await doHubu())) throw new Error("nie wrócono do Centrum klubu"); await klikTekst(n); await czekaj(1500);
        for (let i = 0; i < 16 && /Centrum klubu/i.test(await tekst()) && !(await okien()); i++) await czekaj(500); }); // okna ładowane leniwie
      if (n === "Sklep kibica") { // zrzut zgłoszenia gracza: Towar przewinięty do końca
        try {
          const pkt = await p.evaluate(() => { const e = [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === "Towar"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
          if (pkt) { await p.mouse.click(pkt.x, pkt.y); await czekaj(1000);
            await p.evaluate(() => { const s = [...document.querySelectorAll("#root div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; }).sort((a, b) => b.clientHeight - a.clientHeight)[0]; if (s) s.scrollTop = s.scrollHeight; });
            await czekaj(700); await p.screenshot({ path: path.join(WY, `${prof}_sklep_towar_koniec.png`) }); }
        } catch {}
      }
      await escAz();
    }
  } catch (e) { bledy.push(`przebieg: ${String(e.message).split("\n")[0].slice(0, 200)}`); console.log(prof, "przebieg przerwany:", e.message.split("\n")[0]); await p.screenshot({ path: path.join(WY, `${prof}__przerwany.png`) }).catch(() => {}); }
  await ctx?.close().catch(() => {}); await b?.close().catch(() => {});
  fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
}
serwer.zamknij();

// ——— raport ———
let raport = `AUDYT PRZEWIJANIA — ${wynik.czas}\nbuild: ${KATALOG}\n`; let zle = 0, wszystkie = 0, nieprzew = 0;
for (const [prof, w] of Object.entries(wynik.profile)) {
  const z = w.ekrany.filter((e) => e.problemy?.length); const b = w.ekrany.filter((e) => e.blad);
  const np = w.ekrany.filter((e) => e.problemy?.some((x) => x.rodzaj === "nieprzewijalny" || x.rodzaj === "gest dotyku zablokowany")).length;
  wszystkie += w.ekrany.length; zle += z.length; nieprzew += np;
  raport += `\n== ${prof} (${w.opis}): ekranów ${w.ekrany.length}, z problemami ${z.length} (nieprzewijalnych ${np}), nie otwarto ${b.length}, błędy JS ${w.bledy.length}\n`;
  for (const e of z) raport += `  ✘ ${e.nazwa}: ${e.problemy.map((x) => `${x.rodzaj}${x.przyklady ? ` [${x.przyklady.join(" | ")}]` : x.opis ? ` [${x.opis}: dół ${x.dol} > ${x.granica}${x.zaslania ? `, zasłania „${x.zaslania}”` : ""}]` : ""}`).join("; ")}\n`;
  for (const e of b) raport += `  ? ${e.nazwa}: ${e.blad}\n`;
  for (const t of w.bledy.slice(0, 10)) raport += `  ! ${t}\n`;
}
raport += `\nRAZEM: ekranów ${wszystkie}, z problemami ${zle}, NIEPRZEWIJALNYCH ${nieprzew}\n`;
fs.writeFileSync(path.join(WY, "raport.txt"), raport); console.log("\n" + raport + `\nWynik: ${WY}`);
process.exit(nieprzew || zle ? 1 : 0);
