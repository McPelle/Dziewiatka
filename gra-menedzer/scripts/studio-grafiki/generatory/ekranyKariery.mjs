#!/usr/bin/env node
// Generator studia grafiki — EKRANY KARIERY do porównań przed/po: start kariery (bez samouczka), sześć zakładek i wybrane
// ekrany „Więcej” (arkusze i ekrany pełne). Stałe nazwy plików → generatory/porownanie.mjs składa pary z mapą różnic.
//   node scripts/studio-grafiki/generatory/ekranyKariery.mjs <wyjście> [--katalog <build szybki.sh>] [--profil iphone|android|oba]
//        [--klub "Lech Poznań"] [--liga "PKO BP Ekstraklasa"] [--wiecej "Finanse,Sztab,…"] [--etap3]
// --etap3 (#69, etap 3 — ekrany kariery ekran po ekranie): zakładki + każdy ekran także PRZEWINIĘTY DO KOŃCA (`*_dol.png`,
//   kontrola, czy ostatni element stoi nad dolnym paskiem), profil zawodnika (z kadry), Dziennik kariery i Mój klub (stadion 2D).
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: ekranyKariery.mjs <wyjście> [--katalog …]"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const SCR = "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad";
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const wybrane = arg("--profil", "oba") === "oba" ? ["iphone", "android"] : [arg("--profil")];
const KLUB = arg("--klub", "Lech Poznań"), LIGA = arg("--liga", "PKO BP Ekstraklasa");
const ETAP3 = process.argv.includes("--etap3");
const WIECEJ = arg("--wiecej", ETAP3 ? "Dziennik kariery,Mój klub" : "Finanse,Sztab,Akademia,Trening,Dziennik kariery,Sponsorzy,Mój klub,Murawa").split(",");
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const nazwaPliku = (t) => t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, "_");
for (const prof of wybrane) {
  const ctx = await b.newContext({ ...PROFILE[prof].kontekst, deviceScaleFactor: 2, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const czekaj = (ms) => p.waitForTimeout(ms);
  const zrzut = async (n) => { await czekaj(1800);
    for (let i = 0; i < 2; i++) { try { await p.screenshot({ path: path.join(WY, `${prof}_${n}.png`), timeout: 60000 }); console.log(prof, n); return; } catch (e) { console.log("  zrzut nieudany:", n, String(e.message).split("\n")[0]); } } };
  const klik = async (t, dok = true) => { try { const el = p.getByText(t, { exact: dok }).last(); await el.waitFor({ state: "visible", timeout: 20000 }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 15000 }); return true; } catch { console.log("  brak:", t); return false; } };
  await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); });
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(1500);
  await klik("Nowa kariera"); await czekaj(2500); await klik(LIGA, false); await czekaj(2000);
  await p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last().getByText("Wybierz ›").last().click({ timeout: 30000 }).catch(() => console.log("  brak klubu"));
  await p.getByText("Pomiń samouczek").first().waitFor({ state: "visible", timeout: 60000 }).catch(() => {});
  for (let i = 0; i < 4 && await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false); i++) { await p.getByText("Pomiń samouczek").first().click({ timeout: 20000 }).catch(() => {}); await czekaj(1500); }
  // przewinięcie najwyższej warstwy (ostatnie okno albo #root) do końca — największy przewijalny kontener
  const naDol = () => p.evaluate(() => {
    const okna = [...document.querySelectorAll('[aria-modal="true"]')].filter((e) => e.getBoundingClientRect().height > 50);
    const w = okna[okna.length - 1] || document.getElementById("root");
    const pr = [...w.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 1; });
    pr.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth); if (pr[0]) pr[0].scrollTop = pr[0].scrollHeight;
  }).catch(() => {});
  const zrzutDol = async (n) => { if (!ETAP3) return; await naDol(); await czekaj(900); await naDol(); await zrzut(`${n}_dol`); };
  for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"]) {
    await klik(z); await zrzut(`zakladka_${nazwaPliku(z)}`); if (z !== "Więcej") await zrzutDol(`zakladka_${nazwaPliku(z)}`);
    if (ETAP3 && z === "Skład") { // profil pierwszego zawodnika z listy kadry
      const pz = p.locator('[aria-label^="Profil "]').first();
      if (await pz.isVisible().catch(() => false)) { await pz.scrollIntoViewIfNeeded().catch(() => {}); await pz.click({ timeout: 10000 }).catch(() => {}); await zrzut("profil_zawodnika"); await zrzutDol("profil_zawodnika");
        await p.keyboard.press("Escape").catch(() => {}); await czekaj(900); }
    }
  }
  for (const t of WIECEJ) {
    await klik("Więcej"); await czekaj(1200);
    if (!(await klik(t))) continue;
    await zrzut(`wiecej_${nazwaPliku(t)}`); await zrzutDol(`wiecej_${nazwaPliku(t)}`);
    await p.keyboard.press("Escape").catch(() => {}); await czekaj(600);
    // zamknięcie: „✕”, „‹” belki albo „Zamknij”
    for (const z of [p.getByRole("button", { name: /Zamknij|Wstecz/ }).last(), p.getByText("Zamknij", { exact: true }).last()]) { if (await z.isVisible().catch(() => false)) { await z.click({ timeout: 5000 }).catch(() => {}); break; } }
    await czekaj(800);
  }
  if (bledy.length) console.log(prof, "błędy:", bledy.slice(0, 3).join(" | "));
  await ctx.close();
}
await b.close(); serwer.kill();
