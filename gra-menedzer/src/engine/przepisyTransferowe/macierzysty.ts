// P79 (2.1.20) — wypożyczony zawodnik nie gra przeciwko klubowi macierzystemu: TYLKO jako postanowienie umowy wypożyczenia
// i TYLKO w meczach ligowych. Źródła (opis w README): UEFA (oświadczenie z 11.04.2014) — w rozgrywkach UEFA takie klauzule są
// nieważne, a próba ich egzekwowania podlega karze → w pucharach UEFA zawodnik zawsze może grać. Regulaminy rozgrywek PZPN
// (1.–3. Liga 2026/27, Ekstraklasa 2023/24) i uchwała o statusie zawodników nie zakazują gry przeciwko klubowi
// macierzystemu z mocy przepisu → bez klauzuli w umowie zawodnik gra. Puchar Polski — bez sprawdzonego źródła, neutralnie:
// klauzula nie działa. Szansa na klauzulę (wyłącznie kluby tego samego szczebla) — model gry.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Rng } from "../generatorWydarzen/los";
import { imieINazwisko, zKlubem } from "../odmiana";
import { wiescK } from "../kontrakty/stan";
import { losPT } from "./los";
import { wiadomosc } from "../sezon";

export const PREFIKS_MACIERZ = "klauzula wypożyczenia";
const komunikat = (s: StanGry, z: Zawodnik) => `${PREFIKS_MACIERZ}: nie gra w meczu ${zKlubem(s.kluby[z.macierzysty ?? ""]?.nazwa ?? "klubem macierzystym")} (klub macierzysty)`;

/** Nowe wypożyczenie (właściciel `wl` → `pl`): klauzula „nie gra przeciwko klubowi macierzystemu” (tylko ten sam szczebel). */
export function klauzulaMacierzystego(s: StanGry, z: Zawodnik, wl: Klub, pl: Klub, r?: Rng): void {
  const los = r ?? losPT(s, "macierz", z.id, s.sezon);
  if (wl.poziom === pl.poziom && !wl.rezerwaDla && !pl.rezerwaDla && los.szansa(0.4)) z.bezMacierz = true; else delete z.bezMacierz;
}
/** Czy klauzula wyłącza zawodnika z meczu ligowego z `rywalId`. */
export const zakazGryPrzeciwko = (z: Zawodnik, rywalId: string) => !!z.bezMacierz && !!z.macierzysty && z.macierzysty === rywalId && z.klubId !== rywalId;

/** Przed kolejką ligową (wszystkie ligi): wypożyczeni z klauzulą, których klub gra z ich klubem macierzystym — niedostępni. */
export function klauzuleMacierzystegoKolejki(s: StanGry): void {
  const kariera = s.karieraZawodnika?.zawodnikId;
  for (const l of s.ligi) for (const [a, b] of l.terminarz?.[s.kolejka] ?? []) for (const [kid, ryw] of [[a, b], [b, a]] as const) {
    for (const id of s.kluby[kid]?.zawodnicy ?? []) {
      const z = s.zawodnicy[id]; if (!z || !zakazGryPrzeciwko(z, ryw) || s.niedostepni[id]) continue;
      s.niedostepni[id] = komunikat(s, z);
      if (id === kariera) wiescK(s, id, "🔒", `Klauzula wypożyczenia: w tej kolejce nie zagrasz ${zKlubem(s.kluby[ryw]?.nazwa ?? "klubem macierzystym")} (Twój klub macierzysty).`);
      else if (kid === s.mojKlub && !s.karieraZawodnika) wiadomosc(s, `🔒 ${imieINazwisko(z)} nie zagra ${zKlubem(s.kluby[ryw]?.nazwa ?? "klubem macierzystym")} (klub macierzysty) — klauzula umowy wypożyczenia.`);
    }
  }
}
/** Po meczach ligowych kolejki: klauzula nie obowiązuje w pucharach (UEFA — nieważna; Puchar Polski — neutralnie). */
export function zdejmijKlauzuleMacierzystego(s: StanGry): void {
  for (const id of Object.keys(s.niedostepni ?? {})) if (s.niedostepni[id]?.startsWith(PREFIKS_MACIERZ)) delete s.niedostepni[id];
}
