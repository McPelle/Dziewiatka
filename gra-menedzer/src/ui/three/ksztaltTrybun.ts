// Kształt trybun stadionu do budowy 3D: prawdziwy (ręczny / z OSM) albo typowy wg pojemności, z dachami z rozbudowy.
// Czyste dane (bez canvasu/WebGL) — używane przez stadion3d.ts i audyt scripts/stadiony/audyt_widoku.ts.
import type { Klub } from "../../engine/types";
import { podzialTrybun } from "../../data/podzialTrybun";
import type { KsztaltStadionu, TrybunaKsztalt } from "../../data/ksztaltyStadionow";
import { DL, SZ, type Strona } from "./trybuny3d";

/** Typowy stadion (kluby bez prawdziwego kształtu): trybuny wg pojemności — jak dotąd (podzialTrybun). */
export function ksztaltOgolny(klub: Klub, kol1: string, kol2: string): KsztaltStadionu {
  const { strony, narozniki } = podzialTrybun(klub.pojemnosc);
  const trybuny: Partial<Record<Strona, TrybunaKsztalt>> = {};
  for (const st of Object.keys(strony) as Strona[]) {
    const m = strony[st]!, pelna = st === "S" || st === "N" ? DL + 4 : SZ + 4;
    const dl = m < 1200 ? Math.min(pelna, 12 + m * 0.05) : pelna;
    trybuny[st] = { u: m, d: dl / pelna, p: klub.pojemnosc >= 20000 && (st === "S" || st === "N") ? 2 : 1, stara: klub.poziom >= 6 };
  }
  return { trybuny, narozniki: narozniki > 0, krzeselka: [kol1, kol2], wzor: "pasy", opis: "typowy stadion wg pojemności" };
}
/** Dachy: z kształtu stadionu + rozbudowa zadaszenia w obiektach klubu (1 = główna, 2 = wzdłuż boiska, 3+ = wszystkie). */
export function ksztaltZDachami(ks: KsztaltStadionu, klub: Klub): KsztaltStadionu {
  const zad = klub.obiekty?.zadaszenie ?? 0;
  const zadaszone: Strona[] = zad >= 3 ? ["S", "N", "W", "E"] : zad === 2 ? ["S", "N"] : zad === 1 ? ["S"] : [];
  const trybuny: Partial<Record<Strona, TrybunaKsztalt>> = {};
  for (const st of Object.keys(ks.trybuny) as Strona[]) trybuny[st] = { ...ks.trybuny[st]!, dach: !!ks.trybuny[st]!.dach || zadaszone.includes(st) };
  return { ...ks, trybuny };
}

