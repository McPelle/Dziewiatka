// Demonstrator generatora otoczenia 3D: renderuje zrzuty kilku miejscowości (Chromium bez okna przez Playwright).
// Użycie: node scripts/otoczenie/podglad.mjs [katalog_wyjściowy] [--tylko "Klub"] ; domyślnie ./podglad_otoczenia
import { build } from "esbuild";
import { createRequire } from "module";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const kat = path.dirname(fileURLToPath(import.meta.url)), app = path.resolve(kat, "../..");
const arg = process.argv.slice(2), wy = path.resolve(arg.find((a, i) => !a.startsWith("--") && !(i > 0 && arg[i - 1].startsWith("--"))) ?? "podglad_otoczenia");
const tylko = arg.includes("--tylko") ? arg[arg.indexOf("--tylko") + 1] : null;
mkdirSync(wy, { recursive: true });
const wynik = await build({ entryPoints: [path.join(kat, "podglad.ts")], bundle: true, write: false, format: "iife", platform: "browser", target: "es2020", logLevel: "error", absWorkingDir: app });
const html = `<!doctype html><html><body style="margin:0;background:#000"><script>${wynik.outputFiles[0].text}</script></body></html>`;
writeFileSync(path.join(wy, "podglad.html"), html);
const ZADANIA = [
  ["AF Brzoza", "Brzoza", "kujawsko-pomorskie", [["lot", { miesiac: 5 }], ["ulica", { miesiac: 5 }], ["sklep", { miesiac: 5 }], ["sklep", { miesiac: 4, cel: "kosciol" }], ["tv", { miesiac: 10 }], ["lot", { miesiac: 1, snieg: true }]]],
  ["Adamietz Kadłub", "Kadłub", "opolskie", [["lot", { miesiac: 7 }], ["ulica", { miesiac: 10, deszcz: true }], ["ulica", { miesiac: 11, wieczor: true }]]],
  ["Stal Mielec", "Mielec", "podkarpackie", [["lot", { miesiac: 9 }], ["ulica", { miesiac: 9 }], ["sklep", { miesiac: 9, wieczor: true }], ["tv", { miesiac: 3, noc: true }]]],
  ["Legia Warszawa", "Warszawa", "mazowieckie", [["lot", { miesiac: 6 }], ["ulica", { miesiac: 12, snieg: true, wieczor: true }]]],
  ["Adamietz Kadłub", "Kadłub", "opolskie", [["sklep", { miesiac: 8, cel: "dom" }]]],
  ["Barycz Sułów", "Sułów", "dolnośląskie", [["sklep", { miesiac: 10, cel: "remiza" }], ["sklep", { miesiac: 10, cel: "kosciol" }], ["lot", { miesiac: 4 }]]],
  ["Babia Góra Lipnica Wielka", "Lipnica Wielka", "małopolskie", [["lot", { miesiac: 8 }], ["sklep", { miesiac: 2, cel: "remiza", wieczor: true }]]],
  ["AP Kmita Zabierzów", "Zabierzów", "małopolskie", [["gora", { miesiac: 6 }], ["ulica", { miesiac: 6, lekka: true }]]],
];
const pr = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const st = await pr.newPage({ viewport: { width: 1280, height: 720 } });
st.on("console", (m) => { if (m.type() === "error") console.log("  [konsola]", m.text().slice(0, 300)); });
st.on("pageerror", (e) => console.log("  [błąd strony]", e.message));
await st.goto("file://" + path.join(wy, "podglad.html"));
for (const [klub, miasto, woj, widoki] of ZADANIA) {
  if (tylko && klub !== tylko) continue;
  for (const [widok, opcje] of widoki) {
    const t0 = Date.now();
    const { cel, ...op } = opcje; const r = await st.evaluate((z) => window.renderuj(z), { klub, miasto, woj, widok, opcje: op, cel });
    if (r.blad) { console.log(`✗ ${klub}: ${r.blad}`); continue; }
    const nazwa = `${klub}_${widok}_${Object.entries(opcje).map(([k, v]) => (v === true ? k : `${k}${v}`)).join("_")}`.replace(/[^\p{L}\p{N}_-]+/gu, "_") + ".png";
    writeFileSync(path.join(wy, nazwa), Buffer.from(r.png.split(",")[1], "base64"));
    console.log(`✓ ${nazwa} (${Date.now() - t0} ms) ${JSON.stringify(r.stat)}`);
  }
}
await pr.close();
