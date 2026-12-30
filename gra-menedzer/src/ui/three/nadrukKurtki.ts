// 2.2.0 UBIÓR (RZ1): plecy kurtki ławki — herb i nazwa klubu. Herb klubu i napisy na odzieży ławkowej to standard ofert (miejsca nadruku: pierś, góra i dół pleców — thisisfootball.orderspace.com;
// herb, inicjały, sponsor na kurtkach rezerwowych i trenerów — serioussport.co.uk „Core Supporters Coat”). Nadruk leży na powierzchni kurtki i ma jej wagi kości, więc idzie za plecami także na
// siedząco. Wymiary i krój liter: MODEL (własny układ, żadnych sponsorów).
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
/** Pole nadruku w spoczynku (m): środek 0, góra i dół, pół szerokości. */
export const POLE_PLECOW = { gora: 1.47, dol: 1.29, pol: 0.135, herb: 0.105, litery: 0.034 } as const;
/** Prostokąt nadruku w spoczynku (m): środek w poziomie, dół, góra, pół szerokości, przód albo tył kurtki, gęstość siatki. */
export interface PoleNadruku { x: number; dol: number; gora: number; pol: number; przod: boolean; nx: number; ny: number }
const PLECY: PoleNadruku = { x: 0, dol: POLE_PLECOW.dol, gora: POLE_PLECOW.gora, pol: POLE_PLECOW.pol, przod: false, nx: 18, ny: 12 };
type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Siatka nadruku na powierzchni kurtki (tył albo przód); null — za mało tkaniny. */
export function siatkaNadruku(k: THREE.SkinnedMesh, pn: PoleNadruku = PLECY): THREE.BufferGeometry | null {
  const g = k.geometry, P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr, W = g.getAttribute("skinWeight") as Atr, I = g.index; if (!P || !J || !W || !I) return null; const { gora, dol, pol, nx: NX, ny: NY } = pn, zs = pn.przod ? -1 : 1; // przód: ta sama praca na odbitym z
  const n = (NX + 1) * (NY + 1), poz = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), zn = new Float32Array(n).fill(9), wag: Map<number, number>[] = Array.from({ length: n }, () => new Map());
  const px = (i: number) => pn.x - pol + (2 * pol * (i % (NX + 1))) / NX, py = (i: number) => dol + ((gora - dol) * Math.floor(i / (NX + 1))) / NY;
  for (let t = 0; t < I.count; t += 3) { const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], x = q.map((v) => P.getX(v)), y = q.map((v) => P.getY(v)), z = q.map((v) => P.getZ(v) * zs); if (Math.min(...z) > (pn.przod ? -0.05 : 0.02) || Math.max(...y) < dol - 0.01 || Math.min(...y) > gora + 0.01 || Math.min(...x) > pn.x + pol || Math.max(...x) < pn.x - pol) continue;
    const d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2]); if (Math.abs(d) < 1e-9) continue;
    for (let j = Math.max(0, Math.floor(((Math.min(...y) - dol) / (gora - dol)) * NY)); j <= Math.min(NY, Math.ceil(((Math.max(...y) - dol) / (gora - dol)) * NY)); j++) for (let c = 0; c <= NX; c++) { const i = j * (NX + 1) + c, X = px(i), Y = py(i), a = ((y[1] - y[2]) * (X - x[2]) + (x[2] - x[1]) * (Y - y[2])) / d, b = ((y[2] - y[0]) * (X - x[2]) + (x[0] - x[2]) * (Y - y[2])) / d, e = 1 - a - b; if (a < -1e-4 || b < -1e-4 || e < -1e-4) continue;
      const Z = a * z[0] + b * z[1] + e * z[2]; if (Z >= zn[i]) continue; zn[i] = Z; const m = wag[i]; m.clear(); [a, b, e].forEach((u, r) => { for (let h = 0; h < 4; h++) { const w = W.getComponent(q[r], h) * u; if (w > 0) m.set(J.getComponent(q[r], h), (m.get(J.getComponent(q[r], h)) ?? 0) + w); } }); } }
  if (zn.some((z) => z > 1)) return null;
  for (let i = 0; i < n; i++) { const top = [...wag[i]].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0) || 1; poz.set([px(i), py(i), (zn[i] - 0.0018) * zs], i * 3); nor[i * 3 + 2] = -zs; uv.set([0.5 - (zs * (px(i) - pn.x)) / (2 * pol), (py(i) - dol) / (gora - dol)], i * 2); for (let h = 0; h < 4; h++) { si[i * 4 + h] = top[h]?.[0] ?? 0; sw[i * 4 + h] = (top[h]?.[1] ?? 0) / s; } }
  const idx: number[] = []; for (let j = 0; j < NY; j++) for (let c = 0; c < NX; c++) { const a = j * (NX + 1) + c, b = a + 1, d = a + NX + 1; if (zs > 0) idx.push(a, d, b, b, d, d + 1); else idx.push(a, b, d, b, d + 1, d); }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.BufferAttribute(poz, 3)); o.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); o.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); o.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); o.setIndex(idx); o.computeVertexNormals(); return o;
}
/** Nazwa klubu na plecy: wielkie litery, bez dopisków prawnych; długa — w dwóch wierszach. */
export function wierszeNazwy(nazwa: string): string[] {
  const n = nazwa.replace(/\b(S\.?A\.?|Sp\. z o\.o\.|SSA)\b/g, "").replace(/\s+/g, " ").trim().toLocaleUpperCase("pl"); if (n.length <= 16) return [n]; const s = n.split(" "); let naj = 1, r = 99; for (let i = 1; i < s.length; i++) { const d = Math.abs(s.slice(0, i).join(" ").length - s.slice(i).join(" ").length); if (d < r) { r = d; naj = i; } } return s.length < 2 ? [n] : [s.slice(0, naj).join(" "), s.slice(naj).join(" ")];
}
/** Zakłada nadruk na kurtkę `k`; znika razem ze znakami wierzchu (userData.znakWierzchu). */
export function nadrukPlecowKurtki(rig: Rig, k: THREE.SkinnedMesh, o: { nazwa: string; herb?: string; kolor: string }): boolean {
  if (typeof document === "undefined") return false; const geo = siatkaNadruku(k); if (!geo) return false; const { gora, dol, pol, herb, litery } = POLE_PLECOW, W = 1024, H = Math.round((W * (gora - dol)) / (2 * pol)), m1 = W / (2 * pol);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const L = wierszeNazwy(o.nazwa), wys = litery * m1 * (L.length > 1 ? 0.86 : 1), y0 = o.herb ? herb * m1 + wys * 0.95 : H * 0.45;
  g.fillStyle = o.kolor; g.textAlign = "center"; g.textBaseline = "middle"; L.forEach((w, i) => { let f = wys * 1.38; g.font = `800 ${f}px 'Barlow Condensed', 'Arial Narrow', Arial, sans-serif`; const s = g.measureText(w).width; if (s > W * 0.96) { f *= (W * 0.96) / s; g.font = `800 ${f}px 'Barlow Condensed', 'Arial Narrow', Arial, sans-serif`; } g.fillText(w, W / 2, y0 + i * wys * 1.12); });
  if (o.herb && typeof Image !== "undefined") { const im = new Image(), b = herb * m1; im.onload = () => { const s = Math.min(b / (im.width || b), b / (im.height || b)), w = (im.width || b) * s, h = (im.height || b) * s; g.drawImage(im, (W - w) / 2, (b - h) / 2 + 4, w, h); t.needsUpdate = true; }; im.src = o.herb; }
  przyszyj(k, geo, t, PLECY); void rig; return true;
}
function przyszyj(k: THREE.SkinnedMesh, geo: THREE.BufferGeometry, t: THREE.Texture, pole: PoleNadruku): void {
  const lekka = (k.material as THREE.Material).type === "MeshLambertMaterial", mat = lekka ? new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.7 }); mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4; mat.name = "nadrukKurtki";
  const s = new THREE.SkinnedMesh(geo, mat); s.name = "nadrukKurtki"; s.userData.znakWierzchu = true; s.userData.czesc = "NadrukKurtki"; s.userData.pole = pole; s.position.copy(k.position); s.quaternion.copy(k.quaternion); s.scale.copy(k.scale); s.bind(k.skeleton, k.bindMatrix); s.bindMode = k.bindMode; s.frustumCulled = false; s.renderOrder = 1; k.parent!.add(s);
}
/** Znak producenta albo herb na piersi, na powierzchni tkaniny (dawna płaska naszywka przy kręgosłupie wisiała przed siedzącym). */
export function znakNaPiersi(k: THREE.SkinnedMesh, t: THREE.Texture, m: { x: number; y: number; rozmiar: number }): boolean {
  const pole: PoleNadruku = { x: m.x, dol: m.y - m.rozmiar / 2, gora: m.y + m.rozmiar / 2, pol: m.rozmiar / 2, przod: true, nx: 6, ny: 6 }, geo = siatkaNadruku(k, pole); if (!geo) return false; przyszyj(k, geo, t, pole); return true;
}
/** Po ułożeniu kurtki w pozie siedzącej (odziezSiedzaca) nadruki dostają jej nową powierzchnię. */
export function odswiezNadruk(rig: Rig): void {
  const L: THREE.SkinnedMesh[] = []; let k: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { if (o.name === "nadrukKurtki") L.push(o as THREE.SkinnedMesh); else if (o.userData.czesc === "Odziez" && /^odziez-(kurtka|kurtkaLawka|plaszcz|bezrekawnik|bluza)$/.test(o.name)) k = o as THREE.SkinnedMesh; });
  if (k) for (const n of L) { const g = siatkaNadruku(k, n.userData.pole as PoleNadruku); if (g) { n.geometry.dispose(); n.geometry = g; } }
}
