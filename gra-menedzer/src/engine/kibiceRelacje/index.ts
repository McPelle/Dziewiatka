// Łatka 1.9 — kibice, część 1: relacje kibiców pierwszych drużyn (zgody, układy i sojusze, kosy) i ich wpływ na grę.
// Jeden silnik: moduł nie zna trybu gry; wołany ze wspólnych punktów (engine/sezon.ts — kolejka, engine/bezpieczenstwo.ts —
// służby i kary, engine/rejestrTransferow.ts — transfery, życie klubu — zdarzenia, ui/zapis.ts — migracja).
export * from "./typy";
export { relacjaKlubow, relacjaZNajblizszym, relacjaDanych, sojuszPary, relacjeKlubuWSwiecie, statystykaSieci, paryDanych, nazwaGrupyNaFlage, nazwaNeutralna, napisFlagiDozwolony, napisRealnyDozwolony, toRezerwy, paraKibicow } from "./siec";
export { zapewnijKibiceRelacji, mnoznikRecydywy, zapiszKareKibicow } from "./stan";
export { profilKibicowMeczu, sluzbyMeczu, wiadomosciPrzedMeczem, poMeczuKibicow, gwizdyZaTransfer, TRANSPARENTY_TRANSFER } from "./mecz";
export { reakcjaNaTransfer } from "./transfer";
export { ekipyWsparcia, wsparcieMeczu, opisWsparcia, flagiZgodNaMecz, relacjeNazw, przyjazny, przyjacielObu, relacjaKibicow, type EkipaWsparcia } from "./wsparcie";
