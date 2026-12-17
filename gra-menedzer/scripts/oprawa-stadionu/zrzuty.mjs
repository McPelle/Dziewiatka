#!/usr/bin/env node
// GENERATOR ARKUSZA OPRAWY STADIONU (dowolne rozgrywki): zbudujStadion z kontekstem rozgrywek meczu (jak Mecz3D), zrzuty
// z kilku ujęć (kamera TV, wyjście z tunelu, koło środkowe, zza bramki) na profilu iPhone 390×844, DPR 2, i arkusz zbiorczy.
//   node scripts/oprawa-stadionu/zrzuty.mjs <wyjście> [--tylko id1,id2] [--ujecia tv,tunel] [--scenariusz '<json>'] [--lekka]
//   node scripts/oprawa-stadionu/zrzuty.mjs <wyjście> --porownaj <katalog_przed>   → arkusz przed | po
// Wynik: <wyjście>/<id>_<ujęcie>.png, <wyjście>/arkusz.png, <wyjście>/wyniki.json (trójkąty, wywołania, plan oprawy).
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
import { SCENARIUSZE, UJECIA } from "./scenariusze.mjs";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "oprawa_stadionu"); fs.mkdirSync(WY, { recursive: true });
const PRZED = arg("--porownaj");
const tylko = arg("--tylko")?.split(",");
let lista = arg("--scenariusz") ? [JSON.parse(arg("--scenariusz"))] : SCENARIUSZE.filter((x) => !tylko || tylko.includes(x.id));
const UJ = (arg("--ujecia") ?? UJECIA.join(",")).split(",");
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctxOpt = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" };
const wyniki = [];
if (!PRZED) {
  const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
  const stub = { name: "stub", setup(bb) {
    bb.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
    bb.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
    bb.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
    // --zaslepka plik.ts:eksport[,…] — gdy cudzy moduł jest chwilowo w połowie pracy (brak eksportu), zrzuty nadal się budują
    for (const z of (arg("--zaslepka") ?? "").split(",").filter(Boolean)) { const [plik, nazwa] = z.split(":");
      bb.onLoad({ filter: new RegExp(plik.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "$") }, (a) => ({ contents: fs.readFileSync(a.path, "utf8") + `\nexport const ${nazwa}: any = undefined;\n`, loader: "ts" })); }
  } };
  await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
    loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
    jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
  fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root" style="width:390px"></div><script src="harness.js"></script></body></html>');
  for (const sc of lista) {
    const ctx = await b.newContext(ctxOpt); const p = await ctx.newPage();
    const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error" || /Shader Error|Too many attributes/i.test(m.text())) bledy.push(m.text().slice(0, 300)); });
    await p.goto("file://" + H + "/index.html#" + new URLSearchParams({ sc: JSON.stringify(sc), ...(process.argv.includes("--lekka") ? { lekka: "1" } : {}) }).toString());
    try { await p.waitForFunction(() => window.__dzScena3D || window.__dzAwaria3D, null, { timeout: 180000 }); } catch { console.log("brak sceny", sc.id); await ctx.close(); continue; }
    await p.waitForTimeout(5000);
    const info = await p.evaluate(() => { const g = window.__dzScena3D.stad.grupa; const o = g.getObjectByName("oprawaStadionu"); const sp = g.getObjectByName("sponsorzyStadionu");
      return { klub: window.__dzKlub, awaria: window.__dzAwaria3D, plan: o?.userData?.plan ?? null, reklamy: sp?.userData?.plan ?? null }; });
    const wiersz = { ...sc, ...info, bledy, ujecia: {} };
    for (const u of UJ) {
      await p.evaluate((u) => window.__dzUjecie(u), u); await p.waitForTimeout(1200);
      const st = await p.evaluate(() => { const r = window.__dzScena3D.renderer; r.info.autoReset = false; r.info.reset(); r.render(window.__dzScena3D.scena, window.__dzScena3D.cam); const x = { tr: r.info.render.triangles, calls: r.info.render.calls };
        // koszt samej oprawy: ta sama klatka z ukrytą grupą „oprawaStadionu” (bez zmian stadion3d — bandy „§” zostają w jego pasie)
        const o = window.__dzScena3D.stad.grupa.getObjectByName("oprawaStadionu");
        if (o) { o.visible = false; r.info.reset(); r.render(window.__dzScena3D.scena, window.__dzScena3D.cam); x.oprawaTr = x.tr - r.info.render.triangles; x.oprawaCalls = x.calls - r.info.render.calls; o.visible = true; }
        r.info.autoReset = true; return x; });
      await p.locator("canvas").first().screenshot({ path: path.join(WY, `${sc.id}_${u}.png`) });
      wiersz.ujecia[u] = st;
    }
    console.log(`${sc.id.padEnd(12)} ${info.klub?.nazwa} (${info.klub?.liga}) · ` + UJ.map((u) => `${u}: ${Math.round(wiersz.ujecia[u]?.tr / 1000)}k tr/${wiersz.ujecia[u]?.calls} wyw` + (wiersz.ujecia[u]?.oprawaTr != null ? ` (oprawa +${(wiersz.ujecia[u].oprawaTr / 1000).toFixed(1)}k/+${wiersz.ujecia[u].oprawaCalls})` : "")).join(" · ") + (bledy.length ? ` · BŁĘDY ${bledy.length}: ${bledy[0]}` : ""));
    wyniki.push(wiersz); await ctx.close();
  }
  fs.writeFileSync(path.join(WY, "wyniki.json"), JSON.stringify(wyniki, null, 1));
}
// arkusz zbiorczy (albo porównanie przed | po)
const opis = (sc, kat) => { try { const w = JSON.parse(fs.readFileSync(path.join(kat, "wyniki.json"), "utf8")).find((x) => x.id === sc.id); return w; } catch { return null; } };
const wiersze = lista.map((sc) => {
  const po = opis(sc, WY), pr = PRZED ? opis(sc, path.resolve(PRZED)) : null;
  const kom = (kat, u) => fs.existsSync(path.join(kat, `${sc.id}_${u}.png`)) ? `<img src="file://${path.join(kat, `${sc.id}_${u}.png`)}">` : "<div class=pusty></div>";
  const plan = po?.plan; const linie = plan ? [plan.opisRozgrywek, ...(plan.opis ?? [])].filter(Boolean).slice(0, 6) : [];
  const komorki = PRZED ? UJ.map((u) => `<td><div class=para><div><b>przed</b>${kom(path.resolve(PRZED), u)}</div><div><b>po</b>${kom(WY, u)}</div></div></td>`).join("") : UJ.map((u) => `<td>${kom(WY, u)}</td>`).join("");
  return `<tr><th><h3>${sc.tytul ?? sc.id}</h3><p>${po?.klub?.nazwa ?? ""}</p><ul>${linie.map((l) => `<li>${l}</li>`).join("")}</ul></th>${komorki}</tr>`;
}).join("");
const html = `<html><head><meta charset="utf-8"><style>body{background:#0b1622;color:#dde;font:13px Arial;margin:8px}td,th{vertical-align:top;padding:4px}th{width:250px;text-align:left}img{width:${PRZED ? 300 : 390}px;display:block}h3{margin:0 0 4px}ul{padding-left:16px;margin:4px 0}.para{display:flex;gap:4px}.pusty{width:300px;height:186px;background:#222}</style></head><body><table><tr><th></th>${UJ.map((u) => `<th>${u}</th>`).join("")}</tr>${wiersze}</table></body></html>`;
fs.writeFileSync(path.join(WY, PRZED ? "porownanie.html" : "arkusz.html"), html);
const ctx = await b.newContext({ viewport: { width: PRZED ? 2700 : 1900, height: 800 } }); const p = await ctx.newPage();
await p.goto("file://" + path.join(WY, PRZED ? "porownanie.html" : "arkusz.html")); await p.waitForTimeout(1500);
await p.screenshot({ path: path.join(WY, PRZED ? "porownanie.png" : "arkusz.png"), fullPage: true });
await b.close();
console.log("arkusz:", path.join(WY, PRZED ? "porownanie.png" : "arkusz.png"));
