// Stałe fizyczne meczu 3D. KROK 0: każda liczba z przepisów albo z literatury — źródła w docs/ARCHITEKTURA_MECZ3D.md
// (sekcja „Źródła stałych”). Wartości oznaczone MODEL to parametry modelu gry (opisane w README laboratorium), nie fakty.

import { PRZEPIS_1, PRZEPIS_2, pilkaMeczowa, wymiaryPilki } from "../../../engine/przepisyIfab/wymiary";
/** IFAB Przepis 1 — boisko meczów międzynarodowych 100–110 × 64–75 m; gra przyjmuje 105 × 68 (wymiary UEFA dla stadionów kat. 4). */
export const BOISKO: { dl: number; sz: number } = { dl: 105, sz: 68 };
// WSPOLNE_ZASADY §3 / D12: liczby przepisowe z JEDNEGO modułu — engine/przepisyIfab/wymiary.ts (Przepis 1 i 2 IFAB).
/** IFAB Przepis 1 — bramka: 7,32 m między słupkami, 2,44 m do spodu poprzeczki, słupki i poprzeczka do 12 cm szerokości. */
export const BRAMKA: { szer: number; wys: number; slupek: number; glebokosc: number } = { szer: PRZEPIS_1.bramka.szer, wys: PRZEPIS_1.bramka.wys, slupek: PRZEPIS_1.bramka.slupekMax, glebokosc: 2.0 /* MODEL: głębokość siatki (siatkaBramki: glebGora/glebDol domyślnie 2 m) */ };
/** IFAB Przepis 1 — pole karne 16,5 m, pole bramkowe 5,5 m, punkt karny 11 m, koło 9,15 m. */
export const LINIE: { karne: number; bramkowe: number; punktKarny: number; kolo: number } = { karne: PRZEPIS_1.poleKarne.glebokosc, bramkowe: PRZEPIS_1.poleBramkowe.glebokosc, punktKarny: PRZEPIS_1.punktKarny, kolo: PRZEPIS_1.kolo };
/** IFAB Przepis 2 — piłka rozmiaru 5 (engine/przepisyIfab/wymiary: PILKI_PRZEPISOWE). Gra: środek przedziałów. */
export const PILKA: { obwod: number; masa: number; readonly r: number } = { obwod: (PRZEPIS_2.obwod.min + PRZEPIS_2.obwod.max) / 2, masa: (PRZEPIS_2.masa.min + PRZEPIS_2.masa.max) / 2, get r() { return this.obwod / (2 * Math.PI); } };

// ——— dyscyplina (jeden pipeline 1:1: 11 × 11, futsal, plaża — WSPOLNE_ZASADY) ———
// Wymiary boiska, bramki, linii i piłki zmienia ustawDyscypline() w miejscu (te same obiekty); moduły rdzenia rejestrują
// przeliczenie swoich pochodnych przez zmianaBoiska(). Domyślnie 11 × 11 (wartości wyżej) — bez zmian dla meczu ligowego.
export interface WymiaryDyscypliny {
  boisko: { dl: number; sz: number };
  bramka: { szer: number; wys: number; slupek: number; glebokosc: number };
  linie?: Partial<{ karne: number; bramkowe: number; punktKarny: number; kolo: number }>;
  pilka?: { obwod: number; masa: number };
}
const DOMYSLNE: WymiaryDyscypliny = { boisko: { ...BOISKO }, bramka: { ...BRAMKA }, linie: { ...LINIE }, pilka: { obwod: PILKA.obwod, masa: PILKA.masa } };
/** 11 × 11 w kategorii wiekowej (nazwa rozgrywek z „U-15”): od trampkarza w górę wszystko jak u seniorów, niżej mniejsza piłka. */
export const wymiary11 = (rozgrywki?: string): WymiaryDyscypliny | null => { const w = Number(/U-?(\d+)/.exec(rozgrywki ?? "")?.[1]) || undefined, p = pilkaMeczowa("11x11", w); return p.rozmiar === 5 ? null : { ...DOMYSLNE, pilka: wymiaryPilki(p) }; };
const sluchacze: (() => void)[] = [];
/** Rejestruje przeliczenie pochodnych (np. połowa długości boiska) — wołane od razu i po każdej zmianie dyscypliny. */
export function zmianaBoiska(f: () => void) { sluchacze.push(f); f(); }
/** Ustawia wymiary dyscypliny (null — domyślne 11 × 11). Wołać przed utworzeniem odgrywacza / sceny. */
export function ustawDyscypline(w: WymiaryDyscypliny | null) {
  const d = w ?? DOMYSLNE;
  Object.assign(BOISKO, d.boisko); Object.assign(BRAMKA, d.bramka); Object.assign(LINIE, DOMYSLNE.linie, d.linie ?? {});
  if (d.pilka) { PILKA.obwod = d.pilka.obwod; PILKA.masa = d.pilka.masa; } else { PILKA.obwod = DOMYSLNE.pilka!.obwod; PILKA.masa = DOMYSLNE.pilka!.masa; }
  for (const f of sluchacze) f();
}
/** Gęstość powietrza (ISA, 15 °C, poziom morza) i grawitacja standardowa. */
export const POWIETRZE = { rho: 1.225 } as const;
export const G = 9.80665;

/** Aerodynamika piłki (Goff i Carré 2009, Am. J. Phys. 77; Asai i in. 2007, Sports Eng. 10): współczynnik oporu
 *  ~0,25–0,30 powyżej kryzysu oporu, ~0,45–0,5 poniżej (piłka wolna, Re < ~2·10^5 → v < ~10 m/s).
 *  Siła nośna Magnusa: C_L rośnie z parametrem rotacji S = rω/v (C_L ≈ 0,2–0,3 przy S ≈ 0,2–0,3). */
export const AERO = { cdSzybka: 0.27, cdWolna: 0.47, vKryzys: 11 /* m/s, środek przejścia */, szerKryzys: 2.5, clNachylenie: 1.05, clMax: 0.35 } as const;

/** Kontakt piłki z murawą — wymagania FIFA Quality Programme for Football Turf (odbicie piłki puszczonej z 2 m: 0,60–1,00 m,
 *  toczenie z rampy: 4–10 m). Współczynnik restytucji e = √(h_odbicia / h_zrzutu) → 0,55–0,71. Trawa naturalna i pogoda: MODEL
 *  w tym przedziale (mokra — niżej, szybciej toczy się; zmarznięta — wyżej; śnieg — mocno hamuje). */
export interface Nawierzchnia { e: number; /** tarcie przy kozłowaniu (zmiana prędkości stycznej) */ mu: number; /** opór toczenia × g */ crr: number }
export function nawierzchnia(w: { sztuczna?: boolean; mokro?: boolean; snieg?: boolean; mroz?: boolean; zuzycie?: number }): Nawierzchnia {
  let e = w.sztuczna ? 0.66 : 0.62, mu = 0.45, crr = w.sztuczna ? 0.068 : 0.078;
  if (w.mokro) { e -= 0.05; mu = 0.3; crr *= 0.72; }
  if (w.snieg) { e -= 0.1; mu = 0.6; crr *= 2.2; } else if (w.mroz) { e += 0.06; mu = 0.35; crr *= 0.85; }
  const z = Math.max(0, Math.min(1, w.zuzycie ?? 0)); e -= 0.04 * z; crr *= 1 + 0.35 * z;
  return { e: Math.max(0.5, Math.min(0.72, e)), mu, crr };
}

/** Ruch zawodników (dane meczowe z systemów śledzenia: prędkość maksymalna zawodowców ~30–36 km/h, przyspieszenie maks.
 *  ~4–6 m/s²). Mapowanie atrybutów gry 1–99 na te przedziały: MODEL. */
export const RUCH = { vMin: 7.2, vMax: 9.7, aMin: 3.4, aMax: 5.6, hamMax: 7.5, trucht: 2.2, bieg: 4.2, promien: 0.38 } as const;
