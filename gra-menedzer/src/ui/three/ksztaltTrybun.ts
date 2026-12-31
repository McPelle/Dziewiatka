// Kształt trybun stadionu do budowy 3D: prawdziwy (ręczny / z OSM) albo typowy wg pojemności, z dachami z rozbudowy.
// Czyste dane (bez canvasu/WebGL) — używane przez stadion3d.ts i audyt scripts/stadiony/audyt_widoku.ts.
import type { Klub } from "../../engine/types";
import { podzialTrybun } from "../../data/podzialTrybun";
import { ksztaltDuzegoStadionu, ksztaltDuzyTypowy } from "../../data/ksztaltyDuzychStadionow";
import { WSPOLNE_STADIONY, ksztaltStadionu, type KsztaltStadionu, type TrybunaKsztalt } from "../../data/ksztaltyStadionow";
import { BRYLY_STADIONOW } from "../../data/brylyStadionow";
import { OBRYSY } from "../../data/obrysyStadionow";
import { kluczObiektu, pojemnoscObiektu } from "../../data/obiektyDomowe";
import { obrysMisy, owalObrysu } from "./brylaStadionu";
import { pelnyBok, type Strona } from "./trybuny3d";

/** Prawdziwy kształt obiektu klubu: duże areny (≥ 30 tys.: kluby z pucharów, areny finałów, stadiony reprezentacji) —
 *  typ obiektu z danych po nazwie stadionu albo klubu (data/ksztaltyDuzychStadionow.ts); reszta — ręczne opracowania i OSM.
 *  Brak — stadion typowy (ksztaltOgolny). Jedno źródło dla sceny 3D (stadion3d.ts) i testerów pojemności. */
export function ksztaltRealny(klub: Pick<Klub, "nazwa" | "pojemnosc"> & { stadion?: string; pojemnoscObiektu?: number }): KsztaltStadionu | undefined {
  return (pojemnoscObiektu(klub) >= 30000 ? ksztaltDuzegoStadionu(klub.stadion, klub.nazwa) : undefined) ?? ksztaltStadionu(klub.nazwa);
}

/** Typowy stadion (kluby bez prawdziwego kształtu): trybuny wg pojemności — jak dotąd (podzialTrybun). */
export function ksztaltOgolny(klub: Klub, kol1: string, kol2: string): KsztaltStadionu {
  if (klub.pojemnosc >= 36000) return ksztaltDuzyTypowy(klub.pojemnosc, kol1, kol2, klub.stadion || klub.nazwa); // typ dużego obiektu z danych (pierścienie, misa, dach)
  const { strony, narozniki } = podzialTrybun(klub.pojemnosc);
  const trybuny: Partial<Record<Strona, TrybunaKsztalt>> = {};
  for (const st of Object.keys(strony) as Strona[]) {
    const m = strony[st]!, pelna = pelnyBok(st);
    const dl = m < 1200 ? Math.min(pelna, 12 + m * 0.05) : pelna;
    trybuny[st] = { u: m, d: dl / pelna, p: klub.pojemnosc >= 20000 && (st === "S" || st === "N") ? 2 : 1, stara: klub.poziom >= 6 };
  }
  return { trybuny, narozniki: narozniki > 0, krzeselka: [kol1, kol2], wzor: "pasy", opis: "typowy stadion wg pojemności" };
}
/** Sesja 7: drobna mozaika krzesełek w Gdyni (Astra test-7) — wyłączona do 2.1.24. */
export const MOZAIKA_GDYNI = false;
/** Dachy: z kształtu stadionu + rozbudowa zadaszenia w obiektach klubu (1 = główna, 2 = wzdłuż boiska, 3+ = wszystkie). */
export function ksztaltZDachami(ks: KsztaltStadionu, klub: Klub): KsztaltStadionu {
  const zad = klub.obiekty?.zadaszenie ?? 0;
  const zadaszone: Strona[] = zad >= 3 ? ["S", "N", "W", "E"] : zad === 2 ? ["S", "N"] : zad === 1 ? ["S"] : [];
  const trybuny: Partial<Record<Strona, TrybunaKsztalt>> = {};
  for (const st of Object.keys(ks.trybuny) as Strona[]) trybuny[st] = { ...ks.trybuny[st]!, dach: !!ks.trybuny[st]!.dach || zadaszone.includes(st) };
  // Wyłącznie lokalny profil renderowania. Dane wejściowe klubu i obiektu są tylko odczytywane.
  const gdansk = klub.nazwa === "Lechia Gdańsk" || klub.stadion === "Polsat Plus Arena Gdańsk";
  const gdynia = klub.nazwa === "Arka Gdynia" || klub.stadion === "Stadion Miejski w Gdyni";
  // Mozaika Gdyni wyłączona w 2.1.23 (z kamery TV sektory wychodziły brunatne zamiast żółto-niebieskich); wraca w 2.1.24,
  // gdy z daleka średni kolor sektora zgodzi się z dawnym układem (uśredniać gotowy kolor sektora, nie mieszać barw).
  const mozaikaGdyni = MOZAIKA_GDYNI && gdynia;
  const obiekt = WSPOLNE_STADIONY[klub.nazwa] ?? kluczObiektu(klub), bryla = BRYLY_STADIONOW[obiekt]; // najemca gra w bryle gospodarza
  const profil = { ...ks, trybuny, bryla, obrysMisy: bryla ? obrysMisy(OBRYSY[obiekt]) ?? (bryla.wymiary ? owalObrysu(...bryla.wymiary) : undefined) : undefined, bursztyn: gdansk && !bryla, detaleSiedzen: gdansk || mozaikaGdyni || klub.nazwa === "Górnik Zabrze" };
  if (mozaikaGdyni) profil.wzor = "mozaika";
  return profil;
}

