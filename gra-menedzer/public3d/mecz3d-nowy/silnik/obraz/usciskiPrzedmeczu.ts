// Uściski przed pierwszym gwizdkiem: goście przechodzą wzdłuż szeregu sędziów i gospodarzy, sędzia wita obu kapitanów, a po wyborze stron kapitanowie podają sobie ręce.
// Miejsca i czas daje plan przedmeczu gry (przedmecz/plan.ts, realizm3d/losowanie3d.ts) — tu dochodzą tylko dłonie, spojrzenia i przejście gości.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { PlanPrzedmeczu } from "../../../../src/ui/mecz3d/przedmecz/plan";
import { PodaniaRak, type OsobaUscisku, type UsciskOsoby } from "../podanieReki";
import { uscisk } from "./uscisk3d";

const wzrok = new WeakMap<Postac, THREE.Vector3>();
/** Dłoń i spojrzenie osoby na tę klatkę; bez uścisku głowa wraca do ruchu z klipu. */
function pokaz(p: Postac, q: UsciskOsoby | null): void {
  uscisk(p, q?.d); const r = p.rig; if (!r) return; if (q) { let v = wzrok.get(p); if (!v) wzrok.set(p, (v = new THREE.Vector3())); r.patrz = v.set(...q.patrzy); p.g.userData.wzrokUscisku = true; } else if (p.g.userData.wzrokUscisku) { r.patrz = undefined; r.priorytet = undefined; p.g.userData.wzrokUscisku = false; }
}
const osoba = (id: string, p: Postac): OsobaUscisku => ({ id, sk: p.g.scale.y || 1, poz: () => [p.g.position.x, p.g.position.z] });

// ——— losowanie stron ———
type Kto = "S" | "dom" | "gosc";
/** koniec ceremonii [s]: po wyborze stron zostaje czas na prawdziwy uścisk kapitanów */ export const KONIEC_LOSOWANIA = 8.9;
let L: { R: PodaniaRak; t: number; o: Partial<Record<Kto, OsobaUscisku>>; sa: boolean } | null = null;
export function usciskiLosowania(p: Postac, kto: Kto, t: number, id?: string): void {
  if (!L || t < L.t - 0.3) L = { R: new PodaniaRak(), t, o: {}, sa: false }; L.t = t; L.o[kto] ??= osoba(id ?? kto, p); const { S, dom, gosc } = L.o;
  if (!L.sa && S && dom && gosc) { L.sa = true; L.R.dodaj(S, dom, 0.05, 1.5, { oficjalnie: true, krotko: true }); L.R.dodaj(S, gosc, 1.1, 1.5, { oficjalnie: true, krotko: true }); L.R.dodaj(dom, gosc, 6.95, 2.1, { oficjalnie: true }); }
  L.R.krok(t, 0); const o = L.o[kto]; pokaz(p, o && t < KONIEC_LOSOWANIA ? L.R.dane(o.id, t) : null);
}
/** Sędzia obraca się do tego, z kim się wita; potem przodem do kamery. */
export const obrotSedziego = (t: number): number => (t < 1.15 ? -0.95 : t < 2.35 ? 0.95 : 0);
/** Kapitan patrzy na sędziego, gdy ten do niego podchodzi z ręką. */
export const witaSedziego = (sd: "dom" | "gosc", t: number): boolean => (sd === "dom" ? t < 1.3 : t >= 0.9 && t < 2.4);

// ——— drużyny przed meczem ———
/** czas ujęcia [s] i jednego kroku kolejki: uścisk, potem przejście do następnej osoby */ export const CZAS_POWITANIA = 6.4; const KROK = 1.28, PRZEJSCIE = 0.42;
interface Miejsce { x: number; z: number; ry: number; v: number; naMiejscu: boolean }
let P: { plan: PlanPrzedmeczu; R: PodaniaRak; t: number; o: Map<string, OsobaUscisku>; nr: number } | null = null;
/** Goście idą w kolejce wzdłuż szeregu: każdy stoi naprzeciw innej osoby i wszyscy podają ręce w tym samym rytmie. */
export function powitanieDruzyn(p: PlanPrzedmeczu, t: number, postac: (id: string) => Postac | undefined): ((id: string) => Miejsce | null) | null {
  const uj = p.ujecia.find((u) => (u.rodzaj as string) === "podanie"); if (!uj || t < uj.od || t >= uj.do) { if (P) { for (const id of P.o.keys()) { const c = postac(id); if (c) pokaz(c, null); } P = null; } return null; }
  if (!P || P.plan !== p || t < P.t - 0.3) P = { plan: p, R: new PodaniaRak(), t, o: new Map(), nr: -1 }; P.t = t; const S = P, u = t - uj.od, zS = p.ob.zSzeregu, os = (id: string) => { let o = S.o.get(id); if (!o) { const c = postac(id); if (!c) return null; S.o.set(id, (o = osoba(id, c))); } return o; };
  const w = p.uczestnicy.filter((q) => q.rola !== "dziecko" && !q.rezerwowy), goscie = w.filter((q) => q.kol === 1), stoja = w.filter((q) => q.kol !== 1).map((q) => ({ id: q.id, x: q.droga[q.droga.length - 1][0] })).sort((a, b) => b.x - a.x), n = stoja.length, od = Math.max(1, Math.min(n - 1, Math.round(n * 0.4)));
  const k = Math.floor(u / KROK), r = u - k * KROK, idzie = Math.max(0, (r - (KROK - PRZEJSCIE)) / PRZEJSCIE), gl = idzie * idzie * (3 - 2 * idzie), xP = (j: number) => (j < 0 ? stoja[0].x - j * 0.95 : j >= n ? stoja[n - 1].x - (j - n + 1) * 0.95 : stoja[j].x);
  if (S.nr !== k) { S.nr = k; goscie.forEach((q, i) => { const j = od + k - i, d = stoja[j], a = os(q.id), b = d && os(d.id); if (a && b) S.R.dodaj(a, b, t, KROK, { oficjalnie: true, krotko: true }); }); }
  S.R.krok(t, 0); const m = new Map<string, Miejsce>(); goscie.forEach((q, i) => { const j = od + k - i, x = xP(j) + (xP(j + 1) - xP(j)) * gl; m.set(q.id, { x, z: zS + 0.9 + 0.12 * Math.sin(Math.PI * gl), ry: Math.PI + 0.95 * Math.sin(Math.PI * Math.min(1, idzie * 1.15)), v: idzie > 0 ? 1.9 : 0, naMiejscu: false }); });
  return (id) => { const c = postac(id); if (c) pokaz(c, S.R.dane(id, t)); return m.get(id) ?? null; };
}
/** Kamera powitania: z boku kolejki, na wysokości klatki piersiowej — widać dłonie i twarze gospodarzy. */
export function kadrPowitania(p: PlanPrzedmeczu, k: number): { poz: [number, number, number]; cel: [number, number, number]; fov: number } {
  const zS = p.ob.zSzeregu, x = p.szereg.xMin * (0.42 + 0.1 * k); return { poz: [x + 3.6, 1.52, zS + 2.5], cel: [x - 0.4, 1.2, zS + 0.4], fov: 33 };
}
