#!/usr/bin/env node
// Zrzuty meczu hali i plaży w nowej scenie 3D (sesja 3, na wzór scripts/mecz3d/zrzuty.mjs sesji 4): harnessHali.tsx + Chromium.
//   node scripts/futsalPlaza3d/zrzutHali.mjs [--wyj scripts/regresja/zrzuty_sesja3/mecz3d]
// Każdy zrzut: 1600×1600 JPG (okno 800×800 przy DPR 2), plus sekwencja klatek jako jeden arkusz JPG (< 1 MB).
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WYJ = path.resolve(GRA, arg("--wyj", "scripts/regresja/zrzuty_sesja3/mecz3d"));
fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", "hala3d-harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harnessHali.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: !process.env.PROFIL, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright();
const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const bledy = [];
async function strona(hash, ua, vp = { width: 956, height: 440 }) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, userAgent: ua, hasTouch: true });
  const p = await c.newPage(); p.on("pageerror", (e) => { bledy.push(String(e).slice(0, 200)); if (process.env.GLOSNO) console.log("  [stos]", (e.stack ?? "").slice(0, 900)); }); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
  await p.addInitScript((fps) => { localStorage.setItem("dz_fps", fps ? "1" : "0"); localStorage.setItem("dz_renderer", "webgl"); }, hash.includes("fps=1"));
  p.on("console", (m) => { if (process.env.GLOSNO) console.log("  [konsola]", m.type(), m.text().slice(0, 300)); });
  await p.goto(URL0 + "#" + hash);
  try { await p.waitForFunction(() => !!window.__rdzen, null, { timeout: Number(process.env.START_MS || 150000) }); }
  catch (e) { await p.screenshot({ path: path.join(H, "blad.png") }); console.log("BŁĘDY:", bledy); throw e; }
  return { p, c };
}
const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
// --zblizenia: strój z bliska (Przepis 4) — 2 zawodników z każdej drużyny, bramkarz, sędzia; przód i plecy (numer), stopy w kadrze
if (process.argv.includes("--zblizenia")) {
  for (const d of ["futsal", "plaza"]) {
    const { p, c } = await strona(`hala=${d}&tempo=1&profil=iphone17promax`, ua, { width: 640, height: 640 });
    await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 0; });
    const cele = await p.evaluate(() => { const r = window.__rdzen, out = []; const pole = [0, 1].map((sd) => [...r.o.ciala.values()].filter((x) => x.sd === sd && !x.bramkarz).slice(0, 2).map((x) => x.id));
      out.push(...pole[0].map((id) => ["zaw", id]), ...pole[1].map((id) => ["zaw", id])); const br = [...r.o.ciala.values()].find((x) => x.bramkarz); if (br) out.push(["br", br.id]);
      const sd = r.o.sedziowie ? [...r.o.sedziowie.keys()][0] : undefined; if (sd) out.push(["sedzia", sd]); return out; });
    let n = 0;
    for (const [typ, id] of cele) for (const strona_ of ["przod", "tyl"]) {
      const ok = await p.evaluate(({ typ, id, strona_ }) => { const r = window.__rdzen; const ci = typ === "sedzia" ? r.o.sedziowie.get(id) : r.o.ciala.get(id); if (!ci) return false; const f = r.o.__f ?? 1;
        const h = ci.h ?? [1, 0], k = strona_ === "przod" ? 1 : -1, x = ci.p[0] * f, z = ci.p[1] * f;
        r.narz.kamera = { poz: [x + h[0] * 2.4 * k, 1.05, z + h[1] * 2.4 * k], cel: [x, 0.85, z], fov: 46 }; return true; }, { typ, id, strona_ });
      if (!ok) continue;
      await p.evaluate(() => { window.__klatka = 1 / 240; }); await p.waitForTimeout(900); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500);
      const f = path.join(WYJ, `zbl_${d}_${String(n++).padStart(2, "0")}_${typ}_${strona_}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 80 }); console.log("zrzut", path.relative(GRA, f));
    }
    await c.close();
  }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --nagrania (2.1.27, porównanie z nagraniami transmisji MŚ w piłce plażowej): plaża na profilu iPhone 17 Pro Max, kadry po zdarzeniach
// szyny 3D — gol z przewrotki (klatki od kontaktu do lądowania na plecach), strzał (rozprysk piasku), parada (bramkarz na piasku),
// gol (powtórka, trybuny), szeroki kadr TV (cienie słońca). --prefiks przed|po, STARE=1 — pora dnia jak przed podłączeniem terminu.
if (process.argv.includes("--nagrania")) {
  const pref = arg("--prefiks", "po"); const kadr = (n) => path.join(WYJ, `${pref}_${n}.jpg`);
  const { p, c } = await strona(`hala=plaza&tempo=1&profil=iphone17promax&nagrania=1${process.env.STARE ? "&stare=1" : ""}`, ua);
  const zrzut = async (n) => { await p.waitForTimeout(500); const f = kadr(n); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); };
  const doCzasu = async (dt) => { const t0 = await p.evaluate(() => window.__rdzen.o.t); await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 60; });
    await p.waitForFunction((t) => window.__rdzen.o.t >= t, t0 + dt, { timeout: 60000 }).catch(() => console.log("  (czas sceny stoi — powtórka?)")); await p.evaluate(() => { window.__klatka = 0; }); };
  const kamera = (x, z, o = {}) => p.evaluate(({ x, z, o }) => { window.__rdzen.narz.kamera = o.tv ? null : { poz: [x + (o.dx ?? 0), o.h ?? 1.3, z + (o.dz ?? 5.5)], cel: [x, o.hc ?? 0.7, z], fov: o.fov ?? 50 }; }, { x, z, o });
  const tech = process.env.TECH ? JSON.parse(process.env.TECH) : await p.evaluate(() => window.__tech); console.log("techniki goli:", JSON.stringify(tech));
  console.log("pora:", await p.evaluate(() => window.__rdzen.narz.pora));
  console.log("cienie:", JSON.stringify(await p.evaluate(() => { const r = window.__rdzen; let k = r.siatki?.[0]?.mesh; while (k?.parent) k = k.parent; if (!k) return null;
    const o = { slonca: [], piasek: [], rzucaPostaci: 0, siatekPostaci: 0, cien: r.narz.pomiar?.szczebel };
    k.traverse((x) => { if (x.isDirectionalLight) o.slonca.push({ cien: x.castShadow, i: +x.intensity.toFixed(2), poz: x.position.toArray().map((v) => Math.round(v)), si: x.shadow?.intensity, mapa: x.shadow?.mapSize?.x });
      if (x.isMesh && /piasek/i.test(x.name)) o.piasek.push(x.name + ":" + x.receiveShadow); if (x.isSkinnedMesh) { o.siatekPostaci++; if (x.castShadow) o.rzucaPostaci++; } }); return o; })));
  await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 60; }); await p.waitForTimeout(7000); await p.evaluate(() => { window.__klatka = 0; }); await zrzut("cienie_tv");
  const zrob = { przewrotka: true, strzal: true, obrona: true, gol: true }; let ix = 0, minA = 0; const t0w = Date.now();
  const minPrz = Math.min(...Object.entries(tech ?? {}).filter(([, r]) => Object.values(r).includes("przewrotka")).map(([k]) => +k), 99);
  const tempo = () => (zrob.przewrotka && minA < minPrz - 1 ? 0.25 : 0.05); // do minuty gola z przewrotki szybko, potem wolniej (zdarzenia w kadrze)
  await p.evaluate((k) => { window.__klatka = k; window.__pauza = (z) => (z.typ === "kopniecie" && z.rodzaj === "strzal") || (z.typ === "odcinek" && z.zd === "obrona") || z.typ === "gol"; }, tempo());
  ix = await p.evaluate(() => window.__zd.length); minA = (await p.evaluate(() => window.__zd.filter((z) => z.typ === "minuta").pop()?.min)) ?? 0; // tylko zdarzenia od teraz
  while (Object.values(zrob).some(Boolean) && Date.now() - t0w < 600000) {
    await p.waitForTimeout(120);
    const nowe = await p.evaluate((i) => window.__zd.slice(i), ix); const baza = ix; ix += nowe.length;
    for (const [iz, z] of nowe.entries()) { const dalej = () => { ix = baza + iz + 1; };
      if (z.typ === "minuta") minA = z.min;
      if (z.typ === "kopniecie" && z.rodzaj === "strzal") {
        const przew = zrob.przewrotka && [minA - 1, minA].some((mm) => tech?.[mm]?.[z.kto] === "przewrotka");
        if (!przew && !zrob.strzal) continue;
        await p.evaluate(() => { window.__klatka = 0; }); await kamera(z.x, z.z, { dz: 5, dx: 1.5 });
        if (przew) { zrob.przewrotka = false; await zrzut("przewrotka_0_kontakt"); await doCzasu(0.5); await zrzut("przewrotka_1"); await doCzasu(0.6); await zrzut("przewrotka_2_plecy"); await doCzasu(0.9); await zrzut("przewrotka_3_wstaje"); }
        else { zrob.strzal = false; await doCzasu(0.12); await zrzut("strzal_rozprysk_0"); console.log("rozprysk:", JSON.stringify(await p.evaluate(() => { const r = window.__rdzen; let k = r.siatki?.[0]?.mesh; while (k?.parent) k = k.parent; let o = null;
          k?.traverse((x) => { if (x.name === "rozpryskPiasku") { const a = x.geometry.attributes.position.array; let n = 0; for (let i = 1; i < a.length; i += 3) if (a[i] > -500) n++; o = { wid: x.visible, ziaren: n, ost: Math.round(performance.now() - (x.userData.ostRender ?? 0)) }; } }); return o; }))); await doCzasu(0.25); await zrzut("strzal_rozprysk_1"); }
        await kamera(0, 0, { tv: true }); await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
      if (z.typ === "odcinek" && z.zd === "obrona" && zrob.obrona) {
        zrob.obrona = false; await p.evaluate(() => { window.__klatka = 0; });
        await kamera(z.x, z.z, { dz: 6, dx: -Math.sign(z.x || 1) * 3, h: 1.6 });
        await doCzasu(0.35); await zrzut("parada_0"); await doCzasu(0.9); await zrzut("parada_1_na_piasku"); await doCzasu(0.9); await zrzut("parada_2");
        await kamera(0, 0, { tv: true }); await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
      if (z.typ === "gol" && zrob.gol && !zrob.strzal) {
        zrob.gol = false; await p.evaluate(() => { window.__klatka = 0; }); const graj = async (ms) => { await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 30; }); await p.waitForTimeout(ms); await p.evaluate(() => { window.__klatka = 0; }); };
        for (let n = 0; n < 40 && !(await p.evaluate(() => window.__rdzen.narz.powtorka ?? false)); n++) await graj(400);
        await graj(1500); await zrzut("gol_powtorka_0"); await graj(3000); await zrzut("gol_powtorka_1"); await graj(9000); await zrzut("gol_po_powtorce");
        await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
    }
    await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); // wznowienie po pauzie w klatce zdarzenia
  }
  console.log("niezrobione:", Object.entries(zrob).filter(([, v]) => v).map(([k]) => k).join(", ") || "—");
  await c.close(); console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
for (const d of ["futsal", "plaza"]) {
  const { p, c } = await strona(`hala=${d}&tempo=1`, ua);
  await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(Number(process.env.CZEKAJ_MS || 20000));
  const f = path.join(WYJ, `mecz3d_${d}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 78 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
  await c.close();
}
console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony");
await b.close(); srv.close();
