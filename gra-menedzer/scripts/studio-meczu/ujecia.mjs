#!/usr/bin/env node
// STUDIO UJĘĆ MECZU — zrzuty do oceny wzrokowej realizacji TV i animacji na profilach urządzeń (iPhone / Android / komputer).
//   node scripts/studio-meczu/ujecia.mjs [--profil iphone] [--strona katalog] [--wyjscie katalog] [--tylko tv,powtorka,cieszynki,murawa]
//        [--kariera]   ← zamiast „Szybkiego meczu”: start kariery (Lech) i mecz DOMOWY na żywo — prawdziwy stan murawy z haka
// Domyślna strona: szybki build studia grafiki (bash scripts/studio-grafiki/szybki.sh).
// Co powstaje (<wyjście>/<profil>/):
//   tv_*.png             — kamera TV w grze, zza bramki (przycisk kamery), sekwencja
//   powt_NN.png          — powtórka z kilku kamer (generator ujęć realizm3d/ujeciaTV; nazwa kamery na planszy)
//   cieszynka_T_W.png    — pokaz cieszynek z generatora (realizm3d/cieszynki) przez __studio.cieszynka(typ, wariant)
//   murawa_*.png         — koło środkowe z góry: wzór koszenia z haka murawy (kariera) albo podgląd wzorów (murawaTest)
//   arkusz.png           — miniatury wszystkiego; ujecia.json — wywołania/trójkąty (licznik WebGL) i stan murawy
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, odczytRysowania, playwright, serwer, szybkiMecz, zrzutPlotna } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const PR = arg("--profil", "iphone"), pr = PROFILE[PR];
const WY = path.join(path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/ujecia"))), PR + (flaga("--kariera") ? "_kariera" : ""));
fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
// krok czasu sceny na klatkę: programowy render (SwiftShader) daje 1–3 kl./s — bez większego kroku powtórka (0,5×)
// i cieszynki ledwo ruszają w kolejnych zrzutach; 0,2 s ≈ obraz z telefonu co 4.–6. klatkę (--dt 0.05 = jak w grze)
const DT = +arg("--dt", 0.2);
const TYLKO = arg("--tylko") ? new Set(arg("--tylko").split(",")) : null; const chce = (s) => !TYLKO || TYLKO.has(s);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...pr.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200))); p.on("dialog", (d) => d.accept().catch(() => {}));
await p.addInitScript(licznikRysowania); await p.addInitScript(() => { window.__dzPomiar = true; });
const pliki = [], dane = { profil: PR, kariera: flaga("--kariera"), rysowanie: {}, bledy };
const zrzut = async (n) => { const f = await zrzutPlotna(p, path.join(WY, n + ".png")); if (f) { pliki.push(f); log("📸", n); } };
const ujecie = (poz, cel, t = 30) => p.evaluate(([a, c, t]) => window.__studio.ujecie(a, c, t), [poz, cel, t]);
const klik = async (t, limit = 8000) => { try { await p.getByText(t).first().click({ timeout: limit }); await p.waitForTimeout(1200); return true; } catch { return false; } };

await p.goto(srv.url, { timeout: 180000 });
await p.evaluate((DT) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, dtMaks: DT })); }, DT);
await p.reload({ timeout: 180000 });
let ok = false;
if (flaga("--kariera")) {
  // kariera: nowa gra (Lech), wzór koszenia „szachownica” + logo w kole w stanie murawy, terminarz z meczem domowym, dzień meczu
  await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 }); await p.waitForTimeout(2000);
  await klik("Nowa kariera"); await klik("PKO BP Ekstraklasa"); await p.waitForTimeout(800);
  const w = p.locator("div", { hasText: "Lech Poznań" }).filter({ hasText: "Wybierz ›" }).last();
  try { await w.getByText("Wybierz ›").first().click({ timeout: 8000 }); } catch { await klik("Wybierz ›"); }
  await p.waitForTimeout(6000); if (await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false)) await klik("Pomiń samouczek");
  await klik("Klub"); await p.waitForTimeout(1500);
  const gosp = await p.evaluate(() => { const s = window.__dz?.stan(); if (!s) return "brak __dz"; const moj = s.mojKlub; let n = 0;
    for (const l of s.ligi ?? []) for (const runda of l.terminarz ?? []) for (const para of runda) if (para[1] === moj) { para[1] = para[0]; para[0] = moj; n++; } // test: każdy mecz u siebie
    window.__dz.odswiez(); return `zamienione pary: ${n}`; });
  log("  terminarz:", gosp);
  for (let i = 0; i < 40; i++) {
    if (await p.getByText("Na żywo").first().isVisible().catch(() => false)) break;
    await p.evaluate(() => { const d = window.__dz, s = d.stan(); d.dalejDzien(s); const st = s.murawa; if (st?.koszenie) { st.koszenie.wzor = "szachownica"; st.koszenie.logo = true; } d.odswiez(); });
    await p.waitForTimeout(1500);
  }
  dane.murawaStan = await p.evaluate(() => { const st = window.__dz.stan().murawa; return st ? { wzor: st.koszenie?.wzor, logo: st.koszenie?.logo, pasy: st.koszenie?.pasy } : null; });
  log("  murawa w stanie gry:", JSON.stringify(dane.murawaStan));
  if (await klik("Na żywo", 15000)) {
    for (let i = 0; i < 6 && !(await klik("Zasymuluj przedmecz", 10000)); i++) await p.waitForTimeout(4000);
    await klik("Rozpocznij mecz", 20000); await p.waitForTimeout(3000);
    const c = await p.$("canvas"); const bb = c && await c.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    ok = await p.waitForFunction(() => !!window.__studio, null, { timeout: 180000 }).then(() => true).catch(() => false);
  } else log("  ⚠ nie znaleziono meczu na żywo");
} else ok = await szybkiMecz(p, { log });

if (ok) {
  await klik("1×", 5000); await p.waitForTimeout(25000);
  dane.murawa = await p.evaluate(() => window.__studio.murawa?.() ?? null);
  if (chce("murawa")) {
    await ujecie([0, 30, 26], [0, 0, 0]); await p.waitForTimeout(2500); await zrzut("murawa_stan_gry"); // to, co daje hak (kariera: prawdziwy stan)
    if (!flaga("--kariera")) for (const wz of ["szachownica", "romby", "pasyWzdluz", "kratka"]) { await p.evaluate((w) => window.__studio.murawaTest?.(w, true), wz); await ujecie([0, 30, 26], [0, 0, 0]); await p.waitForTimeout(1500); await zrzut("murawa_" + wz); }
  }
  if (chce("tv")) {
    await p.evaluate(() => window.__studio.ujecie([0, 0, 0], [0, 0, 0], 0)); await p.waitForTimeout(3000);
    await zrzut("tv_1"); dane.rysowanie.tv = await odczytRysowania(p, 4000); await zrzut("tv_2");
    if (await klik("Zza bramki", 10000)) { await p.waitForTimeout(4000); await zrzut("tv_zza_bramki"); dane.rysowanie.zza_bramki = await odczytRysowania(p, 3000); await klik("Reżyser", 8000) || await klik("TV", 5000); }
  }
  if (chce("cieszynki")) {
    for (const [t, w] of [[1, "samolot"], [3, "brak"], [0, "cisza"], [0, "nazwisko"], [4, "brak"], [6, "brak"]]) {
      let kto = null; for (let k = 0; k < 15 && !kto; k++) { kto = await p.evaluate(([t, w]) => window.__studio.cieszynka?.(t, w) ?? null, [t, w]); if (!kto) await p.waitForTimeout(2000); } if (!kto) continue;
      await p.waitForTimeout(1800); await zrzut(`cieszynka_${t}_${w}`); await p.waitForTimeout(5000);
    }
  }
  if (chce("powtorka")) {
    let pw = false; for (let k = 0; k < 12 && !pw; k++) { pw = await p.evaluate(() => window.__studio.powtorka()); if (!pw) await p.waitForTimeout(8000); }
    if (pw) { dane.powtorka = [];
      for (let i = 0; i < 12; i++) { await p.waitForTimeout(1500); dane.powtorka.push(await p.evaluate(() => window.__studio.stanPowtorki?.() ?? null)); await zrzut("powt_" + String(i).padStart(2, "0")); }
      dane.rysowanie.powtorka = await odczytRysowania(p, 2000); }
  }
  dane.perf = await p.evaluate(() => window.__studio.perf());
} else bledy.push("scena meczu nie wystartowała");
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "ujecia.json"), JSON.stringify(dane, null, 1));
// arkusz miniatur (strona HTML → zrzut)
if (pliki.length) {
  const kol = 4, sz = 320;
  const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;width:${kol * sz}px">${pliki.map((f) => `<div style="width:${sz}px;font:11px sans-serif;color:#ccc"><img src="file://${f}" style="width:${sz}px">${path.basename(f)}</div>`).join("")}</body>`;
  fs.writeFileSync(path.join(WY, "arkusz.html"), html);
  const b2 = await chromium.launch(); const a = await b2.newPage({ viewport: { width: kol * sz, height: 400 } });
  await a.goto("file://" + path.join(WY, "arkusz.html")); await a.waitForTimeout(800); await a.screenshot({ path: path.join(WY, "arkusz.png"), fullPage: true }); await b2.close();
}
log(`gotowe: ${WY} (zrzutów ${pliki.length}, błędów ${bledy.length})`, JSON.stringify(dane.rysowanie));
