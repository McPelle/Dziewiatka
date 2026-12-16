#!/usr/bin/env node
// Zrzuty „Kalendarz 1:1”: kalendarz menedżera i kariery zawodnika (te same komponenty) — telefon.
//   node scripts/kalendarz-zawodnika/zrzuty.mjs KATALOG_WYJSCIA
// esbuild w pamięci + react-native-web (jak scripts/herb-wlasny/zrzuty.mjs) — bez expo export, nic na dysku poza PNG.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const bud = await esbuild.build({ entryPoints: [path.join(GRA, "scripts/kalendarz-zawodnika/podglad.tsx")], bundle: true, write: false, format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".wav": "file", ".js": "jsx" }, outdir: "/tmp/kalendarz-kz-nieuzywany", assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
const pliki = new Map(bud.outputFiles.map((f) => [path.basename(f.path), f.contents]));
const js = [...pliki.entries()].find(([n]) => n === "podglad.js")[1];
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const URZ = { telefon: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } };
const bledy = [];
try {
  const ctx = await b.newContext({ ...URZ.telefon, isMobile: true, hasTouch: true });
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "gra.test") return r.abort();
    if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body,#root{margin:0;height:100%;background:#070c14}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>` });
    if (u.pathname === "/app.js") return r.fulfill({ contentType: "text/javascript", body: Buffer.from(js) });
    const f = pliki.get(path.basename(u.pathname)); if (f) return r.fulfill({ body: Buffer.from(f) });
    return r.fulfill({ status: 404, body: "" });
  });
  const nowa = async (hash) => { const p = await ctx.newPage(); p.on("pageerror", (e) => { bledy.push(`${hash}: ${e.message}`); console.log("pageerror", e.message.slice(0, 300)); }); await p.goto(`http://gra.test/${hash}`); await p.waitForFunction(() => window.__gotowe === true, null, { timeout: 180000 }); await p.waitForTimeout(1500); return p; };
  const zrzut = async (p, nazwa) => { await p.waitForTimeout(700); const f = path.join(OUT, nazwa); await p.screenshot({ path: f }); console.log("  ", f); };
  const m = await nowa("#men");
  await zrzut(m, "kal_menedzer.png");
  await m.getByText(/Miesiąc/).first().click(); await zrzut(m, "kal_menedzer_miesiac.png");
  await m.close();
  const z = await nowa("#kz");
  await z.getByText("Kalendarz", { exact: true }).first().click();
  await zrzut(z, "kal_zawodnik.png");
  await z.getByText(/Miesiąc/).first().click(); await zrzut(z, "kal_zawodnik_miesiac.png");
  await z.close(); await ctx.close();
} finally { await b.close(); }
if (bledy.length) { console.log("BŁĘDY:", bledy.join(" | ")); process.exit(1); }
