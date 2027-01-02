// PO GWIZDKU: co robią ciała po faulu, spalonym i wyjściu piłki poza boisko (twarze: twarze.ts). Nie ma gotowych scenek: każda reakcja składa się z tego, kto reaguje, gestu, ręki, chwili, długości, na kogo patrzy i czy idzie.
// Gesty rysuje ruch/gesty.ts na żywych nogach, więc ten sam gest za każdym razem ma inne liczby; kto, jak często i jak długo: MODEL. Układ gestów z ostatnich gwizdków się nie powtarza.
import { Los } from "../ruch/skladacz";
import type { Strona } from "../gra/model";
import type { StanMeczu, Zaw, Zdarzenie } from "../gra/stan";
import { obrocKu } from "../../../../src/ui/mecz3d/rdzen/ciala";

type P2 = [number, number]; const H = Math.hypot;
/** Zatrzymany po gwizdku: do kiedy, jak szybko najwyżej idzie, na kogo patrzy i dokąd podchodzi. Trzyma go `idz()` każdego z trzech silników. */
export interface PoGwizdku { od: number; do: number; v: number; patrz?: () => P2 | null; cel?: () => P2 | null }
/** Woła to `idz()`: kto jeszcze przeżywa gwizdek, nie rusza od razu na miejsce. */
export function przystan(g: StanMeczu, z: Zaw): void {
  const q = z.pogw; if (!q) return; if (g.t > q.do || g.faza === "gra" || g.faza === "gol" || z.a) { z.pogw = undefined; return; } if (g.t < q.od) { z.c.celV = Math.min(z.c.celV, 1.6); return; } const c = z.c, m = q.cel?.(); if (m) { const d = H(m[0] - c.p[0], m[1] - c.p[1]); c.cel = [m[0], m[1]]; c.celV = d < 0.3 ? 0 : Math.min(q.v, 0.4 + d * 1.1); } else c.celV = Math.min(c.celV, q.v);
  const p = q.patrz?.(); if (p && (!m || c.celV < 0.3)) { const x = p[0] - c.p[0], y = p[1] - c.p[1], n = H(x, y); if (n > 0.4) obrocKu(c, x / n, y / n, 0.13); }
}

type Gest = "rozkladaRece" | "pokazujePilke" | "przeprasza" | "machaReka" | "przeczyPalcem" | "uspokaja" | "wskazujeMiejsce" | "rekaWGorze" | "pokazujeNurka" | "kciukKoledze" | "lawkaZaGlowe" | "klaszcze" | null;
/** waga gestu w tej sytuacji; null — odchodzi bez słowa */ type Wagi = [Gest, number][];
const FAUL: Wagi = [["rozkladaRece", 24], ["pokazujePilke", 15], ["przeprasza", 20], ["machaReka", 9], ["przeczyPalcem", 6], ["uspokaja", 5], ["pokazujeNurka", 3], [null, 18]], KARTKA: Wagi = [["rozkladaRece", 34], ["pokazujePilke", 24], ["lawkaZaGlowe", 12], ["przeczyPalcem", 9], ["przeprasza", 12], [null, 9]],
  KOLEGA: Wagi = [["rozkladaRece", 30], ["machaReka", 18], ["pokazujeNurka", 9], ["uspokaja", 14], ["przeczyPalcem", 8]], DOMAGA: Wagi = [["wskazujeMiejsce", 34], ["rozkladaRece", 28], ["rekaWGorze", 16], ["machaReka", 8]], SPALONY: Wagi = [["rozkladaRece", 26], ["machaReka", 20], ["lawkaZaGlowe", 10], ["kciukKoledze", 20], ["przeczyPalcem", 7], [null, 17]], AUT: Wagi = [["rekaWGorze", 60], ["wskazujeMiejsce", 24], ["rozkladaRece", 16]], DO_ROZNEGO: Wagi = [["klaszcze", 30], ["wskazujeMiejsce", 22], ["rekaWGorze", 18], [null, 30]];
interface Od { g: StanMeczu; t: number; sedziowie: ReadonlyMap<string, { p: readonly number[] }>; ustawGest(id: string, co: string, od: number, do_: number): void }

export class Reakcje {
  private nr = 0; /** układy ostatnich gwizdków (kto co pokazał) i ostatni gest każdej osoby */ private byly: string[] = []; private ost = new Map<string, Gest>();
  private gest(los: Los, W: Wagi, id: string): Gest { const o = this.ost.get(id); let s = 0; for (const [q, w] of W) s += q && q === o ? w * 0.15 : w; let r = los.n() * s; for (const [q, w] of W) if ((r -= q && q === o ? w * 0.15 : w) < 0) return q; return null; }
  zdarzenie(od: Od, e: Zdarzenie, hala: boolean): void {
    if (e.r !== "faul" && e.r !== "spalony" && e.r !== "aut" && e.r !== "roznyDany") return; const g = od.g, ziarno = `${g.nrDotk}|${Math.round(od.t * 10)}|${e.r}|${this.nr++}`; for (let proba = 0; proba < 6; proba++) { const L: { z: Zaw; co: Gest; od: number; ile: number; q: Omit<PoGwizdku, "od" | "do"> | null }[] = []; this.uloz(od, e, hala, new Los(`${ziarno}|${proba}`), L); const klucz = L.map((x) => `${x.co}`).join(","); if (L.length > 1 && this.byly.includes(klucz) && proba < 5) continue; if (L.length > 1) { this.byly.push(klucz); if (this.byly.length > 14) this.byly.shift(); }
      for (const x of L) { const t = od.t + x.od; if (x.co) { od.ustawGest(x.z.id, x.co, t, t + x.ile); this.ost.set(x.z.id, x.co); } if (x.q && !x.z.a) x.z.pogw = { ...x.q, od: od.t, do: t + x.ile }; } return; }
  }
  private uloz(od: Od, e: Zdarzenie, hala: boolean, los: Los, L: { z: Zaw; co: Gest; od: number; ile: number; q: Omit<PoGwizdku, "od" | "do"> | null }[]): void {
    const g = od.g, S = (): P2 | null => { const a = od.sedziowie.get("S"), b = od.sedziowie.get("S2"); const p = a?.p ?? b?.p; return p ? [p[0], p[1]] : null; }, na = (z: Zaw) => (): P2 => [z.c.p[0], z.c.p[1]], wolni = (sd: Strona, x: number, y: number, r: number, bez: (Zaw | undefined)[]): Zaw[] => g.dr[sd].z.filter((z) => !z.poza && !z.br && !z.a && !bez.includes(z) && H(z.c.p[0] - x, z.c.p[1] - y) < r).sort((a, b) => H(a.c.p[0] - x, a.c.p[1] - y) - H(b.c.p[0] - x, b.c.p[1] - y));
    if (e.r === "faul") { const o = e.kto, f = e.ofiara, [x, y] = f.c.p, ch = o.a?.r === "wslizg" ? 1.5 : 1; let co = this.gest(los, e.kartka ? KARTKA : FAUL, o.id); if (co === "pokazujePilke" && ch === 1 && los.szansa(0.5)) co = "rozkladaRece"; /* pomaga wstać albo podchodzi przeprosić */ const podejdzie = co === "przeprasza" && los.szansa(0.6), bok: P2 = [los.kolo(0, 0.3), los.kolo(0, 0.3)], rece = co === "przeprasza" || co === null;
      if (!o.poza) L.push({ z: o, co, od: (o.a ? los.od(0.9, 1.3) : los.od(0.25, 0.75)) + (podejdzie ? 0.45 : 0), ile: los.od(1, 1.9) * (e.kartka ? 1.25 : 1), q: { v: podejdzie ? 2.1 : co === null ? 1.2 : los.od(0, 0.9), patrz: rece ? na(f) : S, ...(podejdzie ? { cel: () => { const dx = o.c.p[0] - f.c.p[0], dz = o.c.p[1] - f.c.p[1], d = H(dx, dz) || 1; return [f.c.p[0] + (dx / d) * 0.95 + bok[0], f.c.p[1] + (dz / d) * 0.95 + bok[1]]; } } : {}) } });
      if (los.szansa(e.kartka ? 0.75 : 0.34)) for (const z of wolni(o.sd, x, y, 16, [o]).slice(0, e.kartka ? (los.szansa(0.5) ? 2 : 1) : 1)) L.push({ z, co: this.gest(los, KOLEGA, z.id), od: los.od(0.5, 1.3), ile: los.od(0.9, 1.7), q: { v: los.od(0.4, 1.3), patrz: S } });
      if (los.szansa(e.kartka ? 0.3 : 0.45)) for (const z of wolni(f.sd, x, y, 18, [f]).slice(0, los.szansa(0.3) ? 2 : 1)) L.push({ z, co: this.gest(los, DOMAGA, z.id), od: los.od(0.15, 0.8), ile: los.od(0.9, 1.6), q: { v: los.od(0.3, 1.4), patrz: los.szansa(0.7) ? S : na(o) } }); return; }
    if (e.r === "spalony") { const z = e.kto, [x, y] = z.c.p; L.push({ z, co: this.gest(los, SPALONY, z.id), od: los.od(0.3, 0.8), ile: los.od(1, 1.8), q: { v: los.od(0, 1.1), patrz: S } }); /* obrońcy z ręką w górze, jeszcze zanim rozlegnie się gwizdek */ const ob = wolni((1 - z.sd) as Strona, x, y, 17, []), ile = Math.floor(los.od(1, 3.99)); ob.slice(0, ile).forEach((q, i) => L.push({ z: q, co: "rekaWGorze", od: 0.02 + i * los.od(0.05, 0.22), ile: los.od(0.8, 1.5), q: { v: los.od(0.5, 1.5), patrz: S } })); return; }
    const sd = (e as { sd: Strona }).sd, b = g.b.p, kto = g.ost ?? undefined; if (e.r === "aut") { /* każdy uważa, że to jego */ if (!los.szansa(hala ? 0.3 : 0.42)) return; const A = wolni(sd, b[0], b[2], 9, []), B = wolni((1 - sd) as Strona, b[0], b[2], 9, []); if (A[0] && los.szansa(0.75)) L.push({ z: A[0], co: this.gest(los, AUT, A[0].id), od: los.od(0.05, 0.3), ile: los.od(0.6, 1), q: null }); if (B[0] && los.szansa(0.65)) L.push({ z: B[0], co: this.gest(los, AUT, B[0].id), od: los.od(0.05, 0.35), ile: los.od(0.6, 1.1), q: null }); return; }
    if (los.szansa(0.5)) { const A = wolni(sd, b[0], b[2], 30, [kto]); for (const z of A.slice(0, (los.szansa(0.5) ? 2 : 1))) { const co = this.gest(los, DO_ROZNEGO, z.id); if (co) L.push({ z, co, od: los.od(0.3, 0.9), ile: los.od(0.9, 1.7), q: null }); } }
  }
}
