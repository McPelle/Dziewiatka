#!/usr/bin/env node
// Zrzuty ekranu „Murawa” (Playwright, 390×844, DPR 2): wgrywa przygotowany zapis (przygotujZapis.ts) do IndexedDB strony
// → „Kontynuuj karierę” → Więcej › Murawa → Stan / Koszenie (podgląd 3D i 2D kilku wzorów, stadion 3D z wybranym wzorem)
// / Pielęgnacja / Zima / Licencja / Zaplecze / Historia.
//   node scripts/murawa/zrzuty.mjs --url http://localhost:PORT/ --zapis zapis.json --wyjscie KATALOG [--prefiks e] [--wzory pasy,kola]
// Plik zapisu musi leżeć w katalogu serwowanej strony (zrzuty.sh go tam kopiuje). Build strony tylko przez kolejkę build.lock.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const ZAPIS = arg("--zapis", "zapis.json"); const PRE = arg("--prefiks", "");
const WZORY = arg("--wzory", "ukośne pasy,koła,romby (ukos w dwie strony),pasy wzdłużne,pasy poprzeczne").split(",");
const STADION = arg("--stadion", "1") === "1";
const WY = path.resolve(arg("--wyjscie", "zrzuty-murawa")); fs.mkdirSync(WY, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
const p = await ctx.newPage(); const bledy = [];
p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
let n = 0; const zrzut = async (nazwa) => { await czekaj(800); const f = `${PRE}${String(++n).padStart(2, "0")}_${nazwa}.png`; await p.screenshot({ path: path.join(WY, f) }); console.log("📸", f); };
async function klik(t, o = {}) { const loc = typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t; const el = o.ostatni ? loc.last() : loc.first();
  try { await el.waitFor({ state: "visible", timeout: o.limit ?? 10000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(o.pauza ?? 1200); return true; } catch { console.log("⚠ brak:", typeof t === "string" ? t : "lokator"); return false; } }
async function przy(t, nazwa, o = {}) { const el = o.pierwszy ? p.getByText(t).first() : p.getByText(t).last(); try { await el.waitFor({ state: "attached", timeout: 8000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); if (o.pauza) await czekaj(o.pauza); await zrzut(nazwa); return true; } catch { console.log("⚠ brak sekcji:", t); return false; } }
const zamknijOkna = async () => { for (let i = 0; i < 4; i++) { if (await p.locator('[aria-modal="true"]').count() === 0) break; await p.keyboard.press("Escape"); await czekaj(800); } };

await p.goto(URL, { timeout: 180000 });
const meta = await p.evaluate(async (plik) => {
  localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "1");
  const s = JSON.parse(await (await fetch(plik)).text()); delete s.konferencja; const tekst = JSON.stringify(s); const k = s.kluby[s.mojKlub];
  localStorage.setItem("dz_meta", JSON.stringify({ nazwa: k.nazwa, herb: k.herb, liga: s.ligi[k.poziom - 1]?.nazwa ?? "", sezon: s.sezon }));
  await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(tekst, "menedzer-zapis-1"); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => zle(tx.error); }; r.onerror = () => zle(r.error); });
  return k.nazwa;
}, ZAPIS);
console.log("zapis:", meta);
await p.reload({ timeout: 180000 });
await p.getByText("Kontynuuj karierę").first().waitFor({ state: "visible", timeout: 120000 }); await czekaj(2000);
await klik("Kontynuuj karierę", { pauza: 6000 });
for (let i = 0; i < 15; i++) {
  await zamknijOkna();
  if (await p.getByText("Więcej", { exact: true }).last().isVisible().catch(() => false)) break;
  for (const t of ["Pomiń samouczek", "Zamknij", "OK", "Dalej"]) if (await p.getByText(t, { exact: true }).first().isVisible().catch(() => false)) { await klik(t, { dokladnie: true, limit: 2000 }); break; }
  await czekaj(3000);
}
if (!(await klik("Więcej", { dokladnie: true, ostatni: true, limit: 30000 }))) await zrzut("brak_wiecej");
await klik(p.getByText("Murawa", { exact: true }).first(), { pauza: 3000 });
await zrzut("stan");
await przy("Mapa zużycia", "mapa_zuzycia");
await przy("Prognoza na 14 dni", "prognoza");
await przy("Budżet murawy", "budzet");
// koszenie: podgląd 3D wybranego wzoru, potem kolejne wzory, 2D, stadion 3D
await klik("Koszenie", { dokladnie: true, pauza: 9000 });
await przy("Podgląd", "koszenie_3d", { pierwszy: true, pauza: 3000 });
for (const w of WZORY) {
  if (await klik(p.getByText(w, { exact: true }).first(), { pauza: 2500 })) { await przy("Podgląd", `wzor_3d_${w.split(" ")[0]}_${w.split(" ")[1] ?? ""}`.replace(/[^a-z0-9_ąćęłńóśźż]/gi, ""), { pierwszy: true, pauza: 4000 }); }
}
await przy("Wysokość i częstotliwość", "wysokosc");
await klik(p.getByText("2D", { exact: true }).first(), { pauza: 1500 }); await przy("Podgląd", "wzor_2d", { pierwszy: true });
await klik(p.getByText("szachownica", { exact: true }).first(), { pauza: 1500 }); await przy("Podgląd", "wzor_2d_szachownica", { pierwszy: true });
await klik(p.getByText("kratka", { exact: true }).first(), { pauza: 1500 }); await przy("Podgląd", "wzor_2d_kratka", { pierwszy: true });
if (STADION) {
  for (const w of ["szachownica", "koła"]) {
    await klik(p.getByText(w, { exact: true }).first(), { pauza: 1500 });
    if (await p.getByText("Schowaj stadion").count()) await klik("Schowaj stadion", { pauza: 1500 });
    await klik("🏟 Zobacz na stadionie 3D", { pauza: 30000 });
    const pl = p.getByText("Schowaj stadion").first(); await pl.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {});
    await czekaj(12000); await zrzut(`stadion_3d_${w === "koła" ? "kola" : w}`);
    if (await klik("Z lotu ptaka", { dokladnie: true, pauza: 9000 })) { await pl.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut(`stadion_3d_${w === "koła" ? "kola" : w}_z_gory`); }
    if (await klik("Trybuna główna", { dokladnie: true, pauza: 9000 })) { await pl.evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {}); await zrzut(`stadion_3d_${w === "koła" ? "kola" : w}_trybuna`); }
  }
}
await klik("Pielęgnacja", { dokladnie: true }); await przy("Plan pielęgnacji", "pielegnacja"); await przy("Zabiegi", "zabiegi", { pierwszy: true }); await przy("Kalendarz zabiegów", "kalendarz");
await klik("Zima", { dokladnie: true }); await przy("Podgrzewanie murawy", "zima");
await klik("Licencja", { dokladnie: true }); await przy("Kryteria murawy", "licencja"); await przy("Oceny po meczach", "oceny");
await klik("Zaplecze", { dokladnie: true }); await przy("Greenkeeper", "greenkeeper", { pierwszy: true }); await przy("Sprzęt", "sprzet", { pierwszy: true }); await przy("Projekty i przetargi", "projekty");
await klik("Historia", { dokladnie: true }); await przy("Murawa w czasie", "historia");
fs.writeFileSync(path.join(WY, `${PRE}bledy.json`), JSON.stringify([...new Set(bledy)].slice(0, 50), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
