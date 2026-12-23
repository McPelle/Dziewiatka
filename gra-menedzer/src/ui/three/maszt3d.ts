// Maszt oświetleniowy stadionu (sesja 7): stożkowy słup stalowy (16 ścian), drabina z koszem ochronnym, podest serwisowy
// z barierką na szczycie i rama z rzędami OSOBNYCH naświetlaczy (obudowa + szyba), pochylona ku boisku.
// Lokalnie: podstawa w (0, 0, 0), naświetlacze patrzą w −Z (stadion3d obraca maszt na środek boiska).
// Szyby mają materiał „lampa” — jarzenie w nocy ustawia stadion3d (jak dla modelu z Blendera), poświatę daje oswietlenieTV.
import * as THREE from "three";
import { Geo, belka, kolor } from "./trybuny3d";

/** h — wysokość do ramy (m); rzedy × kolumny naświetlaczy (Ekstraklasa ~4 × 8, niższe ligi 2–3 × 4–6). */
export function zbudujMaszt(h: number, rzedy: number, kolumny: number, lekka: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = "maszt";
  const stal = new Geo(), szyby = new Geo(), kS = kolor(0xb9bec3), kC = kolor(0x3a3e44), kB = kolor(0xffffff);
  // słup: stożek, u dołu fundament (cokół)
  const slup = new THREE.CylinderGeometry(0.32, 0.85, h, lekka ? 10 : 16, 1, true); slup.translate(0, h / 2, 0);
  const cokol = new THREE.CylinderGeometry(1.25, 1.35, 0.6, 16); cokol.translate(0, 0.3, 0);
  // drabina z koszem (od 2,5 m), z tyłu słupa (+Z)
  if (!lekka) {
    const zl = (y: number) => 0.85 - (0.53 * y) / h + 0.35;
    for (const sx of [-0.22, 0.22]) belka(stal, [sx, 0.4, zl(0.4)], [sx, h - 0.5, zl(h - 0.5)], 0.04, kC);
    for (let y = 0.7; y < h - 0.6; y += 0.6) belka(stal, [-0.22, y, zl(y)], [0.22, y, zl(y)], 0.025, kC);
    for (let y = 2.5; y < h - 1; y += 1.2) { const z = zl(y); for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI, a1 = ((i + 1) / 6) * Math.PI;
      belka(stal, [Math.cos(a0) * 0.38, y, z + Math.sin(a0) * 0.38], [Math.cos(a1) * 0.38, y, z + Math.sin(a1) * 0.38], 0.025, kC); } }
  }
  // podest serwisowy: krata (płyta) i barierka
  const W = kolumny * 0.78 + 0.6, yP = h - 0.2;
  stal.box(0, yP, 0.35, W, 0.06, 1.1, kS); // krata podestu (ocynk), za naświetlaczami
  belka(stal, [-W / 2, yP + 1.05, 0.9], [W / 2, yP + 1.05, 0.9], 0.05, kS); belka(stal, [-W / 2, yP + 0.55, 0.9], [W / 2, yP + 0.55, 0.9], 0.035, kS);
  for (let i = 0; i <= 4; i++) { const x = -W / 2 + (W * i) / 4; belka(stal, [x, yP, 0.9], [x, yP + 1.05, 0.9], 0.04, kS); }
  for (let i = 0; i < 6; i++) { const x = -W / 2 + (W * (i + 0.5)) / 6; belka(stal, [x, yP - 0.02, -0.2], [0, h - 1.6, 0], 0.07, kS); } // zastrzały pod podestem
  // rama naświetlaczy nad podestem, pochylona ku boisku (−Z) o ~15°
  const yR = yP + 1.4, Hr = rzedy * 0.72 + 0.3, tilt = 0.26, ct = Math.cos(tilt), st = Math.sin(tilt);
  const R = (x: number, y: number, z: number): [number, number, number] => [x, yR + y * ct - z * st, -0.35 + z * ct + y * st]; // obrót wokół osi X
  for (const y of [0, Hr]) belka(stal, R(-W / 2, y, 0.15), R(W / 2, y, 0.15), 0.12, kS);
  for (let i = 0; i <= kolumny; i++) { const x = -W / 2 + 0.3 + i * 0.78 - 0.39 * (i === kolumny ? 1 : 0); belka(stal, R(x, 0, 0.15), R(x, Hr, 0.15), 0.07, kS); }
  belka(stal, [0, h - 0.3, 0], R(0, Hr * 0.5, 0.2), 0.22, kS); // wspornik ramy na szczycie słupa
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) belka(stal, [x, yP, -0.15], R(x, Hr, 0.15), 0.1, kS); // słupki ramy z podestu
  for (let r = 0; r < rzedy; r++) for (let c = 0; c < kolumny; c++) {
    const x = -W / 2 + 0.69 + c * 0.78, y = 0.5 + r * 0.72;
    const o = R(x, y, 0);
    // obudowa (z tyłu, ciemna) i szyba (z przodu, −Z) — szyba lekko wysunięta
    stal.box(o[0], o[1], o[2] + 0.12 * ct, 0.62, 0.56, 0.26, kC);
    const sz = (dx: number, dy: number): [number, number, number] => R(x + dx, y + dy, -0.02);
    szyby.quad(sz(-0.27, -0.24), sz(0.27, -0.24), sz(0.27, 0.24), sz(-0.27, 0.24), kB);
  }
  const mStal = new THREE.Mesh(stal.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.42, name: "masztStal" }));
  const mSlup = new THREE.Mesh(slup, new THREE.MeshStandardMaterial({ color: 0xbfc4c8, metalness: 0.7, roughness: 0.32, name: "masztSlup", side: THREE.DoubleSide }));
  const mCokol = new THREE.Mesh(cokol, new THREE.MeshStandardMaterial({ color: 0x9a9b96, roughness: 0.9, name: "masztCokol" }));
  const mSzyby = new THREE.Mesh(szyby.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xfff6d8, emissiveIntensity: 0.15, roughness: 0.2, metalness: 0.1, name: "lampa", side: THREE.DoubleSide }));
  for (const m of [mStal, mSlup, mCokol]) { m.castShadow = !lekka; m.receiveShadow = !lekka; g.add(m); }
  g.add(mSzyby);
  return g;
}
