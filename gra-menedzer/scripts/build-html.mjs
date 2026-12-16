// Pakuje webowy build Expo w JEDEN samowystarczalny plik HTML (cała gra + herby + ikona).
// Użycie:
//   cd gra-menedzer
//   npx expo export --platform web
//   (opcjonalnie kompresja herbów: find dist/assets -name '*.png' -print0 | xargs -0 -P4 -I{} convert "{}" -resize '96x96>' -colors 64 -strip "{}")
//   node scripts/build-html.mjs dist index.html
// Podział kodu (import() w src/ui/leniwe/): skrypty startowe idą wprost, a części leniwe (3D) jako funkcje uruchamiane dopiero,
// gdy gra o nie poprosi — loader Expo dostaje je z pliku zamiast z sieci (przechwycenie <script src> w <head>), więc plik działa
// także z file:// i bez internetu. Opis: scripts/paczka/README.md.
// Wynik: index.html — otwiera się w Safari/Chrome bez żadnych dodatkowych plików,
// gotowy do wrzucenia na Netlify (Upload a new version) albo do odświeżenia linku Claude (Artifact).
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = process.argv[2] || "dist";
const OUT = process.argv[3] || "index.html";
const REPO = dirname(dirname(fileURLToPath(import.meta.url))); // .../gra-menedzer
const IKONY = join(REPO, "assets", "ikona");

// 1) Bundel JS.
const jsDir = join(DIST, "_expo/static/js/web");
const distHtml = existsSync(join(DIST, "index.html")) ? readFileSync(join(DIST, "index.html"), "utf8") : "";
const wszystkie = readdirSync(jsDir).filter((f) => f.endsWith(".js"));
let startowe = [...distHtml.matchAll(/<script[^>]+src="\/?_expo\/static\/js\/web\/([^"]+\.js)"/g)].map((m) => m[1]).filter((f) => wszystkie.includes(f));
if (!startowe.length) startowe = wszystkie.slice(0, 1); // stary eksport bez podziału
const leniwe = wszystkie.filter((f) => !startowe.includes(f));
const CZESC = "https://dz-czesc.invalid/"; // umowny adres części leniwych — przechwytywany niżej, nigdy nie trafia do sieci
const czytaj = (f) => readFileSync(join(jsDir, f), "utf8").replace(/(["'`])\/_expo\/static\/js\/web\//g, `$1${CZESC}_expo/static/js/web/`);
let js = startowe.map(czytaj).join("\n/*@@DZ_SKRYPT@@*/\n"); // osobne <script> (jak w dist/index.html)
let jsLeniwe = leniwe.map((f) => `${JSON.stringify(CZESC + "_expo/static/js/web/" + f)}:function(){${czytaj(f)}\n}`).join(",\n");

// 2) Mapa: zserwowana ścieżka assetu -> data URI (wszystkie herby PNG).
const mapa = new Map();
function chodz(dir, bazaUrl) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) chodz(p, bazaUrl + "/" + e);
    else if (e.endsWith(".png")) { const b = readFileSync(p); const webp = b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"; mapa.set(bazaUrl + "/" + e, (webp ? "data:image/webp;base64," : "data:image/png;base64,") + b.toString("base64")); } // herby przekodowane do WebP przy wydaniu
  }
}
chodz(join(DIST, "assets"), "/assets");

// 3) Podmień URL-e herbów na data URI.
let trafione = 0, pominiete = 0;
const naDataUri = (t) => t.replace(/\/assets\/assets\/(?:herby|ligi|zpn|[A-Za-z0-9_-]+)\/[A-Za-z0-9._/-]+\.png/g, (m) => {
  const d = mapa.get(m);
  if (d) { trafione++; return d; }
  pominiete++; return m;
});
js = naDataUri(js); jsLeniwe = naDataUri(jsLeniwe);
console.error(`Herby wstrzyknięte: ${trafione}, nietrafione: ${pominiete}, w mapie: ${mapa.size}`);

// 4) Zabezpiecz przed przedwczesnym zamknięciem <script>.
js = js.replace(/<\/script/gi, "<\\/script");
jsLeniwe = jsLeniwe.replace(/<\/script/gi, "<\\/script");
console.error(`JS: startowe ${startowe.length}, części leniwe ${leniwe.length}`);
// przechwycenie ładowania części: fetchThenEval Expo dodaje <script src> do <head> — tu uruchamiamy funkcję z pliku
const przechwyt = leniwe.length ? `<script>(function(){var P=${JSON.stringify(CZESC)},C=window.__dzCzesci={},H=HTMLHeadElement.prototype,org=H.appendChild;
H.appendChild=function(n){if(!(n&&n.tagName==="SCRIPT"&&typeof n.src==="string"&&n.src.indexOf(P)===0))return org.call(this,n);
setTimeout(function(){var f=C[n.src];if(!f){if(n.onerror)n.onerror({type:"error",target:n});return;}
try{f();delete C[n.src];var k="__expo_chunk_completion__";(globalThis[k]||(globalThis[k]=new Set())).add(n.src);if(n.onload)n.onload({type:"load",target:n});}
catch(e){setTimeout(function(){throw e;});if(n.onerror)n.onerror({type:"error",target:n});}},0);return n;};})();</script>
<script>Object.assign(window.__dzCzesci,{${jsLeniwe}});</script>` : "";

// 5) Ikona aplikacji (apple-touch-icon + favicon) jako data URI — „Dodaj do ekranu początkowego".
let ikonaTagi = "";
const p180 = join(IKONY, "ikona9-180.png"), p512 = join(IKONY, "ikona9-512.png");
if (existsSync(p180)) {
  const b180 = readFileSync(p180).toString("base64");
  const b512 = existsSync(p512) ? readFileSync(p512).toString("base64") : b180;
  ikonaTagi =
    `<link rel="apple-touch-icon" href="data:image/png;base64,${b180}">` +
    `<link rel="icon" type="image/png" sizes="512x512" href="data:image/png;base64,${b512}">` +
    `<link rel="icon" type="image/png" sizes="180x180" href="data:image/png;base64,${b180}">`;
  console.error("Ikona wstrzyknięta (apple-touch-icon).");
} else {
  console.error("UWAGA: brak assets/ikona/ikona9-180.png — plik bez ikony.");
}

// 6) Złóż finalny, pojedynczy HTML.
const html = `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black" />
<meta name="apple-mobile-web-app-title" content="Dziewiątka: Piłkarski Świat" />
<meta name="theme-color" content="#0c5230" />
<title>Dziewiątka: Piłkarski Świat</title>
${ikonaTagi}
<style id="expo-reset">
  html, body { height: 100%; background: #06130d; overscroll-behavior: none; } /* iOS/Android: bez „gumki” całego dokumentu — gest zostaje w liście, którą przewija palec */
  body { overflow: hidden; margin: 0; }
  #root { display: flex; height: 100%; flex: 1; } /* pasek „home” iPhone’a: odstęp daje SafeAreaView gry (env(safe-area-inset-bottom)) — tu bez drugiego odjęcia, inaczej 34 px pustego pasa */
</style>
</head>
<body>
<noscript>Włącz JavaScript, aby uruchomić grę.</noscript>
<div id="root"></div>
${przechwyt}
${js.split("\n/*@@DZ_SKRYPT@@*/\n").map((t) => `<script>${t}</script>`).join("\n")}
</body>
</html>`;

writeFileSync(OUT, html);
console.error("Zapisano: " + OUT + " (" + (Buffer.byteLength(html) / 1048576).toFixed(1) + " MB)");
