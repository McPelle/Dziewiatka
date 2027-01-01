// ZWODY W GRZE: który trik w tej sytuacji, droga ciała i piłki w silniku. Plan (triki.ts) jest wspólny dla silnika i obrazu, więc piłka jest tam, gdzie widać stopę. Wynik pojedynku liczy dalej silnik dyscypliny.
// Wybór z własnego ziarna (osoba, dotknięcie, chwila): nie przesuwa losów silnika. Wagi dyscyplin: MODEL z podstawą w docs/PLAN_240_RUCH.md — hala dużo podeszwy, duże boisko zmiany kierunku i przekładanki, plaża prosto (piach hamuje piłkę).
import { H, um } from "../gra/model";
import type { Akcja, StanMeczu, Zaw } from "../gra/stan";
import { Los } from "./skladacz";
import { pilkaTriku, planTriku, TRIKI, wTorze, type PlanTriku } from "./triki";
import type { Dysc } from "./wybor";

const NR: Record<Dysc, number> = { "11": 0, futsal: 1, plaza: 2 };
const WAGI: Record<string, readonly [number, number, number]> = { przekladanka: [20, 12, 9], przekladankaPodwojna: [6, 5, 2], przekladankaOdwrotna: [7, 5, 3], zwodCialem: [26, 15, 24], zmianaWewnetrzna: [24, 17, 20], zmianaZewnetrzna: [22, 15, 16], ruleta: [2, 3, 0.8], elastico: [1.2, 2.6, 1.2], siatka: [5, 5, 2], puszczenieBokiem: [8, 3, 3], nawrotZaNoga: [7, 5, 2], nawrotPodeszwa: [3, 13, 5], rolka: [3.5, 26, 6], falszywyStrzal: [9, 12, 12], falszywePodanie: [7, 8, 6], stopStart: [8, 8, 3] };
export interface SytZwodu { /** rywal względem ciała: w lewo, do przodu [m]; null — daleko */ rywal: [number, number] | null; /** do bramki [m] */ dg: number; /** ile miejsca za rywalem [m] */ zaNim: number; /** gracz wychylił gałkę do tyłu albo nie ma dokąd iść do przodu */ cofa: boolean; /** przytrzymany przycisk: trudniejszy trik */ trudny?: boolean; /** zawężenie do rodzaju (trening, palec) */ tylko?: string }
type Zwod = Extract<Akcja, { r: "zwod" }>;
const zakr = (x: number, a: number, b: number, m: number) => (x < a ? Math.max(0, 1 - (a - x) / m) : x > b ? Math.max(0, 1 - (x - b) / m) : 1), ostatni = new WeakMap<object, string>();

/** Waga triku w tej sytuacji; zero — nie da się albo nie ma sensu. */
export function wagaTriku(id: string, dys: Dysc, v: number, dryb: number, s: SytZwodu): number {
  const W = TRIKI[id], tylko = s.tylko ?? (globalThis as { __trik?: string }).__trik /* próby: jeden trik */; if (tylko) return tylko === id ? 1 : 0; let w = WAGI[id][NR[dys]] * zakr(v, W.v[0], W.v[1], 1.2), q = s.rywal; const nawrot = Math.abs(W.kat[0]) > 100; if (w <= 0) return 0; if (nawrot !== s.cofa) return s.cofa ? 0 : id.startsWith("nawrot") ? w * (q && q[1] > 0.3 && q[1] < 1.3 && s.zaNim < 3 ? 0.5 : 0.03) : 0;
  /* trudne triki robią tylko ci, którzy umieją */ const um0 = dryb * 1.12 - W.trud; w *= um0 > 0 ? 1 + 0.6 * um0 : Math.exp(um0 * 7); if (s.trudny) w *= W.trud * W.trud * 6;
  if (id === "siatka") w *= q && q[1] > 0.6 && q[1] < 1.9 && Math.abs(q[0]) < 0.5 ? 2.2 : 0; if (id === "puszczenieBokiem") w *= q && q[1] > 0.5 && q[1] < 2.2 && s.zaNim > 6 ? 1.6 : 0; if (W.rodz === "fałszywy strzał") w *= s.dg < (dys === "11" ? 24 : 13) ? 1.8 : 0.15; if (id === "stopStart") w *= v > 2.5 && q && q[1] < 1.4 ? 1.3 : 0.5; return w;
}
/** Zaczyna trik: plan i akcja silnika. `strona` — dokąd chce wyjść (1 w lewo, −1 w prawo), `wolne(x, z)` — czy tam można stanąć. Null, gdy żaden trik nie pasuje. */
export function zacznijTrik(g: StanMeczu, z: Zaw, dys: Dysc, strona: 1 | -1, s: SytZwodu, wolne: (x: number, z: number) => boolean): Zwod | null {
  const c = z.c, hx = c.h[0], hz = c.h[1], v = Math.max(0, c.v[0] * hx + c.v[1] * hz), d = um(z.u.dryb), los = new Los(`zwód|${z.id}|${g.nrDotk}|${Math.round(g.t * 100)}`), b = g.b.p, dx = b[0] - c.p[0], dz = b[2] - c.p[1], p0: [number, number] = [dx * hz - dz * hx, dx * hx + dz * hz], ost = ostatni.get(z), ids = Object.keys(WAGI); if (H(dx, dz) > 1.1 || b[1] > 0.4) return null;
  for (let i = 0; i < 6; i++) { const id = los.z(ids, (x) => wagaTriku(x, dys, v, d, s) * (x === ost && ids.length > 1 && !s.tylko ? 0.15 : 1)); if (!id) return null; const st = (i < 3 ? strona : -strona) as 1 | -1, P = planTriku(id, v, st, (0.93 + 0.17 * d + los.kolo(0, 0.05)) * (dys === "plaza" ? 0.86 : dys === "futsal" ? 1.06 : 1), los, p0), k = wTorze(P, P.T), dal = pilkaTriku(P, P.T), m = (q: readonly number[]): boolean => wolne(c.p[0] + hz * q[0] + hx * q[1], c.p[1] - hx * q[0] + hz * q[1]); if (!m(k) || !m(dal)) continue; ostatni.set(z, id);
    const ka = k[2], C = Math.cos(ka), S = Math.sin(ka); return { r: "zwod", t: 0, koniec: P.T, s: ka > 0 ? 1 : -1, dx: hx * C + hz * S, dz: hz * C - hx * S, plan: P, hx, hz }; } return null;
}
/** Ciało po torze planu: prędkość i kierunek w tym kroku (miejsce przesuwa silnik). */
export function krokTriku(z: Zaw, a: Zwod, dt: number): void { const P = a.plan!, hx = a.hx!, hz = a.hz!, u = wTorze(P, Math.max(0, a.t - dt)), w = wTorze(P, a.t), l = (w[0] - u[0]) / dt, f = (w[1] - u[1]) / dt, c = z.c, C = Math.cos(w[3]), S = Math.sin(w[3]); c.v = [hz * l + hx * f, -hx * l + hz * f]; c.h = [hx * C + hz * S, hz * C - hx * S]; c.cel = [c.p[0] + a.dx * 5, c.p[1] + a.dz * 5]; c.celV = H(c.v[0], c.v[1]); }
/** Piłka w triku: prędkość, z którą za `dt` będzie tam, gdzie każe plan. Zwraca true w chwili dotknięcia (dźwięk, licznik). */
export function pilkaWTriku(g: StanMeczu, z: Zaw, a: Zwod, dt: number, max = 15): boolean { const P = a.plan!, hx = a.hx!, hz = a.hz!, c = z.c, w = wTorze(P, a.t), q = pilkaTriku(P, a.t + dt), l = q[0] - w[0], f = q[1] - w[1], b = g.b; let vx = (c.p[0] + hz * l + hx * f - b.p[0]) / dt, vz = (c.p[1] - hx * l + hz * f - b.p[2]) / dt; const n = H(vx, vz); if (n > max) { vx *= max / n; vz *= max / n; } b.v = [vx, Math.min(0, b.v[1]), vz]; return P.dot.some((d) => a.t >= d.t && a.t - dt < d.t); }
/** Piłka odsłonięta: wtedy najłatwiej ją zabrać. */ export const odslonieta = (a: Zwod): boolean => !!a.plan && Math.abs(a.t - a.plan.ryzyko) < 0.1;
/** Nazwa rodziny triku do statystyk, treningu i komentarza. */ export const rodzinaTriku = (P: PlanTriku): string => TRIKI[P.id].rodz;
