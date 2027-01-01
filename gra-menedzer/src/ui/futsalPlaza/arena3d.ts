// 2.1.19 (sesja 3) — arena plażowa (stadion tymczasowy): trybuny na rusztowaniu, bandy reklamowe, siatki za bramkami, ławki, tablica,
// niebo i morze. Jedna arena na drużynę → setki wariantów z ziarna (nazwa) i pojemności.
// Wzory / źródła (README — „Arena plażowa”):
//  • 90% aren beach soccera to obiekty tymczasowe; BSWW: ≥ 2000 miejsc na imprezach międzynarodowych (The National, wywiad z Harlequin Arena);
//  • areny: 1600 miejsc (NUSSLI, EBSL Sanxenxo 2016), 2000 (NUSSLI, BSWW Puerto Vallarta 2017), 2820 (Luque 2019), 3500 (Paradise Arena 2024/25);
//  • reklamy pionowe ≥ 1 m od linii bocznych i od siatki bramki; nic nie maluje się na piasku (FIFA Beach Soccer LotG 2024/25, Przepis 1);
//  • siatki ochronne za bramkami, tablica wyników i zegar przy każdym boisku (FIFA Beach Soccer Competition Guide — Advanced);
//  • rząd trybuny ≥ 0,8 m, miejsce ≥ 0,5 m (FIFA Football Stadiums Guidelines 5.2 — dla trybun tymczasowych plażowych brak danych: NIEZWERYFIKOWANE).
// MODEL: przewyższenie rzędu 0,4 m, wysokość siatek za bramkami, wymiary band, stelaż rusztowania (rury Ø48 — typowa rura rusztowaniowa, model),
// rozkład trybun na bokach wg pojemności, kolory.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MIEJSCE, SZ, zbudujTrybuneModulowa } from "../three/trybuny3d";
import { powiesPlotnaFP, type PlotnoFP } from "./flagiKadryFP";
import { zbudujBandy } from "../three/stadion3d";
import { zbudujLawkeRezerwowych, zbudujStanowiskoCzwartego, LAWKA, type UkladLawek } from "../three/lawkaRezerwowych3d";
import { zbudujMaszt } from "../three/maszt3d";
import { teksturaGruntu } from "../three/otoczenie/materialy";
import { planPogodySwiatla, type PlanPogodySwiatla } from "../three/pogodaSwiatlo/plan";
import { koloryNieba } from "../three/pogodaSwiatlo/niebo";
import { rama, obrotBoku, HALA, type Strona } from "./hala3d";
import { materialNawierzchni } from "./nawierzchnia3d";
import type { ProjektAreny } from "./generatorObiektow";
import { MGLA, morze, drzewa, namiot } from "./arenaOtoczenie";
import { tloMiejsca, miejscowoscAreny } from "../mecz2/silnik/obraz/miejsca";
import { tlumFP, miejscaZModulu, type MiejsceKibica } from "./tlumFP";
import { teksturaTablicy } from "./tablicaFP";
import { dodatkiAreny, oslonLawki, planAreny as planUkladu, ustawTablice } from "../mecz2/silnik/obraz/areny";
const materialPlazy = (dl: number, sz: number) => materialNawierzchni("plaza", dl, sz, true);

export const ARENA = { podest: 0.8, wznios: 0.4, odLinii: { bok: 4, koniec: 5 }, banda: { od: 2, wys: 1, dl: 4 } /* od: 2 m — bandy za linią końcową ≥ 1 m od siatki (głęb. 1 m, Przepis 1): odstęp 1,15 m; boczne ≥ 1 m */, siatkaZaBramka: 6, rura: 0.024, rzedyMaks: 14 };

/** Fikcyjna marka na bandę (sylaby — bez istniejących nazw i logo). */
const SYL = ["KOR", "LU", "MA", "VEN", "TA", "RI", "SOL", "NO", "PIA", "BRA", "ZE", "LIN", "MO", "DRA", "KAN", "OLA"];
function marka(r: () => number) { const n = 2 + Math.floor(r() * 2); let s = ""; for (let i = 0; i < n; i++) s += SYL[Math.floor(r() * SYL.length)]; return s + (r() < 0.4 ? [" SPORT", " MORZE", " PLAŻA", " NAPOJE"][Math.floor(r() * 4)] : ""); }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Położenia masztów areny (MODEL): narożniki daleko za kamerą TV (z = S/2 + 32: poza kadrem, cień popołudniowy kończy się przed linią boczną), przy 6 masztach dwa dodatkowe między nimi. */
export const POZ_MASZTOW = (L: number, S: number, n: number): [number, number][] => [[-(L / 2 + 14), S / 2 + 32], [L / 2 + 14, S / 2 + 32], [-L / 4, S / 2 + 34], [L / 4, S / 2 + 34]].slice(0, n >= 6 ? 4 : 2) as [number, number][];

/** Plan pogody i światła areny — ten sam co w Mecz3D (pogodaSwiatlo/plan: słońce z miasta, daty i godziny, zachmurzenie z generatora
 *  pogody). Podgląd obiektu nie zna terminu meczu: lipiec, 17:00 — sezon turniejów plażowych (MODEL). W meczu plan liczy Mecz3D z terminarza. */
export function planAreny(nazwa: string, ziarno: string | undefined, lekka: boolean): PlanPogodySwiatla {
  const miasto = (ziarno ?? "").split("|")[1] || nazwa.replace(/^.* w /, "");
  return planPogodySwiatla({ data: new Date(2026, 6, 15), godz: "17:00", klub: { nazwa, miasto, poziom: 4 }, pogoda: "slonce", lekka });
}

export function zbudujArene(o: { nazwa: string; dl: number; szer: number; pojemnosc: number; zapelnienie?: number; plotna?: PlotnoFP[]; kadry?: Parameters<typeof tlumFP>[7] }, lekka: boolean, wysPiasku: (x: number, z: number) => number, PA?: ProjektAreny): { grupa: THREE.Group; miejsca: number; rzedy: number } {
  const g = new THREE.Group(); g.name = "arenaFP"; const L = o.dl, S = o.szer; const r = los(hash(o.nazwa) ^ 0xbeac);
  const plan = planAreny(o.nazwa, PA?.ziarno, lekka); g.userData.planPogody = plan; // niebo rysuje scena (zbudujNiebo z planu — jak Mecz3D)
  otoczenieAreny(g, o.dl, o.szer, PA, lekka, wysPiasku, plan.slonce.kier, koloryNieba(plan)); g.userData.mgla = MGLA; // perspektywa powietrzna — scene.fog w widoku
  if (!PA || PA.otoczenie.tlo === "morze" || PA.otoczenie.tlo === "promenada") { const zew = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), materialPlazy(600, 60)); zew.rotation.x = -Math.PI / 2; zew.position.set(0, -0.04, -(o.szer / 2 + 20) + 30 - 30 + 0); zew.position.z = -(o.szer / 2 + 20) + 30; zew.name = "plazaDalej"; g.add(zew);
    const za = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), materialPlazy(600, 300)); za.rotation.x = -Math.PI / 2; za.position.set(0, -0.05, -(o.szer / 2 + 20) + 60 + 150); g.add(za); } // plaża poza areną aż do brzegu i za plecami trybun
  // rozkład trybun: N (naprzeciw ławek) → S → końce; rzędy z pojemności. Trybuny — wspólny moduł stadionu (sesja 7: zbudujTrybuneModulowa,
  // rusztowanie z rur, otwarty tył, krzesełka 3D z LOD); tu tylko układ areny (generator), pojemność i barwy.
  const front: Record<Strona, number> = { N: S / 2 + ARENA.odLinii.bok, S: S / 2 + ARENA.odLinii.bok + 2, E: L / 2 + ARENA.odLinii.koniec, W: L / 2 + ARENA.odLinii.koniec };
  const dlBoku: Record<Strona, number> = { N: L + 4, S: L + 4, E: S + 6, W: S + 6 };
  const boki: { st: Strona; rz: number; dl?: number; przes?: number }[] = []; let zostalo = o.pojemnosc;
  const UA = planUkladu(o, PA);
  if (UA) boki.push(...UA.boki);
  else if (PA) PA.trybuny.boki.forEach((st, i) => boki.push({ st, rz: PA.trybuny.rzedy[i] }));
  else for (const st of ["N", "S", "E", "W"] as Strona[]) { if (zostalo <= 0) break; const nr = Math.floor(dlBoku[st] / MIEJSCE) - 4; const rz = Math.max(3, Math.min(ARENA.rzedyMaks, Math.ceil(zostalo / nr))); boki.push({ st, rz }); zostalo -= rz * nr; }
  const P = HALA.krzeselka; const kolM = (PA?.trybuny.kolory ?? [P[Math.floor(r() * P.length)]]).map((c) => new THREE.Color(c).lerp(new THREE.Color(0xd8d8d0), PA?.trybuny.wyblakniecie ?? 0));
  const banerKol = PA?.trybuny.baner ?? [0x0b3d91, 0xd62828, 0x1b998b, 0x222831, 0xf77f00][Math.floor(r() * 5)];
  const mRura = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.35, metalness: 0.85 });
  const miejscaK: MiejsceKibica[] = []; let nMiejsc = 0;
  { let p = o.plotna ?? []; for (const st of ["N", "E", "W"] as Strona[]) if (p.length && boki.some((b) => b.st === st)) p = powiesPlotnaFP(g, p, rama(st, front[st] - 0.1), dlBoku[st] - 1, 1.5, 1); } // mecz kadr: płótna kibiców na froncie trybuny
  for (const b of boki) {
    const t = zbudujTrybuneModulowa({ st: b.st, front: front[b.st], dl: b.dl ?? dlBoku[b.st], rzedy: b.rz, y0: 0.6, krzeselka: UA?.rury ? ["#aeb4b9"] : kolM.map((c) => `#${c.getHexString()}`), wzor: kolM.length > 1 && !UA?.rury ? "sektory" : "jednolity", rusztowanie: true, lekka, ziarno: hash(`${o.nazwa}|${b.st}`) });
    if (b.przes) { t.grupa.position.x += b.przes; for (const a of [t.miejsca.dolne, t.miejsca.gorne]) for (let i = 0; i < a.length; i += 3) a[i] += b.przes; }
    g.add(t.grupa); const mk = miejscaZModulu(t.miejsca); nMiejsc += mk.length; for (const m of mk) miejscaK.push(m);
    if (b.st === "N" && (!UA || (UA.swiatla === "rama" && (b.przes ?? 0) <= 0))) { // naświetlacze na tylnej ramie trybuny naprzeciw kamery (oświetlenie trybun tymczasowych — MODEL): wspólny maszt sesji 7 w skali 1:2
      const bb = new THREE.Box3().setFromObject(t.grupa); const dl = dlBoku.N; const xs = dl < 30 ? [-dl / 4, dl / 4] : [-dl / 3, 0, dl / 3];
      for (const x of xs) { const m = zbudujMaszt(2 * (bb.max.y + 3.5), 1, 3, lekka); m.scale.setScalar(0.5); m.position.set(x, 0, bb.min.z - 0.3); m.rotation.y = Math.atan2(x, bb.min.z); m.name = "naswietlaczRamy"; g.add(m); } }
    if ((UA ? UA.uklad === "zadaszona" : PA?.trybuny.dach) && b.st !== "S") { // trybuna S (strona kamery TV) bez dachu — nad nią podest kamery głównej (dach zasłaniał kadr); zadaszenie trybuny: membrana na kratownicy (NUSSLI — dachy nad trybunami tymczasowymi; kształt MODEL)
      const bb = new THREE.Box3().setFromObject(t.grupa); const f = rama(b.st, front[b.st]); const ry = obrotBoku(b.st); const gl = b.st === "N" ? bb.max.z - bb.min.z : bb.max.x - bb.min.x; const dl = dlBoku[b.st];
      const yD = bb.max.y + 2.6; const gm = new THREE.PlaneGeometry(dl, gl + 1.5, Math.ceil(dl / 0.5), 8); { const ps = gm.attributes.position; const gd = gl + 1.5;
        for (let q = 0; q < ps.count; q++) { const xq = ps.getX(q) + dl / 2, yq = ps.getY(q) / gd; const zw = Math.abs(Math.sin((xq / 6) * Math.PI)) * 0.35 * (1 - 4 * yq * yq) + 0.15 * (1 - 4 * yq * yq); ps.setZ(q, -zw); } gm.computeVertexNormals(); } // membrana napięta między kratownicami co 6 m — zwis (MODEL)
      const dm = new THREE.Mesh(gm, new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.7, side: THREE.DoubleSide })); dm.rotation.set(-Math.PI / 2 + 0.08, 0, 0);
      const gD = new THREE.Group(); gD.rotation.y = ry; gD.position.copy(f(0, gl / 2, yD)); gD.add(dm); g.add(gD);
      const rury: [THREE.Vector3, THREE.Vector3][] = []; for (let t2 = -dl / 2; t2 <= dl / 2 + 1e-6; t2 += 6) rury.push([f(t2, gl + 0.2, 0), f(t2, gl + 0.2, yD + 0.1)]);
      const geo = new THREE.CylinderGeometry(0.06, 0.06, 1, lekka ? 6 : 10); const imR = new THREE.InstancedMesh(geo, mRura, rury.length); const up = new THREE.Vector3(0, 1, 0);
      rury.forEach(([a, c], i) => { const d = c.clone().sub(a); imR.setMatrixAt(i, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1))); });
      imR.name = "slupyDachu"; g.add(imR); }
  }
  if (UA) miejscaK.push(...dodatkiAreny(g, UA, { dl: L, szer: S }, wysPiasku, lekka));
  { const RK = los(hash(o.nazwa) ^ 0x7c1c); const k1 = new THREE.Color().setHSL(RK(), 0.65, 0.42), k2 = RK() < 0.5 ? new THREE.Color(0xf4f4f2) : new THREE.Color().setHSL(RK(), 0.6, 0.3); // kibice — wspólny tłum 3D
    const tl = tlumFP(miejscaK, `${o.nazwa}|arena`, `#${k1.getHexString()}`, `#${k2.getHexString()}`, o.zapelnienie ?? 0.45 + RK() * 0.45, lekka, 0.12, o.kadry); if (tl.siatka) g.add(tl.siatka); g.userData.emocje = tl.emocje; }
  // ławki (strona S, przy strefie zmian — FIFA Beach Soccer LotG, Przepis 3): wiaty wspólnego modułu (sesja 7: zbudujLawkeRezerwowych),
  // 10 miejsc na stronę (MODEL), rząd foteli 2,6 m od linii (przód wiaty 1,35 m — jak bandy ≥ 1 m); bandy stają za wiatami (zZaLawkami) — strefa zmian wolna
  const zL = S / 2 + 2.6; const uL: UkladLawek = { miejsca: 10, naOsobe: 0.58, odLinii: zL - SZ / 2 + LAWKA.zPrzod, x0Gosp: -(4 + 9 * 0.58), x0Gosc: 4 };
  const lawki = ([-1, 1] as const).map((sx) => zbudujLawkeRezerwowych(sx, uL, "#f1f1f1", lekka)); oslonLawki(lawki, UA, lekka); for (const l of lawki) g.add(l);
  const strefa = lawki.map((l) => { l.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(l); return { x0: bb.min.x, x1: bb.max.x, zTyl: bb.max.z }; });
  for (const dx of [-0.6, 0.6]) { const st4 = zbudujStanowiskoCzwartego(lekka, uL); st4.position.set(dx, 0, S / 2 + 1.6); g.add(st4); } // 2.1.26: dwa stanowiska — trzeci sędzia i mierzący czas (Przepis 6) przy wyobrażonej linii środkowej

  // bandy reklamowe ≥ 1 m od linii bocznych (Przepis 1) — wspólne bandy LED stadionu (sesja 7: zbudujBandy, emisja pod bloom, rotacja reklam);
  // marki fikcyjne (bez logo), paleta z generatora
  const barwy = (PA?.otoczenie.bandy ?? [banerKol, 0xf1faee, 0xffd23f, 0x1d3557]).map((c) => `#${new THREE.Color(c).getHexString()}`);
  { const marki = Array.from({ length: 8 }, () => marka(r)); const { g: gB, ledy } = zbudujBandy(marki, typeof document !== "undefined" /* ekran LED to płótno — bez DOM (testy) bez band */, ARENA.banda.od, barwy, undefined, { dl: L, sz: S }, strefa); g.add(gB); g.userData.ledy = ledy; }

  // siatki ochronne za bramkami (słupy + siatka) — wymóg FIFA; wysokość — MODEL
  const mSiatka = (() => { if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.25 });
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.strokeStyle = "rgba(25,25,25,0.85)"; x.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 }); })();
  for (const k of [-1, 1]) { const x = k * (L / 2 + 3.2); const sz = S + 4; const hS = ARENA.siatkaZaBramka;
    const m = mSiatka.clone() as THREE.MeshBasicMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(sz / 0.4, hS / 0.4); m.map.needsUpdate = true; }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(sz, hS), m); pl.position.set(x, hS / 2, 0); pl.rotation.y = Math.PI / 2; g.add(pl);
    for (let z = -sz / 2; z <= sz / 2 + 1e-6; z += sz / 4) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, hS + 0.6, 16), mRura); s.position.set(x, (hS + 0.6) / 2 - 0.5, z); g.add(s); // słup Ø168 (rura konstrukcyjna — MODEL) wkopany w piasek
      const zas = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mRura); zas.position.set(x, hS + 0.1, z); g.add(zas); }
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, sz, 10), mRura); lg.rotation.x = Math.PI / 2; lg.position.set(x, hS, 0); g.add(lg); } // rura górna siatki
  const TB = teksturaTablicy("12:00"); const tw = TB.tex; g.userData.tablica = TB.rysuj;
  const gTab = new THREE.Group(); gTab.name = "tablicaAreny"; g.add(gTab); { const g = gTab;
  const xT = L / 2 + 6, zT = -(S / 2 + 3);
  const tab = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.7, 0.25, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.5 })); tab.position.set(xT, 4.2, zT); tab.rotation.y = -Math.PI / 4; g.add(tab);
  const ekr = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tw ?? undefined, emissiveIntensity: 1.4 })); ekr.position.copy(tab.position).add(new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2).multiplyScalar(0.13)); ekr.rotation.y = -Math.PI / 4; g.add(ekr);
  for (const dx of [-1.5, 1.5]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 12), mRura); s.position.set(xT + dx * Math.SQRT1_2, 1.7, zT + dx * Math.SQRT1_2); g.add(s); }
  } ustawTablice(gTab, UA, L, S, lekka);
  // 2.1.20: akustyka pleneru dla dźwięku meczu (sesja 7: plaza.morze — fale i promenada); tło areny z projektu (generatorObiektow)
  g.userData.akustyka = { plaza: { morze: !PA || PA.otoczenie.tlo === "morze" || PA.otoczenie.tlo === "promenada" }, pojemnosc: nMiejsc, nazwaHali: o.nazwa };
  return { grupa: g, miejsca: nMiejsc, rzedy: boki.reduce((a, b) => a + b.rz, 0) };
}

/** Otoczenie areny: tło (morze z brzegiem / morze z molo / park / jezioro), maszty oświetleniowe, namioty VIP, flagi plażowe, drzewa,
 *  krawędź piaskownicy (deski — FIFA Competition Guide BASIC: drewniana skrzynia na piasek; worki; naturalna plaża). Kształty i liczby — MODEL. */
function otoczenieAreny(g: THREE.Group, L: number, S: number, P: ProjektAreny | undefined, lekka: boolean, wys: (x: number, z: number) => number, kierSlonca: THREE.Vector3, kolNieba: { zenit: THREE.Color; horyzont: THREE.Color }) {
  const O = P?.otoczenie; const tlo = O?.tlo ?? "morze"; let z0 = hash(P?.ziarno ?? "a") | 1; const r = () => { z0 = (Math.imul(z0 ^ (z0 >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z0 >>> 0) % 100000) / 100000; };
  const zBrzeg = -(S / 2 + 20); const kier = kierSlonca; // słońce z planu pogody i światła (odblask na morzu zgodny z niebem)
  if (tlo === "morze" || tlo === "promenada") { morze(g, zBrzeg, kier, lekka, false, kolNieba); 
    drzewa(g, { sosny: 0.85, liczba: lekka ? 24 : 110, rMin: 70, rMax: 150, zMax: 20, ziarno: hash(P?.ziarno ?? "a") ^ 0x7e, lekka }); } // sosny za wydmą (od strony lądu)
  else { // grunt: piasek areny przechodzi miękko (szum, kolory wierzchołków) w trawę; faktura gruntu otoczenia stadionu (sesja 7)
    const R0 = Math.max(L, S) / 2 + 14; const gp = new THREE.PlaneGeometry(700, 700, 280, 280); gp.rotateX(-Math.PI / 2); const ps = gp.attributes.position; const kol = new Float32Array(ps.count * 3);
    const cP = new THREE.Color(0xc9b58c), cT = new THREE.Color(0x5b7a37), cT2 = new THREE.Color(0x7d8f45), c = new THREE.Color();
    const szum = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * 0.5 + Math.sin(z * 0.23 - x * 0.11 + 1.7) * 0.5;
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i); const d = Math.hypot(x / ((L / 2 + 20) / R0), z / ((S / 2 + 20) / R0)); const tr = THREE.MathUtils.smoothstep(d + szum(x, z) * 4, R0, R0 + 9);
      c.copy(cP).lerp(cT, tr).lerp(cT2, tr * (0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.5)) * 0.35); c.toArray(kol, i * 3); ps.setY(i, Math.abs(x) < L / 2 + 3.4 && Math.abs(z) < S / 2 + 3.4 ? -0.6 /* pod boiskiem niżej — nie przebija w dołkach po stopach */ : tlo === "jezioro" && z < zBrzeg - 9 ? -2.5 : Math.min(wys(x, z), -0.03) * (1 - tr) - 0.05 * tr); } // jezioro: grunt schodzi pod wodę za linią brzegu
    gp.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); gp.computeVertexNormals();
    const fG = typeof document !== "undefined" ? teksturaGruntu().clone() : null; if (fG) { fG.repeat.set(700 / 4, 700 / 4); fG.needsUpdate = true; } // faktura gruntu otoczenia stadionu (sesja 7: szum, kępy, ślady), co 4 m
    const grunt = new THREE.Mesh(gp, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: fG ?? undefined })); grunt.position.y = -0.04; grunt.receiveShadow = true; grunt.name = "grunt"; g.add(grunt);
    if (tlo === "jezioro") morze(g, zBrzeg - 8, kier, lekka, true, kolNieba);
    drzewa(g, { sosny: tlo === "park" ? 0.2 : 0.4, liczba: lekka ? 30 : 150, rMin: 85, rMax: 170, zMax: tlo === "jezioro" ? zBrzeg : undefined, ziarno: hash(P?.ziarno ?? "a") ^ 0x7f, lekka }); }
  if (P) tloMiejsca(g, miejscowoscAreny(P.ziarno), { L, S, zBrzeg, lekka, ziarno: P.ziarno });
  // maszty oświetleniowe (4 w narożnikach / 6 z dwoma środkowymi za trybuną naprzeciw kamery)
  // maszty oświetleniowe: tylko po stronie kamery TV (za jej rusztowaniem) — poza kadrem operatora TV i kamery niskiej przy każdej panoramie
  // (sprawdzenie: parytet 100, przegląd kadrów); stronę naprzeciw oświetlają naświetlacze na ramie trybuny N (zbudujArene) — jak na arenach BSWW
  for (const [x, z] of POZ_MASZTOW(L, S, O?.maszty ?? 4)) { const m = zbudujMaszt(20, 3, 4, lekka); m.position.set(x, 0, z); m.rotation.y = Math.atan2(x, z); m.name = "masztAreny"; g.add(m); } // wspólny maszt stadionu (sesja 7)
  for (let i = 0; i < (O?.namioty ?? 0); i++) { const x = (i - ((O?.namioty ?? 1) - 1) / 2) * 6.5, z = S / 2 + 13 + (i % 2) * 1.5; namiot(g, x, wys(x, z), z); }
  const mM = new THREE.MeshStandardMaterial({ color: 0xc3c9ce, roughness: 0.3, metalness: 0.85 });
  for (let i = 0; i < 0; i++) { const x = -L / 2 - 2 + ((i + 0.5) / (O!.flagi)) * (L + 4), z = S / 2 + 6.5; const y0 = wys(x, z); const kol = new THREE.Color().setHSL(r(), 0.7, 0.5);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 3.2); sh.quadraticCurveTo(0.9, 3.4, 0.85, 2.2); sh.quadraticCurveTo(0.8, 0.8, 0, 0.3);
    const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), new THREE.MeshStandardMaterial({ color: kol, roughness: 0.8, side: THREE.DoubleSide })); fl.position.set(x + 0.03, y0 + 0.6, z); g.add(fl);
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 4, 8), mM); dr.position.set(x, y0 + 1.9, z); g.add(dr); }
  // krawędź piaskownicy: deski / worki z piaskiem / naturalna plaża (bez krawędzi)
  const br = P?.piasek.brzeg ?? "plaza"; if (br !== "plaza") { const mB = new THREE.MeshStandardMaterial({ color: br === "drewno" ? 0x9c7a52 : 0xc9b48a, roughness: 0.9 }); const ex = L / 2 + 6, ez = S / 2 + 6;
    for (const [a, b] of [[[-ex, -ez], [ex, -ez]], [[ex, -ez], [ex, ez]], [[ex, ez], [-ex, ez]], [[-ex, ez], [-ex, -ez]]] as [number, number][][]) { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz);
      if (br === "drewno") { const k = new THREE.Mesh(new RoundedBoxGeometry(d, 0.35, 0.05, 2, 0.01), mB); k.position.set((a[0] + b[0]) / 2, 0.08, (a[1] + b[1]) / 2); k.rotation.y = -Math.atan2(dz, dx); g.add(k); }
      else { const n = Math.floor(d / 0.6); const geo = new THREE.SphereGeometry(0.32, 12, 8); geo.scale(1, 0.45, 0.6); const im = new THREE.InstancedMesh(geo, mB, n); const m = new THREE.Matrix4();
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; m.makeRotationY(-Math.atan2(dz, dx) + (r() - 0.5) * 0.2).setPosition(a[0] + dx * t, 0.1, a[1] + dz * t); im.setMatrixAt(i, m); } g.add(im); } } }
}

