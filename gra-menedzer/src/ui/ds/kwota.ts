// Skrót kwoty do pasków liczb nagłówków (ds/ekrany NaglowekZakladki, PasekLiczb) — czysta funkcja bez react-native,
// wspólna dla kariery menedżera i zawodnika (także selektory belek w ui/zawodnik/belkiZakladek.ts i testery).
/** Kwota w skrócie do pasków liczb („6,03 mln zł”, „750 tys. zł”, „−1,2 mln zł”) — pełna kwota zostaje w treści ekranu. */
export function kwotaSkrot(n: number): string {
  const z = n < 0 ? "−" : "", a = Math.abs(n);
  const f = (v: number, c: number) => v.toFixed(c).replace(".", ",").replace(/,0+$/, "");
  if (a >= 1e6) return `${z}${f(a / 1e6, a >= 1e8 ? 0 : a >= 1e7 ? 1 : 2)} mln zł`;
  if (a >= 1e4) return `${z}${Math.round(a / 1e3)} tys. zł`;
  return `${z}${Math.round(a).toLocaleString("pl-PL")} zł`;
}
