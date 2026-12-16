#!/usr/bin/env node
// Test „własnego herbu” w Chromium: Web Worker, prawdziwe dekodowanie plików (JPG/PNG/WebP/SVG), spowolnienie CPU ×4
// (CDP Emulation.setCPUThrottlingRate — „średni telefon”), czasy od pliku do wyniku, zgodność z silnikiem w Node.
//   node scripts/herb-wlasny/przegladarka.mjs --zestaw KATALOG [--wyniki KATALOG_Z_NODE] [--spowolnienie 4]
// Strona i pliki podawane przez page.route (żadnej sieci). Kod 1 = mediana czasu dla 2000 px > 3 s albo błąd.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PNG } = require("pngjs");
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ZESTAW = path.resolve(arg("--zestaw")), WYNIKI = arg("--wyniki"), SPOW = Number(arg("--spowolnienie", "4"));
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const bud = await esbuild.build({ entryPoints: [path.join(GRA, "scripts/herb-wlasny/harness.ts")], bundle: true, write: false, format: "iife", platform: "browser", target: "es2019", minify: true, logLevel: "error" });
const JS = bud.outputFiles[0].text;
const zestaw = JSON.parse(fs.readFileSync(path.join(ZESTAW, "zestaw.json"), "utf8"));
// próbka: wszystkie 2000 px + po jednym z każdego rodzaju tła + SVG
const wybor = zestaw.filter((w) => w.przypadek === "duzy_2000" || /^0[0-3]_/.test(w.id));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><rect width="200" height="240" fill="#fff"/><path d="M20 20h160v110c0 55-40 85-80 100C60 215 20 185 20 130z" fill="#123d8f" stroke="#f5c400" stroke-width="10"/><path d="M100 50l14 40h42l-34 25 13 40-35-25-35 25 13-40-34-25h42z" fill="#f5c400"/></svg>`;
const b = await chromium.launch();
let kod = 0;
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const siec = [];
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "herb.test") { siec.push(u.href); return r.abort(); }
    if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><script>${JS}</script>` });
    if (u.pathname === "/test.svg") return r.fulfill({ contentType: "image/svg+xml", body: svg });
    if (u.pathname === "/nie-obraz.txt") return r.fulfill({ contentType: "text/plain", body: "to nie jest obraz ".repeat(20) });
    return r.fulfill({ path: path.join(ZESTAW, decodeURIComponent(u.pathname.slice(1))) });
  });
  await p.goto("http://herb.test/");
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: SPOW });
  const wiersze = [];
  for (const w of [...wybor, { id: "svg", plik: "test.svg", przypadek: "svg" }]) {
    const r = await p.evaluate((u) => window.herbTest(u), "http://herb.test/" + w.plik);
    let zgodnosc = null;
    if (WYNIKI && fs.existsSync(path.join(WYNIKI, `${w.id}.wynik.png`))) {
      const a = PNG.sync.read(fs.readFileSync(path.join(WYNIKI, `${w.id}.wynik.png`))), bb = PNG.sync.read(Buffer.from(r.wynik.split(",")[1], "base64"));
      if (a.width === bb.width && a.height === bb.height) { let s = 0; for (let i = 3; i < a.data.length; i += 4) s += Math.abs(a.data[i] - bb.data[i]); zgodnosc = s / (a.width * a.height) / 255; }
    }
    wiersze.push({ id: w.id, przypadek: w.przypadek, ...r, wynik: undefined, zgodnosc });
    console.log(`${w.id.padEnd(24)} ${String(r.wymiary.join("×")).padEnd(10)} worker=${r.worker ? "tak" : "NIE"} ${r.metoda.padEnd(11)} dekod ${r.ms.dekodowanie.toFixed(0).padStart(5)} ms · obróbka ${r.ms.obrobka.toFixed(0).padStart(5)} ms · RAZEM ${r.ms.razem.toFixed(0).padStart(5)} ms · poprawka pędzlem ${r.ms.poprawka.toFixed(0).padStart(5)} ms · zapis ${r.format} ${r.zapisKB} KB${zgodnosc == null ? "" : ` · |Δα| vs Node ${(zgodnosc * 100).toFixed(2)}%`}`);
  }
  // plik, który nie jest obrazem — łagodny błąd po polsku
  const zly = await p.evaluate(async () => { try { await window.herbTest("http://herb.test/nie-obraz.txt"); return "BRAK BŁĘDU"; } catch (e) { return e.message; } });
  console.log(`plik tekstowy → „${zly}”`);
  if (!/nie jest obraz/.test(zly)) { console.log("✗ brak czytelnego błędu dla pliku, który nie jest obrazem"); kod = 1; }
  if (siec.length) { console.log("✗ próby sieci:", siec); kod = 1; }
  const duze = wiersze.filter((x) => x.przypadek === "duzy_2000").map((x) => x.ms.razem).sort((a, c) => a - c);
  const med = duze[Math.floor(duze.length / 2)];
  console.log(`\nCPU ×${SPOW}: 2000 px — mediana ${med?.toFixed(0)} ms, maks. ${duze[duze.length - 1]?.toFixed(0)} ms (n=${duze.length}); wszystkie — mediana ${wiersze.map((x) => x.ms.razem).sort((a, c) => a - c)[Math.floor(wiersze.length / 2)].toFixed(0)} ms`);
  if (wiersze.some((x) => !x.worker)) { console.log("✗ obróbka poza Web Workerem"); kod = 1; }
  if (med > 3000) { console.log("✗ 2000 px wolniej niż 3 s"); kod = 1; }
  if (WYNIKI) fs.writeFileSync(path.join(WYNIKI, "przegladarka.json"), JSON.stringify(wiersze, null, 1));
} finally { await b.close(); }
process.exit(kod);
