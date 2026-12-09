#!/usr/bin/env node
// Zrzuty paczki 3 (reprezentacje): podgląd rywala — 3 komplety z pola + bramkarskie (Stroje), kadra (imię, nazwisko, klub),
// kalendarz klubu z oknem FIFA / powołaniami, profil zawodnika. Build: bash scripts/studio-grafiki/szybki.sh <katalog>.
//   node scripts/reprezentacje-paczka3/zrzuty.mjs <wyjście> --katalog <build> [--profil iphone|android|oba]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; fs.mkdirSync(WY, { recursive: true });
const kat = arg("--katalog");
const { PROFILE } = await import("../studio-meczu/urzadzenia.mjs");
const wybrane = arg("--profil", "oba") === "oba" ? ["iphone", "android"] : [arg("--profil")];
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const prof of wybrane) {
    const ctx = await b.newContext({ ...PROFILE[prof].kontekst, deviceScaleFactor: 2, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
    await ctx.addInitScript(() => { try { localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_samouczek", "1"); localStorage.setItem("dz_animDnia", "0"); } catch {} });
    const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
    const czekaj = (ms) => p.waitForTimeout(ms);
    const zrzut = async (n) => { await czekaj(1800); await p.screenshot({ path: path.join(WY, `${prof}_${n}.png`), timeout: 60000 }).then(() => console.log(prof, n)).catch((e) => console.log("  zrzut nieudany", n, String(e.message).split("\n")[0])); };
    const klik = async (t, { dok = true, ostatni = true, timeout = 20000 } = {}) => { try { const l = p.getByText(t, { exact: dok }); const el = ostatni ? l.last() : l.first(); await el.waitFor({ state: "visible", timeout }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 15000 }); await czekaj(900); return true; } catch { console.log("  brak:", t); return false; } };
    const przewin = (tekst) => p.getByText(tekst).first().evaluate((e) => e.scrollIntoView({ block: "start" })).catch(() => {});
    await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await czekaj(1500);
    await klik("Nowa kariera"); await czekaj(2000); await klik("PKO BP Ekstraklasa", { dok: false, ostatni: false }); await czekaj(2000);
    await p.locator("div", { hasText: "Lech Poznań" }).filter({ hasText: "Wybierz ›" }).last().getByText("Wybierz ›").last().click({ timeout: 30000 }).catch(() => console.log("  brak klubu"));
    await czekaj(4000);
    for (let i = 0; i < 4 && await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false); i++) { await p.getByText("Pomiń samouczek").first().click().catch(() => {}); await czekaj(1200); }
    // kalendarz: najbliższe okno FIFA po starcie kariery (marzec 2027: 22.03–30.03)
    if (await klik(/Miesiąc$/, { dok: false, ostatni: false })) {
      for (let i = 0; i < 14; i++) { if (await p.getByText(/Marzec 2027/i).first().isVisible().catch(() => false)) break; await klik("›"); }
      await zrzut("kalendarz_marzec");
      await klik("23", { ostatni: false }); await czekaj(800); await przewin("Okno FIFA"); await zrzut("kalendarz_okno_fifa");
      if (!(await klik("Zamknij", { timeout: 4000 }))) await p.keyboard.press("Escape").catch(() => {});
      await czekaj(800);
    }
    await klik("Więcej"); await czekaj(1000);
    if (await klik("Reprezentacje", { ostatni: false })) {
      await czekaj(2500); await zrzut("reprezentacje");
      if (await klik("Tabele")) {
        await czekaj(1200);
        // pierwszy rywal Polski w tabeli (nazwa ≠ Polska) → podgląd rywala
        const r = p.getByText(/^\d+\. (?!Polska)/).first();
        if (await r.isVisible().catch(() => false)) { await r.click().catch(() => {}); await czekaj(4000);
          await zrzut("rywal_kadra");
          if (await klik("Stroje")) { await czekaj(4000); await zrzut("rywal_stroje"); await przewin("Rezerwowy"); await zrzut("rywal_stroje_dol"); }
        }
      }
    }
    if (bledy.length) console.log(prof, "błędy strony:", bledy.slice(0, 3).join(" | "));
    await ctx.close();
  }
} finally { await b.close(); serwer.kill(); }
