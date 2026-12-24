#!/usr/bin/env node
// REGRESJA WYDAJNOŚCI „Dziewiątki” — Playwright (Chromium) + CDP, telefon (viewport iPhone, CPU spowolnione 4×).
//   node scripts/wydajnosc/mierz.mjs [--porownaj] [--etykieta baza] [--strona katalog | --url adres] [--buduj] [--profil]
//                                    [--dni 60] [--bez-3d] [--bez-sezonow] [--cpu 4] [--wzgledem etykieta]
// Mierzy na kompilacji STRONY (folder PWA jak na GitHub Pages — z podziałem kodu; domyślnie $SCRATCH/strona_test z
// scratchpad/bin/bramka_strona.sh, albo --buduj do własnego katalogu), serwowanej lokalnie przez http:
//   • czas do menu, czas nowej kariery (kroki kreatora), okres przygotowawczy,
//   • dalejDzien przez N dni (średnio / p95 / max; sam silnik i z odświeżeniem widoku), autozapis (JSON + IndexedDB),
//   • sterta JS (po GC) w menu / po starcie kariery / po N dniach, długie zadania (>50 ms) w każdej fazie,
//   • czas otwarcia głównych ekranów (zakładki — Event Timing: od dotknięcia do namalowania klatki),
//   • mecz 3D: FPS / 1% low / wywołania rysowania — przez istniejący scripts/silnik/audyt.mjs (bez dublowania),
//   • rozmiar zapisu po 1 i 3 sezonach — headless, prawdziwy silnik + bot z scripts/testy-gry/kariera.ts.
// Wyniki dopisuje do $SCRATCH/wydajnosc/historia.json i ALARMUJE, gdy metryka pogorszyła się o >15% względem
// poprzedniego pomiaru (albo --wzgledem <etykieta>); --porownaj drukuje pełną tabelę przed/po. Kod wyjścia 3 = alarm.
// --profil: profil CPU (CDP Profiler) nowej kariery + dni + ekranów → profil.cpuprofile i ranking funkcji (self/total).
//   Nazwy funkcji są czytelne tylko w kompilacji bez minifikacji: --buduj-profil (expo export --no-minify).
import { createRequire } from "node:module";
import { execSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const TU = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.WYDAJNOSC_TMP || (fs.existsSync(SCR) ? SCR : path.join(os.tmpdir(), "dziewiatka-wydajnosc"));
const WY = path.resolve(arg("--wyjscie", path.join(TMP, "wydajnosc")));
const HIST = path.join(WY, "historia.json");
const CPU = +arg("--cpu", 4);
const DNI = +arg("--dni", 60);
const PROG = +arg("--prog", 15); // % pogorszenia → alarm
fs.mkdirSync(WY, { recursive: true });

// Kompilacja strony (folder PWA jak na GitHub Pages: paczka startowa + części ładowane leniwie, herby jako pliki) —
// tak jak scratchpad/bin/bramka_strona.sh, ale do własnego katalogu (nie nadpisuje kompilacji innych narzędzi).
function buduj(katalog, bezMinifikacji) {
  const dist = katalog + "_dist";
  console.log("• kompilacja strony →", katalog, bezMinifikacji ? "(bez minifikacji — czytelny profil)" : "", "(expo export, kilka minut)");
  fs.rmSync(dist, { recursive: true, force: true });
  execSync(`npx expo export --platform web --output-dir ${dist}${bezMinifikacji ? " --no-minify" : ""}`, { cwd: GRA, stdio: "ignore", timeout: 1200000 });
  execSync(`node scripts/build-strona.mjs ${dist} ${katalog}`, { cwd: GRA, stdio: "ignore" });
}
let STRONA = path.resolve(arg("--strona", path.join(TMP, "strona_test")));
if (flaga("--buduj-profil")) { STRONA = path.join(WY, "strona_profil"); buduj(STRONA, true); }
else if (flaga("--buduj")) { STRONA = path.join(WY, "strona"); buduj(STRONA, false); }
if (!arg("--url") && !fs.existsSync(path.join(STRONA, "index.html"))) { console.error("Brak kompilacji strony:", STRONA, "(użyj --buduj albo --strona katalog / --url adres)"); process.exit(1); }

/** Prosty serwer plików strony (jak python -m http.server w bramce) na wolnym porcie. */
async function serwer(kat) {
  const http = await import("node:http");
  const TYPY = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".css": "text/css", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ttf": "font/ttf" };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent((req.url || "/").split("?")[0]); if (u.endsWith("/")) u += "index.html";
    // bez service workera: w tle pobierałby całą grę, a po instalacji przeładowuje stronę (audyt 3D gubił kontekst)
    if (/\/sw\.js$/.test(u)) { res.writeHead(404); return res.end(); }
    const f = path.join(kat, path.normalize(u).replace(/^(\.\.[/\\])+/, ""));
    if (!f.startsWith(kat) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPY[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  return { srv, url: `http://127.0.0.1:${srv.address().port}/` };
}

// ———————————————————— metryki: [klucz, opis, jednostka, kierunek (-1 mniej = lepiej, +1 więcej = lepiej), minimalna różnica bezwzględna do alarmu]
const METRYKI = [
  ["start_do_menu_ms", "start → menu główne", "ms", -1, 300],
  ["nowa_kariera_ms", "nowa kariera (suma kroków kreatora)", "ms", -1, 300],
  ["okres_przygotowawczy_ms", "okres przygotowawczy (dni do startu ligi)", "ms", -1, 300],
  ["dzien_sr_ms", "dalejDzien — średnio (silnik)", "ms", -1, 15],
  ["dzien_p95_ms", "dalejDzien — p95 (silnik)", "ms", -1, 30],
  ["dzien_max_ms", "dalejDzien — max (silnik)", "ms", -1, 60],
  ["dzien_render_sr_ms", "dzień z odświeżeniem widoku — średnio", "ms", -1, 20],
  ["dzien_render_max_ms", "dzień z odświeżeniem widoku — max", "ms", -1, 80],
  ["dzien_meczowy_sr_ms", "dzień meczowy — średnio (silnik)", "ms", -1, 30],
  ["autozapis_ms", "autozapis (JSON + IndexedDB)", "ms", -1, 40],
  ["zapis_przegladarka_kb", `rozmiar zapisu po ${DNI} dniach (przeglądarka)`, "KB", -1, 100],
  ["zapis_1_sezon_kb", "rozmiar zapisu po 1 sezonie", "KB", -1, 100],
  ["zapis_3_sezony_kb", "rozmiar zapisu po 3 sezonach", "KB", -1, 150],
  ["node_dzien_sr_ms", "dalejDzien headless (node, bez spowolnienia) — średnio", "ms", -1, 5],
  ["node_nowy_sezon_ms", "nowySezon headless — średnio", "ms", -1, 100],
  ["sterta_menu_mb", "sterta JS w menu (po GC)", "MB", -1, 5],
  ["sterta_kariera_mb", "sterta JS po starcie kariery (po GC)", "MB", -1, 5],
  ["sterta_dni_mb", `sterta JS po ${DNI} dniach (po GC)`, "MB", -1, 5],
  ["dlugie_n", "długie zadania (>50 ms) — liczba (bez meczu 3D)", "", -1, 5],
  ["dlugie_ms", "długie zadania — łączny czas", "ms", -1, 300],
  ["ekrany_sr_ms", "otwarcie zakładki — średnio", "ms", -1, 30],
  ["ekrany_max_ms", "otwarcie zakładki — max", "ms", -1, 50],
  ["mecz3d_fps_4x", `mecz 3D — FPS przy CPU ${CPU}×`, "fps", +1, 3],
  ["mecz3d_low_4x", `mecz 3D — 1% low przy CPU ${CPU}×`, "fps", +1, 3],
  ["mecz3d_fps_1x", "mecz 3D — FPS przy CPU 1×", "fps", +1, 3],
  ["mecz3d_wywolania", "mecz 3D — wywołania rysowania / klatkę", "", -1, 20],
  ["mecz3d_dlugie_4x", `mecz 3D — długie zadania przy CPU ${CPU}×`, "", -1, 5],
];

// ———————————————————— wstrzykiwane przed startem aplikacji
const INIT = () => {
  window.__dzPomiar = true; // włącza hak src/ui/pomiarWydajnosci.ts (window.__dz)
  const W = (window.__wyd = { dlugie: [], zdarzenia: [], klik: 0 });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) W.dlugie.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch { /* */ }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) W.zdarzenia.push([e.name, e.startTime, e.duration]); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch { /* */ }
  addEventListener("pointerdown", () => { W.klik = performance.now(); }, true);
};

const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const r1 = (x) => (x == null || Number.isNaN(x) ? null : Math.round(x * 10) / 10);
const sr = (t) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : null);
const kw = (t, q) => { const s = [...t].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : null; };

async function przegladarka(wynik, szczegoly, URL) {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
  const tel = devices["iPhone 13"];
  const ctx = await b.newContext({ serviceWorkers: "block", viewport: tel.viewport, deviceScaleFactor: tel.deviceScaleFactor, isMobile: true, hasTouch: true, userAgent: tel.userAgent });
  const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.dismiss());
  await p.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await cdp.send("HeapProfiler.enable");
  const sterta = async () => { await cdp.send("HeapProfiler.collectGarbage"); await czekaj(300); return r1((await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576); };
  const profil = flaga("--profil") || flaga("--buduj-profil");
  if (profil) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 250 }); }
  const fazy = {}; let odFazy = 0;
  const zamknijFaze = async (n) => { const t = await p.evaluate(() => performance.now()); const d = await p.evaluate((od) => window.__wyd.dlugie.filter((x) => x[0] >= od), odFazy); fazy[n] = { dlugie_n: d.length, dlugie_ms: Math.round(d.reduce((a, x) => a + x[1], 0)), max_ms: Math.round(Math.max(0, ...d.map((x) => x[1]))) }; odFazy = t; };
  const czekajTekst = (t, lim = 120000) => p.waitForFunction((t) => (document.body?.textContent || "").includes(t) ? performance.now() : false, t, { polling: "raf", timeout: lim }).then((h) => h.jsonValue());
  const kroki = {};
  /** klik (dotknięcie) + czekanie na tekst: czas od pointerdown do klatki, w której tekst jest w DOM */
  const krok = async (nazwa, tekst, exact, cel, lim) => {
    const loc = exact ? p.getByText(tekst, { exact: true }).last() : p.getByText(tekst).first();
    await loc.waitFor({ state: "visible", timeout: 60000 });
    await loc.click({ timeout: 60000 });
    const tk = await czekajTekst(cel, lim); const t0 = await p.evaluate(() => window.__wyd.klik);
    kroki[nazwa] = Math.round(tk - t0); console.log(`  ${nazwa}: ${kroki[nazwa]} ms`);
    await czekaj(400);
  };

  // 1) start → menu
  console.log("• start (CPU", CPU + "×, iPhone 13)");
  await p.goto(URL, { waitUntil: "commit", timeout: 300000 });
  wynik.start_do_menu_ms = Math.round(await czekajTekst("Nowa kariera", 300000));
  console.log("  menu po", wynik.start_do_menu_ms, "ms");
  await czekaj(3000); await zamknijFaze("start");
  wynik.sterta_menu_mb = await sterta();

  // 2) nowa kariera (jak scripts/silnik/audyt.mjs: Śląskie → Klasa C → Racibórz)
  if (profil) await cdp.send("Profiler.start");
  console.log("• nowa kariera");
  await krok("menu→kreator", "Nowa kariera", false, "Śląskie");
  await krok("województwo", "Śląskie", true, "Klasa C");
  await krok("liga→lista klubów", "Klasa C", true, "Racibórz");
  await krok("klub→karta", "Racibórz", false, "Wybierz ›");
  await krok("wybór→pulpit", "Wybierz ›", false, "Pomiń samouczek", 180000);
  wynik.nowa_kariera_ms = Object.values(kroki).reduce((a, b) => a + b, 0);
  szczegoly.kroki_kariery = kroki;
  try { await p.getByText("Pomiń samouczek").first().click({ timeout: 10000 }); } catch { /* */ }
  await czekaj(1500); await zamknijFaze("nowa_kariera");
  wynik.sterta_kariera_mb = await sterta();
  if (!(await p.evaluate(() => !!window.__dz?.stan()))) throw new Error("brak haka window.__dz — kompilacja bez src/ui/pomiarWydajnosci.ts (przebuduj)");

  // 3) zakładki (dotknięcie paska) zaraz po starcie kariery (później konferencje/rozmowy zasłaniają pasek) — Event Timing:
  //    od wejścia do namalowania klatki po obsłudze
  console.log("• ekrany");
  const ekrany = {};
  for (const z of ["Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub"]) {
    const od = await p.evaluate(() => performance.now());
    try { await p.getByText(z, { exact: true }).last().click({ timeout: 30000 }); }
    catch (e) { console.log("  brak zakładki", z, String(e.message).split("\n").slice(0, 3).join(" | ")); await p.screenshot({ path: path.join(WY, "brak_zakladki.png") }).catch(() => {}); continue; }
    await czekaj(1200);
    const ms = await p.evaluate((od) => { const e = window.__wyd.zdarzenia.filter((x) => x[1] >= od && /pointer|click|mouse|touch/.test(x[0])); return e.length ? Math.max(...e.map((x) => x[2])) : 16; }, od);
    (ekrany[z] ||= []).push(ms);
  }
  szczegoly.ekrany = Object.fromEntries(Object.entries(ekrany).map(([k, v]) => [k, Math.round(Math.min(...v))]));
  const ek = Object.values(szczegoly.ekrany);
  wynik.ekrany_sr_ms = Math.round(sr(ek)); wynik.ekrany_max_ms = Math.max(...ek);
  console.log("  ", JSON.stringify(szczegoly.ekrany));
  await zamknijFaze("ekrany");
  // 4) okres przygotowawczy + N dni (jak przycisk „Dalej”: dalejDzien + odświeżenie widoku)
  console.log("• okres przygotowawczy");
  const okres = await p.evaluate(async () => {
    const D = window.__dz, s = D.stan(); let n = 0; const t0 = performance.now();
    while (s.okres && n < 120) { D.dalejDzien(s); n++; }
    window.__dz.odswiez(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    return { dni: n, ms: performance.now() - t0 };
  });
  wynik.okres_przygotowawczy_ms = Math.round(okres.ms); szczegoly.okres_dni = okres.dni;
  console.log(`  ${okres.dni} dni, ${wynik.okres_przygotowawczy_ms} ms`);
  await zamknijFaze("okres");
  console.log(`• ${DNI} dni (dalejDzien)`);
  const dni = await p.evaluate(async (N) => {
    const out = [];
    for (let i = 0; i < N; i++) {
      const D = window.__dz, s = D.stan(); if (!s || s.koniecSezonu || s.zwolniony) break;
      const opis = `s${s.sezon} k${s.kolejka} d${s.dzien ?? 0}`; let blad = null, mecz = false;
      const t0 = performance.now(); try { mecz = D.dalejDzien(s); } catch (e) { blad = String(e?.message || e); } const t1 = performance.now();
      window.__dz.odswiez();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      out.push({ opis, silnik: t1 - t0, render: performance.now() - t0, mecz, blad });
      if (blad) break;
    }
    return out;
  }, DNI);
  const ts = dni.map((d) => d.silnik), tr = dni.map((d) => d.render), tm = dni.filter((d) => d.mecz).map((d) => d.silnik);
  Object.assign(wynik, { dzien_sr_ms: r1(sr(ts)), dzien_p95_ms: r1(kw(ts, 0.95)), dzien_max_ms: r1(Math.max(...ts)), dzien_render_sr_ms: r1(sr(tr)), dzien_render_max_ms: r1(Math.max(...tr)), dzien_meczowy_sr_ms: r1(sr(tm)) });
  const najw = [...dni].sort((a, b) => b.silnik - a.silnik)[0];
  szczegoly.dni = { liczba: dni.length, meczowych: tm.length, najwolniejszy: najw ? `${najw.opis} (${Math.round(najw.silnik)} ms${najw.mecz ? ", mecz" : ""})` : null, bledy: dni.filter((d) => d.blad).map((d) => d.opis + ": " + d.blad) };
  console.log(`  śr ${wynik.dzien_sr_ms} ms, p95 ${wynik.dzien_p95_ms}, max ${wynik.dzien_max_ms} (${szczegoly.dni.najwolniejszy}), z renderem śr ${wynik.dzien_render_sr_ms}`);
  const zap = await p.evaluate(async () => {
    const D = window.__dz, s = D.stan(); const t0 = performance.now(); const kb = JSON.stringify(s).length / 1024; const t1 = performance.now();
    await D.zapisz(s); return { kb, json: t1 - t0, calosc: performance.now() - t1 };
  });
  wynik.autozapis_ms = Math.round(zap.calosc); wynik.zapis_przegladarka_kb = Math.round(zap.kb); szczegoly.json_stringify_ms = Math.round(zap.json);
  await zamknijFaze("dni");
  wynik.sterta_dni_mb = await sterta();

  szczegoly.fazy = fazy;
  wynik.dlugie_n = Object.values(fazy).reduce((a, f) => a + f.dlugie_n, 0); wynik.dlugie_ms = Object.values(fazy).reduce((a, f) => a + f.dlugie_ms, 0);
  if (profil) {
    const { profile } = await cdp.send("Profiler.stop");
    const plik = path.join(WY, "profil.cpuprofile"); fs.writeFileSync(plik, JSON.stringify(profile));
    szczegoly.profil = rankingProfilu(profile); szczegoly.profil_plik = plik;
  }
  szczegoly.bledy_strony = bledy.slice(0, 10);
  await b.close();
}

/** Ranking funkcji z profilu CPU: czas własny (self) i całkowity (z wywołanymi), sumowany po funkcji (nazwa+plik+linia). */
function rankingProfilu(pr) {
  const wezly = new Map(pr.nodes.map((n) => [n.id, n])); const rodzic = new Map();
  for (const n of pr.nodes) for (const c of n.children || []) rodzic.set(c, n.id);
  const self = new Map(); const dt = pr.timeDeltas; const lic = new Map();
  for (let i = 0; i < pr.samples.length; i++) lic.set(pr.samples[i], (lic.get(pr.samples[i]) || 0) + (dt[i + 1] ?? dt[i] ?? 0));
  const klucz = (n) => { const c = n.callFrame; return `${c.functionName || "(anon)"} @${(c.url || "").split("/").pop()}:${c.lineNumber + 1}:${c.columnNumber + 1}`; };
  const total = new Map();
  for (const [id, us] of lic) {
    const n = wezly.get(id); const k = klucz(n); self.set(k, (self.get(k) || 0) + us);
    const widziane = new Set(); let x = id;
    while (x != null) { const kk = klucz(wezly.get(x)); if (!widziane.has(kk)) { widziane.add(kk); total.set(kk, (total.get(kk) || 0) + us); } x = rodzic.get(x); }
  }
  const pomin = /^\((root|program|idle|garbage collector)\)/;
  const top = (m) => [...m].filter(([k]) => !pomin.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, us]) => [k, Math.round(us / 1000)]);
  return { self: top(self), total: top(total), gc_ms: Math.round((self.get([...self.keys()].find((k) => k.startsWith("(garbage collector)")) ) || 0) / 1000) };
}

async function mecz3d(wynik, szczegoly, URL) {
  console.log("• mecz 3D (scripts/silnik/audyt.mjs)");
  const kat = path.join(WY, "audyt3d");
  // audyt.mjs otwiera plik (file://…) — dajemy mu stronę-przekierowanie na serwowaną kompilację z podziałem kodu
  // (jego skrypt startowy z addInitScript działa także po przekierowaniu, więc pomiar sceny jest ten sam)
  const przek = path.join(WY, "przekierowanie.html");
  fs.writeFileSync(przek, `<!doctype html><meta http-equiv="refresh" content="0;url=${URL}">`);
  // asynchronicznie — serwer strony działa w tym samym procesie
  const r = await new Promise((ok) => {
    const c = spawn("node", [path.join(GRA, "scripts/silnik/audyt.mjs"), "--html", przek, "--wyjscie", kat, "--sekundy", arg("--sekundy3d", "9"), "--szer", "390", "--dpr", "3"], { cwd: GRA });
    let out = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (out += d));
    const t = setTimeout(() => c.kill("SIGKILL"), 1200000);
    c.on("close", (status) => { clearTimeout(t); ok({ status, stdout: out, stderr: out }); });
  });
  const plik = path.join(kat, "raport.json");
  if (r.status !== 0 || !fs.existsSync(plik)) { szczegoly.mecz3d_blad = (r.stderr || r.stdout || "").slice(-600); console.log("  błąd audytu 3D"); return; }
  const R = JSON.parse(fs.readFileSync(plik, "utf8")); const f1 = R.faz?.cpu_1x, f4 = R.faz?.cpu_4x;
  if (f4) Object.assign(wynik, { mecz3d_fps_4x: f4.fps_sr, mecz3d_low_4x: f4.fps_1proc_low, mecz3d_dlugie_4x: f4.dlugie_zadania });
  if (f1) Object.assign(wynik, { mecz3d_fps_1x: f1.fps_sr, mecz3d_wywolania: f1.wywolania_na_klatke });
  szczegoly.mecz3d = { scena: R.scena, sterta_mb: f1?.sterta_js_mb, trojkaty: f1?.trojkaty_na_klatke, problemy: (R.problemy || []).slice(0, 6), raport: path.join(kat, "raport.html") };
  console.log(`  FPS 1× ${wynik.mecz3d_fps_1x ?? "?"}, ${CPU}× ${wynik.mecz3d_fps_4x ?? "?"} (1% low ${wynik.mecz3d_low_4x ?? "?"}), wywołań ${wynik.mecz3d_wywolania ?? "?"}`);
}

function sezony(wynik, szczegoly) {
  const kod = arg("--scenariusz", "20261203:slaskie-b-bytom:4:istniejacy:kariera:0");
  console.log("• 3 sezony headless (scripts/testy-gry/kariera.ts", kod + ")");
  // --gra KATALOG: inna kopia gry (np. migawka kodu „przed” do porównania)
  const r = spawnSync("npx", ["tsx", "scripts/testy-gry/kariera.ts", kod, JSON.stringify({ sezony: 3, szybko: true })], { cwd: path.resolve(arg("--gra", GRA)), encoding: "utf8", timeout: 3600000, maxBuffer: 1 << 28 });
  const l = (r.stdout || "").split("\n").find((x) => x.startsWith("@@") && x.includes('"wynik"'));
  if (!l) { szczegoly.sezony_blad = (r.stderr || "").slice(-600); console.log("  błąd przebiegu headless"); return; }
  const w = JSON.parse(l.slice(2)).wynik;
  wynik.zapis_1_sezon_kb = w.rozmiaryKB[0] ?? null; wynik.zapis_3_sezony_kb = w.rozmiaryKB[2] ?? null;
  wynik.node_dzien_sr_ms = w.czasy.srDniaMs; wynik.node_nowy_sezon_ms = Math.round(sr(w.czasy.nowySezonMs) ?? 0);
  szczegoly.sezony = { klub: w.klub, liga: w.ligaStart, rozmiaryKB: w.rozmiaryKB, czasy: w.czasy, przerwana: w.przerwana ?? null, problemy: w.problemy.length };
  console.log(`  zapis: ${w.rozmiaryKB.join(" → ")} KB, dzień (node) śr ${w.czasy.srDniaMs} ms, max ${w.czasy.maxDniaMs} ms (${w.czasy.maxDzien})`);
}

function porownaj(teraz, ref, pelna) {
  const alarmy = []; const wiersze = [];
  for (const [k, opis, j, kier, minAbs] of METRYKI) {
    const a = ref?.wyniki?.[k], b = teraz[k];
    if (b == null) continue;
    let zm = null, zle = false;
    if (a != null && a !== 0) {
      zm = ((b - a) / Math.abs(a)) * 100;
      zle = kier < 0 ? zm > PROG && b - a >= minAbs : -zm > PROG && a - b >= minAbs;
    }
    if (zle) alarmy.push(`${opis}: ${a} → ${b} ${j} (${zm > 0 ? "+" : ""}${zm.toFixed(0)}%)`);
    wiersze.push(`${zle ? "!!" : "  "} ${opis.padEnd(54)} ${String(a ?? "—").padStart(9)} → ${String(b).padStart(9)} ${j.padEnd(3)} ${zm == null ? "" : (zm > 0 ? "+" : "") + zm.toFixed(0) + "%"}`);
  }
  if (pelna) { console.log(`\n—— porównanie z „${ref?.etykieta ?? "—"}” (${ref?.data ?? "brak"}) ——`); for (const w of wiersze) console.log(w); }
  return alarmy;
}

(async () => {
  const wynik = {}, szczegoly = {};
  const t0 = Date.now();
  if (!flaga("--bez-sezonow") && !flaga("--tylko-3d")) sezony(wynik, szczegoly);
  const S = arg("--url") ? null : await serwer(STRONA);
  const URL = arg("--url") || S.url;
  try {
    if (!flaga("--tylko-3d")) await przegladarka(wynik, szczegoly, URL);
    if (!flaga("--bez-3d")) await mecz3d(wynik, szczegoly, URL);
  } finally { S?.srv.close(); }
  const hist = fs.existsSync(HIST) ? JSON.parse(fs.readFileSync(HIST, "utf8")) : [];
  const wzg = arg("--wzgledem");
  const ref = wzg ? [...hist].reverse().find((h) => h.etykieta === wzg) : hist[hist.length - 1];
  const wpis = { data: new Date().toISOString(), etykieta: arg("--etykieta", "pomiar"), strona: arg("--url") || STRONA, cpu: CPU, dni: DNI, obciazenie: os.loadavg().map((x) => +x.toFixed(1)), czas_s: Math.round((Date.now() - t0) / 1000), wyniki: wynik, szczegoly };
  const alarmy = ref ? porownaj(wynik, ref, flaga("--porownaj")) : [];
  wpis.alarmy = alarmy;
  hist.push(wpis); fs.writeFileSync(HIST, JSON.stringify(hist, null, 1));
  fs.writeFileSync(path.join(WY, "ostatni.json"), JSON.stringify(wpis, null, 1));
  console.log("\n—— wyniki ——"); for (const [k, opis, j] of METRYKI) if (wynik[k] != null) console.log(`  ${opis.padEnd(54)} ${String(wynik[k]).padStart(9)} ${j}`);
  if (szczegoly.profil) { console.log("\n—— profil CPU: czas własny (ms) ——"); for (const [k, ms] of szczegoly.profil.self.slice(0, 20)) console.log(`  ${String(ms).padStart(6)}  ${k}`); console.log("—— czas całkowity (ms) ——"); for (const [k, ms] of szczegoly.profil.total.slice(0, 25)) console.log(`  ${String(ms).padStart(6)}  ${k}`); }
  if (wpis.obciazenie[0] > os.cpus().length * 1.5) console.log(`\nUWAGA: obciążenie maszyny ${wpis.obciazenie[0]} przy ${os.cpus().length} rdzeniach — czasy mogą być zawyżone (powtórz pomiar).`);
  console.log("\nhistoria:", HIST);
  if (alarmy.length) { console.log(`\nALARM — pogorszenie > ${PROG}% względem „${ref.etykieta}” (${ref.data}):`); for (const a of alarmy) console.log("  ! " + a); process.exit(3); }
  else if (ref) console.log(`\nBez pogorszeń > ${PROG}% względem „${ref.etykieta}”.`);
})().catch((e) => { console.error(e); process.exit(1); });
