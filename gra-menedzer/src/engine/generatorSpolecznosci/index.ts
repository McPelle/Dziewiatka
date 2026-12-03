// GENERATOR MEDIÓW SPOŁECZNOŚCIOWYCH — publiczne API (wymyślona platforma „Kibicownik”).
//  • kanalKlubu(s, opcje)        — kanał klubu gracza: wpisy profilu klubu, kibiców, mieszkańców, kibiców rywali, zawodników
//  • wpisyPoMeczu(s, w)          — wpisy o jednym meczu (wynik, noty kibiców, mem, skład, debiut)
//  • poMeczuSpolecznosc(s, w)    — hak po meczu (zywySwiat.poMeczu): lekki wpływ na zaufanie kibiców i morale + s.social
//  • profilKlubu / profileZawodnikow — profile na platformie
//  • zapewnijSpolecznosc(s)      — migracja starych zapisów (stan tworzony też leniwie przy pierwszym użyciu)
export { kanalKlubu, wpisyPoMeczu, poMeczuSpolecznosc, profilKlubu, profileZawodnikow, stanSpolecznosci, zapewnijSpolecznosc, autorZawodnik, type OpcjeKanalu } from "./kanal";
export { PLATFORMA, autorKibic } from "./autorzy";
export { maskuj, bezpieczny } from "./styl";
export type * from "./typy";
