// GENERATOR UJĘĆ TV — zestaw kamer powtórki gola jak u realizatora transmisji. Czysty moduł (bez three.js): Mecz3D, tester CLI
// (scripts/dodatkowy-realizm/tester.ts ujecia) i studio meczu (scripts/studio-meczu/ujecia.mjs — zrzuty sekwencji).
// Zasady realizacji: pierwsze ujęcie pokazuje całą akcję w ~0,6× (szeroko: zza bramki albo z kamery na linach), kolejne —
// końcówkę wolniej (przy linii, odwrotne zza strzelca, wokół piłki). Zestaw zmienia się z golem, ale zależy też od gola:
// strzał z dystansu — ujęcie odwrotne (tor piłki), główka — kamera na linach (dośrodkowanie i wyskok), karny — zza bramki
// i odwrotne zza strzelca. Krótka akcja (< 1,6 s nagrania) — dwa ujęcia zamiast trzech.

export type KameraPowtorki = "bramka" | "szyna" | "powtObrot" | "odwrotna" | "pajak";
export interface UjeciePowtorki { kam: KameraPowtorki; od: number; tempo: number }
export interface KontekstPowtorki {
  /** czas gry: początek i koniec nagrania do powtórki [s] */ tPocz: number; tKon: number;
  /** numer gola w meczu (0 = pierwszy) — zmienia zestaw jak realizator */ nrGola: number;
  /** odległość strzelca od bramki w chwili strzału [m] */ dystans?: number;
  glowka?: boolean; karny?: boolean;
}
export const NAZWY_KAMER: Record<KameraPowtorki, string> = { bramka: "ZZA BRAMKI", szyna: "PRZY LINII", powtObrot: "WOKÓŁ PIŁKI", odwrotna: "ODWROTNA", pajak: "Z LIN" };

export function zestawUjec(k: KontekstPowtorki): UjeciePowtorki[] {
  const { tPocz, tKon } = k, dl = tKon - tPocz;
  const k1 = Math.max(tPocz, tKon - 1.9), k2 = Math.max(tPocz, tKon - 1.1);
  let kamery: KameraPowtorki[];
  if (k.karny) kamery = ["bramka", "odwrotna"];
  else if (k.glowka) kamery = k.nrGola % 2 ? ["pajak", "szyna", "bramka"] : ["bramka", "pajak", "powtObrot"];
  else if ((k.dystans ?? 0) > 20) kamery = k.nrGola % 2 ? ["pajak", "odwrotna", "bramka"] : ["bramka", "odwrotna", "powtObrot"];
  else kamery = ([["bramka", "szyna", "powtObrot"], ["pajak", "odwrotna", "bramka"], ["bramka", "odwrotna", "szyna"]] as KameraPowtorki[][])[k.nrGola % 3];
  if (dl < 1.6) kamery = kamery.slice(0, 2);
  const od = [tPocz, kamery.length === 2 ? k2 : k1, k2], tempo = [0.6, kamery.length === 2 ? 0.32 : 0.4, 0.28];
  return kamery.map((kam, i) => ({ kam, od: od[i], tempo: tempo[i] }));
}
