// Odczyt statystyk zawodnika (punkty 34 i 35): minuty sezonu i kariery wg rozgrywek, średnia ocen, forma (5 ostatnich),
// wskaźniki jak w serwisach ligowych: minuty na gola, udział w golach na 90 minut, % meczów od pierwszej minuty.
import type { StanGry, Zawodnik } from "../types";
import { DL_LZ, KODY_ROZGRYWEK, LZ, NAZWA_ROZGRYWEK, type KodRozgrywek, type Licznik, type WierszStatHist } from "./typy";

export const pustyLicznik = (): Licznik => new Array(DL_LZ).fill(0);
export function sumuj(...l: (Licznik | undefined)[]): Licznik {
  const w = pustyLicznik();
  for (const x of l) if (x) for (let i = 0; i < DL_LZ; i++) w[i] += x[i] ?? 0;
  return w;
}
/** Segmenty bieżącego sezonu (aktywny + zamknięte w tym sezonie, np. przed transferem). */
export function segmentySezonu(s: StanGry, z: Zawodnik, sezon = s.sezon): WierszStatHist[] {
  const out: WierszStatHist[] = (z.stLH ?? []).filter((w) => w.s === sezon);
  if (z.stL && z.stL.s === sezon) out.push({ s: z.stL.s, k: z.stL.k, r: z.stL.r, ...(z.stL.bd ? { bd: z.stL.bd } : {}) });
  return out;
}
export interface StatyZaw { razem: Licznik; wg: Partial<Record<KodRozgrywek, Licznik>>; bd: number }
function zbierz(wiersze: WierszStatHist[]): StatyZaw {
  const wg: Partial<Record<KodRozgrywek, Licznik>> = {}; let bd = 0;
  for (const w of wiersze) { bd += w.bd ?? 0; for (const k of KODY_ROZGRYWEK) if (w.r[k]) wg[k] = sumuj(wg[k], w.r[k]); }
  return { razem: sumuj(...KODY_ROZGRYWEK.map((k) => wg[k])), wg, bd };
}
/** Sezon (wszystkie kluby tego sezonu). `tylkoKlub` — tylko segment obecnego klubu. */
export function statySezonu(s: StanGry, z: Zawodnik, tylkoKlub = false): StatyZaw {
  return zbierz(segmentySezonu(s, z).filter((w) => !tylkoKlub || w.k === (z.klubId ?? "")));
}
/** Kariera od początku rejestracji (historia + bieżący segment). */
export function statyKariery(z: Zawodnik): StatyZaw {
  return zbierz([...(z.stLH ?? []), ...(z.stL ? [{ s: z.stL.s, k: z.stL.k, r: z.stL.r, bd: z.stL.bd }] : [])]);
}
/** Wiersze kariery do tabeli: sezon × klub, z sumą rozgrywek. */
export function wierszeKariery(z: Zawodnik): { s: number; k: string; razem: Licznik; wg: Partial<Record<KodRozgrywek, Licznik>>; bd: number }[] {
  const all = [...(z.stLH ?? []), ...(z.stL ? [{ s: z.stL.s, k: z.stL.k, r: z.stL.r, bd: z.stL.bd }] : [])];
  return all.map((w) => ({ s: w.s, k: w.k, wg: w.r, razem: sumuj(...KODY_ROZGRYWEK.map((k) => w.r[k])), bd: w.bd ?? 0 })).filter((w) => w.razem[LZ.mecze] > 0 || w.razem[LZ.zolte] > 0 || w.bd > 0).reverse();
}

export const sredniaOcen = (l: Licznik): number | null => (l[LZ.ileOcen] > 0 ? Math.round(l[LZ.sumaOcen] / l[LZ.ileOcen]) / 10 : null);
/** Forma: ostatnie oceny (×10 → 1–10). */
export const formaOcen = (z: Zawodnik): number[] => (z.stL?.f ?? []).map((x) => x / 10);
/** Trend formy: różnica średniej z 2 ostatnich i 3 wcześniejszych (> 0 — idzie w górę). */
export function trendFormy(z: Zawodnik): number {
  const f = formaOcen(z); if (f.length < 3) return 0;
  const a = f.slice(-2), b = f.slice(0, -2);
  return Math.round((a.reduce((x, y) => x + y, 0) / a.length - b.reduce((x, y) => x + y, 0) / b.length) * 10) / 10;
}
export function opisFormy(z: Zawodnik): { tekst: string; kolor: "dobra" | "srednia" | "slaba" | "brak" } {
  const f = formaOcen(z); if (!f.length) return { tekst: "brak ocen", kolor: "brak" };
  const sr = f.reduce((a, b) => a + b, 0) / f.length;
  const t = trendFormy(z);
  const kier = t >= 0.4 ? " ↗" : t <= -0.4 ? " ↘" : "";
  if (sr >= 7.2) return { tekst: `znakomita${kier}`, kolor: "dobra" };
  if (sr >= 6.7) return { tekst: `dobra${kier}`, kolor: "dobra" };
  if (sr >= 6.2) return { tekst: `równa${kier}`, kolor: "srednia" };
  if (sr >= 5.6) return { tekst: `słabsza${kier}`, kolor: "slaba" };
  return { tekst: `w dołku${kier}`, kolor: "slaba" };
}

/** Wskaźniki „per 90” i udziały (jak w serwisach statystycznych). */
/** P49 (2.1.22): jedno źródło wskaźników „na 90 minut” (profil, kariera zawodnika, porównanie, skauting) — od 90 rozegranych minut.
 *  MODEL: próg 90 minut to parametr gry (nie przepis) — poniżej próbka za mała, wskaźnik „—”. */
export const MIN_MINUT_NA_90 = 90;
export const na90 = (x: number, min: number): number | null => (min >= MIN_MINUT_NA_90 ? Math.round((x / min) * 90 * 100) / 100 : null);
/** wszystkie kartki zawodnika (żółte, czerwone wprost, czerwone po drugiej żółtej) — jak dziennik kariery zawodnika */
export const kartkiRazem = (l: Licznik) => l[LZ.zolte] + l[LZ.czerwone] + l[LZ.zoltoCzerwone];
export function wskazniki(l: Licznik, meczeDruzyny?: number) {
  const min = l[LZ.min], m = l[LZ.mecze];
  const per90 = (x: number) => na90(x, min);
  return {
    minNaMecz: m ? Math.round(min / m) : 0,
    minNaGola: l[LZ.gole] ? Math.round(min / l[LZ.gole]) : null,
    goleNa90: per90(l[LZ.gole]),
    kanadyjkaNa90: per90(l[LZ.gole] + l[LZ.asysty]),
    asystyNa90: per90(l[LZ.asysty]), kartkiNa90: per90(kartkiRazem(l)), czysteKontaNa90: per90(l[LZ.czysteKonta]), // P49
    ...modelNa90(l),
    procWyj: m ? Math.round((l[LZ.wyj] / m) * 100) : 0,
    procPelnych: m ? Math.round((l[LZ.pelne] / m) * 100) : 0,
    procMinutDruzyny: meczeDruzyny ? Math.round((min / (meczeDruzyny * 90)) * 100) : null,
    bilans: `${l[LZ.wygrane]}-${l[LZ.remisy]}-${l[LZ.porazki]}`,
    procZwyciestw: m ? Math.round((l[LZ.wygrane] / m) * 100) : 0,
  };
}

/** P49 (sesja 2): liczby z modelu meczu na żywo (engine/statystykiMeczu: xG, strzały, kluczowe podania, podania, przechwyty,
 *  pojedynki) na 90 minut. Mianownik = minuty w meczach tego modelu (LZ.minP), nie wszystkie minuty — mecze bez tych liczb
 *  (stary zapis, inny model) nie zaniżają wskaźnika. Próg ten sam (MIN_MINUT_NA_90, MODEL). xG — wartość modelu gry (MODEL).
 *  Stary licznik (krótsza tablica sprzed 2.1.19) — brak pól = 0 minut modelu → null. */
export function modelNa90(l: Licznik) {
  const minP = l[LZ.minP] ?? 0, p = (i: number) => na90(l[i] ?? 0, minP);
  return {
    minModelu: minP,
    xgNa90: na90((l[LZ.xg100] ?? 0) / 100, minP),
    strzalyNa90: p(LZ.strzaly), celneNa90: p(LZ.celne), kluczoweNa90: p(LZ.kluczowe),
    podaniaNa90: p(LZ.podania), podaniaCelneNa90: p(LZ.podCelne), przechwytyNa90: p(LZ.przechwyty), pojedynkiWNa90: p(LZ.pojedynkiW),
  };
}

/** Mecze ligowe drużyny w sezonie (do „% minut drużyny”). */
export function meczeDruzyny(s: StanGry, klubId: string | null): number {
  if (!klubId) return 0;
  const liga = s.ligi.find((l) => l.kluby.includes(klubId)); if (!liga) return 0;
  let n = 0; for (const k of liga.wyniki) for (const w of k ?? []) if (!w.anulowany && (w.dom === klubId || w.gosc === klubId)) n++;
  return n;
}

/** Minuty sezonu (wszystkie rozgrywki, obecny klub) — dla Młodzieżowca 2.0, obietnic „minuty” i planów rozwoju. */
export const minutySezonu = (s: StanGry, z: Zawodnik, kod?: KodRozgrywek): number => {
  const st = statySezonu(s, z); return (kod ? st.wg[kod]?.[LZ.min] : st.razem[LZ.min]) ?? 0;
};

export const nazwaRozgrywek = (k: KodRozgrywek) => NAZWA_ROZGRYWEK[k];
export { LZ, KODY_ROZGRYWEK };
