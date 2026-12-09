// Haki asystenta AUTO dla modułów, które nie mogą importować generatora taktyki wprost (cykl importów:
// puchar.ts / meczNaZywo.ts ← sezon.ts ← generatorTaktyki). Liść bez importów wykonawczych: generatorTaktyki/index.ts
// wpisuje tu funkcje przy ładowaniu, a moduły gry wołają je, gdy są ustawione (bez asystenta — stary automat).
import type { StanGry } from "../types";
import type { OsobaKadry, SkladKadry } from "./reprezentacja";
import type { MeczLive } from "../meczNaZywo";

export interface HakiAsystenta {
  /** AUTO ustawia całą drużynę na konkretny mecz (rywal, gospodarz, rodzaj meczu → przepisy). Zwraca linie odprawy albo null. */
  mecz?: (s: StanGry, o: { rywalId: string; uSiebie: boolean; rodzaj: "liga" | "puchar" | "uefa" | "reprezentacja" }) => string[] | null;
  /** AUTO selekcjonera: jedenastka i ławka z powołanych wg przepisów meczu reprezentacji (generatorReprezentacji/mecz.ts). */
  kadra?: (s: StanGry, ludzie: OsobaKadry[], towarzyski: boolean) => SkladKadry | null;
  /** Mecz na żywo z AUTO: zaplanowane zmiany w zaplanowanych minutach (meczNaZywo.ts, co minutę). */
  zmianyLive?: (s: StanGry, m: MeczLive) => void;
}
export const hakiAsystenta: HakiAsystenta = {};
