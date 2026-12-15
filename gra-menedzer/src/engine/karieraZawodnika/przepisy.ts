// Przepisy kariery zawodnika (2.0.0): wiek w akademii, status amatora, umowa szkoleniowa, wiek gry w seniorach.
// Każdy przepis ma źródło i znacznik weryfikacji — czego nie potwierdziliśmy w dokumentach PZPN/ZPN, jest oznaczone jako
// NIEZWERYFIKOWANE (reguła gry, do sprawdzenia przed 2.0.2).
import type { TypStartu, TypUmowy } from "./typy";

export interface Przepis { id: string; tresc: string; zrodlo: string; zweryfikowany: boolean }

export const PRZEPISY: Przepis[] = [
  {
    id: "status-amatora",
    tresc: "Amator nie otrzymuje wynagrodzenia ani innych świadczeń poza zwrotem rzeczywistych wydatków (podróże, wyżywienie, noclegi, sprzęt, ubezpieczenie, szkolenie).",
    zrodlo: "Przepisy w sprawie statusu zawodników i zasad zmian przynależności klubowej (wzór PZPN), § 6 — wersja Śląskiego ZPN, uchwała nr 34/24/Z z 23.04.2024 (obow. od 01.07.2024)",
    zweryfikowany: true,
  },
  {
    id: "deklaracja-amatora",
    tresc: "Zawodnik o statusie amatora powinien posiadać deklarację gry amatora; klub co sezon składa w Extranecie oświadczenie o zdeponowaniu deklaracji.",
    zrodlo: "j.w., § 8 ust. 1–2",
    zweryfikowany: true,
  },
  {
    id: "kontrakt-maloletni",
    tresc: "Status profesjonalny ma też zawodnik, który po ukończeniu 15. roku życia podpisał za zgodą przedstawicieli ustawowych kontrakt na okres nie dłuższy niż 3 lata; kontrakt zawodowy co do zasady do 5 lat (w grze: 2.0.2).",
    zrodlo: "j.w., § 7 ust. 2 i § 9 ust. 1; RSTP FIFA art. 18 ust. 2",
    zweryfikowany: true,
  },
  {
    id: "zgoda-rodzicow",
    tresc: "Zgłoszenie zawodnika do klubu przed ukończeniem 18. roku życia wymaga pisemnej zgody rodziców lub opiekunów prawnych.",
    zrodlo: "j.w., § 10 ust. 1 lit. b",
    zweryfikowany: true,
  },
  {
    id: "umowa-szkoleniowa",
    tresc: "Umowa szkoleniowa z akademią — w grze: umowa cywilna akademii z rodzicami (szkolenie, sprzęt, obozy), zawodnik pozostaje amatorem z deklaracją gry amatora. Przepisy PZPN o statusie nie znają odrębnego „kontraktu szkoleniowego”.",
    zrodlo: "NIEZWERYFIKOWANE — praktyka akademii; w przepisach o statusie (§ 5–9) brak takiej kategorii",
    zweryfikowany: false,
  },
  {
    id: "kategorie-wiekowe",
    tresc: "Juniorzy starsi (U-19, A1) i młodsi (U-17, B1) — w grze kwalifikacja wg wieku: U-19 do 19 lat, U-17 do 17 lat (silnik ligi juniorów).",
    zrodlo: "NIEZWERYFIKOWANE — roczniki CLJ/lig wojewódzkich na sezon 2026/27 do potwierdzenia w komunikatach PZPN/ZPN",
    zweryfikowany: false,
  },
  {
    id: "seniorzy-od-16",
    tresc: "Udział w rozgrywkach seniorów od 16. roku życia (reguła silnika: mecz.ts — dostepny).",
    zrodlo: "NIEZWERYFIKOWANE — reguła gry; szczegółowe warunki dopuszczenia juniora do seniorów (badania, zgody) do sprawdzenia w regulaminach rozgrywek ZPN",
    zweryfikowany: false,
  },
  {
    id: "juniorzy-od-klasy-a",
    tresc: "Kluby od klasy A wzwyż prowadzą zespoły juniorskie (w grze: akademie klubów do klasy A włącznie).",
    zrodlo: "NIEZWERYFIKOWANE — reguła silnika (ligaJuniorow.ts); wymogi licencyjne/regulaminowe różnią się między ZPN",
    zweryfikowany: false,
  },
];

/** Wiek gry w seniorach i koniec akademii — stałe wspólnego silnika (mecz.ts: dostepny, juniorzy.ts), nie kopie. */
export { WIEK_GRY_SENIORA as WIEK_SENIORA } from "../mecz";
export { WIEK_MAKS_JUNIORA as WIEK_KONCA_AKADEMII } from "../juniorzy";

/** Dopuszczalny wiek na starcie (na 1 lipca sezonu startowego). */
export const WIEK_STARTU: Record<TypStartu, [number, number]> = {
  akademiaU17: [14, 16],
  akademiaU19: [17, 18],
  amator: [16, 23],
};
export const OPIS_STARTU: Record<TypStartu, string> = {
  akademiaU17: "Akademia klubu — juniorzy młodsi U-17",
  akademiaU19: "Akademia klubu — juniorzy starsi U-19",
  amator: "Amator w klasie A–C (deklaracja gry amatora)",
};

/** Opis umowy do profilu. */
export function opisUmowy(typ: TypUmowy, klub: string, doSezonu: number): string {
  if (typ === "kontraktowy" || typ === "zawodowy") return `${typ === "zawodowy" ? "Kontrakt zawodowy" : "Umowa zawodnika kontraktowego"} z klubem ${klub} — do 30 czerwca ${doSezonu + 1}`;
  return typ === "umowaSzkoleniowa"
    ? `Umowa szkoleniowa z akademią klubu ${klub} (status amatora, deklaracja gry amatora) — do 30 czerwca ${doSezonu + 1}`
    : `Deklaracja gry amatora w klubie ${klub} — sezon ${doSezonu}/${String((doSezonu + 1) % 100).padStart(2, "0")}`;
}
