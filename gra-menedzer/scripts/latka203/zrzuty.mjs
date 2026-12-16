#!/usr/bin/env node
// Zrzuty łatki 2.0.3 (mecz z oczu zawodnika + „Śledź zawodnika” menedżera) — iPhone i Android.
//   node scripts/latka203/zrzuty.mjs KATALOG_WYJSCIA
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
const bud = await esbuild.build({ entryPoints: [path.join(GRA, "scripts/latka203/podglad.tsx")], bundle: true, write: false, format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".wav": "file", ".js": "jsx" }, outdir: "/tmp/latka203-nieuzywany", assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
const pliki = new Map(bud.outputFiles.map((f) => [path.basename(f.path), f.contents]));
const js = [...pliki.entries()].find(([n]) => n === "podglad.js")[1];
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const URZ = { iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }, android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 } };
const bledy = [];
try {
  for (const [urz, o] of Object.entries(URZ)) {
    const ctx = await b.newContext({ ...o, isMobile: true, hasTouch: true });
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== "gra.test") return r.abort();
      if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body,#root{margin:0;height:100%;background:#070c14}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>` });
      if (u.pathname === "/app.js") return r.fulfill({ contentType: "text/javascript", body: Buffer.from(js) });
      const f = pliki.get(path.basename(u.pathname)); if (f) return r.fulfill({ body: Buffer.from(f) });
      const pub = path.join(GRA, "public3d", path.basename(u.pathname)); if (u.pathname.startsWith("/3d/") && fs.existsSync(pub)) return r.fulfill({ path: pub });
      if (!globalThis.__b404) globalThis.__b404 = new Set(); if (!globalThis.__b404.has(u.pathname)) { globalThis.__b404.add(u.pathname); console.log("404", u.pathname.slice(0, 120)); }
      return r.fulfill({ status: 404, body: "" });
    });
    const zrzut = async (p, nazwa, czekaj = 600) => { await p.waitForTimeout(czekaj); const f = path.join(OUT, `${urz}-${nazwa}.png`); await p.screenshot({ path: f }); console.log("  ", f); };
    const nowa = async (hash) => { const p = await ctx.newPage(); p.on("pageerror", (e) => { bledy.push(`${urz}${hash}: ${e.message}`); console.log("pageerror", e.message.slice(0, 300)); }); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) console.log("console", m.text().slice(0, 300)); }); await p.goto(`http://gra.test/${hash}`); await p.waitForFunction(() => window.__gotowe === true, null, { timeout: 180000 }); return p; };
    // ——— kariera zawodnika ——— (TYLKO=men / TYLKO=kz — tylko jedna część)
    if (process.env.TYLKO !== "men") {
    const p = await nowa("#kz");
    await p.getByTestId("zagraj-mecz").scrollIntoViewIfNeeded();
    await zrzut(p, "01-dzien-meczu-zagraj");
    await p.getByTestId("zagraj-mecz").click();
    await zrzut(p, "02-start-meczu", 2500);
    await p.getByText(/Rozpocznij|▶/).first().click().catch(() => {});
    await p.getByText("4×", { exact: true }).first().click().catch(() => {});
    await p.locator('[data-testid^="decyzja-"]').first().waitFor({ timeout: 240000 });
    await zrzut(p, "03-decyzja-kamera-za-plecami", 1500);
    await p.getByText(/Nad zawodnikiem/).first().click().catch(() => {});
    await zrzut(p, "04-decyzja-kamera-z-gory", 1500);
    await p.locator('[data-testid^="decyzja-"]').first().click();
    await p.waitForTimeout(800);
    await p.getByText("Oczy", { exact: false }).first().scrollIntoViewIfNeeded().catch(() => {});
    await zrzut(p, "05-po-decyzji-hud-glos", 1200);
    await p.getByText(/Dograj do końca/).first().click();
    await p.getByText(/Zakończ i zapisz wynik/).first().waitFor({ timeout: 240000 });
    await p.getByText(/Zakończ i zapisz wynik/).first().scrollIntoViewIfNeeded();
    await zrzut(p, "06-koniec-meczu");
    await p.getByText(/Zakończ i zapisz wynik/).first().click();
    await zrzut(p, "07-raport-wywiad", 1500);
    await p.mouse.wheel(0, 900); await zrzut(p, "08-raport-media-fizjo", 800);
    await p.close();
    }
    // ——— menedżer: „Śledź zawodnika” ———
    if (process.env.TYLKO === "kz") { await ctx.close(); continue; }
    const q = await nowa("#men");
    await q.getByText(/Zasymuluj przedmecz/).first().click({ timeout: 60000 });
    await q.getByText("Rozpocznij mecz").first().click({ timeout: 60000 });
    await q.getByText("👁 Śledź zawodnika").first().click();
    await q.waitForTimeout(400);
    await q.getByText("👁 Śledź zawodnika").first().scrollIntoViewIfNeeded();
    await zrzut(q, "09-menedzer-lista-sledz");
    await q.locator('[tabindex="0"]').filter({ hasText: /^\d{1,2} \p{Lu}\p{Ll}+$/u }).nth(8).click();
    await q.getByText(/Śledzisz:/).first().waitFor({ timeout: 30000 });
    await q.getByText("4×", { exact: true }).first().click().catch(() => {});
    await q.waitForTimeout(15000);
    await q.getByText(/Śledzisz:/).first().scrollIntoViewIfNeeded();
    await zrzut(q, "10b-menedzer-sledzisz-przyciski", 300);
    await q.evaluate(() => window.scrollTo(0, 0));
    await zrzut(q, "10-menedzer-sledzony-podswietlony", 500);
    await q.close(); await ctx.close();
  }
} finally { await b.close(); }
if (bledy.length) console.log("błędy strony:", bledy.slice(0, 8));
