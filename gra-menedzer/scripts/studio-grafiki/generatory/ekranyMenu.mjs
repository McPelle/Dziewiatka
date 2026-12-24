#!/usr/bin/env node
// Generator studia grafiki — EKRANY WYCHODZĄCE Z MENU: Nowa kariera, Wczytaj grę, Szybki mecz, Wyzwania + start kariery
// (okno samouczka i pulpit klubu po jego pominięciu; --klub, --liga).
// Każdy ekran: zrzut na iPhonie 390×844 i Pixelu 7 412×915 (deviceScaleFactor 2), po zakończeniu kurtyny przejścia
// (czeka, aż zniknie warstwa ds/przejscia). Nazwy plików stałe → para przed/po przez generatory/porownanie.mjs.
//   node scripts/studio-grafiki/generatory/ekranyMenu.mjs <wyjście> [--katalog <build szybki.sh>] [--profil iphone|android|oba]
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = process.argv[2]; if (!WY || WY.startsWith("--")) { console.error("użycie: ekranyMenu.mjs <wyjście> [--katalog …]"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const kat = arg("--katalog", path.join(process.env.STUDIO_TMP || path.join(SCR, "studio_grafiki"), "szybki"));
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const wybrane = arg("--profil", "oba") === "oba" ? ["iphone", "android"] : [arg("--profil")];
// wolny port od systemu (losowy z zakresu 8xxx potrafił trafić w serwer innego agenta i zrzuty pokazywały CUDZY build)
const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const p = n.address().port; n.close(() => r(p)); }); });
const serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const EKRANY = [["nowa_kariera", "Nowa kariera"], ["wczytaj", "Wczytaj grę"], ["szybki_mecz", "Szybki mecz"], ["wyzwania", "Wyzwania"]];
for (const prof of wybrane) {
  const ctx = await b.newContext({ ...PROFILE[prof].kontekst, deviceScaleFactor: 2, locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  await p.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); });
  for (const [n, t] of EKRANY) {
    await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await p.waitForTimeout(1500);
    await p.getByText(t, { exact: true }).first().click({ timeout: 30000 }).catch(() => console.log("  brak:", t));
    await p.waitForFunction(() => ![...document.querySelectorAll("div")].some((d) => d.style.zIndex === "2147483000"), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1800);
    const f = path.join(WY, `${prof}_${n}.png`); await p.screenshot({ path: f }); console.log(prof, n, "→", f);
  }
  // kariera: samouczek (okno na starcie) i pulpit klubu po jego pominięciu
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }).catch(() => {}); await p.waitForTimeout(1500);
  await p.getByText("Nowa kariera", { exact: true }).first().click({ timeout: 30000 }).catch(() => {}); await p.waitForTimeout(2500);
  await p.getByText(arg("--liga", "PKO BP Ekstraklasa")).last().click({ timeout: 30000 }).catch(() => console.log("  brak ligi")); await p.waitForTimeout(2000);
  await p.locator("div", { hasText: arg("--klub", "Lech Poznań") }).filter({ hasText: "Wybierz ›" }).last().getByText("Wybierz ›").last().click({ timeout: 30000 }).catch(() => console.log("  brak klubu"));
  await p.getByText("Pomiń samouczek").first().waitFor({ state: "visible", timeout: 60000 }).catch(() => console.log("  brak samouczka")); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(WY, `${prof}_samouczek.png`) });
  await p.getByText("Pomiń samouczek").first().click({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(3000);
  await p.screenshot({ path: path.join(WY, `${prof}_kariera_klub.png`) }); console.log(prof, "kariera ok");
  if (bledy.length) console.log(prof, "błędy:", bledy.slice(0, 3).join(" | "));
  await ctx.close();
}
await b.close(); serwer.kill();
