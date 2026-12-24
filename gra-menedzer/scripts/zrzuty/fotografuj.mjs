#!/usr/bin/env node
// GENERATOR ZRZUTÓW DO KONTROLI WIZUALNEJ — Playwright (Chromium + SwiftShader), rozmiary iPhone'a.
//   node scripts/zrzuty/fotografuj.mjs [--porownaj <katalog poprzedniego przebiegu>] [--html plik.html] [--buduj]
//        [--wyjscie katalog] [--rozmiary 390x844,430x932] [--tylko menu,kariera,mecz3d] [--dpr 2] [--szybko]
// Fotografuje każdy ekran gry (menu, nowa kariera, wybór regionu/ligi/klubu, zakładki kariery, podekrany „Więcej”,
// profil zawodnika, rozmowę 3D, konferencję, kronikę, trofea, mapę, stadion, finanse, akademię, ustawienia, wiadomości,
// decyzje), mecz 3D ze wszystkich kamer w scenariuszach (Ekstraklasa dzień / noc, klasa B deszcz) i widok 2D.
// Po każdym zrzucie: automatyczne kontrole (kontrole.mjs) + błędy konsoli. Na końcu: analiza pikseli, porównanie
// z poprzednim przebiegiem (obrazy różnic) i galeria <wyjscie>/index.html + raport.json.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { KONTROLE } from "./kontrole.mjs";
import { analizuj, galeria } from "./galeria.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const TU = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.ZRZUTY_TMP || (fs.existsSync(SCR) ? SCR : path.join(os.tmpdir(), "dziewiatka"));
const BAZA = path.join(TMP, "zrzuty");
const znacznik = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const WY = path.resolve(arg("--wyjscie", path.join(BAZA, "przebieg-" + znacznik)));
const POROWNAJ = arg("--porownaj") ? path.resolve(arg("--porownaj")) : null;
const ROZMIARY = arg("--rozmiary", "390x844,430x932").split(",").map((t) => t.split("x").map(Number));
const TYLKO = arg("--tylko") ? new Set(arg("--tylko").split(",")) : null;
const DPR = +arg("--dpr", 2);
const SZYBKO = flaga("--szybko"); // mniej kamer i krótsze czekanie (próbny przebieg)

let HTML = arg("--html") ? path.resolve(arg("--html")) : [path.join(BAZA, "test_zrzuty.html"), path.join(TMP, "test_u.html")].find((p) => fs.existsSync(p)) ?? path.join(BAZA, "test_zrzuty.html");
if (flaga("--buduj")) {
  HTML = path.join(BAZA, "test_zrzuty.html"); const dist = path.join(BAZA, "dist");
  fs.mkdirSync(BAZA, { recursive: true }); fs.rmSync(dist, { recursive: true, force: true });
  console.log("• kompilacja (expo export, kilka minut) →", HTML);
  execSync(`npx expo export --platform web --output-dir ${dist}`, { cwd: GRA, stdio: "ignore", timeout: 900000 });
  execSync(`node scripts/build-html.mjs ${dist} ${HTML}`, { cwd: GRA, stdio: "ignore" });
}
// --url http://localhost:8765/ — build strony (folder PWA z podziałem kodu, scripts/build-strona.mjs) zamiast pliku HTML
const URL_GRY = arg("--url") || ("file://" + HTML);
if (!arg("--url") && !fs.existsSync(HTML)) { console.error("Brak kompilacji testowej:", HTML, "(użyj --buduj albo --url)"); process.exit(1); }
fs.mkdirSync(WY, { recursive: true });

const rekordy = []; const nawigacja = [];
const T0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s]`, ...a);

/** Ucięte teksty w tej samej kolumnie (ta sama lewa krawędź i szerokość — wiersze listy) łączy w jedną uwagę „N×”. */
function grupuj(us) {
  const out = [], grupy = new Map();
  for (const u of us) {
    if (u.typ !== "obciety" || !u.rect) { out.push(u); continue; }
    const k = `${u.rect.x}|${u.rect.w}`; const g = grupy.get(k);
    if (g) { g.n++; continue; }
    const nowy = { ...u, n: 1 }; grupy.set(k, nowy); out.push(nowy);
  }
  for (const u of out) if (u.n > 1) { u.opis = `${u.n}× ${u.opis} (ta sama kolumna listy)`; }
  return out;
}

// ———————————————————————————————————————— sesja przeglądarki dla jednego rozmiaru
async function sesjaRaz(szer, wys, nazwaSekcji, cialo) {
  const rozmiar = `${szer}x${wys}`;
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
  const kontekst = await b.newContext({ viewport: { width: szer, height: wys }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: "pl-PL", timezoneId: "Europe/Warsaw",
    // build strony (PWA): service worker przy pierwszej instalacji przeładowuje stronę i dociąga ~140 MB w tle — do zrzutów zbędny
    serviceWorkers: "block" });
  const p = await kontekst.newPage();
  let konsola = [];
  p.on("console", (m) => { if (m.type() === "error") konsola.push(m.text().replace(/\s+/g, " ").slice(0, 240)); });
  p.on("pageerror", (e) => konsola.push("pageerror: " + String(e.message).slice(0, 240)));
  p.on("response", (r) => { if (r.status() >= 400) konsola.push(`HTTP ${r.status()}: ${r.url().replace(/^https?:\/\/[^/]+/, "")}`.slice(0, 240)); }); // który plik brakuje (konsola podaje tylko „404”)
  p.on("dialog", (d) => d.accept().catch(() => {}));
  let padla = false; p.on("crash", () => { padla = true; });
  fs.mkdirSync(path.join(WY, rozmiar), { recursive: true });
  let nr = 0;
  const czekaj = (ms) => p.waitForTimeout(SZYBKO ? Math.round(ms * 0.6) : ms);

  const ctx = {
    p, rozmiar, szer, wys, czekaj,
    /** zrzut + kontrole; opcja scena3d: zmierz największe płótno (do analizy pustej sceny) */
    async zrzut(nazwa, opis, opc = {}) {
      await p.waitForTimeout(opc.pauza ?? 500);
      const plik = `${rozmiar}/${String(++nr).padStart(3, "0")}_${nazwaSekcji}_${nazwa}.png`;
      let kontrola = { usterki: [] };
      try { kontrola = await p.evaluate(KONTROLE, { max: 40 }); } catch (e) { kontrola = { usterki: [{ typ: "analiza", opis: "kontrole nie przeszły: " + e.message.slice(0, 120) }] }; }
      let scena3d = null;
      if (opc.scena3d) scena3d = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 100 && r.height > 100).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c ? { x: c.left, y: c.top, w: c.width, h: c.height } : null; }).catch(() => null);
      // płynność: klatki requestAnimationFrame przez 2 s (SwiftShader — wartość względna, do porównań między przebiegami)
      let fps = null;
      if (opc.scena3d) fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else ok(+(n * 1000 / (performance.now() - t0)).toFixed(1)); }; requestAnimationFrame(f); })).catch(() => null);
      try { await p.screenshot({ path: path.join(WY, plik), timeout: 60000 }); }
      catch (e) { nawigacja.push({ rozmiar, krok: nazwa, blad: "zrzut: " + e.message.slice(0, 120) }); return; }
      const usterki = grupuj(kontrola.usterki.filter((u) => !(opc.pomin ?? []).includes(u.typ)));
      rekordy.push({ plik, nazwa: `${nazwaSekcji} / ${nazwa}`, sekcja: nazwaSekcji, opis, rozmiar, szer, usterki, konsola: [...new Set(konsola)].slice(0, 8), scena3d, fps });
      konsola = [];
      log(`  📸 ${plik}${usterki.length ? `  (${usterki.length} uwag)` : ""}`);
    },
    /** zrzuty kolejnych ekranów przewijanego widoku (największy przewijany kontener) */
    async przewin(nazwa, opis, ile = 4) {
      await ctx.zrzut(nazwa, opis);
      for (let i = 1; i < ile; i++) {
        const ruch = await p.evaluate(() => {
          const kand = [...document.querySelectorAll("div")].filter((e) => { const cs = getComputedStyle(e); return (cs.overflowY === "auto" || cs.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200; });
          const okna = [...document.querySelectorAll('[aria-modal="true"]')]; const kor = okna[okna.length - 1];
          const w = (kor ? kand.filter((e) => kor.contains(e)) : kand).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
          if (!w) return false; const przed = w.scrollTop; w.scrollTop = przed + w.clientHeight * 0.85; return w.scrollTop > przed + 5;
        });
        if (!ruch) break;
        await ctx.zrzut(`${nazwa}_${i + 1}`, opis + ` (ekran ${i + 1})`);
      }
      await p.evaluate(() => document.querySelectorAll("div").forEach((e) => { if (e.scrollTop > 0 && (getComputedStyle(e).overflowY === "auto" || getComputedStyle(e).overflowY === "scroll")) e.scrollTop = 0; })).catch(() => {});
    },
    /** klik w tekst: czekanie na widoczność, przewinięcie, klik, a gdy element niestabilny (3D) — klik współrzędnymi; ponowienia */
    async klik(tekst, opc = {}) {
      const { dokladnie = false, limit = 8000, proby = 2, ostatni = dokladnie, pauza = 1200 } = opc;
      for (let pr = 0; pr < proby; pr++) {
        const loc = typeof tekst !== "string" ? tekst : (dokladnie ? p.getByText(tekst, { exact: true }) : p.getByText(tekst));
        const el = ostatni ? loc.last() : loc.first();
        try { await el.waitFor({ state: "visible", timeout: limit }); } catch { continue; }
        try { await el.scrollIntoViewIfNeeded({ timeout: 4000 }); } catch { /* */ }
        try { await el.click({ timeout: 5000 }); await czekaj(pauza); await ctx.wyrownaj(); return true; } catch { /* niestabilny */ }
        try { const bb = await el.boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await czekaj(pauza); await ctx.wyrownaj(); return true; } } catch { /* */ }
        await p.waitForTimeout(800);
      }
      if (!opc.cicho) { nawigacja.push({ rozmiar, krok: nazwaSekcji, blad: `brak przycisku „${typeof tekst === "string" ? tekst : "lokator"}”` }); log("  ⚠ brak:", typeof tekst === "string" ? tekst : "lokator"); }
      return false;
    },
    /** scrollIntoView potrafi przewinąć w poziomie kontener z overflow:hidden (przesunięty cały ekran) — cofamy to */
    wyrownaj: () => p.evaluate(() => { for (const e of document.querySelectorAll("div")) if (e.scrollLeft > 0 && getComputedStyle(e).overflowX === "hidden") e.scrollLeft = 0; }).catch(() => {}),
    widac: async (tekst, dokladnie = false) => { try { return await (dokladnie ? p.getByText(tekst, { exact: true }) : p.getByText(tekst)).first().isVisible(); } catch { return false; } },
    oknaOtwarte: () => p.evaluate(() => [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 10).length).catch(() => 0),
    /** zamyka wierzchnie okno: Escape (onRequestClose), potem ✕ / Zamknij / Wstecz */
    async zamknij() {
      const n0 = await ctx.oknaOtwarte();
      if (n0 > 0) {
        await p.keyboard.press("Escape"); await czekaj(900);
        if ((await ctx.oknaOtwarte()) < n0) return true;
        for (const t of ["✕", "Zamknij", "‹ Wstecz", "Wstecz"]) {
          const ok = await p.evaluate((t) => { const o = [...document.querySelectorAll('[aria-modal="true"]')].pop(); if (!o) return false; const el = [...o.querySelectorAll('[role="button"], [tabindex="0"]')].find((e) => (e.innerText || "").trim() === t || e.getAttribute("aria-label")?.startsWith(t === "✕" ? "Zamknij" : t)); if (!el) return false; el.click(); return true; }, t).catch(() => false);
          if (ok) { await czekaj(900); if ((await ctx.oknaOtwarte()) < n0) return true; }
        }
        return false;
      }
      // pełnoekranowe widoki „inline” (Więcej → Sponsorzy itp.): przycisk ‹ Wstecz
      return ctx.klik(p.getByRole("button", { name: "Wstecz" }), { cicho: true, limit: 1500, proby: 1 });
    },
    /** przewija tekst do widoku i robi zrzut (sekcje długich ekranów) */
    async zrzutPrzy(tekst, nazwa, opis) {
      const el = p.getByText(tekst).first();
      try { await el.waitFor({ state: "attached", timeout: 5000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); await czekaj(900); await ctx.zrzut(nazwa, opis); return true; }
      catch { nawigacja.push({ rozmiar, krok: nazwaSekcji + "/" + nazwa, blad: `nie znaleziono sekcji „${tekst}”` }); log("  ⚠ brak sekcji:", tekst); return false; }
    },
    async start(czyscic = true) {
      await p.goto(URL_GRY, { timeout: 180000 });
      await p.waitForLoadState("load").catch(() => {});
      // czysty stan (bez zapisu), pełna grafika 3D, bez muzyki (wyskakujący pasek „Teraz gra” zasłaniałby treść)
      for (let i = 0; i < 3; i++) try { await p.evaluate(async (czyscic) => {
        if (czyscic) { localStorage.clear(); try { for (const d of (await indexedDB.databases?.()) ?? []) indexedDB.deleteDatabase(d.name); } catch { /* */ } }
        localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0");
      }, czyscic); break; } catch { await p.waitForTimeout(2000); await p.waitForLoadState("load").catch(() => {}); } // przeładowanie w trakcie — ponów
      await p.reload({ timeout: 180000 });
      await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 90000 }).catch(() => {});
      await czekaj(2500); konsola = [];
    },
    warunki: (w) => p.evaluate((w) => { if (w) localStorage.setItem("dz_zrzuty_warunki", JSON.stringify(w)); else localStorage.removeItem("dz_zrzuty_warunki"); }, w),
  };
  log(`▶ ${nazwaSekcji} @ ${rozmiar}`);
  try { await cialo(ctx); }
  catch (e) {
    if (/crashed|Target closed|has been closed/i.test(e.message)) { log("  ✖ awaria przeglądarki:", e.message.split("\n")[0]); await b.close().catch(() => {}); return false; }
    nawigacja.push({ rozmiar, krok: nazwaSekcji, blad: "wyjątek: " + e.message.split("\n")[0].slice(0, 200) }); log("  ✖", e.message.split("\n")[0]); try { await ctx.zrzut("awaria", "stan ekranu po wyjątku"); } catch { /* */ }
  }
  await b.close().catch(() => {});
  if (padla) { log("  ✖ karta przeglądarki padła w trakcie sekcji"); return false; }
  return true;
}

/** Wolna pamięć (MB) z /proc/meminfo — na przeciążonej maszynie (kilka buildów naraz) karta Chromium pada z braku pamięci. */
const wolnaPamiec = () => { try { return +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8"))[1]) / 1024; } catch { return Infinity; } };

/** Sesja z ponowieniem: czeka na wolną pamięć, a po awarii karty (OOM) powtarza sekcję od zera (do 3 razy). */
async function sesja(szer, wys, nazwaSekcji, cialo) {
  const rozmiar = `${szer}x${wys}`; let najlepsza = null;
  fs.rmSync(path.join(WY, "_proba"), { recursive: true, force: true });
  for (let proba = 1; proba <= 6; proba++) {
    for (let t = 0; t < 240 && wolnaPamiec() < 3000; t++) { if (t % 12 === 0) log(`  … czekam na wolną pamięć (${Math.round(wolnaPamiec())} MB)`); await new Promise((r) => setTimeout(r, 5000)); }
    const n0 = rekordy.length, nn0 = nawigacja.length;
    if (await sesjaRaz(szer, wys, nazwaSekcji, cialo)) return;
    // nieudana próba: zapamiętujemy jej zrzuty (pliki na dysku), a gdy kolejne próby też padną — zostaje najdłuższa
    const czesc = { rekordy: rekordy.splice(n0), nawigacja: nawigacja.splice(nn0) };
    if (!najlepsza || czesc.rekordy.length > najlepsza.rekordy.length) {
      najlepsza = czesc;
      fs.mkdirSync(path.join(WY, "_proba"), { recursive: true }); // kopia plików — następna próba nadpisze te same nazwy
      for (const r of czesc.rekordy) try { fs.copyFileSync(path.join(WY, r.plik), path.join(WY, "_proba", path.basename(r.plik))); } catch { /* */ }
    }
    log(`  ↻ ponawiam ${nazwaSekcji} @ ${rozmiar} (próba ${proba + 1})`);
  }
  if (najlepsza) {
    for (const r of najlepsza.rekordy) try { fs.copyFileSync(path.join(WY, "_proba", path.basename(r.plik)), path.join(WY, r.plik)); } catch { /* */ }
    rekordy.push(...najlepsza.rekordy); nawigacja.push(...najlepsza.nawigacja);
  }
  nawigacja.push({ rozmiar, krok: nazwaSekcji, blad: `awaria przeglądarki (brak pamięci?) — 6 prób nieudanych${najlepsza ? `, zostaje częściowa próba (${najlepsza.rekordy.length} zrzutów)` : ""}` });
}

// ———————————————————————————————————————— sekcje
async function sekcjaMenu(c) {
  await c.start();
  await c.zrzut("menu", "Menu główne (bez zapisu)");
  await c.klik("Nowa kariera"); await c.przewin("nowa_kariera", "Nowa kariera — tryb gry, ligi krajowe, województwa", 3);
  await c.klik("Śląskie", { dokladnie: true }); await c.przewin("region_slaskie", "Województwo śląskie — wybór ligi", 2);
  if (await c.klik("Klasa B", { dokladnie: true, cicho: true })) { await c.przewin("liga_klasaB", "Klasa B — grupy / kluby", 2); await c.klik("Wstecz", { cicho: true }); }
  await c.klik("Wstecz", { cicho: true }); await c.czekaj(800);
  if (!(await c.widac("PKO BP Ekstraklasa"))) { await c.p.reload(); await c.czekaj(4000); await c.klik("Nowa kariera"); }
  await c.klik("PKO BP Ekstraklasa"); await c.przewin("klub_ekstraklasa", "Wybór klubu — Ekstraklasa", 2);
  await c.klik("＋ Stwórz własny klub", { cicho: true }) && (await c.przewin("kreator_klubu", "Kreator własnego klubu", 3), await c.zamknij(), await c.czekaj(500));
  await c.p.goBack().catch(() => {});
  await c.p.goto(URL_GRY).catch(() => {}); await c.czekaj(4000);
  await c.klik("Szybki mecz"); await c.przewin("szybki_mecz", "Szybki mecz — wybór drużyn", 2);
  await c.klik("Wstecz", { cicho: true }); await c.klik("Wyzwania", { cicho: true }) && (await c.przewin("wyzwania", "Wyzwania", 2));
}

async function nowaKariera(c, liga = "PKO BP Ekstraklasa", klub = "Lech Poznań") {
  await c.start();
  await c.klik("Nowa kariera"); await c.klik(liga);
  // przycisk „Wybierz ›” w wierszu wybranego klubu
  const wiersz = c.p.locator("div", { hasText: klub }).filter({ hasText: "Wybierz ›" }).last();
  const przycisk = wiersz.getByText("Wybierz ›").first();
  if (!(await c.klik(przycisk, { limit: 10000 }))) await c.klik("Wybierz ›");
  await c.czekaj(6000);
}

async function sekcjaKariera(c) {
  await nowaKariera(c);
  if (await c.widac("Pomiń samouczek")) { await c.zrzut("samouczek", "Samouczek po starcie kariery"); await c.klik("Pomiń samouczek"); }
  // zakładki kariery
  await c.przewin("klub", "Zakładka Klub (pulpit) — okres przygotowawczy", 7);
  await c.klik("Skład", { dokladnie: true }); await c.przewin("sklad_kadra", "Skład — kadra / boisko", 5);
  await c.klik("Taktyka", { dokladnie: true }); await c.przewin("sklad_taktyka", "Skład — taktyka (formacja, zgranie, asystent, odprawa)", 12); // zakładki bez ikon (Kadra / Taktyka / Rezerwy / Kartki / Ust.)
  await c.klik("Ust.", { dokladnie: true }); await c.przewin("sklad_ustawienia", "Skład — ustawienia (stałe fragmenty, kapitan)", 3);
  await c.klik("Kadra", { dokladnie: true });
  // profil zawodnika: pierwszy wiersz kadry z nazwiskiem (klikalny element z OVR)
  const otwarty = await profil(c);
  if (otwarty) {
    await c.przewin("profil_zawodnika", "Profil zawodnika", 5);
    if (await c.klik("💬 Porozmawiaj", { cicho: true })) { await c.czekaj(6000); await c.zrzut("rozmowa_3d", "Rozmowa z zawodnikiem (3D)", { scena3d: true }); await c.przewin("rozmowa_opcje", "Rozmowa — opcje", 2); await c.zamknij(); }
    await c.zamknij();
  }
  await c.klik("Tabela", { dokladnie: true }); await c.zrzut("tabela", "Tabela ligi");
  for (const [t, n] of [["Strzelcy", "tabela_strzelcy"], ["⭐ XI kolejki", "tabela_xi"]]) if (await c.klik(t, { dokladnie: true, cicho: true })) await c.zrzut(n, "Tabela — " + t);
  await c.klik("Mecze", { dokladnie: true }); await c.przewin("terminarz", "Terminarz", 3);
  await c.klik("Transfery", { dokladnie: true }); await c.przewin("transfery", "Transfery — bez klubu", 2);
  for (const [t, n] of [["Z klubów", "transfery_kluby"], ["🔁 Wypożycz", "transfery_wypozycz"], ["🏷 Sprzedaj", "transfery_sprzedaj"]]) if (await c.klik(t, { dokladnie: true, cicho: true })) await c.zrzut(n, "Transfery — " + t);
  await sekcjaWiecej(c);
  // dalej w czasie: start rozgrywek → mecz symulowany → konferencja, wiadomości, decyzje
  await c.klik("Klub", { dokladnie: true });
  await c.klik("⏩ Do startu rozgrywek", { cicho: true, limit: 5000 }); await c.czekaj(4000);
  await zamknijWyskakujace(c, "po_okresie");
  await c.przewin("klub_sezon", "Klub — sezon, przed 1. kolejką", 5);
  await c.zrzutPrzy("Wiadomości", "wiadomosci", "Pulpit — wiadomości");
  if (await c.klik("🔍 Scouting rywala", { cicho: true })) { await c.przewin("scouting_rywala", "Scouting rywala", 3); await c.zamknij(); }
  await c.klik("⏩ Do meczu", { cicho: true }); await c.czekaj(3000); await zamknijWyskakujace(c, "przed_meczem");
  if (await c.widac("Konferencja") || await c.widac("konferencja")) await c.zrzut("konferencja_przed", "Konferencja przedmeczowa", { pauza: 3000 });
  // pierwszy mecz — szybko (bez transmisji), potem konferencja / podsumowanie
  await c.klik("Rozegraj mecz ›", { limit: 8000 }); await c.czekaj(6000);
  await zamknijWyskakujace(c, "po_meczu");
  await c.przewin("klub_po_meczu", "Klub po 1. kolejce", 4);
  if (await c.widac("Decyzje") || await c.widac("decyzj")) await c.zrzutPrzy("ecyzj", "decyzje", "Decyzje na pulpicie");
  await c.zrzutPrzy("Wiadomości", "wiadomosci_po_meczu", "Wiadomości po meczu");
  await c.klik("Tabela", { dokladnie: true }); await c.zrzut("tabela_po_1_kolejce", "Tabela po 1. kolejce");
  await c.klik("Klub", { dokladnie: true });
  // mecz w karierze: przedmecz, 3D → widok 2D
  await c.klik("⏩ Do meczu", { cicho: true }); await c.czekaj(3000); await zamknijWyskakujace(c, "przed_meczem2");
  if (await c.klik("📺 Na żywo", { cicho: true, limit: 6000 })) {
    await c.przewin("przedmecz", "Przedmecz (kariera)", 3);
    if (await c.klik("Zasymuluj przedmecz", { cicho: true, limit: 30000 })) await c.czekaj(3000);
    await c.klik("Rozpocznij mecz", { limit: 40000 }); await c.czekaj(9000);
    await c.zrzut("mecz_3d_kariera", "Mecz 3D w karierze", { scena3d: true });
    await c.klik("⚙", { dokladnie: true, limit: 20000 });
    if (await c.klik("🗺 Widok 2D", { limit: 20000 })) { await c.czekaj(4000); await c.przewin("mecz_2d", "Mecz — widok 2D", 3); }
    for (const t of ["Statystyki", "Składy", "Taktyka"]) if (await c.klik(t, { cicho: true, limit: 3000 })) await c.zrzut("mecz_2d_" + t.toLowerCase(), "Mecz 2D — " + t);
  }
}

/** Wyskakujące okna/ekrany (konferencja, podsumowania, oferty) — fotografuje i zamyka */
async function zamknijWyskakujace(c, nazwa) {
  for (let i = 0; i < 4; i++) {
    const n = await c.oknaOtwarte();
    if (!n) return;
    const tekst = await c.p.evaluate(() => ([...document.querySelectorAll('[aria-modal="true"]')].pop()?.innerText || "").slice(0, 60).replace(/\s+/g, " "));
    const konf = /konferencj|dziennikar|pytani/i.test(tekst);
    await c.zrzut(`${nazwa}_okno${i + 1}`, konf ? "Konferencja prasowa (3D)" : "Okno: " + tekst, { pauza: konf ? 4000 : 800, scena3d: konf });
    if (!(await c.zamknij())) {
      // konferencja nie zamyka się Escape — odpowiadamy na pytania
      const ok = await c.p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].pop(); const b = o && [...o.querySelectorAll('[role="button"], [tabindex="0"]')].filter((e) => e.getBoundingClientRect().height > 20).pop(); if (!b) return false; b.click(); return true; });
      if (!ok) return; await c.czekaj(1500);
    }
  }
}

async function profil(c) {
  // pierwszy klikalny wiersz kadry z oceną — wiersz zawiera plakietkę pozycji
  const cel = await c.p.evaluate(() => {
    const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((e) => { const t = e.innerText || ""; const r = e.getBoundingClientRect(); return r.top > 120 && r.height > 30 && r.height < 120 && /\b(BR|ŚO|LO|PO|ŚP|ŚPD|ŚPO|LP|PP|N|LS|PS)\b/.test(t) && /[A-ZŁŚŻ][a-ząćęłńóśźż]+/.test(t); });
    if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 };
  });
  if (!cel) { nawigacja.push({ rozmiar: c.rozmiar, krok: "profil", blad: "nie znaleziono wiersza zawodnika" }); return false; }
  await c.p.mouse.click(cel.x, cel.y); await c.czekaj(2000);
  return (await c.oknaOtwarte()) > 0;
}

const WIECEJ = [
  ["Trening", "trening", 3], ["Akademia", "akademia", 3], ["Sztab", "sztab", 3], ["Stroje", "stroje", 3],
  ["Finanse", "finanse", 4], ["Muzyka", "ustawienia_muzyka", 2], ["Historia transferów", "historia_transferow", 2], ["Sponsorzy", "sponsorzy", 3],
  ["Sklep klubowy", "sklep", 3], ["Album kart", "album_kart", 2], ["Dziennik kariery", "dziennik", 2], ["Muzeum klubu", "muzeum_trofea", 4],
  ["Zdjęcia drużyny", "zdjecia", 2], ["Mój klub", "moj_klub", 4], ["Kariera trenera", "kariera_trenera_trofea", 3], ["Puchar", "puchar", 2],
  ["Wszystkie ligi", "wszystkie_ligi", 2], ["Encyklopedia", "encyklopedia", 2], ["Autorzy zdjęć i źródła", "autorzy", 1],
];

async function sekcjaWiecej(c) {
  await c.klik("Więcej", { dokladnie: true });
  await c.przewin("wiecej", "Więcej — centrum klubu", 3);
  for (const [tytul, nazwa, ile] of WIECEJ) {
    if (TYLKO_WIECEJ && !TYLKO_WIECEJ.has(nazwa)) continue;
    if (!(await c.klik(tytul, { dokladnie: true }))) continue;
    await c.czekaj(tytul === "Mój klub" || tytul === "Muzeum klubu" || tytul === "Kariera trenera" ? 4000 : 1200);
    await c.przewin(nazwa, "Więcej → " + tytul, ile);
    if (tytul === "Mój klub") {
      await c.zrzutPrzy("Kronika", "kronika", "Mój klub — kronika klubu");
      await c.zrzutPrzy("Stadion z lotu ptaka", "stadion", "Mój klub — stadion 3D (z lotu ptaka)");
      if (await c.klik("🗺 Pokaż plan 2D", { cicho: true, limit: 3000 })) await c.zrzut("stadion_2d", "Mój klub — plan stadionu 2D");
    }
    if (tytul === "Sztab" && await c.klik("Skaut", { cicho: true, limit: 3000 })) await c.przewin("skauting", "Sztab → skauting", 3);
    if (tytul === "Kariera trenera" && await c.klik("Trofea", { cicho: true, limit: 3000 })) { await c.czekaj(3000); await c.zrzut("trofea", "Trofea"); }
    if (tytul === "Akademia" && await c.klik("U-19", { dokladnie: true, cicho: true, limit: 3000 })) await c.przewin("akademia_u19", "Akademia — U-19", 2);
    for (let i = 0; i < 3 && ((await c.oknaOtwarte()) > 0 || await c.widac("Centrum klubu") === false); i++) await c.zamknij();
    if (!(await c.widac("Centrum klubu"))) { await c.klik("Klub", { dokladnie: true, cicho: true }); await c.klik("Więcej", { dokladnie: true }); }
  }
  // widżety pod kafelkami
  for (const [t, n, o] of [["Klub i otoczenie", "wiecej_otoczenie", "Osiągnięcia"], ["Mapa", "mapa", "Mapa województwa"], ["Grafika", "ustawienia_grafika", "Ustawienia grafiki"]]) await c.zrzutPrzy(t, n, o);
}
const TYLKO_WIECEJ = arg("--wiecej") ? new Set(arg("--wiecej").split(",")) : null;

const KAMERY = [["Reżyser", "rezyser"], ["TV", "tv"], ["Zza bramki", "zza_bramki"], ["Z góry", "z_gory"], ["Zbliżenie", "zblizenie"], ["Kamera zawodnika", "kamera_zawodnika"], ["Obrotowa", "obrotowa"], ["Trybuna kibiców", "trybuna_kibicow"]];
const SCENARIUSZE = [
  { id: "ekstraklasa_dzien", liga: "PKO BP Ekstraklasa", dom: "Lech Poznań", gosc: "Legia Warszawa", warunki: { noc: false, wieczor: false, pogoda: "slonce" } },
  { id: "ekstraklasa_noc", liga: "PKO BP Ekstraklasa", dom: "Górnik Zabrze", gosc: "Raków Częstochowa", warunki: { noc: true, wieczor: false, pogoda: "slonce" } },
  { id: "klasaB_deszcz", woj: "Śląskie", liga: "Klasa B", ligaWzor: /^Klasa B/, warunki: { noc: false, wieczor: false, pogoda: "deszcz" } },
];

async function sekcjaMecz3D(c, sc) {
  await c.start();
  await c.warunki(sc.warunki);
  await c.klik("Szybki mecz");
  if (sc.woj) await c.klik(sc.woj, { dokladnie: true });
  if (sc.liga) await c.klik(sc.ligaWzor ? c.p.getByText(sc.ligaWzor) : sc.liga, { dokladnie: !sc.liga.startsWith("PKO") }); // chipy lig: „Klasa B Bytom” itd.
  await c.czekaj(1500);
  if (sc.dom) { await c.klik(sc.dom, { dokladnie: true }); await c.klik(sc.gosc, { dokladnie: true }); }
  else { // dwa pierwsze kluby z listy ligi
    const kl = c.p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }).filter({ hasText: sc.liga });
    await c.klik(kl.nth(0), { dokladnie: false, ostatni: false }); await c.klik(kl.nth(1), { ostatni: false });
  }
  await c.zrzut("wybor", `Szybki mecz — ${sc.id}`);
  await c.klik(c.p.getByText("Graj mecz", { exact: true }), { ostatni: false }); await c.czekaj(8000);
  await c.przewin("przedmecz", "Przedmecz — " + sc.id, 2);
  if (await c.klik("Zasymuluj przedmecz", { cicho: true, limit: 20000 })) await c.czekaj(5000);
  await c.zrzut("przedmecz_po", "Po przedmeczu");
  await c.klik("Rozpocznij mecz", { limit: 40000 });
  await c.czekaj(10000);
  await c.zrzut("start", "Początek meczu 3D (prezentacja)", { scena3d: true });
  // pominięcie prezentacji: klik w płótno
  const pl = await c.p.evaluate(() => { const r = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
  if (pl) { await c.p.mouse.click(pl.x, pl.y); await c.czekaj(4000); }
  const kamery = SZYBKO ? KAMERY.slice(0, 3) : KAMERY;
  for (const [t, n] of kamery) {
    if (!(await c.klik(t, { limit: 20000 }))) continue;
    await c.czekaj(n === "rezyser" || n === "tv" ? 7000 : 5000);
    await c.zrzut("kamera_" + n, `${sc.id} — kamera ${t}`, { scena3d: true });
  }
  await c.klik("TV", { cicho: true, limit: 10000 });
  await c.klik("⚙", { dokladnie: true, cicho: true, limit: 10000 });
  if (await c.klik("🗺 Widok 2D", { cicho: true, limit: 15000 })) { await c.czekaj(3000); await c.zrzut("widok_2d", sc.id + " — widok 2D"); }
  // sesja 6: taktyka i zmiany w trakcie meczu (zakładki panelu pod boiskiem)
  for (const [t, n] of [["📋 Taktyka", "taktyka_live"], [/🔄 Zmiany/, "zmiany_live"]]) if (await c.klik(typeof t === "string" ? t : c.p.getByText(t), { cicho: true, limit: 5000 })) await c.przewin(n, `${sc.id} — ${n}`, 3);
}

// ———————————————————————————————————————— przebieg
const chce = (s) => !TYLKO || TYLKO.has(s);
for (const [szer, wys] of ROZMIARY) {
  if (chce("menu")) await sesja(szer, wys, "menu", sekcjaMenu);
  if (chce("kariera")) await sesja(szer, wys, "kariera", sekcjaKariera);
  if (chce("mecz3d")) for (const sc of SCENARIUSZE) if (!arg("--scenariusze") || arg("--scenariusze").split(",").includes(sc.id)) await sesja(szer, wys, "mecz3d_" + sc.id, (c) => sekcjaMecz3D(c, sc));
}

log("• analiza pikseli" + (POROWNAJ ? " i porównanie z " + POROWNAJ : ""));
const b = await chromium.launch();
const zniknely = await analizuj(b, WY, rekordy, POROWNAJ);
await b.close();
const raport = { start: znacznik, czas: (Date.now() - T0) / 1000, html: URL_GRY, porownaj: POROWNAJ, rozmiary: ROZMIARY, zrzuty: rekordy, nawigacja, zniknely };
fs.writeFileSync(path.join(WY, "raport.json"), JSON.stringify(raport, null, 1));
galeria(WY, raport);
// podsumowanie w terminalu
const licz = {}; for (const r of rekordy) for (const u of r.usterki) licz[u.typ] = (licz[u.typ] || 0) + 1;
const zKonsola = rekordy.filter((r) => r.konsola.length).length;
console.log(`\n✔ ${rekordy.length} zrzutów → ${WY}/index.html`);
console.log("  uwagi:", JSON.stringify(licz), `· zrzuty z błędami konsoli: ${zKonsola}`);
if (nawigacja.length) { console.log("  problemy nawigacji:"); for (const n of nawigacja) console.log(`   - [${n.rozmiar}] ${n.krok}: ${n.blad}`); }
if (POROWNAJ) { const zm = rekordy.filter((r) => r.roznica && !r.roznica.nowy && r.roznica.procent > 0.5); console.log(`  zmienione >0,5%: ${zm.length}`, zm.slice(0, 30).map((r) => `${r.plik} (${r.roznica.procent}%)`).join(", ")); if (zniknely.length) console.log("  zniknęły:", zniknely.join(", ")); }
fs.rmSync(path.join(BAZA, "ostatni"), { force: true }); try { fs.symlinkSync(WY, path.join(BAZA, "ostatni")); } catch { /* */ }
