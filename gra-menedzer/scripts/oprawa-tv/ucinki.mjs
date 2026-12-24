#!/usr/bin/env node
// 2.1.24: wykrywacz UCIĘTYCH napisów grafik TV w arkuszach (podglad.html / podglad7 — react-native-web, prawdziwe komponenty):
//   • UCIĘTY — tekst szerszy niż jego ramka przy overflow ≠ visible (wielokropek numberOfLines albo obcięcie),
//   • POZA RAMKĄ — tekst wystaje poza najbliższego przodka z overflow: hidden (litery ucięte krawędzią planszy/murawy).
// Pomija pas przewijany (≥ 3 rodzeństwa z tym samym tekstem — „GOL! GOL! GOL!”) i podpisy samego arkusza („— brak w tej realizacji”).
//   node scripts/oprawa-tv/buduj_podglad.mjs <kat>
//   node scripts/oprawa-tv/ucinki.mjs file://<kat>/podglad.html 1liga_dlugie,le_dlugie [--zrzut <katalog>] [--surowe]
// --surowe: identyfikatory to pełne adresy (np. 1liga_dlugie:poziom:gol::667x375 w podglad7, rozmiar okna z 5. pola).
// Kod wyjścia: 0 — brak uciętych napisów, 1 — są (lista na wyjściu).
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const [URL, SC] = process.argv.slice(2); const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const WY = arg("--zrzut"), SUR = process.argv.includes("--surowe");
if (!URL || !SC) { console.log("użycie: node scripts/oprawa-tv/ucinki.mjs file://…/podglad.html id,id [--zrzut kat] [--surowe]"); process.exit(2); }
function wykryj() {
  const out = [];
  for (const el of document.querySelectorAll("div")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const t = el.textContent.trim(); if (/brak w tej realizacji|\(przykład/.test(t)) continue;
    const rodz = el.parentElement ? [...el.parentElement.children].filter((c) => c.textContent.trim() === t).length : 0; if (rodz >= 3) continue;
    const cs = getComputedStyle(el), y = Math.round(el.getBoundingClientRect().top + scrollY);
    if (el.scrollWidth > el.clientWidth + 1 && (cs.overflow !== "visible" || cs.textOverflow === "ellipsis")) { out.push(`UCIĘTY (y=${y}, ${el.scrollWidth} > ${el.clientWidth} px): ${t.slice(0, 90)}`); continue; }
    const r = document.createRange(); r.selectNodeContents(el); const rr = r.getBoundingClientRect(); if (!rr.width) continue;
    for (let a = el.parentElement, k = 0; a && k < 12; a = a.parentElement, k++) { const ac = getComputedStyle(a); if (ac.overflow === "hidden" || ac.overflowX === "hidden") { const ar = a.getBoundingClientRect();
      if (rr.right > ar.right + 1.5 || rr.left < ar.left - 1.5) out.push(`POZA RAMKĄ (y=${y}, ${Math.round(rr.left)}..${Math.round(rr.right)} poza ${Math.round(ar.left)}..${Math.round(ar.right)}): ${t.slice(0, 90)}`); break; } }
  }
  return [...new Set(out)];
}
const b = await chromium.launch(); let razem = 0;
for (const id of SC.split(",")) for (const orient of SUR ? ["—"] : ["pion", "poziomo"]) {
  const rz = SUR ? (id.split(":")[4] || "800x367").split("x").map(Number) : orient === "poziomo" ? [844, 390] : [390, 844];
  const ctx = await b.newContext({ viewport: { width: rz[0], height: rz[1] }, deviceScaleFactor: WY ? 2 : 1, locale: "pl-PL" }); const pg = await ctx.newPage();
  await pg.goto(`${URL}#${id}${orient === "poziomo" ? ":poziomo" : ""}`, { timeout: 120000 });
  await pg.waitForFunction(() => window.__GOTOWE === true, null, { timeout: 180000 }).catch(() => console.log(`  ⚠ ${id}: brak __GOTOWE`));
  await pg.waitForTimeout(1500);
  const w = await pg.evaluate(wykryj); razem += w.length;
  console.log(`${w.length ? "✗" : "✓"} ${id} ${orient}: ${w.length}`); for (const x of w) console.log("    " + x);
  if (WY) { fs.mkdirSync(WY, { recursive: true }); await pg.screenshot({ path: path.join(WY, `${id.replace(/:/g, "_")}_${orient}.png`), fullPage: true }); }
  await ctx.close();
}
await b.close();
console.log(razem ? `uciętych napisów: ${razem}` : "bez uciętych napisów"); process.exit(razem ? 1 : 0);
