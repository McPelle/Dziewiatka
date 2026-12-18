// Kolor rękawiczek zawodnika (z pola i bramkarza) — ZAWSZE wyraźnie inny niż widoczny rękaw: długi rękaw koszulki, koszulka
// termoaktywna pod spodem, rękaw bluzy/kurtki rezerwowego (zgłoszenie gracza, łatka 1.4: dłoń zlewała się z rękawem).
// Realia: rękawiczki zawodników z pola najczęściej czarne, rzadziej białe albo w kolorze akcentu klubu; rękawice bramkarskie
// w kolorystyce producenta (kolor główny / akcent) — gdy zlewają się z rękawem bluzy bramkarza, bramkarz bierze parę
// w innej kolorystyce (zwykle ma kilka par w torbie). Jedno źródło dla generatora ubioru, meczu 3D, zdjęć i 2D (StrojSvg).
import { roznica } from "./wspolne";

export const REKAWICZKI_CZARNE = "#111111", REKAWICZKI_BIALE = "#f2f2f2";
/** Zapasowe barwy rękawiczek, gdy czarne i białe zlewają się z rękawem lub termo: szare, neonowe, pomarańczowe, turkusowe. */
export const REKAWICZKI_ZAPASOWE = ["#8a8f96", "#d7ff1f", "#ff7a00", "#00c8e6"];
/** Minimalna różnica kolorów (suma |ΔR|+|ΔG|+|ΔB|, 0–765) rękawiczki od rękawa — „wyraźnie inny” także na telefonie i w mroku. */
export const KONTRAST_REKAWICZEK = 170;

/** Najmniejsza różnica koloru od listy widocznych kolorów (rękaw, termo, wierzch). */
export const kontrastRekawiczek = (kolor: string, widoczne: string[]) => Math.min(...widoczne.filter(Boolean).map((w) => roznica(kolor, w)), 765);

/** Pierwszy kandydat (w kolejności preferencji) wyraźnie inny niż widoczne kolory; gdy żaden — najbardziej kontrastowy
 *  z kandydatów, czarnej i białej. Deterministyczne (kolejność kandydatów = nawyk z DNA). */
export function kolorKontrastowy(kandydaci: (string | undefined | null)[], widoczne: string[]): string {
  // 16.12: termo zawsze w kolorze koszulki — przy rękawie w innej barwie (np. biały rękaw, ciemna koszulka) ani czerń, ani biel
  // nie muszą odstawać od obu; wtedy szare, potem jaskrawe (realne rękawiczki zawodników) — nigdy zlane z rękawem/termo.
  const k = [...kandydaci.filter((x): x is string => !!x), REKAWICZKI_CZARNE, REKAWICZKI_BIALE, ...REKAWICZKI_ZAPASOWE];
  const ok = k.find((x) => kontrastRekawiczek(x, widoczne) >= KONTRAST_REKAWICZEK);
  return ok ?? k.reduce((a, b) => (kontrastRekawiczek(b, widoczne) > kontrastRekawiczek(a, widoczne) ? b : a));
}

/** Rękawiczki zawodnika z pola: nawyk x∈[0,1) z DNA (≈70% czarne, ≈15% białe, ≈15% akcent klubu), nigdy w kolorze rękawa. */
export function kolorRekawiczekPola(x: number, widoczne: string[], akcent?: string): string {
  const pref = x < 0.7 ? [REKAWICZKI_CZARNE, REKAWICZKI_BIALE, akcent] : x < 0.85 ? [REKAWICZKI_BIALE, REKAWICZKI_CZARNE, akcent] : [akcent, REKAWICZKI_CZARNE, REKAWICZKI_BIALE];
  return kolorKontrastowy(pref, widoczne);
}

/** Rękawice bramkarskie: kolor z generatora korków (marka, kolorystyka z DNA), a gdy zlewa się z rękawem — akcent tej pary,
 *  potem czarne/białe. */
export function kolorRekawicBramkarza(r: { kolor: string; akcent?: string }, widoczne: string[], preferowane: string[] = []): string {
  // 1.6.3: rękawice bramkarskie kolorowe — przed czernią/bielą jeszcze typowe barwy lateksu (neon, pomarańcz, turkus)
  // P21: kolor wybrany w kreatorze ma pierwszeństwo, o ile odróżnia się od rękawa (inaczej najbliższy dozwolony z listy)
  return kolorKontrastowy([...preferowane, r.kolor, r.akcent, "#d7ff1f", "#ff7a00", "#00c8e6", "#ff2d6f"], widoczne);
}

/** Kolory widoczne tuż przy dłoni: rękaw wierzchu (bluza, kurtka, parka — zakrywa koszulkę), inaczej rękaw koszulki i termo. */
export function widocznePrzyDloni(ub: { koszulka: { kolorRekawa: string }; termo: { kolor: string } | null; wierzch: { kolor: string; rekaw: "dlugi" | "brak" } | null }): string[] {
  if (ub.wierzch && ub.wierzch.rekaw === "dlugi") return [ub.wierzch.kolor];
  return [ub.koszulka.kolorRekawa, ...(ub.termo ? [ub.termo.kolor] : [])];
}
