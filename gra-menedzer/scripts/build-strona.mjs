// Buduje grę jako FOLDER do publikacji (GitHub Pages / Netlify) — aplikacja webowa (PWA), odchudzona pod szybki start na iPhonie
// (opis: scripts/paczka/README.md):
//  • index.html + _expo/static/js/web/*.js — paczka startowa (menu, silnik gry, dane) i części ładowane przy pierwszym użyciu
//    (mecz 3D, szatnia, rozmowy/konferencje 3D, portrety 3D, trofea…; podział z import() w src/ui/leniwe/),
//  • assets/ — herby i logotypy lig jako WebP (osobne pliki, ładowane, gdy są na ekranie),
//    assets/osadzone/ — duże obrazy wyjęte z paczki startowej (pula portretów, logo, relief mapy…) zamiast base64 w JS,
//  • manifest.webmanifest + ikony — „Dodaj do ekranu początkowego": ikona, pełny ekran bez paska przeglądarki,
//  • sw.js (service worker) — gra działa bez internetu: przy instalacji pobiera rdzeń i wszystkie części JS, herby i portrety
//    dociąga w tle małymi porcjami; pliki z hashem w nazwie zostają w pamięci między wersjami (aktualizacja pobiera tylko zmiany),
//  • _headers — Netlify: index.html i sw.js zawsze świeże, reszta cache'owana na długo.
// Użycie:  npx expo export --platform web && node scripts/build-strona.mjs dist ../strona
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const DIST = process.argv[2] || "dist";
const OUT = process.argv[3] || "../strona";
const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const IKONY = join(REPO, "assets", "ikona");
const JS_URL = "_expo/static/js/web/";
const sha = (b, n = 16) => createHash("sha1").update(b).digest("hex").slice(0, n);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, JS_URL), { recursive: true });

// 1) Skrypty startowe w kolejności z dist/index.html (runtime, wspólne, wejście); pozostałe pliki JS to części leniwe.
const distHtml = readFileSync(join(DIST, "index.html"), "utf8");
// numer wersji dla gracza (jedno źródło: src/data/wersja.json) — wklejany tylko jako znacznik dla test-wydania --po-wydaniu;
// gra czyta go z importu JSON. __WERSJA (skrót plików) zostaje wewnętrzny: cache/PWA, pasek aktualizacji.
const NUMER_WERSJI = (() => { try { return String(JSON.parse(readFileSync(join(REPO, "src/data/wersja.json"), "utf8")).numer); } catch { return "?"; } })();
const startowe = [...distHtml.matchAll(/<script[^>]+src="\/?(_expo\/static\/js\/web\/[^"]+\.js)"/g)].map((m) => m[1].slice(JS_URL.length));
const wszystkieJs = readdirSync(join(DIST, JS_URL)).filter((f) => f.endsWith(".js"));
if (!startowe.length) throw new Error("Brak <script> w dist/index.html — inny format eksportu Expo?");
const leniwe = wszystkieJs.filter((f) => !startowe.includes(f));

// 2) Assety (herby, logotypy) — te same ścieżki co w bundlu (/assets/...), PNG → WebP.
if (existsSync(join(DIST, "assets"))) cpSync(join(DIST, "assets"), join(OUT, "assets"), { recursive: true });
if (existsSync(join(REPO, "public3d"))) cpSync(join(REPO, "public3d"), join(OUT, "3d"), { recursive: true }); // modele/tekstury 3D
if (existsSync(join(REPO, "glosy-modele"))) cpSync(join(REPO, "glosy-modele"), join(OUT, "glosy"), { recursive: true }); // głosy gry (ui/glosy): modele Piper + onnxruntime-web, pobierane leniwie (nie w paczce startowej, nie w sw.js)
if (existsSync(join(REPO, "skaner-modele"))) cpSync(join(REPO, "skaner-modele"), join(OUT, "skaner"), { recursive: true }); // łatka 1.17.1: skaner twarzy (ui/skaner/detektor) — detektor MediaPipe + model, liczony w urządzeniu; pobierany przy pierwszym skanie do własnej pamięci (nie w sw.js)
// 2a) Każdy asset wskazany w JS musi istnieć: herb podmieniony w trakcie `expo export` daje w bundlu inny hash niż plik
//     w dist (→ 404 i puste miejsce zamiast herbu). Brakujący plik bierzemy ze źródła (assets/… po nazwie bazowej, bez hasha),
//     a gdy go nie ma — z pliku o tej samej nazwie bazowej w dist. Bez żadnego źródła build się przerywa z listą braków.
{
  const odw = new Set();
  for (const f of wszystkieJs) for (const m of readFileSync(join(DIST, JS_URL, f), "utf8").matchAll(/["'`](\/assets\/[^"'`?#]+?\.[A-Za-z0-9]{2,5})["'`]/g)) odw.add(m[1]);
  const braki = [], naprawione = [];
  for (const u of odw) {
    const cel = join(OUT, u.slice(1));
    if (existsSync(cel)) continue;
    const kat = dirname(u.slice(1)), plik = u.slice(u.lastIndexOf("/") + 1);
    const mm = plik.match(/^(.*)\.([0-9a-f]{32})\.([A-Za-z0-9]+)$/);
    const baza = mm ? mm[1] : plik.replace(/\.[^.]+$/, ""), ext = mm ? mm[3] : plik.slice(plik.lastIndexOf(".") + 1);
    const zrodlo = join(REPO, kat.replace(/^assets\/?/, ""), `${baza}.${ext}`); // /assets/assets/herby/x.<hash>.png → <repo>/assets/herby/x.png
    let skad = existsSync(zrodlo) ? zrodlo : null;
    if (!skad && existsSync(join(OUT, kat))) { const sib = readdirSync(join(OUT, kat)).find((x) => x.startsWith(baza + ".") && x.endsWith("." + ext) && x.slice(baza.length + 1, -ext.length - 1).match(/^[0-9a-f]{32}$/)); if (sib) skad = join(OUT, kat, sib); }
    if (!skad) { braki.push(u); continue; }
    mkdirSync(dirname(cel), { recursive: true }); cpSync(skad, cel); naprawione.push(u);
  }
  if (naprawione.length) console.error(`Assety: ${naprawione.length} plików wskazanych w JS brakowało w eksporcie (podmienione w trakcie expo export) — skopiowane ze źródła, np. ${naprawione.slice(0, 3).join(", ")}`);
  if (braki.length) { console.error(`BŁĄD: ${braki.length} assetów wskazanych w JS nie istnieje ani w eksporcie, ani w źródłach:\n  ${braki.slice(0, 30).join("\n  ")}`); process.exit(2); }
}
let mapaWebp = {};
if (existsSync(join(OUT, "assets")) && !process.env.BEZ_WEBP) {
  mapaWebp = JSON.parse(execFileSync("python3", [join(REPO, "scripts/paczka/webp.py"), join(OUT, "assets")], { stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 }).toString().trim() || "{}");
}
const zmianyAssetow = new Map(Object.entries(mapaWebp).map(([a, b]) => ["/assets/" + a.split("\\").join("/"), "/assets/" + b.split("\\").join("/")]));

// 3) JS: ścieżki części względne (gra działa też w podkatalogu, np. github.io/Dziewiatka/), herby .webp,
//    a w skryptach startowych duże obrazy data:base64 → osobne pliki assets/osadzone/ (paczka startowa mniejsza o kilka MB).
mkdirSync(join(OUT, "assets/osadzone"), { recursive: true });
let osadzone = 0, osadzoneB = 0;
const nazwy = new Map(); // stara nazwa pliku JS → nowa (hash po zmianach)
function przerob(f, startowy) {
  let js = readFileSync(join(DIST, JS_URL, f), "utf8");
  js = js.replace(/(["'`])\/_expo\/static\/js\/web\//g, `$1${JS_URL}`);
  js = js.replace(/(["'`])(\/assets\/[^"'`]+?\.png)\1/g, (m, q, p) => (zmianyAssetow.has(p) ? q + "." + zmianyAssetow.get(p) + q : q + "." + p + q));
  js = js.replace(/(["'`])\/assets\//g, "$1./assets/");
  if (startowy) js = js.replace(/(["'`])data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]{4096,})\1/g, (m, q, typ, b64) => {
    const b = Buffer.from(b64, "base64"); const nazwa = `assets/osadzone/${sha(b)}.${typ === "jpeg" ? "jpg" : typ}`;
    writeFileSync(join(OUT, nazwa), b); osadzone++; osadzoneB += b64.length;
    return `${q}./${nazwa}${q}`;
  });
  return js;
}
const tresci = new Map();
for (const f of wszystkieJs) tresci.set(f, przerob(f, startowe.includes(f)));
// nazwy części mają hash Expo; po przeróbce liczymy własny (pamięć podręczna nie może pomylić wersji)
for (const [f, js] of tresci) nazwy.set(f, f.replace(/-[0-9a-f]{16,}\.js$/, "") + "-" + sha(js) + ".js");
for (let [f, js] of tresci) {
  for (const [a, b] of nazwy) if (a !== b && js.includes(JS_URL + a)) js = js.split(JS_URL + a).join(JS_URL + b);
  writeFileSync(join(OUT, JS_URL, nazwy.get(f)), js);
}
const startoweN = startowe.map((f) => nazwy.get(f)), leniweN = leniwe.map((f) => nazwy.get(f));
const hash = sha(startoweN.join("|") + leniweN.join("|"), 10);
console.error(`JS: startowe ${startoweN.length} (${(startoweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) / 1048576).toFixed(1)} MB), części leniwe ${leniweN.length} (${(leniweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) / 1048576).toFixed(1)} MB); obrazy wyjęte z JS: ${osadzone} (${(osadzoneB / 1048576).toFixed(1)} MB base64)`);

// 4) Ikony + manifest.
for (const [z, d] of [["ikona9-180.png", "ikona-180.png"], ["ikona9-512.png", "ikona-512.png"], ["ikona9-android-512.png", "ikona-android-512.png"]]) if (existsSync(join(IKONY, z))) cpSync(join(IKONY, z), join(OUT, d));
// ikona ekranu ładowania wpisana w index.html (data URI) — bez osobnego zapytania, więc nie „dochodzi” po napisie
const ikonaStartu = existsSync(join(IKONY, "ikona9-180.png")) ? "data:image/png;base64," + readFileSync(join(IKONY, "ikona9-180.png")).toString("base64") : "./ikona-180.png";
// wersja ikon = skrót zawartości — po zmianie logo telefony i przeglądarki pobierają nową ikonę (inne adresy)
const wIk = existsSync(join(IKONY, "ikona9-512.png")) ? sha(readFileSync(join(IKONY, "ikona9-512.png")), 8) : "0";
writeFileSync(join(OUT, "manifest.webmanifest"), JSON.stringify({
  name: "Dziewiątka: Piłkarski Świat", short_name: "Dziewiątka: Piłkarski Świat", lang: "pl", // nazwa gry od 2.0.0 (decyzja gracza 15.12)
  description: "Polska gra piłkarska: kariera menedżera i kariera zawodnika w jednym świecie — od klasy C po Ekstraklasę.",
  start_url: "./", scope: "./", display: "standalone", orientation: "portrait",
  background_color: "#0b1626", theme_color: "#0e1a2e",
  icons: [{ src: `./ikona-180.png?v=${wIk}`, sizes: "180x180", type: "image/png" }, { src: `./ikona-512.png?v=${wIk}`, sizes: "512x512", type: "image/png", purpose: "any" },
    // Android sam przycina ikonę (koło, zaokrąglony kwadrat…): osobna wersja z okrągłą tablicą w aluminiowej ramie — brzeg zawsze szary
    ...(existsSync(join(IKONY, "ikona9-android-512.png")) ? [{ src: `./ikona-android-512.png?v=${wIk}`, sizes: "512x512", type: "image/png", purpose: "maskable" }] : [])],
}, null, 2));

// pasek „Nowa wersja gry jest gotowa” — logika w osobnym pliku (test bez budowania gry: scripts/konferencja-restart/pasek.mjs)
const PASEK_AKTUALIZACJI = readFileSync(join(REPO, "scripts/paczka/pasekAktualizacji.js"), "utf8").replace(/<\/script/gi, "<\\/script");
// 5) index.html z rejestracją service workera i komunikatem o nowej wersji.
const html = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no, interactive-widget=resizes-content" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black" />
<meta name="apple-mobile-web-app-title" content="Dziewiątka: Piłkarski Świat" />
<meta name="application-name" content="Dziewiątka: Piłkarski Świat" />
<meta name="description" content="Dziewiątka: Piłkarski Świat — polska gra piłkarska: kariera menedżera i kariera zawodnika w jednym świecie, od klasy C po Ekstraklasę." />
<meta property="og:title" content="Dziewiątka: Piłkarski Świat" />
<meta property="og:description" content="Polska gra piłkarska: kariera menedżera i kariera zawodnika — od klasy C po Ekstraklasę." />
<meta name="theme-color" content="#0e1a2e" />
<title>Dziewiątka: Piłkarski Świat</title>
<link rel="manifest" href="./manifest.webmanifest" />
<link rel="apple-touch-icon" href="./ikona-180.png?v=${wIk}" />
<link rel="icon" type="image/png" sizes="512x512" href="./ikona-512.png?v=${wIk}" />
<style id="expo-reset">
  html, body { height: 100%; background: #06130d; overscroll-behavior: none; } /* iOS/Android: bez „gumki” całego dokumentu — gest zostaje w liście, którą przewija palec */
  body { overflow: hidden; margin: 0; }
  #root { display: flex; height: 100%; flex: 1; } /* pasek „home” iPhone’a: odstęp daje SafeAreaView gry (env(safe-area-inset-bottom)) — tu bez drugiego odjęcia, inaczej 34 px pustego pasa */
  /* pasek nowej wersji (scripts/paczka/pasekAktualizacji.js): u GÓRY pod wycięciem — nie na przyciskach gry i dolnym pasku zakładek;
     pierwsze 1,5 s bez dotyku (.blokada: tapnięcie przechodzi do gry), w trakcie meczu/konferencji/rozmowy niewidoczny */
  #nowa-wersja { position: fixed; left: 10px; right: 10px; top: calc(8px + env(safe-area-inset-top)); z-index: 99999; display: none;
    background: #ffce47; color: #15300c; border-radius: 14px; padding: 10px 12px; font: 700 13px -apple-system, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.45);
    transform: translateY(-140%); opacity: 0; transition: transform .35s ease-out, opacity .35s ease-out; max-width: 560px; margin: 0 auto; }
  #nowa-wersja.widoczny { transform: none; opacity: 1; }
  #nowa-wersja.blokada { pointer-events: none; }
  #nowa-wersja.blokada button { opacity: .55; }
  #nowa-wersja .nw-przyciski { display: flex; gap: 8px; margin-top: 8px; justify-content: flex-end; }
  #nowa-wersja button { min-height: 40px; background: #15300c; color: #ffce47; border: 0; border-radius: 10px; padding: 8px 14px; font: 800 13px -apple-system, system-ui, sans-serif; }
  #nowa-wersja button#nw-pozniej { background: transparent; color: #15300c; border: 1px solid rgba(21,48,12,.45); }
  /* ikona i napis pojawiają się RAZEM: ikona jest w samym HTML (data URI), a napis czeka na jej zdekodowanie (awaryjnie 1,5 s) */
  #start:not(.gotowy) .napis, #start:not(.gotowy) #startIkona { visibility: hidden; }
  #start { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; flex-direction: column; color: #ffce47; font: 800 22px -apple-system, system-ui, sans-serif; background: #06130d; z-index: 1; }
</style>
</head>
<body>
<noscript>Włącz JavaScript, aby uruchomić grę.</noscript>
<div id="start"><img id="startIkona" src="${ikonaStartu}" width="96" height="96" decoding="sync" style="border-radius:22px" alt="" /><div class="napis" style="margin-top:14px">DZIEWIĄTKA</div><div class="napis" style="font-size:11px;letter-spacing:4px;margin-top:4px">PIŁKARSKI ŚWIAT</div><div class="napis" id="startNapis" style="font-size:12px;color:#9fb3a6;margin-top:6px">Ładowanie gry…</div>
  <div id="postep" style="display:none;margin-top:10px;width:220px;height:6px;border-radius:3px;background:#1c3326;overflow:hidden"><div id="postepPasek" style="height:100%;width:0;background:#ffce47;transition:width .3s"></div></div>
  <div id="wolno" style="display:none;margin:10px 26px 0;font:500 11px -apple-system,system-ui,sans-serif;color:#9fb3a6;text-align:center"></div>
  <div id="blad" style="display:none;margin:14px 22px 0;font:600 12px -apple-system,system-ui,sans-serif;color:#ff8a8a;text-align:center;word-break:break-word"></div>
  <button id="napraw" style="display:none;margin-top:16px;background:#ffce47;color:#15300c;border:0;border-radius:12px;padding:12px 16px;font:800 14px -apple-system,system-ui,sans-serif">Napraw i uruchom ponownie</button>
  <div id="naprawOpis" style="display:none;margin:8px 26px 0;font:500 11px -apple-system,system-ui,sans-serif;color:#9fb3a6;text-align:center">Ponawia pobieranie tego, czego brakuje. Twoje zapisy kariery zostają.</div>
</div>
<div id="root"></div>
<div id="nowa-wersja" role="status">⚽ Nowa wersja gry jest gotowa. Kariera zapisze się i wróci na ten sam ekran.<div class="nw-przyciski"><button id="nw-pozniej" type="button">Później</button><button id="nw-ok" type="button">Uruchom ponownie</button></div></div>
<script>${PASEK_AKTUALIZACJI}</script>
<script>
  (function () {
    var start = document.getElementById("start");
    (function () { // pokaż ikonę i napis jednocześnie
      var ik = document.getElementById("startIkona"), pokaz = function () { start.classList.add("gotowy"); };
      if (ik.complete && ik.naturalWidth) pokaz(); else { ik.onload = ik.onerror = pokaz; setTimeout(pokaz, 1500); }
      if (ik.decode) ik.decode().then(pokaz, pokaz);
    })();
    // diagnostyka: błąd uruchomienia widoczny na ekranie ładowania + przycisk naprawy
    function pokazBlad(t) { var b = document.getElementById("blad"); if (b && start.isConnected) { b.style.display = "block"; b.textContent = "Błąd: " + t; } pokazNaprawe(); }
    function pokazNaprawe() { if (!start.isConnected) return; document.getElementById("napraw").style.display = "inline-block"; document.getElementById("naprawOpis").style.display = "block"; }
    window.addEventListener("error", function (e) { pokazBlad((e && (e.message || (e.error && e.error.message))) || "nieznany"); });
    window.addEventListener("unhandledrejection", function (e) { if (!document.getElementById("root").children.length) pokazBlad(String(e && e.reason && (e.reason.message || e.reason))); });
    // 1.6.4: ŁADOWANIE Z POSTĘPEM (zgłoszenie: iPhone, PWA, 3G — „Ładowanie gry…” bez końca po aktualizacji). Skrypty startowe
    // pobierane fetch() z licznikiem bajtów („Pobieranie aktualizacji X / Y MB”), zapisywane w pamięci podręcznej (ta sama co
    // service workera) i dopiero potem wstawiane jako <script src> po kolei — drugie zapytanie trafia w pamięć, nie w sieć.
    // Przycisk naprawy: dopiero gdy pobieranie STOI (25 s bez bajtów) albo gra nie wystartowała 20 s po wczytaniu skryptów.
    var L = window.__dzLadowanie = { skrypty: ${JSON.stringify(startoweN.map((f) => ["./" + JS_URL + f, statSync(join(OUT, JS_URL, f)).size]))}, bajty: 0, gotowe: false, ostatni: Date.now(), t0: Date.now(), ab: null };
    var MB = function (b) { return (b / 1048576).toFixed(1).replace(".", ","); };
    var RAZEM = L.skrypty.reduce(function (a, s) { return a + s[1]; }, 0);
    var aktualizacja = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    function znacznik(wl) { // znacznik dla instalującego się service workera: strona pobiera — nie konkuruj o łącze
      if (!window.caches) return; caches.open("dz-stan").then(function (c) { return wl ? c.put("./__laduje", new Response(String(Date.now()))) : c.delete("./__laduje"); }).catch(function () {});
    }
    function pokazPostep() {
      if (L.gotowe || !start.isConnected) return;
      var el = Date.now() - L.t0; if (el < 1200) return;
      document.getElementById("postep").style.display = "block";
      document.getElementById("postepPasek").style.width = Math.min(100, 100 * L.bajty / RAZEM).toFixed(1) + "%";
      document.getElementById("startNapis").textContent = (aktualizacja ? "Pobieranie aktualizacji " : "Pobieranie gry ") + MB(L.bajty) + " / " + MB(RAZEM) + " MB";
      var c = navigator.connection, v = L.bajty / Math.max(1, el / 1000), wolne = (c && /(^|-)2g|3g/.test(c.effectiveType || "")) || (el > 6000 && v < 200 * 1024);
      if (wolne) { var w = document.getElementById("wolno"); w.style.display = "block"; var zost = v > 1 ? Math.ceil((RAZEM - L.bajty) / v / 60) : 0;
        w.textContent = "Wolne połączenie — to może potrwać" + (zost > 0 ? " ok. " + zost + " min" : " kilka minut") + ". Gra uruchomi się sama, nie zamykaj jej."; }
      if (Date.now() - L.ostatni > 25000) pokazNaprawe();
    }
    var tik = setInterval(function () { pokazPostep(); if (L.gotowe || !start.isConnected) clearInterval(tik); else if (Date.now() - L.t0 > 4000) znacznik(true); }, 1000);
    function pobierz(u, ponow) { // już w pamięci (zwykły start) — bez czytania 18 MB do pamięci strony
      var bez = function () { return pobierzSiec(u, ponow); };
      if (ponow || !window.caches || !(navigator.serviceWorker && navigator.serviceWorker.controller)) return bez();
      return caches.match(new URL(u, location.href).href, { ignoreSearch: true }).then(function (m) { if (!m) return bez(); L.bajty += L.skrypty.filter(function (s) { return s[0] === u; })[0][1]; }, bez);
    }
    function pobierzSiec(u, ponow) {
      var ab = window.AbortController ? new AbortController() : null; L.ab = ab; var mam = 0;
      return fetch(u, { cache: ponow ? "reload" : "default", signal: ab ? ab.signal : undefined }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " " + u.split("/").pop());
        if (!r.body || !r.body.getReader || !window.ReadableStream) return r.blob().then(function (b) { L.bajty += b.size; L.ostatni = Date.now(); return b; });
        var rd = r.body.getReader(), kaw = [];
        return (function czytaj() { return rd.read().then(function (x) { if (x.done) return new Blob(kaw, { type: "application/javascript" }); kaw.push(x.value); mam += x.value.length; L.bajty += x.value.length; L.ostatni = Date.now(); return czytaj(); }); })();
      }).then(function (b) {
        // do pamięci podręcznej gry (dz-pliki — pliki z hashem, przeżywają aktualizacje); <script src> trafi w nią przez service workera
        return (window.caches && navigator.serviceWorker && navigator.serviceWorker.controller ? caches.open("dz-pliki").then(function (c) { return c.put(new URL(u, location.href).href, new Response(b, { headers: { "Content-Type": "application/javascript" } })); }).catch(function () {}) : Promise.resolve());
      }, function (e) { L.bajty -= mam; throw e; });
    }
    function wstaw(i) {
      if (i >= L.skrypty.length) { L.gotowe = true; znacznik(false); document.getElementById("postep").style.display = "none"; document.getElementById("wolno").style.display = "none"; document.getElementById("startNapis").textContent = "Uruchamianie gry…"; setTimeout(pokazNaprawe, 20000); return; }
      var s = document.createElement("script"); s.src = L.skrypty[i][0]; s.async = false;
      s.onload = function () { wstaw(i + 1); }; s.onerror = function () { pokazBlad("nie wczytano " + L.skrypty[i][0].split("/").pop()); };
      document.body.appendChild(s);
    }
    function laduj(ponow) {
      L.bajty = 0; L.ostatni = Date.now(); L.t0 = Date.now() - (ponow ? 1200 : 0);
      Promise.all(L.skrypty.map(function (s) { return pobierz(s[0], ponow); })).then(function () { wstaw(0); }, function (e) {
        if (e && e.name === "AbortError") return;
        // pobieranie z postępem nie wyszło (stara przeglądarka, błąd sieci) — zwykłe <script src> (sieć albo pamięć przeglądarki)
        if (!ponow) { L.awaria = String(e && e.message || e); wstaw(0); } else pokazBlad(String(e && e.message || e));
      });
    }
    L.laduj = laduj;
    if (window.fetch && window.Promise && window.Blob) laduj(false); else wstaw(0);
    // NAPRAW (1.6.4): nie wyrzuca działającej pamięci gry. 1) pobieranie stoi → ponów je od razu (bez przeładowania, z postępem);
    // 2) skrypty są, a gra nie startuje → usuń z pamięci tylko skrypty startowe tej wersji (mogły się uszkodzić), wyrejestruj service
    //    workera (strona pójdzie prosto do sieci) i przeładuj; 3) dopiero trzecia próba w tej sesji czyści całą pamięć jak dawniej.
    document.getElementById("napraw").onclick = function () {
      var n = 0; try { n = +(sessionStorage.getItem("dzNaprawa") || 0); sessionStorage.setItem("dzNaprawa", String(n + 1)); } catch (e) { /* */ }
      document.getElementById("napraw").style.display = "none"; document.getElementById("naprawOpis").style.display = "none"; document.getElementById("blad").style.display = "none";
      if (!L.gotowe && n < 2) { try { L.ab && L.ab.abort(); } catch (e) { /* */ } laduj(true); return; }
      var p = [], pelna = n >= 2;
      if ("serviceWorker" in navigator) p.push(navigator.serviceWorker.getRegistrations().then(function (r) { return Promise.all(r.map(function (x) { return x.unregister(); })); }));
      if (window.caches) p.push(caches.keys().then(function (k) { return Promise.all(k.map(function (x) {
        if (pelna) return /glosy|skaner/.test(x) ? null : caches.delete(x);
        return caches.open(x).then(function (c) { return Promise.all(L.skrypty.map(function (s) { return c.delete(new URL(s[0], location.href).href, { ignoreSearch: true }); })); });
      })); }));
      try { var sk = window.__dzSkrzynka; if (sk && sk.przeladowanie) sk.przeladowanie("naprawa"); } catch (e) { /* */ }
      Promise.all(p).catch(function () {}).then(function () { location.reload(); });
    };
    var obs = new MutationObserver(function () { if (document.getElementById("root").children.length) { start.remove(); obs.disconnect(); znacznik(false); try { sessionStorage.removeItem("dzNaprawa"); } catch (e) { /* */ } } });
    obs.observe(document.getElementById("root"), { childList: true });
    if (!("serviceWorker" in navigator)) return;
    var chcePrzeladowania = false, bylKontroler = !!navigator.serviceWorker.controller;
    // herby i portrety do pracy bez internetu: service worker dociąga je w tle, gdy gra już działa (i przy każdym powrocie do gry)
    function dociagnij() { var c = navigator.connection; if (start.isConnected || (c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || "")))) return; navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage("DOCIAGNIJ"); }).catch(function () {}); } // 1.6.4: paczki offline (ok. 90 MB) nie w trakcie startu i nie na wolnym łączu
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").then(function (reg) {
        function pokaz(w) {
          // pasek pokaże się dopiero na zwykłym ekranie (nie w meczu/konferencji/rozmowie) i przez 1,5 s nie przyjmie tapnięcia;
          // po „Uruchom ponownie”: najpierw zapis kariery (App: window.__dzPrzedPrzeladowaniem, src/ui/stabilnosc/wznowienie.ts),
          // potem aktywacja nowej wersji
          window.__dzPasekAktualizacji.zglos(function () {
            chcePrzeladowania = true;
            var z = window.__dzPrzedPrzeladowaniem; var p = z ? Promise.resolve().then(z).catch(function () {}) : Promise.resolve();
            p.then(function () { if (reg.waiting) reg.waiting.postMessage("AKTUALIZUJ"); else w.postMessage("AKTUALIZUJ"); setTimeout(function () { if (!przeladowano) { przeladowano = true; location.reload(); } }, 6000); });
          });
        }
        if (reg.waiting && navigator.serviceWorker.controller) pokaz(reg.waiting);
        reg.addEventListener("updatefound", function () {
          var w = reg.installing; if (!w) return;
          w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) pokaz(w); });
        });
        // sprawdzaj aktualizacje przy powrocie do gry (np. po włączeniu internetu)
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { reg.update().catch(function () {}); dociagnij(); } });
        window.addEventListener("online", function () { reg.update().catch(function () {}); dociagnij(); });
        setTimeout(dociagnij, 15000); setTimeout(dociagnij, 60000);
      }).catch(function () {});
      // pierwsza instalacja przejmuje stronę bez przeładowania (inaczej gra restartowałaby się w trakcie pierwszej rozgrywki).
      // Przeładowanie TYLKO na życzenie gracza (przycisk „Uruchom ponownie”). Zmiana kontrolera z innego powodu (aktualizacja
      // wywołana w drugiej karcie / w Safari obok PWA) nie restartuje gry w trakcie kariery — stara wersja gra dalej,
      // a nowa włączy się przy następnym otwarciu (pasek informuje).
      var przeladowano = false;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (przeladowano) return;
        if (chcePrzeladowania) { przeladowano = true; location.reload(); return; }
        if (bylKontroler) {
          window.__dzPasekAktualizacji.zglos(function () {
            var z = window.__dzPrzedPrzeladowaniem;
            (z ? Promise.resolve().then(z).catch(function () {}) : Promise.resolve()).then(function () { przeladowano = true; location.reload(); });
          });
        }
        bylKontroler = true;
      });
    });
  })();
</script>
<script>window.__WERSJA = "${hash.slice(0, 6)}"; window.__WERSJA_NUMER = "${NUMER_WERSJI}";</script>
</body>
</html>`;
writeFileSync(join(OUT, "index.html"), html);

// 6) Paczki zasobów do trybu offline: herby, logotypy i obrazy wyjęte z JS sklejone w pliki ok. 2 MB (kilkadziesiąt zapytań zamiast
//    ok. 4000 — GitHub Pages odpowiada 429 przy masowym pobieraniu małych plików). Service worker rozcina je na pojedyncze wpisy
//    pamięci podręcznej pod zwykłymi adresami (assets/...), więc gra nadal prosi o pojedyncze obrazy i nie wie o paczkach.
//    Format: "DZP1" + uint32 LE długość JSON + JSON [[ścieżka, przesunięcie, długość, typ], ...] + dane.
const TYPY_OBR = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".json": "application/json" };
const PACZKI = [];
{
  const zas = [];
  (function chodz(d) { for (const e of readdirSync(d).sort()) { const p = join(d, e); if (statSync(p).isDirectory()) chodz(p); else zas.push("./" + relative(OUT, p).split("\\").join("/")); } })(join(OUT, "assets"));
  mkdirSync(join(OUT, "assets/paczki"), { recursive: true });
  let grupa = [], rozmiar = 0;
  const zamknij = () => {
    if (!grupa.length) return;
    const dane = grupa.map((p) => readFileSync(join(OUT, p)));
    let off = 0; const spis = grupa.map((p, i) => { const w = [p, off, dane[i].length, TYPY_OBR[p.slice(p.lastIndexOf("."))] || "application/octet-stream"]; off += dane[i].length; return w; });
    const j = Buffer.from(JSON.stringify(spis)); const nag = Buffer.alloc(8); nag.write("DZP1", 0, "ascii"); nag.writeUInt32LE(j.length, 4);
    const calosc = Buffer.concat([nag, j, ...dane]); const nazwa = `./assets/paczki/${sha(calosc)}.bin`;
    writeFileSync(join(OUT, nazwa), calosc); PACZKI.push([nazwa, grupa]); grupa = []; rozmiar = 0;
  };
  for (const p of zas) { if (p.startsWith("./assets/paczki/")) continue; const r = statSync(join(OUT, p)).size; if (rozmiar + r > 2 * 1048576) zamknij(); grupa.push(p); rozmiar += r; }
  zamknij();
  console.error(`Paczki offline: ${PACZKI.length} (zamiast ${zas.length} pojedynczych zapytań)`);
}

// 7) Service worker: rdzeń (wersjonowany) + pliki z hashem w nazwie (wspólna pamięć, przeżywa aktualizacje).
const pliki = [];
(function chodz(d) { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) chodz(p); else pliki.push("./" + relative(OUT, p).split("\\").join("/")); } })(OUT);
const zHashem = (p) => p.startsWith("./" + JS_URL) || p.startsWith("./assets/");
const RDZEN = ["./", ...pliki.filter((p) => !zHashem(p) && !p.startsWith("./glosy/") && !p.startsWith("./skaner/"))];     // index.html, manifest, ikony, modele 3D (1.6.4: bez głosów — 31 MB, pobierane leniwie przez ui/glosy do własnej pamięci)
const CZESCI = [...startoweN, ...leniweN].map((f) => "./" + JS_URL + f);                      // cały kod gry (także 3D) — offline od razu
const ZASOBY = pliki.filter((p) => p.startsWith("./assets/") && !p.startsWith("./assets/paczki/"));                               // herby, logotypy, obrazy wyjęte z JS — w tle
const wersja = sha(pliki.join("|") + hash, 12);
const sw = `// Service worker gry „Dziewiątka" — wersja ${wersja} (scripts/build-strona.mjs, opis: scripts/paczka/README.md)
const WERSJA = "dz-rdzen-${wersja}", TRWALE = "dz-pliki"; // TRWALE: pliki z hashem w nazwie — niezmienne, zostają między wersjami
const RDZEN = ${JSON.stringify(RDZEN.filter((p) => !/\/(sw\.js|_headers|\.nojekyll)$/.test(p)))};
const START = ${JSON.stringify(startoweN.map((f) => "./" + JS_URL + f))}; // skrypty startowe tej wersji — pobierane PIERWSZE
const CZESCI = ${JSON.stringify(CZESCI)};
const ZASOBY = ${JSON.stringify(ZASOBY)};
const PACZKI = ${JSON.stringify(PACZKI)}; // [paczka, [pliki w środku]] — patrz scripts/build-strona.mjs, krok 6
const bezw = (p) => new URL(p, self.registration.scope).href;
async function zapewnij(c, lista, rownolegle, stop) {
  const brak = []; for (const p of lista) if (!(await c.match(bezw(p)))) brak.push(p);
  let i = 0, bledy = 0;
  let wstrzymaj = false; // GitHub Pages ogranicza liczbę zapytań — przy 429 przerywamy dociąganie (dokończy się przy kolejnym starcie)
  async function watek() { while (i < brak.length && !wstrzymaj && !(stop && stop())) { const p = brak[i++]; if (await c.match(bezw(p))) continue; /* 1.6.4: mogła je w międzyczasie zapisać strona */ try { const r = await fetch(bezw(p)); if (r.ok) await c.put(bezw(p), r); else { bledy++; if (r.status === 429) { wstrzymaj = true; break; } } } catch (e) { bledy++; if (stop) return; throw e; } if (stop) await new Promise((ok) => setTimeout(ok, 250)); } }
  await Promise.all(Array.from({ length: rownolegle }, watek));
  return bledy;
}
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    // 1.6.4: atomowo — stara wersja działa (jej pamięć nietknięta), dopóki ta nie ma WSZYSTKIEGO; błąd = instalacja od nowa później.
    // Gdy strona właśnie pobiera skrypty startowe (znacznik dz-stan), czekamy (maks. 150 s), żeby nie dzielić łącza 3G na dwa.
    await (await caches.open(WERSJA)).addAll(RDZEN);
    const st = await caches.open("dz-stan");
    for (let n = 0; n < 60; n++) { const m = await st.match(bezw("./__laduje")); if (!m || Date.now() - +(await m.text()) > 15000) break; await new Promise((ok) => setTimeout(ok, 2500)); }
    const c = await caches.open(TRWALE);
    if (await zapewnij(c, START, 1)) throw new Error("nie pobrano skryptów startowych");
    if (await zapewnij(c, CZESCI, 3)) throw new Error("nie pobrano wszystkich części gry");
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== WERSJA && k !== TRWALE && k !== "dz-stan" && !/glosy|skaner/.test(k)) await caches.delete(k); // stare wersje (także dawne „dziewiatka-*”; 1.6.4: bez pamięci głosów)
    const znane = new Set([...CZESCI, ...ZASOBY].map(bezw)); const c = await caches.open(TRWALE);
    for (const r of await c.keys()) if (!znane.has(r.url)) await c.delete(r); // pliki nieużywane przez tę wersję
    await self.clients.claim();
  })());
});
// Paczki: jedna zapytanie na ok. 2 MB zasobów, po jednej, z przerwą 250 ms; przy 429 lub braku sieci przerwa do następnego startu.
async function dociagnijPaczki(c) {
  for (const [paczka, lista] of PACZKI) {
    const brak = []; for (const p of lista) if (!(await c.match(bezw(p)))) brak.push(p);
    if (!brak.length) continue;
    let r; try { r = await fetch(bezw(paczka)); } catch { return; }
    if (r.status === 429) return;
    if (!r.ok) { await zapewnij(c, brak, 1, () => false); continue; } // brak paczki (np. stary serwer) — pojedynczo
    const b = await r.arrayBuffer(), v = new DataView(b);
    if (new TextDecoder().decode(new Uint8Array(b, 0, 4)) !== "DZP1") continue;
    const n = v.getUint32(4, true), spis = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), baza = 8 + n, chce = new Set(brak);
    for (const [p, off, dl, typ] of spis) if (chce.has(p)) await c.put(bezw(p), new Response(b.slice(baza + off, baza + off + dl), { headers: { "Content-Type": typ, "Content-Length": String(dl) } }));
    await new Promise((ok) => setTimeout(ok, 250));
  }
}
// Plik → paczka, w której leży (portrety puli, herby): przy nieudanym pobraniu pojedynczego pliku rozpakowujemy jego paczkę.
const W_PACZCE = new Map(); for (const [paczka, lista] of PACZKI) for (const p of lista) W_PACZCE.set(bezw(p), paczka);
const rozpakowania = new Map();
function rozpakuj(paczka) {
  if (rozpakowania.has(paczka)) return rozpakowania.get(paczka);
  const w = (async () => {
    const r = await fetch(bezw(paczka)); if (!r.ok) throw new Error("paczka " + r.status);
    const b = await r.arrayBuffer(), v = new DataView(b);
    if (new TextDecoder().decode(new Uint8Array(b, 0, 4)) !== "DZP1") throw new Error("paczka: zły format");
    const n = v.getUint32(4, true), spis = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), baza = 8 + n, c = await caches.open(TRWALE);
    for (const [p, off, dl, typ] of spis) await c.put(bezw(p), new Response(b.slice(baza + off, baza + off + dl), { headers: { "Content-Type": typ, "Content-Length": String(dl) } }));
  })();
  rozpakowania.set(paczka, w); w.catch(() => setTimeout(() => rozpakowania.delete(paczka), 15000)); // nieudana — znów za 15 s
  return w;
}
let dociaganie = null;
self.addEventListener("message", (e) => {
  if (e.data === "AKTUALIZUJ") self.skipWaiting();
  if (e.data === "DOCIAGNIJ" && !dociaganie) { // herby i obrazy na tryb offline — po 3 naraz, w tle; przerwane dokończy się przy następnym starcie
    dociaganie = caches.open(TRWALE).then((c) => dociagnijPaczki(c)).catch(() => {}).then(() => { dociaganie = null; });
    e.waitUntil(dociaganie);
  }
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") {
    // 1.6.4: ATOMOWA ZMIANA WERSJI. index.html z sieci (świeży) tylko wtedy, gdy WSZYSTKIE jego skrypty startowe są już w pamięci;
    // inaczej zapamiętana, kompletna wersja (gra startuje od razu, także na 3G), a nowa instaluje się w tle — pasek „Nowa wersja”.
    // Bez zapamiętanej wersji (pierwsze uruchomienie, po naprawie) — sieć, ładowanie z postępem w index.html.
    e.respondWith((async () => {
      const zap = (await caches.match(bezw("./index.html"), { ignoreSearch: true })) || (await caches.match(bezw("./")));
      const zSieci = (async () => { const res = await fetch(r); if (!res.ok) throw new Error(String(res.status)); if (!zap) return res;
        const html = await res.clone().text(), skr = [...new Set([...html.matchAll(/\\.\\/_expo\\/static\\/js\\/web\\/[^"'\\s]+\\.js/g)].map((m) => m[0]))];
        for (const s of skr) if (!(await caches.match(bezw(s), { ignoreSearch: true }))) return zap;
        return res; })();
      if (!zap) return zSieci.catch(() => Response.error());
      return Promise.race([zSieci, new Promise((ok) => setTimeout(() => ok(zap), 3500))]).catch(() => zap);
    })());
    return;
  }
  const zPaczki = () => (W_PACZCE.has(r.url.split(/[?#]/)[0]) ? rozpakuj(W_PACZCE.get(r.url.split(/[?#]/)[0])).then(() => caches.match(r, { ignoreSearch: true })) : Promise.resolve(undefined));
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((c) => c || fetch(r).then((res) => {
    const p = new URL(r.url).pathname, s = new URL(self.registration.scope).pathname;
    if (res.ok && p.startsWith(s) && /^(_expo|assets)\\//.test(p.slice(s.length))) { const kopia = res.clone(); caches.open(TRWALE).then((ca) => ca.put(r.url, kopia)); }
    // 429 (GitHub Pages przy wielu małych plikach) albo inny błąd: obraz z paczki zasobów (jedno zapytanie) zamiast pustego miejsca
    if (!res.ok) return zPaczki().then((x) => x || res, () => res);
    return res;
  }, (blad) => zPaczki().then((x) => x || Promise.reject(blad)))));
});
`;
writeFileSync(join(OUT, "sw.js"), sw);
writeFileSync(join(OUT, ".nojekyll"), "");
writeFileSync(join(OUT, "_headers"), `/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Cache-Control: no-cache\n/_expo/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
let rozm = 0; for (const p of pliki) rozm += statSync(join(OUT, p)).size;
const rStart = startoweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) + Buffer.byteLength(html);
console.error(`Zapisano folder ${OUT}: ${pliki.length} plików, ${(rozm / 1048576).toFixed(1)} MB (start: ${(rStart / 1048576).toFixed(1)} MB), wersja ${wersja}`);
