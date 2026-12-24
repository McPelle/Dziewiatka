// Klasyfikacje i historia rozgrywek — wspólne narzędzia statystyk gry (dopisane w 2.1.23 c; bez zmian w liczeniu 11 × 11).
// Czyste funkcje bez losowania: ranking strzelców z rzeczywistych zdarzeń meczów, rozstrzygnięcie króla strzelców, gdy część
// rozgrywek gra się w tle bez zapisu strzelców (wtedy znana jest tylko liczba goli lidera — bez nazwiska), i dopisywanie
// rozstrzygniętych edycji do lekkiej historii (najnowsze pierwsze, ograniczona długość — rozmiar zapisu).

/** Gole zawodnika w rozgrywkach (z zapisu meczów, nigdy wymyślone). */
export interface StrzelecKlasyfikacji { kto: string; druzyna: string; gole: number }
/** Król strzelców: `kto` puste — lider spoza zapisu (mecze w tle bez strzelców), znana tylko liczba goli. */
export interface KrolStrzelcow { kto?: string; druzyna?: string; gole: number; exAequo?: string[] }

/** Klasyfikacja strzelców: łączy wpisy tej samej osoby w tej samej drużynie, malejąco po golach, przy równej liczbie — alfabetycznie. */
export function klasyfikacjaStrzelcow(lista: readonly StrzelecKlasyfikacji[], ile = 10): StrzelecKlasyfikacji[] {
  const m = new Map<string, StrzelecKlasyfikacji>();
  for (const x of lista) { if (!(x.gole > 0)) continue; const k = `${x.kto}|${x.druzyna}`; const w = m.get(k) ?? { kto: x.kto, druzyna: x.druzyna, gole: 0 }; w.gole += x.gole; m.set(k, w); }
  return [...m.values()].sort((a, b) => b.gole - a.gole || a.kto.localeCompare(b.kto, "pl")).slice(0, ile);
}

/** Król strzelców z klasyfikacji zapisanych strzelców; `golePozaZapisem` — liczba goli najlepszego strzelca spoza zapisu (model),
 *  wygrywa tylko wtedy, gdy jest większa (równa liczba — korona dla zawodnika z zapisu, jak w nagrodach sezonu). */
export function krolStrzelcow(klasyfikacja: readonly StrzelecKlasyfikacji[], golePozaZapisem?: number): KrolStrzelcow | undefined {
  const lider = klasyfikacja[0];
  if (golePozaZapisem !== undefined && golePozaZapisem > 0 && (!lider || golePozaZapisem > lider.gole)) return { gole: golePozaZapisem };
  if (!lider || lider.gole <= 0) return undefined;
  const inni = klasyfikacja.slice(1).filter((x) => x.gole === lider.gole).map((x) => x.kto);
  return { kto: lider.kto, druzyna: lider.druzyna, gole: lider.gole, ...(inni.length ? { exAequo: inni } : {}) };
}

/** Dopisuje rozstrzygniętą edycję do historii (klucz `k` — bez powtórek), najnowsze pierwsze wg `r`, najwyżej `limit` wpisów. */
export function dopiszDoHistorii<T extends { k: string; r: number }>(lista: T[], wpis: T, limit: number): boolean {
  if (lista.some((x) => x.k === wpis.k)) return false;
  lista.push(wpis); lista.sort((a, b) => b.r - a.r);
  if (lista.length > limit) lista.length = limit;
  return true;
}
