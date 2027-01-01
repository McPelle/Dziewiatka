// Powtórka gola z kamery na głowie sędziego głównego („WIDOK SĘDZIEGO”): jego miejsce i bieg z nagrania, wzrok za piłką, obraz lekko szerokokątny
// i ustabilizowany — z biegu zostaje tylko delikatny ślad kroku. Wzór: kamery sędziów z turniejów FIFA 2025–2026 (przy uchu, obraz stabilizowany,
// głównie w powtórkach), w Ekstraklasie od jesieni 2025. Dlatego ujęcie jest tylko w meczach z pełną realizacją telewizyjną (Ekstraklasa, Puchar
// Polski od 1/16, Superpuchar, puchary europejskie, kadra). W niższych ligach takich kamer nie ma — powtórka zostaje bez tego ujęcia.
import { oprawaRozgrywek } from "../../../../src/engine/realizmMeczu/oprawaRozgrywek";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { nowaKlatka, type BuforPowtorki } from "../../../../src/ui/mecz3d/powtorka";
import type { KadrPowtorki, OdcinekUjecia } from "../../../../src/ui/mecz3d/powtorkaKamery";
import { HX } from "../gra/model";
import { dlKroku } from "../gra/ruch";

export const UJECIE_SEDZIEGO = "widokSedziego";
/** Czy na tym meczu sędzia ma kamerę. */
export function kameraSedziego(s: StanGry, m: MeczLive): boolean { try { return oprawaRozgrywek(s, m).realizacja === "tv"; } catch { return false; } }

export interface CialoSedziego { p: [number, number]; v: [number, number]; h: [number, number] }
const LICZB = 6, SEDZIOW = 6;
/** Miejsca sędziów z ostatnich 10 s — w powtórce biegają tak jak w grze (dotąd stali tam, gdzie byli po golu). */
export class ZapisSedziow {
  private F: Float32Array; private nr: Int32Array; private sloty = new Map<string, number>(); private c: CialoSedziego = { p: [0, 0], v: [0, 0], h: [1, 0] };
  constructor(readonly maks = 600) { this.F = new Float32Array(maks * SEDZIOW * LICZB); this.nr = new Int32Array(maks * SEDZIOW).fill(-1); }
  zapisz(t: number, id: string, c: { p: ArrayLike<number>; v: ArrayLike<number>; h: ArrayLike<number> }) {
    let s = this.sloty.get(id); if (s === undefined) { if (this.sloty.size >= SEDZIOW) return; this.sloty.set(id, (s = this.sloty.size)); }
    const n = Math.round(t * 60), i = (n % this.maks) * SEDZIOW + s, f = i * LICZB; this.nr[i] = n; for (let j = 0; j < 2; j++) { this.F[f + j] = c.p[j]; this.F[f + 2 + j] = c.v[j]; this.F[f + 4 + j] = c.h[j]; }
  }
  /** Stan z chwili `t` (między klatkami — średnia ważona); obiekt jest wspólny. */
  odczyt(id: string, t: number): CialoSedziego | null {
    const s = this.sloty.get(id); if (s === undefined || t < 0) return null; const x = t * 60 + 0.02, n = Math.floor(x), u = x - n, i = (n % this.maks) * SEDZIOW + s; if (this.nr[i] !== n) return null;
    const k = ((n + 1) % this.maks) * SEDZIOW + s, a = i * LICZB, b = this.nr[k] === n + 1 ? k * LICZB : a, F = this.F, w = (j: number) => F[a + j] + (F[b + j] - F[a + j]) * u, c = this.c;
    c.p[0] = w(0); c.p[1] = w(1); c.v[0] = w(2); c.v[1] = w(3); const hx = w(4), hz = w(5), d = Math.hypot(hx, hz) || 1; c.h[0] = hx / d; c.h[1] = hz / d; return c;
  }
}

/** Wygładzenie w obie strony (jak stabilizacja obrazu, która zna następne klatki): krzywa Gaussa, `sig` w klatkach. */
function gladz(a: Float64Array, sig: number) {
  const r = Math.ceil(sig * 3), w: number[] = []; let suma = 0; for (let k = -r; k <= r; k++) { const q = Math.exp(-(k * k) / (2 * sig * sig)); w.push(q); suma += q; }
  const o = a.slice(), n = a.length; for (let i = 0; i < n; i++) { let q = 0; for (let k = -r; k <= r; k++) q += w[k + r] * o[Math.max(0, Math.min(n - 1, i + k))]; a[i] = q / suma; }
}

export interface Widok { kadr(i: number): KadrPowtorki & { rol: number } }
const WYS_OCZU = 1.74, /** im dalej do bramki, tym węższy kąt — bramka nie może być kropką */ kat = (d: number) => Math.max(36, Math.min(50, 1150 / Math.max(1, d))), OBROT_MAX = 5.5 / 60;

/** Dokłada ujęcie sędziego do planu powtórki (po ujęciu zza strzelca) i liczy z góry całą drogę kamery. `null` — bez ujęcia. */
export function widokSedziego(plan: OdcinekUjecia[], w: { s: StanGry; m: MeczLive; bufor: BuforPowtorki; sedzia: (t: number) => CialoSedziego | null; f: number; pierwszy: number; ostatni: number; strzal: number; gol: number; ciala: Iterable<string>; zawsze?: boolean }): Widok | null {
  if (!plan.length || !(w.zawsze || kameraSedziego(w.s, w.m))) return null;
  const kl = nowaKlatka(w.bufor), od = Math.max(w.pierwszy, w.strzal - 80), d = Math.min(w.ostatni, w.gol + 42), a = Math.max(w.pierwszy, od - 30), b = Math.min(w.ostatni, d + 20), n = b - a + 1; if (d - od < 40) return null;
  const X = new Float64Array(n), Z = new Float64Array(n), YAW = new Float64Array(n), PIT = new Float64Array(n), FAZ = new Float64Array(n), V = new Float64Array(n), PX = new Float64Array(n), PY = new Float64Array(n), PZ = new Float64Array(n);
  for (let i = 0; i < n; i++) { w.bufor.odczyt(a + i, kl); const c = w.sedzia(kl.t); if (!c) return null; X[i] = c.p[0] * w.f; Z[i] = c.p[1] * w.f; V[i] = Math.hypot(c.v[0], c.v[1]); PX[i] = kl.pilka[0]; PY[i] = kl.pilka[1]; PZ[i] = kl.pilka[2]; FAZ[i] = i ? FAZ[i - 1] + V[i] / 60 / dlKroku(Math.max(0.8, V[i]), 182) : 0; }
  // ktoś stoi tuż przed sędzią i zasłania strzał: sędzia wychyla się krok w bok (jak na boisku), jedno przesunięcie na całe ujęcie
  const iS = Math.min(n - 1, Math.max(0, w.strzal - a)), iG = Math.min(n - 1, Math.max(iS, w.gol - a)); let bx = 0, bz = 0;
  { const lx = PX[iS] - X[iS], lz = PZ[iS] - Z[iS], L = Math.hypot(lx, lz) || 1, nx = -lz / L, nz = lx / L; let naj = -1e9; for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) { let zasl = 0; for (let i = Math.max(0, iS - 24); i <= iG; i += 6) { w.bufor.odczyt(a + i, kl); const x = X[i] + nx * o, z = Z[i] + nz * o, dx = PX[i] - x, dz = PZ[i] - z, D = Math.hypot(dx, dz) || 1;
      for (const id of w.ciala) { const q = kl.cialo(id); if (!q) continue; const ex = q[0] - x, ez = q[2] - z, wz = (ex * dx + ez * dz) / D, bok = Math.abs(ex * dz - ez * dx) / D; if (wz > 0 && wz < Math.min(9, D - 1.2) && bok < 0.45) zasl += (0.45 - bok) * (2.5 / Math.max(0.6, wz)); if (Math.hypot(ex, ez) < 0.7) zasl += 0.6; } }
    const oc = -zasl - Math.abs(o) * 0.12; if (oc > naj) { naj = oc; bx = nx * o; bz = nz * o; } } }
  if (!w.zawsze) { const xr = Math.sign(PX[iG] || 1) * HX; if (Math.hypot(PX[iS] - X[iS], PZ[iS] - Z[iS]) > 24 || Math.hypot(xr - X[iS], Z[iS]) > 34) return null; } // sędzia daleko od akcji (kontra, strzał z daleka): zostaje kamera przy słupku
  // wzrok: piłka, z ograniczoną szybkością obrotu głowy; potem wygładzenie całej drogi
  let y = 0, vy = 0, p = 0, vp = 0; for (let i = 0; i < n; i++) { X[i] += bx; Z[i] += bz; const dx = PX[i] - X[i], dz = PZ[i] - Z[i], D = Math.hypot(dx, dz), cy = Math.atan2(dx, dz), cp = Math.max(-0.42, Math.min(0.3, Math.atan2(PY[i] + 0.35 - WYS_OCZU, Math.max(1.5, D))));
    if (!i) { y = cy; p = cp; } else { let e = cy - y; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; vy += (e * 100 - vy * 20) / 60; vy = Math.max(-OBROT_MAX * 60, Math.min(OBROT_MAX * 60, vy)); y += vy / 60; vp += ((cp - p) * 81 - vp * 18) / 60; p += vp / 60; } YAW[i] = y; PIT[i] = p; }
  gladz(X, 5); gladz(Z, 5); gladz(YAW, 4); gladz(PIT, 5); gladz(V, 10);
  const xB = Math.sign(PX[iG] || 1) * HX, fov = kat(Math.hypot(xB - X[iS], Z[iS]));
  plan.splice(1, 0, { uj: UJECIE_SEDZIEGO as OdcinekUjecia["uj"], od, do: d, tempo: 0.9, wolno: 0.5, klucz: w.strzal });
  return { kadr(i) {
    const x = Math.max(0, Math.min(n - 1.001, i - a)), j = Math.floor(x), u = x - j, q = (t: Float64Array) => t[j] + ((t[j + 1] ?? t[j]) - t[j]) * u, sila = Math.min(1, q(V) / 5), fz = q(FAZ) * 2 * Math.PI, ya = q(YAW), pi = q(PIT) + Math.sin(fz * 2 + 0.6) * 0.0026 * sila, bok = Math.sin(fz) * 0.011 * sila;
    const poz: [number, number, number] = [q(X) + Math.cos(ya) * bok, WYS_OCZU - Math.cos(fz * 2) * 0.014 * sila, q(Z) - Math.sin(ya) * bok], c = Math.cos(pi);
    return { poz, cel: [poz[0] + Math.sin(ya) * c * 10, poz[1] + Math.sin(pi) * 10, poz[2] + Math.cos(ya) * c * 10], fov, rol: Math.sin(fz + 0.4) * 0.006 * sila };
  } };
}
