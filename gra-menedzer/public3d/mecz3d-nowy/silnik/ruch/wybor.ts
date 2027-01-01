// WYBÓR RODZAJU UDERZENIA. Silnik gry już wie, czy to strzał, podanie czy główka, gdzie i kiedy będzie piłka. Tu dochodzi sposób: podbiciem, wewnętrzną, szpicem, wolejem, nożycami, szczupakiem, piętą… Każda dyscyplina ma własne wagi
// (docs/RUCHY_TRZY_DYSCYPLINY.md): na plaży najwięcej w powietrzu, w hali szpic i gra przy ziemi, na dużym boisku po trochu wszystkiego. Waga × sytuacja × umiejętności; czego nie da się zrobić w tej sytuacji, ma zero.
// Losuje z własnego ziarna (osoba, dotknięcie, chwila), więc nie przesuwa losów silnika: mecz z ziarna ma ten sam przebieg.
import { um } from "../gra/model";
import type { Akcja, StanMeczu, Zaw } from "../gra/stan";
import { Los } from "./skladacz";

export type Dysc = "11" | "futsal" | "plaza"; type Trojka = readonly [number, number, number]; const NR: Record<Dysc, number> = { "11": 0, futsal: 1, plaza: 2 };
/** Sytuacja w chwili kontaktu. */
export interface Syt { /** wysokość środka piłki [m] */ y: number; /** piłka po stronie nogi kopiącej [m od osi ciała] i przed ciałem */ bok: number; przod: number; /** ile czasu do kontaktu [s] */ za: number; /** 1 tyłem do celu, −1 przodem */ tyl: number; /** prędkość ciała */ v: number; /** do bramki [m] */ dg: number; pierwsza: boolean; tech: number; skocz: number; /** wysokość czoła [m] */ czolo: number; br: boolean }
interface R { id: string; w: Trojka; gdy(s: Syt): number }
const zakres = (x: number, a: number, b: number, c: number, d: number) => (x <= a || x >= d ? 0 : x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1);
/** Z ziemi: piłka toczy się albo leży. */
const ZIEMIA: readonly R[] = [
  { id: "podbicie", w: [26, 22, 30], gdy: (s) => (s.tyl < 0.5 ? 1 : 0.1) }, { id: "podbicieB", w: [20, 16, 20], gdy: (s) => (s.tyl < 0.5 ? 1 : 0.1) }, { id: "podbicieC", w: [18, 14, 18], gdy: (s) => (s.tyl < 0.5 ? 0.6 + 0.4 * s.tech : 0) },
  { id: "wewnetrzna", w: [22, 20, 14], gdy: (s) => (s.tyl < 0.2 ? zakres(s.dg, 2, 6, 17, 30) * (0.5 + s.tech) : 0) }, { id: "zewnetrzna", w: [5, 6, 0.8], gdy: (s) => (s.tyl < 0.3 && s.za > 0.13 ? 0.3 + 1.4 * s.tech : 0) }, { id: "szpic", w: [0.6, 9, 0.4], gdy: (s) => (s.tyl < 0.2 ? 1 + 1.5 * zakres(s.za, 0.05, 0.07, 0.15, 0.2) : 0) },
  { id: "dostawienie", w: [20, 26, 16], gdy: (s) => (s.pierwsza && s.dg < 9 && s.tyl < 0.3 ? 1 : 0) }, { id: "pieta", w: [1.2, 3, 0.3], gdy: (s) => (s.tyl > 0.5 && s.dg < 10 ? 6 * (0.3 + s.tech) : 0) }, { id: "krzyzak", w: [0.25, 0.35, 0.03], gdy: (s) => (s.bok < -0.05 && s.tech > 0.6 ? s.tech : 0) }, { id: "wslizgiem", w: [3, 2, 0.3], gdy: (s) => (s.pierwsza && s.przod > 0.75 && s.dg < 10 && s.za > 0.22 ? 3 : 0) },
];
/** Z powietrza nogą. */
const POWIETRZE: readonly R[] = [
  { id: "polwolej", w: [20, 20, 16], gdy: (s) => zakres(s.y, 0.13, 0.17, 0.3, 0.38) * (s.tyl < 0.4 ? 1 : 0) }, { id: "wolejWprost", w: [20, 20, 22], gdy: (s) => zakres(s.y, 0.28, 0.36, 0.8, 1.08) * (s.tyl < 0.4 ? 1 : 0.05) }, { id: "wolejBok", w: [12, 12, 10], gdy: (s) => zakres(s.y, 0.34, 0.42, 0.72, 0.9) * zakres(s.bok, 0.12, 0.25, 0.9, 1.2) * (s.tyl < 0.5 ? 1 : 0) },
  { id: "nozyceMiejsce", w: [8, 1.5, 18], gdy: (s) => zakres(s.y, 0.6, 0.8, 1.2, 1.45) * (0.35 + 0.65 * zakres(s.bok, 0.05, 0.25, 1, 1.3)) * (s.za > 0.17 ? 0.4 + s.tech : 0) }, { id: "nozyceLot", w: [1.1, 0.12, 13], gdy: (s) => zakres(s.y, 0.9, 1.05, 1.55, 1.8) * (s.za > 0.28 ? 0.15 + 1.2 * s.tech * s.skocz : 0) }, { id: "przewrotka", w: [0.5, 0.05, 30], gdy: (s) => zakres(s.y, 1.2, 1.35, 1.95, 2.15) * (s.tyl > 0.3 && s.za > 0.28 ? 0.15 + 1.2 * s.tech * s.skocz : 0) },
];
const GLOWA: readonly R[] = [ { id: "glowaMiejsce", w: [10, 10, 10], gdy: (s) => zakres(s.y, 1.1, 1.3, s.czolo + 0.02, s.czolo + 0.2) }, { id: "glowaWyskok", w: [12, 10, 10], gdy: (s) => (s.y > s.czolo + 0.04 ? 1 : 0) }, { id: "szczupak", w: [14, 0.6, 6], gdy: (s) => zakres(s.y, 0.45, 0.6, 1.2, 1.5) * (s.v > 1.6 && s.za > 0.26 && s.tyl < 0 ? 1 : 0) } ];
const PODANIE: readonly R[] = [ { id: "podanie", w: [80, 74, 60], gdy: (s) => (s.y < 0.3 ? 1 : 0.2) }, { id: "zewnetrzna", w: [6, 8, 1], gdy: (s) => (s.y < 0.3 && s.tyl < 0.3 ? 0.3 + 1.4 * s.tech : 0) }, { id: "pieta", w: [0.5, 1.3, 0.1], gdy: (s) => (s.tyl > 0.55 && s.y < 0.3 ? 8 * (0.3 + s.tech) : 0) }, { id: "wolejWprost", w: [20, 20, 40], gdy: (s) => zakres(s.y, 0.26, 0.34, 0.85, 1.1) }, { id: "dostawienie", w: [14, 18, 8], gdy: (s) => (s.pierwsza && s.y < 0.5 ? 1 : 0) } ];
const GORA: readonly R[] = [ { id: "dlugie", w: [14, 8, 10], gdy: (s) => (s.y < 0.34 ? 1 : 0.1) }, { id: "gorne", w: [12, 10, 10], gdy: (s) => (s.y < 0.34 ? 1 : 0.1) }, { id: "zewnetrzna", w: [1.2, 1, 0.2], gdy: (s) => (s.y < 0.3 && s.tech > 0.55 ? s.tech : 0) }, { id: "wolejWprost", w: [14, 12, 26], gdy: (s) => zakres(s.y, 0.28, 0.36, 0.85, 1.1) } ];
/** Po czym ciało ląduje na ziemi: jak leży i ile trwa, zanim wstanie [s] w trzech dyscyplinach. */
export const PO_UPADKU: Record<string, { jak: "plecy" | "brzuch" | "bok"; czas: Trojka }> = { przewrotka: { jak: "plecy", czas: [1.7, 1.45, 1.75] }, nozyceLot: { jak: "bok", czas: [1.5, 1.3, 1.6] }, szczupak: { jak: "brzuch", czas: [1.4, 1.2, 1.5] }, wslizgiem: { jak: "bok", czas: [1.15, 1, 1.3] } };

type Kop = Extract<Akcja, { r: "kop" }>; type Glowka = Extract<Akcja, { r: "glowka" }>; const H = Math.hypot;
/** Gdzie silnik ma podprowadzić piłkę na kontakt: przed ciałem i w bok kopiącej nogi [m]. Piętą uderza się piłkę obok siebie, krzyżakiem — za nogą postawną. */
const PRZY_NODZE: Record<string, readonly [number, number]> = { pieta: [-0.16, 0.12], krzyzak: [0.3, -0.26], wslizgiem: [1, 0.02], zewnetrzna: [0.44, 0.1], wewnetrzna: [0.43, 0.07], podanie: [0.42, 0.06], dostawienie: [0.43, 0.07], szpic: [0.48, 0.08], podcinka: [0.43, 0.09] };
export const miejscePilki = (a: { rodzaj?: string }, przod: number, bok: number): readonly [number, number] => (a.rodzaj && PRZY_NODZE[a.rodzaj]) || [przod, bok];
/** Gdzie będzie piłka za `za` s: u nogi, do której prowadzi ją silnik, albo na swoim torze. */
export function pilkaZa(g: StanMeczu, z: Zaw, a: Kop | Glowka, za: number, x: number, zz: number): [number, number, number] { const b = g.b, c = z.c; if (a.r === "kop" && g.wl === z && b.p[1] < 0.35) { const [le, bo] = miejscePilki(a, 0.46, 0.13), s = a.noga === "l" ? bo : -bo; return [x + c.h[0] * le + c.h[1] * s, Math.max(0.11, b.p[1]), zz + c.h[1] * le - c.h[0] * s]; } return [b.p[0] + b.v[0] * za, Math.max(0.11, b.p[1] + b.v[1] * za - 4.9 * za * za), b.p[2] + b.v[2] * za]; }
/** Wybiera sposób i wpisuje go do akcji (`rodzaj`, `lezy`, `czasLezy`). Wołane zaraz po utworzeniu akcji. */
export function nadajRodzaj(g: StanMeczu, z: Zaw, d: Dysc): void {
  const a = z.a; if (!a || (a.r !== "kop" && a.r !== "glowka") || a.rodzaj) return; const c = z.c, za = Math.max(0, a.kontakt - a.t), x = c.p[0] + c.v[0] * za, zz = c.p[1] + c.v[1] * za, p = pilkaZa(g, z, a, za, x, zz), dx = p[0] - x, dz = p[2] - zz, plan = a.plan, k = g.dr[z.sd].kier, HX = Math.max(18, Math.abs(plan?.cel?.[0] ?? 0)), lewo = dx * c.h[1] - dz * c.h[0], n = NR[d];
  const cel = plan?.cel ?? [k * HX, 1, 0], ux = cel[0] - x, uz = cel[2] - zz, un = H(ux, uz) || 1, s: Syt = { y: p[1], bok: a.r === "kop" && a.noga === "l" ? lewo : -lewo, przod: dx * c.h[0] + dz * c.h[1], za, tyl: -(ux * c.h[0] + uz * c.h[1]) / un, v: H(c.v[0], c.v[1]), dg: H(k * HX - p[0], p[2]), pierwsza: !!plan?.zPierwszej, tech: um(z.u.tech), skocz: um(z.u.skocz), czolo: z.wzrost * 0.0094, br: z.br };
  const los = new Los(`${z.id}|${g.nrDotk}|${Math.round(g.t * 60)}|rodzaj`), z_ = (L: readonly R[]) => los.z(L, (q) => q.w[n] * q.gdy(s))?.id ?? null; let r: string | null;
  if (plan?.rodzaj) r = plan.rodzaj; else if (a.r === "glowka") r = z_(GLOWA) ?? (p[1] > s.czolo ? "glowaWyskok" : "glowaMiejsce");
  else if (!plan || /^(aut|wyrzut|wykop)$/.test(plan.typ)) r = null; else if (plan.styl === "przewrotka") r = "przewrotka"; else if (g.faza === "wznowienie") r = /^(gora|dosrodkowanie|wybicie)$/.test(plan.typ) ? z_(GORA.slice(0, 2)) : /^(podanie|prostopadle)$/.test(plan.typ) ? "podanie" : plan.typ === "podcinka" ? "podcinka" : plan.typ === "technicznie" ? "wewnetrzna" : z_(ZIEMIA.slice(0, 3));
  else if (plan.typ === "podcinka") r = p[1] < 0.34 ? "podcinka" : z_(POWIETRZE); else if (/^(strzal|technicznie)$/.test(plan.typ)) r = p[1] > 0.17 ? z_(POWIETRZE) ?? "wolejWprost" : plan.styl === "szpic" ? "szpic" : plan.typ === "technicznie" || plan.styl === "wewn" ? (los.szansa(0.12 * (0.5 + s.tech)) ? "zewnetrzna" : "wewnetrzna") : z_(ZIEMIA);
  else r = z_(/^(podanie|prostopadle)$/.test(plan.typ) ? PODANIE : GORA); if (!r) return; a.rodzaj = r; (g as StanMeczu & { licz?(k: string): void }).licz?.(`~u:${a.r === "glowka" || !plan ? "głowa" : /^(strzal|technicznie|podcinka)$/.test(plan.typ) ? "strzał" : "podanie"} ${r}`); const q = PO_UPADKU[r]; if (q) { a.lezy = q.jak; a.czasLezy = q.czas[n] * los.od(0.9, 1.12); }
}
/** Piłka w górze, a zawodnik tyłem do bramki: czy zamiast główki próbuje przewrotki (duże boisko i hala; na plaży decyduje jej własny silnik). */
export function chcePrzewrotke(g: StanMeczu, z: Zaw, za: number, y: number, d: "11" | "futsal", dg: number): boolean { const k = g.dr[z.sd].kier, t = um(z.u.tech) * 0.6 + um(z.u.skocz) * 0.4; if (za < 0.3 || za > 0.55 || y < 1.35 || y > 2.15 || dg > (d === "11" ? 15 : 9) || z.c.h[0] * k > -0.25 || t < 0.45) return false; return new Los(`${z.id}|${g.nrDotk}|przewrotka`).szansa((d === "11" ? 0.16 : 0.03) * (0.4 + 1.2 * t)); }
