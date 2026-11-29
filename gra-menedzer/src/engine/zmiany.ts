// Zasady zmian zawodników wg regulaminów (sezon 2025/26):
// • PZPN — Ekstraklasa, Betclic 1.–3. Liga: 5 zmian (6 w dogrywce), najwyżej w 3 przerwach w grze (4 w dogrywce)
//   + przerwa między połowami; 9 rezerwowych w protokole (Regulamin 1./2./3. Ligi 2025/26, Regulamin PP).
// • Kujawsko-Pomorski ZPN: IV liga 5; klasa okręgowa, A i B — 7 (w przerwie i maks. 3 innych przerwach) — Załącznik nr 5.
// • Lubuski ZPN: IV liga, okręgowa i A — 6; klasa B — zmiany powrotne; protokół maks. 20 (9 rezerwowych).
// • Śląski ZPN: klasy A/B/C w podokręgach (np. Tychy) — zmiany powrotne, dowolna liczba.
// • Pozostałe ZPN (brak dostępnego tekstu regulaminu) — przyjęto typowy układ: IV liga 5, okręgowa/A/B 7, C — powrotne.
import { typLigi } from "./regulyZpn";
import { zpnSciezki } from "./zpn";
import type { StanGry } from "./types";

export interface RegulaZmian { limit: number; okienka: number; powrotne: boolean; rezerwowi: number; opis: string }

export function regulaZmian(s: StanGry, poziom: number, puchar = false, dogrywka = false): RegulaZmian {
  const nazwa = s.ligi[poziom - 1]?.nazwa ?? "";
  const t = typLigi(nazwa);
  const kod = zpnSciezki(s.sciezka).kod;
  if (!t || poziom <= 4 || puchar && poziom <= 4) {
    const lim = 5 + (dogrywka ? 1 : 0);
    return { limit: lim, okienka: 3 + (dogrywka ? 1 : 0), powrotne: false, rezerwowi: 9, opis: `${lim} zmian w maks. ${3 + (dogrywka ? 1 : 0)} przerwach + przerwa (PZPN)` };
  }
  const tab: Record<string, Partial<Record<string, number | "P">>> = {
    KP: { IV: 5, V: 7, OKR: 7, A: 7, B: 7, C: 7 },
    LUB: { IV: 6, V: 6, OKR: 6, A: 6, B: "P", C: "P" },
    SLA: { IV: 5, V: 7, OKR: 7, A: "P", B: "P", C: "P" },
  };
  const dom: Record<string, number | "P"> = { IV: 5, V: 7, OKR: 7, A: 7, B: 7, C: "P" };
  const v = (tab[kod]?.[t] ?? dom[t] ?? 7) as number | "P";
  if (v === "P") return { limit: 12, okienka: 99, powrotne: true, rezerwowi: 9, opis: "zmiany powrotne (regulamin ZPN)" };
  return { limit: v, okienka: 3, powrotne: false, rezerwowi: t === "IV" ? 9 : 9, opis: `${v} zmian (regulamin ${kod === "KP" || kod === "LUB" || kod === "SLA" ? "ZPN" : "ZPN — przyjęto"})` };
}
