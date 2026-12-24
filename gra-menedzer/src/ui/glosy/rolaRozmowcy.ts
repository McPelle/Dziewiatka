// Pkt 46 (sesja 2, GŁOSY A–Z): barwa głosu z roli rozmówcy generatora rozmów — każdy mówiący ma rolę głosu zgodną z tym,
// kim jest (prezes, lekarz, kierownik, skaut… nie mówią już głosem „zawodnika”). Czysty moduł (bez react-native) — test 257.
import type { RolaRozmowcy } from "../../engine/generatorRozmow/typy";
import type { Rola } from "../three/glos";

export const ROLA_GLOSU_ROZMOWCY: Record<RolaRozmowcy, Rola> = {
  zawodnik: "zawodnik",
  asystent: "sztab", bramkarzy: "sztab", fizjo: "sztab", kondycja: "sztab", skaut: "sztab", analityk: "sztab", lekarz: "sztab", kierownik: "sztab",
  prezes: "prezes", agent: "sztab", dziennikarz: "dziennikarz", kibic: "kibic", sedzia: "sedzia", rywalTrener: "trener",
};

/** Linie widoku tekstowego rozmowy (RozmowaWidok) → rola głosu; narracja nie jest czytana. */
export const ROLA_GLOSU_LINII = { zawodnik: "zawodnik", kolega: "zawodnik", kapitan: "zawodnik", trener: "trener", rozmowca: "sztab" } as const satisfies Record<string, Rola>;
