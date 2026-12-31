// SW3: race w rękach kibiców na płocie. Ludzie to bryły tłumu (zasoby/kibic3d: wsp — wejście, siad okrakiem / przodem / tyłem, stanie przy siatce, zejście; stadion3d: `wspina`),
// tu tylko tuba w dłoni, płomień, łuna i dym w miejscu dłoni TEJ osoby. Pali się wtedy, gdy palą się race sektora (silnik: incydent, gol, oprawa), więc reakcja spikera, przerwa i kara
// są te same co przy innych racach. Tylko 11 × 11 (KS5). Ile osób i jak długo: MODEL.
import * as THREE from "three";
import { kibicElity, naPlocie } from "../zasoby/kibic3d";
import { ELITA_GLOWA } from "../zasoby/kibicElitaDane";
import { stworzRace } from "../zasoby/race";
import { U_UBIOR } from "../zasoby/ubiorKibicow";

/** miejsce osoby, która umie wejść na płot (stadion3d: grupa.userData.naPlocie) */
export interface OsobaNaPlocie { m: THREE.Matrix4; ind: number; gosc: boolean }
const f = (x: number) => x - Math.floor(x);
/** kto z nich trzyma racę (kibic3d: ta sama reguła — ręka stale w górze) */ export const zRaca = (ind: number): boolean => f(ind * 203.3) < 0.42;
/** rodzaj pozy i obrót — jak wspT / wspO w shaderze */
export const pozaNaPlocie = (ind: number, siatka: boolean): { typ: 0 | 1 | 2 | 3; obrot: number } => { const h = f(ind * 173.9), h2 = f(ind * 151.7), typ = siatka && h < 0.4 ? 3 : h < 0.72 ? 0 : h < 0.88 ? 1 : 2; return { typ, obrot: typ === 3 ? 0 : typ === 2 ? 3.0416 : typ === 1 ? (f(ind * 11.7) < 0.5 ? 1.4 : -1.4) : 0.35 * (h2 - 0.5) }; };

export interface RaceNaPlocie { grupa: THREE.Group; klatka: (o: { t: number; dt: number; pali: boolean; gosc: boolean; golD: number; golG: number; k: number }) => void; stan: () => { osob: number; naPlocie: number; race: number }; zwolnij: () => void }
export function raceNaPlocie(stadion: THREE.Object3D, lekki: boolean, noc: boolean): RaceNaPlocie | null {
  const wszyscy: OsobaNaPlocie[] = []; stadion.updateMatrixWorld(true); stadion.traverse((o) => { if (Array.isArray(o.userData.naPlocie)) for (const q of o.userData.naPlocie as OsobaNaPlocie[]) wszyscy.push({ ...q, m: q.m.clone().premultiply(o.matrixWorld) }); });
  const l = [false, true].flatMap((g) => wszyscy.filter((q) => q.gosc === g && zRaca(q.ind) && pozaNaPlocie(q.ind, g && U_UBIOR.uSiatka.value > 0.5).typ !== 3).slice(0, lekki ? 3 : 6)), geo = kibicElity()?.geo; if (!l.length || !geo) return null;
  // dłoń uniesionej ręki w siadzie: jak gorW w kibic3d (ręka z pozy „ręce w górze”, przeniesiona na barki siedzącego), potem skala „realny”
  const dlon = new THREE.Vector3(); { const P = geo.getAttribute("aP2"), P1 = geo.getAttribute("aP1"), C = geo.getAttribute("aCzL"); let n = 0; for (let i = 0; i < P.count; i++) if (C.getX(i) > 4.9 && P1.getX(i) > 0) { dlon.x += P.getX(i); dlon.y += P.getY(i); dlon.z += P.getZ(i); n++; } dlon.divideScalar(Math.max(1, n)); dlon.add(new THREE.Vector3(...(ELITA_GLOWA[0] as [number, number, number]))).sub(new THREE.Vector3(...(ELITA_GLOWA[2] as [number, number, number]))); dlon.set(dlon.x * 1.05, (dlon.y + 0.15 + 0.02) * 1.12 - 0.02, dlon.z * 1.05); }
  const grupa = new THREE.Group(); grupa.name = "raceNaPlocie"; const race = stworzRace(new Float32Array(l.length * 3).fill(-60), lekki, { swiatlo: false, noc }); race.ustawIle(l.length); grupa.add(race.grupa);
  const tuby = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.019, 0.019, 0.27, 8).translate(0, 0.1, 0), new THREE.MeshStandardMaterial({ color: 0xb51f1b, roughness: 0.55, emissive: 0x4a0a05 }), l.length); tuby.name = "tubyRacNaPlocie"; tuby.frustumCulled = false; grupa.add(tuby);
  const pa = race.punkty.geometry.getAttribute("position") as THREE.BufferAttribute, M = new THREE.Matrix4(), R = new THREE.Matrix4(), v = new THREE.Vector3(), q0 = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), q1 = new THREE.Quaternion(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); let zostalo = 0, gosc = false, widac = 0, ile = 0, na = 0; tuby.visible = race.grupa.visible = false;
  return { grupa, stan: () => ({ osob: wszyscy.length, naPlocie: na, race: ile }),
    klatka({ t, dt, pali, gosc: g, golD, golG, k }) {
      if (pali) { zostalo = 26; gosc = g; } else zostalo = Math.max(0, zostalo - dt); /* raca pali się ok. minuty; tu gaśnie niedługo po sektorze */ widac = zostalo > 0 ? 9 : Math.max(0, widac - dt); if (!widac) { tuby.visible = race.grupa.visible = false; ile = 0; return; }
      ile = na = 0; for (const o of wszyscy) if (naPlocie(t, o.ind, o.gosc ? golG : golD, k) > 0.95) na++;
      l.forEach((o, i) => { const p = naPlocie(t, o.ind, o.gosc ? golG : golD, k), wl = zostalo > 0 && o.gosc === gosc && p >= 1; if (!wl) { pa.setXYZ(i, pa.getX(i), -60, pa.getZ(i)); tuby.setMatrixAt(i, ZERO); return; }
        const { obrot } = pozaNaPlocie(o.ind, o.gosc && U_UBIOR.uSiatka.value > 0.5); R.makeRotationY(obrot).setPosition(0, o.gosc && U_UBIOR.uSiatka.value > 0.5 ? 1.86 : 0.6, 0.84); v.copy(dlon).applyMatrix4(R).applyMatrix4(o.m); q0.setFromRotationMatrix(M.extractRotation(o.m)); q1.setFromEuler(new THREE.Euler(0.12 * Math.sin(t * 1.3 + o.ind * 40), 0, 0.14 * Math.sin(t * 1.7 + o.ind * 90))); q0.multiply(q1); M.compose(v, q0, s1); tuby.setMatrixAt(i, M); v.set(0, 0.24, 0).applyQuaternion(q0).add(new THREE.Vector3().setFromMatrixPosition(M)); pa.setXYZ(i, v.x, v.y, v.z); ile++; });
      pa.needsUpdate = true; tuby.instanceMatrix.needsUpdate = true; tuby.visible = race.grupa.visible = true; race.aktualizuj(dt, zostalo > 0 && ile > 0); },
    zwolnij() { grupa.removeFromParent(); } };
}
