#!/usr/bin/env node
// Zrzuty sesji 7 — trybuny, ławki i otoczenie w PRAWDZIWYM meczu (Mecz3D: oświetlenie TV, ACES, pogoda, kibice), do porównań
// z wzorcem (Gra B, klatki N1–N14 — tylko podgląd, nie do repo). Szybki mecz Lech–Legia, godzina z ustawień studia
// (window.__studio, src/ui/three/tv/studio.ts), ujęcia jak w harnessie banery-tv (__studio.ujecie).
//   bash scripts/studio-grafiki/szybki.sh <build>; node scripts/banery-tv/mecz7.mjs --strona <build> --wyjscie <katalog> [--godz 20:30] [--profil desktop] [--race 1]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, playwright, serwer, szybkiMecz, zrzutPlotna } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki"))), WY = path.resolve(arg("--wyjscie", katalogRoboczy("mecz7")));
const DOM = arg("--dom", "Lech Poznań"), GOSC = arg("--gosc", "Legia Warszawa"), TYLKO = arg("--ujecia")?.split(",");
const GODZ = arg("--godz", "20:30"), DATA = arg("--data", ""), PR = arg("--profil", "desktop"), ETYK = arg("--etykieta", GODZ.replace(":", ""));
fs.mkdirSync(WY, { recursive: true });
const DL = 105, SZ = 68;
// [nazwa, pozycja kamery, cel] — jak scripts/banery-tv/harness.tsx (kamera TV meczu zostaje z reżysera: „tv”)
const UJ = [["szeroko", [0, 26, SZ / 2 + 44], [0, 0, 0]], ["trybuna", [12, 5, 2], [-12, 9, -SZ / 2 - 14]], ["trybunaBlisko", [DL / 4, 2.2, -SZ / 2 + 3], [DL / 4 - 12, 5.5, -SZ / 2 - 14]],
  ["dach", [-8, 3, -SZ / 2 + 8], [-14, 22, -SZ / 2 - 12]], ["zaBramka", [-DL / 2 + 6, 3, 4], [-DL / 2 - 20, 6, -6]], ["lawka", [-1, 1.9, SZ / 2 - 7], [-9, 1.1, SZ / 2 + 2.4]], ["naroznik", [DL / 2 - 4, 1.6, SZ / 2 - 3], [-10, 6, -8]], ["dachKrawedz", [0, 6, 8], [0, 26, -SZ / 2 - 6]],
  ["otwartyKoniec", [-30, 7, 0], [220, 12, 0]], ["panorama", [0, 70, -10], [240, 0, 140]], ["panorama2", [0, 70, 10], [-220, 0, -160]]];
const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...PROFILE[PR].kontekst, ...(PR === "desktop" ? { viewport: { width: 1600, height: 734 } } : {}), locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200))); p.on("dialog", (d) => d.accept().catch(() => {}));
await p.addInitScript(licznikRysowania);
await p.goto(srv.url, { timeout: 180000 });
await p.evaluate((g) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, godz: g[0], ...(g[1] ? { data: g[1] } : {}), jakosc: 3 }));
  localStorage.setItem("dz_zrzuty_warunki", JSON.stringify({ pogoda: g[2], noc: g[3] === "1" })); }, [GODZ, DATA, arg("--pogoda", "slonce"), arg("--noc", "0")]);
await p.reload({ timeout: 180000 });
if (!(await szybkiMecz(p, { dom: DOM, gosc: GOSC, liga: arg("--liga", "") }))) { console.log("brak meczu", bledy.join(" | ")); process.exit(1); }
await p.waitForTimeout(12000); // mecz trwa: kibice, światło, reżyser
if (arg("--race", "0") === "1") { await p.evaluate(() => window.__otoczenieNowejSceny?.wymus("race")); await p.waitForTimeout(9000); } // race w młynie (diagnostyka nowej sceny): dym rośnie kilka s
const zapisz = async (n) => { const png = path.join(WY, `${n}.png`); await zrzutPlotna(p, png); const jpg = path.join(WY, `mecz_${n}_${ETYK}.jpg`);
  execFileSync("python3", ["-I", "-c", "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=88, optimize=True)", png, jpg]); fs.rmSync(png); console.log(jpg); };
await zapisz("tv");
for (const [n, poz, cel] of UJ.filter(([n]) => !TYLKO || TYLKO.includes(n))) { await p.evaluate(([a, c]) => window.__studio.ujecie(a, c, 30), [poz, cel]); await p.waitForTimeout(2500); await zapisz(n); }
console.log("rysowanie:", JSON.stringify(await p.evaluate(() => window.__licz ?? null)), bledy.length ? "BŁĘDY: " + bledy.join(" | ") : "");
await b.close(); srv.close?.(); process.exit(0); // serwer statyczny trzymał proces do limitu czasu (kod 124)
