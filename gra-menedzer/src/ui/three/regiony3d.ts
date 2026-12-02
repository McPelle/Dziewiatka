// Cechy krajobrazu województw (tylko ogólne, realne): Śląsk — familoki z czerwonej cegły, hałdy i wieże szybowe kopalń;
// Podlasie i Warmia — drewniane domy, dużo lasu; Kaszuby, Mazury, Pomorze Zachodnie — jeziora i sosnowe lasy; Lubuskie — bory;
// południe Małopolski i Śląska (Beskidy, Podhale, Tatry) oraz Sudety — góry na horyzoncie od strony południa.
// Używane przez otoczenie proceduralne (kluby bez danych OSM) i jako tło (góry) także przy prawdziwym otoczeniu z OSM.
import * as THREE from "three";
import type { Klub } from "../../engine/types";
import { wspolrzedneMiasta } from "../../data/miasta";

export interface CechyRegionu { familoki: boolean; drewniane: boolean; jeziora: number; haldy: boolean; gory: number; sosny: number; lasy: number }

/** Cechy z województwa i położenia miejscowości (gdy znane). Wartości 0..1 = prawdopodobieństwo / natężenie. */
export function cechyRegionu(klub: Pick<Klub, "miasto"> & { woj?: string }): CechyRegionu {
  const woj = (klub.woj ?? "").toLowerCase(), wsp = wspolrzedneMiasta(klub.miasto ?? "", klub.woj), lat = wsp?.[0] ?? 52, lon = wsp?.[1] ?? 19;
  const c: CechyRegionu = { familoki: false, drewniane: false, jeziora: 0.08, haldy: false, gory: 0, sosny: 0.35, lasy: 0.3 };
  if (woj === "śląskie") { c.familoki = lat > 50.0 && lat < 50.55 && lon > 18.4 && lon < 19.4; c.haldy = c.familoki; if (lat < 49.9) c.gory = 0.9; else if (lat < 50.1) c.gory = 0.45; }
  if (woj === "małopolskie") { if (lat < 49.65) c.gory = 1; else if (lat < 49.95) c.gory = 0.7; else if (lat < 50.05) c.gory = 0.3; }
  if (woj === "podkarpackie" && lat < 49.8) c.gory = 0.8;
  if (woj === "dolnośląskie" && lat < 50.95 && lon < 17.2) c.gory = lat < 50.6 ? 0.9 : 0.5;
  if (woj === "opolskie" && lat < 50.35) c.gory = 0.35;
  if (woj === "podlaskie") { c.drewniane = true; c.lasy = 0.5; c.jeziora = lat > 53.6 ? 0.4 : 0.1; }
  if (woj === "warmińsko-mazurskie") { c.drewniane = lon > 21.5; c.jeziora = 0.6; c.lasy = 0.5; c.sosny = 0.6; }
  if (woj === "pomorskie") { c.jeziora = lon < 18.4 && lat > 53.9 ? 0.6 : 0.3; c.lasy = 0.45; c.sosny = 0.7; }
  if (woj === "zachodniopomorskie") { c.jeziora = 0.35; c.lasy = 0.45; c.sosny = 0.7; }
  if (woj === "kujawsko-pomorskie") { c.jeziora = 0.25; c.sosny = 0.55; }
  if (woj === "lubuskie") { c.lasy = 0.6; c.sosny = 0.85; c.jeziora = 0.3; }
  if (woj === "lubelskie" || woj === "świętokrzyskie") c.drewniane = lon > 22.8;
  return c;
}

/** Tło: pasmo gór na południowym horyzoncie (sylwetki bez mgły, przyciemnione „powietrzem”), ośnieżone szczyty zimą i przy wysokich górach. */
export function zbudujGory(c: CechyRegionu, poludnie: [number, number], r: () => number, o: { snieg: boolean; noc: boolean }): THREE.Mesh | null {
  if (c.gory < 0.25) return null;
  const pos: number[] = [], kol: number[] = [];
  const baza = new THREE.Color(o.noc ? 0x1a2233 : c.gory > 0.8 ? 0x6f7f95 : 0x7d8f86), daleko = new THREE.Color(o.noc ? 0x141a28 : 0x9fb0c2), sn = new THREE.Color(o.noc ? 0x6a7590 : 0xf2f5f8);
  const a0 = Math.atan2(poludnie[1], poludnie[0]);
  for (let warstwa = 0; warstwa < 2; warstwa++) {
    const R = 700 + warstwa * 120, n = 26, kol0 = warstwa ? daleko : baza.clone().lerp(daleko, 0.35);
    let hPrev = 0;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (-0.5 + i / n) * Math.PI * 1.1, h = (40 + r() * 90) * c.gory * (warstwa ? 1.4 : 1) * (0.6 + 0.4 * Math.cos((i / n - 0.5) * Math.PI));
      if (i > 0) {
        const ap = a0 + (-0.5 + (i - 1) / n) * Math.PI * 1.1;
        const p0 = [Math.cos(ap) * R, -5, Math.sin(ap) * R], p1 = [Math.cos(a) * R, -5, Math.sin(a) * R], t0 = [Math.cos(ap) * R, hPrev, Math.sin(ap) * R], t1 = [Math.cos(a) * R, h, Math.sin(a) * R];
        pos.push(...p0, ...p1, ...t1, ...p0, ...t1, ...t0);
        const szczyt = o.snieg || c.gory > 0.85;
        for (const y of [-5, -5, h, -5, h, hPrev]) { const k = szczyt && y > 70 * c.gory ? sn : kol0; kol.push(k.r, k.g, k.b); }
      }
      hPrev = h;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = -10; m.name = "gory"; return m;
}

/** Hałda (stożek z łupku) i wieża szybowa kopalni — znaki rozpoznawcze Górnego Śląska. */
export function zbudujHalde(x: number, z: number, r: () => number, snieg: boolean): THREE.Group {
  const g = new THREE.Group();
  const h = 25 + r() * 20, R = 60 + r() * 40;
  const s = new THREE.Mesh(new THREE.ConeGeometry(R, h, 10, 1, true), new THREE.MeshLambertMaterial({ color: snieg ? 0xdfe3e6 : 0x4f4a44, flatShading: true }));
  s.position.set(x, h / 2 - 2, z); s.scale.set(1, 1, 0.7 + r() * 0.5); g.add(s);
  // wieża szybowa: kratownica (4 nogi + zastrzały), dwa koła linowe na szczycie
  const stal = new THREE.MeshLambertMaterial({ color: r() < 0.5 ? 0x8a2a20 : 0x3a5a7a }), wx = x + (r() < 0.5 ? -1 : 1) * (R + 25), wz = z + (r() - 0.5) * 40, H = 42;
  for (const dx of [-3, 3]) for (const dz of [-3, 3]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.6, H, 0.6), stal); n.position.set(wx + dx * 0.6, H / 2, wz + dz * 0.6); n.rotation.z = -dx * 0.012; n.rotation.x = dz * 0.012; g.add(n); }
  const zastrz = new THREE.Mesh(new THREE.BoxGeometry(0.6, H * 1.05, 0.6), stal); zastrz.position.set(wx - 9, H / 2, wz); zastrz.rotation.z = -0.38; g.add(zastrz);
  for (const dz of [-1.2, 1.2]) { const k = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 6, 16), stal); k.position.set(wx, H + 2.5, wz + dz); g.add(k); }
  const budynek = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 16), new THREE.MeshLambertMaterial({ color: 0x9a4a36 })); budynek.position.set(wx + 16, 7, wz); g.add(budynek);
  return g;
}
