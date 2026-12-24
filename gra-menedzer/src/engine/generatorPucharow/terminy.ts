// Terminy rozgrywek pucharowych — rdzeń bez stanu (lekki, ładowany statycznie przez engine/puchar.ts).
// STS Puchar Polski: terminarz PZPN 2026/27 (zrodla.ts TERMINARZ_PZPN) — okna wt–czw, finał 2 maja na PGE Narodowym.
// PP na szczeblu ZPN: etap I (podokręgi/strefy) w środy jesienią, etap II w środy wiosną, finał w terminie z regulaminu/finału
// 2025/26 danego ZPN (końcówka maja / czerwiec). Okna FIFA (kalendarz.ts) są omijane we wszystkich pucharach.
import { dateKolejki, kalendarzSzczebla, oknaFifa, rokJesieni } from "../kalendarz";

export type Okno = [Date, Date];
const D = (r: number, m: number, d: number) => new Date(r, m - 1, d);
const dzien = (x: Date) => x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate();
export const kluczDaty = dzien;
export const dniMiedzy = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
const plus = (x: Date, n: number) => { const y = new Date(x); y.setDate(y.getDate() + n); return y; };

/** Rundy STS PP: indeks jak NAZWY_GLOWNY w engine/puchar.ts (0 wstępna … 6 finał). */
export const RUNDY_STS = ["Runda wstępna", "I runda", "1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"] as const;

/** Okna rund STS PP w sezonie (rok jesieni). 2026/27 — terminarz PZPN; kolejne sezony — ten sam tydzień roku i dni tygodnia. */
export function oknaSts(sezon: number): Okno[] {
  const r = rokJesieni(sezon);
  const baza: Okno[] = [[D(2026, 8, 4), D(2026, 8, 6)], [D(2026, 9, 1), D(2026, 9, 3)], [D(2026, 10, 27), D(2026, 10, 29)], [D(2026, 12, 1), D(2026, 12, 3)],
    [D(2027, 3, 2), D(2027, 3, 4)], [D(2027, 4, 6), D(2027, 4, 8)], [D(2027, 5, 2), D(2027, 5, 2)]];
  if (r === 2026) return baza;
  return baza.map(([a, b], i) => {
    if (i === 6) return [D(r + 1, 5, 2), D(r + 1, 5, 2)] as Okno; // finał zawsze 2 maja (regulaminy PP od 2010)
    const a2 = new Date(a); a2.setFullYear(a.getFullYear() + (r - 2026));
    // [rozgrywki] MODEL (terminarz PZPN znany tylko dla 2026/27): ten sam dzień tygodnia (wtorek) NAJBLIŻEJ daty z 2026/27 (±3 dni) —
    // jak kolejki lig (kalendarz.ts startRundy). Wcześniej zawsze naprzód (do +6 dni): 1/8 2027/28 wypadała 7–9.12, tydzień po
    // ostatniej jesiennej kolejce Ekstraklasy, i klub gracza grał ją tydzień przed oknem (1.12).
    let roz = (a.getDay() - a2.getDay() + 7) % 7; if (roz > 3) roz -= 7; a2.setDate(a2.getDate() + roz);
    return [a2, plus(a2, dniMiedzy(a, b))] as Okno;
  });
}
/** Superpuchar Polski rozgrywany PRZED sezonem `sezon` (2026: 16.07.2026; kolejne — szacunkowo czwartek ≥ tydzień przed 1. kolejką Ekstraklasy). */
export function dataSuperpucharu(sezon: number): { data: Date; szacunek: boolean } {
  const r = rokJesieni(sezon);
  if (r === 2026) return { data: D(2026, 7, 16), szacunek: false };
  // MODEL (PZPN nie ogłosił terminu 2027 — stan 12.2026): czwartek co najmniej tydzień przed 1. kolejką Ekstraklasy, jak w 2026
  // (16.07, 1. kolejka 24–27.07). Dawniej „czwartek od 14.07” — w latach, gdy liga rusza wcześnie (2028: 22.07), wypadał 2 dni
  // przed 1. kolejką, a zaległy Superpuchar gracza (superpucharNaZywo.ts, +2 dni) rozstrzygał się już po starcie ligi.
  const d = dateKolejki(r, 34, 0, kalendarzSzczebla("PKO BP Ekstraklasa", 1)); d.setDate(d.getDate() - 7);
  while (d.getDay() !== 4) d.setDate(d.getDate() - 1);
  return { data: new Date(d.getFullYear(), d.getMonth(), d.getDate()), szacunek: true };
}

export function wOknieFifa(x: Date): boolean {
  const r = x.getMonth() >= 6 ? x.getFullYear() : x.getFullYear() - 1;
  return oknaFifa(r).some(([a, b]) => x >= a && x <= b);
}

/** Termin finału PP ZPN (sezon `sezon` → finał wiosną roku r+1). Wg terminu finału 2025/26 danego ZPN (zrodla.ts), przeniesiony na środę. */
const FINAL_ZPN: Record<string, [number, number]> = { DOL: [5, 26], POD: [5, 26], LUB: [5, 26], MAZ: [6, 2], KP: [6, 9], WLKP: [6, 9] };
export function finalZpn(kod: string, sezon: number): Date {
  const r = rokJesieni(sezon) + 1; const [m, d] = FINAL_ZPN[kod] ?? [6, 2];
  const x = D(r, m, d); while (x.getDay() !== 3) x.setDate(x.getDate() + 1);
  return x;
}
/** Wolne środy w przedziale (bez okien FIFA). */
export function srody(od: Date, doD: Date): Date[] {
  const out: Date[] = []; const x = new Date(od); while (x.getDay() !== 3) x.setDate(x.getDate() + 1);
  for (; x <= doD; x.setDate(x.getDate() + 7)) if (!wOknieFifa(x)) out.push(new Date(x));
  return out;
}
/** Rozkłada `n` terminów równo po liście środ (gdy środ za mało — kolejne środy wcześniej/później, zachowując kolejność). */
function rozloz(lista: Date[], n: number): Date[] {
  if (n <= 0) return [];
  if (lista.length >= n) return Array.from({ length: n }, (_, i) => lista[n === 1 ? lista.length - 1 : Math.round((i * (lista.length - 1)) / (n - 1))]);
  return lista.concat(Array.from({ length: n - lista.length }, (_, i) => plus(lista[lista.length - 1], 7 * (i + 1))));
}
/** Daty rund PP ZPN: `ileI` rund etapu I (jesień: od połowy sierpnia do połowy listopada), `ileII` rund etapu II (wiosna, ostatnia = finał). */
export function datyRundZpn(kod: string, sezon: number, ileI: number, ileII: number): Date[] {
  const r = rokJesieni(sezon);
  const jesien = srody(D(r, 8, 12), D(r, 11, 18));
  const fin = finalZpn(kod, sezon);
  const wiosna = srody(D(r + 1, 3, 10), plus(fin, -7));
  const I = rozloz(jesien, ileI);
  // etap II bez finału: od marca do tygodnia przed finałem (gdy etap I nie zmieścił się jesienią — dokańczamy w marcu)
  const II = ileII > 0 ? [...rozloz(wiosna, ileII - 1), fin] : [];
  return [...I, ...II];
}

/** Środa tygodnia danej kolejki (tydzień pon–nd zawierający datę meczu). */
export function srodaTygodnia(dataMeczu: Date): Date {
  const pon = new Date(dataMeczu); pon.setDate(pon.getDate() - ((pon.getDay() + 6) % 7));
  return plus(pon, 2);
}
/** Kolejki ligowe gracza, w których tygodniu wypadają rundy pucharu (najbliższa środa do terminu; rosnąco, bez powtórzeń).
 *  `dataK(i)` — data meczu i-tej kolejki ligi gracza. Gdy liga ma przerwę (zima), runda trafia do najbliższej kolejki. */
export function kolejkiDlaDat(daty: Date[], kolejek: number, dataK: (i: number) => Date): number[] {
  const sr = Array.from({ length: kolejek }, (_, i) => srodaTygodnia(dataK(i)));
  const out: number[] = []; let min = 0;
  daty.forEach((d, j) => {
    const zostalo = daty.length - j - 1; const max = Math.max(min, kolejek - 1 - zostalo);
    let best = min, bd = Infinity;
    for (let i = min; i <= max; i++) { const x = Math.abs(dniMiedzy(sr[i], d)); if (x < bd) { bd = x; best = i; } }
    out.push(best); min = best + 1;
  });
  return out.map((k) => Math.min(kolejek - 1, k));
}
