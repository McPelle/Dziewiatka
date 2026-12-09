// Ile meczów ma obserwatora — wg szczebla (audyt 9.12, poz. 26). Źródła (tylko w kodzie):
// • szczebel centralny (Ekstraklasa, 1.–3. Liga, PP od rundy wstępnej): obserwatora wyznacza Kolegium Sędziów PZPN na każdy
//   mecz — ryczałt obserwatora jest w zał. 6 Konwencji Sędziowskiej dla każdych rozgrywek centralnych; regulamin 1.–3. Ligi
//   2025/26 art. 3 ust. 3 i 5 („obsady sędziów i obserwatorów dokonuje KS PZPN”, koszty pokrywa PZPN);
// • K-PZPN „Zasady zaszeregowania sędziów” (od 2023/24) § 3 i 5: IV liga — co najmniej 3 obserwacje stadionowe i 2 telewizyjne
//   w rundzie (z nagrania na serwerze meczowym), klasa okręgowa — co najmniej 4 obserwacje stadionowe w SEZONIE; w klasach A i B
//   minimum nie jest określone (obserwacje „w miarę możliwości” — głównie sędziowie na awans i młodzi);
// • Wielkopolski ZPN (uchwała o awansach i spadkach sędziów okręgówki, A i B): w okręgówce, A i B ocenić może także członek
//   Komisji Szkoleniowej; ocena „łamana” — sędzia z poziomem 8,3+ i jednym poważnym błędem (7,9) ma zaliczone 8,2, raz w sezonie.
// Odsetki meczów z obserwatorem w klasach IV liga – C: MODEL (z liczby wymaganych obserwacji i liczby meczów sędziego w sezonie).
import { haszDna } from "../dna";
import type { Szczebel } from "../obsadaSedziowska";

/** Udział meczów z obserwatorem (0–1). */
export function czestoscObserwacji(sz: Szczebel, puchar?: "polski" | "woj"): number {
  if (puchar === "polski") return 1;
  if (puchar === "woj") return sz === "4liga" || sz === "5liga" || sz === "okregowa" ? 0.4 : 0.25;
  switch (sz) {
    case "ekstraklasa": case "1liga": case "2liga": case "3liga": return 1;
    case "4liga": return 0.45;          // ~3 obserwacje stadionowe na ~7–8 meczów sędziego w rundzie
    case "5liga": return 0.32;
    case "okregowa": return 0.27;       // min. 4 na ~15 meczów sędziego w sezonie
    case "A": return 0.17;
    case "B": return 0.11;
    default: return 0.07;               // klasa C — sporadycznie, zwykle sędziowie po kursie
  }
}

export type RodzajObserwacji = "stadion" | "tv" | "komisja";
export interface Obserwacja { jest: boolean; rodzaj?: RodzajObserwacji }

/** Czy mecz ma obserwatora (deterministycznie z klucza meczu). Młody sędzia / kandydat na awans — częściej (×1,6). */
export function obserwacjaMeczu(sz: Szczebel, klucz: string, o: { puchar?: "polski" | "woj"; mlodySedzia?: boolean } = {}): Obserwacja {
  const p = Math.min(1, czestoscObserwacji(sz, o.puchar) * (o.mlodySedzia && sz !== "ekstraklasa" ? 1.6 : 1));
  const x = (haszDna(`obserwacja|${klucz}`) % 10000) / 10000;
  if (x >= p) return { jest: false };
  const y = (haszDna(`obserwacja-rodzaj|${klucz}`) % 1000) / 1000;
  // IV liga: część obserwacji z nagrania meczu (obserwacja telewizyjna); okręgówka–B: część ocen wystawia członek Komisji Szkoleniowej
  const rodzaj: RodzajObserwacji = sz === "4liga" && y < 0.4 ? "tv" : (sz === "okregowa" || sz === "A" || sz === "B") && y < 0.3 ? "komisja" : "stadion";
  return { jest: true, rodzaj };
}

/** Ocena „łamana”: 8,3+ z jednym poważnym błędem (7,9) liczona do klasyfikacji jako 8,2 — raz w sezonie. */
export const ocenaLamana = (ocena: number, bezBledu: number, juzWykorzystana: boolean): number | null =>
  !juzWykorzystana && ocena === 7.9 && bezBledu >= 8.3 ? 8.2 : null;
