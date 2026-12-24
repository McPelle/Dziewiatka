#!/usr/bin/env node
// TESTER PŁYNNOŚCI MECZU 3D — wynik w liczbach dla iPhone'a, Androida i komputera (zasady „Platformy”).
//   node scripts/studio-meczu/plynnosc.mjs [--strona katalog] [--profile iphone,android,desktop] [--sekundy 20] [--wyjscie katalog]
// Domyślna strona: szybki build studia grafiki (bash scripts/studio-grafiki/szybki.sh) — kilka sekund kompilacji.
// Mecz w obrazie TV z AUTO-jakością (jak u gracza: telefon startuje od poziomu 2, limit 30 kl./s na niskich poziomach —
// realizm3d/profilLod), procesor spowolniony jak w telefonie (CDP: iPhone 4×, Android 6×). Mierzy: rozkład czasów klatek
// (p50/p95/p99, 1% low), odsetek zacięć (> 1,5× budżetu), klatki > 100 ms, czas pracy wątku JS na klatkę (logika + wysłanie
// rysowania), poziom jakości, na którym auto-jakość się ustaliła, wywołania rysowania i trójkąty (licznik WebGL).
// OCENA: budżet procesora — logika + rysowanie ≤ 70% budżetu klatki urządzenia (zapas na GPU telefonu); zacięcia ≤ 5%.
// SwiftShader renderuje programowo: bezwzględny FPS w kontenerze jest wielokrotnie niższy niż na telefonie — rozstrzyga
// czas pracy wątku JS przy spowolnionym CPU i porównanie przed/po (ten sam tester, ta sama maszyna).
// Wynik: <wyjście>/plynnosc.json (+ historia plynnosc_historia.jsonl) i tabela w konsoli.
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, odczytRysowania, playwright, serwer, statyKlatek, szybkiMecz } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/plynnosc"))); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const PROF = arg("--profile", "iphone,android,desktop").split(",");
const SEK = +arg("--sekundy", 20);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
if (!fs.existsSync(path.join(STRONA, "index.html"))) { console.error(`brak strony ${STRONA} — najpierw: bash scripts/studio-grafiki/szybki.sh`); process.exit(2); }

const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wyniki = [];
for (const n of PROF) {
  const pr = PROFILE[n]; if (!pr) { log("pomijam nieznany profil", n); continue; }
  log(`• ${pr.nazwa}: CPU ${pr.cpu}×, budżet klatki ${pr.budzetMs} ms`);
  const ctx = await b.newContext({ ...pr.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
  await p.addInitScript(licznikRysowania);
  await p.goto(srv.url, { timeout: 180000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true })); });
  await p.reload({ timeout: 180000 });
  const ok = await szybkiMecz(p, { log, ...(arg("--dom") ? { dom: arg("--dom"), gosc: arg("--gosc"), liga: arg("--liga", "") } : {}) });
  const w = { profil: n, nazwa: pr.nazwa, cpu: pr.cpu, budzetMs: pr.budzetMs, bledy };
  if (ok) {
    await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); await p.waitForTimeout(800); // płótno w widoku: poza ekranem scena nie rysuje (IntersectionObserver)
    await p.getByText("1×").first().click({ timeout: 15000 }).catch(() => {});
    await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: pr.cpu });
    await p.waitForTimeout(12000); // auto-jakość dochodzi do poziomu (co 2 s)
    await p.evaluate(() => window.__studio.reset());
    const rys = odczytRysowania(p, SEK * 1000);
    const [r] = await Promise.all([rys]);
    const d = await p.evaluate(() => ({ czasy: window.__studio.czasyKlatek(), perf: window.__studio.perf() }));
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    w.rozbicie = await p.evaluate(() => window.__studio.rozbicie?.() ?? null).catch(() => null); // profiler sceny (koszt grup) — do LOD
    const st = statyKlatek(d.czasy, d.perf.jakosc <= 1 && n !== "desktop" ? 33.3 : pr.budzetMs);
    const watek = +(d.perf.logika + d.perf.rysowanie).toFixed(2);
    Object.assign(w, st ?? {}, { jakosc: d.perf.jakosc, dpr: d.perf.dpr, logika_ms: +d.perf.logika.toFixed(2), rigi_ms: d.perf.rigi_ms ?? null, rigi_n: d.perf.rigi_n ?? null, rigi_pominiete: d.perf.rigi_pominiete ?? null, rysowanie_ms: +d.perf.rysowanie.toFixed(2), watek_ms: watek, ...r,
      ocena: { watek: watek <= pr.budzetMs * 0.7 ? "OK" : "ZA WOLNO", zaciecia: (st?.zaciecia_proc ?? 100) <= 5 ? "OK" : "ZACIĘCIA" } });
  } else w.ocena = { watek: "BRAK SCENY", zaciecia: "BRAK SCENY" };
  wyniki.push(w); log("  ", JSON.stringify(w));
  await ctx.close();
}
await b.close(); srv.zamknij();
const zapis = { data: new Date().toISOString(), strona: STRONA, sekundy: SEK, wyniki };
fs.writeFileSync(path.join(WY, "plynnosc.json"), JSON.stringify(zapis, null, 1));
fs.appendFileSync(path.join(WY, "plynnosc_historia.jsonl"), JSON.stringify(zapis) + "\n");
console.log("\nprofil    | jakość | wątek JS ms (logika+rys.) | szkielety ms (przeliczone/pominięte na klatkę) | p50/p95/p99 ms | zacięcia | >100 ms | wywołania | trójkąty | ocena");
for (const w of wyniki) console.log(`${w.profil.padEnd(9)} | ${String(w.jakosc ?? "-").padEnd(6)} | ${String(w.watek_ms ?? "-").padEnd(6)} (${w.logika_ms ?? "-"}+${w.rysowanie_ms ?? "-"})`.padEnd(48) + ` | ${w.rigi_ms ?? "-"} (${w.rigi_n ?? "-"}/${w.rigi_pominiete ?? "-"}) | ${w.ms_p50 ?? "-"}/${w.ms_p95 ?? "-"}/${w.ms_p99 ?? "-"} | ${w.zaciecia_proc ?? "-"}% | ${w.klatki_ponad_100ms ?? "-"} | ${w.wywolania ?? "-"} | ${w.trojkaty ?? "-"} | ${w.ocena.watek}/${w.ocena.zaciecia}`);
for (const w of wyniki.filter((x) => x.rozbicie)) { console.log(`\nprofiler sceny — ${w.profil} (jakość ${w.jakosc}): grupa | wywołania | trójkąty`); for (const r of w.rozbicie.slice(0, 30)) console.log(`  ${r.nazwa.padEnd(28)} ${String(r.wywolania).padStart(5)} ${String(r.trojkaty).padStart(9)}`); }
console.log(`\nwynik: ${path.join(WY, "plynnosc.json")}`);
