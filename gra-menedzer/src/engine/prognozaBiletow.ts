// P86 (2.1.22, sesja 2): prognoza frekwencji i wpływu z bramki na najbliższy mecz u siebie przy różnych cenach biletów.
// Ten sam model co rozliczenie meczu (derby.ts: frekwencjaOczekiwana — bez losowania; elastyczność wg meczu: elastycznoscMeczu),
// wpływ = (widzowie − posiadacze karnetów) × cena bazowa szczebla (swiat.ts: BILET) × mnożnik ceny — jak sezon.ts („B3”).
// Pozostałe czynniki dnia meczu (pogoda, zaufanie kibiców, seria, termin TV) liczą się dopiero w dniu meczu — prognoza ich nie zgaduje.
// MODEL (bez przepisu): elastyczność i jej mnożniki — engine/derby.ts. Limit: pojemność stadionu (dopuszczona liczba miejsc).
import type { StanGry } from "./types";
import { BILET } from "./swiat";
import { elastycznoscMeczu, frekwencjaOczekiwana, jestDerby } from "./derby";

export const POZIOMY_CEN: [string, number][] = [["Tani", 0.7], ["Normalny", 1], ["Drożej", 1.3], ["Premium", 1.6]];

export interface PrognozaBiletow { rywal: string; kolejka: number; derby: boolean; elastycznosc: number; wiersze: { et: string; cena: number; widzowie: number; wplyw: number }[] }

/** Najbliższy mecz ligowy u siebie (od bieżącej kolejki) albo null. */
export function prognozaBiletow(s: StanGry): PrognozaBiletow | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const liga = s.ligi[k.poziom - 1]; if (!liga) return null;
  for (let r = s.kolejka; r < liga.terminarz.length; r++) {
    const para = liga.terminarz[r]?.find(([a]) => a === s.mojKlub); if (!para) continue;
    const g = para[1], karn = Math.round((s.karnety ?? 0) * k.pojemnosc), baza = BILET[Math.min(BILET.length - 1, k.poziom - 1)];
    const wiersze = POZIOMY_CEN.map(([et, c]) => { const w = frekwencjaOczekiwana(s, s.mojKlub, g, 0, c); return { et, cena: Math.round(baza * c), widzowie: w, wplyw: Math.round(Math.max(0, w - karn) * baza * c) }; });
    return { rywal: g, kolejka: r, derby: !!jestDerby(s, s.mojKlub, g), elastycznosc: elastycznoscMeczu(s, s.mojKlub, g), wiersze };
  }
  return null;
}
