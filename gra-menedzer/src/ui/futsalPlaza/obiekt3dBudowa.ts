// 2.1.19 (H48) — budowa sceny hali futsalu i boiska plażowego (bez React Native — do widoku i do zrzutów kontrolnych). Wymiary — PRZEPIS_1 (obiekty.ts),
// siatki — wspólny moduł siatkaBramki (W × H jako parametry), bez kształtów zastępczych (WSPOLNE_ZASADY §4, D5).
import * as THREE from "three";
import { PRZEPIS_1 } from "../../engine/futsalPlaza/obiekty";
import { siatkaNaBramke, type SiatkaBramki } from "../three/siatkaBramki";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { materialNawierzchni } from "./nawierzchnia3d";
import { odbicieParkietu } from "./odbicieParkietu";
import type { PlotnoFP } from "./flagiKadryFP";
import type { BarwyKadryKibicow } from "../three/zasoby/ubiorKibicow";
import { zbudujHale } from "./hala3d";
import { zbudujArene } from "./arena3d"; import { naTelefonie } from "./tekstury4kFP";
import { terenPiasku, type Teren } from "./terenPiasku";
import { projektHali, projektAreny, strumien, type ProjektHali, type ProjektAreny } from "./generatorObiektow";
import { mapaZuzycia } from "./odbicieParkietu";
import { scalStatyczne } from "./scalanieFP";

export type Obiekt = { /** mecz kadr: płótna kibiców na balustradach (flagiKadryFP) */ plotna?: PlotnoFP[]; /** mecz kadr: ubiór kibiców obu reprezentacji (kibice/ubiorKadry) */ kadry?: [BarwyKadryKibicow | undefined, BarwyKadryKibicow | undefined]; nazwa: string; dysc: "futsal" | "plaza"; dl: number; szer: number; pojemnosc: number; /** ziarno wyglądu (drużyna|miasto|dyscyplina) i poziom rozgrywek — generatorObiektow */ ziarno?: string; poziom?: number; piasekCm?: number; /** zapełnienie trybun 0..1 (frekwencja H35) */ zapelnienie?: number; /** hala wielofunkcyjna — linie innych sportów (domyślnie wg projektu) */ wielofunkcyjna?: boolean;
  /** 2.1.27: herb gospodarzy w kole środkowym parkietu (URI obrazu herbu z HERBY_FUTSAL / herbu sekcji — dokłada widok w przeglądarce); brak → bez herbu */ herbSrodka?: string };

/** Wysokość piasku (m) w punkcie świata — teren zryty grą (terenPiasku.ts — MODEL wizualny); wariant areny z ziarna nazwy. */
let _teren: { k: string; f: Teren } | null = null; let _ziarnoTerenu = 1; let _optTerenu: { odciski?: number; kopki?: number } = {};
export function wysPiasku(x: number, z: number, L: number, S: number): number {
  const q = _teren as { L?: number; S?: number; z?: number; a?: number; b?: number; f: Teren } | null; if (q && q.L === L && q.S === S && q.z === _ziarnoTerenu && q.a === _optTerenu.odciski && q.b === _optTerenu.kopki) return q.f(x, z);
  const k = `${L}|${S}|${_ziarnoTerenu}|${_optTerenu.odciski}|${_optTerenu.kopki}`; if (!_teren || _teren.k !== k) _teren = { k, f: terenPiasku(L, S, _ziarnoTerenu, _optTerenu), L, S, z: _ziarnoTerenu, a: _optTerenu.odciski, b: _optTerenu.kopki } as never; return _teren.f(x, z);
}
const hashNazwy = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Taśma linii na piasku — pas trójkątów dopasowany do nierówności (co 25 cm). */
function tasma(x1: number, z1: number, x2: number, z2: number, gr: number, m: THREE.Material, L: number, S: number): THREE.Mesh {
  const dl = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(dl / 0.4)); /* taśma napięta między kotwami: prosta w planie, łagodnie po piasku (co 40 cm) */ const ux = (x2 - x1) / dl, uz = (z2 - z1) / dl, px = -uz * gr / 2, pz = ux * gr / 2;
  const pos: number[] = []; for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
    const hs = (() => { let m = -1; for (const [a, b] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) m = Math.max(m, wysPiasku(x + a, z + b, L, S)); return m; })(); // napięta taśma leży na grzbietach, nie wpada w dołki
    for (const s of [-1, 1]) { const xx = x + s * px, zz = z + s * pz; pos.push(xx, hs + 0.008, zz); } }
  const idx: number[] = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // normalne w górę
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}
function linia(x1: number, z1: number, x2: number, z2: number, gr: number, m: THREE.Material): THREE.Mesh {
  const dl = Math.hypot(x2 - x1, z2 - z1); const g = new THREE.Mesh(new THREE.PlaneGeometry(dl, gr), m);
  g.rotation.x = -Math.PI / 2; g.rotation.z = -Math.atan2(z2 - z1, x2 - x1); g.position.set((x1 + x2) / 2, 0.0032, (z1 + z2) / 2); return g;
}
function luk(cx: number, cz: number, r: number, a0: number, a1: number, gr: number, m: THREE.Material): THREE.Mesh {
  const g = new THREE.Mesh(new THREE.RingGeometry(r - gr / 2, r + gr / 2, 48, 1, a0, a1 - a0), m); g.rotation.x = -Math.PI / 2; g.position.set(cx, 0.0036, cz); return g;
}
/** Bramka wg producentów (README: źródła). Futsal: profil kwadratowy 80 × 80 mm z zaokrąglonymi krawędziami, pasy 200 mm w dwóch kolorach,
 *  łuki boczne z rury Ø32 i rura podłogowa z tyłu, przeciwwagi na tylnej rurze (bramka nie może być przymocowana do podłogi — Przepis 1).
 *  Plaża: profil owalny 120 × 100 mm, żółty, słupki w tulejach pod piaskiem (~30 cm), boczne pałąki „P” z rury Ø30 (głębokość u góry 0,8 m),
 *  bez ramy podłogowej — dół siatki obciążony łańcuchem w rurce. */
function bramka(o: { zuzycie?: number; szer: number; wys: number; x: number; kier: number; siatka: SiatkaBramki; lekka: boolean; plaza: boolean; kolor: number; kolor2?: number; profil?: "kwadrat" | "zaokraglony" | "okragly" | "owal"; podstawa?: "rama-plyty" | "luki-torby" | "rama-piasek" }): THREE.Group {
  const { szer, wys, x, kier, plaza } = o; const s = kier > 0 ? 1 : -1;
  const g = new THREE.Group(); g.position.x = x;
  const zu = o.zuzycie ?? 0; const zm = (c: number) => new THREE.Color(c).multiplyScalar(1 - 0.18 * zu); // starcie farby — ciemniej i matowo
  const mA = new THREE.MeshStandardMaterial({ color: zm(o.kolor), roughness: 0.35 + 0.3 * zu, metalness: 0.15 }); const mB = o.kolor2 !== undefined ? new THREE.MeshStandardMaterial({ color: zm(o.kolor2), roughness: 0.35 + 0.3 * zu, metalness: 0.15 }) : mA;
  const pa = plaza ? 0.1 : 0.08, pb = plaza ? 0.1 : 0.08; // przekrój: wzdłuż boiska × w poprzek
  const pr = o.profil ?? (plaza ? "owal" : "kwadrat"); // przekrój dopuszczalny: kwadratowy, prostokątny, okrągły, eliptyczny (Przepis 1)
  const profil = (dl: number): THREE.BufferGeometry => (pr === "owal" || pr === "okragly") ? (() => { const c = new THREE.CylinderGeometry(0.5, 0.5, dl, 24); c.scale(pr === "owal" ? pa : pb, 1, pb); return c; })() : new RoundedBoxGeometry(pa, dl, pb, 3, pr === "zaokraglony" ? 0.016 : 0.004);
  const odcinek = (dl: number, ustaw: (m: THREE.Mesh, srodek: number) => void) => { // pasy co ~200 mm (futsal) albo jednolity profil (plaża)
    const n = o.kolor2 !== undefined ? Math.max(1, Math.round(dl / 0.2)) : 1; const k = dl / n;
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(profil(k), i % 2 ? mB : mA); ustaw(m, -dl / 2 + k * (i + 0.5)); g.add(m); } };
  const zs = szer / 2 + pb / 2; const dol = plaza ? 0.3 : 0; // plaża: słupek schodzi w tuleję ~30 cm pod piasek
  for (const z of [-zs, zs]) odcinek(wys + dol, (m, c) => { m.position.set(0, (wys - dol) / 2 + c, z); /* słupek na linii bramkowej (szerokość linii = grubość słupka) */ });
  odcinek(szer + 2 * pb, (m, c) => { m.rotation.x = Math.PI / 2; m.position.set(0, wys + pb / 2, c); });
  const Dg = o.siatka.glebGora ?? 0.8, Dd = o.siatka.glebDol ?? 1;
  const mR = new THREE.MeshStandardMaterial({ color: plaza ? o.kolor : 0xd9dde1, roughness: 0.45, metalness: 0.55 });
  const rura = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat = mR) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
  const mRama = new THREE.MeshStandardMaterial({ color: 0x8e949a, roughness: 0.45, metalness: 0.6 });
  const belka = (a: THREE.Vector3, b: THREE.Vector3) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new RoundedBoxGeometry(0.075, L, 0.05, 2, 0.006), mRama); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  for (const z of [-zs, zs]) { // łuk boczny: od góry słupka do tyłu i w dół
    const p0 = V(s * pa / 2, wys - 0.05, z), p1 = V(s * Dg, wys - 0.08, z), p2 = V(s * (Dg + (Dd - Dg) * 0.75), wys * 0.45, z), p3 = V(s * Dd, plaza ? 0.12 : 0.02, z);
    rura(p0, p1, 0.016); rura(p1, p2, 0.016); rura(p2, p3, 0.016);
    if (!plaza) belka(V(s * pa / 2, 0.025, z), V(s * Dd, 0.025, z)); } // boczna rama podłogowa (profil stalowy 75 × 50, Kübler Robust)
  const podst = o.podstawa ?? "rama-plyty";
  if (!plaza && podst === "luki-torby") { // Stadia FOT-670P: zakrzywiona rura podłogowa i 4 ciężarki „torebki” po 17 kg na łańcuchu z karabińczykiem
    const nl = 10; for (let i = 0; i < nl; i++) { const a0 = (i / nl) * Math.PI, a1 = ((i + 1) / nl) * Math.PI; const P = (a: number) => V(s * (Dd - 0.25 * Math.sin(a)), 0.021, -zs * Math.cos(a)); rura(P(a0), P(a1), 0.021); }
    const mT = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.85 }); const mL = new THREE.MeshStandardMaterial({ color: 0xb0b5ba, roughness: 0.3, metalness: 0.9 });
    for (const z of [-zs * 0.75, -zs * 0.3, zs * 0.3, zs * 0.75]) { const tb = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.24, 0.32, 3, 0.05), mT); tb.position.set(s * (Dd - 0.02), 0.13, z); g.add(tb);
      rura(V(s * (Dd - 0.02), 0.25, z), V(s * Dg, wys - 0.1, z * 0.98), 0.004, mL); } // łańcuch do górnej rury łuku
  } else if (!plaza && podst === "rama-piasek") { // FORZA: rama dolna 100 × 110 z wsuwanymi obciążnikami wypełnionymi piaskiem
    const mF = new THREE.MeshStandardMaterial({ color: o.kolor, roughness: 0.4, metalness: 0.4 });
    const prof = (a: THREE.Vector3, b: THREE.Vector3) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new RoundedBoxGeometry(0.11, L, 0.1, 2, 0.01), mF); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
    prof(V(s * Dd, 0.05, -zs), V(s * Dd, 0.05, zs));
  } else if (!plaza) { // tylna rama podłogowa z wbudowanymi ciężarami (płyty stalowe przykręcone w narożnikach ramy — Kübler Robust: ciężary zintegrowane, rama 75 × 50)
    belka(V(s * Dd, 0.025, -zs), V(s * Dd, 0.025, zs));
    const mW = new THREE.MeshStandardMaterial({ color: 0x55595e, roughness: 0.5, metalness: 0.7 });
    for (const z of [-zs, zs]) { const pl = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.5, 2, 0.008), mW); pl.position.set(s * (Dd - 0.17), 0.07, z - Math.sign(z) * 0.22); g.add(pl);
      for (const dz of [-0.16, 0.16]) { const sr = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 10), mR); sr.position.set(s * (Dd - 0.17), 0.095, pl.position.z + dz); g.add(sr); } } // śruby mocujące
  } else { // łańcuch obciążający dół siatki (w rurce)
    rura(V(s * Dd, 0.04, -zs), V(s * Dd, 0.04, zs), 0.018, new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6 }));
  }
  siatkaNaBramke(g, { ...o.siatka, wysiegniki: "brak" }, s as -1 | 1, szer, wys, { lekka: o.lekka }); return g;
}

function punkt(x: number, z: number, r: number, m: THREE.Material): THREE.Mesh { const g = new THREE.Mesh(new THREE.CircleGeometry(r, 24), m); g.rotation.x = -Math.PI / 2; g.position.set(x, 0.0036, z); return g; }
/** Chorągiewka (Przepis 1 plaży: drzewce ≥ 1,5 m, nieostro zakończone; wymiar płótna nie podany — model 0,45 × 0,32 m, lekko pofalowane). */
function choragiewka(x: number, z: number, wys: number, kolor: number, y0 = 0): THREE.Group {
  const g = new THREE.Group(); g.position.set(x, y0, z); // drzewce stoi na piasku (wysokość ≥ 1,5 m nad piaskiem)
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, wys, 12), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })); d.position.y = wys / 2; g.add(d);
  const kula = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), d.material); kula.position.y = wys; g.add(kula); // zaokrąglony wierzchołek
  const pg = new THREE.PlaneGeometry(0.45, 0.32, 12, 4); const pos = pg.attributes.position;
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) + 0.225; pos.setZ(i, Math.sin(u * 9) * 0.03 * u); } pg.computeVertexNormals();
  const pl = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.8, side: THREE.DoubleSide })); pl.position.set(0.24, wys - 0.2, 0); g.add(pl); return g;
}

/** Linie innych sportów w hali wielofunkcyjnej (Przepis 1 futsalu: dozwolone w innym kolorze, wyraźnie odróżnialne). Wymiary: IHF Rules of the Game
 *  (piłka ręczna, Przepis 1: linia rzutów wolnych 9 m przerywana 15 × 15 cm, linia 7 m — 1 m, linia bramkarza 4 m — 15 cm, linie 5 cm),
 *  FIBA Official Basketball Rules (Art. 2: boisko 28 × 15 m, linie 5 cm, koło środkowe r 1,8 m, rzut za 3 — r 6,75 m od rzutu kosza
 *  1,575 m od linii końcowej, proste 0,9 m od linii bocznych, obszar ograniczony 4,9 × 5,8 m, półkole rzutów wolnych r 1,8 m, półkole bez szarży
 *  r 1,25 m), FIVB Official Volleyball Rules (Przepis 1: 18 × 9 m, linia ataku 3 m od środkowej, linie 5 cm). Kolory — MODEL (przepisy wymagają
 *  tylko innego koloru niż linie futsalu). */
export const LINIE_INNE = { szer: 0.05, kolory: { reczna: 0x2f6fd0, kosz: 0x3b3430, siatkowka: 0xe8b00c } };
function liniePozostale(g: THREE.Group, L: number, S: number, kol: { reczna: number; kosz: number; siatkowka: number } = LINIE_INNE.kolory): number {
  let n = 0; const w = LINIE_INNE.szer; const mat = (c: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, transparent: true, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); // linie innych sportów — bledsze niż futsalu // pod liniami futsalu (niżej o 2 mm)
  const add = (m: THREE.Mesh) => { m.position.y -= 0.0006; g.add(m); n++; };
  // piłka ręczna — 9 m przerywana (od zewnętrznej krawędzi słupków, jak 6 m), 7 m, 4 m
  const mR = mat(kol.reczna); const zp = 1.5 + 0.08;
  for (const k of [-1, 1]) { const x = k * L / 2;
    const kroki = (r: number, cz: number, a0: number, a1: number) => { const dlL = r * Math.abs(a1 - a0), seg = Math.floor(dlL / 0.3); for (let i = 0; i < seg; i++) { const a = a0 + (a1 - a0) * (i + 0.25) / seg, b = a0 + (a1 - a0) * (i + 0.75) / seg;
      if (Math.abs(cz - r * Math.sin((a + b) / 2)) > S / 2 - w) continue; /* linia 9 m kończy się na liniach bocznych */ add(luk(x, cz, r, Math.min(a, b), Math.max(a, b), w, mR)); } };
    const [a1, b1] = k < 0 ? [0, Math.PI / 2] : [Math.PI / 2, Math.PI]; const [a2, b2] = k < 0 ? [-Math.PI / 2, 0] : [Math.PI, 1.5 * Math.PI];
    kroki(9, -zp, a1, b1); kroki(9, zp, a2, b2);
    for (let z = -zp; z < zp - 0.15; z += 0.3) add(linia(x - k * 9, z, x - k * 9, Math.min(zp, z + 0.15), w, mR));
    add(linia(x - k * 7, -0.5, x - k * 7, 0.5, w, mR)); add(linia(x - k * 4, -0.075, x - k * 4, 0.075, w, mR)); }
  // koszykówka — tylko gdy boisko się mieści (28 × 15)
  if (L >= 28 && S >= 15) { const mK = mat(kol.kosz); const X = 14, Z = 7.5;
    add(linia(-X, -Z, X, -Z, w, mK)); add(linia(-X, Z, X, Z, w, mK)); add(linia(-X, -Z, -X, Z, w, mK)); add(linia(X, -Z, X, Z, w, mK));
    add(linia(0, -Z, 0, Z, w, mK)); add(luk(0, 0, 1.8, 0, Math.PI * 2, w, mK));
    for (const k of [-1, 1]) { const xe = k * X, xk = xe - k * 1.575; const a = Math.asin((Z - 0.9) / 6.75); const xp = xk - k * 6.75 * Math.cos(a);
      add(linia(xe, -(Z - 0.9), xp, -(Z - 0.9), w, mK)); add(linia(xe, Z - 0.9, xp, Z - 0.9, w, mK));
      const [s0, s1] = k > 0 ? [Math.PI - a, Math.PI + a] : [-a, a]; add(luk(xk, 0, 6.75, s0, s1, w, mK)); // łuk za 3 (θ: x = cos, z = −sin)
      const xf = xe - k * 5.8; add(linia(xe, -2.45, xf, -2.45, w, mK)); add(linia(xe, 2.45, xf, 2.45, w, mK)); add(linia(xf, -2.45, xf, 2.45, w, mK));
      const [p0, p1] = k > 0 ? [Math.PI / 2, 1.5 * Math.PI] : [-Math.PI / 2, Math.PI / 2]; add(luk(xf, 0, 1.8, p0, p1, w, mK)); add(luk(xk, 0, 1.25, p0, p1, w, mK)); } }
  // siatkówka — 18 × 9, linie ataku 3 m
  { const mS = mat(kol.siatkowka); const X = 9, Z = 4.5;
    add(linia(-X, -Z, X, -Z, w, mS)); add(linia(-X, Z, X, Z, w, mS)); add(linia(-X, -Z, -X, Z, w, mS)); add(linia(X, -Z, X, Z, w, mS));
    add(linia(0, -Z, 0, Z, w, mS)); add(linia(-3, -Z, -3, Z, w, mS)); add(linia(3, -Z, 3, Z, w, mS)); }
  return n;
}

/** 2.1.27 (nagrania transmisji FE od gracza): herb gospodarzy malowany w kole środkowym parkietu, pod liniami i pod lakierem (połysk jak
 *  parkiet, lekkie prześwitywanie drewna). Średnica 0,7 × średnicy koła (r 3 m — Przepis 1) — MODEL proporcji z nagrań. Herb górą ku dalszej (−z)
 *  linii bocznej (kamera TV hali na galerii po stronie ławek, +z — profilDyscypliny3d), czytelny z kamery TV. Bez obrazu (Node, błąd ładowania) — przezroczysty krążek bez śladu. */
export function herbKolaSrodkowego(uri: string, r: number): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 0.35, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const d = 2 * r * 0.7, m = new THREE.Mesh(new THREE.PlaneGeometry(d, d), mat);
  m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(0, 0.0024, 0); m.name = "herbKolaSrodkowego"; m.renderOrder = 2;
  if (typeof document !== "undefined" && typeof Image !== "undefined") { const im = new Image(); im.crossOrigin = "anonymous";
    im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!; const k = Math.min(512 / im.width, 512 / im.height) * 0.96;
      x.drawImage(im, (512 - im.width * k) / 2, (512 - im.height * k) / 2, im.width * k, im.height * k);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat.map = t; mat.opacity = 0.9; mat.needsUpdate = true; } catch { /* bez herbu */ } };
    im.src = uri; }
  return m;
}

/** Budowa sceny obiektu (eksport do testów: liczba linii i wymiary zgodne z Przepisem 1). */
export function zbudujObiektFP(o: Obiekt, lekka = false): { scena: THREE.Group; elementy: Record<string, number> } {
  const g = new THREE.Group(); const L = o.dl, S = o.szer; const fut = o.dysc === "futsal"; _ziarnoTerenu = hashNazwy(o.ziarno ?? o.nazwa);
  const proj: ProjektHali | ProjektAreny = fut ? projektHali(o) : projektAreny(o); const ph = proj.rodzaj === "hala" ? proj : null, pa = proj.rodzaj === "arena" ? proj : null;
  _optTerenu = pa ? { odciski: pa.piasek.odciski, kopki: pa.piasek.kopki } : {};
  const lin = (x1: number, z1: number, x2: number, z2: number, grb: number, m: THREE.Material) => fut ? linia(x1, z1, x2, z2, grb, m) : tasma(x1, z1, x2, z2, grb, m, L, S);
  const gr = fut ? PRZEPIS_1.futsal.linie : PRZEPIS_1.plaza.linie; const bialy = fut ? new THREE.MeshPhysicalMaterial({ color: 0xf7f7f3, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }) /* farba pod lakierem parkietu */ : new THREE.MeshStandardMaterial({ color: PRZEPIS_1.plaza.kolory.tasma, roughness: 0.85 }); // plaża — taśma (najlepiej niebieska)
  let arenaRzedy = 0; const hala = ph ? zbudujHale(o, lekka, ph) : null; if (hala) g.add(hala.grupa); // budynek hali: trybuny, ściany, dach, oprawy (hala3d.ts)
  const zOff = hala ? (hala.wymiary.Zs - hala.wymiary.Zn) / 2 : 0;
  const morskie = !pa || pa.otoczenie.tlo === "morze" || pa.otoczenie.tlo === "promenada"; const mL = hala ? 2 * hala.wymiary.X : L + (morskie ? 40 : 24), mS = hala ? hala.wymiary.Zn + hala.wymiary.Zs : S + (morskie ? 40 : 24); // hala — parkiet na całej arenie; plaża — pas plaży aż do brzegu morza
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(mL, mS), materialNawierzchni(o.dysc, mL, mS, lekka || (!fut && naTelefonie(false, true)), { podloga: ph?.podloga, piasek: pa?.piasek, ziarno: strumien(proj.ziarno, "tekstura").z(), boisko: { L, S, cx: 0, cz: -zOff } })); pod.position.z = zOff; pod.name = fut ? "podlogaHali" : "pasPlazy"; /* żywa nawierzchnia (three/zywaNawierzchnia/podlogi) */ // parkiet / piasek do 4096 px (D1)
  if (!fut) { // piasek nie jest płaski: dołki po stopach, kopki, koleiny (terenPiasku); boisko gęsta siatka, dalej rzadsza
    const plat = (w: number, h: number, seg: number, z0 = 0, dol = 0) => { const gp = new THREE.PlaneGeometry(w, h, Math.round(w / seg), Math.round(h / seg)); const ps = gp.attributes.position; const kol = new Float32Array(ps.count * 3);
      for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = -ps.getY(i) + z0; const hh = wysPiasku(x, z, L, S); ps.setZ(i, dol && Math.abs(x) < (L + 12) / 2 - 1 && Math.abs(z) < (S + 12) / 2 - 1 ? hh - dol : hh); // pas plaży pod boiskiem niżej — nie przebija w dołkach
        const sr = (wysPiasku(x + 0.22, z, L, S) + wysPiasku(x - 0.22, z, L, S) + wysPiasku(x, z + 0.22, L, S) + wysPiasku(x, z - 0.22, L, S)) / 4; // zagłębienie (dołek) ciemniej, grzbiet jaśniej — ślady widoczne z kamery TV
        const k = THREE.MathUtils.clamp(1 + (hh - sr) * 9, 0.62, 1.12); kol[i * 3] = kol[i * 3 + 1] = kol[i * 3 + 2] = k; }
      gp.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); gp.computeVertexNormals(); return gp; };
    pod.geometry.dispose(); pod.geometry = plat(mL, mS, lekka ? 0.8 : 0.3, 0, 0.4); pod.position.y = -0.012; { const I = pod.geometry.index!, Q = pod.geometry.attributes.position, w: number[] = []; for (let t = 0; t < I.count; t += 3) { let pod0 = true; for (let c = 0; c < 3; c++) { const i = I.getX(t + c); if (Math.abs(Q.getX(i)) > L / 2 + 5.4 || Math.abs(Q.getY(i) - zOff) > S / 2 + 5.4) pod0 = false; } if (!pod0) w.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); } pod.geometry.setIndex(w); } /* pod gęstym piaskiem boiska rzadszy się nie rysuje */ (pod.material as THREE.MeshPhysicalMaterial).vertexColors = true; pod.receiveShadow = true; // pas plaży (rzadziej), minimalnie niżej
    const bw = L + 12, bh = S + 12; const mBo = materialNawierzchni("plaza", bw, bh, lekka, { piasek: pa?.piasek, ziarno: strumien(proj.ziarno, "tekstura").z(), boisko: { L, S, cx: 0, cz: 0 } }); mBo.vertexColors = true;
    const boisko = new THREE.Mesh(plat(bw, bh, lekka ? 0.35 : 0.15), mBo); boisko.receiveShadow = true; boisko.rotation.x = -Math.PI / 2; boisko.name = "piasekBoiska"; g.add(boisko); }
  pod.rotation.x = -Math.PI / 2; g.add(pod); let linie = 0; const dodaj = (m: THREE.Mesh) => { g.add(m); linie++; };
  if (hala && typeof document !== "undefined") { // mapa światła podłogi: plamy pod oprawami, spadek ku ścianom, zacienienie pod trybunami (pseudo-AO) — MODEL
    const c = document.createElement("canvas"); c.width = 1024; c.height = Math.max(64, Math.round(1024 * mS / mL)); const x = c.getContext("2d")!; const px = c.width / mL; const X0 = (wx: number) => (wx + mL / 2) * px, Z0 = (wz: number) => (wz - zOff + mS / 2) * px;
    x.fillStyle = "rgb(150,150,150)"; x.fillRect(0, 0, c.width, c.height);
    for (const [lx, lz] of hala.lampy) { const rr = 5.5 * px; const gr = x.createRadialGradient(X0(lx), Z0(lz), 0, X0(lx), Z0(lz), rr); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(X0(lx) - rr, Z0(lz) - rr, 2 * rr, 2 * rr); }
    const cien = (x0: number, z0: number, x1: number, z1: number, a: number) => { x.fillStyle = `rgba(20,20,20,${a})`; x.fillRect(X0(Math.min(x0, x1)), Z0(Math.min(z0, z1)), Math.abs(x1 - x0) * px, Math.abs(z1 - z0) * px); };
    const W2 = hala.wymiary; cien(-W2.X, -W2.Zn, W2.X, -(S / 2 + 3), 0.35); cien(-W2.X, W2.Zs, W2.X, S / 2 + 4.5, 0.3); // pod / przy trybunach
    const ob = x.createLinearGradient(0, 0, c.width, 0); ob.addColorStop(0, "rgba(0,0,0,0.25)"); ob.addColorStop(0.12, "rgba(0,0,0,0)"); ob.addColorStop(0.88, "rgba(0,0,0,0)"); ob.addColorStop(1, "rgba(0,0,0,0.25)"); x.fillStyle = ob; x.fillRect(0, 0, c.width, c.height);
    const lm = new THREE.CanvasTexture(c); (pod.material as THREE.MeshPhysicalMaterial).lightMap = lm; (pod.material as THREE.MeshPhysicalMaterial).lightMapIntensity = 1.4; (pod.material as THREE.MeshPhysicalMaterial).needsUpdate = true; }
  if (fut && !lekka) { const od = odbicieParkietu(mL, mS, 2048, ph!.podloga.typ === "pu" ? 0.1 : 0.3 + 0.35 * ph!.podloga.polysk, mapaZuzycia(mL, mS, L, S, 0, -zOff, ph!.podloga.zuzycie, strumien(proj.ziarno, "zuzycie").z())); od.position.z = zOff; g.add(od); } // połysk lakieru: odbicie świateł i trybun (tylko WebGL)
  dodaj(lin(-L / 2, -S / 2, L / 2, -S / 2, gr, bialy)); dodaj(lin(-L / 2, S / 2, L / 2, S / 2, gr, bialy));
  if (fut) { dodaj(lin(-L / 2, -S / 2, -L / 2, S / 2, gr, bialy)); dodaj(lin(L / 2, -S / 2, L / 2, S / 2, gr, bialy)); }
  else { const sB = PRZEPIS_1.plaza.bramka[0] / 2 + PRZEPIS_1.plaza.slupek; for (const k of [-1, 1]) for (const q of [-1, 1]) { const m = lin(k * L / 2, q * S / 2, k * L / 2, q * sB, gr, bialy); g.add(m); if (q > 0) linie++; }
    const mKot = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.6 }); for (const kx of [-1, 0, 1]) for (const kz of [-1, 1]) { const x = kx * L / 2, z = kz * S / 2, k = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.03, 0.15, 2, 0.01), mKot); k.position.set(x, wysPiasku(x, z, L, S) + 0.02, z); g.add(k); }
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) { const x = kx * L / 2, z = kz * (PRZEPIS_1.plaza.bramka[0] / 2 + PRZEPIS_1.plaza.slupek / 2), o2 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 20), mKot); o2.rotation.x = Math.PI / 2; o2.position.set(x, wysPiasku(x, z, L, S) + 0.03, z); g.add(o2); } }
  if (fut) {
    const F = PRZEPIS_1.futsal, Z = F.znaki, sl = F.slupek; if (o.wielofunkcyjna ?? !!ph!.podloga.linieInne) liniePozostale(g, L, S, ph!.podloga.linieInne ?? LINIE_INNE.kolory);
    dodaj(linia(0, -S / 2, 0, S / 2, gr, bialy)); dodaj(luk(0, 0, F.koloSrodkowe, 0, Math.PI * 2, gr, bialy)); dodaj(punkt(0, 0, Z.punktR, bialy)); const R6 = F.poleKarneR;
    const zp = F.bramka[0] / 2 + sl; // zewnętrzna krawędź słupka
    for (const k of [-1, 1]) { const x = k * L / 2; // pole karne: ćwierćokręgi r = 6 m od zewnętrznej krawędzi słupków + odcinek 3,16 m (Przepis 1)
      // kąt θ w płaszczyźnie pierścienia → świat (x = cos θ, z = −sin θ) po obrocie −90° wokół X
      const [a1, b1] = k < 0 ? [0, Math.PI / 2] : [Math.PI / 2, Math.PI]; const [a2, b2] = k < 0 ? [-Math.PI / 2, 0] : [Math.PI, 1.5 * Math.PI];
      dodaj(luk(x, -zp, R6, a1, b1, gr, bialy)); dodaj(luk(x, zp, R6, a2, b2, gr, bialy));
      dodaj(linia(x - k * R6, -zp, x - k * R6, zp, gr, bialy));
      dodaj(punkt(x - k * F.punktyKarne[0], 0, Z.punktR, bialy)); dodaj(punkt(x - k * F.punktyKarne[1], 0, Z.punktR, bialy)); // punkt karny 6 m, punkt 10 m
      for (const zz of [-5, 5]) dodaj(punkt(x - k * F.punktyKarne[1], zz, Z.boczneR, bialy)); // znaczniki 5 m obok punktu 10 m
      const xb = x - k * (F.punktyKarne[1] - 5 - gr / 2); dodaj(linia(xb, -Z.kreska / 2, xb, Z.kreska / 2, gr, bialy)); // kreska bramkarza 5 m przed punktem 10 m
      for (const zs of [-1, 1]) { // łuki rożne r 25 cm i kreski 5 m od łuku, poza boiskiem, 5 cm od linii końcowej
        const zr = zs * S / 2; const a0 = Math.atan2(zs > 0 ? 1 : -1, k > 0 ? -1 : 1);
        dodaj(luk(x, zr, Z.naroznikR, a0 - Math.PI / 4, a0 + Math.PI / 4, gr, bialy));
        const zk = zr - zs * (Z.naroznikR + Z.rozny); const xk = x + k * (Z.przerwa + Z.kreska / 2 + gr / 2); dodaj(linia(xk - Z.kreska / 2, zk, xk + Z.kreska / 2, zk, gr, bialy)); }
      const xz1 = -k * Z.zmianaOd, xz2 = -k * (Z.zmianaOd + Z.zmianaDl); // strefa zmian (strona ławek: z = +S/2): kreski 80 cm, 40 cm na boisku
      for (const xz of [xz1, xz2]) dodaj(linia(xz, S / 2 - Z.zmianaKreska / 2, xz, S / 2 + Z.zmianaKreska / 2, gr, bialy));
      const bb = ph!.bramka; g.add(bramka({ zuzycie: bb.zuzycie, szer: F.bramka[0], wys: F.bramka[1], x, kier: k, siatka: { ...F.siatka, wzor: bb.siatka.wzor, kolor: bb.siatka.kolor, kolor2: bb.siatka.kolor2, oczko: bb.siatka.oczko }, lekka, plaza: false, kolor: bb.pasy ? bb.pasy[0] : bb.kolor, kolor2: bb.pasy ? bb.pasy[1] : undefined, profil: bb.profil, podstawa: bb.podstawa })); }
  } else {
    const P = PRZEPIS_1.plaza, Z = P.znaki; const zn = (x: number, z: number, wzdluzX: boolean) => dodaj(wzdluzX ? lin(x - Z.dl / 2, z, x + Z.dl / 2, z, gr, bialy) : lin(x, z - Z.dl / 2, x, z + Z.dl / 2, gr, bialy));
    // znaczniki — prostopadłe do linii, do wnętrza boiska (model długości 0,5 m)
    for (const k of [-1, 1]) { const x = k * L / 2;
      for (const zs of [-1, 1]) { const z = zs * S / 2;
        for (const d of [Z.naroznik, Z.naroznik + Z.rozny]) { zn(x - k * d, z - zs * Z.dl / 2, false); zn(x - k * Z.dl / 2, z - zs * d, true); } // od narożnika wzdłuż boku i wzdłuż linii bramkowej
        zn(x - k * P.poleKarne, z - zs * Z.dl / 2, false); } // na wysokości wyobrażonej linii pola karnego
      zn(-k * Z.zmiana, S / 2 - Z.dl / 2, false); zn(-k * Z.rozpoczecie, -S / 2 + Z.dl / 2, false); // strefa zmian (strona ławek) / rozpoczęcie (druga strona)
      g.add(bramka({ zuzycie: pa!.bramka.zuzycie, szer: P.bramka[0], wys: P.bramka[1], x, kier: k, siatka: { ...P.siatka, kolor: pa!.bramka.siatka.kolor, oczko: pa!.bramka.siatka.oczko }, lekka, plaza: true, kolor: P.kolory.bramka, profil: pa!.bramka.profil === "okragly" ? "okragly" : "owal" })); }
    const fl = P.flagi; // 10 chorągiewek: czerwone — narożniki i przy wyobrażonej linii środkowej; żółte — przy wyobrażonych liniach pól karnych
    for (const [x, z] of [[-L / 2, -S / 2], [L / 2, -S / 2], [-L / 2, S / 2], [L / 2, S / 2]]) g.add(choragiewka(x, z, fl.wys, P.kolory.flagaCzerwona, wysPiasku(x, z, L, S)));
    for (const zs of [-1, 1]) { const z = zs * (S / 2 + fl.odLinii); g.add(choragiewka(0, z, fl.wys, P.kolory.flagaCzerwona, wysPiasku(0, z, L, S)));
      for (const k of [-1, 1]) g.add(choragiewka(k * (L / 2 - P.poleKarne), z, fl.wys, P.kolory.flagaZolta, wysPiasku(k * (L / 2 - P.poleKarne), z, L, S))); }
    const ar = zbudujArene(o, lekka, (x, z) => wysPiasku(x, z, L, S), pa!); g.add(ar.grupa); g.userData.mgla = ar.grupa.userData.mgla; arenaRzedy = ar.rzedy; // trybuny tymczasowe, bandy, siatki, niebo i morze (arena3d.ts)
  }
  const rzedy = hala ? hala.wariant.boki.reduce((a, b) => a + b.rzedy, 0) : arenaRzedy;
  if (!fut && !lekka) g.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh && !["kibiceFP", "piasekBoiska", "pasPlazy", "grunt", "morze", "jezioro", "niebo"].includes(m.name) && m.geometry && (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere))!.radius < 60) m.castShadow = true; }); // cienie słońca (trybuny, bramki, maszty); tłum bez cieni — rysowałby się dwa razy
  g.userData.cienie = !fut && !lekka;
  const sc = scalStatyczne(g); // statyczna geometria → jedna siatka na materiał (mniej wywołań rysowania)
  if (fut && o.herbSrodka) g.add(herbKolaSrodkowego(o.herbSrodka, PRZEPIS_1.futsal.koloSrodkowe)); // po scaleniu: nazwana, przezroczysta, tekstura ładowana później
  return { scena: g, elementy: { linie, rzedy, siatkiPrzed: sc.przed, siatkiPo: sc.po } };
}

