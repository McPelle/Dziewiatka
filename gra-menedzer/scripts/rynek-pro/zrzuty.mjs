#!/usr/bin/env node
// Studio grafiki — zrzuty modułu transferów (iPhone 390×844, dpr 2, dotyk): profil własnego zawodnika (akcje transferowe,
// arkusze Sprzedaj / Wypożycz / Lista / Rozwiąż), profil cudzego zawodnika (Złóż ofertę / Wypożycz / Obserwuj / Wymiana),
// zakładka Transfery (panel przepisów rynku). Do porównań PRZED/PO: scripts/studio-grafiki/generatory/porownanie.mjs.
//   bash scripts/studio-grafiki/szybki.sh <build>   # szybki build esbuild
//   node scripts/rynek-pro/zrzuty.mjs <build> <wyjście> [--klub "Lech Poznań"] [--liga "PKO BP Ekstraklasa"] [--android] [--etapy wlasny,transfery,obcy]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const [KAT, WY] = process.argv.slice(2); if (!KAT || !WY) { console.error("użycie: zrzuty.mjs <build> <wyjście>"); process.exit(2); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa"), WOJ = arg("--woj", "");
const ANDROID = process.argv.includes("--android");
const ETAPY = arg("--etapy", "wlasny,transfery,obcy").split(","); // na słabej / obciążonej maszynie: osobne uruchomienia (--etapy obcy)
fs.mkdirSync(WY, { recursive: true });
const port = 9100 + Math.floor(Math.random() * 200);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] });
const p = await b.newPage(ANDROID
  ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, locale: "pl-PL", userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pl-PL", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
await p.addInitScript(() => { window.__dzPomiar = true; });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
const pliki = [];
async function zrzut(n) { await czekaj(600); const f = path.join(WY, `${n}.png`); await p.screenshot({ path: f, timeout: 120000 }); pliki.push(f); console.log("📸", n); }
async function klik(t, { dokladnie = false, limit = 6000, ostatni = false } = {}) {
  const loc = typeof t === "string" ? (dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t;
  for (let proba = 0; proba < 2; proba++) { // przy obciążonej maszynie (równoległe tsc) kliknięcie bywa wolne — druga próba
    try { const el = ostatni ? loc.last() : loc.first(); await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 12000 }); await czekaj(1000); return true; }
    catch { await czekaj(1500); }
  }
  console.log("  ⚠ brak:", typeof t === "string" ? t : "lokator"); return false;
}
async function przewin(n, ile = 3) {
  await zrzut(n);
  for (let i = 1; i < ile; i++) {
    const ok = await p.evaluate(() => { const k = [...document.querySelectorAll("div")].filter((e) => { const cs = getComputedStyle(e); return (cs.overflowY === "auto" || cs.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200; });
      const okna = [...document.querySelectorAll('[aria-modal="true"]')]; const kor = okna[okna.length - 1];
      const w = (kor ? k.filter((e) => kor.contains(e)) : k).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
      if (!w) return false; const s = w.scrollTop; w.scrollTop = s + w.clientHeight * 0.85; return w.scrollTop > s + 5; });
    if (!ok) break; await zrzut(`${n}_${i + 1}`);
  }
}
async function doTekstu(t) { // przewiń najwyższe okno do tekstu
  return p.evaluate((t) => { const el = [...document.querySelectorAll("div,span")].reverse().find((e) => e.childElementCount === 0 && (e.textContent || "").includes(t)); if (!el) return false; el.scrollIntoView({ block: "start" }); return true; }, t);
}
const zamknij = async () => { await p.keyboard.press("Escape"); await czekaj(700); };

await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); });
await p.reload();
for (let i = 0; i < 60; i++) { if (/Nowa kariera/.test((await p.textContent("body").catch(() => "")) || "")) break; await czekaj(2000); } // jak audyt.mjs — na obciążonej maszynie menu 3D ładuje się długo
await czekaj(3000);
for (let i = 0; i < 4 && !(await p.getByText(LIGA).count().catch(() => 0)); i++) { await klik("Nowa kariera", { ostatni: true, limit: 15000 }); await czekaj(2000); }
if (WOJ) await klik(WOJ, { dokladnie: true });
await klik(LIGA); await czekaj(800);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›")))) await klik("Wybierz ›");
await czekaj(5000);
if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
// 1) profil własnego zawodnika
if (ETAPY.includes("wlasny")) await klik("Skład", { dokladnie: true }); await czekaj(1200);
const cel = !ETAPY.includes("wlasny") ? null : await p.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].filter((e) => { const t = e.innerText || ""; const r = e.getBoundingClientRect(); return r.top > 120 && r.height > 30 && r.height < 120 && /\b(BR|ŚO|LO|PO|ŚP|ŚPD|ŚPO|LP|PP|N|LS|PS)\b/.test(t); })[3];
  if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 }; });
if (cel) {
  await p.mouse.click(cel.x, cel.y); await czekaj(3000);
  await zrzut("profil_wlasny_gora");
  if (await doTekstu("Transfery i kontrakt")) { await czekaj(500); await zrzut("profil_wlasny_transfery"); }
  else { await przewin("profil_wlasny", 6); }
  for (const [t, n] of [["Sprzedaj", "arkusz_sprzedaj"], ["Wypożycz", "arkusz_wypozycz"], ["Lista transferowa", "arkusz_lista"], ["Rozwiąż", "arkusz_rozwiaz"], ["Przedłuż", "arkusz_przedluz"]]) {
    if (await doTekstu("Transfery i kontrakt")) {
      const ok = await klik(p.locator('[role="button"]').filter({ hasText: new RegExp(`^\\S*\\s*${t}`) }), { limit: 2500 });
      if (ok) { await czekaj(800); await przewin(n, 2); await zamknij(); }
    }
  }
  await zamknij();
}
// 2) zakładka Transfery + profil cudzego
if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
await klik("Transfery", { dokladnie: true }); await czekaj(1500);
if (ETAPY.includes("transfery")) await przewin("transfery", 3);
await p.evaluate(() => document.querySelectorAll("div").forEach((e) => { if (e.scrollTop > 0) e.scrollTop = 0; }));
if (ETAPY.includes("obcy") && await klik("Z klubów", { limit: 3000 })) {
  await czekaj(800);
  if (await klik(p.getByText("ⓘ"), { limit: 4000 })) {
    await czekaj(2500); await zrzut("profil_obcy_gora");
    if (await doTekstu("Transfery i kontrakt")) { await czekaj(400); await zrzut("profil_obcy_transfery"); }
    for (const [t, n] of [["Wypożycz", "arkusz_obcy_wypozycz"], ["Wymiana", "arkusz_obcy_wymiana"]]) {
      if (await doTekstu("Transfery i kontrakt")) { const ok = await klik(p.locator('[role="button"]').filter({ hasText: new RegExp(`^\\S*\\s*${t}`) }), { limit: 2500 }); if (ok) { await przewin(n, 2); await zamknij(); } }
    }
  }
}
await b.close(); serwer.kill();
console.log(`✔ ${pliki.length} zrzutów → ${WY}` + (bledy.length ? `\nBŁĘDY STRONY (${bledy.length}): ` + bledy.slice(0, 5).join(" | ") : "\nbez błędów strony"));
