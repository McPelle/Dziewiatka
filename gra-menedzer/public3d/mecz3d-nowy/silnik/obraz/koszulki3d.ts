// Wymiana koszulek po końcowym gwizdku (G123). Kto z kim i kiedy: silnik/przerwy.ts (poMeczu); wygląd (zwisająca koszulka, warstwa spodnia, koszulka na ramieniu): src/ui/three/koszulkaWRece.ts.
// Po kolei: uścisk dłoni i objęcie, każdy zdejmuje swoją i trzyma ją w prawej dłoni, podają sobie nawzajem (prawa jednego → lewa drugiego), rozchodzą się z koszulką rywala. Po cięciu obrazu część ma ją
// przewieszoną przez ramię albo na sobie. Płynność: kroje i siatki powstają w krokach w czasie uścisku dłoni, a zdjęcie i podanie tylko je przepina.
import * as THREE from "three";
import { gestZgiety, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { koszulkaDoReki, koszulkaNaRamie, odlozKoszulke, podKoszulkaOsoby, przygotujTors, REKA_Z_KOSZULKA, zalozKoszulkeRywala, zdejmijKoszulke, type SposobWymiany, type WarunkiWymiany } from "../../../../src/ui/three/koszulkaWRece";
import { zacisnijDlon } from "../../../../src/ui/three/srodkiPirotechniczne3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { geometriaOdziezyKroki } from "./osobyKroki";
import { oddechKroku, odlozKroj, poKolei } from "./szybkieWczytanie";

/** `zdj` — od kiedy pierwszy i drugi ma swoją koszulkę w dłoni, `pod` — kiedy podają je sobie, `potem` — od kiedy każdy ma koszulkę rywala na swój sposób (`jak`). */
export interface ParaKoszulek { a: string; b: string; zdj: readonly [number, number]; pod: number; potem: number; jak: readonly [SposobWymiany, SposobWymiany] }
interface Stan { etap: 0 | 1 | 2 | 3; ziarno: number; palce?: Rig["poMikserze"]; swoja?: THREE.Mesh | null; rywala?: THREE.Mesh | null }
const ziarnoOsoby = (id: string): number => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };

export class WymianaKoszulek {
  private stan = new Map<string, Stan>();
  constructor(private war: WarunkiWymiany, private skompiluj?: (o: THREE.Object3D) => Promise<unknown> | undefined) {}
  /** Co klatkę po końcowym gwizdku. `dlonie` — dłonie prowadzone przez scenkę mają pierwszeństwo przed ułożeniem ręki z koszulką. */
  klatka(pary: readonly ParaKoszulek[], t: number, postac: (id: string) => Postac | undefined, dlonie: (id: string) => { l?: unknown; r?: unknown } | null): void {
    for (const k of pary) {
      const A = postac(k.a), B = postac(k.b); if (!A?.rig || !B?.rig) continue;
      for (const [id, p, q, zdj, jak] of [[k.a, A, B, k.zdj[0], k.jak[0]], [k.b, B, A, k.zdj[1], k.jak[1]]] as const) {
        let s = this.stan.get(id); if (!s) { this.stan.set(id, (s = { etap: 0, ziarno: (p.g.userData.podOsoba as { dna?: number } | undefined)?.dna ?? ziarnoOsoby(id) })); const st = s; void poKolei(() => this.przygotuj(p, q, st), true); }
        const chce = t >= k.potem ? 3 : t >= k.pod ? 2 : t >= zdj ? 1 : 0; while (s.etap < chce) { s.etap = (s.etap + 1) as Stan["etap"]; this.zmien(p, q, s, jak); }
        const reka = s.etap === 1 ? 0 : s.etap === 2 || (s.etap === 3 && jak === "wDloni") ? 1 : -1; if (reka < 0) continue; const D = dlonie(id); if (!(reka ? D?.l : D?.r)) gestZgiety(p, reka as 0 | 1, ...REKA_Z_KOSZULKA[reka as 0 | 1]);
      }
    }
  }
  private maKroj = false;
  /** W trakcie meczu, bez pośpiechu: skóra tułowia (0,55 MB) i bryła warstwy spodniej (wspólna dla wszystkich, najcięższa część), żeby po gwizdku zostało tylko przeniesienie kształtu osoby. */
  zapas(p: Postac | undefined): void { if (this.maKroj || !p?.rig) return; this.maKroj = true; void przygotujTors(); const r = p.rig; void poKolei(async () => { try { (await geometriaOdziezyKroki(r, "podkoszulek", ["#15181e", "#15181e", "#15181e", "#15181e"]))?.dispose(); } catch (e) { console.warn("[mecz3d] warstwa spodnia", e); } }); }
  private zmien(p: Postac, q: Postac, s: Stan, jak: SposobWymiany): void {
    const r = p.rig!, wDlon = (m: THREE.Mesh | null | undefined, reka: 0 | 1) => { if (!m) return void koszulkaDoReki(p, reka ? q : p, reka, s.ziarno); r.kosci[reka ? "hand_l" : "hand_r"]?.add(m); zacisnijDlon(p, reka, 1.15); };
    if (s.etap === 1) { s.palce = r.poMikserze; zdejmijKoszulke(p, this.war); wDlon(s.swoja, 0); return; }
    if (s.etap === 3 && jak === "wDloni") return; r.poMikserze = s.palce; /* dłoń się otwiera */ odlozKoszulke(p); // zwalnia siatkę odłożonej koszulki
    if (s.etap === 2) wDlon(s.rywala, 1); else if (jak === "naRamieniu") { if (!koszulkaNaRamie(p, q, 1, s.ziarno)) koszulkaDoReki(p, q, 1, s.ziarno); } else zalozKoszulkeRywala(p, q);
  }
  private async przygotuj(p: Postac, q: Postac, s: Stan): Promise<void> {
    const r = p.rig!; try {
      const pod = podKoszulkaOsoby(p, this.war); if (pod.rodzaj === "termo" || pod.rodzaj === "kompresyjna") { const g = await geometriaOdziezyKroki(r, "podkoszulek", Array.from({ length: 4 }, () => pod.kolor || "#15181e")); if (g) odlozKroj(r, "podkoszulek", g); } // pozostałe warstwy leżą na gotowej skórze tułowia (podKoszulka3d)
      for (const co of ["swoja", "rywala"] as const) { await oddechKroku("koszulka po meczu"); if (s.etap >= (co === "swoja" ? 1 : 2)) continue; const palce = r.poMikserze, m = koszulkaDoReki(p, co === "swoja" ? p : q, co === "swoja" ? 0 : 1, s.ziarno); m?.removeFromParent(); r.poMikserze = palce; if (m) { await this.skompiluj?.(m); if (s.etap < (co === "swoja" ? 1 : 2)) s[co] = m; } }
    } catch (e) { console.warn("[mecz3d] koszulka do wymiany", e); }
  }
}
