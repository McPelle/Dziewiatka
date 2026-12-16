// Trening 1:1 zawodnika = PLAN INDYWIDUALNY ze wspólnego treningu (engine/generatorTreningu/indywidualne.ts:
// ustawPlanIndywidualny, indywidualneDnia — ten sam wzór rozwoju, limit sztabu i deterministyczna losowość co u menedżera).
// Zasada jednego silnika (docs/ZASADA_JEDNEGO_SILNIKA.md): tu NIE ma własnego wzoru rozwoju ani Math.random.
//  • seniorzy: plan rozlicza wspólny dzień treningowy drużyny (generatorTreningu/rozliczenie.ts → indywidualneDnia),
//  • akademia: juniorzy nie są na zajęciach pierwszego zespołu, więc ta sama funkcja indywidualneDnia jest wołana
//    dla zawodnika po zajęciach akademii (jedna jednostka = 1/3 tygodnia, jak w rozliczeniu drużyny).
// Intensywność 1:1 to obciążenie (kondycja, ryzyko urazu z trening.ts: kontuzjaTreningowa), nie mnożnik rozwoju.
import type { AtrybutKlucz, StanGry, Zawodnik } from "../types";
import { DEF_UM } from "../umiejetnosci";
import { ETYKIETA_ATRYB } from "../atrybuty";
import { kontuzjaTreningowa } from "../trening";
import { indywidualneDnia, ustawPlanIndywidualny } from "../generatorTreningu/indywidualne";
import { GLOWNA_GRUPY, stanTreninguOdczyt } from "../generatorTreningu/stan";
import { nazwaCelu, wartoscCelu, type CelTreningu } from "../generatorTreningu/katalogUm";
import { losZ } from "../generatorTreningu/los";
import { dopiszZmeczenieTreningu } from "../rownowaga";
import type { AktywnoscDnia, FokusTreningu, IntensywnoscTreningu } from "./typy";

export const INTENSYWNOSC: Record<IntensywnoscTreningu, { ryzyko: number; kondycja: number; opis: string }> = {
  lekka: { ryzyko: 0.5, kondycja: 1, opis: "lekki" },
  normalna: { ryzyko: 1, kondycja: 3, opis: "normalny" },
  mocna: { ryzyko: 1.8, kondycja: 6, opis: "mocny" },
};
/** Grupy do wyboru w treningu 1:1 (każda = najważniejsza umiejętność grupy, jak w migracji dawnego treningu indywidualnego). */
export const GRUPY_TRENINGU: AtrybutKlucz[] = ["br", "obr", "czy", "pod", "dry", "str", "szy", "fiz", "prz"];

export function celFokusu(f: FokusTreningu): CelTreningu { return "grupa" in f ? GLOWNA_GRUPY[f.grupa] : f.umiej; }
export function nazwaFokusu(f: FokusTreningu): string {
  return "grupa" in f ? ETYKIETA_ATRYB[f.grupa] : DEF_UM[f.umiej]?.nazwa ?? nazwaCelu(f.umiej);
}
const plan = (s: StanGry, id: string) => stanTreninguOdczyt(s)?.indyw[id];

/** Przed dniem: plan indywidualny we wspólnym stanie treningu (z limitem sztabu). Zwraca błąd limitu albo null. */
export function przygotujTrening(s: StanGry, z: Zawodnik, akt: AktywnoscDnia): string | null {
  if (akt.rodzaj !== "trening1na1") { if (plan(s, z.id)) ustawPlanIndywidualny(s, z.id, null); return null; }
  const cel = celFokusu(akt.fokus);
  if (plan(s, z.id)?.um === cel) return null;
  return ustawPlanIndywidualny(s, z.id, cel);
}

export interface WynikTreningu { opis: string; przyrostOvr: number; zmianaKondycji: number }

/** Po dniu: rozliczenie zajęć dodatkowych. `p0`/`w0`/`ovr0` — stan sprzed dnia (wspólny dzień drużyny mógł już rozliczyć plan). */
export function zajeciaDodatkowe(s: StanGry, z: Zawodnik, akt: AktywnoscDnia, trening: boolean, przed: { p: number; w: number; ovr: number; blad: string | null }, seniorzy: boolean, klucz: string): WynikTreningu | null {
  if (akt.rodzaj === "druzyna") return null;
  if (akt.rodzaj === "odpoczynek") {
    const k0 = z.kondycja; z.kondycja = Math.min(100, z.kondycja + 8); z.morale = Math.min(100, z.morale + 1);
    return { opis: `Odpoczynek i regeneracja — kondycja ${Math.round(k0)}% → ${Math.round(z.kondycja)}%.`, przyrostOvr: 0, zmianaKondycji: z.kondycja - k0 };
  }
  if (!trening) return null;
  if (przed.blad) return { opis: `Trening 1:1 niemożliwy: ${przed.blad}`, przyrostOvr: 0, zmianaKondycji: 0 };
  if (z.kontuzja > 0) return { opis: "Uraz — zamiast treningu 1:1 zajęcia z fizjoterapeutą.", przyrostOvr: 0, zmianaKondycji: 0 };
  const I = INTENSYWNOSC[akt.intensywnosc];
  const k0 = z.kondycja;
  if (akt.intensywnosc === "mocna" && z.kondycja < 50) {
    z.kondycja = Math.max(20, z.kondycja - 2); z.forma = Math.max(-5, z.forma - 0.5);
    return { opis: `Przeciążenie: przy kondycji ${Math.round(k0)}% mocny trening 1:1 nic nie dał (forma −0,5). Odpocznij.`, przyrostOvr: 0, zmianaKondycji: z.kondycja - k0 };
  }
  // akademia: ta sama funkcja dnia indywidualnego co w rozliczeniu drużyny (jedna jednostka = 1/3 tygodnia)
  if (!seniorzy) indywidualneDnia(s, [z], 1 / 3, 0, klucz);
  const pl = plan(s, z.id);
  const cel = celFokusu(akt.fokus);
  const kPrzed = z.kondycja;
  z.kondycja = Math.max(20, z.kondycja - I.kondycja);
  // to samo odrabianie przed meczem co po zajęciach drużyny (rownowaga: mikrocykl) — mocny 1:1 zostawia połowę obciążenia
  dopiszZmeczenieTreningu(s, z.id, kPrzed - z.kondycja, akt.intensywnosc === "mocna" ? 0.5 : 1);
  // ryzyko urazu: tygodniowa szansa z trening.ts na jedną z trzech jednostek, deterministycznie (ziarno dnia)
  const r = losZ("kz1na1", z.id, klucz)();
  if (r < kontuzjaTreningowa(s, z) * I.ryzyko / 3) {
    z.kontuzja = 1;
    return { opis: `Trening 1:1 (${I.opis}): drobny uraz na zajęciach — pauza ok. tygodnia.`, przyrostOvr: z.umiej - przed.ovr, zmianaKondycji: z.kondycja - k0 };
  }
  const dw = wartoscCelu(z, cel) - przed.w;
  const dO = z.umiej - przed.ovr;
  const rozliczony = !!pl && (pl.p ?? 0) > przed.p + 1e-9;
  return {
    opis: rozliczony
      ? `Trening 1:1 (${I.opis}): ${nazwaFokusu(akt.fokus)} ${dw > 0.005 ? `+${dw.toFixed(2).replace(".", ",")}` : "bez zmian (blisko sufitu)"}${dO > 0.005 ? ` · OVR +${dO.toFixed(2).replace(".", ",")}` : ""}.`
      : `Trening 1:1 (${I.opis}): ${nazwaFokusu(akt.fokus)} — sztab nie prowadził dziś zajęć indywidualnych.`,
    przyrostOvr: dO, zmianaKondycji: z.kondycja - k0,
  };
}

/** Stan planu przed dniem (do policzenia przyrostu po dniu). */
export function stanPrzedTreningiem(s: StanGry, z: Zawodnik, akt: AktywnoscDnia, blad: string | null) {
  const cel = akt.rodzaj === "trening1na1" ? celFokusu(akt.fokus) : null;
  return { p: plan(s, z.id)?.p ?? 0, w: cel ? wartoscCelu(z, cel) : 0, ovr: z.umiej, blad };
}
