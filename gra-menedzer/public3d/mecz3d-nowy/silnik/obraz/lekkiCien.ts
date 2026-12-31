// CIEŃ Z LŻEJSZEJ SIATKI. Z pełną grafiką zawodnik jest rysowany z planu bliskiego: 60–100 tys. trójkątów w 20 siatkach, a potem jeszcze raz tak samo do każdej mapy cieni, razem z zębami, językiem
// i rzęsami (wyjście drużyn 11 na 11: 5,5 mln trójkątów w samych cieniach). Szczegóły widać tylko w cieniu na ciele osoby z bliska: rękaw na ramieniu, broda na szyi. Dlatego pełną siatkę do mapy cieni daje
// tylko osoba duża w kadrze i tylko mapie bliskiej albo reflektorowi; wszyscy pozostali i cała mapa daleka biorą siatkę planu dalekiego (ok. 5 tys. trójkątów; ten sam szkielet i kształt osoby).
import * as THREE from "three";

interface Osoba { g: THREE.Object3D; nr: number; dal: THREE.Mesh[]; reszta: THREE.Mesh[]; /** co teraz jest przestawione */ zdjete: THREE.Mesh[]; pokazane: THREE.Mesh[]; lekko: boolean }
interface Lekki { /** mapa jest za rzadka, by było widać szczegóły ciała */ rzadka: () => boolean; osoby: THREE.Object3D[]; nr: number }
type Swiatlo = THREE.Light & { isDirectionalLight?: boolean; shadow?: { autoUpdate: boolean; needsUpdate: boolean } };
type Mapy = { autoUpdate: boolean; needsUpdate: boolean; render: (swiatla: Swiatlo[], scena: THREE.Scene, kamera: THREE.Camera) => void; __lekki?: true };
/** Od tylu pikseli wzrostu cień bierze się z pełnej siatki: cień rękawa ma wtedy kilka pikseli. */
const BLISKO_PX = 420;
const spis = new WeakMap<THREE.Object3D, Osoba>(), P = new THREE.Vector3(), K = new THREE.Vector3(); let nr = 0;
/** Siatki osoby: plan daleki i wszystkie pozostałe. Ubiór i dodatki dochodzą w trakcie meczu, więc spis odświeża się co kilka sekund, każdej osobie w innej klatce. */
function osoba(g: THREE.Object3D): Osoba {
  let z = spis.get(g); if (z && nr < z.nr) return z; z = { g, nr: nr + 200 + (g.id % 90), dal: [], reszta: [], zdjete: [], pokazane: [], lekko: false };
  g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isMesh) (m.isSkinnedMesh && m.userData.lod === 2 ? z!.dal : z!.reszta).push(m); }); spis.set(g, z); return z;
}
function ustaw(o: Osoba, lekko: boolean): void {
  if (o.lekko === lekko) return; o.lekko = lekko; if (!lekko) { for (const m of o.pokazane) m.visible = false; for (const m of o.zdjete) m.castShadow = true; o.pokazane.length = o.zdjete.length = 0; return; }
  for (const m of o.reszta) if (m.castShadow) { m.castShadow = false; o.zdjete.push(m); } for (const m of o.dal) if (!m.visible) { m.visible = true; o.pokazane.push(m); }
}
/** Wszyscy ludzie sceny ze szkieletem (zawodnicy, sędziowie, ławka, sztab, medycy): poziom szczegółu ma każda postać z modelu. */
function ludzie(scena: THREE.Object3D): THREE.Object3D[] { const l: THREE.Object3D[] = [], idz = (x: THREE.Object3D) => { if (x.userData.lodAkt !== undefined) { l.push(x); return; } for (const c of x.children) idz(c); }; idz(scena); return l; }

/** Włącza lżejszy cień w tej scenie. Rysownik jest wspólny dla całej gry, więc ustawienie trzyma scena i znika razem z nią. */
export function cienZLzejszej(r: THREE.WebGLRenderer, scena: THREE.Scene, rzadka: () => boolean): void {
  scena.userData.lekkiCien = { rzadka, osoby: [], nr: -1 } satisfies Lekki; const sm = r.shadowMap as unknown as Mapy; if (sm.__lekki || typeof sm.render !== "function") return; sm.__lekki = true; const stare = sm.render;
  sm.render = function (this: Mapy, swiatla, sc, kamera) {
    const q = sc.userData?.lekkiCien as Lekki | undefined; if (!q || !swiatla.length || (!this.autoUpdate && !this.needsUpdate)) return stare.call(this, swiatla, sc, kamera);
    nr++; if (nr >= q.nr) { q.nr = nr + 120; q.osoby = ludzie(sc); } const L: [Osoba, boolean][] = [], k = kamera as THREE.PerspectiveCamera, skala = q.rzadka() || !k.isPerspectiveCamera ? 0 : (1.8 * r.domElement.height) / (2 * Math.tan((k.fov * Math.PI) / 360)); K.setFromMatrixPosition(k.matrixWorld);
    for (const g of q.osoby) { if (!g.visible || !g.parent || g.userData.lodAkt === 2) continue; const o = osoba(g); if (o.dal.length) L.push([o, skala > 0 && skala / Math.max(0.5, P.setFromMatrixPosition(g.matrixWorld).distanceTo(K)) >= BLISKO_PX]); }
    const nowe = this.needsUpdate; try { // światło po świetle: słońce (mapa daleka) zawsze z lekkich siatek, mapa bliska i reflektory z pełnych siatek osób z bliska
      for (const s of swiatla) { const c = s.shadow; if (c && !c.autoUpdate && !c.needsUpdate) continue; const daleka = !!s.isDirectionalLight && s.name !== "cienBliski"; for (const [o, blisko] of L) ustaw(o, daleka || !blisko); this.needsUpdate = nowe || this.autoUpdate; stare.call(this, [s], sc, kamera); }
    } finally { for (const [o] of L) ustaw(o, false); this.needsUpdate = false; }
  };
}
