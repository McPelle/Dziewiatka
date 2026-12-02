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
export function zbudujGory(c: CechyRegionu, poludnie: [number, number], r: () => number, o: { snieg: boolean; noc: boolean }): THREE.Group | null {
  if (c.gory < 0.25) return null;
  const pos: number[] = [], kol: number[] = [];
  const dol = new THREE.Color(o.noc ? 0x121826 : 0x4a5a52), gora = new THREE.Color(o.noc ? 0x1c2436 : 0x7d8d9e), mgla = new THREE.Color(o.noc ? 0x1b2a4d : 0xb8cfe2), sn = new THREE.Color(o.noc ? 0x56607a : 0xf0f3f6);
  const a0 = Math.atan2(poludnie[1], poludnie[0]), hMax = 120 * c.gory;
  for (let warstwa = 1; warstwa >= 0; warstwa--) { // dalsza warstwa (wyższa, bardziej zamglona) najpierw
    const R = 640 + warstwa * 150, n = 48, zam = warstwa ? 0.55 : 0.25;
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (t - 0.5) * Math.PI * 1.15, okno = Math.max(0, Math.cos((t - 0.5) * Math.PI)) ** 0.6;
      pts.push([a, (i % 2 ? 0.55 + r() * 0.45 : 0.2 + r() * 0.3) * hMax * (warstwa ? 1.35 : 1) * okno]); }
    const kk = (y: number) => { if (y < 0) return mgla; const k = dol.clone().lerp(gora, Math.min(1, y / (hMax * 1.2))).lerp(mgla, zam); return (o.snieg || c.gory >= 0.95) && y > hMax * 0.78 ? sn.clone().lerp(mgla, zam * 0.6) : k; };
    for (let i = 1; i < pts.length; i++) {
      const [ap, hp] = pts[i - 1], [a, h] = pts[i];
      const P = (aa: number, y: number) => [Math.cos(aa) * R, y, Math.sin(aa) * R];
      for (const [aa, y] of [[ap, -2], [a, -2], [a, h], [ap, -2], [a, h], [ap, hp]] as [number, number][]) { pos.push(...P(aa, y)); const k = kk(y); kol.push(k.r, k.g, k.b); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = -10;
  const grupa = new THREE.Group(); grupa.name = "gory"; grupa.add(m); return grupa;
}

/** Daleki teren (do horyzontu) — bez niego za granicą 300 m prześwituje niebo pod górami. */
export function dalekiTeren(snieg: boolean, wies: boolean): THREE.Mesh {
  const g = new THREE.CircleGeometry(950, 32); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: snieg ? 0xe4eaee : wies ? 0x5d7f3a : 0x587a3c })); m.position.y = -0.6; m.renderOrder = -8; m.name = "daleki-teren"; return m;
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
