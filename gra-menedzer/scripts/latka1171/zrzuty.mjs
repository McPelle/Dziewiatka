#!/usr/bin/env node
// Łatka 1.17.1 — zrzuty skanera twarzy w kreatorze (iPhone 390×844, DPR 2): przycisk w edytorze wyglądu (przed), okno skanera,
// wynik (zdjęcie obok obracanej głowy, dopasowanie), edytor po zastosowaniu (po), kreator menedżera, zdjęcie bez twarzy.
//   node scripts/latka1171/zrzuty.mjs <zdjęcie_testowe.png> [katalog_wyjścia]
// Zdjęcie testowe = render NASZEJ głowy (scripts/latka1171/tester.ts --zrzuty zapisuje l1171_twarz_testowa.png), nie zdjęcie osoby.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const FOTO = path.resolve(process.argv[2] ?? path.join(SCR, "l1171_twarz_testowa.png")); const OUT = path.resolve(process.argv[3] ?? SCR);
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const bud = await esbuild.build({ entryPoints: [path.join(GRA, "scripts/latka1171/podglad/podglad.tsx")], bundle: true, write: false, format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".js": "jsx" }, outdir: "/tmp/l1171-podglad-nieuzywany", assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
const pliki = new Map(bud.outputFiles.map((f) => [path.basename(f.path), f.contents]));
const js = [...pliki.entries()].find(([n]) => n.endsWith(".js"))[1];
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const zrzut = async (p, nazwa) => { await p.waitForTimeout(400); const f = path.join(OUT, nazwa); await p.screenshot({ path: f }); console.log("  ", f); };
const bledy = [];
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pl-PL" });
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "skaner.test") return r.abort();
    if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body,#root{margin:0;height:100%;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>` });
    if (u.pathname === "/app.js") return r.fulfill({ contentType: "text/javascript", body: Buffer.from(js) });
    if (u.pathname.startsWith("/skaner/")) { const f = path.join(GRA, "skaner-modele", path.basename(u.pathname)); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
    const f = pliki.get(path.basename(u.pathname)); if (f) return r.fulfill({ body: Buffer.from(f) });
    return r.fulfill({ status: 404, body: "" });
  });
  const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(e.message));
  // 1) kreator zawodnika: edytor wyglądu z przyciskiem skanera (PRZED)
  await p.goto("http://skaner.test/#zawodnik"); await p.waitForFunction(() => window.__gotowe === true, null, { timeout: 60000 }); await p.waitForTimeout(5000);
  await p.getByText("Skaner twarzy — wygląd z selfie").scrollIntoViewIfNeeded(); await p.getByText("Twarz z bliska").click(); await p.waitForTimeout(3000);
  await p.evaluate(() => window.scrollTo(0, 0));
  await zrzut(p, "l1171_przed_kreator.png");
  const przed = await p.evaluate(() => JSON.stringify(window.__v));
  // 2) okno skanera
  await p.getByText("Skaner twarzy — wygląd z selfie").click(); await p.getByText("1. Zdjęcie z przodu").waitFor({ timeout: 30000 });
  await zrzut(p, "l1171_okno_skanera.png");
  // 3) zdjęcie → wynik
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.getByText("🖼️ Wybierz zdjęcie").click()]);
  // łatka 2.1.9: input wyboru pliku podpięty do dokumentu (iOS Safari gubi change na odłączonym), po wyborze sprzątnięty
  const podpiety = await (await fc.element()).evaluate((e) => e.isConnected && e.type === "file");
  if (!podpiety) bledy.push("input wyboru pliku nie jest podpięty do dokumentu");
  await fc.setFiles(FOTO);
  await p.getByText(/Dopasowanie kształtu/).waitFor({ timeout: 180000 }); await p.waitForTimeout(6000);
  if (await p.evaluate(() => document.querySelectorAll("input[data-wybor-pliku]").length)) bledy.push("input wyboru pliku nie został usunięty po wyborze");
  await zrzut(p, "l1171_wynik_skanu.png");
  await p.getByText("Dopasowanie kształtu").scrollIntoViewIfNeeded(); await zrzut(p, "l1171_wynik_skanu_dol.png");
  // 4) zastosuj → edytor (PO)
  await p.getByText("✔ Zastosuj i popraw suwakami").click(); await p.waitForTimeout(4000);
  await p.evaluate(() => window.scrollTo(0, 0)); await zrzut(p, "l1171_po_kreator.png");
  const po = await p.evaluate(() => JSON.stringify(window.__v));
  // 5) brak twarzy: obraz bez twarzy (gładki gradient) → komunikat
  await p.getByText("Skaner twarzy — wygląd z selfie").click(); await p.getByText("1. Zdjęcie z przodu").waitFor({ timeout: 30000 });
  const pusty = path.join(OUT, "l1171_tmp_pusty.png");
  fs.writeFileSync(pusty, Buffer.from((await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 400; c.height = 500; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 400, 500); gr.addColorStop(0, "#5b7"); gr.addColorStop(1, "#246"); g.fillStyle = gr; g.fillRect(0, 0, 400, 500); return c.toDataURL("image/png"); })).split(",")[1], "base64"));
  const [fc2] = await Promise.all([p.waitForEvent("filechooser"), p.getByText("🖼️ Wybierz zdjęcie").click()]);
  await fc2.setFiles(pusty); await p.getByText(/Nie znalazłem twarzy/).waitFor({ timeout: 60000 });
  await zrzut(p, "l1171_brak_twarzy.png"); fs.rmSync(pusty);
  // 6) kreator menedżera — ten sam edytor, ten sam przycisk
  const p2 = await ctx.newPage(); p2.on("pageerror", (e) => bledy.push(e.message));
  await p2.goto("http://skaner.test/#menedzer"); await p2.waitForFunction(() => window.__gotowe === true, null, { timeout: 60000 }); await p2.waitForTimeout(5000);
  await zrzut(p2, "l1171_kreator_menedzera.png");
  const zm = Object.entries(JSON.parse(po)).filter(([k, x]) => JSON.parse(przed)[k] !== x).length;
  console.log(JSON.stringify({ zmienionePola: zm, bledy }));
  if (bledy.length || zm < 10) process.exitCode = 1;
} finally { await b.close(); }
