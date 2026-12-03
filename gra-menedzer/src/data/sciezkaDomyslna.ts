import { KLUBY_PRAWDZIWE, LIGI_NAZWY, ROZMIAR_LIGI, type Sciezka } from "./kluby";

/** Domyślna ścieżka (gdy brak danych regionu): prawdziwe kluby z KLUBY_PRAWDZIWE, reszta losowana.
 *  Osobny moduł bez importu silnika — zapobiega cyklowi swiat.ts ↔ sciezki.ts (błąd TDZ przy starcie). */
export const SCIEZKA_DOMYSLNA: Sciezka = {
  id: "domyslna",
  nazwa: "Losowy region",
  ligi: LIGI_NAZWY.map((nazwa, i) => ({ nazwa, kluby: KLUBY_PRAWDZIWE[i + 1] ?? [], rozmiar: ROZMIAR_LIGI[i] })),
};
