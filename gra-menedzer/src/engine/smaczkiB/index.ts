// Smaczki B (2.0.6) — punkty 16–30: obozy, trener personalny, kursy PZPN, kalendarz PL, podatki i ZUS, kadry wojewódzkie,
// kartki i Komisja Dyscyplinarna, testy wydolnościowe, wyjazdy, oferty z perspektywy piłkarza, pogoda/boisko/walkower,
// lokalni sponsorzy, rytuały, szatnia, życie po 35. Jeden silnik dla kariery menedżera i kariery zawodnika.
export { smaczkiBDnia, KROKI_B } from "./dzien";
export { odbierzNoweB, osobaBOdczyt, stanB, odczytB } from "./stan";
export { widokZyciaB, zasadyDoUI, type WidokZyciaB } from "./widok";
export { ustawPlanPrzerwy } from "./kalendarz";
export { zatrudnijTrenera, zwolnijTrenera, ustawSesje } from "./trener";
export { zapiszNaKursCzynny, uprawnieniaKariery } from "./kursy";
export { ustawFormeRozliczenia, pasek, pitRoczny } from "./podatki";
export { wniosekOOdwolanie } from "./dyscyplina";
export { przyjmijLokalnego, odrzucLokalnego, wykonajObowiazek } from "./sponsorzy";
export { dodajRytual, porzucRytual } from "./rytualy";
export { odpowiedzNaKonflikt, grupySzatni } from "./szatnia";
export { wybierzPo35, rekreacjaZPo35 } from "./po35";
export { planWyjazdu } from "./wyjazdy";
export type { WpisB, OsobaB } from "./typy";
