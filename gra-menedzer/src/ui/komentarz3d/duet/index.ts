// Duet komentatorów (K1): sprawozdawca i ekspert na każdym meczu. Czysty moduł (bez DOM), wspólny dla 4 karier.
export * from "./typy";
export { duetMeczu, grupaMeczu, kluczDuetu } from "./przydzial";
export { osobaKomentatora, opisKomentatora, POWIEDZONKA } from "./osoby";
export { czyPrawdziwaOsobaMediow } from "./prawdziwi";
export { PROFILE, profilMeczu, rodzajZMeczu, grupaSzczebla, pucharCentralny, type ProfilTransmisji, type IdProfilu, type MeczDoProfilu } from "./profile";
export { szczebelLigi, type Szczebel } from "./szczebel";
