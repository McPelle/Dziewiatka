// Ręczne źródło gracza: pliki CSV w scripts/aktualizacja-swiata/reczne/<RRRR-RR>/ (osobno dla każdego sezonu) (separator „;”, UTF-8, pierwszy wiersz = nagłówek,
// linie od „#” pomijane). To obejście tam, gdzie żadnego źródła nie da się legalnie odczytać (numery na koszulkach przy
// blokadzie Transfermarktu, sztaby szkoleniowe, zgłoszenia do rozgrywek, nowe drużyny klasy C, nazwy sponsorów lig).
// Wpis gracza ma pewność „potwierdzona” (gracz ręczy za niego), ale w raporcie zawsze jest oznaczony jako „ręczny”.
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { KATALOG_PROGRAMU, SEZON } from "../rdzen/sciezki";
import type { FaktKadry, FaktTransferu, FaktTrenera, RodzajRuchu } from "../rdzen/typy";
import { dopasujKlub } from "../rdzen/nazwy";

export function czytajCsv(plik: string): Record<string, string>[] {
  // pliki gracza są PER SEZON: reczne/<RRRR-RR>/<plik> (wzory: reczne/_wzor/); DZ_RECZNE — katalog do prób
  const p = join(process.env.DZ_RECZNE || join(KATALOG_PROGRAMU, "reczne"), SEZON().replace("/", "-"), plik);
  if (!existsSync(p)) return [];
  const linie = readFileSync(p, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (!linie.length) return [];
  const nag = linie[0].split(";").map((x) => x.trim());
  return linie.slice(1).map((l) => { const c = l.split(";"); return Object.fromEntries(nag.map((n, i) => [n, (c[i] ?? "").trim()])); });
}

const RODZAJE: RodzajRuchu[] = ["transfer", "wypozyczenie", "powrot", "wolny", "rozwiazanie", "bez_klubu", "koniec_kariery", "rezerwy", "junior"];

/** reczne/transfery.csv: data;typ(przyjscie|odejscie);klub;osoba;inny;rodzaj;pozS;dataUr;kraj;numer;uwagi */
export function transferyReczne(klubyGry: string[], od?: string, doDnia?: string): { fakty: (FaktTransferu & { data: string })[]; bledy: string[] } {
  const fakty: (FaktTransferu & { data: string })[] = [], bledy: string[] = [];
  czytajCsv("transfery.csv").forEach((w, i) => {
    const klub = dopasujKlub(w.klub, klubyGry);
    if (!klub) { bledy.push(`transfery.csv wiersz ${i + 2}: nieznany klub „${w.klub}” (tylko E, I i II liga)`); return; }
    if (od && w.data && w.data < od) return;
    if (doDnia && w.data && w.data > doDnia) return;
    const rodzaj = (RODZAJE.includes(w.rodzaj as RodzajRuchu) ? w.rodzaj : "transfer") as RodzajRuchu;
    const m = +(w.data?.slice(5, 7) ?? 0);
    fakty.push({ data: w.data, typ: w.typ === "odejscie" ? "odejscie" : "przyjscie", klub, osoba: w.osoba, inny: w.inny || "?", rodzaj, pewny: true, okno: m >= 1 && m <= 4 ? "zima" : "lato", zrodlo: "reczne", url: "reczne/transfery.csv", poz: w.pozS || undefined,
      dane: { pozS: w.pozS || undefined, kraj: w.kraj || undefined, ...(w.dataUr ? { idZrodla: "ur:" + w.dataUr } : {}), ...(w.numer ? { kwota: "nr:" + w.numer } : {}) } });
  });
  return { fakty, bledy };
}

/** reczne/sztaby.csv: data;klub;rola;osoba;kraj — trener, asystent, trener bramkarzy, trener przygotowania, analityk… */
export function sztabyReczne(klubyGry: string[]): FaktTrenera[] {
  return czytajCsv("sztaby.csv").flatMap((w) => {
    const klub = dopasujKlub(w.klub, klubyGry);
    return klub ? [{ klub, trener: w.osoba, kraj: w.kraj || undefined, od: w.data || undefined, rola: (w.rola || "trener") as FaktTrenera["rola"], zrodlo: "reczne" as const, url: "reczne/sztaby.csv" }] : [];
  });
}

/** reczne/numery.csv: klub;osoba;numer — numery na koszulkach (gdy kadra z numerami jest niedostępna). */
export function numeryReczne(klubyGry: string[]): FaktKadry[] {
  const po = new Map<string, FaktKadry>();
  for (const w of czytajCsv("numery.csv")) {
    const klub = dopasujKlub(w.klub, klubyGry);
    if (!klub || !+w.numer) continue;
    const k = po.get(klub) ?? { klub, zawodnicy: [], zrodlo: "reczne" as const, url: "reczne/numery.csv" };
    k.zawodnicy.push({ pelne: w.osoba, numer: +w.numer });
    po.set(klub, k);
  }
  return [...po.values()];
}

/** reczne/sezon.csv: zmiana(awans|spadek|nowy|wycofany|grupa|nazwa-ligi);klub;z_ligi;do_ligi;miasto;wojewodztwo;uwagi */
export function sezonReczny(): Record<string, string>[] { return czytajCsv("sezon.csv"); }
