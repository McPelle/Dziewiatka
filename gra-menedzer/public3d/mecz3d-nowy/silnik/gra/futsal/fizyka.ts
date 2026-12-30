// FIZYKA HALI (futsal): piłka nr 4 o małym odbiciu na gładkim parkiecie i ciało w butach, które trzymają się podłogi. Tylko liczby i kroki tej
// dyscypliny — plaża i 11 × 11 mają swoje (zmiana tutaj ich nie rusza: narzedzia/test-silnika.mjs --izolacja).
// Źródła: FIFA Futsal Laws of the Game 2025/26, Przepis 2 (obwód 62–64 cm, 400–440 g; puszczona z 2 m odbija się na 50–65 cm); reszta — MODEL
// strojony tabelą fizyki (--fizyka): odbicie z 2 m, toczenie od 10 m/s, sprint na 10 m, zwrot o 180°, czas wstawania.
import { PILKA, BOISKO, BRAMKA, zmianaBoiska } from "../../../../../src/ui/mecz3d/rdzen/stale";
import { R, type Kontakt, type StanPilki, type V3 } from "../../../../../src/ui/mecz3d/rdzen/pilka";
import { H, lin, rampa, type P2 } from "../model";
import { bramkaPilka, kPowietrza, oporToczenia, rotacjaToczenia, tarcieKozla, wLocie, type Bramka, type Powietrze, type Ruch, type Slizg } from "../pomoc";

export const HALA: { pilka: { odbicie: number; odbicieMocne: number; tarcie: number; toczenie: number; prog: number }; powietrze: Powietrze; ruch: Ruch; slizg: Slizg; wstaje: { nogi: number; krzyz: number; rzut: number; upadek: number } } = {
  /** odbicie √(0,575 m / 2 m); przy mocnym uderzeniu o podłogę piłka się ugina i traci więcej; toczy się prawie bez oporu */
  pilka: { odbicie: 0.536, odbicieMocne: 0.46, tarcie: 0.5, toczenie: 0.02, prog: 0.42 },
  powietrze: { cdWolna: 0.47, cdSzybka: 0.28, vKryzys: 11.8, szerKryzys: 2.6, clNach: 1, clMax: 0.32, wygRot: 0.06, g: 9.80665 },
  /** krótkie boisko i przyczepny but: szybki start, ostre hamowanie i zwrot; w pełnym biegu nikt nie jest dłużej niż dwie sekundy */
  ruch: { v: [6.9, 9], a: [5, 7.7], bok: [5.6, 9.6], ham: [3.2, 9.4], spRozped: 2.4, spSkret: 3.2, goni: [3.6, 15], szarp: [16, 190], rozpedSzybko: 0.5, skretWolno: 1.3, palec: 1.12, obrot: [3, 1.8], zmecz: [0.0011, 0.0005, 0.00011, 0.00025], zmV: 0.22, zmA: 0.6, promien: 0.36, skok: [2.4, 3.2] },
  /** ślizg ciała po lakierowanym drewnie (strój i skóra): MODEL 0,45 */
  slizg: { mi: 0.45, klad: 0.18, wstaje: 0.55, prog: 1.8, maks: 0.75 },
  /** sekundy do powrotu na nogi: obrona szpagatem, blok w przysiadzie, rzut na ręce, upadek po faulu */
  wstaje: { nogi: 0.35, krzyz: 0.45, rzut: 0.75, upadek: 1.9 },
};

let k = 0; const B: Bramka = { x: 20, z: 1.5, rs: 0.04, wys: 2, glab: 1, e: 0.5, siatka: { om: 18, zeta: 0.95, maks: 0.75, tarcie: 3.2, brzeg: 0.6 } }, A: V3 = [0, 0, 0], BEZ: P2 = [0, 0];
zmianaBoiska(() => { k = kPowietrza(PILKA.obwod, PILKA.masa); B.x = BOISKO.dl / 2; B.z = BRAMKA.szer / 2; B.rs = BRAMKA.slupek / 2; B.wys = BRAMKA.wys; B.glab = BRAMKA.glebokosc; });

/** Jeden krok piłki na parkiecie: lot, kozioł o twardą podłogę (nisko), długie równe toczenie, rama i siatka. */
export function krokPilki(s: StanPilki, dt: number, ramy = true): Kontakt | null {
  const P = HALA.pilka, F = HALA.powietrze; if (s.p[1] > R + 0.002 || s.v[1] > 0.05) { wLocie(s, F, k, BEZ, A); const q = 1 - F.wygRot * dt; s.w[0] *= q; s.w[1] *= q; s.w[2] *= q; s.ziemia = false; } else { const v = H(s.v[0], s.v[2]); A[0] = A[1] = A[2] = 0; if (v > 1e-4) { const op = Math.min(v / dt, P.toczenie * F.g + oporToczenia(F, k, v)); A[0] = (-s.v[0] / v) * op; A[2] = (-s.v[2] / v) * op; } s.ziemia = true; }
  s.v[0] += A[0] * dt; s.v[1] += A[1] * dt; s.v[2] += A[2] * dt; s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt; let c: Kontakt | null = null;
  if (s.p[1] < R) { s.p[1] = R; const vn = -s.v[1]; if (vn > P.prog) { const e = lin(P.odbicie, P.odbicieMocne, rampa(vn, 6.5, 14)); s.v[1] = vn * e; tarcieKozla(s, vn, e, P.tarcie); c = "murawa"; } else { s.v[1] = 0; rotacjaToczenia(s); } } else if (s.ziemia) rotacjaToczenia(s);
  return (ramy ? bramkaPilka(s, dt, B) : null) ?? c;
}
/** Zwalnianie toczącej się piłki [m/s²] przy prędkości v. */
export const hamuje = (v: number) => HALA.pilka.toczenie * HALA.powietrze.g + oporToczenia(HALA.powietrze, k, v);
/** Podanie po parkiecie na L metrów: mocne, do nogi albo podeszwy (8–15 m/s); czas toczenia. */
export function poParkiecie(L: number, moc = 1): { v: number; T: number } { const v = Math.min(16, (7.4 + L * 0.5) * moc), v1 = Math.sqrt(Math.max(9, v * v - 2 * hamuje(v * 0.92) * L)); return { v, T: L / ((v + v1) / 2) }; }
