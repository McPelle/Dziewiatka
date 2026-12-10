#!/usr/bin/env node
// Mecz kadr w 3D na szybkim buildzie (scripts/studio-grafiki/szybki.sh): Szybki mecz → Reprezentacje → gospodarz – gość → Graj mecz.
// Seria zrzutów strony (telefon pion 390×844 i poziom 844×390, DPR 2): sekwencja przedmeczowa (otwarcie, zapowiedź, hymny, składy),
// potem mecz z belką wyniku i nakładką zdarzeń w skórce turnieju. Wspólne narzędzia studia meczu (serwer, GL, profil iPhone).
//   node scripts/oprawa-kadr/mecz3d.mjs --strona KATALOG_SZYBKI --wyjscie KATALOG [--gosc Japonia] [--orient pion,poziomo]
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const STRONA = path.resolve(arg("--strona")); const WY = path.resolve(arg("--wyjscie", "mecz3d-kadr")); fs.mkdirSync(WY, { recursive: true });
const GOSC = arg("--gosc", "Japonia"); const OR = arg("--orient", "pion,poziomo").split(",");
const { chromium } = playwright(); const srv = await serwer(STRONA); const b = await chromium.launch({ args: ARGUMENTY_GL });
const bledy = [];
try {
  for (const orient of OR) {
    const poz = orient === "poziomo"; const k = { ...PROFILE.iphone.kontekst, viewport: poz ? { width: 844, height: 390 } : { width: 390, height: 844 } };
    const ctx = await b.newContext({ ...k, locale: "pl-PL" }); const p = await ctx.newPage();
    p.on("pageerror", (e) => bledy.push(`${orient}: ${e.message}`));
    const klik = async (t, limit = 8000) => { try { await p.getByText(t, { exact: false }).first().click({ timeout: limit }); await p.waitForTimeout(1200); return true; } catch { return false; } };
    const zrzut = async (n) => { const f = path.join(WY, `${orient}_${n}.png`); await p.screenshot({ path: f }).catch(() => {}); console.log("📸", path.basename(f)); };
    await p.goto(srv.url, { timeout: 180000 });
    await p.getByText("Szybki mecz").first().waitFor({ timeout: 180000 }); await klik("Szybki mecz");
    await klik("Reprezentacje");
    await p.getByPlaceholder("Szukaj kraju…").fill(GOSC).catch(() => {}); await p.waitForTimeout(800);
    await klik(GOSC); await zrzut("00_wybor");
    (await klik("▶ Graj mecz", 5000)) || (await klik("Graj mecz"));
    // sekwencja przedmeczowa: zrzut co ~3 s (plansze zmieniają się co 6–12 s)
    for (let i = 1; i <= 24; i++) {
      await p.waitForTimeout(3000); await zrzut(String(i).padStart(2, "0") + "_przed");
      if (i === 6 || i === 14) { await klik("Zasymuluj przedmecz", 2000); await klik("Rozpocznij mecz", 2000); }
    }
    await klik("Pomiń", 2000); await klik("Rozpocznij mecz", 3000);
    for (let i = 1; i <= 8; i++) { await p.waitForTimeout(5000); await zrzut(`m${i}_mecz`); }
    await ctx.close();
  }
} finally { await b.close(); srv.zamknij(); }
fs.writeFileSync(path.join(WY, "bledy.txt"), bledy.join("\n"));
console.log(bledy.length ? `⚠ błędy strony: ${bledy.length}\n${bledy.slice(0, 10).join("\n")}` : "bez błędów strony");
