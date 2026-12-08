// Limity kadr i zgłoszeń do rozgrywek wg szczebla (stan 2026/27; w UI bez źródeł).
//
// Ekstraklasa — regulamin rozgrywek (art. 9 „Zasady uprawnień”, w tym brzmieniu od 2020/21, kolejne edycje przenoszą go
// z przesunięciem rocznika):
//  • lista A: najwyżej 25 zawodników w sezonie; miejsca 18–22 tylko dla zawodników szkolonych w federacji (PZPN), miejsca
//    23–25 tylko dla szkolonych w klubie („homegrown”: 3 pełne sezony albo 36 miesięcy w klubie / w polskich klubach
//    między 15. a 21. rokiem życia, wypożyczenie do innego polskiego klubu liczy się do federacji, nie do klubu);
//    na miejscach 1–17 — dowolni zawodnicy. Gdy lista A jest pełna, nowego zawodnika zgłasza się tylko w zamian za
//    skreślonego (rozwiązanie kontraktu, przewlekła kontuzja).
//  • lista B: bez limitu — młodzieżowcy (w 2026/27 rocznik 2005 i młodsi) z polskim obywatelstwem albo szkoleni w klubie;
//    młodzi cudzoziemcy nieszkoleni w klubie — tylko na miejscach 1–5 listy B.
//  • cudzoziemcy: dowolna liczba (art. 9.3); wymogu młodzieżowca na boisku już nie ma (program „Młodzieżowiec 2.0”).
// Betclic 1., 2. i 3. Liga — regulamin rozgrywek 2025/26 (uchwała Zarządu PZPN): dowolna liczba uprawnionych zawodników,
//   także spoza UE (na boisku jednocześnie najwyżej 2), do protokołu najwyżej 20 nazwisk.
// IV liga i niżej (regulaminy wojewódzkich ZPN): liczba zawodników uprawnionych do gry w klubie nie jest ograniczona.
//
// UPROSZCZENIA GRY (zaznaczone wprost):
//  • poniżej Ekstraklasy regulamin nie zna limitu kadry — gra stosuje „limit kadry” jako granicę rozsądku (budżet płac,
//    miejsce w szatni, protokół 18–20 nazwisk): 28 w I lidze … 22 w klasach A–C. Klub AI trzyma się niższego „celu”;
//  • lista B w Ekstraklasie: regulamin jej nie ogranicza, gra przyjmuje najwyżej 8 nazwisk (klub AI: 3–4);
//  • rocznik listy B = zawodnik, który w dniu startu sezonu ma najwyżej 21 lat;
//  • „szkolony w klubie / w federacji” liczony z historii kariery (lata w klubie między 15. a 21. r.ż.) i z pola wychowanek.
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import type { StanGry } from "../types";

export interface ListaA { max: number; dowolne: number; federacja: number; klub: number }
export interface ListaB { wiekMax: number; obcyMax: number; maxGra: number }
export interface PrzepisyKadry {
  szczebel: Szczebel;
  /** najwyższa liczba zawodników w kadrze pierwszego zespołu (Ekstraklasa: lista A + lista B) */
  limit: number;
  /** ile trzyma klub AI po porządkach w oknie */
  celAI: number;
  /** minimum kadry (11 + rezerwowi, w tym 2 bramkarzy) */
  minimum: number;
  /** czy limit wynika wprost z regulaminu (Ekstraklasa), czy to granica gry */
  zRegulaminu: boolean;
  listaA?: ListaA;
  listaB?: ListaB;
  /** limit nazwisk w protokole meczowym (gdy znany z regulaminu szczebla centralnego) */
  protokol?: number;
}

export const LISTA_A_EKSTRAKLASY: ListaA = { max: 25, dowolne: 17, federacja: 5, klub: 3 };
export const LISTA_B_EKSTRAKLASY: ListaB = { wiekMax: 21, obcyMax: 5, maxGra: 8 };

const TABELA: Record<Szczebel, { limit: number; celAI: number; protokol?: number }> = {
  ekstraklasa: { limit: 25 + LISTA_B_EKSTRAKLASY.maxGra, celAI: 28, protokol: 20 },
  "1liga": { limit: 28, celAI: 26, protokol: 20 },
  "2liga": { limit: 26, celAI: 24, protokol: 20 },
  "3liga": { limit: 26, celAI: 23, protokol: 20 },
  "4liga": { limit: 25, celAI: 22 },
  "5liga": { limit: 24, celAI: 21 },
  okregowa: { limit: 24, celAI: 21 },
  A: { limit: 22, celAI: 20 },
  B: { limit: 22, celAI: 19 },
  C: { limit: 22, celAI: 18 },
};

export function przepisyKadrySzczebla(sz: Szczebel): PrzepisyKadry {
  const t = TABELA[sz];
  const ekstra = sz === "ekstraklasa";
  return {
    szczebel: sz, limit: t.limit, celAI: t.celAI, minimum: 16, zRegulaminu: ekstra, protokol: t.protokol,
    ...(ekstra ? { listaA: LISTA_A_EKSTRAKLASY, listaB: LISTA_B_EKSTRAKLASY } : {}),
  };
}
export const przepisyKadry = (s: StanGry, poziom: number): PrzepisyKadry => przepisyKadrySzczebla(szczebelPoziomu(s, poziom));

/** Zasady w skrócie (UI — bez źródeł). */
export function zasadyKadry(p: PrzepisyKadry): string[] {
  if (p.listaA && p.listaB) return [
    `Lista A: najwyżej ${p.listaA.max} zawodników w sezonie. Miejsca 1–${p.listaA.dowolne} — dowolni zawodnicy, ${p.listaA.dowolne + 1}–${p.listaA.dowolne + p.listaA.federacja} — tylko szkoleni w Polsce, ${p.listaA.max - p.listaA.klub + 1}–${p.listaA.max} — tylko wychowankowie klubu.`,
    `Lista B: młodzieżowcy (do ${p.listaB.wiekMax} lat) z polskim obywatelstwem albo szkoleni w klubie; młodzi cudzoziemcy spoza klubu — najwyżej ${p.listaB.obcyMax}. Gra przyjmuje do ${p.listaB.maxGra} nazwisk na liście B.`,
    "Szkolony w klubie: co najmniej 3 sezony w klubie między 15. a 21. rokiem życia. Szkolony w Polsce: tyle samo w polskich klubach.",
    "Cudzoziemców w kadrze może być dowolnie wielu, ale bez wychowanków i szkolonych w Polsce zgłosisz tylko 17 nazwisk na liście A.",
    "Gdy lista A jest pełna, nowego zawodnika zgłosisz tylko za kogoś skreślonego (sprzedaż, wypożyczenie, rozwiązanie umowy, rezerwy).",
  ];
  return [
    `Limit kadry pierwszego zespołu: ${p.limit} zawodników.${p.protokol ? ` Do protokołu meczowego wpisujesz najwyżej ${p.protokol} nazwisk.` : ""}`,
    "Zawodnik ponad limit nie jest zgłoszony — trenuje, ale nie zagra w meczu o punkty.",
    ...(p.szczebel === "1liga" || p.szczebel === "2liga" || p.szczebel === "3liga" ? ["Zawodnicy spoza Unii Europejskiej: w kadrze bez ograniczeń, na boisku jednocześnie najwyżej dwóch."] : []),
    "Zrób miejsce: sprzedaż, wypożyczenie, rozwiązanie umowy albo przesunięcie do rezerw (jeśli klub ma drugi zespół).",
  ];
}
