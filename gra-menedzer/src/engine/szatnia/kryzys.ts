// P66 (2.1.20): spadek formy i kryzys mentalny po nieudanym meczu (krytyka w mediach i u kibiców) — pętla zdarzenie → spadek →
// interwencja psychologa. Wspólne dla obu karier i obu rodzajów meczu (hak: ustalenia.ts: poKolejceSzatni — po każdym meczu
// ligowym klubu gracza, z oceną meczu z silnika). MODEL GRY, bez nowych liczb — wielkości z istniejących zdarzeń:
//  • wyzwalacz: „nieudany występ” = nota < 5 (karieraZawodnika/statystyki: opisNoty) — od tej noty mecz jest „godny” uwagi
//    mediów i kibiców (rozglos/media: poMeczuMedia, nota ≤ 5); drugi taki mecz z rzędu pogłębia kryzys;
//  • skutek: impuls pewności −6 i presji +5 na 21 dni (jak odmowa trenera po ultimatum — szatnia/prosby.ts) + forma −0,5
//    (jak przeciążenie na treningu 1:1 — karieraZawodnika/trening.ts);
//  • wyjście: rozmowa z psychologiem sportu (sztab: rola „psycholog” albo współpraca z psychologiem w planie treningu) —
//    impuls pewności +6 (jak zgoda trenera na prośbę); dobry mecz (nota ≥ 7 — „dobry mecz” w opisNoty) albo 21 dni.
import type { StanGry, Zawodnik } from "../types";
import { imieINazwisko } from "../odmiana";
import { dodajImpuls } from "./nastroj";
import { dzienGry } from "./stan";
import { stanTreninguOdczyt } from "../generatorTreningu/stan";
import { personelOdczyt } from "../generatorSztabu/stan";

export const KRYZYS = { prog: 5, dobryMecz: 7, pewnosc: -6, presja: 5, forma: -0.5, dni: 21, pomoc: 6 } as const;
export const wKryzysie = (s: StanGry, z: Zawodnik) => !!z.kryzys && dzienGry(s) - z.kryzys.od < KRYZYS.dni && z.kryzys.pomoc == null;
export function maPsychologa(s: StanGry): boolean {
  if (stanTreninguOdczyt(s)?.psycholog) return true;
  try { return !!personelOdczyt(s)?.osoby.some((x) => x.rola === "psycholog"); } catch { return false; }
}

/** Po meczu (klub gracza): zawodnicy z wyjściowej jedenastki z oceną meczu. Zwraca wpisy dla skrzynki. */
export function poMeczuKryzys(s: StanGry, zagrali: string[]): string[] {
  const out: string[] = []; const dz = dzienGry(s);
  for (const id of zagrali) {
    const z = s.zawodnicy[id]; const n = z?.ocenaMeczu; if (!z || n == null) continue;
    if (z.kryzys && dz - z.kryzys.od >= KRYZYS.dni) delete z.kryzys; // wygasł sam
    if (n >= KRYZYS.dobryMecz && z.kryzys) { delete z.kryzys; out.push(`🙂 ${imieINazwisko(z)} odzyskał pewność siebie po dobrym meczu.`); continue; }
    if (n >= KRYZYS.prog) continue;
    const glebszy = !!z.kryzys && z.kryzys.pomoc == null;
    z.kryzys = { od: dz, powod: glebszy ? "seria nieudanych meczów" : "nieudany mecz i krytyka", mecze: (glebszy ? z.kryzys!.mecze : 0) + 1 };
    dodajImpuls(s, z, KRYZYS.pewnosc, KRYZYS.presja, KRYZYS.dni);
    z.forma = Math.max(-5, z.forma + KRYZYS.forma);
    out.push(`😞 ${imieINazwisko(z)} po nieudanym meczu (nota ${String(n).replace(".", ",")}) — krytyka kibiców i mediów, spada pewność siebie${glebszy ? " — to już seria, kryzys się pogłębia" : ""}.${maPsychologa(s) ? " Pomóc może rozmowa z psychologiem." : ""}`);
  }
  return out;
}

/** Interwencja psychologa (decyzja menedżera albo zawodnika-gracza). Zwraca błąd albo null. */
export function rozmowaZPsychologiem(s: StanGry, zid: string): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  if (!wKryzysie(s, z)) return "Zawodnik nie potrzebuje teraz wsparcia psychologa.";
  if (!maPsychologa(s)) return "Klub nie współpracuje z psychologiem sportu (sztab albo plan treningu).";
  z.kryzys!.pomoc = dzienGry(s);
  dodajImpuls(s, z, KRYZYS.pomoc, 0, KRYZYS.dni);
  return null;
}

export function stanKryzysu(s: StanGry, z: Zawodnik): { aktywny: boolean; powod?: string; mecze?: number; dni?: number; pomoc: boolean; psycholog: boolean } {
  const k = z.kryzys; const akt = wKryzysie(s, z);
  return { aktywny: akt, powod: k?.powod, mecze: k?.mecze, dni: k ? Math.max(0, KRYZYS.dni - (dzienGry(s) - k.od)) : undefined, pomoc: !!k?.pomoc, psycholog: maPsychologa(s) };
}
