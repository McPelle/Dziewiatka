// RYNEK TRANSFEROWY GRACZA — rozbudowa modułu transferów (transfery.ts, sezon.ts, generatorRynku, rynekGracza) o akcje
// wprost z profilu zawodnika i przepisy FIFA / UEFA / PZPN:
//   przepisy.ts  — okna PZPN (daty), limity wypożyczeń FIFA (6/6, 3 z klubem; amatorzy PZPN 8/4), rekompensata FIFA,
//                  wkład solidarnościowy, limity boiskowe (spoza UE, młodzieżowiec), ryzyko badań medycznych, zasady (UI)
//   operacje.ts  — sprzedaż do wybranego klubu (klauzule: % od następnego transferu, raty, pierwokup, odkup), wypożyczenia
//                  z warunkami (udział w pensji, opłata, opcja / obowiązek wykupu — także warunkowy, klauzula gry)
//                  w obie strony, wymiana z dopłatą, rozwiązanie umowy za porozumieniem, lista transferowa, budżety AI
//   sezonowe.ts  — odpowiedzi klubów, pierwokup, okno w mediach (otwarcie, ostatni dzień, podsumowanie), rozliczenia po sezonie,
//                  rozliczenie FIFA przy wyjeździe za granicę
//   stan.ts      — s.rynekTr (zapis), los deterministyczny, migracja
// Haki: generatorRynku/index.ts (dzienRynku, koniecSezonuRynku, przyjmijOferteRynku), sezon.ts (limitWypozyczen,
// rynekAI: próg zakupu i prawa gracza, wypozyczenieAI: limity), transfery.ts (ryzyko medyczne), ui/zapis.ts (migracja).
export * from "./przepisy";
export * from "./operacje";
export { dzienRynkuTr, koniecSezonuRynkuTr, rozliczWyjazdFIFA, podsumowanieOkna } from "./sezonowe";
export { stanRynkuTr, migrujRynekTr } from "./stan";
export type * from "./typy";
