#!/usr/bin/env node
// Zrzuty „Realizm meczu i transmisji” (Playwright, 390×844, DPR 2): szybki mecz Ekstraklasa (śnieg) i klasa B (deszcz) —
// karta oprawy + plansza składów przed gwizdkiem, belka TV na obrazie 3D, po meczu analiza: strzały/xG, przebieg xG,
// heatmapy drużyny i zawodnika, skróty z odtworzeniem 2D.
//   node scripts/realizm-meczu/zrzuty.mjs --url http://localhost:PORT/ --wyjscie KATALOG
// Build strony wyłącznie przez kolejkę build.lock (zrzuty.sh obok).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const WY = path.resolve(arg("--wyjscie", "zrzuty-realizm")); fs.mkdirSync(WY, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const bledy = [];
const SCEN = [
  { id: "ekstraklasa_snieg", liga: "PKO BP Ekstraklasa", dom: "Lech Poznań", gosc: "Legia Warszawa", warunki: { pogoda: "snieg", noc: true } },
  { id: "klasaB_deszcz", woj: "Śląskie", ligaWzor: /^Klasa B/, warunki: { pogoda: "deszcz", noc: false } },
];
for (const sc of SCEN) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => bledy.push(`${sc.id}: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error") bledy.push(`${sc.id}: ${m.text().slice(0, 200)}`); });
  p.on("dialog", (d) => d.accept().catch(() => {}));
  const czekaj = (ms) => p.waitForTimeout(ms);
  let n = 0; const zrzut = async (nazwa) => { await czekaj(800); const f = `${sc.id}_${String(++n).padStart(2, "0")}_${nazwa}.png`; await p.screenshot({ path: path.join(WY, f) }); console.log("📸", f); };
  async function klik(t, o = {}) { const loc = typeof t === "string" || t instanceof RegExp ? p.getByText(t, o.dokladnie ? { exact: true } : undefined) : t; const el = o.ostatni ? loc.last() : loc.first();
    try { await el.waitFor({ state: "visible", timeout: o.limit ?? 15000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); try { await el.click({ timeout: 5000 }); } catch { const r = await el.boundingBox(); if (r) await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); } await czekaj(o.pauza ?? 1200); return true; } catch { console.log("⚠ brak:", String(t)); return false; } }
  async function przy(t, nazwa) { const el = p.getByText(t).first(); try { await el.waitFor({ state: "attached", timeout: 10000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); await zrzut(nazwa); return true; } catch { console.log("⚠ brak przy:", t); return false; } }
  await p.goto(URL, { timeout: 180000 });
  await p.evaluate((w) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_zrzuty_warunki", JSON.stringify(w)); }, sc.warunki);
  await p.reload({ timeout: 180000 });
  await p.getByText("Szybki mecz").first().waitFor({ state: "visible", timeout: 120000 }); await czekaj(2500);
  await klik("Szybki mecz");
  if (sc.woj) await klik(sc.woj, { dokladnie: true });
  if (sc.liga) await klik(sc.liga);
  else await klik(sc.ligaWzor);
  await czekaj(1500);
  if (sc.dom) { await klik(sc.dom, { dokladnie: true }); await klik(sc.gosc, { dokladnie: true }); }
  else { const kl = p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }); await klik(kl.nth(0)); await klik(kl.nth(1)); }
  (await klik("Graj mecz", { dokladnie: true })) || (await klik("▶ Graj mecz", { dokladnie: true })); await czekaj(8000);
  if (await klik("Zasymuluj przedmecz", { limit: 20000 })) await czekaj(5000);
  await przy("🏟 Oprawa meczu", "oprawa_meczu");
  await przy("SKŁADY", "plansza_skladow");
  await klik("Rozpocznij mecz", { limit: 40000 }); await czekaj(9000);
  const pl = await p.evaluate(() => { const r = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
  if (pl) { await p.mouse.click(pl.x, pl.y); await czekaj(4000); }
  await klik("TV", { dokladnie: false }); await czekaj(9000);
  await p.evaluate(() => window.scrollTo(0, 0)); await zrzut("belka_tv_3d");
  await klik("📝 Relacja"); await przy("📝 Relacja", "relacja_start");
  await klik("⏭⏭ Dograj do końca", { limit: 20000 }); await czekaj(6000);
  await przy("📝 Relacja", "relacja_koniec");
  await klik("📊 Statystyki"); await czekaj(1500);
  await przy("Analiza: strzały, xG, heatmapy, skróty", "analiza_strzaly");
  for (const [t, nz] of [["📈 Przebieg xG", "przebieg_xg"], ["🔥 Heatmapa drużyny", "heatmapa_druzyny"], ["👤 Heatmapa zawodnika", "heatmapa_zawodnika"], [/^📽 Skróty \(/, "skroty"]]) {
    await klik(t); await przy("Analiza: strzały, xG, heatmapy, skróty", nz);
  }
  if (await klik("▶ 2D", { limit: 5000 })) { await czekaj(1200); await przy("Analiza: strzały, xG, heatmapy, skróty", "skrot_2d"); }
  await ctx.close();
}
fs.writeFileSync(path.join(WY, "bledy.json"), JSON.stringify([...new Set(bledy)].slice(0, 60), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
