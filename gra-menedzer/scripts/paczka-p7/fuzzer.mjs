#!/usr/bin/env node
// Punkt 53 — fuzzer interfejsu na telefonie: losowe dotknięcia i nawigacja (wiele ziaren) na zbudowanej stronie, bez wyjątków
// i błędów konsoli. Każde ziarno: nowy kontekst (iPhone albo Android na zmianę), start kariery menedżera (losowa liga z ekranu
// Nowa kariera) albo kariery zawodnika z zapisu, potem N losowych akcji: dotknięcie losowego widocznego przycisku/zakładki,
// przewinięcie, „Wstecz”/Escape, „Dalej ›” (dzień gry). Wybór akcji z PRNG ziarna — przebieg da się odtworzyć (--ziarna 17).
//   node scripts/paczka-p7/fuzzer.mjs <katalog strony> [--ziarna 1-12 | 3,7,9] [--akcje 60] [--z-3d] [--zapisy <katalog>] [--zrzuty]
// Wynik: lista wyjątków/błędów z ziarnem i ścieżką ostatnich akcji; kod wyjścia 0 = czysto.
import fs from "node:fs";
import path from "node:path";
import { playwright, serwer, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const katalog = argv.find((a, i) => !a.startsWith("--") && !["--ziarna", "--akcje", "--zapisy", "--wyjscie"].includes(argv[i - 1]));
if (!katalog) { console.error("użycie: fuzzer.mjs <katalog strony> [--ziarna 1-12] [--akcje 60]"); process.exit(2); }
const zakres = arg("ziarna", "1-10");
const ZIARNA = zakres.includes("-") ? (([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i))(zakres.split("-").map(Number)) : zakres.split(",").map(Number);
const AKCJE = Number(arg("akcje", "60"));
const Z3D = argv.includes("--z-3d"), ZRZUTY = argv.includes("--zrzuty");
const ZAPISY = arg("zapisy");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const WYJ = path.resolve(arg("wyjscie", fs.existsSync(SCR) ? path.join(SCR, "p7_zrzuty", "fuzzer") : "/tmp/p7_fuzzer"));
const SZUM = /favicon|play\(\) (request|failed)|NotAllowedError|user didn't interact|AudioContext|GPU stall|GL_CLOSE_PATH_NV|WebGL: too many errors|Automatic fallback to software WebGL|React DevTools|status of 50[234]|Autozapis kariery nieudany/i;
const PROFILE = {
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" },
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
};
// przyciski, które wyprowadzają z testu (linki zewnętrzne, kasowanie zapisów, wyjście z aplikacji) — pomijane
const OMIJAJ = /Usuń zapis|Usuń wszystkie|Wyczyść|Resetuj|Eksportuj|Importuj|Udostępnij|Zgłoś błąd|Wyślij|Zainstaluj|Pobierz|Otwórz w|http|Wyloguj|Zaloguj|Zakończ karierę|Kup pełną|Wesprzyj/i;

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const { chromium } = playwright();
const srv = await serwer(path.resolve(katalog));
const b = await chromium.launch({ args: [...ARGUMENTY_GL, "--autoplay-policy=no-user-gesture-required"] });
if (ZRZUTY) fs.mkdirSync(WYJ, { recursive: true });
const wyniki = [];
const zapisy = ZAPISY ? fs.readdirSync(ZAPISY).filter((f) => f.endsWith(".json")).sort() : [];
for (const z of ZIARNA) {
  const los = mulberry(z * 2654435761);
  const u = z % 2 ? "iphone" : "android";
  const ctx = await b.newContext({ ...PROFILE[u], locale: "pl-PL", timezoneId: "Europe/Warsaw", serviceWorkers: "block" });
  if (!Z3D) await ctx.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch {} });
  const p = await ctx.newPage();
  const bledy = [], slad = [];
  p.on("console", (m) => { if (m.type() === "error" && !SZUM.test(m.text())) bledy.push(`konsola: ${m.text().slice(0, 240)}`); });
  p.on("pageerror", (e) => bledy.push(`WYJĄTEK: ${e.message.slice(0, 240)}`));
  p.on("dialog", (d) => d.accept().catch(() => {}));
  const t0 = Date.now();
  try {
    await p.goto(srv.url, { waitUntil: "domcontentloaded" });
    await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
    const zZapisu = zapisy.length && z % 3 === 0 ? zapisy[(z / 3) % zapisy.length] : null;
    if (zZapisu) {
      const tekst = fs.readFileSync(path.join(ZAPISY, zZapisu), "utf8"); const kz = /"karieraZawodnika"\s*:\s*\{/.test(tekst);
      await p.evaluate(async ({ t, kz }) => {
        const s = JSON.parse(t); const k = s.kluby[s.mojKlub];
        localStorage.setItem(kz ? "dz_meta_kz" : "dz_meta", JSON.stringify({ nazwa: k.nazwa, herb: k.herb, liga: s.ligi[k.poziom - 1]?.nazwa ?? "", sezon: s.sezon }));
        await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
          r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, kz ? "zawodnik-zapis-1" : "menedzer-zapis-1"); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => zle(tx.error); }; });
      }, { t: tekst, kz });
      await p.reload({ waitUntil: "domcontentloaded" });
      if (kz) { await p.getByText("Zawodnik", { exact: true }).first().click({ timeout: 60000 }); }
      const k = p.getByText(kz ? "Kontynuuj karierę zawodnika" : "Kontynuuj karierę").first(); await k.waitFor({ timeout: 90000 }); await k.click();
      slad.push(`zapis ${zZapisu}`);
    } else {
      await p.getByText("Nowa kariera").first().click();
      const ligi = p.getByText(/^(PKO BP Ekstraklasa|Betclic 1\. Liga|Betclic 2\. Liga)$/);
      await ligi.first().waitFor({ timeout: 60000 });
      const nl = await ligi.count(); const li = Math.floor(los() * nl); await ligi.nth(li).click(); slad.push(`liga ${li}`);
      const w = p.getByText("Wybierz ›"); await w.first().waitFor({ timeout: 60000 });
      const n = await w.count(); const ki = Math.floor(los() * Math.min(n, 8)); await w.nth(ki).scrollIntoViewIfNeeded().catch(() => {}); await w.nth(ki).click(); slad.push(`klub ${ki}`);
    }
    await p.getByText(/^Więcej$/).last().waitFor({ timeout: 90000 });
    for (let a = 0; a < AKCJE; a++) {
      const r = los();
      if (r < 0.08) { await p.mouse.wheel(0, Math.round((los() - 0.3) * 1600)); slad.push("przewiń"); }
      else if (r < 0.14) { await p.keyboard.press("Escape").catch(() => {}); slad.push("Escape"); }
      else if (r < 0.22) { const d = p.getByText(/^Dalej ›$/).first(); if (await d.isVisible().catch(() => false)) { await d.click({ timeout: 4000 }).catch(() => {}); slad.push("Dalej ›"); } }
      else {
        // losowy widoczny cel dotyku (przycisk, zakładka, link wewnętrzny)
        const cele = await p.evaluate((omijaj) => {
          const re = new RegExp(omijaj, "i"); const vw = innerWidth, vh = innerHeight; const out = [];
          for (const el of document.querySelectorAll("[role=button], [role=tab], [role=link], [role=switch], [role=checkbox], button, a[href^='#']")) {
            const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
            const t = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
            if (re.test(t)) continue;
            const x = Math.max(1, Math.min(vw - 1, r.left + r.width / 2)), y = Math.max(1, Math.min(vh - 1, r.top + r.height / 2));
            const top = document.elementFromPoint(x, y); if (!top || !(el === top || el.contains(top) || top.contains(el))) continue; // zasłonięty
            out.push({ x, y, t });
          }
          return out;
        }, OMIJAJ.source).catch(() => []);
        if (cele.length) { const c = cele[Math.floor(los() * cele.length)]; await p.touchscreen.tap(c.x, c.y).catch(() => {}); slad.push(`⊙ ${c.t || "(bez tekstu)"}`); }
        else { await p.keyboard.press("Escape").catch(() => {}); slad.push("Escape (brak celów)"); }
      }
      await p.waitForTimeout(250 + Math.floor(los() * 500));
      if (bledy.length) break;
    }
    if (ZRZUTY) await p.screenshot({ path: path.join(WYJ, `fuzzer_${z}_${u}.png`) }).catch(() => {});
  } catch (e) { bledy.push(`skrypt: ${String(e.message).split("\n")[0]}`); }
  await p.goto("about:blank").catch(() => {}); await ctx.close();
  const wyj = bledy.filter((x) => !x.startsWith("skrypt:"));
  wyniki.push({ ziarno: z, u, akcji: slad.length, s: Math.round((Date.now() - t0) / 1000), bledy, slad: slad.slice(-12) });
  console.log(`${wyj.length ? "✗" : bledy.length ? "·" : "✓"} ziarno ${z} [${u}] ${slad.length} akcji, ${Math.round((Date.now() - t0) / 1000)} s${bledy.length ? ` — ${bledy[0]}\n    ostatnie: ${slad.slice(-8).join(" → ")}` : ""}`);
}
await b.close(); srv.zamknij();
const zle = wyniki.filter((w) => w.bledy.some((x) => !x.startsWith("skrypt:")));
const skrypt = wyniki.filter((w) => w.bledy.length && !zle.includes(w));
if (ZRZUTY) fs.writeFileSync(path.join(WYJ, "fuzzer.json"), JSON.stringify(wyniki, null, 1));
console.log(`\nFUZZER: ${wyniki.length} ziaren, ${wyniki.reduce((a, w) => a + w.akcji, 0)} akcji — wyjątki/błędy konsoli: ${zle.length}${skrypt.length ? `, przerwane przez skrypt: ${skrypt.length}` : ""}`);
process.exit(zle.length ? 1 : 0);
