// Krój stroju meczowego na modelu piłkarza (łatka 2.1.11, zgłoszenie gracza: „spodenki za krótkie — jak z lat 80.”).
// JEDNO miejsce, w którym siatka spodenek z modelu (PILKARZ_GLB) dostaje współczesną długość: wołane zaraz po wczytaniu modelu
// w obu ładowaniach (pilkarzModel.ladujModelPilkarza — mecz 3D, okno 360°, szatnia, kreator, sceny, zdjęcie drużyny — oraz
// stroj3d — miniatury strojów), więc każda scena, WebGL i WebGPU, pełna i lekka jakość, rysuje TĘ SAMĄ geometrię. Budowa ciała
// (junior, szczupły, masywny, bramkarz) skaluje kości — spodenki są skinowane do tych samych kości, więc proporcja zostaje.
//
// Współczesne spodenki meczowe (UEFA/FIFA, Ekstraklasa — komplety producentów 2020+): dół nogawki ok. dłoń nad kolanem (~1/3 uda
// nad rzepką, zakryte ok. 2/3 uda), prosty brzeg, nieco luźniejszy otwór nogawki. Siatka z Blendera miała dół 0,774–0,794 m
// (skośny, połowa uda — krój z lat 80.). Tu: nogawka wydłużona wzdłuż osi uda (biodro → kolano), brzeg PROSTY na wysokości
// KROJ_SPODENEK.brzeg, otwór poszerzony o kilka mm; pas, krok i nadruki na górze nogawki (numer, logo) bez zmian (UV zostają —
// rozciąga się tylko gładki pas tkaniny między 0,80 a 0,92 m).
// IFAB Przepis 4: spodenki obowiązkowe; spodenki termoaktywne/lajkry w kolorze spodenek (albo ich dołu) — bielizna3d (krótkie
// lajkry kończą się z brzegiem nogawki, długie — legginsy do kostki pod skarpetą).
import type * as THREE from "three";

/** Dół nogawki w siatce z modelu (przed 2.1.11): szereg Fouriera (4 harmoniczne) po kącie wokół osi uda — skośny 0,774–0,794 m. */
export const BRZEG_NOGAWKI_SIATKI = {
  lewa: { cx: 0.12534, cz: 0.02963, k: [0.784069, 0.00765, 0.006626, -0.000608, 0.000172, -0.000063, 0.000099, 0.000011, -0.000052] },
  prawa: { cx: 0.12685, cz: 0.02687, k: [0.78397, 0.007615, 0.006549, -0.0007, 0.000177, -0.000144, 0.000183, -0.000024, -0.000205] },
} as const;
/** Wysokość dołu nogawki siatki z modelu nad punktem (x, z) — przed wydłużeniem. */
export function brzegNogawkiSiatki(x: number, z: number): number {
  const n = x > 0 ? BRZEG_NOGAWKI_SIATKI.lewa : BRZEG_NOGAWKI_SIATKI.prawa, t = Math.atan2(z - n.cz, Math.abs(x) - n.cx);
  let y = n.k[0]; for (let h = 1; h <= 4; h++) y += n.k[2 * h - 1] * Math.cos(h * t) + n.k[2 * h] * Math.sin(h * t);
  return y;
}

/** Szkielet modelu w pozie spoczynkowej (m): staw biodrowy i kolanowy lewej nogi (prawa — lustro x). */
export const BIODRO = { x: 0.1185, y: 1.0225, z: -0.004 }, KOLANO = { x: 0.1575, y: 0.558, z: 0.033 }; // 2.1.20: szkielet postaci 4K (generuj.py, raport „stawy”)
/** Długość uda (biodro → kolano) w modelu (m). */
export const DLUGOSC_UDA = BIODRO.y - KOLANO.y;
/** Krój spodenek: prosty brzeg nogawki (m), górna granica wydłużenia (pas/krok bez zmian), poszerzenie otworu nogawki (m). */
export const KROJ_SPODENEK = { brzeg: 0.638, pas: 0.92, poszerzenie: 0.003 } as const; // 2.3.0: najdłuższa nogawka 6 cm nad środkiem rzepki (było 9 cm; zdjęcia — brzegNogawkiOsoby)
/** Środek rzepki (m) — ok. 2 cm nad osią stawu kolanowego. */
export const RZEPKA_Y = KOLANO.y + 0.02;
/** Zakrycie uda przez spodenki (0..1, od stawu biodrowego) — współczesny krój (ujęcia wzorcowe: ponad 3/4 uda). */
export const ZAKRYCIE_UDA = (BIODRO.y - KROJ_SPODENEK.brzeg) / DLUGOSC_UDA;

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// kierunek osi uda na 1 m spadku (lewa noga; prawa — lustro x)
const OS_X = (KOLANO.x - BIODRO.x) / DLUGOSC_UDA, OS_Z = (KOLANO.z - BIODRO.z) / DLUGOSC_UDA;

/** Wierzchołek siatki „Spodenki” (poza spoczynkowa, m) po wydłużeniu nogawki — czysta funkcja (ta sama w grze i w testach). */
export function krojSpodenekPunkt(p: { x: number; y: number; z: number }): void {
  if (p.y >= KROJ_SPODENEK.pas) return;
  const b = brzegNogawkiSiatki(p.x, p.z), y0 = p.y;
  const dy = (b - KROJ_SPODENEK.brzeg) * (1 - ss(b + 0.015, KROJ_SPODENEK.pas, y0)); // pełne zejście przy brzegu, zero przy kroku
  const s = Math.max(-1, Math.min(1, p.x / 0.03)); // krok (x ≈ 0): bez rozrywania szwu między nogawkami
  p.x += s * dy * OS_X; p.z += dy * OS_Z; p.y -= dy; // wzdłuż osi uda — nogawka idzie za udem, nie pionowo
  const wr = 1 - ss(b, b + 0.08, y0);
  if (wr > 0 && Math.abs(p.x) > 0.02) {
    const zn = p.x > 0 ? 1 : -1, t = (BIODRO.y - p.y) / DLUGOSC_UDA, cx = zn * (BIODRO.x + (KOLANO.x - BIODRO.x) * t), cz = BIODRO.z + (KOLANO.z - BIODRO.z) * t;
    const dx = p.x - cx, dz = p.z - cz, r = Math.hypot(dx, dz);
    if (r > 1e-4) { const k = (r + KROJ_SPODENEK.poszerzenie * wr) / r; p.x = cx + dx * k; p.z = cz + dz * k; }
  }
}

/** Nakłada krój na wczytany model (raz na geometrię — klony postaci współdzielą siatkę). Wołać zaraz po GLTFLoader.parse. */
export function dopasujKrojStroju(scena: THREE.Object3D): void {
  scena.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    if (mats[0]?.name !== "Spodenki" || m.geometry.userData.kroj2111) return;
    const pa = m.geometry.getAttribute("position") as THREE.BufferAttribute, v = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < pa.count; i++) { v.x = pa.getX(i); v.y = pa.getY(i); v.z = pa.getZ(i); krojSpodenekPunkt(v); pa.setXYZ(i, v.x, v.y, v.z); }
    pa.needsUpdate = true; m.geometry.computeBoundingBox(); // normalne z modelu (przesunięcie prawie sztywne — bez szwów UV)
     m.geometry.computeBoundingSphere();
    m.geometry.userData.kroj2111 = true;
  });
}

/** Dół nogawki w siatce z modelu 4K (generuj.py, BRZEG_SPODENEK) — już po kroju 2.1.11. */
export const BRZEG_MODELU_4K = 0.67;
/** O tyle węższy promień otworu przedłużonej nogawki (m). */
const ZWEZENIE_NOGAWKI = 0.01, LUZ_NOGAWKI = 0.0027;
/** 2.3.0: punkt spodenek modelu 4K po wydłużeniu do KROJ_SPODENEK.brzeg — wzdłuż osi uda; ostatnie 2 cm (brzeg z podwinięciem) jadą w całości, wyżej tkanina rozciąga się łagodnie do kroku. */
export function dluzszaNogawkaPunkt(p: { x: number; y: number; z: number }): void {
  if (p.y >= KROJ_SPODENEK.pas) return; const dy = (BRZEG_MODELU_4K - KROJ_SPODENEK.brzeg) * (1 - ss(BRZEG_MODELU_4K + 0.02, KROJ_SPODENEK.pas, p.y)), s = Math.max(-1, Math.min(1, p.x / 0.03));
  const y0 = p.y; p.x += s * dy * OS_X; p.z += dy * OS_Z; p.y -= dy;
  // udo zwęża się ku kolanu, więc nogawka też — bez tego otwór odstawał jak dzwon (do 49 mm od skóry)
  const wr = (1 - ss(0.7, 0.81, y0)) * Math.abs(s), zn = p.x > 0 ? 1 : -1, t = BIODRO.y - p.y, cx = zn * (BIODRO.x + OS_X * t), cz = BIODRO.z + OS_Z * t, dx = p.x - cx, dz = p.z - cz, r = Math.hypot(dx, dz);
  if (wr > 0 && r > 0.03) { const k = (r - ZWEZENIE_NOGAWKI * wr * Math.max(ss(-1, -0.6, (dx * zn) / r), ss(0, 0.35, dz / r)) + LUZ_NOGAWKI * (1 - ss(0.68, 0.74, y0)) * Math.abs(s)) / r; /* przy samym brzegu 2,7 mm luzu dookoła (podwinięcie wchodziło w udo o 0,5 mm); wewnętrzna strona od tyłu bez zwężenia — szersze uda są tam najbliżej materiału */ p.x = cx + dx * k; p.z = cz + dz * k; }
}
/** 2.3.0: dłuższa nogawka na wczytanym modelu 4K — spodenki z bliska i część „spodenki” (_czesc = 5) scalonych siatek dalszych planów. Raz na geometrię; w meczu po luznyStroj (dopasowuje
 *  plany dalsze do bliskiego po położeniu), na miniaturach od razu po dopasujKrojStroju. */
export function wydluzNogawki(scena: THREE.Object3D): void {
  scena.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry, C = g.getAttribute("_czesc"); if ((n !== "Spodenki" && n !== "StrojLod") || g.userData.nogawka230 || (n === "StrojLod" && !C)) return;
    g.userData.nogawka230 = true; const P = g.getAttribute("position"), v = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < P.count; i++) { if (n === "StrojLod" && Math.round(C.getX(i)) !== 5) continue; v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i); dluzszaNogawkaPunkt(v); P.setXYZ(i, v.x, v.y, v.z); }
    P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
  });
}
