#!/usr/bin/env node
// Zrzuty arkuszy grafik TV (Playwright, DPR 2) z podglądu (buduj_podglad.mjs) — strona z pliku (file://), bez serwera i builda
// gry. Pion 390×844 i poziom 844×390 (pełna wysokość arkusza). Zestawienie: python3 -I scripts/oprawa-tv/arkusz.py KATALOG.
//   node scripts/oprawa-tv/zrzuty.mjs --url file:///…/podglad.html --wyjscie KATALOG [--scen id,id] [--orient pion,poziomo]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL = arg("--url"); const WY = path.resolve(arg("--wyjscie", "zrzuty-oprawa-tv")); fs.mkdirSync(WY, { recursive: true });
const OR = arg("--orient", "pion,poziomo").split(",");
const SEKW = process.argv.includes("--sekwencja"); // dodatkowo: sekwencja przedmeczowa w grze (Modal), kolejne plansze po stuknięciu
const b = await chromium.launch();
const bledy = [];
const p0 = await (await b.newContext()).newPage();
await p0.goto(URL, { timeout: 120000 }); await p0.waitForTimeout(800);
const wszystkie = await p0.evaluate(() => window.__SCEN); await p0.close();
const SC = (arg("--scen") ?? wszystkie.join(",")).split(",");
for (const orient of OR) {
  const poz = orient === "poziomo";
  const ctx = await b.newContext({ viewport: poz ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "pl-PL", isMobile: true, hasTouch: true });
  for (const id of SC) {
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => bledy.push(`${id}:${orient}: ${e.message}`)); pg.on("console", (m) => { if (m.type() === "error") bledy.push(`${id}:${orient}: ${m.text().slice(0, 200)}`); });
    await pg.goto(`${URL}#${id}${poz ? ":poziomo" : ""}`, { timeout: 120000 });
    await pg.waitForFunction(() => window.__GOTOWE === true, null, { timeout: 120000 }).catch(() => bledy.push(`${id}:${orient}: brak __GOTOWE`));
    await pg.waitForTimeout(1500);
    const f = `${id}_${orient}.png`; await pg.screenshot({ path: path.join(WY, f), fullPage: true }); console.log("📸", f);
    await pg.close();
    if (SEKW) {
      const ps = await ctx.newPage(); ps.on("pageerror", (e) => bledy.push(`${id}:${orient}:sekw: ${e.message}`));
      await ps.goto(`${URL}#${id}${poz ? ":poziomo" : ""}:sekwencja`, { timeout: 120000 });
      await ps.waitForFunction(() => window.__GOTOWE === true, null, { timeout: 120000 }).catch(() => {});
      await ps.waitForTimeout(500); await ps.screenshot({ path: path.join(WY, `sekw_${id}_${orient}_0.png`) });
      for (let k = 1; k <= 6; k++) {
        await ps.waitForTimeout(k === 1 ? 1400 : 1300); await ps.screenshot({ path: path.join(WY, `sekw_${id}_${orient}_${k}.png`) });
        const nast = ps.getByLabel("Następna plansza"); if (!(await nast.count())) break; await nast.first().click().catch(() => {});
      }
      await ps.close(); console.log("📸 sekwencja", id, orient);
    }
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync(path.join(WY, "bledy.txt"), bledy.join("\n"));
console.log(bledy.length ? `⚠ błędy konsoli: ${bledy.length}` : "bez błędów konsoli"); if (bledy.length) console.log(bledy.slice(0, 15).join("\n"));
