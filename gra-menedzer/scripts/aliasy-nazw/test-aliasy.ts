// TEST warstwy aliasów nazw klubów (src/data/aliasyNazwKlubow.ts).
//   npx tsx scripts/aliasy-nazw/test-aliasy.ts
// Sprawdza: (i) alias klucza „Tłuchovia Tłuchowo” → „Tłuchowia Tłuchowo” (też dla drużyn „… II”, „… U-19”),
// (ii) klucz bez aliasu wraca bez zmian, (iii) w nowym świecie klub ma nadal klucz „Tłuchovia…” (nazwa/id stałe),
// a herb, barwy, stadion i adres znajdują się po kluczu jak dotąd, (iv) zapis JSON → wczytanie nie zmienia klucza.
// Kod wyjścia 0 = wszystko zielone.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { ALIASY_NAZW_KLUBOW, nazwaWyswietlana } from "../../src/data/aliasyNazwKlubow";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { barwyKlubu } from "../../src/data/barwy";
import { OBIEKTY_OSM } from "../../src/data/stadionyOsm";
import type { StanGry } from "../../src/engine/types";

const KLUCZ = "Tłuchovia Tłuchowo", ALIAS = "Tłuchowia Tłuchowo";
let ok = 0, zle = 0;
const sprawdz = (w: boolean, opis: string) => { if (w) { ok++; console.log(`✓ ${opis}`); } else { zle++; console.log(`✗ ${opis}`); } };

// (i) alias
sprawdz(nazwaWyswietlana(KLUCZ) === ALIAS, `(i) nazwaWyswietlana("${KLUCZ}") = "${nazwaWyswietlana(KLUCZ)}"`);
sprawdz(nazwaWyswietlana(`${KLUCZ} II`) === `${ALIAS} II` && nazwaWyswietlana(`${KLUCZ} U-19`) === `${ALIAS} U-19`, "(i) alias obejmuje drużyny „II” i „U-19” tego klubu");
sprawdz(nazwaWyswietlana(`${KLUCZ}xyz`) === `${KLUCZ}xyz`, "(i) inny dopisek niż drużyna — bez aliasu");
sprawdz(Object.values(ALIASY_NAZW_KLUBOW).every((a) => a.wyswietlana && a.zrodlo.organ && a.zrodlo.opis), "(i) każdy alias ma źródło (organ + opis)");
sprawdz(/KPZPN/.test(ALIASY_NAZW_KLUBOW[KLUCZ]?.zrodlo.organ ?? ""), "(i) źródło aliasu Tłuchowii: KPZPN");

// (ii) bez aliasu
sprawdz(nazwaWyswietlana("Legia Chełmża") === "Legia Chełmża", "(ii) klucz bez aliasu zwraca siebie");
sprawdz(nazwaWyswietlana(undefined) === undefined && nazwaWyswietlana(null) === undefined && nazwaWyswietlana("") === "", "(ii) undefined/null/pusty bez zmian");

// (iii) nowy świat — ścieżka kujawsko-pomorska (IV liga z Tłuchovią)
const sc = SCIEZKI.find((x) => x.id === "kujawsko-pomorskie-b1")!;
ustawZiarno(2120);
const log = console.log; console.log = () => {};
let s: StanGry; try { s = nowaGra("Trener Aliasów", sc); } finally { console.log = log; }
const klub = Object.values(s.kluby).find((k) => k.nazwa === KLUCZ);
sprawdz(!!klub, `(iii) w świecie jest klub z kluczem „${KLUCZ}”${klub ? ` (id ${klub.id})` : ""}`);
sprawdz(!Object.values(s.kluby).some((k) => k.nazwa.startsWith("Tłuchowia")), "(iii) żaden klub w stanie gry nie ma nazwy aliasu (alias tylko na ekranie)");
if (klub) {
  sprawdz(!!HERB_PO_NAZWIE[klub.nazwa] && HERB_PO_NAZWIE[klub.nazwa] === HERB_PO_NAZWIE[KLUCZ], `(iii) herb po kluczu (HERB_PO_NAZWIE): ${HERB_PO_NAZWIE[klub.nazwa]}`);
  const b = barwyKlubu(klub.nazwa);
  sprawdz(b[0] === "#f5d81e" && b[1] === "#1e4fa0", `(iii) barwy po kluczu: ${b.join(", ")}`);
  sprawdz(!!OBIEKTY_OSM[klub.nazwa], "(iii) obiekt (OSM) po kluczu");
  sprawdz(/Tłuchow/.test(klub.stadion ?? "") || !!(klub as { adres?: string }).adres, `(iii) stadion/adres nałożony jak dotąd: ${klub.stadion ?? "?"}`);
}

// (iv) zapis JSON → wczytanie
const id = klub?.id;
let w: StanGry; console.log = () => {};
try { w = przygotujZTekstu(JSON.stringify(s)); } finally { console.log = log; }
sprawdz(!!id && w.kluby[id]?.nazwa === KLUCZ, "(iv) po zapisie i wczytaniu klub ma ten sam id i klucz nazwy");
sprawdz(!!id && w.kluby[id]?.stadion === klub?.stadion && w.kluby[id]?.herb === klub?.herb && !!HERB_PO_NAZWIE[w.kluby[id]!.nazwa], "(iv) stadion i herb po wczytaniu bez zmian");
sprawdz(!!id && nazwaWyswietlana(w.kluby[id]?.nazwa) === ALIAS, "(iv) po wczytaniu ekran nadal pokazuje alias");

console.log(`\n${ok} ✓ / ${zle} ✗`);
process.exit(zle ? 1 : 0);
