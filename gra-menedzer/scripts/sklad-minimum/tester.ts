// Sesja 6 (2.1.22, przegląd kodu): dopełnienie składu do 11 (skladMinimum.dopelnijSklad) tylko przy ostatniej kontroli przed meczem
// (pzpnCykl.pzpnPrzedKolejka); junior z akademii powołany na ten mecz (s.powolaniKlubowi), bez promocji, umowy i pensji.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { liczySieJakoMlodziezowiec, nowaGra } from "../../src/engine/swiat";
import { przygotujKolejke, rozpocznijKariere } from "../../src/engine/sezon";
import { pzpnPrzedKolejka } from "../../src/engine/pzpnCykl";
import { dopelnijSklad } from "../../src/engine/skladMinimum";
import { SCIEZKI } from "../../src/data/sciezki";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

ustawZiarno(2122);
const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "tarnow-i")!);
const liga = s.ligi[3]; // III liga — klub z akademią juniorów (zasiewana przy starcie kariery)
rozpocznijKariere(s, [...liga.kluby].sort()[Math.floor(liga.kluby.length / 2)]);
s.taktyka.auto = true;
const k = s.kluby[s.mojKlub];
ok(!!k && (k.juniorzy ?? []).length > 0, `klub z akademią: ${k?.nazwa} (juniorów 16+: ${(k?.juniorzy ?? []).filter((j) => s.zawodnicy[j]?.wiek >= 16).length})`);
// tylko 8 zawodników pierwszego zespołu zdolnych do gry
// młodzieżowcy i bramkarz zdolni do gry — wymóg PZPN o młodzieżowcu i powołanie bramkarza (inne mechanizmy) nie wchodzą w test
const chron = (id: string) => liczySieJakoMlodziezowiec(s.zawodnicy[id], k.poziom, s.sciezka) || s.zawodnicy[id].poz === "BR";
const zdolni = k.zawodnicy.filter((id) => s.zawodnicy[id]).sort((a, b) => Number(chron(b)) - Number(chron(a)));
for (const id of zdolni.slice(8)) if (!chron(id)) s.zawodnicy[id].kontuzja = 5;
const dost = k.zawodnicy.filter((id) => s.zawodnicy[id].kontuzja === 0).length;
ok(dost < 11, `w kadrze pierwszego zespołu zdolnych do gry: ${dost} (< 11)`);
const kadra0 = [...k.zawodnicy], juniorzy0 = [...(k.juniorzy ?? [])];
const pensje0 = new Map(juniorzy0.map((id) => [id, s.zawodnicy[id]?.pensja]));
przygotujKolejke(s);
const nowi = k.zawodnicy.filter((id) => !kadra0.includes(id));
const zWymogu = nowi.filter((id) => s.wiadomosci.some((w) => w.tekst.startsWith("🎓") && w.tekst.includes(`dołącza ${s.zawodnicy[id].imie} ${s.zawodnicy[id].nazwisko}`)));
ok(nowi.length === zWymogu.length, `przygotowanie kolejki w tygodniu: bez promocji z dopełnienia składu (nowi w kadrze: ${nowi.length}, wszyscy z wymogu PZPN o młodzieżowcu: ${zWymogu.length})`);
pzpnPrzedKolejka(s);
const dodaniJun = s.taktyka.sklad.filter((id) => juniorzy0.includes(id));
ok(s.taktyka.sklad.length === 11, `ostatnia kontrola przed meczem: skład dopełniony do 11 (jest ${s.taktyka.sklad.length})`);
ok(dodaniJun.length > 0 && dodaniJun.every((id) => (s.powolaniKlubowi ?? []).includes(id)), `juniorzy w składzie jako powołani na mecz (${dodaniJun.length})`);
ok(dodaniJun.every((id) => (k.juniorzy ?? []).includes(id) && !k.zawodnicy.includes(id) && s.zawodnicy[id].pensja === pensje0.get(id)), "junior zostaje w akademii: bez umowy seniorskiej i pensji");
// ponowne wywołanie nie dubluje powołań
const ile = (s.powolaniKlubowi ?? []).length; dopelnijSklad(s);
ok((s.powolaniKlubowi ?? []).length === ile, "ponowna kontrola nie dubluje powołań");

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
console.log("\nOK — dopełnienie składu tylko przed meczem, juniorzy powołani bez promocji");
