// Zasady zmian zawodników wg regulaminów rozgrywek (źródła: dokumenty PZPN i wojewódzkich ZPN, sezon 2025/26 i 2026/27):
// • PZPN — Ekstraklasa, Betclic 1.–3. Liga: 5 zmian (6 w dogrywce), najwyżej w 3 przerwach w grze (4 w dogrywce)
//   + przerwa między połowami; 9 rezerwowych (Regulamin 1./2./3. Ligi 2025/26).
// • Pomorski ZPN 2026/27 („Wybrane zagadnienia przepisów gry”, uchwała Zarządu): IV liga 5, okręgowa 5, A 5, B 7.
// • Dolnośląski ZPN 2026/27 (Regulamin rozgrywek § 21): 9 zmian, w II połowie maks. 6 (zmiany w przerwie się nie liczą);
//   w IV lidze zmiany w II połowie maks. w 3 przerwach w grze.
// • Kujawsko-Pomorski ZPN 2026/27 (Załącznik nr 5): IV liga 5; okręgowa, A, B — 7 (w przerwie + maks. 3 inne przerwy).
// • Małopolski ZPN 2025/26: IV liga 5, V liga 7, okręgowa i niższe 7; klasa B — pilotażowo zmiany powrotne (aneksy podokręgów).
// • Zachodniopomorski ZPN 2025/26: IV liga, okręgowa, A — 7; klasa B — wymiany powrotne.
// • Warmińsko-Mazurski ZPN 2025/26: IV liga 7 (przerwa + maks. 4 inne przerwy); okręgowa, A — 7; B — zmiany powrotne.
// • Podlaski ZPN 2025/26: IV liga 5, okręgowa 6, A 6; 7 rezerwowych w niższych klasach.
// • Lubuski ZPN 2025/26: IV liga, okręgowa, A — 6; klasa B — zmiany powrotne; protokół maks. 20 (9 rezerwowych).
// • Śląski ZPN 2025/26: IV liga 7, w II połowie maks. 4; klasy A/B (np. Podokręg Skoczów) 7, przerwa + maks. 4 przerwy;
//   część podokręgów (np. Tychy) — zmiany powrotne w niższych klasach; klasa C — zmiany powrotne.
// • Opolski ZPN — regulaminu nie udało się pobrać (strona niedostępna z serwera gry): przyjęto typowy układ IV 5, niżej 7.
import { typLigi } from "./regulyZpn";
import { zpnSciezki } from "./zpn";
import type { StanGry } from "./types";

export interface RegulaZmian { limit: number; okienka: number; powrotne: boolean; rezerwowi: number; maxIIpol?: number; opis: string; zrodlo: string }

type Wpis = number | "P";
const TAB: Record<string, { IV: Wpis; V?: Wpis; OKR: Wpis; A: Wpis; B: Wpis; C?: Wpis; okienka?: number; maxIIpol?: number; maxIIpolIV?: number; rez?: number; zrodlo: string }> = {
  POM: { IV: 5, V: 5, OKR: 5, A: 5, B: 7, zrodlo: "Pomorski ZPN 2026/27" },
  DOL: { IV: 9, OKR: 9, A: 9, B: 9, C: 9, okienka: 99, maxIIpol: 6, zrodlo: "Dolnośląski ZPN 2026/27, § 21" },
  KP: { IV: 5, OKR: 7, A: 7, B: 7, zrodlo: "Kujawsko-Pomorski ZPN 2026/27, zał. 5" },
  MZPN: { IV: 5, V: 7, OKR: 7, A: 7, B: "P", C: "P", zrodlo: "Małopolski ZPN 2025/26" },
  ZZPN: { IV: 7, OKR: 7, A: 7, B: "P", zrodlo: "Zachodniopomorski ZPN 2025/26" },
  WM: { IV: 7, OKR: 7, A: 7, B: "P", okienka: 4, zrodlo: "Warmińsko-Mazurski ZPN 2025/26" },
  POD: { IV: 5, OKR: 6, A: 6, B: 6, rez: 7, zrodlo: "Podlaski ZPN 2025/26" },
  LUB: { IV: 6, OKR: 6, A: 6, B: "P", zrodlo: "Lubuski ZPN 2025/26" },
  SLA: { IV: 7, V: 7, OKR: 7, A: 7, B: 7, C: "P", okienka: 4, maxIIpolIV: 4, zrodlo: "Śląski ZPN 2025/26" },
  OPO: { IV: 5, OKR: 7, A: 7, B: 7, zrodlo: "Opolski ZPN — przyjęto (regulamin niedostępny)" },
};

export function regulaZmian(s: StanGry, poziom: number, puchar = false, dogrywka = false): RegulaZmian {
  const nazwa = s.ligi[poziom - 1]?.nazwa ?? "";
  const t = typLigi(nazwa);
  if (!t || poziom <= 4) {
    const lim = 5 + (dogrywka ? 1 : 0);
    return { limit: lim, okienka: 3 + (dogrywka ? 1 : 0), powrotne: false, rezerwowi: 9, opis: `${lim} zmian w maks. ${3 + (dogrywka ? 1 : 0)} przerwach + przerwa`, zrodlo: "PZPN — Regulamin 1., 2. i 3. Ligi" };
  }
  const kod = zpnSciezki(s.sciezka).kod;
  const r = TAB[kod] ?? TAB.OPO;
  const v: Wpis = (r as Record<string, Wpis | undefined>)[t] ?? (t === "V" ? r.OKR : t === "C" ? "P" : r.B);
  const rez = t === "IV" ? 9 : r.rez ?? 9;
  if (v === "P") return { limit: 12, okienka: 99, powrotne: true, rezerwowi: rez, opis: "zmiany powrotne", zrodlo: r.zrodlo };
  const maxIIpol = t === "IV" && r.maxIIpolIV ? r.maxIIpolIV : r.maxIIpol;
  const okienka = kod === "DOL" && t === "IV" ? 3 : r.okienka ?? 3;
  return { limit: v, okienka, powrotne: false, rezerwowi: rez, maxIIpol, opis: `${v} zmian${maxIIpol ? `, w II połowie maks. ${maxIIpol}` : ""}${okienka < 99 ? `, przerwa + maks. ${okienka} przerwy w grze` : ""}`, zrodlo: r.zrodlo };
}
