// Wymiana koszulek po końcowym gwizdku (G123). Kto z kim i kiedy: silnik/przerwy.ts (poMeczu); wygląd (zwisająca koszulka, warstwa spodnia): src/ui/three/koszulkaWRece.ts.
// Po kolei: uścisk dłoni i objęcie, każdy zdejmuje swoją i trzyma ją w prawej dłoni, podają sobie nawzajem (prawa jednego → lewa drugiego), rozchodzą się z koszulką rywala.
// Płynność: kroje i siatki obu warstw powstają w krokach w czasie uścisku dłoni; samo zdjęcie to podmiana gotowych siatek.
import * as THREE from "three";
import { gestZgiety, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { koszulkaDoReki, odlozKoszulke, REKA_Z_KOSZULKA, zdejmijKoszulke } from "../../../../src/ui/three/koszulkaWRece";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { geometriaOdziezyKroki } from "./osobyKroki";
import { oddechKroku, odlozKroj, poKolei } from "./szybkieWczytanie";

/** `zdj` — od kiedy pierwszy i drugi ma swoją koszulkę w dłoni, `pod` — kiedy podają je sobie. */
export interface ParaKoszulek { a: string; b: string; zdj: readonly [number, number]; pod: number }
export class WymianaKoszulek {
  private stan = new Map<string, 0 | 1 | 2>(); private palce = new Map<string, Rig["poMikserze"]>(); private zlecone = new Set<string>();
  constructor(private skompiluj?: (o: THREE.Object3D) => Promise<unknown> | undefined) {}
  /** Co klatkę po końcowym gwizdku. `dlonie` — dłonie prowadzone przez scenkę mają pierwszeństwo przed ułożeniem ręki z koszulką. */
  klatka(pary: readonly ParaKoszulek[], t: number, postac: (id: string) => Postac | undefined, dlonie: (id: string) => { l?: unknown; r?: unknown } | null): void {
    for (const k of pary) {
      const A = postac(k.a), B = postac(k.b); if (!A?.rig || !B?.rig) continue;
      for (const [id, p, q] of [[k.a, A, B], [k.b, B, A]] as const) if (!this.zlecone.has(id)) { this.zlecone.add(id); void poKolei(() => this.przygotuj(p, q)); }
      for (const [id, p, q, zdj] of [[k.a, A, B, k.zdj[0]], [k.b, B, A, k.zdj[1]]] as const) {
        const r = p.rig!, jest = this.stan.get(id) ?? 0, chce = t >= k.pod ? 2 : t >= zdj ? 1 : 0;
        if (chce > jest) { if (!jest) { this.palce.set(id, r.poMikserze); zdejmijKoszulke(p); } else r.poMikserze = this.palce.get(id); /* prawa dłoń się otwiera */ koszulkaDoReki(p, chce === 1 ? p : q, chce === 1 ? 0 : 1); this.stan.set(id, chce); }
        const w = this.stan.get(id) ?? 0; if (!w) continue; const reka = w === 1 ? 0 : 1, D = dlonie(id); if (!(reka ? D?.l : D?.r)) gestZgiety(p, reka, ...REKA_Z_KOSZULKA[reka]);
      }
    }
  }
  private async przygotuj(p: Postac, q: Postac): Promise<void> {
    const r = p.rig!; try {
      const g = await geometriaOdziezyKroki(r, "podkoszulek", Array.from({ length: 4 }, () => (p.g.userData.podKoszulka as string | undefined) ?? "#15181e")); if (g) odlozKroj(r, "podkoszulek", g); await oddechKroku("koszulka: siatka");
      const palce = r.poMikserze, m = koszulkaDoReki(p, q, 1); odlozKoszulke(p); r.poMikserze = palce; /* siatka zwisu zostaje w pamięci koszulki rywala */ if (m) await this.skompiluj?.(m);
    } catch (e) { console.warn("[mecz3d] koszulka do wymiany", e); }
  }
}
