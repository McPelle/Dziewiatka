// Pojedynek główkowy w nowym meczu 3D (MeczGrany3D) — WARSTWA RUCHU I OBRAZU, nie rozstrzygnięcie: kto przejmie piłkę
// po zagraniu górą, wie już silnik (odbiorca lotu z sekwencji minuty) i odgrywacz (warunek przyjęcia w krokPilkiZKontrola).
// Tu tylko: przewidujemy chwilę i wysokość tego przyjęcia (lot piłki tym samym krokiem fizyki co w rdzeniu), a gdy wypada
// w zasięgu głowy — zwycięzca (odbiorca) i rywal, który zdąży (kosztWyskoku — wspólny moduł ze starą sceną, Astra test-7),
// wybijają się tak, by SZCZYT wyskoku wypadł w chwili kontaktu. Wysokość ciała (Cialo.y) nie wchodzi do żadnej decyzji rdzenia
// (kolizje, przyjęcie, AI są płaskie) — wynik, kto dotknął piłki i losowania bez zmian. Bez losowań: rdzeń nie woła Los/rnd.
import type { Cialo } from "./ciala";
import { kopia, krokPilki, R, type StanPilki, type WarunkiLotu } from "./pilka";
import { kosztWyskoku } from "../../three/mechanika/kontaktPrzyPilce";

const G = 9.81;
const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** Klip „glowka” modelu postaci (scripts/silnik/ruch/klipy.py, 1,2 s; zmierzone w modelPilkarza: miednica +0,40 m):
 *  oderwanie 0,37 s, szczyt (cios tułowiem) 0,67 s, lądowanie 0,97 s. Scena gra klip tak, by szczyt wypadł w chwili kontaktu. */
export const KLIP_GLOWKI = { oderwanie: 0.37, szczyt: 0.67, ladowanie: 0.97, wyskok: 0.4 } as const;
/** Lot ciała w klipie (bez przysiadu i lądowania) w chwili klipu τ [m] — do odjęcia od wysokości ciała z rdzenia (bez podwójnego wyskoku). */
export function lotKlipuGlowki(tau: number, skokSylwetki = 0): number {
  const { oderwanie: a, ladowanie: b, wyskok } = KLIP_GLOWKI;
  if (tau <= a || tau >= b) return 0;
  const s = (tau - a) / (b - a);
  return (wyskok + skokSylwetki) * 4 * s * (1 - s);
}

/** Wyskok z atrybutu skoczności: prędkość pionowa [m/s] (jak ciala.wyskok — 2,6–3,4 m/s → 35–60 cm). MODEL. */
export const vyWyskoku = (skocz: number) => 2.6 + 0.8 * kl((skocz - 30) / 65, 0, 1);
/** Czoło nad murawą stojąc [m] — punkt kontaktu z piłką (środek piłki ~ czoło); MODEL: 94% wzrostu. */
export const czolo = (wzrost: number) => (wzrost / 100) * 0.94;

/** Przewidywany kontakt: pierwsza chwila, w której piłka (krok fizyki rdzenia) spełni warunek przyjęcia odbiorcy
 *  (zasięg poziomy, wysokość < 2,6 m), a ciało biegnie dalej obecną prędkością. null — nie w horyzoncie albo piłka spadnie wcześniej. */
export function przewidzKontakt(pilka: StanPilki, c: Cialo, w: WarunkiLotu, zasieg: (y: number, t: number) => number, horyzont = 0.8, krok = 1 / 30):
  { t: number; x: number; y: number; z: number } | null {
  const s = kopia(pilka);
  for (let t = krok; t <= horyzont + 1e-9; t += krok) {
    krokPilki(s, krok, w);
    if (s.p[1] <= R + 0.01 && s.v[1] <= 0.05) return null; // piłka już na murawie — przyjęcie nogą, nie główka
    const cx = c.p[0] + c.v[0] * t, cz = c.p[1] + c.v[1] * t;
    if (s.p[1] < 2.6 && Math.hypot(cx - s.p[0], cz - s.p[2]) < zasieg(s.p[1], t)) return { t, x: s.p[0], y: s.p[1], z: s.p[2] };
  }
  return null;
}

/** Dane zawodnika do wyskoku (profil ciała + atrybuty z silnika): wzrost [cm], skoczność, czytanie gry, fizyczność (1–99). */
export interface ProfilGlowki { wzrost: number; skocz: number; czy?: number; fiz?: number }

/** Plan wyskoku: prędkość pionowa tak, by szczyt (vy/g po wybiciu) wypadł w chwili kontaktu, a czoło na wysokości piłki;
 *  rywal wybija się na ¾ skoczności i wyżej (walczy o piłkę), zwycięzca — tyle, ile trzeba (w walce co najmniej 45%). Bez wyskoku,
 *  gdy potrzeba < 12 cm (główka z miejsca). */
export function planWyskoku(yKontaktu: number, pr: ProfilGlowki, kto: "sam" | "walka" | "rywal"): { vy: number; h: number } | null {
  const vMax = vyWyskoku(pr.skocz), hMax = (vMax * vMax) / (2 * G);
  const potrzeba = yKontaktu - czolo(pr.wzrost);
  // w walce zwycięzca też się wybija (czoło nad środkiem piłki — uderza z góry), rywal walczy pełniej
  const h = kl(Math.max(potrzeba, kto === "rywal" ? 0.75 * hMax : kto === "walka" ? 0.45 * hMax : 0), 0, hMax);
  if (h < 0.12) return null;
  return { vy: Math.sqrt(2 * G * h), h };
}

/** Rywal do pojedynku: z drużyny przeciwnej, nie bramkarz, nie leży (blok), kto zdąży — kosztWyskoku (wspólny ze starą sceną,
 *  Astra test-7: położenie za 0,22 s, zasięg ze wzrostu i fizyczności, premia za czytanie gry) względem miejsca kontaktu.
 *  AI rdzenia nie atakuje piłki w powietrzu (krycie strefą), więc kandydat może „doskoczyć”: najwyżej tyle, ile przebiegnie do
 *  kontaktu (0,85 v maks.), do miejsca bark w bark ze zwycięzcą (0,7 m od niego, od swojej strony). Doskok jest TYLKO w obrazie
 *  (przesuniecieGlowki) — ciało w rdzeniu zostaje, gdzie było (kolizje, AI, przyjęcia bez zmian). Za daleko → Infinity (nie skacze). */
export function rywalGlowki(ciala: Iterable<Cialo>, zw: Cialo, kx: number, kz: number, tDo: number, profil: (id: string) => ProfilGlowki | undefined, aktywny: (id: string) => boolean):
  { c: Cialo; tx: number; tz: number } | undefined {
  let rw: { c: Cialo; tx: number; tz: number } | undefined, naj = Infinity;
  const wyp = Math.max(0, tDo - 0.22); // kosztWyskoku patrzy 0,22 s naprzód — „teraz” = chwila kontaktu − 0,22 s
  for (const q of ciala) {
    if (q.sd === zw.sd || q.bramkarz || q.blok > 0 || !aktywny(q.id)) continue;
    const px = q.p[0] + q.v[0] * tDo, pz = q.p[1] + q.v[1] * tDo; // tam będzie ciało rdzenia w chwili kontaktu
    let ux = px - kx, uz = pz - kz; const d = Math.hypot(ux, uz); if (d > 7) continue;
    if (d > 1e-3) { ux /= d; uz /= d; } else { ux = -zw.h[0]; uz = -zw.h[1]; }
    const tx = kx + ux * 0.7, tz = kz + uz * 0.7; // bark w bark ze zwycięzcą
    const bieg = Math.min(Math.hypot(tx - px, tz - pz), 0.85 * q.vMax * Math.max(0, tDo - 0.15)); // dobieg przed wybiciem
    const s = Math.hypot(tx - px, tz - pz) > 1e-6 ? bieg / Math.hypot(tx - px, tz - pz) : 0;
    const vx = px + (tx - px) * s, vz = pz + (tz - pz) * s; // położenie w obrazie w chwili kontaktu
    const pr = profil(q.id);
    const koszt = kosztWyskoku(vx - q.v[0] * 0.22 - kx, vz - q.v[1] * 0.22 - kz, q.v[0], q.v[1], pr?.wzrost, pr?.czy, pr?.fiz);
    if (koszt < naj) { naj = koszt; rw = { c: q, tx: vx, tz: vz }; }
  }
  return rw;
}

/** Przesunięcie w obrazie [m] ciała w pojedynku (doskok rywala, wychylenie zwycięzcy do piłki): narasta od wyboru do kontaktu,
 *  trzyma przez lądowanie, potem wygasa (1 s) — ciało w rdzeniu się nie rusza. */
export function przesuniecieGlowki(g: PojedynekGlowkowy, c: Cialo, t: number): [number, number] {
  const rywal = c.id === g.rw; if (!rywal && c.id !== g.zw) return [0, 0];
  const t0 = Math.max(g.tS, g.tK - 0.9), u = t <= g.tK ? kl((t - t0) / Math.max(0.05, g.tK - t0), 0, 1) : 1 - kl((t - g.tK - 0.4) / 1.0, 0, 1);
  const w = u * u * (3 - 2 * u);
  if (w <= 0) return [0, 0];
  if (rywal) return [(g.rx - c.p[0]) * w, (g.rz - c.p[1]) * w];
  const dx = g.kx - c.p[0], dz = g.kz - c.p[1], d = Math.hypot(dx, dz), k = d > 0.25 ? Math.min(0.6, d - 0.25) / d : 0; // czoło pod piłkę
  return [dx * k * w, dz * k * w];
}

/** Stan pojedynku (część migawki odgrywacza — same liczby i identyfikatory). */
export interface PojedynekGlowkowy {
  /** lot, którego dotyczy (t0 lotu) */ lot: number;
  /** zwycięzca (odbiorca z silnika) i rywal */ zw: string; rw?: string;
  /** przewidywana chwila kontaktu [s czasu odgrywacza], wysokość i miejsce piłki */ tK: number; yK: number; kx: number; kz: number;
  /** chwile wybicia (−1 — jeszcze nie) */ wybZw: number; wybRw: number;
  /** wysokość wyskoku [m] (0 — główka z miejsca) */ hZw: number; hRw: number;
  /** chwila wyboru, miejsce rywala w obrazie w chwili kontaktu (doskok) */ tS: number; rx: number; rz: number;
}
