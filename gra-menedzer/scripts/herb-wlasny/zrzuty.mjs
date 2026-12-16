#!/usr/bin/env node
// Zrzuty „własnego herbu”: krok Herb w kreatorze klubu, postęp, podgląd przed/po, poprawki, herb na stroju i w tabeli.
//   node scripts/herb-wlasny/zrzuty.mjs PLIK_OBRAZU KATALOG_WYJSCIA
// esbuild + react-native-web (jak scripts/kolnierze/zrzuty.mjs), strona podawana przez page.route — bez sieci i bez expo export.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PLIK = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const bud = await esbuild.build({ entryPoints: [path.join(GRA, "scripts/herb-wlasny/podglad.tsx")], bundle: true, write: false, format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".js": "jsx" }, outdir: "/tmp/herb-podglad-nieuzywany", assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
const pliki = new Map(bud.outputFiles.map((f) => [path.basename(f.path), f.contents]));
const js = [...pliki.entries()].find(([n]) => n.endsWith(".js"))[1];
const b = await chromium.launch();
const zrzut = async (p, nazwa) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, nazwa) }); console.log("  ", path.join(OUT, nazwa)); };
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
  await ctx.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "herb.test") return r.abort();
    if (u.pathname === "/") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>html,body,#root{margin:0;height:100%;background:#070c14}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>` });
    if (u.pathname === "/app.js") return r.fulfill({ contentType: "text/javascript", body: Buffer.from(js) });
    const f = pliki.get(path.basename(u.pathname)); if (f) return r.fulfill({ body: Buffer.from(f) });
    return r.fulfill({ status: 404, body: "" });
  });
  await p.goto("http://herb.test/#kreator");
  // Start → archetyp, Liga → Dalej, Klub → nazwa i miasto → Dalej, Herb
  await p.getByText("Wybierz", { exact: true }).first().click();
  await p.getByText("Dalej ›").click();
  await p.getByLabel("Nazwa klubu").fill("KS Orły Zalesie");
  await p.getByLabel("Miasto").fill("Zalesie");
  await p.getByText("Dalej ›").click();
  await p.getByText("…albo wgraj własny herb").scrollIntoViewIfNeeded();
  await zrzut(p, "1_kreator_krok_herb.png");
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 }); // wolniej — żeby złapać postęp
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.getByText("📁 Wgraj własny herb").click()]);
  await fc.setFiles(PLIK);
  await p.getByText(/^(Rozpoznaję tło|Wycinam tło|Wygładzam krawędzie|Wyostrzam)…$/).first().waitFor({ timeout: 20000 });
  await p.screenshot({ path: path.join(OUT, "2_postep.png") }); console.log("  ", path.join(OUT, "2_postep.png"));
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await p.getByText(/^Gotowe · /).waitFor({ timeout: 60000 });
  await zrzut(p, "3_przed_po.png");
  await p.getByText(/Poprawki ręczne/).click();
  await p.getByText("🧽 Usuń obszar").click();
  const plotno = p.getByLabel("Maluj, aby usunąć obszar");
  await plotno.scrollIntoViewIfNeeded();
  const bb = await plotno.boundingBox();
  if (bb) { // pociągnięcie pędzlem w rogu (tło) — przelicza tylko krawędź i kadr
    await p.mouse.move(bb.x + bb.width * 0.08, bb.y + bb.height * 0.1); await p.mouse.down();
    for (let i = 1; i <= 8; i++) await p.mouse.move(bb.x + bb.width * (0.08 + i * 0.03), bb.y + bb.height * 0.1);
    await p.mouse.up(); await p.waitForTimeout(1500);
  }
  await p.evaluate(() => window.scrollBy(0, 0));
  await zrzut(p, "4_poprawki_pedzel.png");
  await p.getByText("✅ Użyj tego herbu").click();
  await p.waitForTimeout(400);
  await p.getByText("…albo wgraj własny herb").scrollIntoViewIfNeeded();
  await zrzut(p, "5_kreator_z_herbem.png");
  const herb = await p.evaluate(() => {
    const el = document.querySelector('[aria-label="Twój herb"]');
    const img = el?.querySelector("img")?.getAttribute("src");
    if (img) return img;
    const bg = el ? [...el.querySelectorAll("div")].map((d) => getComputedStyle(d).backgroundImage).find((b) => b.startsWith("url(")) : null;
    return bg ? bg.slice(5, -2) : null;
  });
  if (!herb || !herb.startsWith("data:image/")) throw new Error("nie znaleziono wgranego herbu w kreatorze");
  // krok Wygląd (podsumowanie z herbem) — przez Dalej
  await p.getByText("Dalej ›").click();
  await p.getByText("Podsumowanie").scrollIntoViewIfNeeded();
  await zrzut(p, "6_podsumowanie.png");
  // herb na stroju i w tabeli
  const p2 = await ctx.newPage();
  await p2.addInitScript((h) => { window.__herb = h; }, herb);
  await p2.goto("http://herb.test/#stroj");
  await p2.waitForFunction(() => window.__gotowe === true, null, { timeout: 60000 });
  await zrzut(p2, "7_herb_na_stroju_i_w_tabeli.png");
  if (herb) fs.writeFileSync(path.join(OUT, "herb_wynik." + (herb.startsWith("data:image/webp") ? "webp" : "png")), Buffer.from(herb.split(",")[1], "base64"));
  if (bledy.length) console.log("błędy strony:", bledy.slice(0, 5));
} finally { await b.close(); }
