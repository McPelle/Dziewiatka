#!/usr/bin/env node
// Paczka P10 — przegląd ekranów na zbudowanej stronie (iPhone 390×844, Android 412×915, tablet 820×1180):
//   • oba kreatory (menedżera z „Nowej kariery” i zawodnika z „Nowy zawodnik”) — na kroku Twarz widać przycisk skanera,
//   • arkusze jednego systemu (Finanse, Akademia, Trening, Sztab, Dziennik kariery) — na tablecie w 2 kolumnach,
//   • ucięte teksty i tekst poza ekranem na każdym zrzucie, błędy konsoli / wyjątki.
//   node scripts/paczka-p10/przeglad.mjs <katalog strony> [--urzadzenia iphone,android,tablet] [--wyjscie K]
import fs from "node:fs";
import path from "node:path";
import { playwright, serwer, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
import { kartaZawodnika } from "../wejscie/menuTestow.mjs";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const katalog = argv.find((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
if (!katalog) { console.error("użycie: przeglad.mjs <katalog strony>"); process.exit(2); }
const WYJ = path.resolve(arg("wyjscie", "/tmp/p10_zrzuty"));
const URZ = arg("urzadzenia", "iphone,android,tablet").split(",");
fs.mkdirSync(WYJ, { recursive: true });
const UA_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const UA_AND = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const PROFILE = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: UA_IOS },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: UA_AND },
  tablet: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" },
};
const SZUM = /favicon|play\(\) (request|failed)|NotAllowedError|user didn't interact|AudioContext|GPU stall|GL_CLOSE_PATH_NV|WebGL: too many errors|Automatic fallback to software WebGL|React DevTools|status of 50[234]/i;

function sprawdzWidok() {
  const vw = innerWidth, vh = innerHeight, wyn = { uciete: [], poza: [] };
  for (const el of document.querySelectorAll("div, span")) {
    if (el.childElementCount > 0 && ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const t = (el.textContent || "").trim(); if (t.length < 2) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > vh) continue;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.opacity === "0") continue;
    if ((cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) || (cs.webkitLineClamp && cs.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 2)) wyn.uciete.push(t.slice(0, 50));
    if (r.right > vw + 2) { let ok = false; for (let x = el.parentElement, n = 30; x && n--; x = x.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(x).overflowX)) { ok = true; break; } if (!ok) wyn.poza.push(t.slice(0, 40)); }
  }
  // kolumny arkusza (data-dz-kolumny) — ile kolumn faktycznie ułożono
  const k = document.querySelector("[data-dz-kolumny]"); wyn.kolumny = k ? Number(getComputedStyle(k).columnCount) || 1 : null;
  return wyn;
}

const { chromium } = playwright();
const srv = await serwer(path.resolve(katalog));
const raport = { urzadzenia: {}, bledy: 0, braki: [], braki3d: [] };
let nr = 0;
for (const u of URZ) {
  const b = await chromium.launch({ args: ARGUMENTY_GL });
  const wynU = (raport.urzadzenia[u] = { ekrany: [], bledy: [] });
  const sesja = async (nazwa, cialo) => {
    const ctx = await b.newContext({ ...PROFILE[u], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
    await ctx.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch {} });
    const p = await ctx.newPage(); let ekran = nazwa;
    p.on("console", (m) => { if (m.type() === "error" && !SZUM.test(m.text()) && !/Failed to load resource/.test(m.text())) { wynU.bledy.push(`[${ekran}] ${m.text().slice(0, 240)}`); raport.bledy++; } });
    p.on("pageerror", (e) => { wynU.bledy.push(`[${ekran}] wyjątek: ${e.message.slice(0, 240)}`); raport.bledy++; });
    p.on("dialog", (d) => d.accept().catch(() => {}));
    // brakujące pliki: adres (pliki 3D dokładane do strony przez pełny łańcuch wydania, nie przez sam eksport, są tylko notowane)
    p.on("response", (r) => { if (r.status() >= 400) { const a = new URL(r.url()).pathname; const t = `[${ekran}] ${r.status()} ${a}`; if (/^\/3d\//.test(a)) raport.braki3d.push(t); else { wynU.bledy.push(t); raport.bledy++; } } });
    const klik = async (t, o = {}) => { try { const l = (typeof t === "string" ? p.getByText(t, { exact: !!o.dokladnie }) : p.getByText(t))[o.ostatni ? "last" : "first"](); await l.waitFor({ state: "visible", timeout: o.limit ?? 8000 }); await l.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await l.click({ timeout: 6000 }); await p.waitForTimeout(o.pauza ?? 900); return true; } catch { return false; } };
    const nakladki = async () => { for (let i = 0; i < 6; i++) { let z = false; for (const re of [/^Pomiń samouczek$/, /^(Zamknij|Rozumiem|OK|Zaczynamy!|Pomiń)$/]) { const l = p.getByText(re).last(); if (await l.isVisible().catch(() => false)) { await l.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500); z = true; } } if (!z) return; } };
    const ocen = async (n, o = {}) => {
      ekran = n; await p.waitForTimeout(o.pauza ?? 800);
      const w = await p.evaluate(sprawdzWidok).catch(() => ({ uciete: [], poza: [] }));
      const uwagi = []; if (w.uciete.length) uwagi.push(`ucięte: ${[...new Set(w.uciete)].slice(0, 6).join(" | ")}`); if (w.poza.length) uwagi.push(`poza ekranem: ${[...new Set(w.poza)].slice(0, 4).join(" | ")}`);
      const plik = path.join(WYJ, `p10_${u}_${String(++nr).padStart(3, "0")}_${n.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40)}.png`); await p.screenshot({ path: plik }).catch(() => {});
      wynU.ekrany.push({ ekran: n, uwagi, kolumny: w.kolumny, zrzut: path.basename(plik) });
      console.log(`  ${uwagi.length ? "⚠" : "✓"} [${u}] ${n}${w.kolumny != null ? ` (kolumny ${w.kolumny})` : ""}${uwagi.length ? " — " + uwagi.join(" · ") : ""}`);
      return w;
    };
    const skaner = async (gdzie) => { const l = p.getByText("Skaner twarzy — wygląd z selfie").first(); const jest = (await l.count()) > 0; if (jest) await l.scrollIntoViewIfNeeded().catch(() => {}); console.log(`  ${jest ? "✓" : "✖"} [${u}] skaner twarzy w kreatorze: ${gdzie}`); if (!jest) raport.braki.push(`${u}: brak skanera — ${gdzie}`); return jest; };
    try {
      await p.goto(srv.url, { waitUntil: "domcontentloaded" });
      await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
      await cialo({ p, klik, ocen, nakladki, skaner });
    } catch (e) { wynU.bledy.push(`[${ekran}] skrypt: ${String(e.message).split("\n")[0]}`); raport.bledy++; console.log(`  ✖ [${u}] ${nazwa}: ${String(e.message).split("\n")[0]}`); }
    await ctx.close();
  };
  console.log(`• ${u}`);
  // ——— kreator menedżera: Dane → Twarz (skaner) ———
  await sesja("kreator_menedzera", async ({ p, klik, ocen, skaner }) => {
    await ocen("menu", { pauza: 2500 });
    await klik("Nowa kariera", { pauza: 1500 });
    await klik("Kreator menedżera — Ty na ławce", { pauza: 3000, limit: 60000 });
    await ocen("kreator_menedzera_dane");
    await p.getByPlaceholder("np. Marek").last().fill("Bartłomiej"); await p.getByPlaceholder("np. Kowalczyk").last().fill("Wiśniewski-Kowalczyk");
    await klik("Dalej ›", { ostatni: true, pauza: 3500 });
    await ocen("kreator_menedzera_twarz");
    if (await skaner("menedżer · krok Twarz")) await ocen("kreator_menedzera_skaner");
  });
  // ——— kreator zawodnika (kariera zawodnika): do kroku z twarzą ———
  await sesja("kreator_zawodnika", async ({ p, klik, ocen, nakladki, skaner }) => {
    await kartaZawodnika(p); await klik("Nowy zawodnik", { pauza: 2500 });
    await ocen("kreator_zawodnika");
    await klik("Wybierz", { dokladnie: true, pauza: 1200 });
    await klik(/^(Pomorskie|Pomorze|Mazowieckie|Mazowsze|Śląskie|Wielkopolska|Wielkopolskie)$/, { limit: 4000, pauza: 1500 });
    let jest = false;
    for (let i = 0; i < 10 && !jest; i++) {
      if ((await p.getByText("Skaner twarzy — wygląd z selfie").count()) > 0) { jest = true; break; }
      const im = p.getByPlaceholder("np. Jakub").last(); if (await im.isVisible().catch(() => false)) { await im.fill("Apostolos"); await p.getByPlaceholder("np. Nowak").last().fill("Konstantopoulos-Wiśniewski"); }
      const zg = p.getByText("Rodzic / opiekun prawny podpisał deklarację i zgodę na grę").last(); if (await zg.isVisible().catch(() => false)) await zg.click().catch(() => {});
      const wyb = p.getByText("Wybierz", { exact: true });
      if (await p.getByText("Ścieżka startu").first().isVisible().catch(() => false)) { await wyb.last().click().catch(() => {}); await p.waitForTimeout(2500); continue; }
      if (!(await p.getByText("Wybrano", { exact: true }).count()) && (await wyb.count())) { await wyb.first().click().catch(() => {}); await p.waitForTimeout(600); }
      const d = p.getByText(/^(Dalej ›|Dalej)$/).last(); if (!(await d.isVisible().catch(() => false))) break;
      await d.click().catch(() => {}); await p.waitForTimeout(2500); await nakladki();
    }
    await ocen("kreator_zawodnika_twarz");
    if (await skaner("zawodnik · krok z twarzą")) await ocen("kreator_zawodnika_skaner");
    // dalej: start kariery zawodnika i jej ekrany (wspólny system: belka, karty, 2 kolumny na tablecie, przejścia zakładek)
    for (let i = 0; i < 4; i++) { const d = p.getByText(/^(Dalej ›|Rozpocznij karierę)$/).last(); if (!(await d.isVisible().catch(() => false))) break; await d.click().catch(() => {}); await p.waitForTimeout(3000); await nakladki(); }
    if (await p.getByText(/^Więcej$/).last().waitFor({ timeout: 90000 }).then(() => true).catch(() => false)) {
      await p.waitForTimeout(2500); await nakladki(); await ocen("kz_start", { pauza: 1500 });
      for (const z of ["Kontrakt", "Szatnia", "Mecze", "Więcej"]) { const l = p.getByText(new RegExp(`^${z}$`)).last(); if (!(await l.isVisible().catch(() => false))) continue; await l.click().catch(() => {}); await p.waitForTimeout(1500); await nakladki(); await ocen(`kz_${z}`); }
    } else console.log(`  · [${u}] kariera zawodnika nie wystartowała w limicie`);
  });
  // ——— kariera menedżera: klub, kadra i arkusze z „Więcej” ———
  await sesja("arkusze", async (c) => {
    const { p, klik, ocen, nakladki } = c;
    await klik("Nowa kariera"); await klik("PKO BP Ekstraklasa");
    const w = p.getByText("Wybierz ›"); await w.first().waitFor({ timeout: 60000 }); await w.nth(3).click();
    await p.getByText(/^Więcej$/).last().waitFor({ timeout: 90000 });
    await p.getByText("Pomiń samouczek").last().waitFor({ timeout: 8000 }).catch(() => {}); await nakladki();
    await ocen("klub", { pauza: 1500 });
    const zak = async (z) => { await nakladki(); const l = p.getByText(new RegExp(`^${z}$`)).last(); await l.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(1000); };
    await zak("Skład"); await klik(/^(👥 )?Kadra$/, { pauza: 1500 }); await ocen("kadra");
    for (const n of ["Finanse", "Akademia", "Trening", "Sztab", "Dziennik kariery"]) {
      await zak("Więcej");
      const l = p.getByText(n, { exact: true }).first(); if (!(await l.count())) { console.log(`  · brak w Więcej: ${n}`); continue; }
      await l.scrollIntoViewIfNeeded().catch(() => {});
      // czas otwarcia okna: od dotknięcia do pierwszego wiersza treści (Sztab: cel < 800 ms na profilu iPhone)
      const znak = { Finanse: "Stan konta", Akademia: "Przegląd", Trening: "Plan", Sztab: "Rozmowy w klubie", "Dziennik kariery": "Wszystko" }[n];
      const t0 = Date.now(); await l.click().catch(() => {});
      await p.getByText(znak, { exact: false }).last().waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
      const ms = Date.now() - t0; (wynU.czasy ??= {})[n] = ms; console.log(`  ⏱ [${u}] ${n}: ${ms} ms`);
      if (n === "Sztab" && u === "iphone" && ms >= 800) raport.braki.push(`${u}: Sztab otwiera się ${ms} ms (cel < 800)`);
      await p.waitForTimeout(1200);
      await ocen(`arkusz_${n}`);
      await p.mouse.wheel(0, 1200); await ocen(`arkusz_${n}_dol`, { pauza: 500 });
      for (let i = 0; i < 3; i++) { const x = p.getByText(/^✕$|^‹ Wstecz$|^Wstecz$/).last(); if (!(await x.isVisible().catch(() => false))) break; await x.click().catch(() => {}); await p.waitForTimeout(500); }
      await p.keyboard.press("Escape").catch(() => {}); await p.waitForTimeout(400);
    }
  });
  await b.close();
}
srv.zamknij();
fs.writeFileSync(path.join(WYJ, "p10_przeglad.json"), JSON.stringify(raport, null, 1));
for (const [u, w] of Object.entries(raport.urzadzenia)) for (const bl of [...new Set(w.bledy)].slice(0, 8)) console.log(`  ✘ [${u}] ${bl}`);
if (raport.braki3d.length) console.log(`  · pliki 3D spoza eksportu (dokłada łańcuch wydania): ${[...new Set(raport.braki3d.map((x) => x.split(" ").pop()))].join(", ")}`);
console.log(`\nPRZEGLĄD P10: błędy ${raport.bledy}, braki skanera ${raport.braki.length} — ${WYJ}/p10_przeglad.json`);
process.exit(raport.bledy || raport.braki.length ? 1 : 0);
