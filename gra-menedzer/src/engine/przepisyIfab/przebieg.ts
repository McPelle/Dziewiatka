// 2.1.20 — przepisy przebiegu meczu wspólne dla meczu symulowanego (mecz.ts) i na żywo (meczNaZywo.ts):
// • P11 (Przepis 7.3 i 6): ogłoszenie doliczonego czasu — sędzia techniczny z tablicą tam, gdzie jest w obsadzie
//   (generatorSedziow/zasady: Ekstraklasa, I i II liga, PP od 1/32 finału, UEFA), niżej sędzia główny sygnalizuje sam;
// • P12: przerwa na schłodzenie / płyny w upale — warunek z prognozy dnia meczu (upał ≥ 32°C), długość wg organizatora
//   (generatorUbioru.przerwaNaSchlodzenie: FIFA/UEFA 3 min, PZPN/ZPN do 1 min na wniosek kierowników), czas doliczany;
// • P5 (Przepis 10): seria rzutów karnych — liczba wykonawców wyrównana do drużyny z mniejszą liczbą zawodników.
import type { StanGry } from "../types";
import { przerwaNaSchlodzenie } from "../generatorUbioru";
import { h32 } from "../generatorUbioru/wspolne";

export type Organizator = "UEFA" | "PZPN" | "ZPN";
/** Organizator meczu z nazwy rozgrywek (mecz symulowany) — UEFA dla europejskich pucharów, PZPN do III ligi, niżej ZPN. */
export const organizatorMeczu = (rozgrywki: string | undefined, poziom: number): Organizator =>
  rozgrywki && /Liga Mistrzów|Liga Europy|Liga Konferencji|UEFA/i.test(rozgrywki) ? "UEFA" : poziom <= 4 ? "PZPN" : "ZPN";

/** P12: przerwy na schłodzenie w tym meczu (minuty i długość) albo null — ten sam warunek w obu silnikach. */
export function chlodzenieMeczu(s: StanGry, domId: string, org: Organizator): { minuty: number[]; czasMin: number } | null {
  const pr = s.prognoza; const kd = s.kluby[domId];
  if (!pr || !kd || pr.sezon !== s.sezon || pr.kolejka !== s.kolejka || pr.miasto !== kd.miasto) return null;
  if ((pr.final ?? pr.p).kod !== "upal" || pr.temp < 32) return null;
  const pz = przerwaNaSchlodzenie({ temp: pr.temp, organizator: org });
  return pz.minuty.length && pz.czasMin > 0 ? { minuty: pz.minuty, czasMin: pz.czasMin } : null;
}
/** Wpis do protokołu przerwy na schłodzenie (czas w nawiasie — liczy go doliczony.ts). */
export const tekstChlodzenia = (czasMin: number) => czasMin >= 3 ? `przerwa na schłodzenie w upale (${czasMin} min) — czas doliczony` : `przerwa na płyny w upale na wniosek kierowników (${czasMin} min) — czas doliczony`;
/** Minuty przerwy na schłodzenie z wpisu protokołu (0, gdy to inny wpis). */
export const minutyChlodzenia = (opis: string): number => { const m = /^przerwa na (?:schłodzenie|płyny).*\((\d+) min\)/.exec(opis); return m ? +m[1] : 0; };

/** P11: wpis ogłoszenia doliczonego czasu (komentarz i protokół). */
export function tekstDoliczonego(ile: number, polowa: 1 | 2, techniczny: boolean): { komentarz: string; krotki: string } {
  return techniczny
    ? { komentarz: polowa === 1 ? `⏱ Sędzia techniczny podnosi tablicę: ${ile} min doliczonego czasu.` : `⏱ Tablica sędziego technicznego w górze: ${ile} min doliczonego czasu!`, krotki: `doliczony czas ${polowa === 1 ? "I" : "II"} połowy: ${ile} min (tablica sędziego technicznego)` }
    : { komentarz: polowa === 1 ? `⏱ Sędzia pokazuje na palcach: ${ile} min doliczonego czasu.` : `⏱ Sędzia sygnalizuje ${ile} min doliczonego czasu.`, krotki: `doliczony czas ${polowa === 1 ? "I" : "II"} połowy: ${ile} min (sygnalizuje sędzia główny)` };
}

/** P5 (Przepis 10.3): drużyna z większą liczbą zawodników zmniejsza liczbę wykonawców do liczby rywala; trener wskazuje,
 *  kto nie strzela — model: odpadają najsłabsi wykonawcy z pola, bramkarz zostaje (musi bronić w serii). */
export function wyrownajWykonawcow(wykD: string[], wykG: string[], czyBramkarz: (id: string) => boolean): number {
  const ile = Math.min(wykD.length, wykG.length);
  for (const l of [wykD, wykG]) while (l.length > ile) { let i = l.length - 1; while (i >= 0 && czyBramkarz(l[i])) i--; l.splice(i < 0 ? l.length - 1 : i, 1); }
  return ile;
}
export const tekstWyrownania = (ile: number) => ile < 11 ? `po czerwonych kartkach / urazach obie drużyny wyznaczają po ${ile} wykonawców (Przepis 10)` : "";

/** P15 (IFAB — protokół urazów głowy; lista2Reszta/naZywo w meczu na żywo): zderzenie głowami z oceną przy linii.
 *  Częstość i odsetek powrotów jak na żywo (≈1 na 12 meczów, 68% wraca po ocenie). Mecz symulowany: wpis protokołu i 2,5 min
 *  doliczone; przy podejrzeniu wstrząśnienia (2.1.22) — prawdziwy uraz „wstrząśnienie mózgu” 7–15 dni jak na żywo
 *  (lista2Reszta/naZywo), nadany przez urazy.nadajUraz (fazy powrotu: trening indywidualny → pełny → gra, jak każdy uraz). Zmiany „wstrząśnieniowe” poza limitem tylko w rozgrywkach,
 *  które przyjęły protokół (PROTOKOL_WSTRZASNIEN). */
export function ocenaGlowySym(klucz: string): { min: number; j: 0 | 1; wraca: boolean; dni: number } | null {
  const x = h32(`${klucz}|glowa`) / 4294967296; if (x >= 1 / 12) return null;
  return { min: 3 + (h32(`${klucz}|glowaMin`) % 87), j: (h32(`${klucz}|glowaJ`) & 1) as 0 | 1, wraca: x < 0.68 / 12, dni: 7 + (h32(`${klucz}|glowaDni`) % 9) };
}
export const DOLICZ_GLOWA = 2.5;
export const tekstOcenyGlowy = (wraca: boolean, poziom: number) => {
  const kto = poziom <= 4 ? "lekarz drużyny" : poziom <= 6 ? "fizjoterapeuta" : "kierownik drużyny z apteczką";
  return wraca ? `zderzenie głowami — ocena urazu głowy przy linii (${kto}), zawodnik wraca do gry` : `zderzenie głowami — ocena urazu głowy przy linii (${kto}): podejrzenie wstrząśnienia mózgu, zawodnik nie wraca do gry`;
};

/** P16 (Przepis 1 — pole gry: linie, bramki zabezpieczone, siatki, chorągiewki rożne; decyzja o zdatności boiska należy do
 *  sędziego): kontrola przed meczem — wpis protokołu wg warunków dnia meczu (prognoza). Bez przełożenia meczu (to robi moduł
 *  pogody/terminarza, jak dotąd). Wariant tekstu z hasza pary (oba silniki). */
export function kontrolaBoiska(s: StanGry, domId: string, goscId: string): string {
  const pr = s.prognoza, kd = s.kluby[domId];
  const kod = pr && kd && pr.sezon === s.sezon && pr.kolejka === s.kolejka && pr.miasto === kd.miasto ? (pr.final ?? pr.p).kod : undefined;
  const wymogi = ["linie wyraźnie oznaczone, bramki zabezpieczone przed przewróceniem, siatki i chorągiewki rożne na miejscu", "bramki stabilnie zamocowane, siatki bez dziur, chorągiewki rożne o wysokości co najmniej 1,5 m", "oznaczenie pola karnego i punktu karnego bez zastrzeżeń, bramki zabezpieczone"];
  const w = wymogi[h32(`boisko|${domId}|${goscId}|${s.sezon}|${s.kolejka}`) % wymogi.length];
  const war = kod === "snieg" ? " Linie odśnieżone i dodatkowo zaznaczone — boisko zdatne do gry, pomarańczowa piłka w grze."
    : kod === "deszcz" || kod === "sztorm" ? " Sędzia sprawdził odbicie piłki w polach karnych — woda nie stoi, boisko zdatne do gry."
    : kod === "mroz" ? " Sędzia sprawdził, czy murawa nie jest zmarznięta na kość — boisko zdatne do gry."
    : kod === "mgla" ? " Sędzia sprawdził widoczność bramki z linii środkowej — gra możliwa." : "";
  return `kontrola boiska przed meczem (sędzia z kierownikami drużyn): ${w}.${war}`;
}
