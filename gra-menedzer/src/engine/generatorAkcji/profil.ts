// Profil szczebla rozgrywek: jak NAPRAWDĘ wygląda gra od Ekstraklasy do klasy C.
// Wyżej — budowanie od bramkarza, pressing, VAR; niżej — długa piłka, walka o zbitki, nierówne boiska,
// błędy bramkarzy, sędzia bez asystentów zawodowych. Wartości to udziały/skłonności (0..1), nie stałe silnika.

export interface ProfilSzczebla {
  poziom: number;
  /** VAR — tylko tam, gdzie realnie jest (Ekstraklasa, 1. Liga; tak jak w silniku meczu). */
  var: boolean;
  /** skłonność do gry długą piłką / wykopem bramkarza */
  dlugie: number;
  /** skłonność do krótkiego wyprowadzenia od bramkarza */
  odBramkarza: number;
  /** odsetek goli z gry, przy których zawinił bramkarz */
  bladBramkarza: number;
  /** technika (drybling, kombinacje) 0..1 */
  technika: number;
  /** pressing wysoki — jak często zespoły w ogóle go stosują */
  pressing: number;
  /** długie wyrzuty z autu w pole karne */
  wyrzutAutu: number;
  boisko: "hybrydowe" | "dobre" | "nierowne" | "kartoflisko";
}

const T = <K extends keyof ProfilSzczebla>(k: K, w: ProfilSzczebla[K][]) => w;
const VAR = T("var", [true, true, false, false, false, false, false, false, false]);
const DLUGIE = [0.16, 0.22, 0.3, 0.38, 0.46, 0.54, 0.6, 0.66, 0.7];
const OD_BR = [0.55, 0.45, 0.36, 0.28, 0.2, 0.14, 0.1, 0.07, 0.05];
const BLAD_BR = [0.03, 0.04, 0.05, 0.07, 0.09, 0.12, 0.15, 0.18, 0.2];
const TECH = [0.85, 0.75, 0.66, 0.57, 0.48, 0.4, 0.33, 0.27, 0.22];
const PRESS = [0.6, 0.5, 0.42, 0.34, 0.27, 0.2, 0.15, 0.12, 0.1];
const AUT = [0.08, 0.1, 0.12, 0.15, 0.18, 0.22, 0.26, 0.3, 0.32];
const BOISKO = T("boisko", ["hybrydowe", "dobre", "dobre", "dobre", "nierowne", "nierowne", "kartoflisko", "kartoflisko", "kartoflisko"]);

export function profilSzczebla(poziom: number): ProfilSzczebla {
  const i = Math.max(0, Math.min(8, Math.round(poziom) - 1));
  return { poziom: i + 1, var: VAR[i], dlugie: DLUGIE[i], odBramkarza: OD_BR[i], bladBramkarza: BLAD_BR[i], technika: TECH[i], pressing: PRESS[i], wyrzutAutu: AUT[i], boisko: BOISKO[i] };
}
