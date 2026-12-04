// Trener AI w meczu — zmiana USTAWIENIA wg wyniku, minuty i zmęczenia (nastawienie i zmiany zawodników robi już silnik
// meczu z charakterem trenera: generatorAkcji/trenerAI). Goniący wynik dokłada napastnika (4-5-1 → 4-4-2 → 4-3-3 / 3-4-3),
// prowadzący w końcówce zamyka środek albo przechodzi na trójkę/piątkę obrońców. Hazardzista ryzykuje wcześniej, uparty
// trzyma się planu (elastyczność z DNA trenera). Poziom trudności gry: na „trudnym” i „legendarnym” trener rywala gracza
// reaguje szybciej i trafniej.
import type { CharakterTrenera } from "../generatorAkcji/trenerAI";
import type { StanGry } from "../types";

const GONI: Record<string, string> = {
  "5-4-1": "5-3-2", "5-3-2": "4-4-2", "5-2-3": "4-3-3", "4-5-1": "4-4-2", "4-1-4-1": "4-4-2", "4-3-2-1": "4-4-2",
  "4-4-1-1": "4-4-2", "4-2-3-1": "4-4-2", "3-5-2": "3-4-3", "3-4-1-2": "3-4-3", "4-4-2 diament": "4-4-2",
};
const GONI_VABANK: Record<string, string> = { "4-4-2": "3-4-3", "4-3-3": "3-4-3" };
const BRONI: Record<string, string> = {
  "4-3-3": "4-5-1", "4-4-2": "4-5-1", "4-2-3-1": "4-1-4-1", "3-4-3": "5-4-1", "3-5-2": "5-3-2", "3-4-1-2": "5-3-2",
  "4-4-1-1": "4-5-1", "4-4-2 diament": "4-1-4-1", "5-2-3": "5-4-1",
};

/** Mnożnik „bystrości” trenera AI rywala gracza wg poziomu trudności (reakcja szybsza / trafniejsza). */
export function bystroscAI(s: StanGry): number {
  const t = (s as { trudnosc?: string }).trudnosc ?? "normalny";
  return t === "latwy" ? 0.8 : t === "trudny" ? 1.15 : t === "legendarny" ? 1.3 : 1;
}

/** Nowe ustawienie (albo null): `roznica` — bramki drużyny minus rywala, `zmeczenie` — średnia kondycja XI. */
export function formacjaNaWynik(s: StanGry, ch: CharakterTrenera, obecna: string, roznica: number, min: number, kondycja: number, juzZmienial: number, przeciwkoGraczowi: boolean): string | null {
  if (juzZmienial >= 2 || (globalThis as any).__BEZ_FORM) return null;
  const b = przeciwkoGraczowi ? bystroscAI(s) : 1;
  const elast = ch.elastycznosc * b;
  if (elast < 0.3) return null; // uparty — gra swoje
  if (roznica < 0) {
    const od = Math.max(55, ch.ofensywaOd + 8 - ch.ryzyko * 10 - (roznica <= -2 ? 6 : 0) - (b - 1) * 20);
    if (min < od) return null;
    if (juzZmienial >= 1 && min >= 82 && ch.ryzyko > 0.5 && GONI_VABANK[obecna]) return GONI_VABANK[obecna];
    return juzZmienial === 0 ? (GONI[obecna] ?? (ch.ryzyko > 0.65 ? GONI_VABANK[obecna] ?? null : null)) : null;
  }
  if (roznica > 0 && juzZmienial === 0) {
    const od = Math.max(70, ch.obronaOd + 6 + ch.ryzyko * 8 - (kondycja < 65 ? 6 : 0) - (b - 1) * 15);
    if (min < od || (roznica >= 3 && ch.ryzyko > 0.4)) return null;
    return BRONI[obecna] ?? null;
  }
  return null;
}

/** Opis zmiany ustawienia do relacji (bez nazwisk — nazwisko dokłada generator tekstów trenera). */
export function opisZmianyUstawienia(nazwaM: string, nazwaD: string, z: string, na: string, goni: boolean): string {
  return goni
    ? `📐 Zmiana ustawienia ${nazwaD}: z ${z} na ${na} — więcej ludzi z przodu, ${na.startsWith("3") ? "trójka z tyłu i ryzyko pełną gębą" : "dodatkowy napastnik"}.`
    : `📐 ${nazwaM} zamyka mecz: z ${z} na ${na} — ${na.startsWith("5") ? "piątka obrońców" : "dodatkowy pomocnik w środku"}, gra na utrzymanie wyniku.`;
}
