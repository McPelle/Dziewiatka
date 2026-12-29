// Ruch ciała jak u człowieka: nikt nie rusza ani nie hamuje „na maksa” bez potrzeby. Między poleceniem SI (dokąd i jak szybko) a rdzeniem ciała
// jest plan prędkości z ograniczonym przyspieszeniem, skrętem i szarpnięciem; `pilnosc` 0 (spokojne przesuwanie się) … 1 (pojedynek, sprint do piłki).
// Wzór: gracz w meczu przyspiesza zwykle 1–3 m/s², w sprincie i zwrocie do 5–6 m/s², a siłę buduje przez 0,15–0,3 s. MODEL.
import { krokCiala, type Cialo } from "../../../../src/ui/mecz3d/rdzen/ciala";
import type { Zaw } from "./gra";
import { H, kl, lin, type P2 } from "./model";

export interface PlanRuchu { v: P2; a: P2 }
/** Zeruje plan (nowe ustawienie, wślizg, upadek): zaczyna od tego, co ciało naprawdę robi. */
export const zerujRuch = (z: Zaw) => { z.ruch = { v: [z.c.v[0], z.c.v[1]], a: [0, 0] }; };

export function krokRuchu(z: Zaw, dt: number, pilnosc: number, palec = false) {
  const c: Cialo = z.c, r = (z.ruch ??= { v: [c.v[0], c.v[1]], a: [0, 0] }), p = kl(pilnosc, 0, 1), ex = c.v[0] - r.v[0], ey = c.v[1] - r.v[1];
  if (ex * ex + ey * ey > 0.36) { r.v[0] += ex * 0.6; r.v[1] += ey * 0.6; r.a[0] *= 0.5; r.a[1] *= 0.5; } // zderzenie, podcięcie: ciało ma pierwszeństwo przed planem
  const vM = c.vMax * (1 - 0.25 * c.zmecz), aM = c.aMax * (1 - 0.7 * c.zmecz), dx = c.cel[0] - c.p[0], dy = c.cel[1] - c.p[1], d = H(dx, dy);
  const ham = lin(2.4, 6.6, p), prz = lin(2, aM * 1.05, p) * (palec ? 1.25 : 1), bok = lin(2.6, c.aBok * 1.45, p) * (palec ? 1.2 : 1), om = palec ? 14 : lin(3.2, 11, p), J = palec ? 150 : lin(12, 95, p);
  const vc = c.blok > 0 ? 0 : Math.min(c.celV, vM, Math.sqrt(2 * ham * 0.75 * Math.max(0, d - 0.05))), tx = d > 1e-3 ? (dx / d) * vc : 0, ty = d > 1e-3 ? (dy / d) * vc : 0;
  let ax = (tx - r.v[0]) * om, ay = (ty - r.v[1]) * om; const v = H(r.v[0], r.v[1]);
  if (v > 0.4) { const ux = r.v[0] / v, uy = r.v[1] / v, al = kl(ax * ux + ay * uy, -ham, prz * (1 - 0.5 * (v / vM))), ab = kl(-ax * uy + ay * ux, -bok, bok); ax = al * ux - ab * uy; ay = al * uy + ab * ux; } else { const a = H(ax, ay); if (a > prz) { ax *= prz / a; ay *= prz / a; } }
  let jx = ax - r.a[0], jy = ay - r.a[1]; const j = H(jx, jy), m = J * dt; if (j > m) { jx *= m / j; jy *= m / j; } r.a[0] += jx; r.a[1] += jy; r.v[0] += r.a[0] * dt; r.v[1] += r.a[1] * dt;
  let w = H(r.v[0], r.v[1]); if (w > vM) { r.v[0] *= vM / w; r.v[1] *= vM / w; w = vM; } if (w < 0.06 && vc === 0) { r.v[0] = r.v[1] = r.a[0] = r.a[1] = 0; w = 0; }
  const cel = c.cel, cv = c.celV; c.cel = w > 0 ? [c.p[0] + (r.v[0] / w) * 12, c.p[1] + (r.v[1] / w) * 12] : [c.p[0], c.p[1]]; c.celV = w; krokCiala(c, dt); c.cel = cel; c.celV = cv; // rdzeń: obrót ciała, zmęczenie, dystans, wyskok
}
