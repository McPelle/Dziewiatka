// JL1 (pamięć telefonu): ludzie i konie, których kamera dłuższy czas nie widzi, schodzą z karty graficznej. Siatki i obrazy zostają w grze (jakosc4k/naKarcie i obrazyNaKarcie oddają dane
// przed skasowaniem), a przy następnym spojrzeniu three.js wysyła je jeszcze raz. Zwalniane jest tylko to, czego nie używa nikt poza grupą.
import * as THREE from "three";
import { NORMALNE_SIATKI } from "../twarzMeczu/ksztaltTwarzy4k";

/** tyle sekund poza kadrem, zanim grupa zejdzie z karty (kamera TV wraca szybciej niż po kilkunastu sekundach tylko do tych samych miejsc) */ const ZWLOKA = 12;
interface Grupa { g: THREE.Object3D; kula: THREE.Sphere | null; /** płótna i flagi: jedna siatka na cały stadion — kule skupisk punktów */ kule?: THREE.Sphere[]; /** gdzie stała, gdy mierzono kulę: schowana osoba bywa przestawiana */ p0: THREE.Vector3; ost: number; zeszla: boolean; /** widocznością rządzi kto inny (oprawa wyjścia znika po pierwszym gwizdku): schodzi, gdy jest schowana */ cudza: boolean }
export interface PozaKadrem { dodaj: (g: THREE.Object3D | null | undefined, cudza?: boolean) => void; /** osoba zdjęta ze sceny (koniec akcji): schodzi z karty, po jednej na klatkę */ zdjety: (g: THREE.Object3D) => void; /** po ruchu kamery, przed rysowaniem; `t` — sekundy gry */ klatka: (kamera: THREE.Camera, t: number) => void; /** czy grupa jest w kadrze (jej ruchu nie trzeba liczyć, gdy nie) */ widac: (g: THREE.Object3D) => boolean; stan: () => { grup: number; zeszlo: number; zasobow: number } }

const obrazy = (m: THREE.Material | THREE.Material[], f: (t: THREE.Texture) => void): void => { for (const q of Array.isArray(m) ? m : [m]) for (const v of Object.values(q ?? {})) if ((v as THREE.Texture | null)?.isTexture) f(v as THREE.Texture); };
/** siatki, obrazy i szkielety grupy, których nie ma nigdzie indziej w scenie */
export function wlasneZasoby(g: THREE.Object3D, korzen?: THREE.Object3D): { dispose: () => void }[] {
  const moje = new Set<object>(), zrodla = new Map<object, object>(), zbierz = (o: THREE.Object3D, f: (x: object, z?: object) => void) => { const m = o as THREE.SkinnedMesh; if (m.geometry) f(m.geometry); for (const v of Object.values(m.userData)) if ((v as THREE.BufferGeometry | null)?.isBufferGeometry) f(v as object); if (m.material) obrazy(m.material, (t) => f(t, t.source)); if (m.isSkinnedMesh && m.skeleton?.boneTexture) f(m.skeleton.boneTexture); const nT = NORMALNE_SIATKI.get(m)?.uNorO.value; if (nT) f(nT, nT.source); /* światło z kształtu głowy — obraz każdej osoby */ };
  g.traverse((o) => zbierz(o, (x, z) => { moje.add(x); if (z) zrodla.set(z, x); })); let k = korzen ?? g; while (k.parent) k = k.parent;
  const obce = (o: THREE.Object3D): void => { if (o === g) return; zbierz(o, (x, z) => { moje.delete(x); const s = z && zrodla.get(z); if (s) moje.delete(s); }); for (const d of o.children) obce(d); }; obce(k); return [...moje] as { dispose: () => void }[];
}
/** Skupiska punktów siatki stojącej w układzie stadionu (co 12 m); `zapas` — falowanie tkaniny i przesunięcia w shaderze [m] */
function skupiska(m: THREE.Mesh, zapas: number): THREE.Sphere[] { const P = m.geometry.getAttribute("aBaza") ?? m.geometry.getAttribute("position") /* flagi na kijach stoją tam, gdzie każe im atrybut */, w = new Map<string, THREE.Box3>(), v = new THREE.Vector3(); m.updateMatrixWorld(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = `${Math.round(v.x / 12)}|${Math.round(v.z / 12)}`; let b = w.get(k); if (!b) w.set(k, (b = new THREE.Box3())); b.expandByPoint(v); } return [...w.values()].map((b) => { const s = b.getBoundingSphere(new THREE.Sphere()); s.radius += zapas; return s; }); }
export function pozaKadrem(korzen: THREE.Object3D): PozaKadrem {
  const l: Grupa[] = [], zdjete = new Set<THREE.Object3D>(), fru = new THREE.Frustum(), pm = new THREE.Matrix4(), b = new THREE.Box3(), v = new THREE.Vector3(), kulaT = new THREE.Sphere(); let zasobow = 0;
  return {
    dodaj(g, cudza = false) { if (g && !l.some((q) => q.g === g)) l.push({ g, kula: null, p0: new THREE.Vector3(), ost: -1, zeszla: false, cudza }); },
    zdjety(g) { zdjete.add(g); },
    klatka(kamera, t) {
      for (const g of zdjete) { zdjete.delete(g); if (g.parent) continue; /* wrócił do akcji */ for (const z of wlasneZasoby(g, korzen)) { z.dispose(); zasobow++; } break; }
      if (!l.length) return; const c = kamera as THREE.PerspectiveCamera; c.updateMatrixWorld(); fru.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      let zwolniono = false; for (const q of l) { const siatka = (q.g as THREE.Mesh).isMesh ? (q.g as THREE.Mesh) : null; if ((!q.g.children.length && !siatka) || !q.g.parent) { q.ost = -1; continue; } if (q.cudza) { let w = true; for (let o: THREE.Object3D | null = q.g; o; o = o.parent) w &&= o.visible; if (w || q.ost < 0 || t < q.ost) { q.ost = t; q.zeszla = false; } else if (!q.zeszla && t - q.ost > ZWLOKA) { q.zeszla = true; for (const z of wlasneZasoby(q.g)) { z.dispose(); zasobow++; } } continue; } if (siatka) { q.kule ??= skupiska(siatka, 5); q.kula ??= new THREE.Sphere(); } else if (!q.kula || !q.zeszla && q.g.position.distanceToSquared(q.p0) > 4) { q.p0.copy(q.g.position); b.makeEmpty(); q.g.updateMatrixWorld(); q.g.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Bone).isBone) b.expandByPoint(v.setFromMatrixPosition(o.matrixWorld)); }); q.kula = b.isEmpty() ? null : b.getBoundingSphere(new THREE.Sphere()); if (q.kula) q.kula.radius += 2.5; /* ciała i cienie wokół punktów */ }
        if (q.kula) { kulaT.copy(q.kula); kulaT.center.add(q.g.position).sub(q.p0); } if (!q.kula || q.ost < 0 || t < q.ost || (q.kule ? q.kule.some((k) => fru.intersectsSphere(k)) : fru.intersectsSphere(kulaT))) { q.ost = t; if (q.zeszla) { q.zeszla = false; q.g.visible = true; } continue; }
        if (q.zeszla) { q.g.visible = false; continue; } if (zwolniono || t - q.ost < ZWLOKA) continue; zwolniono = true; /* najwyżej jedna grupa na klatkę */
        q.zeszla = true; q.g.visible = false; for (const z of wlasneZasoby(q.g)) { z.dispose(); zasobow++; } }
    },
    widac: (g) => !l.some((q) => q.g === g && q.zeszla && !q.cudza),
    stan: () => ({ grup: l.length, zeszlo: l.filter((q) => q.zeszla).length, zasobow }),
  };
}
