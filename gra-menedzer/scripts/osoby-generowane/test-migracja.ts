// Test migracji starych zapisów. Zasada dotyczy DANYCH: osoby wczytane kiedyś z danych klubów niższych lig (dawne rostery
// III ligi–klasy B, dawni prawdziwi trenerzy niższych lig) dostają tożsamość generowaną; osoby z danych Ekstraklasy–2. Ligi,
// które w trakcie gry trafiły niżej (spadek, transfer, zatrudnienie), pozostają prawdziwe i nietknięte.
// Uruchom: npx tsx scripts/osoby-generowane/test-migracja.ts [ziarno]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { czyOsobaDanychNizszych, odrealnijNizsze, realneOsoby, realneWyzsze } from "../../src/engine/osobyGenerowane";
import { zapewnijDna } from "../../src/engine/dna";

ustawZiarno(Number(process.argv[2] ?? 7));
let bledy = 0;
const blad = (t: string) => { bledy++; console.log("✗", t); };
const sc = SCIEZKI.find((x) => x.id.startsWith("krakow")) ?? SCIEZKI[0];
const s = nowaGra("Test", sc);
const l2 = s.ligi[2], l3 = s.ligi[3], l5 = s.ligi[5];
const moj = s.kluby[l3.kluby[0]];
rozpocznijKariere(s, moj.id);
// A) spadkowicz z 2. Ligi z prawdziwą kadrą i trenerem — ZOSTAJE prawdziwy
const spad = s.kluby[l2.kluby[l2.kluby.length - 1]];
spad.poziom = 4; l2.kluby = l2.kluby.filter((id) => id !== spad.id); l3.kluby.push(spad.id);
const realiSpad = spad.zawodnicy.filter((id) => s.zawodnicy[id]?.realny).map((id) => `${s.zawodnicy[id].imie} ${s.zawodnicy[id].nazwisko}`);
const trenerSpad = `${spad.trenerImie} ${spad.trenerNazwisko}`;
// B) prawdziwy zawodnik Ekstraklasy kupiony przez gracza — ZOSTAJE prawdziwy
const zr = s.kluby[s.ligi[0].kluby[0]].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z.realny && z.dataUr)!;
const zrNazwa = `${zr.imie} ${zr.nazwisko}`;
s.kluby[zr.klubId!].zawodnicy = s.kluby[zr.klubId!].zawodnicy.filter((id) => id !== zr.id); zr.klubId = moj.id; moj.zawodnicy.push(zr.id);
// C) „stary zapis”: kadra klubu V ligi z dawnego rostera niższej ligi + dawny prawdziwy trener niższej ligi — DO WYMIANY
const wyz = realneWyzsze();
const nizsi = [...realneOsoby()].filter((k) => !wyz.has(k)).slice(0, 12);
console.log(`Indeks: ${realneOsoby().size} osób, w tym z danych E–II ligi: ${wyz.size}, tylko z dawnych rosterów niższych lig: ${realneOsoby().size - wyz.size}`);
const k5 = s.kluby[l5.kluby[0]];
const cel = k5.zawodnicy.slice(0, nizsi.length);
cel.forEach((id, i) => { const [im, ...na] = nizsi[i].split(" "); s.zawodnicy[id].imie = im[0].toUpperCase() + im.slice(1); s.zawodnicy[id].nazwisko = na.map((x) => x[0].toUpperCase() + x.slice(1)).join(" "); });
const statyPrzed = cel.map((id) => [s.zawodnicy[id].umiej, s.zawodnicy[id].numer, s.zawodnicy[id].dna]);
k5.trenerImie = "Jan"; k5.trenerNazwisko = "Testowy-Niższy"; k5.trenerReal = true; // dawny prawdziwy trener niższej ligi (nie z danych E–II)
const rap = odrealnijNizsze(s, "migracja");
zapewnijDna(s);
console.log("Raport migracji:", JSON.stringify(rap));
// C → wymienieni
for (const [i, id] of cel.entries()) {
  const z = s.zawodnicy[id];
  if (czyOsobaDanychNizszych(z.imie, z.nazwisko)) blad(`został zawodnik z danych niższych lig: ${z.imie} ${z.nazwisko}`);
  if (z.umiej !== statyPrzed[i][0] || z.numer !== statyPrzed[i][1]) blad("zmieniła się siła / numer");
}
if (k5.trenerReal || k5.trenerNazwisko === "Testowy-Niższy") blad("dawny trener niższej ligi nie został wymieniony");
// A, B → nietknięci
const poSpad = spad.zawodnicy.filter((id) => s.zawodnicy[id]?.realny).map((id) => `${s.zawodnicy[id].imie} ${s.zawodnicy[id].nazwisko}`);
if (poSpad.join("|") !== realiSpad.join("|")) blad("migracja zmieniła prawdziwych zawodników spadkowicza z 2. Ligi");
if (`${spad.trenerImie} ${spad.trenerNazwisko}` !== trenerSpad) blad("migracja zmieniła trenera spadkowicza");
if (`${zr.imie} ${zr.nazwisko}` !== zrNazwa || !zr.realny || !zr.dataUr) blad("migracja zmieniła prawdziwego zawodnika kupionego przez gracza");
console.log(`Spadkowicz: ${realiSpad.length} prawdziwych zawodników i trener ${trenerSpad} — bez zmian; zawodnik gracza ${zrNazwa} — bez zmian`);
const rap2 = odrealnijNizsze(s, "migracja");
if (rap2.zawodnicy + rap2.trenerzy + rap2.sztab) blad(`drugi przebieg zmienił ${JSON.stringify(rap2)}`);
const dna = Object.values(s.zawodnicy).map((x) => x.dna); if (new Set(dna).size !== dna.length) blad("powtórzone DNA");
console.log(bledy ? `BŁĄD: ${bledy}` : "OK: migracja wymienia tylko osoby z danych niższych lig; prawdziwi z E–II ligi nietknięci");
process.exit(bledy ? 1 : 0);
