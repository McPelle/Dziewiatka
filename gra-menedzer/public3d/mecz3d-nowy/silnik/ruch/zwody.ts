// ZWODY W GRZE: który trik w tej sytuacji, droga ciała i piłki w silniku. Plan (triki.ts) jest wspólny dla silnika i obrazu, więc piłka jest tam, gdzie widać stopę. Wynik pojedynku liczy dalej silnik dyscypliny.
// Wybór z własnego ziarna (osoba, dotknięcie, chwila): nie przesuwa losów silnika. Wagi dyscyplin: MODEL z podstawą w docs/PLAN_240_RUCH.md — hala dużo podeszwy, duże boisko zmiany kierunku i przekładanki, plaża prosto (piach hamuje piłkę).
import { H, kl, um, type P2, type Strona } from "../gra/model";
import type { Akcja, StanMeczu, Zaw } from "../gra/stan";
import { Los } from "./skladacz";
import { pilkaTriku, planTriku, PODBICIA, podbiciaIds, TRIKI, wagaPodbicia, wTorze, wysPodbicia, type PlanTriku } from "./triki";
import type { Dysc } from "./wybor";
import { wybierzDotyk, zasiegDotyku, type PlanZongl } from "./zongl";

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
/** Nazwa rodziny triku do statystyk, treningu i komentarza. */ export const rodzinaTriku = (P: PlanTriku): string => (TRIKI[P.id] ?? PODBICIA[P.id]).rodz;

// ——— piłka w powietrzu: podbicie z podłoża i żonglerka ———
/** Rywal przy zawodniku: miejsce względem ciała [w lewo, do przodu] i jak bardzo przeszkadza 0..1. */
function rywalObok(g: StanMeczu, z: Zaw): { r: [number, number] | null; nacisk: number } { const c = z.c, q = g.najblizszy(c.p[0], c.p[1], (1 - z.sd) as Strona, null, false); if (!q.z || q.d > 2.6) return { r: null, nacisk: 0 }; const dx = q.z.c.p[0] - c.p[0], dz = q.z.c.p[1] - c.p[1]; return { r: [dx * c.h[1] - dz * c.h[0], dx * c.h[0] + dz * c.h[1]], nacisk: q.z.stun > 0.2 ? 0 : kl(1 - (q.d - 0.7) / 1.3, 0, 1) }; }
/** Podbija piłkę z podłoża pod nogę. Null, gdy żadne podbicie nie pasuje (za szybko, za daleko, nie ma gdzie stanąć). */
export function zacznijPodbicie(g: StanMeczu, z: Zaw, dys: Dysc, wolne: (x: number, z: number) => boolean, tylko?: string): Zwod | null {
  const c = z.c, hx = c.h[0], hz = c.h[1], v = Math.max(0, c.v[0] * hx + c.v[1] * hz), b = g.b.p, dx = b[0] - c.p[0], dz = b[2] - c.p[1], p0: [number, number] = [dx * hz - dz * hx, dx * hx + dz * hz], los = new Los(`podbicie|${z.id}|${g.nrDotk}|${Math.round(g.t * 100)}`), umie = um(z.u.tech) * 0.7 + um(z.u.dryb) * 0.3, n = rywalObok(g, z), d = NR[dys] as 0 | 1 | 2, ost = ostatni.get(z), wyb = tylko ?? (globalThis as { __podbicie?: string }).__podbicie; if (H(dx, dz) > 1 || b[1] > 0.4) return null;
  for (let i = 0; i < 5; i++) { const id = wyb && PODBICIA[wyb] ? wyb : los.z(podbiciaIds(), (x) => wagaPodbicia(x, d, v, umie, n.nacisk) * (x === ost ? 0.3 : 1)); if (!id) return null; /* w bok — od rywala; zwykłe — nogą, która jest bliżej piłki */ const st = id.startsWith("bok") ? (n.r ? (n.r[0] > 0 ? -1 : 1) : los.szansa(0.5) ? 1 : -1) : p0[0] > 0.04 || (p0[0] > -0.04 && z.lewa) ? -1 : 1, P = planTriku(id, v, st, (0.94 + 0.16 * umie + los.kolo(0, 0.05)) * (dys === "plaza" ? 0.95 : 1), los, p0), k = wTorze(P, P.T); if (!wolne(c.p[0] + hz * k[0] + hx * k[1], c.p[1] - hx * k[0] + hz * k[1])) continue; ostatni.set(z, id); const ka = k[2]; return { r: "zwod", t: 0, koniec: P.T, s: ka > 0 ? 1 : -1, dx: hx * Math.cos(ka) + hz * Math.sin(ka), dz: hz * Math.cos(ka) - hx * Math.sin(ka), plan: P, hx, hz }; } return null;
}
/** Piłka w podbiciu: najpierw leży i toczy się jak w triku, potem stopa rozpędza ją w górę, a od chwili odlotu leci sama. Zwraca, co się z nią dzieje. */
export function pilkaWPodbiciu(g: StanMeczu, z: Zaw, a: Zwod, dt: number): "stopa" | "odlot" | "leci" {
  const P = a.plan!, l = P.lot!, b = g.b; if (a.t >= l.t) { if (a.t - dt >= l.t) return "leci"; const hx = a.hx!, hz = a.hz!; b.v = [hz * l.v[0] + hx * l.v[1], l.v[2], -hx * l.v[0] + hz * l.v[1]]; b.w = [0, 0, 0]; b.ziemia = false; return "odlot"; }
  const h = wysPodbicia(P, a.t + dt); pilkaWTriku(g, z, a, dt); if (h !== null && h > 0.125) { b.v[1] = (h - b.p[1]) / dt + 4.9 * dt; b.ziemia = false; } return "stopa";
}
/** Gdzie powinna być piłka, gdy zawodnik jej dotknie, licząc od tego, gdzie jest teraz ciało [układ boiska]. */
export const miejsceDotyku = (z: Zaw, P: PlanZongl): P2 => { const c = z.c, s = P.noga === "l" ? P.bo : -P.bo; return [c.p[0] + c.h[0] * P.le + c.h[1] * s, c.p[1] + c.h[1] * P.le - c.h[0] * s]; };
/** Następny odcinek żonglerki: czym, gdzie i za ile dotknie piłki. `dotyka` — właśnie ją odbija, więc nadaje jej lot; inaczej bierze ją z lotu, w którym już jest. `gdzie(T)` — miejsce i prędkość ciała za T sekund. */
export function nastepnyOdcinek(g: StanMeczu, z: Zaw, dys: Dysc, o: { dotyka: boolean; v: number; ux: number; uz: number; gdzie(T: number): { p: P2; v: P2 }; wX(x: number): number; wZ(z: number): number; blad: number; nisko?: boolean }): PlanZongl {
  const c = z.c, b = g.b, sk = z.wzrost / 180, q = z.zongl, ost = q ? [{ czym: q.czym, noga: q.noga }, ...q.ost].slice(0, 2) : [], n = rywalObok(g, z), los = new Los(`zongl|${z.id}|${g.nrDotk}|${q?.ile ?? 0}|${Math.round(g.t * 100)}`), lw = o.ux * c.h[1] - o.uz * c.h[0], pr = o.ux * c.h[0] + o.uz * c.h[1], w = wybierzDotyk({ dys, v: o.v, y: b.p[1], vy: o.dotyka ? null : b.v[1], umie: um(z.u.tech) * 0.5 + um(z.u.dryb) * 0.5, rywal: n.r, nacisk: n.nacisk, skret: o.v > 0.5 ? Math.atan2(lw, pr) : 0, ost, lewa: z.lewa, sk, nisko: o.nisko }, los);
  const { p, v } = o.gdzie(w.T), vn = H(v[0], v[1]), hx = vn > 0.9 ? v[0] / vn : c.h[0], hz = vn > 0.9 ? v[1] / vn : c.h[1], s = w.noga === "l" ? w.bo : -w.bo, P: PlanZongl = { nr: `${z.id}|z|${g.nrDotk}|${q?.ile ?? 0}|${Math.round(g.t * 100)}`, ile: (q?.ile ?? 0) + 1, od: g.t, T: w.T, czym: w.czym, noga: w.noga, le: w.le, bo: w.bo, h: w.h, a: [c.p[0], c.p[1], c.h[0], c.h[1], c.v[0], c.v[1]], b: [p[0], p[1], hx, hz, v[0], v[1]], nacisk: n.nacisk, rywal: n.r ? (n.r[0] > 0 ? 1 : -1) : 0, ost };
  if (o.dotyka) { const bx = o.wX(p[0] + hx * w.le + hz * s), bz = o.wZ(p[1] + hz * w.le - hx * s); b.v = [(bx - b.p[0]) / w.T + los.kolo(0, 2.4) * o.blad, (w.h - b.p[1]) / w.T + 4.903 * w.T, (bz - b.p[2]) / w.T + los.kolo(0, 2.4) * o.blad]; b.w = [0, 0, 0]; b.ziemia = false; } return P;
}
/** Czy w chwili dotknięcia piłka jest tam, gdzie tą częścią ciała jeszcze jej dosięgnie. */
export const dosiega = (g: StanMeczu, z: Zaw, P: PlanZongl): boolean => { const m = miejsceDotyku(z, P), b = g.b.p; return H(b[0] - m[0], b[2] - m[1]) < zasiegDotyku(P.czym) && Math.abs(b[1] - P.h) < 0.3; };
