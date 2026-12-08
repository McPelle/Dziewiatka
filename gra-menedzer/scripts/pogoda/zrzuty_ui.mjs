#!/usr/bin/env node
// Zrzuty UI mechanizmu pogody (engine/pogoda): Pulpit (aura dnia, zapowiedź) i Terminarz (temperatury kolejek) — iPhone 390×844, DPR 2.
//   bash scripts/studio-grafiki/szybki.sh <katalog_buildu>
//   node scripts/pogoda/zrzuty_ui.mjs <katalog_buildu> <wyjście> [--klub "Jagiellonia Białystok"] [--android]
// Przejście: menu → nowa kariera → klub → Pulpit (karta kolejki) → Mecze (terminarz).
// Raport: <wyjście>/wynik.json (błędy strony).
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const [KAT, WY] = process.argv.slice(2);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const KLUB = arg("--klub", "Jagiellonia Białystok"), LIGA = arg("--liga", "PKO BP Ekstraklasa"), WOJ = arg("--woj", "Śląskie");
if (!KAT || !WY) { console.error("użycie: zrzuty.mjs <katalog_buildu> <wyjście>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 200);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 3500));
const PROFILE = { iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } };
if (process.argv.includes("--android")) PROFILE.android = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" };
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wynik = {};
for (const [prof, o] of Object.entries(PROFILE)) {
  const ctx = await b.newContext({ ...o, timezoneId: "Europe/Warsaw", locale: "pl-PL", serviceWorkers: "block" });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const klik = async (t, ex = false) => {
    const l = p.locator(`${ex ? ":text-is" : ":text"}(${JSON.stringify(t)}):visible`).last();
    try { await l.waitFor({ state: "visible", timeout: 8000 }); } catch { return false; }
    try { await l.click({ timeout: 5000 }); await p.waitForTimeout(900); return true; } catch { /* zasłonięty — klik w środek */ }
    try { const bb = await l.boundingBox({ timeout: 3000 }); if (!bb) return false; await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(900); return true; } catch { return false; }
  };
  let nr = 0; const zrzut = async (n) => { const f = path.join(WY, `${prof}_${String(++nr).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f }); return f; };
  const przewin = (y) => p.evaluate((y) => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 300; }).sort((a, b) => b.clientHeight - a.clientHeight)[0]; if (!s) return -1; s.scrollTop = y; return s.scrollHeight; }, y);
  await p.goto(`http://localhost:${port}/`, { timeout: 240000, waitUntil: "domcontentloaded" });
  for (let i = 0; i < 40; i++) { if (/Nowa kariera/.test((await p.textContent("body").catch(() => "")) || "")) break; await p.waitForTimeout(2000); }
  await klik("Nowa kariera"); if (!/Ekstraklasa|Liga/.test(LIGA)) await klik(WOJ, true);
  await klik(LIGA); await klik(KLUB); await klik("Wybierz ›");
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(1500); if (/Pomiń samouczek/.test((await p.textContent("body").catch(() => "")) || "")) { await klik("Pomiń samouczek"); break; } }
  await p.waitForTimeout(1500); if (/Pomiń samouczek/.test((await p.textContent("body").catch(() => "")) || "")) await klik("Pomiń samouczek");
  await p.waitForTimeout(2500);
  for (let i = 0; i < 40; i++) { if (/Podgląd meczu/.test((await p.textContent("body").catch(() => "")) || "")) break; await p.waitForTimeout(1500); } // pod obciążeniem pulpit dociera wolno
  // Pulpit: karta kolejki (aura dnia pod datą) i zapowiedź rywala
  const doTekstu = (re) => p.evaluate((src) => { const r = new RegExp(src); const el = [...document.querySelectorAll("div")].find((e) => r.test(e.textContent || "") && e.children.length < 3 && (e.textContent || "").length < 120); if (!el) return false; el.scrollIntoView({ block: "start" }); let x = el.parentElement; while (x && !(x.scrollHeight > x.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(x).overflowY))) x = x.parentElement; if (x) x.scrollTop -= 130; return true; }, re.source);
  if (await doTekstu(/^Kolejka \d+ z \d+$/)) { await p.waitForTimeout(800); await zrzut("pulpit_kolejka"); }
  if (await klik("Podgląd meczu")) { await p.waitForTimeout(800); await doTekstu(/Prognoza u gospodarza/); await p.waitForTimeout(600); await zrzut("pulpit_zapowiedz"); }
  for (let i = 0; i < 3; i++) { if (await klik("Mecze", true)) break; }
  await p.waitForTimeout(2000); await doTekstu(/^Terminarz — /); await p.waitForTimeout(800); await zrzut("terminarz");
  const h = await przewin(1400); await p.waitForTimeout(600); await zrzut("terminarz_zima"); void h;
  wynik[prof] = { bledy, zrzuty: nr }; console.log(prof, JSON.stringify(wynik[prof]));
  await ctx.close();
}
await b.close(); serwer.kill();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
