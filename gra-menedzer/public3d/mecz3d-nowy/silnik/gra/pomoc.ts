// POMOCNICZA MATEMATYKA hali i plaży: lot piłki, rama i siatka bramki, celowanie metodą strzałów, ruch tułowia z ograniczonym szarpnięciem,
// czas dobiegu, geometria torów. SAME WZORY — każda liczba (opór, odbicie, przyspieszenie…) przychodzi z fizyki dyscypliny
// (futsal/fizyka.ts, plaza/fizyka.ts), więc zmiana jednej dyscypliny nie rusza drugiej ani gry 11 × 11.
import { obrocKu } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { R, type StanPilki, type V3 } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { H, kl, lin, type Cialo, type P2 } from "./model";
import type { Akcja, Zaw } from "./stan";
import type { Strona } from "../../../../src/ui/mecz3d/rdzen/ciala";

// ——— piłka ———
/** Powietrze: k = ½ρA/m, opór przed kryzysem i po nim, siła Magnusa, wygasanie rotacji [1/s]. */
export interface Powietrze { cdWolna: number; cdSzybka: number; vKryzys: number; szerKryzys: number; clNach: number; clMax: number; wygRot: number; g: number }
/** ½ρA/m dla piłki o obwodzie [m] i masie [kg]. */
export const kPowietrza = (obwod: number, masa: number) => { const r = obwod / (2 * Math.PI); return (0.5 * 1.225 * Math.PI * r * r) / masa; };
/** Przyspieszenie w locie: ciężar, opór z kryzysem oporu, Magnus (ω × v); wiatr przesuwa powietrze. */
export function wLocie(s: StanPilki, P: Powietrze, k: number, wiatr: P2, a: V3) {
  const rx = s.v[0] - wiatr[0], ry = s.v[1], rz = s.v[2] - wiatr[1], v = Math.sqrt(rx * rx + ry * ry + rz * rz); a[0] = a[2] = 0; a[1] = -P.g; if (v < 0.05) return;
  const t = kl((v - P.vKryzys + P.szerKryzys) / (2 * P.szerKryzys), 0, 1), op = k * (P.cdWolna + (P.cdSzybka - P.cdWolna) * t * t * (3 - 2 * t)) * v; a[0] -= op * rx; a[1] -= op * ry; a[2] -= op * rz;
  const [ox, oy, oz] = s.w, cx = oy * rz - oz * ry, cy = oz * rx - ox * rz, cz = ox * ry - oy * rx, cn = Math.sqrt(cx * cx + cy * cy + cz * cz), om = Math.sqrt(ox * ox + oy * oy + oz * oz);
  if (cn > 1e-6 && om > 0.1) { const m = (k * Math.min(P.clMax, (P.clNach * R * om) / v) * v * v) / cn; a[0] += m * cx; a[1] += m * cy; a[2] += m * cz; }
}
/** Opór powietrza przy toczeniu [m/s²]. */
export const oporToczenia = (P: Powietrze, k: number, v: number) => { const t = kl((v - P.vKryzys + P.szerKryzys) / (2 * P.szerKryzys), 0, 1); return k * (P.cdWolna + (P.cdSzybka - P.cdWolna) * t * t * (3 - 2 * t)) * v * v; };
/** Tarcie przy koźle: zmienia prędkość styczną i rotację w stronę toczenia bez poślizgu. `vn` — prędkość uderzenia, `e` — odbicie, `mu` — tarcie. */
export function tarcieKozla(s: StanPilki, vn: number, e: number, mu: number) {
  const ux = s.v[0] + s.w[2] * R, uz = s.v[2] - s.w[0] * R, u = Math.hypot(ux, uz); if (u < 1e-4) return;
  const dv = Math.min(mu * (1 + e) * vn, 0.4 * u), k = (1.5 * dv) / R; s.v[0] -= (ux / u) * dv; s.v[2] -= (uz / u) * dv; s.w[2] -= (ux / u) * k; s.w[0] += (uz / u) * k;
}
export const rotacjaToczenia = (s: StanPilki, wokolPionu = 0.97) => { s.w[0] = s.v[2] / R; s.w[1] *= wokolPionu; s.w[2] = -s.v[0] / R; };

/** Bramka: połowa rozstawu słupków, połowa szerokości słupka, wysokość, głębokość; odbicie od ramy; siatka jak sprężyna z tłumieniem. */
export interface Bramka { x: number; z: number; rs: number; wys: number; glab: number; e: number; siatka: { om: number; zeta: number; maks: number; tarcie: number; brzeg: number } }
function odRamy(s: StanPilki, nx: number, ny: number, nz: number, wnik: number, e: number) {
  s.p[0] += nx * wnik; s.p[1] += ny * wnik; s.p[2] += nz * wnik; const vn = s.v[0] * nx + s.v[1] * ny + s.v[2] * nz; if (vn >= 0) return;
  const j = (1 + e) * vn; s.v[0] -= j * nx; s.v[1] -= j * ny; s.v[2] -= j * nz; s.w[0] *= 0.5; s.w[1] *= 0.5; s.w[2] *= 0.5;
}
/** Słupki, poprzeczka i siatka obu bramek. */
export function bramkaPilka(s: StanPilki, dt: number, B: Bramka): "slupek" | "poprzeczka" | "siatka" | null {
  const ax = Math.abs(s.p[0]); if (ax < B.x - 1 || ax > B.x + B.glab + 1.4) return null; const sx = Math.sign(s.p[0]) || 1, cx = sx * (B.x + B.rs); let k: "slupek" | "poprzeczka" | "siatka" | null = null;
  if (s.p[1] <= B.wys + 2 * B.rs + R) for (const sz of [-1, 1]) { const dx = s.p[0] - cx, dz = s.p[2] - sz * (B.z + B.rs), d = Math.hypot(dx, dz); if (d < B.rs + R && d > 1e-6) { odRamy(s, dx / d, 0, dz / d, B.rs + R - d, B.e); k = "slupek"; } }
  if (Math.abs(s.p[2]) < B.z + B.rs) { const dx = s.p[0] - cx, dy = s.p[1] - (B.wys + B.rs), d = Math.hypot(dx, dy); if (d < B.rs + R && d > 1e-6) { odRamy(s, dx / d, dy / d, 0, B.rs + R - d, B.e); k = "poprzeczka"; } }
  const S = B.siatka, D = B.glab, Y = B.wys, glab = ax - B.x, az = Math.abs(s.p[2]), y = s.p[1];
  if (s.wBramce !== sx && glab > 0 && glab - sx * s.v[0] * dt <= 0 && az < B.z && y < Y) s.wBramce = sx; if (s.wBramce === sx && glab < -R) s.wBramce = 0;
  if (glab < -R || glab > D + R + S.maks || az > B.z + R + S.maks || y > Y + R + S.maks) return k; const sz = Math.sign(s.p[2]) || 1; let siec = false;
  const sciana = (os: 0 | 1 | 2, n: number, pen: number, brzeg: number) => { if (pen <= 0) return; const e = Math.max(0, 1 - Math.max(0, brzeg) / S.brzeg), sz_ = 1 + 8 * e * e, kk = S.om * S.om * sz_, c = 2 * S.zeta * S.om * Math.sqrt(sz_), vn = s.v[os] * n; s.v[os] += ((vn - dt * kk * pen) / (1 + dt * c + dt * dt * kk) - vn) * n; const t = 1 / (1 + S.tarcie * dt); for (let i = 0; i < 3; i++) if (i !== os) s.v[i] *= t; if (pen > S.maks) { s.p[os] -= n * (pen - S.maks); if (s.v[os] * n > 0) s.v[os] = 0; } siec = true; };
  if (s.wBramce === sx) { sciana(0, sx, glab - (D - R), Math.min(B.z - az, Y - y, y)); sciana(2, sz, az - (B.z - R), Math.min(glab, D - glab, Y - y, y)); sciana(1, 1, y - (Y - R), Math.min(glab, D - glab, B.z - az)); }
  else { let naj: [0 | 1 | 2, number, number, number] | null = null; const w = (q: [0 | 1 | 2, number, number, number]) => { if (q[2] > 0 && (!naj || q[2] < naj[2])) naj = q; };
    if (glab > 0 && glab < D && y < Y + R) w([2, -sz, B.z + R - az, Math.min(glab, D - glab, Y - y, y)]); if (glab > 0 && glab < D && az < B.z + R) w([1, -1, Y + R - y, Math.min(glab, D - glab, B.z - az)]); if (az < B.z + R && y < Y + R && glab > D - S.maks) w([0, -sx, D + R - glab, Math.min(B.z - az, Y - y, y)]); if (naj) sciana(...(naj as [0 | 1 | 2, number, number, number])); }
  return siec ? "siatka" : k;
}
/** Dobiera prędkość startową, żeby piłka — tym samym krokiem fizyki — była w celu po czasie T (albo z prędkością `v`, wtedy liczy też czas). */
export function wymierz(krok: (s: StanPilki, dt: number) => unknown, start: V3, cel: V3, o: { T?: number; v?: number; /** rotacja wokół pionu i w płaszczyźnie lotu [rad/s] */ krec?: number; rotacja?: number }): { v: V3; w: V3; T: number } {
  const dx = cel[0] - start[0], dz = cel[2] - start[2], d = Math.max(0.05, H(dx, dz)), rot = o.rotacja ?? 0, w: V3 = [(dz / d) * rot, o.krec ?? 0, (-dx / d) * rot]; let T = o.T ?? (d / (o.v ?? 15)) * 1.12, v: V3 = [0, 0, 0];
  for (let z = 0; z < (o.v ? 4 : 1); z++) { v = [dx / T, (cel[1] - start[1]) / T + 4.903 * T, dz / T]; const n = Math.max(1, Math.round(T * 100)), h = T / n;
    for (let i = 0; i < 6; i++) { const s: StanPilki = { p: [start[0], start[1], start[2]], v: [v[0], v[1], v[2]], w: [w[0], w[1], w[2]], ziemia: false }; for (let j = 0; j < n; j++) krok(s, h); const ex = cel[0] - s.p[0], ey = cel[1] - s.p[1], ez = cel[2] - s.p[2]; if (H(ex, ey, ez) < 0.04) break; v = [v[0] + ex / T, v[1] + ey / T, v[2] + ez / T]; }
    if (!o.v) break; const sp = H(v[0], v[1], v[2]); if (Math.abs(sp - o.v) < 0.3) break; T *= sp / o.v; }
  return { v, w, T };
}

// ——— ciało ———
/** Jak rusza się ciało na danym podłożu. Pary: przy spokojnym przesuwaniu się → w pojedynku i sprincie. */
export interface Ruch {
  /** możliwości z umiejętności 30 → 95: prędkość [m/s], rozpęd i skręt [m/s²] */ v: P2; a: P2; bok: P2;
  /** hamowanie [m/s²] */ ham: P2; /** spokojny rozpęd i skręt [m/s²] */ spRozped: number; spSkret: number; /** jak szybko ciało goni polecenie [1/s], narastanie siły [m/s³] */ goni: P2; szarp: P2;
  /** ile rozpędu zostaje przy pełnej prędkości, o ile zwrotniej w wolnym ruchu */ rozpedSzybko: number; skretWolno: number; /** żywsza reakcja na palec */ palec: number; /** obrót tułowia za biegiem [1/s] i na m/s */ obrot: P2;
  /** zmęczenie na sekundę gry: sprint, bieg, trucht, odpoczynek; ile zabiera prędkości i rozpędu */ zmecz: [number, number, number, number]; zmV: number; zmA: number; /** promień tułowia [m], wyskok [m/s] */ promien: number; skok: P2;
}
const um = (a: number) => kl((a - 30) / 65, 0, 1.05);
/** Ciało zawodnika przeliczone na to podłoże (te same umiejętności dają na piasku co innego niż na parkiecie). */
export function cialoNa(c: Cialo, u: { szyb: number; przysp: number; zwin: number }, br: boolean, K: Ruch) { const m = kl((c.masa - 75) / 25, -0.6, 0.6); c.vMax = lin(K.v[0], K.v[1], um(u.szyb)) * (br ? 0.94 : 1); c.aMax = lin(K.a[0], K.a[1], um(u.przysp)) * (1 - 0.16 * m); c.aBok = lin(K.bok[0], K.bok[1], um(u.zwin)) * (1 - 0.12 * m); }
/** Nowa prędkość po czasie dt: chce biec do (dx, dy) z prędkością cv, wyhamować przed celem; siła narasta, skręt kosztuje. */
export function rozpedz(v: P2, a: P2, c: Cialo, dx: number, dy: number, cv: number, dt: number, pil: number, palec: boolean, K: Ruch) {
  const p = kl(pil, 0, 1), vM = c.vMax * (1 - K.zmV * c.zmecz), aM = c.aMax * (1 - K.zmA * c.zmecz), q = palec ? K.palec : 1, d = H(dx, dy), ham = lin(K.ham[0], K.ham[1], p), prz = lin(K.spRozped, aM, p) * q, bok = lin(K.spSkret, c.aBok, p) * q, om = lin(K.goni[0], K.goni[1], palec ? 1 : p) * (palec ? 1.15 : 1), J = lin(K.szarp[0], K.szarp[1], palec ? 1 : p) * (palec ? 1.35 : 1);
  const vc = Math.min(cv, vM, Math.sqrt(1.5 * ham * Math.max(0, d - 0.05))), tx = d > 1e-3 ? (dx / d) * vc : 0, ty = d > 1e-3 ? (dy / d) * vc : 0; let ax = (tx - v[0]) * om, ay = (ty - v[1]) * om; const s = H(v[0], v[1]);
  if (s > 0.4) { const ux = v[0] / s, uy = v[1] / s, zw = 1 + K.skretWolno * (1 - s / vM), al = kl(ax * ux + ay * uy, -ham, prz * (1 - (1 - K.rozpedSzybko) * (s / vM))), ab = kl(-ax * uy + ay * ux, -bok * zw, bok * zw); ax = al * ux - ab * uy; ay = al * uy + ab * ux; } else { const n = H(ax, ay); if (n > prz) { ax *= prz / n; ay *= prz / n; } }
  let jx = ax - a[0], jy = ay - a[1]; const j = H(jx, jy), m = J * dt; if (j > m) { jx *= m / j; jy *= m / j; } a[0] += jx; a[1] += jy; v[0] += a[0] * dt; v[1] += a[1] * dt; const w = H(v[0], v[1]); if (w > vM) { v[0] *= vM / w; v[1] *= vM / w; } if (w < 0.06 && vc === 0) v[0] = v[1] = a[0] = a[1] = 0;
}
interface Osoba { c: Cialo; ruch?: { v: P2; a: P2 } }
/** Krok ciała: rozpęd, przesunięcie, obrót tułowia za biegiem, wyskok, dystans i zmęczenie. `skala` — ile minut zegara mija w minucie gry. */
export function krokTulowia(z: Osoba, dt: number, pil: number, palec: boolean, K: Ruch, skala: number) {
  const c = z.c, r = (z.ruch ??= { v: [0, 0], a: [0, 0] }); rozpedz(c.v, r.a, c, c.cel[0] - c.p[0], c.cel[1] - c.p[1], c.blok > 0 ? 0 : c.celV, dt, pil, palec, K); if (c.blok > 0) c.blok -= dt; r.v[0] = c.v[0]; r.v[1] = c.v[1]; przesun(c, dt, K, skala);
}
/** Samo przesunięcie z obecną prędkością (wślizg, rzut bramkarza, upadek). */
export function przesun(c: Cialo, dt: number, K: Ruch, skala: number) {
  const s = H(c.v[0], c.v[1]); c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt; c.dystans += s * dt; if (s > c.vSzczyt) c.vSzczyt = s; if (s > 5) c.dystWys += s * dt; if (!c.wSprincie && s > 6.2) { c.wSprincie = true; c.sprinty++; } else if (c.wSprincie && s < 5.4) c.wSprincie = false;
  if (s > 0.4) obrocKu(c, c.v[0] / s, c.v[1] / s, kl(dt * (K.obrot[0] + s * K.obrot[1]), 0, 1)); if (c.y > 0 || c.vy > 0) { c.vy -= 9.81 * dt; c.y += c.vy * dt; if (c.y <= 0) c.y = c.vy = 0; }
  const p = c.vMax || 8; c.zmecz = kl(c.zmecz + dt * skala * (s > 0.78 * p ? K.zmecz[0] : s > 0.55 * p ? K.zmecz[1] : s > 0.28 * p ? K.zmecz[2] : -K.zmecz[3]), 0, 1);
}
/** Gdzie zawodnik będzie za `tau` sekund, biegnąc w stronę (ux, uy) — tym samym ruchem, którym naprawdę biega. */
export function gdzieBedzie(z: Osoba, ux: number, uy: number, cv: number, tau: number, pil: number, palec: boolean, K: Ruch): { p: P2; v: P2 } { const v: P2 = [z.c.v[0], z.c.v[1]], a: P2 = z.ruch ? [z.ruch.a[0], z.ruch.a[1]] : [0, 0], n = Math.max(2, Math.ceil(tau / 0.05)), dt = tau / n, p: P2 = [z.c.p[0], z.c.p[1]]; for (let i = 0; i < n; i++) { rozpedz(v, a, z.c, ux * 12, uy * 12, cv, dt, pil, palec, K); p[0] += v[0] * dt; p[1] += v[1] * dt; } return { p, v }; }
/** Czas dobiegu [s] z obecnej prędkości (wzór zamknięty, zgodny z `rozpedz`). */
export function czasNa(c: Cialo, x: number, y: number, reakcja: number, K: Ruch): number {
  const dx = x - c.p[0], dy = y - c.p[1], d = H(dx, dy); if (d < 0.15) return reakcja * 0.5; const wz = (c.v[0] * dx + c.v[1] * dy) / d, po = Math.abs(c.v[0] * dy - c.v[1] * dx) / d, vm = c.vMax * (1 - K.zmV * c.zmecz) * 0.97, a = Math.max(1.4, c.aMax * (1 - K.zmA * c.zmecz) * 0.74), v0 = kl(wz, 0, vm), wst = wz < 0 ? -wz / (K.ham[1] * 0.8) : 0, sa = (vm * vm - v0 * v0) / (2 * a), dd = d + (wz < 0 ? (wz * wz) / (2 * K.ham[1]) : 0);
  return reakcja + wst + (po / (c.aBok * 1.7)) * 0.55 + Math.max(0, c.blok) + (dd <= sa ? (Math.sqrt(v0 * v0 + 2 * a * dd) - v0) / a : (vm - v0) / a + (dd - sa) / vm);
}
/** Miękkie zderzenia tułowi: rozsunięcie i ograniczone pchnięcie (ważone masą i siłą). Zwraca pary, które wpadły na siebie mocniej niż `prog` [m/s]. */
export function zderzenia(l: Cialo[], dt: number, promien: number, prog: number): { a: string; b: string; dv: number; wygral: string }[] {
  const D = promien * 2, w: { a: string; b: string; dv: number; wygral: string }[] = [], m = 17 * dt; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1]; if (dx > D || dx < -D || dy > D || dy < -D) continue; const d = H(dx, dy); if (d >= D || d < 1e-4) continue;
    const nx = dx / d, ny = dy / d, wa = 1 / (a.masa * (0.6 + 0.8 * a.krzepa)), wb = 1 / (b.masa * (0.6 + 0.8 * b.krzepa)), ws = wa + wb, g = D - d; a.p[0] -= (nx * g * wa) / ws; a.p[1] -= (ny * g * wa) / ws; b.p[0] += (nx * g * wb) / ws; b.p[1] += (ny * g * wb) / ws; const vn = (b.v[0] - a.v[0]) * nx + (b.v[1] - a.v[1]) * ny; if (vn >= 0) continue;
    const pa = Math.min(m, (-1.15 * vn * wa) / ws), pb = Math.min(m, (-1.15 * vn * wb) / ws); a.v[0] -= pa * nx; a.v[1] -= pa * ny; b.v[0] += pb * nx; b.v[1] += pb * ny; if (-vn > prog && a.sd !== b.sd) w.push({ a: a.id, b: b.id, dv: -vn, wygral: wa < wb ? a.id : b.id }); } return w;
}

/** Karny w hali i na plaży: bramkarz rzuca się w jedną stronę już przy strzale (gracz wybiera ją gałką), rzadziej czeka pośrodku. Gdy wynik jest w zapisie rozgrywek, strona się z nim zgadza. MODEL częstości: jak w silniku 11 na 11. */
export function zgadujeStrone(g: { czl: Strona | null; wyborBr: -1 | 0 | 1; losStrzalu: string | null; los: { n(): number } }, sd: Strona, tz: number): -1 | 0 | 1 {
  if (g.czl === sd && g.wyborBr) return g.wyborBr; const s = tz > 0 ? 1 : -1; return g.losStrzalu === "gol" ? (g.los.n() < 0.7 ? (-s as 1 | -1) : 0) : g.losStrzalu === "obrona" ? s : g.los.n() < 0.86 ? (g.los.n() < 0.5 ? 1 : -1) : 0;
}
/** Seria karnych: drużyny czekają objęte ramionami — odstęp w rzędzie [m], bark przy barku. */ export const ODSTEP_SERII = 0.6;

// ——— geometria ———
/** Odległość punktu (px, pz) od odcinka A→B i miejsce rzutu na nim (0..1). */
export function odOdcinka(px: number, pz: number, ax: number, az: number, bx: number, bz: number): { d: number; s: number } { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-6, s = kl(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1); return { d: H(px - ax - dx * s, pz - az - dz * s), s }; }
/** Za ile sekund piłka będzie najbliżej zawodnika i jak blisko (przy obecnych prędkościach). */
export function najblizej(b: StanPilki, c: Cialo): { t: number; d: number } { const rx = b.p[0] - c.p[0], rz = b.p[2] - c.p[1], wx = b.v[0] - c.v[0], wz = b.v[2] - c.v[1], w2 = wx * wx + wz * wz, t = w2 > 0.2 ? Math.max(0, -(rx * wx + rz * wz) / w2) : 0; return { t, d: H(rx + wx * t, rz + wz * t) }; }
/** Noga po tej stronie ciała, z której nadchodzi piłka. */
export function noga(b: StanPilki, c: Cialo, lewa: boolean): "l" | "r" { const s = najblizej(b, c), x = b.p[0] + b.v[0] * s.t - c.p[0] - c.v[0] * s.t, y = b.p[2] + b.v[2] * s.t - c.p[1] - c.v[1] * s.t, l = x * c.h[1] - y * c.h[0]; return Math.abs(l) < 0.12 ? (lewa ? "l" : "r") : l > 0 ? "l" : "r"; }
/** W biegu omija innych, zamiast na nich wpadać (oprócz tego, na kogo naciska). `szer` — ile miejsca zostawia [m]. */
export function omin(c: Cialo, inni: { c: Cialo; poza: boolean }[], pomin: Cialo | null, szer: number) {
  const v = H(c.v[0], c.v[1]), dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], d = H(dx, dz); if (v < 1 || d < 0.7 || c.celV < 1) return; const ux = dx / d, uz = dz / d, zas = Math.min(2.6, 1 + v * 0.35, d); let naj = zas, s = 0;
  for (const { c: q, poza } of inni) { if (q === c || poza || q === pomin) continue; const px = q.p[0] - c.p[0], pz = q.p[1] - c.p[1]; if (px > zas || px < -zas || pz > zas || pz < -zas) continue; const wz = px * ux + pz * uz, bok = px * uz - pz * ux; if (wz < 0.05 || wz > naj || Math.abs(bok) > szer || (c.v[0] - q.v[0]) * ux + (c.v[1] - q.v[1]) * uz < 0.4) continue; naj = wz; s = bok > 0 ? -1 : 1; }
  if (s) { const k = 0.75 * (1 - (0.6 * naj) / zas); c.cel = [c.p[0] + (ux + uz * s * k) * 6, c.p[1] + (uz - ux * s * k) * 6]; }
}

// ——— wślizg ———
/** Ślizg ciała po podłożu: tarcie, czas kładzenia się i wstawania [s], prędkość, przy której zaczyna wstawać [m/s], najdłuższy ślizg [s]. */
export interface Slizg { mi: number; klad: number; wstaje: number; prog: number; maks: number }
/** Akcja wślizgu: droga i czas wynikają z prędkości i tarcia (v² / 2μg), nie z klipu. `bok` — po której stronie jest piłka (> 0 z prawej). */
export function akcjaSlizgu(v: number, S: Slizg, bok: number, lewa: boolean, blok = false): Extract<Akcja, { r: "wslizg" }> { const hamuje = S.mi * 9.81, stop = S.klad + kl((v - S.prog) / hamuje, 0.18, S.maks); return { r: "wslizg", t: 0, koniec: stop + S.wstaje, v, zrobione: false, lezy: S.klad, tv: S.klad, stop, hamuje, noga: bok > 0.15 ? "r" : bok < -0.15 ? "l" : lewa ? "l" : "r", ...(blok ? { blok } : {}) }; }
/** Prędkość w ślizgu w chwili akcji: rozpęd, tarcie, dohamowanie przy wstawaniu. */
export const vSlizgu = (a: Extract<Akcja, { r: "wslizg" }>) => { const x = Math.max(0, a.v - a.hamuje * Math.max(0, Math.min(a.t, a.stop) - a.tv)); return a.t < a.stop ? x : x * kl(1 - (a.t - a.stop) / 0.4, 0, 1); };
/** Odległość piłki od wyciągniętego ciała leżącego (od barków do stopy). */
export const odLezacego = (bx: number, bz: number, c: Cialo) => odOdcinka(bx, bz, c.p[0] - c.h[0] * 0.4, c.p[1] - c.h[1] * 0.4, c.p[0] + c.h[0] * 0.9, c.p[1] + c.h[1] * 0.9).d;
/** Spóźniony wślizg trafił w nogi: ślizgający się traci prędkość na rywalu i później wstaje, a rywal leci dalej własnym pędem — pada za nim, nie na nim. */
export function pozniSlizg(z: Zaw, o: Zaw) {
  const a = z.a; if (a?.r !== "wslizg") return; const v = vSlizgu(a), wst = a.koniec - a.stop; a.pozny = true; a.v = v * 0.55; a.tv = a.t; a.stop = a.t + kl((a.v - 0.8) / a.hamuje, 0.12, 0.6); a.koniec = a.stop + wst + 0.25;
  if (o.a?.r !== "upadek") return; const c = o.c, vo = H(c.v[0], c.v[1]), s = kl(vo, 3.2, 6.5) * 0.95, dx = vo > 0.6 ? c.v[0] / vo : c.h[0], dz = vo > 0.6 ? c.v[1] / vo : c.h[1], zg = Math.max(0, dx * z.c.h[0] + dz * z.c.h[1]) * 0.9; o.a.vx = dx * s + z.c.h[0] * zg; o.a.vz = dz * s + z.c.h[1] * zg; // podcięty od przodu przelatuje nad leżącym, od tyłu i z boku leci razem z pchnięciem
}
/** Lot po podcięciu: pęd gaśnie w 0,7 s (najpierw w powietrzu, potem na podłożu). Zwraca true, gdy jeszcze leci. */
export function leciPoPodcieciu(z: Zaw): boolean { const a = z.a; if (a?.r !== "upadek" || a.vx === undefined || a.t > 0.7) return false; const q = 1 - a.t / 0.7, c = z.c; c.v = [a.vx * q, a.vz! * q]; c.cel = [c.p[0] + a.vx, c.p[1] + a.vz!]; c.celV = H(c.v[0], c.v[1]); return true; }
/** Wstając po spóźnionym wślizgu odsuwa się od leżącego rywala, zamiast wstawać przez niego. */
export function odLezacegoRywala(z: Zaw, wszyscy: readonly Zaw[]) {
  const a = z.a, c = z.c; if (a?.r !== "wslizg" || !a.pozny || a.t < a.stop - 0.1) return; for (const o of wszyscy) { if (o.sd === z.sd || o.a?.r !== "upadek") continue; const dx = c.p[0] - o.c.p[0], dz = c.p[1] - o.c.p[1], d = H(dx, dz); if (d > 1.25) continue; const n = d || 1, v = 1.7 * (1 - d / 1.4); c.v = [c.v[0] + (d > 0.05 ? dx / n : c.h[1]) * v, c.v[1] + (d > 0.05 ? dz / n : -c.h[0]) * v]; return; }
}
