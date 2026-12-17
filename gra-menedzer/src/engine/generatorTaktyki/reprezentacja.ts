// Asystent AUTO w reprezentacji (gracz-selekcjoner, generatorReprezentacji): jedenastka i ławka z powołanych według
// przepisów meczu międzynarodowego (rodzaj „reprezentacja”: bez krajowego młodzieżowca i limitu spoza UE, 12 rezerwowych
// w protokole, zmiany wg regulyZmianMeczu — towarzyski / o punkty). Kontuzjowanych i pauzujących (kartki FIFA/UEFA)
// odfiltrowuje już generatorReprezentacji. Dobór: formacja z listy, która najlepiej pasuje do powołanych, i optymalny
// przydział zawodnik ↔ miejsce (algorytm węgierski) z oceną: umiejętności, forma, świeżość po meczach klubowych.
import type { StanGry } from "../types";
import { FORMACJE } from "../mecz";
import { przydzialWegierski } from "./przydzial";
import { regulyZmianMeczu, rezerwowiWProtokole } from "./przepisy";

type Poz = "BR" | "OBR" | "POM" | "NAP";
export interface OsobaKadry { id: string; poz: Poz; umiej: number; forma: number; kondycja?: number; nazwisko: string }
export interface SkladKadry { xi: string[]; lawka: string[]; formacja: string; zdania: string[]; /** łatka 1.13: role A–Z (kapitan, karne, wolne, rożne) */ role?: { kapitan: string | null; wice?: string[]; karne: string[]; wolne: string | null; wolneDosr?: string | null; rozne: [string | null, string | null]; wrzut?: string | null } }

const FORMACJE_KADRY = ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "4-1-4-1", "5-3-2"];
/** Dopasowanie kategorii pozycji (zawodnik → miejsce w linii). Bramkarz tylko w bramce. */
const DOP: Record<Poz, Record<Poz, number>> = {
  BR: { BR: 1, OBR: 0, POM: 0, NAP: 0 },
  OBR: { BR: 0, OBR: 1, POM: 0.85, NAP: 0.7 },
  POM: { BR: 0, OBR: 0.84, POM: 1, NAP: 0.9 },
  NAP: { BR: 0, OBR: 0.68, POM: 0.88, NAP: 1 },
};
const ocena = (o: OsobaKadry) => (o.umiej + o.forma * 0.4) * (0.85 + 0.15 * Math.min(1, (o.kondycja ?? 95) / 95));

export function skladKadry(s: StanGry, ludzie: OsobaKadry[], towarzyski: boolean): SkladKadry | null {
  if (ludzie.filter((o) => o.poz === "BR").length < 1 || ludzie.length < 11) return null;
  let best: { f: string; xi: OsobaKadry[]; suma: number } | null = null;
  for (const f of FORMACJE_KADRY) {
    const lic = FORMACJE[f]; if (!lic) continue;
    const miejsca = (["BR", "OBR", "POM", "NAP"] as Poz[]).flatMap((p) => Array(lic[p]).fill(p) as Poz[]);
    const W = miejsca.map((p) => ludzie.map((o) => (DOP[o.poz][p] > 0 ? ocena(o) * DOP[o.poz][p] : -1e9)));
    const przyp = przydzialWegierski(W);
    if (przyp.some((j) => j < 0)) continue;
    const suma = przyp.reduce((a, j, i) => a + W[i][j], 0);
    if (!best || suma > best.suma + 0.5) best = { f, xi: przyp.map((j) => ludzie[j]), suma };
  }
  if (!best) return null;
  const xiIds = new Set(best.xi.map((o) => o.id));
  const reszta = ludzie.filter((o) => !xiIds.has(o.id)).sort((a, b) => ocena(b) - ocena(a));
  const limit = rezerwowiWProtokole(s, "reprezentacja", towarzyski); // towarzyski A: do 15 rezerwowych (IFAB 3.2)
  // ławka: najpierw rezerwowy bramkarz, potem najlepsi — maks. 12 w protokole (15 w meczu towarzyskim)
  const brR = reszta.find((o) => o.poz === "BR");
  const lawka = [...(brR ? [brR] : []), ...reszta.filter((o) => o !== brR)].slice(0, limit);
  const reg = regulyZmianMeczu(s, "reprezentacja", towarzyski);
  const poza = reszta.length - lawka.length;
  const ilu = (n: number) => (n === 1 ? "powołany zostaje" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "powołani zostają" : "powołanych zostaje");
  const zdania = [
    `Ustawienie ${best.f}: najlepiej pasuje do powołanych — każdy gra jak najbliżej swojej pozycji.`,
    `Ławka: ${lawka.length} rezerwowych w protokole${poza > 0 ? `, ${poza} ${ilu(poza)} na trybunach` : ""}.`,
    `Zmiany: ${reg.opis}.`,
  ];
  return { xi: best.xi.map((o) => o.id), lawka: lawka.map((o) => o.id), formacja: best.f, zdania };
}
