#!/usr/bin/env node
// Zrzuty ekranu limitów kadr (Playwright, 390×844, DPR 2 / Android 412×915): wgrywa zapis (przygotujZapis.ts) do IndexedDB
// → „Kontynuuj karierę” → Skład: karta „Zgłoszenie do rozgrywek” (lista A/B, ostrzeżenie, zawodnicy poza listą, zasady)
// → Transfery: skrót karty w panelu rynku.
//   node scripts/kadry-ceny/zrzuty.mjs --url http://localhost:PORT/ --zapis zapis_1.json --wyjscie KATALOG [--prefiks e_] [--android]
// Plik zapisu musi leżeć w katalogu serwowanej strony (zrzuty.sh go tam kopiuje). Build strony tylko przez kolejkę build.lock.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const ZAPIS = arg("--zapis", "zapis.json"); const PRE = arg("--prefiks", "");
const ANDROID = process.argv.includes("--android");
const WY = path.resolve(arg("--wyjscie", "zrzuty-sztab")); fs.mkdirSync(WY, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext(ANDROID
  ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, locale: "pl-PL", isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36" }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" });
const p = await ctx.newPage(); const bledy = [];
p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
let n = 0; const zrzut = async (nazwa) => { await czekaj(800); const f = `${PRE}${String(++n).padStart(2, "0")}_${nazwa}.png`; await p.screenshot({ path: path.join(WY, f) }); console.log("📸", f); };
async function klik(t, o = {}) { const loc = typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t; const el = o.ostatni ? loc.last() : loc.first();
  try { await el.waitFor({ state: "visible", timeout: o.limit ?? 10000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(o.pauza ?? 1200); return true; } catch { console.log("⚠ brak:", typeof t === "string" ? t : "lokator"); return false; } }
async function przy(t, nazwa) { const el = p.getByText(t).last(); try { await el.waitFor({ state: "attached", timeout: 8000 }); await el.evaluate((e) => e.scrollIntoView({ block: "start" })); await zrzut(nazwa); return true; } catch { console.log("⚠ brak sekcji:", t); return false; } }
const zamknijOkna = async () => { for (let i = 0; i < 4; i++) { if (await p.locator('[aria-modal="true"]').count() === 0) break; await p.keyboard.press("Escape"); await czekaj(800); } };

await p.goto(URL, { timeout: 180000 });
const meta = await p.evaluate(async (plik) => {
  localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0");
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
await zamknijOkna();
await klik(p.getByText("Skład", { exact: true }).last(), { pauza: 2500 });
await zrzut("sklad_gora");
await przy("Zgłoszenie do rozgrywek", "zgloszenie");
if (await klik(p.getByText(/Pokaż wszystkich \(/).first(), { limit: 4000 })) await przy("Zgłoszenie do rozgrywek", "zgloszenie_wszyscy");
await p.mouse.wheel(0, 500); await zrzut("zgloszenie_lista");
if (await klik("Zasady zgłoszeń", { dokladnie: true, limit: 4000 })) { await przy("Zgłoszenie do rozgrywek", "zasady"); await p.mouse.wheel(0, 700); await zrzut("zasady_dalej"); }
if (await klik(p.getByText("Do rezerw", { exact: true }).first(), { limit: 3000 })) await przy("Zgłoszenie do rozgrywek", "po_rezerwach");
await zamknijOkna();
await klik(p.getByText("Transfery", { exact: true }).last(), { pauza: 2500 });
await zrzut("transfery");
await przy("Zgłoszenie do rozgrywek", "transfery_zgloszenie");
fs.writeFileSync(path.join(WY, `${PRE}bledy.json`), JSON.stringify([...new Set(bledy)].slice(0, 50), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
