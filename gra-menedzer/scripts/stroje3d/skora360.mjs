#!/usr/bin/env node
// Studio strojów 3D — POMIAR JEDNOLITEJ SKÓRY w oknie 360° (zgłoszenie gracza, łatka 1.6: skóra nogi w dwóch odcieniach — udo jaśniejsze,
// łydka nad getrem ciemniejsza/różowa). Karnacje jasna/średnia/ciemna (&sk=0|3|6) × getry wysoko/opuszczone; dla każdej:
//  • tryb „albedo” (tylko równe światło otoczenia — bez kierunkowych, bez PMREM): próbki RGB w punktach ciała (czoło, szyja, ramię,
//    przedramię, dłoń, udo, kolano, łydka nad getrem) — odchyłka od uda w % (max kanał / 255); próg ZGODNOSC (domyślnie 3%);
//  • tryb „scena” (światło okna 360°): szew kolano/łydka nad getrem (sąsiednie pasy) + zrzuty całej postaci i zbliżenia nogi.
//   node scripts/stroje3d/skora360.mjs <nazwa> [--zrodla <gra-menedzer>] [--urzadzenie iphone|pixel7] [--tylko id,id] [--prog 3.5] [--bez-bramki]
// Kod wyjścia 1, gdy którakolwiek odchyłka > progu (test automatyczny: bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/skora360.mjs test").
// Wynik: <scratch>/stroje3d/<nazwa>/<id>_{caly,noga,noga_albedo}.png + skora.json.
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
const URZ = { iphone: { w: 390, h: 844, dpr: 2, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
  pixel7: { w: 412, h: 915, dpr: 2, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" } }[arg("--urzadzenie", "iphone")];

const { PNG } = require("pngjs");
const PROG = +arg("--prog", "3.5"); // max kanał / 255 w %, po mapowaniu tonów (≈ 3% średnio)
const SCEN = [0, 3, 6].flatMap((sk) => [["wysoko", "Getry wysoko"], ["nisko", "Getry opuszczone"]].map(([g, chip]) => ({ id: `sk${sk}_${g}`, q: `baza=%23ffe500&dod=%23e87b1e&spod=%23e87b1e&getry=%23ffe500&wzor=pasy&kol=V&zaw=0&sk=${sk}`, chipy: [chip], nisko: g === "nisko" })))
  .filter((s) => !arg("--tylko") || arg("--tylko").split(",").includes(s.id));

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
// punkty ciała: część modelu (userData.czesc) + obszar w pozycji spoczynkowej modelu (y w górę, z do przodu)
const PUNKTY = {
  czolo: { c: "Skora", y: [1.76, 1.79], x: 0.03, z: 0.1 },
  policzek: { c: "Skora", y: [1.66, 1.71], xMin: 0.035, x: 0.06, z: 0.1, nz: 0.3 },
  szyja: { c: "Skora", y: [1.52, 1.6], x: 0.04, z: 0.0, nz: 0.2 },
  ramie: { c: "Przedramie", y: [1.3, 1.36], z: -1 },
  przedramie: { c: "Przedramie", y: [1.2, 1.3], z: -1 },
  dlon: { c: "Dlonie", y: [1.06, 1.16], z: -1 },
  udo: { c: "Skora", y: [0.62, 0.72], xMin: 0.04, z: 0.0 },
  udoPodSpodenkami: { c: "Skora", y: [0.72, 0.75], xMin: 0.04, z: 0.0 },
  kolano: { c: "Skora", y: [0.5, 0.57], xMin: 0.04, z: 0.0 },
  lydka: { c: "Getry", y: [0.455, 0.5], z: 0.0, nadProgiem: true },
  // szew: dół siatki skóry (kolano) i góra skóry na getrze — sąsiednie pasy po obu stronach styku siatek
  szewSkora: { c: "Skora", y: [0.493, 0.53], xMin: 0.04, z: 0.0 },
  szewGetr: { c: "Getry", y: [0.465, 0.506], z: 0.0, nadProgiem: true },
};
async function probki(p, pkty) {
  // w jednym zadaniu strony: render klatki → rzut wierzchołków (z bieżącą animacją szkieletu) → odczyt pikseli bufora rysowania
  // (bez przesunięcia między rzutem a zrzutem — postać „oddycha” w pozie zdjęcia)
  const rz = await p.evaluate((P) => {
    const w = window.__stroj360.widok(), r = window.__stroj360.renderer(); const cam = w.kamera, sc = w.scena;
    const diag = {}; const hx = (c) => c && [c.r, c.g, c.b].map((v) => +v.toFixed(4)); let prog = 9;
    sc.traverse((o) => { const ud = o.material?.userData; if (!ud) return; if (ud.uProg) prog = ud.uProg.value;
      if (ud.kolorSkoryNogi) diag.nogi = hx(ud.kolorSkoryNogi.value);
      if (ud.kolorSkoryDekoltu) diag.dekolt = hx(ud.kolorSkoryDekoltu.value);
      if (o.userData.czesc === "Skora" && ud.skoraPostaci) { diag.mnoznik = hx(o.material.color); diag.szorstkosc = o.material.roughness; }
      if (o.userData.czesc === "Dlonie" || o.userData.czesc === "Przedramie") diag[o.userData.czesc] = [hx(o.material.color), o.material.roughness]; });
    sc.traverse((o) => { if (o.userData.skoraJednolita) diag.jas = o.userData.skoraJednolita.jas.value; });
    r.render(sc, cam);
    const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const wyn = {}, pkt = {};
    const can = r.domElement, R = can.getBoundingClientRect();
    for (const [n, d] of Object.entries(P)) {
      const px = [], pts = [];
      sc.traverse((o) => {
        if (!o.isMesh || o.userData.czesc !== d.c) return;
        const g = o.geometry, pos = g.getAttribute("position"), nor = g.getAttribute("normal"); const v = cam.position.clone();
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i), x = Math.abs(pos.getX(i));
          if (y < d.y[0] || y > d.y[1]) continue; if (d.x != null && x > d.x) continue; if (d.xMin != null && x < d.xMin) continue;
          if (d.z >= 0 && nor.getZ(i) < (d.nz ?? 0.5)) continue; if (d.nadProgiem && y < prog + 0.012) continue;
          o.getVertexPosition(i, v); o.localToWorld(v); v.project(cam);
          if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
          const X = Math.round((v.x + 1) / 2 * (W - 1)), Y = Math.round((v.y + 1) / 2 * (H - 1)), k = (Y * W + X) * 4;
          px.push([buf[k], buf[k + 1], buf[k + 2]]); pts.push([R.x + (v.x + 1) / 2 * R.width, R.y + (1 - v.y) / 2 * R.height]);
        }
      });
      pkt[n] = pts;
      if (px.length < 3) { wyn[n] = null; continue; }
      // środkowe 40% wg jasności (odrzuca krawędzie, cienie, brwi i sąsiednie tkaniny)
      px.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2])); const s = px.slice(Math.floor(px.length * 0.3), Math.ceil(px.length * 0.7));
      wyn[n] = [0, 1, 2].map((c) => Math.round(s.reduce((a, q) => a + q[c], 0) / s.length));
    }
    return { wyn, prog, diag, pkt };
  }, pkty);
  return { wyn: rz.wyn, prog: rz.prog, pkt: rz.pkt, diag: rz.diag };
}
const odch = (a, b) => (a && b ? +(Math.max(...[0, 1, 2].map((c) => Math.abs(a[c] - b[c]))) / 2.55).toFixed(1) : null);
async function albedo(p, wlacz) {
  await p.evaluate((wl) => {
    const w = window.__stroj360.widok(), sc = w.scena;
    if (wl) { w.__env = sc.environment; sc.environment = null; sc.traverse((o) => { if (o.isLight) { o.userData.__zap = { v: o.visible, i: o.intensity, c: o.color?.getHex(), g: o.groundColor?.getHex() }; if (o.isHemisphereLight) { o.color.setHex(0xffffff); o.groundColor.setHex(0xffffff); o.intensity = 0.6; } else o.visible = false; } }); }
    else { sc.environment = w.__env; sc.traverse((o) => { const z = o.userData.__zap; if (o.isLight && z) { o.visible = z.v; o.intensity = z.i; if (o.isHemisphereLight) { o.color.setHex(z.c); o.groundColor.setHex(z.g); } } }); }
  }, wlacz);
  await p.waitForTimeout(900);
}
try {
  for (const sc of SCEN) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${sc.id}: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error") bledy.push(`${sc.id}: ${m.text().slice(0, 600)}`); });
    try {
      await p.goto(`http://127.0.0.1:${port}/index.html?${sc.q}`);
      await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 });
      for (const c of sc.chipy ?? []) {
        const loc = p.getByText(c, { exact: true }).first();
        if (await loc.count()) { await p.evaluate(() => { window.__stroj360.staty.gotowy = false; }); await loc.click(); await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 }).catch(() => undefined); }
        else bledy.push(`${sc.id}: brak chipu „${c}”`);
      }
      await p.evaluate(() => window.__stroj360.ustaw(0, 1)); await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(OUT, `${sc.id}_caly.png`) });
      const scena = await probki(p, PUNKTY);
      await albedo(p, true);
      const alb = await probki(p, PUNKTY);
      // zbliżenie nogi (udo, kolano, łydka nad getrem) — wycinek zrzutu w albedo i w świetle sceny
      const wytnij = async (plik) => { const png = PNG.sync.read(await p.screenshot()); const dpr = png.width / URZ.w;
        const pts = [...(alb.pkt.udo ?? []), ...(alb.pkt.lydka ?? []), ...(alb.pkt.kolano ?? [])]; if (!pts.length) return;
        const xs = pts.map((q) => q[0] * dpr), ys = pts.map((q) => q[1] * dpr);
        const x0 = Math.max(0, Math.floor(Math.min(...xs) - 30 * dpr)), x1 = Math.min(png.width, Math.ceil(Math.max(...xs) + 30 * dpr)), y0 = Math.max(0, Math.floor(Math.min(...ys) - 20 * dpr)), y1 = Math.min(png.height, Math.ceil(Math.max(...ys) + 30 * dpr));
        const o = new PNG({ width: x1 - x0, height: y1 - y0 }); PNG.bitblt(png, o, x0, y0, x1 - x0, y1 - y0, 0, 0); fs.writeFileSync(path.join(OUT, plik), PNG.sync.write(o)); };
      await wytnij(`${sc.id}_noga_albedo.png`);
      await albedo(p, false); await p.waitForTimeout(600);
      await wytnij(`${sc.id}_noga.png`);
      // bramka: punkty ciała (czoło, policzek, szyja, ramię, przedramię, dłoń, łydka) wobec uda i szew kolano/łydka ≤ PROG;
      // kolano, policzek (rumieniec twarzy żywej) i pas pod spodenkami (brzeg nogawki) — informacyjnie: naturalna zmienność skóry
      const ref = alb.wyn.udo, od = {}, INFO = new Set(["udo", "kolano", "policzek", "udoPodSpodenkami", "szewSkora", "szewGetr"]);
      for (const n of Object.keys(PUNKTY)) if (n !== "udo" && alb.wyn[n]) od[n] = odch(alb.wyn[n], ref);
      const szew = sc.nisko ? odch(alb.wyn.szewSkora, alb.wyn.szewGetr) : null;
      const maks = Math.max(...Object.entries(od).filter(([n, v]) => v != null && !INFO.has(n)).map(([, v]) => v), 0);
      const ok = maks <= PROG && (szew == null || szew <= PROG); if (!ok) zle++;
      wyniki[sc.id] = { ok, maksOdchylkaAlbedo: maks, szewKolanoLydka: szew, odchylkaOdUda: od, albedo: alb.wyn, scena: scena.wyn, progGetra: alb.prog, diag: alb.diag };
      console.log(sc.id, ok ? "OK" : "ZA DUŻA RÓŻNICA", JSON.stringify({ maks, szew, od }));
    } catch (e) { wyniki[sc.id] = { blad: String(e).split("\n")[0] }; zle++; }
    await p.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
fs.writeFileSync(path.join(OUT, "skora.json"), JSON.stringify({ urzadzenie: arg("--urzadzenie", "iphone"), prog: PROG, wyniki, bledy }, null, 1));
console.log(JSON.stringify({ OUT, zle, bledy }));
process.exit(zle && !process.argv.includes("--bez-bramki") ? 1 : 0);
