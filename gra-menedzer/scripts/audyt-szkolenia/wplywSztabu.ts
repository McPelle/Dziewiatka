// Audyt WPŁYWU SZTABU na rozwój (sesja 5, 2.1.20): ten sam świat (ziarno), klub gracza z pełnym sztabem vs bez sztabu.
//   npx tsx scripts/audyt-szkolenia/wplywSztabu.ts --wariant pelny|brak [--sezony 10] [--ziarno 2026] [--poziom 2] [--json plik]
// pelny: licencja UEFA Pro, 6 specjalistów (asystent, bramkarzy, fizjo, kondycja, analityk, skaut) na poziomie 5;
// brak: licencja C, bez etatów sztabu (kadrySam — bez dyrektora sportowego). Pomiar co rok (sezon + przełom): średnia zmiana
// OVR zawodników klubu gracza (cały rok w klubie) wg wieku, ta sama miara dla klubów AI ligi (odniesienie), dni urazów.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nowyPracownik, pensjaSztabu } from "../../src/engine/sztab";
import type { RolaSztabu, StanGry } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const WARIANT = arg("--wariant", "pelny"), SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "2"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const ROLE: RolaSztabu[] = ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"];

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt wpływu sztabu", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);
const ustawSztab = () => {
  const k = s.kluby[s.mojKlub]; s.trenerLicencjaOd = s.sezon;
  if (WARIANT === "brak") { s.kadrySam = true; s.trenerLicencja = "C" as never; k.sztab = {}; return; }
  s.kadrySam = false; s.trenerLicencja = "PRO" as never; k.sztab ??= {};
  for (const r of ROLE) { const p = k.sztab[r] ?? nowyPracownik(s, r, k.poziom); p.poziom = 5; p.pensja = pensjaSztabu(5, k.poziom); p.kontraktDo = s.sezon + 2; k.sztab[r] = p; }
};
const KOSZE: [string, number, number][] = [["≤21", 0, 21], ["22–25", 22, 25], ["26–30", 26, 30], ["31+", 31, 99]];
const suma = { g: KOSZE.map(() => ({ s: 0, n: 0 })), ai: KOSZE.map(() => ({ s: 0, n: 0 })), uraz: 0, urazN: 0 };
for (let sez = 0; sez < SEZONY; sez++) {
  if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
  ustawSztab();
  const kl = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const start = new Map<string, { wiek: number; umiej: number; klub: string }>();
  for (const kid of kl.kluby) for (const id of s.kluby[kid].zawodnicy) { const z = s.zawodnicy[id]; if (z) start.set(id, { wiek: z.wiek, umiej: z.umiej, klub: kid }); }
  let d = 0;
  while (!s.koniecSezonu && d < 520) {
    dalejDzien(s); d++;
    if (WARIANT === "brak") s.kluby[s.mojKlub].sztab = {};
    for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z) { suma.urazN++; if ((z.kontuzja ?? 0) > 0) suma.uraz++; } }
    if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
  }
  nowySezon(s);
  for (const [id, a] of start) {
    const z = s.zawodnicy[id]; if (!z || z.klubId !== a.klub) continue;
    const kb = KOSZE.findIndex(([, lo, hi]) => a.wiek >= lo && a.wiek <= hi); if (kb < 0) continue;
    const t = a.klub === s.mojKlub ? suma.g[kb] : suma.ai[kb]; t.s += z.umiej - a.umiej; t.n++;
  }
  log(`  s${s.sezon - 1}: ${d} dni, ${s.kluby[s.mojKlub].nazwa} (poziom ${s.kluby[s.mojKlub].poziom})`);
}
const sr = (x: { s: number; n: number }) => (x.n ? x.s / x.n : NaN);
const wynik = KOSZE.map(([n], i) => ({ wiek: n, gracz: sr(suma.g[i]), nG: suma.g[i].n, ai: sr(suma.ai[i]), nAI: suma.ai[i].n }));
for (const w of wynik) log(`  ${WARIANT} ${w.wiek}: gracz ${w.gracz >= 0 ? "+" : ""}${w.gracz.toFixed(2)} (n=${w.nG}) | AI ligi ${w.ai >= 0 ? "+" : ""}${w.ai.toFixed(2)} (n=${w.nAI})`);
log(`  ${WARIANT} urazy: ${(100 * suma.uraz / Math.max(1, suma.urazN)).toFixed(2)}% zawodniko-dni`);
const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify({ wariant: WARIANT, sezony: SEZONY, ziarno: ZIARNO, wynik, urazy: suma.uraz / Math.max(1, suma.urazN) }, null, 1));
log("OK — pomiar wpływu sztabu");
