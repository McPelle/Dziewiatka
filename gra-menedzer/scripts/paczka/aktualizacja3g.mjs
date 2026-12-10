// 1.6.4: aktualizacja PWA na wolnym łączu — wersja bazowa zainstalowana (service worker + pamięć), potem nowa wersja na serwerze
// i ponowne otwarcie gry przy ograniczonym łączu (wspólny limit dla strony i service workera, opóźnienie). Mierzy czas do startu gry
// (#root ma dzieci) i zapisuje teksty ekranu ładowania. Wynik: $WYJSCIE/<nazwa>/wynik.json + zrzuty (1.6.4).
// Uwaga: Chromium odmawia zapisu do pamięci service workera przy małej ilości wolnego miejsca na dysku (Cache.put: network error).  node aktualizacja3g.mjs <baza> <nowa> <nazwa> [KB/s]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [BAZA, NOWA, NAZWA, KBS = "250"] = process.argv.slice(2);
if (!BAZA || !NOWA || !NAZWA || /[\\/]/.test(NAZWA)) { console.error("użycie: node aktualizacja3g.mjs <folder strony bazowej> <folder nowej> <nazwa> [KB/s]   (WYJSCIE=katalog)"); process.exit(2); }
const OUT = path.resolve(process.env.WYJSCIE || ".", NAZWA); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let dir = BAZA, limit = 0; const LAT = 200; let wyslane = 0;
// wspólne „wiadro” bajtów: limit na całe łącze (strona + service worker razem, jak jedno łącze 3G)
let wiadro = 0; setInterval(() => { wiadro = Math.min(wiadro + limit * 1024 / 20, limit * 1024 / 4); }, 50);
const TYP = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".bin": "application/octet-stream", ".mjs": "application/javascript", ".wasm": "application/wasm" };
const srv = http.createServer(async (q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (limit) await new Promise((ok) => setTimeout(ok, LAT));
  const b = fs.readFileSync(f); const nc = /index\.html$|sw\.js$|manifest/.test(f);
  r.writeHead(200, { "Content-Type": TYP[path.extname(f)] || "application/octet-stream", "Content-Length": b.length, "Cache-Control": nc ? "no-cache" : "public, max-age=600" });
  if (!limit) return r.end(b);
  let i = 0; const krok = () => { if (r.destroyed) return; while (i < b.length && wiadro > 0) { const n = Math.min(16384, b.length - i, wiadro); wiadro -= n; wyslane += n; if (!r.write(b.subarray(i, i + n))) { i += n; return r.once("drain", krok); } i += n; } if (i >= b.length) r.end(); else setTimeout(krok, 20); };
  krok();
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
const ctx = await chromium.launchPersistentContext(path.join(OUT, "profil"), { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const log = [];
try {
  // 1) wersja bazowa — pełna instalacja (bez limitu)
  let p = await ctx.newPage(); await p.goto(URL0);
  await p.waitForFunction(() => document.getElementById("root")?.children.length > 0, null, { timeout: 180000 });
  for (let i = 0; i < 300; i++) { // instalacja service workera do końca (aktywny, kontroluje stronę, nic się nie instaluje)
    const st = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { ok: !!(r && r.active && r.active.state === "activated" && !r.installing && !r.waiting), k: !!navigator.serviceWorker.controller }; });
    if (st.ok && st.k) break; if (st.ok && !st.k && i % 10 === 9) { await p.reload(); await p.waitForFunction(() => document.getElementById("root")?.children.length > 0, null, { timeout: 180000 }); }
    await new Promise((ok) => setTimeout(ok, 1000)); }
  log.push({ etap: "baza zainstalowana", cache: await p.evaluate(async () => (await caches.keys()).join(",")), kontroler: await p.evaluate(() => !!navigator.serviceWorker.controller) });
  await p.close();
  // 2) nowa wersja na serwerze, wolne łącze, ponowne otwarcie gry
  dir = NOWA; limit = +KBS; wyslane = 0;
  p = await ctx.newPage(); const t0 = Date.now(); let tStart = null, ost = "";
  p.goto(URL0).catch(() => {});
  while (Date.now() - t0 < 420000) {
    await new Promise((ok) => setTimeout(ok, 2000));
    const s = await p.evaluate(() => ({ root: document.getElementById("root")?.children.length || 0, tekst: document.getElementById("start")?.innerText.replace(/\s+/g, " ").trim() ?? "", pasek: getComputedStyle(document.getElementById("nowa-wersja") || document.body).display !== "none" && !!document.getElementById("nowa-wersja")?.classList.contains("widoczny"), wersja: window.__WERSJA })).catch(() => null);
    if (!s) continue;
    const t = ((Date.now() - t0) / 1000).toFixed(0);
    if (s.tekst !== ost) { log.push({ t, tekst: s.tekst }); ost = s.tekst; if (/Pobieranie|Napraw/.test(s.tekst) && log.filter((x) => x.zrzut).length < 3) { await p.screenshot({ path: path.join(OUT, `ladowanie_${t}s.png`) }); log.push({ t, zrzut: true }); } }
    if (s.root && tStart == null) { tStart = +t; log.push({ t, etap: "GRA WYSTARTOWAŁA", wersja: s.wersja, MB: (wyslane / 1048576).toFixed(1) }); await p.screenshot({ path: path.join(OUT, "start.png") }); }
    if (s.pasek) { log.push({ t, etap: "pasek nowej wersji", MB: (wyslane / 1048576).toFixed(1) }); break; }
    if (tStart != null && Date.now() - t0 > (tStart + 150) * 1000) break;
  }
  log.push({ koniec: ((Date.now() - t0) / 1000).toFixed(0), tStart, MBprzeslane: (wyslane / 1048576).toFixed(1) });
} finally { fs.writeFileSync(path.join(OUT, "wynik.json"), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log)); await ctx.close(); srv.close(); fs.rmSync(path.join(OUT, "profil"), { recursive: true, force: true }); }
process.exit(0);
