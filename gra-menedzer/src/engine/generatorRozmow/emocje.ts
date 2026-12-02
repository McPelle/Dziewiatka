// Emocje kwestii → mimika 3D (nazwy z twarzModelu.EMOCJE), walencja (−1..1, poza/gesty), intonacja głosu i etykieta.
import type { Emocja } from "./typy";

export interface InfoEmocji { etykieta: string; ikona: string; walencja: number; mina: string; ton: number; tempo: number }

export const EMOCJE_INFO: Record<Emocja, InfoEmocji> = {
  neutralna:     { etykieta: "spokojnie",       ikona: "😐", walencja: 0,     mina: "neutralna", ton: 0,     tempo: 0 },
  radosc:        { etykieta: "radość",          ikona: "😄", walencja: 0.8,   mina: "radosc",    ton: 0.08,  tempo: 0.06 },
  duma:          { etykieta: "duma",            ikona: "😌", walencja: 0.6,   mina: "radosc",    ton: 0.03,  tempo: -0.02 },
  ulga:          { etykieta: "ulga",            ikona: "😮‍💨", walencja: 0.45, mina: "radosc",    ton: -0.02, tempo: -0.05 },
  wdziecznosc:   { etykieta: "wdzięczność",     ikona: "🙏", walencja: 0.55,  mina: "radosc",    ton: 0.02,  tempo: -0.04 },
  determinacja:  { etykieta: "determinacja",    ikona: "😤", walencja: 0.3,   mina: "skupienie", ton: -0.03, tempo: 0.04 },
  rozbawienie:   { etykieta: "rozbawienie",     ikona: "😆", walencja: 0.7,   mina: "radosc",    ton: 0.1,   tempo: 0.08 },
  niepewnosc:    { etykieta: "niepewność",      ikona: "😕", walencja: -0.15, mina: "zdziwienie", ton: -0.02, tempo: -0.1 },
  zaskoczenie:   { etykieta: "zaskoczenie",     ikona: "😮", walencja: 0.05,  mina: "zdziwienie", ton: 0.1,   tempo: 0.05 },
  zawstydzenie:  { etykieta: "zakłopotanie",    ikona: "😳", walencja: -0.25, mina: "zdziwienie", ton: -0.04, tempo: -0.08 },
  niepokoj:      { etykieta: "niepokój",        ikona: "😟", walencja: -0.35, mina: "zmeczenie", ton: 0.02,  tempo: 0.03 },
  smutek:        { etykieta: "smutek",          ikona: "😔", walencja: -0.55, mina: "porazka",   ton: -0.08, tempo: -0.12 },
  rozczarowanie: { etykieta: "rozczarowanie",   ikona: "😞", walencja: -0.5,  mina: "porazka",   ton: -0.06, tempo: -0.08 },
  frustracja:    { etykieta: "frustracja",      ikona: "😣", walencja: -0.65, mina: "krzyk",     ton: 0.03,  tempo: 0.08 },
  zlosc:         { etykieta: "złość",           ikona: "😠", walencja: -0.9,  mina: "krzyk",     ton: -0.02, tempo: 0.12 },
  ironia:        { etykieta: "ironia",          ikona: "😏", walencja: -0.2,  mina: "skupienie", ton: 0.04,  tempo: -0.03 },
  chlod:         { etykieta: "chłód",           ikona: "🧊", walencja: -0.3,  mina: "neutralna", ton: -0.05, tempo: -0.04 },
};
export const infoEmocji = (e: Emocja | string | undefined): InfoEmocji => EMOCJE_INFO[(e ?? "neutralna") as Emocja] ?? EMOCJE_INFO.neutralna;

/** Pauza przed kwestią (ms) wynikająca z emocji — zawahanie, cisza po ciosie. */
export function pauzaEmocji(e: Emocja, gadatliwosc: number): number {
  const baza: Partial<Record<Emocja, number>> = { smutek: 1400, rozczarowanie: 1100, niepewnosc: 900, zawstydzenie: 800, chlod: 700, zlosc: 150, zaskoczenie: 300, frustracja: 250 };
  return Math.round((baza[e] ?? 400) * (1.3 - gadatliwosc * 0.6));
}
