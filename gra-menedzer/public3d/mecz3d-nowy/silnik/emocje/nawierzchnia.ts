// OBSŁUGA NAWIERZCHNI: w hali ktoś z płaskim mopem wyciera miejsce, w którym zawodnik padł albo jechał wślizgiem (pot na parkiecie), a na plaży w przerwie dwie osoby wyrównują grabiami piasek przed bramkami.
// Wchodzą tylko, gdy gra stoi; w hali zegar i tak jest wtedy zatrzymany, więc sędzia czeka, aż zejdą. Układ obrazu. Rysuje obraz/nawierzchnia3d.ts, ten sam chód i postawa co u wszystkich przy boisku. Częstości: MODEL.
import { krokCiala, noweCialo, type Cialo } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { H, HX, HZ, kl, type P2 } from "../gra/model";
import type { StanMeczu } from "../gra/stan";
import { Los } from "../ruch/skladacz";

export type Narzedzie = "mop" | "grabie";
export interface Porzadkowy { id: string; nr: number; c: Cialo; narzedzie: Narzedzie; /** skąd przychodzi */ dom: P2; etap: "stoi" | "idzie" | "pracuje" | "wraca"; /** kolejne pasy pracy: od, do i w którą stronę patrzy */ pasy: { a: P2; b: P2; h: P2 }[]; /** jak szybko idzie przy pracy [m/s] */ v: number; /** gdzie jest koniec narzędzia w ruchu tam i z powrotem [rad] */ faza: number; nrC: number }
interface Od { g: StanMeczu; t: number; f: number; o: { mala?: { dysc: "futsal" | "plaza" }; ziarno?: string } }
const CIALO = { masa: 58, wzrost: 168, szyb: 58, przysp: 55, zwin: 55, sila: 45, rown: 55, wytrz: 60, skocz: 45 };
/** najwyżej tyle razy w meczu wchodzi mop */ const RAZY = 5;

export class ObslugaNawierzchni {
  readonly osoby: Porzadkowy[] = []; private slady: { x: number; z: number; t: number }[] = []; private byly = new WeakSet<object>(); private stop = -1; private razy = 0; private przerwa = false; private los: Los | null = null;
  /** postacie są na karcie (ustawia obraz): scena może pokazać je z bliska */ gotowa = false;
  /** ktoś jest teraz na boisku albo idzie */ get trwa(): boolean { return this.osoby.some((q) => q.etap !== "stoi"); }
  krok(od: Od, dt: number): void {
    const dys = od.o.mala?.dysc; if (!dys) return; const g = od.g, los = (this.los ??= new Los(`nawierzchnia|${od.o.ziarno ?? ""}`)); if (!this.osoby.length) this.zaloz(dys);
    if (dys === "futsal") this.szukaPlam(od, los); else this.wPrzerwie(od); for (const q of this.osoby) this.prowadz(q, dt); if (g.faza === "gra" && this.trwa && dys === "plaza") this.zejdz(true);
  }
  private zaloz(dys: "futsal" | "plaza"): void { const L: P2[] = dys === "futsal" ? [[HX * 0.55, -HZ - 1.25]] : [[HX + 1.6, -HZ - 1], [-HX - 1.6, -HZ - 1]]; L.forEach((p, i) => { const c = noweCialo(`nawierzchnia|${i}`, 0, false, CIALO, [p[0], p[1]]); c.h = [0, 1]; this.osoby.push({ id: `nawierzchnia|${i}`, nr: i, c, narzedzie: dys === "futsal" ? "mop" : "grabie", dom: [p[0], p[1]], etap: "stoi", pasy: [], v: 0.8, faza: 0, nrC: 0 }); }); }
  /** Hala: pamięta ostatnie miejsca, gdzie ktoś jechał po parkiecie, i w dłuższej przerwie posyła mop do najbliższego. */
  private szukaPlam(od: Od, los: Los): void {
    const g = od.g, t = od.t, f = od.f; for (const z of g.zaw) { const a = z.a; if (!a || (a.r !== "upadek" && a.r !== "wslizg" && a.r !== "parada") || a.t < 0.5 || this.byly.has(a)) continue; this.byly.add(a); if ((a.r === "parada" && a.noga) || !los.szansa(0.4)) continue; this.slady.push({ x: z.c.p[0] * f, z: z.c.p[1] * f, t }); if (this.slady.length > 4) this.slady.shift(); }
    if (g.faza !== "stop" || !g.nast) { this.stop = -1; return; } if (this.stop === g.nrDotk) return; this.stop = g.nrDotk; this.slady = this.slady.filter((s) => t - s.t < 70); if (!this.slady.length || this.trwa || this.razy >= RAZY || g.seria || g.nast.typ === "karny" || g.nast.typ === "srodek" || !los.szansa(0.3)) return;
    const q = this.osoby[0], s = this.slady.sort((a, b) => H(a.x - q.dom[0], a.z - q.dom[1]) - H(b.x - q.dom[0], b.z - q.dom[1]))[0], d = H(s.x - q.dom[0], s.z - q.dom[1]); if (d > 15 || H(s.x - g.nast.x * f, s.z - g.nast.z * f) < 2.4) return; this.slady.splice(this.slady.indexOf(s), 1); this.razy++;
    const ux = (s.x - q.dom[0]) / (d || 1), uz = (s.z - q.dom[1]) / (d || 1), A: P2 = [s.x - ux * 1.5, s.z - uz * 1.5], B: P2 = [s.x - ux * 0.3, s.z - uz * 0.3]; q.pasy = [{ a: A, b: B, h: [ux, uz] }, { a: B, b: A, h: [ux, uz] }, { a: [A[0] + uz * 0.5, A[1] - ux * 0.5], b: [B[0] + uz * 0.5, B[1] - ux * 0.5], h: [ux, uz] }]; q.v = 1.15; q.etap = "idzie"; g.nast.czas = Math.max(g.nast.czas, g.tFazy + (2 * d) / 4.6 + 4.2);
  }
  /** Plaża: w przerwie między tercjami grabią pole przed każdą bramką, cofając się od linii bramkowej. */
  private wPrzerwie(od: Od): void {
    const kon = od.g.faza === "koniec"; if (!kon) { if (this.przerwa) { this.przerwa = false; this.zejdz(true); } return; } if (this.przerwa) return; this.przerwa = true;
    for (const q of this.osoby) { const s = q.dom[0] > 0 ? 1 : -1; /* w przerwie są już przy swojej bramce: obraz pokazuje ich od razu przy pracy */ const z0 = s > 0 ? -2.2 : 2.2; q.pasy = [0, 1, 2].map((i) => ({ a: [s * (HX - 0.5), z0 + i * 0.75 * -Math.sign(z0)] as P2, b: [s * (HX - 4.6), z0 + i * 0.75 * -Math.sign(z0)] as P2, h: [s, 0] as P2 })); q.v = 0.62; q.c.p = [q.pasy[0].a[0] - s * 0.8, q.pasy[0].a[1]]; q.c.v = [0, 0]; q.c.h = [s, 0]; q.nrC++; q.etap = "pracuje"; }
  }
  private zejdz(odRazu: boolean): void { for (const q of this.osoby) { if (q.etap === "stoi") continue; q.pasy = []; if (odRazu) { q.c.p = [q.dom[0], q.dom[1]]; q.c.v = [0, 0]; q.c.h = [0, 1]; q.nrC++; q.etap = "stoi"; } else q.etap = "wraca"; } }
  private prowadz(q: Porzadkowy, dt: number): void {
    const c = q.c, idz = (x: number, z: number, v: number): number => { const d = H(x - c.p[0], z - c.p[1]); c.cel = [x, z]; c.celV = d < 0.12 ? 0 : Math.min(v, 0.4 + d * 1.6); krokCiala(c, dt); return d; };
    if (q.etap === "stoi") { c.v = [0, 0]; return; } if (q.etap === "wraca") { if (idz(q.dom[0], q.dom[1], 4.8) < 0.3) { q.etap = "stoi"; c.v = [0, 0]; c.h = [0, 1]; } return; }
    const p = q.pasy[0]; if (!p) { q.etap = "wraca"; return; } if (q.etap === "idzie") { if (idz(p.a[0], p.a[1], 4.8) < 0.25) q.etap = "pracuje"; return; }
    /* przy pracy patrzy cały czas w jedną stronę, a idzie przodem albo tyłem */ const dx = p.b[0] - c.p[0], dz = p.b[1] - c.p[1], d = H(dx, dz), v = Math.min(q.v, 0.25 + d * 1.5), k = 1 - Math.exp(-dt * 8); if (d < 0.1) { q.pasy.shift(); const n = q.pasy[0]; if (n && H(n.a[0] - c.p[0], n.a[1] - c.p[1]) > 1) q.etap = "idzie"; return; }
    c.v = [c.v[0] + ((dx / d) * v - c.v[0]) * k, c.v[1] + ((dz / d) * v - c.v[1]) * k]; c.p = [c.p[0] + c.v[0] * dt, c.p[1] + c.v[1] * dt]; const s = kl(c.h[0] * p.h[1] - c.h[1] * p.h[0], -1, 1), a = Math.atan2(s, c.h[0] * p.h[0] + c.h[1] * p.h[1]) * k, C = Math.cos(a), S = Math.sin(a); c.h = [c.h[0] * C - c.h[1] * S, c.h[0] * S + c.h[1] * C]; q.faza += dt * (q.narzedzie === "grabie" ? 3.4 : 5);
  }
}
