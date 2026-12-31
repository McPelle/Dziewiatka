// CIEŃ Z LŻEJSZEJ SIATKI. Z pełną grafiką zawodnik w kamerze TV jest rysowany z planu bliskiego: ok. 60 tys. trójkątów w 20 siatkach, a potem jeszcze raz tak samo do każdej mapy cieni,
// razem z zębami, językiem i rzęsami. W kamerze TV jeden punkt mapy to ponad pół centymetra na boisku, więc cień z siatki planu dalekiego (ok. 5 tys. trójkątów; ten sam szkielet i kształt osoby)
// jest taki sam. W zbliżeniu, gdy mapa jest gęsta i rękaw rzuca cień na ramię, cień bierze się jak dotąd z pełnej siatki.
import * as THREE from "three";

interface Zestaw { nr: number; dal: THREE.Mesh[]; reszta: THREE.Mesh[] }
interface Lekki { /** mapa jest za rzadka, by było widać szczegóły ciała */ rzadka: () => boolean; osoby: THREE.Object3D[]; nr: number }
type Mapy = { autoUpdate: boolean; needsUpdate: boolean; render: (swiatla: unknown[], scena: THREE.Scene, kamera: THREE.Camera) => void; __lekki?: true };
const zestawy = new WeakMap<THREE.Object3D, Zestaw>(); let nr = 0;
/** Siatki osoby: plan daleki i wszystkie pozostałe. Ubiór i dodatki dochodzą w trakcie meczu, więc spis odświeża się co kilka sekund, każdej osobie w innej klatce. */
function zestaw(g: THREE.Object3D): Zestaw {
  let z = zestawy.get(g); if (z && nr < z.nr) return z; z = { nr: nr + 200 + (g.id % 90), dal: [], reszta: [] };
  g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isMesh) (m.isSkinnedMesh && m.userData.lod === 2 ? z!.dal : z!.reszta).push(m); }); zestawy.set(g, z); return z;
}
/** Wszyscy ludzie sceny ze szkieletem (zawodnicy, sędziowie, ławka, sztab, medycy): poziom szczegółu ma każda postać z modelu. */
function ludzie(scena: THREE.Object3D): THREE.Object3D[] { const l: THREE.Object3D[] = [], idz = (x: THREE.Object3D) => { if (x.userData.lodAkt !== undefined) { l.push(x); return; } for (const c of x.children) idz(c); }; idz(scena); return l; }

/** Włącza lżejszy cień w tej scenie. Rysownik jest wspólny dla całej gry, więc ustawienie trzyma scena i znika razem z nią. */
export function cienZLzejszej(r: THREE.WebGLRenderer, scena: THREE.Scene, rzadka: () => boolean): void {
  scena.userData.lekkiCien = { rzadka, osoby: [], nr: -1 } satisfies Lekki; const sm = r.shadowMap as unknown as Mapy; if (sm.__lekki || typeof sm.render !== "function") return; sm.__lekki = true; const stare = sm.render;
  sm.render = function (this: Mapy, swiatla, sc, kamera) {
    const q = sc.userData?.lekkiCien as Lekki | undefined; if (!q || !swiatla.length || (!this.autoUpdate && !this.needsUpdate) || !q.rzadka()) return stare.call(this, swiatla, sc, kamera);
    nr++; if (nr >= q.nr) { q.nr = nr + 120; q.osoby = ludzie(sc); } const pokazane: THREE.Mesh[] = [], zdjete: THREE.Mesh[] = [];
    for (const g of q.osoby) { if (!g.visible || !g.parent || g.userData.lodAkt === 2) continue; const z = zestaw(g); if (!z.dal.length) continue; for (const m of z.reszta) if (m.castShadow) { m.castShadow = false; zdjete.push(m); } for (const m of z.dal) if (!m.visible) { m.visible = true; pokazane.push(m); } }
    try { stare.call(this, swiatla, sc, kamera); } finally { for (const m of pokazane) m.visible = false; for (const m of zdjete) m.castShadow = true; }
  };
}
