// stała strona sceny: polecenia z katalogu --cmd (pliki .js: funkcja async (p, narz)), wynik w pliku .out
import fs from "node:fs"; import path from "node:path"; import { buduj, serwer } from "../zrzuty.mjs"; import { playwright, ARGUMENTY_GL } from "../../studio-meczu/urzadzenia.mjs";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }; const TU = path.dirname(new URL(import.meta.url).pathname), t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + " s", ...a);
const fp = process.argv.includes("--fp"), H = path.join(process.env.TMPDIR, (fp ? "ew1-fp" : "ew1-m") + arg("--hz", "")), CMD = arg("--cmd"), WYJ = arg("--wyj"); fs.mkdirSync(H, { recursive: true }); fs.mkdirSync(CMD, { recursive: true }); fs.mkdirSync(WYJ, { recursive: true });
if (!fs.existsSync(H + "/harness.js") || process.argv.includes("--buduj")) { await buduj(path.join(TU, fp ? "../../futsalPlaza3d/harnessHali.tsx" : "../../mecz3d/harness.tsx"), H + "/harness.js"); log("zbudowano"); }
const srv = await serwer(H), b = await playwright().chromium.launch({ headless: true, args: ARGUMENTY_GL }), c = await b.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(600000);
p.on("pageerror", (e) => log("BŁĄD strony", String(e).slice(0, 300)));
await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_fps", "0"); localStorage.setItem("dz_profil", "ultra"); });
await p.goto(srv.url + "#" + arg("--hash")); await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 600000 }); log("scena gotowa");
await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" });
const pok = (n) => p.evaluate((n) => new Promise((ok) => { let i = 0; const f = () => (++i >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
await pok(+arg("--klatki", "10")); await p.evaluate(() => { window.__klatka = 0; }); log("gotowe do pracy"); let okno = "320x180";
const rozmiar = async (w, h, n = 3) => { if (`${w}x${h}` !== okno) { await p.setViewportSize({ width: w, height: h }); okno = `${w}x${h}`; await pok(n); } };
const N = { p, pok, rozmiar, log, scenka: async (kod, krok = 12) => { await rozmiar(320, 180); await p.evaluate((kod) => { const st = window.__scenka; if (st?.dod) for (const D of st.dod) D.p.g.removeFromParent(); window.__scenka = new Function("r", "h", "K", "return (" + kod + ")")(window.__rdzen, window.__ster, [...window.__rdzen.narz.postacie.keys()]); window.__klatka = 0.05; }, kod); await pok(krok); await p.evaluate(() => { window.__klatka = 0; }); },
  zdj: async (nazwa, w, h, poz, cel, fov, n = 3) => { await rozmiar(w, h); await p.evaluate((k) => { window.__rdzen.narz.kamera = k; }, { poz, cel, fov }); await pok(n); const f = path.join(WYJ, nazwa); await p.screenshot(/png$/.test(f) ? { path: f, type: "png" } : { path: f, type: "jpeg", quality: 90 }); log("zdjęcie", nazwa); } };
for (;;) { const l = fs.readdirSync(CMD).filter((f) => f.endsWith(".js")).sort(); if (!l.length) { await new Promise((ok) => setTimeout(ok, 700)); continue; }
  const f = path.join(CMD, l[0]), kod = fs.readFileSync(f, "utf8"); let w; const tz = Date.now(); try { if (l[0].startsWith("koniec")) { fs.unlinkSync(f); break; } w = await new (Object.getPrototypeOf(async function () {}).constructor)("N", kod)(N); w = "OK " + (typeof w === "string" ? w : JSON.stringify(w ?? null)); } catch (e) { w = "BŁĄD " + String(e.stack ?? e).slice(0, 900); }
  fs.unlinkSync(f); fs.writeFileSync(f.replace(/\.js$/, ".out"), `${((Date.now() - tz) / 1000).toFixed(1)} s ${w}\n`); log(l[0], w.slice(0, 200)); }
await b.close(); srv.zamknij(); process.exit(0);
