// Ludzie od pracy przy boisku widziani z bliska jako pełne postacie: porządkowi, policja, ratownicy, kierownik i sztab na skraju ławki, operatorzy i fotoreporterzy.
// Ten sam ruch, wzrok i mimika co u zawodników: kto ma wolne ręce, stoi, siedzi albo idzie na żywo (ruch/czekanie.ts, ruch/siedzenie.ts, ruch/chod.ts), a kto trzyma sprzęt, zostaje przy nim i rusza głową.
// Dalecy mają to samo w wersji na kartę graficzną (pieczone.ts). Żadnych nowych siatek ani klipów.
import * as THREE from "three";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { Los } from "../ruch/skladacz";
import { sytuacjaMeczu } from "../ruch/czekanie";
import { wzrokLudzi } from "./pieczone";
import { zyjTwarz } from "./twarze3d";
import { obokZPoz, stoiObok, type Lawka } from "./warstwaPoz";

/** Co otoczenie wie o osobie (src/ui/three/otoczenieNowejSceny). */
export interface OpisSluzby { i: number; siedzi?: boolean; sd?: "dom" | "gosc"; foto?: boolean; bebni?: boolean; prowadzi?: boolean; prowadziGosci?: boolean; y0?: number; pozaS?: string }
interface Stan { p: Postac; id: string; /** patrzy na trybunę, na boisko tylko zerka */ pilnuje: boolean; /** ręce na sprzęcie: poza z klipu i ręce sceny zostają */ sprzet: boolean; operator: boolean; sd: -1 | 0 | 1; lawka?: Lawka; los: Los; x: number; z: number; v: number; /** punkt na trybunie, na który patrzy, i dokąd wzrok właśnie idzie */ punkt: THREE.Vector3; cel: THREE.Vector3; nast: number; t: number; zerka: boolean }
const stany = new WeakMap<Postac, Stan>(), K = new THREE.Vector3(), V = new THREE.Vector3();

function nowy(p: Postac, o: OpisSluzby): Stan {
  const rola = String((p.g.userData.ubiorOsoby as { rola?: string } | undefined)?.rola ?? p.g.userData.obsluga ?? (o.sd ? "sztab" : "")), id = `${rola || "sluzba"}-${o.i}`, los = new Los(`${sytuacjaMeczu.los}|sluzba|${id}`), operator = rola === "operator";
  const s: Stan = { p, id, operator, pilnuje: /steward|porzadk|ochrona|policj/.test(rola), sprzet: operator || !!(o.foto || o.bebni || o.prowadzi || o.prowadziGosci) || rola === "fotoreporter" || !!p.g.getObjectByName("tarczaPrewencji"), sd: o.sd ? (o.sd === "dom" ? 0 : 1) : -1, los, x: p.g.position.x, z: p.g.position.z, v: 0, punkt: new THREE.Vector3(), cel: new THREE.Vector3(), nast: 0, t: los.n() * 5, zerka: false };
  if (o.siedzi && !s.sprzet) s.lawka = { l: 0.62, p: 0.62 }; p.g.userData.podloze3d = (o.y0 ?? 0) / (p.g.scale.y || 1); stany.set(p, s); return s;
}
/** Porządkowy przegląda trybunę przed sobą: co kilka sekund inne miejsce, wzrok idzie tam płynnie. */
function trybuna(s: Stan, dt: number): THREE.Vector3 {
  const g = s.p.g.position, a = s.p.g.rotation.y; if (s.t > s.nast || s.punkt.lengthSq() === 0) { const k = a + s.los.od(-0.85, 0.85), d = s.los.od(7, 22), pierwszy = s.punkt.lengthSq() === 0; s.nast = s.t + s.los.od(1.6, 6); s.cel.set(g.x + Math.sin(k) * d, g.y + s.los.od(1.2, 2.2 + d * 0.28), g.z + Math.cos(k) * d); if (pierwszy) s.punkt.copy(s.cel); }
  return s.punkt.lerp(s.cel, 1 - Math.exp(-dt / 0.35));
}
/** Co klatkę dla osoby, która ma pełną postać. Zwraca true, gdy jej ruch na tę klatkę jest gotowy; false — za daleko albo poza kadrem i wystarczy zwykła pętla otoczenia. */
export function zyjSluzba(p: Postac, o: OpisSluzby, dt: number, kam: THREE.Vector3, kamera?: THREE.Camera): boolean {
  const g = p.g, r = p.rig; if (!r || !g.visible || (g.userData.lodAkt as number | undefined) === 2) return false; const s = stany.get(p) ?? nowy(p, o), dx = g.position.x - s.x, dz = g.position.z - s.z, v = dt > 0 ? Math.min(9, Math.hypot(dx, dz) / dt) : 0; s.x = g.position.x; s.z = g.position.z; s.v += (v - s.v) * (1 - Math.exp(-dt / 0.12)); s.t += dt;
  V.copy(g.position).sub(kam); const d = V.length(); if (d > 24 || (kamera && d > 4 && V.dot(kamera.getWorldDirection(K)) < 0.55 * d)) return false;
  if (s.sprzet) { /* ręce na kamerze, aparacie, bębnie: operator co jakiś czas zerka znad wizjera na grę */
    if (s.t > s.nast) { s.zerka = !s.zerka && s.operator && s.los.n() < 0.55; s.nast = s.t + (s.zerka ? s.los.od(0.8, 2.2) : s.los.od(3, 9)); } r.patrz = s.zerka && wzrokLudzi.jest ? wzrokLudzi.pilka : undefined; if (o.siedzi) { p.poza = (o.pozaS ?? "siedzi") as Postac["poza"]; p.pozaT = 1; } else if (g.userData.postawa) { p.poza = g.userData.postawa as Postac["poza"]; p.pozaT = 1; }
  } else if (s.v > 0.3 && !s.lawka) obokZPoz(p, null, s.v, dt, undefined, true); // idzie albo biegnie do zajścia
  else { if (s.lawka) { p.poza = (o.pozaS ?? "siedzi") as Postac["poza"]; p.pozaT = 1; } const q = stoiObok(p, s.id, s.sd >= 0 ? "sztab" : "media", s.sd, undefined, s.lawka); if (s.pilnuje) { const S = q.syt as { widzi: readonly string[] }; if (S.widzi[0] !== "pilka" || S.widzi[1] !== "kolega") { S.widzi = ["pilka", "kolega"]; q.patrz = (n) => (n === "kolega" && wzrokLudzi.jest ? [wzrokLudzi.pilka.x, wzrokLudzi.pilka.y, wzrokLudzi.pilka.z] : null); } } obokZPoz(p, q, 0, dt, s.pilnuje ? trybuna(s, dt) : undefined); }
  zyjTwarz(p, { id: s.id, rola: "sztab", sd: s.sd, zmecz: 0 }); animuj(p, s.sprzet || s.lawka ? 0 : s.v, dt); if (o.y0) g.position.y = o.y0; return true;
}
