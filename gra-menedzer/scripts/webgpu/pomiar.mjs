#!/usr/bin/env node
// POMIAR WebGPU vs WebGL — sceny gry podpięte pod fabrykę renderera (src/ui/three/renderer/utworzRenderer.ts).
// Dla każdej sceny i profilu: tryb faktyczny (z diagnostyki fabryki: wybór, przejścia na WebGL, zgodność z WebGPU), czas startu
// (fabryka → gotowy renderer, → pierwsza klatka), FPS i czas klatki (p50/p95, 5 s), sterta JS po GC, zrzut ekranu,
// błędy konsoli; opcjonalnie wejście/wyjście sceny N razy (wzrost sterty).
//   node scripts/webgpu/pomiar.mjs [wyjście] [--sceny kontrolna,naglowek,biuro,menu-stadion,mapa] [--profile desktop-webgpu,desktop-webgl,iphone-webgl,iphone-webgpu,android-slaby] [--cykle 3] [--ms 5000]
// Profile (scripts/studio-meczu/urzadzenia.mjs): desktop 1366×768; iPhone 390×844 dotyk + UA iOS (CPU 4×); słaby Android 412×915 dotyk, CPU 4×, WebGL.
// Chromium headless nie ma sprzętowego GPU: WebGL = SwiftShader, WebGPU (gdy flagi zadziałają) = Vulkan/SwiftShader — liczby FPS
// są porównawcze (ta sama maszyna), nie bezwzględne. Uruchamiać przez kolejkę: flock $S/ciezkie.lock -c 'node scripts/webgpu/pomiar.mjs …'.
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, PROFILE, ARGUMENTY_GL, statyKlatek, katalogRoboczy } from "../studio-meczu/urzadzenia.mjs";

const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : katalogRoboczy("webgpu")); fs.mkdirSync(path.join(WY, "zrzuty"), { recursive: true });
const SCENY = arg("--sceny", "kontrolna,naglowek,biuro,menu-stadion,mapa").split(",");
const PROF = arg("--profile", "desktop-webgpu,desktop-webgl,iphone-webgl,iphone-webgpu,android-slaby").split(",");
const CYKLE = +arg("--cykle", "3"), MS = +arg("--ms", "5000");
const log = (...a) => console.log(...a);

// ——— build harnessu (esbuild, jak studio grafiki) ———
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
const t0b = Date.now();
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: !process.argv.includes("--bez-minify"), sourcemap: process.argv.includes("--bez-minify") ? "inline" : false,
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
log(`harness: ${((Date.now() - t0b) / 1000).toFixed(1)} s, ${(fs.statSync(H + "/harness.js").size / 1048576).toFixed(1)} MB`);

// serwer http (localhost = bezpieczny kontekst — WebGPU go wymaga)
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".bin": "application/octet-stream" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;

const pw = playwright();
const ARG_WEBGPU = ["--enable-unsafe-webgpu", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--use-webgpu-adapter=swiftshader", "--disable-vulkan-surface", "--ignore-gpu-blocklist"];
async function przegladarka(webgpu) {
  // najpierw nowy tryb headless (pełny Chromium — tam jest WebGPU), potem zwykły headless shell
  for (const channel of webgpu ? ["chromium", undefined] : [undefined]) {
    try { const b = await pw.chromium.launch({ headless: true, channel, args: [...ARGUMENTY_GL, ...(webgpu ? ARG_WEBGPU : [])] }); return { b, channel: channel ?? "headless-shell" }; } catch (e) { log("  launch", channel, String(e).slice(0, 120)); }
  }
  throw new Error("brak przeglądarki");
}
const PROFILE_POM = {
  "desktop-webgpu": { u: PROFILE.desktop, tryb: "webgpu", cpu: 1 },
  "desktop-webgl": { u: PROFILE.desktop, tryb: "webgl", cpu: 1 },
  "iphone-webgl": { u: PROFILE.iphone, tryb: "webgl", cpu: 4 },
  "iphone-webgpu": { u: PROFILE.iphone, tryb: "webgpu", cpu: 4 },
  "android-slaby": { u: { ...PROFILE.android, kontekst: { ...PROFILE.android.kontekst, deviceScaleFactor: 2 } }, tryb: "webgl", cpu: 4 },
};

const wyniki = [];
for (const prof of PROF) {
  const P = PROFILE_POM[prof]; if (!P) { log("nieznany profil", prof); continue; }
  const { b, channel } = await przegladarka(P.tryb === "webgpu");
  log(`\n== ${prof} (${b.version()} ${channel})`);
  for (const scena of SCENY) {
    const ctx = await b.newContext(P.u.kontekst); const p = await ctx.newPage();
    const bledy = []; p.on("pageerror", (e) => bledy.push("wyjątek: " + String(e.stack ?? e.message).slice(0, 600))); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
    await p.addInitScript((tryb) => { localStorage.setItem("dz_renderer", tryb); localStorage.setItem("dz_3d", "1"); localStorage.setItem("dz_lekka", "0");
      window.__klatki = []; let o = 0; const f = (t) => { if (o) window.__klatki.push(t - o); o = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }, P.tryb);
    const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");
    if (P.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
    const sonda = { navigatorGpu: false };
    const tStart = Date.now();
    await p.goto(`${URL0}#scena=${scena}&klub=${encodeURIComponent(arg("--klub", "Lech Poznań"))}`);
    Object.assign(sonda, await p.evaluate(async () => { const g = navigator.gpu; if (!g) return { navigatorGpu: false }; try { const a = await g.requestAdapter(); const i = a?.info ?? {}; return { navigatorGpu: true, adapter: a ? [i.vendor, i.architecture, i.description].filter(Boolean).join(" ") || "?" : null, programowy: !!(a?.isFallbackAdapter ?? i.isFallbackAdapter) }; } catch (e) { return { navigatorGpu: true, blad: String(e) }; } }));
    const nazwaWpisu = { kontrolna: "kontrolna", naglowek: "naglowek", biuro: "biuro-trenera", "menu-stadion": "menu-stadion", mapa: "mapa" }[scena];
    const ok = await p.waitForFunction((n) => (window.__dzRenderer?.wpisy ?? []).some((w) => w.nazwa === n && w.klatki > 3), nazwaWpisu, { timeout: 150000 }).then(() => true).catch(() => false);
    const tGotowe = Date.now() - tStart;
    if (!ok) { log(`  ${scena}: brak klatek w 150 s`); await p.screenshot({ path: path.join(WY, "zrzuty", `${prof}_${scena}_BLAD.png`) }).catch(() => {}); wyniki.push({ prof, scena, blad: "brak klatek", bledy: bledy.slice(0, 5), sonda }); await ctx.close(); continue; }
    await p.waitForTimeout(scena === "naglowek" ? 1500 : 3000); // rozgrzanie (shadery, tekstury)
    await p.evaluate(() => { window.__klatki = []; });
    await p.waitForTimeout(MS);
    const czasy = await p.evaluate(() => window.__klatki.slice());
    const st = statyKlatek(czasy, prof.startsWith("desktop") ? 16.7 : 33.3);
    await cdp.send("HeapProfiler.collectGarbage").catch(() => {});
    const met = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    const wpis = await p.evaluate((n) => { const w = (window.__dzRenderer?.wpisy ?? []).filter((x) => x.nazwa === n).pop(); return w ? JSON.parse(JSON.stringify(w)) : null; }, nazwaWpisu);
    const plik = `${prof}_${scena}_${wpis?.tryb ?? "?"}.png`;
    const png = await p.screenshot({ path: path.join(WY, "zrzuty", plik) });
    // średni kolor i rozrzut ZRZUTU (to, co widać): czarna / różowa / pusta scena = błąd; odchylenie ~0 = jednolite tło
    const kolor = await p.evaluate(async (b64) => { const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode(); const t = document.createElement("canvas"); t.width = 48; t.height = 48; const g = t.getContext("2d"); g.drawImage(im, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let r = 0, gg = 0, bb = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; } r /= n; gg /= n; bb /= n; let v = 0; for (let i = 0; i < d.length; i += 4) v += (d[i] - r) ** 2 + (d[i + 1] - gg) ** 2 + (d[i + 2] - bb) ** 2; return { r: Math.round(r), g: Math.round(gg), b: Math.round(bb), odch: Math.round(Math.sqrt(v / n)) }; }, png.toString("base64"));
    // odczyt samego płótna w tej samej klatce co rysowanie (headless nie zawsze składa płótno WebGPU do zrzutu ekranu)
    const plotno = await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { try {
      const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!c) return ok(null);
      const url = c.toDataURL("image/png"); const im = new Image(); im.onload = () => { const t = document.createElement("canvas"); t.width = t.height = 48; const g = t.getContext("2d"); g.drawImage(im, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data; let r = 0, gg = 0, bb = 0, n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; } r /= n; gg /= n; bb /= n; let v = 0; for (let i = 0; i < d.length; i += 4) v += (d[i] - r) ** 2 + (d[i + 1] - gg) ** 2 + (d[i + 2] - bb) ** 2; window.__plotnoUrl = url; ok({ r: Math.round(r), g: Math.round(gg), b: Math.round(bb), odch: Math.round(Math.sqrt(v / n)) }); }; im.onerror = () => ok("blad obrazu"); im.src = url;
    } catch (e) { ok("blad " + e); } })));
    try { const u = await p.evaluate(() => window.__plotnoUrl); if (u?.startsWith("data:image/png")) fs.writeFileSync(path.join(WY, "zrzuty", plik.replace(".png", "_plotno.png")), Buffer.from(u.split(",")[1], "base64")); } catch { /* */ }
    let pamiec = null;
    if (CYKLE > 0) { // wejście/wyjście sceny: sterta po GC przed i po N cyklach
      const sterta = async () => { await cdp.send("HeapProfiler.collectGarbage").catch(() => {}); const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value])); return Math.round(m.JSHeapUsedSize / 1048576); };
      const przed = await sterta();
      for (let i = 0; i < CYKLE; i++) { await p.evaluate(() => window.__harness.ustaw(false)); await p.waitForTimeout(800); await p.evaluate(() => window.__harness.ustaw(true)); await p.waitForTimeout(scena === "mapa" || scena === "menu-stadion" || scena === "biuro" ? 6000 : 3000); }
      await p.evaluate(() => window.__harness.ustaw(false)); await p.waitForTimeout(1500);
      const po = await sterta();
      const zywe = await p.evaluate(() => (window.__dzRenderer?.wpisy ?? []).filter((w) => w.zywy).length);
      pamiec = { przedMB: przed, po3MB: po, wzrostMB: po - przed, zyweRenderery: zywe };
    }
    const w = { prof, scena, przegladarka: `${b.version()} ${channel}`, sonda, tryb: wpis?.tryb, powod: wpis?.powod, przelaczenia: wpis?.przelaczenia, zgodnosc: wpis?.zgodnosc,
      startRendereraMs: wpis?.startMs, pierwszaKlatkaMs: wpis?.pierwszaKlatkaMs, odNawigacjiDoKlatekMs: tGotowe, ...st, stertaMB: Math.round(met.JSHeapUsedSize / 1048576), wezlyDom: met.Nodes, kolor, plotno, pamiec, zrzut: plik, bledy: [...new Set(bledy)].slice(0, 6) };
    wyniki.push(w);
    log(`  ${scena.padEnd(13)} ${String(w.tryb).padEnd(6)} start ${w.startRendereraMs}/${w.pierwszaKlatkaMs} ms · ${w.fps} kl./s p50 ${w.ms_p50} p95 ${w.ms_p95} ms · sterta ${w.stertaMB} MB${pamiec ? ` (cykle ${pamiec.przedMB}→${pamiec.po3MB} MB, żywe ${pamiec.zyweRenderery})` : ""} · kolor ${JSON.stringify(kolor)} płótno ${JSON.stringify(plotno)} · ${w.przelaczenia?.length ? "PRZEJŚCIE: " + w.przelaczenia[0].slice(0, 80) : w.powod?.slice(0, 60)}${bledy.length ? ` · błędy ${bledy.length}` : ""}`);
    await ctx.close();
  }
  await b.close();
}
srv.close();
fs.writeFileSync(path.join(WY, "pomiar.json"), JSON.stringify(wyniki, null, 1));
log(`\nwynik: ${path.join(WY, "pomiar.json")}, zrzuty: ${path.join(WY, "zrzuty")}`);
