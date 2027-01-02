// Wymiana koszulek po końcowym gwizdku (G123). Kto z kim i kiedy: silnik/przerwy.ts (poMeczu); wygląd (zwisająca koszulka, warstwa spodnia, koszulka na ramieniu): src/ui/three/koszulkaWRece.ts.
// Po kolei: uścisk dłoni i objęcie, każdy zdejmuje swoją i trzyma ją w prawej dłoni, podają sobie nawzajem (prawa jednego → lewa drugiego), rozchodzą się z koszulką rywala. Po cięciu obrazu część ma ją
// przewieszoną przez ramię albo na sobie. Płynność: kroje i siatki powstają w krokach w czasie uścisku dłoni, a zdjęcie i podanie tylko je przepina.
import * as THREE from "three";
import { gestZgiety, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { koszulkaDoReki, koszulkaNaRamie, odlozKoszulke, podKoszulkaOsoby, przygotujTors, REKA_Z_KOSZULKA, zalozKoszulke, zalozKoszulkeRywala, zdejmijKoszulke, zmiecieOsoby, type SposobWymiany, type WarunkiWymiany } from "../../../../src/ui/three/koszulkaWRece";
import { zacisnijDlon } from "../../../../src/ui/three/srodkiPirotechniczne3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { koszulkaPodWierzchem } from "../../../../src/ui/three/sprzet3d";
import { geometriaOdziezyKroki, teksturaOwlosieniaKroki, ubierzPodKoszulkeKroki } from "./osobyKroki";
import { zKarty } from "./naKarcie";
import { oddechKroku, odlozKroj, poCzekaniu, poKolei } from "./szybkieWczytanie";

/** `zdj` — od kiedy pierwszy i drugi ma swoją koszulkę w dłoni, `pod` — kiedy podają je sobie, `potem` — od kiedy każdy ma koszulkę rywala na swój sposób (`jak`). */
export interface ParaKoszulek { a: string; b: string; zdj: readonly [number, number]; pod: number; potem: number; jak: readonly [SposobWymiany, SposobWymiany] }
interface Stan { etap: 0 | 1 | 2 | 3; /** do którego etapu wszystko jest policzone: przebieranie nie wyprzedza przygotowania, więc nigdy nie liczy się w klatce (na wolniejszym telefonie koszulka zmieni się chwilę później) */ wolno: 0 | 1 | 2 | 3; /** to, co jest pod koszulką, policzone wcześniej — przy zdjęciu tylko pokazane */ pokaz?: () => void; /** lewa dłoń już trzyma materiał koszulki rywala */ chwyta?: boolean; ziarno: number; palce?: Rig["poMikserze"]; swoja?: THREE.Mesh | null; rywala?: THREE.Mesh | null }
interface Solo { id: string; p: Postac; s: Stan; oddaj?: () => void }
const ziarnoOsoby = (id: string): number => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
/** Ułożenie koszulki w dłoni z cech osoby, ale zawsze za kołnierz albo bark: chwycona w połowie zwisa o połowę krócej i obok koszulki rywala wyglądała jak zbita w bryłę. */
const zaKolnierz = (z: number): number => { for (let i = 0; i < 40 && zmiecieOsoby(z).chwyt === "srodek"; i++) z = Math.imul(z ^ (z >>> 13), 0x5bd1e995) + 7 >>> 0; return z; };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), M1 = new THREE.Matrix4(), OSY = new THREE.Vector3(0, 1, 0);
/** środek pięści (jak w koszulkaWRece): nadgarstek i nasada środkowego palca */ const piesc = (p: Postac, reka: 0 | 1, out: THREE.Vector3) => { const d = p.rig?.kosci[reka ? "hand_l" : "hand_r"]; if (!d) return false; const s = d.children.find((x) => /middle_01/.test(x.name)) ?? d; d.getWorldPosition(out); return !!out.lerp(s.getWorldPosition(_b), 0.92); }, obrot = (p: Postac) => _e.setFromQuaternion(p.g.getWorldQuaternion(_q)).y;
/** Koszulka przechodzi z pięści dającego do ręki, która już trzyma materiał: przez 0,3 s jedzie do niej razem z obrotem, zamiast przeskoczyć. */
function przejmij(m: THREE.Mesh, p: Postac, q: Postac): void {
  const od = new THREE.Vector3(), tu = new THREE.Vector3(); if (!piesc(q, 0, od) || !piesc(p, 1, tu) || od.distanceTo(tu) > 0.6) return; const roz = od.sub(tu), t0 = performance.now() / 1000; let kat = obrot(q) + 1.25 - (obrot(p) - 1.25); kat = Math.atan2(Math.sin(kat), Math.cos(kat)); const licz = m.updateMatrixWorld.bind(m);
  m.updateMatrixWorld = (w?: boolean) => { licz(w); const u = 1 - Math.min(1, (performance.now() / 1000 - t0) / 0.32); if (u <= 0) { m.updateMatrixWorld = licz; return; } const k = u * u * (3 - 2 * u); _a.setFromMatrixPosition(m.matrixWorld); m.matrixWorld.setPosition(0, 0, 0).premultiply(M1.makeRotationAxis(OSY, kat * k)).setPosition(_a.addScaledVector(roz, k)); };
}

export class WymianaKoszulek {
  private stan = new Map<string, Stan>();
  constructor(private war: WarunkiWymiany, private skompiluj?: (o: THREE.Object3D) => Promise<unknown> | undefined) {}
  /** Co klatkę po końcowym gwizdku. `dlonie` — dłonie prowadzone przez scenkę mają pierwszeństwo przed ułożeniem ręki z koszulką. */
  klatka(pary: readonly ParaKoszulek[], t: number, postac: (id: string) => Postac | undefined, dlonie: (id: string) => { l?: unknown; r?: unknown } | null): void {
    for (const k of pary) {
      const A = postac(k.a), B = postac(k.b); if (!A?.rig || !B?.rig) continue; const para = `${k.a}|${k.b}`; if (!this.zPamieci.has(para)) this.zPamieci.set(para, zKarty([A.g, B.g])); else if (this.stan.get(k.a)?.etap === 3 && this.stan.get(k.b)?.etap === 3) { const w = this.zPamieci.get(para)!; this.zPamieci.set(para, Promise.resolve(() => undefined)); void w.then((f) => f()); }
      /* zdjęcie koszulki podmieniło siatki dalszych planów: nowe też przychodzą zawczasu, zanim ktoś założy koszulkę rywala */ else if (t > k.potem - 1.6 && !this.drugie.has(para)) { this.drugie.add(para); const w = this.zPamieci.get(para)!; this.zPamieci.set(para, w.then(async (f) => { const g = await zKarty([A.g, B.g]); return () => { f(); g(); }; })); }
      for (const [id, p, q, zdj, jak] of [[k.a, A, B, k.zdj[0], k.jak[0]], [k.b, B, A, k.zdj[1], k.jak[1]]] as const) {
        let s = this.stan.get(id); if (!s) { this.stan.set(id, (s = { etap: 0, wolno: 0, ziarno: zaKolnierz((p.g.userData.podOsoba as { dna?: number } | undefined)?.dna ?? ziarnoOsoby(id)) })); const st = s; void poKolei(async () => { await this.zPamieci.get(para); poCzekaniu(); await this.przygotuj(p, q, st, jak); }, true); }
        if (s.etap === 1 && !s.chwyta && t >= k.pod - 0.2 && t < k.pod) { s.chwyta = true; zacisnijDlon(p, 1, 1.05); } const chce = t >= k.potem ? 3 : t >= k.pod ? 2 : t >= zdj ? 1 : 0; const moze = Math.min(chce, s.wolno && Math.max(1, Math.min(s.wolno, this.stan.get(id === k.a ? k.b : k.a)?.wolno ?? 0))); /* własną zdejmuje, gdy gotowa jego; zamiana dopiero, gdy gotowi obaj */ while (s.etap < moze) { s.etap = (s.etap + 1) as Stan["etap"]; this.zmien(p, q, s, jak); }
        const reka = s.etap === 1 ? 0 : s.etap === 2 || (s.etap === 3 && jak === "wDloni") ? 1 : -1; if (reka < 0) continue; const D = dlonie(id); if (!(reka ? D?.l : D?.r)) gestZgiety(p, reka as 0 | 1, ...REKA_Z_KOSZULKA[reka as 0 | 1]);
      }
    }
  }
  /** siatki obu osób na czas przebierania leżą w pamięci strony; po wszystkim znów tylko na karcie */ private zPamieci = new Map<string, Promise<() => void>>(); private drugie = new Set<string>();
  /** Strzelec, który z radości zdjął koszulkę: te same kroki co przy wymianie, tylko dla jednej osoby. Po kartce znów ją ma na sobie. */
  private solo: Solo | null = null;
  jedna(J: { id: string; zdj: number; naloz: number } | null, t: number, postac: (id: string) => Postac | undefined, dlonie: (id: string) => { l?: unknown; r?: unknown } | null): void {
    const S = this.solo; if (S && (!J || J.id !== S.id || t >= J.naloz || !S.p.g.parent)) { this.solo = null; if (S.s.etap > 0 && S.p.rig) { S.p.rig.poMikserze = S.s.palce; zalozKoszulke(S.p); } S.s.wolno = 3; S.oddaj?.(); } if (!J || t >= J.naloz) return;
    const p = postac(J.id); if (!p?.rig) return; let T = this.solo as Solo | null; if (!T) { const s: Stan = { etap: 0, wolno: 0, ziarno: zaKolnierz((p.g.userData.podOsoba as { dna?: number } | undefined)?.dna ?? ziarnoOsoby(J.id)) }, n: Solo = { id: J.id, p, s }; T = this.solo = n; void poKolei(async () => { const f = await zKarty([p.g]); poCzekaniu(); if (this.solo !== n) return f(); n.oddaj = f; await this.przygotuj(p, p, s, "wDloni", true); }, true); }
    if (T.s.etap === 0 && T.s.wolno && t >= J.zdj) { T.s.etap = 1; this.zmien(p, p, T.s, "wDloni"); } if (T.s.etap === 1 && !dlonie(J.id)?.r) gestZgiety(p, 0, ...REKA_Z_KOSZULKA[0]);
  }
  private maKroj = false;
  /** W trakcie meczu, bez pośpiechu: skóra tułowia (0,55 MB) i bryła warstwy spodniej (wspólna dla wszystkich, najcięższa część), żeby po gwizdku zostało tylko przeniesienie kształtu osoby. */
  zapas(p: Postac | undefined): void { if (this.maKroj || !p?.rig) return; this.maKroj = true; void przygotujTors(); const r = p.rig; void poKolei(async () => { await teksturaOwlosieniaKroki(); const oddaj = await zKarty([p.g]); poCzekaniu(); if (!p.g.parent) return; /* mecz zamknięty w trakcie czekania */ try { (await geometriaOdziezyKroki(r, "podkoszulek", ["#15181e", "#15181e", "#15181e", "#15181e"]))?.dispose(); } catch (e) { console.warn("[mecz3d] warstwa spodnia", e); } finally { oddaj(); } }); }
  private zmien(p: Postac, q: Postac, s: Stan, jak: SposobWymiany): void {
    const r = p.rig!, wDlon = (m: THREE.Mesh | null | undefined, reka: 0 | 1) => { if (!m) return void koszulkaDoReki(p, reka ? q : p, reka, s.ziarno); r.kosci[reka ? "hand_l" : "hand_r"]?.add(m); zacisnijDlon(p, reka, 1.15); if (reka) przejmij(m, p, q); };
    if (s.etap === 1) { s.palce = r.poMikserze; if (s.pokaz) { p.g.userData.podKoszulka = podKoszulkaOsoby(p, this.war); s.pokaz(); s.pokaz = undefined; } else zdejmijKoszulke(p, this.war); wDlon(s.swoja, 0); return; }
    if (s.etap === 3 && jak === "wDloni") return; r.poMikserze = s.palce; /* dłoń się otwiera */ odlozKoszulke(p); // zwalnia siatkę odłożonej koszulki
    if (s.etap === 2) wDlon(s.rywala, 1); else if (jak === "naRamieniu") { if (!koszulkaNaRamie(p, q, 1, s.ziarno)) koszulkaDoReki(p, q, 1, s.ziarno); } else zalozKoszulkeRywala(p, q);
  }
  /** Koszulka rywala na sobie: te same siatki i materiały, które za chwilę założy zalozKoszulkeRywala, tylko poza sceną — ich shader jest gotowy wcześniej, a nie w klatce, w której ją zakłada. */
  private async przymiarka(p: Postac, q: Postac): Promise<void> {
    const cz = (o: Postac, n: string): THREE.SkinnedMesh[] => { const l: THREE.SkinnedMesh[] = []; o.rig!.korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && m.userData.czesc === n) l.push(m); }); return l; }, wl = cz(p, "Koszulka")[0], zr = cz(q, "Koszulka")[0]; if (!wl || !zr || !this.skompiluj) return;
    for (const [od, g] of [[zr, wl.geometry], ...cz(q, "KolnierzSzyi").map((m) => [m, m.geometry])] as [THREE.SkinnedMesh, THREE.BufferGeometry][]) { const m = new THREE.SkinnedMesh(g, od.material); m.castShadow = od.castShadow; m.receiveShadow = od.receiveShadow; m.frustumCulled = false; m.bind(wl.skeleton, wl.bindMatrix); if (wl.morphTargetInfluences) m.morphTargetInfluences = wl.morphTargetInfluences; await oddechKroku("przymiarka po meczu"); await this.skompiluj(m); poCzekaniu(); }
  }
  private async przygotuj(p: Postac, q: Postac, s: Stan, jak: SposobWymiany, tylkoSwoja = false): Promise<void> {
    const r = p.rig!; try {
      const pod = podKoszulkaOsoby(p, this.war); if (pod.rodzaj === "termo" || pod.rodzaj === "kompresyjna") { const g = await geometriaOdziezyKroki(r, "podkoszulek", Array.from({ length: 4 }, () => pod.kolor || "#15181e")); if (g) odlozKroj(r, "podkoszulek", g); }
      else if (s.etap < 1 && (await przygotujTors())) { // skóra tułowia, pas spodenek i warstwa spodnia tej osoby: w krokach, w czasie uścisku dłoni
        koszulkaPodWierzchem(r, true); const Z: { siatki?: THREE.Object3D[]; pokaz?: () => void } = {}; p.g.userData.zdejmowanie = Z; try { await teksturaOwlosieniaKroki(); await ubierzPodKoszulkeKroki(...([p, pod, p.g.userData.podMarka, !!this.war.lekka, this.war.poziom] as unknown as Parameters<typeof ubierzPodKoszulkeKroki>)); } finally { delete p.g.userData.zdejmowanie; }
        if (Z.pokaz) { for (const m of Z.siatki ?? []) { await oddechKroku("tors po meczu"); await this.skompiluj?.(m); poCzekaniu(); } if (s.etap < 1) s.pokaz = Z.pokaz; } }
      for (const co of tylkoSwoja ? (["swoja"] as const) : (["swoja", "rywala"] as const)) { await oddechKroku("koszulka po meczu"); if (s.etap >= (co === "swoja" ? 1 : 2)) continue; const palce = r.poMikserze, m = koszulkaDoReki(p, co === "swoja" ? p : q, co === "swoja" ? 0 : 1, s.ziarno); m?.removeFromParent(); r.poMikserze = palce; if (m) { await this.skompiluj?.(m); poCzekaniu(); if (s.etap < (co === "swoja" ? 1 : 2)) s[co] = m; } s.wolno = co === "swoja" ? 1 : 2; }
      if (jak === "zalozona" && s.etap < 3) await this.przymiarka(p, q);
    } catch (e) { console.warn("[mecz3d] koszulka do wymiany", e); } finally { s.wolno = 3; }
  }
}
