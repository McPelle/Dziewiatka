// Próbka renderów „Stadionu z lotu ptaka” (emulacja iPhone'a, Playwright/Chromium) + heurystyka obrazu.
// node scripts/stadiony/audyt_widoku/render.mjs <katalog_harnessu> <katalog_zrzutów> <lista.json> [prefiks]
// lista.json: [{ "klub": "...", "miasto": "...", "woj": "...", "poziom": 4, "poj": 7500, "kolejka": 0, "moj": 1 }]
// Heurystyka (dolne 75% kadru = teren): biało-szara pustka > 35% / blada scena (jasne, mało nasycone piksele) > 45% albo zieleń < 18% (poza zimą ze śniegiem) albo czerń → BŁĄD.
import { readFileSync, writeFileSync } from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT ?? "/opt/node-tools/node_modules/playwright");
const [H, OUT, LISTA, PREF = "po"] = process.argv.slice(2);
const lista = JSON.parse(readFileSync(LISTA, "utf8"));
const start = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let b = await start();
const wyniki = [];
for (const k of lista) for (let proba = 0; proba < 3; proba++) try {
  if (!b.isConnected()) b = await start();
  // iPhone 13 (UA, dotyk, ekran 390×664); DPR 2 = tyle, ile gra i tak używa w podglądzie klubu (mniej pamięci niż 3)
  const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { const O = Date; const t = new O("2026-12-03T12:30:00").getTime(); globalThis.Date = class extends O { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }; });
  const p = await ctx.newPage(); const err = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 160)); });
  const hash = new URLSearchParams(Object.entries(k).map(([a, v]) => [a, String(v)])).toString();
  await p.goto("file://" + H + "/index.html#" + hash);
  let ok = true; try { await p.waitForSelector("canvas", { timeout: 60000 }); } catch { ok = false; }
  await p.waitForTimeout(+(process.env.CZEKAJ ?? 14000));
  const plik = `${OUT}/${PREF}_${k.klub.replace(/[^\p{L}\p{N}]+/gu, "_")}.png`;
  const el = ok ? await p.$("canvas") : null;
  const buf = el ? await el.screenshot({ path: plik }) : await p.screenshot({ path: plik });
  const st = await p.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const y0 = Math.floor(img.height * 0.25), d = g.getImageData(0, y0, img.width, img.height - y0).data;
    let n = 0, bialo = 0, blado = 0, ziel = 0, jas = 0;
    for (let i = 0; i < d.length; i += 16) { const r = d[i], gg = d[i + 1], bb = d[i + 2], mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb); n++; jas += (r + gg + bb) / 3;
      if (mn > 165 && mx - mn < 24) bialo++; if (mn > 140 && mx - mn < 50) blado++; if (gg > r * 1.05 && gg > bb * 1.1 && gg > 55) ziel++; }
    return { bialo: bialo / n, blado: blado / n, ziel: ziel / n, jas: jas / n };
  }, buf.toString("base64"));
  const bledy = [];
  if (!ok) bledy.push("brak canvasu 3D");
  if (st.jas < 12) bledy.push("czarny obraz");
  if (st.bialo > 0.35 || (st.blado > 0.45 && !k.zima)) bledy.push(`biało-szara/blada scena ${(Math.max(st.bialo, st.blado) * 100).toFixed(0)}%`); // śnieg/mgła/blada murawa (zgłoszenie z telefonu)
  if (st.ziel < 0.18 && !k.zima) bledy.push(`mało zieleni ${(st.ziel * 100).toFixed(0)}%`);
  if (err.length) bledy.push("błędy konsoli: " + err.slice(0, 2).join(" | "));
  const w = { ...k, plik, bialo: +st.bialo.toFixed(3), blado: +st.blado.toFixed(3), ziel: +st.ziel.toFixed(3), jas: Math.round(st.jas), bledy };
  wyniki.push(w); console.log(`${bledy.length ? "BŁĄD" : "ok  "} ${k.klub} [${k.woj ?? ""} poz.${k.poziom}] blado ${(st.blado * 100).toFixed(0)}% ziel ${(st.ziel * 100).toFixed(0)}% ${bledy.join("; ")}`);
  await ctx.close();
  break;
} catch (e) { console.log(`ponawiam ${k.klub}: ${String(e.message ?? e).slice(0, 80)}`); try { await b.close(); } catch { /* */ } b = await start(); }
await b.close();
writeFileSync(`${OUT}/${PREF}_render.json`, JSON.stringify(wyniki, null, 1));
const zle = wyniki.filter((w) => w.bledy.length).length;
console.log(`\nRENDER: ${wyniki.length} klubów, z błędami obrazu: ${zle}`);
process.exitCode = zle ? 1 : 0;
