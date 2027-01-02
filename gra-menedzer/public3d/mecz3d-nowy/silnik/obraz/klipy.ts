// Powtórka na żądanie i skrót meczu z nagranego ruchu: gol i groźna akcja zapisują się jako krótki klip (położenia, kroki, pozy, piłka, sędziowie),
// a scena powtórki odtwarza go tymi samymi postaciami i kamerami. Dotąd rysował je dawny silnik ze współrzędnych — inny ruch niż w meczu.
import { noweCialo, type Cialo } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { nowaPilka, type StanPilki } from "../../../../src/ui/mecz3d/rdzen/pilka";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { Zdarzenie3D } from "../../../../src/ui/mecz3d/rdzen/odgrywacz";
import type { AkcjaObrazu } from "../odgrywaczGra";
import type { ObrazCiala } from "./cialo3d";
import type { ZleceniePowtorki } from "./powtorki";
import type { CialoSedziego } from "./widokSedziego";
import { odbijZlec } from "../ruch/zlecenie";
import { ZapisRuchu } from "./zapisRuchu";

const PIERSCIEN = 600, SLOTY = 40, NP = 6, SEDZ = 4, HZ_KLIPU = 30, MAKS = 12, PRZED = 7;
interface Osoba { id: string; sd: 0 | 1; br: boolean }
interface Zrodlo { zaw: readonly { id: string; sd: 0 | 1; br: boolean; poza: boolean; c: Cialo }[]; b: StanPilki }
/** Pierścień 10 s położeń wszystkich na boisku (60 razy na sekundę, stała pamięć ~0,7 MB). */
export class ZapisPozycji {
  private F = new Float32Array(PIERSCIEN * SLOTY * NP); private B = new Float32Array(PIERSCIEN * 6); private S = new Float32Array(PIERSCIEN * SEDZ * NP); private nr = new Int32Array(PIERSCIEN).fill(-1); private sloty = new Map<string, number>(); private kto: Osoba[] = []; private sedz: string[] = [];
  zapisz(t: number, g: Zrodlo, sedziowie: ReadonlyMap<string, Cialo>) {
    const n = Math.round(t * 60), i = n % PIERSCIEN; this.nr[i] = n; this.F.fill(NaN, i * SLOTY * NP, (i + 1) * SLOTY * NP); const B = this.B, F = this.F; for (let k = 0; k < 3; k++) { B[i * 6 + k] = g.b.p[k]; B[i * 6 + 3 + k] = g.b.v[k]; }
    for (const z of g.zaw) { if (z.poza) continue; let s = this.sloty.get(z.id); if (s === undefined) { if (this.kto.length >= SLOTY) continue; this.sloty.set(z.id, (s = this.kto.length)); this.kto.push({ id: z.id, sd: z.sd, br: z.br }); } wpisz(F, (i * SLOTY + s) * NP, z.c); }
    for (const [id, c] of sedziowie) { let s = this.sedz.indexOf(id); if (s < 0) { if (this.sedz.length >= SEDZ) continue; s = this.sedz.push(id) - 1; } wpisz(this.S, (i * SEDZ + s) * NP, c); }
  }
  /** Klip od `t0` do `t1` (30 klatek na sekundę); null, gdy pierścień już tego nie ma. */
  wytnij(t0: number, t1: number, ruch: { odczyt(t: number, id: string, kat: number, v: number): { ak: AkcjaObrazu | null; ob: ObrazCiala } | null }): (Pick<Klip, "n" | "ids" | "P" | "B" | "sed" | "ruch"> & { t0: number }) | null {
    let a = Math.ceil(t0 * 60); const b = Math.floor(t1 * 60); while (a < b && this.nr[a % PIERSCIEN] !== a) a++;
    for (let k = b; k > a; k--) { const i = (k % PIERSCIEN) * SLOTY, j = ((k - 1) % PIERSCIEN) * SLOTY; let ile = 0; for (let s = 0; s < this.kto.length; s++) { const q = (i + s) * NP, r = (j + s) * NP; if (Math.abs(this.F[q] - this.F[r]) + Math.abs(this.F[q + 1] - this.F[r + 1]) > 2.5) ile++; } if (ile >= 3) { a = k; break; } } // ustawienie do stałego fragmentu przestawia zawodników — klip zaczyna się po nim
    const n = Math.floor((b - a) / 2) + 1; if (n < 45 || this.nr[b % PIERSCIEN] !== b) return null;
    const jest = this.kto.map((_, s) => { for (let k = 0; k < n; k += 5) if (!Number.isNaN(this.F[(((a + k * 2) % PIERSCIEN) * SLOTY + s) * NP])) return true; return false; }), ids = this.kto.filter((_, s) => jest[s]), sl = ids.map((o) => this.sloty.get(o.id)!), P = new Float32Array(n * ids.length * NP), B = new Float32Array(n * 6), sed = { ids: [...this.sedz], S: new Float32Array(n * this.sedz.length * NP) }, R = new ZapisRuchu(n + 2, HZ_KLIPU, ids.length);
    for (let k = 0; k < n; k++) { const kl = a + k * 2, i = kl % PIERSCIEN; B.set(this.B.subarray(i * 6, i * 6 + 6), k * 6); sl.forEach((s, j) => { const q = (i * SLOTY + s) * NP; P.set(this.F.subarray(q, q + NP), (k * ids.length + j) * NP); const w = ruch.odczyt(kl / 60, ids[j].id, this.F[q + 2], Math.hypot(this.F[q + 3], this.F[q + 4])); if (w) R.zapisz(k / HZ_KLIPU, ids[j].id, w.ak, w.ob); }); this.sedz.forEach((_, s) => { const q = (i * SEDZ + s) * NP; sed.S.set(this.S.subarray(q, q + NP), (k * this.sedz.length + s) * NP); }); }
    return { t0: a / 60, n, ids, P, B, sed, ruch: R };
  }
}
const wpisz = (F: Float32Array, q: number, c: { p: ArrayLike<number>; v: ArrayLike<number>; h: ArrayLike<number>; y?: number }) => { F[q] = c.p[0]; F[q + 1] = c.p[1]; F[q + 2] = Math.atan2(c.h[0], c.h[1]); F[q + 3] = c.v[0]; F[q + 4] = c.v[1]; F[q + 5] = c.y ?? 0; };

export interface Klip { id: number; typ: "gol" | "obrona" | "slupek" | "pudlo"; /** odbicie stron w chwili nagrania */ f: 1 | -1; kto: string; sd: 0 | 1; /** chwila zdarzenia od początku klipu [s] */ tZd: number; x: number; z: number; id3d: number; /** zlecenie krótkiej powtórki (czasy względem początku klipu) */ zlec: ZleceniePowtorki | null; ostStrzal: unknown; waga: number; n: number; ids: Osoba[]; P: Float32Array; B: Float32Array; sed: { ids: string[]; S: Float32Array }; ruch: ZapisRuchu }
const klipy = new WeakMap<object, Klip[]>(); let licznik = 0; export const nowyNumer = () => ++licznik;
export const klipyMeczu = (m: object): readonly Klip[] => klipy.get(m) ?? [];
/** Najwyżej 12 klipów na mecz: gole zostają, z reszty odpada najmniej groźna. */
export function dodajKlip(m: object, k: Klip) { const L = klipy.get(m) ?? []; L.push(k); if (L.length > MAKS) L.splice(L.reduce((naj, q, i) => (q.waga < L[naj].waga ? i : naj), 0), 1); klipy.set(m, L); }
/** Klip akcji z zapisu meczu (punkt toru niesie jego numer) — gol przed innymi zdarzeniami. */
export function klipDla(m: object, sek: readonly { zdarzenie?: string }[]): Klip | undefined { const P = sek as readonly { zdarzenie?: string; klip?: number }[], p = P.find((q) => q.klip && q.zdarzenie === "gol") ?? P.find((q) => q.klip); return p && klipyMeczu(m).find((k) => k.id === p.klip); }
export const oknoKlipu = (tZd: number, po: number): [number, number] => [Math.max(0, tZd - PRZED), tZd + po];

/** Odgrywacz dla sceny powtórki: ten sam kształt co silnik meczu, ale ruch bierze z klipu. Gol i strzał zgłasza tak jak w meczu, więc scena sama robi ujęcia, zwolnienia i widok sędziego. */
export class OdtwarzaczKlipu {
  readonly silnik2 = true as const; readonly ciala = new Map<string, Cialo>(); readonly sedziowie = new Map<string, Cialo>(); readonly intencjeSedziow = new Map<string, unknown>(); readonly nrS: Record<string, number> = {}; readonly wolaPilke = new Map<string, number>(); readonly pilka: StanPilki = nowaPilka(); readonly zdarzenia: Zdarzenie3D[] = [];
  t = 0; nr = 0; tMinuty = 0; nagrywaj = false; sterowany: string | null = null; joy: [number, number] = [0, 0]; sprint = false; cieszy: { kto: string; id3d: number; od: number; do: number } | null = null; poGolu = false;
  readonly gotowa = true; readonly glowka = null; readonly ostGlowka = null; readonly zamach = null; readonly rodzajSfgTeraz = null; readonly celSfg = null; readonly sterujacy = null; readonly wDloniach = null; readonly przerwy = { kamera: () => null, napis: null, wScence: false }; ostStrzal: unknown = null;
  private zn: 1 | -1; private bylo = false; private zl: ZleceniePowtorki | null = null;
  constructor(readonly klip: Klip, m: MeczLive) {
    this.zn = (klip.f * (m.polowa % 2 === 0 ? -1 : 1)) as 1 | -1; const pr = { masa: 76, wzrost: 181, szyb: 60, przysp: 60, zwin: 60, sila: 60, rown: 60, wytrz: 60, skocz: 60 }; for (const o of klip.ids) this.ciala.set(o.id, noweCialo(o.id, o.sd, o.br, pr, [0, 0])); for (const id of klip.sed.ids) this.sedziowie.set(id, noweCialo(id, 0, false, pr, [0, 0])); this.ustaw(0);
  }
  get przy() { return null as string | null; } get ostSd() { return this.klip.sd; }
  private u(t: number) { return Math.max(0, Math.min((this.klip.n - 1) / HZ_KLIPU, t - 0.3)); }
  krok(dt: number) {
    this.t += dt; const u = this.u(this.t), K = this.klip; this.ustaw(u); if (this.bylo || u < K.tZd) return; this.bylo = true; const z = this.zn, d = this.t - K.tZd, od = K.zlec; this.ostStrzal = K.ostStrzal;
    if (K.typ === "gol") { this.poGolu = true; this.cieszy = { kto: K.kto, id3d: K.id3d, od: this.t + 0.5, do: this.t + 5 }; } else if (od) this.zl = { ...od, t: od.t + d, tS: (od.tS ?? od.t) + d, x: od.x * z, z: od.z * z };
    this.zdarzenia.push({ t: this.t, typ: K.typ === "pudlo" ? "obok" : K.typ, kto: K.kto, sd: K.sd, x: K.x * z, z: K.z * z } as unknown as Zdarzenie3D);
  }
  private ustaw(u: number) {
    const K = this.klip, x = u * HZ_KLIPU, i = Math.min(K.n - 1, Math.floor(x)), j = Math.min(K.n - 1, i + 1), a = x - i, stoi = i === j, z = this.zn, L = (p: number, q: number) => p + (q - p) * a, p = this.pilka, B = K.B; const skok = Math.hypot(B[j * 6] - B[i * 6], B[j * 6 + 2] - B[i * 6 + 2]) > 3; for (const k of [0, 1, 2] as const) { const s = k === 1 ? 1 : z; p.p[k] = (skok ? B[i * 6 + k] : L(B[i * 6 + k], B[j * 6 + k])) * s; p.v[k] = stoi ? 0 : B[i * 6 + 3 + k] * s; } p.w = [p.v[2] / 0.11, 0, -p.v[0] / 0.11];
    const daj = (F: Float32Array, m: number, s: number, c: Cialo) => { const q = (i * m + s) * NP, r = (j * m + s) * NP; if (Number.isNaN(F[q])) { c.p = [0, 200]; c.v = [0, 0]; return; } const d = Number.isNaN(F[r]) || Math.hypot(F[r] - F[q], F[r + 1] - F[q + 1]) > 1 ? 0 : a, k = F[q + 2] + Math.atan2(Math.sin(F[r + 2] - F[q + 2]), Math.cos(F[r + 2] - F[q + 2])) * (d ? a : 0); c.p = [(F[q] + (F[r] - F[q]) * d) * z, (F[q + 1] + (F[r + 1] - F[q + 1]) * d) * z]; c.v = stoi ? [0, 0] : [F[q + 3] * z, F[q + 4] * z]; c.h = [Math.sin(k) * z, Math.cos(k) * z]; c.y = F[q + 5]; };
    K.ids.forEach((o, s) => daj(K.P, K.ids.length, s, this.ciala.get(o.id)!)); K.sed.ids.forEach((id, s) => daj(K.sed.S, K.sed.ids.length, s, this.sedziowie.get(id)!));
  }
  private odczyt(t: number, id: string, kat: number, v: number) { const w = this.klip.ruch.odczyt(this.u(t), id, kat, v); if (!w) return null; const o = w.ob; o.t = t; for (const k of o.kontakty) k.t += t - this.u(t); if (this.zn < 0) { o.a[0] *= -1; o.a[1] *= -1; for (const k of o.kontakty) { k.x *= -1; k.z *= -1; k.ux *= -1; k.uz *= -1; } if (w.ak?.ruch) w.ak.ruch = odbijZlec(w.ak.ruch); const s = o.stoi; if (s) o.stoi = { ...s, patrz: (n) => { const q = s.patrz(n); return q && ([-q[0], q[1], -q[2]] as const); } }; } o.nrC = 0; return w; }
  private teraz(id: string) { const c = this.ciala.get(id); return c ? this.odczyt(this.t, id, Math.atan2(c.h[0], c.h[1]), Math.hypot(c.v[0], c.v[1])) : null; }
  akcjaObrazu(id: string): AkcjaObrazu | null { return this.teraz(id)?.ak ?? null; }
  obrazCiala(id: string): ObrazCiala | null { return this.teraz(id)?.ob ?? null; }
  ruchZapisany(id: string, t: number, kat: number, v: number) { return this.odczyt(t, id, kat, v); }
  private sc: CialoSedziego = { p: [0, 0], v: [0, 0], h: [1, 0] };
  sedziaZapisany(id: string, t: number): CialoSedziego | null { const K = this.klip, s = K.sed.ids.indexOf(id); if (s < 0) return null; const i = Math.min(K.n - 1, Math.round(this.u(t) * HZ_KLIPU)), q = (i * K.sed.ids.length + s) * NP, F = K.sed.S, z = this.zn, c = this.sc; c.p[0] = F[q] * z; c.p[1] = F[q + 1] * z; c.v[0] = F[q + 3] * z; c.v[1] = F[q + 4] * z; c.h[0] = Math.sin(F[q + 2]) * z; c.h[1] = Math.cos(F[q + 2]) * z; return c; }
  wezPowtorke(): ZleceniePowtorki | null { if (!this.zl || this.t < this.zl.t + 0.9) return null; const z = this.zl; this.zl = null; return z; }
  poPowtorce() { /* scena powtórki nie wraca do gry */ } ujecieSfg() { return null; } celStrzalu() { return null; } wyborBramkarza() { return null; } kierKarnego() { return 1; } minuta() { /* ruch jest z klipu */ } przywrocStan() { return false; } migawkaStanu() { return null; } odlozPilke() { /* — */ } akcjaGracza() { /* — */ } wyskokGlowki() { return 0; }
}
