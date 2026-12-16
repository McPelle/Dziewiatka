#!/usr/bin/env node
// Łatka 1.12 — zrzuty kreatorów (lekko: esbuild + react-native-web + Chromium SwiftShader, bez buildu web gry).
//   node scripts/latka112/zrzuty.mjs <swiat.json> <katalog wyjścia> [--urzadzenia iphone,pixel,szeroki]
// Kreator zawodnika z podglądem na żywo (przed/po zmianie twarzy i getr, 3 kąty), napis na koszulce w 360°, kreator menedżera
// (strój na ławkę), tworzenie klubu (dopisanie w klasie B / zastąpienie w klasie A). Statystyki podmian postaci: staty.json.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const [SWIAT, OUT] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
fs.mkdirSync(OUT, { recursive: true });
const URZ = {
  iphone: { w: 390, h: 844, dpr: 2, mob: true, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
  pixel: { w: 412, h: 915, dpr: 2, mob: true, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" },
  szeroki: { w: 1280, h: 800, dpr: 1, mob: false, ua: undefined },
};

// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "_build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(TU, "harnessKreatory.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx", ".mp3": "empty", ".wav": "empty", ".ogg": "empty" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.copyFileSync(SWIAT, path.join(BUD, "swiat.json"));
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harnessKreatory.js"></script></body></html>`);

const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const bledy = [], staty = {};
const czekaj3d = (p) => p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 240000 });
const podmiany = (p) => p.evaluate(() => window.__stroj360?.staty?.podmiany ?? 0);
const poPodmianie = async (p, n0) => { await p.waitForFunction((n) => (window.__stroj360?.staty?.podmiany ?? 0) > n, n0, { timeout: 120000 }).catch(() => bledy.push("brak podmiany postaci")); await p.waitForTimeout(1200); };
/** kąt w stopniach (jak __stroj360.ustaw) */
const ustaw = async (p, kat, zoom = 1) => { await p.evaluate(([k, z]) => window.__stroj360.ustaw(k, z), [kat, zoom]); await p.waitForTimeout(1300); };
const klik = async (p, t) => { const l = p.getByText(t, { exact: true }).first(); if (await l.count()) await l.click(); else bledy.push(`brak „${t}”`); };
const klikEt = async (p, t) => { const l = p.getByLabel(t, { exact: true }).first(); if (await l.count()) await l.click(); else bledy.push(`brak etykiety „${t}”`); };

const tylko = arg("--tylko", ""); // np. --tylko klub (zawodnik|menedzer|klub)
try {
  for (const u of (arg("--urzadzenia", "iphone,pixel,szeroki")).split(",")) {
    const U = URZ[u];
    const ctx = await b.newContext({ viewport: { width: U.w, height: U.h }, deviceScaleFactor: U.dpr, userAgent: U.ua, isMobile: U.mob, hasTouch: U.mob });
    const strona = async (ekran) => { const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${u}/${ekran}: ${e.message}`)); await p.goto(`http://127.0.0.1:${port}/index.html?ekran=${ekran}`); return p; };
    const zrzut = (p, n) => p.screenshot({ path: path.join(OUT, `${u}_${n}.png`) });
    // ——— kreator zawodnika: przed/po (twarz + getry), 3 kąty ———
    if (!tylko || tylko === "zawodnik") { const p = await strona("zawodnik"); await czekaj3d(p);
      for (const [k, n] of [[0, "przod"], [90, "bok"], [180, "tyl"]]) { await ustaw(p, k); await zrzut(p, `zawodnik_przed_${n}`); }
      if (u === "szeroki") { await p.close(); await ctx.close(); continue; }
      let n0 = await podmiany(p); const t0 = Date.now();
      await klik(p, "🙂 Losuj twarz"); await poPodmianie(p, n0);
      staty[`${u}_twarz_ms`] = await p.evaluate(() => window.__stroj360.staty.msPodmiany); staty[`${u}_twarz_odczuwalne_ms`] = Date.now() - t0;
      await klik(p, "Sprzęt"); n0 = await podmiany(p); await klikEt(p, "Getry: opuszczone"); await poPodmianie(p, n0);
      staty[`${u}_getry_ms`] = await p.evaluate(() => window.__stroj360.staty.msPodmiany); staty[`${u}_getry_zPamieci`] = await p.evaluate(() => window.__stroj360.staty.zPamieci);
      for (const [k, n] of [[0, "przod"], [90, "bok"], [180, "tyl"]]) { await ustaw(p, k); await zrzut(p, `zawodnik_po_${n}`); }
      await ustaw(p, 25, 2.6); await zrzut(p, "zawodnik_po_getry_zblizenie");
      // napis: pseudonim → plecy, obrót 360°
      await klik(p, "Pseudonim"); await p.getByLabel("Treść napisu").fill("KUBA"); await p.waitForTimeout(600);
      n0 = await podmiany(p); await poPodmianie(p, n0 - 1); await p.waitForTimeout(2500);
      await zrzut(p, "napis_wybor_plecy");
      for (const [k, n] of [[135, "135"], [180, "180"], [225, "225"]]) { await ustaw(p, k, 1.4); await zrzut(p, `napis_360_${n}`); }
      staty[`${u}_podmian`] = await podmiany(p);
      await p.close(); }
    // ——— kreator menedżera ———
    if (!tylko || tylko === "menedzer") { const p = await strona("menedzer"); await p.waitForTimeout(1500);
      await zrzut(p, "menedzer_dane"); await klik(p, "Dalej ›"); await p.waitForTimeout(1500); await zrzut(p, "menedzer_twarz");
      await klik(p, "Dalej ›"); await czekaj3d(p); await ustaw(p, 20); await zrzut(p, "menedzer_wyglad");
      await klik(p, "Ławka"); let n0 = await podmiany(p); await klik(p, "Garnitur"); await poPodmianie(p, n0);
      n0 = await podmiany(p); await klik(p, "Czapka zimowa"); await poPodmianie(p, n0);
      n0 = await podmiany(p); await klik(p, "Zawsze szalik"); await poPodmianie(p, n0);
      n0 = await podmiany(p); await klik(p, "Mróz −8°"); await poPodmianie(p, n0);
      await ustaw(p, 20); await zrzut(p, "menedzer_lawka_garnitur"); await ustaw(p, 160); await zrzut(p, "menedzer_lawka_tyl");
      // czapka zimowa z bliska: przód i tył (zoom na głowę)
      for (const [k, n] of [[0, "przod"], [180, "tyl"]]) { await p.evaluate(([kk]) => { const w = window.__stroj360.widok(); w.ustaw((kk * Math.PI) / 180, 3.2); w.cy = w.wysP * 0.9; w.budz(); }, [k]); await p.waitForTimeout(1300); await zrzut(p, `menedzer_czapka_${n}`); }
      n0 = await podmiany(p); await klik(p, "Dres klubowy"); await klik(p, "Lato 18°"); await poPodmianie(p, n0); await p.waitForTimeout(1500); await ustaw(p, 20); await zrzut(p, "menedzer_lawka_dres");
      await klik(p, "Dalej ›"); await p.waitForTimeout(1200); await zrzut(p, "menedzer_licencja");
      await p.close(); }
    // ——— tworzenie klubu: dopisanie w B, zastąpienie w A ———
    for (const e of !tylko || tylko === "klub" ? ["klubB", "klubA"] : []) {
      const p = await strona(e); await p.waitForTimeout(1500);
      await p.getByText("Wybierz", { exact: true }).first().click(); await p.waitForTimeout(800); await zrzut(p, `${e}_liga`);
      await klik(p, "Dalej ›"); await p.waitForTimeout(800); await zrzut(p, `${e}_formalnosci`);
      const l = p.getByText("Droga do pierwszego meczu").first(); if (await l.count()) { await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await zrzut(p, `${e}_formalnosci_koszty`); }
      await p.close();
    }
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
fs.writeFileSync(path.join(OUT, "staty.json"), JSON.stringify({ staty, bledy }, null, 2));
console.log(JSON.stringify({ staty, bledy }, null, 2));
