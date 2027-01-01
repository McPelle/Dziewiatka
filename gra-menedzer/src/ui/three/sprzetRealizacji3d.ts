// SPRZĘT REALIZACJI TV PRZY BOISKU (sesja 7, G7.19) — kamery na statywach, skrzynie transportowe i szpule kabli, rusztowanie
// kamery streamu. Ludzi (operatorzy, fotoreporterzy) dokłada API sesji 5 — tu tylko sprzęt.
// Rozmieszczenie wg przepisów (źródła tylko w komentarzu):
//  • UEFA Regulamin Ligi Mistrzów 2025/26, zał. E: E.2.4 — kamery niskie za bramką w dwóch strefach za KAŻDĄ bramką (po stronie
//    kamery głównej i po przeciwnej), strefa ≥ 10 × 2 m od linii pola bramkowego (5 m) ku chorągiewce (wymiary: ta sama rubryka
//    E.2.4 regulaminu Women's Europa Cup 2026/27); E.2.1 — kamera główna na linii środkowej; E.2.2 (WEC) — kamera przy linii
//    środkowej na poziomie boiska, po stronie kamery głównej, ≥ 3 m od pola gry;
//  • UEFA Stadium Infrastructure Regulations, art. 5 — stały sprzęt przy boisku ≥ 3 m od linii i ≥ 1 m za siatką bramki.
// Liczba kamer — z oprawy szczebla (realizmMeczu.kamery: TV 18, region 8, stream 3, kibic 1). Strona kamery głównej w scenie: +z.
// Wydajność: sprzęt stały w 2–3 scalonych siatkach (metal, obudowy, szkło), głowice kamer w 3 siatkach z instancjami (obracają się za piłką) — do 7 wywołań rysowania; tryb lekki — bez statywów streamu.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface PlanSprzetu { kamery: { x: number; z: number; y: number; rotY: number; rodzaj: "niska" | "srodkowa" | "rusztowanie" }[]; skrzynie: { x: number; z: number; rotY: number }[] }

/** Plan sprzętu dla liczby kamer realizacji (boisko DL × SZ, bandy za bramką `zaBramka` m za linią bramkową). */
/** 2.2.0: obiektyw patrzy lokalnie ku −z, więc rotY = kąt do środka boiska (dotąd odwrotnie: kamery filmowały trybuny, a operatorzy stali tyłem do gry). */
export function planSprzetuRealizacji(kamery: number, DL: number, SZ: number, zaBramka = 4.5): PlanSprzetu {
  const plan: PlanSprzetu = { kamery: [], skrzynie: [] };
  if (kamery <= 1) return plan; // telefon kibica / brak realizacji — nic na stałe przy boisku
  const xKam = DL / 2 + Math.min(3, Math.max(1.6, zaBramka - 1.4)); // ≥ 3 m od linii (SIR art. 5), przed bandą
  const z5 = 3.66 + 5.5; // linia pola bramkowego (pole 18,32 m szerokości)
  if (kamery >= 8) {
    // TV: obie strefy za każdą bramką (E.2.4); region: tylko strefa po stronie kamery głównej
    const strony = kamery >= 12 ? [1, -1] : [1];
    for (const sx of [-1, 1]) for (const sz of strony) {
      const z = sz * (z5 + 3.2);
      plan.kamery.push({ x: sx * xKam, z, y: 0, rotY: sx > 0 ? Math.PI / 2 - sz * 0.35 : -Math.PI / 2 + sz * 0.35, rodzaj: "niska" });
      plan.skrzynie.push({ x: sx * (xKam + 0.6), z: z + sz * 1.6, rotY: 0.2 * sz });
    }
    // kamera przy linii środkowej na poziomie boiska, strona kamery głównej, ≥ 3 m od pola (E.2.2) — obok stanowiska techn. sędziego
    if (kamery >= 12) { plan.kamery.push({ x: 2.6, z: SZ / 2 + 3.2, y: 0, rotY: 0, rodzaj: "srodkowa" }); plan.skrzynie.push({ x: 3.6, z: SZ / 2 + 3.9, rotY: 0 }); }
  } else {
    // stream klubu: kamery na rusztowaniu przy trybunie (realizmMeczu: „kamery na rusztowaniu przy trybunie”), na linii środkowej (E.2.1)
    plan.kamery.push({ x: 0, z: SZ / 2 + zaBramka + 2.4, y: 4, rotY: 0, rodzaj: "rusztowanie" });
  }
  return plan;
}

const cyl = (r0: number, r1: number, h: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
function ustaw(g: THREE.BufferGeometry, m: THREE.Matrix4) { g.applyMatrix4(m); return g; }
const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(1, 1, 1));

/** Wysokość miski statywu i miejsce operatora za kamerą (lokalne +z) — dłonie sięgają drążków, oko jest na wysokości wizjera. */
const H_GLOWICY = 1.18; export const ZA_KAMERA = 1.2, /** operator z dłonią przy pokrętle obiektywu stoi bliżej */ BLIZEJ_KAMERY = 0.86;
/** Statyw kamery studyjnej (stopy na y = 0). Głowica z kamerą osobno — obraca się za akcją (`glowica`). */
function statyw(metal: THREE.BufferGeometry[], baza: THREE.Matrix4, lekka: boolean) {
  const seg = lekka ? 6 : 12, hG = H_GLOWICY;
  for (let i = 0; i < 3; i++) { // nogi statywu rozstawione o 120°, rozpórka przy ziemi
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6, rx = Math.cos(a) * 0.48, rz = Math.sin(a) * 0.48;
    const dl = Math.hypot(rx, rz, hG), sr = new THREE.Vector3(rx / 2, hG / 2, rz / 2), kier = new THREE.Vector3(-rx, hG, -rz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), kier);
    metal.push(ustaw(cyl(0.017, 0.022, dl, seg), new THREE.Matrix4().compose(sr, q, new THREE.Vector3(1, 1, 1)).premultiply(baza)));
    const qs = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(rx, 0, rz).normalize());
    metal.push(ustaw(cyl(0.008, 0.008, 0.46, 6), new THREE.Matrix4().compose(new THREE.Vector3(rx * 0.5, 0.16, rz * 0.5), qs, new THREE.Vector3(1, 1, 1)).premultiply(baza)));
  }
  metal.push(ustaw(cyl(0.07, 0.09, 0.12, seg), M(0, hG + 0.02, 0).premultiply(baza))); // miska statywu
}
/** Głowica z kamerą (lokalnie: obiektyw ku −z, oś obrotu w środku): korpus, obiektyw skrzynkowy, wizjer z ekranem ku operatorowi, dwa drążki z uchwytami. */
function glowica(metal: THREE.BufferGeometry[], obud: THREE.BufferGeometry[], szklo: THREE.BufferGeometry[], lekka: boolean) {
  const seg = lekka ? 6 : 12, hG = H_GLOWICY;
  metal.push(ustaw(box(0.16, 0.1, 0.2), M(0, hG + 0.13, 0))); // głowica płynna
  obud.push(ustaw(box(0.24, 0.27, 0.46), M(0, hG + 0.32, 0.02))); // korpus
  obud.push(ustaw(box(0.24, 0.16, 0.12), M(0, hG + 0.53, 0.16))); szklo.push(ustaw(new THREE.PlaneGeometry(0.19, 0.115), M(0, hG + 0.53, 0.2215))); // wizjer z ekranem
  obud.push(ustaw(box(0.28, 0.24, 0.52), M(0, hG + 0.33, -0.46))); // obiektyw skrzynkowy (box lens)
  obud.push(ustaw(cyl(0.1, 0.11, 0.08, seg), M(0, hG + 0.33, -0.76, Math.PI / 2))); // osłona przednia
  szklo.push(ustaw(new THREE.CircleGeometry(0.085, seg), M(0, hG + 0.33, -0.805, 0, Math.PI))); // soczewka
  // 2.4.0: szczegóły — daszek obiektywu, pierścień i pokrętło ostrości, uchwyt na górze, panel boczny z przyciskami, wentylacja, bateria, kabel do skrzynki przyłączeniowej
  { const d = 0.17, w1 = 0.15, w2 = 0.19, h1 = 0.13, h2 = 0.165, z0 = -0.72, P: number[] = [], sc = (a: number[], b: number[], c: number[], e: number[]) => P.push(...a, ...b, ...c, ...a, ...c, ...e, ...a, ...c, ...b, ...a, ...e, ...c), y = hG + 0.33; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) sc([a[0] * w1, y + a[1] * h1, z0], [b[0] * w1, y + b[1] * h1, z0], [b[0] * w2, y + b[1] * h2, z0 - d], [a[0] * w2, y + a[1] * h2, z0 - d]); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); obud.push(g); }
  metal.push(ustaw(cyl(0.032, 0.032, 0.05, seg), M(0.165, hG + 0.3, -0.34, 0, 0, Math.PI / 2)), ustaw(cyl(0.022, 0.022, 0.04, seg), M(0.16, hG + 0.38, -0.5, 0, 0, Math.PI / 2))); // pokrętła ostrości i zbliżenia
  metal.push(ustaw(box(0.03, 0.03, 0.3), M(0, hG + 0.515, -0.12))); for (const zz of [-0.25, 0.01]) metal.push(ustaw(box(0.03, 0.06, 0.03), M(0, hG + 0.48, zz))); // uchwyt
  for (const s of [-1, 1]) { metal.push(ustaw(box(0.012, 0.17, 0.3), M(s * 0.124, hG + 0.31, 0.03))); for (let i = 0; i < 5; i++) obud.push(ustaw(box(0.012, 0.012, 0.2), M(s * 0.132, hG + 0.25 + i * 0.03, 0.03))); for (let i = 0; i < 4; i++) metal.push(ustaw(cyl(0.011, 0.011, 0.014, 8), M(s * 0.134, hG + 0.41, -0.06 + i * 0.05, 0, 0, Math.PI / 2))); }
  obud.push(ustaw(box(0.17, 0.19, 0.09), M(0, hG + 0.31, 0.29))); // bateria
  for (const s of [-1, 1]) { metal.push(ustaw(cyl(0.012, 0.012, 0.6, 6), M(s * 0.14, hG + 0.12, 0.38, Math.PI / 2 + 0.16, s * 0.2))); obud.push(ustaw(cyl(0.02, 0.02, 0.13, 8), M(s * 0.187, hG + 0.082, 0.615, Math.PI / 2 + 0.16, s * 0.2))); } // drążki panoramy z uchwytami ku operatorowi
}
function skrzynia(metal: THREE.BufferGeometry[], obud: THREE.BufferGeometry[], baza: THREE.Matrix4) {
  obud.push(ustaw(box(0.62, 0.38, 0.42), M(0, 0.19, 0).premultiply(baza))); // skrzynia transportowa
  for (const y of [0.01, 0.37]) metal.push(ustaw(box(0.64, 0.025, 0.44), M(0, y, 0).premultiply(baza))); // okucia krawędzi
  metal.push(ustaw(new THREE.TorusGeometry(0.2, 0.045, 6, 18), M(0.62, 0.05, 0.05, Math.PI / 2).premultiply(baza))); // zwój kabla obok
}
function rusztowanie(metal: THREE.BufferGeometry[], obud: THREE.BufferGeometry[], baza: THREE.Matrix4, h: number) {
  const s = 1.25;
  for (const x of [-1, 1]) for (const z of [-1, 1]) metal.push(ustaw(cyl(0.024, 0.024, h + 1, 8), M(x * s / 2, (h + 1) / 2, z * s / 2).premultiply(baza)));
  for (let y = 1; y <= h + 1; y += 1) for (const [w, d, x, z] of [[s, 0.03, 0, s / 2], [s, 0.03, 0, -s / 2], [0.03, s, s / 2, 0], [0.03, s, -s / 2, 0]] as const) metal.push(ustaw(box(w, 0.035, d), M(x, y, z).premultiply(baza)));
  obud.push(ustaw(box(s + 0.1, 0.05, s + 0.1), M(0, h, 0).premultiply(baza))); // pomost
}

export function zbudujSprzetRealizacji(plan: PlanSprzetu, o: { lekka: boolean }): THREE.Group {
  const g = new THREE.Group(); g.name = "sprzetRealizacji";
  const metal: THREE.BufferGeometry[] = [], obud: THREE.BufferGeometry[] = [], szklo: THREE.BufferGeometry[] = [];
  for (const k of plan.kamery) {
    const b = M(k.x, 0, k.z, 0, k.rotY);
    if (k.rodzaj === "rusztowanie") { rusztowanie(metal, obud, b, k.y); statyw(metal, M(0, k.y + 0.03, 0).premultiply(b), o.lekka); }
    else statyw(metal, b, o.lekka);
  }
  // kabel z kamery po trawie do skrzynki przyłączeniowej
  plan.kamery.forEach((q) => { const sk = [...plan.skrzynie].sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (!sk || q.y > 0 || Math.hypot(sk.x - q.x, sk.z - q.z) > 4) return; const kr = new THREE.CatmullRomCurve3([new THREE.Vector3(q.x, H_GLOWICY, q.z), new THREE.Vector3(q.x + (sk.x - q.x) * 0.12, 0.5, q.z + (sk.z - q.z) * 0.12), new THREE.Vector3(q.x + (sk.x - q.x) * 0.3 + 0.12, 0.02, q.z + (sk.z - q.z) * 0.3), new THREE.Vector3(q.x + (sk.x - q.x) * 0.65 - 0.14, 0.02, q.z + (sk.z - q.z) * 0.65), new THREE.Vector3(sk.x, 0.12, sk.z)]); obud.push(new THREE.TubeGeometry(kr, 28, 0.011, 5)); });
  for (const s of plan.skrzynie) skrzynia(metal, obud, M(s.x, 0, s.z, 0, s.rotY));
  const gm: THREE.BufferGeometry[] = [], go: THREE.BufferGeometry[] = [], gs: THREE.BufferGeometry[] = [], n = plan.kamery.length; if (n) glowica(gm, go, gs, o.lekka);
  const mm = new THREE.MeshStandardMaterial({ color: 0x565b63, metalness: 0.6, roughness: 0.42 }), mo = new THREE.MeshStandardMaterial({ color: 0x2c2e33, metalness: 0.15, roughness: 0.6 }), ms = new THREE.MeshStandardMaterial({ color: 0x0a1424, metalness: 0.9, roughness: 0.08 });
  /* świecące: czerwona lampka nadawania z przodu i z tyłu, obraz w wizjerze (niebo, trawa, linia), odblask w soczewce */ const sw: THREE.BufferGeometry[] = [], barwa = (q: THREE.BufferGeometry, r: number, gg: number, b: number) => { const u = q.index ? q.toNonIndexed() : q, c = new Float32Array(u.getAttribute("position").count * 3); for (let i = 0; i < c.length; i += 3) c.set([r, gg, b], i); u.setAttribute("color", new THREE.BufferAttribute(c, 3)); return u; }, hh = H_GLOWICY;
  if (n) sw.push(barwa(ustaw(box(0.035, 0.035, 0.03), M(0, hh + 0.63, 0.1)), 1, 0.05, 0.03), barwa(ustaw(new THREE.PlaneGeometry(0.19, 0.05), M(0, hh + 0.5625, 0.2225)), 0.42, 0.62, 0.8), barwa(ustaw(new THREE.PlaneGeometry(0.19, 0.065), M(0, hh + 0.505, 0.2225)), 0.16, 0.42, 0.14), barwa(ustaw(new THREE.PlaneGeometry(0.19, 0.006), M(0, hh + 0.52, 0.2232)), 0.85, 0.9, 0.85), barwa(ustaw(new THREE.CircleGeometry(0.03, 12), M(0.03, hh + 0.36, -0.8065, 0, Math.PI)), 0.35, 0.5, 0.68), barwa(ustaw(new THREE.CircleGeometry(0.012, 8), M(-0.035, hh + 0.3, -0.8066, 0, Math.PI)), 0.5, 0.42, 0.62));
  const gl = n ? ([[gm, mm], [go, mo], [gs, ms], [sw, new THREE.MeshBasicMaterial({ vertexColors: true })]] as [THREE.BufferGeometry[], THREE.Material][]).map(([geo, mat]) => { const m = new THREE.InstancedMesh(mergeGeometries(geo.map((x) => x.index ? x.toNonIndexed() : x)), mat, n); m.name = "glowiceKamer"; m.castShadow = !o.lekka; m.receiveShadow = !o.lekka; m.frustumCulled = false; g.add(m); for (const x of geo) x.dispose(); return m; }) : [];
  /** obrót i-tej kamery (kąt w osi Y sceny; obiektyw ku −z) */
  const obroc = (i: number, kat: number) => { const k = plan.kamery[i]; if (!k) return; const mt = M(k.x, k.rodzaj === "rusztowanie" ? k.y + 0.03 : 0, k.z, 0, kat); for (const m of gl) { m.setMatrixAt(i, mt); m.instanceMatrix.needsUpdate = true; } };
  plan.kamery.forEach((k, i) => obroc(i, k.rotY)); g.userData.obrocKamere = obroc;
  const dodaj = (geo: THREE.BufferGeometry[], mat: THREE.Material) => { if (!geo.length) return; const m = new THREE.Mesh(mergeGeometries(geo.map((x) => x.index ? x.toNonIndexed() : x)), mat); m.castShadow = !o.lekka; m.receiveShadow = !o.lekka; g.add(m); for (const x of geo) x.dispose(); };
  dodaj(metal, mm); dodaj(obud, mo); dodaj(szklo, ms);
  return g;
}
