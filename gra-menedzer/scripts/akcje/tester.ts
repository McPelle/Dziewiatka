// Tester generatora meczów i akcji (src/engine/generatorAkcji).
//
//   npx tsx scripts/akcje/tester.ts                    # przegląd: Ekstraklasa, III liga, A klasa, klasa C
//   npx tsx scripts/akcje/tester.ts --poziom 1,7 --mecze 40 --pokaz 2 --ziarno 7
//
// Pokazuje: trenerów AI (DNA → charakter), relację meczu na żywo (akcje, sporne, VAR, karne, trenerzy),
// opisy goli meczów tła, rozkład rodzajów budowy akcji wg szczebla, udział błędów bramkarzy, różnorodność tekstów,
// kontrolę realiów (brak VAR poniżej 1. Ligi) i determinizm (ten sam kontekst → ten sam opis).
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo, dograjDoKonca } from "../../src/engine/meczNaZywo";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { formacjaAI } from "../../src/engine/sezon";
import { budujAkcje, charakterTrenera, dnaTreneraKlubu, etykietaAkcji, Los, NAZWA_BUDOWY, opisGolaTla, type Budowa } from "../../src/engine/generatorAkcji";
import { LIGI_NAZWY } from "../../src/data/kluby";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const POZ = opt("poziom", "1,4,7,9").split(",").map(Number);
const MECZE = Number(opt("mecze", "30"));
const POKAZ = Number(opt("pokaz", "1"));
const ZIARNO = opt("ziarno", "");
if (ZIARNO) { let a = [...ZIARNO].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703); Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
console.log = () => {}; console.warn = () => {};
const out = (t = "") => process.stdout.write(t + "\n");

const s: StanGry = nowaGra("Tester akcji");
let bledy = 0;
for (const poziom of POZ) {
  const liga = s.ligi[poziom - 1]; if (!liga) continue;
  s.mojKlub = liga.kluby[0];
  out(`\n══════ ${poziom}. ${LIGI_NAZWY[poziom - 1] ?? liga.nazwa} (${liga.nazwa}) ══════`);
  // trenerzy
  out("— trenerzy AI (DNA → charakter):");
  for (const id of liga.kluby.slice(1, 5)) {
    const k = s.kluby[id], ch = charakterTrenera(s, id);
    out(`  ${k.nazwa.padEnd(28)} ${(`${k.trenerImie ?? ""} ${k.trenerNazwisko ?? "—"}`).padEnd(24)} DNA ${String(dnaTreneraKlubu(s, id)).padStart(10)}  styl: ${ch.styl}/${ch.styl2}, ${ch.temperament}, ryzyko ${ch.ryzyko.toFixed(2)}, elast. ${ch.elastycznosc.toFixed(2)}, goni od ${ch.ofensywaOd}', broni od ${ch.obronaOd}' — ${ch.opis}`);
  }
  // mecze na żywo
  const budowy: Record<string, number> = {}; let akcjeTxt = 0; const unik = new Set<string>(); let gole = 0, bladBr = 0, varLinie = 0, sporne = 0, trenerLinie = 0, zKodem = 0, bezKodu = 0;
  const pary = liga.terminarz.flat().filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
  for (let n = 0; n < MECZE && n < pary.length; n++) {
    const [d, g] = pary[n];
    const m = rozpocznijMeczNaZywo(s, d, g);
    dograjDoKonca(s, m);
    gole += m.gole.length;
    for (const g of m.gole) if (g.typ !== "samoboj") { if (g.akcja) zKodem++; else bezKodu++; } // kod akcji (ScenGol.akcja → Zdarzenie.akcja)
    for (const c of m.komentarz) {
      if (c.tekst.startsWith("🔁")) { akcjeTxt++; unik.add(c.tekst); }
      if (c.typ === "var" && c.tekst.includes("VAR")) varLinie++;
      if (c.tekst.startsWith("🤔") || (c.typ === "var" && !/ANULOWANY|nieuznany|uznana|uznany/.test(c.tekst))) sporne++;
      if (c.typ === "taktyka" && c.tekst.startsWith("📋")) trenerLinie++;
      if (c.typ === "gol" && c.tekst.includes("prezent")) bladBr++;
    }
    if (!m.var && m.komentarz.some((c) => c.tekst.includes("VAR") && !c.tekst.includes("wozem"))) { bledy++; out(`  ✗ VAR w meczu bez VAR (poziom ${poziom})`); }
    if (n < POKAZ) {
      out(`\n— relacja: ${s.kluby[d].nazwa} ${m.gd}:${m.gg} ${s.kluby[g].nazwa}`);
      for (const c of [...m.komentarz].reverse()) if (["gol", "akcja", "var", "karny", "stały", "taktyka"].includes(c.typ) && !/^(Spokojniejszy|Kamera)/.test(c.tekst)) out(`  ${c.min.padStart(6)} ${c.tekst}`);
      for (const g of m.gole) if (g.akcja) out(`         kod gola ${g.min}': ${g.akcja} → ${etykietaAkcji(g.akcja)}`);
    }
  }
  // rozkład budowy (generator, bez silnika — 3000 losowań na szczeblu)
  const kad = s.kluby[liga.kluby[1]].zawodnicy.map((id) => s.zawodnicy[id]);
  for (let i = 0; i < 3000; i++) { const L = new Los(`rozklad|${poziom}|${i}`); const b = budujAkcje({ L, poziom, finisz: L.wez(["pole", "pole", "dalekie", "samnasam", "glowka"] as const), aktorzy: { strzelec: L.wez(kad), asystent: L.wez(kad) } }).budowa; budowy[b] = (budowy[b] ?? 0) + 1; }
  out(`\n— rodzaje budowy akcji (generator, 3000 prób): ${(Object.entries(budowy) as [Budowa, number][]).sort((a, b) => b[1] - a[1]).map(([b, n]) => `${NAZWA_BUDOWY[b]} ${(n / 30).toFixed(0)}%`).join(", ")}`);
  out(`— na żywo (${MECZE} meczów): gole ${gole}, opisów akcji ${akcjeTxt} (unikalnych ${unik.size}, ${(100 * unik.size / Math.max(1, akcjeTxt)).toFixed(0)}%), goli po błędzie bramkarza ${bladBr} (${(100 * bladBr / Math.max(1, gole)).toFixed(1)}%), linii VAR ${varLinie}, spornych ${sporne}, reakcji trenerów ${trenerLinie}, gole z kodem akcji ${zKodem}/${zKodem + bezKodu}`);
  if (bezKodu) { bledy++; out(`  ✗ ${bezKodu} goli na żywo bez kodu akcji`); }
  // mecze tła — opisy goli
  out("— mecze tła (zwykła symulacja), opisy goli składane leniwie z kodu:");
  let pok = 0;
  for (const [d, g] of pary.slice(0, 12)) {
    const fd = formacjaAI(d), fg = formacjaAI(g);
    const w = zagrajMecz(s, { klubId: d, sklad: autoSklad(s, d, fd), formacja: fd, nastawienie: "zrownowazone" }, { klubId: g, sklad: autoSklad(s, g, fg), formacja: fg, nastawienie: "zrownowazone" }, true);
    for (const z of w.zdarzenia ?? []) {
      if (z.typ === "var") out(`  📺 ${z.min}' ${z.opis}`);
      if (z.typ !== "gol" || pok >= 6) continue;
      const t = opisGolaTla(s, w, z), t2 = opisGolaTla(s, w, z);
      if (t !== t2) { bledy++; out("  ✗ brak determinizmu"); }
      const st = s.zawodnicy[z.zawodnikId];
      out(`  ⚽ ${z.min}' ${st.imie[0]}. ${st.nazwisko} [${z.akcja} → ${etykietaAkcji(z.akcja)}]\n      ${t}`); pok++;
    }
  }
}
out(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ kontrole: VAR tylko w Ekstraklasie i 1. Lidze, opisy deterministyczne"}`);
