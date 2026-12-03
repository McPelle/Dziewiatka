// Prawdziwy wzrost i waga osób (Ekstraklasa → II liga, trenerzy, sędziowie) — assets/budowa-realna/*.json
// (format: assets/budowa-realna/README.md). Pliki zbierane są stopniowo; brakujące/puste = gra generuje z DNA
// (engine/budowa.ts). Moduł danych — nie importuje silnika (bez cykli).
import EKSTRAKLASA from "../../assets/budowa-realna/ekstraklasa.json";
import I_LIGA from "../../assets/budowa-realna/i-liga.json";
import II_LIGA from "../../assets/budowa-realna/ii-liga.json";
import TRENERZY from "../../assets/budowa-realna/trenerzy.json";
import SEDZIOWIE from "../../assets/budowa-realna/sedziowie.json";

export interface BudowaRealna { w?: number; k?: number; zw?: string; zk?: string }

/** Normalizacja klucza: małe litery, bez polskich znaków/diakrytyków, pojedyncze spacje (rostery bywają bez ogonków). */
export function normKlucz(s: string): string {
  return s.toLowerCase().replace(/ł/g, "l").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}

let INDEKS: Map<string, BudowaRealna> | null = null;
function indeks(): Map<string, BudowaRealna> {
  if (INDEKS) return INDEKS;
  INDEKS = new Map();
  for (const plik of [EKSTRAKLASA, I_LIGA, II_LIGA, TRENERZY, SEDZIOWIE] as unknown[]) {
    if (!plik || typeof plik !== "object") continue;
    for (const [k, v] of Object.entries(plik as Record<string, unknown>)) {
      if (!v || typeof v !== "object") continue;
      const o = v as BudowaRealna;
      const w = typeof o.w === "number" && o.w >= 140 && o.w <= 215 ? o.w : undefined;
      const kg = typeof o.k === "number" && o.k >= 40 && o.k <= 160 ? o.k : undefined;
      if (!w && !kg) continue;
      INDEKS.set(normKlucz(k), { w, k: kg, zw: o.zw, zk: o.zk });
    }
  }
  return INDEKS;
}

/** Liczba wpisów prawdziwych danych (tester pokrycia). */
export function liczbaBudowRealnych(): number { return indeks().size; }

/**
 * Prawdziwy wzrost/waga: najpierw „Imię Nazwisko|DD.MM.RRRR”, potem „Imię Nazwisko|klub:<nazwa>”, dla sędziów „Imię Nazwisko|sedzia”.
 */
export function budowaRealna(imie: string, nazwisko: string, o: { dataUr?: string; klub?: string; sedzia?: boolean } = {}): BudowaRealna | undefined {
  const ix = indeks();
  if (!ix.size) return undefined;
  const osoba = `${imie} ${nazwisko}`;
  if (o.sedzia) return ix.get(normKlucz(`${osoba}|sedzia`));
  if (o.dataUr) { const t = ix.get(normKlucz(`${osoba}|${o.dataUr}`)); if (t) return t; }
  if (o.klub) { const t = ix.get(normKlucz(`${osoba}|klub:${o.klub}`)); if (t) return t; }
  return undefined;
}
