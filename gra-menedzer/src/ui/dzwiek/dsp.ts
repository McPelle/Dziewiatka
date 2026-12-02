// Klocki DSP dźwięku meczu — czysty TypeScript, bez Web Audio: ten sam kod liczy próbki w przeglądarce (bufor →
// AudioBufferSourceNode) i w testerze CLI (render do WAV). Wszystko deterministyczne: zamiast Math.random()
// generator liczb z ziarna (mulberry32 jak w engine/dna.ts), więc ten sam klucz stadionu = ten sam dźwięk.
import { haszDna } from "../../engine/dna";

/** Praca dzielona na kawałki (generator): silnik na żywo liczy ją po kilka ms na klatkę, tester — od razu do końca. */
export type Praca<T> = Generator<void, T, void>;
export function wykonaj<T>(g: Praca<T>): T { let r = g.next(); while (!r.done) r = g.next(); return r.value; }
export interface Stereo { l: Float32Array; r: Float32Array; sr: number }
export const nowyStereo = (sek: number, sr: number): Stereo => { const n = Math.max(1, Math.ceil(sek * sr)); return { l: new Float32Array(n), r: new Float32Array(n), sr }; };
export const dlugosc = (s: Stereo) => s.l.length / s.sr;

/** Deterministyczny generator liczb (mulberry32) + pomocnicze rozkłady. */
export class Los {
  private a: number;
  constructor(ziarno: number | string) { this.a = (typeof ziarno === "string" ? haszDna(ziarno) : ziarno) >>> 0; }
  f(): number { this.a = (this.a + 0x6d2b79f5) >>> 0; let t = this.a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  /** −1…1 */
  z(): number { return this.f() * 2 - 1; }
  /** ~N(0,1) (suma 4 jednostajnych — szybko i wystarczająco). */
  g(): number { return (this.f() + this.f() + this.f() + this.f() - 2) * 1.732; }
  od(a: number, b: number): number { return a + (b - a) * this.f(); }
  int(a: number, b: number): number { return Math.floor(this.od(a, b + 1)); }
  wybierz<T>(t: readonly T[]): T { return t[Math.floor(this.f() * t.length) % t.length]; }
  szansa(p: number): boolean { return this.f() < p; }
  /** Rozkład wykładniczy (odstępy zdarzeń Poissona). */
  wykl(srednia: number): number { return -Math.log(1 - this.f() * 0.999999) * srednia; }
  pod(klucz: string | number): Los { return new Los(haszDna(`${this.a}:${klucz}`)); }
}

// ——— filtry ———
export type TypBq = "lp" | "hp" | "bp" | "notch" | "peak" | "lowshelf" | "highshelf";
/** Filtr bikwadratowy (RBJ cookbook). */
export class Bq {
  b0 = 1; b1 = 0; b2 = 0; a1 = 0; a2 = 0; private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  constructor(public sr: number, typ?: TypBq, f?: number, q = 0.707, db = 0) { if (typ && f) this.ustaw(typ, f, q, db); }
  ustaw(typ: TypBq, f: number, q = 0.707, db = 0): this {
    const w = (2 * Math.PI * Math.min(f, this.sr * 0.49)) / this.sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Math.max(0.05, q)), A = Math.pow(10, db / 40);
    let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
    switch (typ) {
      case "lp": b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case "hp": b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case "bp": b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case "notch": b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case "peak": b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
      case "lowshelf": { const sq = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 - (A - 1) * c + sq); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - sq); a0 = A + 1 + (A - 1) * c + sq; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - sq; break; }
      case "highshelf": { const sq = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + sq); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - sq); a0 = A + 1 - (A - 1) * c + sq; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - sq; break; }
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this;
  }
  p(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y < 1e-25 && y > -1e-25 ? 0 : y; return this.y1;
  }
  /** Filtrowanie całej tablicy w miejscu. */
  tab(d: Float32Array): Float32Array { for (let i = 0; i < d.length; i++) d[i] = this.p(d[i]); return d; }
}
/** Filtr jednobiegunowy (wygładzanie, prosty dolno-/górnoprzepustowy). */
export class Jb { private y = 0; private k: number; constructor(sr: number, f: number) { this.k = 1 - Math.exp((-2 * Math.PI * f) / sr); } ustaw(sr: number, f: number) { this.k = 1 - Math.exp((-2 * Math.PI * f) / sr); } p(x: number) { this.y += this.k * (x - this.y); return this.y; } }

/** Rezonator modalny (dwubiegunowy) — ciało drgające: słupek, membrana bębna, piłka. t60 = czas zaniku o 60 dB. */
export class Rez {
  private a1: number; private a2: number; private y1 = 0; private y2 = 0; g: number;
  constructor(sr: number, f: number, t60: number, amp = 1) {
    const r = Math.exp(-6.9078 / (Math.max(0.002, t60) * sr)), w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
    this.a1 = 2 * r * Math.cos(w); this.a2 = -r * r; this.g = amp * (1 - r) * 2 * Math.sin(w); // wzmocnienie w rezonansie ≈ amp
  }
  p(x: number): number { const y = this.a1 * this.y1 + this.a2 * this.y2 + this.g * x; this.y2 = this.y1; this.y1 = y; return y; }
}

/** Rezonator formantowy Klatta (wzmocnienie 1 przy 0 Hz) — kaskada daje naturalne proporcje formantów samogłosek. */
export class Formant {
  private A = 1; private B = 0; private C = 0; private y1 = 0; private y2 = 0;
  constructor(private sr: number, f = 500, bw = 80) { this.ustaw(f, bw); }
  ustaw(f: number, bw: number) {
    const T = 1 / this.sr, ff = Math.min(f, this.sr * 0.45);
    this.C = -Math.exp(-2 * Math.PI * bw * T); this.B = 2 * Math.exp(-Math.PI * bw * T) * Math.cos(2 * Math.PI * ff * T); this.A = 1 - this.B - this.C;
  }
  p(x: number): number { const y = this.A * x + this.B * this.y1 + this.C * this.y2; this.y2 = this.y1; this.y1 = y; return y; }
}

// ——— źródła ———
/** Szum różowy (filtr Paula Kelleta) z deterministycznego szumu białego. */
export class Rozowy {
  private b0 = 0; private b1 = 0; private b2 = 0; private b3 = 0; private b4 = 0; private b5 = 0; private b6 = 0;
  constructor(private los: Los) {}
  p(): number {
    const w = this.los.z();
    this.b0 = 0.99886 * this.b0 + w * 0.0555179; this.b1 = 0.99332 * this.b1 + w * 0.0750759; this.b2 = 0.969 * this.b2 + w * 0.153852;
    this.b3 = 0.8665 * this.b3 + w * 0.3104856; this.b4 = 0.55 * this.b4 + w * 0.5329522; this.b5 = -0.7616 * this.b5 - w * 0.016898;
    const y = this.b0 + this.b1 + this.b2 + this.b3 + this.b4 + this.b5 + this.b6 + w * 0.5362; this.b6 = w * 0.115926; return y * 0.11;
  }
}

/** Wolno zmienny losowy przebieg (interpolowany szum wartości) — dryf wysokości, porywy, falowanie tłumu. */
export class Dryf {
  private a: number; private b: number; private t = 0; private krok: number;
  constructor(private los: Los, sr: number, hz: number) { this.a = los.z(); this.b = los.z(); this.krok = hz / sr; }
  p(): number { this.t += this.krok; if (this.t >= 1) { this.t -= 1; this.a = this.b; this.b = this.los.z(); } const u = this.t * this.t * (3 - 2 * this.t); return this.a + (this.b - this.a) * u; }
}

/** Źródło głośni (impuls Rosenberga, pochodna przepływu): jitter, shimmer, przydech. Wysokość ustawiana na bieżąco.
 *  Kształt okresu z tablicy (512 punktów, interpolacja) — dziesiątki źródeł tłumu liczą się w czasie rzeczywistym. */
const TABLICE = new Map<string, { d: Float32Array; f: Float32Array }>();
function tablicaGlosni(oq: number, zam: number) {
  const k = `${oq.toFixed(2)}|${zam.toFixed(2)}`; let t = TABLICE.get(k); if (t) return t;
  const N = 512, d = new Float32Array(N + 1), f = new Float32Array(N + 1), op = oq * (1 - zam), cl = oq * zam;
  const flow = (ph: number) => (ph < op ? 0.5 * (1 - Math.cos((Math.PI * ph) / op)) : ph < op + cl ? Math.cos((Math.PI / 2) * ((ph - op) / cl)) : 0);
  // pochodna przepływu znormalizowana tak, by najostrzejsze zamknięcie ≈ −1
  for (let i = 0; i <= N; i++) { const ph = i / N; f[i] = flow(ph); d[i] = ((flow(Math.min(1, ph + 0.5 / N)) - flow(Math.max(0, ph - 0.5 / N))) * N) * ((2 * cl) / Math.PI); }
  t = { d, f }; TABLICE.set(k, t); return t;
}
export class Glosnia {
  f0 = 120; oq = 0.6; zam = 0.34; jitter = 0.012; shimmer = 0.06; przydech = 0.08;
  private faza = 0; private fOkres = 120; private ampOkres = 1; private tab: { d: Float32Array; f: Float32Array } | null = null; private klucz = "";
  constructor(private sr: number, private los: Los) { this.faza = los.f(); }
  p(): number {
    this.faza += this.fOkres / this.sr;
    if (this.faza >= 1 || !this.tab) {
      this.faza -= Math.floor(this.faza); this.fOkres = this.f0 * (1 + this.jitter * this.los.g()); this.ampOkres = 1 + this.shimmer * this.los.g();
      const k = `${this.oq}|${this.zam}`; if (k !== this.klucz) { this.klucz = k; this.tab = tablicaGlosni(this.oq, this.zam); }
    }
    const x = this.faza * 512, i = x | 0, u = x - i, t = this.tab!;
    const d = t.d[i] + (t.d[i + 1] - t.d[i]) * u;
    return d * this.ampOkres + (this.przydech > 0 ? (this.los.f() * 2 - 1) * this.przydech * (0.25 + t.f[i]) : 0);
  }
}

// ——— obwiednie i miksowanie ———
/** Obwiednia ADSR-podobna w sekundach (atak liniowy, zanik wykładniczy). */
export function obwiednia(t: number, atak: number, trwanie: number, zanik: number): number {
  if (t < 0) return 0;
  if (t < atak) return t / atak;
  if (t < trwanie) return 1;
  return Math.exp((-(t - trwanie) * 6.9) / Math.max(1e-3, zanik));
}
export const dB = (x: number) => Math.pow(10, x / 20);
export const zakres = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** Miękkie przesterowanie (tanh-podobne, tanie) — ogranicza szczyty jak przeciążone gardła i głośniki stadionowe. */
export const miekko = (x: number) => (x > 3 ? 1 : x < -3 ? -1 : (x * (27 + x * x)) / (27 + 9 * x * x));

/** Dodaje mono do stereo z panoramą (−1…1, prawo stałej mocy) od próbki `od`. */
export function dodajMono(cel: Stereo, mono: Float32Array, od: number, pan = 0, g = 1) {
  const a = ((zakres(pan, -1, 1) + 1) * Math.PI) / 4, gl = Math.cos(a) * g, gr = Math.sin(a) * g;
  const n = Math.min(mono.length, cel.l.length - od);
  for (let i = Math.max(0, -od); i < n; i++) { cel.l[od + i] += mono[i] * gl; cel.r[od + i] += mono[i] * gr; }
}
export function dodajStereo(cel: Stereo, src: Stereo, od: number, g = 1) {
  const n = Math.min(src.l.length, cel.l.length - od);
  for (let i = Math.max(0, -od); i < n; i++) { cel.l[od + i] += src.l[i] * g; cel.r[od + i] += src.r[i] * g; }
}
export function szczyt(s: Stereo): number { let m = 0; for (let i = 0; i < s.l.length; i++) { const a = Math.abs(s.l[i]), b = Math.abs(s.r[i]); if (a > m) m = a; if (b > m) m = b; } return m; }
export function skaluj(s: Stereo, g: number): Stereo { for (let i = 0; i < s.l.length; i++) { s.l[i] *= g; s.r[i] *= g; } return s; }
/** Normalizacja do zadanego szczytu (dźwięki zdarzeń wychodzą z generatora w przewidywalnej skali). */
export function normalizuj(s: Stereo, cel = 0.9): Stereo { const m = szczyt(s); return m > 1e-9 ? skaluj(s, cel / m) : s; }
/** RMS (do kalibracji poziomów warstw). */
export function rms(d: Float32Array): number { let a = 0; for (let i = 0; i < d.length; i++) a += d[i] * d[i]; return Math.sqrt(a / Math.max(1, d.length)); }
export function doRms(s: Stereo, cel: number): Stereo { const r = Math.max(rms(s.l), rms(s.r)); return r > 1e-9 ? skaluj(s, cel / r) : s; }

/** Bezszwowa pętla: koniec bufora przenikany w początek (pętla w Web Audio bez kliknięcia). */
export function zapetl(s: Stereo, przenikanieSek: number): Stereo {
  const n = s.l.length, x = Math.min(Math.floor(przenikanieSek * s.sr), Math.floor(n / 3)), m = n - x;
  const out: Stereo = { l: new Float32Array(m), r: new Float32Array(m), sr: s.sr };
  for (let i = 0; i < m; i++) { out.l[i] = s.l[i]; out.r[i] = s.r[i]; }
  for (let i = 0; i < x; i++) { const u = i / x, a = Math.sqrt(u), b = Math.sqrt(1 - u); out.l[i] = s.l[i] * a + s.l[m + i] * b; out.r[i] = s.r[i] * a + s.r[m + i] * b; }
  return out;
}

/** Odległość: tłumienie wysokich (powietrze), spadek poziomu i lekkie opóźnienie — „daleko na boisku" vs „przy ławce". */
export function oddal(mono: Float32Array, sr: number, metry: number): Float32Array {
  if (metry <= 3) return mono;
  const fc = zakres(18000 / Math.pow(metry / 3, 0.55), 1800, 16000), lp = new Bq(sr, "lp", fc, 0.6);
  const g = 1 / Math.max(1, metry / 6);
  for (let i = 0; i < mono.length; i++) mono[i] = lp.p(mono[i]) * g;
  return mono;
}
