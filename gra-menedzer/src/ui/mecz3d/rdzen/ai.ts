// AI bez piłki nowego meczu 3D: utrzymanie kształtu drużyny (blok z silnika: linia obrony, pressing, kompaktowość),
// przesuwanie linii obrony (wyjście do przodu, cofanie przy zagrożeniu, pułapka ofsajdowa), pressing (doskok + krycie linii
// podania), wybieganie na wolne pole (próbki wokół slotu, ocena odległości od rywali — przybliżenie „kontroli boiska”),
// wbieganie za linię obrony z pilnowaniem spalonego, ustawienie bramkarza. Czysty TS, deterministyczny (bez losowania).
// Układ: metry, x wzdłuż boiska (gospodarze atakują ku +x), z w poprzek. `kier` drużyny: +1 (atak ku +x) albo −1.
import type { PozycjaSzczegolowa } from "../../../engine/types";
import type { BlokDruzyny } from "../../../engine/silnikSymulacja/typy";
import { SLOT_XY } from "../../three/mechanika/formacja";
import type { Cialo } from "./ciala";
import { BOISKO, RUCH, zmianaBoiska } from "./stale";

export interface ZawodnikAI { c: Cialo; slot: PozycjaSzczegolowa }
export interface StanDruzynyAI { zaw: ZawodnikAI[]; kier: 1 | -1; blok?: BlokDruzyny; /** linia obrony w tej chwili (x) — dla spalonego i powtórki */ linia: number }
export interface SytuacjaAI {
  pilka: [number, number];
  /** strona posiadania (0/1) albo null (piłka luźna) */ posiada: 0 | 1 | null;
  /** id zawodnika przy piłce i odbiorcy podania w locie */ przy?: string; odbiorca?: string;
  /** punkt i czas dojścia podania w locie — odbiorca biegnie tam */ celPodania?: [number, number]; czasDoCelu?: number;
  /** czas meczu [s] — drobne korekty ustawienia (zawodnik nie stoi jak słup) */ t?: number;
  /** wybiegnięcia pod podania tej minuty (kolejni odbiorcy z sekwencji silnika): id → [x, z, czas do zagrania s] */ wybiegi?: Map<string, [number, number, number]>;
  /** zawodnicy sterowani przez kogoś innego (gracz joystickiem, skrypt akcji) — AI ich nie rusza */ wolni?: Set<string>;
}

let HX = 0, HZ = 0;
zmianaBoiska(() => { HX = BOISKO.dl / 2; HZ = BOISKO.sz / 2; });
const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const OBRONCY = new Set<PozycjaSzczegolowa>(["LO", "SO", "PO", "LWA", "PWA"]);
const NAPASTNICY = new Set<PozycjaSzczegolowa>(["NAP", "LS", "PS", "DN"]);

/** x w metrach z „głębokości od własnej bramki” [m] dla drużyny o kierunku kier. */
const xZGl = (gl: number, kier: 1 | -1) => kier * (gl - HX);
const glZX = (x: number, kier: 1 | -1) => kier * x + HX;

/** Domyślny blok, gdy silnik go nie podał (średni). Wartości jak engine/silnikSymulacja/blok dla „średniego”. */
const BLOK_DOM: BlokDruzyny = { linia: 32, pressing: 62, dlugosc: 30, szerokosc: 44, intensywnosc: 0.45, rodzaj: "sredni", pulapka: false };

/** Najdalej wysunięty obrońca drużyny (przedostatni zawodnik od bramki — z bramkarzem ostatnim) → linia spalonego. */
export function liniaSpalonego(d: StanDruzynyAI): number {
  const gl = d.zaw.map((z) => glZX(z.c.p[0], d.kier)).sort((a, b) => a - b);
  return xZGl(gl[1] ?? 0, d.kier); // gl[0] — zwykle bramkarz
}

/** Cele ruchu wszystkich zawodników obu drużyn na tę chwilę. Wołać ~10 razy na sekundę (tick AI). */
export function krokAI(druz: [StanDruzynyAI, StanDruzynyAI], syt: SytuacjaAI) {
  const [bx, bz] = syt.pilka;
  for (const sd of [0, 1] as const) {
    const d = druz[sd], rywal = druz[1 - sd], blok = d.blok ?? BLOK_DOM;
    const wAtaku = syt.posiada === sd;
    const glPilki = glZX(bx, d.kier); // głębokość piłki od NASZEJ bramki
    // —— linia obrony (wspólna dla obrońców) ——
    let linia = blok.linia;
    if (!wAtaku) {
      // nie wyżej niż ~10 m za piłką (bez presji na piłce) i nie niżej niż 6 m od bramki; przy piłce blisko — cofnięcie
      linia = Math.min(linia, glPilki - (glPilki < 40 ? 6 : 12));
      linia = Math.max(6, linia);
    } else {
      linia = Math.max(linia, Math.min(glPilki - 22, 52)); // w ataku linia wychodzi za akcją (do połowy)
    }
    d.linia = xZGl(linia, d.kier);
    // —— pressing: kto doskakuje ——
    let presser: ZawodnikAI | undefined, asekuracja: ZawodnikAI | undefined;
    const strefaPressingu = 105 - glPilki <= 105 - blok.pressing + 10 + 25 * blok.intensywnosc; // piłka w naszej strefie doskoku
    if (!wAtaku && syt.posiada !== null && strefaPressingu) {
      const pola = d.zaw.filter((z) => !z.c.bramkarz && !syt.wolni?.has(z.c.id)).sort((a, b) => dyst(a.c.p, syt.pilka) - dyst(b.c.p, syt.pilka));
      presser = pola[0]; asekuracja = pola[1];
    }
    // szerokość: w ataku rozciągnięcie, w obronie blok z silnika — ale nie węższy niż 30 m (pole karne ma 40,3 m)
    const szer = wAtaku ? Math.max(blok.szerokosc, 58) : Math.max(30, blok.szerokosc);
    const dlug = wAtaku ? Math.max(blok.dlugosc + 14, 40) : blok.dlugosc;
    for (const z of d.zaw) {
      const c = z.c;
      if (syt.wolni?.has(c.id) || c.id === syt.przy) continue;
      if (c.id === syt.odbiorca && syt.celPodania) {
        c.cel = [syt.celPodania[0], syt.celPodania[1]];
        const t = Math.max(0.2, syt.czasDoCelu ?? 1);
        c.celV = Math.min(c.vMax, dyst(c.p, syt.celPodania) / t + 0.8);
        continue;
      }
      if (c.bramkarz) { bramkarz(c, d.kier, syt.pilka); continue; }
      const wb = syt.wybiegi?.get(c.id);
      if (wb) { // ruch bez piłki pod podanie, które zaraz do niego pójdzie (miejsce z sekwencji silnika)
        c.cel = [wb[0], wb[1]]; c.celV = Math.min(c.vMax, dyst(c.p, wb) / Math.max(0.6, wb[2]) + 1.2); continue;
      }
      const [sg, sb] = SLOT_XY[z.slot] ?? [40, 50];
      // głębokość: slot 19–76 → [linia, linia + dlug] (blok), przesunięcie bloku za piłką
      const t = kl((sg - 19) / 57, 0, 1);
      let gl = linia + t * dlug;
      if (OBRONCY.has(z.slot)) gl = linia + (z.slot === "LWA" || z.slot === "PWA" ? 4 : 0);
      // bok slotu w ramce drużyny (lewa strona patrząc na bramkę rywala = −z dla kier +1) — dla gości obrót o 180° (x i z)
      let zz = d.kier * ((sb - 50) / 50) * (szer / 2) + kl(bz, -HZ, HZ) * (wAtaku ? 0.25 : 0.42);
      if (wAtaku) {
        if (NAPASTNICY.has(z.slot)) {
          // wbieganie za linię: tuż przed linią spalonego rywala (pół metra), gdy piłka w środkowej strefie
          const lsp = glZX(rywal.linia, d.kier);
          gl = Math.min(lsp - 0.6, Math.max(gl, glPilki + 6));
        } else gl = Math.min(gl, glPilki + 18);
        // wolne pole: najlepsza z próbek wokół miejsca w ustawieniu
        [gl, zz] = wolnePole(gl, zz, d.kier, rywal, glZX(rywal.linia, d.kier) - 0.6);
      } else {
        gl = Math.min(gl, glPilki + 4); // nie zostawać za piłką bez potrzeby
        if (OBRONCY.has(z.slot)) gl = Math.max(gl, 4.5); else gl = Math.max(gl, Math.min(16, glPilki + 9)); // obrońcy na linii pola bramkowego, pomocnicy przed nimi
      }
      let cx = xZGl(kl(gl, 2, 103), d.kier), cz = kl(zz, -HZ + 1.5, HZ - 1.5), v = RUCH.bieg;
      if (z === presser) { // doskok do piłki — od strony bramki (odcięcie drogi do bramki)
        cx = bx - d.kier * 1.2; cz = bz; v = c.vMax * (0.62 + 0.3 * blok.intensywnosc);
      } else if (z === asekuracja && syt.przy) { // krycie linii podania: między piłką a najbliższym odbiorcą
        const odb = najblizszyOdbiorca(rywal, syt.pilka, syt.przy);
        if (odb) { cx = (bx + odb[0]) / 2; cz = (bz + odb[1]) / 2; v = c.vMax * 0.8; }
      }
      // drobne korekty ustawienia: cel krąży ±2 m (fala trójkątna, faza z numeru zawodnika) — chód między akcjami
      if (z !== presser && z !== asekuracja) { const ph = (syt.t ?? 0) / 9 + (c.id.charCodeAt(c.id.length - 1) % 7) / 7; cx += tri(ph) * 1.2; cz += tri(ph + 0.37) * 1.0; }
      const dd = dyst(c.p, [cx, cz]);
      c.cel = [cx, cz];
      // tempo dojścia na pozycję (MODEL kalibrowany laboratorium do dystansu ~10,4 km/mecz i ~48 sprintów — FIFA MŚ 2022)
      const wbieg = wAtaku && NAPASTNICY.has(z.slot) && gl > glPilki + 8; // wbieganie za linię — sprint
      // bieg powrotny: bez piłki, piłka ≤ 35 m od naszej bramki, obrońca/pomocnik > 5 m przed linią piłki i > 8 m od pozycji
      const glZaw = glZX(c.p[0], d.kier), powrot = !wAtaku && glPilki < 35 && !NAPASTNICY.has(z.slot) && glZaw > glPilki + 5 && dd > 8;
      c.celV = z === presser || z === asekuracja ? v : wbieg && dd > 6 ? c.vMax * 0.92 : powrot ? c.vMax * 0.85 : dd > 15 ? c.vMax * 0.58 : dd > 6 ? RUCH.bieg : dd > 2.2 ? RUCH.trucht + 0.6 : dd > 0.25 ? 1.6 : 0;
    }
  }
}

/** Fala trójkątna −1…1 o okresie 1 (bez funkcji przestępnych). */
const tri = (x: number) => { const f = x - Math.floor(x); return f < 0.5 ? 4 * f - 1 : 3 - 4 * f; };
function dyst(a: readonly number[], b: readonly number[]) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

function najblizszyOdbiorca(d: StanDruzynyAI, p: [number, number], bez: string): [number, number] | null {
  let naj: [number, number] | null = null, nd = 1e9;
  for (const z of d.zaw) { if (z.c.id === bez || z.c.bramkarz) continue; const dd = dyst(z.c.p, p); if (dd < nd) { nd = dd; naj = z.c.p; } }
  return naj;
}

/** Wolne pole: 7 próbek (środek + pierścień 5 m) — ocena = odległość od najbliższego rywala − kara za odejście od slotu;
 *  napastnik nie wychodzi za linię spalonego (maxGl). */
function wolnePole(gl: number, z: number, kier: 1 | -1, rywal: StanDruzynyAI, maxGl: number): [number, number] {
  const PR: [number, number][] = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [3.5, 3.5], [3.5, -3.5]];
  let best: [number, number] = [gl, z], bo = -1e9;
  for (const [dg, dz] of PR) {
    const g = Math.min(gl + dg, maxGl), zz = kl(z + dz, -HZ + 2, HZ - 2), x = xZGl(g, kier);
    let mn = 1e9; for (const r of rywal.zaw) { const dd = Math.hypot(r.c.p[0] - x, r.c.p[1] - zz); if (dd < mn) mn = dd; }
    const o = Math.min(mn, 12) - 0.35 * Math.hypot(dg, dz);
    if (o > bo) { bo = o; best = [g, zz]; }
  }
  return best;
}

/** Bramkarz: na łuku między piłką a środkiem bramki — wyjście do ~6 m, bliżej linii przy piłce z boku. */
function bramkarz(c: Cialo, kier: 1 | -1, p: [number, number]) {
  const gx = -kier * HX, dx = p[0] - gx, dz = p[1], d = Math.hypot(dx, dz) || 1;
  const wyj = kl(d * 0.12, 0.8, 6);
  c.cel = [gx + (dx / d) * wyj, (dz / d) * wyj * 0.8];
  c.celV = d < 25 ? 4.5 : RUCH.trucht;
}
