// 2.2.0 UBIÓR: ODZIEŻ WIERZCHNIA JAKO BRYŁA — kurtka, płaszcz ławkowy, bluza, spodnie dresowe i siatkowy znacznik. Dotąd wierzch był tylko
// innym kolorem obcisłej siatki koszulki (zgłoszenie: „szary kombinezon”). Powłoka powstaje z POWIERZCHNI ciała modelu 4K: pole odległości
// (IMLS z wierzchołków i normalnych) + luz kroju → siatka (surface nets) przycięta równo u dołu, przy szyi i nadgarstku, z podwiniętym
// brzegiem; zamek, listwa i kieszenie jako osobne paski na tej powierzchni. Raz na krój, a kształt osoby (morfy budowy) przenoszony z
// najbliższych wierzchołków ciała — dwie osoby mają dwie sylwetki. Te same kości co strój, jedna siatka z kolorami wierzchołków, każdy LOD.
// Kroje i wymiary: MODEL (typowa odzież ławkowa); bez logotypów — herb i producent idą z ubior3d.znakiWierzchu.
import * as THREE from "three";
import { BIODRO, DLUGOSC_UDA, KOLANO } from "./krojStroju";
import type { Rig } from "./pilkarzModel";
import { czesciSiatki } from "./wyglad3d2110";

export type KrojOdziezy = "kurtka" | "plaszcz" | "palto" | "koc" | "bluza" | "bezrekawnik" | "znacznik" | "spodnie" | "polo" | "spodenki" | "kurtkaKaptur" | "bluzaKaptur" | "kapturNaGlowie" | /** 2.3.0: obcisła warstwa pod koszulką (koszulkaWRece) */ "podkoszulek" | /** pikowana kurtka rezerwowego do bioder (siedzący) */ "kurtkaLawka";
interface Kroj { h: number; min: number[]; max: number[]; luz: (p: number[]) => number; /** ≤ 0 — zostaje */ ciecia: ((p: number[]) => number)[]; /** kolor: 0 główny, 1 dodatek, 2 ściągacz */ strefa?: ((p: number[]) => number); /** drugie ograniczenie strefy (szew rękawa) */ strefa2?: ((p: number[]) => number); strefaKol?: number; brzeg: number; spodnica?: [number, number] }
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BARK = [0.24, 1.532, 0.024], LOK = [0.418, 1.325, 0.021], NAD = [0.564, 1.186, 0.226];
/** Położenie wzdłuż ręki (m od barku; < 0 — tułów) — oś z kości modelu w spoczynku. */
export function wzdluzReki(p: number[]): number {
  const x = Math.abs(p[0]), odc = (a: number[], b: number[]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]), t = ((x - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / L; return [t, L, Math.hypot(x - a[0] - d[0] * t / L, p[1] - a[1] - d[1] * t / L, p[2] - a[2] - d[2] * t / L)]; };
  const g = odc(BARK, LOK), d = odc(LOK, NAD); return d[0] > 0 && d[2] < g[2] + 0.02 ? g[1] + d[0] : g[0];
}
const DL_REKI = 0.273 + 0.287, fala = (x: number, y: number, z: number) => Math.sin(x * 31 + y * 17) * 0.5 + Math.sin(y * 47 - z * 29 + x * 9) * 0.3 + Math.sin(z * 53 + y * 11) * 0.2;
const szyja = (gora: number) => (p: number[]) => p[1] + 0.32 * (p[2] - 0.02) - gora, mankiet = (p: number[]) => (Math.abs(p[0]) > 0.3 ? wzdluzReki(p) - (DL_REKI + 0.012) : -1);
/** Zagniecenia: przy łokciu i w pasie głębsze. */
const zagniecenia = (p: number[]) => { const r = wzdluzReki(p), lok = Math.exp(-(((r - 0.27) / 0.07) ** 2)) * (Math.abs(p[0]) > 0.28 ? 1 : 0), pas = Math.exp(-(((p[1] - 1.12) / 0.09) ** 2)); return fala(p[0], p[1] * 1.6, p[2]) * (0.0022 + 0.004 * lok + 0.003 * pas); };
const gorne = (o: { t: number; r: number; dol: number; pas: number; szyi: number; piki?: number }) => (p: number[]): number => {
  const bark = ss(0.12, 0.2, Math.abs(p[0])) * ss(1.3, 1.42, p[1]) * (1 - ss(0.12, 0.24, wzdluzReki(p))); // 2.2.0: węższa linia barku i góra rękawa — koszulka pod spodem jest tam szeroka, kurtka ją zastępuje
  const re = Math.abs(p[0]) > 0.26 ? ss(0.0, 0.08, wzdluzReki(p)) : 0, wS = ss(1.5, 1.58, p[1]) * (1 - ss(0.1, 0.16, Math.abs(p[0]))), w = o.pas * Math.exp(-(((p[1] - 1.12) / 0.12) ** 2));
  let l = (o.t + w) * (1 - re) + (o.r - 0.009 * (1 - ss(0.16, 0.26, wzdluzReki(p)))) * re; // rękaw koszulki jest już luźny
  l = l * (1 - wS) + o.szyi * wS;
  const sc = (1 - re) * (1 - ss(o.dol, o.dol + 0.05, p[1])) + re * ss(DL_REKI - 0.06, DL_REKI - 0.02, wzdluzReki(p)); // ściągacz u dołu i przy nadgarstku
  l -= sc * 0.45 * (re > 0.5 ? o.r - 0.006 : o.piki ? 0 : o.t * 0.7);
  if (o.piki) { const s = re > 0.5 ? wzdluzReki(p) : p[1]; l += o.piki * (Math.abs(Math.sin((s * Math.PI) / 0.075)) - 0.6) * (1 - wS); } // pikowanie
  l -= bark * (0.013 + 0.35 * o.t);
  return l + zagniecenia(p) * (1 - wS); };
/** Kaptur opuszczony na plecy (bryła za karkiem) — dokładany do pola kroju. */
const KAPTUR = (p: number[]) => (Math.hypot(p[0] / 0.145, (p[1] - 1.54) / 0.1, (p[2] + 0.115) / 0.075) - 1) * 0.075;
const KAPTUROWE = new Set<KrojOdziezy>(["kurtkaKaptur", "bluzaKaptur"]);
const KROJE = {} as Record<Exclude<KrojOdziezy, "koc">, Kroj>;
Object.assign(KROJE, {
  polo: { h: 0.0265, min: [-0.5, 0.86, -0.2], max: [0.5, 1.72, 0.3], luz: gorne({ t: 0.013, r: 0.027, dol: -9, pas: 0.012, szyi: 0.005 }), ciecia: [(p) => 0.94 - p[1], szyja(1.652), (p) => (Math.abs(p[0]) > 0.26 ? wzdluzReki(p) - 0.2 : -1)], brzeg: 0.008, spodnica: [0.24, 0.158] },
  podkoszulek: { h: 0.0245, min: [-0.5, 0.9, -0.2], max: [0.5, 1.7, 0.3], luz: (p) => { const re = Math.abs(p[0]) > 0.22 ? ss(0.02, 0.1, wzdluzReki(p)) : 0, sz = ss(1.5, 1.57, p[1]) * (1 - ss(0.1, 0.17, Math.abs(p[0]))), ba = ss(0.12, 0.2, Math.abs(p[0])) * ss(1.3, 1.42, p[1]) * (1 - re); return -0.0045 * (1 - re) * (1 - sz) + 0.004 * re + 0.009 * sz - 0.011 * ba - 0.022 * ss(1.062, 1.032, p[1]) * (1 - re); }, /* przy ciele; bark bez luzu koszulki, w pasie pod spodenkami */ ciecia: [(p) => 1.012 - p[1], szyja(1.625), (p) => (Math.abs(p[0]) > 0.26 ? wzdluzReki(p) - 0.17 : -1)], brzeg: 0.004 },
  spodenki: { h: 0.0245, min: [-0.36, 0.5, -0.2], max: [0.36, 1.12, 0.26], luz: (p) => 0.012 - 0.013 * ss(0.92, 0.98, p[1]) + 0.02 * ss(0.95, 0.62, p[1]) + fala(p[0], p[1], p[2]) * 0.003, ciecia: [(p) => 0.6 - p[1], (p) => p[1] - 1.01], brzeg: 0.009 },
  kapturNaGlowie: { h: 0.0265, min: [-0.24, 1.42, -0.24], max: [0.24, 2.02, 0.3], luz: (p) => 0.026 + 0.012 * ss(0.04, -0.06, p[2]) + fala(p[0], p[1], p[2]) * 0.003, ciecia: [(p) => 1.565 - p[1] - 0.3 * Math.max(0, p[2]), (p) => (p[2] > 0.03 ? 1 - Math.hypot(p[0] / 0.078, (p[1] - 1.752) / 0.125) : -1) * 0.08, (p) => Math.abs(p[0]) - 0.17], brzeg: 0.014 },
} satisfies Partial<Record<KrojOdziezy, Kroj>>, {
  palto: { h: 0.0265, min: [-0.68, 0.6, -0.22], max: [0.68, 1.72, 0.38], luz: gorne({ t: 0.026, r: 0.022, dol: -9, pas: 0.012, szyi: 0.016 }), ciecia: [(p) => 0.64 - p[1], szyja(1.64), mankiet], brzeg: 0.012, spodnica: [0.257, 0.191] },
  kurtka: { h: 0.0265, min: [-0.66, 0.86, -0.2], max: [0.66, 1.72, 0.36], luz: gorne({ t: 0.024, r: 0.02, dol: 0.93, pas: 0.012, szyi: 0.017 }), ciecia: [(p) => 0.93 - p[1], szyja(1.652), mankiet], strefa: (p) => { const f = ss(-0.03, 0.09, p[2]); return p[1] - (1.5575 + 0.0075 * f - 0.3 * Math.abs(p[0])) * f - 1.5 * (1 - f); }, /* 2.2.0: z tyłu karczek to prosta pozioma linia, z przodu lekko skośna */ /* 2.2.0: karczek kończy się równo na szwie wszycia rękawa, nie ostrym trójkątem na ramieniu — drugie cięcie, osobno (jedno wspólne dawało ząbki w narożniku) */ strefa2: (p) => 0.055 - (Math.abs(p[0]) > 0.12 ? wzdluzReki(p) : -0.2), strefaKol: 1, brzeg: 0.016, spodnica: [0.241, 0.166] },
  plaszcz: { h: 0.0265, min: [-0.68, 0.6, -0.22], max: [0.68, 1.72, 0.38], luz: gorne({ t: 0.031, r: 0.024, dol: 0.7, pas: 0.014, szyi: 0.024, piki: 0.01 }), ciecia: [(p) => 0.68 - p[1], szyja(1.668), mankiet], brzeg: 0.019, spodnica: [0.258, 0.19] },
  bluza: { h: 0.0265, min: [-0.66, 0.86, -0.2], max: [0.66, 1.72, 0.36], luz: gorne({ t: 0.0145, r: 0.013, dol: 0.945, pas: 0.008, szyi: 0.007 }), ciecia: [(p) => 0.945 - p[1], szyja(1.655), mankiet], brzeg: 0.012, spodnica: [0.237, 0.156] },
  bezrekawnik: { h: 0.0265, min: [-0.34, 0.86, -0.2], max: [0.34, 1.72, 0.26], luz: gorne({ t: 0.03, r: 0.03, dol: 0.93, pas: 0.01, szyi: 0.02, piki: 0.009 }), ciecia: [(p) => 0.93 - p[1], szyja(1.655), (p) => Math.abs(p[0]) - 0.188 - 0.06 * (1 - ss(1.28, 1.4, p[1]))], brzeg: 0.012, spodnica: [0.24, 0.162] },
  znacznik: { h: 0.0265, min: [-0.34, 0.84, -0.2], max: [0.34, 1.72, 0.26], luz: (p) => 0.024 + 0.006 * (1 - ss(0.95, 1.25, p[1])) + fala(p[0], p[1] * 0.8, p[2]) * 0.004,
    ciecia: [(p) => 0.95 - p[1], (p) => { const a = Math.abs(p[0]) / 0.105, b = (p[1] - 1.62) / (p[2] > 0.03 ? 0.13 : 0.06); return (1 - Math.hypot(a, Math.min(0, b))) * 0.1; }, (p) => Math.abs(p[0]) - (0.158 + 0.11 * (1 - ss(1.14, 1.36, p[1])))], brzeg: 0.007, spodnica: [0.24, 0.162] },
  spodnie: { h: 0.0245, min: [-0.36, 0.03, -0.2], max: [0.36, 1.12, 0.26], luz: (p) => 0.013 - 0.012 * ss(0.92, 0.99, p[1]) + 0.011 * ss(0.95, 0.55, p[1]) + 0.004 * Math.exp(-(((p[1] - 0.2) / 0.1) ** 2)) + fala(p[0] * 0.7, p[1] * (p[1] < 0.3 ? 2.2 : 1), p[2]) * (0.002 + 0.0035 * Math.exp(-(((p[1] - 0.55) / 0.08) ** 2)) + 0.0045 * Math.exp(-(((p[1] - 0.15) / 0.07) ** 2))), ciecia: [(p) => 0.072 - p[1], (p) => p[1] - 1.02], brzeg: 0.008 },
} satisfies Partial<Record<KrojOdziezy, Kroj>>);
KROJE.kurtkaLawka = { ...KROJE.kurtka, luz: gorne({ t: 0.026, r: 0.021, dol: 0.93, pas: 0.012, szyi: 0.02 }), ciecia: [(p) => 0.93 - p[1], szyja(1.662), mankiet], strefa: undefined, brzeg: 0.018 }; KROJE.kurtkaKaptur = { ...KROJE.kurtka, min: [KROJE.kurtka.min[0], KROJE.kurtka.min[1], -0.26], strefa: undefined }; KROJE.bluzaKaptur = { ...KROJE.bluza, min: [KROJE.bluza.min[0], KROJE.bluza.min[1], -0.26] };

interface Powloka { /** numer siatki (kolejność punktów) i ciało, na którym powstała */ topo?: number; cialo0?: (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[]; pos: Float32Array; nor: Float32Array; idx: number[]; /** 0 tkanina, 1 dodatek, 2 ciemna listwa / zamek, 3 podszewka */ kol: Uint8Array; si: Uint16Array; sw: Float32Array; /** najbliższe wierzchołki ciała: [część, wierzchołek] × K i wagi */ zr: Int32Array; zw: Float32Array; uv: Float32Array; /** 0 powierzchnia tkaniny, 1 podwinięty brzeg i naszyte paski (odziezSiedzaca) */ ro: Uint8Array; /** środek rozcięcia kieszeni: [prawa, lewa] — numery punktów (receNaBiodrach.celKieszeni) */ kiesz?: [number, number]; /** pierwszy punkt pasków (zamek, kieszenie) i dla każdego z nich 4 najbliższe punkty tkaniny z wagami */ pasOd?: number; pasT?: Int32Array; pasW?: Float32Array; /** sąsiedzi punktów tkaniny (sklejone położenia) */ sas?: number[][] }
let numerSiatki = 0;
const K = 4, gotowe = new WeakMap<object, Map<KrojOdziezy, Powloka | null>>();
export type Cialo = { m: THREE.SkinnedMesh; P: THREE.BufferAttribute; N: THREE.BufferAttribute }[];
/** Siatka ciała pod odzieżą: rzadka koszulka bazowa (nie HD), bez luzu materiału (strojFaldy4k: przedLuzem) — kurtka nie puchnie od luźnej koszulki. */
export const geoCiala = (m: THREE.Mesh): THREE.BufferGeometry => { const g = (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? m.geometry; return (g.userData?.zrodloP21 as THREE.BufferGeometry | undefined) ?? g; };
export const cialo = (rig: Rig): Cialo => ["Koszulka", "LacznikRekawa", "Spodnie", "Skora", "Przedramie", "Dlonie"].flatMap((c) => { const m = czesciSiatki(rig, [c])[0] as THREE.SkinnedMesh | undefined; if (!m?.isSkinnedMesh) return [];
  const g = geoCiala(m); return [{ m, P: (g.userData?.przedLuzem ?? g.getAttribute("position")) as THREE.BufferAttribute, N: g.getAttribute("normal") as THREE.BufferAttribute }]; });

/** Punkty ciała z normalną na zewnątrz (warstwy wewnętrzne koszulki odpadają — normalna do osi). */
export function punkty(C: Cialo): number[][] {
  const o: number[][] = [];
  C.forEach(({ P, N }, c) => { for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = [N.getX(i), N.getY(i), N.getZ(i)];
    if (c === 0 && Math.abs(x) < 0.2 && y < 1.5 && n[0] * x + n[2] * (z - 0.02) < 0) continue; if (c === 1 && y > 1.0 && n[0] * x + n[2] * (z - 0.02) < 0) continue; o.push([x, y, z, n[0], n[1], n[2], c, i]); } });
  return o;
}
/** Wysokość kroku spodni (m): niżej nogawki są osobno. */
const KROK_SPODNI = 0.81;
function zbuduj(rig: Rig, kr: KrojOdziezy): Powloka | null {
  const C = cialo(rig); if (C.length < 5) return null; if (kr === "koc") return zbudujKoc(C); const D0 = KROJE[kr], h = D0.h, D: Kroj = { ...D0, min: [-Math.ceil(D0.max[0] / h) * h, D0.min[1], D0.min[2]] }, pts = punkty(C), nx = 2 * Math.ceil(D.max[0] / h) + 1, ny = Math.ceil((D.max[1] - D.min[1]) / h) + 1, nz = Math.ceil((D.max[2] - D.min[2]) / h) + 1, NN = nx * ny * nz;
  // pole IMLS: średnia ważona odległości od płaszczyzn stycznych; daleko od ciała — na zewnątrz (+) albo w środku (−, zalanie od brzegu)
  const F = new Float32Array(NN), W = new Float32Array(NN), S2 = 2 * 0.017 * 0.017, R = 0.056, r = Math.ceil(R / h), id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  for (const q of pts) { const a = (q[0] - D.min[0]) / h, b = (q[1] - D.min[1]) / h, c = (q[2] - D.min[2]) / h; if (a < -r || b < -r || c < -r || a > nx + r || b > ny + r || c > nz + r) continue;
    for (let k = Math.max(0, Math.ceil(c - r)); k <= Math.min(nz - 1, c + r); k++) for (let j = Math.max(0, Math.ceil(b - r)); j <= Math.min(ny - 1, b + r); j++) for (let i = Math.max((nx - 1) >> 1, Math.ceil(a - r)); i <= Math.min(nx - 1, a + r); i++) {
      const dx = (i - a) * h, dy = (j - b) * h, dz = (k - c) * h, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R) continue; const w = Math.exp(-d2 / S2) + 1e-7, n = id(i, j, k); F[n] += w * (dx * q[3] + dy * q[4] + dz * q[5]); W[n] += w; } }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx >> 1; i++) { const a = id(i, j, k), b = id(nx - 1 - i, j, k); F[a] = F[b]; W[a] = W[b]; } // ciało symetryczne — liczona połowa
  for (let n = 0; n < NN; n++) F[n] = W[n] > 0 ? F[n] / W[n] : 1e3;
  { const st: number[] = [], zew = new Uint8Array(NN); const wrzuc = (i: number, j: number, k: number) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const n = id(i, j, k); if (zew[n] || F[n] < 0) return; zew[n] = 1; st.push(i, j, k); };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { wrzuc(0, j, k); wrzuc(nx - 1, j, k); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { wrzuc(i, j, 0); wrzuc(i, j, nz - 1); }
    while (st.length) { const k = st.pop()!, j = st.pop()!, i = st.pop()!; wrzuc(i + 1, j, k); wrzuc(i - 1, j, k); wrzuc(i, j + 1, k); wrzuc(i, j - 1, k); wrzuc(i, j, k + 1); wrzuc(i, j, k - 1); }
    for (let n = 0; n < NN; n++) if (F[n] === 1e3) F[n] = zew[n] ? 0.07 : -0.07; else if (!zew[n] && F[n] > 0) F[n] = -0.004; }
  const TALIA = kr === "plaszcz" || kr === "palto" ? 1.4 : 1.2; // 2.2.0: długa kurtka opada prosto od klatki — wcięta w pasie wyglądała jak suknia
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = [D.min[0] + i * h, D.min[1] + j * h, D.min[2] + k * h], n = id(i, j, k);
    if (D.spodnica && p[1] < TALIA && Math.abs(p[0]) < 0.34) { const e = ((Math.abs(p[0] / D.spodnica[0]) ** 2.5 + Math.abs((p[2] - 0.018) / (D.spodnica[1] * (1 - 0.14 * ss(1.05, 1.35, p[1])))) ** 2.5) ** 0.4 - 1) * D.spodnica[1] - fala(p[0], p[1], p[2]) * 0.003, t = ss(TALIA, TALIA - 0.2, p[1]) * (Math.abs(p[0]) > 0.3 && p[1] > 0.98 ? 0 : 1); F[n] = (F[n] - D.luz(p)) * (1 - t) + e * t; } // dół kurtki: jeden obwód wokół bioder, nie dwie nogawki
    else F[n] -= D.luz(p); }
  if (KAPTUROWE.has(kr)) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = id(i, j, k); F[n] = Math.min(F[n], KAPTUR([D.min[0] + i * h, D.min[1] + j * h, D.min[2] + k * h])); }
  for (let it = 0; it < 2; it++) { const G = F.slice(); for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = id(i, j, k); F[n] = G[n] * 0.4 + (G[n - 1] + G[n + 1] + G[n - nx] + G[n + nx] + G[n - nx * ny] + G[n + nx * ny]) * 0.1; } } // miękki materiał: pacha i fałdy bez ostrych załamań
  // 2.2.0: nogawki poniżej kroku to dwie osobne rury — w spoczynku uda i kolana prawie się stykają, więc pole sklejało je w jedną bryłę, a na ławce między łydkami rozciągała się płachta
  if (kr === "spodnie") for (let k = 0; k < nz; k++) for (let j = 0; j < ny && D.min[1] + j * h < KROK_SPODNI; j++) { const n = id((nx - 1) >> 1, j, k); F[n] = Math.max(F[n], 0.006); }
  const pole = (p: number[]) => { const a = Math.min(nx - 1.001, Math.max(0, (p[0] - D.min[0]) / h)), b = Math.min(ny - 1.001, Math.max(0, (p[1] - D.min[1]) / h)), c = Math.min(nz - 1.001, Math.max(0, (p[2] - D.min[2]) / h)), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k; let s = 0;
    for (let q = 0; q < 8; q++) s += F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))] * (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); return s; };
  const grad = (p: number[]) => { const e = h * 0.8, g = [0, 1, 2].map((a) => { const q = [...p], z = [...p]; q[a] += e; z[a] -= e; return pole(q) - pole(z); }), L = Math.hypot(g[0], g[1], g[2]) || 1; return g.map((x) => x / L); };
  // surface nets
  const wk = new Int32Array(NN).fill(-1), V: number[][] = []; let T: number[][] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let s = [0, 0, 0], n = 0; const f = (q: number) => F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const A = f(q), B = f(q | b); if (A < 0 === B < 0) continue; const t = A / (A - B); s = [s[0] + (q & 1) + (b === 1 ? t : 0), s[1] + ((q >> 1) & 1) + (b === 2 ? t : 0), s[2] + (q >> 2) + (b === 4 ? t : 0)]; n++; }
    if (n) { wk[id(i, j, k)] = V.length; V.push([D.min[0] + (i + s[0] / n) * h, D.min[1] + (j + s[1] / n) * h, D.min[2] + (k + s[2] / n) * h]); } }
  const kw = (a: number, b: number, c: number, d: number, odw: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (odw) T.push([a, c, b], [a, d, c]); else T.push([a, b, c], [a, c, d]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const A = F[id(i, j, k)] < 0;
    if (A !== F[id(i + 1, j, k)] < 0) kw(wk[id(i, j - 1, k - 1)], wk[id(i, j, k - 1)], wk[id(i, j, k)], wk[id(i, j - 1, k)], !A);
    if (A !== F[id(i, j + 1, k)] < 0) kw(wk[id(i - 1, j, k - 1)], wk[id(i - 1, j, k)], wk[id(i, j, k)], wk[id(i, j, k - 1)], !A);
    if (A !== F[id(i, j, k + 1)] < 0) kw(wk[id(i - 1, j - 1, k)], wk[id(i, j - 1, k)], wk[id(i, j, k)], wk[id(i - 1, j, k)], !A); }
  // równe cięcie siatki funkcją (wspólny wierzchołek na przeciętej krawędzi)
  const tnij = (f: (p: number[]) => number, obie: boolean): number[][] => { const d = V.map(f), m = new Map<string, number>(), A: number[][] = [], B: number[][] = [], prz = (a: number, b: number) => { const kl = a < b ? `${a},${b}` : `${b},${a}`; let v = m.get(kl); if (v === undefined) { const [x, y] = a < b ? [a, b] : [b, a], t = d[x] / (d[x] - d[y]); v = V.length; V.push(V[x].map((q, c) => q + (V[y][c] - q) * t)); m.set(kl, v); } return v; };
    for (const t of T) { const wn = t.filter((v) => d[v] <= 0).length; if (wn === 3) { A.push(t); continue; } if (!wn) { B.push(t); continue; } const a: number[] = [], b: number[] = [];
      for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i + 1) % 3]; (d[p] <= 0 ? a : b).push(p); if (d[p] <= 0 !== d[q] <= 0) { const x = prz(p, q); a.push(x); b.push(x); } }
      for (const [w, o] of [[a, A], [b, B]] as const) for (let i = 1; i + 1 < w.length; i++) o.push([w[0], w[i], w[i + 1]]); }
    T = A; return obie ? B : []; };
  for (const f of D.ciecia) tnij(f, false);
  { // tylko największy kawałek (bez odprysków przy cięciach)
    const oj = V.map((_, i) => i), zn = (i: number): number => { while (oj[i] !== i) i = oj[i] = oj[oj[i]]; return i; }; for (const t of T) { oj[zn(t[1])] = zn(t[0]); oj[zn(t[2])] = zn(t[0]); } const il = new Map<number, number>(); for (const t of T) il.set(zn(t[0]), (il.get(zn(t[0])) ?? 0) + 1); const n = Math.max(...il.values()); T = T.filter((t) => il.get(zn(t[0]))! > n * 0.3); }
  if (T.length < 200) return null;
  const nor = V.map(grad), kol = V.map(() => 0), glowne = V.length, rodz = new Map<number, number>();
  // brzeg podwinięty do środka (grubość materiału i wnętrze widoczne przy kołnierzu i mankiecie)
  { const kr2 = new Map<string, [number, number]>(); for (const t of T) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (!kr2.delete(`${b},${a}`)) kr2.set(`${a},${b}`, [a, b]); } const w1 = new Map<number, [number, number]>();
    const we = (v: number) => { let o = w1.get(v); if (!o) { const p = V[v], kol0 = p[1] > 1.55 && Math.abs(p[0]) < 0.15, rr = Math.hypot(p[0], p[2] - 0.02) || 1, n = kol0 ? [p[0] / rr, 0, (p[2] - 0.02) / rr] : nor[v], g = kol0 ? Math.min(D.brzeg, 0.009) : D.brzeg; /* kołnierz: podszewka równo do środka szyi — gradient przy cięciu celował w różne strony i w kołnierzu sterczały trójkąty */ o = [V.length, V.length + 1]; V.push(p.map((x, c) => x - n[c] * g * 0.35), p.map((x, c) => x - n[c] * g)); nor.push(n, n.map((x) => -x)); kol.push(kr === "znacznik" ? 2 : 0, 3); const s = [0, 0, 0]; void s; w1.set(v, o); } return o; };
    for (const [a, b] of kr2.values()) { const A = we(a), B = we(b); T.push([a, A[0], b], [b, A[0], B[0]], [A[0], A[1], B[0]], [B[0], A[1], B[1]]); } for (let i = glowne; i < V.length; i++) rodz.set(i, 1); }
  if (D.strefa) { let B = tnij(D.strefa, true); if (D.strefa2) { const T0 = T; T = B; B = tnij(D.strefa2, true); T = T0.concat(T); } while (nor.length < V.length) { nor.push(grad(V[nor.length])); kol.push(0); } const du = new Map<number, number>(); T.push(...B.map((t) => t.map((v) => { if (kol[v] === 3) return v; let q = du.get(v); if (q === undefined) { q = V.length; V.push([...V[v]]); nor.push([...nor[v]]); kol.push(1); rodz.set(q, rodz.get(v) ?? 0); du.set(v, q); } return q; }))); }
  const przedPaskami = V.length, kiesz: [number, number] = [-1, -1];
  // paski na powierzchni: zamek, listwa, kieszenie, lampas — punkt rzutowany na powłokę
  const rzut = (p: number[], d: number[]) => { let a = 0; for (let t = 0; t < 0.5; t += 0.006) { const q = p.map((x, c) => x - d[c] * t); if (pole(q) < 0) { let lo = t - 0.006, hi = t; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (pole(p.map((x, c) => x - d[c] * m)) < 0) hi = m; else lo = m; } a = hi; return p.map((x, c) => x - d[c] * a); } } return null; };
  const pasek = (lin: number[][], bok: number[], d: number[], szer: number, wys: number, k: number) => { let pop = -1; for (const s of lin) { const L = rzut(s.map((x, c) => x + bok[c] * szer / 2 + d[c] * 0.3), d), Pr = rzut(s.map((x, c) => x - bok[c] * szer / 2 + d[c] * 0.3), d); if (!L || !Pr || D.ciecia.some((f) => f(L) > 0.004)) { pop = -1; continue; }
      const b = V.length; for (const q of [L, Pr]) { const n = grad(q); V.push(q.map((x, c) => x - n[c] * 0.002), q.map((x, c) => x + n[c] * wys)); nor.push(n, n); kol.push(k, k); } if (pop >= 0) { const f = (x: number, y: number, z: number, w: number) => T.push([x, z, y], [y, z, w]); f(pop + 1, pop + 3, b + 1, b + 3); f(pop, pop + 1, b, b + 1); f(pop + 3, pop + 2, b + 3, b + 2); } pop = b; } };
  const lin = (a: number[], b: number[], n: number) => Array.from({ length: n + 1 }, (_, i) => a.map((x, c) => x + (b[c] - x) * i / n));
  if (kr === "kurtka" || kr === "kurtkaKaptur" || kr === "bluzaKaptur" || kr === "plaszcz" || kr === "bluza" || kr === "bezrekawnik" || kr === "palto" || kr === "kurtkaLawka") { const dl = kr === "plaszcz" || kr === "palto", d0 = dl ? 0.65 : 0.94; if (kr === "palto") pasek(lin([0, d0, 0], [0, 1.66, 0], 60), [1, 0, 0], [0, 0, 1], 0.042, 0.004, 0); /* 2.2.0: plisa tylko w palcie — w pikowanej kurtce jej brzeg nurkował w wałki i obok suwaka biegła druga, przerywana linia */ pasek(lin([0, d0, 0], [0, 1.66, 0], 60), [1, 0, 0], [0, 0, 1], kr === "palto" ? 0.003 : 0.009, dl ? 0.0065 : 0.0032, 2);
    // 2.3.0 (KS3): kieszeń ukośna z rozcięciem — ciemna szpara z zamkiem 16 cm, górą bliżej środka, i wypukła listwa z tkaniny po stronie przodu. WZÓR: UBR „Regulator” (kurtka noszona przy linii przez
    // trenerów Premier League, ragazziclothing.co.uk) i kurtka trenera Liverpoolu (highsnobiety.com, styl trenerów): kieszenie przy biodrze, ok. 10° od pionu. MODEL: wymiary w milimetrach.
    for (const s of [-1, 1]) { const d = [s * 0.163, 1.01, 0], g = [s * 0.132, 1.168, 0], v0 = V.length; pasek(lin(d, g, 14), [1, 0, 0], [0, 0, 1], 0.0085, 0.0022, 2); if (V.length > v0) kiesz[s < 0 ? 0 : 1] = v0 + Math.floor((V.length - v0) / 8) * 4 + 1;
      for (const [od, sz, wy, kl] of [[0.0095, 0.0105, 0.0052, 0], [0.0155, 0.0016, 0.0024, 2]] as const) pasek(lin([d[0] - s * od, d[1] - 0.004, 0], [g[0] - s * od, g[1] + 0.004, 0], 14), [1, 0, 0], [0, 0, 1], sz, wy, kl); /* listwa i szew przy niej */ } }
  if (kr === "polo") { pasek(lin([0, 1.5, 0], [0, 1.6, 0], 10), [1, 0, 0], [0, 0, 1], 0.022, 0.003, 1); }
  if (kr === "spodnie") for (const s of [-1, 1]) pasek(lin([s * 0.12, 0.98, 0.01], [s * 0.205, 0.1, 0.02], 48).map((p) => [0, p[1], p[2]]).map((p) => [s * 0.1, p[1], p[2]]), [0, 0, 1], [s, 0, 0], 0.017, 0.0022, 1);
  // wagi kości i źródło kształtu: K najbliższych wierzchołków ciała
  const CK = 0.03, mapa = new Map<string, number[]>(), kl = (a: number, b: number, c: number) => `${a},${b},${c}`; pts.forEach((q, i) => { if (q[6] === 4 && kr !== "spodnie" && Math.abs(q[0]) > 0.6) return; const k = kl(Math.floor(q[0] / CK), Math.floor(q[1] / CK), Math.floor(q[2] / CK)); (mapa.get(k) ?? mapa.set(k, []).get(k)!).push(i); });
  const n = V.length, o: Powloka = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), idx: T.flat(), kol: Uint8Array.from(kol), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zr: new Int32Array(n * K * 2), zw: new Float32Array(n * K), uv: new Float32Array(n * 2), ro: Uint8Array.from(V, (_, i) => (i >= przedPaskami ? 1 : rodz.get(i) ?? 0)) };
  const SI = C.map((c) => geoCiala(c.m).getAttribute("skinIndex")), SW = C.map((c) => geoCiala(c.m).getAttribute("skinWeight"));
  const strona = (p: number[], q: number[]) => kr !== "spodnie" || p[1] > KROK_SPODNI || q[0] * p[0] >= 0; // nogawka bierze wagi tylko ze swojej nogi
  const najblizsze = (p: number[], ile: number) => { const naj: [number, number][] = [], a = Math.floor(p[0] / CK), b = Math.floor(p[1] / CK), c = Math.floor(p[2] / CK);
    for (let z = 2; z < 6 && naj.length < ile; z++) { naj.length = 0; for (let i = -z; i <= z; i++) for (let j = -z; j <= z; j++) for (let k = -z; k <= z; k++) for (const q of mapa.get(kl(a + i, b + j, c + k)) ?? []) { const Q = pts[q], d = (Q[0] - p[0]) ** 2 + (Q[1] - p[1]) ** 2 + (Q[2] - p[2]) ** 2; if (!strona(p, Q)) continue; if (naj.length < ile || d < naj[ile - 1][0]) { naj.push([d, q]); naj.sort((x, y) => x[0] - y[0]); if (naj.length > ile) naj.pop(); } } }
    return naj; };
  const nrK = (n: string) => (C[0].m as THREE.SkinnedMesh).skeleton.bones.findIndex((b) => b.name === n), NOGI = ["thigh_l", "thigh_r", "calf_l", "calf_r", "pelvis"].map(nrK);
  V.forEach((p, v) => {
    // dół kurtki przed kroczem: po równo z obu nóg (inaczej środek z zamkiem rozchodził się na lewe i prawe udo)
    // 2.2.0: przejście z „najbliższych punktów” na „po równo z obu stron” jest płynne (1,12 → 0,94 m) — na jednej wysokości dawało uskok na biodrze i przerwany suwak
    const be = D.spodnica && Math.abs(p[0]) < 0.11 ? ss(1.12, 0.94, p[1]) : 0, t = ss(-0.11, 0.11, p[0]), naj: [number, number][] = najblizsze(p, be > 0 ? K / 2 : K).map(([d, q]) => [1 / (d + 1e-5), q]); if (be > 0) { const s0 = naj.reduce((a, [w]) => a + w, 0) || 1; for (const e of naj) e[0] *= (1 - be) / s0; for (const [x, w] of [[-0.11, 1 - t], [0.11, t]] as const) { const N2 = najblizsze([x, p[1], p[2]], K / 4), s2 = N2.reduce((a, [d]) => a + 1 / (d + 1e-5), 0) || 1; for (const [d, q] of N2) naj.push([(be * w) / (d + 1e-5) / s2, q]); } }
    const wg = new Map<number, number>(); let s = 0; naj.forEach(([w, q], i) => { const Q = pts[q]; o.zr[(v * K + i) * 2] = Q[6]; o.zr[(v * K + i) * 2 + 1] = Q[7]; o.zw[v * K + i] = w; s += w; if (Q[7] < SI[Q[6]].count) for (let x = 0; x < 4; x++) { const g = SW[Q[6]].getComponent(Q[7], x); if (g) wg.set(SI[Q[6]].getComponent(Q[7], x), (wg.get(SI[Q[6]].getComponent(Q[7], x)) ?? 0) + g * w); } });
    // 2.2.0: dół długiej kurtki to jeden płat: w staniu kolana schodzą się o 10–15 cm względem spoczynku i lewa strona płata przechodziła przez prawą (na środku pleców szwy przeskakiwały). Udział
    // ud zmienia się równo na całej szerokości, łydki liczą się jako uda, a przy biodrze 80% i przy kolanie 40% trzyma się miednicy — kurtka opada prosto (MODEL)
    if (D.spodnica && kr !== "bluza" && p[1] < 1.1 && Math.abs(p[0]) < 0.26 && NOGI.every((x) => x >= 0)) { const [ul, up, ll, lp, md] = NOGI, w = (i: number) => wg.get(i) ?? 0, T = w(ul) + w(up) + w(ll) + w(lp), u = ss(1.1, 0.9, p[1]), md0 = 0.8 - 0.4 * ss(0.95, 0.68, p[1]), t2 = Math.min(1, Math.max(0, 0.5 + p[0] / 0.44)); if (T > 0) { const L0 = w(ul) + w(ll), P0 = w(up) + w(lp); wg.delete(ll); wg.delete(lp); wg.set(ul, L0 + (T * t2 * (1 - md0) - L0) * u); wg.set(up, P0 + (T * (1 - t2) * (1 - md0) - P0) * u); wg.set(md, w(md) + T * md0 * u); } }
    for (let i = 0; i < K; i++) o.zw[v * K + i] /= s || 1; const L = [...wg].sort((x, y) => y[1] - x[1]).slice(0, 4), sm = L.reduce((q, x) => q + x[1], 0) || 1; L.forEach(([i, w], x) => { o.si[v * 4 + x] = i; o.sw[v * 4 + x] = w / sm; });
    o.pos.set(p, v * 3); o.nor.set(nor[v], v * 3); o.uv.set([Math.abs(Math.atan2(p[0], p[2] + 0.02)) * 2.4 /* lustrzanie: bez skoku na środku pleców */, p[1] * 14], v * 2); });
  // 2.2.0: zamek i kieszenie idą za TKANINĄ pod sobą (te same wagi i ten sam kształt osoby), nie za własnymi najbliższymi punktami ciała — suwak miał przerwę na biodrze
  if (przedPaskami < n && kr !== "spodnie") { const m = n - przedPaskami; o.pasOd = przedPaskami; o.pasT = new Int32Array(m * 4); o.pasW = new Float32Array(m * 4); for (let v = 0; v < m; v++) { const q = V[przedPaskami + v], N4: [number, number][] = []; for (let c = 0; c < przedPaskami; c++) { if (o.ro[c]) continue; const d = (V[c][0] - q[0]) ** 2 + (V[c][1] - q[1]) ** 2 + (V[c][2] - q[2]) ** 2; if (N4.length < 4 || d < N4[3][0]) { N4.push([d, c]); N4.sort((x, y) => x[0] - y[0]); if (N4.length > 4) N4.pop(); } }
      const wg = new Map<number, number>(), sm = N4.reduce((a, [d]) => a + 1 / (d + 1e-6), 0) || 1; N4.forEach(([d, c], x) => { const w = 1 / (d + 1e-6) / sm; o.pasT![v * 4 + x] = c; o.pasW![v * 4 + x] = w; for (let y = 0; y < 4; y++) if (o.sw[c * 4 + y]) wg.set(o.si[c * 4 + y], (wg.get(o.si[c * 4 + y]) ?? 0) + o.sw[c * 4 + y] * w); }); const L = [...wg].sort((x, y) => y[1] - x[1]).slice(0, 4), s4 = L.reduce((a, x) => a + x[1], 0) || 1; for (let x = 0; x < 4; x++) { o.si[(przedPaskami + v) * 4 + x] = L[x]?.[0] ?? 0; o.sw[(przedPaskami + v) * 4 + x] = (L[x]?.[1] ?? 0) / s4; } } }
  if (kiesz[0] >= 0 && kiesz[1] >= 0) o.kiesz = kiesz;
  return o;
}

/** Koc na nogach siedzącego: płat przed udami i kolanami w spoczynku — po zgięciu nóg leży na udach i zwisa przed goleniami. */
function zbudujKoc(C: Cialo): Powloka {
  const pts = punkty(C).filter((q) => (q[6] === 1 || q[6] === 2) && q[1] < 1.08 && q[1] > 0.2), NX = 20, NY = 34, n = (NX + 1) * (NY + 1), V: number[][] = [], idx: number[] = [], o: Powloka = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), idx, kol: new Uint8Array(n), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zr: new Int32Array(n * K * 2), zw: new Float32Array(n * K), uv: new Float32Array(n * 2), ro: new Uint8Array(n) };
  const SI = C.map((c) => geoCiala(c.m).getAttribute("skinIndex")), SW = C.map((c) => geoCiala(c.m).getAttribute("skinWeight"));
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const y = 1.03 - 0.72 * j / NY, u = i / NX * 2 - 1, x = u * (0.27 + 0.02 * Math.sin(j * 0.5)), v = V.length; let z = 0; for (const q of pts) if (Math.abs(q[1] - y) < 0.04) z = Math.max(z, q[2]);
    V.push([x, y, Math.max(0.08, z) + 0.05 - 0.26 * Math.max(0, Math.abs(u) - 0.62) ** 1.3 - 0.018 * Math.cos(u * 3.1) * ss(0.75, 0.55, y) + 0.009 * Math.sin(u * 11 + j * 0.22) * ss(0.95, 0.5, y) + 0.004 * Math.sin(j * 0.9 + u * 4)]); o.kol[v] = 0; o.uv.set([x * 8, y * 8], v * 2);
    const t = ss(-0.1, 0.1, x), m = new Map<number, number>(); [[-Math.max(0.09, Math.abs(Math.min(x, 0))), 1 - t], [Math.max(0.09, Math.max(x, 0)), t]].forEach(([cx, w], b) => { const naj: number[][] = []; pts.forEach((q, a) => { const d = (q[0] - cx) ** 2 + (q[1] - y) ** 2 + (q[2] - 0.1) ** 2 * 0.3; if (naj.length < K / 2 || d < naj[naj.length - 1][0]) { naj.push([d, a]); naj.sort((f, h) => f[0] - h[0]); if (naj.length > K / 2) naj.pop(); } });
      naj.forEach(([, a], e) => { const Q = pts[a], g = w / (K / 2), k = v * K + b * 2 + e; o.zr[k * 2] = Q[6]; o.zr[k * 2 + 1] = Q[7]; o.zw[k] = g; if (Q[7] < SI[Q[6]].count) for (let c = 0; c < 4; c++) { const s = SI[Q[6]].getComponent(Q[7], c); m.set(s, (m.get(s) ?? 0) + SW[Q[6]].getComponent(Q[7], c) * g); } }); });
    const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), sm = L.reduce((a, b) => a + b[1], 0) || 1; L.forEach(([a, w], c) => { o.si[v * 4 + c] = a; o.sw[v * 4 + c] = w / sm; });
    if (i && j) idx.push(v - 1, v, v - NX - 2, v, v - NX - 1, v - NX - 2); }
  V.forEach((p, v) => { o.pos.set(p, v * 3); o.nor.set([0, 0, 1], v * 3); }); return o;
}

/** Geometria kroju w kształcie TEJ osoby (morfy budowy z siatek ciała) i kolorach. */
export function geometriaOdziezy(rig: Rig, kr: KrojOdziezy, kolory: string[]): THREE.BufferGeometry | null {
  const kosz = czesciSiatki(rig, ["Koszulka"])[0]; if (!kosz) return null; const zr = geoCiala(kosz as THREE.Mesh);
  // 2.2.0: siatka z wypalonym kształtem osoby (lodKsztalt) dzieli `userData` ze źródłem — jeden krój dla wszystkich, a różnica kształtu dochodzi niżej. Dawniej każda taka osoba dostawała własną
  // siatkę o innej kolejności punktów, a pamięć ułożenia na ławce i krótszych list trójkątów brała cudzą (płachta między łydkami)
  const zrd = zr.userData; let m = gotowe.get(zrd); if (!m) gotowe.set(zrd, (m = new Map())); let b = m.get(kr); if (b === undefined) { b = zbuduj(rig, kr); if (b) { b.topo = ++numerSiatki; b.cialo0 = cialo(rig).map(({ m: s }) => geoCiala(s).getAttribute("position")); } m.set(kr, b); } if (!b) return null;
  const C = cialo(rig), n = b.kol.length, pos = b.pos.slice(), PT = C.map(({ m: s }) => geoCiala(s).getAttribute("position")), kol = new Float32Array(n * 3), del = new Float32Array(n * 3), k4 = kolory.map((x) => new THREE.Color(x));
  const akt = C.map(({ m: s }) => (s.morphTargetInfluences ?? []).map((w, j) => [j, w] as const).filter(([, w]) => Math.abs(w) > 1e-3)), MP = C.map(({ m: s }) => geoCiala(s).morphAttributes.position ?? []), rel = C.map(({ m: s }) => geoCiala(s).morphTargetsRelative);
  for (let v = 0; v < n; v++) { let x = 0, y = 0, z = 0; for (let i = 0; i < K; i++) { const c = b.zr[(v * K + i) * 2], q = b.zr[(v * K + i) * 2 + 1], w = b.zw[v * K + i]; { const A = PT[c], B = b.cialo0?.[c]; if (A && B && A !== B && q < A.count && A.count === B.count) { x += w * (A.getX(q) - B.getX(q)); y += w * (A.getY(q) - B.getY(q)); z += w * (A.getZ(q) - B.getZ(q)); } } for (const [j, f] of akt[c] ?? []) { const a = MP[c][j]; if (!a || q >= a.count) continue; const P = C[c].P, g = w * f; x += g * (a.getX(q) - (rel[c] ? 0 : P.getX(q))); y += g * (a.getY(q) - (rel[c] ? 0 : P.getY(q))); z += g * (a.getZ(q) - (rel[c] ? 0 : P.getZ(q))); } }
    del[v * 3] = x; del[v * 3 + 1] = y; del[v * 3 + 2] = z; const c = k4[b.kol[v]] ?? k4[0]; kol[v * 3] = c.r; kol[v * 3 + 1] = c.g; kol[v * 3 + 2] = c.b; }
  if (DLUGIE.has(kr)) { // 2.2.0: długa kurtka — kształt osoby przechodzi z koszulki na uda płynnie (12 razy średnia z sąsiadami), bez progu pod pasem
    if (!b.sas) { const wsp = new Map<string, number>(), id = Array.from({ length: n }, (_, v) => { const q = `${Math.round(b.pos[v * 3] * 1e4)},${Math.round(b.pos[v * 3 + 1] * 1e4)},${Math.round(b.pos[v * 3 + 2] * 1e4)}`, w = wsp.get(q); if (w === undefined) { wsp.set(q, v); return v; } return w; }), Z = id.map(() => new Set<number>()); for (let t = 0; t < b.idx.length; t += 3) for (let c = 0; c < 3; c++) { const x = id[b.idx[t + c]], y = id[b.idx[t + ((c + 1) % 3)]]; if (x !== y) { Z[x].add(y); Z[y].add(x); } } b.sas = id.map((x) => [...Z[x]]); }
    for (let k = 0; k < 12; k++) { const z = del.slice(); for (let v = 0; v < n; v++) { const L = b.sas[v]; if (L.length < 3 || b.pos[v * 3 + 1] > 1.3) continue; for (let c = 0; c < 3; c++) { let x = 0; for (const q of L) x += z[q * 3 + c]; del[v * 3 + c] = (z[v * 3 + c] + x / L.length) / 2; } } } }
  if (b.pasT && b.pasW && b.pasOd !== undefined) for (let v = b.pasOd; v < n; v++) for (let c = 0; c < 3; c++) { let x = 0; for (let i = 0; i < 4; i++) x += b.pasW[(v - b.pasOd) * 4 + i] * del[b.pasT[(v - b.pasOd) * 4 + i] * 3 + c]; del[v * 3 + c] = x; }
  for (let v = 0; v < n * 3; v++) pos[v] += del[v];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(b.nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(b.uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(kol, 3)); g.userData.ro = b.ro; g.userData.topo = b.topo; g.userData.kiesz = b.kiesz;
  g.setAttribute("skinIndex", new THREE.BufferAttribute(b.si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(b.sw, 4)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(b.idx) : Uint16Array.from(b.idx), 1)); if (kr === "koc") g.setAttribute("normal", new THREE.BufferAttribute(b.nor.slice(), 3)), g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return g;
}
const DLUGIE = new Set<KrojOdziezy>(["plaszcz", "palto"]), mat = new Map<string, THREE.Material>();
function material(kr: KrojOdziezy, lekka: boolean): THREE.Material {
  const siatka = kr === "znacznik", piki = kr === "plaszcz" || kr === "kurtkaLawka" || kr === "bezrekawnik", kl = `${siatka ? "z" : piki ? "p" : kr === "bluza" || kr === "spodnie" || kr === "palto" || kr === "koc" || kr === "podkoszulek" ? "d" : "n"}|${lekka}`; let m = mat.get(kl) as THREE.MeshStandardMaterial | undefined; if (m) return m;
  m = lekka ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) as unknown as THREE.MeshStandardMaterial : new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, metalness: 0, roughness: siatka ? 0.8 : kr === "bluza" || kr === "spodnie" || kr === "palto" || kr === "koc" ? 0.92 : 0.58 });
  if (siatka && typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); if (x) { x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 64); x.fillStyle = "rgba(0,0,0,.42)"; for (const [a, b] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; } m.transparent = true; m.opacity = 0.9; }
  if (piki && !lekka && typeof document !== "undefined") { // pikowanie: wałki co 7,5 cm; 2.2.0: szew w odcieniu kurtki, wąski i miękki, z drobnymi zmarszczkami w poprzek (dawniej czarna kreska z jasną krawędzią). WZÓR: oficjalna galeria klubu (lechpoznan.pl, Cracovia – Lech, grudzień 2026: kurtki na ławce i trenerów)
    const W = 128, plotno = (f: (u: number, x: number) => number) => { const c = document.createElement("canvas"); c.width = c.height = W; const k = c.getContext("2d"); if (k) for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = Math.round(255 * f(Math.abs((y + 0.5) / (W / 2) - 1), (x / W) * Math.PI * 2)); k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(x, y, 1, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 0.95); t.anisotropy = 4; return t; }, marszcz = (x: number) => 0.5 + 0.22 * Math.sin(5 * x) + 0.18 * Math.sin(8 * x + 1.3) + 0.1 * Math.sin(13 * x + 4);
    m.map = plotno((u, x) => 1 - 0.07 * u ** 3 - 0.17 * ss(0.955, 0.985, u) - 0.05 * marszcz(x) * ss(0.7, 0.95, u)); m.map.colorSpace = THREE.SRGBColorSpace; m.bumpMap = plotno((u, x) => 0.95 * Math.sqrt(Math.max(0, 1 - u ** 4)) * (1 - 0.3 * marszcz(x) * ss(0.45, 0.9, u))); m.bumpScale = 2.2; }
  m.userData.wspolny = true; mat.set(kl, m); return m;
}
const CHOWA: Record<KrojOdziezy, string[]> = { kurtkaLawka: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], kurtka: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], plaszcz: ["Koszulka", "LacznikRekawa", "Przedramie", "Spodenki", "KolnierzSzyi"], palto: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], koc: [], podkoszulek: ["Koszulka", "LacznikRekawa", "KolnierzSzyi"], polo: ["Koszulka", "LacznikRekawa", "KolnierzSzyi"], spodenki: ["Spodenki", "Spodnie", "Lajkry"], kurtkaKaptur: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], bluzaKaptur: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], kapturNaGlowie: [], bluza: ["Koszulka", "LacznikRekawa", "Przedramie", "KolnierzSzyi"], bezrekawnik: [], znacznik: [], spodnie: ["Spodnie", "Spodenki", "Lajkry"] };
/** Plany 1–2 to jedna scalona siatka — części zakryte odzieżą wypadają z jej indeksu (stary rękaw koszulki przebijał węższą kurtkę). */
const NR_CZESCI: Record<string, number> = { Koszulka: 4, Przedramie: 1, Spodenki: 5, Spodnie: 11 };
function lodPodOdzieza(rig: Rig): void {
  const ukr = new Set<number>(); rig.korzen.traverse((o) => { if ((o.userData.podOdzieza as string[] | undefined)?.length && NR_CZESCI[o.userData.czesc as string]) ukr.add(NR_CZESCI[o.userData.czesc as string]); });
  if (ukr.has(5) || ukr.has(11)) { ukr.add(5); ukr.add(11); }
  rig.korzen.traverse((o) => { const m = o as THREE.Mesh, cz = m.userData?.czesc; if (!m.isMesh || (cz !== "StrojLod" && cz !== "SkoraLod")) return; const g = m.geometry, N = g.getAttribute("_czesc"), I = (m.userData.indeksPelny as THREE.BufferAttribute | undefined) ?? g.index; if (!N || !I) return;
    if (!ukr.size) { if (m.userData.indeksPelny) { g.setIndex(I); delete m.userData.indeksPelny; } return; }
    m.userData.indeksPelny = I; const w: number[] = [], z = (i: number) => ukr.has(Math.round(N.getX(i))) && (cz === "StrojLod" || Math.round(N.getX(i)) === 1); for (let t = 0; t + 2 < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!(z(a) && z(b) && z(c))) w.push(a, b, c); } g.setIndex(w); });
}
/** Zakłada odzież (kolory: główny, dodatek, zamek/listwa, podszewka). Widoczna na każdym planie. false — model bez części 4K (zostaje dawny wierzch). */
export function zalozOdziez(rig: Rig | undefined, kr: KrojOdziezy, kolory: string[], lekka = false): boolean {
  if (!rig) return false; const kosz = czesciSiatki(rig, ["Koszulka"])[0] as THREE.SkinnedMesh | undefined; if (!kosz?.isSkinnedMesh || !kosz.parent) return false;
  zdejmijOdziez(rig, kr); const g = geometriaOdziezy(rig, kr, kolory); if (!g) return false;
  const m = new THREE.SkinnedMesh(g, material(kr, lekka)); m.name = `odziez-${kr}`; m.bind(kosz.skeleton, kosz.bindMatrix); m.bindMode = kosz.bindMode; m.position.copy(kosz.position); m.quaternion.copy(kosz.quaternion); m.scale.copy(kosz.scale);
  m.userData.czesc = "Odziez"; m.userData.wszystkieLod = true; m.castShadow = !lekka; m.frustumCulled = false; if (kr === "znacznik") m.renderOrder = 2; kosz.parent.add(m);
  for (const s of czesciSiatki(rig, CHOWA[kr])) { s.userData.podOdzieza = ((s.userData.podOdzieza as string[] | undefined) ?? []).concat(kr); s.layers.disableAll(); }
  lodPodOdzieza(rig); zapiszKieszenie(rig); spodniePodPlaszczem(rig); return true;
}
/** Chowa części stroju pod ubraniem `klucz` spoza tego pliku (koszulkaWRece: koszulka rywala) — na każdym planie, tak samo jak zalozOdziez. */
export function zaslonCzesci(rig: Rig, czesci: string[], klucz: string): void { for (const s of czesciSiatki(rig, czesci)) { s.userData.podOdzieza = ((s.userData.podOdzieza as string[] | undefined) ?? []).concat(klucz); s.layers.disableAll(); } lodPodOdzieza(rig); }
export function odslonCzesci(rig: Rig, klucz: string): void { zdejmijOdziez(rig, klucz as KrojOdziezy); }
/** Zdejmuje odzież (bez `kr` — całą) i odsłania strój. */
export function zdejmijOdziez(rig: Rig | undefined, kr?: KrojOdziezy): void {
  if (!rig) return; const us: THREE.Mesh[] = []; rig.korzen.traverse((o) => { if (o.userData.czesc === "Odziez" && (!kr || o.name === `odziez-${kr}`)) us.push(o as THREE.Mesh); const p = o.userData.podOdzieza as string[] | undefined; if (p) { const z = kr ? p.filter((x) => x !== kr) : []; if (z.length) o.userData.podOdzieza = z; else { delete o.userData.podOdzieza; o.layers.enable(0); } } });
  for (const m of us) { m.removeFromParent(); if (!m.userData.wspolnaSiatka) m.geometry.dispose(); }
  if (us.length) { lodPodOdzieza(rig); zapiszKieszenie(rig); }
}
/** 2.3.0: pod długą kurtką spodnie dresowe nad jej dołem przylegają do uda (do 2,4 cm węższe) — przy szerokich udach przebijały płaszcz. Siatka spodni jest własna tej osoby. */
function spodniePodPlaszczem(rig: Rig): void {
  const sp = rig.korzen.getObjectByName("odziez-spodnie") as THREE.Mesh | undefined; if (!sp || sp.geometry.userData.podPlaszczem || ![...DLUGIE].some((k) => rig.korzen.getObjectByName(`odziez-${k}`))) return;
  const g = sp.geometry, P = g.getAttribute("position"); g.userData.podPlaszczem = true;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = ss(0.68, 0.76, y) * (1 - ss(1.02, 1.08, y)); if (!w || Math.abs(x) < 0.02) continue; const zn = x < 0 ? -1 : 1, t = BIODRO.y - y, cx = zn * (BIODRO.x + ((KOLANO.x - BIODRO.x) / DLUGOSC_UDA) * t), cz = BIODRO.z + ((KOLANO.z - BIODRO.z) / DLUGOSC_UDA) * t, dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz); if (r > 0.04) { const k = 1 - (0.024 * w) / r; P.setXYZ(i, cx + dx * k, y, cz + dz * k); } }
  P.needsUpdate = true;
}
/** Wierzchnia odzież z kieszeniami (poza „dłonie w kieszeniach”); znacznik na kurtce zasłania kieszenie. */
function zapiszKieszenie(rig: Rig): void { const w = wierzchniaOdziez(rig); rig.korzen.userData.kieszenie = w?.geometry.userData.kiesz ? w : undefined; }
const hex = (c: THREE.Color) => `#${c.getHexString()}`;
/** Zestaw kolorów odzieży: główny, dodatek, zamek/listwa (ciemny odcień), podszewka. */
export function koloryOdziezy(kolor: string, dodatek: string): string[] { const c = new THREE.Color(kolor); return [kolor, dodatek, hex(c.clone().lerp(new THREE.Color("#050608"), 0.8)), hex(c.clone().multiplyScalar(0.45))]; }
/** Spodnie dresowe do kurtki: ten sam ton, wyraźnie inny odcień (ciemniejsze; przy bardzo ciemnej kurtce grafit). */
export function odcienSpodni(kolor: string): string { const c = new THREE.Color(kolor), j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return hex(j < 0.03 ? c.lerp(new THREE.Color("#4b515c"), 0.45) : c.lerp(new THREE.Color("#14171d"), 0.72)); }
/** Wierzchnia warstwa odzieży na tułowiu (do przyszycia herbu i logo) — null, gdy postać jej nie nosi. */
export function wierzchniaOdziez(rig: Rig): THREE.SkinnedMesh | null { let w: THREE.SkinnedMesh | null = null; rig.korzen.traverse((o) => { if (o.userData.czesc === "Odziez" && o.name !== "odziez-spodnie" && o.name !== "odziez-koc" && (!w || o.name === "odziez-znacznik")) w = o as THREE.SkinnedMesh; }); return w; }
/** Buduje bryły krojów z wyprzedzeniem (ekran ładowania, porcja na krój) — w trakcie meczu zostaje tylko przeniesienie kształtu osoby. */
export function przygotujOdziez(rig: Rig | undefined, kr: KrojOdziezy): void { if (rig) geometriaOdziezy(rig, kr, ["#ffffff", "#ffffff", "#ffffff", "#ffffff"])?.dispose(); }
