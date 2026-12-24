// Piramida futsalu 1:1 i awanse/spadki (H5, 2.1.18) + strefy tabeli piłki plażowej. Czyste dane i funkcje (bez losu).
// Źródła (README, nie w UI):
//  • Regulamin Rozgrywek o Mistrzostwo Futsal Ekstraklasy na sezon 2024/25 i kolejne (tekst jednolity 28.08.2024, Futsal Ekstraklasa sp. z o.o.):
//    16 klubów, mecz i rewanż, miejsca 1–8 → play-off (art. 4.2.1), 14–16 spadają do I Ligi (art. 7.1), awansują zwycięzcy
//    obu grup I Ligi i zwycięzca baraży drużyn z 2. miejsc (art. 7.2);
//  • Regulamin Rozgrywek o Mistrzostwo I Ligi Futsalu Mężczyzn i II Ligi Futsalu Mężczyzn na sezon 2025/2026 i następne
//    (uchwała Zarządu PZPN nr II/25 z 11.08.2025): I Liga — 2 grupy (północna, południowa) po maks. 12, II Liga — 4 grupy po maks. 8
//    (podział wg ZPN, art. 1); 1. miejsca awansują, 2. miejsca I Ligi grają baraż, 11–12 I Ligi i 7–8 II Ligi spadają; mistrzowie
//    III lig wojewódzkich grają dwumecze barażowe w parach ZPN (art. 8 ust. 9 — pary na sezony 2025/26, 2026/27, 2027/28);
//  • Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026): Ekstraklasa 1–8 → turniej o MP,
//    1 Liga 1–2 → awans.
// Model gry (brak w regulaminach): liczba spadkowiczów zależna od przynależności spadkowiczów wyżej — gra stosuje liczbę bazową;
// pary ZPN po sezonie 2027/28 — powtórka cyklu trzech sezonów; spadek z Ekstraklasy plażowej 9–10 (regulamin nie podaje liczby).
import type { Dyscyplina } from "./typy";

/** I Liga futsalu — grupy wg ZPN (art. 1 ust. 1). */
export const GRUPY_I_LIGI: { id: string; nazwa: string; woj: string[] }[] = [
  { id: "PN", nazwa: "grupa północna", woj: ["zachodniopomorskie", "pomorskie", "warmińsko-mazurskie", "podlaskie", "mazowieckie", "kujawsko-pomorskie", "wielkopolskie", "łódzkie"] },
  { id: "PD", nazwa: "grupa południowa", woj: ["dolnośląskie", "lubuskie", "lubelskie", "podkarpackie", "świętokrzyskie", "małopolskie", "śląskie", "opolskie"] },
];
/** II Liga futsalu — grupy wg ZPN (art. 1 ust. 3). */
export const GRUPY_II_LIGI: { id: string; nazwa: string; woj: string[] }[] = [
  { id: "G1", nazwa: "grupa I", woj: ["warmińsko-mazurskie", "podlaskie", "mazowieckie", "łódzkie"] },
  { id: "G2", nazwa: "grupa II", woj: ["pomorskie", "zachodniopomorskie", "kujawsko-pomorskie", "wielkopolskie"] },
  { id: "G3", nazwa: "grupa III", woj: ["dolnośląskie", "opolskie", "śląskie", "lubuskie"] },
  { id: "G4", nazwa: "grupa IV", woj: ["świętokrzyskie", "małopolskie", "podkarpackie", "lubelskie"] },
];
/** Dwumecze barażowe mistrzów III lig wojewódzkich o II Ligę (art. 8 ust. 9) — klucz: pierwszy rok sezonu. */
export const PARY_ZPN: Record<number, [string, string][]> = {
  2025: [["zachodniopomorskie", "kujawsko-pomorskie"], ["pomorskie", "wielkopolskie"], ["warmińsko-mazurskie", "łódzkie"], ["mazowieckie", "podlaskie"], ["lubuskie", "śląskie"], ["dolnośląskie", "opolskie"], ["małopolskie", "podkarpackie"], ["świętokrzyskie", "lubelskie"]],
  2026: [["kujawsko-pomorskie", "wielkopolskie"], ["zachodniopomorskie", "pomorskie"], ["warmińsko-mazurskie", "mazowieckie"], ["podlaskie", "łódzkie"], ["dolnośląskie", "śląskie"], ["lubuskie", "opolskie"], ["małopolskie", "lubelskie"], ["podkarpackie", "świętokrzyskie"]],
  2027: [["zachodniopomorskie", "wielkopolskie"], ["pomorskie", "kujawsko-pomorskie"], ["warmińsko-mazurskie", "podlaskie"], ["mazowieckie", "łódzkie"], ["lubelskie", "podkarpackie"], ["świętokrzyskie", "małopolskie"], ["śląskie", "opolskie"], ["dolnośląskie", "lubuskie"]],
};
/** Para barażowa ZPN dla sezonu (po 2027/28 — powtórka cyklu, model gry). */
export function paraZPN(sezon: number, woj: string): string | undefined {
  const k = sezon <= 2027 ? Math.max(2025, sezon) : 2025 + ((sezon - 2025) % 3);
  const p = PARY_ZPN[k].find(([a, b]) => a === woj || b === woj);
  return p ? (p[0] === woj ? p[1] : p[0]) : undefined;
}
export const normWoj = (w?: string) => (w ?? "").toLowerCase().replace(/^województwo\s+/, "").trim();

/** Region ligi (klucz i województwa): Ekstraklasa — cała Polska, I/II Liga — grupa wg ZPN, liga ZPN — województwo. */
export function regionLigi(kod: string, poziom: number, woj?: string): { id: string; nazwa?: string; woj?: string[] } {
  const w = normWoj(woj);
  if (poziom <= 1) return { id: "PL" };
  const gr = kod === "fI" ? GRUPY_I_LIGI : kod === "fII" ? GRUPY_II_LIGI : undefined;
  if (gr) { const g = gr.find((x) => x.woj.includes(w)) ?? gr[0]; return { id: g.id, nazwa: g.nazwa, woj: g.woj }; }
  return { id: woj ?? "PL" };
}

export type Ruch = "awans" | "baraz" | "spadek" | "playoff" | "mp";
/** Szczeble piramidy (kod rozgrywek → szczebel wyżej / niżej) i strefy tabeli. */
export const PIRAMIDA: Record<string, { wyzej?: string; nizej?: string; strefy: (poz: number, n: number) => Ruch | undefined; opis: string }> = {
  fEkstra: { nizej: "fI", strefy: (p, n) => (p <= 8 ? "playoff" : p >= n - 2 ? "spadek" : undefined), opis: "16 drużyn, mecz i rewanż; miejsca 1–8 — play-off o mistrzostwo Polski; 14–16 spadają do I Ligi" },
  fI: { wyzej: "fEkstra", nizej: "fII", strefy: (p) => (p === 1 ? "awans" : p === 2 ? "baraz" : p >= 11 ? "spadek" : undefined), opis: "dwie grupy po 12 (północna, południowa); zwycięzcy grup awansują, drużyny z 2. miejsc grają baraż o Ekstraklasę; 11–12 spadają" },
  fII: { wyzej: "fI", nizej: "fZPN", strefy: (p) => (p === 1 ? "awans" : p >= 7 ? "spadek" : undefined), opis: "cztery grupy po 8 wg ZPN; zwycięzcy grup awansują do I Ligi; 7–8 spadają do III ligi" },
  fZPN: { wyzej: "fII", strefy: (p) => (p === 1 ? "baraz" : undefined), opis: "III liga w województwie (regulamin ZPN); mistrz gra dwumecz barażowy z mistrzem sąsiedniego ZPN o II Ligę" },
  pEkstra: { nizej: "pI", strefy: (p, n) => (p <= 8 ? "mp" : p >= n - 1 ? "spadek" : undefined), opis: "10 drużyn, każdy z każdym; miejsca 1–8 grają turniej finałowy mistrzostw Polski" },
  pI: { wyzej: "pEkstra", strefy: (p) => (p <= 2 ? "awans" : undefined), opis: "miejsca 1–2 awansują do Ekstraklasy" },
};
export const strefa = (kod: string, poz: number, n: number): Ruch | undefined => PIRAMIDA[kod]?.strefy(poz, n);
export const NAZWA_STREFY: Record<Ruch, string> = { awans: "awans", baraz: "baraż", spadek: "spadek", playoff: "play-off", mp: "finał MP" };

/** Piramida do zakładki (bez źródeł). */
export function piramidaDoUI(d: Dyscyplina) {
  const k = d === "futsal" ? ["fEkstra", "fI", "fII", "fZPN"] : ["pEkstra", "pI"];
  const N: Record<string, string> = { fEkstra: "Futsal Ekstraklasa", fI: "I liga futsalu", fII: "II liga futsalu", fZPN: "III liga futsalu (ZPN)", pEkstra: "Ekstraklasa", pI: "1 Liga" };
  return k.map((x, i) => ({ szczebel: i + 1, nazwa: N[x], opis: PIRAMIDA[x].opis }));
}
