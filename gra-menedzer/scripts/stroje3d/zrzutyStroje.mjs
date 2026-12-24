#!/usr/bin/env node
// Studio strojów 3D — ekran „Stroje” (Więcej → Stroje) na stanie gry: obraz z 3D dla KAŻDEGO kompletu (pole + bramkarskie)
// przełączanego chipami jak gracz (Domowy → Wyjazdowy → Trzeci → Bramkarski 1–3), kilka klubów różnych szczebli.
// Sprawdza, czy obraz ma postać (piksele nieprzezroczyste), zbiera pageerror i console.error, diagnostykę obrazów 3D.
//   npx tsx scripts/stroje3d/stanKlubow.ts                      # stan.json (Świętokrzyskie — Kielce I: KSZO, Ekstraklasa … klasa B)
//   node scripts/stroje3d/zrzutyStroje.mjs <nazwa> [--przegladarka chromium|webkit] [--kluby p1,p4,p8] [--zrodla <gra-menedzer>]
// Wynik: <scratch>/stroj141/<nazwa>/<klub>_<komplet>.png + wynik.json.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright")); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = process.env.ZRZUTY_DIR || path.join(GRA, "scripts/regresja/robocze"); // katalog roboczy (poza repo — .gitignore)
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const ZR = path.resolve(arg("--zrodla", GRA));
const OUT = path.join(SCR, "stroj141", nazwa); fs.mkdirSync(OUT, { recursive: true });
const STAN = arg("--stan", path.join(SCR, "stroj141", "stan.json"));
const przeg = arg("--przegladarka", "chromium");
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const H = path.join(ZR, "scripts/stroje3d");
if (ZR !== GRA) { fs.mkdirSync(H, { recursive: true }); fs.copyFileSync(path.join(TU, "harnessStroje.tsx"), path.join(H, "harnessStroje.tsx")); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(H, "harnessStroje.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx", ".mp3": "empty", ".wav": "empty", ".m4a": "empty", ".ogg": "empty" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.copyFileSync(STAN, path.join(BUD, "stan.json"));
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harnessStroje.js"></script></body></html>`);
const stan = JSON.parse(fs.readFileSync(STAN, "utf8"));
const kluby = (arg("--kluby", "p1,p4,p8")).split(",").map((p) => stan.kluby[p] ? [p, stan.kluby[p]] : [p, p]);
const CHIPY = ["Domowy", "Wyjazdowy", "Trzeci", "Bramkarski 1", "Bramkarski 2", "Bramkarski 3"];

// ——— serwer + przeglądarka (jedna naraz) ———
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = przeg === "webkit" ? await pw.webkit.launch() : await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +arg("--dpr", "2"), userAgent: IPH, isMobile: przeg !== "webkit" ? true : undefined, hasTouch: true });
// --psuj: symulacja iPhone'a, któremu system zabrał kontekst WebGL w trakcie renderu — wywołania rysowania nic nie rysują
// (klatka pusta, jak po utracie kontekstu). Przed poprawką: pusty obraz w pamięci i puste miejsce; po: rysunek 2D stroju.
const psuj = process.argv.includes("--psuj");
if (psuj) await ctx.addInitScript(() => { for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype]) if (P) for (const f of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements"]) if (P[f]) P[f] = function () {}; });
const wynik = { przegladarka: przeg, psuj, kluby: {}, bledy: [] };
// obraz stroju na ekranie: <img> z blob: w bloku „Strój 360°” (pierwszy) — udział pikseli nieprzezroczystych
const ocen = () => (async () => {
  const img = [...document.querySelectorAll("img")].find((x) => x.src.startsWith("blob:") && x.getBoundingClientRect().width > 150);
  if (!img) return { src: null };
  await img.decode().catch(() => undefined);
  const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++;
  return { src: img.src.slice(-12), w: c.width, h: c.height, pelne: Math.round((n / (c.width * c.height)) * 1000) / 10 };
})();
try {
  for (const [poz, id] of kluby) {
    const p = await ctx.newPage(); const bl = [];
    p.on("pageerror", (e) => bl.push(`pageerror: ${e.message}`));
    p.on("console", (m) => { if (m.type() === "error") bl.push(`console.error: ${m.text().slice(0, 300)}`); });
    const r = { id, poz, komplety: {} };
    try {
      await p.goto(`http://127.0.0.1:${port}/index.html?klub=${id}`);
      await p.waitForSelector("text=Strój 360°", { timeout: 120000 });
      r.nazwa = await p.evaluate(() => document.querySelector("#root")?.textContent?.split(" — ")[0]);
      await p.getByText("Strój 360°", { exact: true }).scrollIntoViewIfNeeded();
      for (const c of CHIPY) {
        const loc = p.getByText(c, { exact: true }).first();
        if (!(await loc.count())) { r.komplety[c] = { brak: true }; continue; }
        const przed = await p.evaluate(ocen).catch(() => ({}));
        await loc.click();
        const t0 = Date.now(); let o = { src: null };
        while (Date.now() - t0 < (psuj ? 20000 : 90000)) { await p.waitForTimeout(700); o = await p.evaluate(ocen).catch((e) => ({ blad: String(e) })); if (o.src && (o.src !== przed.src || c === "Domowy") && o.pelne > 0) break; }
        o.ms = Date.now() - t0;
        await p.waitForTimeout(400);
        await p.screenshot({ path: path.join(OUT, `${poz}_${c.replace(/ /g, "")}.png`) });
        r.komplety[c] = o;
      }
      r.diag = await p.evaluate(() => window.__dzObraz3d?.stan?.());
      // okno 360° na komplecie wyjazdowym (żywa scena)
      await p.getByText("Wyjazdowy", { exact: true }).first().click(); await p.waitForTimeout(500);
      await p.locator("[aria-label*=\"dotknij, aby obrócić o 360\"]").first().click().catch(() => undefined);
      const ok360 = await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: psuj ? 25000 : 120000 }).then(() => true, () => false);
      await p.waitForTimeout(1500); await p.screenshot({ path: path.join(OUT, `${poz}_okno360_Wyjazdowy.png`) });
      r.okno360 = ok360;
      r.okno360staty = await p.evaluate(() => window.__stroj360?.staty ? { gotowy: window.__stroj360.staty.gotowy, pokrycie: window.__stroj360.staty.pokrycie } : null);
    } catch (e) { r.blad = String(e).split("\n")[0]; }
    r.bledy = bl; wynik.kluby[poz] = r;
    await p.close();
  }
} finally { await b.close(); srv.kill(); }
fs.writeFileSync(path.join(OUT, "wynik.json"), JSON.stringify(wynik, null, 1));
for (const [poz, r] of Object.entries(wynik.kluby)) {
  console.log(`${poz} ${r.nazwa ?? r.id}${r.blad ? " BŁĄD " + r.blad : ""} okno360=${r.okno360}`);
  for (const [c, o] of Object.entries(r.komplety)) console.log(`   ${o.pelne > 1 ? "✓" : "✗"} ${c}: ${JSON.stringify(o)}`);
  for (const e of r.bledy.slice(0, 8)) console.log("   ! " + e);
}
