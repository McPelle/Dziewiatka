// Najwyższa liczebność grup najniższych klas wg regulaminów wojewódzkich ZPN — tylko tam, gdzie regulamin ją podaje.
// Ogranicza WZROST grupy w kolejnych sezonach (decyzje ZPN o liczebności grup — generatorEpoki/ligi.ts, uzupełnianie
// najniższej ligi i nowe zgłoszenia — sezon.ts). Nigdy nie zmniejsza grupy poniżej jej prawdziwej liczebności z danych.
import { wojLigi } from "./regiony";

const MAKS: Record<string, { B?: number; zrodlo: string }> = {
  lubelskie: {
    B: 12,
    zrodlo: "LZPN 2026/27 — Regulamin rozgrywek seniorskich, zasady awansów i spadków pkt 4–5: klasa B LZPN (10 powiatów) — " +
      "„3 lub 4 grupy liczące maksymalnie do 12 zespołów każda”; Oddziały Biała Podlaska, Chełm, Zamość — liczba grup i drużyn " +
      "„na podstawie zgłoszeń” (Biała Podlaska wg regiowyniki.pl: 2021/22–2024/25 jedna grupa 8, 9, 9, 10 drużyn; 2025/26 6+6; 2026/27 6+12)",
  },
};

/** Maksymalna liczebność grupy (klasa B) wg regulaminu ZPN województwa ligi; `undefined` — regulamin jej nie określa. */
export function maksGrupyZpn(nazwaLigi: string): number | undefined {
  if (!/klasa b\b/i.test(nazwaLigi)) return undefined;
  const w = wojLigi(nazwaLigi);
  return w && w.length === 1 ? MAKS[w[0]]?.B : undefined;
}

/** Docelowa liczebność po ograniczeniu wzrostu: `na` nie przekroczy max(limit ZPN, liczebność wyjściowa). */
export function ograniczWzrostGrupy(nazwaLigi: string, na: number, wyjsciowa: number): number {
  const mx = maksGrupyZpn(nazwaLigi);
  return mx && na > wyjsciowa ? Math.min(na, Math.max(mx, wyjsciowa)) : na;
}
