// Siatka bramki jako TKANINA (sesja 4, mechanizm wspólny: mecz 11 × 11, hale, plaża — każda bramka z `siatkaNaBramke`).
// Węzły siatki to cząstki (Verlet), linki to więzy odległości działające tylko przy rozciąganiu (linka nie stawia oporu przy
// ściskaniu i nie ma sztywności na ścinanie — jak prawdziwa siatka). Przypięcia jak przy prawdziwym zawieszeniu: słupki,
// poprzeczka, ziemia (szpilki / dolna rura), a przy siatce „box” także tylna rura stelaża i tylne pionowe wysięgniki; siatka
// „chmurka” wisi luźno (tylko narożniki tylnej górnej krawędzi). Zderzenia: piłka (kula), zawodnicy i bramkarz (kapsuły),
// ziemia. Wiatr: siła na węzłach z deterministycznym porywem (fala trójkątna — bez sin/cos).
// Piłkę prowadzi rdzeń (rdzen/pilka.ts: sprężyna siatki), tkanina tylko ODPOWIADA na jej położenie — więc wynik i tor piłki
// są identyczne w meczu, w powtórce i w szybkim silniku; ten sam przebieg piłki → ten sam ruch siatki (stały krok 1/120 s,
// stała liczba iteracji, tylko √ i działania arytmetyczne).
// LOD: odstęp węzłów i liczba iteracji zależą od szczebla jakości; nigdy wyłączona (gol zawsze porusza siatkę).
// Prawdziwe oczko ok. 12 cm i linka 3–4 mm rysuje tekstura (siatkaBramki.teksturaSiatki); siatka cząstek jest rzadsza.
import * as THREE from "three";
import { gladkaSiatka, przepiszGladka, type GladkaSiatka } from "../mecz2/silnik/obraz/siatkaGladka";

/** Kształt siatki w układzie bramki: x = głębokość (0 = linia bramkowa, w stronę siatki), y w górę, z wzdłuż poprzeczki. */
export interface KsztaltSiatki { W: number; H: number; /** głęb. u góry */ Dg: number; /** głęb. przy ziemi */ Dd: number; luzna: boolean }
export interface Tkanina {
  n: number; p: Float32Array; pp: Float32Array; stala: Uint8Array; /** normalna ściany (na zewnątrz bramki) */ nrm: Float32Array;
  /** pary węzłów i długości spoczynkowe */ k: Uint32Array; L: Float32Array;
  /** render: wierzchołek → węzeł */ mapa: Uint32Array; uv: Float32Array; idx: Uint32Array;
  odstep: number; ksztalt: KsztaltSiatki; uspiona: number;
}
export interface WejscieTkaniny {
  /** kule [x, y, z, r, strona] w układzie bramki; strona +1 — piłka w bramce (pcha siatkę na zewnątrz), −1 — z zewnątrz */ kule: number[][];
  /** kapsuły pionowe [x, z, y0, y1, r] */ kapsuly: number[][];
  /** wiatr [m/s] w układzie bramki (x, z) */ wiatr: [number, number];
  /** czas meczu [s] — porywy wiatru */ t: number;
}

const DT = 1 / 120;
const G = 9.80665;

/** Buduje tkaninę: tył (trapez w przekroju), dwa boki, dach. `odstep` — odległość węzłów [m]. */
export function zbudujTkanine(k: KsztaltSiatki, odstep: number): Tkanina {
  const { W, H, Dg, Dd } = k;
  const nu = Math.max(4, Math.round(W / odstep)), nv = Math.max(3, Math.round(H / odstep)), ns = Math.max(2, Math.round(Math.max(Dg, Dd, 0.3) / odstep));
  const klucz = new Map<string, number>(); const pos: number[] = []; const stale: number[] = []; const nrm: number[] = [];
  let nTeraz: [number, number, number] = [1, 0, 0];
  const glebNa = (v: number) => Dd + (Dg - Dd) * v; // głębokość tyłu na wysokości v·H
  const wezel = (x: number, y: number, z: number, st: boolean) => {
    const kk = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let i = klucz.get(kk);
    if (i === undefined) { i = pos.length / 3; klucz.set(kk, i); pos.push(x, y, z); stale.push(st ? 1 : 0); nrm.push(...nTeraz); }
    else if (st) stale[i] = 1;
    return i;
  };
  // linki dłuższe od odległości węzłów — siatka zwisa pod własnym ciężarem i ma zapas na worek (box ciasny, chmurka luźna; MODEL)
  const luz = k.luzna ? 1.1 : 1.04;
  const pary = new Map<string, number>(); const kon: number[] = []; const dl: number[] = [];
  const linka = (a: number, b: number) => {
    const kk = a < b ? `${a}_${b}` : `${b}_${a}`; if (pary.has(kk) || a === b) return; pary.set(kk, 1);
    const dx = pos[3 * a] - pos[3 * b], dy = pos[3 * a + 1] - pos[3 * b + 1], dz = pos[3 * a + 2] - pos[3 * b + 2];
    kon.push(a, b); dl.push(Math.sqrt(dx * dx + dy * dy + dz * dz) * luz);
  };
  const mapa: number[] = [], uv: number[] = [], idx: number[] = [];
  // panel: siatka (A+1)×(B+1) z funkcji położenia, przypięć i UV [m]
  const panel = (A: number, B: number, f: (a: number, b: number) => [number, number, number], st: (a: number, b: number) => boolean, fuv: (x: number, y: number, z: number) => [number, number]) => {
    const id: number[] = [], r0 = mapa.length;
    for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) {
      const [x, y, z] = f(a / A, b / B); const i = wezel(x, y, z, st(a / A, b / B)); id.push(i);
      mapa.push(i); uv.push(...fuv(x, y, z));
    }
    for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) {
      const i = id[b * (A + 1) + a];
      if (a < A) linka(i, id[b * (A + 1) + a + 1]);
      if (b < B) linka(i, id[(b + 1) * (A + 1) + a]);
      if (a < A && b < B) { const q = r0 + b * (A + 1) + a; idx.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
    }
  };
  const naRogu = (z: number) => Math.abs(Math.abs(z) - W / 2) < 1e-6;
  const tylnaRura = !k.luzna;
  // tył: u wzdłuż szerokości, v od ziemi do góry (normalna prostopadła do pochylonej ściany)
  { const dx = Dg - Dd, l = Math.hypot(dx, H) || 1; nTeraz = [H / l, -dx / l, 0]; }
  panel(nu, nv, (u, v) => [glebNa(v), v * H, -W / 2 + u * W],
    (u, v) => v === 0 || (v === 1 && (tylnaRura || u === 0 || u === 1)) || (tylnaRura && (u === 0 || u === 1)),
    (x, y, z) => [z, Math.hypot(y, x - Dd)]);
  // boki: s od słupka (0) do tyłu (1), v od ziemi do poprzeczki
  for (const zs of [-W / 2, W / 2]) nTeraz = [0, 0, Math.sign(zs)], panel(ns, nv, (s, v) => [s * glebNa(v), v * H, zs],
    (s, v) => s === 0 || v === 0 || (tylnaRura && s === 1) || (v === 1 && (s === 1 || tylnaRura)),
    (x, y) => [x, y]);
  // dach: s od poprzeczki do tyłu, u wzdłuż szerokości
  nTeraz = [0, 1, 0];
  if (Dg > 0.05) panel(nu, ns, (u, s) => [s * Dg, H, -W / 2 + u * W],
    (u, s) => s === 0 || (s === 1 && (tylnaRura || u === 0 || u === 1)) || naRogu(-W / 2 + u * W) && tylnaRura,
    (x, _y, z) => [z, x]);
  const n = pos.length / 3;
  return {
    n, p: new Float32Array(pos), pp: new Float32Array(pos), stala: new Uint8Array(stale), nrm: new Float32Array(nrm),
    k: new Uint32Array(kon), L: new Float32Array(dl), mapa: new Uint32Array(mapa), uv: new Float32Array(uv), idx: new Uint32Array(idx),
    odstep, ksztalt: k, uspiona: 0,
  };
}

/** Fala trójkątna 0..1 o okresie `T` (porywy wiatru bez funkcji trygonometrycznych). */
const tri = (t: number, T: number) => { const f = t / T - Math.floor(t / T); return f < 0.5 ? 2 * f : 2 - 2 * f; };

/** Jeden krok 1/120 s. `iter` — iteracje więzów (LOD). Zwraca energię ruchu (do usypiania). */
export function krokTkaniny(t: Tkanina, we: WejscieTkaniny, iter: number): number {
  const { p, pp, stala, n } = t;
  // wiatr: siła na węźle ∝ v² (opór linek), porywy 0,55–1,0 nakładające się z dwóch okresów; składowa z boku działa na
  // tył siatki, wzdłuż — na boki (uproszczenie: jednakowa na wszystkich węzłach)
  const por = 0.55 + 0.3 * tri(we.t, 3.7) + 0.15 * tri(we.t + 1.3, 1.9);
  const wx = we.wiatr[0] * Math.abs(we.wiatr[0]) * 0.012 * por, wz = we.wiatr[1] * Math.abs(we.wiatr[1]) * 0.012 * por;
  const tl = 0.968, d2 = DT * DT; let E = 0;
  for (let i = 0; i < n; i++) {
    if (stala[i]) continue;
    const j = 3 * i, dX = p[j] - pp[j], dY = p[j + 1] - pp[j + 1], dZ = p[j + 2] - pp[j + 2], op = tl / (1 + 0.33 * Math.sqrt(dX * dX + dY * dY + dZ * dZ));
    for (let c = 0; c < 3; c++) {
      const x = p[j + c], v = (x - pp[j + c]) * op;
      const a = c === 1 ? -G * 0.85 : c === 0 ? wx : wz; // ciężar linek częściowo niesiony przez napięcie — mniejsze efektywne g (MODEL)
      pp[j + c] = x; p[j + c] = x + v + a * d2; E += v * v;
    }
  }
  const { k, L } = t;
  for (let it = 0; it < iter; it++) {
    for (let e = 0; e < L.length; e++) {
      const a = 3 * k[2 * e], b = 3 * k[2 * e + 1];
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d <= L[e] || d < 1e-9) continue; // linka: tylko rozciąganie
      const sa = stala[a / 3] ? 0 : 1, sb = stala[b / 3] ? 0 : 1, sw = sa + sb; if (!sw) continue;
      const kor = ((d - L[e]) / d) * 0.9; // linka sprężysta (PP rozciąga się pod mocnym strzałem; fala naprężenia idzie przez kilka kroków)
      const fa = (kor * sa) / sw, fb = (kor * sb) / sw;
      p[a] += dx * fa; p[a + 1] += dy * fa; p[a + 2] += dz * fa;
      p[b] -= dx * fb; p[b + 1] -= dy * fb; p[b + 2] -= dz * fb;
    }
    kolizje(t, we);
  }
  return E;
}

function kolizje(t: Tkanina, we: WejscieTkaniny) {
  const { p, stala, n } = t;
  // piłka: zderzenie JEDNOSTRONNE wzdłuż normalnej ściany węzła — węzeł zostaje po zewnętrznej stronie piłki (piłka w bramce)
  // albo po wewnętrznej (uderzenie z zewnątrz), więc szybka piłka nie przelatuje między węzłami, a więzy nie „przeciągają”
  // węzła przez środek piłki. Promień w płaszczyźnie ściany ≥ ¾ odstępu węzłów (rzadka siatka LOD też otula piłkę).
  const { nrm } = t;
  for (const [kx, ky, kz, kr, sg] of we.kule) {
    const r = Math.max(kr + 0.004, t.odstep * 0.75), r2 = r * r, sgn = sg ?? 1;
    for (let i = 0; i < n; i++) {
      if (stala[i]) continue;
      const j = 3 * i, dx = p[j] - kx, dy = p[j + 1] - ky, dz = p[j + 2] - kz;
      const dn = dx * nrm[j] + dy * nrm[j + 1] + dz * nrm[j + 2], t2 = dx * dx + dy * dy + dz * dz - dn * dn;
      if (t2 >= r2 || dn * sgn < -1.2) continue; // poza zasięgiem w płaszczyźnie ściany albo inna ściana daleko z tyłu
      const h = Math.sqrt(r2 - t2), cel = sgn > 0 ? Math.max(dn, h) : Math.min(dn, -h);
      if (cel === dn) continue;
      const w = cel - dn; p[j] += nrm[j] * w; p[j + 1] += nrm[j + 1] * w; p[j + 2] += nrm[j + 2] * w;
    }
  }
  for (const [cx, cz, y0, y1, cr] of we.kapsuly) {
    const r2 = cr * cr;
    for (let i = 0; i < n; i++) {
      if (stala[i]) continue;
      const j = 3 * i, y = p[j + 1]; if (y < y0 - cr || y > y1 + cr) continue;
      const dx = p[j] - cx, dz = p[j + 2] - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r2 || d2 < 1e-12) continue;
      const d = Math.sqrt(d2), s = (cr - d) / d; p[j] += dx * s; p[j + 2] += dz * s;
    }
  }
  for (let i = 0; i < n; i++) if (p[3 * i + 1] < 0.004) p[3 * i + 1] = 0.004;
}

/** Szczebel jakości → odstęp węzłów [m] i iteracje (4K: najgęstsza; słaby telefon: rzadka, ale zawsze aktywna). */
export function lodTkaniny(szczebel: string): { odstep: number; iter: number } {
  if (szczebel === "4K") return { odstep: 0.16, iter: 12 };
  if (szczebel === "wysoka" || szczebel === "ultra") return { odstep: 0.22, iter: 10 };
  if (szczebel === "srednia" || szczebel === "średnia") return { odstep: 0.3, iter: 9 };
  return { odstep: 0.36, iter: 8 };
}

// ——— podpięcie do sceny three.js: zamienia płaskie siatki z `siatkaNaBramke` na tkaninę ———
export interface SiatkaSceny { g: THREE.Object3D; strona: number; t: Tkanina; geo: THREE.BufferGeometry; mesh: THREE.Mesh; iter: number; reszta: number; ostPilka: number[] | null; wBramce: boolean }

/** Wyszukuje bramki (grupy z `userData.siatka`), ukrywa ich płaskie siatki i dokłada tkaninę z tym samym materiałem. */
/** Tekstura siatki wg prawdziwej: oczko 12 cm, linka ok. 4 mm, węzły na skrzyżowaniach (karty producentów — docs/ARCHITEKTURA_MECZ3D).
 *  Kafel 4 × 4 oczka = 0,48 m, 512 px (≈ 1067 px/m → linka ≈ 4 px). Przezroczyste tło: mipmapy uśredniają linki do niskiej
 *  krycia, więc z kamery TV siatka jest delikatna, a z bliska widać pojedyncze linki i węzły. */
export const KAFEL_SIATKI = 0.48;
let _tex: THREE.CanvasTexture | null = null;
export function teksturaLinek(): THREE.CanvasTexture {
  if (_tex) return _tex;
  const N = 512, o = N / 4, c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d")!; g.clearRect(0, 0, N, N);
  // lekka „mgiełka” między linkami: z daleka (mipmapy) siatka czyta się jak jasny welon — widać kształt worka z kamery TV
  g.fillStyle = "rgba(255,255,255,0.035)"; g.fillRect(0, 0, N, N);
  g.strokeStyle = "rgba(248,248,246,0.92)"; g.lineWidth = 4; g.lineCap = "round";
  for (let i = 0; i <= 4; i++) { const x = i * o; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(N, x); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,1)"; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { g.beginPath(); g.arc(i * o, j * o, 4.2, 0, Math.PI * 2); g.fill(); }
  // ciemniejszy rdzeń linki (skręt, cień) — linka nie jest płaską białą kreską
  g.strokeStyle = "rgba(170,172,170,0.55)"; g.lineWidth = 1.2;
  for (let i = 0; i <= 4; i++) { const x = i * o + 0.8; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, N); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(N, x); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; _tex = t; return t;
}

/** Tylny stelaż (rura górna, dolna i wysięgniki w narożnikach), gdy bramka stadionu go nie ma — siatka „box” wisi na nim. */
function stelaz(g: THREE.Object3D, k: KsztaltSiatki, strona: number) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.4, metalness: 0.55 });
  const rura = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; m.name = "stelazSiatki"; g.add(m); };
  const { W, H, Dg, Dd } = k, x = (d: number) => d * strona;
  for (const z of [-W / 2, W / 2]) { rura(new THREE.Vector3(x(Dd), 0, z), new THREE.Vector3(x(Dg), H, z), 0.025); rura(new THREE.Vector3(0, H - 0.02, z), new THREE.Vector3(x(Dg), H - 0.02, z), 0.02); rura(new THREE.Vector3(0, 0.02, z), new THREE.Vector3(x(Dd), 0.02, z), 0.018); }
  rura(new THREE.Vector3(x(Dg), H, -W / 2), new THREE.Vector3(x(Dg), H, W / 2), 0.025);
  rura(new THREE.Vector3(x(Dd), 0.02, -W / 2), new THREE.Vector3(x(Dd), 0.02, W / 2), 0.018);
}

/** Materiał linek: krycie rośnie, gdy patrzymy na siatkę pod ostrym kątem (linki nakładają się w rzucie — jak w prawdziwej
 *  siatce: fałdy worka i boki czytają się jaśniej, płaska siatka na wprost — delikatnie). Normalne z tkaniny co klatkę. */
export function materialLinek(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map: teksturaLinek(), transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xf4f4f2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vNs; varying vec3 vVs;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vNs = normalize(normalMatrix * normal); vVs = -mvPosition.xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vNs; varying vec3 vVs;\nvoid main() {")
      .replace("#include <opaque_fragment>", [
        // z bliska: pojedyncze linki (tekstura); od ok. 25 m: oczka zlewają się w blady szaro-biały welon (jak siatka w TV —
        // Gra B N2 @0:24), bez regularnej kratki; ostry kąt patrzenia (fałdy worka, boki) — gęściej
        "float kat = 1.0 - abs(dot(normalize(vNs), normalize(vVs)));",
        "float dal = smoothstep(18.0, 40.0, length(vVs));",
        "float welon = 0.075 + 0.255 * kat * kat;",
        "diffuseColor.a = mix(min(1.0, diffuseColor.a * (0.8 + 2.6 * kat * kat)), welon, dal);",
        "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.81, 0.80), dal);",
        "  #include <opaque_fragment>"].join("\n"));
  };
  m.customProgramCacheKey = () => "linkiSiatki2";
  return m;
}

export function podepnijTkaniny(scena: THREE.Object3D, szczebel: string): SiatkaSceny[] {
  const { odstep, iter } = lodTkaniny(szczebel);
  const out: SiatkaSceny[] = [];
  const grupy: THREE.Object3D[] = []; scena.traverse((o) => { if (o.userData?.siatka) grupy.push(o); });
  for (const g of grupy) {
    const boki = g.children.find((c) => c.name === "siatkaBoki") as THREE.Mesh | undefined;
    if (!boki) continue;
    const P = (boki.geometry as THREE.BufferGeometry).getAttribute("position") as THREE.BufferAttribute;
    const UV = (boki.geometry as THREE.BufferGeometry).getAttribute("uv") as THREE.BufferAttribute;
    let sx = 0, yMax = 0, uvY = 1, zMax = 0;
    for (let i = 0; i < P.count; i++) { sx += P.getX(i); zMax = Math.max(zMax, Math.abs(P.getZ(i))); if (P.getY(i) > yMax && Math.abs(Math.abs(P.getZ(i)) - zMax) < 1e-3) { yMax = P.getY(i); uvY = UV.getY(i); } }
    const strona = sx >= 0 ? 1 : -1, kafel = yMax > 0 && uvY > 0 ? yMax / uvY : 0.4;
    const ud = g.userData.siatka as { napiecie?: string; glebGora?: number; glebDol?: number };
    const ks: KsztaltSiatki = { W: zMax * 2, H: yMax, Dg: ud.glebGora ?? 2, Dd: ud.glebDol ?? 2, luzna: ud.napiecie === "chmurka" };
    const t = zbudujTkanine(ks, odstep);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(t.mapa.length * 3); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    void kafel; const uv = new Float32Array(t.uv.length); for (let i = 0; i < uv.length; i++) uv[i] = t.uv[i] / KAFEL_SIATKI;
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(t.idx, 1));
    const mat = materialLinek();
    const gladka = gladkaSiatka(t, KAFEL_SIATKI), mesh = new THREE.Mesh(gladka.geo, mat); mesh.name = "siatkaTkanina"; gladka.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 7); mesh.onBeforeRender = () => gladka.narysowana(); mesh.renderOrder = boki.renderOrder;
    g.add(mesh); boki.visible = false;
    // stelaż: jeśli bramka nie ma rur za linią bramkową (wysięgniki stadionu), siatka „box” wisi na własnym stelażu
    let maRury = false; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.geometry as THREE.BufferGeometry).type === "CylinderGeometry" && Math.abs(m.position.x) > 0.5) maRury = true; });
    if (!maRury && !ks.luzna) stelaz(g, ks, strona);
    g.traverse((o) => { if (o.name === "siatka") o.visible = false; });
    const s: SiatkaSceny = { g, strona, t, geo, mesh, iter, reszta: 0, ostPilka: null, wBramce: false }; (s as { gladka?: GladkaSiatka }).gladka = gladka;
    przepiszPozycje(s); out.push(s);
  }
  return out;
}

function przepiszPozycje(s: SiatkaSceny) {
  { const q = (s as { gladka?: GladkaSiatka }).gladka; if (q) return przepiszGladka(q, s.t.p, s.strona); }
  const A = s.geo.getAttribute("position") as THREE.BufferAttribute, a = A.array as Float32Array, { p, mapa } = s.t;
  for (let i = 0; i < mapa.length; i++) { const j = 3 * mapa[i]; a[3 * i] = p[j] * s.strona; a[3 * i + 1] = p[j + 1]; a[3 * i + 2] = p[j + 2]; }
  A.needsUpdate = true; s.geo.computeVertexNormals(); // krycie zależne od kąta patrzenia (fałdy worka)
}

const _v = new THREE.Vector3();
/** Klatka: `dt` czasu gry; piłka i zawodnicy w ŚWIECIE. Siatka daleko od piłki i zawodników, uspokojona — śpi (bez kosztu). */
export function krokTkaninSceny(siatki: SiatkaSceny[], dt: number, czas: number, pilka: THREE.Vector3 | null, rPilki: number,
  zawodnicy: THREE.Vector3[], wiatr: [number, number]): void {
  for (const s of siatki) {
    const { W, H, Dg, Dd } = s.t.ksztalt, D = Math.max(Dg, Dd);
    const lok = (v: THREE.Vector3) => { _v.copy(v); s.g.worldToLocal(_v); return [_v.x * s.strona, _v.y, _v.z]; };
    const kule: number[][] = [], kaps: number[][] = [];
    let blisko = false;
    if (pilka) {
      const [x, y, z] = lok(pilka), o = s.ostPilka;
      // piłka w bramce: weszła światłem bramki (jak rdzen/pilka.ts: wBramce) — wyszła z powrotem przed linię albo przeskok
      if (o && o[0] <= 0 && x > 0 && Math.abs(z) < W / 2 && y < H) s.wBramce = true;
      if (x < -0.5 || !o || Math.abs(o[0] - x) + Math.abs(o[2] - z) > 3) s.wBramce = x > 0 && x < D && Math.abs(z) < W / 2 && y < H && s.wBramce;
      if (x > -1.5 && x < D + 1.5 && Math.abs(z) < W / 2 + 1.5 && y < H + 1.5) { kule.push([x, y, z, rPilki, s.wBramce ? 1 : -1]); blisko = true; }
      s.ostPilka = [x, y, z];
    }
    for (const z of zawodnicy) { const [x, , zz] = lok(z); if (x > -0.8 && x < D + 0.8 && Math.abs(zz) < W / 2 + 0.8) { kaps.push([x, zz, 0.1, 1.75, 0.26]); blisko = true; } }
    // wiatr porusza siatkę bramki po stronie piłki (w kadrze); dalsza bramka po uspokojeniu śpi (koszt CPU)
    const pl = pilka ? lok(pilka) : null;
    const wiatrTu = Math.abs(wiatr[0]) + Math.abs(wiatr[1]) > 0.5 && !!pl && pl[0] > -48 && ((s as { gladka?: GladkaSiatka }).gladka?.widac() ?? true);
    if (!blisko && !wiatrTu && s.t.uspiona > 90) continue; // ok. 0,75 s spokoju → sen
    // wiatr w układzie bramki: oś x świata → głębokość (× strona), z bez zmian (grupy bramek nie są obracane wokół y)
    const we: WejscieTkaniny = { kule, kapsuly: kaps, wiatr: [wiatr[0] * s.strona, wiatr[1]], t: czas };
    s.reszta += dt;
    let E = 0, k = 0;
    while (s.reszta >= DT && k < 6) { const sB = s as { ostB?: number }; if (blisko) sB.ostB = czas; E = krokTkaniny(s.t, we, Math.abs(czas - (sB.ostB ?? -99)) < 3 ? s.iter : Math.min(s.iter, 4)); s.reszta -= DT; k++; }
    if (k === 6) s.reszta = 0;
    s.t.uspiona = blisko || E > 1e-7 * s.t.n ? 0 : s.t.uspiona + k;
    przepiszPozycje(s);
  }
}

/** Zapis i odtworzenie ruchu siatek (zapis w trakcie meczu, powtórka od chwili): położenia węzłów teraz i krok wcześniej. */
export function stanTkanin(siatki: SiatkaSceny[]): { p: number[]; pp: number[]; reszta: number; wBramce: boolean; ostPilka: number[] | null; uspiona: number }[] {
  return siatki.map((s) => ({ p: Array.from(s.t.p), pp: Array.from(s.t.pp), reszta: s.reszta, wBramce: s.wBramce, ostPilka: s.ostPilka, uspiona: s.t.uspiona }));
}
export function przywrocTkaniny(siatki: SiatkaSceny[], st: ReturnType<typeof stanTkanin>): void {
  siatki.forEach((s, i) => { const z = st[i]; if (!z || z.p.length !== s.t.p.length) return; s.t.p.set(z.p); s.t.pp.set(z.pp); s.reszta = z.reszta; s.wBramce = z.wBramce; s.ostPilka = z.ostPilka; s.t.uspiona = z.uspiona; przepiszPozycje(s); });
}
