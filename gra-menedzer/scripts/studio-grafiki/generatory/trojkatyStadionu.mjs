#!/usr/bin/env node
// TRÓJKĄTY STADIONU (studio grafiki): budżet geometrii sceny stadionu w prawdziwym komponencie Stadion3DWidok (harness macierzy)
// na profilu telefonu. Dla każdego klubu i ujęcia (z lotu ptaka / trybuna główna = kamera TV meczu / zza bramki) liczy:
//   • trójkąty w scenie wg części (trybuny:<bok>, kibice, kibice3d, otoczenie, reszta) — geometria × instancje (statycznie),
//   • trójkąty faktycznie narysowane w klatce (renderer.info.render.triangles — po LOD, drawRange i ukrywaniu trybun),
//   • liczba wywołań rysowania (calls).
// Cel (telefon 60 kl./s): stadion ≤ 350 tys. trójkątów w klatce z kamery TV. Wynik: <wy>/trojkaty.json + tabela w konsoli.
//   --mecz: scena meczu z widzami (90% pojemności) i kamera TV jak w Mecz3D (ujęcia tv,bramka,gora); --lekka: tryb oszczędny.
//   node scripts/studio-grafiki/generatory/trojkatyStadionu.mjs <wyjście> [--mecz] [--lekka] [--kluby "Lech Poznań:1:42837,Legia Warszawa:1:31103"] [--ujecia ptak,glowna,bramka]
//   --hash "pora=2026-12-05&godz=12:30&goscie=%23ffffff_%230033aa": pora roku ze studia pogody (czapki, szron) i sektor gości (harness mecz=1);
//   ujęcia meczu: tv, bramka, gora, trybuna (zbliżenie teleobiektywem ~28 m), blisko (pierwsze rzędy z linii), mlyn, goscie
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "trojkaty_stadionu"); fs.mkdirSync(WY, { recursive: true });
const MECZ = process.argv.includes("--mecz"); // scena meczu z widzami (harness mecz=1) zamiast podglądu karty klubu
const UJ = arg("--ujecia", MECZ ? "tv,bramka,gora" : "ptak,glowna,bramka").split(",");
const kluby = arg("--kluby", "PGE Narodowy:1:58580,Lech Poznań:1:42837,Legia Warszawa:1:31103,Wisła Płock:1:15004,Karkonosze Jelenia Góra:5:3000,Orlęta Krosnowice:8:300")
  .split(",").map((x) => { const [klub, poziom, poj] = x.split(":"); return { klub, poziom: +poziom, poj: +poj }; });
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
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = [];
for (const k of kluby) {
  const ctx = await b.newContext({ ...PROFILE.iphone.kontekst, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.goto("file://" + H + "/index.html#" + new URLSearchParams(Object.entries({ ...k, ...(MECZ ? { mecz: 1, lekka: process.argv.includes("--lekka") ? 1 : 0 } : {}), ...Object.fromEntries(new URLSearchParams(arg("--hash", ""))) }).map(([a, v]) => [a, String(v)])).toString());
  try { await p.waitForFunction((m) => window.__dzScena3D && (m || window.__dzZwiedzanie) || window.__dzAwaria3D, MECZ, { timeout: 120000 }); } catch { console.log("brak sceny", k.klub); await ctx.close(); continue; }
  await p.waitForTimeout(4000);
  const statyczne = await p.evaluate(() => {
    const { scena } = window.__dzScena3D; const out = {};
    scena.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3, ile = o.isInstancedMesh ? o.instanceMatrix.count : 1;
      let klucz = (o.name || "").split(":").slice(0, o.name?.startsWith("trybuna") ? 2 : 1).join(":");
      if (!klucz) { let q = o.parent; while (q && !q.name) q = q.parent; klucz = q?.name ? "grupa:" + q.name : "reszta:" + (o.isInstancedMesh ? "inst:" : "") + g.type + ":" + (o.material?.type ?? ""); }
      out[klucz] = (out[klucz] ?? 0) + Math.round(n * ile);
    });
    return out;
  });
  const wiersz = { ...k, statyczne, ujecia: {} };
  for (const u of UJ) {
    await p.evaluate((u) => (window.__dzKameraMeczu ? window.__dzKameraMeczu(u) : u === "ptak" ? window.__dzZwiedzanie.reset() : window.__dzZwiedzanie.przelec(u)), u);
    await p.waitForTimeout(3500);
    { const el = await p.$("canvas"); if (el) await el.screenshot({ path: path.join(WY, `${k.klub.replace(/[^\p{L}\p{N}]+/gu, "_")}__${u}.png`), timeout: 120000 }).catch(() => {}); }
    wiersz.ujecia[u] = await p.evaluate(() => { const { scena, cam, renderer } = window.__dzScena3D; const inf = renderer.info; const a = inf.autoReset; inf.autoReset = false; inf.reset(); renderer.render(scena, cam); const r = { trojkaty: inf.render.triangles, wywolania: inf.render.calls }; inf.autoReset = a; return r; });
  }
  const suma = Object.values(statyczne).reduce((a, b) => a + b, 0), tryb = Object.entries(statyczne).filter(([n]) => n.startsWith("trybuna")).reduce((a, [, v]) => a + v, 0);
  wiersz.suma = suma; wiersz.trybuny = tryb; wyniki.push(wiersz);
  console.log(`${k.klub.padEnd(26)} poj ${String(k.poj).padStart(6)} | scena ${String(suma).padStart(8)} | trybuny ${String(tryb).padStart(7)} | kibice ${String((statyczne.kibice ?? 0) + (statyczne.kibice3d ?? 0)).padStart(7)} | klatka ` + UJ.map((u) => `${u} ${wiersz.ujecia[u].trojkaty}/${wiersz.ujecia[u].wywolania}`).join("  "));
  fs.writeFileSync(path.join(WY, "trojkaty.json"), JSON.stringify(wyniki, null, 1));
  await ctx.close();
}
await b.close();
