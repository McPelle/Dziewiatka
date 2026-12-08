// Zasada DANYCH „generowani ludzie od III ligi w dół”: do klubów III ligi i niżej nie wczytujemy prawdziwych osób
// (zawodnicy, juniorzy, trenerzy, sztab) — są generowane: DNA, regionalne nazwisko, imię typowe dla rocznika, wiek wg klasy
// (osoby.ts). Prawdziwe dane KLUBÓW (nazwa, herb, stadion, liga) zostają. Prawdziwi ludzie z danych są tylko w Ekstraklasie,
// 1. i 2. Lidze, w reprezentacjach i w klubach zagranicznych. Kto w trakcie gry trafi niżej (spadek, transfer, zatrudnienie),
// pozostaje prawdziwą osobą — jak w rzeczywistości. Wywołania: swiat.ts nowaGra i sezon.ts rozpocznijKariere („start”),
// ui/zapis.ts („migracja” starych zapisów: tylko osoby z dawnych danych niższych lig).
import { przypiszTrenera } from "../../data/trenerzy";
import type { StanGry } from "../types";
import { odrealnijKluby, type RaportOdrealnienia, type TrybOdrealnienia } from "./straz";

export { POZIOM_REALNYCH, klubGenerowany, wiekWgKlasy, nowaTozsamosc } from "./osoby";
export { czyRealnaOsoba, czyOsobaDanychNizszych, realneOsoby, realneWyzsze, kluczOsoby } from "./realne";
export { odrealnijKluby, odrealnijImiennikow } from "./straz";
export type { RaportOdrealnienia, TrybOdrealnienia } from "./straz";

/** Pilnuje zasady danych w klubach III ligi i niżej (patrz nagłówek). */
export function odrealnijNizsze(s: StanGry, tryb: TrybOdrealnienia): RaportOdrealnienia {
  return odrealnijKluby(s, tryb, { trenerDanychNizszych: (k) => przypiszTrenera(s, k) });
}
