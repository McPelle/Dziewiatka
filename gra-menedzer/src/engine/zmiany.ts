// Zasady zmian zawodników wg regulaminów rozgrywek (źródła: dokumenty PZPN i wojewódzkich ZPN, sezon 2025/26 i 2026/27):
// • PZPN — Ekstraklasa, Betclic 1.–3. Liga: 5 zmian w najwyżej 3 przerwach w grze + przerwa między połowami; w barażach
//   z dogrywką 6 zmian i 4 przerwy (R123 2026/27 art. 7); Puchar Polski: 6. zmiana w dogrywce, nadal 3 przerwy (RPP pkt 12.2);
//   9 rezerwowych, w Ekstraklasie do 3 dodatkowych młodzieżowców (RESA 2026/27 art. 26.1).
// • Pomorski ZPN 2026/27 („Wybrane zagadnienia przepisów gry”, uchwała Zarządu): IV liga 5, okręgowa 5, A 5, B 7.
// • Dolnośląski ZPN 2026/27 (Regulamin rozgrywek § 21): 9 zmian, w II połowie maks. 6 (zmiany w przerwie się nie liczą);
//   w IV lidze zmiany w II połowie maks. w 3 przerwach w grze.
// • Kujawsko-Pomorski ZPN 2026/27 (Załącznik nr 5): IV liga 5; okręgowa, A, B — 7 (w przerwie + maks. 3 inne przerwy).
// • Małopolski ZPN 2026/27 (Regulamin z 27.07.2026, § 14 ust. 8 i 10): IV liga, V liga, okręgowa i niższe — 7; w klasie B
//   zmiany powrotne dopuszczalne aneksem podokręgu (domyślnie 7).
// • Zachodniopomorski ZPN 2025/26: IV liga, okręgowa, A — 7; klasa B — wymiany powrotne.
// • Warmińsko-Mazurski ZPN 2026/27 (Regulaminy rozgrywek, lipiec 2026, pkt 13): IV liga 7 (przerwa + maks. 4 inne przerwy);
//   okręgowa, A — 9 (przerwa + maks. 5 innych przerw); B — zmiany powrotne.
// • Podlaski ZPN 2025/26: IV liga 5, okręgowa 6, A 6; 7 rezerwowych w niższych klasach.
// • Lubuski ZPN 2025/26: IV liga, okręgowa, A — 6; klasa B — zmiany powrotne; protokół maks. 20 (9 rezerwowych).
// • Śląski ZPN 2025/26: IV liga 7, w II połowie maks. 4; klasy A/B (np. Podokręg Skoczów) 7, przerwa + maks. 4 przerwy;
//   część podokręgów (np. Tychy) — zmiany powrotne w niższych klasach; klasa C — zmiany powrotne.
// • Opolski ZPN 2026/27 (Regulamin Rozgrywek, uchwała 14/2026, § 22 — odczytany przez agenta województwa, zpn.ts): IV liga i okręgowa 6,
//   klasa A 7, klasa B — zmiany powrotne.
import { typLigi } from "./regulyZpn";
import { szczebelRegionalny, zpnSciezki } from "./zpn";
import type { StanGry } from "./types";

import { ZMIANY_GEN, ZMIANY_PUCHAR_GEN } from "../data/wojewodztwaGen";
export interface RegulaZmian { limit: number; okienka: number; powrotne: boolean; rezerwowi: number; maxIIpol?: number; opis: string; zrodlo: string }

type Wpis = number | "P";
const TAB: Record<string, { IV: Wpis; V?: Wpis; OKR: Wpis; A: Wpis; B: Wpis; C?: Wpis; okienka?: number; maxIIpol?: number; maxIIpolIV?: number; rez?: number; zrodlo: string }> = {
  ...ZMIANY_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  POM: { IV: 5, V: 5, OKR: 5, A: 5, B: 7, zrodlo: "Pomorski ZPN 2026/27" },
  DOL: { IV: 9, OKR: 9, A: 9, B: 9, C: 9, okienka: 99, maxIIpol: 6, zrodlo: "Dolnośląski ZPN 2026/27, § 21" },
  KP: { IV: 5, OKR: 7, A: 7, B: 7, zrodlo: "Kujawsko-Pomorski ZPN 2026/27, zał. 5" },
  MZPN: { IV: 7, V: 7, OKR: 7, A: 7, B: 7, C: "P", zrodlo: "Regulamin IV ligi i niższych klas MZPN 2026/27, § 14 ust. 8 (ust. 10: zmiany powrotne w klasie B tylko na podstawie aneksu podokręgu)" },
  ZZPN: { IV: 7, OKR: 7, A: 7, B: "P", zrodlo: "Zachodniopomorski ZPN 2025/26" },
  WM: { IV: 7, OKR: 9, A: 9, B: "P", okienka: 4, zrodlo: "Warmińsko-Mazurski ZPN 2026/27 (skrócone przepisy gry, pkt 13)" }, // okręgowa i A: przerwa + maks. 5 innych przerw (silnik: jedna wartość okienek — 4 jak w IV lidze)
  POD: { IV: 5, OKR: 6, A: 6, B: 6, rez: 7, zrodlo: "Podlaski ZPN 2025/26" },
  LUB: { IV: 6, OKR: 6, A: 6, B: "P", zrodlo: "Lubuski ZPN 2025/26" },
  SLA: { IV: 7, V: 7, OKR: 7, A: 7, B: 7, C: "P", okienka: 4, maxIIpolIV: 4, zrodlo: "Śląski ZPN 2025/26" },
  OPO: { IV: 6, OKR: 6, A: 7, B: "P", zrodlo: "Regulamin Rozgrywek OZPN 2026/27 (uchwała 14/2026), § 22 ust. 1–3 — tekst przeczytany: https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714" },
};

// Puchar Polski na szczeblu ZPN — zmiany wg regulaminów pucharowych 2026/27 (dogrywka: +1 tam, gdzie regulamin to przewiduje).
const PUCHAR_ZPN: Record<string, { limit: number; dogr: number; okienka?: number; maxIIpol?: number; zrodlo: string }> = {
  ...ZMIANY_PUCHAR_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  POM: { limit: 5, dogr: 1, zrodlo: "Regulamin PP Pomorskiego ZPN 2026/27" },
  KP: { limit: 5, dogr: 1, zrodlo: "Regulamin PP K-PZPN 2026/27" },
  ZZPN: { limit: 7, dogr: 0, zrodlo: "Regulamin PP ZZPN 2026/27" },
  MZPN: { limit: 7, dogr: 0, zrodlo: "Regulamin pucharowy MZPN 2026/27, § 7.3" },
  SLA: { limit: 7, dogr: 0, okienka: 4, maxIIpol: 4, zrodlo: "Regulamin PP Śl. ZPN 2026/27, § 7" },
  DOL: { limit: 9, dogr: 0, okienka: 99, maxIIpol: 6, zrodlo: "Regulamin PP DZPN 2026/27, § 9.4" },
  LUB: { limit: 6, dogr: 0, zrodlo: "Regulamin PP LZPN 2026/27, § 11.3" },
  OPO: { limit: 6, dogr: 1, zrodlo: "Regulamin PP OZPN, § 8 (7. zmiana tylko w dogrywce)" },
  POD: { limit: 6, dogr: 0, zrodlo: "Regulamin PP Podlaskiego ZPN, § 5.4" },
  WM: { limit: 9, dogr: 0, okienka: 5, zrodlo: "Regulamin WPP WMZPN 2026/27, pkt 6.3" },
};

/** Łatka 1.17: dodatkowa zmiana i okienko w dogrywce — wspólna reguła dla meczu na żywo i symulacji.
 *  Puchar Polski (szczebel centralny): 6. zmiana tylko w dogrywce, ale nadal najwyżej 3 przerwy w grze (RPP 2026/27 pkt 12.2);
 *  baraże ligowe (R123 art. 7) i UEFA (UCL art. 56.02): 6. zmiana i 4. przerwa; ZPN: +1 zmiana wg regulaminu, bez dodatkowej przerwy. */
export type RodzajDogrywki = "pp" | "baraz" | "uefa" | "zpn";
export function dogrywkaZmian(rodzaj: RodzajDogrywki, dogrywka = true): { limit: number; okienka: number } {
  if (!dogrywka) return { limit: 0, okienka: 0 };
  return { limit: 1, okienka: rodzaj === "baraz" || rodzaj === "uefa" ? 1 : 0 };
}
/** Łatka 1.17: rezerwowi w protokole na szczeblu centralnym — Ekstraklasa 9 + do 3 młodzieżowców (RESA 2026/27 art. 26.1), 1.–3. Liga 9. */
export function rezerwowiPzpn(poziom: number): number { return poziom <= 1 ? 12 : 9; }
/** Ekstraklasa: miejsca 10–12 na ławce tylko dla zawodników urodzonych 1 stycznia (rok startu sezonu − 21) lub później
 *  (2026/27: rocznik 2005 i młodsi; co sezon rocznik przesuwa się o rok). */
export function rocznikDodatkowejLawki(sezon: number): number { return sezon - 21; }
/** Ławka z podziałem na 9 miejsc dowolnych i miejsca dodatkowe (tylko młodzi wg rocznika) — `kandydaci` w kolejności wyboru. */
export function lawkaZDodatkowymi<T>(kandydaci: T[], ile: number, mlody: (x: T) => boolean, zwykle = 9): T[] {
  if (ile <= zwykle) return kandydaci.slice(0, ile);
  const out = kandydaci.slice(0, zwykle);
  for (const x of kandydaci.slice(zwykle)) { if (out.length >= ile) break; if (mlody(x)) out.push(x); }
  return out;
}

export function regulaZmian(s: StanGry, poziom: number, puchar = false, dogrywka = false): RegulaZmian {
  if (puchar && s.puchar?.faza === "regionalny") {
    const kod0 = zpnSciezki(s.sciezka).kod; const c = PUCHAR_ZPN[kod0];
    if (c) { const lim = c.limit + (dogrywka ? c.dogr : 0); const ok = c.okienka ?? 3;
      return { limit: lim, okienka: ok, powrotne: false, rezerwowi: 9, maxIIpol: c.maxIIpol, opis: `${lim} zmian${c.maxIIpol ? `, w II połowie maks. ${c.maxIIpol}` : ""}${ok < 99 ? `, przerwa + maks. ${ok} przerwy w grze` : ""}${c.dogr ? ` (w dogrywce +${c.dogr})` : ""}`, zrodlo: c.zrodlo }; }
  }
  const nazwa = s.ligi[poziom - 1]?.nazwa ?? "";
  const t = typLigi(nazwa);
  if (!t || poziom <= 4) {
    const d = dogrywkaZmian(puchar ? "pp" : "baraz", dogrywka);
    const lim = 5 + d.limit, ok = 3 + d.okienka;
    return { limit: lim, okienka: ok, powrotne: false, rezerwowi: rezerwowiPzpn(poziom), opis: `${lim} zmian w maks. ${ok} przerwach + przerwa`, zrodlo: puchar ? "PZPN — Regulamin Pucharu Polski 2026/27" : "PZPN — Regulamin 1., 2. i 3. Ligi 2026/27" };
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

/** 2.1.22: liczba zmian i rezerwowych w protokole wg SZCZEBLA (bez zależności od klubu gracza) — przepisy PZPN dla lig
 *  centralnych (rezerwowiPzpn), wojewódzkie ZPN niżej (zpnSciezki). Ta sama reguła co zasady meczu na żywo (meczNaZywo:
 *  zasadyZmian deleguje tutaj) i minimum kadr AI (kadra musi wypełnić protokół: 11 + rezerwowi). */
export function zmianySzczebla(s: StanGry, p: number): { limit: number; okna: number | null; powrotne: boolean; lawka: number; zpn?: string } {
  if (p <= 4) return { limit: 5, okna: 3, powrotne: false, lawka: rezerwowiPzpn(p) };
  const nazwa = s.ligi[p - 1]?.nazwa ?? "";
  const zpn = zpnSciezki(s.sciezka ?? "");
  const limit = zpn.zmiany[szczebelRegionalny(nazwa, p)];
  if (limit >= 99) return { limit: 99, okna: null, powrotne: true, lawka: 7, zpn: zpn.mian };
  return { limit, okna: null, powrotne: false, lawka: Math.min(Math.max(7, limit), 9), zpn: zpn.mian };
}
/** Najmniejsza kadra, która wypełnia protokół meczowy szczebla (11 + rezerwowi z przepisu). */
export const kadraProtokolu = (s: StanGry, poziom: number) => 11 + zmianySzczebla(s, poziom).lawka;
