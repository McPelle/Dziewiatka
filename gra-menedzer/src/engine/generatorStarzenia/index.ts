// Generator starzenia — starzenie WSZYSTKICH postaci w grze (zawodnicy, juniorzy, trenerzy, sztab, sędziowie, działacze, prezesi,
// dziennikarze, kibice, ochrona, policja, tłum na trybunach), deterministycznie z DNA osoby (engine/dna.ts) i jej wieku w dniu gry.
//
// Moduły:
//  • geny.ts   — geny starzenia z DNA (początek i tempo siwienia, Norwood, palenie, słońce, tycie, opadanie tkanek, dojrzewanie)
//  • twarz.ts  — twarz i włosy w danym wieku (siwizna głowy/brody/brwi, Norwood, zmarszczki wg regionów, plamy, opadanie, morfy)
//  • styl.ts   — fryzura i zarost w etapach życia (zmiana stylu z wiekiem, łysienie → krótko/ogolona, wąsy u starszych)
//  • cialo.ts  — postawa i chód (studio ruchu), przybieranie na wadze po karierze
//  • czas.ts   — wiek w dniu gry, przedział wieku (klucz pamięci portretów), droga życia, portret z epoki
//  • tlo.ts    — wiek osób bez danych (tło, sceny), tłum na trybunach (GLSL)
//  • rejestr.ts — DNA → wiek dla scen bez stanu gry
//  • wizerunek.ts — wygląd ze zdjęcia gracza: bez starzenia włosów z DNA (opcja „postarzaj model 3D ze zdjęcia”)
//  • historia.ts — 2.0.0: stres zawodowy i ślady kariery (złamany nos, blizny), wyblakłe tatuaże; geny z kreatora: geny.ustawGenyOsoby
//  • typy.ts   — katalog typów postaci i ich drogi przez generator
// Podpięcie: ui/three/twarzParametry.ts (parametryTwarzy), ui/three/twarz3d.ts (shader: uStarz), ui/three/pilkarzModel.ts (stylZDna),
// engine/budowaGra.ts (osobaTla), ui/three/zasoby/kibic3d.ts (tłum). Tester: scripts/starzenie/tester.ts; arkusz: scripts/starzenie/arkusz.mjs.
import type { RolaOsoby } from "../dna";
import { starzenieCiala, type StarzenieCiala } from "./cialo";
import { starzenieTwarzy, type StarzenieTwarzy } from "./twarz";

export { genyStarzenia, ustawGenyOsoby, genyOsoby, wersjaGenow, type GenyStarzenia } from "./geny";
export { historiaOsoby, ustawHistorieOsoby, kluczHistorii, sladPoUrazie, stresZHistorii, wyblakniecieTatuazu, wersjaHistorii, type HistoriaOsoby, type SladyKariery } from "./historia";
export { postarzanieZdjec, ustawPostarzanieZdjec, punktZero } from "./wizerunek";
export { starzenieTwarzy, starzenieOdWygladu, wlosyZNorwooda, norwoodWWieku, type StarzenieTwarzy, type ZmarszczkiRegiony, type KontekstStarzenia } from "./twarz";
export { starzenieCiala, type StarzenieCiala, type KontekstCiala } from "./cialo";
export { stylWCzasie, historiaStylu, FRYZURY_M, FRYZURY_K, ZAROSTY, type StylWCzasie, type KontekstStylu } from "./styl";
export { wiekWDniu, przedzialWieku, rolaWZyciu, wiekWEpoce, osobaWEpoce, type DataGry } from "./czas";
export { wiekTla, plecTla, wiekDomyslny, wiekKibicaZUlamka, lataWidowni, ustawSezonWidowni, ulamekTla, GLSL_STARZENIE_KIBICA, type RolaTla } from "./tlo";
export { zapamietajWiek, wiekZRejestru } from "./rejestr";
export { TYPY_POSTACI, type TypPostaci, type Droga } from "./typy";

/** Wersja generatora — wchodzi do klucza pamięci portretów (zmiana = przerysowanie). */
export const WERSJA_STARZENIA = 3; // 3 (2.0.0): geny z kreatora (ten sam format), stres, ślady urazów, wzrok, wzór siwienia, jędrność, mięśnie; // 2: styl w czasie (fryzura/zarost etapami życia), tusza twarzy z wiekiem

/** Starzenie osoby: twarz + ciało w jednym (np. do testów, podglądów, opisów). */
export function starzenieOsoby(o: { dna: number; wiek: number; plec?: "M" | "K"; rola?: RolaOsoby; koniecKariery?: number; bylyZawodnik?: boolean }): { twarz: StarzenieTwarzy; cialo: StarzenieCiala } {
  return { twarz: starzenieTwarzy(o.dna, o.wiek, { plec: o.plec, rola: o.rola }), cialo: starzenieCiala(o.dna, o.wiek, { plec: o.plec, rola: o.rola, koniecKariery: o.koniecKariery, bylyZawodnik: o.bylyZawodnik }) };
}
