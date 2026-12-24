#!/usr/bin/env node
// Zrzuty sesji 7 — bandy LED / drukowane / banery w stadionie 3D wg rozgrywek: u góry ujęcie TV (rotacja reklam z umów),
// u dołu zbliżenie na bandy w chwili gola gospodarzy („GOL! NAZWISKO” — engine/reklamyStadionu/ledTresc). Złożone w JPG
// 1600×1600 (< 1 MB): scripts/regresja/zrzuty_sesja7/led_<id>.jpg. Harness: scripts/banery-tv/harness.tsx (#gol — __dzGol).
//   node scripts/banery-tv/zrzuty7.mjs [--tylko=ekstraklasa,LM_playoff]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const WY = path.join(GRA, "scripts/regresja/zrzuty_sesja7"); fs.mkdirSync(WY, { recursive: true });
const H = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "led7-"));
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
const { chromium } = require("playwright");
const SCEN = [["ekstraklasa", { sz: "ekstraklasa" }], ["ekstraklasa_sponsorzy_gracza", { sz: "ekstraklasa", sponsorzy: 1, nr: 3 }], ["1liga", { sz: "1liga" }], ["2liga", { sz: "2liga" }], ["3liga", { sz: "3liga" }],
  ["4liga", { sz: "4liga" }], ["okregowa", { sz: "okregowa" }], ["klasaB", { sz: "B" }], ["LM_faza_ligowa", { sz: "ekstraklasa", mecz: "lm" }], ["LM_playoff", { sz: "ekstraklasa", mecz: "lmpo" }],
  ["PP_1_4", { sz: "1liga", mecz: "pp" }], ["kadra", { sz: "ekstraklasa", mecz: "kadra" }]];
const wyb = process.argv.find((a) => a.startsWith("--tylko="))?.slice(8).split(",");
// --poziom: kadry 1600×734 (proporcje iPhone 17 Pro Max w poziomie) — gra z kamery głównej, bandy z bliska, gol na LED
const POZIOM = process.argv.includes("--poziom");
// --murawa=etykieta: kamera główna, przy bramce i z bliska (punkt karny), 1600×734 → murawa_<id>_<ujęcie>_<etykieta>.jpg
const MURAWA = process.argv.find((a) => a.startsWith("--murawa="))?.slice(9);
// --trybuny=etykieta: trybuny z kamery głównej, szeroko, z boiska, z bliska i spód dachu → trybuny_<id>_<ujęcie>_<etykieta>.jpg
const TRYBUNY = process.argv.find((a) => a.startsWith("--trybuny="))?.slice(10);
// --ujecia=tv,szeroko — tylko wybrane ujęcia trybun/otoczenia
const UJECIA = process.argv.find((a) => a.startsWith("--ujecia="))?.slice(9).split(",");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let zle = 0;
for (const [id, par] of SCEN.filter(([id]) => !wyb || wyb.includes(id))) {
  const ctx = await b.newContext({ viewport: { width: 1600, height: POZIOM || MURAWA || TRYBUNY ? 734 : 800 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
  await p.goto("file://" + H + "/index.html#" + new URLSearchParams({ ...par, ...(process.argv.includes("--lekka") ? { lekka: "1" } : {}) }).toString());
  try { await p.waitForFunction(() => window.__dzScena3D || window.__dzAwaria3D, null, { timeout: 180000 }); } catch { bledy.push("brak sceny"); }
  if (!(await p.evaluate(() => !!window.__dzScena3D))) { console.log(`${id}: brak sceny — ${bledy.join(" | ")} ${await p.evaluate(() => String(window.__dzAwaria3D ?? ""))}`); zle++; await ctx.close(); continue; }
  await p.waitForTimeout(4000);
  if (MURAWA || TRYBUNY) {
    for (const u of MURAWA ? ["tv", "przyBramce", "murawa"] : (UJECIA ?? ["tv", "szeroko", "trybuna", "trybunaBlisko", "dach", "lawka", "lawkaTyl"])) {
      await p.evaluate((u) => window.__dzKameraMeczu(u), u); await p.waitForTimeout(1500);
      const png = path.join(H, `${id}_${u}.png`), jpg = path.join(WY, MURAWA ? `murawa_${id}_${u}_${MURAWA}.jpg` : `trybuny_${id}_${u}_${TRYBUNY}.jpg`); await p.screenshot({ path: png });
      execFileSync("python3", ["-I", "-c", "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=90, optimize=True)", png, jpg]); const inf = await p.evaluate(() => { const r = window.__dzScena3D.renderer; return r.info.render; });
      if (process.env.PUNKT) for (const pz of process.env.PUNKT.split(";")) console.log("PUNKT", pz, JSON.stringify(await p.evaluate((pt) => { const { scena } = window.__dzScena3D, o = [], B = new window.__dzScena3D.cam.position.constructor(...pt);
        scena.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); if (b.containsPoint(B)) o.push([m.name, m.parent?.name, m.material?.name, b.min.toArray().map((x) => +x.toFixed(2)), b.max.toArray().map((x) => +x.toFixed(2))]); }); return o; }, pz.split(",").map(Number))));
      if (process.env.ROZKLAD) console.log("bez krzesełek:", await p.evaluate(() => { const { scena, renderer, cam } = window.__dzScena3D, g = []; scena.traverse((o) => { if (o.name.startsWith("trybuna:krzesla")) g.push(o); });
        g.forEach((o) => (o.visible = false)); renderer.render(scena, cam); const n = renderer.info.render.triangles; g.forEach((o) => (o.visible = true)); return n; }));
      if (process.env.ROZKLAD) console.log("LOD:", JSON.stringify(await p.evaluate(() => { const { scena, cam } = window.__dzScena3D, o = {}; 
        scena.traverse((l) => { if (!l.isLOD) return; const i = l.getCurrentLevel(); const m = l.levels[i].object; const k = l.parent.name + ":L" + i; o[k] = (o[k] || 0) + m.count; }); return o; })));
      if (process.env.ROZKLAD) console.log(JSON.stringify(await p.evaluate(() => { const o = {}; window.__dzScena3D.scena.traverse((m) => { if (!m.isMesh || !m.visible) return;
        let v = m; while (v) { if (!v.visible) return; v = v.parent; } const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1);
        const k = (m.name || m.parent?.name || "?").replace(/:[SNWE](:|$)/, ":#$1"); o[k] = (o[k] || 0) + Math.round(n); }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 14); })));
      console.log(`${jpg} ${Math.round(fs.statSync(jpg).size / 1024)} KB | trójkąty ${inf.triangles} wywołania ${inf.calls}`);
    }
    if (bledy.length) { console.log(`BŁĘDY: ${bledy.join(" | ")}`); zle++; } await ctx.close(); continue;
  }
  if (POZIOM) {
    const zapisz = async (nazwa) => { const png = path.join(H, `${id}_${nazwa}.png`), jpg = path.join(WY, `poziom_led_${id}_${nazwa}.jpg`); await p.screenshot({ path: png });
      execFileSync("python3", ["-I", "-c", "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=88, optimize=True)", png, jpg]); console.log(`${jpg} ${Math.round(fs.statSync(jpg).size / 1024)} KB`); };
    // rotacja LED: trzy chwile z kamery głównej (różne plansze z umów — czasy ekspozycji z ledTresc)
    await p.evaluate(() => window.__dzKameraMeczu("tv")); await p.waitForTimeout(1200); await zapisz("gra");
    await p.waitForTimeout(5200); await zapisz("gra2"); await p.waitForTimeout(5200); await zapisz("gra3");
    await p.evaluate(() => window.__dzKameraMeczu("zblizenie")); await p.waitForTimeout(1200); await zapisz("blisko");
    await p.evaluate(() => window.__dzGol()); await p.waitForTimeout(700); await zapisz("gol");
    if (bledy.length) { console.log(`BŁĘDY: ${bledy.join(" | ")}`); zle++; } await ctx.close(); continue;
  }
  const a = path.join(H, `${id}_a.png`), g = path.join(H, `${id}_b.png`);
  await p.evaluate(() => window.__dzKameraMeczu("tv")); await p.waitForTimeout(1200); await p.screenshot({ path: a });
  await p.evaluate(() => window.__dzKameraMeczu("zblizenie"));
  const napis = await p.evaluate(() => window.__dzGol()); await p.waitForTimeout(700); await p.screenshot({ path: g });
  const info = await p.evaluate(() => window.__dzBandy);
  const jpg = path.join(WY, `led_${id}.jpg`);
  execFileSync("python3", ["-I", "-c", `import sys
from PIL import Image, ImageDraw, ImageFont
a=Image.open(sys.argv[1]).convert('RGB'); b=Image.open(sys.argv[2]).convert('RGB'); o=Image.new('RGB',(1600,1600)); o.paste(a,(0,0)); o.paste(b,(0,800))
d=ImageDraw.Draw(o)
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception: f=ImageFont.load_default()
for y,t in ((8,sys.argv[4]),(808,sys.argv[5])):
  w=d.textlength(t,font=f); d.rectangle((8,y,24+w,y+40),fill=(8,14,24)); d.text((16,y+6),t,fill=(255,255,255),font=f)
o.save(sys.argv[3], quality=84, optimize=True)`, a, g, jpg,
    `${id}: ${info.klub} — ${info.rodzaj}${info.czysty ? " (stadion „czysty”: plansze rozgrywek i apele, bez reklam klubu)" : info.led ? " (LED, rotacja z umów sponsorów)" : ""}`, info.led && napis ? `gol gospodarzy na LED: ${napis}` : "zbliżenie: bandy bez LED — gol bez animacji na bandach"]);
  const kb = Math.round(fs.statSync(jpg).size / 1024);
  console.log(`${jpg} ${kb} KB | ${info.rodzaj} LED=${info.led} | ${info.lista.slice(0, 6).join(", ")}${bledy.length ? ` | BŁĘDY: ${bledy.join(" | ")}` : ""}`);
  if (bledy.length || kb >= 1024) zle++;
  await ctx.close();
}
await b.close(); fs.rmSync(H, { recursive: true, force: true });
process.exit(zle ? 1 : 0);
