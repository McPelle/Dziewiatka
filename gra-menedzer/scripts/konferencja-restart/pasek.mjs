#!/usr/bin/env node
// TEST „Nowa wersja gry jest gotowa” W TRAKCIE KONFERENCJI (hipoteza A zgłoszenia z iPhone’a) + czarna skrzynka + wznowienie.
// Prawdziwa gra (folder z scripts/build-strona.mjs), prawdziwy service worker: w trakcie konferencji pomeczowej podmieniamy sw.js
// na serwerze i wołamy reg.update() — dokładnie to, co robi telefon, gdy w tle wyjdzie łatka (updatefound → installed → pasek).
//   wariant „stara” (index.html sprzed poprawki, opcja --stara): pasek wyskakuje na dole; tapnięcie w miejscu przycisku odpowiedzi
//     w chwili pojawienia się paska → przeładowanie strony (ekran „9”) → wznowienie do tej samej konferencji = objaw ze zgłoszenia;
//   wariant „nowa” (index.html z bieżącym scripts/paczka/pasekAktualizacji.js): w trakcie konferencji pasek się NIE pokazuje,
//     odpowiedzi działają; po zamknięciu konferencji pasek pojawia się u góry, przez 1,5 s nie przyjmuje tapnięć, potem
//     „Uruchom ponownie” → zapis → przeładowanie → kariera wraca, a czarna skrzynka zapisuje przyczynę „aktualizacja”.
//   Dodatkowo (nowa): awaria karty w trakcie konferencji (CDP Page.crash) → nowa karta: czarna skrzynka = „awaria”, ekran
//     „konferencja”; wznowienie wraca do tego samego pytania (bez podwójnych skutków — sprawdza też tester.ts).
//   node scripts/konferencja-restart/pasek.mjs [--strona ../strona] [--stara] [--konferencje 3]
// Kod 0 = OK. Zrzuty i raport: <scratchpad>/konferencja-restart/pasek_<wariant>/
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const STRONA = path.resolve(arg("--strona", path.join(GRA, "../strona")));
const STARA = process.argv.includes("--stara"), WAR = STARA ? "stara" : "nowa", KONF = +arg("--konferencje", "3");
const WY = katalogRoboczy(`konferencja-restart/pasek_${WAR}`); fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true });
const KAT = katalogRoboczy(`konferencja-restart/strona_${WAR}`);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const problemy = [], fakty = [];
const zle = (t) => { problemy.push(t); log("✗", t); }, ok = (t) => { fakty.push(t); log("✓", t); };

// kopia strony na twardych dowiązaniach (bez 300 MB kopiowania); pliki zmieniane — najpierw odłączone, potem zapisane
fs.rmSync(KAT, { recursive: true, force: true });
if (spawnSync("cp", ["-al", STRONA, KAT]).status !== 0) throw new Error("nie skopiowano strony " + STRONA);
const podmien = (rel, tresc) => { const f = path.join(KAT, rel); fs.rmSync(f, { force: true }); fs.writeFileSync(f, tresc); };
let html = fs.readFileSync(path.join(KAT, "index.html"), "utf8");
const maNowy = html.includes("__dzPasekAktualizacji");
// punkt 44: index.html, sw.js i wersja-gry.json składane BIEŻĄCYM kodem (scripts/paczka/wydanie.mjs — to samo, co robi
// scripts/build-strona.mjs) z plików gotowego folderu; „wydanie łatki” w trakcie konferencji = to samo złożenie z innym numerem
// (nowa wersja, nowy sw.js i wersja-gry.json na serwerze) — jak prawdziwa łatka, a nie tylko dopisek w sw.js.
const { zlozWersje } = await import(new URL("../paczka/wydanie.mjs", import.meta.url).href);
const swStary = fs.readFileSync(path.join(KAT, "sw.js"), "utf8");
const stala = (n) => JSON.parse(new RegExp(`^const ${n} = (\\[.*\\]);`, "m").exec(swStary)[1]);
const plikiStrony = []; (function chodz(d) { for (const e of fs.readdirSync(d)) { const p = path.join(d, e); if (fs.statSync(p).isDirectory()) chodz(p); else plikiStrony.push("./" + path.relative(KAT, p).split(path.sep).join("/")); } })(KAT);
const JSW = "./_expo/static/js/web/";
const BAZA = { numer: /__WERSJA_NUMER = "([^"]*)"/.exec(html)[1], hash: /__WERSJA = "([^"]*)"/.exec(html)[1], wIk: /ikona-180\.png\?v=(\w+)/.exec(html)[1], ikonaStartu: /id="startIkona" src="([^"]+)"/.exec(html)[1] };
function wydaj(numer) {
  const start = stala("START").map((p) => p.slice(JSW.length)), czesci = stala("CZESCI").map((p) => p.slice(JSW.length));
  const w = zlozWersje({ pliki: plikiStrony.filter((p) => !/^\.\/(sw\.js|wersja-gry\.json)$/.test(p)), czytaj: (p) => fs.readFileSync(path.join(KAT, p)), rozmiar: (p) => fs.statSync(path.join(KAT, p)).size,
    startowe: start, leniwe: czesci.filter((f) => !start.includes(f)), paczki: [] /* bez paczek offline (~190 MB herbów i obrazów) — test dotyczy paska, a dysk bywa ciasny */, hash: BAZA.hash, numer, wIk: BAZA.wIk, ikonaStartu: BAZA.ikonaStartu });
  podmien("index.html", w.html); podmien("sw.js", w.sw); podmien("wersja-gry.json", w.json);
  return w.wersja;
}
if (!STARA) { const w = wydaj(BAZA.numer); log(`index.html + sw.js + wersja-gry.json złożone bieżącym kodem (wersja ${w}, ${BAZA.numer})`); }
else if (maNowy) throw new Error("--stara: folder ma już nowy pasek — podaj starszy build");
const sw0 = fs.readFileSync(path.join(KAT, "sw.js"), "utf8");

const { chromium } = playwright();
const srv = await serwer(KAT);
const przegl = await chromium.launch({ args: ARGUMENTY_GL });
const kontekst = await przegl.newContext({ ...PROFILE.iphone.kontekst, locale: "pl-PL", timezoneId: "Europe/Warsaw" });
await kontekst.addInitScript(() => { window.__dzPomiar = true; try { localStorage.setItem("dz_glos", "0"); } catch { /* */ } });
let strona = await kontekst.newPage();
let ladowan = 0;
const podepnij = (p) => { p.on("load", () => { ladowan++; }); p.on("pageerror", (e) => log("  błąd strony:", e.message.slice(0, 160))); p.on("dialog", (d) => d.accept().catch(() => {})); };
podepnij(strona);
let nrZ = 0; const zrzut = async (n) => { await strona.screenshot({ path: path.join(WY, `${String(++nrZ).padStart(2, "0")}-${n}.png`) }).catch(() => {}); };
const widac = (re) => strona.getByText(re).first().isVisible().catch(() => false);
const czekaj = (re, ms = 60000) => strona.getByText(re).first().waitFor({ state: "visible", timeout: ms });
const zamknijNakladki = async () => { for (let i = 0; i < 6; i++) { const sam = strona.getByText("Pomiń samouczek").first(); if (await sam.isVisible().catch(() => false)) { await sam.click().catch(() => {}); await strona.waitForTimeout(300); continue; } const n = strona.getByText(/^(Zamknij|Rozumiem|OK|✕|Zaczynamy!)$/).last(); if (!(await n.isVisible().catch(() => false))) return; await n.click({ timeout: 3000 }).catch(() => {}); await strona.waitForTimeout(300); } };
const pasek = () => strona.evaluate(() => { const e = document.getElementById("nowa-wersja"); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { widoczny: cs.display !== "none" && +cs.opacity > 0.05, y: Math.round(r.top), dol: Math.round(r.bottom), pe: cs.pointerEvents, h: innerHeight }; });
const konferencjaOtwarta = () => widac(/^Odmów dalszych odpowiedzi/);
/** dni gry w silniku (window.__dz — narzędzie pomiaru) aż do konferencji; potem odświeżenie UI */
const doKonferencji = () => strona.evaluate(() => { const d = window.__dz; const s = d.stan(); let i = 0; while (!s.konferencja && i++ < 80) d.dalejDzien(s); d.odswiez(); return s.konferencja ? `${s.konferencja.typ} ${s.konferencja.nr}/${s.konferencja.ile}` : null; });
const odpowiedzi = () => strona.locator('[aria-modal="true"] [tabindex="0"]').filter({ hasText: /Szatnia|Zarząd|Kibice|Motywacja|wymijająco/ });
// łatka: STARA — dopisek w sw.js; NOWA — prawdziwe nowe wydanie (inny numer → nowa wersja); strona sprawdza wersję jak co 15 min
const aktualizacja = async () => {
  if (STARA) podmien("sw.js", sw0 + `\n// wydanie testowe ${Date.now()}\n`); else log(`  łatka na serwerze: wersja ${wydaj(BAZA.numer + "-test")}`);
  await strona.evaluate(() => (window.__dzAktualizacja?.sprawdzTeraz ? window.__dzAktualizacja.sprawdzTeraz("okresowo") : navigator.serviceWorker.getRegistration().then((r) => r && r.update()))).catch(() => {});
};

try {
  // ——— start: nowa kariera (Ekstraklasa), service worker przejmuje stronę ———
  await strona.goto(srv.url, { waitUntil: "load", timeout: 120000 });
  await czekaj("Nowa kariera", 120000); await strona.getByText("Nowa kariera").first().click();
  await czekaj("PKO BP Ekstraklasa"); await strona.getByText("PKO BP Ekstraklasa").first().click();
  await czekaj("Wybierz ›"); await strona.getByText("Wybierz ›").nth(2).click();
  await czekaj(/^Więcej$/, 120000); await zamknijNakladki();
  await strona.waitForFunction(() => !!window.__dz && !!navigator.serviceWorker.controller, null, { timeout: 180000 });
  ok("kariera rozpoczęta, service worker kontroluje stronę");

  for (let n = 1; n <= KONF; n++) {
    await strona.waitForFunction(() => !!window.__dz?.stan(), null, { timeout: 120000 }); await zamknijNakladki();
    const k = await doKonferencji(); if (!k) { zle(`brak konferencji ${n} w 80 dniach`); break; }
    await czekaj(/^Odmów dalszych odpowiedzi/, 30000); await strona.waitForTimeout(1500);
    log(`konferencja ${n}: ${k}`); await zrzut(`konferencja${n}`);
    if (n === 2) {
      // ——— łatka wychodzi w trakcie konferencji ———
      const l0 = ladowan; await aktualizacja();
      const t0 = Date.now(); let pokazal = null;
      while (Date.now() - t0 < 60000) { const p = await pasek(); if (p?.widoczny) { pokazal = p; break; } await strona.waitForTimeout(100); }
      if (STARA) {
        if (!pokazal) { zle("stara wersja: pasek nie pojawił się w 60 s"); break; }
        await zrzut("STARA-pasek-nad-konferencja");
        ok(`stara wersja: pasek wyskoczył W TRAKCIE konferencji, y=${pokazal.y}–${pokazal.dol} z ${pokazal.h} px (dół ekranu)`);
        // gracz tapie tam, gdzie był przycisk odpowiedzi / „Odmów”, w chwili pojawienia się paska
        const cel = await strona.evaluate(() => { const b = document.getElementById("nw-ok").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
        const podPalcem = await strona.evaluate(({ x, y }) => { document.getElementById("nowa-wersja").style.display = "none"; const e = document.elementFromPoint(x, y); document.getElementById("nowa-wersja").style.display = "block"; return (e?.innerText ?? "").slice(0, 60); }, cel);
        log(`  pod przyciskiem „Uruchom ponownie” leży element gry: „${podPalcem.replace(/\n/g, " ")}”`);
        await strona.touchscreen.tap(cel.x, cel.y);
        for (let i = 0; i < 300 && ladowan <= l0; i++) await strona.waitForTimeout(100);
        await strona.waitForTimeout(1500); await zrzut("STARA-ekran-9");
        const przeladowano = ladowan > l0;
        if (przeladowano) ok("stara wersja: jedno tapnięcie w miejscu odpowiedzi PRZEŁADOWAŁO grę (ekran „9 / Ładowanie gry…”)"); else zle("stara wersja: tapnięcie nie przeładowało gry");
        const wrocila = await strona.getByText(/^Odmów dalszych odpowiedzi/).first().waitFor({ timeout: 120000 }).then(() => true, () => false);
        await zrzut("STARA-po-wznowieniu");
        if (wrocila) ok("stara wersja: kariera wczytała się sama i wróciła do TEJ SAMEJ konferencji — objaw ze zgłoszenia odtworzony"); else zle("stara wersja: brak powrotu do konferencji");
        break;
      }
      if (pokazal) { zle(`nowa wersja: pasek pokazał się W TRAKCIE konferencji (y=${pokazal.y})`); await zrzut("BLAD-pasek-w-konferencji"); }
      else ok("nowa wersja: przez 60 s konferencji (łatka zainstalowana w tle) pasek się nie pokazał");
      const czeka = await strona.evaluate(() => window.__dzPasekAktualizacji?.stan());
      if (!czeka?.czeka) zle("nowa wersja: pasek nie czeka na pokazanie (updatefound nie dotarł?)"); else ok("nowa wersja: nowa wersja zgłoszona, pasek czeka na zwykły ekran");
      // odpowiedzi do końca konferencji — bez przeładowania
      let tapniec = 0;
      for (let i = 0; i < 25 && (await konferencjaOtwarta()); i++) {
        const o = odpowiedzi(); const c = await o.count(); if (!c) { await strona.waitForTimeout(500); continue; }
        const el = o.nth(c - 1); await el.scrollIntoViewIfNeeded().catch(() => {}); const bb = await el.boundingBox();
        if (bb) { await strona.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); tapniec++; } await strona.waitForTimeout(1000);
      }
      log(`  odpowiedzi tapnięte: ${tapniec}`); await zrzut("NOWA-po-odpowiedziach");
      if (ladowan > l0) zle("nowa wersja: gra przeładowała się w trakcie konferencji"); else ok("nowa wersja: wszystkie odpowiedzi przyjęte, bez przeładowania");
      if (await konferencjaOtwarta()) { zle("nowa wersja: konferencja nie zamknęła się po odpowiedziach"); break; }
      // pasek po powrocie na zwykły ekran
      const t1 = Date.now(); let p1 = null; while (Date.now() - t1 < 15000) { p1 = await pasek(); if (p1?.widoczny) break; await strona.waitForTimeout(100); }
      const poMs = Date.now() - t1;
      if (!p1?.widoczny) { zle("nowa wersja: pasek nie pojawił się po konferencji"); break; }
      await zrzut("NOWA-pasek-u-gory");
      ok(`nowa wersja: pasek pojawił się ${(poMs / 1000).toFixed(1)} s po konferencji, u góry (y=${p1.y}–${p1.dol} px), pointer-events: ${p1.pe}`);
      if (p1.dol > p1.h * 0.25) zle(`nowa wersja: pasek nie jest u góry ekranu (dół ${p1.dol} px)`);
      // tapnięcie w pierwszych 1,5 s — ignorowane
      const b = await strona.evaluate(() => { const r = document.getElementById("nw-ok").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      const l1 = ladowan; await strona.touchscreen.tap(b.x, b.y); await strona.waitForTimeout(400);
      const st1 = await strona.evaluate(() => ({ s: window.__dzPasekAktualizacji.stan(), t: document.getElementById("nw-ok").textContent }));
      if (ladowan > l1 || /Zapisywanie/.test(st1.t)) zle("nowa wersja: tapnięcie w pierwszych 1,5 s uruchomiło aktualizację"); else ok("nowa wersja: tapnięcie w pierwszych 1,5 s po pojawieniu się paska zignorowane");
      await strona.waitForTimeout(1500);
      // decyzja gracza: „Uruchom ponownie”
      await strona.touchscreen.tap(b.x, b.y);
      let przel = false; for (let i = 0; i < 300 && !przel; i++) { przel = ladowan > l1; if (!przel) await strona.waitForTimeout(100); }
      if (!przel) { zle("nowa wersja: „Uruchom ponownie” nie przeładował gry"); break; }
      await czekaj(/^Więcej$/, 120000); await zrzut("NOWA-po-aktualizacji");
      const r = await strona.evaluate(() => window.__dzSkrzynka?.ostatniRestart());
      if (r?.przyczyna === "aktualizacja") ok(`czarna skrzynka po aktualizacji: „${r.opis}”`); else zle(`czarna skrzynka po aktualizacji: ${JSON.stringify(r)?.slice(0, 200)}`);
      if (!STARA) { const num = await strona.evaluate(() => window.__WERSJA_NUMER); if (num === BAZA.numer + "-test") ok(`po „Uruchom ponownie” działa NOWA wersja (${num})`); else zle(`po „Uruchom ponownie” wersja ${num} zamiast ${BAZA.numer}-test`); }
    }
    if (n === 3 && !STARA) {
      // ——— awaria karty w trakcie konferencji (jak ubicie przez iOS) ———
      const przed = await strona.evaluate(() => { const k = window.__dz.stan().konferencja; return k ? `${k.nr}/${k.ile}: ${k.pytanie}` : null; });
      const o = odpowiedzi(); const bb = await o.first().boundingBox(); if (bb) await strona.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await strona.waitForTimeout(5000); // autozapis (1,5 s spokoju) + próbka skrzynki (co 4 s)
      const zapis = await strona.evaluate(() => { const k = window.__dz.stan().konferencja; return { k: k ? `${k.nr}/${k.ile}: ${k.pytanie}` : null, zarzad: window.__dz.stan().zarzad }; });
      // Page.crash nie odpowiada (karta ginie) — nie czekamy na odpowiedź, tylko na zdarzenie „crash”
      const cdp = await kontekst.newCDPSession(strona); const padla = strona.waitForEvent("crash", { timeout: 15000 }).then(() => true, () => false);
      cdp.send("Page.crash").catch(() => {});
      if (await padla) ok("karta przeglądarki ubita w trakcie konferencji (CDP Page.crash — jak iOS przy braku pamięci)"); else zle("Page.crash nie ubił karty");
      await Promise.race([strona.close().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
      strona = await kontekst.newPage(); podepnij(strona);
      await strona.goto(srv.url, { waitUntil: "load", timeout: 120000 });
      const wrocila = await strona.getByText(/^Odmów dalszych odpowiedzi/).first().waitFor({ timeout: 120000 }).then(() => true, () => false);
      await zrzut("NOWA-po-awarii");
      const r = await strona.evaluate(() => window.__dzSkrzynka?.ostatniRestart());
      if (r?.przyczyna === "awaria" && r.poprzednia?.ekran === "konferencja") ok(`czarna skrzynka po awarii: „${r.opis}”`); else zle(`czarna skrzynka po awarii: ${JSON.stringify(r)?.slice(0, 300)}`);
      await strona.waitForFunction(() => !!window.__dz?.stan(), null, { timeout: 60000 }).catch(() => {});
      const po = await strona.evaluate(() => { const k = window.__dz.stan()?.konferencja; return { k: k ? `${k.nr}/${k.ile}: ${k.pytanie}` : null, zarzad: window.__dz.stan()?.zarzad }; });
      if (wrocila && po.k === zapis.k && po.zarzad === zapis.zarzad) ok(`wznowienie po awarii: to samo pytanie (${po.k?.slice(0, 50)}…), zarząd ${po.zarzad} — bez podwójnych skutków (przed odpowiedzią: ${przed?.slice(0, 20)}…)`);
      else zle(`wznowienie po awarii: przed ${JSON.stringify(zapis)} → po ${JSON.stringify(po)}`);
    }
    // koniec konferencji: „Odmów” (szybciej niż odpowiedzi) — skutki i tak sprawdza tester.ts
    if (!STARA || n < 2) { const odm = strona.getByText(/^Odmów dalszych odpowiedzi/).first(); if (await odm.isVisible().catch(() => false)) await odm.click().catch(() => {}); await strona.waitForTimeout(800); }
  }
} catch (e) { zle("wyjątek testu: " + String(e.message).split("\n")[0]); await zrzut("BLAD"); }
fs.writeFileSync(path.join(WY, "raport.json"), JSON.stringify({ wariant: WAR, strona: STRONA, fakty, problemy }, null, 1));
log(problemy.length ? `✗ ${problemy.length} problemów` : "✓ OK", "·", WY);
await przegl.close(); srv.zamknij(); fs.rmSync(KAT, { recursive: true, force: true });
process.exit(problemy.length ? 1 : 0);
