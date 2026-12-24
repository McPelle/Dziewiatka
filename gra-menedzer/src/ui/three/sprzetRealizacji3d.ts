// SPRZĘT REALIZACJI TV PRZY BOISKU (sesja 7, G7.19) — kamery na statywach, skrzynie transportowe i szpule kabli, rusztowanie
// kamery streamu. Ludzi (operatorzy, fotoreporterzy) dokłada API sesji 5 — tu tylko sprzęt.
// Rozmieszczenie wg przepisów (źródła tylko w komentarzu):
//  • UEFA Regulamin Ligi Mistrzów 2025/26, zał. E: E.2.4 — kamery niskie za bramką w dwóch strefach za KAŻDĄ bramką (po stronie
//    kamery głównej i po przeciwnej), strefa ≥ 10 × 2 m od linii pola bramkowego (5 m) ku chorągiewce (wymiary: ta sama rubryka
//    E.2.4 regulaminu Women's Europa Cup 2026/27); E.2.1 — kamera główna na linii środkowej; E.2.2 (WEC) — kamera przy linii
//    środkowej na poziomie boiska, po stronie kamery głównej, ≥ 3 m od pola gry;
//  • UEFA Stadium Infrastructure Regulations, art. 5 — stały sprzęt przy boisku ≥ 3 m od linii i ≥ 1 m za siatką bramki.
// Liczba kamer — z oprawy szczebla (realizmMeczu.kamery: TV 18, region 8, stream 3, kibic 1). Strona kamery głównej w scenie: +z.
// Wydajność: cały sprzęt w 3 scalonych siatkach (metal, obudowy, szkło) — 3 wywołania rysowania; tryb lekki — bez statywów streamu.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface PlanSprzetu { kamery: { x: number; z: number; y: number; rotY: number; rodzaj: "niska" | "srodkowa" | "rusztowanie" }[]; skrzynie: { x: number; z: number; rotY: number }[] }

/** Plan sprzętu dla liczby kamer realizacji (boisko DL × SZ, bandy za bramką `zaBramka` m za linią bramkową). */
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
      plan.kamery.push({ x: sx * xKam, z, y: 0, rotY: sx > 0 ? -Math.PI / 2 - sz * 0.35 : Math.PI / 2 + sz * 0.35, rodzaj: "niska" });
      plan.skrzynie.push({ x: sx * (xKam + 0.6), z: z + sz * 1.6, rotY: 0.2 * sz });
    }
    // kamera przy linii środkowej na poziomie boiska, strona kamery głównej, ≥ 3 m od pola (E.2.2) — obok stanowiska techn. sędziego
    if (kamery >= 12) { plan.kamery.push({ x: 2.6, z: SZ / 2 + 3.2, y: 0, rotY: Math.PI, rodzaj: "srodkowa" }); plan.skrzynie.push({ x: 3.6, z: SZ / 2 + 3.9, rotY: 0 }); }
  } else {
    // stream klubu: kamery na rusztowaniu przy trybunie (realizmMeczu: „kamery na rusztowaniu przy trybunie”), na linii środkowej (E.2.1)
    plan.kamery.push({ x: 0, z: SZ / 2 + zaBramka + 2.4, y: 4, rotY: Math.PI, rodzaj: "rusztowanie" });
  }
  return plan;
}

const cyl = (r0: number, r1: number, h: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
function ustaw(g: THREE.BufferGeometry, m: THREE.Matrix4) { g.applyMatrix4(m); return g; }
const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(1, 1, 1));

/** Kamera studyjna na statywie z głowicą (lokalnie: obiektyw ku −z; stopy na y = 0). */
function kameraNaStatywie(metal: THREE.BufferGeometry[], obud: THREE.BufferGeometry[], szklo: THREE.BufferGeometry[], baza: THREE.Matrix4, lekka: boolean) {
  const seg = lekka ? 6 : 12, hG = 1.32;
  for (let i = 0; i < 3; i++) { // nogi statywu rozstawione o 120°, rozpórka przy ziemi
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6, rx = Math.cos(a) * 0.48, rz = Math.sin(a) * 0.48;
    const dl = Math.hypot(rx, rz, hG), sr = new THREE.Vector3(rx / 2, hG / 2, rz / 2), kier = new THREE.Vector3(-rx, hG, -rz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), kier);
    metal.push(ustaw(cyl(0.017, 0.022, dl, seg), new THREE.Matrix4().compose(sr, q, new THREE.Vector3(1, 1, 1)).premultiply(baza)));
    const qs = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(rx, 0, rz).normalize());
    metal.push(ustaw(cyl(0.008, 0.008, 0.46, 6), new THREE.Matrix4().compose(new THREE.Vector3(rx * 0.5, 0.16, rz * 0.5), qs, new THREE.Vector3(1, 1, 1)).premultiply(baza)));
  }
  metal.push(ustaw(cyl(0.07, 0.09, 0.12, seg), M(0, hG + 0.02, 0).premultiply(baza))); // miska statywu
  metal.push(ustaw(box(0.16, 0.1, 0.2), M(0, hG + 0.13, 0).premultiply(baza))); // głowica płynna
  obud.push(ustaw(box(0.24, 0.27, 0.46), M(0, hG + 0.32, 0.02).premultiply(baza))); // korpus
  obud.push(ustaw(box(0.2, 0.15, 0.16), M(0, hG + 0.53, 0.06).premultiply(baza))); // wizjer
  obud.push(ustaw(box(0.28, 0.24, 0.52), M(0, hG + 0.33, -0.46).premultiply(baza))); // obiektyw skrzynkowy (box lens)
  obud.push(ustaw(cyl(0.1, 0.11, 0.08, seg), M(0, hG + 0.33, -0.76, Math.PI / 2).premultiply(baza))); // osłona przednia
  szklo.push(ustaw(new THREE.CircleGeometry(0.085, seg), M(0, hG + 0.33, -0.805, 0, Math.PI).premultiply(baza))); // soczewka
  for (const s of [-1, 1]) metal.push(ustaw(cyl(0.012, 0.012, 0.62, 6), M(s * 0.11, hG + 0.2, 0.42, Math.PI / 2 - 0.35, 0, s * 0.25).premultiply(baza))); // drążki panoramy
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
    if (k.rodzaj === "rusztowanie") { rusztowanie(metal, obud, b, k.y); kameraNaStatywie(metal, obud, szklo, M(0, k.y + 0.03, 0).premultiply(b), o.lekka); }
    else kameraNaStatywie(metal, obud, szklo, b, o.lekka);
  }
  for (const s of plan.skrzynie) skrzynia(metal, obud, M(s.x, 0, s.z, 0, s.rotY));
  const dodaj = (geo: THREE.BufferGeometry[], mat: THREE.Material) => { if (!geo.length) return; const m = new THREE.Mesh(mergeGeometries(geo.map((x) => x.index ? x.toNonIndexed() : x)), mat); m.castShadow = !o.lekka; m.receiveShadow = !o.lekka; g.add(m); for (const x of geo) x.dispose(); };
  dodaj(metal, new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.7, roughness: 0.42 }));
  dodaj(obud, new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.15, roughness: 0.6 }));
  dodaj(szklo, new THREE.MeshStandardMaterial({ color: 0x0a1424, metalness: 0.9, roughness: 0.08 }));
  return g;
}
