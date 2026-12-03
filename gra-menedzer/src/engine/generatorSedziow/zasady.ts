// Skład obsady sędziowskiej wg rozgrywek — ZASADY ZE ŹRÓDŁAMI (zrodla.ts):
// • Konwencja Sędziowska PZPN (tekst jedn. PZPN IV/2025), § 41 ust. 3–4: TopAmator A — Ekstraklasa i I liga, TopAmator B — II liga,
//   TopAmator C — III liga; asystenci: grupa I — Ekstraklasa i I liga, grupa II — I i II liga, III liga — wszyscy asystenci
//   szczebla centralnego oraz asystenci wyznaczeni przez KS WZPN.
// • Załącznik nr 6 (ryczałty szczebla centralnego): funkcje, za które płaci się ryczałt w danych rozgrywkach — sędzia techniczny
//   w Ekstraklasie, I i II lidze, Pucharze Polski od 1/32 finału i w Superpucharze; BRAK sędziego technicznego w III lidze i rundzie
//   wstępnej PP; VAR/AVAR (lp. 43–46) w Ekstraklasie, I lidze (i barażach), PP od 1/32 finału.
// • Komunikat obsady Ekstraklasy nr 14/2026/2027 (KS PZPN): Sędzia, Asystent 1, Asystent 2, Sędzia techniczny, VAR, AVAR.
// • Od 2026/27 VAR/AVAR pracują w centrum VAR PZPN (Video Operation Room w siedzibie PZPN), nie w wozie pod stadionem.
// • Załącznik nr 5: ryczałty IV ligi i niższych — tylko sędzia główny i sędzia asystent (bez technicznego).
// • Postanowienia PZPN do Przepisów Gry 2026/27, art. 6 pkt 10: „Prowadzenie zawodów seniorów z jednym sędzią asystentem lub bez
//   asystentów jest niedozwolone” — gdy brak związkowych asystentów, kierownicy drużyn przedstawiają KLUBOWYCH sędziów asystentów
//   (pierwszeństwo — osoby z uprawnieniami sędziowskimi); klubowy asystent sygnalizuje tylko wyjście piłki i wrzut.
//   Zatem na boisku zawsze są 3 osoby: sędzia + 2 asystentów (związkowych albo klubowych).
// • Odsetek meczów klas A/B/C bez związkowych asystentów — MODEL GRY (obsadaSedziowska.ts), kolegia tego nie publikują.
import type { Szczebel } from "../obsadaSedziowska";

export interface SkladObsady {
  /** asystenci związkowi (2) czy klubowi (gdy kolegium deleguje tylko sędziego) — rozstrzyga obsada meczu */
  mozliwiKlubowi: boolean;
  techniczny: boolean; var: boolean; avar: boolean;
  /** kto deleguje */
  kto: string;
  /** krótkie uzasadnienie (źródło) */
  zrodlo: string;
}

export type RundaPP = "wstepna" | "1/32" | "1/16" | "1/8" | "1/4" | "1/2" | "final" | "superpuchar";
/** Runda Pucharu Polski z nazwy meczu/rundy („STS Puchar Polski — 1/16 finału”, „I runda”, „Superpuchar Polski”…). */
export function rundaPP(nazwa?: string): RundaPP | undefined {
  if (!nazwa) return undefined;
  const n = nazwa.toLowerCase();
  if (/superpuchar/.test(n)) return "superpuchar";
  if (/wstępn|wstepn|eliminac/.test(n)) return "wstepna";
  if (/1\/32|i runda|\b1\. runda/.test(n)) return "1/32";
  if (/1\/16/.test(n)) return "1/16";
  if (/1\/8/.test(n)) return "1/8";
  if (/ćwierć|cwierc|1\/4|¼/.test(n)) return "1/4";
  if (/półfin|polfin|1\/2|½/.test(n)) return "1/2";
  if (/finał|final/.test(n)) return "final";
  return undefined;
}

const KS = "Kolegium Sędziów PZPN";
/** Skład obsady dla szczebla ligi albo meczu pucharowego. */
export function skladObsady(sz: Szczebel, puchar?: "polski" | "woj", runda?: RundaPP): SkladObsady {
  if (puchar === "polski") {
    if (runda === "wstepna") return { mozliwiKlubowi: false, techniczny: false, var: false, avar: false, kto: KS, zrodlo: "Konwencja Sędziowska PZPN, zał. 6 — PP runda wstępna: sędzia i asystenci (bez technicznego i VAR)" };
    return { mozliwiKlubowi: false, techniczny: true, var: true, avar: true, kto: KS, zrodlo: "Konwencja Sędziowska PZPN, zał. 6 — PP od 1/32 finału i Superpuchar: sędzia, 2 asystentów, techniczny, VAR, AVAR" };
  }
  if (puchar === "woj") return { mozliwiKlubowi: sz === "A" || sz === "B" || sz === "C", techniczny: false, var: false, avar: false, kto: "Kolegium Sędziów ZPN", zrodlo: "regulaminy PP na szczeblu ZPN — obsada kolegium wojewódzkiego; zał. 5 Konwencji: sędzia i asystenci" };
  switch (sz) {
    case "ekstraklasa": return { mozliwiKlubowi: false, techniczny: true, var: true, avar: true, kto: KS, zrodlo: "komunikat obsady Ekstraklasy KS PZPN (Sędzia, Asystent 1–2, Techniczny, VAR, AVAR); zał. 6 lp. 1 i 43" };
    case "1liga": return { mozliwiKlubowi: false, techniczny: true, var: true, avar: true, kto: KS, zrodlo: "Konwencja Sędziowska PZPN, zał. 6 lp. 2 i 44 — I liga: techniczny, VAR i AVAR" };
    case "2liga": return { mozliwiKlubowi: false, techniczny: true, var: false, avar: false, kto: KS, zrodlo: "Konwencja Sędziowska PZPN, zał. 6 lp. 3 — II liga: sędzia, asystenci, techniczny" };
    case "3liga": return { mozliwiKlubowi: false, techniczny: false, var: false, avar: false, kto: KS, zrodlo: "Konwencja Sędziowska PZPN § 41 (TopAmator C) i zał. 6 lp. 4 — III liga: sędzia i 2 asystentów, bez technicznego" };
    case "4liga": case "5liga": case "okregowa": return { mozliwiKlubowi: false, techniczny: false, var: false, avar: false, kto: "Kolegium Sędziów ZPN", zrodlo: "Konwencja Sędziowska PZPN, zał. 5 — sędzia główny i sędziowie asystenci" };
    default: return { mozliwiKlubowi: true, techniczny: false, var: false, avar: false, kto: "Kolegium Sędziów ZPN / podokręgu", zrodlo: "zał. 5 Konwencji; Postanowienia PZPN do Przepisów Gry 2026/27 art. 6 pkt 10 — przy braku asystentów związkowych asystenci klubowi" };
  }
}
