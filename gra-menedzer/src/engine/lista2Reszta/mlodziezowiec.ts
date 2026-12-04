// Lista urealnień 2, punkt 15 — „zawodnik wyszkolony w Polsce” i przepis o młodzieżowcu (moduł-liść, bez importów silnika).
//
// Weryfikacja na sezon 2026/27 (źródła — tylko tu, nie w UI):
//  • PKO BP Ekstraklasa — Regulamin rozgrywek 2026/27 (uchwała PZPN VI/77 z 14.05.2026, art. 9.3–9.4): dowolna liczba
//    cudzoziemców; obowiązek młodzieżowca reguluje odrębna uchwała — program „Młodzieżowiec 2.0” (uchwała V/65 z 19.05.2025)
//    to WYŁĄCZNIE nagrody za minuty (bez obowiązku gry). Wymogu „zawodnika wyszkolonego w Polsce” w kadrze meczowej NIE MA
//    (lista „homegrown” obowiązuje tylko w pucharach UEFA — zgłoszenie listy A).
//  • Betclic 1. Liga, 2. Liga, 3. Liga — Regulamin 2026/27 (uchwała PZPN VI/78 z 14.05.2026, art. 5 ust. 4): przez cały mecz
//    1. Liga — 1, 2. i 3. Liga — 2 młodzieżowców; młodzieżowiec = OBYWATEL POLSKI, w sezonie 2026/27 rocznik 2006 i młodsi
//    (lit. a); gra w pełnym składzie bez nich = występ nieuprawnionego zawodnika (lit. b); gra w osłabieniu bez uzupełniania
//    (lit. c); kontuzja młodzieżowca-bramkarza → wymiana na bramkarza-niemłodzieżowca, limit pomniejszony o jeden (lit. d).
//    „Wyszkolony w Polsce” cudzoziemiec NIE spełnia wymogu w ligach centralnych.
//  • ZPN (IV liga i niżej) — część związków dopuszcza zamiast obywatelstwa „zawodnika szkolonego w klubie zrzeszonym w PZPN”
//    (bez względu na narodowość: zarejestrowany w klubach PZPN 3 pełne sezony lub 36 miesięcy między 15. a 21. rokiem życia):
//      – Podkarpacki ZPN — Regulamin rozgrywek 2026/27, § 17;
//      – Kujawsko-Pomorski ZPN — Regulamin rozgrywek mistrzowskich 2026/27, załącznik nr 5, wiersz 11;
//      – Wielkopolski ZPN — Regulamin rozgrywek seniorów 2026/27 (uchw. VIII/93/2026), § 10.
//    Pozostałe ZPN w danych gry wymagają obywatelstwa polskiego (flaga `mlodziezowiecPolak` w zpn.ts / wojewodztwaGen.ts).

/** ZPN, w których młodzieżowcem może być też cudzoziemiec szkolony w klubach PZPN (kody jak w zpn.ts / wojewodztwaGen.ts). */
export const ZPN_MLODZIEZOWIEC_SZKOLONY: ReadonlySet<string> = new Set(["PKR", "KP", "WLKP"]);

/** Szczeble centralne z obowiązkiem młodzieżowca-obywatela polskiego (1., 2., 3. Liga). */
export const SZCZEBLE_CENTRALNE_MLODZIEZOWCA = [2, 3, 4] as const;

/** Rocznik graniczny młodzieżowca w sezonie (jesień `sezon`): kończy 21 lat w roku zakończenia rozgrywek → sezon − 20. */
export const rocznikMlodziezowca = (sezon: number) => sezon - 20;

/** „Szkolony w klubie zrzeszonym w PZPN”: suma pełnych sezonów w polskich klubach między sezonem, w którym kończył 15 lat,
 *  a sezonem, w którym kończy 21 lat, wynosi co najmniej 3. `wpisy` — kariera (klub, od, do), `polski(klub)` — czy klub
 *  jest zrzeszony w PZPN, `rokUr` — rok urodzenia, `sezonTeraz` — bieżący sezon (jesień). */
export function szkolonyWPzpn(wpisy: { klub: string; od: number; do: number | null }[], polski: (klub: string) => boolean, rokUr: number, sezonTeraz: number): boolean {
  const od = rokUr + 15 - 1, doS = Math.min(sezonTeraz, rokUr + 21 - 1); // sezon jesień X → kończy (X+1−rokUr) lat w roku zakończenia
  const sezony = new Set<number>();
  for (const w of wpisy) {
    if (!polski(w.klub)) continue;
    const a = Math.max(od, w.od), b = Math.min(doS, w.do ?? sezonTeraz);
    for (let x = a; x <= b; x++) if (x < sezonTeraz || w.do == null) sezony.add(x); // bieżący sezon liczy się, gdy wciąż gra w tym klubie
  }
  return sezony.size >= 3;
}
