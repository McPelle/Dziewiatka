#!/usr/bin/env node
// Zrzuty klubów europejskich (Playwright, iPhone 390×844 DPR 2 / --android Pixel 7): zapis z przygotujZapis.ts (dzień meczu
// pucharowego) → Więcej › Puchar: karta rywala → podgląd (Skład, Sztab, Stadion, Stroje, Dane) → Europejskie puchary (herby, faza
// ligowa: dotknięcie klubu → podgląd) → mecz (przedmeczówka, stroje, Mecz3D).
//   node scripts/kluby-europejskie/zrzuty.mjs --url http://localhost:PORT/ --zapis zapis_1.json --wyjscie KATALOG [--prefiks a_] [--klub "Real Madryt"] [--android]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const ZAPIS = arg("--zapis", "zapis.json"); const PRE = arg("--prefiks", ""); const KLUB = arg("--klub", "");
const ANDROID = process.argv.includes("--android"); const MECZ = !process.argv.includes("--bez-meczu");
const WY = path.resolve(arg("--wyjscie", "zrzuty-euro")); fs.mkdirSync(WY, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext(ANDROID
  ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, locale: "pl-PL", isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" });
const p = await ctx.newPage(); const bledy = [];
p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
let n = 0; const zrzut = async (nazwa) => { await czekaj(900); const f = `${PRE}${String(++n).padStart(2, "0")}_${nazwa}.png`; await p.screenshot({ path: path.join(WY, f) }); console.log("📸", f); };
async function klik(t, o = {}) { const loc = typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t; const el = o.ostatni ? loc.last() : loc.first();
  try { await el.waitFor({ state: "visible", timeout: o.limit ?? 10000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(o.pauza ?? 1200); return true; } catch { console.log("⚠ brak:", typeof t === "string" ? t : "lokator"); return false; } }
async function przy(t, nazwa, o = {}) { const el = o.pierwszy ? p.getByText(t, { exact: !!o.dokladnie }).first() : p.getByText(t, { exact: !!o.dokladnie }).last(); try { await el.waitFor({ state: "attached", timeout: 10000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); await zrzut(nazwa); return true; } catch { console.log("⚠ brak sekcji:", t); return false; } }
const zamknijOkna = async () => { for (let i = 0; i < 4; i++) { if (await p.locator('[aria-modal="true"]').count() === 0) break; await p.keyboard.press("Escape"); await czekaj(800); } };

await p.goto(URL, { timeout: 180000 });
const meta = await p.evaluate(async (plik) => {
  localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0");
  const tekst = await (await fetch(plik)).text(); const s = JSON.parse(tekst); const k = s.kluby[s.mojKlub];
  localStorage.setItem("dz_meta", JSON.stringify({ nazwa: k.nazwa, herb: k.herb, liga: s.ligi[k.poziom - 1]?.nazwa ?? "", sezon: s.sezon }));
  await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(tekst, "menedzer-zapis-1"); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => zle(tx.error); }; r.onerror = () => zle(r.error); });
  return k.nazwa;
}, ZAPIS);
console.log("zapis:", meta);
await p.reload({ timeout: 180000 });
await p.getByText("Kontynuuj karierę").first().waitFor({ state: "visible", timeout: 120000 }); await czekaj(2000);
await klik("Kontynuuj karierę", { pauza: 6000 });
for (let i = 0; i < 12; i++) {
  await zamknijOkna();
  if (await p.getByText("Więcej", { exact: true }).last().isVisible().catch(() => false)) break;
  for (const t of ["Pomiń samouczek", "Zamknij", "OK", "Dalej"]) if (await p.getByText(t, { exact: true }).first().isVisible().catch(() => false)) { await klik(t, { dokladnie: true, limit: 2000 }); break; }
  await czekaj(3000);
}
await zrzut("pulpit");
await klik("Więcej", { dokladnie: true, ostatni: true, limit: 30000 });
await klik(p.getByText("Puchar", { exact: true }).first(), { pauza: 3000 });
await przy("Najbliższy rywal", "puchar_rywal");
if (await klik("skład ›", { dokladnie: true, pauza: 5000 })) {
  await przy("Skład", "podglad_sklad", { dokladnie: true });
  await p.mouse.wheel(0, 600); await zrzut("podglad_sklad_dalej");
  for (const [z, nazwa] of [["Sztab", "podglad_sztab"], ["Stadion", "podglad_stadion"], ["Stroje", "podglad_stroje"], ["Dane", "podglad_dane"]]) {
    if (await klik(p.getByText(z, { exact: true }).last(), { pauza: 3500 })) { await przy(z, nazwa, { dokladnie: true }); await p.mouse.wheel(0, 500); await zrzut(nazwa + "_dalej"); }
  }
  await klik("zwiń", { dokladnie: true });
}
// Europejskie puchary: eliminacje (pary z herbami), faza ligowa (herby, dotknięcie klubu → podgląd)
if (await klik(p.getByText(/Europejskie puchary/).first(), { pauza: 5000 })) {
  if (await klik("Eliminacje", { dokladnie: true, pauza: 2500 })) await zrzut("uefa_eliminacje");
  if (await klik("Faza ligowa", { dokladnie: true, pauza: 2500 })) {
    await zrzut("uefa_faza_ligowa");
    if (KLUB && await klik(p.getByText(new RegExp("^" + KLUB)).first(), { pauza: 6000 })) { await zrzut("uefa_podglad_" + KLUB.replace(/\W+/g, "_")); await p.mouse.wheel(0, 500); await zrzut("uefa_podglad_dalej"); }
  }
  await zamknijOkna(); await klik("✕", { dokladnie: true, limit: 3000 });
}
// mecz pucharowy: przedmeczówka (stroje, składy) → mecz
if (MECZ) {
  await zamknijOkna();
  for (const t of ["Pulpit", "Start", "Klub"]) if (await klik(t, { dokladnie: true, ostatni: true, limit: 3000 })) break;
  for (const t of ["Graj mecz", "Rozegraj mecz", "Zagraj", "Mecz", "Dalej"]) if (await klik(t, { dokladnie: true, limit: 4000, pauza: 5000 })) break;
  await zrzut("przed_meczem");
  await p.mouse.wheel(0, 700); await zrzut("przed_meczem_dalej");
  for (const t of ["Stroje", "Komplety"]) if (await klik(t, { dokladnie: true, limit: 3000, pauza: 2500 })) { await zrzut("przed_meczem_stroje"); break; }
  for (const t of ["Rozpocznij mecz", "Na boisko", "Wyjdź na boisko", "Start meczu", "Graj"]) if (await klik(t, { dokladnie: true, limit: 4000, pauza: 12000 })) break;
  await zrzut("mecz_1"); await czekaj(8000); await zrzut("mecz_2"); await czekaj(10000); await zrzut("mecz_3");
}
fs.writeFileSync(path.join(WY, `${PRE}bledy.json`), JSON.stringify([...new Set(bledy)].slice(0, 50), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
