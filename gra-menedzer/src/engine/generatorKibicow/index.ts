// Generator kibiców i opraw — publiczne API.
//
//   planOprawGen(s, kd, kg, { derby, zgoda, puchar, gosci, widzowie?, pogoda? })  → oprawy meczu (format zgodny z `Oprawa`
//       + pole `render` dla 3D); podpięte w engine/oprawy.ts → planOpraw (symulacja, puchar, mecz na żywo).
//   generujOprawe(s, klub, { sektor, kibice, rywal, okazja, pogoda? })             → pojedyncza oprawa (niepowtarzalna).
//   okazjeMeczu(s, klub, rywal, {...})                                             → derby/zgoda/jubileusz/awans/pożegnanie legendy…
//   atmosferaMeczu(s, kd, kg, { widzowie, wynik?, min?, pogoda? })                  → głośność, nastrój, opis.
//   wyjazdKibicow(s, gosc, gospodarz, { miejsca?, pogoda? })                        → ilu, czym, eskorta, zakaz, opis.
//   relacjaMeczu(s, kd, kg)                                                         → zgoda / układ / kosa / derby / neutralna.
//   doping(...) / realnaPrzyspiewka(...) / przyspiewkiKlubu(k)                     → przyśpiewki (dane, filtrowane) i szablony.
//   wpisyPrzedmeczowe / kibiceNaMinute / kibicePoMeczu / linijkaKomentatora         → wpisy do relacji i transmisji.
export { planOprawGen, slotyOpraw, type OpcjePlanu, type SlotOprawy } from "./plan";
export { generujOprawe, NAZWA_RODZAJU_GEN, szansaPirotechnikiOprawy, szansaPirotechnikiRodzaju, type OpcjeOprawy } from "./oprawa";
export { okazjeMeczu, meczeDomowe } from "./okazje";
export { atmosferaMeczu, type StanTrybun } from "./atmosfera";
export { wyjazdKibicow } from "./wyjazd";
export { relacjaMeczu, zgodyKlubu, kosyKlubu, relacjeKlubuOpis } from "./relacje";
export { doping, realnaPrzyspiewka, przyspiewkiKlubu, filtrPrzyspiewek } from "./doping";
export { wpisyPrzedmeczowe, kibiceNaMinute, kibicePoMeczu, linijkaKomentatora, pogodaZeStanu } from "./relacja";
export { tozsamosc, MOTYWY_REGIONU } from "./tozsamosc";
export { maskuj, dozwolony } from "./tekst";
export type * from "./typy";
