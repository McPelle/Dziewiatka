#!/usr/bin/env node
// STUDIO GRAFIKI — sceny 3D poza meczem (Rozmowa, Biuro trenera, Konferencja) na profilach urządzeń + koszt rysowania.
//   bash scripts/studio-grafiki/szybki.sh && node scripts/studio-grafiki/sceny3d.mjs <nazwa> [--profile iphone,android,desktop]
//        [--katalog dir] [--klub "Lech Poznań"]
// Zrzuty: <studio>/<nazwa>/<profil>_sceny3d_*.png, pomiary: <nazwa>/sceny3d.json (wywołania i trójkąty na klatkę ze
// wszystkich płócien WebGL strony — przy modalu liczy się też scena pod nim).
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";
import { krokiScen3d } from "./sceny3d_kroki.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "sceny3d";
const TMP = katalogRoboczy("studio_grafiki"), WY = path.join(TMP, nazwa); fs.mkdirSync(WY, { recursive: true });
const KLUB = arg("--klub", "Lech Poznań");
const { chromium } = playwright();
const srv = await serwer(path.resolve(arg("--katalog", path.join(TMP, "szybki"))));
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wynik = {};
for (const n of arg("--profile", "iphone,android").split(",")) {
  const pr = PROFILE[n]; if (!pr) continue;
  const ctx = await b.newContext({ ...pr.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  await p.addInitScript(licznikRysowania); await p.addInitScript(() => { window.__dzPomiar = true; });
  await p.goto(srv.url, { timeout: 120000 });
  await p.evaluate(async () => { localStorage.clear(); try { for (const d of (await indexedDB.databases?.()) ?? []) indexedDB.deleteDatabase(d.name); } catch { /* */ } localStorage.setItem("muzyka", "0"); });
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await p.waitForTimeout(2000);
  const klik = async (t) => { try { await p.getByText(t).first().click({ timeout: 8000 }); await p.waitForTimeout(1200); return true; } catch { return false; } };
  await klik("Nowa kariera"); await klik("PKO BP Ekstraklasa"); await p.waitForTimeout(800);
  const w = p.locator("div", { hasText: KLUB }).filter({ hasText: "Wybierz ›" }).last();
  try { await w.getByText("Wybierz ›").first().click({ timeout: 8000 }); } catch { await klik("Wybierz ›"); }
  await p.waitForTimeout(6000); if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
  console.log(`• ${pr.nazwa}`);
  wynik[n] = { pomiary: await krokiScen3d(p, { zrzut: (s) => p.screenshot({ path: path.join(WY, `${n}_${s}.png`) }) }), bledy };
  await ctx.close();
}
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "sceny3d.json"), JSON.stringify(wynik, null, 1));
console.log("wynik:", path.join(WY, "sceny3d.json"));
