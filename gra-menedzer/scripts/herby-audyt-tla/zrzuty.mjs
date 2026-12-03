// Zrzuty ekranów z herbami i emblematami (kontrola „bez tła”) z GOTOWEGO buildu strony (folder PWA, np. ../strona) —
// bez własnego `expo export`. Wbudowany serwer statyczny, Chromium (Playwright), iPhone 390×844, DPR 2.
//   node scripts/herby-audyt-tla/zrzuty.mjs --strona <folder buildu> --wyjscie <katalog> [--port 8790] [--woj Mazowieckie]
// Przebieg: Nowa kariera → lista lig (PKO BP Ekstraklasa…) → „Województwa — IV liga i niżej” → województwo → szczebel
// (np. Klasa B) → wybór klubu → start kariery → Pulpit, Tabela, Transfery, Klub (profil). Każdy etap: pełny ekran.
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const STRONA = path.resolve(arg("--strona", "../strona")); const WY = arg("--wyjscie", "zrzuty-herby"); const PORT = Number(arg("--port", "8790"));
const WOJ = arg("--woj", "Mazowieckie");
fs.mkdirSync(WY, { recursive: true });
const TYPY = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".jpg": "image/jpeg" };
const serwer = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  let f = path.join(STRONA, p); if (!f.startsWith(STRONA) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(STRONA, "index.html");
  res.writeHead(200, { "content-type": TYPY[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(PORT);
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const k = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
const p = await k.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.dismiss());
async function klik(t, { dokladnie = false, limit = 15000 } = {}) {
  const el = p.getByText(t, { exact: dokladnie }).first();
  try { await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1500); return true; }
  catch { console.log("  ⚠ brak:", t); return false; }
}
let nr = 0; const zrzut = async (n) => { const f = path.join(WY, `${String(++nr).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f }); console.log("  zrzut", f); };
const przewin = async (n, ile = 2) => { await zrzut(n); for (let i = 1; i < ile; i++) { await p.mouse.wheel(0, 650); await czekaj(700); await zrzut(`${n}_${i + 1}`); } await p.mouse.wheel(0, -650 * ile); await czekaj(500); };

await p.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 120000 }).catch(() => {});
await czekaj(2500); await zrzut("menu");
await klik("Nowa kariera"); await przewin("nowa_kariera_ligi", 2);
if (await klik("Województwa — IV liga i niżej")) await przewin("wojewodztwa", 3);
await klik(WOJ, { dokladnie: true }); await przewin(`woj_${WOJ}`, 2);
for (const sz of ["Klasa okręgowa", "Klasa A", "Klasa B"]) {
  if (await klik(sz, { dokladnie: true, limit: 5000 })) { await przewin(`szczebel_${sz.replace(/\s/g, "_")}`, 2); await klik("Wstecz", { limit: 4000 }); }
}
// start kariery w klasie B: pierwsza grupa, pierwszy klub
if (await klik("Klasa B", { dokladnie: true, limit: 5000 })) {
  const grupa = p.locator("text=/Klasa B/").nth(1); if (await grupa.isVisible().catch(() => false)) { await grupa.click().catch(() => {}); await czekaj(1500); }
  await zrzut("kluby_klasy_B");
  const wyb = p.getByText(/Wybierz|Poprowadź|Rozpocznij/).first();
  if (await wyb.isVisible().catch(() => false)) { await wyb.click().catch(() => {}); await czekaj(3000); }
  for (let i = 0; i < 3; i++) { const ok = p.getByText(/Rozpocznij karierę|Zaczynamy|Start|Dalej ›/).first(); if (await ok.isVisible().catch(() => false)) { await ok.click().catch(() => {}); await czekaj(3000); } }
  if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
  for (let i = 0; i < 4; i++) { await p.keyboard.press("Escape"); await czekaj(400); }
  await przewin("pulpit", 2);
  if (await klik("Tabela", { dokladnie: true, limit: 6000 })) await przewin("tabela", 2);
  if (await klik("Transfery", { dokladnie: true, limit: 6000 })) await przewin("transfery", 2);
  if (await klik("Klub", { dokladnie: true, limit: 6000 })) await przewin("klub", 2);
}
fs.writeFileSync(path.join(WY, "bledy.txt"), bledy.join("\n"));
console.log(`zrzutów: ${nr}; błędów strony: ${bledy.length}`);
await b.close(); serwer.close();
