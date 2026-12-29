// Sesja 7 (24.12): ciągłość osób z życia klubu gracza przez 3 przełomy sezonu — ta sama osoba (id, DNA) nie zmienia imienia.
//   npx tsx scripts/latka19/test-zycie-ciaglosc.ts            — zapisy wzorcowe 2.1.19 (menedżer, zawodnik) + nowa gra menedżera
// Przypadek z 2.1.19: kariera zawodnika, wolontariusz k2pu:zycie:wolontariusz:2 „Roman Adamczyk” → „Radosław Mazur” w 48. dniu sezonu
// (łańcuch omijania zajętych imion zależał od bieżącego indeksu świata, a s.zycieKlubu.osoby odświeżało się tylko przy zmianie listy).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { join as sciezkaGry } from "node:path";
const GRA = sciezkaGry(__dirname, "../..");   // katalog gry wg położenia skryptu — działa z dowolnego katalogu startowego
import { gunzipSync } from "node:zlib";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log;
type O = { id: string; imie: string; nazwisko: string; dna: number; rola: string };
const osoby = (s: StanGry) => ((s as StanGry & { zycieKlubu?: { osoby?: O[] } }).zycieKlubu?.osoby ?? []);
function sprawdz(nazwa: string, s: StanGry, staryZapis: boolean) {
  const pam = new Map<string, string>(), poDna = new Map<number, string>(); const zmiany: string[] = []; let dup = 0, przyk: string[] = [];
  const notuj = (t: string) => { for (const o of osoby(s)) { const n = `${o.imie} ${o.nazwisko}`, d = o.dna >>> 0, b = pam.get(o.id) ?? poDna.get(d);
    if (b !== undefined && b !== n) zmiany.push(`${t}: ${o.id} ${b} → ${n}`); pam.set(o.id, n); poDna.set(d, n); } };
  notuj("start");
  const przed = osoby(s).length;
  console.log = () => {};
  let d10 = 0;
  try {
    // stary zapis: imiennicy z dawnych kategorii ustępują w pierwszych dniach (polityka 2.1.19, sekcja 86) — punkt odniesienia po 10 dniach
    for (let i = 0; i < 10; i++) { dalejDzien(s); notuj(`dzień ${i}`); } d10 = duplikatyOsob(s).duplikaty;
    for (let p = 1; p <= 3; p++) {
      for (let i = 0; i < 420 && !s.koniecSezonu; i++) { dalejDzien(s); notuj(`sezon ${s.sezon}, dzień ${i}`); }
      if (s.koniecSezonu) nowySezon(s); for (let i = 0; i < 3; i++) dalejDzien(s); notuj(`przełom ${p}`);
      const d = duplikatyOsob(s); if (d.duplikaty > dup) { dup = d.duplikaty; przyk = d.przyklady; }
    }
  } finally { console.log = log; }
  for (const z of zmiany.slice(0, 5)) console.log("   " + z);
  ok(zmiany.length === 0 && przed > 0, `${nazwa}: 3 przełomy (do ${s.sezon}) — osoby życia klubu (${przed} → ${osoby(s).length}) bez zmiany imienia przy tym samym id / DNA (${zmiany.length})`);
  ok(staryZapis ? dup <= d10 : dup === 0 && d10 === 0, `${nazwa}: po każdym przełomie imiennicy wśród generowanych: ${dup}${staryZapis ? ` — bez nowych (pozostałość starego zapisu po 10 dniach: ${d10})` : ""}${przyk.length ? ` (${przyk.join(", ")})` : ""}`);
}
ustawZiarno(2119);
for (const t of ["menedzer", "zawodnik"]) {
  const tekst = gunzipSync(readFileSync(sciezkaGry(GRA, `scripts/parytet-trybow/dane/zapis2119_${t}.json.gz`))).toString("utf8");
  console.log = () => {}; let s: StanGry; try { const r = przygotujZTekstu(tekst) as unknown as { s?: StanGry }; s = (r.s ?? r) as StanGry; } finally { console.log = log; }
  sprawdz(`zapis 2.1.19 (${t})`, s, true);
}
console.log = () => {}; ustawZiarno(4242); const m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry; console.log = log;
if (!m.kluby[m.mojKlub]) m.mojKlub = m.ligi[2].kluby[0];
console.log = () => {}; try { for (let i = 0; i < 3; i++) dalejDzien(m); } finally { console.log = log; }
sprawdz("nowa gra (menedżer)", m, false);
console.log(bl ? `BŁĘDY: ${bl}` : "OK — życie klubu: te same osoby przez 3 przełomy"); if (bl) process.exitCode = 1;
