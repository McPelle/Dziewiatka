#!/usr/bin/env node
// Studio grafiki — „Stadion z lotu ptaka” W PRAWDZIWEJ GRZE (szybki build szybki.sh): nowa kariera → wybór klubu → karta
// klubu (WidokKlubu) → sekcja stadionu. Robi zrzut sekcji i sprawdza, czy gra pokazała scenę 3D (canvas z klatkami), a nie zapasowy rysunek
// tła menu (TloStadion: płaska murawa w perspektywie, pasy, jedna postać, bez trybun). Wynik: <wy>/<klub>.png + stadionWGrze.json.
//   node scripts/studio-grafiki/generatory/stadionWGrze.mjs <katalog_wyjścia> [--klub "Lech Poznań"] [--liga "PKO BP Ekstraklasa"] [--profil iphone|android]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY) { console.error("użycie: stadionWGrze.mjs <wyjście> [--klub …]"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const { PROFILE, licznikRysowania } = await import("../../studio-meczu/urzadzenia.mjs");
const PROF = PROFILE[arg("--profil", "iphone")];
const port = 8700 + Math.floor(Math.random() * 80);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ ...PROF.kontekst, deviceScaleFactor: 2, locale: "pl-PL" });
await p.addInitScript(licznikRysowania);
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
const klik = async (t, o = {}) => { try { const el = (typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : t).first(); await el.waitFor({ state: "visible", timeout: o.limit ?? 15000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { console.log("  brak:", t); return false; } };
await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); });
await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000);
await klik("Nowa kariera"); await klik(LIGA); await czekaj(800);
const wiersz = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
if (!(await klik(wiersz.getByText("Wybierz ›")))) await klik("Wybierz ›");
await p.getByText(/· trener |Pomiń samouczek/).first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(2000); // start kariery bywa wolny na obciążonej maszynie
for (let i = 0; i < 30; i++) { // samouczek wjeżdża z opóźnieniem (obciążona maszyna) — zamykamy, aż zniknie
  const pom = p.getByText("Pomiń samouczek", { exact: true }); const n = await pom.count();
  let wid = false; for (let j = 0; j < n; j++) if (await pom.nth(j).isVisible().catch(() => false)) { wid = true; await pom.nth(j).click({ force: true, timeout: 3000 }).catch(() => {}); }
  if (!wid && (await p.getByText(/· trener /).first().isVisible().catch(() => false)) && i > 4) break; await czekaj(1500);
}
if (!(await klik(p.getByText(/· trener /)))) { await klik("Więcej", { dokladnie: true }); await klik("Mój klub"); } // karta klubu na pulpicie → WidokKlubu
await czekaj(+(process.env.CZYTA ?? 35000)); // gracz czyta kartę klubu (> 30 s) zanim przewinie do stadionu — dawniej strażnik startu 3D poddawał się
const nag = p.getByText("Stadion z lotu ptaka").first();
await nag.waitFor({ timeout: 30000 }).catch(() => {}); await nag.scrollIntoViewIfNeeded().catch(() => {});
await p.evaluate(() => { const e = [...document.querySelectorAll("div")].find((d) => d.textContent?.trim().endsWith("Stadion z lotu ptaka")); e?.scrollIntoView({ block: "start" }); });
await czekaj(+(process.env.CZEKAJ ?? 20000));
const wynik = await p.evaluate(() => {
  const n = [...document.querySelectorAll("div")].find((d) => d.textContent?.trim().endsWith("Stadion z lotu ptaka"));
  const sekcja = n?.parentElement; const c = sekcja?.querySelector("canvas"); const svg = sekcja?.querySelector("svg");
  const z = window.__dzZwiedzanie; return { awaria: window.__dzAwaria3D ?? null, canvas: !!c, svg: !!svg && !c, klatki: window.__dzRysowanie?.klatki ?? null, zwiedzanie: !!z, tekst: sekcja?.innerText?.slice(0, 200) };
});
const plik = path.join(WY, `${KLUB.replace(/[^\p{L}\p{N}]+/gu, "_")}.png`);
await p.screenshot({ path: plik });
const ok = wynik.canvas && !wynik.svg;
console.log(`${ok ? "ok  " : "BŁĄD"} ${KLUB}: canvas=${wynik.canvas} zapas2D=${wynik.svg} zwiedzanie=${wynik.zwiedzanie} → ${plik}`);
if (bledy.length) console.log("błędy strony:", bledy.slice(0, 6).join(" | "));
fs.writeFileSync(path.join(WY, "stadionWGrze.json"), JSON.stringify({ klub: KLUB, ...wynik, bledy, plik }, null, 1));
await b.close(); serwer.kill(); process.exit(ok ? 0 : 1);
