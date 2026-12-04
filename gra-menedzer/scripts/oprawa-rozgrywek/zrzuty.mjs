#!/usr/bin/env node
// Zrzuty oprawy transmisji (Playwright, 390×844, DPR 2) z podglądu (buduj_podglad.mjs) — strona otwierana z pliku (file://),
// bez serwera i bez builda gry. Arkusz zbiorczy: python3 -I scripts/oprawa-rozgrywek/arkusz.py KATALOG.
//   node scripts/oprawa-rozgrywek/zrzuty.mjs --url file:///…/podglad.html --wyjscie KATALOG [--scen id,id] [--etapy start,live,koniec]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const WY = path.resolve(arg("--wyjscie", "zrzuty-oprawa")); fs.mkdirSync(WY, { recursive: true });
const ETAPY = arg("--etapy", "start,live,koniec").split(",");
const b = await chromium.launch();
const bledy = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
const p0 = await ctx.newPage();
await p0.goto(URL, { timeout: 120000 }); await p0.waitForTimeout(1500);
const wszystkie = await p0.evaluate(() => window.__SCEN); await p0.close();
const SC = (arg("--scen") ?? wszystkie.join(",")).split(",");
for (const id of SC) for (const etap of ETAPY) {
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => bledy.push(`${id}:${etap}: ${e.message}`)); pg.on("console", (m) => { if (m.type() === "error") bledy.push(`${id}:${etap}: ${m.text().slice(0, 200)}`); });
  await pg.goto(`${URL}#${id}:${etap}`, { timeout: 120000 }); await pg.waitForTimeout(2200);
  const f = `${id}_${etap}.png`; await pg.screenshot({ path: path.join(WY, f) }); console.log("📸", f);
  await pg.close();
}
await b.close();
fs.writeFileSync(path.join(WY, "bledy.txt"), bledy.join("\n"));
console.log(bledy.length ? `⚠ błędy konsoli: ${bledy.length}` : "bez błędów konsoli"); if (bledy.length) console.log(bledy.slice(0, 15).join("\n"));
