// Szczebel rozgrywek z NAZWY ligi w danych gry (K2), a nie z numeru poziomu. Numer poziomu zależy od struktury województwa:
// w Małopolsce okręgówka jest 7. poziomem (jest V liga), w Zachodniopomorskiem 6., a na Śląsku V liga ma dwie grupy, okręgówka
// jest 7., a klasa C 10. Próg na numerze (K1) wrzucał więc część okręgówek do lokalnych. Tu czytamy samą nazwę wewnętrzną
// („IV liga śląska”, „V liga — śląska (północ)”, „Klasa okręgowa — śląska (Bytom-Zabrze)”, „Klasa A pomorska (Gdańsk I)”,
// „Betclic 3. Liga, gr. II”…). Nazwy bez szczebla (brak ligi w danych, rywal spoza ścieżki) → rezerwowo numer poziomu.
// Czysty moduł bez importów.

export type Szczebel = "ekstraklasa" | "I" | "II" | "III" | "IV" | "V" | "okregowa" | "A" | "B" | "C" | "nizsza";
const RZYM: Record<string, Szczebel> = { I: "I", II: "II", III: "III", IV: "IV", V: "V" };
const ARAB: Record<string, Szczebel> = { "1": "I", "2": "II", "3": "III", "4": "IV", "5": "V" };
/** Poziomy ogólnopolskie bez V ligi (rezerwowo, gdy nazwy brak). */
const WG_POZIOMU: Szczebel[] = ["ekstraklasa", "I", "II", "III", "IV", "okregowa", "A", "B", "C"];

/** Szczebel ligi: najpierw nazwa (dokładne słowo „liga” z cyfrą rzymską lub arabską, „okręgowa”, „klasa A/B/C”), potem poziom. */
export function szczebelLigi(nazwa: string | undefined, poziom?: number): Szczebel {
  const n = (nazwa ?? "").trim();
  if (n) {
    if (/ekstraklasa/i.test(n)) return "ekstraklasa";
    const r = /(?:^|[\s—(])(V|IV|III|II|I)\s+liga(?![\p{L}])/iu.exec(n); if (r) return RZYM[r[1].toUpperCase()];
    const a = /(?:^|\s)([1-5])\.\s*liga(?![\p{L}])/iu.exec(n); if (a) return ARAB[a[1]];
    if (/okręgow/i.test(n)) return "okregowa";
    const k = /klasa\s+([ABC])(?![\p{L}])/iu.exec(n) ?? /(?:^|\s)([ABC])[\s-]klasa/iu.exec(n); if (k) return k[1].toUpperCase() as Szczebel;
    if (/klasa\s+[D-Z](?![\p{L}])/iu.test(n)) return "nizsza";
  }
  if (poziom && poziom >= 1) return poziom <= WG_POZIOMU.length ? WG_POZIOMU[poziom - 1] : "nizsza";
  return "okregowa";
}
