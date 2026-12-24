// Generator pucharów europejskich (LM / LE / LK) — publiczne API. UWAGA: ten plik wciąga silnik i dane klubów —
// importuj go WYŁĄCZNIE przez import() (UI, testy). Kod gry ładowany statycznie używa most.ts.
export * from "./typy";
export { ZRODLA_UEFA, zrodlo } from "./zrodla";
export { miejscaLigowe, miejscePucharu, przydzielFederacji, tabelaDostepu, nazwaEtapu, NAZWA_R, NAZWA_R_DOP } from "./dostep";
export { datyEtapu, etapyRozgrywek, finalSezonu, przesunDate, LOSOWANIA_2026, LOSOWANIA_2026_ROZG } from "./terminy";
export { ZASADY_MECZU, varWMeczu, wymaganaKategoria, kategoriaStadionu, pauzaZaZolta, karaPirotechnika, opisPrzepisow, KARY_KIBICOW } from "./regulamin";
export { PREMIE, KURS_EUR, fmtEur, zl, premiaMiejsca, premiaFilaru } from "./premie";
export { rankingDlaSezonu, wspKraju5, wspSezonowyKraju, wspKlubu, federacjeEPS, KRAJE } from "./wspolczynniki";
export { utworzSezon, przetworzDo, tabelaLP, zwyciezcaPary, wynikPary, tekstWyniku, doszedl, rywaleLP, policzEtapy, wspSezonuKraju, ROZG, KOLEJNOSC } from "./symulacja";
export { obsadaSezonu, klubPoId, klubyKraju } from "./obsada";
export { zglosKadre, terminyZgloszen, TERMINY_ZGLOSZEN_2026 } from "./kadra";
export { dzienUefa, nowySezonGry, domknijSezon, archiwizuj, historia, licencjaUefa, KLUCZ, synchronizujEuropa, infoMeczu } from "./gra";
