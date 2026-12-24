#!/usr/bin/env node
// Studio grafiki — pomiar obrazów 3D (stroje, strój na zawodniku, zdjęcie drużyny): czas renderu, konteksty WebGL, pamięć.
//   node scripts/obraz3d/pomiar.mjs <nazwa> [--zrodla <katalog gra-menedzer>] [--wariant po|przed] [--urzadzenie iphone|pixel7] [--cpu 2]
// Buduje harness.tsx (esbuild) ze wskazanych źródeł, otwiera go w Chromium z profilem telefonu (dotyk, UA, DPR), czeka na
// wszystkie obrazy i liczy: czas do obrazu postaci / miniatur / zdjęcia, konteksty WebGL (utworzone, żywe na końcu i po 8 s),
// sterta JS, piksele płócien WebGL (≈ pamięć GPU). Potem przeładowanie (pamięć podręczna IndexedDB) — czas „drugiego wejścia”.
// Wynik: <studio>/obraz3d/<nazwa>/{pomiar.json, wejscie1.png, wejscie2.png}.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const ZR = path.resolve(arg("--zrodla", GRA)), wariant = arg("--wariant", "po");
const OUT = path.join(TMP, "obraz3d", nazwa); fs.mkdirSync(OUT, { recursive: true });
const URZ = { iphone: { w: 390, h: 844, dpr: 3, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
  pixel7: { w: 412, h: 915, dpr: 2.625, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" } }[arg("--urzadzenie", "iphone")];

// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const H = path.join(ZR, "scripts/obraz3d");
if (ZR !== GRA) { fs.mkdirSync(H, { recursive: true }); for (const f of ["harness.tsx", "stub_przed.tsx", "stub_po.tsx"]) fs.copyFileSync(path.join(TU, f), path.join(H, f)); fs.mkdirSync(path.join(ZR, "scripts/zdjecie-druzyny/podglad"), { recursive: true }); fs.copyFileSync(path.join(GRA, "scripts/zdjecie-druzyny/podglad/stan.json"), path.join(ZR, "scripts/zdjecie-druzyny/podglad/stan.json")); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^@obraz3d$/ }, () => ({ path: path.join(H, wariant === "przed" ? "stub_przed.tsx" : "stub_po.tsx") }));
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(H, "harness.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#0b1320}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harness.js"></script></body></html>`);

// ——— serwer + przeglądarka ———
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"] });
const ctx = await b.newContext({ viewport: { width: URZ.w, height: URZ.h }, deviceScaleFactor: URZ.dpr, userAgent: URZ.ua, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  const W = window; W.__gl = { utworzone: 0, lista: [] };
  const oryg = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...r) { const g = oryg.call(this, t, ...r); if (g && /webgl/.test(t) && !W.__gl.lista.some((x) => x.g === g)) { W.__gl.utworzone++; W.__gl.lista.push({ g, c: this }); } return g; };
  W.__glStan = () => { const zywe = W.__gl.lista.filter((x) => !x.g.isContextLost()); return { utworzone: W.__gl.utworzone, zywe: zywe.length, pikseleMB: Math.round(zywe.reduce((a, x) => a + x.c.width * x.c.height * 4 * 3, 0) / 1048576 * 10) / 10 }; };
});
let p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
let cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable"); const cpu = +arg("--cpu", "1"); if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
const sterta = async () => { const m = await cdp.send("Performance.getMetrics"); const v = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0; return Math.round(v("JSHeapUsedSize") / 1048576 * 10) / 10; };
async function wejscie(nr) {
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${port}/index.html?u=${nr}&${arg("--query", "")}`);
  // gotowe: zdjęcie drużyny + każda miniatura jako <img> + obraz postaci (img w przycisku) — albo limit
  const stan = () => p.evaluate(() => ({ foto: !!document.querySelector("[data-foto] , img[data-foto]"), mini: [...document.querySelectorAll("[data-mini]")].filter((d) => d.querySelector("img")).length,
    postac: !![...document.querySelectorAll('[role="img"],[role="imagebutton"],[aria-label]')].find((e) => /na zawodniku|360/.test(e.getAttribute("aria-label") || "") && e.querySelector("img")), canvas: document.querySelectorAll("canvas").length }));
  const czasy = {}; let s0;
  const limit = +arg("--limit-s", "300") * 1000;
  for (let i = 0; Date.now() - t0 < limit; i++) {
    s0 = await stan().catch(() => ({}));
    const t = Date.now() - t0;
    if (s0.foto && czasy.foto == null) czasy.foto = t; if (s0.mini >= 8 && czasy.miniatury == null) czasy.miniatury = t; if (s0.postac && czasy.postac == null) czasy.postac = t;
    if (czasy.foto != null && czasy.miniatury != null && (czasy.postac != null || (wariant === "przed" && i > 20))) break;
    await p.waitForTimeout(500);
  }
  const glKoniec = await p.evaluate(() => window.__glStan());
  const stertaKoniec = await sterta();
  await p.screenshot({ path: path.join(OUT, `wejscie${nr}.png`), fullPage: true });
  // same obrazy (zdjęcie drużyny, strój na zawodniku) — do oceny wzrokowej w pełnej rozdzielczości
  const obrazy = await p.evaluate(async () => {
    const wez = async (im) => { if (!im) return null; const r = await fetch(im.src); const b = await r.blob(); return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); };
    const foto = document.querySelector("img[data-foto]"), post = [...document.querySelectorAll('[aria-label*="360"] img')][0];
    return { foto: await wez(foto).catch(() => null), postac: await wez(post).catch(() => null) };
  }).catch(() => ({}));
  for (const [n, d] of Object.entries(obrazy)) if (d) fs.writeFileSync(path.join(OUT, `obraz_${n}_${nr}.${/^data:image\/(\w+)/.exec(d)?.[1] ?? "png"}`), Buffer.from(d.split(",")[1], "base64"));
  await p.waitForTimeout(8000);
  const glPo8s = await p.evaluate(() => window.__glStan());
  const diag = await p.evaluate(() => window.__dzObraz3d?.stan?.() ?? null);
  return { czasy, stan: s0, glKoniec, glPo8s, stertaMB: stertaKoniec, stertaPo8sMB: await sterta(), diag };
}
let awarie = 0;
const bezpiecznie = async (nr) => {
  try { return await wejscie(nr); }
  catch (e) { awarie++; try { await p.close(); } catch { /* */ } p = await ctx.newPage(); p.on("pageerror", (x) => bledy.push(x.message)); cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable"); return { awaria: String(e).split("\n")[0] }; }
};
const w1 = await bezpiecznie(1), w2 = await bezpiecznie(2);
// okno 360° (tylko PO): dotknięcie obrazu → pełne 3D, przeciągnięcie palcem (zdarzenia dotyku CDP), szczypanie, zamknięcie →
// kontekst zwolniony po ~15 s
let o360 = null;
if (wariant === "po" && !process.argv.includes("--bez-360")) {
  try {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.locator('[aria-label*="obrócić o 360"]').first().tap({ timeout: 10000 });
    const t0 = Date.now();
    await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 120000 });
    const gotowyMs = Date.now() - t0;
    await p.waitForTimeout(1500);
    const box = await p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].find((x) => x.isConnected && x.getBoundingClientRect().width > 100); const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; });
    const kat0 = await p.evaluate(() => window.__stroj360.staty.kat);
    const dotyk = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await dotyk("touchStart", [[box.x - 80, box.y]]);
    for (let i = 1; i <= 16; i++) { await dotyk("touchMove", [[box.x - 80 + i * 10, box.y + (i % 3)]]); await p.waitForTimeout(16); }
    await dotyk("touchEnd", []);
    await p.waitForTimeout(600);
    const kat1 = await p.evaluate(() => window.__stroj360.staty.kat);
    await p.screenshot({ path: path.join(OUT, "okno360_obrot.png") });
    // szczypanie (dwa palce rozsuwane) — zbliżenie
    const z0 = await p.evaluate(() => window.__stroj360.staty.zoom);
    await dotyk("touchStart", [[box.x - 30, box.y], [box.x + 30, box.y]]);
    for (let i = 1; i <= 10; i++) { await dotyk("touchMove", [[box.x - 30 - i * 8, box.y], [box.x + 30 + i * 8, box.y]]); await p.waitForTimeout(16); }
    await dotyk("touchEnd", []);
    await p.waitForTimeout(800);
    const z1 = await p.evaluate(() => window.__stroj360.staty.zoom);
    await p.screenshot({ path: path.join(OUT, "okno360_zblizenie.png") });
    const staty = await p.evaluate(() => ({ ...window.__stroj360.staty }));
    const glOtwarte = await p.evaluate(() => window.__glStan());
    await p.getByText("✕ Zamknij").first().tap();
    await p.waitForTimeout(18000);
    o360 = { gotowyMs, obrotRad: Math.round((kat1 - kat0) * 100) / 100, zoomPrzed: z0, zoomPo: z1, fps: staty.fps, msKlatki: staty.msKlatki, wywolania: staty.wywolania, trojkaty: staty.trojkaty, glOtwarte, glPoZamknieciu18s: await p.evaluate(() => window.__glStan()) };
  } catch (e) { o360 = { blad: String(e).slice(0, 300) }; }
}
const wynik = { nazwa, wariant, urzadzenie: arg("--urzadzenie", "iphone"), cpu, zrodla: ZR, wejscie1: w1, wejscie2: w2, okno360: o360, awarieStrony: awarie, bledy: [...new Set(bledy)].slice(0, 10) };
fs.writeFileSync(path.join(OUT, "pomiar.json"), JSON.stringify(wynik, null, 1));
console.log(JSON.stringify(wynik, null, 1));
await b.close(); srv.kill();
