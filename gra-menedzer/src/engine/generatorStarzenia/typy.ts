// Generator starzenia — katalog WSZYSTKICH typów postaci w grze i ich droga przez generator starzenia.
// Drogi: „twarz” — twarzParametry.parametryTwarzy (portret 2D/3D i twarz modelu w scenie 3D) → starzenieTwarzy;
// „cialo” — pilkarzModel.stworzModel → stylZDna → starzenieCiala (postawa, chód); „tlo” — wiek z DNA sceny (wiekTla/wiekDomyslny);
// „tlum” — instancje kibiców na trybunach (kibic3d: GLSL_STARZENIE_KIBICA, wiek z tego samego DNA co budowaGra.osobaTla).
// Tester (scripts/starzenie/tester.ts) sprawdza, że każdy typ przechodzi przez generator i że miejsca tworzenia w kodzie istnieją.
import type { RolaOsoby } from "../dna";

export type Droga = "twarz" | "cialo" | "tlo" | "tlum";
export interface TypPostaci { typ: string; rola: RolaOsoby; wiek: string; drogi: Droga[]; gdzie: string[] }

export const TYPY_POSTACI: TypPostaci[] = [
  { typ: "zawodnik", rola: "zawodnik", wiek: "Zawodnik.wiek (starzenie w sezon.ts)", drogi: ["twarz", "cialo"], gdzie: ["src/ui/Twarz.tsx", "src/ui/three/Mecz3D.tsx", "src/ui/three/Szatnia3D.tsx", "src/ui/zdjecie/scena3d.ts"] },
  { typ: "bramkarz", rola: "bramkarz", wiek: "Zawodnik.wiek", drogi: ["twarz", "cialo"], gdzie: ["src/ui/three/Mecz3D.tsx", "src/ui/three/Cwiczenia3D.tsx"] },
  { typ: "junior akademii", rola: "junior", wiek: "junior.wiek (rośnie: budowaGra.rozwojBudowy)", drogi: ["twarz", "cialo"], gdzie: ["src/ui/Akademia.tsx"] },
  { typ: "trener gracza", rola: "trener", wiek: "trenerDataUr → wiekWDniu", drogi: ["twarz", "cialo"], gdzie: ["src/ui/ProfilTrenera.tsx", "src/ui/three/Konferencja3D.tsx", "src/ui/three/Rozmowa3D.tsx", "src/ui/three/Prezentacja3D.tsx"] },
  { typ: "trener klubu AI", rola: "trener", wiek: "klub.trenerWiek", drogi: ["twarz", "cialo"], gdzie: ["src/ui/three/Mecz3D.tsx", "src/ui/WidokKlubu.tsx"] },
  { typ: "sztab (asystent, trener bramkarzy, fizjoterapeuta, lekarz, kierownik, analityk)", rola: "sztab", wiek: "członek sztabu.wiek / wiekDomyslny", drogi: ["twarz", "cialo"], gdzie: ["src/ui/Sztab.tsx", "src/ui/zdjecie/scena3d.ts", "src/ui/three/Mecz3D.tsx"] },
  { typ: "sędzia (główny, asystent, techniczny, VAR)", rola: "sedzia", wiek: "rokUr sędziego → wiek / wiekDomyslny", drogi: ["twarz", "cialo"], gdzie: ["src/ui/three/Mecz3D.tsx", "src/ui/three/sedziowie3d.ts"] },
  { typ: "prezes / działacz klubu", rola: "prezes", wiek: "ludzieSwiata (prezes, działacze: +1 co sezon) / ludzie klubu / wiekDomyslny", drogi: ["twarz", "cialo"], gdzie: ["src/ui/ZycieKlubu.tsx", "src/ui/three/Prezentacja3D.tsx"] },
  { typ: "działacz ZPN/PZPN, oficjel na ceremonii", rola: "prezes", wiek: "wiekDomyslny", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/CeremoniaMistrzostwa3D.tsx", "src/ui/CeremoniaPucharu3D.tsx", "src/ui/three/LosowanieUefa3D.tsx"] },
  { typ: "dziennikarz / rzecznik", rola: "dziennikarz", wiek: "ludzieSwiata (dziennikarze lokalnej gazety: +1 co sezon) / wiekDomyslny", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/Konferencja3D.tsx"] },
  { typ: "fotoreporter", rola: "dziennikarz", wiek: "ludzieSwiata (fotoreporter miasta: +1 co sezon) / wiekDomyslny", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/Mecz3D.tsx"] },
  { typ: "kibic (postać 3D: gniazdowy, piro, na dachu)", rola: "kibic", wiek: "ludzieSwiata (gniazdowy, ultrasi, stali kibice: +1 co sezon) / osobaTla → wiekTla", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/Mecz3D.tsx"] },
  { typ: "spiker stadionowy", rola: "inna", wiek: "ludzieSwiata (+1 co sezon) / ludzie klubu z kroniki", drogi: ["twarz", "cialo"], gdzie: ["src/engine/ludzieSwiata/index.ts", "src/engine/generatorZyciaKlubu/ludzie.ts"] },
  { typ: "kibic w tłumie na trybunie", rola: "kibic", wiek: "wiekKibicaZUlamka(aDna.x)", drogi: ["tlum"], gdzie: ["src/ui/three/stadion3d.ts", "src/ui/three/zasoby/kibic3d.ts"] },
  { typ: "steward / ochrona", rola: "steward", wiek: "ludzieSwiata (kierownik ochrony, stewardzi: +1 co sezon) / osobaTla → wiekTla", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/Mecz3D.tsx"] },
  { typ: "policjant", rola: "policjant", wiek: "ludzieSwiata (rzecznik, policjanci komendy miasta: +1 co sezon) / osobaTla → wiekTla", drogi: ["twarz", "cialo", "tlo"], gdzie: ["src/ui/three/Mecz3D.tsx"] },
  { typ: "robotnik na budowie stadionu", rola: "inna", wiek: "wiekDomyslny", drogi: ["tlo", "cialo"], gdzie: ["src/ui/three/detaleStadionu.ts"] },
  { typ: "agent piłkarski", rola: "inna", wiek: "wiekDomyslny", drogi: ["twarz", "tlo"], gdzie: ["src/ui/Transfery.tsx"] },
  { typ: "legenda w muzeum (portret z epoki)", rola: "zawodnik", wiek: "osobaWEpoce (wiek z epoki) albo wiek dziś", drogi: ["twarz"], gdzie: ["src/ui/Muzeum.tsx", "src/ui/KronikaKlubu.tsx"] },
  { typ: "reprezentant / rywal zagraniczny", rola: "zawodnik", wiek: "wiek z danych reprezentacji", drogi: ["twarz", "cialo"], gdzie: ["src/ui/reprezentacje/PodgladReprezentacji.tsx", "src/ui/PodgladKlubuEuro.tsx"] },
  { typ: "trener gracza ze zdjęcia (wizerunek)", rola: "trener", wiek: "zdjęcie bez zmian; model 3D — opcjonalnie", drogi: ["cialo"], gdzie: ["src/ui/wizerunek/index.ts"] },
];
