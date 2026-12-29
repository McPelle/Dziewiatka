#!/usr/bin/env node
// Render 3D zbliżeń opaski kapitana (G41, wzór gracza 25.12) — bryła z gry (wyglad3d2110.opaskaKapitana3D) na postaci okna 360°
// (scripts/stroje3d/harness360.tsx, Stroj360 pelny), opaska Z GRY: arkusz.ts liczy ją modułami gry (strojMeczu → opaski(true).kapitan)
// i zapisuje do kap3d.json (obrazy herbu i znaku jako data URI). Studio w dzień (oświetlenie okna 360°).
//   KAP3D=<plik> node scripts/opaska-kapitana/arkusz.mjs        (najpierw — zapisuje kap3d.json)
//   node scripts/opaska-kapitana/render3d.mjs <kap3d.json> [wyjście.jpg]   (domyślnie scripts/regresja/zrzuty_sesja7/opaska_kapitana_3d.jpg)
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const KAP = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), "utf8"));
const OUT = path.resolve(process.argv[3] || path.join(GRA, "scripts/regresja/zrzuty_sesja7/opaska_kapitana_3d.jpg"));
const BUD = fs.mkdtempSync(path.join(process.env.STUDIO_TMP || os.tmpdir(), "opaska3d-"));
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
// jak scripts/stroje3d/zrzuty360.mjs: react-native-web, bez naszywkiObraz i mapy herbów (opaska przychodzi gotowa z arkusza)
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null; export const opaskaSceny = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(GRA, "scripts/stroje3d/harness360.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harness360.js"></script></body></html>`);
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: 430, height: 760 }, deviceScaleFactor: 2 });
// kadry: [nazwa, kąt (rad), punkt modelu, zoom] — lewe ramię (opaska kapitana) z boku i z bliska, ćwierć z przodu
const KADRY = process.env.KADRY ? JSON.parse(process.env.KADRY) : [["bok", -1.4, [0.2, 1.34, 0], 3.2], ["blisko", -1.4, [0.2, 1.36, 0.01], 7], ["przod", -0.75, [0.18, 1.34, 0.03], 3], ["prawy", 1.3, [-0.2, 1.36, 0.01], 3.2]];
const KAP0 = process.env.TYLKO ? KAP.filter((k) => process.env.TYLKO.split(",").includes(k.id)) : KAP;
const zdjecia = []; const bledy = []; const pamiec = [];
try {
  for (const k of KAP0) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${k.id}: ${e.message}`));
    await p.addInitScript(({ kap, stroj, kit, init }) => { window.__kap = kap; if (stroj) { window.__stroj = stroj; window.__kit = kit; } Object.assign(window, init); if (init.__profil) try { localStorage.setItem("dz_profil", init.__profil); } catch { /* */ } }, { kap: k.kap, stroj: k.stroj, kit: k.kit, init: { ...(process.env.INIT ? JSON.parse(process.env.INIT) : {}), ...(k.init ?? {}) } }); // G59: przełączniki (np. __wariantOpaski) z INIT albo z wpisu
    const q = new URLSearchParams({ baza: k.kit.baza, dod: k.kit.dodatek, wzor: k.kit.wzor || "jednolity", kol: "okragly" });
    await p.goto(`http://127.0.0.1:${port}/index.html?${q}`);
    await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 240000 });
    await p.evaluate(() => window.__stroj360.ustaw(0, 1)); await p.waitForTimeout(2500);
    { const pm = await p.evaluate(() => window.__opaskaPamiec); if (pm) { console.log(`pamięć opaski ${k.id}:`, JSON.stringify(pm)); pamiec.push({ id: k.id, ...pm }); } } // G59: pomiar pamięci bryły
    for (const [n, kat, pt, zoom] of KADRY) {
      await p.evaluate(({ kat, pt, zoom }) => { const w = window.__stroj360.widok(); const s = w.skala || 1; const t = w.tgt.clone().set(pt[0] * s, pt[1] * s, pt[2] * s).applyAxisAngle(w.tgt.clone().set(0, 1, 0), kat);
        const kk = w.kat + Math.atan2(Math.sin(kat - w.kat), Math.cos(kat - w.kat)); w.auto = false; w.v = 0; w.cel = { kat: kk, zoom, pochyl: 0.04, t }; w.budz(); }, { kat, pt, zoom });
      await p.waitForTimeout(2600);
      const c = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].find((x) => x.getBoundingClientRect().width > 100); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      zdjecia.push({ id: k.id, tytul: k.tytul, kadr: n, uri: "data:image/png;base64," + (await p.screenshot({ clip: c })).toString("base64") });
    }
    await p.close();
  }
  // arkusz: wiersz na opaskę, kolumny = kadry
  const p = await ctx.newPage(); await p.setViewportSize({ width: 1400, height: 800 });
  const wiersze = [...new Set(zdjecia.map((z) => z.id))].map((id) => { const zz = zdjecia.filter((z) => z.id === id);
    return `<h2>${zz[0].tytul}</h2><div class="r">${zz.map((z) => `<figure><img src="${z.uri}"><figcaption>${z.kadr}</figcaption></figure>`).join("")}</div>`; }).join("");
  await p.setContent(`<html><head><meta charset="utf-8"><style>body{background:#11151c;color:#fff;font:14px Arial;margin:16px}h1{font-size:22px}h2{font-size:16px;margin:14px 0 6px}.r{display:flex;gap:10px}figure{margin:0}img{height:420px;border:1px solid #333}figcaption{color:#9cf}</style></head><body>
    <h1>Opaska kapitana G41 — render 3D z gry (bryła opaskaKapitana3D na postaci okna 360°, dzień) · 2.1.27</h1>${wiersze}</body></html>`);
  await p.waitForTimeout(500);
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, await p.screenshot({ fullPage: true, type: "jpeg", quality: 88 }));
  console.log(`render 3D: ${OUT} (${zdjecia.length} kadrów)`); if (process.env.ZRZUTY) fs.writeFileSync(process.env.ZRZUTY, JSON.stringify({ zdjecia, pamiec })); if (bledy.length) console.log("błędy:", bledy.slice(0, 6).join("\n"));
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); } // G59: bez śmieci (paczka z GLB ~ setki MB)
