// Bramkarz w meczu 3D (łatka 1.11.1): ustawienie względem piłki (na dwusiecznej kąta między piłką a słupkami, odległość od
// linii z odległości piłki i charakteru — „libero” przy piłce daleko), wyjścia do dośrodkowań (chwyt / piąstkowanie / zostaje
// na linii), rodzaj interwencji przy strzale (chwyt, parada, parada wysoka — przeniesienie nad poprzeczkę, „gwiazda”, noga,
// spóźniona parada przy golu) i wznowienie (wyrzut ręką, wykop z ręki, podanie nogą). ZGODNOŚĆ Z SYMULACJĄ: bramkarz łapie
// dośrodkowanie tylko wtedy, gdy silnik oddaje mu piłkę; piąstkuje, gdy silnik kończy akcję wybiciem; przy strzale z
// dośrodkowania (silnik: strzał głową) zostaje w bramce. Moduł czysty (bez three) — tester w Node.
import { los01 } from "./los";

const SLUPEK = 3.66, POLE_BR = 5.5, POLE_K = 16.5;

/** Charakter bramkarza (realizm3d/stylGry.charakterBramkarza): wyjście 0..3 (libero), przedpole 0..1. */
export interface CharakterBr { wyjscie: number; przedpole: number }

/**
 * Cel bramkarza w metrach względem ŚRODKA WŁASNEJ BRAMKI: `od` — odległość od linii w głąb boiska, `bok` — w poprzek.
 * Piłka: `pd` — odległość od linii bramkowej (m), `pb` — w poprzek od środka bramki (m).
 */
export function ustawienieBramkarza(pd: number, pb: number, ch: CharakterBr = { wyjscie: 1, przedpole: 0.5 }): { od: number; bok: number } {
  const d = Math.max(0.3, pd);
  // dwusieczna kąta piłka–słupki: suma wersorów od piłki do obu słupków (ku bramce), punkt na niej w odległości `od` od linii
  const ax = -d, az1 = -SLUPEK - pb, az2 = SLUPEK - pb, l1 = Math.hypot(ax, az1), l2 = Math.hypot(ax, az2);
  const bx = ax / l1 + ax / l2, bz = az1 / l1 + az2 / l2;
  const odl = Math.hypot(d, pb);
  let od: number;
  if (odl < 11) od = 0.7 + (11 - odl) * 0.22 * (0.6 + ch.przedpole * 0.8); // blisko: skraca kąt (wychodzi)
  else if (odl < 30) od = 1.1 + (odl - 11) * 0.04;
  else od = 1.9 + Math.min(14, (odl - 30) * 0.05 * (0.6 + ch.wyjscie * 0.55)); // piłka daleko: „libero” wysoko
  od = Math.min(od, Math.max(0.5, d - 1.2)); // nigdy za piłką
  // punkt na dwusiecznej (od strony piłki): przecięcie prostej z piłki o kierunku (bx,bz) z linią „od”
  const t = (d - od) / Math.max(1e-3, -bx);
  let bok = pb + bz * t;
  bok = Math.max(-SLUPEK + 0.4, Math.min(SLUPEK - 0.4, bok)) * (od > 6 ? 0.6 : 1);
  return { od: Math.max(0.3, od), bok };
}

export type DecyzjaDosrodkowania = "chwyt" | "piastka" | "zostaje";
/**
 * Wyjście do dośrodkowania / rożnego. `koniec` — gdzie spada piłka (m od linii, m w poprzek), `h` — wysokość nad murawą w punkcie,
 * `nastepny` — co dalej robi silnik: `bramkarz` (oddaje piłkę bramkarzowi), `wybicie` (piłka wybita bez właściciela / do obrońcy),
 * `strzal` (strzał atakującego — bramkarz MUSI zostać), `atak` (piłkę ma atakujący).
 */
export function wyjscieDoDosrodkowania(koniec: { od: number; bok: number }, h: number, nastepny: "bramkarz" | "wybicie" | "strzal" | "atak", gk: { przedpole: number; chwyt?: number }, klucz: string): DecyzjaDosrodkowania {
  if (nastepny === "strzal" || nastepny === "atak") return "zostaje";
  const wZasiegu = koniec.od < (POLE_BR + 3 + gk.przedpole * 4) && Math.abs(koniec.bok) < 11 && h > 1.4;
  if (nastepny === "bramkarz") return "chwyt"; // silnik dał piłkę bramkarzowi — złapana (także poza zasięgiem: dobiega do niej)
  if (!wZasiegu) return "zostaje";
  // wybicie: piąstkowanie w tłoku / pod presją, czasem obrońca wybija głową (bramkarz zostaje)
  return los01(klucz, "piastka") < 0.45 + gk.przedpole * 0.4 ? "piastka" : "zostaje";
}

export type Interwencja = "chwyt" | "koszyk" | "parada" | "paradaWysoka" | "gwiazda" | "noga" | "spozniona";
/**
 * Interwencja przy strzale. `wynik`: obrona / gol (z silnika). `bok` — przesunięcie piłki względem bramkarza w poprzek (m),
 * `wys` — wysokość piłki na linii, `dystans` — z ilu metrów strzał, `jedenNaJeden` — strzał z bliska po wyjściu sam na sam.
 */
export function interwencja(wynik: "obrona" | "gol", bok: number, wys: number, dystans: number, klucz: string): Interwencja {
  const ab = Math.abs(bok), r = los01(klucz, "int");
  if (wynik === "gol") return ab < 0.6 && wys < 1.5 ? "spozniona" : dystans < 9 && wys < 0.9 ? (r < 0.5 ? "gwiazda" : "noga") : "spozniona";
  if (dystans < 9 && wys < 1.0) return ab < 1.4 ? "gwiazda" : "noga";
  if (ab < 0.7 && wys < 1.7) return wys < 0.6 ? "koszyk" : "chwyt";
  if (wys > 1.9 && ab < 2.6) return "paradaWysoka"; // przeniesienie nad poprzeczkę
  return "parada";
}
/** Czy interwencja kończy się piłką w rękach (silnik: obrona — chwyt albo odbicie; odbicie przy paradzie w bok). */
export const trzymaPilke = (i: Interwencja) => i === "chwyt" || i === "koszyk";

export type Wznowienie = "wyrzut" | "wykop" | "podanieNoga";
/** Wznowienie bramkarza z rąk / od bramki: dystans podania z silnika (m) i ustawienie drużyny (Taktyka.wznowienie). */
export function wznowienieBramkarza(dl: number, wzn: "krotko" | "mieszane" | "dlugo" | "szybko", zRak: boolean, klucz: string): Wznowienie {
  if (dl >= 38) return zRak ? "wykop" : "podanieNoga"; // długie od bramki — wykop z ziemi (klip strzału)
  if (!zRak) return "podanieNoga";
  if (dl < 26) return wzn === "dlugo" && los01(klucz, "wzn") < 0.3 ? "wykop" : "wyrzut";
  return wzn === "krotko" || wzn === "szybko" ? "wyrzut" : "wykop";
}

export const STREFY_BR = { SLUPEK, POLE_BR, POLE_K };
