// Zasada „prawdziwi ludzie tylko w Ekstraklasie, 1. i 2. Lidze, reprezentacjach i klubach zagranicznych”.
// Kluby III ligi i niżej mają wyłącznie osoby generowane (zawodnicy, juniorzy akademii, trener, sztab) — z DNA,
// regionalnym nazwiskiem i imieniem typowym dla rocznika (osoby.ts). Prawdziwe dane KLUBÓW (nazwa, herb, stadion, liga) zostają.
//
// Kiedy działa:
//  • nowa gra (swiat.ts: nowaGra → straz.ts, tryb „start”): rostery i trenerzy realni są wczytywani tylko dla poziomów 1–3;
//    strażnik wyłapuje przypadkowe zbieżności wygenerowanych imion i nazwisk z prawdziwymi osobami z danych gry;
//  • nowy sezon (sezon.ts: nowySezon, tryb „sezon”): spadkowicz z 2. Ligi do III ligi, prawdziwy zawodnik kupiony przez
//    klub z III ligi i niżej, zwolniony prawdziwy trener zatrudniony niżej — dostają tożsamość generowaną;
//  • wczytanie zapisu (ui/zapis.ts, tryb „migracja”): stare kariery z prawdziwymi osobami niżej niż 2. Liga.
// Zasada wymiany: prawdziwa osoba z III ligi i niżej zostaje zastąpiona osobą generowaną — nowe imię i nazwisko, DNA (twarz),
// biografia sprzed startu gry; bez prawdziwej daty urodzenia, występów w kadrach i wyceny. Miejsce w kadrze, numer i siła
// zostają (siła lig się nie zmienia). Osoby, z którymi gracz ma historię (jego kadra, byli jego zawodnicy, wychowankowie,
// obserwowani, negocjacje, raporty skautów), zachowują dodatkowo cały przebieg kariery z gry — zmienia się tylko tożsamość.
import { chronieniZawodnicy, generujKariere } from "../swiat";
import { przypiszTrenera } from "../../data/trenerzy";
import type { Klub, StanGry, WpisKariery, Zawodnik } from "../types";
import { odrealnijKluby, type RaportOdrealnienia, type TrybOdrealnienia } from "./straz";

export { POZIOM_REALNYCH, klubGenerowany, wiekWgKlasy, nowaTozsamosc } from "./osoby";
export { czyRealnaOsoba, realneOsoby, kluczOsoby } from "./realne";
export type { RaportOdrealnienia, TrybOdrealnienia } from "./straz";

/** Sezon startu kariery gracza (pierwszy wpis kariery trenera; brak — bieżący). */
function sezonStartu(s: StanGry): number {
  const od = (s.trenerKariera ?? []).map((w) => w.od).filter((x) => typeof x === "number");
  return od.length ? Math.min(s.sezon, ...od) : s.sezon;
}

/** Biografia sprzed startu gry — generowana (prawdziwa kariera znika); spelle rozegrane w grze zostają. */
function biografiaGenerowana(s: StanGry, z: Zawodnik, klub: Klub, zGry: boolean): WpisKariery[] {
  if (!zGry) return generujKariere(s, z, klub.nazwa); // osoba bez historii z graczem — cała biografia nowa (kończy się w obecnym klubie)
  const start = sezonStartu(s);
  const stara = z.kariera ?? [];
  const wGrze = stara.filter((w) => w.od >= start);
  const spinajacy = stara.find((w) => w.od < start && (w.do == null || w.do > start)); // klub z chwili startu gry (spell trwał dalej w grze)
  const klubStartu = spinajacy?.klub ?? wGrze[0]?.klub ?? klub.nazwa;
  const wiekStart = Math.max(16, z.wiek - (s.sezon - start));
  const gen = generujKariere({ ...s, sezon: start } as StanGry, { ...z, wiek: wiekStart } as Zawodnik, klubStartu);
  const ost = gen[gen.length - 1];
  const przed = gen.slice(0, -1);
  if (spinajacy) return [...przed, { ...spinajacy, od: ost?.od ?? spinajacy.od }, ...wGrze];
  if (!wGrze.length) return [...przed, ost];
  const [pierwszy, ...reszta] = wGrze; // klub z chwili startu gry: spell od wygenerowanego roku (bez luki w biografii)
  return [...przed, pierwszy.klub === ost?.klub && pierwszy.od === start ? { ...pierwszy, od: ost.od } : pierwszy, ...reszta];
}

/**
 * Kluby III ligi i niżej: wymiana prawdziwych osób na generowane (patrz nagłówek). Zwraca raport (liczby osób).
 */
export function odrealnijNizsze(s: StanGry, tryb: TrybOdrealnienia): RaportOdrealnienia {
  const moj = s.kluby[s.mojKlub];
  let chron: Set<string> | null = null;
  return odrealnijKluby(s, tryb, {
    realnyZawodnik: (z, k) => {
      chron ??= chronieniZawodnicy(s);
      const historia = k.id === s.mojKlub || chron.has(z.id) || (!!moj && (z.wychowanek === moj.nazwa || (z.kariera ?? []).some((w) => w.klub === moj.nazwa)));
      z.kariera = biografiaGenerowana(s, z, k, historia);
      return historia;
    },
    realnyTrener: (k: Klub) => przypiszTrenera(s, k),
  });
}
