// Trening 1:1 zawodnika (2.0.0) na istniejącym systemie umiejętności (engine/umiejetnosci.ts: rozwinGrupe, rozwinUmiejetnosc —
// rozwój do potencjału, wagi pozycji szczegółowej). Zajęcia z drużyną nalicza silnik (dzien.ts / juniorzy.ts) — to jest dodatek.
import type { AtrybutKlucz, StanGry, Zawodnik } from "../types";
import { DEF_UM, rozwinGrupe, rozwinUmiejetnosc, um, type KluczUm } from "../umiejetnosci";
import { ETYKIETA_ATRYB } from "../atrybuty";
import type { AktywnoscDnia, FokusTreningu, IntensywnoscTreningu } from "./typy";

export const INTENSYWNOSC: Record<IntensywnoscTreningu, { mn: number; kondycja: number; opis: string }> = {
  lekka: { mn: 0.6, kondycja: 1, opis: "lekki" },
  normalna: { mn: 1, kondycja: 3, opis: "normalny" },
  mocna: { mn: 1.5, kondycja: 6, opis: "mocny" },
};
/** Grupy do wyboru w treningu 1:1 (dawne atrybuty). */
export const GRUPY_TRENINGU: AtrybutKlucz[] = ["br", "obr", "czy", "pod", "dry", "str", "szy", "fiz", "prz"];

export function nazwaFokusu(f: FokusTreningu): string {
  return "grupa" in f ? ETYKIETA_ATRYB[f.grupa] : DEF_UM[f.umiej]?.nazwa ?? f.umiej;
}
const wartoscFokusu = (z: Zawodnik, f: FokusTreningu): number => "grupa" in f ? (z.atrybuty?.[f.grupa] ?? 0) : um(z, f.umiej);

/** Mnożnik rozwoju z wieku (młodzi szybciej) i zapasu do potencjału. */
function mnoznik(z: Zawodnik): number {
  const w = z.wiek <= 18 ? 1.2 : z.wiek <= 21 ? 1 : z.wiek <= 25 ? 0.75 : 0.45;
  const zapas = Math.max(0, Math.min(1, (z.potencjal - z.umiej) / 8 + 0.2));
  const prof = um(z, "prof" as KluczUm) / 100; // ukryty profesjonalizm: sumienność na zajęciach
  return w * zapas * (0.85 + prof * 0.3);
}

export interface WynikTreningu { opis: string; przyrostOvr: number; zmianaKondycji: number }

/** Jeden dzień zajęć dodatkowych zawodnika. `trening` = czy tego dnia są zajęcia (dzień treningowy / okres przygotowawczy). */
export function zajeciaDodatkowe(s: StanGry, z: Zawodnik, akt: AktywnoscDnia, trening: boolean): WynikTreningu | null {
  void s;
  if (akt.rodzaj === "druzyna") return null;
  if (akt.rodzaj === "odpoczynek" || !trening) {
    if (akt.rodzaj !== "odpoczynek") return null;
    const k0 = z.kondycja; z.kondycja = Math.min(100, z.kondycja + 8); z.morale = Math.min(100, z.morale + 1);
    return { opis: `Odpoczynek i regeneracja — kondycja ${Math.round(k0)}% → ${Math.round(z.kondycja)}%.`, przyrostOvr: 0, zmianaKondycji: z.kondycja - k0 };
  }
  if (z.kontuzja > 0) return { opis: "Uraz — zamiast treningu 1:1 zajęcia z fizjoterapeutą.", przyrostOvr: 0, zmianaKondycji: 0 };
  const I = INTENSYWNOSC[akt.intensywnosc];
  const k0 = z.kondycja, ovr0 = z.umiej, w0 = wartoscFokusu(z, akt.fokus);
  if (akt.intensywnosc === "mocna" && z.kondycja < 50) {
    z.kondycja = Math.max(20, z.kondycja - 2); z.forma = Math.max(-5, z.forma - 0.5);
    return { opis: `Przeciążenie: przy kondycji ${Math.round(k0)}% mocny trening 1:1 nic nie dał (forma −0,5). Odpocznij.`, przyrostOvr: 0, zmianaKondycji: z.kondycja - k0 };
  }
  const d = 0.09 * I.mn * mnoznik(z) * (0.7 + Math.random() * 0.6);
  if ("grupa" in akt.fokus) rozwinGrupe(z, akt.fokus.grupa, d); else rozwinUmiejetnosc(z, akt.fokus.umiej, d * 2.5);
  z.kondycja = Math.max(20, z.kondycja - I.kondycja);
  const dw = wartoscFokusu(z, akt.fokus) - w0;
  const dO = z.umiej - ovr0;
  return {
    opis: `Trening 1:1 (${I.opis}): ${nazwaFokusu(akt.fokus)} ${dw > 0.005 ? `+${dw.toFixed(2).replace(".", ",")}` : "bez zmian (blisko sufitu)"}${dO > 0.005 ? ` · OVR +${dO.toFixed(2).replace(".", ",")}` : ""}.`,
    przyrostOvr: dO, zmianaKondycji: z.kondycja - k0,
  };
}
