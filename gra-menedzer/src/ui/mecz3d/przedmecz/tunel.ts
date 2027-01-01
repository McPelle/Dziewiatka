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

export function zbudujTunel(ob: ObiektPrzedmeczu, barwa: string, noc = false, /** 2.1.26: długość bryły (plan.brylaTunelu: długość i szerokość) — cała droga kamery; lampy rozłożone na nią */ dlBryly?: number, /** 2.1.26: szerokość bryły (plan.brylaTunelu) */ szerBryly?: number,
  /** 2.1.27 (plaża, G44): barwy i nazwa zawodów (płótno, napis nad wylotem) i wysokość piasku areny (podest, mata) */ plaza?: OprawaWyjsciaPlazy): THREE.Mesh | null {
  if (ob.dyscyplina === "plaza") return zbudujWyjsciePlazy(ob, plaza ?? { barwy: [barwa, "#f2c230"], nazwa: "" }, noc, dlBryly, szerBryly);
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
  const chowane: THREE.Object3D[] = [], maski = new Map<THREE.Object3D, number>(), ks = new THREE.Sphere(); { const zb = scena.getObjectByName("kibiceZBliska"); if (zb) chowane.push(zb); } let schowane = false;
  const schowaj = (tak: boolean): void => { if (tak === schowane) return; schowane = tak; for (const o of chowane) if ((o as THREE.Mesh).isMesh) { if (tak) { maski.set(o, o.layers.mask); o.layers.mask = 0; } else o.layers.mask = maski.get(o) ?? 1; } else o.visible = !tak; };
  scena.traverse((x) => { const o = x as THREE.Mesh; if (!o.isMesh || o === m || o.parent === m) return;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData?.lodAkt !== undefined || p.name === "przedmecz:eskorta") return;
    if (!o.geometry.attributes.position?.count) return; // pusta siatka nie liczy się do obrysu
    { const im = o as unknown as THREE.InstancedMesh; if (im.isInstancedMesh) { if (/^kibicZBliska/.test(o.name)) return; if (!im.boundingSphere && im.count > 0) im.computeBoundingSphere(); if (!im.boundingSphere || im.boundingSphere.radius <= 0) return; ks.copy(im.boundingSphere).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (ks.center.z > 0 /* stoi za licem wylotu; rzeczy całej hali mają środek nad boiskiem */ && ks.center.z - ks.radius < w.dl && Math.abs(ks.center.x) - ks.radius < w.S && ks.center.y - ks.radius < w.H) chowane.push(o); return; } }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    if (bb.max.x > -w.S && bb.min.x < w.S && bb.min.y < w.H && bb.max.z > 0.05 && bb.min.z < w.dl) for (const mt of ([] as THREE.Material[]).concat(o.material)) if (!mt.clipIntersection) mats.add(mt); }); // klin kamery TV (clipIntersection) — bez zmian
  if (!mats.size && !chowane.length) return null;
  // normalna w stronę boiska (lokalne −z tunelu): zostaje to, co przed licem wylotu
  const nrm = new THREE.Vector3(0, 0, -1).transformDirection(m.matrixWorld), pkt = new THREE.Vector3(0, 0, 0.05).applyMatrix4(m.matrixWorld);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, pkt), c0 = pl.constant, DALEKO = 1e6;
  const stare = new Map<THREE.Material, THREE.Plane[] | null>(); for (const mt of mats) { stare.set(mt, mt.clippingPlanes); mt.clippingPlanes = [...(mt.clippingPlanes ?? []), pl]; mt.needsUpdate = true; }
  wlacz(true); pl.constant = DALEKO;
  return { ile: mats.size, ustaw: (tunel: boolean) => { pl.constant = tunel ? c0 : DALEKO; schowaj(tunel); },
    zdejmij: () => { schowaj(false); for (const [mt, st] of stare) { mt.clippingPlanes = st; mt.needsUpdate = true; } wlacz(false); } };
}

/** Zdjęcie tunelu ze sceny i zwolnienie geometrii, materiałów i tekstury poświaty. */
export function zwolnijTunel(m: THREE.Mesh) {
  m.removeFromParent();
  const mata = m.userData.mata as THREE.Mesh | undefined; if (mata) { mata.removeFromParent(); mata.geometry.dispose(); (mata.material as THREE.Material).dispose(); } // 2.1.27: mata plaży (osobna siatka)
  m.traverse((x) => { const o = x as THREE.Mesh; o.geometry?.dispose(); const mt = o.material as THREE.Material & { map?: THREE.Texture | null } | undefined; mt?.map?.dispose(); mt?.dispose(); });
}

// ——— 2.1.27 (prośba gracza G44): wyjście z tunelu także na plaży ———
// Arena plażowa to obiekt tymczasowy (arena3d: trybuny na rusztowaniu), więc tunel jest lekką konstrukcją: stelaż z rur aluminiowych
// (żebra co segment, belka nad wylotem) obciągnięty płótnem w barwach zawodów (oprawa rozgrywek — paleta plaży z engine/futsalPlaza/oprawaTV;
// własne barwy, bez marek i logo), na podeście nad piaskiem; z wylotu do linii bocznej mata, na jej końcu piasek nawiany na matę. W dzień
// płótno przepuszcza światło (jasny strop), wylot świeci słońcem plaży; nocą — wnętrze ciemniejsze, świetlówki jak w tunelu stadionu.
// Ranga (plan.rangaPrzedmeczuPlazy): pełny tunel / krótszy tunel / brama wejściowa (bez korytarza). Ta sama technika co tunel stadionu:
// JEDNA siatka z kolorami wierzchołków (MeshBasicMaterial, bez nowych świateł), ściany jednostronne do środka, powłoka zewnętrzna w barwie,
// userData.korytarz dla tunelWidoczny i przycinanieKorytarza. Mata — osobna lekka siatka w świecie (userData.mata: widoczna w całym przedmeczu,
// leży na piasku areny). Wymiary, barwy pasów i jasności — MODEL (FIFA Beach Soccer Laws of the Game 2024/25 nie opisują wyjścia drużyn).

/** Oprawa wyjścia na plaży: barwy zawodów [płótno, pas / napis], nazwa rozgrywek (napis nad wylotem), wysokość piasku areny (stadionFP). */
export interface OprawaWyjsciaPlazy { barwy: [string, string]; nazwa: string; teren?: (x: number, z: number) => number }

const PIASEK = new THREE.Color(0xd9c49a), ALU = new THREE.Color(0xc4cad0);

/** Napis rozgrywek na płótnie nad wylotem (kanwa 512 × 64) — bez DOM (testy) brak napisu. */
function napisPlotna(tekst: string, tlo: THREE.Color, kol: THREE.Color): THREE.CanvasTexture | null {
  if (typeof document === "undefined" || !tekst) return null;
  const c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d"); if (!g) return null;
  g.fillStyle = `#${tlo.getHexString()}`; g.fillRect(0, 0, 512, 64); g.fillStyle = `#${kol.getHexString()}`;
  let px = 40; g.font = `800 ${px}px sans-serif`; while (px > 18 && g.measureText(tekst).width > 480) { px -= 2; g.font = `800 ${px}px sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tekst, 256, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function zbudujWyjsciePlazy(ob: ObiektPrzedmeczu, op: OprawaWyjsciaPlazy, noc: boolean, dlBryly?: number, szerBryly?: number): THREE.Mesh | null {
  const k0 = ob.korytarz, br = ob.brama; if (!k0 && !br) return null;
  const teren = op.teren ?? (() => 0);
  const [wx, wz] = ob.wylot, [kx, kz] = ob.kierunek;
  // układ lokalny jak tunel stadionu: u — w poprzek, w — w głąb (0 = wylot), y — wysokość; świat = wylot + u·(−kz, kx) + w·(−kx, −kz)
  const swiat = (u: number, w: number): [number, number] => [wx - u * kz - w * kx, wz + u * kx - w * kz];
  const lokal = (x: number, z: number) => { const dx = x - wx, dz = z - wz; return { u: -dx * kz + dz * kx, w: -dx * kx - dz * kz }; };
  const k = k0 ? { ...k0, dl: Math.max(k0.dl, dlBryly ?? 0), szer: Math.max(k0.szer, szerBryly ?? 0) } : null;
  const S = k ? k.szer / 2 : (br!.szer) / 2, H = k ? k.wys : br!.wys, D = k ? k.dl : 0;
  // podest nad piaskiem: najwyższy punkt piasku pod obrysem + 4 cm (wydmy poza boiskiem do ~0,35 m — terenPiasku); brama — piasek przy wylocie
  let h0 = -Infinity; if (k) { for (let w = 0; w <= D + 1e-6; w += 0.5) for (let u = -S - 0.3; u <= S + 0.3 + 1e-6; u += 0.4) { const [x, z] = swiat(u, w); h0 = Math.max(h0, teren(x, z)); } h0 = Math.max(0, h0) + 0.04; }
  else { const [x, z] = swiat(0, 0); h0 = teren(x, z) + 0.03; }
  const kP = new THREE.Color(op.barwy[0]), kA = new THREE.Color(op.barwy[1]), bialy = new THREE.Color(0xf2f2ee);
  const plotnoSciana = kP.clone(), plotnoDol = kP.clone().multiplyScalar(0.78), strop = new THREE.Color(noc ? 0xb9bcc0 : 0xf4f1e8);
  const podest = kP.clone().lerp(new THREE.Color(0x101418), 0.62);
  const bazaJ = noc ? 0.55 : 1, glabJ = noc ? 0.78 : 0.3, plamaJ = noc ? 0.75 : 0, wylotK = noc ? new THREE.Color(0.75, 0.82, 0.95) : new THREE.Color(1, 0.95, 0.84), wylotJ = noc ? 0.9 : 1.5;
  const N = k ? Math.max(3, Math.round(D / 1.8)) : 1, seg = k ? D / N : 1;
  const jasn = (w: number, wysW: number) => { const gl = 1 - glabJ * (k ? w / D : 0); const dl = Math.abs(((w / seg) % 1) - 0.5) * 2; return bazaJ * gl * (1 + plamaJ * Math.pow(1 - dl, 2) * (0.55 + 0.45 * wysW)); };
  const bw = (c: THREE.Color, w: number, wysW: number) => { const j = jasn(w, wysW), e = wylotJ * Math.exp(-Math.max(0, w) / (noc ? 2.2 : 3)); return new THREE.Color(c.r * j + wylotK.r * c.r * e * 1.6, c.g * j + wylotK.g * c.g * e * 1.6, c.b * j + wylotK.b * c.b * e * 1.6); };
  const pos: number[] = [], kol: number[] = [];
  // kwadrat z zadaną normalną (n): kolejność wierzchołków odwracana tak, by przód (FrontSide) patrzył w stronę n
  const sciana = (a: number[], b: number[], c: number[], d: number[], ca: THREE.Color, cb: THREE.Color, cc: THREE.Color, cd: THREE.Color, n: number[]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const odwr = nn[0] * n[0] + nn[1] * n[1] + nn[2] * n[2] < 0;
    const kolej = odwr ? [[a, ca], [d, cd], [c, cc], [a, ca], [c, cc], [b, cb]] : [[a, ca], [b, cb], [c, cc], [a, ca], [c, cc], [d, cd]];
    for (const [p, q] of kolej as [number[], THREE.Color][]) { pos.push(p[0], p[1], p[2]); kol.push(q.r, q.g, q.b); } };
  const jed = (a: number[], b: number[], c: number[], d: number[], col: THREE.Color, n: number[]) => sciana(a, b, c, d, col, col, col, col, n);
  /** pas ściany (s: −1 lewa, +1 prawa) od y0 do y1, w0..w1; `od` — odsunięcie do środka (pasy, żebra stelaża) */
  const pas = (s: -1 | 1, y0: number, y1: number, w0: number, w1: number, c: THREE.Color, od = 0) => { const x = s * (S - od);
    sciana([x, y0, w0], [x, y1, w0], [x, y1, w1], [x, y0, w1], bw(c, w0, y0 / H), bw(c, w0, y1 / H), bw(c, w1, y1 / H), bw(c, w1, y0 / H), [-s, 0, 0]); };
  const F = 0.12; // grubość rury portalu (stelaż; MODEL)
  if (k) {
    const KROK = seg / 2;
    for (let w0 = 0; w0 < D - 1e-6; w0 += KROK) {
      const w1 = Math.min(D, w0 + KROK);
      // podest (mata gumowa / deski): pierwsze 0,8 m nawiane piaskiem z plaży
      const p0 = podest.clone().lerp(PIASEK, Math.max(0, 1 - w0 / 0.8) * 0.65), p1 = podest.clone().lerp(PIASEK, Math.max(0, 1 - w1 / 0.8) * 0.65);
      sciana([-S, 0, w0], [S, 0, w0], [S, 0, w1], [-S, 0, w1], bw(p0, w0, 0), bw(p0, w0, 0), bw(p1, w1, 0), bw(p1, w1, 0), [0, 1, 0]);
      sciana([-S, H, w0], [S, H, w0], [S, H, w1], [-S, H, w1], bw(strop, w0, 1), bw(strop, w0, 1), bw(strop, w1, 1), bw(strop, w1, 1), [0, -1, 0]);
      for (const s of [-1, 1] as const) {
        pas(s, 0, 0.9, w0, w1, plotnoDol); pas(s, 0.9, 1.3, w0, w1, kA, 0.004); pas(s, 1.3, 1.36, w0, w1, bialy, 0.004); pas(s, 1.36, H, w0, w1, plotnoSciana);
      }
    }
    for (let i = 0; i <= N; i++) { const w = Math.min(D - 0.04, Math.max(0.04, i * seg));
      // żebro stelaża: dwie rury przy ścianach i belka pod stropem (łuk ramy co segment)
      for (const s of [-1, 1] as const) pas(s, 0, H, w - 0.035, w + 0.035, ALU, 0.02);
      jed([-S, H - 0.02, w - 0.035], [S, H - 0.02, w - 0.035], [S, H - 0.02, w + 0.035], [-S, H - 0.02, w + 0.035], bw(ALU, w, 1), [0, -1, 0]);
      if (noc && i < N) { const wm = (i + 0.5) * seg, a = 0.3, b = 0.5, y = H - 0.03; // świetlówka nocą (HDR — bloom sceny), jak tunel stadionu
        const lampa = new THREE.Color(1, 0.92, 0.78).multiplyScalar(3.2);
        jed([-a, y, wm - b], [a, y, wm - b], [a, y, wm + b], [-a, y, wm + b], new THREE.Color(0x0c0d0f), [0, -1, 0]);
        jed([-a + 0.06, y - 0.005, wm - b + 0.06], [a - 0.06, y - 0.005, wm - b + 0.06], [a - 0.06, y - 0.005, wm + b - 0.06], [-a + 0.06, y - 0.005, wm + b - 0.06], lampa, [0, -1, 0]); }
    }
    // zamknięcie w głębi: zasłona z płótna (zaplecze)
    jed([-S, 0, D], [S, 0, D], [S, H, D], [-S, H, D], kP.clone().multiplyScalar(noc ? 0.18 : 0.35), [0, 0, -1]);
    // powłoka zewnętrzna: płótno w barwie zawodów z pasem, dach jasny; sięga pod piasek (bez szczeliny pod podestem)
    const G = 0.05, Y0 = -h0 - 0.5, zw = kP.clone().multiplyScalar(noc ? 0.45 : 0.85), zwA = kA.clone().multiplyScalar(noc ? 0.5 : 0.9), dach = strop.clone().multiplyScalar(noc ? 0.35 : 0.92);
    for (const s of [-1, 1] as const) { const x = s * (S + G);
      jed([x, Y0, 0], [x, H + G, 0], [x, H + G, D], [x, Y0, D], zw, [s, 0, 0]);
      jed([x + s * 0.004, H * 0.42, 0], [x + s * 0.004, H * 0.56, 0], [x + s * 0.004, H * 0.56, D], [x + s * 0.004, H * 0.42, D], zwA, [s, 0, 0]);
      for (let i = 0; i <= N; i++) { const w = Math.min(D - 0.04, Math.max(0.04, i * seg)); jed([x + s * 0.01, Y0, w - 0.04], [x + s * 0.01, H + G, w - 0.04], [x + s * 0.01, H + G, w + 0.04], [x + s * 0.01, Y0, w + 0.04], ALU.clone().multiplyScalar(noc ? 0.4 : 0.85), [s, 0, 0]); } }
    jed([-S - G, H + G, 0], [S + G, H + G, 0], [S + G, H + G, D], [-S - G, H + G, D], dach, [0, 1, 0]);
    jed([-S - G, Y0, D + 0.01], [S + G, Y0, D + 0.01], [S + G, H + G, D + 0.01], [-S - G, H + G, D + 0.01], zw, [0, 0, 1]);
    jed([-S, Y0, -0.005], [S, Y0, -0.005], [S, 0, -0.005], [-S, 0, -0.005], podest.clone().multiplyScalar(0.7), [0, 0, -1]); // czoło podestu
  } else { // brama wejściowa: dwie rury stelaża wkopane w piasek i belka z płótnem
    for (const s of [-1, 1] as const) { const x = s * S, R = 0.06;
      for (const [n, a, b, c, d] of [[[0, 0, -1], [x - R, -0.5, -R], [x + R, -0.5, -R], [x + R, H, -R], [x - R, H, -R]], [[0, 0, 1], [x - R, -0.5, R], [x + R, -0.5, R], [x + R, H, R], [x - R, H, R]],
        [[-1, 0, 0], [x - R, -0.5, -R], [x - R, -0.5, R], [x - R, H, R], [x - R, H, -R]], [[1, 0, 0], [x + R, -0.5, -R], [x + R, -0.5, R], [x + R, H, R], [x + R, H, -R]]] as number[][][]) jed(a, b, c, d, ALU.clone().multiplyScalar(noc ? 0.5 : 1), n); }
  }
  // portal (oba warianty): rury stelaża wokół wylotu i płótno z napisem nad nim — w stronę boiska (−w)
  const z = -0.02, aluP = ALU.clone().multiplyScalar(noc ? 0.55 : 1.05);
  jed([-S - F, H, z], [S + F, H, z], [S + F, H + F, z], [-S - F, H + F, z], aluP, [0, 0, -1]);
  if (k) { jed([-S - F, -0.3, z], [-S, -0.3, z], [-S, H + F, z], [-S - F, H + F, z], aluP, [0, 0, -1]); jed([S, -0.3, z], [S + F, -0.3, z], [S + F, H + F, z], [S, H + F, z], aluP, [0, 0, -1]); }
  const VAL = 0.55; jed([-S - F, H + F, z], [S + F, H + F, z], [S + F, H + F + VAL, z], [-S - F, H + F + VAL, z], kA.clone().multiplyScalar(noc ? 0.55 : 1), [0, 0, -1]);
  if (!k) jed([-S - F, H + F, z + 0.01], [S + F, H + F, z + 0.01], [S + F, H + F + VAL, z + 0.01], [-S - F, H + F + VAL, z + 0.01], kP.clone().multiplyScalar(noc ? 0.45 : 0.85), [0, 0, 1]); // tył belki bramy
  if (ob.ranga === "pelny") for (const s of [-1, 1] as const) { // pełny tunel (finały, kadra): dwa pionowe banery z płótna przy wylocie — w barwach zawodów (MODEL)
    const u0 = s * (S + F + 0.35), u1 = s * (S + F + 1.05), y0 = -0.4, y1 = H + 0.9, w = -0.35, ja = noc ? 0.55 : 1;
    jed([u0, y0, w], [u1, y0, w], [u1, y1 * 0.55, w], [u0, y1 * 0.55, w], kP.clone().multiplyScalar(ja), [0, 0, -1]);
    jed([u0, y1 * 0.55, w], [u1, y1 * 0.55, w], [u1, y1 * 0.62, w], [u0, y1 * 0.62, w], bialy.clone().multiplyScalar(ja), [0, 0, -1]);
    jed([u0, y1 * 0.62, w], [u1, y1 * 0.62, w], [u1, y1, w], [u0, y1, w], kA.clone().multiplyScalar(ja), [0, 0, -1]);
    jed([u0, y0, w + 0.01], [u1, y0, w + 0.01], [u1, y1, w + 0.01], [u0, y1, w + 0.01], kP.clone().multiplyScalar(ja * 0.7), [0, 0, 1]);
    for (const uu of [u0, u1]) jed([uu - 0.03, y0, w - 0.01], [uu + 0.03, y0, w - 0.01], [uu + 0.03, y1 + 0.05, w - 0.01], [uu - 0.03, y1 + 0.05, w - 0.01], ALU.clone().multiplyScalar(ja), [0, 0, -1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.FrontSide, fog: false }));
  // napis rozgrywek na płótnie nad wylotem (nazwa z danych gry)
  const tex = napisPlotna(op.nazwa.toUpperCase(), kA, kP.clone().multiplyScalar(0.6));
  if (tex) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2 * (S + F) - 0.1, VAL - 0.08), new THREE.MeshBasicMaterial({ map: tex, fog: false, color: noc ? 0x8c8c8c : 0xffffff }));
    pl.position.set(0, H + F + VAL / 2, z - 0.012); pl.rotation.y = Math.PI; pl.name = "przedmecz:tunel-napis"; m.add(pl); }
  if (k && noc) { // poświata świetlówek nocą — ta sama chmura punktów co tunel stadionu
    const pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) pp.set([0, H - 0.08, i * seg + seg / 2], i * 3);
    const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(pp, 3));
    const blask = new THREE.Points(gp, new THREE.PointsMaterial({ map: krazek(0.18), color: new THREE.Color(1, 0.92, 0.78).multiplyScalar(1.3), size: 1.8, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    blask.name = "przedmecz:tunel-blask"; blask.frustumCulled = false; blask.renderOrder = 3; m.add(blask); }
  m.position.set(wx, h0, wz); m.rotation.y = Math.atan2(-kx, -kz);
  m.name = "przedmecz:tunel"; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  if (k) m.userData.korytarz = { S: S + F, H: H + F, dl: D }; // tunelWidoczny / przycinanieKorytarza — jak tunel stadionu
  // mata z wylotu do linii bocznej (osobna siatka w świecie, na piasku areny): rampa z podestu, krawędzie w barwie pasa, piasek na końcu
  const LM = ob.mata ?? 5, MS = 1.2, w0 = k ? 0 : 0.6, mp: number[] = [], mk: number[] = [];
  const yMaty = (u: number, w: number) => { const [x, zz] = swiat(u, w), yt = teren(x, zz) + 0.03; return w >= 0 && k ? h0 : k ? h0 + (yt - h0) * Math.min(1, -w / 1.4) : yt; };
  const kMaty = (u: number, w: number) => { const c = Math.abs(u) > MS - 0.12 ? kA.clone().multiplyScalar(0.8) : podest.clone(); const piach = Math.max(0, Math.min(1, (-w - (LM - 0.9)) / 0.9)); return c.lerp(PIASEK, piach * 0.8); };
  const US = [-MS, -MS + 0.12, 0, MS - 0.12, MS];
  for (let w = w0; w > -LM + 1e-6; w -= 0.25) { const w2 = Math.max(-LM, w - 0.25);
    for (let i = 0; i + 1 < US.length; i++) { const quadM = [[US[i], w], [US[i + 1], w], [US[i + 1], w2], [US[i], w2]].map(([u, ww]) => { const [x, zz] = swiat(u, ww); return { p: [x, yMaty(u, ww), zz], c: kMaty((US[i] + US[i + 1]) / 2, ww) }; });
      for (const j of [0, 2, 1, 0, 3, 2]) { const q = quadM[j]; mp.push(...q.p); mk.push(q.c.r, q.c.g, q.c.b); } } }
  const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(mp, 3)); gm.setAttribute("color", new THREE.Float32BufferAttribute(mk, 3)); gm.computeVertexNormals();
  const mata = new THREE.Mesh(gm, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mata.name = "przedmecz:mata"; mata.receiveShadow = true; mata.frustumCulled = false;
  m.userData.mata = mata;
  // wysokość podłoża dla postaci: na podeście h0, na macie — mata, poza nimi null (piasek — jak w meczu)
  m.userData.podloze = (x: number, zz: number): number | null => { const l = lokal(x, zz);
    if (k && l.w >= 0 && Math.abs(l.u) < S + 0.3) return h0;
    if (l.w < w0 && l.w > -LM && Math.abs(l.u) < MS + 0.2) return yMaty(Math.max(-MS, Math.min(MS, l.u)), l.w);
    return null; };
  return m;
}
