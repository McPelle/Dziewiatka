// Dzieci wyprowadzające piłkarzy (eskorta / „player escorts”) przy wyjściu z tunelu — w Ekstraklasie, I i II lidze, pucharach
// i meczach kadry dzieci z akademii klubu lub szkółek partnerskich wychodzą za rękę z zawodnikami, stają przed nimi przy
// linii środkowej i schodzą przed hymnem/losowaniem. Niżej (III liga i ligi okręgowe) — rzadko, tylko na okazje (jubileusz, derby).
// Wydajność (iPhone): wszystkie dzieci to JEDNA siatka instancjonowana (1 wywołanie rysowania), sylwetka z kolorów wierzchołków.
import * as THREE from "three";

export interface Eskorta3D {
  obiekt: THREE.InstancedMesh;
  /** pozycje opiekunów (zawodników) w tej klatce; widoczne = false → dzieci schodzą do tunelu */
  ustaw: (i: number, x: number, z: number, ry: number, bok: number) => void;
  /** po zakończeniu: dzieci odchodzą do tunelu i znikają */ zejscie: (dt: number, tunel: THREE.Vector3) => boolean;
  ile: number;
}

/** Geometria dziecka ~1,3 m (koszulka w kolorze instancji, spodenki ciemne, skóra) — scalona, kolory wierzchołków. */
function geometriaDziecka(): THREE.BufferGeometry {
  const czesci: [THREE.BufferGeometry, [number, number, number]][] = [
    [new THREE.CylinderGeometry(0.15, 0.13, 0.46, 8).translate(0, 0.86, 0), [1, 1, 1]], // koszulka (kolor instancji)
    [new THREE.CylinderGeometry(0.13, 0.12, 0.16, 8).translate(0, 0.56, 0), [0.12, 0.13, 0.16]], // spodenki
    [new THREE.CylinderGeometry(0.1, 0.07, 0.5, 8).translate(0, 0.25, 0), [0.9, 0.9, 0.92]], // nogi w getrach
    [new THREE.SphereGeometry(0.11, 10, 8).translate(0, 1.22, 0), [0.85, 0.66, 0.52]], // głowa
    [new THREE.CylinderGeometry(0.035, 0.03, 0.42, 6).rotateZ(0.25).translate(-0.19, 0.86, 0), [0.85, 0.66, 0.52]], // ręka (trzyma dłoń zawodnika)
  ];
  const geos = czesci.map(([g, k]) => { const n = g.toNonIndexed(); const c = new Float32Array(n.getAttribute("position").count * 3); for (let i = 0; i < c.length; i += 3) c.set(k, i); n.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.dispose(); return n; });
  const pos: number[] = [], nor: number[] = [], kol: number[] = [];
  for (const g of geos) { pos.push(...(g.getAttribute("position").array as Float32Array)); nor.push(...(g.getAttribute("normal").array as Float32Array)); kol.push(...(g.getAttribute("color").array as Float32Array)); g.dispose(); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  return bg;
}

/** Czy na tym meczu wychodzą dzieci (szczebel centralny, puchary, kadra; niżej tylko na okazje). */
export const czyEskorta = (poziom: number, o: { puchar?: boolean; okazja?: boolean; pusto?: boolean; widzowie: number }) =>
  !o.pusto && o.widzowie > 0 && (poziom <= 3 || !!o.puchar || !!o.okazja);

/** Dziecko eskorty z rejestru ludzi meczu (2.1.19): DNA (rytm kroku) i wzrost w cm — sylwetka bez twarzy (junior < 18). */
export interface DzieckoEskorty { dna: number; wzrost: number }
/** Eskorta: `ile` dzieci; kolory koszulek — strój akademii gospodarzy (dzieci obu drużyn zwykle w barwach gospodarza).
 *  `dzieci` — osoby z rejestru stadionu (te same dzieci akademii, każde ze swoim wzrostem i rytmem kroku). */
export function stworzEskorte(ile: number, kolory: [string, string], dzieci?: DzieckoEskorty[]): Eskorta3D {
  const im = new THREE.InstancedMesh(geometriaDziecka(), new THREE.MeshLambertMaterial({ vertexColors: true }), ile);
  im.frustumCulled = false; im.castShadow = false;
  const c1 = new THREE.Color(kolory[0]), c2 = new THREE.Color(kolory[1]);
  for (let i = 0; i < ile; i++) im.setColorAt(i, i % 2 ? c2 : c1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const skala = Array.from({ length: ile }, (_, i) => { const w = dzieci?.[i]?.wzrost; return w ? Math.min(1.25, Math.max(0.85, w / 135)) : 1; });
  const faza = Array.from({ length: ile }, (_, i) => (dzieci?.[i] ? ((dzieci[i].dna >>> 3) % 628) / 100 : i));
  const poz = Array.from({ length: ile }, () => new THREE.Vector3(0, -50, 0)); const kat = new Array(ile).fill(0);
  const zapisz = (i: number) => { Q.setFromAxisAngle(Y, kat[i]); P.copy(poz[i]); P.y += Math.abs(Math.sin(performance.now() / 160 + faza[i])) * 0.03; S.setScalar(skala[i]); im.setMatrixAt(i, M.compose(P, Q, S)); };
  for (let i = 0; i < ile; i++) zapisz(i);
  return {
    obiekt: im, ile,
    ustaw: (i, x, z, ry, bok) => { if (i >= ile) return; const cx = Math.cos(ry), sx = Math.sin(ry); poz[i].set(x + cx * bok * 0.48, 0, z - sx * bok * 0.48); kat[i] = ry; zapisz(i); im.instanceMatrix.needsUpdate = true; },
    zejscie: (dt, tunel) => {
      let ktos = false;
      for (let i = 0; i < ile; i++) { const p = poz[i]; if (p.y < -10) continue; const d = p.distanceTo(tunel);
        if (d < 0.6) { p.y = -50; zapisz(i); continue; } ktos = true; const v = Math.min(d, 2.6 * dt); p.addScaledVector(P.subVectors(tunel, p).setY(0).normalize(), v); kat[i] = Math.atan2(tunel.x - p.x, tunel.z - p.z); zapisz(i); }
      im.instanceMatrix.needsUpdate = true; return ktos;
    },
  };
}
