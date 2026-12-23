// Ustawienie zespołu sędziowskiego — IFAB, Przepisy Gry, „Practical guidelines for match officials: Positioning, movement and
// teamwork” (theifab.com/laws/latest/guidelines/positioning-movement-and-teamwork). Tekst: „play should be between the referee and
// the lead AR”, „wide diagonal system”, sędzia „close enough to see play without interfering”, asystent w linii z przedostatnim
// obrońcą albo z piłką, gdy ta jest bliżej linii bramkowej; asystent zawsze przodem do boiska, krótkie odcinki krokiem
// odstawno‑dostawnym. Pozycje stałych fragmentów ZMIERZONE z grafik IFAB na tej stronie (skala z pola karnego 40,32 × 16,5 m;
// dokładność ±1 m) — tabela POZYCJE_IFAB niżej, opis pomiaru w README.
// Odległość sędziego od akcji: 11–15 m najmniej błędów w strefie środkowej (Mallo i in. 2012, cyt. w: Johansen i Erikstad,
// Front. Sports Act. Living 2021, PMC7820113), standard FA „nie dalej niż 20 m od sytuacji” (tamże oraz Sensors 2021, PMC8038568)
// → pasmo 11–20 m. Progi biegu o wysokiej intensywności > 19,8 km/h (5,5 m/s) i sprintu > 25,2 km/h (7 m/s) — przegląd
// systematyczny PLoS One 2025 (PMC11759383, tab. 4); prędkość maks. sędziego 7,5 m/s i asystenta
// 7,2 m/s, ruch bokiem do 4 m/s, czasy reakcji — MODEL GRY (brak danych pomiarowych w tej postaci, luka w README).
import { PRZEPIS_1 } from "../przepisyIfab/wymiary";
import type { Chod, MigawkaSedziow, RolaSedziego, V2 } from "./typy";

export interface Geom { L2: number; W2: number; XD: number; ZD: number; dl: number; sz: number }
/** Wymiary pomocnicze: XD — x narożnika pola karnego (koniec przekątnej), ZD — połowa szerokości pola karnego. */
export function geom(b: { dl: number; sz: number } = { dl: 105, sz: 68 }): Geom {
  return { L2: b.dl / 2, W2: b.sz / 2, XD: b.dl / 2 - PRZEPIS_1.poleKarne.glebokosc, ZD: PRZEPIS_1.szerPolaKarnego / 2, dl: b.dl, sz: b.sz };
}

/** Odległości i prędkości (patrz nagłówek: źródło albo MODEL). */
export const RUCH = {
  odlMin: 11, odlOpt: 14, odlMax: 20,
  vMaxS: 7.5, vMaxA: 7.2, vBokiem: 4.0, vMaxKlubowy: 4.5,
  progHIR: 5.5, progSprint: 7.0,
  /** MODEL: asystent przechodzi z kroku bokiem w bieg przodem, gdy do linii ma ponad 5 m */
  bokiemDo: 5,
  /** MODEL: asystent biegnie 1 m za linią boczną */
  zaLinia: 1,
  /** MODEL: czas „dobiegnięcia” do celu (s) — wyznacza tempo bez przeskoków */
  tau: 0.9,
  /** MODEL: tempo korekty przy dobrym ustawieniu (m/s) i przyrost tempa na metr błędu ustawienia — dobrane w laboratorium tak,
   *  by dystans i udział biegu > 19,8 km/h mieściły się w przedziałach przeglądu PLoS One 2025 (9–12 km; 2–18,7% dystansu) */
  vLuz: 2.5, wzmLuz: 0.4,
  /** przyspieszenie dopiero powyżej 26 m od piłki: ponad 80% czasu sędzia jest 5–30 m od piłki (Sensors 2021, PMC8038568);
   *  cel ustawienia zostaje w paśmie 11–20 m. Dobrane na odgrywaczu sesji 4 (laboratorium3d). */
  odlPrzysp: 26,
} as const;

/** Pozycje z grafik IFAB (głębokość d od atakowanej linii bramkowej; l w poprzek, dodatnie ku stronie asystenta tej połowy). */
export const POZYCJE_IFAB = {
  rozny: { S: [16.5, -14.1] as V2 },
  wolnySzerokoBlizej: { S: [19.2, -12.4] as V2 },  // piłka szeroko po stronie asystenta (grafika 3)
  wolnySzerokoDalej: { Sd: 16.5, Sl: 15 },          // piłka szeroko po drugiej stronie: sędzia 15 m bliżej środka niż piłka (grafika 2)
  wolnyCentralnie: { S: [19.2, -12.4] as V2 },      // piłka na wprost bramki ~20 m (grafika 4)
  wolnyBlisko: { Sd: -4, Sl: -9 },                  // piłka 16–19 m: sędzia 4 m bliżej bramki i 9 m dalej od asystenta (grafika 5)
  karny: { S: [12.8, -11.4] as V2, A: [0, 20.16] as V2, AzVar: 11 },
  odBramki: { Akontrola: 5.5, S: [47, 20] as V2 },
  wznowienie: { S: [-6, 11.9] as V2 },              // 6 m na połowie broniącej, po stronie asystenta tej połowy
  gol: { biegA: 27.5 },                              // asystent biegnie 25–30 m ku linii środkowej (tekst IFAB)
  /** MODEL: wolny bliżej niż 35 m od bramki = ustawienie z grafik (dalej — zwykła gra) */
  wolnyStrefa: 35,
} as const;

/** Punkt w połowie h (bramka na x = h·L2) z głębokości d i odległości l ku stronie asystenta tej połowy (A1: z+, A2: z−). */
export const wPolowie = (g: Geom, h: 1 | -1, d: number, l: number): V2 => [h * (g.L2 - d), h * l];
export const asystentPolowy = (h: 1 | -1): RolaSedziego => (h > 0 ? "A1" : "A2");
export const polowaAsystenta = (id: "A1" | "A2"): 1 | -1 => (id === "A1" ? 1 : -1);
const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Linia spalonego w połowie h: przedostatni zawodnik drużyny broniącej tej bramki albo piłka, gdy bliżej linii bramkowej;
 *  nigdy przed linią środkową (Przepis 11: spalony tylko na połowie przeciwnika). Zwraca x. */
export function liniaSpalonego(m: MigawkaSedziow, h: 1 | -1, g = geom(m.boisko)): number {
  const obr = m.druzyny.find((d) => d.kier === -h); // broni bramki na x = h·L2 → atakuje w stronę −h
  const gl = (obr?.zawodnicy ?? []).map((z) => h * z.p[0]).sort((a, b) => b - a);
  const drugi = gl.length >= 2 ? gl[1] : 0;
  const pilka = h * m.pilka.p[0];
  return h * kl(Math.max(drugi, pilka), 0, g.L2);
}

/** Pozycja sędziego w grze: lewa przekątna (z IFAB: od narożnika pola karnego (−XD, +ZD) do (+XD, −ZD)), gra między sędzią
 *  a asystentem prowadzącym, odległość od piłki 11–20 m, na wysokości akcji. `pref` — osobista skłonność (±1,5 m). */
export function pozycjaSedziegoWGrze(m: MigawkaSedziow, g: Geom, pref = 0): V2 {
  const bx = m.pilka.p[0], bz = m.pilka.p[2];
  const x = kl(bx, -(g.XD + 3), g.XD + 3);
  const zDiag = kl(-(x / g.XD) * g.ZD, -(g.ZD + 4), g.ZD + 4) + pref;
  const z0 = zDiag + 0.3 * (bz - zDiag);
  // gra między sędzią a asystentem prowadzącym (A1 na z+ dla x > 0, A2 na z− dla x < 0): sędzia co najmniej 4 m dalej od linii
  // asystenta niż piłka; przy linii środkowej obie strony mieszane płynnie (bez przeskoku przy każdym przejściu piłki — MODEL)
  const zH = (h: 1 | -1) => kl(h * Math.min(h * z0, h * bz - 4), -(g.W2 - 3), g.W2 - 3);
  const w = 0.5 * (1 + Math.tanh(bx / 6));
  const z = w * zH(1) + (1 - w) * zH(-1);
  // pasmo odległości od piłki; gdy cel wypada przy samej piłce, kierunek odsunięcia płynnie przechodzi na kierunek od piłki do
  // obecnej pozycji sędziego (ciągłość — bez przeskoków celu, MODEL)
  let dx = x - bx, dz = z - bz;
  const sp = m.sedziowie.find((q) => q.id === "S")?.p;
  const v0 = Math.hypot(dx, dz), dom = Math.max(0, 6 - v0);
  if (dom > 0) {
    let sx = sp ? sp[0] - bx : -bx, sz = sp ? sp[1] - bz : -bz; const sl = Math.hypot(sx, sz);
    if (sl < 1e-6) { sx = -Math.sign(bx || 1); sz = 0; } else { sx /= sl; sz /= sl; }
    dx += sx * dom; dz += sz * dom;
  }
  const d = Math.hypot(dx, dz) || 1;
  if (d < RUCH.odlMin || d > RUCH.odlMax) {
    const cel = d < RUCH.odlMin ? RUCH.odlMin : RUCH.odlMax;
    dx *= cel / d; dz *= cel / d;
  }
  let px = kl(bx + dx, -(g.L2 - 2), g.L2 - 2); const pz = kl(bz + dz, -(g.W2 - 2), g.W2 - 2);
  // piłka przy „jego” linii bocznej: za linią nie stanie — odsuwa się wzdłuż boiska, żeby zostać ≥ 11 m od akcji
  if (Math.hypot(px - bx, pz - bz) < RUCH.odlMin) {
    const need = Math.sqrt(Math.max(0, RUCH.odlMin ** 2 - (pz - bz) ** 2));
    const kier = px - bx !== 0 ? Math.sign(px - bx) : bx > 0 ? -1 : 1;
    px = kl(bx + kier * need, -(g.L2 - 2), g.L2 - 2);
    if (Math.abs(px - bx) < need - 1e-9) px = kl(bx - kier * need, -(g.L2 - 2), g.L2 - 2);
  }
  return [px, pz];
}

/** Błąd ustawienia sędziego w grze (m): poza pasmem 11–20 m od piłki i po złej stronie (między piłką a asystentem prowadzącym). */
export function bladUstawienia(m: MigawkaSedziow, p: V2): number {
  const bx = m.pilka.p[0], bz = m.pilka.p[2], d = Math.hypot(p[0] - bx, p[1] - bz);
  const h = Math.tanh(bx / 6); // strona asystenta prowadzącego: z+ dla x > 0, z− dla x < 0 (płynnie przy linii środkowej)
  return Math.max(0, d - RUCH.odlPrzysp) + Math.max(0, RUCH.odlMin - d) * 0.5 + Math.max(0, h * (p[1] - bz) - 4) * 0.5;
}

/** Tempo i rodzaj ruchu ku celowi (bez przeskoków; zmęczenie obniża prędkość maks.). */
export function ruchKu(p: V2, cel: V2, patrz: V2, vMax: number, kondycja = 1, bokiemMax = 0, blad?: number): { v: number; chod: Chod } {
  const dx = cel[0] - p[0], dz = cel[1] - p[1], d = Math.hypot(dx, dz);
  if (d < 0.4) return { v: 0, chod: "stoi" };
  const vm = vMax * (0.85 + 0.15 * kl(kondycja, 0, 1)); // MODEL: pełne zmęczenie = −15% prędkości maks.
  // sędzia „czyta grę”: dopóki stoi dobrze (pasmo odległości i strona przekątnej), poprawia pozycję marszem/truchtem; tempo rośnie
  // dopiero z błędem ustawienia (`blad`, m) — bez gonienia każdego podania; sprint przy kontrze, gdy wypada z pasma
  let v = blad != null ? (blad <= 0 ? Math.min(d / RUCH.tau, RUCH.vLuz) : Math.min(vm, d / RUCH.tau, RUCH.vLuz + blad * RUCH.wzmLuz)) : Math.min(vm, d / RUCH.tau);
  const fx = patrz[0] - p[0], fz = patrz[1] - p[1], fd = Math.hypot(fx, fz) || 1;
  const cos = (dx * fx + dz * fz) / (d * fd);
  if (bokiemMax > 0 && Math.abs(cos) < 0.5) { v = Math.min(v, bokiemMax); return { v, chod: "bokiem" }; }
  if (cos < -0.3 && v < 4) return { v, chod: "tylem" };
  if (Math.abs(cos) < 0.5 && v < 3.5) return { v, chod: "bokiem" };
  return { v, chod: v < 2 ? "marsz" : v < 4 ? "trucht" : v < RUCH.progSprint ? "bieg" : "sprint" };
}
