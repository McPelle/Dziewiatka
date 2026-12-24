#!/usr/bin/env node
// Studio grafiki / studio meczu — pomiar „3D wszędzie” (#33): obrazy 3D przedmiotów (herby-odznaki, trofea, medale) na 3 profilach
// urządzeń (scripts/studio-meczu/urzadzenia.mjs: iPhone CPU ×4, Android Pixel 7 CPU ×6, komputer), PRZED (dz_3d=0 → 2D) i PO.
//   node scripts/3d-wszedzie/pomiar.mjs [--profile iphone,android,desktop] [--wyj <katalog>] [--bez-przed]
// Mierzy: czas do wszystkich obrazów 3D (1. wejście i 2. wejście z IndexedDB), konteksty WebGL (utworzone, żywe po 8 s),
// stertę JS po wczytaniu i po 3 wyjściach/wejściach (z GC), płynność przewijania (mediana/p95 klatki, kl./s), czasy renderów.
// Zrzuty: <wyj>/<profil>_<wariant>.png (pełna strona). Wynik: <wyj>/pomiar.json.
import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
import { PROFILE, playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg("--wyj", (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/3d_wszedzie/pomiar")); fs.mkdirSync(OUT, { recursive: true });
const profile = arg("--profile", "iphone,android,desktop").split(",");
const warianty = process.argv.includes("--bez-przed") ? ["po"] : ["przed", "po"];

// ——— build (esbuild, jak scripts/obraz3d/pomiar.mjs) ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const BUD = path.join(OUT, "build"); fs.mkdirSync(path.join(BUD, "herby"), { recursive: true });
const HERBY = ["320", "305", "307", "312", "5889"]; for (const h of HERBY) fs.copyFileSync(path.join(GRA, "assets/herby", h + ".png"), path.join(BUD, "herby", h + ".png"));
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onResolve({ filter: /data\/herbyObce$/ }, () => ({ path: "obce", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ loader: "js", contents: a.path === "herby" ? `export const HERBY = {${HERBY.map((h) => `"${h}": { uri: "herby/${h}.png" }`).join(",")}};` : a.path === "obce" ? "export const HERBY_OBCE = {}; export const HERB_OBCE_NAZWY = {}; export const HERB_OBCE_NAZWY_KRAJ = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#0b1320}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harness.js"></script></body></html>`);

const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const { chromium } = playwright();
const OCZEKIWANE = 3 + 7 + 2 + 3; // herby 3D + trofea (7 modeli) + 2 medale w gablocie + 3 medale w nagrodach
const wyniki = {};
const b = await chromium.launch({ args: [...ARGUMENTY_GL, "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
try {
  for (const pn of profile) for (const war of warianty) {
    const P = PROFILE[pn];
    const ctx = await b.newContext(P.kontekst);
    await ctx.addInitScript((w) => {
      try { localStorage.setItem("dz_3d", w === "przed" ? "0" : "1"); localStorage.removeItem("dz_lekka"); } catch { /* */ }
      const W = window; W.__gl = { utworzone: 0, lista: [] };
      const oryg = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...r) { const g = oryg.call(this, t, ...r); if (g && /webgl/.test(t) && !W.__gl.lista.some((x) => x.g === g)) { W.__gl.utworzone++; W.__gl.lista.push({ g, c: this }); } return g; };
      W.__glStan = () => { const z = W.__gl.lista.filter((x) => !x.g.isContextLost()); return { utworzone: W.__gl.utworzone, zywe: z.length }; };
    }, war);
    const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
    const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");
    if (P.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
    const sterta = async () => { try { await cdp.send("HeapProfiler.collectGarbage"); } catch { /* */ } const m = await cdp.send("Performance.getMetrics"); return Math.round((m.metrics.find((x) => x.name === "JSHeapUsedSize")?.value ?? 0) / 1048576 * 10) / 10; };
    const obrazy = () => p.evaluate(() => [...document.querySelectorAll("img")].filter((i) => i.src.startsWith("blob:") && i.complete).length);
    const czekaj = async (limitMs) => { const t0 = Date.now(); let n = 0; while (Date.now() - t0 < limitMs) { n = await obrazy(); if (war === "przed" || n >= OCZEKIWANE) break; await p.waitForTimeout(250); } return { ms: Date.now() - t0, obrazy: n }; };
    const wynik = { profil: P.nazwa, cpu: P.cpu, wariant: war };
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await p.waitForSelector("text=Gablota");
    wynik.wejscie1 = await czekaj(war === "przed" ? 0 : 180000);
    if (war === "przed") await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(OUT, `${pn}_${war}.png`), fullPage: true });
    // płynność przewijania (przewijany ScrollView, 3 s w dół i w górę)
    wynik.przewijanie = await p.evaluate(async () => {
      const sc = [...document.querySelectorAll("div")].find((d) => d.scrollHeight > d.clientHeight + 50 && getComputedStyle(d).overflowY !== "visible") || document.scrollingElement;
      const t = []; let o = performance.now(); const t0 = o; let kier = 1;
      await new Promise((ok) => { const f = (n) => { t.push(n - o); o = n; sc.scrollTop += 14 * kier; if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) kier = -1; if (n - t0 < 3000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
      t.shift(); const s = [...t].sort((a, b) => a - b); const q = (x) => +s[Math.min(s.length - 1, Math.floor(s.length * x))].toFixed(1);
      return { klatki: t.length, medianaMs: q(0.5), p95Ms: q(0.95), fps: +(1000 / (t.reduce((a, b) => a + b, 0) / t.length)).toFixed(1) };
    });
    wynik.stertaMB = await sterta();
    await p.waitForTimeout(8000);
    wynik.glPo8s = await p.evaluate(() => window.__glStan());
    // 3 wyjścia i wejścia (odmontowanie/zamontowanie ekranu)
    for (let i = 0; i < 3; i++) { await p.evaluate(() => window.przelacz()); await p.waitForTimeout(500); await p.evaluate(() => window.przelacz()); await p.waitForTimeout(1500); }
    wynik.stertaPo3MB = await sterta();
    wynik.glPo3 = await p.evaluate(() => window.__glStan());
    wynik.diag = await p.evaluate(() => window.__dzObraz3d?.stan?.() ?? null);
    // drugie wejście (przeładowanie — obrazy z IndexedDB, bez WebGL)
    await p.reload(); await p.waitForSelector("text=Gablota");
    wynik.wejscie2 = await czekaj(war === "przed" ? 0 : 60000);
    wynik.glWejscie2 = await p.evaluate(() => window.__glStan());
    wynik.bledy = [...new Set(bledy)].slice(0, 5);
    wyniki[`${pn}_${war}`] = wynik; console.log(pn, war, JSON.stringify(wynik));
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
fs.writeFileSync(path.join(OUT, "pomiar.json"), JSON.stringify(wyniki, null, 1));
