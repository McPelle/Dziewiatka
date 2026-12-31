// Uściski dłoni w scenkach: kto z kim, kiedy i jak. Każda para robi to trochę inaczej — długość, liczba i siła potrząśnięć, spojrzenie, druga ręka na ramieniu,
// uścisk „na kciuk” — ale bez losowania w czasie gry: różnice biorą się z nazw osób. Rysuje to obraz/uscisk3d.ts.
// Przebieg (MODEL; ruch z łokcia, 2–3 potrząśnięcia, razem 1,6–2,6 s): ręka wychodzi 0,42 s, dłonie dochodzą do siebie, palce się zamykają, potrząśnięcia, chwila spokoju, puszczenie.
import type { DaneUscisku } from "./obraz/uscisk3d";
import { H, kl, type P2 } from "./gra/model";

type V = [number, number, number];
/** Osoba w scence: miejsce (układ boiska silnika), wzrost i kod, z którego biorą się różnice. */
export interface OsobaUscisku { id: string; poz: () => P2; /** przesuwa ciało o tyle metrów (pół kroku, żeby ręce się spotkały) */ przesun?: (dx: number, dz: number) => void; /** wzrost względem 180 cm */ sk: number }
export interface OpcjeUscisku { /** oficjalnie: bez uścisku na kciuk i bez ręki na ramieniu (sędziowie, losowanie, oficjele) */ oficjalnie?: boolean; /** krótko, w kolejce (drużyny przed meczem) */ krotko?: boolean; styl?: DaneUscisku["styl"]; druga?: boolean }
interface Para { a: OsobaUscisku; b: OsobaUscisku; od: number; ile: number; ruszyl: number; styl: DaneUscisku["styl"]; potr: number; f: number; amp: number; puszcza: number; druga: 0 | 1 | null; okoA: number; okoB: number; klucz: string }
/** Uścisk osoby na tę klatkę, w układzie boiska silnika: ręka, spojrzenie i — czasem — lewa dłoń na ramieniu. */
export interface UsciskOsoby { d: DaneUscisku; patrzy: V; lewa: V | null }

const los = (s: string, k: number) => { let h = 2166136261 ^ (k * 7919); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const lin = (t: number, a: number, b: number) => kl((t - a) / (b - a), 0, 1);
/** odstęp między ludźmi w uścisku i wysokość dłoni [m, człowiek 180 cm] */ const ODSTEP = 0.88, WYS = { zwykly: 1.1, kciuk: 1.35 } as const;

export class PodaniaRak {
  private pary: Para[] = [];
  get sa() { return this.pary.length > 0; }
  /** Zaczyna, gdy są od siebie na wyciągnięcie ręki — nie wcześniej niż `od`; po `ile` sekundach para jest wolna. */
  dodaj(a: OsobaUscisku, b: OsobaUscisku, od: number, ile: number, o: OpcjeUscisku = {}) {
    const k = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`, l = (n: number) => los(k, n), styl = o.styl ?? (!o.oficjalnie && !o.krotko && l(1) < 0.24 ? "kciuk" : "zwykly"), potr = o.krotko ? 1 : styl === "kciuk" ? 1 + Math.round(l(2)) : 2 + Math.round(l(2)), f = 2.25 + 0.75 * l(3), sila = l(4);
    const trwa = 0.56 + potr / f + (o.krotko ? 0.04 : 0.12 + 0.5 * l(5)); this.pary = this.pary.filter((p) => p.klucz !== k);
    this.pary.push({ a, b, od, ile, ruszyl: -1, styl, potr, f, amp: 0.022 + 0.022 * sila, puszcza: Math.min(trwa, ile - 0.45), druga: o.druga === false || o.oficjalnie || o.krotko || styl === "kciuk" ? null : o.druga || l(6) < 0.3 ? (l(7) < 0.5 ? 0 : 1) : null, okoA: 0.2 + 0.45 * l(8), okoB: 0.2 + 0.45 * l(9), klucz: k });
  }
  /** trzyma teraz czyjąś rękę */ trwa(id: string) { return this.pary.some((p) => p.ruszyl >= 0 && (p.a.id === id || p.b.id === id)); }
  /** ma już zaplanowany uścisk */ zajety(id: string) { return this.pary.some((p) => p.a.id === id || p.b.id === id); }
  usun(id: string) { this.pary = this.pary.filter((p) => p.a.id !== id && p.b.id !== id); }
  czysc() { this.pary = []; }
  /** Kto trzyma czyjąś rękę, stoi: pół kroku w stronę drugiej osoby albo od niej, aż ręce mają wygodną odległość. */
  krok(t: number, dt: number) {
    if (!this.pary.length) return; this.pary = this.pary.filter((p) => t < p.od + p.ile + 6 && (p.ruszyl < 0 || t - p.ruszyl < p.puszcza + 0.6));
    for (const p of this.pary) { if (t < p.od) continue; const A = p.a.poz(), B = p.b.poz(), dx = B[0] - A[0], dz = B[1] - A[1], d = H(dx, dz) || 1, cel = ODSTEP * (p.a.sk + p.b.sk) / 2 * (p.druga !== null ? 0.88 : p.styl === "kciuk" ? 0.9 : 1); /* z drugą ręką na ramieniu stoi się bliżej */ if (p.ruszyl < 0) { if (d > cel + 0.5) continue; p.ruszyl = t; } if (t - p.ruszyl > p.puszcza) continue; const m = kl(d - cel, -0.35 * dt, 0.55 * dt) / 2; p.a.przesun?.((dx / d) * m, (dz / d) * m); p.b.przesun?.((-dx / d) * m, (-dz / d) * m); }
  }
  dane(id: string, t: number): UsciskOsoby | null {
    for (const p of this.pary) {
      const ja = p.a.id === id ? 0 : p.b.id === id ? 1 : -1; if (ja < 0 || p.ruszyl < 0) continue; const u = t - p.ruszyl, k = p.puszcza; if (u < 0 || u > k + 0.6) return null;
      const A = p.a.poz(), B = p.b.poz(), dx = B[0] - A[0], dz = B[1] - A[1], d = H(dx, dz) || 1, e: P2 = ja ? [-dx / d, -dz / d] : [dx / d, dz / d], sk = (p.a.sk + p.b.sk) / 2, on = ja ? p.a : p.b, jaO = ja ? p.b : p.a, O = ja ? A : B;
      const n = (u - 0.56) * p.f, pot = n > 0 && n < p.potr ? Math.sin(2 * Math.PI * n) * Math.min(1, n * 4, (p.potr - n) * 3) * p.amp * (1 - 0.25 * Math.floor(n)) : 0, c: V = [(A[0] + B[0]) / 2, WYS[p.styl] * sk + pot, (A[1] + B[1]) / 2];
      const oko = u > (ja ? p.okoB : p.okoA) && u < k + 0.35, b = p.druga === ja ? kl(lin(u, 0.5, 0.8) - lin(u, k, k + 0.3), 0, 1) : 0;
      return { d: { c, e, u: lin(u, 0, 0.42) - lin(u, k + 0.16, k + 0.58), styk: lin(u, 0.28, 0.5) - lin(u, k + 0.06, k + 0.26), palce: lin(u, 0.4, 0.58) - lin(u, k - 0.02, k + 0.15), styl: p.styl, wiel: on.sk / jaO.sk, para: p.klucz },
        patrzy: oko ? [O[0], 1.63 * on.sk, O[1]] : [c[0], c[1] + 0.1, c[2]], /* najpierw na dłonie, potem w oczy */
        lewa: b > 0 ? [O[0] - e[0] * 0.24 + e[1] * 0.28, 1.27 * on.sk, O[1] - e[1] * 0.24 - e[0] * 0.28] : null }; // lewa dłoń z zewnątrz na prawym ramieniu drugiej osoby, nad łokciem (cel to nadgarstek)
    } return null;
  }
}
/** Ten sam uścisk w układzie obrazu (scena odbija boisko silnika w drugiej połowie). */
export const naObraz = (q: UsciskOsoby | null, f: number): UsciskOsoby | null => { if (!q || f === 1) return q; const v = (a: readonly number[]): V => [a[0] * f, a[1], a[2] * f]; return { d: { ...q.d, c: v(q.d.c), e: [q.d.e[0] * f, q.d.e[1] * f] }, patrzy: v(q.patrzy), lewa: q.lewa && v(q.lewa) }; };
