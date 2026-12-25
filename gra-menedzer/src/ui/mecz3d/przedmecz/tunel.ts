// 2.1.24 (tunel i szpaler): korytarz wyjścia na płytę (stadion: tunel pod trybuną główną; hala: krótki korytarz za drzwiami)
// — jedna geometria, wymiary z obiektu przedmeczu (plan.ts). Tani w rysowaniu: jedna siatka z kolorami wierzchołków, materiał
// bez oświetlenia (bez nowych świateł w scenie — nie przebudowuje programów shaderów meczu), obramowanie wylotu w barwie gospodarzy.
// Budowany na czas przedmeczu i zwalniany po nim (zwolnijTunel).
// 2.1.26 (usterki 26.12): tunel nie jest goły —
//  • lampy: oprawa świetlówki z barwą HDR > 1 (łapie ją bloom sceny meczu — UnrealBloomPass MeczGrany3D, jak pierścień lamp
//    stadionu) i poświata — JEDNA chmura punktów z miękkim krążkiem (ta sama technika i ten sam gradient co poświata jupiterów
//    starej sceny, three/tv: addytywnie, bez nowych świateł); przy profilu bez bloomu poświata i tak jest widoczna. Krążek
//    przepisany tu (6 linii), bo import modułu oświetlenia TV strażnik „nic nie ginie” liczyłby jako przeniesienie oświetlenia TV;
//  • „światło” zapieczone w kolorach wierzchołków: plama pod każdą lampą na podłodze i ścianach, poświata wylotu (dzień — ciepłe
//    słońce, noc — chłodna biel jupiterów) na pierwszych metrach korytarza;
//  • ściany: ciemny cokół z listwą, szeroki pas w barwie gospodarzy z cienką białą linią, łączenia płyt co segment;
//  • dzień / noc: nocą wnętrze ciemniejsze i głąb prawie czarna, lampy cieplejsze i mocniejsze — wylot na jasne boisko kontrastuje.
import * as THREE from "three";
import type { ObiektPrzedmeczu } from "./plan";

/** Miękki krążek poświaty (kanwa 64×64) — gradient jak teksturaKrazka w three/tv (poświata jupiterów). */
function krazek(twardosc: number): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(twardosc, "rgba(255,255,255,0.55)"); gr.addColorStop(0.6, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Pora sceny dla tunelu: z kontekstu (MeczGrany3D zna porę meczu), inaczej z tła sceny (noc meczu — prawie czarne niebo). */
export function nocSceny(scena: THREE.Scene, noc?: boolean): boolean {
  if (noc !== undefined) return noc;
  const bg = scena.background; return bg instanceof THREE.Color ? bg.r + bg.g + bg.b < 0.03 : false;
}

export function zbudujTunel(ob: ObiektPrzedmeczu, barwa: string, noc = false, /** 2.1.26: długość bryły (plan.brylaTunelu: długość i szerokość) — cała droga kamery; lampy rozłożone na nią */ dlBryly?: number, /** 2.1.26: szerokość bryły (plan.brylaTunelu) */ szerBryly?: number): THREE.Mesh | null {
  const k0 = ob.korytarz; if (!k0) return null; const k = { ...k0, dl: Math.max(k0.dl, dlBryly ?? 0), szer: Math.max(k0.szer, szerBryly ?? 0) };
  const pos: number[] = [], kol: number[] = [];
  const kB = new THREE.Color(barwa), kBpas = kB.clone().multiplyScalar(0.75), bialy = new THREE.Color(0xe8ecf2);
  const beton = new THREE.Color(0x3a3d43), cokol = new THREE.Color(0x15171a), strop = new THREE.Color(0x222428), podl = new THREE.Color(0x1b1e22);
  // lampa (oprawa): HDR — nocą cieplej i mocniej (bloom nocny ma wyższy próg)
  const lampa = (noc ? new THREE.Color(1, 0.9, 0.72).multiplyScalar(3.4) : new THREE.Color(0.95, 0.97, 1).multiplyScalar(2.2));
  const oprawa = new THREE.Color(0x0c0d0f);
  const bazaJ = noc ? 0.62 : 1, glabJ = noc ? 0.82 : 0.55; // jasność wnętrza i spadek w głąb (nocą głąb prawie czarna)
  const plamaJ = noc ? 0.75 : 0.45; // rozjaśnienie pod lampą
  const wylotK = noc ? new THREE.Color(0.75, 0.82, 0.95) : new THREE.Color(1, 0.93, 0.8), wylotJ = noc ? 0.9 : 1.1;
  const S = k.szer / 2, H = k.wys, N = Math.max(4, Math.round(k.dl / 1.75)), seg = k.dl / N;
  // jasność w punkcie korytarza: baza × spadek w głąb + plama lamp (środek segmentu) + poświata wylotu (pierwsze metry)
  const jasn = (w: number, wysW: number) => {
    const glab = 1 - glabJ * (w / k.dl);
    const dl = Math.abs(((w / seg) % 1) - 0.5) * 2; const plama = plamaJ * Math.pow(1 - dl, 2) * (0.55 + 0.45 * wysW);
    return bazaJ * glab * (1 + plama);
  };
  const wylot = (w: number) => wylotJ * Math.exp(-w / 2.2);
  const barwaW = (c: THREE.Color, w: number, wysW: number) => { const j = jasn(w, wysW), e = wylot(w); return new THREE.Color(c.r * j + wylotK.r * c.r * e * 2.2, c.g * j + wylotK.g * c.g * e * 2.2, c.b * j + wylotK.b * c.b * e * 2.2); };
  // kwadrat w układzie korytarza: u — w poprzek (−szer/2..szer/2), w — w głąb (0 = wylot, dl = koniec), y — wysokość
  // 2.1.26 (kadry S3 w prawdziwej hali: korytarz widoczny z zewnątrz w ujęciu wyjścia): każdy kwadrat zwrócony DO ŚRODKA korytarza
  // (podłoga w górę, strop i lampy w dół, ściany do osi, drzwi szatni i portal — w stronę boiska), materiał jednostronny — z zewnątrz
  // korytarz znika, zostaje portal i wnętrze widziane przez wylot
  const quad = (a: number[], b: number[], c: number[], d: number[], ca: THREE.Color, cb: THREE.Color, cc: THREE.Color, cd: THREE.Color, /** powłoka zewnętrzna — na zewnątrz */ zew = false) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], sr = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    const [ax, ay, az] = n.map(Math.abs), chce = ay >= ax && ay >= az ? [0, sr[1] < H / 2 ? 1 : -1, 0] : ax >= az ? [sr[0] > 0 ? -1 : 1, 0, 0] : [0, 0, -1];
    const odwr = (n[0] * chce[0] + n[1] * chce[1] + n[2] * chce[2] < 0) !== zew;
    const kolej = odwr ? [[a, ca], [d, cd], [c, cc], [a, ca], [c, cc], [b, cb]] : [[a, ca], [b, cb], [c, cc], [a, ca], [c, cc], [d, cd]];
    for (const [p, q] of kolej as [number[], THREE.Color][]) { pos.push(p[0], p[1], p[2]); kol.push(q.r, q.g, q.b); } };
  // pas ściany od y0 do y1 na stronie s (−1 lewa, +1 prawa), w0..w1, odsunięty o `od` od ściany do środka
  const pasSciany = (s: -1 | 1, y0: number, y1: number, w0: number, w1: number, c: THREE.Color, od = 0) => {
    const x = s * (S - od), hy0 = y0 / H, hy1 = y1 / H;
    const c00 = barwaW(c, w0, hy0), c01 = barwaW(c, w0, hy1), c10 = barwaW(c, w1, hy0), c11 = barwaW(c, w1, hy1);
    if (s < 0) quad([x, y0, w1], [x, y1, w1], [x, y1, w0], [x, y0, w0], c10, c11, c01, c00);
    else quad([x, y0, w0], [x, y1, w0], [x, y1, w1], [x, y0, w1], c00, c01, c11, c10);
  };
  const KROK = seg / 2; // podział na pół segmentu — plama światła pod lampą ma swój wierzchołek
  for (let w0 = 0; w0 < k.dl - 1e-6; w0 += KROK) {
    const w1 = Math.min(k.dl, w0 + KROK);
    // podłoga (guma) i strop
    quad([-S, 0, w0], [S, 0, w0], [S, 0, w1], [-S, 0, w1], barwaW(podl, w0, 0), barwaW(podl, w0, 0), barwaW(podl, w1, 0), barwaW(podl, w1, 0));
    quad([-S, H, w1], [S, H, w1], [S, H, w0], [-S, H, w0], barwaW(strop, w1, 1), barwaW(strop, w1, 1), barwaW(strop, w0, 1), barwaW(strop, w0, 1));
    for (const s of [-1, 1] as const) {
      pasSciany(s, 0, 0.28, w0, w1, cokol); // cokół
      pasSciany(s, 0.28, 0.32, w0, w1, bialy.clone().multiplyScalar(0.35), 0.004); // listwa cokołu
      pasSciany(s, 0.32, 0.95, w0, w1, beton);
      pasSciany(s, 0.95, 1.45, w0, w1, kBpas, 0.006); // pas w barwie gospodarzy
      pasSciany(s, 1.45, 1.52, w0, w1, bialy, 0.006); // cienka biała linia nad pasem
      pasSciany(s, 1.52, H, w0, w1, beton);
    }
  }
  for (let i = 0; i < N; i++) {
    const w0 = i * seg, wm = w0 + seg / 2;
    // łączenia płyt ścian (ciemna pionowa szczelina na granicy segmentów)
    if (i > 0) for (const s of [-1, 1] as const) pasSciany(s, 0.32, H, w0 - 0.025, w0 + 0.025, beton.clone().multiplyScalar(0.45), 0.008);
    // świetlówka: ciemna oprawa i jasny klosz pod stropem
    const a = 0.42, b = 0.62, y = H - 0.012;
    quad([-a, y, wm + b], [a, y, wm + b], [a, y, wm - b], [-a, y, wm - b], oprawa, oprawa, oprawa, oprawa);
    const a2 = a - 0.07, b2 = b - 0.07, y2 = y - 0.006;
    quad([-a2, y2, wm + b2], [a2, y2, wm + b2], [a2, y2, wm - b2], [-a2, y2, wm - b2], lampa, lampa, lampa, lampa);
  }
  // obramowanie wylotu (portal) w barwie gospodarzy i zamknięcie w głębi (ciemne drzwi szatni)
  const F = 0.35, z = -0.02; const kP = kB.clone().multiplyScalar(0.7);
  quad([-S - F, H, z], [S + F, H, z], [S + F, H + F, z], [-S - F, H + F, z], kP, kP, kP, kP);
  quad([-S - F, 0, z], [-S, 0, z], [-S, H + F, z], [-S - F, H + F, z], kP, kP, kP, kP); quad([S, 0, z], [S + F, 0, z], [S + F, H + F, z], [S, H + F, z], kP, kP, kP, kP);
  const ciem = new THREE.Color(0x0d0e10).multiplyScalar(noc ? 0.6 : 1); quad([S, 0, k.dl], [-S, 0, k.dl], [-S, H, k.dl], [S, H, k.dl], ciem, ciem, ciem, ciem);
  // 2.1.26 (kadry S3 w prawdziwej hali, ujęcie wyjścia): powłoka zewnętrzna — tunel widziany z boku (hala: korytarz stoi między linią boczną
  // a trybuną, jak tunel teleskopowy na meczach futsalu; MODEL) w barwie gospodarzy zamiast przezroczystej skorupy z widocznym wnętrzem
  { const G = 0.06, Z = k.dl, zw = kB.clone().multiplyScalar(0.55), zwG = kB.clone().multiplyScalar(0.4), zwP = bialy.clone().multiplyScalar(0.7);
    for (const s of [-1, 1] as const) { const x = s * (S + G);
      quad([x, 0, 0], [x, H + G, 0], [x, H + G, Z], [x, 0, Z], zw, zw, zw, zw, true);
      quad([x + s * 0.004, H * 0.62, 0], [x + s * 0.004, H * 0.7, 0], [x + s * 0.004, H * 0.7, Z], [x + s * 0.004, H * 0.62, Z], zwP, zwP, zwP, zwP, true); } // biały pas na boku
    quad([-S - G, H + G, 0], [S + G, H + G, 0], [S + G, H + G, Z], [-S - G, H + G, Z], zwG, zwG, zwG, zwG, true); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.FrontSide, fog: false }));
  // poświata lamp: jedna chmura punktów (1 wywołanie) — miękki krążek jak poświata jupiterów, addytywnie, zasłaniana przez postacie
  const pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) pp.set([0, H - 0.08, i * seg + seg / 2], i * 3);
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const blask = new THREE.Points(gp, new THREE.PointsMaterial({ map: krazek(0.18), color: lampa.clone().multiplyScalar(noc ? 0.42 : 0.3), size: noc ? 2.1 : 1.6, sizeAttenuation: true,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  blask.name = "przedmecz:tunel-blask"; blask.frustumCulled = false; blask.renderOrder = 3; m.add(blask);
  // ustawienie: wylot w ob.wylot, głąb przeciwnie do kierunku wyjścia
  const [kx, kz] = ob.kierunek; m.position.set(ob.wylot[0], 0, ob.wylot[1]); m.rotation.y = Math.atan2(-kx, -kz);
  m.name = "przedmecz:tunel"; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  m.userData.korytarz = { S: S + F, H: H + F, dl: k.dl }; // 2.1.26: obrys dla tunelWidoczny (kamera po stronie boiska albo w korytarzu)
  return m;
}

const _lok = new THREE.Vector3();
/** 2.1.26 (zgłoszenie S5 25.12 — czarny prostokąt nad wylotem): korytarz to jedna siatka DoubleSide w ciemnych barwach wnętrza; z kamery
 *  stojącej za jego ścianą (w obrysie trybuny, za ścianą szatni) widać go od zewnątrz jako czarną bryłę od murawy w górę. Rysujemy go
 *  tylko, gdy kamera jest po stronie boiska (przed licem wylotu) albo wewnątrz korytarza — wtedy widać wyłącznie wnętrze i portal. */
export function tunelWidoczny(m: THREE.Mesh, kamera: THREE.Vector3): boolean {
  const w = m.userData.korytarz as { S: number; H: number; dl: number } | undefined; if (!w) return true;
  m.updateMatrixWorld(); const l = m.worldToLocal(_lok.copy(kamera));
  return l.z <= 0.05 || (Math.abs(l.x) < w.S && l.y < w.H && l.z < w.dl);
}

/** 2.1.26 (kadry S3 w prawdziwej hali: belka i słup hali w korytarzu w ujęciu „tunel”): siatki obiektu (hala, stadion) przecinające bryłę
 *  korytarza dostają płaszczyznę przycinania w licu wylotu — w ujęciu „tunel” znika to, co leży za wylotem (w korytarzu), w innych ujęciach
 *  płaszczyzna stoi daleko (bez skutku; programy shaderów się nie zmieniają). Postacie i sam tunel bez przycinania. `zdejmij` — koniec przedmeczu. */
export function przycinanieKorytarza(scena: THREE.Scene, m: THREE.Mesh, wlacz?: (on: boolean) => void) {
  const w = m.userData.korytarz as { S: number; H: number; dl: number } | undefined; if (!w || !wlacz) return null;
  m.updateMatrixWorld(); const inv = m.matrixWorld.clone().invert(), mats = new Set<THREE.Material>(), bb = new THREE.Box3();
  scena.traverse((x) => { const o = x as THREE.Mesh; if (!o.isMesh || o === m || o.parent === m) return;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData?.lodAkt !== undefined || p.name === "przedmecz:eskorta") return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    if (bb.max.x > -w.S && bb.min.x < w.S && bb.min.y < w.H && bb.max.z > 0.05 && bb.min.z < w.dl) for (const mt of ([] as THREE.Material[]).concat(o.material)) if (!mt.clipIntersection) mats.add(mt); }); // klin kamery TV (clipIntersection) — bez zmian
  if (!mats.size) return null;
  // normalna w stronę boiska (lokalne −z tunelu): zostaje to, co przed licem wylotu
  const nrm = new THREE.Vector3(0, 0, -1).transformDirection(m.matrixWorld), pkt = new THREE.Vector3(0, 0, 0.05).applyMatrix4(m.matrixWorld);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, pkt), c0 = pl.constant, DALEKO = 1e6;
  const stare = new Map<THREE.Material, THREE.Plane[] | null>(); for (const mt of mats) { stare.set(mt, mt.clippingPlanes); mt.clippingPlanes = [...(mt.clippingPlanes ?? []), pl]; mt.needsUpdate = true; }
  wlacz(true); pl.constant = DALEKO;
  return { ile: mats.size, ustaw: (tunel: boolean) => { pl.constant = tunel ? c0 : DALEKO; },
    zdejmij: () => { for (const [mt, st] of stare) { mt.clippingPlanes = st; mt.needsUpdate = true; } wlacz(false); } };
}

/** Zdjęcie tunelu ze sceny i zwolnienie geometrii, materiałów i tekstury poświaty. */
export function zwolnijTunel(m: THREE.Mesh) {
  m.removeFromParent();
  m.traverse((x) => { const o = x as THREE.Mesh; o.geometry?.dispose(); const mt = o.material as THREE.Material & { map?: THREE.Texture | null } | undefined; mt?.map?.dispose(); mt?.dispose(); });
}
