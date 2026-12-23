// Cennik transferów w realiach polskich lig — jedna wycena dla całej gry (zamiast wykładniczej „wartości rynkowej” swiat.wartosc,
// która jest stała dla wszystkich szczebli, i mnożnika szczebla KALIBRACJA.cenaTransferuAI nakładanego po fakcie).
//
// Realia (stan wiedzy gry; w UI bez źródeł):
//  • Ekstraklasa: większość ruchów krajowych to wolne transfery i wypożyczenia; płatne transfery między klubami Ekstraklasy
//    to zwykle 50–500 tys. €, wyjątkowo 1–1,5 mln € (rekordy krajowe). Sprzedaże za granicę — osobno (generatorRynku/zagranica).
//  • I liga: zawodnik z „ligi” kosztuje kilkadziesiąt – kilkaset tysięcy zł, wyróżniający się młodzieżowiec do ok. 1–2 mln zł
//    (sprzedaż do Ekstraklasy lub za granicę).
//  • II liga: kwoty rzędu kilku – kilkudziesięciu tysięcy zł, najlepsi do ~300 tys. zł.
//  • III liga i niżej: kontrakty półprofesjonalne i amatorskie — w praktyce ekwiwalent za wyszkolenie (uchwała PZPN V/88,
//    sezon.ekwiwalentPZPN), „porozumienie” za zgodę klubu (kilkaset złotych) albo wolny transfer. Kwota odstępnego
//    przy kontrakcie półprofesjonalnym (III–IV liga) — symboliczna, kilka tysięcy złotych.
//  • Klauzula odstępnego w polskich umowach jest rzadka — głównie Ekstraklasa (najlepsi i najzdolniejsi), sporadycznie
//    I liga; w II lidze wyjątkowo; niżej nie występuje.
// Wycena bazowa = zawodnik z umową na ≥ 3 sezony; efekt długości umowy (Bosman) nakłada sezon.cenaKupna.
import { zakresUmiej } from "../zakresUmiej";
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import type { StanGry, Zawodnik } from "../types";
// >>> HAK sesji 3 (P149, hala i plaża) — premia z futsalu / beach soccera do wyceny; bez osiągnięć w hali = ×1 (bez zmian)
import { premiaWycenyFP } from "../futsalPlaza/premiaWyceny";
// <<< HAK sesji 3

/** Typowa kwota (zł) za średniaka szczebla w sile wieku i za czołowego zawodnika szczebla (górna granica pasma). */
export const CENNIK: Record<Szczebel, { sred: number; top: number }> = {
  ekstraklasa: { sred: 500_000, top: 2_500_000 },
  "1liga": { sred: 120_000, top: 1_000_000 },
  "2liga": { sred: 30_000, top: 250_000 },
  "3liga": { sred: 8_000, top: 60_000 },
  "4liga": { sred: 2_000, top: 10_000 },
  "5liga": { sred: 1_000, top: 5_000 },
  okregowa: { sred: 600, top: 3_000 },
  A: { sred: 300, top: 1_500 },
  B: { sred: 200, top: 800 },
  C: { sred: 100, top: 500 },
};
/** Najwyższa kwota, jaką klub danego szczebla w ogóle wyda na jednego zawodnika (krajowo). */
export const SUFIT_KUPCA: Record<Szczebel, number> = {
  ekstraklasa: 6_000_000, "1liga": 1_200_000, "2liga": 250_000, "3liga": 60_000, "4liga": 12_000, "5liga": 5_000,
  okregowa: 3_000, A: 1_500, B: 800, C: 500,
};
/** Szansa, że nowy kontrakt zawodowy zawiera klauzulę odstępnego (dla zawodnika ze środka stawki). */
export const SZANSA_KLAUZULI: Record<Szczebel, number> = {
  ekstraklasa: 0.22, "1liga": 0.08, "2liga": 0.02, "3liga": 0, "4liga": 0, "5liga": 0, okregowa: 0, A: 0, B: 0, C: 0,
};

const POZIOMY_SZ: Szczebel[] = ["ekstraklasa", "1liga", "2liga", "3liga", "4liga", "5liga", "okregowa", "A", "B", "C"];

function mnoznikWieku(z: Zawodnik): number {
  return z.wiek <= 19 ? 1.3 : z.wiek <= 21 ? 1.5 : z.wiek <= 24 ? 1.25 : z.wiek <= 28 ? 1 : z.wiek <= 30 ? 0.7 : z.wiek <= 32 ? 0.45 : 0.2;
}
/** Wycena „w pasmie” szczebla: q = położenie umiejętności w zakresie ligi (−0,5 … +0,5 typowo). */
function wPasmie(z: Zawodnik, sz: Szczebel, poziom: number): number {
  const [lo, hi] = zakresUmiej(poziom);
  const q = Math.max(-1, Math.min(0.9, (z.umiej - (lo + hi) / 2) / Math.max(1, hi - lo)));
  const c = CENNIK[sz];
  return c.sred * Math.pow(c.top / c.sred, 2 * q);
}

/** Szczebel klubu zawodnika (wolny / bez klubu — szczebel wskazany). */
export function szczebelZawodnika(s: StanGry, z: Zawodnik, poziomDomyslny = 9): { sz: Szczebel; poziom: number } {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const poziom = k?.poziom ?? poziomDomyslny;
  return { sz: szczebelPoziomu(s, poziom), poziom };
}

/** Kwota transferowa (zł) za zawodnika z ważną długą umową — realia polskiego rynku krajowego wg szczebla jego klubu.
 *  Zawodnik wyraźnie lepszy od swojej ligi: część wyceny szczebla, do którego pasuje (klub-sprzedawca podnosi cenę,
 *  ale nie do poziomu klubów, które go kupują). */
export function wycenaTransferowa(s: StanGry, z: Zawodnik, poziom?: number): number {
  const p = poziom ?? (z.klubId ? s.kluby[z.klubId]?.poziom : undefined) ?? 9;
  const sz = szczebelPoziomu(s, p);
  let w = wPasmie(z, sz, p);
  // pasujący szczebel (wyżej): najwyższy, w którego zakresie mieści się zawodnik
  const i = POZIOMY_SZ.indexOf(sz);
  for (let d = 1; d <= 3 && p - d >= 1; d++) {
    const [lo] = zakresUmiej(p - d);
    if (z.umiej < lo + 2) break;
    const szW = POZIOMY_SZ[Math.max(0, i - d)];
    w = Math.max(w, wPasmie(z, szW, p - d) * Math.pow(0.4, d));
  }
  const pot = 1 + Math.max(0, (z.potencjal ?? z.umiej) - z.umiej) / 50;
  const kw = Math.min(w * mnoznikWieku(z) * pot, CENNIK[sz].top * 2)
    * (1 + premiaWycenyFP(s, z.id)); // HAK sesji 3 (P149) — premia hali i plaży, maks. +10%
  return kw < 1000 ? Math.round(kw / 50) * 50 : kw < 100_000 ? Math.round(kw / 500) * 500 : Math.round(kw / 10_000) * 10_000;
}

/** Ile klub kupujący dołoży (lub urwie) względem wyceny: klub wyżej płaci trochę więcej („stać nas”), niżej — połowę za każdy szczebel. */
export function popytKupca(poziomKupca: number, poziomSprzedawcy: number): number {
  const d = poziomSprzedawcy - poziomKupca; // > 0: kupiec z wyższej ligi
  return d >= 0 ? Math.min(1.35, 1 + 0.12 * d) : Math.pow(0.5, -d);
}
export const sufitKupca = (s: StanGry, poziom: number) => SUFIT_KUPCA[szczebelPoziomu(s, poziom)];

/** Klauzula odstępnego do nowego kontraktu (undefined = bez klauzuli). `f` — liczba losowa 0..1 (deterministyczna u wołającego),
 *  `f2` — druga liczba do wysokości. Lepsi i młodsi częściej mają klauzulę; kwota 1,6–2,8× wyceny. */
export function klauzulaOdstepnego(s: StanGry, z: Zawodnik, poziom: number, f: number, f2: number): number | undefined {
  const sz = szczebelPoziomu(s, poziom);
  const base = SZANSA_KLAUZULI[sz]; if (!base) return undefined;
  const [lo, hi] = zakresUmiej(poziom);
  const q = (z.umiej - (lo + hi) / 2) / Math.max(1, hi - lo);
  const szansa = base * (q > 0.25 ? 2 : q > 0 ? 1.3 : 0.5) * (z.wiek <= 23 ? 1.3 : z.wiek >= 30 ? 0.4 : 1);
  if (f >= szansa) return undefined;
  return klauzulaKwota(s, z, poziom, f2);
}
/** Kwota klauzuli (zaokrąglona) — także dla klauzuli proponowanej przez gracza w negocjacjach kontraktu. */
export function klauzulaKwota(s: StanGry, z: Zawodnik, poziom: number, f2 = 0.5): number {
  const sz = szczebelPoziomu(s, poziom);
  const min = sz === "ekstraklasa" ? 400_000 : sz === "1liga" ? 100_000 : 30_000;
  const kw = Math.max(min, wycenaTransferowa(s, z, poziom) * (1.6 + f2 * 1.2));
  return Math.round(kw / 10_000) * 10_000;
}
