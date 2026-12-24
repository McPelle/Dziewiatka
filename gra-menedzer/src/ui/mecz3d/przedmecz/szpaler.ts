// 2.1.24 (tunel i szpaler): ruch uczestników przedmeczu po drogach z planu (plan.ts) — sędziowie, kapitanowie, zawodnicy,
// dzieci z eskorty — i szereg twarzą do kamery głównej. Postacie meczu (te same ciała i rigi co w grze: zawodnik3d.animuj — tylko
// odczyt API) i dzieci jako jedna siatka instancjonowana (realizm3d/eskorta3d: sylwetka bez twarzy, juniorzy < 18). Bez losowania:
// rytuały w szeregu wspólne ze starą sceną (realizm3d/wyjscieDruzyn: gest z tożsamości zawodnika, okno z zegara sceny).
import type * as THREE from "three";
import { animuj, type Postac } from "../../three/zawodnik3d";
import { stworzEskorte, type Eskorta3D } from "../../three/realizm3d/eskorta3d";
import { rytualPrzyLinii } from "../../three/realizm3d/wyjscieDruzyn";
import type { Zawodnik } from "../../../engine/types";
import { polozenie, type PlanPrzedmeczu } from "./plan";

export interface UczestnicyScena {
  postacie: Map<string, Postac>; sedziowie: Map<string, Postac>;
  /** dzieci z eskorty (null — bez eskorty) */ eskorta: Eskorta3D | null;
  /** zawodnik silnika (rytuał przedmeczowy); hala — brak */ zawodnik: (id: string) => Zawodnik | undefined;
}

/** Eskorta dla planu: tyle dzieci, ile zawodników ją ma; koszulki akademii gospodarzy (barwa, dodatek). */
export function eskortaPlanu(p: PlanPrzedmeczu, barwy: [string, string], scena: THREE.Scene): Eskorta3D | null {
  const n = p.uczestnicy.filter((u) => u.rola === "dziecko").length; if (!n) return null;
  const e = stworzEskorte(n, barwy); e.obiekt.name = "przedmecz:eskorta"; scena.add(e.obiekt); return e;
}

/** Klatka: położenie i animacja wszystkich uczestników w chwili t; poza planem (rezerwowi itp.) — ukryci do startu meczu. */
export function klatkaUczestnikow(p: PlanPrzedmeczu, sc: UczestnicyScena, t: number, czas: number, dt: number, szpaler: boolean) {
  const v = p.ob.v, nrKol = new Map<string, number>(), ile = [0, 0]; // miejsce w kolumnie drużyny (jak `i` w starej scenie)
  for (const u of p.uczestnicy) if (u.kol !== -1 && u.rola !== "dziecko") nrKol.set(u.id, ile[u.kol]++);
  for (const u of p.uczestnicy) {
    const q = polozenie(u, v, t);
    if (u.rola === "dziecko") { sc.eskorta?.ustaw(u.esk ?? 0, q.x, q.z, q.naMiejscu ? 0 : q.ry, 0); continue; }
    const pc = u.kol === -1 ? sc.sedziowie.get(u.id) : sc.postacie.get(u.id); if (!pc) continue;
    pc.g.visible = true; pc.g.position.set(q.x, 0, q.z); pc.g.rotation.y = q.ry;
    animuj(pc, q.v, dt);
    // w szeregu: rytuał przy linii (przeżegnanie, klaśnięcie, getry, machanie) — ten sam kod co wyjście w starej scenie (po animuj)
    if (q.naMiejscu && u.kol !== -1) rytualPrzyLinii(pc, sc.zawodnik(u.id), nrKol.get(u.id) ?? 0, czas, szpaler);
  }
}
