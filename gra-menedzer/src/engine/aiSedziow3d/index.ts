// AI zespołu sędziowskiego w meczu 3D (sesja 6, obszar D). README — źródła, kalibracja, luki.
export * from "./typy";
export { zespolSedziowski3D, roleNaBoisku, rozbieznoscObsady } from "./zespol";
export { geom, liniaSpalonego, pozycjaSedziegoWGrze, ruchKu, POZYCJE_IFAB, RUCH, wPolowie, asystentPolowy } from "./ustawienie";
export { KLIPY_STUDIA, ZASTEPCZE, stronaSpalonego } from "./sygnaly";
export { CZASY_VAR, varZMeczu, fazyVar, stanVar } from "./var";
export { decyzjeSedziow, ustawienieSeriiKarnych, CZASY, SKROT } from "./decyzje";
export { aiSedziowDlaRdzenia, kontekstMinuty, type KontekstMinuty } from "./rdzen";
export { symulujDystans } from "./laboratorium";
export { decyzjeHali, aiSedziowHaliDlaRdzenia, ustawienieHali, seriaKarnychHali, BOISKO_HALI, RUCH_HALI, type ZespolHali, type DyscyplinaHali } from "./hala";
