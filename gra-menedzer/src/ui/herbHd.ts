// Herby w wysokiej rozdzielczości (2.1.25) — wybór wariantu i LENIWE wczytanie mapy (data/herbyHd.ts, generowana przez
// scripts/herby-hires/przetworz.py). Listy (mały herb) biorą najmniejszy wariant nie mniejszy niż rozmiar × gęstość ekranu,
// scena 3D — największy (do 1024). Wariant istnieje tylko, gdy źródło ma tyle pikseli (bez powiększania); brak wariantu →
// dotychczasowy plik herbu. Bez react-native (testy w Node).
import type { ImageSourcePropType } from "react-native";

type Warianty = Partial<Record<64 | 128 | 256 | 512 | 1024, ImageSourcePropType>>;
let mapa: Record<string, Warianty> | null = null;
let wczyt: Promise<void> | null = null;
const sluchacze = new Set<() => void>();
export const wczytajHerbyHd = (): Promise<void> => (wczyt ??= import("../data/herbyHd").then((m) => { mapa = m.HERBY_HD; for (const f of sluchacze) f(); }).catch(() => { wczyt = null; }));
export const herbyHdWczytane = (): boolean => mapa !== null;
/** Powiadomienie po wczytaniu mapy (odświeżenie widoków); zwraca odpięcie. */
export function poWczytaniuHd(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
/** Wariant herbu dla `px` pikseli fizycznych (undefined: brak HD dla klucza albo mapa jeszcze nie wczytana). */
export function herbHd(klucz: string | null | undefined, px: number): ImageSourcePropType | undefined {
  const w = klucz && mapa ? mapa[klucz] : undefined; if (!w) return undefined;
  const r = ([64, 128, 256, 512, 1024] as const).filter((x) => w[x]);
  if (!r.length) return undefined;
  return w[r.find((x) => x >= px) ?? r[r.length - 1]];
}
/** Największy wariant (scena 3D). */
export const herbHdNajwiekszy = (klucz: string | null | undefined): ImageSourcePropType | undefined => herbHd(klucz, 1e9);
