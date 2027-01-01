// Ciało na podłożu: leżące, ślizgające się i wstające zawsze dotyka murawy, parkietu albo piasku. Klip ma stałą wysokość bioder, a czas wstawania zależy
// od silnika i wzrostu osoby — bez tej poprawki stopy wisiały nad podłożem albo w nim znikały. Najniższy punkt ciała (z grubością: podeszwa, kolano, dłoń,
// łokieć, bark, miednica, plecy, głowa) staje na wysokości podłoża; w locie poprawka tylko podnosi (nic nie wchodzi w ziemię).
// Liczone tylko dla osób w akcji przy ziemi (zwykle 0–3), po mikserze, przed rysowaniem. Przesuwa korzeń rigu, który gra i tak ustawia co klatkę.
import * as THREE from "three";
import { kontakty } from "./kontaktyPodloza";
import { pozaSlizgu } from "./slizg3d";
import { celuj, dwieKosci } from "./kosci";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";

/** Kości i odległość ich środka od skóry albo podeszwy [m] — z siatki modelu w pozie spoczynkowej. */
const PUNKTY: readonly [string, number][] = [["ball_l", 0.028], ["ball_r", 0.028], ["foot_l", 0.085], ["foot_r", 0.085], ["calf_l", 0.06], ["calf_r", 0.06], ["pelvis", 0.105], ["spine_03", 0.12], ["head", 0.09], ["hand_l", 0.03], ["hand_r", 0.03], ["lowerarm_l", 0.045], ["lowerarm_r", 0.045], ["upperarm_l", 0.075], ["upperarm_r", 0.075]];
/** Od której sekundy klipu ciało leży albo stoi na podłożu (wcześniej leci albo pada). */
const OD: Record<string, number> = { upadekFaul: 0.5, wslizgBokL: 0.22, wslizgBokP: 0.22, wslizgBlok: 0.3, wslizg: 0.25, wstawanieBrzuch: 0, wstawaniePlecy: 0, lezy: 0.4, lezyBol: 0.2, bramkarzNogaL: 0, bramkarzNogaP: 0, bramkarzGwiazda: 0, bramkarzChwytNiski: 0, radoscSlizgKolana: 0.25, radoscNaKolana: 0.3 };
const LOT = /^(parada|strzalPrzewrotka|rzut)/;

interface Stan { dt: number; /** ile trwa przejście po akcji [s] */ po: number; y: number; w: number; tryb: 0 | 1 | 2; t: number; zapas: number }
const stany = new WeakMap<Rig, Stan>(), V = new THREE.Vector3();
/** Pomiar: ile osób poprawiono w ostatniej klatce i największe przesunięcie [m]. */
export const statKontaktu = { n: 0, maks: 0 };

/** Ile ciało zapada się w podłoże [m]. */
const GLEBOKOSC: Record<string, number> = { piasek: 0.025, bloto: 0.018, snieg: 0.02, trawaMokra: 0.012, trawa: 0.01 };
/** Co klatkę przed policzeniem pozy: czy ta osoba jest teraz w akcji przy ziemi. */
export function kontaktCiala(p: Postac) {
  const r = p.rig; if (!r) return; let s = stany.get(r); const j = r.jednorazowa?.replace(/@.*$/, ""), a = r.jednorazowa ? r.akcje[r.jednorazowa] : undefined, tryb = !j || !a ? 0 : LOT.test(j) ? (a.time >= 1 ? 1 : 2) : j in OD ? (a.time >= OD[j] ? 1 : 2) : 0;
  if (!s) { if (!tryb) return; stany.set(r, (s = { dt: 0.016, po: 0, y: 0, w: 0, tryb: 0, t: 0, zapas: 0 })); const prev = r.poMikserze, st = s; r.poMikserze = (q) => { const g = q.g, t = performance.now() / 1000; st.dt = Math.min(0.1, Math.max(0.001, t - st.t)); st.t = t; if (g && st.tryb) { g.updateMatrixWorld(true); const e = g.matrixWorld.elements; pozaSlizgu(q, st.dt, e[13], Math.hypot(e[4], e[5], e[6]) || 1); } prev?.(q); popraw(q, st); }; /* poza ślizgu, potem wygładzanie sceny, na końcu wysokość — inaczej przy szybkim położeniu się ciało na chwilę wpadało w ziemię */ }
  if (tryb) s.po = 0; else if (s.w > 0.01) s.po += s.dt; // przejście ze wstawania do biegu miesza dwie pozy i bez pilnowania wysokości ciało na chwilę wisiało ok. 20 cm nad podłożem
  s.tryb = tryb || (s.w > 0.01 && s.po < 0.32 ? 1 : 0); s.zapas = GLEBOKOSC[kontakty.nawierzchnia] ?? 0;
}
/** Czy ciało jest teraz w akcji przy ziemi albo w locie (ślizg, upadek, parada, wstawanie). */
export const przyZiemi = (r: Rig): boolean => { const s = stany.get(r); return !!s && (s.tryb !== 0 || s.w > 0.02); };
/** Kość po nazwie: mapa rigu nie ma palców ani czubka stopy — te z drzewa szkieletu (raz na osobę). */
const dodatkowe = new WeakMap<Rig, Record<string, THREE.Object3D | undefined>>();
const kosc = (r: Rig, n: string): THREE.Object3D | undefined => { const k = r.kosci[n]; if (k) return k; let d = dodatkowe.get(r); if (!d) dodatkowe.set(r, (d = {})); if (!(n in d)) d[n] = r.korzen.getObjectByName(n); return d[n]; };
/** O wysokości ciała decydują tułów, kolana i stopy. Dłoń albo stopa poniżej podłoża nie podnosi całego ciała — zgina się ręka albo noga. */
const TULOW = PUNKTY.filter(([k]) => /^(pelvis|spine|head|calf|upperarm)/.test(k)), STOPY = PUNKTY.filter(([k]) => /^(ball|foot)/.test(k)), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), T3 = new THREE.Vector3();
/** Leżący na boku opiera się na biodrze i barku (szerzej niż grubość pleców): odległość osi ciała od podłoża zależy od obrotu tułowia. */
const BOK: Record<string, [string, string, number]> = { pelvis: ["thigh_l", "thigh_r", 0.172], spine_03: ["upperarm_l", "upperarm_r", 0.165] };
const najnizej = (r: Rig, l: readonly [string, number][], sk: number) => { let m = 9; for (const [k, gr0] of l) { const b = kosc(r, k); if (!b) continue; let gr = gr0; const o = BOK[k], p = o && r.kosci[o[0]], q = o && r.kosci[o[1]]; if (o && p && q) { V.setFromMatrixPosition(p.matrixWorld).sub(T1.setFromMatrixPosition(q.matrixWorld)).normalize(); const c = V.y * V.y; gr = Math.sqrt(c * o[2] * o[2] + (1 - c) * gr0 * gr0); } m = Math.min(m, V.setFromMatrixPosition(b.matrixWorld).y - gr * sk); } return m; };
/** Koniec ręki albo nogi, który wszedłby w podłoże, zostaje na nim (staw zgina się w tę samą stronę co dotąd). */
function konczyny(r: Rig, dol: number, sk: number, w: number) {
  for (const n of ["l", "r"] as const) for (const [k1, k2, k3, gr] of [["upperarm_", "lowerarm_", "hand_", 0.032], ["thigh_", "calf_", "foot_", 0.07]] as const) {
    const a = r.kosci[k1 + n], b = r.kosci[k2 + n], c = r.kosci[k3 + n], reka = k3 === "hand_"; if (!a || !b || !c) continue; T1.setFromMatrixPosition(c.matrixWorld); const brak = dol + gr * sk - T1.y;
    if (brak > 0.004 * sk) { T2.setFromMatrixPosition(a.matrixWorld).add(T1).multiplyScalar(-0.5).add(T3.setFromMatrixPosition(b.matrixWorld)); if (T2.lengthSq() < 1e-4) T2.set(0, 1, 0); T2.y += reka ? 0.05 : 0.02; T1.y += brak; dwieKosci(a, b, c, T1, T2, w); }
    const pl = kosc(r, (reka ? "middle_01_" : "ball_") + n); if (!pl) continue; T1.setFromMatrixPosition(c.matrixWorld); T2.setFromMatrixPosition(pl.matrixWorld).sub(T1); const L = T2.length(); if (L < 1e-3) continue; T2.divideScalar(L); // palce i czubek buta: płasko na podłożu, nie w nim
    const naj = (dol + (reka ? 0.03 : 0.014) * sk - T1.y) / (reka ? 0.17 * sk : L + 0.075 * sk); if (T2.y >= naj || naj > 0.9) continue; const y = T2.y + (Math.max(-0.95, naj) - T2.y) * w, h = Math.hypot(T2.x, T2.z), k = Math.sqrt(Math.max(0, 1 - y * y)); if (h < 0.05) { const f = r.g!.rotation.y; T2.set(Math.sin(f) * k, y, Math.cos(f) * k); } else T2.set((T2.x / h) * k, y, (T2.z / h) * k); celuj(c, pl, T2);
  }
}
function popraw(r: Rig, s: Stan) {
  const dt = s.dt; if (!s.tryb && s.w < 0.01) { s.y = 0; s.w = 0; return; }
  s.w += Math.min(1, dt * (s.tryb ? 14 : 9)) * ((s.tryb ? 1 : 0) - s.w); if (!r.g) return; r.g.updateMatrixWorld(true); const e = r.g.matrixWorld.elements, dol = e[13], sk = Math.hypot(e[4], e[5], e[6]) || 1;
  const mT = najnizej(r, TULOW, sk), mN = najnizej(r, STOPY, sk); if (mT > 8) return; const u = Math.min(1, Math.max(0, (mT - mN - 0.1 * sk) / (0.14 * sk))), min = mT + (Math.min(mT, mN) - mT) * u * u * (3 - 2 * u); // stopa trochę niżej niż biodro — to noga się zgina; dużo niżej — ciało stoi na nogach
  const luz = min - dol + s.zapas, cel = s.tryb === 2 ? Math.max(0, -luz) : Math.min(0.5, Math.max(-0.7, -luz)); // luz > 0 — wisi, < 0 — wchodzi w podłoże
  s.y += (cel - s.y) * (1 - Math.exp(-dt * (cel > s.y ? 60 : 34))); if (Math.abs(s.y) > statKontaktu.maks) statKontaktu.maks = Math.abs(s.y); statKontaktu.n++;
  r.korzen.position.y += (s.y * s.w) / sk; r.korzen.updateMatrixWorld(true); konczyny(r, dol - s.zapas * 0.5, sk, Math.min(1, s.w * 1.15));
  if (r.g.userData.mierz) (r.g.userData.mierz as number[][]).push([s.tryb, min - dol, s.y, s.w, najnizej(r, PUNKTY, sk) - dol, V.setFromMatrixPosition(r.kosci.pelvis!.matrixWorld).y - 0.105 * sk - dol]); // pomiar: narzedzia/arkusz.mjs
}
