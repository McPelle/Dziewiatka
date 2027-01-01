// CIEŃ Z LŻEJSZEJ SIATKI. Z pełną grafiką zawodnik jest rysowany z planu bliskiego: 60–100 tys. trójkątów w 20 siatkach, a potem jeszcze raz tak samo do każdej mapy cieni, razem z zębami, językiem
// i rzęsami (wyjście drużyn 11 na 11: 5,5 mln trójkątów w samych cieniach). Szczegóły widać tylko w cieniu na ciele osoby z bliska: rękaw na ramieniu, broda na szyi. Dlatego pełną siatkę do mapy cieni daje
// tylko osoba duża w kadrze i tylko mapie bliskiej albo reflektorowi; wszyscy pozostali i cała mapa daleka biorą siatkę planu dalekiego (ok. 5 tys. trójkątów; ten sam szkielet i kształt osoby).
import * as THREE from "three";
import { przyZapomnieniu } from "./koniecSceny";

interface Osoba { g: THREE.Object3D; nr: number; dal: THREE.Mesh[]; reszta: THREE.Mesh[]; /** co teraz jest przestawione */ zdjete: THREE.Mesh[]; pokazane: THREE.Mesh[]; lekko: boolean }
interface Lekki { /** mapa jest za rzadka, by było widać szczegóły ciała */ rzadka: () => boolean; osoby: THREE.Object3D[]; nr: number }
type Swiatlo = THREE.Light & { isDirectionalLight?: boolean; shadow?: { autoUpdate: boolean; needsUpdate: boolean } };
type Mapy = { autoUpdate: boolean; needsUpdate: boolean; render: (swiatla: Swiatlo[], scena: THREE.Scene, kamera: THREE.Camera) => void; __lekki?: true };
/** Od tylu pikseli wzrostu cień bierze się z pełnej siatki: cień rękawa ma wtedy kilka pikseli. */
const BLISKO_PX = 420;
/** Najwyżej tyle osób naraz (najbliższe): w tunelu przed wyjściem w kadrze jest kilkanaście dużych postaci, a cień na ciele widać na pierwszych. */
const BLISKICH = 5;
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

let ostatni: WeakRef<Lekki> | null = null; przyZapomnieniu((p) => { const q = ostatni?.deref(), g = (p as { g?: THREE.Object3D }).g; if (q && g) q.osoby = q.osoby.filter((x) => x !== g); });
/** Włącza lżejszy cień w tej scenie. Rysownik jest wspólny dla całej gry, więc ustawienie trzyma scena i znika razem z nią. */
export function cienZLzejszej(r: THREE.WebGLRenderer, scena: THREE.Scene, rzadka: () => boolean): void {
  const spisSceny: Lekki = { rzadka, osoby: [], nr: -1 }; scena.userData.lekkiCien = spisSceny; ostatni = new WeakRef(spisSceny); const sm = r.shadowMap as unknown as Mapy; if (sm.__lekki || typeof sm.render !== "function") return; sm.__lekki = true; const stare = sm.render;
  sm.render = function (this: Mapy, swiatla, sc, kamera) {
    const q = sc.userData?.lekkiCien as Lekki | undefined; if (!q || !swiatla.length || (!this.autoUpdate && !this.needsUpdate)) return stare.call(this, swiatla, sc, kamera);
    nr++; if (nr >= q.nr) { q.nr = nr + 120; q.osoby = ludzie(sc); } const L: [Osoba, boolean][] = [], duzi: [number, number][] = [], k = kamera as THREE.PerspectiveCamera, skala = q.rzadka() || !k.isPerspectiveCamera ? 0 : (1.8 * r.domElement.height) / (2 * Math.tan((k.fov * Math.PI) / 360)); K.setFromMatrixPosition(k.matrixWorld);
    for (const g of q.osoby) { if (!g.visible || !g.parent || g.userData.lodAkt === 2) continue; const o = osoba(g); if (!o.dal.length) continue; const px = skala / Math.max(0.5, P.setFromMatrixPosition(g.matrixWorld).distanceTo(K)); if (px >= BLISKO_PX) duzi.push([px, L.length]); L.push([o, false]); }
    duzi.sort((a, b) => b[0] - a[0]); for (const [, i] of duzi.slice(0, BLISKICH)) L[i][1] = true;
    const nowe = this.needsUpdate; try { // światło po świetle: słońce (mapa daleka) zawsze z lekkich siatek, mapa bliska i reflektory z pełnych siatek osób z bliska
      for (const s of swiatla) { const c = s.shadow; if (c && !c.autoUpdate && !c.needsUpdate) continue; const daleka = !!s.isDirectionalLight && s.name !== "cienBliski"; for (const [o, blisko] of L) ustaw(o, daleka || !blisko); this.needsUpdate = nowe || this.autoUpdate; stare.call(this, [s], sc, kamera); }
    } finally { for (const [o] of L) ustaw(o, false); this.needsUpdate = false; }
  };
}

// ——— drobiazgi osób stojących daleko ———
/** Napis na plecach bluzy, ochraniacze, gwizdek, zamek, krótkofalówka, karty włosów: po kilka wywołań na osobę, a przy wzroście poniżej ok. 80 pikseli nie widać z nich nic. Duże rekwizyty (chorągiewka,
 *  tablica, aparat, piłka) zostają. Warstwa, nie `visible` — tym steruje plan postaci. */
const DROBNE_PX = 80, MALE = /^(Napis|Ochraniacz|WlosyKarty|Dodatek2110|Opaski)$/, KU = new THREE.Vector3(); let nrD = 0;
const male = new WeakMap<THREE.Object3D, { nr: number; l: THREE.Mesh[] }>();
function drobne(g: THREE.Object3D): THREE.Mesh[] {
  let z = male.get(g); if (z && nrD < z.nr) return z.l; for (const m of z?.l ?? []) m.layers.enable(0); const l: THREE.Mesh[] = [];
  g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.userData.lod !== undefined || m.userData.czesc === "Odziez" || (m as { isInstancedMesh?: boolean }).isInstancedMesh) return; const cz = String(m.userData.czesc ?? ""); if (MALE.test(cz)) { l.push(m); return; } if (cz || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.getWorldScale(KU); if ((m.geometry.boundingSphere?.radius ?? 9) * Math.max(KU.x, KU.y, KU.z) < 0.16) l.push(m); });
  male.set(g, { nr: nrD + 60 + (g.id % 20), l }); return l;
}
export function drobiazgiZDaleka(r: THREE.WebGLRenderer, scena: THREE.Scene, kam: THREE.PerspectiveCamera): void {
  const q = scena.userData.lekkiCien as Lekki | undefined; if (!q || nrD++ % 8) return; if (!q.osoby.length) q.osoby = ludzie(scena); const skala = (1.8 * r.domElement.height) / (2 * Math.tan((kam.fov * Math.PI) / 360)); K.setFromMatrixPosition(kam.matrixWorld);
  for (const g of q.osoby) { if (!g.visible) continue; const daleko = g.userData.lodAkt === 2 && skala / Math.max(0.5, P.setFromMatrixPosition(g.matrixWorld).distanceTo(K)) < DROBNE_PX * (g.userData.bezDrobnych ? 1.15 : 1); if (!daleko && !g.userData.bezDrobnych) continue; g.userData.bezDrobnych = daleko; for (const m of drobne(g)) if (daleko) m.layers.disable(0); else m.layers.enable(0); }
}
