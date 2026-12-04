// Budowa ciała kadrowiczów spoza ligi gry (prawdziwi zagraniczni `rz:` i wirtualni juniorzy `rw:`) — przez generator budowy ciała
// (engine/budowa.ts: budowaOsoby). Wzrost prawdziwych zawodników z Wikipedii (wzrostRealny.ts — generator pobierający
// scripts/reprezentacje/dane/wzrost.py), reszta deterministycznie z DNA (ten sam zawodnik = te same liczby w UI i w 3D).
// Zawodnicy lig gry mają własną budowę (budowaGra.ts) — tu nie liczymy jej drugi raz.
import { budowaOsoby, posturaZCiala, type BudowaCiala } from "../budowa";
import type { KadrowiczPoza } from "./typy";
import { WZROST_REALNY } from "./wzrostRealny";
import { imieINazwisko } from "../odmiana";

export function budowaKadrowicza(p: KadrowiczPoza, rokJesieni: number): BudowaCiala & { zrodlo?: string } {
  const real = WZROST_REALNY[`${imieINazwisko(p)}`];
  const wiek = rokJesieni - Number(p.dataUr.slice(-4));
  const b = budowaOsoby({ id: p.id, dna: p.dna, wzrost: real?.[0] }, p.poz === "BR" ? "bramkarz" : "zawodnik", { wiek, pozycja: p.poz, kraj: "Polska", poziom: 1 });
  return real ? { ...b, zrodlo: real[1] } : b;
}
/** Mnożniki postury do profilWygladu (dna.ts) — sylwetka w 3D zgodna z „cm” w profilu. */
export const posturaKadrowicza = (p: KadrowiczPoza, rokJesieni: number) => posturaZCiala(budowaKadrowicza(p, rokJesieni));
