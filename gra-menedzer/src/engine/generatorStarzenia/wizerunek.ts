// Generator starzenia — osoby o wyglądzie wybranym przez gracza (zdjęcie z modułu wizerunku: kolor włosów, fryzura i zarost
// ze zdjęcia; albo wybór w edytorze zawodnika). Taka osoba NIE siwieje i NIE łysieje z DNA — wygląd ze zdjęcia jest święty.
// Wyjątek: ustawienie „Postarzaj model 3D ze zdjęcia” (domyślnie wyłączone). Wtedy starzenie startuje od wyglądu ze zdjęcia,
// a punktem zerowym jest wiek osoby w chwili wgrania (pierwszy raz, gdy gra zobaczyła tę osobę z wybranym wyglądem).
// Samo zdjęcie (portret 2D, twarz na modelu 3D) nigdy nie jest modyfikowane.
const KLUCZ = "dz_postarzZdjecie", KLUCZ_ZERO = "dz_starzenieZero";
type Magazyn = { getItem(k: string): string | null; setItem(k: string, v: string): void };
const magazyn = (): Magazyn | undefined => { try { return (globalThis as { localStorage?: Magazyn }).localStorage; } catch { return undefined; } };

let wlaczone: boolean | null = null;
let zero: Record<string, number> | null = null;

/** Czy postarzać model 3D osób ze zdjęciem / z wybranym wyglądem (ustawienie gracza, domyślnie nie). */
export function postarzanieZdjec(): boolean {
  if (wlaczone == null) { try { wlaczone = magazyn()?.getItem(KLUCZ) === "1"; } catch { wlaczone = false; } }
  return wlaczone;
}
export function ustawPostarzanieZdjec(v: boolean) { wlaczone = v; try { magazyn()?.setItem(KLUCZ, v ? "1" : "0"); } catch { /* brak magazynu */ } }

function zera(): Record<string, number> {
  if (zero) return zero;
  try { zero = JSON.parse(magazyn()?.getItem(KLUCZ_ZERO) ?? "{}") as Record<string, number>; } catch { zero = {}; }
  return zero ?? (zero = {});
}
/** Wiek osoby (DNA) w chwili wgrania zdjęcia / wyboru wyglądu — zapamiętywany przy pierwszym użyciu. */
export function punktZero(dna: number, wiekTeraz?: number): number | undefined {
  const z = zera(), k = String(dna >>> 0);
  if (z[k] == null && wiekTeraz != null && Number.isFinite(wiekTeraz)) {
    z[k] = wiekTeraz;
    const klucze = Object.keys(z); if (klucze.length > 400) delete z[klucze[0]];
    try { magazyn()?.setItem(KLUCZ_ZERO, JSON.stringify(z)); } catch { /* */ }
  }
  return z[k];
}
