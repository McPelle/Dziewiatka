#!/usr/bin/env node
// 2.2.0 UBIÓR: strój Z BLISKA w prawdziwym meczu 3D (MeczGrany3D z hakami ubioru) — 11 × 11, hala, plaża; mały kadr, ~1 min na scenę.
//   node scripts/stroje3d/meczStroje.mjs <nazwa> --scena mecz|futsal|plaza [--hash "pogoda=deszcz&minuta=60"] [--kto zaw,br,sedzia,lawka] [--sek 4] [--kadry przod,tyl,nogi,lydka,glowa,czolo,skron,tv]
// Wynik: $ZRZUTY_DIR/stroje3d/<nazwa>/<scena>_<rola><n>_<kadr>.jpg. Klatka stoi (window.__klatka = 0) — kadry tej samej chwili.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import * as esbuild from "esbuild";
import { ARGUMENTY_GL, playwright } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2]?.startsWith("--") ? "teraz" : process.argv[2] ?? "teraz", SC = arg("--scena", "mecz"), T0 = Date.now(), czas = () => ((Date.now() - T0) / 1000).toFixed(0) + " s";
const OUT = path.join(process.env.ZRZUTY_DIR || path.join(GRA, "scripts/regresja/robocze"), "stroje3d", nazwa), H = path.join(OUT, "strona_" + SC); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) { b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" })); b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" })); } };
await esbuild.build({ entryPoints: [path.join(GRA, SC === "mecz" ? "scripts/mecz3d/harness.tsx" : "scripts/futsalPlaza3d/harnessHali.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]", define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body>');
if (!fs.existsSync(H + "/3d")) fs.symlinkSync(GRA + "/public3d", H + "/3d");
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p0 = path.join(H, decodeURIComponent(q.url.split(/[?#]/)[0])), p = p0.includes("/3d/basis/") && !fs.existsSync(p0) ? path.join(GRA, "node_modules/three/examples/jsm/libs/basis", path.basename(p0)) : p0, /* dekoder tekstur dokłada dopiero budowa strony */ f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const b = await playwright().chromium.launch({ args: ARGUMENTY_GL }), p = await (await b.newContext({ viewport: { width: +arg("--szer", "420"), height: +arg("--wys", "420") }, deviceScaleFactor: 1 })).newPage(), bledy = [];
p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_profil", "sredni"); localStorage.setItem("dz_lekka", "0"); });
const hash = arg("--hash", ""); console.log("build", czas());
try {
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html#${SC === "mecz" ? `widzowie=${arg("--widzowie", "0")}&` : `hala=${SC}&`}tempo=1&profil=${arg("--urzadzenie", "iphone17promax")}&${hash}`);
  await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 150000 }); console.log("scena", czas()); await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" }); // sam obraz 3D, bez przycisków
  await p.evaluate(() => { window.__klatka = 0.2; }); await p.waitForTimeout(1000 * +arg("--sek", "4")); await p.evaluate(() => { window.__klatka = 0; });
  if (arg("--przed")) console.log(await p.evaluate(fs.readFileSync(arg("--przed"), "utf8"))); // skrypt przed kadrami (diagnostyka)
  const kto = arg("--kto", "zaw,br,sedzia").split(","), KADRY = { przod: [1, 1.05, 0.9, 3.0, 40], tyl: [-1, 1.05, 0.9, 3.0, 40], bok: [1, 1.05, 0.9, 3.0, 40, 1.57], nogi: [1, 0.5, 0.35, 1.5, 38], rece: [1, 1.1, 0.95, 1.7, 36], pas: [1, 1.05, 0.98, 1.25, 38], glowa: [1, 1.7, 1.66, 0.9, 32], stopy: [1, 0.35, 0.1, 1.1, 34], lydka: [1, 0.42, 0.36, 1.0, 36, 0.75], czolo: [1, 1.74, 1.68, 1.5, 15, -0.3], skron: [1, 1.78, 1.68, 1.5, 15, 1.1] };
  const cele = await p.evaluate(({ kto, ile }) => { const r = window.__rdzen, o = []; for (const sd of [0, 1]) { const c = [...r.o.ciala.values()].filter((x) => x.sd === sd);
    if (kto.includes("zaw")) c.filter((x) => !x.bramkarz).slice(0, ile).forEach((x) => o.push(["zaw", x.id])); if (kto.includes("br")) c.filter((x) => x.bramkarz).forEach((x) => o.push(["br", x.id])); }
    if (kto.includes("sedzia") && r.o.sedziowie) [...r.o.sedziowie.keys()].slice(0, 2).forEach((k) => o.push(["sedzia", k])); return o; }, { kto, ile: +arg("--ile", "1") });
  const kadry = arg("--kadry", "przod,tyl").split(","); let n = 0;
  if (kadry.includes("tv")) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${SC}_tv.jpg`), type: "jpeg", quality: 85 }); }
  for (const [rola, id] of cele) { n++; for (const k of kadry) { const K = KADRY[k]; if (!K) continue;
    const ok = await p.evaluate(({ id, rola, K }) => { const r = window.__rdzen, c = rola === "sedzia" ? r.o.sedziowie.get(id) : r.o.ciala.get(id), g = rola === "sedzia" ? null : r.narz.postacie?.get(id)?.g; if (!c) return false;
      const x = g ? g.position.x : c.p[0], z = g ? g.position.z : c.p[1], a = g ? g.rotation.y : Math.atan2((c.h ?? [1, 0])[0], (c.h ?? [1, 0])[1]), s = Math.sin(a + (K[5] ?? 0.35)) * K[0] * K[3], q = Math.cos(a + (K[5] ?? 0.35)) * K[0] * K[3], y = g ? g.position.y : 0;
      r.narz.kamera = { poz: [x + s, y + K[1], z + q], cel: [x, y + K[2], z], fov: K[4] }; return true; }, { id, rola, K });
    if (!ok) continue; await p.waitForTimeout(+arg("--pauza", "700")); await p.screenshot({ path: path.join(OUT, `${SC}_${rola}${n}_${k}.jpg`), type: "jpeg", quality: 88 }); } }
  if (kto.includes("lawka")) for (const sd of [0, 1]) { const ok = await p.evaluate((sd) => { const r = window.__rdzen; let l = null; let k = [...r.narz.postacie.values()][0].g; while (k.parent) k = k.parent; k.traverse((x) => { if (x.name === "rezerwowi-fp") l = x; }); if (!l?.children.length) return 0;
      const L = l.children.filter((c) => Math.sign(c.position.x) === (sd ? 1 : -1)), x = L.reduce((a, c) => a + c.position.x, 0) / Math.max(1, L.length), z = L[0].position.z; r.narz.kamera = { poz: [x - 1, 1.5, z - 4.2], cel: [x, 0.7, z], fov: 48 }; return L.length; }, sd); console.log("ławka", sd, ok); if (ok) { await p.waitForTimeout(1200); await p.screenshot({ path: path.join(OUT, `${SC}_lawka${sd}.jpg`), type: "jpeg", quality: 88 }); } }
  // --kamery plik.js: skrypt zwraca listę { nazwa, poz, cel, fov } — zdjęcie z każdej (osoby poza boiskiem: ławka, sztab, służby)
  if (arg("--kamery")) for (const k of await p.evaluate(fs.readFileSync(arg("--kamery"), "utf8"))) { await p.evaluate((k) => { window.__rdzen.narz.kamera = k; }, k); await p.waitForTimeout(+arg("--pauza", "2500")); await p.screenshot({ path: path.join(OUT, `${SC}_${k.nazwa}.jpg`), type: "jpeg", quality: 90 }); }
  if (arg("--skrypt")) console.log(await p.evaluate(fs.readFileSync(arg("--skrypt"), "utf8"))); if (arg("--skrypt")) { await p.screenshot({ path: path.join(OUT, `${SC}_skrypt.jpg`), type: "jpeg", quality: 90 }); await p.evaluate(() => { window.__rdzen.narz.kamera = null; }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, `${SC}_skrypt_tv.jpg`), type: "jpeg", quality: 90 }); }
} catch (e) { console.log("BŁĄD", String(e).split("\n")[0]); process.exitCode = 1; }
console.log("koniec", czas(), bledy.length ? "BŁĘDY " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów"); await b.close(); srv.close();
