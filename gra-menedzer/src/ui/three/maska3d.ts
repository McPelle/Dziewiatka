// 2.2.0 UBIÓR: maska ochronna na twarz (engine/generatorUbioru/maska) — skorupa z POWIERZCHNI twarzy tej osoby: trójkąty skóry planu
// bliskiego (po morfach tożsamości z DNA), przycięte gładko do obrysu maski (czoło nad brwiami, nos, kości policzkowe; otwory na oczy,
// odsłonięte nozdrza i usta), odsunięte o ODSTEP i zamknięte ścianką do skóry. Sztywna — idzie za kością głowy, nie za mimiką (jak
// prawdziwa). Pasek mocujący dookoła głowy nad uszami. Bez logotypów. Ta sama bryła na każdym planie LOD (~1–2 tys. trójkątów).
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { przypnij, czesciSiatki } from "./wyglad3d2110";
import type { MaskaOchronna } from "../../engine/generatorUbioru/maska";

const ODSTEP = 0.0032;
/** Pozycje spoczynkowe siatki po morfach osoby (atrybuty mogą być przeplatane — czytane przez getX/Y/Z). */
function pozycjeOsoby(m: THREE.SkinnedMesh): THREE.BufferAttribute {
  const P = m.geometry.getAttribute("position"), M = m.geometry.morphAttributes.position ?? [], w = m.morphTargetInfluences ?? [], rel = m.geometry.morphTargetsRelative, o = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = P.getComponent(i, k);
  M.forEach((a, j) => { const x = w[j]; if (x) for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] += x * (a.getComponent(i, k) - (rel ? 0 : P.getComponent(i, k))); });
  return new THREE.BufferAttribute(o, 3);
}
interface Twarz { oko: THREE.Vector3; /** połowa rozstawu oczu */ dx: number; czubek: number }
/** Odległość ze znakiem (m) punktu twarzy od obrysu maski: < 0 — pod maską. x: bok od osi, y: wysokość nad osią oczu. */
export function obrysMaski(x: number, y: number, t: { dx: number; czubek: number }): number {
  const a = Math.abs(x), gora = 0.034 - 0.35 * Math.max(0, a - 0.03), polP = t.dx + 0.034; // czoło opada ku skroniom
  // dół: na nosie do czubka, na policzkach łukiem do kości policzkowej (2,8 cm pod okiem)
  const s = Math.min(1, Math.max(0, (a - 0.012) / 0.012)), dol = (t.czubek + 0.004) * (1 - s) + (-0.03 - 0.12 * Math.max(0, 0.05 - a)) * s;
  const pudlo = Math.max(y - gora, dol - y, a - polP + 0.25 * Math.max(0, -y - 0.012));
  const ex = (a - t.dx) / 0.0225, ey = (y - 0.001) / 0.0145, r = Math.hypot(ex, ey), oko = (1 - r) * 0.0145; // otwór na oko (elipsa)
  return Math.max(pudlo, oko);
}
const matMasek = new Map<string, THREE.Material>();
function material(m: MaskaOchronna, pasek: boolean): THREE.Material {
  const k = pasek ? "pasek" : m.rodzaj; let x = matMasek.get(k); if (x) return x;
  x = pasek ? new THREE.MeshStandardMaterial({ color: "#17181a", roughness: 0.9, metalness: 0, side: THREE.DoubleSide })
    : m.rodzaj === "czarna" ? new THREE.MeshStandardMaterial({ color: "#191a1d", roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ color: "#e4ebee", roughness: 0.16, metalness: 0, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  x.userData.wspolny = true; matMasek.set(k, x); return x;
}
/** Skorupa maski w układzie spoczynkowym siatki skóry; null — model bez twarzy. */
export function geometriaMaski(skora: THREE.SkinnedMesh, oczy: THREE.SkinnedMesh | undefined): THREE.BufferGeometry | null {
  const I = skora.geometry.index; if (!I) return null;
  const P = pozycjeOsoby(skora); let t: Twarz;
  { const o = oczy ? pozycjeOsoby(oczy) : null; if (!o?.count) return null; const s = new THREE.Vector3(); let ax = 0;
    for (let i = 0; i < o.count; i++) { ax += Math.abs(o.getX(i)); s.y += o.getY(i); s.z += o.getZ(i); } s.multiplyScalar(1 / o.count);
    let nz = -9, ny = s.y - 0.04; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (Math.abs(P.getX(i)) < 0.008 && y < s.y - 0.015 && y > s.y - 0.065 && P.getZ(i) > nz) { nz = P.getZ(i); ny = y; } } // czubek nosa: najbardziej wysunięty punkt pod oczami
    t = { oko: s, dx: ax / o.count, czubek: ny - s.y }; }
  const d = (p: THREE.Vector3) => obrysMaski(p.x - t.oko.x, p.y - t.oko.y, t), v = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i));
  // normalne zespawane po położeniu — z powierzchni po morfach
  const kl = (p: THREE.Vector3) => `${Math.round(p.x * 2e4)},${Math.round(p.y * 2e4)},${Math.round(p.z * 2e4)}`, N = new Map<string, THREE.Vector3>(), tr: THREE.Vector3[][] = [];
  for (let k = 0; k < I.count; k += 3) { const T = [v(I.getX(k)), v(I.getX(k + 1)), v(I.getX(k + 2))]; if (T.some((p) => p.z < t.oko.z - 0.045 || Math.abs(p.y - t.oko.y) > 0.08 || Math.abs(p.x - t.oko.x) > 0.09)) continue;
    const n = new THREE.Vector3().subVectors(T[1], T[0]).cross(new THREE.Vector3().subVectors(T[2], T[0])); if (n.z < 0) continue; // tylko powierzchnia zwrócona do przodu (bez wnętrza nozdrzy i powiek)
    tr.push(T); for (const p of T) (N.get(kl(p)) ?? N.set(kl(p), new THREE.Vector3()).get(kl(p))!).add(n); }
  if (tr.length < 40) return null;
  const pos: number[] = [], nor: number[] = [], w = (p: THREE.Vector3, n: THREE.Vector3, o: number) => { pos.push(p.x + n.x * o, p.y + n.y * o, p.z + n.z * o); };
  type W = { p: THREE.Vector3; n: THREE.Vector3; d: number };
  const miedzy = (a: W, b: W, u: number): W => { const p = a.p.clone().lerp(b.p, u); return { p, n: a.n.clone().lerp(b.n, u).normalize(), d: d(p) }; };
  const tnij = (T: W[], poz: number): void => {
    if (poz > 0) { const [a, b, c] = T, ab = miedzy(a, b, 0.5), bc = miedzy(b, c, 0.5), ca = miedzy(c, a, 0.5); for (const q of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) tnij(q, poz - 1); return; }
    const wiel: W[] = [], brzeg: W[] = [];
    for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3]; if (a.d <= 0) wiel.push(a); if ((a.d <= 0) !== (b.d <= 0)) { const q = miedzy(a, b, a.d / (a.d - b.d)); wiel.push(q); brzeg.push(q); } }
    for (let i = 1; i + 1 < wiel.length; i++) for (const q of [wiel[0], wiel[i], wiel[i + 1]]) { w(q.p, q.n, ODSTEP); nor.push(q.n.x, q.n.y, q.n.z); }
    if (brzeg.length === 2) { const [a, b] = brzeg, s = new THREE.Vector3().subVectors(b.p, a.p).cross(a.n).normalize(); for (const [q, o] of [[a, ODSTEP], [b, ODSTEP], [a, -0.001], [b, ODSTEP], [b, -0.001], [a, -0.001]] as const) { w(q.p, q.n, o); nor.push(s.x, s.y, s.z); } } // ścianka brzegu do skóry
  };
  for (const T of tr) { const q = T.map((p) => ({ p, n: N.get(kl(p))!.clone().normalize(), d: d(p) })); if (q.every((x) => x.d > 0.012)) continue; tnij(q, q.some((x) => Math.abs(x.d) < 0.006) ? 1 : 0); }
  if (pos.length < 300) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); g.userData.oko = t.oko.y; g.userData.okoZ = t.oko.z; g.userData.dx = t.dx; return g;
}
/** Pasek: od skroni (pod brzegiem maski) lekko w górę nad uszami do tyłu głowy — promień z powierzchni czaszki TEJ osoby w każdym
 *  kierunku (mediana, więc małżowina uszna go nie odpycha), wygładzony po obwodzie; 1,2 mm nad skórą. */
function geometriaPaska(P: THREE.BufferAttribute, yO: number, zO: number): THREE.BufferGeometry | null {
  const NK = 64, cz = zO - 0.085, SZER = 0.013, plaszcz = (z: number, dy: number) => yO + 0.028 - 0.16 * (z - cz) + dy; // środek czaszki ~8,5 cm za oczami
  const rzad = (dy: number): number[] | null => { const L: number[][] = Array.from({ length: NK }, () => []);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (Math.abs(P.getY(i) - plaszcz(z, dy)) > 0.012 || Math.abs(x) > 0.12) continue; const k = ((Math.round((Math.atan2(z - cz, x) / (2 * Math.PI)) * NK) % NK) + NK) % NK; L[k].push(Math.hypot(x, z - cz)); }
    if (L.filter((l) => l.length).length < NK / 3) return null; let R = L.map((l) => (l.length ? l.sort((p, q) => p - q)[l.length >> 1] : 0));
    R = R.map((r, k) => { if (r) return r; let p = 1, q = 1; while (!R[(k + NK - p) % NK]) p++; while (!R[(k + q) % NK]) q++; return (R[(k + NK - p) % NK] * q + R[(k + q) % NK] * p) / (p + q); });
    for (let it = 0; it < 2; it++) R = R.map((r, k) => (R[(k + NK - 1) % NK] + 2 * r + R[(k + 1) % NK]) / 4); return R; };
  const R = rzad(0); if (!R) return null; const pos: number[] = [], idx: number[] = [], W = [-SZER / 2, 0, SZER / 2];
  for (const dy of W) for (let k = 0; k < NK; k++) { const a = (k / NK) * 2 * Math.PI, r = R[k] + 0.0012 + (dy ? 0 : 0.0006), z = cz + Math.sin(a) * r; pos.push(Math.cos(a) * r, plaszcz(z, dy), z); }
  for (let w = 0; w < 2; w++) for (let k = 0; k < NK; k++) { const a = w * NK + k, b = w * NK + ((k + 1) % NK), T = [a, a + NK, b, b, a + NK, b + NK]; if ([a, b].every((i) => pos[i * 3 + 2] > zO - 0.022)) continue; idx.push(...T); } // z przodu trzyma maska
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Zakłada maskę (albo zdejmuje: null). Raz przy tworzeniu postaci — po twarzy (morfy tożsamości ustawione). */
export function maskaOchronna3d(rig: Rig | undefined, m: MaskaOchronna | null | undefined): boolean {
  const glowa = rig?.kosci.head; if (!rig || !glowa) return false;
  for (const n of ["maskaOchronna", "maskaPasek"]) { const st = glowa.getObjectByName(n) as THREE.Mesh | undefined; if (st) { st.removeFromParent(); st.geometry.dispose(); } }
  if (!m) return false;
  const skora = czesciSiatki(rig, ["Skora"])[0], oczy = czesciSiatki(rig, ["Oczy"])[0]; if (!skora) return false;
  const geo = geometriaMaski(skora, oczy); if (!geo) return false;
  const maska = new THREE.Mesh(geo, material(m, false)); maska.userData.czesc = "MaskaOchronna"; maska.userData.wszystkieLod = true; maska.renderOrder = 3; maska.castShadow = false; przypnij(rig, glowa, maska, "maskaOchronna");
  const gp = geometriaPaska(pozycjeOsoby(skora), geo.userData.oko as number, geo.userData.okoZ as number);
  if (gp) { const pas = new THREE.Mesh(gp, material(m, true)); pas.userData.czesc = "MaskaPasek"; pas.userData.wszystkieLod = true; przypnij(rig, glowa, pas, "maskaPasek"); }
  return true;
}
/** Plaster na łuku brwiowym (po rozcięciu): pasek 3,4 × 1,2 cm leżący na skórze nad lewą brwią TEJ osoby, lekko skośnie. */
export function plasterNaLuku(rig: Rig): boolean {
  const glowa = rig.kosci.head, skora = czesciSiatki(rig, ["Skora"])[0], oczy = czesciSiatki(rig, ["Oczy"])[0]; if (!glowa || !skora || !oczy) return false;
  const O = pozycjeOsoby(oczy), P = pozycjeOsoby(skora), s = new THREE.Vector3(); let dx = 0; if (!O.count) return false;
  for (let i = 0; i < O.count; i++) { dx += Math.abs(O.getX(i)); s.x += O.getX(i); s.y += O.getY(i); s.z += O.getZ(i); } s.multiplyScalar(1 / O.count); dx /= O.count;
  const pts: number[][] = []; for (let i = 0; i < P.count; i++) if (P.getX(i) > s.x && P.getZ(i) > s.z - 0.03 && Math.abs(P.getY(i) - s.y - 0.028) < 0.03) pts.push([P.getX(i), P.getY(i), P.getZ(i)]);
  if (pts.length < 20) return false;
  const NX = 8, NY = 3, pos: number[] = [], idx: number[] = [], ca = Math.cos(-0.22), sa = Math.sin(-0.22);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = (i / NX - 0.5) * 0.034, v = (j / NY - 0.5) * 0.012, x = s.x + dx + 0.004 + u * ca - v * sa, y = s.y + 0.029 + u * sa + v * ca;
    let w = 0, z = 0; for (const q of pts) { const d2 = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d2 > 1.4e-4) continue; const k = Math.exp(-d2 / 2.2e-5); w += k; z += k * q[2]; } if (!w) return false; pos.push(x, y, z / w + 0.0022); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  matPlastra ??= new THREE.MeshStandardMaterial({ color: "#eadfce", roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); matPlastra.userData.wspolny = true;
  const m = new THREE.Mesh(g, matPlastra); m.userData.czesc = "Opatrunek"; m.userData.wszystkieLod = true; m.renderOrder = 2; przypnij(rig, glowa, m, "opatrunek"); return true;
}
let matPlastra: THREE.MeshStandardMaterial | null = null;
