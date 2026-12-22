// 2.1.19 (H48) — budowa sceny hali futsalu i boiska plażowego (bez React Native — do widoku i do zrzutów kontrolnych). Wymiary — PRZEPIS_1 (obiekty.ts),
// siatki — wspólny moduł siatkaBramki (W × H jako parametry), bez kształtów zastępczych (WSPOLNE_ZASADY §4, D5).
import * as THREE from "three";
import { PRZEPIS_1 } from "../../engine/futsalPlaza/obiekty";
import { siatkaNaBramke, type SiatkaBramki } from "../three/siatkaBramki";

export type Obiekt = { nazwa: string; dysc: "futsal" | "plaza"; dl: number; szer: number; pojemnosc: number };

function linia(x1: number, z1: number, x2: number, z2: number, gr: number, m: THREE.Material): THREE.Mesh {
  const dl = Math.hypot(x2 - x1, z2 - z1); const g = new THREE.Mesh(new THREE.PlaneGeometry(dl, gr), m);
  g.rotation.x = -Math.PI / 2; g.rotation.z = -Math.atan2(z2 - z1, x2 - x1); g.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); return g;
}
function luk(cx: number, cz: number, r: number, a0: number, a1: number, gr: number, m: THREE.Material): THREE.Mesh {
  const g = new THREE.Mesh(new THREE.RingGeometry(r - gr / 2, r + gr / 2, 48, 1, a0, a1 - a0), m); g.rotation.x = -Math.PI / 2; g.position.set(cx, 0.013, cz); return g;
}
function bramka(szer: number, wys: number, x: number, kier: number, kolor: number, siatka: SiatkaBramki, lekka: boolean): THREE.Group {
  // grupa w osi linii bramkowej (wymóg wspólnego modułu siatek); słupki i poprzeczka okrągłe; siatka — siatkaNaBramke (W × H z PRZEPIS_1)
  const g = new THREE.Group(); g.position.x = x; const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.4, metalness: 0.2 }); const r = 0.04;
  for (const z of [-szer / 2, szer / 2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wys, 16), m); s.position.set(0, wys / 2, z); g.add(s); }
  const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, szer, 16), m); p.rotation.x = Math.PI / 2; p.position.set(0, wys, 0); g.add(p);
  siatkaNaBramke(g, siatka, kier > 0 ? 1 : -1, szer, wys, { lekka }); return g;
}

/** Budowa sceny obiektu (eksport do testów: liczba linii i wymiary zgodne z Przepisem 1). */
export function zbudujObiektFP(o: Obiekt, lekka = false): { scena: THREE.Group; elementy: Record<string, number> } {
  const g = new THREE.Group(); const L = o.dl, S = o.szer; const fut = o.dysc === "futsal";
  const gr = fut ? PRZEPIS_1.futsal.linie : PRZEPIS_1.plaza.linie; const bialy = new THREE.MeshStandardMaterial({ color: fut ? 0xffffff : 0x1f5fbf, roughness: 0.6 });
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(L + 8, S + 8), new THREE.MeshStandardMaterial({ color: fut ? 0xc68a4e : 0xe9d6a3, roughness: fut ? 0.35 : 0.95 }));
  pod.rotation.x = -Math.PI / 2; g.add(pod); let linie = 0; const dodaj = (m: THREE.Mesh) => { g.add(m); linie++; };
  dodaj(linia(-L / 2, -S / 2, L / 2, -S / 2, gr, bialy)); dodaj(linia(-L / 2, S / 2, L / 2, S / 2, gr, bialy));
  dodaj(linia(-L / 2, -S / 2, -L / 2, S / 2, gr, bialy)); dodaj(linia(L / 2, -S / 2, L / 2, S / 2, gr, bialy));
  if (fut) {
    dodaj(linia(0, -S / 2, 0, S / 2, gr, bialy)); dodaj(luk(0, 0, PRZEPIS_1.futsal.koloSrodkowe, 0, Math.PI * 2, gr, bialy)); const R6 = PRZEPIS_1.futsal.poleKarneR;
    for (const k of [-1, 1]) { const x = k * L / 2; // pole karne: ćwierćokręgi r = 6 m od słupków + odcinek 3 m (Przepis 1)
      // ćwierćokręgi r = 6 m ze środkiem w słupkach (z = ±1,5): kąt θ w płaszczyźnie pierścienia → świat (x = cos θ, z = −sin θ) po obrocie −90° wokół X
      const [a1, b1] = k < 0 ? [0, Math.PI / 2] : [Math.PI / 2, Math.PI]; const [a2, b2] = k < 0 ? [-Math.PI / 2, 0] : [Math.PI, 1.5 * Math.PI];
      dodaj(luk(x, -1.5, R6, a1, b1, gr, bialy)); dodaj(luk(x, 1.5, R6, a2, b2, gr, bialy));
      dodaj(linia(x - k * R6, -1.5, x - k * R6, 1.5, gr, bialy));
      for (const d of PRZEPIS_1.futsal.punktyKarne) dodaj(luk(x - k * d, 0, 0.1, 0, Math.PI * 2, 0.2, bialy)); // punkt karny 6 m, drugi punkt karny 10 m
      g.add(bramka(PRZEPIS_1.futsal.bramka[0], PRZEPIS_1.futsal.bramka[1], x, k, 0xd62828, PRZEPIS_1.futsal.siatka, lekka)); }
  } else {
    for (const k of [-1, 1]) { const x = k * L / 2; dodaj(linia(x - k * PRZEPIS_1.plaza.poleKarne, -S / 2, x - k * PRZEPIS_1.plaza.poleKarne, S / 2, gr, new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.6 }))); g.add(bramka(PRZEPIS_1.plaza.bramka[0], PRZEPIS_1.plaza.bramka[1], x, k, 0xffd23f, PRZEPIS_1.plaza.siatka, lekka)); }
    for (const [x, z] of [[-L / 2, -S / 2], [L / 2, -S / 2], [-L / 2, S / 2], [L / 2, S / 2]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 16), new THREE.MeshStandardMaterial({ color: 0xff6b35 })); c.position.set(x, 0.75, z); g.add(c); }
    const morze = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.MeshStandardMaterial({ color: 0x2a7fb8, roughness: 0.2, metalness: 0.3 })); morze.rotation.x = -Math.PI / 2; morze.position.set(0, -0.05, -S / 2 - 70); g.add(morze);
  }
  // trybuny 3D — tylko z modeli właściciela (WSPOLNE_ZASADY §1, §4: zero kształtów zastępczych); pojemność w panelu tekstem
  const rzedy = 0;
  if (fut) { const sufit = new THREE.Mesh(new THREE.PlaneGeometry(L + 30, S + 30), new THREE.MeshStandardMaterial({ color: 0x8d99ae, side: THREE.BackSide })); sufit.rotation.x = -Math.PI / 2; sufit.position.y = 12; g.add(sufit); }
  return { scena: g, elementy: { linie, rzedy } };
}

