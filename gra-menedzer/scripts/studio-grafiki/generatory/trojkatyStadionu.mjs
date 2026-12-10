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
//   ujęcia meczu: tv, bramka, gora, trybuna (zbliżenie teleobiektywem ~28 m), blisko (pierwsze rzędy z linii), mlyn, goscie,
//   ukos (ukośnie z góry ~35°), orbita (start podglądu / tło menu), lotptaka (zwiedzanie „Z lotu ptaka”) — np. murawa pod dachem areny;
//   --kluby "Real Madryt:1:83186:Estadio Santiago Bernabéu" — 4. pole = nazwa obiektu (kształt dużej areny z danych);
//   --hash "deszcz=1&pas=1" — pogoda (deszcz/snieg/mroz zasuwa dach rozsuwany) i obrys pasa bezpieczeństwa;
//   --profil iphone|android|desktop (scripts/studio-meczu/urzadzenia.mjs, domyślnie iphone);
//   --przed REF [--pliki a.ts,b.ts]: scena ZE STANU GIT REF (np. HEAD) dla plików stadionu — zrzuty „przed” do arkusza
//   porownanie.mjs (domyślne pliki: stadion3d, trybuny3d, ksztaltTrybun, detaleStadionu, otoczenie/plan, ukladTrybun, kształty).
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
  .split(",").map((x) => { const [klub, poziom, poj, stadion] = x.split(":"); return { klub, poziom: +poziom, poj: +poj, ...(stadion ? { stadion } : {}) }; });
// --przed REF: pliki z gita (stan sprzed zmian) zamiast roboczych; pliku nieobecnego w REF (nowy) nie podmienia — import zostaje
const PRZED = arg("--przed"), PLIKI_PRZED = arg("--pliki", "src/ui/three/stadion3d.ts,src/ui/three/trybuny3d.ts,src/ui/three/ksztaltTrybun.ts,src/ui/three/detaleStadionu.ts,src/ui/three/otoczenie/plan.ts,src/ui/three/Stadion3DWidok.tsx,src/ui/three/Stadion3DMenu.tsx,src/ui/three/zwiedzanie/index.ts,src/engine/ukladTrybun.ts,src/data/ksztaltyStadionow.ts").split(",");
const { execFileSync } = await import("node:child_process");
const przedZGita = PRZED ? Object.fromEntries(PLIKI_PRZED.map((f) => { try { const top = execFileSync("git", ["rev-parse", "--show-prefix"], { cwd: GRA }).toString().trim(); return [path.join(GRA, f), execFileSync("git", ["show", `${PRZED}:${top}${f}`], { cwd: GRA, maxBuffer: 64 << 20 }).toString()]; } catch { return [path.join(GRA, f), null]; } }).filter(([, v]) => v !== null)) : {};
if (PRZED) console.log(`PRZED ${PRZED}: ${Object.keys(przedZGita).length}/${PLIKI_PRZED.length} plików z gita`);
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
  if (PRZED) b.onLoad({ filter: /\.tsx?$/ }, (a) => przedZGita[a.path] !== undefined ? { contents: przedZGita[a.path], loader: a.path.endsWith("x") ? "tsx" : "ts", resolveDir: path.dirname(a.path) } : undefined);
} };
await esbuild.build({ entryPoints: [path.join(TU, "stadiony/harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = []; let bledyShaderow = 0;
// STRAŻNIK ATRYBUTÓW: MAX_VERTEX_ATTRIBS = 16 na iPhonie, w wielu Androidach i w SwiftShaderze — każdy program sceny musi
// się zlinkować i mieć ≤ 16 slotów atrybutów (mat4 = 4 sloty, mat3 = 3); „Shader Error” w konsoli = błąd.
const LIMIT_ATR = 16;
for (const k of kluby) {
  const ctx = await b.newContext({ ...PROFILE[arg("--profil", "iphone")].kontekst, ...(arg("--profil", "iphone") === "iphone" ? { deviceScaleFactor: 2 } : {}) }); const p = await ctx.newPage();
  const konsola = []; p.on("console", (m) => { if (/Shader Error|VALIDATE_STATUS|Too many attributes/i.test(m.text())) konsola.push(m.text().slice(0, 300)); });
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
  const atr = await p.evaluate((LIM) => { const { renderer } = window.__dzScena3D, gl = renderer.getContext(), zle = [];
    for (const pr of renderer.info.programs) { const prog = pr.program; let sloty = 0; const n = gl.getProgramParameter(prog, gl.ACTIVE_ATTRIBUTES), nazwy = [];
      for (let i = 0; i < n; i++) { const a = gl.getActiveAttrib(prog, i); const s = a.type === gl.FLOAT_MAT4 ? 4 : a.type === gl.FLOAT_MAT3 ? 3 : a.type === gl.FLOAT_MAT2 ? 2 : 1; sloty += s * a.size; nazwy.push(a.name); }
      const ok = gl.getProgramParameter(prog, gl.LINK_STATUS);
      if (!ok || sloty > LIM) zle.push(`${pr.name || pr.cacheKey.slice(-40)}: ${sloty} slotów${ok ? "" : ", NIE ZLINKOWANY"} (${nazwy.join(",")})`); }
    return { programy: renderer.info.programs.length, maksGl: gl.getParameter(gl.MAX_VERTEX_ATTRIBS), zle }; }, LIMIT_ATR);
  wiersz.atrybuty = { ...atr, konsola };
  if (atr.zle.length || konsola.length) { bledyShaderow++; console.log(`  BŁĄD SHADERÓW ${k.klub}:`, [...atr.zle, ...konsola].join(" | ")); }
  const suma = Object.values(statyczne).reduce((a, b) => a + b, 0), tryb = Object.entries(statyczne).filter(([n]) => n.startsWith("trybuna")).reduce((a, [, v]) => a + v, 0);
  wiersz.suma = suma; wiersz.trybuny = tryb; wyniki.push(wiersz);
  console.log(`${k.klub.padEnd(26)} poj ${String(k.poj).padStart(6)} | scena ${String(suma).padStart(8)} | trybuny ${String(tryb).padStart(7)} | kibice ${String((statyczne.kibice ?? 0) + (statyczne.kibice3d ?? 0)).padStart(7)} | klatka ` + UJ.map((u) => `${u} ${wiersz.ujecia[u].trojkaty}/${wiersz.ujecia[u].wywolania}`).join("  "));
  fs.writeFileSync(path.join(WY, "trojkaty.json"), JSON.stringify(wyniki, null, 1));
  await ctx.close();
}
await b.close();
if (bledyShaderow) { console.log(`BŁĘDY SHADERÓW (limit ${LIMIT_ATR} atrybutów / Shader Error): ${bledyShaderow} klub(ów)`); process.exit(1); }
