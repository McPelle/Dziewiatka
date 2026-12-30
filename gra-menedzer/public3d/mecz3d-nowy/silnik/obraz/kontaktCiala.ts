// Ciało na podłożu: leżące, ślizgające się i wstające zawsze dotyka murawy, parkietu albo piasku. Klip ma stałą wysokość bioder, a czas wstawania zależy
// od silnika i wzrostu osoby — bez tej poprawki stopy wisiały nad podłożem albo w nim znikały. Najniższy punkt ciała (z grubością: podeszwa, kolano, dłoń,
// łokieć, bark, miednica, plecy, głowa) staje na wysokości podłoża; w locie poprawka tylko podnosi (nic nie wchodzi w ziemię).
// Liczone tylko dla osób w akcji przy ziemi (zwykle 0–3), po mikserze, przed rysowaniem. Przesuwa korzeń rigu, który gra i tak ustawia co klatkę.
import * as THREE from "three";
import { kontakty } from "./kontaktyPodloza";
import { pozaSlizgu } from "./slizg3d";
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
  const r = p.rig; if (!r) return; let s = stany.get(r); const j = r.jednorazowa?.replace(/@.*$/, ""), a = r.jednorazowa ? r.akcje[r.jednorazowa] : undefined, tryb = !j || !a ? 0 : LOT.test(j) ? 2 : j in OD ? (a.time >= OD[j] ? 1 : 2) : 0;
  if (!s) { if (!tryb) return; stany.set(r, (s = { dt: 0.016, po: 0, y: 0, w: 0, tryb: 0, t: 0, zapas: 0 })); const prev = r.poMikserze, st = s; r.poMikserze = (q) => { const g = q.g, t = performance.now() / 1000; st.dt = Math.min(0.1, Math.max(0.001, t - st.t)); st.t = t; if (g && st.tryb) { g.updateMatrixWorld(true); const e = g.matrixWorld.elements; pozaSlizgu(q, st.dt, e[13], Math.hypot(e[4], e[5], e[6]) || 1); } prev?.(q); popraw(q, st); }; /* poza ślizgu, potem wygładzanie sceny, na końcu wysokość — inaczej przy szybkim położeniu się ciało na chwilę wpadało w ziemię */ }
  if (tryb) s.po = 0; else if (s.w > 0.01) s.po += s.dt; // przejście ze wstawania do biegu miesza dwie pozy i bez pilnowania wysokości ciało na chwilę wisiało ok. 20 cm nad podłożem
  s.tryb = tryb || (s.w > 0.01 && s.po < 0.32 ? 1 : 0); s.zapas = GLEBOKOSC[kontakty.nawierzchnia] ?? 0;
}
function popraw(r: Rig, s: Stan) {
  const dt = s.dt; if (!s.tryb && s.w < 0.01) { s.y = 0; s.w = 0; return; }
  s.w += Math.min(1, dt * (s.tryb ? 14 : 9)) * ((s.tryb ? 1 : 0) - s.w); if (!r.g) return; r.g.updateMatrixWorld(true); const e = r.g.matrixWorld.elements, dol = e[13], sk = Math.hypot(e[4], e[5], e[6]) || 1; let min = 9;
  for (const [k, gr] of PUNKTY) { const b = r.kosci[k]; if (b) min = Math.min(min, V.setFromMatrixPosition(b.matrixWorld).y - gr * sk); }
  if (min > 8) return; const luz = min - dol + s.zapas, cel = s.tryb === 2 ? Math.max(0, -luz) : Math.min(0.5, Math.max(-0.7, -luz)); // luz > 0 — wisi, < 0 — wchodzi w podłoże
  s.y += (cel - s.y) * (1 - Math.exp(-dt * (cel > s.y ? 60 : 24))); if (Math.abs(s.y) > statKontaktu.maks) statKontaktu.maks = Math.abs(s.y); statKontaktu.n++;
  r.korzen.position.y += (s.y * s.w) / sk;
  if (r.g.userData.mierz) (r.g.userData.mierz as number[][]).push([s.tryb, min - dol, s.y, s.w]); // pomiar: narzedzia/arkusz.mjs
}
