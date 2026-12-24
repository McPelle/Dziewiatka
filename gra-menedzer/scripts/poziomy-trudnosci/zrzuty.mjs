// Zrzuty poziomów trudności (#1159): wybór przy nowej karierze (opis, Legendarny + „jeden zapis”, tabela różnic) i panel
// w Więcej (obecny poziom, obniżanie). Budowa: studio-grafiki/szybki.sh (esbuild) → katalog; profil iphone/android, DPR 2.
//   bash scripts/studio-grafiki/szybki.sh $S/poziomy-trudnosci/szybki && node scripts/poziomy-trudnosci/zrzuty.mjs [--profil iphone|android]
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const S = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const prof = arg("--profil", "iphone");
const kat = arg("--katalog", path.join(S, "poziomy-trudnosci", "szybki"));
const WY = path.join(S, "poziomy-trudnosci", prof); fs.mkdirSync(WY, { recursive: true });
const port = 8890 + Math.floor(Math.random() * 100);
const serwer = spawn("python3", ["-m", "http.server", String(port)], { cwd: kat, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1200));
const { PROFILE } = await import("../studio-meczu/urzadzenia.mjs");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ ...PROFILE[prof].kontekst, deviceScaleFactor: 2, locale: "pl-PL" });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
const czekaj = (ms) => p.waitForTimeout(ms);
const zrzut = async (n) => { await czekaj(800); await p.screenshot({ path: path.join(WY, `${n}.png`) }); console.log("📸", n); };
const pokaz = async (t, blok = "start") => { const el = p.getByText(t, { exact: true }).first(); await el.waitFor({ timeout: 15000 }); await el.evaluate((e, b2) => e.scrollIntoView({ block: b2 }), blok); await czekaj(600); };
const klik = async (t, dok = true) => { try { const el = p.getByText(t, { exact: dok }).first(); await el.waitFor({ timeout: 15000 }); await el.scrollIntoViewIfNeeded(); await el.click(); await czekaj(1000); return true; } catch { console.log("  brak:", t); return false; } };
try {
  await p.goto(`http://localhost:${port}/`, { timeout: 120000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_3d", "0"); localStorage.setItem("dz_samouczek", "1"); });
  await p.reload(); await p.getByText("Nowa kariera").first().waitFor({ timeout: 90000 }); await czekaj(2000);
  await klik("Nowa kariera");
  await pokaz("Poziom trudności"); await zrzut("01_wybor_sredni");
  await klik("Legendarny"); await pokaz("Tryb „jeden zapis”", "center"); await zrzut("02_wybor_legendarny");
  await klik("Pokaż tabelę różnic"); await pokaz("Różnice"); await zrzut("03_tabela_roznic");
  await pokaz("Jeden zapis", "end"); await zrzut("04_tabela_roznic_dol");
  await klik("Łatwy"); await pokaz("Poziom trudności"); await zrzut("05_wybor_latwy");
  await klik("Trudny");
  await klik("PKO BP Ekstraklasa"); await czekaj(1500);
  await klik("Wybierz ›"); await czekaj(6000);
  if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
  await klik("Więcej"); await czekaj(1500);
  await pokaz("Poziom trudności"); await zrzut("06_wiecej_panel");
  await klik("Średni"); await czekaj(1200); await pokaz("Poziom trudności"); await zrzut("07_wiecej_po_obnizeniu");
} catch (e) { console.log("BŁĄD:", e.message); }
await b.close(); serwer.kill();
console.log(bledy.length ? `BŁĘDY STRONY: ${bledy.slice(0, 5).join(" | ")}` : "bez błędów strony", "→", WY);
