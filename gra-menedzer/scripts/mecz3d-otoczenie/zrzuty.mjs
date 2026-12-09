#!/usr/bin/env node
// ZRZUTY OTOCZENIA MECZU 3D (studio meczu): trybuny, służby, ławka, fotoreporterzy, podający piłki — Ekstraklasa, III liga, klasa B.
// Profil iPhone 390×844 (DPR 2, dotyk, UA iOS). Szybki build strony (scripts/studio-grafiki/szybki.sh) serwowany lokalnie.
//   node scripts/mecz3d-otoczenie/zrzuty.mjs --strona <katalog szybkiego buildu> --wyjscie <katalog> [--scenariusze esa,iii,b] [--klatki]
// Ujęcia stałe (te same przed i po): TV, ławka, za bramką, trybuna naprzeciw, sektor gości, z góry. „--klatki” (wersja po):
// krótkie sekwencje reakcji wymuszonych przez __studio.otoczenie.wymus (gol, kartka, fala, latarki, koniec, zmiana, wychodzenie).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROFILE, ARGUMENTY_GL, playwright, serwer, zrzutPlotna } from "../studio-meczu/urzadzenia.mjs";

const TU = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const STRONA = path.resolve(arg("--strona", ""));
const WY = path.resolve(arg("--wyjscie", "zrzuty_otoczenia")); fs.mkdirSync(WY, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const SCEN = [
  { id: "esa", liga: "PKO BP Ekstraklasa", dom: "Lech Poznań", gosc: "Legia Warszawa", warunki: { noc: false, wieczor: true, pogoda: "slonce" }, data: "2026-10-03", godz: "20:15", D: 105, S: 68 },
  { id: "iii", liga: "Betclic 3. Liga", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-09-19", godz: "15:00", D: 102, S: 65 },
  { id: "b", woj: "Śląskie", ligaRe: "Klasa B", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-10-11", godz: "15:00", D: 96, S: 58 },
];
const wybrane = arg("--scenariusze", "esa,iii,b").split(",");

const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wyniki = {};
try {
  for (const sc of SCEN.filter((x) => wybrane.includes(x.id))) {
    const kat = path.join(WY, sc.id); fs.mkdirSync(kat, { recursive: true });
    const ctx = await b.newContext({ ...PROFILE.iphone.kontekst, locale: "pl-PL" }); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 300))); p.on("dialog", (d) => d.dismiss());
    p.on("console", (m) => { if (m.type() === "error" && !/favicon|429|net::|Failed to load resource/.test(m.text())) bledy.push("konsola: " + m.text().slice(0, 200)); });
    const czekaj = (ms) => p.waitForTimeout(ms);
    const klik = async (t, { dokladnie = false, limit = 10000, ostatni = false } = {}) => {
      const loc = typeof t === "string" ? p.getByText(t, { exact: dokladnie }) : t; const el = ostatni ? loc.last() : loc.first();
      for (let i = 0; i < 2; i++) {
        try { await el.waitFor({ state: "visible", timeout: limit }); } catch { continue; }
        try { await el.scrollIntoViewIfNeeded({ timeout: 3000 }); } catch { /* */ }
        try { await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { /* */ }
        try { const bb = await el.boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await czekaj(1200); return true; } } catch { /* */ }
      }
      log("  ⚠ brak przycisku:", typeof t === "string" ? t : "lokator"); return false;
    };
    const st = { zrzuty: [], bledy };
    try {
      await p.goto(srv.url, { timeout: 180000 });
      await p.evaluate((sc) => { localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0");
        localStorage.setItem("dz_zrzuty_warunki", JSON.stringify(sc.warunki));
        localStorage.setItem("dz_studio", JSON.stringify({ tv: true, data: sc.data, godz: sc.godz, jakosc: 2, bezWyjscia: true, dtMaks: 0.25 })); }, sc);
      await p.reload({ timeout: 180000 });
      await p.getByText("Szybki mecz").first().waitFor({ state: "visible", timeout: 120000 }); await czekaj(2000);
      await klik("Szybki mecz"); await czekaj(2500);
      if (sc.woj) await klik(sc.woj, { dokladnie: true });
      const ligaLoc = sc.liga ? p.getByText(sc.liga, { exact: false }) : p.getByText(new RegExp("^" + sc.ligaRe));
      await klik(ligaLoc); await czekaj(1500);
      if (sc.dom) { await klik(sc.dom, { dokladnie: true }); await klik(sc.gosc, { dokladnie: true }); }
      else { const kl = p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }); await klik(kl.nth(0)); await klik(kl.nth(1)); }
      await p.screenshot({ path: path.join(kat, "00_wybor.png") }).catch(() => {});
      await klik("Graj mecz", { dokladnie: true }); await czekaj(8000);
      if (await klik("Zasymuluj przedmecz", { limit: 60000 })) await czekaj(5000);
      await klik("Rozpocznij mecz", { limit: 90000 }); await czekaj(8000);
      const c = await p.$("canvas"); const bb = c && await c.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await p.waitForFunction(() => !!window.__studio, null, { timeout: 180000 }).catch(() => bledy.push("brak __studio"));
      await czekaj(6000);
      const ot = await p.evaluate(() => window.__studio?.otoczenie?.stan?.() ?? null);
      st.plan = ot;
      const D = ot?.dl ?? sc.D, S = ot?.szer ?? sc.S;
      const zr = async (n) => { const f = path.join(kat, n + ".png"); if (await zrzutPlotna(p, f)) st.zrzuty.push(path.relative(WY, f)); };
      const uj = async (poz, cel, ms = 3500) => { await p.evaluate(([a, b2]) => window.__studio?.ujecie(a, b2, 600), [poz, cel]); await czekaj(ms); };
      const UJ = {
        lawka: [[-3, 4.2, S / 2 - 15], [-10, 1.1, S / 2 + 2.2]],
        zaBramka: [[-(D / 2 - 16), 4.5, -9], [-(D / 2 + 3), 1.0, 2]],
        trybuna: [[0, 7, S / 2 - 6], [0, 4, -(S / 2 + 14)]],
        sektorGosci: [[D / 2 - 34, 6, -S / 2 + 12], [D / 2 - 8, 3, -S / 2 - 9]],
        barierka: [[0, 3.5, -S / 2 + 12], [0, 1.4, S / 2 + 6]],
        zGory: [[0, 52, 64], [0, 0, 0]],
      };
      if (await klik("TV", { limit: 20000 })) { await czekaj(5000); await zr("01_tv"); }
      let i = 2;
      for (const [n, [poz, cel]] of Object.entries(UJ)) { await uj(poz, cel); await zr(String(i++).padStart(2, "0") + "_" + n); }
      st.perf = await p.evaluate(() => window.__studio?.pomiar?.(4) ?? null);
      // krótkie klatki reakcji (wersja z uchwytem otoczenia)
      if (flaga("--klatki") && ot) {
        const seria = async (n, wymus, [poz, cel], ile = 5, co = 450) => {
          await p.evaluate(([a, b2]) => window.__studio?.ujecie(a, b2, 900), [poz, cel]); await czekaj(2500);
          await p.evaluate((w) => window.__studio.otoczenie.wymus(w), wymus);
          for (let k = 0; k < ile; k++) { await czekaj(co); await zr(`k_${n}_${k}`); }
        };
        await seria("gol", "gol", UJ.trybuna);
        await seria("kartka", "kartkaDom", UJ.trybuna);
        await seria("fala", "fala", UJ.trybuna, 6, 700);
        await seria("zmiana", "zmiana", [[-6, 3.6, S / 2 - 12], [-12, 1.6, S / 2 + 2]], 5, 700);
        await seria("rozgrzewka", "rozgrzewka", [[-(D / 2 - 18), 5, S / 2 - 12], [-(D / 2 + 2), 1, S / 2 - 6]], 4, 15000); // SwiftShader: ok. 0,5 s sceny na 1 s — rezerwowi idą ~45 m z ławki
        await seria("latarki", "latarki", UJ.trybuna, 3, 600);
        await seria("wychodza", "wychodza", UJ.trybuna, 4, 1500);
        st.log = await p.evaluate(() => window.__studio.otoczenie.stan()?.log ?? []);
      }
    } catch (e) { bledy.push("wyjątek: " + e.message.split("\n")[0].slice(0, 200)); await zrzutPlotna(p, path.join(kat, "awaria.png")).catch(() => {}); }
    wyniki[sc.id] = st; log(`• ${sc.id}: zrzutów ${st.zrzuty.length}, błędów ${bledy.length}`, bledy.slice(0, 3).join(" | "));
    await ctx.close();
  }
} finally { await b.close(); srv.zamknij(); }
fs.writeFileSync(path.join(WY, `wyniki_${wybrane.join("_")}.json`), JSON.stringify(wyniki, null, 1));
log("wyniki:", path.join(WY, `wyniki_${wybrane.join("_")}.json`));
void TU;
