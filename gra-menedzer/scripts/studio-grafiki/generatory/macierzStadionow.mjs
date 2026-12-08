#!/usr/bin/env node
// MACIERZ UJĘĆ STADIONU (studio grafiki): losowe N klubów ze wszystkich szczebli × ujęcia zwiedzania (z lotu ptaka, trybuna
// główna, zza bramki) w prawdziwym komponencie „Stadion z lotu ptaka” (Stadion3DWidok) na profilu iPhone. Zabezpieczenie przed
// błędem „zamiast stadionu rysunek tła menu” (płaska murawa w perspektywie, pasy, jedna postać, bez trybun):
//   • BŁĄD, gdy podgląd przeszedł w zapas (window.__dzAwaria3D), nie ma canvasu 3D albo w kadrze jest SVG zamiast 3D;
//   • BŁĄD, gdy klub z pojemnością > 0 nie ma żadnej trybuny w scenie (window.__dzStadionInfo.trybuny == 0);
//   • BŁĄD obrazu (heurystyka jak scripts/stadiony/audyt_widoku): czarny / biało-szary kadr, brak zieleni;
//   • przypadek „poza ekranem”: pierwszy klub startuje 3000 px pod ekranem i jest przewijany po 35 s (dawny strażnik startu).
// Wynik: <wy>/<klub>__<ujęcie>.png, macierz.json, macierz.html, arkusz.png (miniatury). Kod 1 przy jakimkolwiek błędzie.
//   node scripts/studio-grafiki/generatory/macierzStadionow.mjs <wyjście> [--ile 50] [--ziarno 1] [--lista plik.json] [--ujecia ptak,glowna,bramka]
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "macierz_stadionow"); fs.mkdirSync(WY, { recursive: true });
const UJ = arg("--ujecia", "ptak,glowna,bramka").split(",");
let lista = arg("--lista");
if (!lista) { lista = path.join(WY, "lista.json"); execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [path.join(TU, "stadiony/lista.ts"), lista, arg("--ile", "50"), arg("--ziarno", "1")], { cwd: GRA, stdio: "inherit" }); }
const kluby = JSON.parse(fs.readFileSync(lista, "utf8"));
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "stadiony/harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const start = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let b = await start(); const wyniki = [];
const ocena = async (p, buf) => p.evaluate(async (b64) => {
  const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const y0 = Math.floor(img.height * 0.25), d = g.getImageData(0, y0, img.width, img.height - y0).data; let n = 0, bialo = 0, ziel = 0, jas = 0;
  for (let i = 0; i < d.length; i += 16) { const r = d[i], gg = d[i + 1], bb = d[i + 2], mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb); n++; jas += (r + gg + bb) / 3; if (mn > 165 && mx - mn < 24) bialo++; if (gg > r * 1.05 && gg > bb * 1.1 && gg > 55) ziel++; }
  return { bialo: bialo / n, ziel: ziel / n, jas: jas / n };
}, buf.toString("base64"));
for (const [i, k] of kluby.entries()) for (let proba = 0; proba < 2; proba++) try {
  if (!b.isConnected()) b = await start();
  const ctx = await b.newContext({ ...PROFILE.iphone.kontekst, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const err = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 160)); });
  const poza = i === 0 && !process.argv.includes("--bez-poza") ? 1 : 0;
  await p.goto("file://" + H + "/index.html#" + new URLSearchParams(Object.entries({ ...k, poza }).map(([a, v]) => [a, String(v)])).toString());
  if (poza) { await p.waitForTimeout(35000); await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); }
  let jest = true; try { await p.waitForFunction(() => window.__dzZwiedzanie || window.__dzAwaria3D, null, { timeout: 60000 }); } catch { jest = false; }
  await p.waitForTimeout(6000);
  const pora = await p.evaluate(() => window.__dzZwiedzanie?.aktualnaPora?.() ?? "dzien"); // o zmierzchu/nocy zieleń jest ciemna — bez progu zieleni
  const nazwa = k.klub.replace(/[^\p{L}\p{N}]+/gu, "_"); const wiersz = { ...k, poza, pora, ujecia: {}, bledy: [] };
  for (const u of UJ) {
    if (u !== "ptak" || UJ[0] !== "ptak") await p.evaluate((u) => window.__dzZwiedzanie?.przelec(u), u);
    else await p.evaluate(() => window.__dzZwiedzanie?.reset());
    await p.waitForTimeout(u === UJ[0] ? 1500 : 3500);
    const el = await p.$("canvas"); const plik = path.join(WY, `${nazwa}__${u}.png`);
    const buf = el ? await el.screenshot({ path: plik }) : await p.screenshot({ path: plik }); const st = await ocena(p, buf);
    const bl = []; if (st.jas < 12) bl.push("czarny"); if (st.bialo > 0.35 && !k.zima) bl.push(`biało ${(st.bialo * 100) | 0}%`); if (u === "ptak" && st.ziel < 0.12 && pora === "dzien") bl.push(`mało zieleni ${(st.ziel * 100) | 0}%`);
    wiersz.ujecia[u] = { plik, ...st, bledy: bl }; wiersz.bledy.push(...bl.map((x) => `${u}: ${x}`));
  }
  const stan = await p.evaluate(() => ({ awaria: window.__dzAwaria3D ?? null, canvas: !!document.querySelector("canvas"), svg: !!document.querySelector("#root svg") && !document.querySelector("canvas"), info: window.__dzStadionInfo ?? null }));
  if (!jest || !stan.canvas) wiersz.bledy.push("brak sceny 3D"); if (stan.awaria) wiersz.bledy.push("zapas zamiast 3D: " + stan.awaria); if (stan.svg) wiersz.bledy.push("rysunek SVG zamiast stadionu 3D");
  if (stan.info && k.poj > 0 && stan.info.trybuny === 0) wiersz.bledy.push("brak trybun w scenie");
  if (err.length) wiersz.bledy.push("konsola: " + err.slice(0, 2).join(" | "));
  wiersz.info = stan.info; wyniki.push(wiersz);
  console.log(`${wiersz.bledy.length ? "BŁĄD" : "ok  "} ${String(i + 1).padStart(2)}. ${k.klub} [poz.${k.poziom}, ${k.poj}]${poza ? " (poza ekranem 35 s)" : ""} trybun ${stan.info?.trybuny ?? "?"} ${wiersz.bledy.join("; ")}`);
  fs.writeFileSync(path.join(WY, "macierz.json"), JSON.stringify(wyniki, null, 1)); // zapis na bieżąco (długie przebiegi)
  await ctx.close(); break;
} catch (e) { console.log(`ponawiam ${k.klub}: ${String(e.message ?? e).slice(0, 90)}`); try { await b.close(); } catch { /* */ } b = await start(); }
await b.close();
fs.writeFileSync(path.join(WY, "macierz.json"), JSON.stringify(wyniki, null, 1));
const zle = wyniki.filter((w) => w.bledy.length);
fs.writeFileSync(path.join(WY, "macierz.html"), `<!doctype html><meta charset="utf-8"><style>body{font:12px system-ui;background:#0b1018;color:#e8edf3}img{width:170px;margin:1px}td{padding:3px;border-bottom:1px solid #223;vertical-align:top}.z{color:#f66}</style><h1>Macierz stadionów — ${wyniki.length} klubów × ${UJ.length} ujęć · błędy: ${zle.length}</h1><table>${wyniki.map((w) => `<tr><td>${w.klub}<br>poz.${w.poziom} · ${w.poj}<br>trybun ${w.info?.trybuny ?? "?"}<div class=z>${w.bledy.join("<br>")}</div></td><td>${Object.values(w.ujecia).map((u) => `<img src="${path.basename(u.plik)}">`).join("")}</td></tr>`).join("")}</table>`);
// arkusz miniatur (ujęcie „z lotu ptaka”), 10 w rzędzie
try { const pl = wyniki.map((w) => w.ujecia[UJ[0]]?.plik).filter(Boolean); execFileSync("montage", [...pl, "-tile", "10x", "-geometry", "180x150+2+2", "-background", "#111", path.join(WY, "arkusz.png")]); } catch { /* brak ImageMagick */ }
console.log(`\nMACIERZ: ${wyniki.length} klubów × ${UJ.length} ujęć, z błędami: ${zle.length} → ${path.join(WY, "macierz.html")}`);
process.exit(zle.length || wyniki.length < kluby.length ? 1 : 0);
