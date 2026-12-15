// Tester silnika ruchu 1.7 (src/ui/three/ruch3d/sterowanie.ts) — bez przeglądarki: fizyka biegu zawodnika między celami z symulacji.
//   npx tsx scripts/silnik-ruchu/tester.ts
// Sprawdza: strefę martwą (drobne korekty celu nie wprawiają w ruch), dobieg bez przestrzelenia i bez pełzania, granice
// przyspieszenia/hamowania (człowiek ~6–9 m/s²), promień skrętu w sprincie, prędkość kątową ciała, bieg tyłem przodem do piłki
// bez migotania trybu, niezależność od kroku czasu (30 i 60 kl./s); pęd we wślizgu i upadku (pedCiala); wspólny moduł obu karier
// (sledzenie: tryb menedżera i tryb zawodnika); na modelu z gry: lustrzane klipy = odbicie postaci, dopasowanie ruchu, warstwa górna.
import { krokRuchu, kierunekLokalny, nowyStanRuchu, obrotCiala, type OpcjeRuchu } from "../../src/ui/three/ruch3d/sterowanie";
import { krokPedu, nowyPed } from "../../src/ui/three/ruch3d/pedCiala";
import { ustawSledzonego, sledzony, rejestrujStan, stanZawodnika, sterowanieZewnetrzne, celZewnetrzny, wyczyscSledzenie } from "../../src/ui/three/ruch3d/sledzenie";
import { lustrzanyKlip, lustrzanaNazwa, ustawSzkieletWzorcowy } from "../../src/ui/three/ruch3d/lustroKlipow";
import { cechyRigu, najlepszaChwila, wybierzWariant } from "../../src/ui/three/ruch3d/dopasowanieRuchu";
import { animujModel, stylZDna, type Rig } from "../../src/ui/three/pilkarzModel";
import { PILKARZ_GLB } from "../../src/ui/three/modelPilkarza";
import { wczytajGlb } from "./glbNode";
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import fs from "node:fs";
import path from "node:path";

let bledy = 0;
const ok = (w: boolean, opis: string, x?: unknown) => { console.log(`${w ? "OK  " : "BŁĄD"} ${opis}${x !== undefined ? ` — ${typeof x === "number" ? x.toFixed(3) : JSON.stringify(x)}` : ""}`); if (!w) bledy++; };

/** Symulacja: zawodnik w (x,z) biegnie do celu (funkcja czasu), patrzy na piłkę w `pilka`. */
function symuluj(cel: (t: number) => [number, number], T: number, dt: number, o: Partial<OpcjeRuchu> = {}, pilka: [number, number] = [0, 30]) {
  const s = nowyStanRuchu(0); let x = 0, z = 0, vpx = 0, vpz = 0, maxA = 0, maxV = 0, maxOm = 0, droga = 0, zmianyTrybu = 0, tryb = 1;
  const slad: { t: number; x: number; z: number; v: number; kat: number; patrzy: number }[] = [];
  for (let t = 0; t < T; t += dt) {
    const [cx, cz] = cel(t);
    const op: OpcjeRuchu = { vmax: 8, patrz: Math.atan2(pilka[0] - x, pilka[1] - z), tylem: true, ...o };
    const d = krokRuchu(s, cx - x, cz - z, dt, op); x += d.x; z += d.z; droga += Math.hypot(d.x, d.z);
    const om = obrotCiala(s, dt, op);
    const a = Math.hypot(s.vx - vpx, s.vz - vpz) / dt; vpx = s.vx; vpz = s.vz;
    if (t > dt) maxA = Math.max(maxA, a); maxV = Math.max(maxV, Math.hypot(s.vx, s.vz)); maxOm = Math.max(maxOm, Math.abs(om));
    const tr = s.patrzy > 0.5 ? 1 : 0; if (tr !== tryb) { zmianyTrybu++; tryb = tr; }
    slad.push({ t, x, z, v: Math.hypot(s.vx, s.vz), kat: s.kat, patrzy: s.patrzy });
  }
  return { s, x, z, maxA, maxV, maxOm, droga, zmianyTrybu, slad };
}

// 1. strefa martwa: blok przesuwa cel o 0,3 m tam i z powrotem — zawodnik stoi (dawniej pełzał 0,2–0,5 m/s)
{ const r = symuluj((t) => [Math.sin(t * 0.8) * 0.3, 0], 10, 1 / 30); ok(r.droga < 0.05, "drobne korekty celu (±0,3 m) nie wprawiają w ruch, droga [m]", r.droga); }
// 2. dobieg 20 m: bez przestrzelenia, zatrzymanie blisko celu, czas realny (sprint ~3–4 s), przyspieszenie ludzkie
for (const fps of [30, 60]) {
  const r = symuluj(() => [0, 20], 6, 1 / fps);
  ok(Math.abs(r.z - 20) < 0.15 && r.z <= 20.02, `dobieg 20 m (${fps} kl./s): staje przy celu, pozycja`, r.z);
  ok(r.s.ruch === false && Math.hypot(r.s.vx, r.s.vz) < 0.05, `dobieg 20 m (${fps} kl./s): stoi po dobiegu, v`, Math.hypot(r.s.vx, r.s.vz));
  const t20 = r.slad.find((p) => p.z > 19.5)?.t ?? 99; ok(t20 > 2.6 && t20 < 4.6, `czas dobiegu 20 m (${fps} kl./s) [s]`, t20);
  ok(r.maxA < 9.5, `maks. przyspieszenie/hamowanie (${fps} kl./s) [m/s²]`, r.maxA);
}
// 3. wolne dojście 1,5 m: krótki trucht, bez pełzania (koniec ruchu w < 2 s)
{ const r = symuluj(() => [0, 1.5], 4, 1 / 30); const tStop = r.slad.find((p) => p.t > 0.3 && p.v < 0.05)?.t ?? 99; ok(tStop < 2.2, "dojście 1,5 m kończy się zdecydowanie [s]", tStop); }
// 4. zawrócenie w sprincie: cel nagle za plecami — hamowanie i łuk, bez skoku prędkości
{ const r = symuluj((t) => (t < 3 ? [0, 60] : [0, -20]), 7, 1 / 30); ok(r.maxA < 9.5, "zawrócenie w sprincie: przyspieszenie [m/s²]", r.maxA); ok(r.maxV <= 8.01, "prędkość ≤ vmax", r.maxV); }
// 5. skręt 90° w sprincie: przyspieszenie dośrodkowe v²/R ≤ ~8 m/s² (sprinter nie skręca w miejscu — hamuje i skręca łukiem)
{ const r = symuluj((t) => (t < 2.5 ? [0, 100] : [100, 12]), 5, 1 / 30);
  const sl = r.slad.filter((p) => p.t > 2.4 && p.t < 4); let maxAc = 0;
  for (let i = 1; i < sl.length - 1; i++) { const a = sl[i - 1], b = sl[i], c = sl[i + 1]; const k1 = Math.atan2(b.x - a.x, b.z - a.z), k2 = Math.atan2(c.x - b.x, c.z - b.z); const dk = Math.abs(Math.atan2(Math.sin(k2 - k1), Math.cos(k2 - k1))); const ds = Math.hypot(c.x - b.x, c.z - b.z); if (dk > 1e-4 && ds > 0.05) maxAc = Math.max(maxAc, b.v * b.v / (ds / dk)); }
  ok(maxAc < 8.5, "skręt 90° w sprincie: maks. przyspieszenie dośrodkowe [m/s²]", maxAc); }
// 6. prędkość kątowa ciała: stojący obraca się do piłki ≤ 7,5 rad/s, bez przestrzelenia
{ const s = nowyStanRuchu(0); let maxOm = 0, prz = 0; for (let i = 0; i < 90; i++) { const om = obrotCiala(s, 1 / 30, { vmax: 8, patrz: 2.5 }); maxOm = Math.max(maxOm, Math.abs(om)); prz = Math.max(prz, s.kat - 2.5); }
  ok(maxOm <= 7.51, "obrót w miejscu: maks. prędkość kątowa [rad/s]", maxOm); ok(prz < 0.05, "obrót bez przestrzelenia [rad]", prz); ok(Math.abs(s.kat - 2.5) < 0.01, "obrót dochodzi do celu", s.kat); }
// 7. obrońca cofa się (piłka przed nim, cel za plecami) — bieg tyłem przodem do piłki, tryb bez migotania
{ const r = symuluj((t) => [Math.sin(t * 1.7) * 0.4, -1 - t * 2.2], 4, 1 / 30, {}, [0, 25]);
  const k = kierunekLokalny(r.s); ok(r.s.patrzy > 0.9 && k.przod < -0.5, "cofanie: przodem do piłki, ruch do tyłu (przód)", k.przod); ok(r.zmianyTrybu <= 1, "cofanie: tryb ciała bez migotania (zmiany)", r.zmianyTrybu); }
// 8. sprint do przodu z piłką za plecami: przodem do kierunku biegu
{ const r = symuluj(() => [0, 40], 3, 1 / 30, {}, [0, -20]); ok(r.s.patrzy < 0.1 && kierunekLokalny(r.s).przod > 0.95, "sprint od piłki: przodem do biegu", r.s.patrzy); }
// 9. bezwładność: ciężki zawodnik rozpędza się wolniej
{ const a = symuluj(() => [0, 30], 1.2, 1 / 30), b = symuluj(() => [0, 30], 1.2, 1 / 30, { bezwl: 1.5 }); ok(b.z < a.z * 0.9, "ciężki (bezwł. 1,5) wolniej rusza: droga po 1,2 s [m]", b.z); }
// 10. akcja nogą w biegu (podanie): ciało zwalnia do ~1,6 m/s w < 0,45 s (bez „łyżew” pod stojącym klipem), hamowanie ≤ 14 m/s²
{ const s0 = nowyStanRuchu(0); s0.vz = 7; s0.ruch = true; let t = 0, z = 0;
  for (; t < 1; t += 1 / 30) { const d = krokRuchu(s0, 0, 40 - z, 1 / 30, { vmax: 8, patrz: 0, akcja: 1.6 }); z += d.z; if (Math.hypot(s0.vx, s0.vz) <= 1.65) break; }
  ok(t < 0.45, "podanie w biegu: zwolnienie 7 → 1,6 m/s [s]", t); }
// 11. pauza (dt = 0): brak ruchu
{ const s = nowyStanRuchu(0); s.vx = 3; const d = krokRuchu(s, 0, 10, 0, { vmax: 8, patrz: 0 }); ok(d.x === 0 && d.z === 0, "pauza: bez przesunięcia"); }

// 12. pęd całego ciała (ruch3d/pedCiala): wślizg z 7 m/s — ślizg 3–7 m, w fazie wstawania stoi; upadek z 6 m/s — 0,8–2 m
{ const p = nowyPed("wslizg", 0, 7, 0); let z = 0, vWst = 0; for (let t = 0; t < 1.3; t += 1 / 30) { z += krokPedu(p, 1 / 30, 1.3)[1]; if (t > 1.3 * 0.8) vWst = Math.max(vWst, p.v); }
  ok(z > 3 && z < 7, "wślizg z 7 m/s: długość ślizgu [m]", z); ok(vWst < 0.3, "wślizg: wstawanie bez jazdy po trawie, v [m/s]", vWst);
  const u = nowyPed("upadek", 6, 0, 0); let x = 0; for (let t = 0; t < 1.2; t += 1 / 30) x += krokPedu(u, 1 / 30)[0]; ok(x > 0.8 && x < 2, "upadek z 6 m/s: przesunięcie z pędem [m]", x); ok(u.v === 0, "upadek: na końcu leży bez ruchu");
  const s0 = nowyPed("wslizg", 0, 0, Math.PI / 2); let d = 0; for (let t = 0; t < 1.3; t += 1 / 30) d += krokPedu(s0, 1 / 30, 1.3)[0]; ok(d > 1, "wślizg z miejsca: wybicie w stronę ciała [m]", d); }
// 13. wspólny moduł obu karier (ruch3d/sledzenie): tryb menedżera (nikt nie śledzony, cel z symulacji) i tryb zawodnika
//     (śledzony + cel od gracza) — ta sama fizyka biegu; po oddaniu sterowania zawodnik wraca do celu z symulacji
{
  wyczyscSledzenie();
  const krokMeczu = (id: string, s: ReturnType<typeof nowyStanRuchu>, poz: { x: number; z: number }, celSym: { x: number; z: number }) => {
    const c = celZewnetrzny(id) ?? celSym; const d = krokRuchu(s, c.x - poz.x, c.z - poz.z, 1 / 30, { vmax: 8, patrz: 0 }); poz.x += d.x; poz.z += d.z; obrotCiala(s, 1 / 30, { vmax: 8, patrz: 0 }); rejestrujStan(id, poz.x, poz.z, s);
  };
  // tryb menedżera
  const sA = nowyStanRuchu(0), pA = { x: 0, z: 0 }; for (let i = 0; i < 150; i++) krokMeczu("z1", sA, pA, { x: 0, z: 15 });
  ok(sledzony() === null && Math.abs(pA.z - 15) < 0.2, "tryb menedżera: bez śledzenia, zawodnik dobiega do celu z symulacji [m]", pA.z);
  ok(stanZawodnika("z1")?.z === pA.z, "tryb menedżera: stan zawodnika dostępny dla kamery");
  // tryb zawodnika: ten sam zawodnik, sterowanie gracza w bok
  ustawSledzonego("z1"); sterowanieZewnetrzne("z1", { x: 10, z: 15 });
  for (let i = 0; i < 150; i++) krokMeczu("z1", sA, pA, { x: 0, z: 15 });
  ok(sledzony() === "z1" && Math.abs(pA.x - 10) < 0.2, "tryb zawodnika: zawodnik idzie do celu gracza [m]", pA.x);
  const sB = nowyStanRuchu(0), pB = { x: 0, z: 0 }, sC = nowyStanRuchu(0), pC = { x: 0, z: 0 }; sterowanieZewnetrzne("z2", { x: 0, z: 15 });
  let maxR = 0; for (let i = 0; i < 90; i++) { krokMeczu("z2", sB, pB, { x: 99, z: 99 }); krokMeczu("z3", sC, pC, { x: 0, z: 15 }); maxR = Math.max(maxR, Math.hypot(pB.x - pC.x, pB.z - pC.z)); }
  ok(maxR < 1e-9, "jeden silnik: ruch sterowany przez gracza = ruch z symulacji przy tym samym celu (różnica [m])", maxR);
  sterowanieZewnetrzne("z1", null); for (let i = 0; i < 150; i++) krokMeczu("z1", sA, pA, { x: 0, z: 15 });
  ok(Math.abs(pA.x) < 0.2, "oddanie sterowania: zawodnik wraca do celu z symulacji [m]", pA.x);
  wyczyscSledzenie(); ok(sledzony() === null && !stanZawodnika("z1") && !celZewnetrzny("z2"), "po meczu: śledzenie wyczyszczone");
}

// —— na prawdziwym modelu (GLB z gry): lustrzane klipy, dopasowanie ruchu, warstwa górna, akcje animujModel
(async () => {
  const g = await wczytajGlb(PILKARZ_GLB); ustawSzkieletWzorcowy(g.scene);
  const mod = await import("../../src/ui/three/zasoby/ruchStudioKlipy");
  const bin = fs.readFileSync(path.resolve(__dirname, "../../public3d", mod.RUCH_STUDIO_PLIK.replace(/^3d\//, "")));
  const studio: THREE.AnimationClip[] = await new Promise((okk, zle) => new GLTFLoader().parse(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), "", (x) => okk(x.animations), zle));
  // 14. lustro klipu = odbicie postaci (stawy co do milimetra) dla wszystkich klipów gry i studia
  let maxB = 0, n = 0, gorszy = "";
  const A = SkeletonUtils.clone(g.scene), B = SkeletonUtils.clone(g.scene); A.scale.x = -1;
  const kosciA: THREE.Object3D[] = []; A.traverse((o) => { if ((o as THREE.Bone).isBone) kosciA.push(o); }); const kosciB = kosciA.map((o) => B.getObjectByName(lustrzanaNazwa(o.name))!);
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  for (const clip of [...g.animations, ...studio]) {
    const lc = lustrzanyKlip(clip); if (!lc) { ok(false, "brak lustra " + clip.name); continue; } n++;
    const ma = new THREE.AnimationMixer(A), mb = new THREE.AnimationMixer(B); ma.clipAction(clip).play(); mb.clipAction(lc).play();
    for (let t = 0; t <= clip.duration; t += Math.max(0.1, clip.duration / 8)) { ma.setTime(t); mb.setTime(t); A.updateMatrixWorld(true); B.updateMatrixWorld(true);
      for (let i = 0; i < kosciA.length; i++) { const d = kosciA[i].getWorldPosition(va).distanceTo(kosciB[i].getWorldPosition(vb)); if (d > maxB) { maxB = d; gorszy = clip.name; } } }
    ma.stopAllAction(); mb.stopAllAction(); ma.uncacheRoot(A); mb.uncacheRoot(B);
  }
  ok(maxB < 0.002, `lustrzane klipy (${n}): stawy jak w odbiciu postaci, maks. różnica [m] (${gorszy || "—"})`, maxB);
  // 15. dopasowanie ruchu: poza truchtu odnajduje własną fazę; krótkie podanie w biegu — wariant nogi (klip / lustro) i chwila startu
  //     bliższe obecnej pozie niż zawsze ta sama noga od t = 0
  { const tr = g.animations.find((c) => c.name === "trucht")!, pod = g.animations.find((c) => c.name === "podanie")!, podL = lustrzanyKlip(pod)!;
    const R = SkeletonUtils.clone(g.scene), mx = new THREE.AnimationMixer(R), a = mx.clipAction(tr); a.play();
    let d0 = 0, d1 = 0, k = 0, lewa = 0, samo = 0;
    for (let f = 0; f < 1; f += 0.05) { mx.setTime(f * tr.duration); const c = cechyRigu(R)!; d0 += najlepszaChwila(pod, c, 0, 0)![1];
      const w = wybierzWariant([pod, podL], c, 0, 0.15, 0.6)!; d1 += w.d; if (w.i) lewa++; k++;
      const s = najlepszaChwila(tr, c)!; samo = Math.max(samo, Math.min(Math.abs(s[0] - f * tr.duration), tr.duration - Math.abs(s[0] - f * tr.duration))); }
    ok(samo < 0.05, "dopasowanie: poza truchtu odnajduje własną fazę klipu (błąd [s])", samo);
    ok(d1 < d0 * 0.9 && lewa > 0 && lewa < k, `dopasowanie: podanie w biegu bliżej pozy (śr. odległość cech ${(d0 / k).toFixed(2)} → ${(d1 / k).toFixed(2)}, lewą nogą w ${lewa}/${k} faz)`, d1 / d0); }
  // 16. animujModel: lewonożny strzela lustrzanym KLIPEM (postać nie jest odbita), warstwa górna nie rusza nóg
  { const rig = (dna: number) => { const korzen = SkeletonUtils.clone(g.scene), gg = new THREE.Group(); gg.add(korzen); const mixer = new THREE.AnimationMixer(korzen), akcje: Record<string, THREE.AnimationAction> = {};
      for (const c of g.animations) { const a = mixer.clipAction(c); akcje[c.name] = a; if (!/^(trucht|sprint|stoi|chod|radosc|biegTylem|krokBoczny|sprintLuk|bramkarzGotowy)/.test(c.name) || c.name === "radoscKolana") { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
      for (const nn of ["stoi", "chod", "trucht", "sprint", "biegTylem"]) { akcje[nn].play(); akcje[nn].setEffectiveWeight(nn === "stoi" ? 1 : 0); akcje[nn].timeScale = 0; }
      return { korzen, mixer, akcje, lustro: false, kosci: {}, ost: 0, tempo: 1, postawa: [], g: gg, gen: true, faza: 0, styl: { ...stylZDna(dna), lewonozny: false, cieszynka: 2 } } as unknown as Rig; };
    const L = rig(11); L.styl!.lewonozny = true; animujModel(L, "strzal", 0, 1 / 30);
    ok(L.jednorazowa === "strzal@lustro" && L.korzen.scale.x === 1, "lewonożny: lustrzany klip strzału, postać bez odbicia (numer na plecach czytelny)", L.jednorazowa);
    for (let i = 0; i < 5; i++) { animujModel(L, "strzal", 0, 1 / 30); L.mixer.update(1 / 30); }
    ok(L.jednorazowa === "strzal@lustro" && L.akcje["strzal@lustro"].time > 0.1, "lewonożny: lustrzany strzał trwa (bez restartu klipu co klatkę) [s]", L.akcje["strzal@lustro"].time);
    const Q = rig(15); Q.g!.userData.obieNogi = true; let wyb = ""; const tr = Q.akcje.trucht; Q.akcje.stoi.setEffectiveWeight(0); tr.setEffectiveWeight(1);
    for (const f of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) { for (const nn of ["stoi", "chod", "trucht", "sprint", "biegTylem"]) { const a = Q.akcje[nn]; a.stopFading(); a.enabled = true; a.play(); a.setEffectiveWeight(nn === "trucht" ? 1 : 0); } tr.time = f * tr.getClip().duration; Q.mixer.update(0); Q.jednorazowa = undefined; animujModel(Q, "podanie", 4, 1 / 30); const j0 = Q.jednorazowa; for (let i = 0; i < 6; i++) { animujModel(Q, "podanie", 4, 1 / 30); Q.mixer.update(1 / 30); } if (Q.jednorazowa !== j0) wyb = "restart"; else if (!wyb.includes(j0!)) wyb += j0 + " "; Q.akcje[j0!].stop(); }
    ok(!wyb.includes("restart") && wyb.includes("podanie@lustro") && /podanie(?!@)/.test(wyb), "krótkie podanie w biegu: obie nogi wg fazy kroku, wariant stały do końca akcji", wyb.trim());
    const P = rig(12); animujModel(P, "strzal", 0, 1 / 30); ok(P.jednorazowa === "strzal", "prawonożny: zwykły klip strzału");
    const X = rig(13), Y = rig(13);
    for (let i = 0; i < 40; i++) { for (const r of [X, Y]) { if (r === X) r.gornaPoza = "radosc"; animujModel(r, "bieg", 4, 1 / 30); r.faza = (i * 0.04) % 1; for (const nn of ["chod", "trucht", "sprint"]) r.akcje[nn].time = r.faza * r.akcje[nn].getClip().duration; r.mixer.update(1 / 30); } }
    let dN = 0, dG = 0; for (const nn of ["thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r", "pelvis"]) dN = Math.max(dN, X.korzen.getObjectByName(nn)!.quaternion.angleTo(Y.korzen.getObjectByName(nn)!.quaternion));
    for (const nn of ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"]) dG = Math.max(dG, X.korzen.getObjectByName(nn)!.quaternion.angleTo(Y.korzen.getObjectByName(nn)!.quaternion));
    ok(dN < 2e-3 && dG > 0.3, `cieszynka w biegu (warstwa górna): nogi jak w biegu (${dN.toExponential(1)} rad), ręce w cieszynce [rad]`, dG);
    X.gornaPoza = undefined; for (let i = 0; i < 30; i++) { animujModel(X, "bieg", 4, 1 / 30); X.mixer.update(1 / 30); } ok(!X.gornaKlip, "warstwa górna wygasa, gdy scena jej nie ustawia");
    const K = rig(14); for (let i = 0; i < 5; i++) { animujModel(K, "przyjecieKlatka", 5, 1 / 30); K.mixer.update(1 / 30); } ok(!K.jednorazowa && K.gornaKlip === "przyjecieKlatka@gora", "przyjęcie klatką w biegu: tylko górna połowa, nogi biegną", K.gornaKlip); }
  console.log(bledy ? `\n${bledy} błędów` : "\nwszystko OK");
  process.exit(bledy ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
