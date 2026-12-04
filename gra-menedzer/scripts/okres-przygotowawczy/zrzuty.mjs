#!/usr/bin/env node
// Zrzuty panelu okresu przygotowawczego (Playwright, 390×844, DPR 2): nowa kariera → pulpit w okresie letnim →
// terminy, plan obciążeń, oferty obozów → wybór obozu i skład → propozycje sparingów → kilka dni → testy i dziennik.
//   node scripts/okres-przygotowawczy/zrzuty.mjs --url http://localhost:PORT/ --wyjscie KATALOG
// Build strony rób przez kolejkę build.lock (patrz zrzuty.sh obok). Bez własnego expo export w katalogach współdzielonych.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const WY = path.resolve(arg("--wyjscie", "zrzuty-okres")); fs.mkdirSync(WY, { recursive: true });
const KLUB = arg("--klub", "Lech Poznań"); const LIGA = arg("--liga", "PKO BP Ekstraklasa");
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
const p = await ctx.newPage(); const bledy = [];
p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
const czekaj = (ms) => p.waitForTimeout(ms);
let n = 0; const zrzut = async (nazwa) => { await czekaj(700); const f = `${String(++n).padStart(2, "0")}_${nazwa}.png`; await p.screenshot({ path: path.join(WY, f) }); console.log("📸", f); };
async function klik(t, o = {}) { const loc = typeof t === "string" ? (o.dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t; const el = o.ostatni ? loc.last() : loc.first();
  try { await el.waitFor({ state: "visible", timeout: o.limit ?? 10000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(o.pauza ?? 1200); return true; } catch { console.log("⚠ brak:", typeof t === "string" ? t : "lokator"); return false; } }
async function przy(t, nazwa) { const el = p.getByText(t).first(); try { await el.waitFor({ state: "attached", timeout: 8000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); await zrzut(nazwa); return true; } catch { console.log("⚠ brak sekcji:", t); return false; } }
p.on("dialog", (d) => d.accept().catch(() => {}));
await p.goto(URL, { timeout: 180000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); });
await p.reload({ timeout: 180000 });
await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 120000 }); await czekaj(2500);
await klik("Nowa kariera"); await klik(LIGA);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›").first()))) await klik("Wybierz ›");
await czekaj(7000);
if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
for (let i = 0; i < 3; i++) { if (await p.locator('[aria-modal="true"]').count() === 0) break; await p.keyboard.press("Escape"); await czekaj(800); }
await zrzut("pulpit_okres");
await przy("📅 Najważniejsze terminy", "terminy_obciazenia");
await przy("⛺ Obóz / zgrupowanie", "oferty_obozow");
// wybór pierwszej oferty zagranicznej (przycisk z kwotą w wierszu oferty z „✈️”)
const oferta = p.locator("div", { hasText: "✈️" }).filter({ hasText: "zł" }).last().getByText(/zł$/).first();
await klik(oferta, { limit: 6000 });
await przy("⛺ Obóz / zgrupowanie", "oboz_wybrany");
await klik(p.getByText(/Skład na obóz/).first(), { limit: 5000 }); await przy("🧳", "sklad_na_oboz"); await klik(p.getByText(/Skład na obóz/).first(), { limit: 5000 });
await przy("🤝 Sparingi", "sparingi_propozycje");
for (let i = 0; i < 2; i++) await klik(p.getByText("✔ Umów").first(), { limit: 4000 });
await przy("🤝 Sparingi", "sparingi_umowione");
for (let d = 0; d < 6; d++) await klik(p.getByText("Dalej ›").first(), { pauza: 2200 });
for (let i = 0; i < 3; i++) { if (await p.locator('[aria-modal="true"]').count() === 0) break; await p.keyboard.press("Escape"); await czekaj(800); }
await zrzut("po_6_dniach");
await przy("🧪 Testy na starcie", "testy");
await przy("🗓 Najbliższe dni", "plan_dni");
await klik(p.getByText(/Rywale z ligi/).first(), { limit: 4000 }); await przy("📰 Rywale z ligi", "rywale_ai");
await przy("📓 Dziennik okresu", "dziennik");
fs.writeFileSync(path.join(WY, "bledy.json"), JSON.stringify([...new Set(bledy)].slice(0, 50), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
