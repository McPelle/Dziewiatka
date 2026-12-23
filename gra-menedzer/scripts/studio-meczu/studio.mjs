#!/usr/bin/env node
// STUDIO OBRAZU MECZU — pętla: render → pomiar FPS → ocena wzrokowa (zrzuty i sekwencje klatek przed/po) → poprawka.
//   node scripts/studio-meczu/studio.mjs [--buduj] [--strona katalog] [--scenariusze a,b] [--warianty przed,po] [--sekundy 6]
//        [--bez-fps] [--bez-throttle] [--wyjscie katalog] [--port 8766]
// Otwiera BUILD STRONY (folder PWA jak na gh-pages: expo export + scripts/build-strona.mjs) przez lokalny serwer HTTP, wchodzi
// w „Szybki mecz” z wymuszonymi warunkami (localStorage: dz_zrzuty_warunki — pora i pogoda; dz_studio — data GRY, godzina,
// obraz TV włączony/wyłączony, poziom jakości) i dla każdego scenariusza robi: zrzuty kamer (TV, zbliżenie), sekwencję klatek
// kamery TV, sekwencję powtórki (kilka ujęć), pomiar FPS na poziomach jakości 3…0 przy CPU 1× i 4× (CDP), raport HTML + JSON.
// Wariant „przed” = dotychczasowy obraz (dz_studio.tv=false), „po” = obraz TV — w tej samej kompilacji, te same warunki.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }

const TU = path.dirname(fileURLToPath(import.meta.url));
const GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const flaga = (n) => process.argv.includes(n);
const TMP = process.env.STUDIO_TMP || (fs.existsSync((process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad")) ? (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") : path.join(os.tmpdir(), "dziewiatka-studio"));
const WY = path.resolve(arg("--wyjscie", path.join(TMP, "studio_meczu")));
const STRONA = path.resolve(arg("--strona", path.join(WY, "strona")));
const PORT = +arg("--port", 8766);
const SEK = +arg("--sekundy", 6);
fs.mkdirSync(WY, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));

/** Scenariusze: liga/kluby (Szybki mecz), warunki pory i pogody, data GRY i godzina meczu (słońce, pora roku, temperatura). */
const SCENARIUSZE = [
  { id: "ekstraklasa_dzien", liga: "PKO BP Ekstraklasa", dom: "Lech Poznań", gosc: "Legia Warszawa", warunki: { noc: false, wieczor: false, pogoda: "slonce" }, data: "2026-08-29", godz: "15:00" },
  { id: "ekstraklasa_noc", liga: "PKO BP Ekstraklasa", dom: "Górnik Zabrze", gosc: "Raków Częstochowa", warunki: { noc: true, wieczor: false, pogoda: "slonce" }, data: "2026-10-24", godz: "20:30" },
  { id: "klasaB_deszcz", woj: "Śląskie", liga: "Klasa B", warunki: { noc: false, wieczor: false, pogoda: "deszcz" }, data: "2026-09-26", godz: "16:00" },
  { id: "zima_snieg", liga: "PKO BP Ekstraklasa", dom: "Jagiellonia Białystok", gosc: "Pogoń Szczecin", warunki: { noc: true, wieczor: false, pogoda: "snieg" }, data: "2027-02-20", godz: "17:30" },
];

function buduj() {
  const dist = path.join(WY, "dist");
  log("• kompilacja strony (expo export + build-strona) →", STRONA);
  fs.rmSync(dist, { recursive: true, force: true });
  for (let proba = 1; ; proba++) { // przy braku pamięci (kilka kompilacji naraz) bundler bywa ubijany — ponowienie
    try { execSync(`npx expo export --platform web --output-dir ${dist}`, { cwd: GRA, stdio: "ignore", timeout: 1500000 }); break; }
    catch (e) { if (proba >= 3) throw e; log(`  kompilacja nieudana (${e.status ?? e.signal}), ponawiam…`); fs.rmSync(dist, { recursive: true, force: true }); }
  }
  // --webp: pełne przekodowanie obrazów jak w wydaniu (pierwszy raz ~20 min); domyślnie kopia build-strona bez WebP (test lokalny)
  let skrypt = path.join(GRA, "scripts/build-strona.mjs");
  if (!flaga("--webp")) {
    const kopia = path.join(WY, "narz/scripts/build-strona.mjs"); fs.mkdirSync(path.dirname(kopia), { recursive: true });
    let src = fs.readFileSync(skrypt, "utf8").replace(/const REPO = [^;]+;/, `const REPO = ${JSON.stringify(GRA)};`);
    src = src.replace(/JSON\.parse\(execFileSync\("python3", \[join\(REPO, "scripts\/paczka\/webp\.py"\)[^\n]*?\|\| "\{\}"\)/, "{}");
    fs.writeFileSync(kopia, src); skrypt = kopia;
  }
  execSync(`node ${skrypt} ${dist} ${STRONA}`, { cwd: GRA, stdio: "ignore" });
}

// ———————————————————— pomiary w przeglądarce
const STATY = (czasy) => {
  const v = czasy.filter((x) => x > 0 && x < 2000).sort((a, b) => a - b); if (!v.length) return null;
  const q = (p) => +v[Math.min(v.length - 1, Math.floor(v.length * p))].toFixed(1), sr = v.reduce((a, b) => a + b, 0) / v.length;
  return { klatek: v.length, fps: +(1000 / sr).toFixed(1), ms_p50: q(0.5), ms_p95: q(0.95), fps_1proc_low: +(1000 / q(0.99)).toFixed(1) };
};

async function przebieg(b, sc, wariant, wynik) {
  const kat = path.join(WY, sc.id, wariant); fs.mkdirSync(kat, { recursive: true });
  const p = await b.newPage({ viewport: { width: 420, height: 860 }, deviceScaleFactor: +arg("--dpr", 1.5), locale: "pl-PL" });
  p.setDefaultTimeout(120000);
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 300))); p.on("dialog", (d) => d.dismiss());
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|429|net::|Failed to load resource/.test(m.text())) bledy.push("konsola: " + m.text().slice(0, 200)); });
  await p.addInitScript(() => { window.__silnikAudyt = true; });
  const klik = async (t, { dokladnie = false, limit = 8000, ostatni = dokladnie } = {}) => {
    const loc = typeof t === "string" ? (dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t; const el = ostatni ? loc.last() : loc.first();
    for (let i = 0; i < 2; i++) {
      try { await el.waitFor({ state: "visible", timeout: limit }); } catch { continue; }
      try { await el.scrollIntoViewIfNeeded({ timeout: 3000 }); } catch { /* */ }
      try { await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { /* niestabilny (3D) */ }
      try { const bb = await el.boundingBox(); if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await czekaj(1200); return true; } } catch { /* */ }
    }
    log("  ⚠ brak przycisku:", typeof t === "string" ? t : "lokator"); return false;
  };
  // łatka 1.19 C (pkt 4): nakładki zasłaniające scenę — samouczek „Witaj, trenerze!” (Modal), okna „Rozumiem/OK” — zamykane
  // przed każdym krokiem; przycisk startu to kafel „Graj mecz” (tytuł + strzałka ▶ jako osobny tekst), nie napis „▶ Graj mecz”
  const zamknijNakladki = async () => { for (let i = 0; i < 6; i++) {
    const sam = p.getByText("Pomiń samouczek").first(); if (await sam.isVisible().catch(() => false)) { await sam.click({ timeout: 3000 }).catch(() => {}); await czekaj(400); continue; }
    const n = p.getByText(/^(Rozumiem|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 3000 }).catch(() => {}); await czekaj(400); } };
  const klikGraj = async () => { await zamknijNakladki();
    for (const t of [p.getByRole("button", { name: /Graj mecz/ }), p.getByText("Graj mecz", { exact: true }), p.getByText("▶ Graj mecz", { exact: true })]) if (await t.first().isVisible().catch(() => false)) { if (await klik(t, { limit: 4000 })) return true; }
    return klik("Graj mecz"); };
  const plotno = () => p.evaluate(() => { const r = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; });
  // zrzut płótna: klatka pobierana w pętli meczu zaraz po renderze (window.__studio.zrzut) — pod obciążeniem zrzut strony przez
  // Playwright potrafi czekać > 30 s na wątek główny; bez uchwytu (np. przed startem sceny) — zwykły zrzut strony
  const zrzut = async (n) => {
    const f = path.join(kat, n + ".png");
    const url = await p.evaluate(() => window.__studio ? Promise.race([window.__studio.zrzut(), new Promise((r) => setTimeout(() => r(""), 20000))]) : "").catch(() => "");
    if (url && url.startsWith("data:image/png")) fs.writeFileSync(f, Buffer.from(url.split(",")[1], "base64"));
    else { try { await p.screenshot({ path: f, timeout: 90000 }); } catch { return null; } }
    return path.relative(WY, f);
  };
  const st = { scenariusz: sc.id, wariant, zrzuty: {}, sekwencje: {}, fps: {}, bledy };
  try {
    await p.goto(`http://localhost:${PORT}/`, { timeout: 180000 });
    await p.evaluate(({ sc, wariant }) => {
      localStorage.clear(); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("muzyka", "0");
      localStorage.setItem("dz_zrzuty_warunki", JSON.stringify(sc.warunki));
      localStorage.setItem("dz_studio", JSON.stringify({ tv: wariant !== "przed", data: sc.data, godz: sc.godz, jakosc: 3, bezWyjscia: true, dtMaks: 0.25 }));
    }, { sc, wariant });
    await p.reload({ timeout: 180000 });
    await p.getByText("Nowa kariera").first().waitFor({ state: "visible", timeout: 120000 });
    await czekaj(2500);
    // klik z potwierdzeniem: pod obciążeniem pierwszy klik bywa „zjedzony” — powtarzamy, aż pojawi się oczekiwany tekst
    const klikDo = async (t, oczek, opc = {}) => { for (let i = 0; i < 4; i++) { await klik(t, opc); try { await (oczek instanceof RegExp ? p.getByText(oczek) : p.getByText(oczek, { exact: !oczek.startsWith("PKO") })).first().waitFor({ state: "visible", timeout: 20000 }); return true; } catch { /* jeszcze raz */ } } return false; };
    // liga niższa: chip „Klasa B …” (nazwa z grupą/podokręgiem) — wzorzec od początku nazwy
    const ligaRe = sc.woj ? new RegExp("^" + sc.liga) : null;
    await zamknijNakladki(); await klikDo("Szybki mecz", sc.woj ?? sc.liga);
    if (sc.woj) await klikDo(sc.woj, ligaRe, { dokladnie: true });
    await klik(ligaRe ? p.getByText(ligaRe).first() : sc.liga, { dokladnie: !sc.liga.startsWith("PKO") }); await czekaj(1500);
    if (sc.dom) { await klik(sc.dom, { dokladnie: true }); await klik(sc.gosc, { dokladnie: true }); }
    else { const kl = p.locator('[role="button"], [tabindex="0"]').filter({ hasText: "›" }).filter({ hasText: ligaRe ? new RegExp(sc.liga) : sc.liga }); await klik(kl.nth(0)); await klik(kl.nth(1)); }
    await klikGraj(); await czekaj(8000); await zamknijNakladki();
    if (await klik("Zasymuluj przedmecz", { limit: 60000 })) await czekaj(5000);
    await zamknijNakladki(); await klik("Rozpocznij mecz", { limit: 90000 }); await czekaj(10000); await zamknijNakladki();
    st.zrzuty.start = await zrzut("00_start");
    const r = await plotno(); if (r) { await p.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await czekaj(5000); }
    await p.waitForFunction(() => !!window.__studio, null, { timeout: 120000 }).catch(() => {});
    const ma = await p.evaluate(() => !!window.__studio);
    if (!ma) bledy.push("brak uchwytu __studio (scena 3D nie wystartowała?)");
    // ——— kamera TV: zrzut + sekwencja klatek
    await klik("TV", { limit: 20000 }); await czekaj(6000);
    st.zrzuty.tv = await zrzut("01_tv");
    st.sekwencje.tv = []; for (let i = 0; i < 8; i++) { st.sekwencje.tv.push(await zrzut(`seq_tv_${String(i).padStart(2, "0")}`)); await czekaj(250); }
    if (await klik("Zbliżenie", { limit: 15000 })) { await czekaj(4000); st.zrzuty.zblizenie = await zrzut("02_zblizenie"); }
    if (await klik("Zza bramki", { limit: 15000 })) { await czekaj(4000); st.zrzuty.zza_bramki = await zrzut("03_zza_bramki"); }
    await klik("Reżyser", { limit: 15000 }); await czekaj(3000);
    // ——— powtórka z nagrania (kilka ujęć w obrazie TV) — sekwencja klatek
    if (ma && await p.evaluate(() => window.__studio.powtorka())) {
      st.sekwencje.powtorka = []; for (let i = 0; i < 16; i++) { await czekaj(650); st.sekwencje.powtorka.push(await zrzut(`seq_powt_${String(i).padStart(2, "0")}`)); }
    }
    st.perf = ma ? await p.evaluate(() => window.__studio.perf()) : null;
    // ——— FPS: poziomy jakości 3…0, CPU 1× i 4× (kamera TV)
    if (ma && !flaga("--bez-fps")) {
      await klik("TV", { limit: 15000 }); await czekaj(2000);
      const cdp = await p.context().newCDPSession(p);
      for (const rate of flaga("--bez-throttle") ? [1] : [1, 4]) {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate });
        for (const j of [3, 2, 1, 0]) {
          await p.evaluate((j) => window.__studio.jakosc(j), j); await czekaj(2500);
          await p.evaluate(() => { window.__studio.reset(); window.__silnik?.reset?.(); });
          await czekaj(SEK * 1000);
          const w = await p.evaluate(() => ({ czasy: window.__studio.czasyKlatek(), perf: window.__studio.perf(), klatki: window.__silnik?.klatki?.() ?? [], zamr: window.__studio.pomiar ? window.__studio.pomiar(4) : null }));
          const s0 = STATY(w.czasy); const kl = w.klatki.filter((k) => k.renderow > 0);
          st.fps[`cpu${rate}x_j${j}`] = { ...s0, logika_ms: +w.perf.logika.toFixed(2), rysowanie_ms: +w.perf.rysowanie.toFixed(2), dpr: w.perf.dpr,
            klatka_zamrozona_ms: w.zamr?.ms ?? null, wywolania_zamr: w.zamr?.wywolania ?? null, trojkaty_zamr_tys: w.zamr ? Math.round(w.zamr.trojkaty / 1000) : null,
            wywolania: kl.length ? Math.round(kl.reduce((a, k) => a + k.wywolania, 0) / kl.length) : null, trojkaty_tys: kl.length ? Math.round(kl.reduce((a, k) => a + k.trojkaty, 0) / kl.length / 1000) : null };
          log(`  ${sc.id}/${wariant} CPU ${rate}× jakość ${j}:`, JSON.stringify(st.fps[`cpu${rate}x_j${j}`]));
        }
      }
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await p.evaluate(() => window.__studio.jakosc(3));
    }
  } catch (e) { bledy.push("wyjątek: " + e.message.split("\n")[0].slice(0, 200)); try { await zrzut("awaria"); } catch { /* */ } }
  await p.close();
  wynik.push(st);
  log(`• ${sc.id}/${wariant}: zrzutów ${Object.keys(st.zrzuty).length}, błędów ${bledy.length}`);
}

function raportHtml(wyniki) {
  const img = (f) => f ? `<img src="${f}" loading="lazy">` : "<i>brak</i>";
  const wiersze = [];
  for (const sc of SCENARIUSZE) {
    const r = Object.fromEntries(wyniki.filter((w) => w.scenariusz === sc.id).map((w) => [w.wariant, w])); if (!Object.keys(r).length) continue;
    wiersze.push(`<h2>${sc.id} — ${sc.data} ${sc.godz}, ${sc.warunki.pogoda}${sc.warunki.noc ? ", jupitery" : ""}</h2>`);
    const W = Object.keys(r);
    wiersze.push(`<p>${W.map((w) => `<b>${w}</b>: ${r[w].perf ? `pora ${r[w].perf.pora ?? "—"}, słońce ${r[w].perf.slonceSt ?? "—"}°, temp. ${r[w].perf.temp ?? "—"} °C, data gry ${r[w].perf.data}` : ""} ${r[w].bledy.length ? `<span class=b>błędy: ${r[w].bledy.join(" | ")}</span>` : ""}`).join("<br>")}</p>`);
    for (const k of ["tv", "zblizenie", "zza_bramki", "start"]) wiersze.push(`<div class=r><span>${k}</span>${W.map((w) => img(r[w].zrzuty[k])).join("")}</div>`);
    for (const w of W) { const s = r[w].sekwencje; for (const n of ["tv", "powtorka"]) if (s[n]?.length) wiersze.push(`<div class=s><span>${w}: sekwencja ${n}</span>${s[n].map(img).join("")}</div>`); }
    const klucze = [...new Set(W.flatMap((w) => Object.keys(r[w].fps)))];
    if (klucze.length) wiersze.push(`<table><tr><th>pomiar</th>${W.map((w) => `<th>${w}: FPS śr / ms p95 / logika JS / klatka zamrożona ms / wywołania / tys. trójkątów</th>`).join("")}</tr>${klucze.map((k) => `<tr><td>${k}</td>${W.map((w) => { const f = r[w].fps[k]; return `<td>${f ? `${f.fps} / ${f.ms_p95} / ${f.logika_ms} / ${f.klatka_zamrozona_ms ?? "—"} / ${f.wywolania_zamr ?? f.wywolania ?? "—"} / ${f.trojkaty_zamr_tys ?? f.trojkaty_tys ?? "—"}` : "—"}</td>`; }).join("")}</tr>`).join("")}</table>`);
  }
  return `<!doctype html><meta charset="utf-8"><title>Studio obrazu meczu</title><style>body{font:14px system-ui;margin:20px;background:#111;color:#ddd}img{width:420px;margin:3px;border-radius:4px}.s img{width:200px}.r span,.s span{display:block;color:#9cf}table{border-collapse:collapse}td,th{border:1px solid #444;padding:3px 6px}.b{color:#f77}</style>
<h1>Studio obrazu meczu — ${new Date().toISOString().slice(0, 16)}</h1><p>Uwaga: Chromium w kontenerze renderuje programowo (SwiftShader) — bezwzględne FPS są wielokrotnie niższe niż na telefonie; porównuj warianty i poziomy jakości między sobą. „logika” i „rysowanie” to czas wątku głównego JS na klatkę (ms).</p>${wiersze.join("\n")}`;
}

(async () => {
  if (flaga("--buduj")) buduj();
  if (!fs.existsSync(path.join(STRONA, "index.html"))) { console.error("Brak builda strony:", STRONA, "— uruchom z --buduj albo podaj --strona"); process.exit(2); }
  const srv = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: STRONA, stdio: "ignore" });
  await czekaj(1500);
  const uruchom = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const wybrane = arg("--scenariusze") ? arg("--scenariusze").split(",") : SCENARIUSZE.map((s) => s.id);
  const warianty = (arg("--warianty") ?? "przed,po").split(",");
  const wyniki = [];
  const plikJ = path.join(WY, "wyniki.json");
  try {
    for (const sc of SCENARIUSZE) if (wybrane.includes(sc.id)) for (const w of warianty) {
      for (let proba = 1; proba <= 3; proba++) { // przy braku pamięci w kontenerze karta bywa ubijana (Target crashed) — ponowienie
        const b = await uruchom(); // osobna przeglądarka na przebieg (ubita karta nie psuje kolejnych)
        try { await przebieg(b, sc, w, wyniki); } catch (e) { wyniki.push({ scenariusz: sc.id, wariant: w, zrzuty: {}, sekwencje: {}, fps: {}, bledy: ["wyjątek: " + e.message.slice(0, 200)] }); }
        await b.close().catch(() => {}); const ost = wyniki[wyniki.length - 1];
        if (!ost.bledy.some((x) => /crashed|Target closed/i.test(x)) || proba === 3) break;
        log(`  karta ubita (${sc.id}/${w}), ponawiam…`); wyniki.pop(); await czekaj(20000);
      }
      fs.writeFileSync(plikJ, JSON.stringify(wyniki, null, 1)); fs.writeFileSync(path.join(WY, "raport.html"), raportHtml(wyniki));
    }
  } finally { srv.kill(); }
  log("• raport:", path.join(WY, "raport.html"));
  const zle = wyniki.filter((w) => w.bledy.some((x) => !x.startsWith("konsola"))); process.exit(zle.length ? 1 : 0);
})();
