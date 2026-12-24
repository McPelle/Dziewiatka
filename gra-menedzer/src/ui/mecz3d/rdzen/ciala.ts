// Ciała zawodników w nowym meczu 3D: masa i bezwładność z budowy, prędkość i przyspieszenie z atrybutów, ograniczony skręt
// przy dużej prędkości (promień skrętu v²/a_boczne), zderzenia bark w bark z podziałem pędu wg masy i siły, zasłanianie piłki.
// Płaszczyzna boiska (x, z); wysokość tylko w wyskoku do główki. Czysty TS (scena + laboratorium), bez funkcji przestępnych.
import { RUCH } from "./stale";

export type Strona = 0 | 1; // 0 — gospodarze (atakują ku +x w 1. połowie), 1 — goście
export interface ProfilCiala {
  /** kg (budowa ciała z silnika) */ masa: number; /** cm */ wzrost: number;
  /** atrybuty 1–99 (umiejętności szczegółowe silnika) */ szyb: number; przysp: number; zwin: number; sila: number; rown: number; wytrz: number; skocz: number;
  /** atrybuty ogólne silnika (czytanie gry, fizyczność) — tylko wybór rywala do główki (rdzen/glowka, kosztWyskoku) */ czy?: number; fiz?: number;
}
export interface Cialo {
  id: string; sd: Strona; bramkarz: boolean;
  p: [number, number]; v: [number, number];
  /** kierunek ciała (wektor jednostkowy) — za nim idą animacja i zasłanianie */ h: [number, number];
  masa: number; vMax: number; aMax: number; /** maks. przyspieszenie boczne (zwrotność) */ aBok: number;
  /** 0..1 — siła w starciu (siła + równowaga) */ krzepa: number;
  /** cel ruchu i docelowa prędkość [m/s] (AI albo joystick) */ cel: [number, number]; celV: number;
  /** 0..1 — zmęczenie w meczu (obniża vMax i aMax) */ zmecz: number;
  /** wysokość stóp nad murawą (wyskok) i prędkość pionowa */ y: number; vy: number;
  /** licznik dystansu [m] i maks. prędkość w meczu (laboratorium) */ dystans: number; vSzczyt: number;
  /** dystans z prędkością > 20 km/h [m] i liczba sprintów (> 25 km/h, jak raporty FIFA) */ dystWys: number; sprinty: number; wSprincie: boolean;
  /** blokada ruchu (upadek po faulu, wślizg) [s] */ blok: number;
}

const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const lin = (a: number, b: number, t: number) => a + (b - a) * kl(t, 0, 1);

/** Ciało z profilu: atrybuty → parametry fizyczne (MODEL: liniowo w przedziałach z rdzen/stale.ts RUCH). */
export function noweCialo(id: string, sd: Strona, bramkarz: boolean, pr: ProfilCiala, p: [number, number]): Cialo {
  const t = (a: number) => (a - 30) / 65; // 30 → dół przedziału, 95 → góra
  const masaK = kl((pr.masa - 75) / 25, -0.6, 0.6); // ciężki: wolniej przyspiesza, mocniejszy w starciu
  return {
    id, sd, bramkarz, p: [p[0], p[1]], v: [0, 0], h: [sd === 0 ? 1 : -1, 0],
    masa: pr.masa,
    vMax: lin(RUCH.vMin, RUCH.vMax, t(pr.szyb)) * (bramkarz ? 0.92 : 1),
    aMax: lin(RUCH.aMin, RUCH.aMax, t(pr.przysp)) * (1 - 0.18 * masaK),
    aBok: lin(3.2, 6.2, t(pr.zwin)) * (1 - 0.12 * masaK),
    krzepa: kl(0.55 * t(pr.sila) + 0.3 * t(pr.rown) + 0.25 * masaK + 0.1, 0.05, 1.2),
    cel: [p[0], p[1]], celV: 0, zmecz: 0, y: 0, vy: 0, dystans: 0, vSzczyt: 0, dystWys: 0, sprinty: 0, wSprincie: false, blok: 0,
  };
}

/** Jeden krok ruchu: sterowanie „dojdź do celu” z hamowaniem przed celem, limit przyspieszenia wzdłużnego i bocznego. */
export function krokCiala(c: Cialo, dt: number) {
  if (c.blok > 0) { c.blok -= dt; c.v[0] *= 1 - 3 * dt; c.v[1] *= 1 - 3 * dt; }
  // zmęczenie (MODEL, kalibracja laboratorium do spadku sprintów w ostatnim kwadransie −15…−25%, Bradley i in. 2009, J Sports Sci
  // 27: 159–168): prędkość maks. maleje łagodnie, zdolność przyspieszenia (wejście w sprint) — wyraźniej
  const sila = 1 - 0.25 * c.zmecz;
  const vMax = c.vMax * sila, aMax = c.aMax * (1 - 0.7 * c.zmecz);
  const dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], d = Math.sqrt(dx * dx + dz * dz);
  // prędkość docelowa: nie większa niż ta, z której można zahamować przed celem
  let vc = 0;
  if (d > 0.05 && c.blok <= 0) vc = Math.min(c.celV, vMax, Math.sqrt(2 * RUCH.hamMax * 0.7 * d));
  const tx = d > 1e-4 ? (dx / d) * vc : 0, tz = d > 1e-4 ? (dz / d) * vc : 0;
  let ax = (tx - c.v[0]) / dt, az = (tz - c.v[1]) / dt;
  // rozkład na składową wzdłuż prędkości (przysp./hamowanie) i boczną (skręt — bezwładność)
  const sp = Math.sqrt(c.v[0] * c.v[0] + c.v[1] * c.v[1]);
  if (sp > 0.3) {
    const ux = c.v[0] / sp, uz = c.v[1] / sp;
    let al = ax * ux + az * uz, ab = -ax * uz + az * ux;
    al = kl(al, -RUCH.hamMax * sila, aMax * (1 - 0.45 * (sp / vMax))); // przy pełnej prędkości przyspieszenie maleje
    const lb = c.aBok * (1 + 1.2 * (1 - sp / vMax)); // wolniej = zwrotniej
    ab = kl(ab, -lb, lb);
    ax = al * ux - ab * uz; az = al * uz + ab * ux;
  } else {
    const a = Math.sqrt(ax * ax + az * az);
    if (a > aMax) { ax *= aMax / a; az *= aMax / a; }
  }
  c.v[0] += ax * dt; c.v[1] += az * dt;
  const s2 = Math.sqrt(c.v[0] * c.v[0] + c.v[1] * c.v[1]);
  if (s2 > vMax) { c.v[0] *= vMax / s2; c.v[1] *= vMax / s2; }
  c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt;
  c.dystans += s2 * dt; if (s2 > c.vSzczyt) c.vSzczyt = s2;
  if (s2 > 20 / 3.6) c.dystWys += s2 * dt;
  if (!c.wSprincie && s2 > 25 / 3.6) { c.wSprincie = true; c.sprinty++; } else if (c.wSprincie && s2 < 22 / 3.6) c.wSprincie = false;
  // kierunek ciała: za prędkością (szybciej przy biegu), w miejscu — do celu patrzenia ustawianego przez AI
  if (s2 > 0.4) { const k = kl(dt * (2 + s2 * 1.5), 0, 1); obrocKu(c, c.v[0] / s2, c.v[1] / s2, k); }
  // wyskok
  if (c.y > 0 || c.vy > 0) { c.vy -= 9.81 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; c.vy = 0; } }
  // zmęczenie: rośnie z wysiłkiem (MODEL; skala meczu — pełne 90 min biegu ~0,6)
  c.zmecz = kl(c.zmecz + dt * (s2 > 6.5 ? 0.0009 : s2 > 5 ? 0.0004 : s2 > 2.5 ? 0.0001 : -0.00002), 0, 1);
}

export function obrocKu(c: Cialo, x: number, z: number, k: number) {
  const hx = c.h[0] + (x - c.h[0]) * k, hz = c.h[1] + (z - c.h[1]) * k, n = Math.sqrt(hx * hx + hz * hz);
  if (n > 1e-6) { c.h[0] = hx / n; c.h[1] = hz / n; }
}

/** Wyskok do główki (prędkość pionowa z atrybutu skoczności: ~2,6–3,4 m/s → 35–60 cm). MODEL. `vy` — mniejszy wyskok
 *  (piłka niżej; rdzen/glowka.planWyskoku), nigdy ponad skoczność. */
export function wyskok(c: Cialo, skocz: number, vy?: number) { if (c.y <= 0) { const vm = lin(2.6, 3.4, (skocz - 30) / 65); c.vy = vy === undefined ? vm : Math.min(vy, vm); } }

export interface Starcie { a: string; b: string; /** siła zderzenia (zmiana prędkości względnej) [m/s] */ dv: number; wygral: string }
/** Zderzenia ciał (koła o promieniu RUCH.promien): rozsunięcie i impuls wzdłuż normalnej, ważone masą × krzepą.
 *  Zwraca starcia mocniejsze niż 1 m/s (dla animacji „bark w bark” i dźwięku). Siatka komórek 4 m — O(n). */
export function kolizje(ciala: Cialo[], dt: number): Starcie[] {
  const R2 = RUCH.promien * 2, wynik: Starcie[] = [];
  for (let i = 0; i < ciala.length; i++) {
    const a = ciala[i];
    for (let j = i + 1; j < ciala.length; j++) {
      const b = ciala[j];
      const dx = b.p[0] - a.p[0]; if (dx > R2 || dx < -R2) continue;
      const dz = b.p[1] - a.p[1]; if (dz > R2 || dz < -R2) continue;
      const d2 = dx * dx + dz * dz; if (d2 >= R2 * R2 || d2 < 1e-8) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
      const wa = 1 / (a.masa * (0.6 + 0.8 * a.krzepa)), wb = 1 / (b.masa * (0.6 + 0.8 * b.krzepa)), ws = wa + wb;
      const wnik = R2 - d;
      a.p[0] -= nx * wnik * (wa / ws); a.p[1] -= nz * wnik * (wa / ws);
      b.p[0] += nx * wnik * (wb / ws); b.p[1] += nz * wnik * (wb / ws);
      const vn = (b.v[0] - a.v[0]) * nx + (b.v[1] - a.v[1]) * nz;
      if (vn < 0) {
        const j2 = (-(1 + 0.15) * vn) / ws; // restytucja 0,15 — ciała miękkie (MODEL)
        a.v[0] -= j2 * wa * nx; a.v[1] -= j2 * wa * nz; b.v[0] += j2 * wb * nx; b.v[1] += j2 * wb * nz;
        if (-vn > 1 && a.sd !== b.sd) wynik.push({ a: a.id, b: b.id, dv: -vn, wygral: wa < wb ? a.id : b.id });
      }
    }
  }
  void dt;
  return wynik;
}

/** Profil z danych silnika (umiejętności + budowa) — z zapasem dla brakujących danych (45 = przeciętny). */
export function profilZAtrybutow(u: (k: "szyb" | "przysp" | "zwin" | "sila" | "rown" | "wytrz" | "skocz") => number | undefined, b?: { waga: number; wzrost: number }, a?: { czy?: number; fiz?: number }): ProfilCiala {
  const g = (k: "szyb" | "przysp" | "zwin" | "sila" | "rown" | "wytrz" | "skocz") => u(k) ?? 45;
  return { masa: b?.waga ?? 75, wzrost: b?.wzrost ?? 181, szyb: g("szyb"), przysp: g("przysp"), zwin: g("zwin"), sila: g("sila"), rown: g("rown"), wytrz: g("wytrz"), skocz: g("skocz"), czy: a?.czy, fiz: a?.fiz };
}
