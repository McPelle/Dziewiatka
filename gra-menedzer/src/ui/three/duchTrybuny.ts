// „Duch” projektowanej trybuny w scenie 3D: półprzezroczysta, podświetlona bryła (schodkowy przekrój rzędów, opcjonalny daszek),
// zielona gdy położenie jest poprawne, czerwona przy kolizji; obrys krawędzi i pulsowanie. Bez przebudowy sceny — tylko transformacja
// i przeskalowanie geometrii jednostkowej przy zmianie projektu. Układ: x wzdłuż boiska, z w poprzek, front trybuny w stronę -z lokalnie.
// Czytelność zawsze, także gdy duch stoi za istniejącą trybuną albo pod jej dachem:
//  • bryła w dwóch przejściach — część widoczna mocniej (test głębi), część zasłonięta słabiej, ale rysowana na wierzchu („rentgen”);
//  • obrys sylwetki grubymi liniami (LineSegments2, szerokość w pikselach — zwykłe linie WebGL mają zawsze 1 px) na wierzchu sceny,
//    krawędzie rzędów tylko tam, gdzie bryła jest widoczna (bez paskowania przez istniejącą trybunę),
//    z ciemną obwódką pod spodem: kontrast i na jasnym betonie/niebie, i na ciemnej murawie czy nocą;
//  • obrys fundamentu i strzałka „front do boiska” na wierzchu; kolory bez mapowania tonów (nie gasną w filmowym tonowaniu).
import * as THREE from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";

export interface DuchTrybuny { cx: number; cz: number; rot: number; dl: number; gl: number; wys: number; rzedy: number; ok: boolean; dach?: boolean; kolor?: string }

/** Przekrój schodkowy (rzędy) w jednostkach: u ∈ [-0.5, 0.5] (długość), v ∈ [-0.5, 0.5] (głębokość, -0.5 = front), y ∈ [0, 1]. */
function geometriaJednostkowa(stopnie: number, dach: boolean): THREE.BufferGeometry {
  const ksztalt = new THREE.Shape();
  ksztalt.moveTo(-0.5, 0); // front przy ziemi (v = -0.5 → w kształcie x = v)
  for (let i = 0; i < stopnie; i++) { const v0 = -0.5 + i / stopnie, v1 = -0.5 + (i + 1) / stopnie, y = 0.08 + (0.84 * (i + 1)) / stopnie; ksztalt.lineTo(v0, y); ksztalt.lineTo(v1, y); }
  ksztalt.lineTo(0.5, 0); ksztalt.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(ksztalt, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); // wyciągnięcie wzdłuż z → długość
  g.rotateY(Math.PI / 2); // długość wzdłuż x, głębokość wzdłuż z (front: -z)
  g.scale(1, 1, -1); // v (kształt x) → -z… odwracamy, by front (v=-0.5) był po stronie -z
  if (dach) { const d = new THREE.BoxGeometry(1.02, 0.03, 1.05); d.translate(0, 1.12, -0.02); const m = mergeProste([g, d]); g.dispose(); d.dispose(); return m; }
  return g;
}
/** Proste łączenie geometrii niezindeksowanych (bez dodatkowych importów z examples). */
function mergeProste(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; const a = g.getAttribute("position"); for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i)); if (g !== g0) g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals(); return m;
}

// kolejność rysowania: po całej scenie stadionu (także po jej przezroczystych elementach), obwódka pod jasnym obrysem
const R_REN = 990, R_BRYLA = 991, R_PLAMA = 992, R_OBW = 993, R_OBRYS = 994, R_STRZ = 995;
const KOL = { ok: { bryla: 0x2fe07a, obrys: 0x7dffb4, schod: 0xc8ffe0, obw: 0x002a14 }, zle: { bryla: 0xe8323a, obrys: 0xff7a7a, schod: 0xffd0d0, obw: 0x330000 } };

export function stworzDucha(): { grupa: THREE.Group; ustaw: (d: DuchTrybuny | null) => void; aktualizuj: (t: number) => void; zwolnij: () => void; trafienie: (r: THREE.Raycaster) => boolean } {
  const grupa = new THREE.Group(); grupa.name = "duchTrybuny"; grupa.visible = false; grupa.renderOrder = R_REN;
  const baza = { transparent: true, depthWrite: false, toneMapped: false, fog: false } as const;
  const matB = new THREE.MeshBasicMaterial({ ...baza, color: KOL.ok.bryla, opacity: 0.42, side: THREE.DoubleSide }); // część widoczna (test głębi)
  const matX = new THREE.MeshBasicMaterial({ ...baza, color: KOL.ok.bryla, opacity: 0.2, depthTest: false }); // „rentgen”: część zasłonięta przez istniejące trybuny
  const matP = new THREE.MeshBasicMaterial({ ...baza, color: KOL.ok.bryla, opacity: 0.24, depthTest: false }); // plama na ziemi (fundament)
  const matS = new THREE.MeshBasicMaterial({ ...baza, color: KOL.ok.obrys, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }); // strzałka
  const linia = (kolor: number, px: number, op: number) => new LineMaterial({ color: kolor, linewidth: px, transparent: true, opacity: op, depthTest: false, depthWrite: false, toneMapped: false, fog: false } as ConstructorParameters<typeof LineMaterial>[0]);
  const matL = linia(KOL.ok.obrys, 3, 1), matO = linia(KOL.ok.obw, 7, 0.8); // obrys sylwetki na wierzchu + ciemna obwódka (kontrast na każdym tle)
  const matR = new LineMaterial({ color: KOL.ok.schod, linewidth: 1.4, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false } as ConstructorParameters<typeof LineMaterial>[0]); // krawędzie rzędów — tylko w części widocznej (z testem głębi), bez „paskowania” przez istniejącą trybunę
  let bryla: THREE.Mesh | null = null, rentgen: THREE.Mesh | null = null, linie: LineSegments2 | null = null, obwodka: LineSegments2 | null = null, rzedy: LineSegments2 | null = null, klucz = "";
  const plama = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matP); plama.rotation.x = -Math.PI / 2; plama.position.y = 0.06; plama.renderOrder = R_PLAMA; grupa.add(plama);
  // obrys fundamentu na ziemi (prostokąt 1×1, skalowany jak plama)
  const gObr = new LineSegmentsGeometry().setPositions([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 0, -0.5]);
  const fundO = new LineSegments2(gObr, matO), fund = new LineSegments2(gObr, matL); fundO.renderOrder = R_OBW; fund.renderOrder = R_OBRYS;
  for (const f of [fundO, fund]) { f.position.y = 0.08; f.raycast = () => {}; grupa.add(f); }
  // strzałka „front do boiska”
  const strz = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 3), matS); strz.rotation.x = -Math.PI / 2; strz.renderOrder = R_STRZ; grupa.add(strz);
  const ustaw = (d: DuchTrybuny | null) => {
    if (!d) { grupa.visible = false; return; }
    grupa.visible = true;
    const st = Math.max(3, Math.min(12, Math.round(d.rzedy / 3))), k = `${st}|${d.dach ? 1 : 0}`;
    if (k !== klucz) {
      for (const o of [bryla, rentgen, linie, obwodka, rzedy]) if (o) { grupa.remove(o); if (o !== rentgen && o !== obwodka) o.geometry.dispose(); }
      const g = geometriaJednostkowa(st, !!d.dach);
      bryla = new THREE.Mesh(g, matB); rentgen = new THREE.Mesh(g, matX); // wspólna geometria
      const krawedzie = (x: THREE.BufferGeometry) => { const kr = new THREE.EdgesGeometry(x, 20), l = new LineSegmentsGeometry().fromEdgesGeometry(kr); kr.dispose(); return l; };
      const syl = geometriaJednostkowa(1, !!d.dach), gS = krawedzie(syl); syl.dispose(); // sylwetka (klin + daszek) — obrys na wierzchu
      obwodka = new LineSegments2(gS, matO); linie = new LineSegments2(gS, matL); rzedy = new LineSegments2(krawedzie(g), matR);
      rentgen.renderOrder = R_BRYLA - 1; bryla.renderOrder = R_BRYLA; rzedy.renderOrder = R_BRYLA + 1; obwodka.renderOrder = R_OBW; linie.renderOrder = R_OBRYS;
      for (const o of [rentgen, obwodka, linie, rzedy]) o.raycast = () => {}; // trafienie tylko w bryłę i plamę (LineSegments2 bez kamery w raycasterze rzuca wyjątek)
      grupa.add(rentgen, bryla, rzedy, obwodka, linie); klucz = k;
    }
    bryla!.scale.set(d.dl, d.wys, d.gl); for (const o of [rentgen!, linie!, obwodka!, rzedy!]) o.scale.copy(bryla!.scale);
    plama.scale.set(d.dl + 2, d.gl + 2, 1); fund.scale.set(d.dl + 2, 1, d.gl + 2); fundO.scale.copy(fund.scale);
    strz.scale.set(Math.min(6, d.dl * 0.08), Math.min(5, d.gl * 0.3), 1); strz.position.set(0, 0.3, -d.gl / 2 - 2.5); strz.rotation.set(-Math.PI / 2, 0, Math.PI);
    grupa.position.set(d.cx, 0, d.cz); grupa.rotation.y = (d.rot * Math.PI) / 180;
    const kol = d.ok ? KOL.ok : KOL.zle;
    matB.color.setHex(kol.bryla); matX.color.setHex(kol.bryla); matP.color.setHex(kol.bryla); matS.color.setHex(kol.obrys); matL.color.setHex(kol.obrys); matR.color.setHex(kol.schod); matO.color.setHex(kol.obw);
  };
  return {
    grupa, ustaw,
    // pulsowanie: bryła i rentgen nigdy nie znikają (min. 0,32 / 0,14), obrys stale wyraźny
    aktualizuj: (t) => { const p = Math.sin(t * 3.2); matB.opacity = 0.4 + 0.1 * p; matX.opacity = 0.18 + 0.05 * p; matP.opacity = 0.2 + 0.08 * Math.sin(t * 3.2 + 1); matL.opacity = 0.9 + 0.1 * p; },
    trafienie: (r) => grupa.visible && r.intersectObjects([plama, ...(bryla ? [bryla] : [])], false).length > 0,
    zwolnij: () => { const g = new Set<THREE.BufferGeometry>(); grupa.traverse((o) => { const x = (o as THREE.Mesh).geometry; if (x) g.add(x); }); g.forEach((x) => x.dispose()); for (const m of [matB, matX, matP, matS, matL, matO, matR]) m.dispose(); },
  };
}
