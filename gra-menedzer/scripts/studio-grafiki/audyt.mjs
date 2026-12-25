#!/usr/bin/env node
// STUDIO GRAFICZNE — BRAMKA JAKOŚCI interfejsu. Przechodzi główne ekrany na profilach urządzeń (domyślnie iPhone 390×844 i Pixel 7 412×915;
// --profile: także tablety, laptop 1280×800, MacBook 1440×900, Full HD 1920×1080, Galaxy S, słaby Android z CPU ×4 — profile.mjs)
// i dla każdego ekranu:
//   • zrzut + porównanie piksel po pikselu z poprzednim przebiegiem (--porownaj <katalog>) → obraz różnic i % zmienionych pikseli,
//   • ucięty tekst (scrollWidth > clientWidth przy overflow: hidden, bez wielokropka), nakładające się elementy klikalne,
//   • kontrast tekstu poniżej WCAG AA (4.5:1, duży tekst 3:1; tło liczone z przodków o jednolitym kolorze),
//   • za małe cele dotyku (< 44×44 px, z odstępem: cel 32 px z wolnym obszarem 44 px się liczy),
//   • płynność otwarcia: dotknięcie→klatka (Event Timing), długie zadania > 50 ms, przesunięcia układu (CLS), klatki przewijania,
//   • menu: lista przycisków nigdy nie wjeżdża na logo (przewinięcie do końca),
//   • budżet paczki startowej (--budzet-kb, domyślnie 9000 kB dla wejściowego JS).
// Raport: <wyjście>/raport.html + wynik.json; kod wyjścia 1, gdy przekroczono progi (bramka).
//   node scripts/studio-grafiki/audyt.mjs <nazwa> [--katalog dir | --url http://…] [--porownaj <katalog poprzedniego przebiegu>]
//        [--klub "Górnik Zabrze"] [--liga "PKO BP Ekstraklasa"] [--cpu 2] [--budzet-kb 9000] [--profile iphone,android|telefony|tablety|komputery|wszystkie]
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path"; import os from "node:os";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PNG } = require("pngjs");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "audyt";
const WY = path.join(TMP, nazwa); fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true });
const POR = arg("--porownaj"); const KLUB = arg("--klub", "Górnik Zabrze"), LIGA = arg("--liga", "PKO BP Ekstraklasa"); const CPU = +arg("--cpu", "2");
const PROGI = { kontrast: 0, ucietych: 0, malychCelow: 8, clsEkranu: 0.1, najdluzszeZadanieMs: 1500, budzetKB: +arg("--budzet-kb", "9000") };
// profile urządzeń ze wspólnego modułu (scripts/studio-grafiki/profile.mjs): --profile iphone,android (domyślnie),
// grupy telefony | tablety | komputery | wszystkie, np. --profile desktop,fullhd,ipad,galaxy-s,android-slaby
import { PROFILE as WSZYSTKIE_PROFILE, kontekstProfilu, wybierzProfile } from "./profile.mjs";
const PROFILE = Object.fromEntries(wybierzProfile(arg("--profile")).map((n) => [n, kontekstProfilu(n)]));
let url = arg("--url"), serwer = null, katalog = arg("--katalog", path.join(TMP, "szybki"));
if (!url) { const port = await new Promise((r) => { const n = net.createServer(); n.listen(0, "127.0.0.1", () => { const q = n.address().port; n.close(() => r(q)); }); }); serwer = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: katalog, stdio: "ignore" }); url = `http://127.0.0.1:${port}/`; await new Promise((r) => setTimeout(r, 1200)); }

// ——— budżet paczki startowej: największy plik JS wczytywany przez index.html ———
function paczka() {
  // budżet ma sens tylko dla wydania (expo export dzieli kod na kawałki); szybki build esbuild to jeden plik ze wszystkim
  if (!fs.existsSync(path.join(katalog, "_expo"))) return null;
  try {
    const html = fs.readFileSync(path.join(katalog, "index.html"), "utf8");
    const src = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1].replace(/^\//, ""));
    const kb = src.map((s) => { try { return fs.statSync(path.join(katalog, s.split("?")[0])).size / 1024; } catch { return 0; } });
    return Math.round(kb.reduce((a, b) => a + b, 0));
  } catch { return null; }
}

// ——— analiza DOM wykonywana w stronie ———
function analizaStrony() {
  const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(",").map((x) => parseFloat(x)); return { r, g, b, a }; };
  const widoczny = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== "hidden" && +cs.opacity > 0.05; };
  const tlo = (e) => { // pierwszy przodek z jednolitym tłem; gradient/obraz → nieznane (pomijamy)
    for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== "none") return null; const c = rgb(cs.backgroundColor); if (c && c.a > 0.85) return c; }
    return { r: 7, g: 12, b: 20, a: 1 };
  };
  const kontrast = [], uciete = [], male = [];
  for (const e of document.querySelectorAll("body *")) {
    if (!widoczny(e)) continue;
    const tekst = [...e.childNodes].some((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent)); // same emoji/symbole — bez oceny kontrastu
    const cs = getComputedStyle(e);
    if (tekst) {
      // tekst SVG (podpisy map): kolor to `fill`, a tłem jest jego obrys-halo (paint-order: stroke) — CSS `color` nic tu nie znaczy
      const svg = e instanceof SVGElement, obrys = svg && parseFloat(cs.strokeWidth) > 0.5 ? rgb(cs.stroke) : null;
      const c = svg ? rgb(cs.fill) : rgb(cs.color), t = svg ? obrys : tlo(e);
      if (c && t && c.a > 0.5) { const l1 = lum(c.r, c.g, c.b), l2 = lum(t.r, t.g, t.b); const k = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const duzy = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); if (k < (duzy ? 3 : 4.5)) kontrast.push({ t: e.textContent.trim().slice(0, 40), k: +k.toFixed(2) }); }
      if ((cs.overflow === "hidden" || cs.overflowX === "hidden") && e.scrollWidth > e.clientWidth + 1 && cs.textOverflow !== "ellipsis" && !cs.webkitLineClamp?.match(/\d/)) uciete.push(e.textContent.trim().slice(0, 40));
    }
    const klik = e.getAttribute("role") === "button" || e.tabIndex === 0 || e.tagName === "BUTTON" || e.tagName === "A";
    if (klik) { const r = e.getBoundingClientRect(); const wiersz = r.width >= 100 && r.height >= 36; // wiersz listy/tabeli na całą szerokość — wygodny cel mimo sąsiadów
      if (!wiersz && (r.width < 44 || r.height < 44) && (r.width < 32 || r.height < 32 || !wolnyObszar(e, r))) male.push(`${(e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`); }
  }
  function wolnyObszar(e, r) { const cx = r.left + r.width / 2, cy = r.top + r.height / 2; for (const [dx, dy] of [[-22, 0], [22, 0], [0, -22], [0, 22]]) { const x = document.elementFromPoint(cx + dx, cy + dy); if (x && x !== e && !e.contains(x) && x.closest('[role="button"],[tabindex="0"],button,a') && x.closest('[role="button"],[tabindex="0"],button,a') !== e) return false; } return true; }
  return { kontrast: kontrast.slice(0, 30), nKontrast: kontrast.length, uciete: uciete.slice(0, 20), nUciete: uciete.length, male: male.slice(0, 20), nMale: male.length };
}

// ——— porównanie pikseli z poprzednim przebiegiem ———
function roznica(a, b, wy) {
  try {
    const A = PNG.sync.read(fs.readFileSync(a)), B = PNG.sync.read(fs.readFileSync(b));
    if (A.width !== B.width || A.height !== B.height) return { proc: 100, uwaga: "inny rozmiar" };
    const D = new PNG({ width: A.width, height: A.height }); let n = 0;
    for (let i = 0; i < A.data.length; i += 4) {
      const d = Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]);
      const zm = d > 48; if (zm) n++;
      D.data[i] = zm ? 255 : A.data[i] * 0.3; D.data[i + 1] = zm ? 40 : A.data[i + 1] * 0.3; D.data[i + 2] = zm ? 90 : A.data[i + 2] * 0.3; D.data[i + 3] = 255;
    }
    fs.writeFileSync(wy, PNG.sync.write(D)); return { proc: +((n / (A.width * A.height)) * 100).toFixed(2) };
  } catch (e) { return { proc: null, uwaga: String(e.message).slice(0, 60) }; }
}

const wynik = { url, cpu: CPU, paczkaKB: paczka(), progi: PROGI, profile: {}, porazki: [] };
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [prof, opcje] of Object.entries(PROFILE)) {
  const ctx = await b.newContext({ ...opcje, timezoneId: "Europe/Warsaw", locale: "pl-PL", serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    window.__lt = []; window.__ev = []; window.__cls = 0; window.__clsPod = 0;
    // 2.1.25: przesunięcie POD pełnoekranową zasłoną (kartka „Następny dzień”) — gracz go nie widzi, więc idzie do osobnej liczby
    // clsPodZaslona. Warunek ścisły: w 5 punktach ekranu na wierzchu leży ta sama zasłona (≥ 98% okna, tło ≥ 0,8 krycia, bez
    // zanikania), a żaden przesunięty element nie leży w niej. Bez zasłony każdy przeskok liczy się jak dotąd.
    window.__podZaslona = (e) => { const W = innerWidth, H = innerHeight; let z = null;
      for (const [x, y] of [[0.5, 0.5], [0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]]) { let n = document.elementFromPoint(W * x, H * y), q = null;
        for (; n && n !== document.body; n = n.parentElement) { const r = n.getBoundingClientRect(), c = getComputedStyle(n), m = /rgba?\(([^)]+)\)/.exec(c.backgroundColor), k = m ? m[1].split(",").map(Number) : [0, 0, 0, 0];
          if (r.width >= W * 0.98 && r.height >= H * 0.98 && (k.length < 4 ? 1 : k[3]) * +c.opacity >= 0.8) { q = n; break; } }
        if (!q || (z && z !== q)) return false; z = q; }
      const zr = [...(e.sources ?? [])].map((s) => s.node).filter(Boolean); return zr.length > 0 && zr.every((n) => !z.contains(n) && !n.contains(z)); };
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: "longtask", buffered: true }); } catch {}
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__ev.push(e.duration); }).observe({ type: "event", buffered: true, durationThreshold: 16 }); } catch {}
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { if (window.__podZaslona?.(e)) window.__clsPod += e.value; else window.__cls += e.value; } }).observe({ type: "layout-shift", buffered: true }); } catch {}
  });
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("dialog", (d) => d.accept().catch(() => {}));
  const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: WSZYSTKIE_PROFILE[prof]?.cpu ?? CPU }); // słabszy Android: własne spowolnienie profilu (×4)
  const ekrany = []; wynik.profile[prof] = { ekrany, bledy };
  const reset = () => p.evaluate(() => { window.__lt = []; window.__ev = []; window.__cls = 0; window.__clsPod = 0; });
  const klik = async (t, ex = false) => { try { const l = ex ? p.getByText(t, { exact: true }) : p.getByText(t); await l.last().click({ timeout: 8000 }); return true; } catch { return false; } };
  // otwarte okno (np. Centrum treningowe) zasłania dolne menu — bez zamknięcia wszystkie dalsze „ekrany” były zdjęciami tego samego okna
  const zamknijOkna = async () => { for (let i = 0; i < 5; i++) {
    const z = p.locator('[aria-label^="Zamknij"]:visible, [aria-label="Wstecz"]:visible').or(p.getByText("Anuluj", { exact: true })).last();
    if (!(await z.count().catch(() => 0))) return; await z.click({ timeout: 3000 }).catch(() => p.keyboard.press("Escape").catch(() => {})); await p.waitForTimeout(700); } };
  async function ekran(n, akcja) {
    await reset(); const ok = akcja ? await akcja() : true; await p.waitForTimeout(2200);
    const pl = await p.evaluate(() => ({ reakcjaMs: Math.round(Math.max(0, ...window.__ev)), dlugie: window.__lt.length, najdluzszeMs: Math.round(Math.max(0, ...window.__lt)), cls: +window.__cls.toFixed(3), ...(window.__clsPod > 0.001 ? { clsPodZaslona: +window.__clsPod.toFixed(3) } : {}) }));
    const f = path.join(WY, `${prof}_${String(ekrany.length + 1).padStart(2, "0")}_${n}.png`); await p.screenshot({ path: f });
    const a = await p.evaluate(analizaStrony);
    const kl = await p.evaluate(async () => { const s = [...document.querySelectorAll("div")].filter((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200; }).sort((x, y) => y.clientHeight - x.clientHeight)[0];
      if (!s) return null; const t = []; let o = performance.now(); let k = 0; await new Promise((r) => { const f = (n) => { t.push(n - o); o = n; s.scrollTop += 60 * (k++ < 20 ? 1 : -1); if (k < 40) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
      t.shift(); s.scrollTop = 0; return { sredniaMs: +(t.reduce((x, y) => x + y, 0) / t.length).toFixed(1), ponad33: t.filter((x) => x > 34).length }; });
    const e = { n, ok, plik: path.basename(f), plynnosc: pl, przewijanie: kl, ...a };
    if (POR) { const st = path.join(POR, path.basename(f)); if (fs.existsSync(st)) e.roznica = { ...roznica(st, f, f.replace(".png", "_roznica.png")), przed: st, plikRoznicy: path.basename(f).replace(".png", "_roznica.png") }; }
    ekrany.push(e); console.log(prof, n, ok ? "" : "(brak akcji)", JSON.stringify({ ...pl, kontrast: a.nKontrast, uciete: a.nUciete, male: a.nMale, roznica: e.roznica?.proc }));
  }
  await p.goto(url, { timeout: 120000 });
  for (let i = 0; i < 40; i++) { if (/Nowa kariera/.test(await p.textContent("body").catch(() => "") || "")) break; await p.waitForTimeout(2000); }
  await ekran("menu");
  // menu: logo nigdy nie jest zasłaniane — przewinięcie listy do końca
  const logo = await p.evaluate(async () => { const s = [...document.querySelectorAll("div")].find((e) => { const c = getComputedStyle(e); return (c.overflowY === "auto" || c.overflowY === "scroll") && e.scrollHeight > e.clientHeight; });
    const img = [...document.querySelectorAll("img,canvas")].filter((e) => e.getBoundingClientRect().top < innerHeight * 0.5).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
    if (!s || !img) return { ok: true, uwaga: "brak przewijanej listy" }; s.scrollTop = s.scrollHeight; await new Promise((r) => setTimeout(r, 400));
    const dolLogo = img.getBoundingClientRect().bottom, goraListy = s.getBoundingClientRect().top; s.scrollTop = 0; return { ok: goraListy >= dolLogo - 1, dolLogo: Math.round(dolLogo), goraListy: Math.round(goraListy) }; });
  wynik.profile[prof].menuLogo = logo; if (!logo.ok) wynik.porazki.push(`${prof}: lista menu wjeżdża na logo`);
  await ekran("nowa_kariera", () => klik("Nowa kariera"));
  if (!/Ekstraklasa|Liga/.test(LIGA)) await klik("Śląskie", true);
  await ekran("wybor_klubu", () => klik(LIGA));
  await klik(KLUB); await ekran("start_kariery", async () => { await klik("Wybierz ›"); return true; }); // po wyborze klubu kariera może ruszyć od razu
  // samouczek pojawia się dopiero po zamontowaniu kariery (za kurtyną przejścia) — czekamy na niego, inaczej wszystkie ekrany kariery wychodzą pod oknem samouczka
  await p.getByText("Pomiń samouczek").first().waitFor({ state: "visible", timeout: 45000 }).catch(() => {}); await p.waitForTimeout(600);
  for (let i = 0; i < 4 && await p.getByText("Pomiń samouczek").first().isVisible().catch(() => false); i++) { await p.getByText("Pomiń samouczek").first().click({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); }
  for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej"]) await ekran(`zakladka_${z.toLowerCase()}`, () => klik(z, true));
  // każdy ekran z Centrum klubu (zakładka Więcej): kafle odczytywane z DOM, wejście → audyt → powrót do zakładki
  const LIMIT = +arg("--limit-ekranow", "40");
  await klik("Więcej", true); await p.waitForTimeout(1500);
  const kafle = await p.evaluate(() => [...document.querySelectorAll('[role="button"],[tabindex="0"]')].map((e) => (e.innerText || "").split("\n").map((x) => x.trim()).filter(Boolean)[0])
    .filter((t) => t && t.length > 2 && t.length < 28 && !/^(Menu|Nowa|Klub|Skład|Tabela|Mecze|Transfery|Więcej)$/.test(t) && !/zapis/i.test(t)
      && !/%|^(Łatwy|Normalny|Trudny|Bardzo trudny|Legendarny|Wyłączony|Szybki|Pokaż tabelę różnic|Pokaż samouczek ponownie)$|\((zielony|czerwony|niebieski)\)/i.test(t))); // przełączniki ustawień to nie ekrany
  for (const t of [...new Set(kafle)].slice(0, LIMIT)) {
    await zamknijOkna(); await klik("Więcej", true); await p.waitForTimeout(800);
    await ekran(`wiecej_${t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, "_").slice(0, 24)}`, () => klik(t, true));
  }
  await zamknijOkna(); await klik("Klub", true); await ekran("dalej_dzien", () => klik("Dalej"));
  const nieotwarte = ekrany.filter((e) => !e.ok).map((e) => e.n);
  if (nieotwarte.length > ekrany.length * 0.2) wynik.porazki.push(`${prof}: ${nieotwarte.length} z ${ekrany.length} ekranów nie dało się otworzyć (${nieotwarte.slice(0, 5).join(", ")}…)`);
  await ctx.close();
}
await b.close(); serwer?.kill();

// ——— progi bramki ———
for (const [prof, w] of Object.entries(wynik.profile)) {
  if (w.bledy.length) wynik.porazki.push(`${prof}: błędy strony (${w.bledy.length}): ${w.bledy[0]}`);
  for (const e of w.ekrany) {
    if (e.nKontrast > PROGI.kontrast) wynik.porazki.push(`${prof}/${e.n}: ${e.nKontrast} tekstów poniżej WCAG AA (np. „${e.kontrast[0]?.t}” ${e.kontrast[0]?.k}:1)`);
    if (e.nUciete > PROGI.ucietych) wynik.porazki.push(`${prof}/${e.n}: ${e.nUciete} uciętych tekstów (np. „${e.uciete[0]}”)`);
    if (e.nMale > PROGI.malychCelow) wynik.porazki.push(`${prof}/${e.n}: ${e.nMale} celów dotyku < 44 px`);
    if (e.plynnosc.cls > PROGI.clsEkranu) wynik.porazki.push(`${prof}/${e.n}: przesunięcia układu CLS ${e.plynnosc.cls}`);
    if (e.plynnosc.najdluzszeMs > PROGI.najdluzszeZadanieMs) wynik.porazki.push(`${prof}/${e.n}: długie zadanie ${e.plynnosc.najdluzszeMs} ms`);
  }
}
if (wynik.paczkaKB != null && wynik.paczkaKB > PROGI.budzetKB) wynik.porazki.push(`paczka startowa ${wynik.paczkaKB} kB > budżet ${PROGI.budzetKB} kB`);
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));

// ——— raport HTML ———
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
let html = `<!doctype html><meta charset="utf-8"><title>Audyt ${esc(nazwa)}</title><style>body{font:14px system-ui;background:#0b1018;color:#e8edf3;margin:20px}img{width:220px;border:1px solid #334}td,th{vertical-align:top;padding:6px;border-bottom:1px solid #223}.zle{color:#ff6b6b}.ok{color:#7ddc8a}small{color:#9fb0c4}</style>
<h1>Audyt grafiki — ${esc(nazwa)}</h1><p>Paczka startowa: <b>${wynik.paczkaKB ?? "?"} kB</b> (budżet ${PROGI.budzetKB} kB) · CPU ×${CPU}</p>
<h2 class="${wynik.porazki.length ? "zle" : "ok"}">${wynik.porazki.length ? `Bramka: ${wynik.porazki.length} przekroczeń` : "Bramka: OK"}</h2><ul>${wynik.porazki.map((x) => `<li class="zle">${esc(x)}</li>`).join("")}</ul>`;
for (const [prof, w] of Object.entries(wynik.profile)) {
  html += `<h2>${prof}</h2><p>Menu — logo: ${esc(JSON.stringify(w.menuLogo))}</p><table><tr><th>ekran</th><th>teraz</th>${POR ? "<th>przed</th><th>różnica</th>" : ""}<th>płynność</th><th>dostępność</th></tr>`;
  for (const e of w.ekrany) {
    html += `<tr><td><b>${esc(e.n)}</b></td><td><img src="${esc(e.plik)}"></td>${POR ? (e.roznica ? `<td><img src="file://${esc(e.roznica.przed)}"></td><td><img src="${esc(e.roznica.plikRoznicy)}"><br>${e.roznica.proc}% pikseli</td>` : "<td>—</td><td>—</td>") : ""}
      <td>reakcja ${e.plynnosc.reakcjaMs} ms<br>długie zadania ${e.plynnosc.dlugie} (max ${e.plynnosc.najdluzszeMs} ms)<br>CLS ${e.plynnosc.cls}<br>${e.przewijanie ? `przewijanie ${e.przewijanie.sredniaMs} ms/kl., ${e.przewijanie.ponad33} klatek > 33 ms` : ""}</td>
      <td>kontrast &lt; AA: ${e.nKontrast}<br><small>${e.kontrast.slice(0, 4).map((k) => esc(`${k.t} (${k.k})`)).join("<br>")}</small><br>ucięte: ${e.nUciete}<br><small>${e.uciete.slice(0, 3).map(esc).join("<br>")}</small><br>cele &lt; 44 px: ${e.nMale}<br><small>${e.male.slice(0, 4).map(esc).join("<br>")}</small></td></tr>`;
  }
  html += `</table>`;
}
fs.writeFileSync(path.join(WY, "raport.html"), html);
console.log(`\nRaport: ${path.join(WY, "raport.html")}\n${wynik.porazki.length ? `BRAMKA: ${wynik.porazki.length} przekroczeń` : "BRAMKA: OK"}`);
process.exit(wynik.porazki.length ? 1 : 0);
