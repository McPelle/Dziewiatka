// OFICJALNE LOGOTYPY rozgrywek reprezentacji (#1162 C): prawdziwe pliki z assets/naszywki/ zamiast rysunku „w stylu”, tam gdzie
// licencja pozwala na użycie w grze. Silnik nie ładuje obrazów (tsx/testy bez bundlera) — trzyma tylko REJESTR: które logo
// (klucz katalogu, edycja/rok, wariant) ma prawdziwy plik. Adresy plików (require PNG) rejestruje warstwa UI:
// src/ui/naszywkiReprezentacjiOficjalne.ts → rejestrujLogaOficjalne(). Bez rejestracji (CLI, testy) — rysunek jak dotąd.
// Źródła i licencje każdego pliku: scripts/naszywki/ZRODLA_REPREZENTACJE.md (nie w UI).
import type { Tryb } from "./rysunek";

export interface LogoOficjalne {
  /** identyfikator pliku (assets/naszywki/<id>.png) */ id: string;
  /** klucze katalogu (katalog.ts), dla których plik jest prawdziwym znakiem rozgrywek */ klucze: string[];
  /** edycje (rok turnieju), których dotyczy znak; brak — każda edycja (znak stały rozgrywek) */ lata?: number[];
  /** tylko w tym trybie (naszywka na rękaw albo pełne logo na ekrany); brak — oba */ tryb?: Tryb;
  /** wariant odznaki (obrońca tytułu ma osobny znak — bez pliku zostaje rysunek) */ wariant?: "obronca" | "finaly" | "playoff";
  /** szerokość / wysokość pliku */ prop: number;
}

/** Rejestr prawdziwych logotypów (kolejność = pierwszeństwo). Puste wpisy nie powstają: tylko pliki faktycznie zapisane w
 *  assets/naszywki/ z licencją pozwalającą na użycie (lista w ZRODLA_REPREZENTACJE.md). */
export const LOGA_OFICJALNE: LogoOficjalne[] = [];

const ZASOBY = new Map<string, string>();
/** Warstwa UI podaje adresy plików (id → uri). Wywołanie wielokrotne bezpieczne; pusty uri pomijany. */
export function rejestrujLogaOficjalne(m: Record<string, string | undefined>, wpisy?: LogoOficjalne[]): void {
  if (wpisy) for (const w of wpisy) if (!LOGA_OFICJALNE.some((x) => x.id === w.id)) LOGA_OFICJALNE.push(w);
  for (const [k, u] of Object.entries(m)) if (u) ZASOBY.set(k, u);
}

/** Prawdziwe logo dla (klucz, rok edycji, wariant, tryb) albo null — wtedy rysunek generatora. */
export function logoOficjalne(klucz: string, rok: number | undefined, wariant: string | undefined, tryb: Tryb): { id: string; uri: string; prop: number } | null {
  for (const w of LOGA_OFICJALNE) {
    if (!w.klucze.includes(klucz)) continue;
    if (w.lata && (rok == null || !w.lata.includes(rok))) continue;
    if (w.tryb && w.tryb !== tryb) continue;
    if ((w.wariant ?? undefined) !== (wariant === "obronca" || wariant === "finaly" || wariant === "playoff" ? wariant : undefined)) continue;
    const uri = ZASOBY.get(w.id); if (!uri) continue;
    return { id: w.id, uri, prop: w.prop };
  }
  return null;
}
