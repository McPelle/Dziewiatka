// Okna transferowe dla KAŻDEGO szczebla wg dzisiejszej daty kalendarza gry (żywy rynek AI w całym świecie, nie tylko
// w lidze gracza). Te same zasady co kalendarz.oknoTransferowe (uchwała PZPN o statusie zawodników + komunikaty ZPN):
// ligi zawodowe (Ekstraklasa–II liga): lato 1 VII – 8 IX, zima 1 II – ok. 25 II; amatorskie (III liga → klasa B):
// lato 1 VII – 30 IX, zima 1 II – początek kwietnia. Po zakończeniu sezonu (czerwiec) — okno letnie już „za pasem”.
import { dataGry } from "../extranet";
import { ligaZawodowa } from "../kalendarz";
import type { StanGry } from "../types";

export type Okno = "letnie" | "zimowe" | null;

export function oknoWDniu(d: Date, poziom: number): Okno {
  const m = d.getMonth(), dz = d.getDate(), zaw = ligaZawodowa(poziom);
  if (m === 6 || m === 7) return "letnie";
  if (m === 8 && (!zaw || dz <= 8)) return "letnie";
  if (m === 1 && (!zaw || dz <= 25)) return "zimowe";
  if (m === 2 && !zaw) return "zimowe";
  if (!zaw && m === 3 && dz <= 10) return "zimowe";
  return null;
}

/** Okno dla szczebla „dziś” (data z kalendarza gry). */
export function oknoSzczebla(s: StanGry, poziom: number): Okno {
  if (s.koniecSezonu) return "letnie";
  try { return oknoWDniu(dataGry(s), poziom); } catch { return null; }
}

/** Ostatnie dni okna (gorączka transferowa, „deadline day”). */
export function koncowkaOkna(s: StanGry, poziom: number): boolean {
  if (!oknoSzczebla(s, poziom)) return false;
  try { const d = dataGry(s); d.setDate(d.getDate() + 3); return oknoWDniu(d, poziom) == null; } catch { return false; }
}
