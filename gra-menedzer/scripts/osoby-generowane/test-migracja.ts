// Test migracji i zmiany sezonu: „stary zapis” z prawdziwymi osobami w III lidze i niżej (spadkowicz z 2. Ligi,
// prawdziwy zawodnik kupiony przez gracza, prawdziwy trener zatrudniony niżej) → po odrealnijNizsze 0 prawdziwych osób,
// a zawodnik gracza zostaje w kadrze (to samo id, statystyki, numer) z nową tożsamością.
// Uruchom: npx tsx scripts/osoby-generowane/test-migracja.ts [ziarno]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { odrealnijNizsze } from "../../src/engine/osobyGenerowane";
import { zapewnijDna } from "../../src/engine/dna";
import { sprawdzStan } from "./sprawdz";

ustawZiarno(Number(process.argv[2] ?? 7));
let bledy = 0;
const blad = (t: string) => { bledy++; console.log("✗", t); };
const sc = SCIEZKI.find((x) => x.id.startsWith("krakow")) ?? SCIEZKI[0];
const s = nowaGra("Test", sc);
const l2 = s.ligi[2], l3 = s.ligi[3], l5 = s.ligi[5];
const moj = s.kluby[l3.kluby[0]];
rozpocznijKariere(s, moj.id);
// 1) spadkowicz: klub 2. Ligi z prawdziwą kadrą i trenerem przeniesiony do III ligi (jak w starym zapisie po sezonie)
const spad = s.kluby[l2.kluby[l2.kluby.length - 1]];
const realiSpad = spad.zawodnicy.filter((id) => s.zawodnicy[id]?.realny).length;
spad.poziom = 4; l2.kluby = l2.kluby.filter((id) => id !== spad.id); l3.kluby.push(spad.id);
// 2) prawdziwy zawodnik kupiony przez gracza (z historią)
const zr = s.kluby[s.ligi[0].kluby[0]].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z.realny && z.dataUr)!;
const stary = { id: zr.id, imie: zr.imie, nazwisko: zr.nazwisko, dna: zr.dna, umiej: zr.umiej, numer: zr.numer };
s.kluby[zr.klubId!].zawodnicy = s.kluby[zr.klubId!].zawodnicy.filter((id) => id !== zr.id);
zr.klubId = moj.id; moj.zawodnicy.push(zr.id); zr.gole = 7; zr.mecze = 12;
zr.kariera.push({ klub: moj.nazwa, od: s.sezon, do: null, mecze: 12, gole: 7 });
// 3) prawdziwy trener (Ekstraklasa) w klubie V ligi
const kE = s.kluby[s.ligi[0].kluby[1]], k5 = s.kluby[l5.kluby[0]];
k5.trenerImie = kE.trenerImie; k5.trenerNazwisko = kE.trenerNazwisko; k5.trenerReal = true;
const przed = sprawdzStan(s, "przed").length;
console.log(`Przed migracją: ${przed} prawdziwych osób w III lidze i niżej (spadkowicz: ${realiSpad} zawodników z prawdziwymi danymi)`);
if (przed < realiSpad + 2) blad("scenariusz nie wstawił prawdziwych osób");
const sumaPrzed = Object.values(s.kluby).filter((k) => k.poziom > 3).reduce((a, k) => a + k.zawodnicy.reduce((b, id) => b + s.zawodnicy[id].umiej, 0), 0);
const rap = odrealnijNizsze(s, "migracja");
zapewnijDna(s);
console.log("Raport:", JSON.stringify(rap));
const po = sprawdzStan(s, "po");
for (const b of po.slice(0, 10)) blad(b);
// zawodnik gracza: zostaje, nowa tożsamość, statystyki i siła bez zmian, bez prawdziwych danych
const z = s.zawodnicy[stary.id];
if (!z || z.klubId !== moj.id) blad("zawodnik gracza zniknął z kadry");
else {
  if (z.imie === stary.imie && z.nazwisko === stary.nazwisko) blad("zawodnik gracza nie dostał nowej tożsamości");
  if (z.umiej !== stary.umiej || z.gole !== 7 || z.mecze !== 12 || z.numer !== stary.numer) blad("zmieniły się statystyki / siła / numer zawodnika gracza");
  if (z.dataUr || z.realny || z.kadry || z.wartoscReal) blad("zostały prawdziwe dane osobowe");
  if (!z.kariera.some((w) => w.klub === moj.nazwa && w.gole === 7)) blad("zniknął spell w klubie gracza (historia z gry)");
  console.log(`Zawodnik gracza: ${stary.imie} ${stary.nazwisko} → ${z.imie} ${z.nazwisko}; kariera: ${z.kariera.map((w) => `${w.klub} ${w.od}–${w.do ?? ""}`).join(", ")}`);
}
const sumaPo = Object.values(s.kluby).filter((k) => k.poziom > 3).reduce((a, k) => a + k.zawodnicy.reduce((b, id) => b + s.zawodnicy[id].umiej, 0), 0);
if (Math.abs(sumaPo - sumaPrzed) > 1e-6) blad(`zmieniła się siła kadr (${sumaPrzed} → ${sumaPo})`);
const dna = Object.values(s.zawodnicy).map((x) => x.dna); if (new Set(dna).size !== dna.length) blad("powtórzone DNA");
// idempotencja: drugi przebieg nic nie zmienia
const rap2 = odrealnijNizsze(s, "sezon");
if (rap2.zawodnicy + rap2.zbiezne + rap2.trenerzy + rap2.sztab) blad(`drugi przebieg zmienił ${JSON.stringify(rap2)}`);
// prawdziwi w Ekstraklasie–2. Lidze nietknięci
const wyzej = Object.values(s.kluby).filter((k) => k.poziom <= 3).flatMap((k) => k.zawodnicy).filter((id) => s.zawodnicy[id]?.realny).length;
console.log(`Prawdziwych zawodników w Ekstraklasie–2. Lidze: ${wyzej}`);
if (!wyzej) blad("zniknęli prawdziwi zawodnicy z poziomów 1–3");
console.log(bledy ? `BŁĄD: ${bledy}` : "OK: migracja i zmiana sezonu — 0 prawdziwych osób w III lidze i niżej");
process.exit(bledy ? 1 : 0);
