// Buduje grę jako FOLDER do publikacji (GitHub Pages / Netlify) — aplikacja webowa (PWA), odchudzona pod szybki start na iPhonie
// (opis: scripts/paczka/README.md):
//  • index.html + _expo/static/js/web/*.js — paczka startowa (menu, silnik gry, dane) i części ładowane przy pierwszym użyciu
//    (mecz 3D, szatnia, rozmowy/konferencje 3D, portrety 3D, trofea…; podział z import() w src/ui/leniwe/),
//  • assets/ — herby i logotypy lig jako WebP (osobne pliki, ładowane, gdy są na ekranie),
//    assets/osadzone/ — duże obrazy wyjęte z paczki startowej (pula portretów, logo, relief mapy…) zamiast base64 w JS,
//  • manifest.webmanifest + ikony — „Dodaj do ekranu początkowego": ikona, pełny ekran bez paska przeglądarki,
//  • wersja-gry.json — numer i wersja dla sprawdzania przy starcie (punkt 44: aktualizacja jednym zamachem, z paskiem postępu),
//  • sw.js (service worker) — gra działa bez internetu: przy instalacji pobiera rdzeń i wszystkie części JS, herby i portrety
//    dociąga w tle małymi porcjami; pliki z hashem w nazwie zostają w pamięci między wersjami (aktualizacja pobiera tylko zmiany),
//  • _headers — Netlify: wersja-gry.json, index.html i sw.js zawsze świeże, reszta cache'owana na długo.
// Użycie:  npx expo export --platform web && node scripts/build-strona.mjs dist ../strona
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { zlozWersje } from "./paczka/wydanie.mjs";
import { kompaktujAssety } from "./paczka/kompaktujAssety.mjs";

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
if (existsSync(join(REPO, "public3d"))) cpSync(join(REPO, "public3d"), join(OUT, "3d"), { recursive: true, filter: (p) => !p.startsWith(join(REPO, "public3d", "mecz3d-nowy")) }); // modele/tekstury 3D; nowy mecz jest w kodzie gry (src/ui/mecz2), jego warsztat nie idzie na telefon
{ const B = join(REPO, "node_modules/three/examples/jsm/libs/basis"); if (existsSync(B)) { mkdirSync(join(OUT, "3d/basis"), { recursive: true }); for (const f of ["basis_transcoder.js", "basis_transcoder.wasm"]) cpSync(join(B, f), join(OUT, "3d/basis", f)); } } // 2.1.18 fundament 4K: transkoder KTX2/Basis (ui/jakosc4k/ktx2.ts), pobierany leniwie, nie w sw.js
if (existsSync(join(REPO, "glosy-modele"))) cpSync(join(REPO, "glosy-modele"), join(OUT, "glosy"), { recursive: true }); // głosy gry (ui/glosy): modele Piper + onnxruntime-web, pobierane leniwie (nie w paczce startowej, nie w sw.js)
if (existsSync(join(REPO, "muzyka-pliki"))) cpSync(join(REPO, "muzyka-pliki"), join(OUT, "muzyka"), { recursive: true, filter: (p) => !p.endsWith(".json") }); // sesja 7: 50 utworów MP3 64 kb/s (ui/muzyka), leniwie po jednym — nie w paczce startowej, nie w sw.js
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
  // 1.19: także części leniwe z pulą obrazów (≥ 100 osadzonych — pula portretów wypadła z paczki startowej razem z ekranami kariery)
  const pula = !startowy && (js.match(/data:image\/(webp|png|jpeg);base64,/g)?.length ?? 0) >= 100;
  if (startowy || pula) js = js.replace(/(["'`])data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]{4096,})\1/g, (m, q, typ, b64) => {
    const b = Buffer.from(b64, "base64"); const nazwa = `assets/osadzone/${sha(b)}.${typ === "jpeg" ? "jpg" : typ}`;
    writeFileSync(join(OUT, nazwa), b); osadzone++; osadzoneB += b64.length;
    return `${q}./${nazwa}${q}`;
  });
  // punkt 35: ok. 8000 modułów obrazów → jedna tablica i jedna wspólna fabryka (mniej kodu do skompilowania przy starcie)
  const k = kompaktujAssety(js); js = k.js; modulyObrazow += k.ile;
  return js;
}
let modulyObrazow = 0;
const tresci = new Map();
for (const f of wszystkieJs) tresci.set(f, przerob(f, startowe.includes(f)));
// nazwy części mają hash Expo; po przeróbce liczymy własny (pamięć podręczna nie może pomylić wersji)
for (const [f, js] of tresci) nazwy.set(f, f.replace(/-[0-9a-f]{16,}\.js$/, "") + "-" + sha(js) + ".js");
for (let [f, js] of tresci) {
  for (const [a, b] of nazwy) if (a !== b && js.includes(JS_URL + a)) js = js.split(JS_URL + a).join(JS_URL + b);
  writeFileSync(join(OUT, JS_URL, nazwy.get(f)), js);
}
// 2.1.22 (c): skrypt startowy (ok. 15 MB) w częściach do 6 MB na granicach modułów (`\n__d(`) — ładowane po kolei jak jeden plik
// (definicje modułów są globalne, uruchomienie gry `__r(…)` jest na końcu ostatniej części). Pamięć podręczna przeglądarki bez
// dysku (karta prywatna, WebView / przeglądarka testów z pamięcią w RAM) nie przyjmuje pliku większego niż 1/8 swojej pojemności
// (ok. 10 MB): jeden plik szedł przy KAŻDYM starcie od nowa z serwera, a kod nie trafiał do pamięci skompilowanego kodu (V8
// kompilował go i zapisywał co start: ok. 1 s wątku na iPhonie SE przed menu z „Kontynuuj karierę”). Części trafiają do niej.
const CZESC_STARTU = 6 * 1048576;
const czesciStartu = new Map(); // nazwa skryptu startowego → nazwy jego części (w kolejności)
for (const f of startowe) {
  const n = nazwy.get(f), p = join(OUT, JS_URL, n), js = readFileSync(p, "utf8");
  if (js.length <= CZESC_STARTU) continue;
  const ile = Math.ceil(js.length / CZESC_STARTU), czesci = [];
  let od = 0;
  for (let k = 1; k < ile; k++) { const i = js.indexOf("\n__d(", Math.max(od, Math.round((js.length / ile) * k))); if (i < 0) break; czesci.push(js.slice(od, i + 1)); od = i + 1; }
  czesci.push(js.slice(od));
  if (czesci.join("") !== js) throw new Error(`podział ${n}: części nie składają się w całość`);
  rmSync(p);
  const nn = czesci.map((c, k) => { const x = f.replace(/-[0-9a-f]{16,}\.js$/, "") + `-${k + 1}-` + sha(c) + ".js"; writeFileSync(join(OUT, JS_URL, x), c); return x; });
  czesciStartu.set(n, nn);
}
const startoweN = startowe.flatMap((f) => czesciStartu.get(nazwy.get(f)) ?? [nazwy.get(f)]), leniweN = leniwe.map((f) => nazwy.get(f));
if (czesciStartu.size) console.error(`Skrypt startowy w częściach: ${[...czesciStartu.values()].map((x) => x.length).join(", ")} (do ${CZESC_STARTU / 1048576} MB, pamięć podręczna bez dysku)`);
const hash = sha(startoweN.join("|") + leniweN.join("|"), 10);
console.error(`JS: startowe ${startoweN.length} (${(startoweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) / 1048576).toFixed(1)} MB), części leniwe ${leniweN.length} (${(leniweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) / 1048576).toFixed(1)} MB); obrazy wyjęte z JS: ${osadzone} (${(osadzoneB / 1048576).toFixed(1)} MB base64); moduły obrazów zebrane w tablice: ${modulyObrazow}`);

// 4) Ikony + manifest.
// wybór gracza 1.01.2027: biała „9” w złocie na tle trzech światów (assets/ikona/swiaty-*, generator scripts/studio-grafiki/generatory/logoGry/ikonaEw1Komplet.py)
for (const [z, d] of [["swiaty-180.png", "ikona-180.png"], ["swiaty-192.png", "ikona-192.png"], ["swiaty-512.png", "ikona-512.png"], ["swiaty-maska-192.png", "ikona-android-192.png"], ["swiaty-maska-512.png", "ikona-android-512.png"], ["swiaty-favicon.png", "ikona-48.png"]]) cpSync(join(IKONY, z), join(OUT, d));
// ikona ekranu ładowania wpisana w index.html (data URI) — bez osobnego zapytania, więc nie „dochodzi” po napisie
const ikonaStartu = "data:image/png;base64," + readFileSync(join(IKONY, "swiaty-180.png")).toString("base64");
// wersja ikon = skrót zawartości — po zmianie logo telefony i przeglądarki pobierają nową ikonę (inne adresy)
const wIk = sha(Buffer.concat(["swiaty-512.png", "swiaty-maska-512.png"].map((f) => readFileSync(join(IKONY, f)))), 8);
writeFileSync(join(OUT, "manifest.webmanifest"), JSON.stringify({
  name: "Dziewiątka: Piłkarski Świat", short_name: "Dziewiątka: Piłkarski Świat", lang: "pl", // nazwa gry od 2.0.0 (decyzja gracza 15.12)
  description: "Polska gra piłkarska: kariera menedżera i kariera zawodnika w jednym świecie — od klasy C po Ekstraklasę.",
  start_url: "./", scope: "./", display: "standalone", orientation: "portrait",
  background_color: "#0b1626", theme_color: "#0e1a2e",
  icons: [...[["180", 180], ["192", 192], ["512", 512]].map(([n, b]) => ({ src: `./ikona-${n}.png?v=${wIk}`, sizes: `${b}x${b}`, type: "image/png", purpose: "any" })),
    // Android sam przycina ikonę (koło, zaokrąglony kwadrat…): w tych „9” jest mniejsza i mieści się w bezpiecznym kole, tło sięga brzegów
    ...[192, 512].map((b) => ({ src: `./ikona-android-${b}.png?v=${wIk}`, sizes: `${b}x${b}`, type: "image/png", purpose: "maskable" }))],
}, null, 2));

// 5) index.html — szablon w scripts/paczka/indexHtml.mjs (pasek „Nowa wersja”, sprawdzanie wersji przy starcie, ładowanie z postępem).
//    Tu tylko zaślepka (żeby trafił na listę plików); ostateczna treść — w kroku 7, gdy znana jest wersja (wpisana w stronę).
writeFileSync(join(OUT, "index.html"), "");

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
// punkt 44: index.html, sw.js i wersja-gry.json składa scripts/paczka/wydanie.mjs (to samo, co budują testy aktualizacji)
const { wersja, html, sw, json } = zlozWersje({ pliki, czytaj: (p) => readFileSync(join(OUT, p)), rozmiar: (p) => statSync(join(OUT, p)).size,
  startowe: startoweN, leniwe: leniweN, paczki: PACZKI, hash, numer: NUMER_WERSJI, wIk, ikonaStartu }); // w środku: kodServiceWorkera(…) z ./paczka/serviceWorker.mjs
writeFileSync(join(OUT, "index.html"), html);
writeFileSync(join(OUT, "sw.js"), sw);
writeFileSync(join(OUT, "wersja-gry.json"), json);
writeFileSync(join(OUT, ".nojekyll"), "");
writeFileSync(join(OUT, "_headers"), `/wersja-gry.json\n  Cache-Control: no-store\n/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Cache-Control: no-cache\n/_expo/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
let rozm = 0; for (const p of pliki) rozm += statSync(join(OUT, p)).size;
const rStart = startoweN.reduce((a, f) => a + statSync(join(OUT, JS_URL, f)).size, 0) + Buffer.byteLength(html);
console.error(`Zapisano folder ${OUT}: ${pliki.length} plików, ${(rozm / 1048576).toFixed(1)} MB (start: ${(rStart / 1048576).toFixed(1)} MB), wersja ${wersja}`);
