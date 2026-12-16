#!/usr/bin/env node
// Łatka 1.15 — zrzuty telefonu 390×844 z prawdziwymi zasobami (esbuild jak studio grafiki, bez expo export):
//   1. karta sztabu (prawdziwy świat), 2. wywiad 3D (zawodnik przy stole konferencji), 3. rozmowa z trenerem 3D,
//   4. szybki mecz 3D — zbliżenie na plecy zawodnika (napis nad numerem, numer, naszywki).
//   node scripts/latka115/zrzuty.mjs <katalog_budowy> <prefiks_png> [--bez-budowy] [--tylko-mecz | --bez-meczu]
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, playwright, serwer, szybkiMecz, zrzutPlotna } from "../studio-meczu/urzadzenia.mjs";

const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BUD = path.resolve(process.argv[2]), PRE = path.resolve(process.argv[3]);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
if (!process.argv.includes("--bez-budowy")) {
  fs.rmSync(BUD, { recursive: true, force: true }); fs.mkdirSync(BUD, { recursive: true });
  const P = "scripts/studio-grafiki/podglad";
  execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), ["scripts/latka115/podglad.tsx", "--bundle", "--format=iife", `--outdir=${BUD}`, "--asset-names=a/[name]-[hash]",
    `--alias:react-native=./${P}/react-native.ts`, `--alias:expo-status-bar=./${P}/expo-status-bar.tsx`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
    "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.mp3=file", "--loader:.ogg=file", "--loader:.glb=file", "--loader:.ttf=file",
    "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
    "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error", "--minify"], { cwd: GRA, stdio: "inherit" });
  if (fs.existsSync(path.join(GRA, "public3d"))) fs.cpSync(path.join(GRA, "public3d"), path.join(BUD, "3d"), { recursive: true });
  fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{height:100%;margin:0;background:#070c14}body{overflow:hidden}#root{display:flex}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
  log("zbudowano", BUD);
}
const { chromium } = playwright();
const srv = await serwer(BUD);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const pr = PROFILE.iphone;
const strona = async (url, przed) => {
  const ctx = await b.newContext({ ...pr.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
  if (przed) await p.addInitScript(przed);
  await p.goto(srv.url + url, { timeout: 180000 });
  return { p, ctx, bledy };
};
const wyniki = {};
// 1–3: sceny podglądu
for (const [sc, czekaj, akcja] of process.argv.includes("--tylko-mecz") ? [] : [["sztab", 6000, null], ["wywiad", 14000, "Dziękuję drużynie. Bez podań kolegów nie byłoby tych goli, ale tak — to był dobry wieczór."], ["rozmowa", 13000, null]]) {
  const { p, ctx, bledy } = await strona(`?scena=${sc}`);
  await p.waitForTimeout(czekaj);
  if (akcja) { await p.evaluate((t) => window.__l115?.odpowiedz(t), akcja); await p.waitForTimeout(1800); }
  const f = `${PRE}_${sc === "sztab" ? "karta_sztabu" : sc === "wywiad" ? "konferencja3d_wywiad" : "rozmowa3d"}.png`;
  await p.screenshot({ path: f }); log("📸", f, bledy.length ? `błędy: ${bledy.join(" | ")}` : "");
  wyniki[sc] = { plik: f, bledy };
  await ctx.close();
}
// 4: mecz 3D — zbliżenie na plecy zawodnika (--bez-meczu: tylko sceny 1–3)
if (!process.argv.includes("--bez-meczu")) {
  const { p, ctx, bledy } = await strona("", () => { localStorage.setItem("dz_studio", JSON.stringify({ tv: true, jakosc: 2 })); localStorage.setItem("dz_samouczek", "1"); });
  const okM = await szybkiMecz(p, { log }).catch(async (e) => { log("szybki mecz:", String(e).slice(0, 160)); await p.screenshot({ path: `${PRE}_dbg.png` }).catch(() => {}); return false; });
  for (const t of ["Pomiń", "Rozpocznij mecz"]) { await p.getByText(t).first().click({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(2500); }
  await p.getByText("Pomiń").first().click({ timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(8000);
  // wyjście drużyn i ceremonia przed gwizdkiem trwają — cieszynka (zbliżenie pleców) działa dopiero w grze
  for (let i = 0; i < 12; i++) { const gra = await p.evaluate(() => !/Wyjście|wychodzą|ceremoni/i.test(document.body.innerText) && /\b[1-9]\d?'/.test(document.body.innerText)).catch(() => false); if (gra) break; await p.waitForTimeout(5000); }
  let f = null;
  if (okM) {
    // cieszynka „nazwisko” (strzelec pokazuje napis na plecach) z kamerą zawodnika — plecy z napisem nad numerem
    for (let i = 0; i < 2; i++) {
      const kto = await p.evaluate(() => window.__studio.cieszynka(0, "nazwisko", true)).catch(() => null);
      log("cieszynka:", kto);
      for (const [n, ms] of [["a", 1500], ["b", 1200], ["c", 1200]]) { await p.waitForTimeout(ms); const g = `${PRE}_mecz3d_napis_${i}${n}.png`; await p.screenshot({ path: g, timeout: 90000 }).catch(() => zrzutPlotna(p, g)); f = f ?? g; }
      await p.waitForTimeout(4000);
    }
  }
  log("📸 mecz 3D", f, okM ? "" : "brak sceny", bledy.length ? `błędy: ${bledy.slice(0, 3).join(" | ")}` : "");
  wyniki.mecz = { plik: f, bledy };
  await ctx.close();
}
await b.close(); srv.zamknij();
console.log(JSON.stringify(wyniki, null, 1));
