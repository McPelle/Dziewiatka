#!/usr/bin/env node
// Paczka P6 — zrzuty „przed → po” najważniejszych ekranów (iPhone 390×844 i Android 412×915, DPR 2) + licznik błędów konsoli.
//   node scripts/paczka-p6/zrzuty.mjs <katalog strony> <etykieta: przed|po> [--tylko start,menu,kariera,zawodnik,kadra,3d]
// Wynik: $SCR/p6_<etykieta>_<urządzenie>_<ekran>.png oraz $SCR/p6_<etykieta>_konsola.json (błędy konsoli i shaderów na ekran).
import fs from "node:fs";
import path from "node:path";
import { playwright, serwer, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
import { kartaZawodnika } from "../wejscie/menuTestow.mjs";

const SCR = process.env.P6_WYJ || (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const [katalog, etykieta = "po"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const TYLKO = arg("--tylko") ? new Set(arg("--tylko").split(",")) : null;
const URZ = (arg("--urzadzenia") ?? "iphone,android").split(",");
const PROFILE = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" },
  tablet: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
if (!katalog) { console.error("użycie: zrzuty.mjs <katalog strony> <etykieta>"); process.exit(2); }
const { chromium } = playwright();
const srv = await serwer(path.resolve(katalog));
const bledy = {}; let suma = 0;
const BLAD_SHADERA = /shader|GLSL|WGSL|THREE\.WebGLProgram|compile/i;
let shadery = 0;

for (const u of URZ) {
  const b = await chromium.launch({ args: [...ARGUMENTY_GL, "--autoplay-policy=no-user-gesture-required"] });
  const run = async (sekcja, cialo) => {
    if (TYLKO && !TYLKO.has(sekcja)) return;
    const ctx = await b.newContext({ ...PROFILE[u], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
    const p = await ctx.newPage();
    let ekran = sekcja;
    const zapisz = (t) => { (bledy[`${u}/${ekran}`] ??= []).push(t.slice(0, 300)); suma++; if (BLAD_SHADERA.test(t)) shadery++; };
    p.on("console", (m) => { if (m.type() === "error") zapisz(m.text()); else if (m.type() === "warning" && BLAD_SHADERA.test(m.text()) && /error/i.test(m.text())) zapisz("[ostrzeżenie shadera] " + m.text()); });
    p.on("pageerror", (e) => zapisz("pageerror: " + e.message));
    p.on("dialog", (d) => d.accept().catch(() => {}));
    const zrzut = async (n, pauza = 900) => { ekran = n; await p.waitForTimeout(pauza); const f = path.join(SCR, `p6_${etykieta}_${u}_${n}.png`); await p.screenshot({ path: f }).catch(() => {}); console.log("  📸", path.basename(f)); };
    const klik = async (t, o = {}) => { try { const l = typeof t === "string" ? (o.dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t; const el = o.ostatni ? l.last() : l.first(); await el.waitFor({ state: "visible", timeout: o.limit ?? 10000 }); await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await el.click({ timeout: 5000 }).catch(async () => { const bb = await el.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); }); await p.waitForTimeout(o.pauza ?? 1300); return true; } catch { console.log("   ⚠ brak:", typeof t === "string" ? t : "lokator"); return false; } };
    const widac = async (t) => p.getByText(t).first().isVisible().catch(() => false);
    try {
      await p.goto(srv.url, { waitUntil: "domcontentloaded" });
      await cialo({ p, zrzut, klik, widac });
    } catch (e) { console.log("   ✖", sekcja, e.message.split("\n")[0]); zapisz("skrypt: " + e.message.split("\n")[0]); }
    await ctx.close();
  };
  console.log(`• ${u}`);
  await run("start", async ({ p, zrzut }) => { await zrzut("start", 350); await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 }); await zrzut("menu", 5000); });
  const kariera = async ({ p, zrzut, klik, widac }) => {
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
    await klik("Nowa kariera"); await zrzut("nowa_kariera");
    await klik("PKO BP Ekstraklasa"); await zrzut("wybor_klubu");
    const wiersz = p.locator("div", { hasText: "Lech Poznań" }).filter({ hasText: "Wybierz ›" }).last();
    if (!(await klik(wiersz.getByText("Wybierz ›").first()))) await klik("Wybierz ›");
    await p.waitForTimeout(6000);
    if (await widac("Pomiń samouczek")) { await zrzut("samouczek"); await klik("Pomiń samouczek"); }
    return true;
  };
  await run("kariera", async (c) => {
    await kariera(c); const { zrzut, klik, p } = c;
    await zrzut("hub_klub", 2500);
    await klik("Skład", { dokladnie: true }); await zrzut("sklad", 2000);
    await klik("Tabela", { dokladnie: true }); await zrzut("tabela", 1500);
    if (await klik("Strzelcy", { dokladnie: true })) await zrzut("strzelcy");
    await klik("Mecze", { dokladnie: true }); await zrzut("terminarz");
    await klik("Transfery", { dokladnie: true }); await zrzut("transfery", 2500);
    await klik("Więcej", { dokladnie: true }); await zrzut("wiecej", 1500);
    if (await klik("Sztab", { dokladnie: true })) { await zrzut("sztab", 2000); const x = p.getByRole("button", { name: /Zamknij/ }).first(); if (await x.count()) await x.click().catch(() => {}); else await p.keyboard.press("Escape"); await p.waitForTimeout(800); }
    { const u = p.getByText("Silnik grafiki 3D").first(); if (await u.count()) { await u.scrollIntoViewIfNeeded().catch(() => {}); await zrzut("ustawienia", 1200); } else console.log("   ⚠ brak ustawień renderera w Więcej"); }
    await p.goto(srv.url); await p.reload({ waitUntil: "domcontentloaded" }); await p.getByText("Kontynuuj karierę").first().waitFor({ timeout: 60000 }).catch(() => {}); await zrzut("menu_z_zapisem", 5000);
  });
  await run("zawodnik", async ({ p, zrzut, klik }) => {
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
    await kartaZawodnika(p); await zrzut("menu_zawodnik");
    await klik("Nowy zawodnik"); await zrzut("nowy_zawodnik", 2000);
  });
  await run("szybki", async ({ p, zrzut, klik }) => {
    await p.getByText("Szybki mecz").first().waitFor({ timeout: 120000 });
    await klik("Szybki mecz"); await zrzut("szybki_mecz", 2000);
    await klik("Lech Poznań", { dokladnie: true }); await klik("Legia Warszawa", { dokladnie: true });
    const ok = await klik("▶ Graj mecz", { dokladnie: true }) || await klik("Graj mecz");
    await zrzut("przedmecz", 6000); if (!ok) console.log("   ⚠ studio: brak „▶ Graj mecz”");
    if (await klik("Zasymuluj przedmecz", { limit: 30000 })) await p.waitForTimeout(3000);
    if (await klik("Rozpocznij mecz", { limit: 40000 })) { await zrzut("mecz3d", 12000); }
  });
  await b.close();
}
srv.zamknij();
fs.writeFileSync(path.join(SCR, `p6_${etykieta}_konsola.json`), JSON.stringify({ suma, shadery, bledy }, null, 1));
console.log(`błędy konsoli: ${suma} (shadery: ${shadery})`);
for (const [k, v] of Object.entries(bledy)) console.log(" ", k, v.length, "—", [...new Set(v)].slice(0, 3).join(" | "));
