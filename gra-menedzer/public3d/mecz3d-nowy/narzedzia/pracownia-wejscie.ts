// Pracownia ruchu na prawdziwych postaciach: wkładana do otwartego meczu (pracownia.mjs), przejmuje ciało wybranych ludzi i układa je w zadanej chwili ruchu. Każde włożenie zastępuje poprzednie, więc po zmianie w silnik/ruch nie trzeba budować gry.
import * as THREE from "three";
import { CialoPoz, pustaPoza } from "../silnik/ruch/cialoPoz";
import { poza } from "../silnik/ruch/pozy";
import { obraz } from "./ruchy-do-pokazania";
import { powierzchniaOsoby } from "../silnik/obraz/powierzchniaOsoby";

interface Rig0 { korzen: THREE.Object3D; kosci: Record<string, THREE.Bone>; poMikserze?: (r: Rig0) => void; __baza?: ((r: Rig0) => void) | null }
interface Os { id: string; g: THREE.Group; rig: Rig0; wzrost: number; waga: number; bmi: number; br: boolean }
const okno = window as unknown as { __rdzen: { narz: { postacie: Map<string, { g: THREE.Group; rig?: Rig0 }>; sedziowie3d?: Map<string, { g: THREE.Group; rig?: Rig0 }>; kamera?: unknown } }; __boisko: { g: { po: Map<string, { br: boolean }> } }; __prac?: unknown };
const W = pustaPoza(), stan = new Map<string, { co: string; t: number; c: CialoPoz }>();
/** ludzie na scenie z budową: do wyboru niskiego, wysokiego, szczupłego i krępego */
export function ludzie(): Os[] { const w: Os[] = []; for (const [id, p] of [...okno.__rdzen.narz.postacie, ...(okno.__rdzen.narz.sedziowie3d ?? [])]) { const b = (p.g.userData.sylwetka as { budowa?: { wzrost: number; waga: number; bmi: number } } | undefined)?.budowa; if (p.rig) w.push({ id, g: p.g, rig: p.rig, wzrost: b?.wzrost ?? 0, waga: b?.waga ?? 0, bmi: b?.bmi ?? 0, br: !!okno.__boisko.g.po.get(id)?.br }); } return w; }
export function wybierz(kto: string): string { const L = ludzie().filter((q) => !q.br && q.wzrost), naj = (f: (o: Os) => number) => [...L].sort((a, b) => f(a) - f(b))[0].id; return kto === "niski" ? naj((q) => q.wzrost) : kto === "wysoki" ? naj((q) => -q.wzrost) : kto === "szczuply" ? naj((q) => q.bmi) : kto === "krepy" ? naj((q) => -q.bmi) : /^\d+$/.test(kto) ? L[Number(kto) % L.length].id : kto; }
const osoba = (id: string) => okno.__rdzen.narz.postacie.get(id) ?? okno.__rdzen.narz.sedziowie3d?.get(id);
export function ustaw(id: string, co: string, t: number): string {
  const p = osoba(id), r = p?.rig; if (!p || !r) return "brak osoby"; let s = stan.get(id); if (!s) { const c = new CialoPoz(r as never, powierzchniaOsoby(r as never)); stan.set(id, (s = { co: "", t: 0, c })); if (r.__baza === undefined) r.__baza = r.poMikserze ?? null; const st = s, baza = r.__baza; r.poMikserze = (q) => { baza?.(q); if (st.co) uloz(st, p.g); }; }
  let op = ""; if (s.co !== co) { s.co = co; op = obraz(co).przygotuj?.(s.c) ?? ""; } s.t = t; return op;
}
function uloz(s: { co: string; t: number; c: CialoPoz }, g: THREE.Group): void { const o = obraz(s.co), r = o.ruch; g.updateWorldMatrix(true, false); s.c.rig.korzen.updateWorldMatrix(true, false); s.c.uloz(poza(r, s.t, W), { ruch: r, t: s.t, gdzie: (n, out) => { const p = n === "pilka" && o.pilka?.(s.t) ? o.pilka(s.t)! : o.gdzie?.[n]; return p ? out.set(p[0], p[1], p[2]) : null; } }); }
export function pusc(id: string): void { const s = stan.get(id); if (s) s.co = ""; }
/** kamera dookoła osoby: kąt od jej przodu [°], odległość, wysokość [m] i wysokość celu */
export function kamera(id: string, kat: number, odl: number, wys: number, cel: number, fov: number): void { const g = osoba(id)!.g, a = g.rotation.y + (kat * Math.PI) / 180, m = new THREE.Vector3(); (osoba(id)!.rig!.kosci.pelvis ?? g).getWorldPosition(m); okno.__rdzen.narz.kamera = { poz: [m.x + Math.sin(a) * odl, wys, m.z + Math.cos(a) * odl], cel: [m.x, cel, m.z], fov }; }
export const dlugosc = (co: string): number => obraz(co).ruch.T;
okno.__prac = { ludzie: () => ludzie().map((q) => ({ id: q.id, wzrost: q.wzrost, waga: q.waga, bmi: +q.bmi.toFixed(1), br: q.br })), wybierz, ustaw, pusc, kamera, dlugosc };
