#!/usr/bin/env node
// Zrzuty ekranu taktyki i asystenta (iPhone 390×844, DPR 2, dotyk; opcjonalnie Pixel 7) na szybkim buildzie studia grafiki.
//   bash scripts/studio-grafiki/szybki.sh <katalog_buildu>
//   node scripts/taktyka/zrzuty.mjs <katalog_buildu> <wyjście> [--klub "Górnik Zabrze"] [--liga "PKO BP Ekstraklasa"] [--woj Śląskie] [--android]
// Przejście: menu → nowa kariera → klub → Skład → zakładka Taktyka (asystent: zakres AUTO, zakładki planu) → przewijanie.
// Raport: <wyjście>/wynik.json (błędy strony, ucięte teksty, małe cele dotyku na ekranie taktyki).
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const [KAT, WY] = process.argv.slice(2);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const KLUB = arg("--klub", "Górnik Zabrze"), LIGA = arg("--liga", "PKO BP Ekstraklasa"), WOJ = arg("--woj", "Śląskie");
if (!KAT || !WY) { console.error("użycie: zrzuty.mjs <katalog_buildu> <wyjście>"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 200);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" }); await new Promise((r) => setTimeout(r, 1200));
const PROFILE = { iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } };
if (process.argv.includes("--android")) PROFILE.android = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" };
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wynik = {};
for (const [prof, o] of Object.entries(PROFILE)) {
  const ctx = await b.newContext({ ...o, timezoneId: "Europe/Warsaw", locale: "pl-PL", serviceWorkers: "block" });
  await ctx.addInitScript(() => { window.__dzPomiar = true; }); // window.__dz (ui/pomiarWydajnosci.ts) — podmiana formacji do zrzutu
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const klik = async (t, ex = false) => {
    const l = p.locator(`${ex ? ":text-is" : ":text"}(${JSON.stringify(t)}):visible`).last();
    try { await l.waitFor({ state: "visible", timeout: 8000 }); } catch { return false; }
    try { await l.click({ timeout: 5000 }); await p.waitForTimeout(900); return true; } catch { /* zasłonięty — klik w środek */ }
    try { const bb = await l.boundingBox({ timeout: 3000 }); if (!bb) return false; await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(900); return true; } catch { return false; }
  };
  let nr = 0; const zrzut = async (n) => { const f = path.join(WY, `${prof}_${String(++nr).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f, timeout: 120000 }); return f; };
  const przewin = (y) => p.evaluate((y) => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 300; }).sort((a, b) => b.clientHeight - a.clientHeight)[0]; if (!s) return -1; s.scrollTop = y; return s.scrollHeight; }, y);
  await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
  for (let i = 0; i < 40; i++) { if (/Nowa kariera/.test((await p.textContent("body").catch(() => "")) || "")) break; await p.waitForTimeout(2000); }
  const body = async () => (await p.textContent("body").catch(() => "")) || "";
  const az = async (t, wzor, ex = false) => { for (let i = 0; i < 5; i++) { await klik(t, ex); await p.waitForTimeout(800); if (wzor.test(await body())) return true; } console.log("nie przeszło:", t); return false; };
  await az("Nowa kariera", /Ekstraklasa/);
  if (!/Ekstraklasa|Liga/.test(LIGA)) await az(WOJ, new RegExp(LIGA), true);
  await az(LIGA, new RegExp(KLUB)); await az(KLUB, /Wybierz ›/); await klik("Wybierz ›");
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(1500); if (/Pomiń samouczek/.test((await p.textContent("body").catch(() => "")) || "")) { await klik("Pomiń samouczek"); break; } }
  await p.waitForTimeout(1500); if (/Pomiń samouczek/.test((await p.textContent("body").catch(() => "")) || "")) await klik("Pomiń samouczek");
  for (let i = 0; i < 3; i++) { await klik("Skład", true); await p.waitForTimeout(1500); if (/Ustaw skład na boisku/.test((await p.textContent("body").catch(() => "")) || "")) break; }
  await zrzut("sklad");
  if (!(await klik("Taktyka", true))) await klik("📋 Taktyka"); await p.waitForTimeout(1500);
  const h = await przewin(0); await zrzut("taktyka_gora");
  // asystent: zakres „wszystko” i zakładki planu (jeśli jest nowy panel)
  if (await klik("Wszystko", true)) { await p.waitForTimeout(1200); await zrzut("asystent_wszystko"); }
  for (const z of ["Skład XI", "Stałe fragmenty", "Rywal", "Przepisy", "Uzasadnienie"]) if (await klik(z, true)) { await p.waitForTimeout(900); await zrzut(`asystent_${z.toLowerCase().replace(/\s+/g, "_")}`); }
  for (let y = 700, i = 0; i < 6 && y < (h > 0 ? h : 0); y += 700, i++) { await przewin(y); await p.waitForTimeout(500); await zrzut(`taktyka_przewin${i + 1}`); }
  // wariant o długiej nazwie — kafel „Układ” (krótka etykieta + dopisek)
  if (await p.evaluate(() => { const d = window.__dz; if (!d?.stan) return false; d.stan().taktyka.formacja = "4-3-3 z dwiema szóstkami"; d.odswiez(); return true; })) { await p.waitForTimeout(900); await przewin(0); await zrzut("wariant_formacji"); }
  const analiza = await p.evaluate(() => {
    const uciete = [], male = [];
    for (const e of document.querySelectorAll("body *")) {
      const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue; const cs = getComputedStyle(e);
      const tekst = [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
      if (tekst && (cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !/\d/.test(cs.webkitLineClamp || "")) uciete.push(e.textContent.trim().slice(0, 40));
      if (e.getAttribute("role") === "button" || e.tabIndex === 0) { if ((r.width < 44 || r.height < 36) && !(r.width >= 100)) male.push(`${(e.textContent || "").trim().slice(0, 24)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
    }
    return { uciete: uciete.slice(0, 20), male: male.slice(0, 20) };
  });
  wynik[prof] = { bledy, ...analiza, zrzuty: nr };
  console.log(prof, JSON.stringify(wynik[prof]));
  await ctx.close();
}
await b.close(); serwer.kill();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 2));
console.log("zrzuty:", WY);
