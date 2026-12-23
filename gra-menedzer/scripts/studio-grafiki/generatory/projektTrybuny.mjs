#!/usr/bin/env node
// Studio grafiki — PROJEKT TRYBUNY w prawdziwej grze (szybki build): karta klubu → Rozbudowa stadionu → „Projekt trybuny” →
// duch nowej bryły w 3D (zrzut), plan z góry (zrzut), przeciągnięcie palcem na boisko (czerwony + blokada przetargu), obrót
// dwoma palcami / przyciskiem i „Do boku” (zielony). Wynik: <wy>/NN_*.png + projektTrybuny.json; kod 1 gdy walidacja nie reaguje.
//   node scripts/studio-grafiki/generatory/projektTrybuny.mjs <wyjście> [--klub "Lech Poznań"] [--liga "PKO BP Ekstraklasa"] [--profil iphone|android]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY) { console.error("użycie: projektTrybuny.mjs <wyjście>"); process.exit(2); } fs.mkdirSync(WY, { recursive: true });
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const { PROFILE, licznikRysowania } = await import("../../studio-meczu/urzadzenia.mjs");
const PROF = PROFILE[arg("--profil", "iphone")];
const port = 8600 + Math.floor(Math.random() * 80);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: kat, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ ...PROF.kontekst, deviceScaleFactor: 2, locale: "pl-PL" }); const p = await ctx.newPage(); await p.addInitScript(licznikRysowania);
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms); let nr = 0; const pliki = [];
const zrzut = async (n) => { await czekaj(600); const f = path.join(WY, `${String(++nr).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f, timeout: 180000 }).catch((e) => console.log("  zrzut nieudany", String(e.message).slice(0, 60))); pliki.push(f); console.log("zrzut", path.basename(f)); };
const klik = async (t, o = {}) => { try { const el = (typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t).first(); await el.waitFor({ state: "visible", timeout: o.limit ?? 15000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1000); return true; } catch { console.log("  brak:", String(t)); return false; } };
const tekstOkna = () => p.evaluate(() => { const o = [...document.querySelectorAll('[aria-modal="true"]')].pop(); return (o ?? document.body).innerText; });
await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); }); await p.reload();
await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000);
await klik("Nowa kariera"); await klik(LIGA); await czekaj(800);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›")))) await klik("Wybierz ›");
await p.getByText(/· trener |Pomiń samouczek/).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000); // start kariery bywa wolny na obciążonej maszynie
for (let i = 0; i < 30; i++) { // samouczek wjeżdża z opóźnieniem (obciążona maszyna) — zamykamy, aż zniknie
  const pom = p.getByText("Pomiń samouczek", { exact: true }); const n = await pom.count();
  let wid = false; for (let j = 0; j < n; j++) if (await pom.nth(j).isVisible().catch(() => false)) { wid = true; await pom.nth(j).click({ force: true, timeout: 3000 }).catch(() => {}); }
  if (!wid && (await p.getByText(/· trener /).first().isVisible().catch(() => false)) && i > 4) break; await czekaj(1500);
}
if (!(await klik(p.getByText(/· trener /)))) { await klik("Więcej", { dokladnie: true }); await klik("Mój klub"); }
for (let i = 0; i < 40 && !(await p.getByText("🎨 Projekt trybuny").count()); i++) { await p.mouse.move(195, 600); await p.mouse.wheel(0, 900); await czekaj(1500); } // karta klubu doczytuje sekcje leniwie
if (!(await klik(p.getByText("🎨 Projekt trybuny").last(), { limit: 60000 }))) await p.evaluate(() => { const e = [...document.querySelectorAll("div")].filter((d) => d.textContent?.trim() === "🎨 Projekt trybuny").pop(); (e?.closest("[tabindex]") ?? e)?.click(); }); // obciążona maszyna: klik Playwrighta nie zdąży — klik w DOM
await czekaj(14000);
const wynik = { klub: KLUB };
await zrzut("projekt_3d_duch");
// przewiń okno do sekcji lokalizacji i zrób zrzut 3D z bliska
await p.evaluate(() => { const e = [...document.querySelectorAll("div")].find((d) => d.textContent?.trim() === "Gdzie stanie trybuna"); e?.scrollIntoView({ block: "start" }); }); await czekaj(3000);
await zrzut("projekt_3d_sekcja");
// przeciągnięcie ducha w 3D: dotknięcie środka płótna (duch po wybranej stronie) — sprawdzamy, czy pozycja się zmienia
const c = await p.$('[aria-modal="true"] canvas');
if (c) { const r = await c.boundingBox(); wynik.przed3d = (await tekstOkna()).match(/Koliduje|Za blisko|wchodzi/) ? "kolizja" : "ok"; await p.mouse.move(r.x + r.width / 2, r.y + r.height * 0.62); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.45, { steps: 8 }); await p.mouse.up(); await czekaj(2500); await zrzut("projekt_3d_po_przeciagnieciu"); }
await klik("🗺 Plan z góry"); await czekaj(1500);
await p.evaluate(() => { const e = [...document.querySelectorAll("div")].find((d) => d.textContent?.trim() === "Gdzie stanie trybuna"); e?.scrollIntoView({ block: "start" }); });
await zrzut("projekt_plan_2d");
// przeciągnij palcem na boisko → czerwony i zablokowany przetarg
const plan = p.locator('[aria-label^="Plan działki"]').first(); const pb = await plan.boundingBox().catch(() => null);
if (pb) {
  const s0 = await tekstOkna(); const m = s0.match(/obrót (\d+)°/); wynik.obrotStart = m ? +m[1] : null;
  const odGory = wynik.obrotStart === 180; // duch po stronie −z (góra planu) → ciągniemy w dół, ku boisku; inaczej z dołu w górę
  await p.mouse.move(pb.x + pb.width / 2, pb.y + pb.height * (odGory ? 0.2 : 0.8)); await p.mouse.down(); await p.mouse.move(pb.x + pb.width / 2, pb.y + pb.height * (odGory ? 0.42 : 0.58), { steps: 10 }); await p.mouse.up(); await czekaj(800);
  const t1 = await tekstOkna(); wynik.naBoisku = /wchodzi na boisko|Za blisko|Koliduje/.test(t1); wynik.blokada = /Położenie:/.test(t1);
  await zrzut("projekt_plan_kolizja");
  await klik("🧲 Do boku"); await klik("⟲ 15°"); await czekaj(500);
  const t2 = await tekstOkna(); const m2 = t2.match(/obrót (\d+)°/); wynik.obrotPo = m2 ? +m2[1] : null; wynik.poPrzyciagnieciu = !/wchodzi na boisko|Za blisko/.test(t2);
  await zrzut("projekt_plan_obrot");
}
fs.writeFileSync(path.join(WY, "projektTrybuny.json"), JSON.stringify({ ...wynik, bledy, pliki }, null, 1));
const ok = wynik.naBoisku && wynik.blokada && wynik.poPrzyciagnieciu && wynik.obrotPo !== wynik.obrotStart && !bledy.length;
console.log(`${ok ? "OK" : "BŁĄD"} ${JSON.stringify(wynik)}${bledy.length ? " błędy strony: " + bledy.slice(0, 3).join(" | ") : ""}`);
await b.close(); serwer.kill(); process.exit(ok ? 0 : 1);
