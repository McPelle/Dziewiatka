#!/usr/bin/env node
// Punkt 53 — przegląd ekranów telefonu (iPhone 390×844, Android 412×915) na zbudowanej stronie: kariera menedżera (wszystkie zakładki,
// podzakładki, Więcej → każda podstrona, mecz na żywo, podglądy lig/klubów/zawodników) i kariera zawodnika. Na KAŻDYM ekranie
// automatyczne sprawdzenia widoku:
//   • ucięte teksty (wielokropek / line-clamp, który naprawdę ucina) — osobno w belce wyniku i na kafelkach strzelców,
//   • tekst wychodzący poza ekran w poziomie,
//   • resztki niebieskiego paska u góry (cienki, szeroki pas w odcieniu niebieskim przy górnej krawędzi),
//   • stary herb gry (obrazy logo innego niż obecna tarcza z „9”),
//   • czas pokazania długich list (kadra, sztab, rynek) i liczba węzłów DOM,
//   • błędy konsoli, wyjątki strony, błędy shaderów.
// Zrzuty DPR 1 (do oceny wzrokowej) i raport JSON.
//   node scripts/paczka-p7/przeglad.mjs <katalog strony> <etykieta> [--urzadzenia iphone,android] [--tylko menedzer,mecz,podglady,zawodnik]
//        [--wyjscie K] [--bez-zrzutow] [--z-3d] [--zapisy <katalog zapisów z audyt37.ts --zapisy>]
// Sesja „zapisy”: zapisy z headless audytu (2 sezony, sezon 2028/29) wstawione do IndexedDB → późna kariera na ekranie.
import fs from "node:fs";
import path from "node:path";
import { playwright, serwer, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
import { kartaZawodnika } from "../wejscie/menuTestow.mjs";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const WARTOSCI = new Set(["--urzadzenia", "--tylko", "--wyjscie", "--zapisy"]);
const ZAPISY = arg("zapisy");
const [katalog, etykieta = "po"] = argv.filter((a, i) => !a.startsWith("--") && !WARTOSCI.has(argv[i - 1]));
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const WYJ = path.resolve(arg("wyjscie", fs.existsSync(SCR) ? path.join(SCR, "p7_zrzuty") : "/tmp/p7_zrzuty"));
const URZ = arg("urzadzenia", "iphone,android").split(",");
const TYLKO = arg("tylko") ? new Set(arg("tylko").split(",")) : null;
const ZRZUTY = !argv.includes("--bez-zrzutow"), Z3D = argv.includes("--z-3d");
if (!katalog) { console.error("użycie: przeglad.mjs <katalog strony> <etykieta>"); process.exit(2); }
fs.mkdirSync(WYJ, { recursive: true });
const PROFILE = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
};
const SZUM = /favicon|play\(\) (request|failed)|NotAllowedError|user didn't interact|AudioContext|GPU stall|GL_CLOSE_PATH_NV|WebGL: too many errors|Automatic fallback to software WebGL|React DevTools|status of 50[234]/i;
const SHADER = /shader|GLSL|WGSL|THREE\.WebGLProgram|ERROR: 0:\d+/i;

// ——— sprawdzenia w stronie (jedna funkcja — wykonywana na każdym ekranie) ———
function sprawdzWidok() {
  const vw = innerWidth, vh = innerHeight, wyn = { uciete: [], belka: [], strzelcy: [], pozaEkranem: [], niebieskiPasek: [], staryHerb: [], wezly: document.getElementsByTagName("*").length };
  const widoczny = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return null; const cs = getComputedStyle(el); if (cs.visibility === "hidden" || +cs.opacity === 0) return null; return r; };
  const przodek = (el, f, n = 8) => { for (let x = el; x && n-- > 0; x = x.parentElement) if (f(x)) return x; return null; };
  for (const el of document.querySelectorAll("div[dir], span[dir], div, span")) {
    if (el.childElementCount > 0 && ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const t = (el.textContent || "").trim(); if (!t || t.length < 2) continue;
    const r = widoczny(el); if (!r) continue;
    const cs = getComputedStyle(el);
    const ucina = (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) || (cs.webkitLineClamp && cs.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 2);
    if (ucina) {
      const opis = t.slice(0, 60);
      const wBelce = przodek(el, (x) => /belka|wynik|tablica|scoreboard/i.test((x.getAttribute("data-testid") || "") + " " + (x.getAttribute("aria-label") || "")));
      const wStrzelcach = przodek(el, (x) => /strzel|⚽/i.test((x.getAttribute("aria-label") || "") + (x.getAttribute("data-testid") || "")));
      (wBelce ? wyn.belka : wStrzelcach ? wyn.strzelcy : wyn.uciete).push(opis);
    }
    if (r.right > vw + 2 && cs.overflow !== "hidden" && !przodek(el, (x) => { const c = getComputedStyle(x); return /auto|scroll|hidden/.test(c.overflowX) && x !== el; }, 30)) wyn.pozaEkranem.push(`${t.slice(0, 40)} (${Math.round(r.left)}–${Math.round(r.right)} px)`);
  }
  // niebieski pasek u góry: element przy górnej krawędzi, szeroki, niski, w odcieniu niebieskim (tło lub obramowanie)
  const niebieski = (c) => { const m = /rgba?\((\d+), ?(\d+), ?(\d+)(?:, ?([\d.]+))?\)/.exec(c || ""); if (!m) return false; const [r, g, b, a] = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]]; return a > 0.35 && b > 120 && b > r + 50 && b > g + 15; };
  for (const el of document.querySelectorAll("div")) {
    const r = el.getBoundingClientRect(); if (r.top > 6 || r.bottom < 0 || r.width < vw * 0.5) continue;
    const cs = getComputedStyle(el);
    if (r.height <= 10 && niebieski(cs.backgroundColor)) wyn.niebieskiPasek.push(`tło ${cs.backgroundColor} ${Math.round(r.width)}×${Math.round(r.height)} @${Math.round(r.top)}`);
    if (r.top <= 2 && r.top >= -1 && r.height <= 14 && niebieski(cs.borderTopColor) && parseFloat(cs.borderTopWidth) >= 1) wyn.niebieskiPasek.push(`obramowanie ${cs.borderTopColor} ${cs.borderTopWidth}`);
    if (/linear-gradient/.test(cs.backgroundImage) && r.height <= 10 && /rgb\(\s*(\d+),\s*(\d+),\s*(2[0-5]\d|1[5-9]\d)\)/.test(cs.backgroundImage) && niebieski((/rgba?\([^)]*\)/.exec(cs.backgroundImage) || [""])[0])) wyn.niebieskiPasek.push(`gradient ${cs.backgroundImage.slice(0, 80)}`);
  }
  // stary herb gry: obrazy logo/emblematu gry inne niż obecne (znacznik data-logo-gry ustawia HerbGry; tu: emoji ⚽ w złotym pierścieniu = dawny Emblemat)
  for (const el of document.querySelectorAll("img, div[style*='background-image']")) {
    const src = el.currentSrc || el.src || getComputedStyle(el).backgroundImage || "";
    if (/logo-?stare|herb-gry-stary|dziewiatka-logo-v1|emblemat-gry/i.test(src)) wyn.staryHerb.push(src.slice(0, 80));
  }
  // skrócona tabela: liczba wierszy z pozycją (1., 2., …) w widocznej tabeli ligi
  wyn.wierszeTabeli = new Set([...document.querySelectorAll("div, span")].map((e) => (e.childElementCount === 0 ? (e.textContent || "").trim() : "")).filter((x) => /^\d{1,2}\.?$/.test(x)).map((x) => parseInt(x, 10))).size;
  return wyn;
}

const { chromium } = playwright();
const srv = await serwer(path.resolve(katalog));
const raport = { etykieta, katalog, urzadzenia: {}, bledy: 0, shadery: 0 };
let nrZrzutu = 0;

for (const u of URZ) {
  const b = await chromium.launch({ args: [...ARGUMENTY_GL, "--autoplay-policy=no-user-gesture-required"] });
  const wynU = (raport.urzadzenia[u] = { ekrany: [], bledy: [], listy: {} });
  const sesja = async (nazwa, cialo) => {
    if (TYLKO && !TYLKO.has(nazwa)) return;
    const ctx = await b.newContext({ ...PROFILE[u], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
    if (!Z3D) await ctx.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch {} });
    const p = await ctx.newPage();
    let ekran = nazwa;
    p.on("console", (m) => { const t = m.text(); if (m.type() === "error" && !SZUM.test(t)) { wynU.bledy.push(`[${ekran}] ${t.slice(0, 300)}`); console.log(`  ✖ konsola [${ekran}] ${t.slice(0, 200)}`); raport.bledy++; if (SHADER.test(t)) raport.shadery++; } else if (m.type() === "warning" && SHADER.test(t) && /error/i.test(t)) { wynU.bledy.push(`[${ekran}] shader: ${t.slice(0, 200)}`); raport.shadery++; } });
    p.on("pageerror", (e) => { wynU.bledy.push(`[${ekran}] wyjątek: ${e.message.slice(0, 300)}`); console.log(`  ✖ wyjątek [${ekran}] ${e.message.slice(0, 200)}`); raport.bledy++; });
    p.on("dialog", (d) => d.accept().catch(() => {}));
    const widac = async (t, o = {}) => (o.dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)).first().isVisible().catch(() => false);
    const klik = async (t, o = {}) => {
      try {
        const l = typeof t === "string" ? (o.dokladnie ? p.getByText(t, { exact: true }) : p.getByText(t)) : t;
        const el = o.ostatni ? l.last() : l.first();
        await el.waitFor({ state: "visible", timeout: o.limit ?? 8000 });
        await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
        await el.click({ timeout: 6000 }).catch(async () => { const bb = await el.boundingBox(); if (bb) await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); });
        await p.waitForTimeout(o.pauza ?? 900); return true;
      } catch { return false; }
    };
    const nakladki = async () => {
      for (let i = 0; i < 6; i++) {
        let zrobione = false;
        for (const re of [/^Pomiń samouczek$/, /^Odmów dalszych odpowiedzi/, /^(Zamknij|Rozumiem|OK|Zaczynamy!|Pomiń)$/]) { // bez „Dalej ›” — to przycisk dnia gry
          const l = p.getByText(re).last(); if (await l.isVisible().catch(() => false)) { await l.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {}); await l.click({ timeout: 3000 }).catch(() => l.click({ timeout: 2000, force: true }).catch(() => {})); await p.waitForTimeout(400); zrobione = true; break; }
        }
        if (!zrobione) return;
      }
    };
    const ocen = async (n, o = {}) => {
      ekran = n; await p.waitForTimeout(o.pauza ?? 700);
      const w = await p.evaluate(sprawdzWidok).catch((e) => ({ blad: String(e) }));
      const uwagi = [];
      if (w.uciete?.length) uwagi.push(`ucięte: ${[...new Set(w.uciete)].slice(0, 8).join(" | ")}`);
      if (w.belka?.length) uwagi.push(`BELKA WYNIKU ucięta: ${w.belka.join(" | ")}`);
      if (w.strzelcy?.length) uwagi.push(`STRZELCY ucięci: ${w.strzelcy.join(" | ")}`);
      if (w.pozaEkranem?.length) uwagi.push(`poza ekranem: ${[...new Set(w.pozaEkranem)].slice(0, 5).join(" | ")}`);
      if (w.niebieskiPasek?.length) uwagi.push(`NIEBIESKI PASEK: ${w.niebieskiPasek.slice(0, 2).join(" | ")}`);
      if (w.staryHerb?.length) uwagi.push(`STARY HERB: ${w.staryHerb.join(" | ")}`);
      if (/tabela$|_Tabela$/.test(n) && w.wierszeTabeli != null && w.wierszeTabeli > 0 && w.wierszeTabeli < 8) uwagi.push(`TABELA skrócona? widać ${w.wierszeTabeli} pozycji`);
      let plik = null;
      if (ZRZUTY && (o.zrzut !== false || uwagi.length)) { plik = path.join(WYJ, `p7_${etykieta}_${u}_${String(++nrZrzutu).padStart(3, "0")}_${n.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`); await p.screenshot({ path: plik }).catch(() => {}); }
      wynU.ekrany.push({ ekran: n, wezly: w.wezly, uwagi, zrzut: plik && path.basename(plik) });
      console.log(`  ${uwagi.length ? "⚠" : "✓"} [${u}] ${n}${uwagi.length ? " — " + uwagi.join(" · ").slice(0, 400) : ""}`);
    };
    const czasListy = async (nazwa, otworz, gotowe) => {
      const t0 = Date.now(); await otworz(); let ok = false;
      for (const t = Date.now(); Date.now() - t < 20000;) { if (await gotowe()) { ok = true; break; } await p.waitForTimeout(50); }
      const ms = Date.now() - t0; const wezly = await p.evaluate(() => document.getElementsByTagName("*").length);
      wynU.listy[nazwa] = { ms: ok ? ms : null, wezly }; console.log(`  ⏱ [${u}] ${nazwa}: ${ok ? ms + " ms" : "nie pokazała się w 20 s"}, ${wezly} węzłów DOM`);
    };
    try {
      await p.goto(srv.url, { waitUntil: "domcontentloaded" });
      await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
      await cialo({ p, klik, widac, ocen, nakladki, czasListy });
    } catch (e) { wynU.bledy.push(`[${ekran}] skrypt: ${String(e.message).split("\n")[0]}`); console.log(`  ✖ [${u}] ${nazwa}: ${String(e.message).split("\n")[0]}`); }
    await p.goto("about:blank").catch(() => {}); await ctx.close();
  };
  const startMenedzera = async ({ p, klik, nakladki, ocen }, liga = "PKO BP Ekstraklasa", nr = 3) => {
    await ocen("menu", { pauza: 2500 });
    await klik("Nowa kariera"); await ocen("nowa_kariera", { zrzut: false });
    if (liga === "PKO BP Ekstraklasa") await klik("PKO BP Ekstraklasa");
    else { await klik(/^Pomorskie$/); await klik(/^Klasa A|^Klasa okręgowa/); const gr = p.getByText(/Grupa \d|Grupa$/).last(); if (await gr.isVisible().catch(() => false)) await gr.click().catch(() => {}); }
    const w = p.getByText("Wybierz ›"); await w.first().waitFor({ timeout: 60000 });
    await ocen("wybor_klubu");
    await w.nth(Math.min(nr, (await w.count()) - 1)).click();
    await p.getByText(/^Więcej$/).last().waitFor({ timeout: 90000 });
    await p.getByText("Pomiń samouczek").last().waitFor({ timeout: 8000 }).catch(() => {}); await nakladki();
  };
  const zakladka = async ({ p, nakladki }, z) => {
    await nakladki(); const l = p.getByText(new RegExp(`^${z}$`)).last(); await l.waitFor({ state: "visible", timeout: 15000 });
    await l.click({ timeout: 4000 }).catch(async () => { await nakladki(); await l.click({ timeout: 4000 }).catch(() => {}); }); await p.waitForTimeout(900);
  };
  const podzakladki = async (c, prefiks, wzor) => {
    const { p, ocen } = c;
    const nazwy = await p.evaluate((wz) => { const re = new RegExp(wz); return [...new Set([...document.querySelectorAll("[role=tab], [role=button]")].map((e) => (e.textContent || "").trim()).filter((t) => re.test(t)))]; }, wzor.source).catch(() => []);
    for (const n of nazwy.slice(0, 10)) { const l = p.getByText(n, { exact: true }).first(); if (!(await l.isVisible().catch(() => false))) continue; await l.click().catch(() => {}); await p.waitForTimeout(800); await ocen(`${prefiks}_${n}`); }
  };
  const wroc = async ({ p }) => { for (let i = 0; i < 3; i++) { const w = p.getByText(/^(‹ )?Wstecz$|^✕$/).first(); if (!(await w.isVisible().catch(() => false))) break; await w.click().catch(() => {}); await p.waitForTimeout(500); } await p.keyboard.press("Escape").catch(() => {}); await p.waitForTimeout(400); };

  console.log(`• ${u}`);
  // ——— kariera menedżera: wszystkie zakładki, Więcej → każda podstrona ———
  await sesja("menedzer", async (c) => {
    const { p, klik, ocen, czasListy } = c;
    await startMenedzera(c);
    await zakladka(c, "Klub"); await ocen("klub");
    await p.mouse.wheel(0, 900); await ocen("klub_dol");
    await zakladka(c, "Skład"); await czasListy("kadra", async () => { await klik(/^(👥 )?Kadra$/, { pauza: 0 }); }, async () => (await p.getByText(/\b(BR|ŚO|SO|PO|LO|NAP)\b/).count()) > 10);
    await ocen("sklad_kadra"); await podzakladki(c, "sklad", /^(📋 |👥 |🎯 |⚙ |🧠 )?(Kadra|Taktyka|Skład|Stałe fragmenty|Role|Kapitanowie|Formacja|Ustawienie|Ławka)$/);
    await zakladka(c, "Mecze"); await ocen("mecze"); await podzakladki(c, "mecze", /^(Terminarz|Kalendarz|Wyniki|Puchary|Kolejka|Miesiąc)$/);
    await zakladka(c, "Transfery"); await czasListy("rynek", async () => {}, async () => (await p.getByText(/OVR|Wartość|zł/).count()) > 5); await ocen("transfery"); await podzakladki(c, "transfery", /^(🔎 )?(Rynek|Obserwowani|Oferty|Sprzedaj|🏷 Sprzedaj|Wypożyczenia|Negocjacje|Skauting)$/);
    await zakladka(c, "Tabela"); await ocen("tabela"); await podzakladki(c, "tabela", /^(Tabela|Strzelcy|Asystenci|Kartki|Forma|Dom|Wyjazd|Statystyki|Kanadyjka)$/);
    await zakladka(c, "Więcej"); await ocen("wiecej");
    const pozycje = await p.evaluate(() => [...document.querySelectorAll("[role=button]")].map((e) => (e.textContent || "").trim()).filter((t) => t.length > 2 && t.length < 120)).catch(() => []);
    const WPISY = ["Trening", "Akademia", "Sztab", "Stroje", "Finanse", "Muzyka", "Głosy", "Historia transferów", "Życie klubu", "Sprawy związkowe", "Sponsorzy", "Murawa", "Sklep kibica", "Album kart", "Dziennik kariery", "Muzeum klubu", "Galeria Sław i okolica", "Zdjęcia drużyny", "Mój klub", "Kariera trenera", "Gra wieloosobowa", "Puchar", "Przepisy i regulaminy", "Reprezentacje", "Wszystkie ligi", "Encyklopedia", "Licencje i autorzy zdjęć"];
    for (const n of WPISY) {
      if (!pozycje.some((t) => t.startsWith(n)) && !(await p.getByText(n, { exact: true }).count())) { console.log(`  · brak w Więcej: ${n}`); continue; }
      await zakladka(c, "Więcej"); await wroc(c); await zakladka(c, "Więcej");
      const l = p.getByText(n, { exact: true }).first();
      // sztab: pierwszy ekran (karty ról z przyciskami) i całość (licencje pod listą personelu)
      if (n === "Sztab") { const t0 = Date.now(); let pierwszy = null; await czasListy("sztab", async () => { await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click().catch(() => {}); }, async () => { if (pierwszy == null && (await p.getByText(/^(Zatrudnij|Zmień)$/).count()) >= 3) pierwszy = Date.now() - t0; return (await p.getByText(/licencj|Licencja|UEFA|asystent|Asystent/).count()) > 3; }); wynU.listy.sztab_pierwszy_ekran = { ms: pierwszy }; console.log(`  ⏱ [${u}] sztab — pierwszy ekran: ${pierwszy} ms`); }
      else { await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click().catch(() => {}); await p.waitForTimeout(1200); }
      await ocen(`wiecej_${n}`, { pauza: 900 });
      await wroc(c);
    }
  });
  // ——— podglądy: liga → klub → zawodnik (Więcej → Wszystkie ligi) i profil własnego zawodnika ———
  await sesja("podglady", async (c) => {
    const { p, klik, ocen } = c;
    await startMenedzera(c);
    await zakladka(c, "Więcej"); await klik("Wszystkie ligi", { dokladnie: true, pauza: 1500 }); await ocen("ligi");
    if (await klik(/Ekstraklasa/, { pauza: 1500 })) await ocen("ligi_liga");
    const kl = p.getByText(/Legia Warszawa|Lech Poznań|Raków Częstochowa/).first();
    if (await kl.isVisible().catch(() => false)) { await kl.click().catch(() => {}); await p.waitForTimeout(1800); await ocen("podglad_klubu"); await p.mouse.wheel(0, 900); await ocen("podglad_klubu_dol");
      const z = p.getByText(/^(BR|ŚO|SO|PO|LO|DP|ŚP|SP|NAP|LS|PS)$/).first(); if (await z.isVisible().catch(() => false)) { await z.click().catch(() => {}); await p.waitForTimeout(1500); await ocen("podglad_zawodnika"); } }
    await wroc(c); await wroc(c);
    await zakladka(c, "Skład"); await klik(/^(👥 )?Kadra$/);
    const nz = p.getByText(/^(BR|ŚO|SO|PO|LO|NAP)$/).nth(2); if (await nz.isVisible().catch(() => false)) { await nz.click().catch(() => {}); await p.waitForTimeout(1500); await ocen("profil_zawodnika"); }
  });
  // ——— mecz na żywo: belka wyniku, strzelcy, plansza przerwy/końca ———
  await sesja("mecz", async (c) => {
    const { p, klik, ocen, nakladki } = c;
    await startMenedzera(c);
    await zakladka(c, "Klub");
    // przewinięcie okresu przygotowawczego (jak gracz: „Do startu rozgrywek”), potem dzień po dniu do meczu ligowego
    if (await klik(/^⏩ Do startu rozgrywek/, { pauza: 3000 })) { await klik(/^(Tak|Przewiń|OK|Dalej)$/, { limit: 3000, pauza: 4000 }); for (let i = 0; i < 40 && !(await widac(/^Dalej ›/)); i++) await p.waitForTimeout(1500); }
    let rozegrany = false; const tKoniec = Date.now() + 8 * 60000;
    for (let i = 0; i < 70 && !rozegrany && Date.now() < tKoniec; i++) {
      await nakladki(); if (i % 10 === 0) console.log(`  · [mecz] krok ${i}`);
      const r = p.getByText(/^(📺 )?Na żywo$|^(📺 )?Sparing na żywo/).first(); // „⚽ Rozegraj mecz ›” symuluje — na żywo: „📺 Na żywo”
      if (await r.isVisible().catch(() => false)) {
        await r.click().catch(() => {}); await p.waitForTimeout(2500);
        // od 2.1.x przed meczem jest plan przedmeczu (szatnia, rozgrzewka, mowa) — przegląd zleca go asystentowi
        if (await klik(/Zasymuluj przedmecz/, { limit: 8000, pauza: 4000 })) await ocen("mecz_przedmecz_po");
        if (await klik(/^▶ Rozpocznij mecz|Rozpocznij mecz|Wyjście na boisko|Pierwszy gwizdek/, { limit: 20000, pauza: 4000 })) {
          await ocen("mecz_start");
          for (let k = 0; k < 12; k++) { await p.waitForTimeout(2500); if (await widac(/Przerwa|PRZERWA|Koniec meczu|KONIEC/)) break; }
          await ocen("mecz_w_trakcie");
          if (await klik(/^⏭⏭ Dograj do końca/, { pauza: 6000 })) await ocen("mecz_koniec");
          await klik(/^✅ Zakończ i zapisz wynik/, { pauza: 2500 });
          rozegrany = true; break;
        }
      }
      const d = p.getByText(/^Dalej ›/).first(); if (await d.isVisible().catch(() => false)) await d.click().catch(() => {}); else await zakladka(c, "Klub").catch(() => {});
      await p.waitForTimeout(600);
    }
    if (!rozegrany) { console.log("  · mecz na żywo nie zaczął się w limicie (70 dni / 8 min)"); await ocen("mecz_brak_startu"); }
    await nakladki(); await zakladka(c, "Klub"); await ocen("klub_po_meczu");
    await zakladka(c, "Tabela"); await ocen("tabela_po_meczu"); await podzakladki(c, "tabela_po", /^(Strzelcy)$/);
    async function widac(re) { return p.getByText(re).first().isVisible().catch(() => false); }
  });
  // ——— późna kariera z zapisów audytu (menedżer i zawodnik): tabela, strzelcy, gablota, muzeum, kariera ———
  for (const plik of ZAPISY ? fs.readdirSync(ZAPISY).filter((f) => f.endsWith(".json")).sort() : []) {
    const nazwaZ = plik.replace(/\.json$/, "");
    await sesja("zapisy", async (c) => {
      const { p, ocen, nakladki } = c;
      const tekst = fs.readFileSync(path.join(ZAPISY, plik), "utf8");
      const kz = /"karieraZawodnika"\s*:\s*\{/.test(tekst);
      await p.evaluate(async ({ t, kz }) => {
        const s = JSON.parse(t); const k = s.kluby[s.mojKlub];
        localStorage.setItem(kz ? "dz_meta_kz" : "dz_meta", JSON.stringify({ nazwa: k.nazwa, herb: k.herb, liga: s.ligi[k.poziom - 1]?.nazwa ?? "", sezon: s.sezon }));
        await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
          r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, kz ? "zawodnik-zapis-1" : "menedzer-zapis-1"); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => zle(tx.error); }; });
      }, { t: tekst, kz });
      await p.reload({ waitUntil: "domcontentloaded" });
      if (kz) await kartaZawodnika(p);
      await p.getByText(kz ? "Kontynuuj karierę zawodnika" : "Kontynuuj karierę").first().waitFor({ timeout: 90000 });
      await ocen(`${nazwaZ}_menu`, { pauza: 1500 });
      await p.getByText(kz ? "Kontynuuj karierę zawodnika" : "Kontynuuj karierę").first().click();
      await p.getByText(/^Więcej$/).last().waitFor({ timeout: 90000 }); await p.waitForTimeout(2000); await nakladki();
      if (kz) {
        for (const z of ["Profil", "Kariera", "Mecze", "Tabela", "Więcej"]) { const l = p.getByText(new RegExp(`^${z}$`)).last(); if (!(await l.isVisible().catch(() => false))) continue; await l.click().catch(() => {}); await p.waitForTimeout(1200); await nakladki(); await ocen(`${nazwaZ}_kz_${z}`); }
        return;
      }
      await zakladka(c, "Klub"); await ocen(`${nazwaZ}_klub`);
      await zakladka(c, "Tabela"); await ocen(`${nazwaZ}_tabela`);
      await podzakladki(c, `${nazwaZ}_tabela`, /^(Strzelcy|Kanadyjka)$/);
      await zakladka(c, "Mecze"); await ocen(`${nazwaZ}_mecze`);
      for (const n of ["Muzeum klubu", "Kariera trenera", "Puchar"]) {
        await zakladka(c, "Więcej"); const l = p.getByText(n, { exact: true }).first();
        if (!(await l.isVisible().catch(() => false))) { await l.scrollIntoViewIfNeeded().catch(() => {}); }
        await l.click().catch(() => {}); await p.waitForTimeout(1500); await ocen(`${nazwaZ}_${n}`); await wroc(c);
      }
    });
  }
  // ——— kariera zawodnika ———
  await sesja("zawodnik", async (c) => {
    const { p, klik, ocen, nakladki } = c;
    await kartaZawodnika(p); await ocen("menu_zawodnik");
    await klik("Nowy zawodnik", { pauza: 2500 }); await ocen("kreator_zawodnika");
    const pole = p.locator("input").first(); if (await pole.isVisible().catch(() => false)) { await pole.fill("Jan"); const p2 = p.locator("input").nth(1); if (await p2.isVisible().catch(() => false)) await p2.fill("Testowy"); }
    for (let i = 0; i < 12; i++) {
      if (await p.getByText(/^Profil$/).last().isVisible().catch(() => false)) break;
      const d = p.getByText(/^(Dalej ›|Dalej|Zacznij karierę|Rozpocznij karierę|Wybierz ›|Start kariery ›?)$/).last();
      if (await d.isVisible().catch(() => false)) { await d.scrollIntoViewIfNeeded().catch(() => {}); await d.click().catch(() => {}); await p.waitForTimeout(1500); } else { await p.mouse.wheel(0, 700); await p.waitForTimeout(400); }
      await nakladki();
    }
    await ocen("kz_start", { pauza: 2500 });
    for (const z of ["Profil", "Kontrakt", "Szatnia", "Mecze", "Dziennik", "Media", "Transfery", "Kalendarz", "Więcej"]) {
      const l = p.getByText(new RegExp(`^${z}$`)).last(); if (!(await l.isVisible().catch(() => false))) continue;
      await l.click().catch(() => {}); await p.waitForTimeout(1200); await nakladki(); await ocen(`kz_${z}`);
    }
  });
  await b.close();
}
srv.zamknij();
let uwag = 0; for (const w of Object.values(raport.urzadzenia)) for (const e of w.ekrany) uwag += e.uwagi.length ? 1 : 0;
raport.ekranowZUwagami = uwag;
fs.writeFileSync(path.join(WYJ, `p7_${etykieta}_przeglad.json`), JSON.stringify(raport, null, 1));
console.log(`\nPRZEGLĄD ${etykieta}: ekranów z uwagami ${uwag}, błędy konsoli ${raport.bledy} (shadery ${raport.shadery}) — ${WYJ}/p7_${etykieta}_przeglad.json`);
for (const [u, w] of Object.entries(raport.urzadzenia)) { for (const bl of [...new Set(w.bledy)].slice(0, 10)) console.log(`  ✘ [${u}] ${bl.slice(0, 260)}`); console.log(`  listy [${u}]: ${JSON.stringify(w.listy)}`); }
process.exit(raport.bledy ? 1 : 0);
