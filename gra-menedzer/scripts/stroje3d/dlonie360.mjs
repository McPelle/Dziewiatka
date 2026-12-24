#!/usr/bin/env node
// Studio strojów 3D — DŁONIE w oknie 360° (1.6.4, zgłoszenie z iPhone'a: „Krótki + termo” bez rękawiczek — dłoń prawie znika,
// zostają tylko kawałki palców przy spodenkach). Dla każdej pogody (upał … mróz) × rękaw (krótki, krótki + termo, długi) ×
// zawodnik z pola / bramkarz: zrzuty obu dłoni (przód, prawy bok, lewy bok) i POMIAR: liczba pikseli samej siatki „Dlonie”
// (reszta postaci ukryta, czarne tło) w kadrze z przodu i z obu boków: materiał postaci vs zwykły biały materiał tej samej siatki
// w tej samej klatce (kształt dłoni bez modyfikacji shadera). Bramka: ≥ --prog (domyślnie 90%) powierzchni wzorca w każdym zestawie.
//   node scripts/stroje3d/dlonie360.mjs <nazwa> [--zrodla <gra-menedzer>] [--bez-bramki]   → <scratch>/stroje3d/<nazwa>/dlonie.json
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? SCR : os.tmpdir());
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const ZR = path.resolve(arg("--zrodla", GRA));
const OUT = path.join(TMP, "stroje3d", nazwa); fs.mkdirSync(OUT, { recursive: true });
const URZ = { w: 390, h: 844, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" };
const { PNG } = require("pngjs");
const PROG = +arg("--prog", "90");
const POGODY = ["Upał 29°", "Lato 18°", "Chłód 8°", "Zima 2°", "Mróz −8°"], REKAWY = ["Krótki", "Krótki + termo", "Długi"];
const ZAW = [{ id: "pole", q: "baza=%231d428a&dod=%23ffffff&spod=%23ffffff&getry=%231d428a&wzor=jednolity&kol=okragly&zaw=1" }, // zgłoszenie: niebieska koszulka, białe spodenki
  { id: "masywny", q: "baza=%231d428a&dod=%23ffffff&spod=%23ffffff&getry=%231d428a&wzor=jednolity&kol=okragly&zaw=1&waga=104&wzrost=176&poziom=8" }, // klasa B, BMI ≈ 33
  { id: "iv_liga", q: "baza=%231d428a&dod=%23ffffff&spod=%23ffffff&getry=%231d428a&wzor=jednolity&kol=okragly&poziom=5" }, // zgłoszenie: IV liga, komplet domowy
  { id: "br", q: "br=1&baza=%2300a651&dod=%23111111&spod=%23111111&getry=%2300a651&wzor=jednolity&kol=okragly&zaw=0" },
  { id: "br_masywny", q: "br=1&baza=%2300a651&dod=%23111111&spod=%23111111&getry=%2300a651&wzor=jednolity&kol=okragly&zaw=0&waga=102&wzrost=181&poziom=8" },
].filter((z) => !arg("--zaw") || arg("--zaw").split(",").includes(z.id));
const TYLKO = arg("--tylko") ? arg("--tylko").split(";").map((x) => x.split("/")) : null; // np. --tylko "Lato 18°/Krótki + termo;Mróz −8°/Długi"
const KADRY0 = [["przod", 0, [0, 1.0, 0.05], 1.8], ["prawa", 1.45, [-0.33, 1.0, 0.05], 4.2], ["lewa", -1.45, [0.33, 1.0, 0.05], 4.2]];
const KADRY = KADRY0.filter((k) => !arg("--kadry") || arg("--kadry").split(",").includes(k[0]));
// --zaw-lista 0-30: ten sam wariant dla wielu zawodników (parametr zaw harnessu), jedna strona
const ZLISTA = arg("--zaw-lista") ? (([a, b]) => b == null ? a.split(",").map(Number) : Array.from({ length: +b - +a + 1 }, (_, i) => +a + i))(arg("--zaw-lista").split("-")) : [null];
// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const H = path.join(ZR, "scripts/stroje3d");
if (ZR !== GRA) { fs.mkdirSync(H, { recursive: true }); fs.copyFileSync(path.join(TU, "harness360.tsx"), path.join(H, "harness360.tsx")); fs.mkdirSync(path.join(ZR, "scripts/zdjecie-druzyny/podglad"), { recursive: true }); fs.copyFileSync(path.join(GRA, "scripts/zdjecie-druzyny/podglad/stan.json"), path.join(ZR, "scripts/zdjecie-druzyny/podglad/stan.json")); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(H, "harness360.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harness360.js"></script></body></html>`);

// ——— serwer + przeglądarka (jedna naraz) ———
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: URZ.w, height: URZ.h }, deviceScaleFactor: +arg("--dpr", 2), userAgent: URZ.ua, isMobile: true, hasTouch: true });
const wyniki = {}; const bledy = []; let zle = 0;
const kadr = async (p, kat, pt, zoom) => { await p.evaluate(({ kat, pt, zoom }) => { const w = window.__stroj360.widok(); const s = w.skala || 1; const t = w.tgt.clone().set(pt[0] * s, pt[1] * s, pt[2] * s).applyAxisAngle(w.tgt.clone().set(0, 1, 0), kat);
  const k = w.kat + Math.atan2(Math.sin(kat - w.kat), Math.cos(kat - w.kat)); w.auto = false; w.v = 0; w.cel = { kat: k, zoom, pochyl: 0.04, t }; w.budz(); }, { kat, pt, zoom }); await p.waitForTimeout(2200); };
// piksele samej siatki „Dlonie” (reszta ukryta, tło czarne) w TEJ SAMEJ klatce: materiał postaci (emisja biała) vs zwykły biały
// materiał bez żadnych modyfikacji shadera (wzorzec kształtu dłoni) — pomiar niezależny od pozy i oddechu postaci.
const pole = (p) => p.evaluate(() => {
  const w = window.__stroj360.widok(), r = window.__stroj360.renderer(), sc = w.scena; const zap = [], tlo = sc.background, env = sc.environment, mgla = sc.fog;
  sc.traverse((o) => { if (o.isMesh || o.isSprite || o.isLine || o.isPoints) { zap.push([o, o.visible]); if (o.userData.czesc !== "Dlonie") o.visible = false; } });
  sc.background = null; sc.environment = null; sc.fog = null; let kol = null; sc.traverse((o) => { if (!kol && o.material?.color) kol = o.material.color.clone(); }); const cc = r.getClearColor(kol); const ca = r.getClearAlpha(); r.setClearColor(0x000000, 1);
  const dl = []; sc.traverse((o) => { if (o.isMesh && o.userData.czesc === "Dlonie" && o.visible) dl.push(o); });
  const licz = () => { r.render(sc, w.kamera); const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    let n = 0; for (let i = 0; i < buf.length; i += 4) if (Math.max(buf[i], buf[i + 1], buf[i + 2]) > 6) n++; return n; };
  const ex = dl.map((o) => { const m = o.material; const z = [m, m.emissive?.getHex(), m.emissiveIntensity]; if (m.emissive) { m.emissive.setHex(0xffffff); m.emissiveIntensity = 1; } return z; });
  const nPost = licz();
  const bialy = new (window.__stroj360.THREE?.MeshBasicMaterial ?? dl[0]?.material.constructor)({ color: 0xffffff }); if (bialy.emissive) { bialy.emissive.setHex(0xffffff); }
  const mats = dl.map((o) => o.material); dl.forEach((o) => { o.material = bialy; }); const nWz = licz(); dl.forEach((o, i) => { o.material = mats[i]; }); bialy.dispose();
  // ZASŁONA: dłonie (biała emisja) przy pozostałych siatkach rysujących tylko głębię — z i bez spodenek/lajkr
  const inne = zap.filter(([o, v]) => v && o.isMesh && o.userData.czesc !== "Dlonie").map(([o]) => o);
  const wspolne = new Set(dl.map((o) => o.material));
  const zm = inne.map((o) => { const m = o.material; if (Array.isArray(m)) return [o, m, null];
    if (wspolne.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.colorWrite = false; o.material = c; return [o, m, c]; }
    const cw = m.colorWrite; m.colorWrite = false; return [o, m, cw]; });
  for (const o of inne) o.visible = true;
  const spod = inne.filter((o) => /^(Spodenki|lajkry)$/.test(o.userData.czesc));
  const nZas = licz(); spod.forEach((o) => { o.visible = false; }); const nBez = licz();
  for (const [o, m, c] of zm) { if (c && c.isMaterial) { o.material = m; c.dispose(); } else if (c != null) m.colorWrite = c; o.visible = false; }
  sc.background = tlo; sc.environment = env; sc.fog = mgla; r.setClearColor(cc, ca); for (const [m, e, i] of ex) if (m.emissive) { m.emissive.setHex(e); m.emissiveIntensity = i; }
  for (const [o, v] of zap) o.visible = v;
  return { post: nPost, wzor: nWz, zas: nZas, bezSpod: nBez };
});
const klik = async (p, c) => { const loc = p.getByText(c, { exact: true }).first(); if (!(await loc.count())) return false;
  await p.evaluate(() => { window.__stroj360.staty.gotowy = false; }); await loc.click(); await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 }).catch(() => undefined); return true; };
try {
  for (const z of ZAW) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${z.id}: ${e.message}`));
    for (const zn of ZLISTA) {
    await p.goto(`http://127.0.0.1:${port}/index.html?${z.q}${arg("--q") ? "&" + arg("--q") : ""}${zn != null ? "&zaw=" + zn : ""}`); /* --q: dodatkowe parametry harnessu (np. zaw=3) */ await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 });
    for (const pog of TYLKO ?? POGODY.flatMap((a) => REKAWY.map((b) => [a, b]))) {
      const [pg, rk] = pog; if (!(await klik(p, pg)) || !(await klik(p, rk))) { bledy.push(`${z.id}: brak chipu ${pg}/${rk}`); continue; }
      const id = `${z.id}${zn != null ? "_z" + zn : ""}_${pg.replace(/[^A-Za-zŁłóę0-9]+/g, "")}_${rk.replace(/[^A-Za-z0-9]+/g, "")}`;
      const ub = await p.evaluate(() => window.__stroj360.staty.ubior); const m = {};
      for (const [n, kat, pt, zoom] of KADRY) { await kadr(p, kat, pt, zoom); await p.screenshot({ path: path.join(OUT, `${id}_${n}.png`) }); m[n] = await pole(p); }
      const proc = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.wzor ? Math.round(100 * v.post / v.wzor) : null]));
      const spodZas = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.bezSpod ? Math.round(100 * v.zas / v.bezSpod) : null])); // % dłoni NIE zasłoniętej przez spodenki
      const ok = Object.values(proc).every((v) => v != null && v >= PROG) && (spodZas.przod == null || spodZas.przod >= PROG); if (!ok) zle++;
      wyniki[id] = { ok, ubior: ub, pole: m, procWzorca: proc, spodZas }; console.log(id, ok ? "OK" : "DŁOŃ NIEPEŁNA", JSON.stringify(proc), "spodenki:", JSON.stringify(spodZas), ub);
    }
    }
    await p.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
fs.writeFileSync(path.join(OUT, "dlonie.json"), JSON.stringify({ prog: PROG, wyniki, bledy }, null, 1));
console.log(JSON.stringify({ OUT, zle, bledy }));
process.exit(zle && !process.argv.includes("--bez-bramki") ? 1 : 0);
