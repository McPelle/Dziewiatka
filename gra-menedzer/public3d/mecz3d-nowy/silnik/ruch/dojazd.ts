// DOJAZD DO PIŁKI W LOCIE: od decyzji do uderzenia ciało jedzie jedną gładką drogą tam, skąd ta noga albo czoło trafi piłkę — tak samo jak w żonglerce i przyjęciu. Bez tego zawodnik biegł po swojemu, a noga albo piłka musiały się dociągać.
// Tu też jest chwila uderzenia z pierwszej piłki: kiedy stopa zdąży się zamachnąć, a ciało dojechać bez szarpnięcia.
import { kl, lin, um, type P2 } from "../gra/model";
import { NT, type Akcja, type StanMeczu, type Zaw } from "../gra/stan";
import { miejscePilki, type Dysc } from "./wybor";

type Kop = Extract<Akcja, { r: "kop" }>; type Glowka = Extract<Akcja, { r: "glowka" }>; const H = Math.hypot;
/** Od chwili `od` (czas akcji) przez T sekund ciało jedzie z a do b: miejsce [x, z] i prędkość [układ boiska]. Ważne, dopóki piłki nikt inny nie dotknie. */
export interface Dojazd { nr: number; od: number; T: number; a: [number, number, number, number]; b: [number, number, number, number] }
/** Jak mocno można przyspieszyć w ostatnich krokach do piłki [m/s²]. */ const ROZPED: Record<Dysc, number> = { "11": 6.5, futsal: 7.7, plaza: 5.1 };
/** Gdzie jest piłka względem ciała w chwili uderzenia z powietrza: przed ciałem i w bok nogi kopiącej [m, człowiek 180 cm] — jak we wzorach (uderzenia.ts). */
const W_LOCIE: Record<string, readonly [number, number]> = { wolejWprost: [0.56, 0.1], wolejBok: [0.34, 0.6], polwolej: [0.44, 0.1], nozyceMiejsce: [0.5, 0.52], nozyceLot: [0.42, 0.5], przewrotka: [0.02, 0.1], glowaMiejsce: [0.2, 0], glowaWyskok: [0.2, 0] };

/** Środek piłki za `t` s: z przewidzianego toru (z koziołkiem i oporem), a gdy go nie ma — lot bez oporu. Silnik liczy tor na początku kroku, zanim piłka się ruszy; obraz pyta po kroku (`po`), gdy jest już o krok dalej. */
export function naTorze(g: StanMeczu, t: number, po = false): [number, number, number] {
  const b = g.b, o = g.t - g.torT + (po ? 1 / 60 : 0), s = (o + t) * 10, T = g.tor; if (g.torT < 0 || o > 0.13 || s >= NT - 1.01) return [b.p[0] + b.v[0] * t, Math.max(0.11, b.p[1] + b.v[1] * t - 4.903 * t * t), b.p[2] + b.v[2] * t];
  const i = Math.floor(s), u = s - i, j = i * 4, w: [number, number, number] = [0, 0, 0]; for (let k = 0; k < 3; k++) w[k] = T[j + k] + (T[j + 4 + k] - T[j + k]) * u; if (w[1] > 0.14) w[1] += 0.049 * u * (1 - u); return w;
}
const OBROT: Record<Dysc, readonly [number, number, number]> = { "11": [0.64, 7.6, 9.6], futsal: [0.66, 9, 11.5], plaza: [0.7, 6.5, 8.6] };
/** Obrót ciała w zamachu o jeden krok: ku celowi, aż noga sięgnie stamtąd piłki w jego stronę (do ok. 550°/s, resztę robi stopa). Do przewrotki — plecami, przy pięcie ciało się nie odwraca. */
export function obrotKopu(z: Zaw, a: Kop, d: Dysc, dt: number, h: P2 = z.c.h, t = a.t): P2 {
  const p = a.plan; if (!p || a.rodzaj === "pieta") return h; const s = a.rodzaj === "przewrotka" || p.styl === "przewrotka" ? -1 : 1, dx = (p.cel[0] - z.c.p[0]) * s, dz = (p.cel[2] - z.c.p[1]) * s, n = H(dx, dz) || 1, [prog, v0, v1] = OBROT[d]; if ((dx * h[0] + dz * h[1]) / n >= prog) return h;
  const mx = lin(v0, v1, um(z.u.zwin)) * kl(0.3 + t / 0.09, 0.3, 1) * dt, q = kl(Math.atan2(h[0] * dz - h[1] * dx, h[0] * dx + h[1] * dz), -mx, mx), C = Math.cos(q), S = Math.sin(q); return [h[0] * C - h[1] * S, h[0] * S + h[1] * C];
}
const kierunekZa = (z: Zaw, a: Kop, d: Dysc, za: number): P2 => { let h: P2 = [z.c.h[0], z.c.h[1]]; for (let t = 0; t < za; t += 1 / 60) h = obrotKopu(z, a, d, 1 / 60, h, a.t + t); return h; };
/** Gdzie ma być ciało, gdy piłka jest w miejscu b, a noga (albo czoło) uderza ją `le` przed i `bo` w bok od niego. */
const skad = (b: readonly number[], h: P2, le: number, bo: number, sk: number): P2 => [b[0] - (h[0] * le + h[1] * bo) * sk, b[2] - (h[1] * le - h[0] * bo) * sk];

/** WYSKOK DO GŁÓWKI: ciało składa się do niej ok. 0,3 s wcześniej, a nogi odrywają się wtedy, gdy szczyt lotu wypadnie w chwili kontaktu. Null — za wcześnie albo za późno, żeby się złożyć. */
export function akcjaGlowki(z: Zaw, za: number, y: number, /** najmocniejsze wybicie [m/s] */ vMax: number, po: number): Glowka | null {
  const h = kl(y - z.wzrost * 0.0094 + 0.05, 0, 0.75), vy = Math.min(vMax, Math.sqrt(19.62 * h)), wznosi = h > 0.06 ? vy / 9.81 : 0; if (za < 0.17 || za > Math.max(0.36, wznosi + 0.06)) return null; return { r: "glowka", t: 0, kontakt: za, koniec: za + po, plan: null, zrobione: false, ...(wznosi ? { skok: { od: Math.max(0, za - wznosi), vy } } : {}) };
}
/** Układa dojazd dla kopnięcia piłki w locie albo nadlatującej i dla główki. Wołane zaraz po wyborze sposobu uderzenia. Kto stoi za daleko, jedzie tak blisko, jak zdąży. */
export function planDojazdu(g: StanMeczu, z: Zaw, d: Dysc): void {
  const a = z.a; if (!a || (a.r !== "kop" && a.r !== "glowka") || !a.rodzaj || a.rodzaj === "szczupak" || g.faza !== "gra" || g.trzyma || z.br) return; const T = a.kontakt - a.t, b = g.b; if (T < 0.06 || (g.wl === z && b.p[1] < 0.35 && Math.abs(b.v[1]) < 1)) return; /* piłkę przy nodze prowadzi silnik */
  const c = z.c, p = naTorze(g, T), h = a.r === "kop" ? kierunekZa(z, a, d, T) : c.h, [le, bo] = W_LOCIE[a.rodzaj] ?? miejscePilki(a, 0.46, 0.12), s = skad(p, h, le, a.r === "kop" && a.noga === "r" ? -bo : bo, z.wzrost / 180), ex = s[0] - c.p[0] - c.v[0] * T, ez = s[1] - c.p[1] - c.v[1] * T, e = H(ex, ez), mx = 0.5 * (a.r === "glowka" ? 11 : ROZPED[d]) * T * T + 0.03, m = e > mx ? mx / e : 1;
  const qx = c.p[0] + c.v[0] * T + ex * m, qz = c.p[1] + c.v[1] * T + ez * m; let vx = c.v[0] + (2 * ex * m) / T, vz = c.v[1] + (2 * ez * m) / T; const v = H(vx, vz), vm = H(c.v[0], c.v[1]) + (a.r === "glowka" ? 2 : 1.2); if (v > vm) { vx *= vm / v; vz *= vm / v; }
  a.dojazd = { nr: g.nrDotk, od: a.t, T, a: [c.p[0], c.p[1], c.v[0], c.v[1]], b: [qx, qz, vx, vz] };
}
/** Prędkość ciała na drodze do uderzenia w tej klatce. Zwraca false, gdy dojazdu nie ma, skończył się albo piłkę odbił ktoś inny — wtedy rusza się jak zwykle. */
export function krokDojazdu(g: StanMeczu, z: Zaw, dt: number): boolean {
  const a = z.a, D = a && (a.r === "kop" || a.r === "glowka") && !a.zrobione ? a.dojazd : undefined; if (!a || !D || D.nr !== g.nrDotk) return false; const u = kl((a.t - D.od - dt / 2) / D.T, 0, 1), u2 = u * u, w = (i: 0 | 1): number => ((6 * u2 - 6 * u) * (D.a[i] - D.b[i])) / D.T + (3 * u2 - 4 * u + 1) * D.a[i + 2] + (3 * u2 - 2 * u) * D.b[i + 2]; z.c.v = [w(0), w(1)]; return true;
}
/** Chwila uderzenia nadlatującej piłki: za ile sekund, którą nogą i gdzie będzie wtedy piłka. */ export interface Chwila { za: number; noga: "l" | "r"; p: [number, number, number] }
/** Kiedy i którą nogą uderzyć nadlatującą piłkę bez przyjęcia: zamach zdąży, a ciało dojedzie na miejsce spokojnie. Null — nie ma takiej chwili. */
export function chwilaKopu(g: StanMeczu, z: Zaw, d: Dysc, cel: P2, o: { od?: number; do?: number; maxY?: number } = {}): Chwila | null {
  const c = z.c, sk = z.wzrost / 180, probny = { r: "kop", t: 0, kontakt: 1, koniec: 1, plan: { typ: "strzal", cel: [cel[0], 0, cel[1]], sila: 0.5 }, zrobione: false, noga: "r", mocne: true } as Kop; let naj: Chwila | null = null, kn = 1e9, h: P2 = [c.h[0], c.h[1]], t = 0;
  for (let T = o.od ?? 0.18; T <= (o.do ?? 0.46) + 1e-6; T += 0.02) { for (; t < T - 1e-6; t += 1 / 60) h = obrotKopu(z, probny, d, 1 / 60, h, t); const p = naTorze(g, T); if (p[1] > (o.maxY ?? 1.02)) continue; const lot = p[1] > 0.34; for (const noga of ["l", "r"] as const) { const s = skad(p, h, lot ? 0.56 : 0.46, noga === "l" ? 0.12 : -0.12, sk), k = H(s[0] - c.p[0] - c.v[0] * T, s[1] - c.p[1] - c.v[1] * T) / (0.5 * ROZPED[d] * T * T); if (k > 0.95) continue; const w = k * k + Math.abs(T - 0.26) * 2 + (p[1] > 0.2 && p[1] < 0.34 ? 0.3 : 0) + ((noga === "l") === z.lewa ? 0 : 0.28); if (w < kn) { kn = w; naj = { za: T, noga, p }; } } } return naj;
}
