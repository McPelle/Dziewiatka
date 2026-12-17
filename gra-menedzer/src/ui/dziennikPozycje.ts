// P10: oś czasu dziennika kariery jako płaska lista (nagłówek sezonu + momenty) — źródło dla wirtualnej listy dziennika
// (ds/listaWirtualna: renderowane tylko widoczne wiersze). Czysty moduł (tester: scripts/paczka-p10/tester.ts).
import type { MomentKariery } from "../engine/dziennik";

export type PozycjaOsi = { t: "sezon"; sezon: number; ile: number } | { t: "moment"; m: MomentKariery; i: number; ostatni: boolean };

/** Najnowszy sezon na górze; w sezonie kolejność momentów jak w dzienniku; `ostatni` — koniec linii osi w sezonie. */
export function pozycjeOsi(momenty: MomentKariery[]): PozycjaOsi[] {
  const m = new Map<number, MomentKariery[]>();
  for (const x of momenty) m.set(x.sezon, [...(m.get(x.sezon) ?? []), x]);
  const wyn: PozycjaOsi[] = [];
  for (const [sezon, lista] of [...m.entries()].sort((a, b) => b[0] - a[0])) {
    wyn.push({ t: "sezon", sezon, ile: lista.length });
    lista.forEach((x, i) => wyn.push({ t: "moment", m: x, i, ostatni: i === lista.length - 1 }));
  }
  return wyn;
}
