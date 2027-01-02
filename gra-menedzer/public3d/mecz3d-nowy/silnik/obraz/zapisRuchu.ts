// Zapis ruchu do powtórek: co klatkę silnika (1/60 s) poza akcji, krok, kontakty stóp i przyspieszenie każdego zawodnika — dzięki temu
// powtórka gola pokazuje prawdziwe kopnięcie, paradę i upadek (bufor sceny trzyma tylko położenie i obrót). Pierścień 10 s, stała pamięć.
import type { AkcjaObrazu } from "../odgrywaczGra";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { sytuacjaMeczu } from "../ruch/czekanie";
import type { Kontakt, ObrazCiala } from "./cialo3d";

const SLOTY = 40, NF = 19, NB = 7, NOGI = [null, "l", "r"] as const, TYPY = [undefined, "podbicie", "wewnetrzna", "wolej", "przewrotka"];
const nrNogi = (n: Kontakt["n"] | undefined) => (n === "l" ? 1 : n === "r" ? 2 : 0);

export class ZapisRuchu {
  private F: Float32Array; private B: Uint8Array; private nr: Int32Array; private sloty = new Map<string, number>(); private pozy: string[] = [""]; private a: AkcjaObrazu = { poza: "", zostalo: 0 };
  private ob: ObrazCiala = { faza: 0, doKontaktu: 0, kontakty: [], a: [0, 0], h: [1, 0], v: 0, akcja: false, zmecz: 0, t: 0 }; private k: [Kontakt, Kontakt] = [{ n: null, t: 0, x: 0, z: 0, y: 0, ux: 0, uz: 0 }, { n: null, t: 0, x: 0, z: 0, y: 0, ux: 0, uz: 0 }];
  /** piłka: rotacja z rdzenia [rad/s] i czy jest w dłoniach — w powtórce kręci się tak samo jak na żywo */ private W: Float32Array; private nrW: Int32Array; private w: [number, number, number] = [0, 0, 0];
  /** RUCHY SKŁADANE NA ŻYWO (strzał, podanie, zwód, żonglerka, przyjęcie, wstawanie): jedno wykonanie to jeden wpis — ostatnia, najdokładniejsza zapowiedź — a co klatkę tylko jego numer i chwila. Powtórka układa z tego ten sam ruch co na żywo. */
  private zlec = new Map<number, ZlecRuchu>(); private nrZl = new Map<string, number>(); private ileZl = 0; private R: Int32Array; /** kto stał i czekał: jego sytuacja */ private czeka = new Map<string, ObrazCiala["stoi"]>(); private twarze = new Map<string, ObrazCiala["kto"]>();
  constructor(readonly maks = 600, private hz = 60, private sl = SLOTY) { this.F = new Float32Array(maks * sl * NF); this.B = new Uint8Array(maks * sl * NB); this.nr = new Int32Array(maks * sl).fill(-1); this.R = new Int32Array(maks * sl); this.W = new Float32Array(maks * 4); this.nrW = new Int32Array(maks).fill(-1); }
  get bajty() { return this.F.byteLength + this.B.byteLength + this.nr.byteLength + this.R.byteLength + this.W.byteLength + this.nrW.byteLength; }
  zapiszPilke(t: number, w: readonly number[], wDloniach: boolean) { const n = Math.round(t * this.hz), i = n % this.maks; this.nrW[i] = n; this.W.set([w[0], w[1], w[2], wDloniach ? 1 : 0], i * 4); }
  /** Rotacja piłki w chwili `t` (tablica wspólna — użyć od razu) i czy ktoś trzyma ją w dłoniach. */
  pilka(t: number): { w: readonly number[]; trzymana: boolean } | null { const n = Math.floor(t * this.hz + 0.02), i = ((n % this.maks) + this.maks) % this.maks; if (this.nrW[i] !== n) return null; for (let k = 0; k < 3; k++) this.w[k] = this.W[i * 4 + k]; return { w: this.w, trzymana: this.W[i * 4 + 3] > 0 }; }
  zapisz(t: number, id: string, ak: AkcjaObrazu | null, o: ObrazCiala) {
    let s = this.sloty.get(id); if (s === undefined) { if (this.sloty.size >= this.sl) return; this.sloty.set(id, (s = this.sloty.size)); } const n = Math.round(t * this.hz), i = (n % this.maks) * this.sl + s, f = i * NF, b = i * NB, F = this.F, B = this.B; this.nr[i] = n;
    B[b] = 0; if (ak) { let p = this.pozy.indexOf(ak.poza); if (p < 0) p = this.pozy.push(ak.poza) - 1; B[b] = p; B[b + 1] = (ak.za !== undefined ? 1 : 0) | (ak.t !== undefined ? 2 : 0) | (ak.kier ? (ak.kier > 0 ? 4 : 8) : 0) | (ak.wysoka !== undefined ? (ak.wysoka ? 16 : 32) : 0) | (ak.parada ? (ak.parada === "bok" ? 64 : 128) : 0); B[b + 2] = Math.max(0, TYPY.indexOf(ak.typStrzalu)); B[b + 3] = nrNogi(ak.noga) | (ak.wReku ? 8 : 0); F[f] = ak.za ?? ak.t ?? 0; F[f + 1] = ak.zostalo; }
    this.R[i] = 0; const zl = ak?.ruch; if (zl) { let q = this.nrZl.get(zl.nr); if (!q) { q = ++this.ileZl; this.nrZl.set(zl.nr, q); if (q % 64 === 0) this.zapomnijStare(n); } { const st = this.zlec.get(q); if (!st || zl.t <= zl.tK + 1e-3) this.zlec.set(q, zl); else if (zl.br?.ma && st.br && !st.br.ma) this.zlec.set(q, { ...st, br: zl.br }); /* bramkarz złapał */ } /* po dotknięciu piłka leci już gdzie indziej */ this.R[i] = q; F[f + 18] = zl.t; } if (o.stoi) this.czeka.set(id, o.stoi); if (o.kto && !this.twarze.has(id)) this.twarze.set(id, o.kto);
    F[f + 2] = o.faza; F[f + 3] = o.doKontaktu; F[f + 4] = o.a[0]; F[f + 5] = o.a[1]; B[b + 6] = (o.akcja ? 1 : 0) | (o.czujny === undefined ? 0 : o.czujny ? 6 : 2) | (o.wRekach ? 8 : 0) | (o.stoi ? 16 : 0) | (o.chod ? (1 + Math.round(Math.min(1, Math.max(0, o.chod.gotow)) * 6)) << 5 : 0) /* kroki na żywo: 0 — nie, 1–7 — jak bardzo gotowy */; for (let j = 0; j < 2; j++) { const k = o.kontakty[j], q = f + 6 + j * 6; B[b + 4 + j] = k ? 4 + nrNogi(k.n) : 0; if (k) { F[q] = k.t - o.t; F[q + 1] = k.x; F[q + 2] = k.z; F[q + 3] = k.y; F[q + 4] = k.ux; F[q + 5] = k.uz; } }
  }
  /** Wykonania, których nie ma już w pierścieniu. */
  private zapomnijStare(n: number): void { const ma = new Set<number>(); for (let i = 0; i < this.R.length; i++) if (this.R[i] && this.nr[i] > n - this.maks) ma.add(this.R[i]); ma.add(this.ileZl); for (const [k, q] of this.nrZl) if (!ma.has(q)) { this.nrZl.delete(k); this.zlec.delete(q); } }
  /** Ruch z chwili `t` (ułamek klatki dolicza się do czasu akcji); obiekty są wspólne — użyć od razu. `kat`, `v` — obrót i prędkość z bufora sceny. */
  odczyt(t: number, id: string, kat: number, v: number): { ak: AkcjaObrazu | null; ob: ObrazCiala } | null {
    const s = this.sloty.get(id); if (s === undefined) return null; const n = Math.floor(t * this.hz + 0.02), i = (((n % this.maks) + this.maks) % this.maks) * this.sl + s; if (this.nr[i] !== n) return null; const f = i * NF, b = i * NB, F = this.F, B = this.B, u = t - n / this.hz, o = this.ob, a = this.a; let ak: AkcjaObrazu | null = null;
    if (B[b]) { const q = B[b + 1]; ak = a; a.poza = this.pozy[B[b]]; a.za = q & 1 ? F[f] - u : undefined; a.t = q & 2 ? F[f] + u : undefined; a.zostalo = F[f + 1]; a.kier = q & 4 ? 1 : q & 8 ? -1 : undefined; a.wysoka = q & 16 ? true : q & 32 ? false : undefined; a.parada = q & 64 ? "bok" : q & 128 ? "przerzut" : undefined; a.typStrzalu = TYPY[B[b + 2]]; a.noga = NOGI[B[b + 3] & 7] ?? undefined; a.wReku = (B[b + 3] & 8) > 0 || undefined; const zl = this.R[i] ? this.zlec.get(this.R[i]) : undefined; a.ruch = zl ? { ...zl, t: F[f + 18] + u } : undefined; }
    o.kto = this.twarze.get(id); o.t = t; o.faza = F[f + 2]; o.doKontaktu = F[f + 3]; o.a[0] = F[f + 4]; o.a[1] = F[f + 5]; o.h[0] = Math.sin(kat); o.h[1] = Math.cos(kat); o.v = v; o.akcja = !!(B[b + 6] & 1); o.wRekach = (B[b + 6] & 8) > 0; o.czujny = B[b + 6] & 2 ? !!(B[b + 6] & 4) : undefined; { const g = B[b + 6] >> 5; if (!g || o.wRekach) o.chod = undefined; else { const q = (o.chod ??= { gotow: 0, skok: 0, piasek: sytuacjaMeczu.podloze === "piasek", sk: 1 }); q.gotow = (g - 1) / 6; } } o.stoi = B[b + 6] & 16 ? this.czeka.get(id) : undefined; o.kontakty.length = 0; for (let j = 0; j < 2; j++) if (B[b + 4 + j]) { const k = this.k[j], q = f + 6 + j * 6; k.n = NOGI[B[b + 4 + j] - 4]; k.t = t - u + F[q]; k.x = F[q + 1]; k.z = F[q + 2]; k.y = F[q + 3]; k.ux = F[q + 4]; k.uz = F[q + 5]; o.kontakty.push(k); }
    return { ak, ob: o };
  }
}
