// Prognoza pogody dla gracza: im dalej w przód, tym większy błąd (temperatura ±1°C na jutro, ±4°C za tydzień;
// opady jako szansa %, mgła prognozowana dopiero na dzień przed). Prognoza wydana danego dnia jest stała (deterministyczna),
// a każdego kolejnego dnia gracz dostaje nową, dokładniejszą — jak w prawdziwym serwisie pogodowym.
import type { Lokalizacja } from "./klimat";
import { okno, type DzienPogody, type RodzajOpadu } from "./przebieg";
import { klasyfikuj, type KodPogody } from "./warunki";
import { profilBoiska, stanBoiska, type Nawierzchnia } from "./boisko";
import { fi, gauss, u01 } from "./szum";

export interface PrognozaDnia {
  nr: number; wyprzedzenie: number;
  tMax: number; tMin: number; temp: number;
  szansaOpadu: number; // %
  opad: number; // mm (szacunek)
  rodzaj: RodzajOpadu;
  porywy: number;
  kod: KodPogody; nazwa: string;
  pewnosc: number; // %
  /** prognozowany stan boiska i ryzyko przełożenia (gdy podano klub) */ boisko?: string; ryzyko?: number;
}

/** Zaburzony („prognozowany") dzień — błąd rośnie z wyprzedzeniem. */
export function dzienPrognozowany(lok: Lokalizacja, ziarno: number, d: DzienPogody, nrWydania: number): { df: DzienPogody; szansa: number; L: number } {
  const L = Math.max(0, d.nr - nrWydania);
  // błąd rośnie do ok. 10 dni; dalej prognoza to już klimatologia — bez ograniczenia mecz za 5 tygodni dostawał ±19°C (41°C w Białymstoku)
  const Le = Math.min(L, 10);
  const eT = gauss(ziarno, 51, d.nr, nrWydania, lok.id) * (0.6 + 0.5 * Le);
  const sW = 0.12 + 0.2 * Le;
  const w2 = d.w + gauss(ziarno, 52, d.nr, nrWydania, lok.id) * sW;
  const szansa = Math.round(100 * (1 - fi((d.prog - w2) / Math.max(0.15, sW * 0.9 + 0.15))));
  let opad = d.opad, rodzaj = d.rodzaj, swiezySnieg = d.swiezySnieg;
  const tSr = d.tSr + eT;
  if (d.opad >= 1 && w2 <= d.prog) { opad = 0; rodzaj = "brak"; swiezySnieg = 0; }
  else if (d.opad < 1 && w2 > d.prog) {
    opad = Math.round((2 + 5 * (w2 - d.prog)) * 10) / 10;
    rodzaj = tSr <= 0.3 ? (opad >= 8 ? "sniezyca" : "snieg") : tSr <= 2 ? "deszczSnieg" : d.mies >= 4 && d.mies <= 8 && d.tMax + eT >= 23 ? "burza" : "deszcz";
    swiezySnieg = rodzaj === "snieg" || rodzaj === "sniezyca" ? opad * 1.2 : rodzaj === "deszczSnieg" ? opad * 0.5 : 0;
  } else if (d.opad >= 1) opad = Math.max(1, Math.round(d.opad * (1 + gauss(ziarno, 53, d.nr, nrWydania) * 0.15 * Le) * 10) / 10);
  const porywy = Math.max(10, Math.round(d.porywy * (1 + gauss(ziarno, 54, d.nr, nrWydania) * 0.07 * Le)));
  // mgłę prognozuje się słabo: na dłużej niż dzień — tylko „możliwe mgły" (tu: pomijamy), na jutro trafnie w ok. 70%
  const mgla: 0 | 1 | 2 = L <= 1 && d.mgla && u01(ziarno, 55, d.nr, nrWydania) < 0.7 ? d.mgla : 0;
  const df: DzienPogody = { ...d, tSr: r1(tSr), tMax: r1(d.tMax + eT), tMin: r1(d.tMin + eT), opad, rodzaj, swiezySnieg, porywy, mgla, mglaCalyDzien: mgla ? d.mglaCalyDzien : false, w: w2,
    pokrywa: Math.max(0, d.pokrywa - d.swiezySnieg + swiezySnieg) };
  return { df, szansa, L };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Prognoza na dzień `nrCel` wydana w dniu `nrWydania` (o godzinie meczu `godz`). */
export function prognozaNaDzien(lok: Lokalizacja, ziarno: number, nrCel: number, nrWydania: number, godz = 15, klub?: { id: string; poziom: number; murawa?: Nawierzchnia }): PrognozaDnia {
  const d = okno(lok, ziarno, nrCel, nrCel)[0];
  const { df, szansa, L } = dzienPrognozowany(lok, ziarno, d, nrWydania);
  const kl = klasyfikuj(lok, df, godz, ziarno);
  const niepewnie = Math.abs(df.w - d.prog) < 0.3;
  const pewnosc = Math.max(45, Math.min(95, Math.round(94 - 6.5 * L - (niepewnie ? 10 : 0))));
  const out: PrognozaDnia = { nr: nrCel, wyprzedzenie: L, tMax: Math.round(df.tMax), tMin: Math.round(df.tMin), temp: kl.temp, szansaOpadu: szansa, opad: df.opad, rodzaj: df.rodzaj, porywy: df.porywy, kod: kl.kod, nazwa: kl.nazwa, pewnosc };
  if (klub) {
    const b = stanBoiska(profilBoiska(klub.id, klub.poziom, klub.murawa), df, klub.poziom);
    out.boisko = b.nazwa;
    out.ryzyko = Math.round(100 * fi((0.36 - b.grywalnosc) / (0.07 + 0.035 * L)));
  }
  return out;
}

/** Prognoza na kilka dni (domyślnie tydzień) od jutra. */
export function prognozaDni(lok: Lokalizacja, ziarno: number, nrWydania: number, ile = 7): PrognozaDnia[] {
  return Array.from({ length: ile }, (_, i) => prognozaNaDzien(lok, ziarno, nrWydania + 1 + i, nrWydania));
}

/** Słowny opis ryzyka przełożenia. */
export const slowoRyzyka = (r: number) => (r >= 60 ? "wysokie" : r >= 25 ? "średnie" : r >= 8 ? "niewielkie" : "minimalne");
