// Kariera zawodnika — weteran i koniec kariery (2.0.0). Bez sztywnego limitu wieku: w niższych ligach (IV liga, okręgówka,
// klasy A–C) gra się realnie i po 40., a atrybuty słabną przez ten sam mechanizm co u wszystkich (sezon.ts: spadek wiekowy
// 30+/33+ przez rozwinAtrybuty). Koniec kariery: z wyboru gracza (koniec z braku ofert — łatka 2.0.5). Weteran za słaby na obecną ligę: punkt zaczepienia transferu szczebel niżej (2.0.2) — bez sztucznej zmiany klubu.
import type { StanGry } from "../types";
import { zakresUmiej } from "../swiat";
import { dzisData, dataWpisu, kzStan, mojZawodnik, wpisDziennika } from "./wspolne";
import { przeniesDoKlubu } from "./straznik";

/** Próg „brak ofert”: OVR poniżej dolnej granicy ligi o tyle punktów. */
const PROG_ZEJSCIA = 7, WIEK_WETERANA = 33;

export function czyKoniecKariery(s: StanGry): boolean { return !!s.karieraZawodnika?.koniec; }

/** Gracz kończy karierę (z wyboru). */
export function zakonczKariereZawodnika(s: StanGry): void {
  const kz = kzStan(s); if (kz.koniec) return;
  const z = mojZawodnik(s);
  kz.koniec = { data: dataWpisu(dzisData(s)), sezon: s.sezon, wiek: z.wiek, powod: "wybor", opis: `${z.imie} ${z.nazwisko} kończy karierę w wieku ${z.wiek} lat — decyzja zawodnika.` };
  wpisDziennika(s, "👟", kz.koniec.opis);
}

/** Przełom sezonu (po nowySezon): weteran za słaby na obecną ligę schodzi szczebel niżej; za słaby na najniższą — koniec z braku ofert.
 *  Zwraca opis zmiany albo null. */
export function weteranPoSezonie(s: StanGry): string | null {
  const kz = kzStan(s); if (kz.koniec || kz.druzyna !== "seniorzy") return null;
  const z = mojZawodnik(s); if (z.wiek < WIEK_WETERANA) return null;
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const min = zakresUmiej(k.poziom)[0];
  if (z.umiej >= min - PROG_ZEJSCIA) return null;
  // klub o szczebel niżej (ta sama ścieżka) — pierwsza liga piramidy niżej z klubem, który nie jest rezerwą
  for (let p = k.poziom + 1; p <= s.ligi.length; p++) {
    const l = s.ligi[p - 1]; const cel = l?.kluby.find((id) => id !== k.id && !s.kluby[id]?.rezerwaDla);
    if (!cel) continue;
    if (z.umiej >= zakresUmiej(p)[0] - PROG_ZEJSCIA || p === s.ligi.length) {
      // zejście szczebel niżej to transfer — łatka 2.0.2; teraz punkt zaczepienia, zawodnik zostaje w klubie (gra mniej)
      przeniesDoKlubu(s, cel, "seniorzy", "weteran: gra szczebel niżej");
      const t = `Weteran (${z.wiek} l.): w klubie ${k.nazwa} coraz mniej minut. ${s.kluby[cel].nazwa} (${l.nazwa}) chętnie by Cię wziął — zmiana klubu będzie możliwa z transferami.`;
      wpisDziennika(s, "🧳", t);
      return t;
    }
  }
  // najniższa klasa: gra dalej (koniec kariery z braku ofert — łatka 2.0.5; teraz tylko z wyboru gracza)
  return null;
}
