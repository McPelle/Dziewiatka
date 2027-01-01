// 2.4.0 (LMC1) — LUDZIE MECZU: osoby przy boisku, których nie ma w rejestrze ludzi świata (ludzieSwiata trzyma kierownika ochrony, stewardów, czterech
// policjantów, ultrasów, gniazdowego i jednego fotoreportera). Pomysł, grupy, wiek i roczne odejścia z gałęzi agent-ludzie-2118 (engine/ludzieMeczu);
// tam około stu osób na stadion trafiało do zapisu gry, tu osoba wynika z trwałego klucza (stadion klubu albo miasto + stanowisko + pokolenie),
// więc zapis nie rośnie, a stare zapisy działają bez zmian. Ta sama osoba stoi na tym samym miejscu na każdym meczu, bez względu na rywala, co sezon
// jest o rok starsza, a gdy odejdzie, zastępuje ją nowa. Odejścia to mechanika gry, nie dane statystyczne. Bez Math.random i bez trybu kariery.
import { haszDna, losDna, type RolaOsoby } from "./dna";
import { plecTla, type RolaTla } from "./generatorStarzenia/tlo";
import { zapamietajWiek } from "./generatorStarzenia/rejestr";
import type { StanGry } from "./types";

export type GrupaMeczu = "policjant" | "konny" | "fotoreporter" | "operator" | "ratownik" | "podajacy" | "dzialacz" | "bebniarz" | "maskotka" | "gosc";
interface OpisGrupy { zakres: "klub" | "miasto"; rola: RolaOsoby; wiek: [number, number]; /** szansa odejścia w roku */ odejscie: number }
export const GRUPY_MECZU: Record<GrupaMeczu, OpisGrupy> = {
  policjant: { zakres: "miasto", rola: "policjant", wiek: [22, 52], odejscie: 0.07 }, konny: { zakres: "miasto", rola: "policjant", wiek: [24, 52], odejscie: 0.07 },
  fotoreporter: { zakres: "miasto", rola: "dziennikarz", wiek: [22, 64], odejscie: 0.06 }, operator: { zakres: "klub", rola: "dziennikarz", wiek: [22, 62], odejscie: 0.06 },
  ratownik: { zakres: "klub", rola: "inna", wiek: [22, 60], odejscie: 0.08 }, podajacy: { zakres: "klub", rola: "inna", wiek: [11, 17], odejscie: 0 }, dzialacz: { zakres: "klub", rola: "inna", wiek: [38, 72], odejscie: 0.06 },
  gosc: { zakres: "klub", rola: "inna", wiek: [35, 76], odejscie: 0.06 },
  bebniarz: { zakres: "klub", rola: "kibic", wiek: [18, 40], odejscie: 0.1 }, maskotka: { zakres: "klub", rola: "inna", wiek: [18, 34], odejscie: 0.1 },
};
export interface OsobaMeczu { id: string; dna: number; wiek: number; plec: "M" | "K"; /** 0 — pierwsza osoba na tym miejscu, dalej kolejne */ pokolenie: number }
/** sezon, od którego liczone są pokolenia (początek świata gry) */ const START = 2026;
const los = (k: string) => losDna(haszDna(k))();
const pamiec = new Map<string, OsobaMeczu>();

/** Osoba nr `nr` z grupy `g` na stadionie klubu w bieżącym sezonie. */
export function osobaMeczu(s: Pick<StanGry, "sezon" | "kluby"> | undefined, klubId: string, g: GrupaMeczu, nr: number): OsobaMeczu {
  const op = GRUPY_MECZU[g], miasto = s?.kluby?.[klubId]?.miasto?.trim(), zakres = op.zakres === "miasto" && miasto ? `m:${miasto}` : `k:${klubId}`, sezon = Math.max(START, s?.sezon ?? START), kl = `${g}|${zakres}|${nr}|${sezon}`;
  let o = pamiec.get(kl); if (!o) {
    const klucz = (p: number) => `mecz:${g}:${zakres}:${nr}${p ? `#${p}` : ""}`, nowy = (p: number, dolny: boolean) => { const [a, b] = op.wiek, u = los(`${klucz(p)}|wiek`); return a + Math.floor(u * ((dolny ? Math.min(b, a + Math.max(1, Math.round((b - a) * 0.45))) : b) - a + 1)); }; // następca przychodzi młodszy
    let p = 0, ur = START - nowy(0, false); for (let y = START + 1; y <= sezon; y++) if (y - ur > op.wiek[1] || (op.odejscie > 0 && los(`${klucz(p)}|odejscie|${y}`) < op.odejscie)) { p++; ur = y - nowy(p, true); }
    const dna = haszDna(klucz(p)) >>> 0; o = { id: `lm-${g}-${dna.toString(36)}`, dna, wiek: sezon - ur, plec: plecTla(dna, op.rola as RolaTla), pokolenie: p }; if (pamiec.size > 4000) pamiec.clear(); pamiec.set(kl, o); }
  zapamietajWiek(o.dna, o.wiek); return o;
}
