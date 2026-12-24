#!/usr/bin/env node
// Studio strojów 3D — BIELIZNA TERMOAKTYWNA I BRZEGI STROJU w oknie 360° (łatka 1.6.2, zgłoszenie gracza: „termo i lajkry są
// niewidoczne”, „termo przy kołnierzu”, „granica getr/skarpeta”). Dla zestawów kolorów (jasne, ciemne, biel na bieli, rękawy
// w innym kolorze) × kołnierzy (okrągły, V, polo, stójka) × kroju termo (okrągły dekolt / golf, z DNA zawodnika), w mrozie −6°
// z chipem „Krótki + termo” i getrami wysoko:
//  • POMIAR KRAWĘDZI (światło sceny): średni kolor pasa zewnętrznej warstwy tuż przy brzegu vs pasa warstwy spodniej tuż pod nim —
//    rękaw koszulki / rękaw termo, nogawka spodenek / lajkry, getr / skarpeta antypoślizgowa, kołnierz koszulki / szyja (termo);
//    kontrast = max kanał / 2,55 [%]; bramka: rękaw, nogawka, getr oraz opaska i taśma nad kostką (1.6.3) ≥ --prog (domyślnie 8%) — „czytelnie odróżnialne”;
//  • ZGODNOŚĆ KOLORÓW (Przepis 4, albedo): rękaw koszulki z dala od brzegu vs termo z dala od brzegu, spodenki vs lajkry —
//    ≤ --zgodnosc (domyślnie 25%: ten sam kolor, inna tkanina — matowa dzianina termo o ton ciemniejsza, splot/AO tkaniny spodenek;
//    przed łatką, przy identycznym materiale, pomiar dawał 15–25% — ścisła zgodność kolorów: test_lataka162.ts);
//  • ŁYDKA W MROZIE (1.6.3, zgłoszenie gracza): po chipie „Getry opuszczone” kadr łydki (<id>_lydka.png) i bramka — w oknie
//    od pasa do kostki 0 pikseli skóry przy długich lajkrach (albedo; piksel „skóry” = chromatycznie bliżej karnacji niż lajkr);
//  • zrzuty: <id>_{caly,ramie,udo,szyja,szyja34,szyjaBok,kostka,lydka}.png.
//   node scripts/stroje3d/termo360.mjs <nazwa> [--zrodla <gra-menedzer>] [--tylko id,id] [--prog 8] [--bez-bramki]
// Kod wyjścia 1, gdy którakolwiek krawędź < progu albo kolor niezgodny. Wynik: <scratch>/stroje3d/<nazwa>/termo.json.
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
const PROG = +arg("--prog", "8"), ZGOD = +arg("--zgodnosc", "25");
const CHIPY = ["Mróz −8°", "Krótki + termo", "Getry wysoko"];
// zaw (kadra stan.json, mróz): 0, 4, 7 — golf; 1, 2 — okrągły dekolt (generatorUbioru.krojTermo z DNA)
const SCEN = [
  { id: "bialy_stojka_golf", q: "baza=%23ffffff&dod=%23c8102e&spod=%23ffffff&getry=%23ffffff&wzor=jednolity&kol=stojka&zaw=0" },
  { id: "granat_okragly", q: "baza=%231d428a&dod=%23ffffff&spod=%231d428a&getry=%231d428a&wzor=jednolity&kol=okragly&zaw=1" },
  { id: "czerwony_rekawy_V_golf", q: "baza=%23c8102e&dod=%23ffffff&spod=%23ffffff&getry=%23c8102e&wzor=rekaw&kol=V&zaw=4" },
  { id: "czarny_polo", q: "baza=%23111111&dod=%23ffd400&spod=%23111111&getry=%23111111&wzor=jednolity&kol=polo&zaw=2" },
  { id: "br_fiolet", q: "br=1&baza=%23b9a3e3&dod=%23ffffff&spod=%23b9a3e3&getry=%23b9a3e3&wzor=jednolity&kol=okragly&zaw=0" }, // 1.6.3: zgłoszenie (bramkarz, jasny fiolet)
  { id: "br_zielony", q: "br=1&baza=%2300a651&dod=%23111111&spod=%23111111&getry=%2300a651&wzor=jednolity&kol=okragly&zaw=3", tylkoRece: true },
  { id: "br_zolty", q: "br=1&baza=%23ffd400&dod=%23111111&spod=%23111111&getry=%23ffd400&wzor=jednolity&kol=V&zaw=5", tylkoRece: true },
  { id: "br_czarny", q: "br=1&baza=%23161616&dod=%23ff7a00&spod=%23161616&getry=%23161616&wzor=jednolity&kol=okragly&zaw=6", tylkoRece: true },
  { id: "zolty_pasy_golf", q: "baza=%23ffe500&dod=%231d428a&spod=%231d428a&getry=%23ffe500&wzor=pasy&kol=okragly&zaw=7" },
].filter((s) => (!arg("--tylko") && !s.tylkoRece) || (arg("--tylko") ?? "").split(",").includes(s.id)); // tylkoRece: bramkarze do zbliżeń rękawic (--tylko)
// kadry: [nazwa, kąt (rad), punkt modelu, zoom]
const KADRY = [["ramie", 1.3, [-0.25, 1.3, 0.03], 5], ["udo", 0.45, [-0.11, 0.73, 0.08], 5.5], ["szyja", 0, [0, 1.6, 0.06], 6], ["szyja34", 0.75, [0, 1.6, 0.04], 6], ["szyjaBok", 1.57, [0, 1.6, 0.02], 6], ["kostka", 2.3, [-0.1, 0.25, 0], 4.6], ["dlon", 1.1, [-0.36, 1.08, 0.1], 5.2], ["dlonGrzbiet", 1.75, [-0.38, 1.1, 0.06], 5.6], ["rekaw", 1.6, [-0.3, 1.36, 0.05], 6]]; // 1.6.3: nadgarstek/rękawica, szpara pod rękawem
// pasy krawędzi: zewnętrzna warstwa tuż przy brzegu (A) i spodnia tuż pod nim (B), kolor z dala od brzegu (Z — Przepis 4)
const PASY = {
  rekawA: { c: "Koszulka", f: "rekaw", od: 0.0, do: 0.012 }, rekawB: { c: "Przedramie", f: "termo", od: 0.0, do: 0.016 },
  rekawZ: { c: "Koszulka", f: "rekaw", od: 0.03, do: 0.06 }, termoZ: { c: "Przedramie", f: "termo", od: 0.07, do: 0.16 },
  nogawkaA: { c: "Spodenki", f: "y", od: 0.774, do: 0.781 }, nogawkaB: { c: "Lajkry", f: "y", od: 0.745, do: 0.768 }, nogawkaB2: { c: "Skora", f: "y", od: 0.745, do: 0.768 },
  spodenkiZ: { c: "Spodenki", f: "y", od: 0.80, do: 0.86 },
  lajkryZ: { c: "Lajkry", f: "y", od: 0.759, do: 0.768 }, // 1.6.3: pasek krótkich lajkr ma 0,8–1,5 cm — próbka w jego środku
  lajkryZ2: { c: "Skora", f: "y", od: 0.70, do: 0.74, xMax: 0.11 }, // długie lajkry (do kostki): lajkry malowane na skórze uda
  getrA: { c: "Getry", f: "y", od: 0.186, do: 0.192, dy: 5 }, getrB: { c: "Skarpety", f: "y", od: 0.184, do: 0.192, dy: -5 },
  opA: { c: "Getry", f: "op", s: "A" }, opB: { c: "Getry", f: "op", s: "B" }, // 1.6.3: opaska/taśma nad kostką vs getr tuż nad nią
  kolnierzA: { c: "Koszulka", f: "y", od: 1.55, do: 1.6, xMax: 0.09 }, szyjaB: { c: "Skora", f: "y", od: 1.6, do: 1.64, xMax: 0.06 },
};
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
async function probki(p, pasy) {
  return p.evaluate((P) => {
    const w = window.__stroj360.widok(), r = window.__stroj360.renderer(); const cam = w.kamera, sc = w.scena;
    // oś ramienia i brzeg rękawa — lustro GLSL z src/ui/three/bielizna3d.ts (bzRamie, bzBrzeg)
    const ramie = (x, y, z) => { const d = [Math.abs(x) - 0.417, y - 1.278, z - 0.088]; const t = d[0] * 0.587 - d[1] * 0.567 + d[2] * 0.578;
      const x1 = d[0] * 0.404 + d[1] * 0.824 + d[2] * 0.398, x2 = -d[0] * 0.702 + d[2] * 0.713; const a = Math.atan2(x2, x1); return { t, r: Math.hypot(x1, x2), brzeg: -0.203 + 0.045 * Math.cos(a - 0.785) }; };
    r.render(sc, cam);
    const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const wyn = {}, pkt = {}; const can = r.domElement, R = can.getBoundingClientRect();
    const dz = new Float32Array(1);
    for (const [n, d] of Object.entries(P)) {
      const px = [], pts = [];
      sc.traverse((o) => {
        if (!o.isMesh || !o.visible || o.userData.czesc !== d.c) return;
        const g = o.geometry, pos = g.getAttribute("position"); const v = cam.position.clone();
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let dyOp = 0;
          if (d.f === "op") { const U = o.material.userData.getryU; const P = U?.uOpK.value; if (!P || P.z < 0.5) continue; const w = P.y - P.x;
            const cel = d.s === "A" ? P.x + 0.5 * w : P.y + 0.014; /* B: getr nad strefą ściśnięcia */ if (Math.abs(y - cel) > 0.03) continue; dyOp = cel - y; } // siatka rzadka: wierzchołek przesuwany wzdłuż nogi na wysokość pasa
          else if (d.f === "y") { if (y < d.od || y > d.do || (d.xMax != null && Math.abs(x) > d.xMax) || y > 0.95 && d.od < 0.9) continue; }
          else { if (Math.abs(x) < 0.2) continue; const a = ramie(x, y, z); if (a.r > 0.11) continue; const dd = d.f === "rekaw" ? a.brzeg - a.t : a.t - a.brzeg; if (dd < d.od || dd > d.do) continue; }
          o.getVertexPosition(i, v); v.y += dyOp; dyOp = 0; o.localToWorld(v); const wv = v.clone(); v.project(cam);
          if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
          // widoczność: najbliższa powierzchnia w tym pikselu — test głębi przez raycast byłby drogi; odrzucamy wierzchołki z tyłu
          // postaci (dalej od kamery niż środek kończyny o > 3 cm) — wystarcza przy kadrach bocznych/przednich
          const X = Math.round((v.x + 1) / 2 * (W - 1)), Y = Math.round((v.y + 1) / 2 * (H - 1)) + (d.dy ?? 0), k = (Y * W + X) * 4; // dy: przesunięcie w pionie ekranu (px bufora) w głąb warstwy
          px.push([buf[k], buf[k + 1], buf[k + 2], wv.distanceTo(cam.position)]); pts.push([R.x + (v.x + 1) / 2 * R.width, R.y + (1 - v.y) / 2 * R.height]);
        }
      });
      pkt[n] = pts; void dz;
      if (px.length < 3) { wyn[n] = null; continue; }
      const dmin = Math.min(...px.map((q) => q[3])); const blisko = px.filter((q) => q[3] < dmin + 0.04); // strona zwrócona do kamery
      wyn[n] = [0, 1, 2].map((c) => Math.round(blisko.reduce((a, q) => a + q[c], 0) / blisko.length));
    }
    return { wyn, pkt };
  }, pasy);
}
// okno łydki: wierzchołki siatek nóg (Skora/Getry, y 0,19–0,76 m, strona do kamery) → piksel; skóra = chroma bliżej karnacji niż lajkr
async function skoraLydki(p) {
  return p.evaluate(() => {
    const w = window.__stroj360.widok(), r = window.__stroj360.renderer(), cam = w.kamera, sc = w.scena; r.render(sc, cam);
    const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    let sk = null, laj = null; const px = [];
    sc.traverse((o) => { if (o.isMesh && o.userData.czesc === "Getry") { const u = o.material.userData; if (u.kolorSkoryNogi) sk = u.kolorSkoryNogi.value.clone().convertLinearToSRGB(); if (u.uLajG && u.uLajG.value.w < 1) { const v = u.uLajG.value; laj = sk.clone().setRGB(v.x, v.y, v.z).convertLinearToSRGB(); } } });
    if (!sk) return null;
    sc.traverse((o) => {
      if (!o.isMesh || !o.visible || (o.userData.czesc !== "Skora" && o.userData.czesc !== "Getry")) return;
      const pos = o.geometry.getAttribute("position"), v = cam.position.clone();
      for (let i = 0; i < pos.count; i += 2) { const y = pos.getY(i); if (y < 0.19 || y > 0.76 || pos.getX(i) > 0) continue;
        o.getVertexPosition(i, v); o.localToWorld(v); const d = v.distanceTo(cam.position); v.project(cam); if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) continue;
        const X = Math.round((v.x + 1) / 2 * (W - 1)), Y = Math.round((v.y + 1) / 2 * (H - 1)), k = (Y * W + X) * 4; px.push([buf[k], buf[k + 1], buf[k + 2], d]); }
    });
    if (!px.length) return { probek: 0, skora: 0, dlugie: !!laj };
    const dmin = Math.min(...px.map((q) => q[3])), bl = px.filter((q) => q[3] < dmin + 0.05);
    const chr = (r, g, b) => { const s = r + g + b + 1e-3; return [r / s, g / s, b / s, s]; };
    const cS = chr(sk.r * 255, sk.g * 255, sk.b * 255), cL = laj ? chr(laj.r * 255, laj.g * 255, laj.b * 255) : null;
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    let skora = 0; for (const q of bl) { const c = chr(q[0], q[1], q[2]); if (c[3] < 40) continue; const dS = dist(c, cS); if (dS < 0.035 && (!cL || dS < dist(c, cL) - 0.01)) skora++; }
    return { probek: bl.length, skora, dlugie: !!laj, karnacja: "#" + sk.getHexString(), lajkry: laj ? "#" + laj.getHexString() : null };
  });
}
const odch = (a, b) => (a && b ? +(Math.max(...[0, 1, 2].map((c) => Math.abs(a[c] - b[c]))) / 2.55).toFixed(1) : null);
async function albedo(p, wlacz) {
  await p.evaluate((wl) => {
    const w = window.__stroj360.widok(), sc = w.scena;
    if (wl) { w.__env = sc.environment; sc.environment = null; sc.traverse((o) => { if (o.isLight) { o.userData.__zap = { v: o.visible, i: o.intensity, c: o.color?.getHex(), g: o.groundColor?.getHex() }; if (o.isHemisphereLight) { o.color.setHex(0xffffff); o.groundColor.setHex(0xffffff); o.intensity = 0.6; } else o.visible = false; } }); }
    else { sc.environment = w.__env; sc.traverse((o) => { const z = o.userData.__zap; if (o.isLight && z) { o.visible = z.v; o.intensity = z.i; if (o.isHemisphereLight) { o.color.setHex(z.c); o.groundColor.setHex(z.g); } } }); }
  }, wlacz);
  await p.waitForTimeout(700);
}
const kadr = async (p, kat, pt, zoom) => { await p.evaluate(({ kat, pt, zoom }) => { const w = window.__stroj360.widok(); const s = w.skala || 1; const t = w.tgt.clone().set(pt[0] * s, pt[1] * s, pt[2] * s).applyAxisAngle(w.tgt.clone().set(0, 1, 0), kat);
  const k = w.kat + Math.atan2(Math.sin(kat - w.kat), Math.cos(kat - w.kat)); w.auto = false; w.v = 0; w.cel = { kat: k, zoom, pochyl: 0.04, t }; w.budz(); }, { kat, pt, zoom }); await p.waitForTimeout(2400); };
try {
  for (const sc of SCEN) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${sc.id}: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error") bledy.push(`${sc.id}: ${m.text().slice(0, 400)}`); });
    try {
      await p.goto(`http://127.0.0.1:${port}/index.html?${sc.q}`);
      await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 });
      for (const c of CHIPY) {
        const loc = p.getByText(c, { exact: true }).first();
        if (await loc.count()) { await p.evaluate(() => { window.__stroj360.staty.gotowy = false; }); await loc.click(); await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 }).catch(() => undefined); }
        else bledy.push(`${sc.id}: brak chipu „${c}”`);
      }
      await p.evaluate(() => window.__stroj360.ustaw(0, 1)); await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(OUT, `${sc.id}_caly.png`) });
      const m = {};
      for (const [n, kat, pt, zoom] of KADRY.filter((k) => !sc.tylkoRece || k[0] === "dlon" || k[0] === "dlonGrzbiet")) {
        await kadr(p, kat, pt, zoom); await p.screenshot({ path: path.join(OUT, `${sc.id}_${n}.png`) });
        if (n === "ramie" || n === "udo" || n === "szyja" || n === "kostka") {
          const pasy = n === "ramie" ? ["rekawA", "rekawB"] : n === "udo" ? ["nogawkaA", "nogawkaB", "nogawkaB2"] : n === "szyja" ? ["kolnierzA", "szyjaB"] : ["getrA", "getrB"];
          const s = await probki(p, Object.fromEntries(pasy.map((k) => [k, PASY[k]]))); Object.assign(m, s.wyn);
          if (n === "kostka") for (const rz of [1, 2]) { // oba warianty na tym samym komplecie: opaska (gumka) i taśma (zwoje)
            const stary = await p.evaluate((rz) => { let st = null; window.__stroj360.widok().scena.traverse((o) => { const U = o.isMesh && o.userData.czesc === "Getry" && o.material.userData.getryU; if (U) { st ??= [U.uOpK.value.z, U.uOpZ.value.y]; U.uOpK.value.z = rz; U.uOpZ.value.y = rz === 2 ? 3 : 1; } }); return st; }, rz);
            const o = await probki(p, { opA: PASY.opA, opB: PASY.opB }); m[`op${rz}A`] = o.wyn.opA; m[`op${rz}B`] = o.wyn.opB;
            await kadr(p, 2.3, [-0.1, 0.225, 0.02], 8); await p.screenshot({ path: path.join(OUT, `${sc.id}_opaska${rz}.png`) }); await kadr(p, kat, pt, zoom);
            await p.evaluate((st) => window.__stroj360.widok().scena.traverse((o) => { const U = o.isMesh && o.userData.czesc === "Getry" && o.material.userData.getryU; if (U && st) { U.uOpK.value.z = st[0]; U.uOpZ.value.y = st[1]; } }), stary);
          }
          if (n === "ramie" || n === "udo") { await albedo(p, true); const a = await probki(p, Object.fromEntries((n === "ramie" ? ["rekawZ", "termoZ"] : ["spodenkiZ", "lajkryZ", "lajkryZ2"]).map((k) => [k, PASY[k]]))); await albedo(p, false); for (const [k, v] of Object.entries(a.wyn)) m[`alb_${k}`] = v; }
        }
      }
      // łydka przy getrach opuszczonych (1.6.3): długie lajkry do kostki — 0 pikseli skóry w oknie łydki
      let lydka = null;
      if (!sc.tylkoRece) { const loc = p.getByText("Getry opuszczone", { exact: true }).first();
        if (await loc.count()) { await p.evaluate(() => { window.__stroj360.staty.gotowy = false; }); await loc.click(); await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 180000 }).catch(() => undefined); }
        await kadr(p, 0.45, [-0.11, 0.42, 0.06], 4.4); await p.screenshot({ path: path.join(OUT, `${sc.id}_lydka.png`) });
        await albedo(p, true); lydka = await skoraLydki(p); await albedo(p, false); }
      const ub = await p.evaluate(() => window.__stroj360.staty.ubior);
      const kraw = { rekaw: odch(m.rekawA, m.rekawB), nogawka: odch(m.nogawkaA, m.nogawkaB ?? m.nogawkaB2), getr: odch(m.getrA, m.getrB), opaska: odch(m.op1A, m.op1B), tasma: odch(m.op2A, m.op2B), kolnierz: odch(m.kolnierzA, m.szyjaB) };
      const zgod = { termoRekaw: odch(m.alb_rekawZ, m.alb_termoZ), lajkrySpodenki: odch(m.alb_spodenkiZ, /długie lajkry/.test(ub ?? "") ? m.alb_lajkryZ2 : m.alb_lajkryZ) };
      // 1.6.4: przy DŁUGICH lajkrach (do kostki — malowane na skórze uda) próbka paska krótkich lajkr (lajkryZ, y 0,759–0,768) trafia
      // w siatkę „Lajkry”, której nie widać (piksel [0,0,0]) — dawniej brana przed lajkryZ2 i dawała fałszywe 32% na czarnym komplecie
      // (czarny_polo: spodenki 82, lajkry na udzie 76 → 2,4%). Rodzaj lajkr losuje generator ubioru (hasz osoby), więc zmiana
      // wyniku losowania (np. po zmianie nazwy marki) przełączała pomiar na zły pas bez żadnej zmiany obrazu.
      const okK = ["rekaw", "nogawka", "getr", "opaska", "tasma"].every((k) => kraw[k] != null && kraw[k] >= PROG), okZ = Object.values(zgod).every((v) => v != null && v <= ZGOD);
      const okL = !lydka || !lydka.dlugie || (lydka.probek > 20 && lydka.skora === 0);
      const ok = sc.tylkoRece || (okK && okZ && okL); if (!ok) zle++;
      wyniki[sc.id] = { ok, ubior: ub, krawedzie: kraw, zgodnoscPrzepis4: zgod, lydka, probki: m };
      console.log(sc.id, ok ? "OK" : "ZA SŁABO / NIEZGODNE", JSON.stringify({ ub, kraw, zgod, lydka }));
    } catch (e) { wyniki[sc.id] = { blad: String(e).split("\n")[0] }; zle++; }
    await p.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
fs.writeFileSync(path.join(OUT, "termo.json"), JSON.stringify({ prog: PROG, zgodnosc: ZGOD, wyniki, bledy }, null, 1));
console.log(JSON.stringify({ OUT, zle, bledy }));
process.exit(zle && !process.argv.includes("--bez-bramki") ? 1 : 0);
