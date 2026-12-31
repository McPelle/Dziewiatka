// 2.3.0 UBIÓR (G123): wymiana koszulek po meczu — część wizualna. Zdjęta koszulka wisi w dłoni, trzymana za kołnierz z tyłu, z numerem na zewnątrz; pod spodem zostaje obcisła warstwa sportowa
// (termo tego zawodnika, a bez termo czarna koszulka kompresyjna, w której chowa się czujnik GPS). Kiedy i kto się wymienia, decyduje silnik meczu — tu jest tylko wygląd.
// WZÓR: zdjęcia po meczach — Neymar z koszulką rywala w dłoni po półfinale LM 2020 (goal.com), Brazylia–Dania na igrzyskach 2016 (nbcboston.com), J. Bellingham w szarej warstwie spodniej po meczu MŚ 2026
// z Panamą (bolavip.com). PRZEPISY: IFAB, Przepis 12 — kartka za zdjęcie koszulki dotyczy cieszynki po golu, więc wolno dopiero PO końcowym gwizdku; UEFA zachęcała do wymiany jako gestu szacunku
// (uefa.com, „Swap your jersey, show respect”, 2012). MODEL: krój warstwy spodniej, ułożenie fałd, kąty ręki.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import { zalozOdziez, zdejmijOdziez } from "./odziez3d";
import { zacisnijDlon } from "./srodkiPirotechniczne3d";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Punkt koszulki na ciele (spoczynek, m) → ta sama koszulka zwisająca z punktu chwytu (0, 0, 0): przy chwycie zebrana, niżej szersza, w pionowych fałdach, rękawy opadają po bokach. */
export function zwisKoszulki(x: number, y: number, z: number): [number, number, number] {
  const zn = x < 0 ? -1 : 1, ax = Math.abs(x), re = Math.max(0, ax - 0.21), tu = Math.min(ax, 0.21), d = Math.max(0, 1.6 - y), w = 0.2 + 0.4 * ss(0, 0.4, d);
  const X = zn * (tu * w + re * 0.3), Y = -d * 0.97 - re * 0.42 - 0.012 * Math.sin(x * 19 + 1), f = ss(0.01, 0.12, d);
  return [X, Y, (z - 0.03) * (0.16 + 0.12 * f) + f * (0.017 * Math.sin(x * 52 + d * 5) + 0.009 * Math.sin(x * 27 - d * 11 + 1.7) + 0.006 * Math.sin(d * 21 + x * 8))];
}
const zwisy = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Siatka zwisającej koszulki: położenia spoczynkowe zostają w `position` (z nich shader liczy wzór, numer, nazwisko i herb), a zwis jest jedynym morfem — więc wzór i nadruk są dokładnie te co na boisku. */
function geometriaZwisu(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let h = zwisy.get(g); if (h) return h; const P = g.getAttribute("position") as Atr, N0 = g.getAttribute("normal") as Atr, n = P.count, Q = new Float32Array(n * 3), D = new Float32Array(n * 3), DN = new Float32Array(n * 3), kl = new Map<string, number>(), id = new Int32Array(n);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = zwisKoszulki(x, y, z); Q.set(q, i * 3); D[i * 3] = q[0] - x; D[i * 3 + 1] = q[1] - y; D[i * 3 + 2] = q[2] - z; const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`, j = kl.get(k); if (j === undefined) { kl.set(k, i); id[i] = i; } else id[i] = j; }
  const S = new Float32Array(n * 3), I = g.getIndex()!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); // normalne zwisu wspólne na szwach UV
  for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; a.fromArray(Q, q[0] * 3); b.fromArray(Q, q[1] * 3).sub(a); c.fromArray(Q, q[2] * 3).sub(a); b.cross(c); for (const i of q) { S[id[i] * 3] += b.x; S[id[i] * 3 + 1] += b.y; S[id[i] * 3 + 2] += b.z; } }
  for (let i = 0; i < n; i++) { a.fromArray(S, id[i] * 3).normalize(); DN[i * 3] = a.x - N0.getX(i); DN[i * 3 + 1] = a.y - N0.getY(i); DN[i * 3 + 2] = a.z - N0.getZ(i); }
  h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) if (!["skinIndex", "skinWeight", "aUdo"].includes(k)) h.setAttribute(k, g.attributes[k]); h.setIndex(I);
  h.morphAttributes.position = [new THREE.BufferAttribute(D, 3)]; h.morphAttributes.normal = [new THREE.BufferAttribute(DN, 3)]; h.morphTargetsRelative = true; h.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.33, 0), 0.6); h.boundingBox = new THREE.Box3(new THREE.Vector3(-0.35, -0.85, -0.3), new THREE.Vector3(0.35, 0.05, 0.3)); zwisy.set(g, h); return h;
}
const kosz = (p: Postac): THREE.SkinnedMesh | undefined => { let w: THREE.SkinnedMesh | undefined; p.rig?.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Koszulka" && !m.userData.lod) w ??= m; }); return w; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, "YXZ"), NAZWA = "koszulkaWRece";
/** Koszulka zawodnika `czyja` w dłoni `p` (0 — prawa, 1 — lewa). Wisi pionowo przy każdym ułożeniu ręki, w ruchu lekko zostaje w tyle. null — brak modelu. */
export function koszulkaDoReki(p: Postac, czyja: Postac, reka: 0 | 1 = 1): THREE.Mesh | null {
  odlozKoszulke(p); const zr = kosz(czyja), dl = p.rig?.kosci[reka ? "hand_l" : "hand_r"]; if (!zr || !dl) return null; const pal = dl.children.find((x) => /middle_01/.test(x.name)) ?? dl;
  const m = new THREE.Mesh(geometriaZwisu((zr.userData.geoBaza as THREE.BufferGeometry | undefined) ?? zr.geometry), zr.material); m.name = NAZWA; m.userData.czesc = "KoszulkaWRece"; m.userData.wszystkieLod = true; m.castShadow = zr.castShadow; m.morphTargetInfluences = [1]; m.matrixAutoUpdate = false;
  const pop = new THREE.Vector3(), wy = new THREE.Vector3(); let t0 = 0; dl.add(m);
  m.updateMatrixWorld = () => { // pion świata zamiast obrotu dłoni; odchylenie z prędkości dłoni (najwyżej ok. 25°)
    _a.setFromMatrixPosition(dl.matrixWorld); _b.setFromMatrixPosition(pal.matrixWorld); _a.lerp(_b, 0.92); const t = performance.now() / 1000, dt = t - t0; if (dt > 0.004) { if (t0 && dt < 0.5) { _b.copy(_a).sub(pop).divideScalar(dt).clampLength(0, 5).multiplyScalar(0.09); wy.lerp(_b, Math.min(1, dt * 6)); } pop.copy(_a); t0 = t; }
    p.g.getWorldQuaternion(_q); _e.setFromQuaternion(_q); const kat = _e.y + (reka ? -1 : 1) * 1.25; _q.setFromEuler(_e.set(0, kat, 0)); _b.set(wy.z, 0, -wy.x); const k = _b.length(); if (k > 1e-4) _q.premultiply(_qo.setFromAxisAngle(_b.divideScalar(k), Math.min(0.45, k)));
    p.rig!.korzen.getWorldScale(_s); m.matrixWorld.compose(_a, _q, _s); };
  zacisnijDlon(p, reka, 1.15); return m;
}
const _qo = new THREE.Quaternion();
/** Zabiera koszulkę z dłoni (materiał należy do zawodnika, siatka jest wspólna — nic nie zwalniać). */
export function odlozKoszulke(p: Postac): void { const L: THREE.Object3D[] = []; p.rig?.korzen.traverse((o) => { if (o.name === NAZWA) L.push(o); }); for (const o of L) o.removeFromParent(); }
/** Zdejmuje koszulkę: zostaje obcisła warstwa spodnia (kolor: pilkarzModel → `podKoszulka`). */
export function zdejmijKoszulke(p: Postac): boolean { const k = (p.g.userData.podKoszulka as string | undefined) ?? "#15181e"; return zalozOdziez(p.rig, "podkoszulek", [k, k, k, k]); }
/** Zakłada koszulkę z powrotem i chowa tę z dłoni. */
export function zalozKoszulke(p: Postac): void { odlozKoszulke(p); zdejmijOdziez(p.rig, "podkoszulek"); }
/** Wymiana: obaj bez koszulek, każdy z koszulką rywala w dłoni. Wołać tylko po końcowym gwizdku. */
export function wymienKoszulki(a: Postac, b: Postac, rekaA: 0 | 1 = 1, rekaB: 0 | 1 = 0): boolean { if (!kosz(a) || !kosz(b)) return false; zdejmijKoszulke(a); zdejmijKoszulke(b); return !!koszulkaDoReki(a, b, rekaA) && !!koszulkaDoReki(b, a, rekaB); }
/** Kierunki ręki z koszulką (ramię, przedramię) dla gestZgiety — wołać co klatkę, w staniu i w chodzie: ramię odwiedzione, koszulka nie wisi w nodze. */
export const REKA_Z_KOSZULKA: Record<0 | 1, [[number, number, number], [number, number, number]]> = { 0: [[-0.42, -0.9, -0.02], [-0.5, -0.8, 0.3]], 1: [[0.42, -0.9, -0.02], [0.5, -0.8, 0.3]] };
