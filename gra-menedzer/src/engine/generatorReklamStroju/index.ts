// Generator reklam na strojach — API (README.md w katalogu).
//  • reklamyStroju(s, mecz, klubId) — sponsorzy na koszulce w TYM meczu (wg regulaminu rozgrywek) + ekspozycja WSZYSTKICH umów
//    (stadion, program), utraceni (klauzula UEFA/PP), zablokowani prawem, konflikty branżowe
//  • zasadyReklam(r) — dozwolone miejsca/limity rozgrywek; mnoznikOferty(s, typ) — wpływ miejsca na wartość umowy
export { reklamyStroju, reklamyDlaRozgrywek, rozmiescUmowy, umowyKlubu, type Ekspozycja, type ReklamyStroju, type SponsorzyNaStroju } from "./rozmieszczenie";
export { zasadyReklam, prawoReklamy, MIEJSCA_STROJU, type MiejsceStroju, type MiejsceStadionu, type MiejsceEkspozycji, type ZasadyReklam } from "./zasady";
export { mnoznikOferty, WAGA_EKSPOZYCJI, NAZWA_MIEJSCA } from "./wycena";
