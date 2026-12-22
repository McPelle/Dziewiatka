// Łatka 2.1.18 — KOŃ SŁUŻBOWY POLICJI KONNEJ (3D, własny model proceduralny): kłoda, pierś, szyja, głowa z uszami, grzywa,
// ogon, cztery nogi (udo + podudzie + kopyto), siodło z granatowym czaprakiem i napisem POLICJA. Maść z DNA jeźdźca (ta sama
// para jeździec–koń na każdym meczu). Ruch: przestępowanie z nogi na nogę, kiwanie łbem, machanie ogonem; stępa przy zmianie miejsca.
import * as THREE from "three";

const MASCI = ["#5a3520", "#7a3d1c", "#2a1d16", "#8c5a34", "#b9b3aa", "#3b2a20"];
const napis = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t;
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d")!;
  x.fillStyle = "#14264a"; x.fillRect(0, 0, 256, 128); x.strokeStyle = "#e3df52"; x.lineWidth = 6; x.strokeRect(6, 6, 244, 116);
  x.fillStyle = "#f2f2f2"; x.font = "bold 48px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("POLICJA", 128, 66);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; })();

export interface Kon3D { g: THREE.Group; siodlo: THREE.Object3D; aktualizuj: (dt: number, v: number) => void }

/** Koń (ok. 1,65 m w kłębie); `dna` — maść i drobne proporcje; `ultra` — gęstsze siatki. */
export function zbudujKonia(dna: number, o: { ultra?: boolean } = {}): Kon3D {
  const seg = o.ultra ? 24 : 14, g = new THREE.Group(); g.name = "kon";
  const masc = MASCI[(dna >>> 3) % MASCI.length], ciemna = new THREE.Color(masc).multiplyScalar(0.45).getStyle();
  const mS = new THREE.MeshStandardMaterial({ color: masc, roughness: 0.55, metalness: 0.02 }), mC = new THREE.MeshStandardMaterial({ color: ciemna, roughness: 0.8 });
  const mK = new THREE.MeshStandardMaterial({ color: "#1a1714", roughness: 0.4 }), mSk = new THREE.MeshStandardMaterial({ color: "#2a1a10", roughness: 0.45 });
  const m = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; return k; };
  const dl = 1 + (((dna >>> 9) % 100) / 100 - 0.5) * 0.08;
  const klod = m(new THREE.CapsuleGeometry(0.33, 0.95 * dl, 6, seg), mS, 0, 1.2, 0); klod.rotation.x = Math.PI / 2; g.add(klod);
  const zad = m(new THREE.SphereGeometry(0.37, seg, seg), mS, 0, 1.24, -0.55 * dl); zad.scale.set(1, 1, 1.1); g.add(zad);
  const pier = m(new THREE.SphereGeometry(0.36, seg, seg), mS, 0, 1.25, 0.55 * dl); g.add(pier);
  // szyja i głowa (grupa — kiwanie)
  const szyja = new THREE.Group(); szyja.position.set(0, 1.42, 0.7 * dl); g.add(szyja);
  const sz = m(new THREE.CylinderGeometry(0.15, 0.24, 0.75, seg), mS, 0, 0.3, 0.12); sz.rotation.x = 0.55; szyja.add(sz);
  const grz = m(new THREE.BoxGeometry(0.05, 0.62, 0.16), mC, 0, 0.36, 0.0); grz.rotation.x = 0.55; szyja.add(grz);
  const leb = new THREE.Group(); leb.position.set(0, 0.62, 0.34); szyja.add(leb);
  const lb = m(new THREE.CapsuleGeometry(0.13, 0.4, 4, seg), mS, 0, -0.12, 0.2); lb.rotation.x = 2.05; lb.scale.set(0.85, 1, 1.05); leb.add(lb);
  const chr = m(new THREE.SphereGeometry(0.115, seg, seg / 2), mC, 0, -0.3, 0.4); chr.scale.set(0.9, 0.85, 1.1); leb.add(chr); // chrapy
  for (const sx of [-1, 1]) { const u = m(new THREE.ConeGeometry(0.035, 0.13, 6), mS, sx * 0.06, 0.11, -0.04); u.rotation.set(-0.25, 0, -sx * 0.15); leb.add(u); leb.add(m(new THREE.SphereGeometry(0.022, 8, 6), mK, sx * 0.105, 0.0, 0.08)); }
  const uzda = m(new THREE.TorusGeometry(0.115, 0.012, 6, 16), mSk, 0, -0.22, 0.3); uzda.rotation.set(0.5, Math.PI / 2, 0); leb.add(uzda);
  const grzG = m(new THREE.BoxGeometry(0.06, 0.14, 0.12), mC, 0, 0.08, -0.06); leb.add(grzG); // grzywka
  // ogon
  const ogon = new THREE.Group(); ogon.position.set(0, 1.38, -0.92 * dl); g.add(ogon);
  const og = m(new THREE.ConeGeometry(0.09, 0.8, 8), mC, 0, -0.38, -0.08); og.rotation.x = Math.PI + 0.2; ogon.add(og);
  // nogi (udo + podudzie + kopyto), stawy jako grupy
  const nogi: { g: THREE.Group; d: THREE.Group; faza: number }[] = [];
  for (const [x, z, f] of [[-0.18, 0.55, 0], [0.18, 0.55, Math.PI], [-0.18, -0.58, Math.PI * 0.5], [0.18, -0.58, Math.PI * 1.5]] as [number, number, number][]) {
    const n = new THREE.Group(); n.position.set(x, 1.05, z * dl); g.add(n);
    n.add(m(new THREE.CylinderGeometry(0.1, 0.065, 0.5, seg / 2), mS, 0, -0.25, 0));
    n.add(m(new THREE.SphereGeometry(0.07, seg / 2, seg / 4), mS, 0, -0.5, 0)); // staw skokowy / nadgarstkowy
    const d = new THREE.Group(); d.position.y = -0.5; n.add(d);
    d.add(m(new THREE.CylinderGeometry(0.05, 0.045, 0.46, seg / 2), mS, 0, -0.23, 0));
    d.add(m(new THREE.CylinderGeometry(0.058, 0.062, 0.06, seg / 2), mC, 0, -0.43, 0)); // pęcina
    d.add(m(new THREE.CylinderGeometry(0.06, 0.07, 0.08, seg / 2), mK, 0, -0.5, 0.01));
    nogi.push({ g: n, d, faza: f });
  }
  // siodło + czaprak POLICJA (obie strony)
  const siodlo = new THREE.Group(); siodlo.position.set(0, 1.55, 0.02); g.add(siodlo);
  const s0 = m(new THREE.CylinderGeometry(0.36, 0.36, 0.42, seg, 1, true, -Math.PI / 2 - 0.9, 1.8), mSk); s0.rotation.z = Math.PI / 2; s0.rotation.y = Math.PI / 2; s0.position.y = -0.2; siodlo.add(s0);
  for (const sx of [-1, 1]) { const cz = m(new THREE.PlaneGeometry(0.62, 0.32), new THREE.MeshStandardMaterial({ map: napis(), roughness: 0.75, side: THREE.DoubleSide }), sx * 0.345, -0.3, 0); cz.rotation.y = sx * Math.PI / 2; siodlo.add(cz); }
  let t = ((dna >>> 5) % 1000) / 100;
  const aktualizuj = (dt: number, v: number) => {
    t += dt;
    if (v > 0.05) { // stęp
      const w = t * 5.2 * Math.min(1.6, v);
      for (const n of nogi) { n.g.rotation.x = Math.sin(w + n.faza) * 0.35; n.d.rotation.x = Math.max(0, -Math.cos(w + n.faza)) * 0.6; }
      szyja.rotation.x = Math.sin(w * 2) * 0.05;
    } else { // stoi: przestępuje, kiwa łbem, macha ogonem
      for (const [i, n] of nogi.entries()) { const p = Math.max(0, Math.sin(t * 0.5 + i * 1.7) - 0.92) * 6; n.g.rotation.x = p * 0.25; n.d.rotation.x = p * 0.5; }
      szyja.rotation.x = Math.sin(t * 0.7) * 0.06 + Math.max(0, Math.sin(t * 0.23) - 0.85) * 1.5;
    }
    leb.rotation.y = Math.sin(t * 0.4) * 0.15;
    ogon.rotation.z = Math.sin(t * 2.3) * 0.25 * (Math.sin(t * 0.3) > 0.3 ? 1 : 0.2);
  };
  return { g, siodlo, aktualizuj };
}
