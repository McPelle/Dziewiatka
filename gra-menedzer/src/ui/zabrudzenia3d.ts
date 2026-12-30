// 2.2.0 UBIÓR (gracz, G4 / LZ1: „strój brudzi się na bieżąco”): zabrudzenie w MIEJSCU KONTAKTU z podłożem i pot osoby — 11 × 11, hala i plaża.
// Kontakt nie jest zgadywany z rodzaju akcji: punkt ciała brudzi się wtedy, gdy w tej klatce naprawdę leży na ziemi (biodro, udo, kolano, łokieć, bark, plecy),
// więc strona i miejsce zawsze zgadzają się z tym, co było widać. Silnik meczu może dołożyć własne zdarzenie tym samym wejściem: zabrudz(rig, część, strona, rodzaj, siła).
// WZÓR: pot — miejsca stałe i rosnące z wysiłkiem, plecy i klatka mocniej niż boki (Smith i Havenith 2011, „Body mapping of sweating patterns in male athletes”,
// Eur. J. Appl. Physiol., doi 10.1007/s00421-010-1744-8 — biegacze); lądowanie bramkarza na biodrze i łokciu (przegląd urazów bramkarzy, mdpi.com/2076-3417/11/10/4669).
// NIEPOTWIERDZONE (MODEL): barwa i wielkość smug, tempo potu, prawdopodobieństwo zmiany koszulki w przerwie.
import * as THREE from "three";
import type { Rig } from "./three/pilkarzModel";
import { czystyStrojLod, plamaNaCiele, plamaNaStrojuLod, potWlosow, przygotujCialo, zmyjKrew } from "./three/brudCiala3d";
import type { RodzajRany } from "../engine/generatorUbioru/krew";
import { dodajPlame, ustawStanStroju, wyczyscPlamy } from "./three/zasoby/tkaniny";

export type CzescBrudu = "biodro" | "udo" | "kolano" | "lydka" | "lokiec" | "bark" | "bok" | "posladek" | "plecy" | "klatka" | "dlon";
export type RodzajBrudu = "trawa" | "bloto" | "piasek";
const KOD: Record<RodzajBrudu, 0 | 1 | 2> = { trawa: 0, bloto: 1, piasek: 2 };
/** Środek i promień plamy w spoczynku modelu (m; strona lewa, prawa — lustro x) oraz materiał stroju. */
const MIEJSCA: Record<CzescBrudu, { p: [number, number, number]; r: number; m: ("kosz" | "spod" | "getry")[] }> = {
  biodro: { p: [0.2, 0.985, 0.0], r: 0.085, m: ["kosz", "spod"] }, udo: { p: [0.215, 0.83, 0.02], r: 0.085, m: ["spod"] }, posladek: { p: [0.1, 0.93, -0.11], r: 0.09, m: ["spod", "kosz"] },
  kolano: { p: [0.158, 0.51, 0.09], r: 0.06, m: ["getry"] }, lydka: { p: [0.225, 0.33, 0.01], r: 0.075, m: ["getry"] }, lokiec: { p: [0.42, 1.29, -0.02], r: 0.06, m: ["kosz"] },
  bark: { p: [0.27, 1.47, 0.0], r: 0.075, m: ["kosz"] }, bok: { p: [0.205, 1.18, 0.03], r: 0.1, m: ["kosz"] }, plecy: { p: [0.09, 1.3, -0.09], r: 0.11, m: ["kosz"] }, klatka: { p: [0.09, 1.27, 0.15], r: 0.1, m: ["kosz"] },
  dlon: { p: [0.605, 1.07, 0.32], r: 0.07, m: [] },
};
/** Części, pod którymi jest goła skóra albo rękawica — ta sama plama trafia też na ciało. */
const NA_CIELE = new Set<CzescBrudu>(["kolano", "lydka", "lokiec", "udo", "dlon"]);
/** Jedno wejście dla silnika, scen i testów: strona 1 — lewa, −1 — prawa. */
export function zabrudz(rig: Rig | undefined, czesc: CzescBrudu, strona: 1 | -1, rodzaj: RodzajBrudu, sila: number): void {
  const st = rig?.stroj, M = MIEJSCA[czesc]; if (!st || !(sila > 0)) return;
  for (const m of M.m) dodajPlame(st[m] as THREE.Material | undefined, { x: M.p[0] * strona, y: M.p[1], z: M.p[2], r: M.r, rodzaj: KOD[rodzaj], sila: Math.min(1, sila) });
  if (M.m.length) plamaNaStrojuLod(rig, { x: M.p[0] * strona, y: M.p[1], z: M.p[2], r: M.r, rodzaj: KOD[rodzaj], sila: Math.min(1, sila) });
  if (NA_CIELE.has(czesc)) plamaNaCiele(rig, { x: M.p[0] * strona, y: M.p[1], z: M.p[2], r: M.r, rodzaj: KOD[rodzaj], sila: Math.min(1, sila) * 0.8 });
}
/** Krwawiąca rana (decyzja: engine/generatorUbioru/krew): strużka od rany w dół i krople na stroju. Każdy uraz inny (ziarno): strona, miejsce, długość, liczba kropel.
 *  Zawodnik po rozcięciu głowy albo łuku wraca w opatrunku (np. opisy: theblaze.com — Pepe 2013; fourfourtwo.com — Butcher 1989). Wymiary: MODEL. */
const RANY: Record<RodzajRany, { cialo: [number, number, number, number]; m: "kosz" | "getry"; stroj: [number, number, number, number] }> = {
  luk: { cialo: [0.05, 1.782, 0.155, 0.0021], m: "kosz", stroj: [0.055, 1.42, 0.12, 0.05] }, glowa: { cialo: [0.035, 1.812, 0.16, 0.0024], m: "kosz", stroj: [0.06, 1.43, 0.11, 0.06] },
  nos: { cialo: [0.008, 1.714, 0.175, 0.0019], m: "kosz", stroj: [0.012, 1.4, 0.13, 0.055] }, warga: { cialo: [0.014, 1.684, 0.165, 0.0015], m: "kosz", stroj: [0.015, 1.42, 0.13, 0.035] },
  kolano: { cialo: [0.158, 0.545, 0.09, 0.0042], m: "getry", stroj: [0.158, 0.44, 0.07, 0.035] },
};
export function krwawi(rig: Rig | undefined, rana: RodzajRany, ziarno = 0.37): void {
  const R = RANY[rana], mat = rig?.stroj?.[R.m] as THREE.Material | undefined; if (!rig) return; const z1 = (ziarno * 7.13) % 1, z2 = (ziarno * 31.7) % 1, z3 = (ziarno * 113.3) % 1, str = rana === "luk" ? 1 /* plaster (maska3d.plasterNaLuku) jest na lewym łuku */ : z1 > 0.5 ? 1 : -1;
  // siatki różnią się między osobami — kropla siada na najbliższym punkcie powierzchni z przodu
  const siatki: Record<string, THREE.BufferAttribute> = {}; rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.lod) siatki[String(m.userData.czesc)] ??= m.geometry.getAttribute("position") as THREE.BufferAttribute; });
  const siada = (cz: string, x: number, y: number, z: number): number => { const q = siatki[cz]; let d = 9e-4, w = z; if (q) for (let i = 0; i < q.count; i++) { if (q.getZ(i) < 0.02) continue; const e = (q.getX(i) - x) ** 2 + (q.getY(i) - y) ** 2 - q.getZ(i) * 0.002; if (e < d) { d = e; w = q.getZ(i); } } return w; };
  { const [x0, y0, z, r] = R.cialo, x = x0 * str + (rana === "nos" ? 0 : (z2 - 0.5) * 0.012), y = y0 + (z3 - 0.5) * 0.01; plamaNaCiele(rig, { x, y, z: siada("Skora", x, y, z), r: r * (0.85 + 0.4 * z2), rodzaj: 3, sila: 1, ziarno: z1, ksztalt: rana === "nos" || rana === "warga" ? 1.25 : 1 }); }
  { const [x0, y0, z, r] = R.stroj, x = x0 * str + (z3 - 0.5) * 0.03, y = y0 + (z2 - 0.5) * 0.06, k = { x, y, z: siada(R.m === "kosz" ? "Koszulka" : "Getry", x, y, z), r: r * (0.8 + 0.5 * z3), rodzaj: 3 as const, sila: 1, ziarno: z2, ksztalt: 2 as const }; dodajPlame(mat, k); plamaNaStrojuLod(rig, k); }
}
/** Opatrzony przy linii: krew zmyta, na stroju ani śladu (IFAB, Przepis 5). */
export function poOpatrzeniu(rig: Rig | undefined): void { zmyjKrew(rig); czystyStrojLod(rig); const st = rig?.stroj; if (st) { wyczyscPlamy(st.kosz as THREE.Material); wyczyscPlamy(st.getry as THREE.Material); } }
export { przygotujCialo, potWlosow };

/** Wysokość kości nad ziemią (m, postać o skali 1), przy której dana część leży na podłożu. */
const PROG = { thigh: 0.17, calf: 0.125, lowerarm: 0.1, upperarm: 0.16, spine_03: 0.19 } as const;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _przod = new THREE.Vector3(), _bok = new THREE.Vector3();
/** Sprawdza, które części leżą na ziemi, i brudzi je. `dt` — czas od poprzedniego sprawdzenia, `ziemia` — wysokość podłoża pod postacią. Zwraca liczbę kontaktów. */
export function kontaktZPodlozem(rig: Rig, rodzaj: RodzajBrudu, sila: number, dt: number, ziemia = 0): number {
  const k = rig.kosci, mied = k.pelvis; if (!mied) return 0; const s = rig.g?.scale.y || 1, y = (b: THREE.Object3D | undefined) => (b ? (_v.setFromMatrixPosition(b.matrixWorld).y - ziemia) / s : 9);
  if (y(mied) > 0.62) return 0; // stoi albo biegnie
  // skąd leży: przód ciała do ziemi / do góry / bok (oś „przód” i „lewo” miednicy w świecie — z pozy spoczynkowej)
  const spocz = rig.korzen.userData.miednicaSpocz as { p: THREE.Vector3; l: THREE.Vector3 } | undefined ?? zapamietaj(rig, mied); mied.getWorldQuaternion(_q); _przod.copy(spocz.p).applyQuaternion(_q); _bok.copy(spocz.l).applyQuaternion(_q);
  const v = Math.min(1, 0.35 + (rig.vOdd ?? 0) * 0.16), ile = sila * v * Math.min(0.25, dt) * 3.2; let n = 0; const z = (c: CzescBrudu, st: 1 | -1, w = 1) => { zabrudz(rig, c, st, rodzaj, ile * w); n++; };
  for (const st of [1, -1] as const) { const l = st > 0 ? "l" : "r", naBoku = _bok.y * st < -0.35;
    if (y(k[`thigh_${l}`]) < PROG.thigh) { if (naBoku) { z("biodro", st); z("udo", st, 0.9); } else if (_przod.y > 0.3) z("posladek", st); else if (_przod.y < -0.3) z("udo", st, 0.5); }
    if (y(k[`calf_${l}`]) < PROG.calf) { if (naBoku) z("lydka", st, 0.8); else if (_przod.y < 0.55) z("kolano", st); else z("lydka", st, 0.5); }
    if (y(k[`lowerarm_${l}`]) < PROG.lowerarm) { z("lokiec", st, 0.8); if (y(k[`hand_${l}`]) < 0.09) z("dlon", st, 0.7); } if (y(k[`upperarm_${l}`]) < PROG.upperarm && Math.abs(_bok.y) > 0.3) { z("bark", st, 0.8); z("bok", st, 0.8); } }
  if (y(k.spine_03) < PROG.spine_03) for (const st of [1, -1] as const) if (_przod.y > 0.6) z("plecy", st, 0.8); else if (_przod.y < -0.6) z("klatka", st, 0.8);
  return n;
}
function zapamietaj(rig: Rig, mied: THREE.Object3D): { p: THREE.Vector3; l: THREE.Vector3 } { // orientacja miednicy w spoczynku szkieletu (macierz wiązania skóry), nie w bieżącej pozie
  let sm: THREE.SkinnedMesh | undefined; rig.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sm && m.isSkinnedMesh) sm = m; }); const i = sm?.skeleton.bones.indexOf(mied as THREE.Bone) ?? -1, q = new THREE.Quaternion();
  if (sm && i >= 0) new THREE.Matrix4().copy(sm.skeleton.boneInverses[i]).invert().decompose(new THREE.Vector3(), q, new THREE.Vector3()); q.invert(); return (rig.korzen.userData.miednicaSpocz = { p: new THREE.Vector3(0, 0, 1).applyQuaternion(q), l: new THREE.Vector3(1, 0, 0).applyQuaternion(q) });
}

/** Ile potu ma koszulka (0..1): czas w TYM komplecie, wysiłek (bramkarz mniej), temperatura i osoba. MODEL. */
export function potOsoby(o: { min: number; odMin: number; dlugosc: number; temp: number; bramkarz: boolean; dna: number }): number {
  const os = 0.75 + ((o.dna >>> 7) % 100) / 100 * 0.55, cieplo = 0.55 + 0.75 * Math.min(1, Math.max(0, (o.temp - 5) / 23)), t = Math.max(0, o.min - o.odMin) / o.dlugosc, rozgrzany = o.odMin > 0.4 * o.dlugosc ? 0.06 : 0; // po przerwie organizm już jest rozgrzany
  return Math.min(1, (rozgrzany + 1.15 * Math.pow(t, 0.75)) * os * cieplo * (o.bramkarz ? 0.5 : 1));
}
/** Zmiana kompletu w przerwie (ten sam numer i nazwisko): dobrowolna — w deszczu i upale częściej, reszta z charakteru osoby. MODEL. */
export const zmieniaWPrzerwie = (o: { dna: number; deszcz: boolean; temp: number }): boolean => ((o.dna >>> 11) % 1000) / 1000 < (o.deszcz ? 0.85 : o.temp >= 25 ? 0.6 : 0.3);
/** Scena otwarta w trakcie meczu: ślady z minut, których nie było widać — stałe dla osoby i liczby minut (średnio jeden upadek na 25 minut). MODEL. */
export function sladyZWczesniej(rig: Rig | undefined, o: { dna: number; minuty: number; bramkarz: boolean; rodzaj: RodzajBrudu }): number {
  const C: CzescBrudu[] = o.bramkarz ? ["biodro", "lokiec", "bark", "bok"] : ["kolano", "biodro", "udo", "lydka"]; let n = 0;
  for (let i = 0; i < 4; i++) { const h = Math.imul((o.dna ^ (i * 40503 + 977)) >>> 0, 2654435761) >>> 0; if (o.minuty < 8 + i * 25 + (h % 1000) / 1000 * 18) break; zabrudz(rig, C[(h >>> 12) % 4], (h >>> 20) & 1 ? 1 : -1, o.rodzaj, 0.3 + ((h >>> 4) % 100) / 250); n++; }
  return n;
}
export function czystyKomplet(rig: Rig | undefined): void { czystyStrojLod(rig); const st = rig?.stroj; if (st) for (const m of [st.kosz, st.spod, st.getry]) wyczyscPlamy(m as THREE.Material | undefined); }
export function ustawPot(rig: Rig | undefined, pot: number): void { const k = rig?.stroj?.kosz as THREE.Material | undefined; if (k) ustawStanStroju(k, { pot }); }
