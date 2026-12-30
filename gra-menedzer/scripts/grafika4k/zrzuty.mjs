#!/usr/bin/env node
// Stałe ujęcia do porównań „przed / po” (grafika 4K). Scena: scripts/mecz3d/harness.tsx (prawdziwy MeczGrany3D, Lech – Cracovia).
//   node scripts/grafika4k/zrzuty.mjs --wyj <katalog> [--sceny dzien,noc,deszcz,snieg] [--ujecia tv,twarz,...] [--bez-budowy] [--okno 1600x900]
// Harness budowany raz do $TMPDIR/grafika4k-harness (--bez-budowy: ponowne użycie). Każda scena = osobna strona; kamera stała (narz.kamera).
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
import { SCENY, UJECIA } from "./ujecia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WYJ = path.resolve(arg("--wyj", "/tmp/grafika4k")); fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", process.env.HARNESS || "grafika4k-harness"); fs.mkdirSync(H, { recursive: true });
const [szer, wys] = arg("--okno", "1600x900").split("x").map(Number), JAKOSC = +arg("--jakosc", "82");
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + " s", ...a);
export async function buduj(wejscie = path.join(TU, "../mecz3d/harness.tsx"), wyj = H + "/harness.js") {
  const stub = { name: "stub", setup(b) {
    b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
    b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" })); } };
  // SILNIK2=1: łatki i most nowego silnika (public3d/mecz3d-nowy) — ta sama rozgrywka co na stronie gry (wślizgi, silniki hali i plaży)
  process.env.MECZ_BEZ ??= "src/ui/futsalPlaza/odbicieParkietu.ts"; // ta łatka jest już w źródle gry (2.2.0)
  const plugins = [stub]; if (process.env.SILNIK2 && fs.existsSync(GRA + "/public3d/mecz3d-nowy/narzedzia/wtyczka.mjs")) plugins.unshift((await import(GRA + "/public3d/mecz3d-nowy/narzedzia/wtyczka.mjs")).wtyczka);
  await esbuild.build({ entryPoints: [wejscie], bundle: true, outfile: wyj, format: "iife", plugins, nodePaths: [GRA + "/node_modules"],
    loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
    define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: false, jsx: "automatic", charset: "utf8", logLevel: "error",
    resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
  fs.writeFileSync(path.dirname(wyj) + "/index.html", `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="${path.basename(wyj)}"></script></body></html>`);
  if (!fs.existsSync(path.dirname(wyj) + "/3d")) fs.symlinkSync(GRA + "/public3d", path.dirname(wyj) + "/3d");
}
export async function serwer(kat = H) {
  const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf", ".ktx2": "image/ktx2", ".wasm": "application/wasm" };
  const srv = http.createServer((q, r) => { const sc = decodeURIComponent(q.url.split("?")[0].split("#")[0]), p = sc.startsWith("/3d/basis/") ? path.join(GRA, "node_modules/three/examples/jsm/libs/basis", path.basename(sc)) : path.join(kat, sc), f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : null;
    if (!f && path.extname(p)) { r.writeHead(404); return r.end(); } const g = f ?? path.join(kat, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(g)] ?? "application/octet-stream" }); fs.createReadStream(g).pipe(r); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); return { url: `http://127.0.0.1:${srv.address().port}/index.html`, zamknij: () => srv.close() };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (!process.argv.includes("--bez-budowy") || !fs.existsSync(H + "/harness.js")) { await buduj(); log("zbudowano"); }
  const srv = await serwer(), pw = playwright(), b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
  const wybS = arg("--sceny", "dzien").split(","), wybU = arg("--ujecia", "").split(",").filter(Boolean);
  await Promise.all(wybS.map(async (nS) => {
    const sc = SCENY[nS]; if (!sc) throw new Error("nieznana scena " + nS);
    const c = await b.newContext({ viewport: { width: szer, height: wys }, deviceScaleFactor: 1 }), p = await c.newPage(), bledy = [];
    p.on("pageerror", (e) => bledy.push("wyjątek: " + (e.stack ?? String(e)).slice(0, 400))); p.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load/.test(m.text())) bledy.push(m.text().slice(0, 300)); });
    await p.addInitScript((st) => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_fps", "0"); if (/szczebel=4/.test(location.hash)) localStorage.setItem("dz_profil", "ultra"); if (st) localStorage.setItem("dz_studio", JSON.stringify(st)); /* rysowanie programowe wykrywa się jako „słaby” — ujęcia poziomu wysokiego z profilem 4K */ window.__klatka = 1 / 24; }, sc.studio ?? null);
    await p.goto(srv.url + "#" + sc.hash + (process.env.HASH ?? ""));
    await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 600000 }); log(nS, "scena gotowa");
    const poklatkach = (n) => p.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    await poklatkach(sc.klatki ?? 24); await p.evaluate(() => { window.__klatka = 0; }); await poklatkach(2);
    for (const [nU, u] of Object.entries(UJECIA)) {
      if (wybU.length && !wybU.includes(nU)) continue; if (u.sceny && !u.sceny.includes(nS) && !wybU.includes(nU)) continue;
      try {
        await p.evaluate((kod) => { const k = new Function("r", "T", "return (" + kod + ")(r, T)")(window.__rdzen); window.__rdzen.narz.kamera = k ?? null; }, u.kamera.toString());
        await poklatkach(u.klatki ?? 4);
        await p.evaluate((h) => { const el = document.querySelectorAll('[data-testid]'); for (const e of el) if (/tabelka|minimapa|galka|przyciski|znacznik/.test(e.getAttribute("data-testid"))) e.style.visibility = h ? "" : "hidden"; }, !!u.hud);
        const f = path.join(WYJ, `${nS}_${nU}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: JAKOSC, timeout: 120000 }); log(nS, nU, (fs.statSync(f).size / 1024).toFixed(0) + " kB");
        if (process.argv.includes("--hdr")) { // bufor HDR kadru do kalibracji krzywej i barw (scripts/grafika4k/krzywa.py)
          const b64 = await p.evaluate(() => { const L = window.__rdzen.narz.lancuch; if (!L) return null; const { w, h, d } = L.odczytHDR(), u = new Uint8Array(d.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return [w, h, btoa(s), L.korekta.uniforms.uEksp.value]; });
          if (b64) { fs.writeFileSync(path.join(WYJ, `${nS}_${nU}.hdr`), Buffer.from(b64[2], "base64")); fs.writeFileSync(path.join(WYJ, `${nS}_${nU}.json`), JSON.stringify({ w: b64[0], h: b64[1], eksp: b64[3] })); } }
      } catch (e) { log(nS, nU, "BŁĄD", String(e).slice(0, 300)); }
    }
    log(nS, "pomiar", JSON.stringify(await p.evaluate(() => window.__rdzen.narz.pomiar)));
    if (bledy.length) log(nS, "BŁĘDY strony:", [...new Set(bledy)].slice(0, 6)); await c.close();
  }));
  await b.close(); srv.zamknij();
}
