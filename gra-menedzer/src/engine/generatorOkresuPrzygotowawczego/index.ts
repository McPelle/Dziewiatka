// Generator okresu przygotowawczego (lato / zima) — API publiczne. README.md w katalogu.
export * from "./typy";
export { PROFILE, profil, OBCIAZENIA, type Obciazenie, type Rodzaj, type ProfilSzczebla } from "./szczeble";
export { MIEJSCA, zagraniczne, type Miejsce } from "./osrodki";
export { KLUBY_ZAGR, zagraniczniDla } from "./rywaleZagraniczni";
export { ramyOkresu, terminyOkresu, dniZablokowane, datyUefaKlubu, klubWEuropie } from "./terminy";
export { ofertyObozow, kosztObozu } from "./oboz";
export { formatSparingu, opisZmian, pulaRywali, propozycjeSparingow, wynikSparingu, odwolaniePogoda, widowniaSparingu } from "./sparingi";
export { NAZWY_FAZ, faza, dzienTygodnia, OBC, type DzienPlanu, type TypDnia } from "./fazy";
export { planyAI, zajetyAI, efektPrzygotowanAI } from "./ai";
export * from "./gra";
