// 2.4.0: ręce stojącego kibica z bliska. Dłoń dostaje miejsce na ciele TEJ osoby (klatka, pas, kieszeń, biodro, balustrada, telefon), łokieć wychodzi z długości
// ramienia i przedramienia, a na końcu układa się dłoń i palce. WZÓR: galerie kibice.net 1451, 1474 i 1475 (ręce skrzyżowane na piersi, dłonie przed pasem, telefon oburącz przy brzuchu,
// dłoń przy brodzie, ręce opuszczone i w kieszeniach). Udziały: MODEL.
import * as THREE from "three";
import { plaskoNaBiodrze } from "./receNaBiodrach";
import type { Postac } from "./zawodnik3d";

type V3 = [number, number, number];
/** `c` — środek dłoni: x w szerokościach barku (+ ku lewej stronie osoby), y od bioder (0) do barków (1), z w metrach przed tkaniną (`od: "tors"`) albo od osi ciała;
 *  `pal` — dokąd palce, `wsk` — dokąd brzeg dłoni z palcem wskazującym, `lok` — dokąd łokieć, `zg` — zgięcie palców (0 płasko … 1,3 pięść); `m` — y w metrach od podłogi (wzrost 1,79). */
export interface Dlon { c: V3; pal: V3; wsk: V3; lok: V3; zg: number; od?: "tors" | "os"; m?: boolean }
export type Rekwizyt = "telefon" | "kubek";
export interface UkladRak { nazwa: string; p?: Dlon; l?: Dlon; /** dłonie splecione na krzyżu */ plecy?: boolean; tul?: number; nogi?: number; rekwizyt?: Rekwizyt; /** tylko pierwszy rząd za balustradą */ balustrada?: boolean }

export const lustro = (d: Dlon, z: Partial<Dlon> = {}): Dlon => ({ ...d, c: [-d.c[0], d.c[1], d.c[2]], pal: [-d.pal[0], d.pal[1], d.pal[2]], wsk: [-d.wsk[0], d.wsk[1], d.wsk[2]], lok: [-d.lok[0], d.lok[1], d.lok[2]], ...z });
export const LUZNO: Dlon = { c: [-1.3, -0.27, 0.05], pal: [0.05, -1, 0.12], wsk: [0.15, 0.1, 1], lok: [-0.5, 0, -1], zg: 0.42, od: "os" };
export const KIESZEN: Dlon = { c: [-0.78, -0.25, 0.015], pal: [0.12, -1, 0.2], wsk: [0.1, 0.2, 1], lok: [-0.7, 0, -1], zg: 0.2, od: "os" };
export const BIODRO: Dlon = { c: [-0.86, 0.13, 0.05], pal: [0.5, -0.42, 0.75], wsk: [-0.1, 0.9, 0.45], lok: [-1, 0.1, -0.75], zg: 0.25, od: "os" };
export const SPLOT_P: Dlon = { c: [0.06, -0.03, 0.055], pal: [0.72, -0.68, 0.05], wsk: [0.68, 0.7, 0.2], lok: [-0.9, -0.2, -0.4], zg: 0.5, od: "tors" };
/** prawe przedramię na wierzchu, dłoń na lewym ramieniu; lewa dłoń schowana pod prawym */
export const KRZYZ_P: Dlon = { c: [0.78, 0.6, 0.06], pal: [1, 0.22, -0.3], wsk: [-0.2, 1, 0.1], lok: [-0.75, -1, 0.1], zg: 0.45, od: "tors" }, KRZYZ_L: Dlon = { c: [-0.72, 0.52, 0.022], pal: [-1, 0.12, -0.35], wsk: [0.1, 1, 0], lok: [0.75, -1, 0.1], zg: 0.12, od: "tors" };
export const SZAL: Dlon = { c: [-0.24, 0.66, 0.055], pal: [0.75, 0.35, 0.1], wsk: [-0.35, 0.9, 0.2], lok: [-0.8, -1, 0], zg: 1.15, od: "tors" };
export const TEL: Dlon = { c: [-0.16, 0.36, 0.21], pal: [0.82, 0.5, 0.15], wsk: [-0.5, 0.8, 0.3], lok: [-0.7, -1, -0.1], zg: 0.62, od: "tors" };
export const KUBEK: Dlon = { c: [-0.38, 0.5, 0.13], pal: [0.6, 0.08, 0.72], wsk: [0, 1, 0.1], lok: [-0.6, -1, -0.1], zg: 0.8, od: "tors" };
const RURA: Dlon = { c: [-1.15, 1.135, 0.315], pal: [0.25, -0.12, 1], wsk: [1, 0.05, -0.2], lok: [-0.7, -0.3, -0.6], zg: 0.85, od: "os", m: true };

/** Jak stoi widz, który akurat nie dopinguje: osiemnaście osób, każda inaczej — z bliska każda osoba jest w kadrze raz, więc dwie sąsiednie nigdy nie stoją tak samo. */
export const UKLADY_RAK: UkladRak[] = [
  { nazwa: "czyta telefon", p: TEL, l: lustro(TEL, { c: [0.16, 0.31, 0.225] }), rekwizyt: "telefon", nogi: 0.05 },
  { nazwa: "skrzyżowane", p: KRZYZ_P, l: KRZYZ_L, nogi: 0.05 },
  { nazwa: "dłoń na piersi", p: { c: [0.3, 0.72, 0.03], pal: [0.9, 0.4, -0.05], wsk: [-0.4, 0.9, 0], lok: [-0.75, -1, 0], zg: 0.15, od: "tors" }, l: lustro(KIESZEN), nogi: 0.06 },
  { nazwa: "w kieszeniach", p: KIESZEN, l: lustro(KIESZEN), nogi: 0.09 },
  { nazwa: "trzyma końce szalika", p: SZAL, l: lustro(SZAL, { c: [0.24, 0.6, 0.055] }), nogi: 0.03 },
  { nazwa: "splecione przed sobą", p: SPLOT_P, l: lustro(SPLOT_P, { c: [-0.06, -0.01, 0.025] }), nogi: 0.06 },
  { nazwa: "na biodrach", p: BIODRO, l: lustro(BIODRO), nogi: 0.11 },
  { nazwa: "kubek w dłoni", p: KUBEK, l: lustro(KIESZEN), rekwizyt: "kubek", nogi: 0.04 },
  { nazwa: "za plecami", plecy: true, nogi: 0.07 },
  { nazwa: "szalik w jednej dłoni", p: { ...LUZNO, c: [-1.25, -0.24, 0.07] }, l: lustro(SZAL, { c: [0.28, 0.42, 0.05] }), nogi: 0.08 },
  { nazwa: "trzyma się za przedramię", p: { ...LUZNO, c: [-1.02, -0.18, 0.08] }, l: { c: [-1.0, 0.24, 0.035], pal: [-0.95, -0.1, -0.3], wsk: [0.1, 1, 0.1], lok: [0.8, -1, 0], zg: 0.6, od: "tors" }, nogi: 0.04 },
  { nazwa: "jedna w kieszeni", p: KIESZEN, l: lustro(LUZNO), nogi: 0.07 },
  { nazwa: "dłoń przy brodzie", p: { c: [-0.1, 1.22, 0.165], pal: [0.3, 0.9, -0.1], wsk: [0.5, 0.1, -0.85], lok: [-0.5, -1, 0.7], zg: 0.75, od: "os" }, l: { c: [-0.55, 0.45, 0.05], pal: [-1, 0.1, 0], wsk: [0, 1, 0.1], lok: [0.75, -1, 0.1], zg: 0.3, od: "tors" }, nogi: 0.05 },
  { nazwa: "jedna dłoń na balustradzie", p: { ...RURA, c: [-0.95, 1.135, 0.315] }, l: lustro(KIESZEN), tul: 0.06, nogi: 0.07, balustrada: true },
  { nazwa: "skrzyżowane odwrotnie", p: lustro(KRZYZ_L), l: lustro(KRZYZ_P), nogi: 0.08 },
  { nazwa: "opuszczone", p: LUZNO, l: lustro(LUZNO, { c: [1.32, -0.25, 0.02], zg: 0.55 }), nogi: 0.1 },
  { nazwa: "oparty o balustradę", p: RURA, l: lustro(RURA, { c: [1.25, 1.135, 0.315] }), tul: 0.13, nogi: 0.11, balustrada: true },
  { nazwa: "kieszeń i biodro", p: BIODRO, l: lustro(KIESZEN), nogi: 0.08 },
];
/** dwa pierwsze rzędy przy kamerze to ponad dwadzieścia osób: te same układy drugą ręką i dwa nowe */
const druga = (n: string, nazwa: string, nogi: number): UkladRak => { const u = UKLADY_RAK.find((x) => x.nazwa === n)!; return { ...u, nazwa, p: u.l && lustro(u.l), l: u.p && lustro(u.p), nogi }; };
UKLADY_RAK.push(druga("dłoń na piersi", "lewa dłoń na piersi", 0.09), druga("jedna w kieszeni", "lewa w kieszeni", 0.05), druga("dłoń przy brodzie", "lewa dłoń przy brodzie", 0.08), druga("trzyma się za przedramię", "trzyma się za lewe przedramię", 0.07), druga("kieszeń i biodro", "biodro i kieszeń", 0.1), druga("szalik w jednej dłoni", "szalik w prawej dłoni", 0.05),
  { nazwa: "luźno wzdłuż ciała", p: { ...LUZNO, c: [-1.3, -0.23, 0.05] }, l: lustro(LUZNO, { c: [1.24, -0.27, 0.0], zg: 0.5 }), nogi: 0.07 },
  { nazwa: "kciuk za paskiem", p: { ...KIESZEN, c: [-0.62, 0.02, 0.03], pal: [0.35, -0.9, 0.1], wsk: [0.5, 0.3, 0.8], zg: 0.7 }, l: lustro(LUZNO, { c: [1.34, -0.22, 0.06], zg: 0.7 }), nogi: 0.1 });
/** telefon przed twarzą (nagrywa oprawę), ekranem do siebie */
export const NAGRYWA: UkladRak = { nazwa: "nagrywa", p: { ...TEL, c: [-0.16, 1.2, 0.43], od: "os", lok: [-0.8, -1, 0.1] }, l: lustro(TEL, { c: [0.16, 1.16, 0.445], od: "os", lok: [0.8, -1, 0.1] }), rekwizyt: "telefon" };
/** kubek zostaje przy piersi, druga pięść w górze */
export const Z_KUBKIEM: UkladRak = { nazwa: "kubek i pięść", p: KUBEK, l: { c: [1.3, 1.75, 0.12], pal: [-0.1, 1, 0.1], wsk: [-0.3, 0, -1], lok: [1, 0, 0.2], zg: 1.25, od: "os" }, rekwizyt: "kubek" };

// EM1: radość i zawód z bliska — po osiemnaście układów, każda osoba inny (ruch, skoki i kolejność zmian liczy reakcje.reakcjaOsoby)
export const GORA = (x: number, y: number, zg: number, z = 0.1): Dlon => ({ c: [-x, y, z], pal: [0.1, 1, 0.05], wsk: [0.3, 0, -1], lok: [-1, 0.1, 0.1], zg, od: "os" }), NA_GLOWIE: Dlon = { c: [-0.42, 1.53, 0.02], pal: [0.75, 0.62, -0.1], wsk: [0.2, 0.35, 0.9], lok: [-1, 0.25, 0.35], zg: 0.3, od: "os" }, NA_TWARZY: Dlon = { c: [-0.24, 1.3, 0.155], pal: [0.3, 0.95, -0.12], wsk: [0.95, -0.25, 0.1], lok: [-0.55, -1, 0.6], zg: 0.25, od: "os" }, NA_CZOLE: Dlon = { c: [-0.16, 1.46, 0.15], pal: [0.9, 0.38, -0.15], wsk: [-0.35, 0.9, 0.1], lok: [-0.8, -0.7, 0.6], zg: 0.3, od: "os" }, NA_KARKU: Dlon = { c: [-0.28, 1.28, -0.085], pal: [0.8, 0.3, -0.25], wsk: [-0.2, 0.95, 0], lok: [-1, 0.35, 0.3], zg: 0.5, od: "os" }, ROZLOZONE: Dlon = { c: [-1.75, 0.2, 0.25], pal: [-0.5, -0.1, 0.85], wsk: [-0.8, 0.1, -0.5], lok: [-0.3, -1, -0.5], zg: 0.25, od: "os" }, PIESC: Dlon = { c: [-0.55, 0.72, 0.2], pal: [0.25, 0.9, 0.2], wsk: [0.9, -0.2, 0.3], lok: [-0.8, -1, 0], zg: 1.25, od: "tors" }, KLASK: Dlon = { c: [-0.1, 0.72, 0.24], pal: [0.3, 0.8, 0.5], wsk: [-0.1, 0.5, -0.85], lok: [-0.9, -0.8, 0], zg: 0.12, od: "tors" }, KRZYK: Dlon = { c: [-0.34, 1.24, 0.15], pal: [0.35, 0.75, 0.3], wsk: [0.2, 0.2, 0.95], lok: [-0.9, -0.8, 0.3], zg: 0.35, od: "os" }, SASIAD: Dlon = { c: [-2.1, 0.98, 0.02], pal: [-0.85, -0.3, 0.2], wsk: [0.1, 0.2, 1], lok: [-0.3, -1, -0.2], zg: 0.4, od: "os" }, HERB: Dlon = { c: [0.34, 0.68, 0.03], pal: [0.9, 0.35, -0.05], wsk: [-0.4, 0.9, 0], lok: [-0.75, -1, 0], zg: 0.15, od: "tors" }, WSKAZUJE: Dlon = { c: [-0.7, 1.0, 0.52], pal: [0.05, 0.1, 1], wsk: [0.3, 0.95, 0], lok: [-0.7, -1, 0], zg: 0.5, od: "os" };
const p2 = (nazwa: string, p: Dlon, l: Dlon = lustro(p), dod: Partial<UkladRak> = {}): UkladRak => ({ nazwa, p, l, ...dod });
export const RADOSC_RAK: UkladRak[] = [NAGRYWA, p2("obie pięści w górze", GORA(1.15, 1.85, 1.25)), p2("ręce szeroko w górze", GORA(1.55, 1.8, 0.15)), p2("pięść w górze, druga przy piersi", GORA(1.05, 1.92, 1.25), lustro(PIESC)), p2("pięści po bokach głowy", GORA(0.98, 1.58, 1.25)), p2("niedowierza, dłonie na głowie", NA_GLOWIE), p2("obie ręce wysoko, dłonie razem", GORA(0.3, 1.92, 0.3)), p2("pięści wysoko, szeroko", GORA(1.5, 1.82, 1.25)), p2("krzyczy przez dłonie", KRZYK), p2("lewa pięść w górze", PIESC, lustro(GORA(1.1, 1.9, 1.25))), p2("dłoń na herbie, druga w górze", HERB, lustro(GORA(1.3, 1.8, 0.2))), p2("dłonie splecione nad głową", GORA(0.14, 1.95, 0.5)), p2("obejmuje sąsiada, pięść w górze", SASIAD, lustro(GORA(1.0, 1.85, 1.25))), p2("wskazuje na boisko, pięść w górze", WSKAZUJE, lustro(GORA(1.1, 1.88, 1.25))), p2("obie dłonie otwarte w górze", GORA(1.35, 1.75, 0.1)), p2("prawa dłoń otwarta wysoko, lewa pięść", GORA(1.55, 1.7, 0.1), lustro(GORA(1.0, 1.92, 1.25))), p2("klaszcze nad głową", { ...GORA(0.16, 1.75, 0.1), wsk: [-0.1, 0, -1] }), p2("dłoń na głowie, druga w górze", NA_GLOWIE, lustro(GORA(1.2, 1.85, 0.15)))];
export const ZAWOD_RAK: UkladRak[] = [p2("dłonie na głowie", NA_GLOWIE, undefined, { tul: 0.05 }), p2("twarz w dłoniach", NA_TWARZY, undefined, { tul: 0.1 }), p2("na biodrach", BIODRO, undefined, { tul: 0.06 }), p2("dłoń na czole", NA_CZOLE, lustro(LUZNO), { tul: 0.06 }), p2("bezradnie rozłożone ręce", ROZLOZONE), p2("dłonie na karku", NA_KARKU), p2("skrzyżowane", KRZYZ_P, KRZYZ_L, { tul: 0.07 }), p2("dłoń na ustach", { ...NA_TWARZY, c: [-0.06, 1.24, 0.16], pal: [0.9, 0.35, -0.1], wsk: [-0.3, 0.9, 0.1] }, { c: [0.55, 0.45, 0.05], pal: [-1, 0.1, 0], wsk: [0, 1, 0.1], lok: [0.75, -1, 0.1], zg: 0.3, od: "tors" }), p2("w kieszeniach", KIESZEN, undefined, { tul: 0.12 }), p2("lewa dłoń na głowie", LUZNO, lustro(NA_GLOWIE), { tul: 0.05 }), p2("splecione przed sobą", SPLOT_P, lustro(SPLOT_P, { c: [-0.06, -0.01, 0.025] }), { tul: 0.1 }), p2("obejmuje sąsiada", LUZNO, lustro(SASIAD), { tul: 0.05 }), p2("dłoń na karku, druga na biodrze", NA_KARKU, lustro(BIODRO)), p2("twarz w jednej dłoni", { ...NA_TWARZY, c: [-0.06, 1.34, 0.16] }, lustro(KIESZEN), { tul: 0.1 }), p2("powoli bije brawo", KLASK), p2("opuszczone", LUZNO, undefined, { tul: 0.1 }), p2("dłoń na czole, druga na biodrze", lustro(BIODRO, { c: [-0.86, 0.13, 0.05], pal: [0.5, -0.42, 0.75], wsk: [-0.1, 0.9, 0.45], lok: [-1, 0.1, -0.75] }), lustro(NA_CZOLE)), { nazwa: "za plecami", plecy: true, tul: 0.09 }];

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), DLON = 0.088;
function celuj(k: THREE.Object3D, dz: THREE.Object3D, kier: THREE.Vector3): void { k.getWorldPosition(_a); dz.getWorldPosition(_b); _b.sub(_a).normalize(); _q.setFromUnitVectors(_b, kier); k.parent!.getWorldQuaternion(_q2); k.getWorldQuaternion(_q3); k.quaternion.copy(_q2.invert().multiply(_q).multiply(_q3)); k.updateMatrixWorld(true); }
/** przód tkaniny (albo skóry) tułowia w punkcie (x, y) — w tej pozie i na tej osobie */
export function przodTorsu(czesci: THREE.Mesh[]): (x: number, y: number) => number {
  const l: number[] = [], v = new THREE.Vector3(); for (const m of czesci) { const P = m.geometry.getAttribute("position"); for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i)) > 0.2 || P.getY(i) < 0.85 || P.getY(i) > 1.5 || P.getZ(i) < 0) continue; m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); l.push(v.x, v.y, v.z); } }
  return (x, y) => { let z = -9; for (let r = 0.035; z < -8 && r < 0.3; r *= 1.6) for (let i = 0; i < l.length; i += 3) if (Math.abs(l[i] - x) < r && Math.abs(l[i + 1] - y) < r) z = Math.max(z, l[i + 2]); return z < -8 ? 0.1 : z; };
}
/** JL1: o tyle dłoń przy biodrze albo kieszeni leży obok luźnej koszulki [m] (grubość dłoni) */
export const LUZ_BOKU = 0.03;
/** pół szerokości tkaniny tułowia na wysokości y względem osi x0; rękawy i to, co dalej niż 34 cm, nie liczą się */
export function bokTorsu(czesci: THREE.Mesh[]): (x0: number, y: number) => number {
  const l: number[] = [], v = new THREE.Vector3(); for (const m of czesci) { const P = m.geometry.getAttribute("position"); for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i)) > 0.21 || P.getY(i) < 0.75 || P.getY(i) > 1.2) continue; m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); l.push(v.x, v.y); } }
  return (x0, y) => { let r = 0; for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i + 1] - y) < 0.06) r = Math.max(r, Math.min(0.34, Math.abs(l[i] - x0))); return r; };
}
function zegnijPalce(p: Postac, r: 0 | 1, zg: number): void { const d = p.rig?.dlonie; if (!d) return; const b0 = r ? 0 : 15, o = new THREE.Vector3(); for (let f = 0; f <= 4; f++) for (let j = 0; j < 3; j++) { const i = b0 + f * 3 + j; if (!f && !j) { d.k[i].quaternion.copy(d.bind[i]); continue; } o.copy(d.os[b0 + f * 3 + 1]); if (j === 0) o.applyQuaternion(d.bind[b0 + f * 3 + 1]); else if (j === 2) o.applyQuaternion(_q2.copy(d.bind[i]).invert());
  d.k[i].quaternion.copy(d.bind[i]).multiply(_q.setFromAxisAngle(o, (f ? zg * (0.9 + 0.07 * f) : zg * 0.5) * (j === 0 ? 0.95 : j === 1 ? 1.1 : 0.75))); } }

/** Układa ręce po ustawieniu postaci w pozie „stoi”. `k` — skala do wzrostu 1,79 m; `tors` — siatki koszulki albo skóry tułowia; `barki` — zwężenie barków widza (balustrada jest w prawdziwych metrach). */
export function ulozRece(p: Postac, u: UkladRak, k: number, tors: THREE.Mesh[], barki: number, ob?: THREE.Object3D | null): void {
  const rig = p.rig; if (!rig) return; p.g.updateMatrixWorld(true); const K = (n: string) => rig.korzen.getObjectByName(n), mied = K("pelvis"); if (!mied) return; const H = mied.getWorldPosition(new THREE.Vector3()), przod = przodTorsu(tors), bok = bokTorsu(tors), /** dłoń tak daleko przed tkaniną, żeby przedramię (od łokcia przy boku) nie weszło w brzuch po drodze */ nadBrzuchem = (c: THREE.Vector3, str: number, b: number, luz: number): number => { const xl = H.x + str * b * 1.15, z0 = H.z + 0.07; let z = przod(c.x, c.y) + luz; for (let t = 0.35; t < 1; t += 0.1) { const s = przod(xl + (c.x - xl) * t, c.y - 0.02); z = Math.max(z, z0 + (s + Math.min(luz, 0.035) - z0) / t); } return Math.min(z, przod(c.x, c.y) + 0.16); }, srodek: THREE.Vector3[] = [], norm: THREE.Vector3[] = [];
  for (const r of [0, 1] as const) { /* ręka w górze: łopatka i obojczyk idą z nią (ok. jednej trzeciej uniesienia) — bark nie zostaje na dole, a rękaw nie rozciąga boku koszulki */ const d = r ? u.l : u.p, kl = K(`clavicle_${r ? "l" : "r"}`); if (!d || !kl || d.od !== "os") continue; const kat = 0.5 * Math.min(1, Math.max(0, (d.c[1] - 1.15) / 0.75)); if (kat < 0.02) continue; kl.parent!.getWorldQuaternion(_q2); kl.quaternion.premultiply(_q3.copy(_q2).invert().multiply(_q.setFromAxisAngle(_a.set(0, 0, 1), r ? kat : -kat)).multiply(_q2)); kl.updateMatrixWorld(true); }
  for (const r of [0, 1] as const) { const d = r ? u.l : u.p, s = r ? "l" : "r", ra = K(`upperarm_${s}`), pr = K(`lowerarm_${s}`), dl = K(`hand_${s}`), pal = K(`middle_01_${s}`); if (!d || !ra || !pr || !dl || !pal) continue;
    const S = ra.getWorldPosition(new THREE.Vector3()), E0 = pr.getWorldPosition(new THREE.Vector3()), W0 = dl.getWorldPosition(new THREE.Vector3()), b = Math.abs(S.x - H.x), L1 = S.distanceTo(E0), L2 = E0.distanceTo(W0), kd = new THREE.Vector3(...d.pal).normalize(), c = new THREE.Vector3(H.x + d.c[0] * b, d.m ? d.c[1] / k : H.y + d.c[1] * (S.y - H.y), 0); c.z = d.od === "tors" ? nadBrzuchem(c, r ? 1 : -1, b, d.c[2]) : (d.m ? d.c[2] / (k * (1 - (1 - barki) * 0.5)) : H.z + d.c[2]); if (d.od === "os" && !d.m && d.c[1] < 0.5 && d.c[2] > -0.05) { const bk = bok(H.x, c.y); if (bk > 0 && Math.abs(c.x - H.x) < bk + LUZ_BOKU) c.x = H.x + (r ? 1 : -1) * (bk + LUZ_BOKU); } /* JL1: dłoń obok luźnej koszulki, nie pod nią */
    const sk = L1 / 0.28, W = c.clone().addScaledVector(kd, -DLON * Math.min(1.1, sk)).sub(S), L = Math.min(L1 + L2 - 0.004, Math.max(Math.abs(L1 - L2) + 0.01, W.length())), x = (L1 * L1 - L2 * L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); W.normalize(); const lk = new THREE.Vector3(...d.lok); lk.addScaledVector(W, -lk.dot(W)).normalize();
    const E = W.clone().multiplyScalar(x).addScaledVector(lk, h), F = W.clone().multiplyScalar(L).sub(E).normalize(); celuj(ra, pr, E.clone().normalize()); celuj(pr, dl, F); const cel = () => celuj(dl, pal, kd); cel(); plaskoNaBiodrze(pr, dl, kd, cel, new THREE.Vector3(...d.wsk).normalize()); zegnijPalce(p, r, d.zg); rig.korzen.updateMatrixWorld(true);
    const wsk = K(`index_01_${s}`)!.getWorldPosition(new THREE.Vector3()).sub(K(`pinky_01_${s}`)!.getWorldPosition(new THREE.Vector3())).normalize(), n = wsk.clone().cross(pal.getWorldPosition(new THREE.Vector3()).sub(dl.getWorldPosition(new THREE.Vector3()))).normalize(), kc = K(`thumb_02_${s}`); if (kc && kc.getWorldPosition(_a).sub(dl.getWorldPosition(_b)).dot(n) < 0) n.negate(); srodek[r] = dl.getWorldPosition(new THREE.Vector3()).add(pal.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5).addScaledVector(kd, 0.03); norm[r] = n; }
  if (!ob) return; if (!u.rekwizyt || !srodek[0]) { ob.scale.setScalar(1e-3); ob.updateMatrixWorld(true); return; }
  // przedmiot w świecie, potem wpięty w dłoń: telefon ekranem do oczu, między dłońmi; kubek pionowo przy wnętrzu dłoni
  const g = K("head")!.getWorldPosition(new THREE.Vector3()); g.y += 0.07; const M = new THREE.Matrix4(), poz = new THREE.Vector3(), Q = new THREE.Quaternion(), skO = 1 / k;
  if (u.rekwizyt === "telefon") { poz.copy(srodek[0]).addScaledVector(norm[0], 0.022); if (srodek[1]) poz.add(_a.copy(srodek[1]).addScaledVector(norm[1], 0.022)).multiplyScalar(0.5); poz.y += 0.035; const z = g.clone().sub(poz).normalize(), y = new THREE.Vector3(0, 1, 0).addScaledVector(z, -z.y).normalize(); Q.setFromRotationMatrix(M.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }
  else poz.copy(srodek[0]).addScaledVector(norm[0], 0.045);
  M.compose(poz, Q, new THREE.Vector3(skO, skO, skO)); const rodz = ob.parent!; rodz.updateWorldMatrix(true, false); M.premultiply(rodz.matrixWorld.clone().invert()); M.decompose(ob.position, ob.quaternion, ob.scale); ob.updateMatrixWorld(true);
}
