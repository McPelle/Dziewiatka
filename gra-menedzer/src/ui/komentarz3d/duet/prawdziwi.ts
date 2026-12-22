// Filtr prawdziwych komentatorów i dziennikarzy (K1, plan „Komentatorzy”, sekcja 4 i 7). Komentatorzy w grze są WYMYŚLENI:
// żaden nie może nosić imienia i nazwiska prawdziwego komentatora, dziennikarza ani eksperta telewizyjnego.
// Lista służy wyłącznie jako bariera generatora (nigdy nie trafia na ekran). Do tego dochodzi wspólna bariera gry
// (osobyGenerowane/bariera): prawdziwi zawodnicy, trenerzy i kadrowicze z danych gry.
// Nazwiska rzadkie i kojarzone z jedną osobą z mediów blokujemy w całości (bez względu na imię).
import { imiennikRealnej } from "../../../engine/osobyGenerowane/bariera";

const klucz = (imie: string, nazwisko: string) => `${imie} ${nazwisko}`.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

/** Pary imię + nazwisko znanych komentatorów, dziennikarzy i ekspertów piłkarskich (bariera, nie dane gry). */
const PARY: [string, string][] = [
  ["Dariusz", "Szpakowski"], ["Mateusz", "Borek"], ["Andrzej", "Twarowski"], ["Tomasz", "Smokowski"], ["Michał", "Pol"],
  ["Roman", "Kołtoń"], ["Jacek", "Laskowski"], ["Tomasz", "Hajto"], ["Marcin", "Rosłoń"], ["Mateusz", "Święcicki"],
  ["Tomasz", "Zimoch"], ["Włodzimierz", "Szaranowicz"], ["Jan", "Tomaszewski"], ["Jacek", "Gmoch"], ["Kazimierz", "Węgrzyn"],
  ["Radosław", "Gilewicz"], ["Rafał", "Nahorny"], ["Krzysztof", "Marciniak"], ["Maciej", "Iwański"], ["Andrzej", "Juskowiak"],
  ["Grzegorz", "Mielcarski"], ["Marek", "Jóźwiak"], ["Jerzy", "Engel"], ["Przemysław", "Rudzki"], ["Michał", "Kołodziejczyk"],
  ["Krzysztof", "Stanowski"], ["Tomasz", "Ćwiąkała"], ["Bożydar", "Iwanow"], ["Cezary", "Kucharski"], ["Robert", "Podoliński"],
  ["Jacek", "Kurowski"], ["Piotr", "Dumanowski"], ["Marcin", "Feddek"], ["Jerzy", "Dudek"], ["Zbigniew", "Boniek"],
  ["Jerzy", "Brzęczek"], ["Łukasz", "Wiśniowski"],
];
const ZBIOR = new Set(PARY.map(([i, n]) => klucz(i, n)));
/** Nazwiska blokowane w całości (rzadkie, jednoznacznie kojarzone z mediami sportowymi). */
const NAZWISKA_CALE = new Set(["szpakowski", "twarowski", "smokowski", "kołtoń", "rosłoń", "święcicki", "zimoch", "szaranowicz", "gmoch",
  "gilewicz", "nahorny", "mielcarski", "juskowiak", "stanowski", "ćwiąkała", "iwanow", "feddek", "dumanowski", "hajto", "borek"]);

/** Czy imię i nazwisko należą do prawdziwego komentatora lub dziennikarza (albo do prawdziwej osoby z danych gry). */
export function czyPrawdziwaOsobaMediow(imie: string, nazwisko: string): boolean {
  const n = nazwisko.normalize("NFC").toLowerCase().trim();
  const meskie = n.replace(/ska$/, "ski").replace(/cka$/, "cki"); // żeńska forma tego samego nazwiska też odpada
  return ZBIOR.has(klucz(imie, nazwisko)) || NAZWISKA_CALE.has(n) || NAZWISKA_CALE.has(meskie) || imiennikRealnej(imie, nazwisko);
}
/** Do testu: liczba wpisów bariery. */
export const ROZMIAR_FILTRA = PARY.length + NAZWISKA_CALE.size;
export const PRZYKLADY_FILTRA: readonly [string, string][] = PARY;
