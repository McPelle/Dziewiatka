// Fizyka piłki nowego meczu 3D (czysty TypeScript, bez three.js — ten sam kod w scenie i w laboratorium).
// Model: grawitacja, opór aerodynamiczny z kryzysem oporu, siła Magnusa z parametru rotacji, wygasanie rotacji,
// kozłowanie z restytucją i tarciem (sprzężenie rotacji i poślizgu), toczenie z oporem toczenia, słupki i poprzeczka
// (walce), siatka (miękkie pochłanianie). Stałe: rdzen/stale.ts (źródła w docs/ARCHITEKTURA_MECZ3D.md).
// Układ współrzędnych: x wzdłuż boiska (−52,5…52,5; gospodarze atakują ku +x), z w poprzek (−34…34), y w górę [m].
// Bez funkcji przestępnych w kroku (tylko + − × ÷ √) — wynik kroku jest identyczny w każdej przeglądarce.
import { AERO, BOISKO, BRAMKA, G, PILKA, POWIETRZE, zmianaBoiska, type Nawierzchnia } from "./stale";

export type V3 = [number, number, number];
export interface StanPilki { p: V3; v: V3; w: V3; /** czy toczy się po murawie */ ziemia: boolean;
  /** piłka weszła światłem bramki do środka (znak bramki ±1); 0/brak — poza bramką (siatka działa od zewnątrz) */ wBramce?: number }
export interface WarunkiLotu { naw: Nawierzchnia; /** wiatr [m/s] w płaszczyźnie boiska */ wiatr?: [number, number]; /** czy liczyć bramki (słupki, siatka) */ bramki?: boolean }
export type Kontakt = "slupek" | "poprzeczka" | "siatka" | "murawa";

export let R = PILKA.r;
let K_AERO = 0; // przyspieszenie = K · C · v²
let XB = 0, ZB = 0, RS = 0;
zmianaBoiska(() => { R = PILKA.r; const A = Math.PI * R * R; K_AERO = (0.5 * POWIETRZE.rho * A) / PILKA.masa; /* ta sama kolejność działań co przed refaktorem — determinizm */ XB = BOISKO.dl / 2; ZB = BRAMKA.szer / 2; RS = BRAMKA.slupek / 2; });
/** MODEL: wygasanie rotacji w locie (~4%/s, rząd wielkości z pomiarów Goffa i Carrégo) */
const WYG_ROT = 0.04;
/** MODEL: restytucja i tarcie słupka (aluminium) */
const E_SLUPKA = 0.55;

export const nowaPilka = (x = 0, z = 0): StanPilki => ({ p: [x, R, z], v: [0, 0, 0], w: [0, 0, 0], ziemia: true });
export const kopia = (s: StanPilki): StanPilki => ({ p: [...s.p], v: [...s.v], w: [...s.w], ziemia: s.ziemia });
export const predkosc = (s: StanPilki) => Math.hypot(s.v[0], s.v[1], s.v[2]);

/** Współczynnik oporu z kryzysem oporu (gładkie przejście wielomianem — bez exp). */
export function cd(v: number): number {
  const t = Math.max(0, Math.min(1, (v - (AERO.vKryzys - AERO.szerKryzys)) / (2 * AERO.szerKryzys)));
  const s = t * t * (3 - 2 * t);
  return AERO.cdWolna + (AERO.cdSzybka - AERO.cdWolna) * s;
}
/** Współczynnik siły nośnej z parametru rotacji S = rω/v. */
export const cl = (S: number) => Math.min(AERO.clMax, AERO.clNachylenie * S);

/** Jeden krok fizyki (półjawny Euler). Zwraca kontakt, jeśli był. */
export function krokPilki(s: StanPilki, dt: number, w: WarunkiLotu): Kontakt | null {
  const [vx, vy, vz] = s.v;
  let ax = 0, ay = 0, az = 0;
  const wx = w.wiatr?.[0] ?? 0, wz = w.wiatr?.[1] ?? 0;
  const nad = s.p[1] > R + 0.002 || vy > 0.05;
  if (nad) {
    ay -= G;
    const rx = vx - wx, ry = vy, rz = vz - wz, vr = Math.sqrt(rx * rx + ry * ry + rz * rz);
    if (vr > 0.05) {
      const k = K_AERO * cd(vr) * vr;
      ax -= k * rx; ay -= k * ry; az -= k * rz;
      // Magnus: kierunek ω × v, wartość ½ρA·C_L·v²/m
      const [ox, oy, oz] = s.w;
      const cx = oy * rz - oz * ry, cy = oz * rx - ox * rz, cz = ox * ry - oy * rx;
      const cn = Math.sqrt(cx * cx + cy * cy + cz * cz), om = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (cn > 1e-6 && om > 0.1) {
        const kl = (K_AERO * cl((R * om) / vr) * vr * vr) / cn;
        ax += kl * cx; ay += kl * cy; az += kl * cz;
      }
    }
    const d = 1 - WYG_ROT * dt; s.w[0] *= d; s.w[1] *= d; s.w[2] *= d;
    s.ziemia = false;
  } else {
    // toczenie: opór toczenia przeciw ruchowi; opór powietrza (mały przy toczeniu) też działa
    const vh = Math.hypot(vx, vz);
    if (vh > 1e-4) {
      const dec = Math.min(vh / dt, w.naw.crr * G + K_AERO * cd(vh) * vh * vh);
      ax -= (vx / vh) * dec; az -= (vz / vh) * dec;
    }
    s.ziemia = true;
  }
  s.v[0] += ax * dt; s.v[1] += ay * dt; s.v[2] += az * dt;
  s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt;
  let kontakt: Kontakt | null = null;
  if (s.p[1] < R) {
    s.p[1] = R;
    if (s.v[1] < -0.6) { koziol(s, w.naw); kontakt = "murawa"; }
    else { s.v[1] = 0; toczenie(s); }
  } else if (s.ziemia) toczenie(s);
  if (w.bramki !== false) kontakt = bramki(s, dt) ?? kontakt;
  return kontakt;
}

/** Ustawia rotację toczenia bez poślizgu (zachowuje rotację wokół osi pionowej — podkręcenie wygasa). */
function toczenie(s: StanPilki) { s.w[0] = s.v[2] / R; s.w[1] *= 0.97; s.w[2] = -s.v[0] / R; }

/** Kozioł: składowa normalna × e; styczna — impuls tarcia w stronę toczenia bez poślizgu (Cross 2002: piłka po koźle
 *  dąży do toczenia; rotacja wsteczna hamuje, górna przyspiesza). */
function koziol(s: StanPilki, n: Nawierzchnia) {
  const vn = -s.v[1];
  s.v[1] = vn * n.e;
  // prędkość punktu styku: v + ω × (−R ŷ) = (vx + ωz·R, 0, vz − ωx·R)
  const ux = s.v[0] + s.w[2] * R, uz = s.v[2] - s.w[0] * R, u = Math.hypot(ux, uz);
  if (u > 1e-4) {
    // impuls tarcia ograniczony do osiągnięcia toczenia (dla kuli pełnej/powłoki: Δv = 2/5 … 2/3 u; powłoka: 2/5 → 0,4)
    const dv = Math.min(n.mu * (1 + n.e) * vn, 0.4 * u);
    s.v[0] -= (ux / u) * dv; s.v[2] -= (uz / u) * dv;
    // reakcja na rotację (powłoka: I = 2/3 m R² → Δω = 3/2 · Δv / R)
    const k = (1.5 * dv) / R;
    s.w[2] -= (ux / u) * k; s.w[0] += (uz / u) * k;
  }
}

/** Zderzenia z obramowaniem bramek i siatką (obie bramki). */
function bramki(s: StanPilki, dt: number): Kontakt | null {
  const ax = Math.abs(s.p[0]);
  if (ax < XB - 1.0 || ax > XB + BRAMKA.glebokosc + 1.4) return null;
  const sx = Math.sign(s.p[0]) || 1, cxS = sx * (XB + RS);
  let k: Kontakt | null = null;
  // słupki: walce pionowe w (±(XB+RS), ±(ZB+RS)), do wysokości poprzeczki
  for (const sz of [-1, 1]) {
    if (s.p[1] > BRAMKA.wys + BRAMKA.slupek + R) break;
    const dx = s.p[0] - cxS, dz = s.p[2] - sz * (ZB + RS), d = Math.hypot(dx, dz);
    if (d < RS + R && d > 1e-6) { odbij(s, dx / d, 0, dz / d, RS + R - d); k = "slupek"; }
  }
  // poprzeczka: walec poziomy wzdłuż z na wysokości wys + RS
  if (Math.abs(s.p[2]) < ZB + RS) {
    const dx = s.p[0] - cxS, dy = s.p[1] - (BRAMKA.wys + RS), d = Math.hypot(dx, dy);
    if (d < RS + R && d > 1e-6) { odbij(s, dx / d, dy / d, 0, RS + R - d); k = "poprzeczka"; }
  }
  return siatka(s, sx, ax - XB, dt) ?? k;
}

/** SIATKA (MODEL): sprężyna z tłumieniem prostopadle do każdej ściany (tył, boki, dach) — od środka bramki i od zewnątrz
 *  (boczna siatka, piłka na dachu, piłka zza bramki). Liniowa sprężyna → wybrzuszenie ∝ prędkość piłki (½mv² = ½kd²):
 *  ω = 16 rad/s, ζ = 0,9 (krok niejawny, zmierzone): worek ok. 0,75 m przy 30 m/s, 0,47 m przy 20 m/s; odbicie ok. 15% (siatka
 *  „łapie” piłkę). Przy ramie (słupki, poprzeczka, stelaż, ziemia) siatka jest sztywniejsza: piłka odbija się mocniej, worek
 *  płytszy. Krok niejawny (Euler wsteczny) — stabilny przy każdym dt; tylko √ i działania arytmetyczne (determinizm). */
const SIATKA = { om: 16, zeta: 0.9, maks: 1.15, tarcie: 3.0, brzeg: 0.9 } as const;
function siatka(s: StanPilki, sx: number, glab: number, dt: number): Kontakt | null {
  const D = BRAMKA.glebokosc, H = BRAMKA.wys, az = Math.abs(s.p[2]), y = s.p[1];
  // wejście światłem bramki (z boiska za linię, w świetle słupków i pod poprzeczką) / wyjście z powrotem na boisko
  if (s.wBramce !== sx && glab > 0 && glab - sx * s.v[0] * dt <= 0 && az < ZB && y < H) s.wBramce = sx;
  if (s.wBramce === sx && glab < -R) s.wBramce = 0;
  if (glab < -R || glab > D + R + SIATKA.maks || az > ZB + R + SIATKA.maks || y > H + R + SIATKA.maks) return null;
  const sz = Math.sign(s.p[2]) || 1;
  let k: Kontakt | null = null;
  // ściana: oś (0 x, 1 y, 2 z), zwrot wnikania n, głębokość wnikania, odległość punktu od najbliższej krawędzi ściany
  const sciana = (os: 0 | 1 | 2, n: number, pen: number, brzeg: number) => {
    if (pen <= 0) return;
    const e = Math.max(0, 1 - Math.max(0, brzeg) / SIATKA.brzeg), sztyw = 1 + 8 * e * e;
    const kk = SIATKA.om * SIATKA.om * sztyw, c = 2 * SIATKA.zeta * SIATKA.om * Math.sqrt(sztyw);
    const vn = s.v[os] * n, vn2 = (vn - dt * kk * pen) / (1 + dt * c + dt * dt * kk);
    s.v[os] += (vn2 - vn) * n;
    const t = 1 / (1 + SIATKA.tarcie * dt); // tarcie o linki: hamuje ruch wzdłuż ściany
    for (let i = 0; i < 3; i++) if (i !== os) s.v[i] *= t;
    if (pen > SIATKA.maks) { s.p[os] -= n * (pen - SIATKA.maks); if (s.v[os] * n > 0) s.v[os] = 0; }
    k = "siatka";
  };
  const wZasiegu = (a: number, lo: number, hi: number) => a > lo && a < hi;
  if (s.wBramce === sx) { // od środka: tył, boki, dach
    sciana(0, sx, glab - (D - R), Math.min(ZB - az, H - y, y));
    sciana(2, sz, az - (ZB - R), Math.min(glab, D - glab, H - y, y));
    sciana(1, 1, y - (H - R), Math.min(glab, D - glab, ZB - az));
  } else { // od zewnątrz: ściana, przez którą piłka wnika najpłycej
    const kand: [0 | 1 | 2, number, number, number][] = [];
    if (wZasiegu(glab, 0, D) && y < H + R) kand.push([2, -sz, ZB + R - az, Math.min(glab, D - glab, H - y, y)]);
    if (wZasiegu(glab, 0, D) && az < ZB + R) kand.push([1, -1, H + R - y, Math.min(glab, D - glab, ZB - az)]);
    if (az < ZB + R && y < H + R && glab > D - SIATKA.maks) kand.push([0, -sx, D + R - glab, Math.min(ZB - az, H - y, y)]);
    let naj: (typeof kand)[number] | null = null;
    for (const c of kand) if (c[2] > 0 && (!naj || c[2] < naj[2])) naj = c;
    if (naj) sciana(naj[0], naj[1], naj[2], naj[3]);
  }
  return k;
}
function odbij(s: StanPilki, nx: number, ny: number, nz: number, wnik: number) {
  s.p[0] += nx * wnik; s.p[1] += ny * wnik; s.p[2] += nz * wnik;
  const vn = s.v[0] * nx + s.v[1] * ny + s.v[2] * nz;
  if (vn < 0) { const j = (1 + E_SLUPKA) * vn; s.v[0] -= j * nx; s.v[1] -= j * ny; s.v[2] -= j * nz; s.w[0] *= 0.5; s.w[1] *= 0.5; s.w[2] *= 0.5; }
}

/** Symuluje lot/toczenie do czasu T (bez bramek, chyba że `bramki`), zwraca stan końcowy. */
export function symuluj(s0: StanPilki, T: number, w: WarunkiLotu, dt = 1 / 120): StanPilki {
  const s = kopia(s0); const n = Math.max(1, Math.round(T / dt)); const h = T / n;
  for (let i = 0; i < n; i++) krokPilki(s, h, w);
  return s;
}

export interface Celowanie {
  /** punkt startu (piłka przy nodze) i cel [x, y, z] — y celu: wysokość środka piłki */
  start: V3; cel: V3;
  /** czas dojścia do celu [s] — albo prędkość startowa (strzał z silnika), wtedy czas liczony */
  T?: number; v?: number;
  /** rotacja startowa [rad/s] (podkręcenie wokół osi pionowej, rotacja górna/wsteczna) — z silnika (FizykaZagrania) */
  krec?: number; rotacja?: number;
  /** po ziemi (podanie płaskie) — start z murawy, bez składowej pionowej na starcie */
  ziemia?: boolean;
}
/** Wynik celowania: prędkość i rotacja startowa, czas lotu, błąd trafienia w cel [m]. */
export interface WynikCelowania { v: V3; w: V3; T: number; blad: number }

/** Rotacja startowa z opisu zagrania: krec (oś pionowa, + = podkręcenie w lewo patrząc w kierunku lotu), rotacja w płaszczyźnie lotu. */
function rotacjaStartowa(kier: [number, number], krec: number, rot: number): V3 {
  const [dx, dz] = kier; // oś pozioma prostopadła do kierunku: (−dz, 0, dx)·… ; górna rotacja dla lotu +x → ω = (0,0,−) — patrz toczenie
  return [dz * rot, krec, -dx * rot];
}

/** Metoda strzałów: dobiera prędkość startową, żeby piłka (tym samym modelem fizyki) była w celu po czasie T.
 *  Przy podanej prędkości `v` (strzał) dobiera też czas lotu. Stały koszt (≤ 6 × 3 symulacji) — tani nawet w laboratorium. */
export function celuj(c: Celowanie, w: WarunkiLotu): WynikCelowania {
  const dx = c.cel[0] - c.start[0], dz = c.cel[2] - c.start[2], d = Math.max(0.05, Math.hypot(dx, dz));
  const kier: [number, number] = [dx / d, dz / d];
  const wl: WarunkiLotu = { ...w, bramki: false };
  const wrot = rotacjaStartowa(kier, c.krec ?? 0, c.rotacja ?? 0);
  let T = c.T ?? (c.v ? (d / c.v) * 1.12 : c.ziemia ? Math.max(0.5, d / (6 + d * 0.18)) : Math.max(0.7, Math.sqrt(d) * 0.42));
  let wynik: WynikCelowania = { v: [0, 0, 0], w: wrot, T, blad: 1e9 };
  for (let zew = 0; zew < (c.v ? 4 : 1); zew++) {
    // zgadywanie: ruch jednostajny + grawitacja (lot) / liniowe hamowanie (toczenie)
    let v: V3 = c.ziemia
      ? [(dx / T) * 1.25, 0, (dz / T) * 1.25]
      : [dx / T, (c.cel[1] - c.start[1]) / T + 0.5 * G * T, dz / T];
    let blad = 1e9;
    for (let it = 0; it < 7; it++) {
      const s = symuluj({ p: [...c.start], v: [...v], w: [...wrot], ziemia: !!c.ziemia }, T, wl);
      const ex = c.cel[0] - s.p[0], ey = c.ziemia ? 0 : c.cel[1] - s.p[1], ez = c.cel[2] - s.p[2];
      blad = Math.hypot(ex, ey, ez);
      if (blad < 0.03) break;
      // piłka zatrzymała się przed celem (toczenie): mocniej
      const k = c.ziemia && Math.hypot(s.v[0], s.v[2]) < 0.05 ? 1.6 : 1.0;
      v = [v[0] + (ex / T) * k, v[1] + ey / T, v[2] + (ez / T) * k];
    }
    wynik = { v, w: wrot, T, blad };
    if (!c.v) break;
    const sp = Math.hypot(v[0], v[1], v[2]);
    if (Math.abs(sp - c.v) < 0.25) break;
    T *= sp / c.v; // za szybko → dłuższy lot
  }
  return wynik;
}
