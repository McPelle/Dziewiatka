// Zasady reklam na strojach (i powierzchni stadionu) wg rozgrywek meczu — ze źródłami (generatorNaszywek/zrodla.ts).
// Miejsca klubowe na koszulce w grze: pierś (sponsor główny), lewy rękaw, plecy nad nazwiskiem, plecy pod numerem,
// tył karku, spodenki (lewa nogawka). Prawy rękaw — zawsze rozgrywki (naszywka). Producent — osobno (≤20 cm² UEFA).
import type { Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";

export type MiejsceStroju = "piers" | "rekaw" | "plecyGora" | "plecyDol" | "kark" | "spodenki";
export const MIEJSCA_STROJU: MiejsceStroju[] = ["piers", "rekaw", "plecyGora", "plecyDol", "kark", "spodenki"];
export type MiejsceStadionu = "naming" | "trybuna" | "bandyLED" | "banery" | "scianka" | "tablica" | "tunel" | "lawki" | "program";
export type MiejsceEkspozycji = MiejsceStroju | MiejsceStadionu;

export interface ZasadyReklam {
  /** miejsca dla sponsorów KLUBU na koszulce/spodenkach (w kolejności ważności) */ miejsca: MiejsceStroju[];
  /** maks. powierzchnia (cm²) */ limity: Partial<Record<MiejsceStroju, number>>;
  /** limity liczby logotypów: przód / tył koszulki */ maxPrzod: number; maxTyl: number;
  /** stadion: czy klub dysponuje bandami (część czasu LED dla ligi), ścianką konferencyjną, tablicą wyników */
  stadion: { bandy: boolean; ledLigi?: string; scianka: boolean; czysty?: string };
  /** sponsor na piersi i rękawie musi być sponsorem z rozgrywek krajowych (UEFA 28.03a/28.04b) */ tylkoKrajowi?: boolean;
  opis: string; zrodla: string[]; pewnosc: "V" | "V2" | "NV";
}

const PZPN_LIMITY = { piers: 350, rekaw: 64, plecyGora: 80, plecyDol: 80, kark: 30, spodenki: 200 };

export function zasadyReklam(r: Rozgrywki): ZasadyReklam {
  const z25 = zrodlo("pmBetclic2526");
  switch (r.rodzaj) {
    case "uefa": {
      // „clean stadium” (sesja 7, KROK 0 — engine/reklamyStadionu/README.md): LM — mecze LM i RUNDA PLAY-OFF (Regulamin LM 2026/27
      // art. 73.01 „as of the play-offs”); LE — mecze Ligi Europy (Regulamin LE 2026/27 art. 72.01, faza ligowa i dalej);
      // LK — Regulamin LK 2026/27 art. 70.01: prawa komercyjne meczów eliminacji i RUNDY PLAY-OFF należą do związków i klubów
      // („qualifying rights”), art. 72.01: „clean stadium” w meczach LK (faza ligowa i dalej) — jak LE (sesja 7, 23.12: luka zamknięta,
      // https://documents.uefa.com/r/Regulations-of-the-UEFA-Conference-League-2026/27/Article-70-Commercial-rights-qualifying-phase-and-play-offs-Online); eliminacje — bandy klubu.
      const czysty = r.fazaUefa === "eliminacje" || (r.fazaUefa === "playoff" && r.uefa !== "LM") ? undefined
        : r.fazaUefa === "playoff" ? "runda play-off LM: bandy, ścianki i tunel w dyspozycji UEFA (partnerzy rozgrywek)" : "faza ligowa i dalej: bandy, ścianki i tunel w dyspozycji UEFA (partnerzy rozgrywek)";
      return { miejsca: ["piers", "rekaw"], limity: { piers: 200, rekaw: 100 }, maxPrzod: 1, maxTyl: 0, stadion: { bandy: !czysty, scianka: !czysty, czysty }, tylkoKrajowi: true,
        opis: "UEFA: najwyżej 2 sponsorów — pierś (≤200 cm²) i lewy rękaw (≤100 cm², wys. ≤12 cm); bez reklam na plecach, spodenkach i getrach; zakaz tytoniu i alkoholu >15%; sponsor musi występować na koszulce w lidze krajowej",
        zrodla: [zrodlo("uefaEq2026"), zrodlo("uefaArt28")], pewnosc: "V" };
    }
    case "reprezentacja":
      return { miejsca: [], limity: {}, maxPrzod: 0, maxTyl: 0, stadion: { bandy: false, scianka: false, czysty: "mecz reprezentacji — powierzchnie PZPN/UEFA" }, opis: "Reprezentacje: reklamy na strojach meczowych zakazane", zrodla: [zrodlo("uefaEq2026")], pewnosc: "V" };
    case "pucharPolski":
      // od 2025/26 (STS): logotyp PP na JEDNYM rękawku (prawym, miejsce naszywki ligi) + logotyp PP na przodzie/śliniaku (PZPN 19.08.2025) —
      // lewy rękaw zostaje dla sponsora klubu; dawne „oba rękawy” (dokument 2012/13) już nie obowiązują
      return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki"], limity: { piers: 350, rekaw: 64, plecyGora: 80, plecyDol: 80, spodenki: 200 }, maxPrzod: 3, maxTyl: 2,
        stadion: { bandy: !r.cwiercfinalPlus, scianka: false, ledLigi: "tablica centralna PP 6×1 m", czysty: r.cwiercfinalPlus ? "od 1/4 finału wszystkie powierzchnie reklamowe stadionu w dyspozycji PZPN" : undefined },
        opis: "STS Puchar Polski: logo rozgrywek na prawym rękawie i na przodzie pod kołnierzykiem — sponsor klubu zostaje na lewym rękawie; od 1/4 finału stadion „czysty” (PZPN)", zrodla: [zrodlo("stsPzpn2025"), zrodlo("pp1213"), zrodlo("regPP2627")], pewnosc: "V2" };
    case "superpuchar":
      return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki"], limity: PZPN_LIMITY, maxPrzod: 3, maxTyl: 2, stadion: { bandy: false, scianka: false, czysty: "mecz PZPN — powierzchnie organizatora" }, opis: "Superpuchar Polski (PZPN): jak w lidze, stadion w dyspozycji organizatora", zrodla: [zrodlo("regPP2627")], pewnosc: "NV" };
    case "sparing":
      return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "kark", "spodenki"], limity: {}, maxPrzod: 3, maxTyl: 3, stadion: { bandy: true, scianka: true }, opis: "Sparing: bez regulaminu rozgrywek — tylko prawo (alkohol, tytoń)", zrodla: [zrodlo("uwtpa"), zrodlo("tyton")], pewnosc: "V" };
    default: break;
  }
  // liga / baraż / PP ZPN / superpuchar ZPN — wg szczebla
  const p = r.poziom;
  if (p === 1) return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki"], limity: PZPN_LIMITY, maxPrzod: 3, maxTyl: 2, stadion: { bandy: true, scianka: false, ledLigi: "czas LED i ścianki dla Ekstraklasy S.A. i sponsorów ligi" },
    opis: "PKO BP Ekstraklasa: prawy rękaw — naszywka ligi; klub: pierś, lewy rękaw, plecy (max 2), spodenki (lewa nogawka). Regulamin Strojów Meczowych Ekstraklasy S.A. niepubliczny — limity jak w ligach PZPN", zrodla: [zrodlo("regEkstra2627"), z25], pewnosc: "NV" };
  if (p === 2) return { miejsca: ["piers", "rekaw", "plecyDol", "kark", "spodenki"], limity: PZPN_LIMITY, maxPrzod: 3, maxTyl: 2, stadion: { bandy: true, scianka: false, ledLigi: "LED: 25 min czasu gry dla PZPN/PLP (45 min z systemem PZPN), doliczony czas — liga; tablica centralna 6×1 m; ścianki ligowe" },
    opis: "Betclic 1. Liga: śliniak (sponsor tytularny ≤96 cm²), prawy rękaw — logo ligi ≤81 cm² + sponsor rozgrywek ≤64 cm², NAD NAZWISKIEM sponsor rozgrywek ≤80 cm²; klub: przód ≤350 cm² (max 3 logotypy), lewy rękaw ≤64 cm², tył max 2, spodenki ≤200 cm² (nie na prawej nogawce z numerem)", zrodla: [z25], pewnosc: "V" };
  if (p <= 4 && r.rodzaj !== "pucharZPN") return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki"], limity: PZPN_LIMITY, maxPrzod: 3, maxTyl: 2, stadion: { bandy: true, scianka: p === 4, ledLigi: "tablica centralna 6×1 m w pierwszym rzędzie; nośniki partnerów ligi" },
    opis: `Betclic ${p - 1}. Liga: śliniak ≤96 cm², prawy rękaw — logo ligi ≤81 cm²; klub: przód ≤350 cm² (max 3), lewy rękaw ≤64 cm², tył max 2, spodenki ≤200 cm²`, zrodla: [z25], pewnosc: "V" };
  return { miejsca: ["piers", "rekaw", "plecyGora", "plecyDol", "kark", "spodenki"], limity: {}, maxPrzod: 3, maxTyl: 3, stadion: { bandy: true, scianka: true },
    opis: "Ligi i puchary ZPN: brak przepisów o reklamach na strojach — obowiązuje tylko prawo (zakaz tytoniu, alkoholu poza piwem 0,0%)", zrodla: [zrodlo("ix140"), zrodlo("uwtpa")], pewnosc: "V" };
}

/** Prawo: branża marki → dozwolone / wariant zgodny z prawem (UEFA 27.01, 31.07; u.w.t.p.a. art. 13¹; ustawa tytoniowa art. 8). */
export function prawoReklamy(nazwa: string): { dozwolona: boolean; wariant?: string; powod?: string } {
  if (/tyto|papieros|cygar|e-?papier/i.test(nazwa)) return { dozwolona: false, powod: "zakaz reklamy wyrobów tytoniowych" };
  if (/wódk|wodk|gorzel|spirytus|destylarn|whisk|likier|winiarn|winnic/i.test(nazwa)) return { dozwolona: false, powod: "zakaz reklamy alkoholu poza piwem (>15%)" };
  if (/browar|piw/i.test(nazwa) && !/0,0/.test(nazwa)) return { dozwolona: true, wariant: `${nazwa} 0,0%`, powod: "producent alkoholu nie może informować o sponsorowaniu imprez sportowych — marka bezalkoholowa 0,0%" };
  return { dozwolona: true };
}
