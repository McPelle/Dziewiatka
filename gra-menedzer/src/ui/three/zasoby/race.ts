// Race kibiców (pirotechnika): miękki, migoczący blask płomienia (tekstura z alfą, mieszanie addytywne, mały rozmiar),
// dym unoszący się z każdej racy (cząstki rosną, rzedną i dryfują z wiatrem) i — tylko w pełnej grafice — jedno światło
// punktowe migoczące na czerwono nad grupą rac. Pozycje rac: wspólny bufor `punkty.geometry.position` (zgodny z Mecz3D).
import * as THREE from "three";

function teksturaKola(wew: string, sr: string, zew: string, rozm = 64): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const c = document.createElement("canvas"); c.width = c.height = rozm; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(rozm / 2, rozm / 2, 0, rozm / 2, rozm / 2, rozm / 2);
  gr.addColorStop(0, wew); gr.addColorStop(0.25, sr); gr.addColorStop(1, zew);
  g.fillStyle = gr; g.fillRect(0, 0, rozm, rozm);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _blask: THREE.Texture | null = null, _dym: THREE.Texture | null = null;
const blask = () => (_blask ??= teksturaKola("rgba(255,250,235,1)", "rgba(255,120,40,0.75)", "rgba(255,40,10,0)"));
const dymT = () => {
  if (_dym || typeof document === "undefined") return _dym ?? new THREE.Texture();
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  for (let i = 0; i < 7; i++) { // kłąb z kilku miękkich plam (nieregularny brzeg)
    const x = 32 + Math.cos(i * 2.4) * 9, y = 32 + Math.sin(i * 1.7) * 9, r = 16 + (i % 3) * 4;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }
  _dym = new THREE.CanvasTexture(c); _dym.colorSpace = THREE.SRGBColorSpace; return _dym;
};

export interface Race {
  /** płomienie (pozycje rac w atrybucie position — Mecz3D przestawia je przy incydentach) */ punkty: THREE.Points;
  grupa: THREE.Group;
  /** co klatkę: `aktywne` = race płoną; dym wygasa sam po zgaszeniu */ aktualizuj: (dt: number, aktywne: boolean) => void;
}

/** n rac w prostopadłościanie [min, max] (y = wysokość dłoni kibiców); lekka = bez światła i z mniejszą liczbą cząstek dymu. */
export function stworzRace(pozycje: Float32Array, lekka: boolean): Race {
  const n = pozycje.length / 3, grupa = new THREE.Group();
  const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pozycje, 3));
  const mP = new THREE.PointsMaterial({ map: blask(), size: 0.55, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const punkty = new THREE.Points(gm, mP); punkty.frustumCulled = false; grupa.add(punkty);
  // dym: po K cząstek na racę (cykl życia przesunięty w fazie), rosną i rzedną w górę
  const K = lekka ? 3 : 6, nd = n * K, pd = new Float32Array(nd * 3), wiek = new Float32Array(nd);
  for (let i = 0; i < nd; i++) wiek[i] = (i % K) / K;
  const gd = new THREE.BufferGeometry(); gd.setAttribute("position", new THREE.BufferAttribute(pd, 3));
  const mD = new THREE.PointsMaterial({ map: dymT(), size: 6, color: 0xcbbfba, transparent: true, opacity: 0, depthWrite: false });
  const dym = new THREE.Points(gd, mD); dym.frustumCulled = false; grupa.add(dym);
  let swiatlo: THREE.PointLight | undefined;
  if (!lekka) { swiatlo = new THREE.PointLight(0xff4a1a, 0, 28, 2); grupa.add(swiatlo); }
  let gestosc = 0, t = 0;
  const aktualizuj = (dt: number, aktywne: boolean) => {
    t += dt; gestosc = Math.max(0, Math.min(1, gestosc + (aktywne ? dt * 0.8 : -dt * 0.12)));
    // migotanie płomienia: rozmiar i jasność (wspólnie — tani efekt), kolor od czerwieni do pomarańczu
    const mig = 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 23 + 1.3) + (Math.random() - 0.5) * 0.15;
    mP.opacity = aktywne ? Math.min(1, 0.8 * mig + 0.2) : Math.max(0, mP.opacity - dt * 2);
    mP.size = 0.45 + 0.2 * mig; mP.color.setRGB(1, 0.55 + 0.25 * mig, 0.4 + 0.2 * mig);
    const pp = gm.getAttribute("position") as THREE.BufferAttribute, pa = gd.getAttribute("position") as THREE.BufferAttribute;
    let sx = 0, sy = 0, sz = 0;
    for (let r = 0; r < n; r++) { sx += pp.getX(r); sy += pp.getY(r); sz += pp.getZ(r); }
    // dym znosi od boiska — w górę trybuny (od środka boiska ku sektorowi rac). Dawniej zawsze w +x: z młyna za bramką (x < 0)
    // kłęby 6–9 m płynęły nad pole karne i w ujęciu „szeroko” zasłaniały boisko (rozmyte kule po lewej)
    const dl = Math.hypot(sx, sz), ox = dl > 1 ? sx / dl : 1, oz = dl > 1 ? sz / dl : 0;
    for (let i = 0; i < nd; i++) {
      const r = Math.floor(i / K); wiek[i] += dt / 7; if (wiek[i] > 1) wiek[i] -= 1;
      const w = wiek[i], wiatr = w * w * 6, bok = Math.sin(i * 1.7 + t * 0.4) * w * 1.2 + Math.cos(i * 2.3) * w * 1.5;
      pa.setXYZ(i, pp.getX(r) + ox * wiatr - oz * bok, pp.getY(r) + 0.3 + w * 7, pp.getZ(r) + oz * wiatr + ox * bok);
    }
    pa.needsUpdate = true;
    mD.opacity = 0.26 * gestosc; mD.size = 6 + gestosc * 3.5; // duże, rzadkie kłęby zlewają się w chmurę (nie „śnieżki”)
    if (swiatlo) { swiatlo.position.set(sx / Math.max(1, n), sy / Math.max(1, n) + 1, sz / Math.max(1, n)); swiatlo.intensity = aktywne ? 60 * mig : 0; }
  };
  return { punkty, grupa, aktualizuj };
}

/** Pozycje rac w sektorze (obrys trybuny): kilka grup w dolnej części, na wysokości uniesionych rąk. */
export function pozycjeRac(n: number, obrys: { min: THREE.Vector3; max: THREE.Vector3; srX: number; srZ: number } | undefined, DL: number, SZ: number): Float32Array {
  const p = new Float32Array(n * 3);
  if (!obrys) { for (let i = 0; i < n; i++) { p[i * 3] = -20 + Math.random() * 40; p[i * 3 + 1] = 4 + Math.random() * 3; p[i * 3 + 2] = -SZ / 2 - 10 - Math.random() * 6; } return p; }
  const { min, max } = obrys, osX = Math.abs(obrys.srX) - DL / 2 > Math.abs(obrys.srZ) - SZ / 2;
  const grupy = Math.max(1, Math.round(n / 8));
  for (let i = 0; i < n; i++) {
    const g = i % grupy, sG = (g + 0.5) / grupy; // środek grupy wzdłuż trybuny
    const wzdl = Math.min(1, Math.max(0, sG + (Math.random() - 0.5) * 0.12)), glab = Math.random() * 0.4; // dolne 40% trybuny
    let x: number, z: number;
    if (osX) { z = min.z + (max.z - min.z) * (0.2 + 0.6 * wzdl); x = obrys.srX < 0 ? max.x - (max.x - min.x) * glab : min.x + (max.x - min.x) * glab; }
    else { x = min.x + (max.x - min.x) * (0.2 + 0.6 * wzdl); z = obrys.srZ < 0 ? max.z - (max.z - min.z) * glab : min.z + (max.z - min.z) * glab; }
    p[i * 3] = x; p[i * 3 + 1] = min.y + (max.y - min.y) * glab + 2.1; p[i * 3 + 2] = z;
  }
  return p;
}
