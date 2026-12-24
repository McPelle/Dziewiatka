// 2.1.24 (tunel i szpaler): korytarz wyjścia na płytę (stadion: tunel pod trybuną główną; hala: krótki korytarz za drzwiami)
// — jedna geometria, wymiary z obiektu przedmeczu (plan.ts). Tani w rysowaniu: jedna siatka z kolorami wierzchołków, materiał
// bez oświetlenia (bez nowych świateł w scenie — nie przebudowuje programów shaderów meczu), ściemnienie w głąb, pasy świetlówek
// pod stropem (barwy ciemne — materiał bez oświetlenia idzie przez tonemapping ACES sceny), obramowanie wylotu w barwie gospodarzy. Budowany na czas przedmeczu i zwalniany po nim.
import * as THREE from "three";
import type { ObiektPrzedmeczu } from "./plan";

export function zbudujTunel(ob: ObiektPrzedmeczu, barwa: string): THREE.Mesh | null {
  const k = ob.korytarz; if (!k) return null;
  const pos: number[] = [], kol: number[] = [];
  const kB = new THREE.Color(barwa).multiplyScalar(0.6), beton = new THREE.Color(0x34373c), podl = new THREE.Color(0x1d2024), sw = new THREE.Color(0xd8dde6);
  // kwadrat w układzie korytarza: u — w poprzek (−szer/2..szer/2), w — w głąb (0 = wylot, dl = koniec), y — wysokość
  const quad = (a: number[], b: number[], c: number[], d: number[], ca: THREE.Color, cd: THREE.Color) => {
    for (const [p, cc] of [[a, ca], [b, ca], [c, cd], [a, ca], [c, cd], [d, cd]] as const) { pos.push(p[0], p[1], p[2]); kol.push(cc.r, cc.g, cc.b); } };
  const S = k.szer / 2, H = k.wys, N = 8;
  for (let i = 0; i < N; i++) {
    const w0 = (i / N) * k.dl, w1 = ((i + 1) / N) * k.dl, c0 = 1 - 0.6 * (i / N), c1 = 1 - 0.6 * ((i + 1) / N);
    const b0 = beton.clone().multiplyScalar(c0), b1 = beton.clone().multiplyScalar(c1), p0 = podl.clone().multiplyScalar(c0), p1 = podl.clone().multiplyScalar(c1);
    quad([-S, 0, w0], [S, 0, w0], [S, 0, w1], [-S, 0, w1], p0, p1); // podłoga (guma)
    quad([-S, H, w1], [S, H, w1], [S, H, w0], [-S, H, w0], b1.clone().multiplyScalar(0.7), b0.clone().multiplyScalar(0.7)); // strop
    quad([-S, 0, w1], [-S, H, w1], [-S, H, w0], [-S, 0, w0], b1, b0); quad([S, 0, w0], [S, H, w0], [S, H, w1], [S, 0, w1], b0, b1); // ściany
    // pas w barwie klubu na ścianach (0,9–1,3 m)
    quad([-S + 0.01, 0.9, w1], [-S + 0.01, 1.3, w1], [-S + 0.01, 1.3, w0], [-S + 0.01, 0.9, w0], kB.clone().multiplyScalar(c1), kB.clone().multiplyScalar(c0));
    quad([S - 0.01, 0.9, w0], [S - 0.01, 1.3, w0], [S - 0.01, 1.3, w1], [S - 0.01, 0.9, w1], kB.clone().multiplyScalar(c0), kB.clone().multiplyScalar(c1));
    // świetlówka pod stropem (co segment)
    const wm = (w0 + w1) / 2; quad([-0.35, H - 0.01, wm + 0.5], [0.35, H - 0.01, wm + 0.5], [0.35, H - 0.01, wm - 0.5], [-0.35, H - 0.01, wm - 0.5], sw, sw);
  }
  // obramowanie wylotu (portal) w barwie gospodarzy i zamknięcie w głębi (ciemne drzwi szatni)
  const F = 0.35; quad([-S - F, H, -0.02], [S + F, H, -0.02], [S + F, H + F, -0.02], [-S - F, H + F, -0.02], kB, kB);
  quad([-S - F, 0, -0.02], [-S, 0, -0.02], [-S, H + F, -0.02], [-S - F, H + F, -0.02], kB, kB); quad([S, 0, -0.02], [S + F, 0, -0.02], [S + F, H + F, -0.02], [S, H + F, -0.02], kB, kB);
  const ciem = new THREE.Color(0x111316); quad([S, 0, k.dl], [-S, 0, k.dl], [-S, H, k.dl], [S, H, k.dl], ciem, ciem);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  // ustawienie: wylot w ob.wylot, głąb przeciwnie do kierunku wyjścia
  const [kx, kz] = ob.kierunek; m.position.set(ob.wylot[0], 0, ob.wylot[1]); m.rotation.y = Math.atan2(-kx, -kz);
  m.name = "przedmecz:tunel"; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  return m;
}
