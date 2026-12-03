// Deterministyczny „szum pogodowy": hash z ziarna, gładkie procesy w czasie (fronty, serie) i w przestrzeni (sąsiednie
// miasta mają podobną aurę). Bez Math.random — ta sama data i to samo miejsce zawsze dają tę samą pogodę.

/** 32-bitowy hash FNV-1a tekstu. */
export function hashTekstu(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

/** Jeden krok mieszania (wariant splitmix/murmur finalizer). */
function mieszaj(h: number, x: number): number {
  h = Math.imul(h ^ (x | 0), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
const H0 = 0x9e3779b9;

/** Mieszanie liczb całkowitych (wariant splitmix/murmur finalizer) → [0, 1). */
export function u01(...k: number[]): number {
  let h = H0;
  for (const x of k) h = mieszaj(h, x);
  return (h >>> 8) / 16777216;
}

/** Box–Muller z hasha prefiksu `h` (= ten sam wynik co u01(...k, 1) i u01(...k, 2)). */
function gaussZHasha(h: number): number {
  const a = Math.max(1e-7, (mieszaj(h, 1) >>> 8) / 16777216), b = (mieszaj(h, 2) >>> 8) / 16777216;
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
}
/** Wartość ~N(0,1) w węźle (Box–Muller z dwóch hashy). */
export function gauss(...k: number[]): number {
  let h = H0;
  for (const x of k) h = mieszaj(h, x);
  return gaussZHasha(h);
}
/** gauss(a, b, c) bez tablicy argumentów (gorąca ścieżka procesów — scripts/wydajnosc). */
function gauss3(a: number, b: number, c: number): number { return gaussZHasha(mieszaj(mieszaj(mieszaj(H0, a), b), c)); }

// Interpolacja Catmulla–Roma między węzłami — gładki przebieg bez „schodków" (front przechodzi w 2–3 dni, nie skokiem).
function cr(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
// Wariancja interpolowanego szumu Catmulla–Roma z węzłów N(0,1) jest mniejsza niż 1 — średnio ok. 0,7. Kompensujemy.
const KOMP = 1 / Math.sqrt(0.7);

// Węzły procesu liczone dzień po dniu powtarzają się (ten sam węzeł przez `skala` dni) — pamiętamy ostatnie 4 węzły
// na (ziarno, kanał). Czysta pamięć podręczna: wynik identyczny, a rok pogody liczy się kilka razy szybciej.
const _wezly = new Map<number, { z: number; i: number; w: [number, number, number, number] }>();
/** Gładki proces ~N(0,1) w czasie `t` (dni) o skali korelacji `skala` (dni); `kanal` rozróżnia niezależne procesy. */
export function proces(ziarno: number, kanal: number, t: number, skala: number): number {
  const x = t / skala, i = Math.floor(x), f = x - i;
  let c = _wezly.get(kanal);
  if (!c || c.z !== ziarno || c.i !== i) {
    const w: [number, number, number, number] = c && c.z === ziarno && c.i === i - 1
      ? [c.w[1], c.w[2], c.w[3], gauss3(ziarno, kanal, i + 2)]
      : [gauss3(ziarno, kanal, i - 1), gauss3(ziarno, kanal, i), gauss3(ziarno, kanal, i + 1), gauss3(ziarno, kanal, i + 2)];
    if (!c && _wezly.size > 20000) _wezly.clear();
    c = { z: ziarno, i, w }; _wezly.set(kanal, c);
  }
  return cr(c.w[0], c.w[1], c.w[2], c.w[3], f) * KOMP;
}

// Siatka regionalna: komórki ok. 1,4° szerokości × 2,2° długości (≈150 km) — tyle mniej więcej ma „regionalna" pogoda
// (np. front burzowy nad Małopolską, a na Pomorzu słońce). Interpolacja dwuliniowa między komórkami = ciągłość w przestrzeni.
const KOM_LAT = 1.4, KOM_LON = 2.2;

/** Gładki proces czasoprzestrzenny ~N(0,1): sąsiednie miasta podobne, odległe — niezależne. */
export function procesRegionalny(ziarno: number, kanal: number, t: number, skala: number, lat: number, lon: number): number {
  const y = lat / KOM_LAT, x = lon / KOM_LON;
  const iy = Math.floor(y), ix = Math.floor(x), fy = y - iy, fx = x - ix;
  const sy = fy * fy * (3 - 2 * fy), sx = fx * fx * (3 - 2 * fx);
  const k = (a: number, b: number) => proces(ziarno, kanal * 7919 + (iy + a) * 131 + (ix + b) * 31337, t, skala);
  const v = (k(0, 0) * (1 - sx) + k(0, 1) * sx) * (1 - sy) + (k(1, 0) * (1 - sx) + k(1, 1) * sx) * sy;
  // dwuliniowa mieszanka niezależnych procesów ma mniejszą wariancję w środku komórki — normujemy
  const w = Math.sqrt(((1 - sx) ** 2 + sx ** 2) * ((1 - sy) ** 2 + sy ** 2));
  return v / Math.max(0.5, w);
}

/** Odwrotna dystrybuanta N(0,1) (aproksymacja Acklama) — próg zdarzenia o zadanym prawdopodobieństwie. */
export function probit(p: number): number {
  p = Math.min(1 - 1e-9, Math.max(1e-9, p));
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Dystrybuanta N(0,1). */
export function fi(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}
