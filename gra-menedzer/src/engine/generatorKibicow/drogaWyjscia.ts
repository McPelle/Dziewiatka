// EM1: droga widza z miejsca do wyjścia — rzędem do najbliższego przejścia, schodami do rzędu przed wylotem tunelu, w tunel. Czysta geometria (bez three.js), do testu.
export type P3 = [number, number, number];
/** `przejscia` — punkt na podłodze każdego rzędu (od dołu) w osi schodów; `wyjscia` — środek przed wylotem, punkt w tunelu i numer rzędu, z którego się wchodzi */
export interface DrogiTrybuny { przejscia: P3[][]; wyjscia: { przed: P3; w: P3; rzad: number }[] }
export interface DrogaWidza { pkt: P3[]; dl: number; /** długość przejścia rzędem i numer rzędu: kto bliżej schodów i wylotu, wychodzi wcześniej */ rzedem: number; rzad: number }
/** odsunięcie od osi schodów (m) */
export const POL_SCHODOW = 0.34;
const odl = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[2] - b[2]), dl3 = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** `m` — stopy widza. Brak przejścia albo wyjścia w zasięgu — null (widz ubywa dotychczasowym sposobem). */
export function drogaWidza(d: DrogiTrybuny, m: P3): DrogaWidza | null {
  let p: P3[] | null = null, r = -1, naj = 14; for (const s of d.przejscia) { let k = -1, w = 0.3; for (let i = 0; i < s.length; i++) { const q = Math.abs(s[i][1] - m[1]); if (q < w) { w = q; k = i; } } if (k < 0) continue; const o = odl(s[k], m); if (o < naj) { naj = o; p = s; r = k; } } if (!p) return null;
  let wy: DrogiTrybuny["wyjscia"][number] | null = null, nw = 99; for (const w of d.wyjscia) { const s = p[Math.min(p.length - 1, w.rzad)], o = odl(s, w.przed), k = o + Math.abs(w.rzad - r) * 0.85; if (o < 20 && Math.abs(s[1] - w.przed[1]) < 0.5 && k < nw) { nw = k; wy = w; } } /* krótsza droga: tunel w środku bloku albo galeria za ostatnim rzędem */ if (!wy) return null;
  /* poręcz idzie środkiem schodów: każdy trzyma się swojej strony */ const bx = m[0] - p[r][0], bz = m[2] - p[r][2], bl = Math.hypot(bx, bz) || 1, bok = (q: P3): P3 => [q[0] + bx / bl * POL_SCHODOW, q[1], q[2] + bz / bl * POL_SCHODOW]; const pkt: P3[] = [m, bok(p[r])], kr = wy.rzad > r ? 1 : -1; for (let i = r; i !== wy.rzad; ) { i += kr; if (!p[i]) return null; pkt.push(bok(p[i])); } pkt.push(bok(wy.przed), bok(wy.w)); let dl = 0; for (let i = 1; i < pkt.length; i++) dl += dl3(pkt[i - 1], pkt[i]); return { pkt, dl, rzedem: naj, rzad: r };
}
/** Punkt po `s` metrach i kierunek marszu (kąt wokół pionu, 0 = +z). */
export function punktDrogi(d: DrogaWidza, s: number): { p: P3; kat: number; koniec: boolean } {
  let o = Math.max(0, s); for (let i = 1; i < d.pkt.length; i++) { const a = d.pkt[i - 1], b = d.pkt[i], l = dl3(a, b); if (o <= l || i === d.pkt.length - 1) { const t = l > 1e-6 ? Math.min(1, o / l) : 1; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], kat: Math.atan2(b[0] - a[0], b[2] - a[2]), koniec: o >= l && i === d.pkt.length - 1 }; } o -= l; } return { p: d.pkt[0], kat: 0, koniec: true };
}
