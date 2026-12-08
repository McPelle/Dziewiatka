// Bariera „imiennik prawdziwej osoby” dla generatorów osób (zawodnicy, juniorzy, trenerzy, sztab, osoby świata).
// Moduł-liść BEZ importów: mogą go używać także pliki danych (data/trenerzy.ts), które nie mogą importować indeksu
// realnych osób (cykl osobyGenerowane/realne.ts → data/trenerzy.ts). Indeks rejestruje się sam przy wczytaniu realne.ts
// (wczytuje go swiat.ts, więc w grze i w testerach bariera jest zawsze czynna).
let test: ((imie: string, nazwisko: string) => boolean) | null = null;

/** Rejestracja testu „czy to prawdziwa osoba z danych gry” (woła osobyGenerowane/realne.ts). */
export function ustawBariereRealnych(f: (imie: string, nazwisko: string) => boolean): void { test = f; }

/** Czy imię i nazwisko należą do prawdziwej osoby z danych gry (false, gdy indeks nie jest wczytany). */
export const imiennikRealnej = (imie: string | undefined, nazwisko: string | undefined): boolean =>
  !!test && !!imie && !!nazwisko && test(imie, nazwisko);

/**
 * Imię i nazwisko osoby GENEROWANEJ, które nie należą do prawdziwej osoby z danych gry. Najpierw inne imię (nazwisko
 * zostaje — częstość nazwisk regionu się nie zmienia), od połowy prób także nowe nazwisko. `p` = numer próby
 * (generatory deterministyczne biorą z niego osobny strumień losowy).
 */
export function bezImiennika(imie: string, nazwisko: string, noweImie: (p: number) => string, noweNazwisko?: (p: number) => string,
  proby = 24): { imie: string; nazwisko: string } {
  for (let p = 0; p < proby && imiennikRealnej(imie, nazwisko); p++) {
    imie = noweImie(p);
    if (noweNazwisko && p >= proby / 2) nazwisko = noweNazwisko(p);
  }
  return { imie, nazwisko };
}
