// Duet komentatorów (K1): sprawozdawca i ekspert na każdym meczu. Czysty moduł (bez DOM), wspólny dla 4 karier.
export * from "./typy";
export { duetMeczu, grupaMeczu, kluczDuetu } from "./przydzial";
export { osobaKomentatora, opisKomentatora, POWIEDZONKA } from "./osoby";
export { czyPrawdziwaOsobaMediow } from "./prawdziwi";
export { PROFILE, profilMeczu, rodzajZMeczu, grupaSzczebla, pucharCentralny, type ProfilTransmisji, type IdProfilu, type MeczDoProfilu } from "./profile";
export { szczebelLigi, type Szczebel } from "./szczebel";
export { stanKomentatorow, przelomSezonuKomentatorow, duetMeczuSwiata, pamiecDuetu, zapamietajMecz, chemiaDuetu, wszystkieSloty, ROZMIAR_PULI, DUETY, WOJEWODZTWA, type StanKomentatorow, type PamiecMeczu } from "./pula";
export { osobaZZapisu, nowyZapis, kluczMowy, kluczSlownika, type ZapisKomentatora } from "./osoby";
export { wagaMeczu, rankingDuetow } from "./pula";
export { hitMeczu, czolowka } from "./wazne";
export type { WagaMeczu } from "./typy";
export { osobySwiata, zarejestrujOsobySwiata } from "./pula";
export { faktyMeczu, type FaktMeczu, type KategoriaKontekstu } from "./kontekst";
export { faktyKadry, meczKadryNaZywo, wystepyWKadrze, stawkaRozgrywek, jubileusz, type MeczKadryKomentarza } from "./kadra";
