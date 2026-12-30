// Odszkodowanie dla ZAWODNIKA za przedterminowe rozwiązanie umowy z winy klubu (P73) — jeden mechanizm dla obu trybów
// i obu stron (klub gracza płaci swoim zawodnikom; klub AI płaci zawodnikowi z kariery zawodnika).
//
// Źródła (tylko w kodzie):
// • RSTP FIFA art. 17 ust. 1 pkt ii (od 2018): zawodnik, który rozwiązał umowę z uzasadnionej przyczyny (albo którego
//   klub zwolnił bez uzasadnionej przyczyny — ta sama zasada odszkodowania, art. 17 ust. 1): bez nowej umowy odszkodowanie
//   = pozostała wartość przedterminowo rozwiązanej umowy; z nową umową — pozostała wartość pomniejszona o wartość nowej
//   umowy za pokrywający się okres („odszkodowanie pomniejszone”); gdy rozwiązanie wynikło z zaległości płacowych —
//   dodatkowo 3 miesięczne pensje (w rażących przypadkach do 6); łącznie nigdy więcej niż pozostała wartość umowy.
// • RSTP FIFA art. 14bis — zaległości za co najmniej 2 miesiące = uzasadniona przyczyna (kontrakty/spory.ts, realia5.ts).
// • RSTP art. 1 ust. 3 lit. b — federacje mają chronić stabilność umów z poszanowaniem zasad art. 13–17; w kraju spory
//   rozstrzyga Izba ds. Rozwiązywania Sporów Sportowych PZPN. Szczegółowego krajowego przepisu o wyliczeniu NIE
//   potwierdzono (luka) — stosujemy zasadę art. 17 ust. 1.
// MODEL: termin decyzji (DNI_DECYZJI), rażące okoliczności nie są modelowane (zawsze 3 pensje), okres pokrywania się
// nowej umowy ≈ kolejki do końca nowej umowy, ograniczone do pozostałych kolejek starej; miesiąc = 1/12 sezonu.
// Rozwiązanie za porozumieniem stron (kadryLimity/ai.ts, rynekTransferowy rozwiazZaPorozumieniem) — odprawa uzgodniona,
// bez roszczenia z art. 17.
import type { StanGry, Zawodnik } from "../types";
import { zl } from "../losuj";
import { dodajWiadomosc } from "../skrzynka";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { dzienK, stanKontraktow, wiescK } from "./stan";
import { wplywDoPortfela } from "./portfel";
import type { RoszczenieOdszk } from "./typy";

/** MODEL: dni od rozwiązania do decyzji izby (regulamin: terminy orientacyjne 2–4 tyg. — jak spory.ts). */
export const DNI_DECYZJI = 28;
/** RSTP art. 17 ust. 1 pkt ii: dodatkowe odszkodowanie przy zaległościach — 3 miesięczne pensje. */
export const DODATKOWE_PENSJE = 3;

const kolejekSezonu = (s: StanGry, klubId: string | null | undefined): number => {
  const k = klubId ? s.kluby[klubId] : undefined;
  return Math.max(1, (k ? s.ligi[k.poziom - 1]?.terminarz.length : undefined) ?? 30);
};
/** Kolejki od teraz do końca umowy kończącej się w sezonie `doSezonu` (pensja w grze liczona jest na kolejkę). */
export function kolejekDoKonca(s: StanGry, doSezonu: number, n: number): number {
  return Math.max(0, (doSezonu - s.sezon) * n + Math.max(0, n - s.kolejka));
}
/** Pozostała wartość umowy zawodnika w klubie `klubId` (zł). Amator — 0. */
export function resztaUmowy(s: StanGry, z: Zawodnik, klubId = z.klubId): number {
  if (z.kontraktTyp === "amator" || !klubId) return 0;
  return Math.round(z.pensja * kolejekDoKonca(s, z.kontraktDo ?? s.sezon, kolejekSezonu(s, klubId)));
}

/** Rejestruje roszczenie zawodnika (wołać PRZED wyzerowaniem z.klubId / z.kontraktDo). Zwraca pozostałą wartość umowy. */
export function zglosOdszkodowanie(s: StanGry, z: Zawodnik, klubId: string, zaleglosci: boolean): number {
  if (z.macierzysty) return 0; // wypożyczony: umowa z klubem macierzystym trwa
  const reszta = resztaUmowy(s, z, klubId);
  if (reszta <= 0) return 0;
  const st = stanKontraktow(s);
  (st.odszk ??= []).push({ zid: z.id, klubId, reszta, pensja: z.pensja, n: kolejekSezonu(s, klubId), zaleglosci, dzien: dzienK(s) });
  return reszta;
}

/** Kwota wg art. 17 ust. 1 pkt ii (wynik: [kwota, czy pomniejszona]). */
export function kwotaOdszkodowania(s: StanGry, r: RoszczenieOdszk): [number, boolean] {
  const z = s.zawodnicy[r.zid];
  if (!z?.klubId || z.klubId === r.klubId || z.kontraktTyp === "amator") return [r.reszta, false];
  const nowe = Math.round(z.pensja * Math.min(kolejekDoKonca(s, z.kontraktDo ?? s.sezon, kolejekSezonu(s, z.klubId)), Math.round(r.reszta / Math.max(1, r.pensja))));
  let kw = Math.max(0, r.reszta - nowe);
  if (r.zaleglosci) kw = Math.min(r.reszta, kw + Math.round((DODATKOWE_PENSJE * r.pensja * r.n) / 12));
  return [kw, true];
}

/** Codziennie (dzienKontraktow): decyzje w sprawach o odszkodowanie — wypłata klub → zawodnik, wpis w księdze. */
export function rozliczOdszkodowania(s: StanGry): RoszczenieOdszk[] {
  const st = s.kontrakty; if (!st?.odszk?.length) return [];
  const gotowe = st.odszk.filter((r) => dzienK(s) - r.dzien >= DNI_DECYZJI);
  if (!gotowe.length) return [];
  st.odszk = st.odszk.filter((r) => !gotowe.includes(r));
  for (const r of gotowe) {
    const z = s.zawodnicy[r.zid]; const k = s.kluby[r.klubId];
    if (!z || !k) continue;
    const [kw, pomn] = kwotaOdszkodowania(s, r);
    r.kwota = kw;
    if (kw <= 0) continue;
    k.kasa -= kw;
    ksieguj(s, k.id, -kw, "pensje");
    if (st.portfele[z.id] || z.id === s.karieraZawodnika?.zawodnikId) wplywDoPortfela(s, z.id, kw, "odszkodowanie za rozwiązanie umowy");
    const opis = pomn ? `pozostała wartość umowy ${zl(r.reszta)} pomniejszona o zarobki w nowym klubie${r.zaleglosci ? ", plus 3 pensje za zaległości" : ""}` : "pozostała wartość umowy — zawodnik nie znalazł nowego klubu";
    if (k.id === s.mojKlub) dodajWiadomosc(s, `⚖️ Izba ds. Rozwiązywania Sporów Sportowych PZPN: klub musi zapłacić ${z.imie} ${z.nazwisko} odszkodowanie za przedterminowe rozwiązanie umowy — ${zl(kw)} (${opis}).`, true);
    if (z.id === s.karieraZawodnika?.zawodnikId) wiescK(s, z.id, "⚖️", `Izba zasądziła odszkodowanie od ${k.nazwa}: ${zl(kw)} (${opis}).`);
  }
  return gotowe;
}
