#!/usr/bin/env node
// Paczka P16 (pkt 3) — Stadion 3D „Mój klub” po przepięciu na wspólną fabrykę scen: zrzuty sekcji „Stadion z lotu ptaka”
// w prawdziwej grze (szybki build: scripts/studio-grafiki/szybki.sh) i sprawdzenie zachowania zwiedzania PRAWDZIWYMI zdarzeniami:
// kółko myszy (przybliżanie), przeciąganie (obrót), gotowe ujęcie, pora dnia (Wieczór — reflektory), Spacer, pełny ekran.
//   node scripts/paczka-p16/stadion.mjs <wyjście> --katalog <szybki build> [--profil iphone|android] [--klub "Lech Poznań"]
// Wynik: <wy>/<profil>_<krok>.png + <profil>_stadion.json (kamera po każdym kroku, pora, liczba płócien, błędy strony).
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: stadion.mjs <wyjście> --katalog <build>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const kat = arg("--katalog"), PROFIL = arg("--profil", "iphone"), KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const { PROFILE, licznikRysowania } = await import("../studio-meczu/urzadzenia.mjs");
const PROF = PROFILE[PROFIL];
const port = 8700 + Math.floor(Math.random() * 80);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ ...PROF.kontekst, deviceScaleFactor: 2, locale: "pl-PL" });
await p.addInitScript(licznikRysowania);
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
const klik = async (t, o = {}) => { try { const el = (typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t).first(); await el.waitFor({ state: "visible", timeout: o.limit ?? 15000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { return false; } };
await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); });
await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000);
await klik("Nowa kariera"); await klik(LIGA); await czekaj(800);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›")))) await klik("Wybierz ›");
await p.getByText(/· trener |Pomiń samouczek/).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000);
for (let i = 0; i < 30; i++) {
  const pom = p.getByText("Pomiń samouczek", { exact: true }); const n = await pom.count();
  let wid = false; for (let j = 0; j < n; j++) if (await pom.nth(j).isVisible().catch(() => false)) { wid = true; await pom.nth(j).click({ force: true, timeout: 3000 }).catch(() => {}); }
  if (!wid && (await p.getByText(/· trener /).first().isVisible().catch(() => false)) && i > 4) break; await czekaj(1500);
}
if (!(await klik(p.getByText(/· trener /)))) { await klik("Więcej", { dokladnie: true }); await klik("Mój klub"); }
await czekaj(3000);
await p.evaluate(() => { const e = [...document.querySelectorAll("div")].find((d) => d.textContent?.trim().endsWith("Stadion z lotu ptaka")); e?.scrollIntoView({ block: "start" }); });
await p.waitForFunction(() => !!window.__dzZwiedzanie, null, { timeout: 90000 }).catch(() => {});
await czekaj(+(process.env.CZEKAJ ?? 15000));
const stan = () => p.evaluate(() => { const s = window.__dzScena3D, z = window.__dzZwiedzanie; const c = s?.cam?.position;
  return { kamera: c ? [c.x, c.y, c.z].map((v) => +v.toFixed(1)) : null, pora: z?.aktualnaPora?.() ?? null, info: z?.info?.() ?? null, awaria: window.__dzAwaria3D ?? null,
    plotna: document.querySelectorAll("canvas").length, klatki: window.__dzRysowanie?.klatki ?? null }; });
const plotno = async () => { const h = await p.evaluateHandle(() => window.__dzScena3D?.renderer?.domElement); return h.asElement(); };
const sekcja = async () => { const h = await p.evaluateHandle(() => { const c = window.__dzScena3D?.renderer?.domElement; let e = c; for (let i = 0; i < 3 && e?.parentElement; i++) e = e.parentElement; return e; }); return h.asElement(); };
const wynik = { profil: PROFIL, kroki: {} };
const zrzut = async (nazwa, cala = false) => { await czekaj(2500); wynik.kroki[nazwa] = await stan();
  const f = path.join(WY, `${PROFIL}_${nazwa}.png`); const s = cala ? null : await sekcja(); if (s) await s.screenshot({ path: f }).catch(() => p.screenshot({ path: f })); else await p.screenshot({ path: f }); };
await zrzut("start");
const c = await plotno(); const bb = c ? await c.boundingBox() : null;
if (bb) {
  const sx = bb.x + bb.width / 2, sy = bb.y + bb.height / 2;
  await p.mouse.move(sx, sy); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, -240); await czekaj(150); } await zrzut("kolko_przybliz");
  await p.mouse.move(sx, sy); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(sx + i * 12, sy); await czekaj(30); } await p.mouse.up(); await zrzut("obrot");
}
wynik.ujecie = await p.evaluate(() => window.__dzZwiedzanie?.ujecia?.[1]?.nazwa ?? null);
if (wynik.ujecie) await p.getByText(wynik.ujecie, { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await czekaj(2500); await zrzut("ujecie");
for (let i = 0; i < 3 && (await stan()).pora !== "wieczor"; i++) { await p.getByText(/^.?\s?(Dzień|Wieczór|Noc|Świt)$/).first().click({ timeout: 5000 }).catch(() => {}); await czekaj(800); }
await zrzut("wieczor");
await p.getByText("Spacer", { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await czekaj(2500); await zrzut("spacer");
await p.getByText("✕ Koniec spaceru", { exact: true }).first().click({ timeout: 5000 }).catch(() => {});
await p.getByText("⛶", { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await zrzut("pelny", true);
await p.getByText("✕", { exact: true }).first().click({ timeout: 5000 }).catch(() => {}); await zrzut("po_pelnym");
wynik.bledy = bledy;
fs.writeFileSync(path.join(WY, `${PROFIL}_stadion.json`), JSON.stringify(wynik, null, 1));
console.log(PROFIL, JSON.stringify(Object.fromEntries(Object.entries(wynik.kroki).map(([k, v]) => [k, [v.kamera, v.pora, v.plotna, v.awaria]]))), "błędy:", bledy.length, bledy.slice(0, 3).join(" | "));
await b.close(); serwer.kill(); process.exit(0);
