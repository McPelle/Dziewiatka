#!/usr/bin/env node
// Zrzuty STUDIA POGODY I ŚWIATŁA na buildzie strony (PWA) — emulacja iPhone'a (UA, dotyk, 390×844, deviceScaleFactor 1),
// „Szybki mecz” z wymuszoną datą GRY, godziną i pogodą; kamera TV + zbliżenie; pomiar kosztu klatki (scena zamrożona:
// ms, wywołania rysowania, trójkąty) ze studiem i bez niego (dz_studio.pogodaSwiatlo.wylacz) — budżet „nie gorszy niż przed”.
//   node scripts/pogoda-swiatlo/zrzuty.mjs --strona <build> [--wyjscie katalog] [--scenariusze a,b] [--warianty po,przed] [--port 8771]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright")); }
const { chromium, devices } = pw;
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const TMP = fs.existsSync((process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad")) ? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") : os.tmpdir();
const WY = path.resolve(arg("--wyjscie", path.join(TMP, "pogoda_swiatlo")));
const STRONA = path.resolve(arg("--strona", path.join(WY, "strona")));
const PORT = +arg("--port", 8771);
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

export const SCENARIUSZE = [
  { id: "sierpien_1700_slonce", liga: "PKO BP Ekstraklasa", dom: "Lech Poznań", gosc: "Legia Warszawa", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-08-22", godz: "17:00" },
  { id: "pazdziernik_1900_deszcz_jupitery", liga: "PKO BP Ekstraklasa", dom: "Górnik Zabrze", gosc: "Raków Częstochowa", warunki: { noc: true, wieczor: false, pogoda: "deszcz" }, data: "2026-10-17", godz: "19:00" },
  { id: "listopad_mgla_dolina", liga: "Betclic 2. Liga", dom: "Sandecja Nowy Sącz", gosc: "Olimpia Grudziądz", warunki: { noc: false, wieczor: false, pogoda: "mgla" }, data: "2026-11-14", godz: "13:00" },
  { id: "styczen_snieg_sztuczna", liga: "Betclic 2. Liga", dom: "Zawisza Bydgoszcz", gosc: "Olimpia Grudziądz", warunki: { noc: false, wieczor: false, pogoda: "snieg" }, data: "2027-01-23", godz: "13:00", nadpisz: { murawa: "sztuczna" } },
  // pory roku (mechanizm pogody: engine/pogoda — liście jesienią, szron na trybunach i czapki kibiców w grudniu, grad, upał)
  { id: "pazdziernik_1445_liscie", liga: "PKO BP Ekstraklasa", dom: "Cracovia", gosc: "Lech Poznań", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-10-24", godz: "14:45" },
  { id: "grudzien_1230_mroz_szron", liga: "PKO BP Ekstraklasa", dom: "Jagiellonia Białystok", gosc: "Pogoń Szczecin", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-12-05", godz: "12:30" },
  { id: "lipiec_1800_upal", liga: "PKO BP Ekstraklasa", dom: "Raków Częstochowa", gosc: "Lech Poznań", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-07-25", godz: "18:00" },
  { id: "klasaB_wrzesien_1730_bez_jupiterow", woj: "Śląskie", liga: "Klasa B", warunki: { noc: false, wieczor: true, pogoda: "slonce" }, data: "2026-09-26", godz: "17:30" },
];

async function przebieg(b, sc, wariant) {
  const kat = path.join(WY, sc.id); fs.mkdirSync(kat, { recursive: true });
  const ip = devices["iPhone 13"];
  const ctx = await b.newContext({ ...ip, viewport: { width: 390, height: 844 }, deviceScaleFactor: +arg("--dpr", 1), locale: "pl-PL" });
  const p = await ctx.newPage(); p.setDefaultTimeout(120000);
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 300))); p.on("dialog", (d) => d.dismiss());
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|429|net::|Failed to load resource/.test(m.text())) bledy.push("konsola: " + m.text().slice(0, 200)); });
  const klik = async (t, { dokladnie = false, limit = 8000, ostatni = dokladnie } = {}) => {
    const loc = typeof t === "string" ? (dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t; const el = ostatni ? loc.last() : loc.first();
    for (let i = 0; i < 2; i++) {
      try { await el.waitFor({ state: "visible", timeout: limit }); } catch { continue; }
      try { await el.scrollIntoViewIfNeeded({ timeout: 3000 }); } catch { /* */ }
      try { await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { /* */ }
      try { const bb = await el.boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await czekaj(1200); return true; } } catch { /* */ }
    }
    log("  ⚠ brak przycisku:", typeof t === "string" ? t : "lokator"); return false;
  };
  const zrzut = async (n) => {
    const f = path.join(kat, `${wariant}_${n}.png`);
    const url = await p.evaluate(() => window.__studio ? Promise.race([window.__studio.zrzut(), new Promise((r) => setTimeout(() => r(""), 30000))]) : "").catch(() => "");
    if (url && url.startsWith("data:image/png")) fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64")); else { try { await p.screenshot({ path: f, timeout: 90000 }); } catch { return null; } }
    return path.relative(WY, f);
  };
  const st = { scenariusz: sc.id, wariant, zrzuty: {}, bledy };
  try {
    await p.goto(`http://localhost:${PORT}/`, { timeout: 180000 });
    await p.evaluate(({ sc, wariant }) => {
      localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0");
      localStorage.setItem("dz_zrzuty_warunki", JSON.stringify(sc.warunki));
      localStorage.setItem("dz_studio", JSON.stringify({ tv: true, data: sc.data, godz: sc.godz, jakosc: 2, bezWyjscia: true, dtMaks: 0.25, pogodaSwiatlo: { ...(sc.nadpisz ?? {}), wylacz: wariant === "przed" } }));
    }, { sc, wariant });
    await p.reload({ timeout: 180000 });
    await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 120000 });
    await czekaj(2500);
    if (wariant === "po") { await czekaj(6000); const f = path.join(kat, "po_00_menu.png"); try { await p.screenshot({ path: f, timeout: 90000 }); st.zrzuty.menu = path.relative(WY, f); } catch { /* */ } }
    const dokl = (t) => !t.startsWith("PKO") && !t.startsWith("Betclic") && !t.startsWith("Klasa"); // nazwy lig regionalnych mają dopisek grupy
    const klikDo = async (t, oczek, opc = {}) => { for (let i = 0; i < 4; i++) { await klik(t, opc); try { await p.getByText(oczek, { exact: dokl(oczek) }).first().waitFor({ state: "visible", timeout: 20000 }); return true; } catch { /* */ } } return false; };
    await klikDo("Szybki mecz", sc.woj ?? sc.liga);
    if (sc.woj) await klikDo(sc.woj, sc.liga, { dokladnie: true });
    await klik(sc.liga, { dokladnie: dokl(sc.liga) }); await czekaj(1500);
    if (sc.dom) { await klik(sc.dom, { dokladnie: true }); await klik(sc.gosc, { dokladnie: true }); }
    else { const kl = p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }).filter({ hasText: sc.liga }); await klik(kl.nth(0)); await klik(kl.nth(1)); }
    (await klik("Graj mecz", { dokladnie: true, ostatni: false })) || (await klik("▶ Graj mecz", { dokladnie: true, ostatni: false })); await czekaj(8000);
    if (await klik("Zasymuluj przedmecz", { limit: 60000 })) await czekaj(5000);
    await klik("Rozpocznij mecz", { limit: 90000 }); await czekaj(10000);
    await p.waitForFunction(() => !!window.__studio, null, { timeout: 150000 }).catch(() => {});
    const ma = await p.evaluate(() => !!window.__studio);
    if (!ma) bledy.push("brak uchwytu __studio");
    await klik("TV", { limit: 20000 }); await czekaj(7000);
    st.zrzuty.tv = await zrzut("01_tv");
    if (wariant === "po" && !process.argv.includes("--pomiar")) {
      // ujęcie szerokie z trybuny (niebo, maszty, trybuna naprzeciw) i niskie przy linii (murawa, krople, kałuże)
      if (ma) { await p.evaluate(() => window.__studio.ujecie([0, 26, 92], [0, 8, -40], 12)); await czekaj(5000); st.zrzuty.szeroko = await zrzut("02_szeroko"); }
      if (ma) { await p.evaluate(() => window.__studio.ujecie([-30, 1.6, 30], [-12, 1.0, 10], 12)); await czekaj(5000); st.zrzuty.nisko = await zrzut("03_nisko"); }
      if (ma) { await p.evaluate(() => window.__studio.ujecie([10, 2.2, 22], [-20, 30, -60], 12)); await czekaj(5000); st.zrzuty.niebo = await zrzut("05_niebo"); }
      // pory roku (engine/pogoda): kibice z bliska (czapki), trybuna i dach z góry (szron/śnieg), linia boczna (liście)
      // ten sam kadr z warstwą pór roku i bez niej (window.__sezonPogody — tylko przy dz_studio)
      const sezonAB = async (n) => { if (await p.evaluate(() => !!window.__sezonPogody)) { await p.evaluate(() => window.__sezonPogody.wlacz(false)); await czekaj(2500); st.zrzuty[n + "_bez"] = await zrzut(n + "_bez_sezonu"); await p.evaluate(() => window.__sezonPogody.wlacz(true)); await czekaj(1500); } };
      if (ma) { st.sezon = await p.evaluate(() => window.__sezonPogody?.sezon?.() ?? null); log("  sezon:", JSON.stringify(st.sezon)); }
      if (ma) { await p.evaluate(() => window.__studio.ujecie([6, 9, -24], [0, 8, -52], 12)); await czekaj(5000); st.zrzuty.trybuna = await zrzut("06_trybuna"); await sezonAB("06_trybuna"); }
      if (ma) { await p.evaluate(() => window.__studio.ujecie([-20, 45, 10], [0, 10, -48], 12)); await czekaj(5000); st.zrzuty.dach = await zrzut("07_dach"); await sezonAB("07_dach"); }
      if (ma) { await p.evaluate(() => window.__studio.ujecie([-8, 1.4, 31], [-26, 0.2, 35.5], 12)); await czekaj(5000); st.zrzuty.linia = await zrzut("08_linia"); await sezonAB("08_linia"); }
      if (await klik("Zbliżenie", { limit: 15000 })) { await czekaj(5000); st.zrzuty.zblizenie = await zrzut("04_zblizenie"); }
      await klik("TV", { limit: 15000 }); await czekaj(3000);
    }
    if (ma) {
      // pomiar w STAŁYM ujęciu (ta sama kamera w obu wariantach — reżyser nie zmienia kadru między „przed” i „po”)
      await p.evaluate(() => window.__studio.ujecie([0, 24, 78], [0, 0, 0], 120)); await czekaj(5000);
      st.perf = await p.evaluate(() => window.__studio.perf());
      const pomiary = []; for (let i = 0; i < 5; i++) { pomiary.push(await p.evaluate(() => window.__studio.pomiar(4))); await czekaj(800); }
      pomiary.sort((a, b) => a.ms - b.ms); st.pomiar = pomiary[2]; // mediana z 5
      // A/B w tej samej scenie (bez studia ↔ ze studiem), 4 pary — odporne na zmiany sceny między uruchomieniami
      if (wariant === "po" && await p.evaluate(() => !!window.__pogodaSwiatlo)) {
        const ab = { bez: [], ze: [] };
        for (let i = 0; i < 4; i++) for (const on of [false, true]) {
          await p.evaluate((on) => window.__pogodaSwiatlo.wlacz(on), on); await czekaj(700);
          ab[on ? "ze" : "bez"].push(await p.evaluate(() => window.__studio.pomiar(4)));
        }
        const med = (a) => { const v = a.map((x) => x.ms).sort((x, y) => x - y); return +((v[1] + v[2]) / 2).toFixed(1); };
        st.ab = { bez_ms: med(ab.bez), ze_ms: med(ab.ze), bez_wywolania: ab.bez[0].wywolania, ze_wywolania: ab.ze[0].wywolania };
        log("  A/B:", JSON.stringify(st.ab));
      }
      await p.evaluate(() => window.__studio.reset()); await czekaj(6000);
      const cz = await p.evaluate(() => window.__studio.czasyKlatek()); const v = cz.filter((x) => x > 0 && x < 3000);
      st.fps = v.length ? +(1000 / (v.reduce((a, b2) => a + b2, 0) / v.length)).toFixed(1) : null;
    }
  } catch (e) { bledy.push("wyjątek: " + e.message.split("\n")[0].slice(0, 200)); try { await zrzut("awaria"); } catch { /* */ } }
  await ctx.close();
  log(`• ${sc.id}/${wariant}: zrzuty ${Object.keys(st.zrzuty).length}, pomiar ${JSON.stringify(st.pomiar ?? null)}, fps ${st.fps}, perf ${JSON.stringify(st.perf ? { pora: st.perf.pora, slonceSt: st.perf.slonceSt, temp: st.perf.temp } : null)}, błędy ${bledy.length ? bledy.join(" | ") : 0}`);
  return st;
}

(async () => {
  if (!fs.existsSync(path.join(STRONA, "index.html"))) { console.error("Brak builda:", STRONA); process.exit(2); }
  const srv = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: STRONA, stdio: "ignore" });
  await czekaj(1500);
  const wybrane = arg("--scenariusze") ? arg("--scenariusze").split(",") : SCENARIUSZE.map((s) => s.id);
  const warianty = (arg("--warianty") ?? "po").split(",");
  const plik = path.join(WY, "wyniki.json");
  const wyniki = fs.existsSync(plik) ? JSON.parse(fs.readFileSync(plik, "utf8")) : [];
  try {
    for (const sc of SCENARIUSZE) if (wybrane.includes(sc.id)) for (const w of warianty) {
      const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
      let st; try { st = await przebieg(b, sc, w); } catch (e) { st = { scenariusz: sc.id, wariant: w, bledy: [String(e).slice(0, 200)] }; }
      await b.close().catch(() => {});
      const i = wyniki.findIndex((x) => x.scenariusz === sc.id && x.wariant === w); if (i >= 0) wyniki[i] = st; else wyniki.push(st);
      fs.writeFileSync(plik, JSON.stringify(wyniki, null, 1));
    }
  } finally { srv.kill(); }
})();
