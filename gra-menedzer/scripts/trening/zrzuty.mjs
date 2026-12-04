#!/usr/bin/env node
// Zrzuty centrum treningowego (Playwright, 390×844, DPR 2): wgrywa przygotowany zapis kariery (przygotujZapis.ts)
// do IndexedDB strony → „Kontynuuj karierę” → Więcej › Trening → zakładki Plan / Obciążenia / Raporty / Kadra / Fokus
// i podgląd treningowy zawodnika.
//   node scripts/trening/zrzuty.mjs --url http://localhost:PORT/ --zapis zapis.json --wyjscie KATALOG [--prefiks e]
// Plik zapisu musi leżeć w katalogu serwowanej strony (zrzuty.sh go tam kopiuje). Build strony tylko przez kolejkę build.lock.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const ZAPIS = arg("--zapis", "zapis.json"); const PRE = arg("--prefiks", "");
const WY = path.resolve(arg("--wyjscie", "zrzuty-trening")); fs.mkdirSync(WY, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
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
for (let i = 0; i < 12; i++) { // ekrany po wczytaniu (wiadomości, okna) — zamykamy, aż pojawi się pasek zakładek
  await zamknijOkna();
  if (await p.getByText("Więcej", { exact: true }).last().isVisible().catch(() => false)) break;
  for (const t of ["Pomiń samouczek", "Zamknij", "OK", "Dalej"]) if (await p.getByText(t, { exact: true }).first().isVisible().catch(() => false)) { await klik(t, { dokladnie: true, limit: 2000 }); break; }
  await czekaj(3000);
}
await zrzut("pulpit");
await klik("Więcej", { dokladnie: true, ostatni: true, limit: 30000 });
await klik(p.getByText("Trening", { exact: true }).first(), { pauza: 2000 });
await zrzut("plan_szablon");
await przy("Ten tydzień", "plan_tydzien");
// rozwinięcie wyboru jednostki pierwszego dostępnego dnia
await przy("Przygotowanie do meczu", "przygotowanie_meczu");
await klik("Obciąż.", { dokladnie: true, ostatni: true }); await p.mouse.wheel(0, -5000); await zrzut("obciazenia");
await przy("Tydzień po tygodniu", "obciazenia_wykres");
await przy("Zawodnicy", "obciazenia_zawodnicy");
await klik("Raporty", { dokladnie: true, ostatni: true }); await p.mouse.wheel(0, -5000); await zrzut("raporty_co_trenujemy");
await przy("Raporty asystenta", "raporty_lista");
await klik(p.getByText(/Raport z treningu/).first(), { limit: 5000 }); await przy("Raporty asystenta", "raport_rozwiniety");
await klik("Fokus", { dokladnie: true, ostatni: true }); await p.mouse.wheel(0, -5000); await zrzut("fokus_umiejetnosc");
await przy("Fokus treningu", "fokus_grupowy");
await klik("Kadra", { dokladnie: true, ostatni: true }); await p.mouse.wheel(0, -5000); await zrzut("kadra_plany");
await przy("Mentorzy", "kadra_mentorzy");
await klik(p.getByText(/^Techniczne/).last(), { limit: 4000 }); await przy("Umiejętności i ich ćwiczenia", "kadra_mapa_umiejetnosci");
await klik(p.getByText(/^Osobowość i ukryte/).last(), { limit: 4000 }); await przy("Osobowość i ukryte", "kadra_mapa_ukryte");
await przy("Szkolenie młodzieży", "kadra_szkolenie");
// podgląd treningowy pierwszego zawodnika z planem indywidualnym
await p.getByText(/Plany indywidualne/).first().evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {});
const wiersz = p.locator('[role="button"]').filter({ hasText: /\d/ });
const kandydat = p.getByText(/Plany indywidualne/).first().locator("xpath=ancestor::div[3]").locator('[tabindex="0"]').first();
if (!(await klik(kandydat, { limit: 4000, pauza: 1800 }))) await klik(wiersz.nth(3), { limit: 4000, pauza: 1800 });
await zrzut("podglad_zawodnika");
await przy("Plan indywidualny", "podglad_plan");
await klik(p.getByText(/^Osobowość i ukryte/).last(), { limit: 4000 }); await przy("Plan indywidualny", "podglad_plan_ukryte");
// karta zawodnika: strzałki zmian, „trenowane teraz”, skrót „trenuj tę umiejętność”
if (await klik("Profil zawodnika", { dokladnie: true, limit: 4000, pauza: 2500 })) {
  await przy(/zmiana z ostatnich/, "karta_umiejetnosci");
  await klik(p.getByText(/^(★ )?(Rzuty wolne|Gra na przedpolu)$/).first(), { limit: 4000 });
  await przy(/^(Rzuty wolne|Gra na przedpolu) ·/, "karta_trenuj_umiejetnosc");
  await przy("Mentalne", "karta_mentalne");
  await przy("Osobowość i ukryte", "karta_ukryte");
  await przy("Trening indywidualny", "karta_trening_indywidualny");
}
fs.writeFileSync(path.join(WY, `${PRE}bledy.json`), JSON.stringify([...new Set(bledy)].slice(0, 50), null, 1));
console.log("błędy konsoli:", new Set(bledy).size);
await b.close();
