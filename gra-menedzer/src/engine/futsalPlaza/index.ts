// Futsal i piłka plażowa (2.0.6 B) — czynny piłkarz w drugiej dyscyplinie. Jeden silnik dla obu trybów.
export { futsalPlazaDnia, przyjmijOferteFP, odrzucOferteFP, zakonczUdzial, ocenaDyscypliny, type FlagiDniaFP } from "./dzien";
export { poprosOZgode, poprosOAneks, rozpatrzAneks, rozpatrzWniosek, cofnijZgode, uprawnienie, klauzula, sekcjaFutsalu, decyzjaKlubuAI, NAZWA_DYSC } from "./zgoda";
export { widokFP, zasadyFPDoUI, historiaFP, type WidokFP } from "./widok";
export { ligaFP, symulujMecz, tabelaFP, CZERWONA_FP, FAULE_FP } from "./liga";
export { ROZGRYWKI, KADRY_FP, INNE_ROZGRYWKI, terminy } from "./rozgrywki";
export { ZASADY_FP, LACZENIE, PLAZA_2026 } from "./przepisy";
export { BOOST, NAWYKI, LIMIT_SEZON } from "./rozwoj";
export { odczytFP, osobaFPOdczyt } from "./stan";
export type { Dyscyplina, OsobaFP, LigaFP } from "./typy";
export { nagrodySezonuFP, krolRywaliFP, NAGRODY_PROGI, type NagrodaFP } from "./nagrody";
export { pucharyDnia, postepPucharu, widokPucharu, zdobywcyZPN, nazwaPucharuZPN, meczPP, tabelaGrupyPP, rundyFutsalu, rundyPlazy, MAKROREGIONY, NAZWA_PP, type PucharPP } from "./puchar";
export { finalyDnia, postepFinalu, wygrany as wygranyF, rozliczLige, superpuchar, playoffFutsal, turniejMP, tabelaGrupyMP, dwumecz, meczF, widokFinalu, finalyOsoby, TERMINY_F, NAZWA_SP, NAZWA_MP, type FinalFP, type NastepnyFP } from "./finaly";
export { PIRAMIDA, GRUPY_I_LIGI, GRUPY_II_LIGI, PARY_ZPN, paraZPN, regionLigi, strefa, piramidaDoUI } from "./piramida";
export { KLUBY_FE_2026, TERMINY_FE_2026, TERMINARZ_FE_2026, realneFE } from "./kluby2026";
export { mlodziezDnia, ligaCLJ, edycjaMMP, tabelaCLJ, tabelaM, meczM, wygranyM, kategoriaOsoby, widokMlodziezy, KATEGORIE_MMP, WIEK_MMP, MMP_ZASADY, CLJ_ZASADY, GRUPY_CLJ, TERMINY_MLODZIEZ, NAZWA_CLJ, nazwaMMP, type EdycjaMMP, type LigaCLJ, type KatMMP } from "./mlodziez";
export { kontrolaFinalu, kontrolaPucharu, FORMATY_FP } from "./kontrolaFormatu";
// 2.1.19 (sesja 3): rozgrywki w tle — wspólny silnik turniejów i rejestr
export { swiatDnia, widokSwiata, edycjaSwiata, katalogSwiata } from "./rejestrSwiata";
export type { WidokSwiataFP, KatalogT } from "./swiat";
export { postepT, tabelaT, meczT, wygranyT, klasyfikacjaT, odczytSwiata, type EdycjaT, type DefEtapu, type DruzynaT, type MeczT } from "./turniej";
export { ZIMOWE } from "./zimowe";
export { MMP_PLAZA, juniorPlazowy } from "./mlodziezPlaza";
export { sekcjaJuniorowFutsalu, druzynaAkademii, nazwaSekcjiJuniorow, AKADEMIA_FUTSAL } from "./akademia";
export { KOBIETY } from "./kobiety";
export { FEDERACJE_FUTSAL, GRUPA_PIASTA_2026, UFCL, mistrzPolskiFutsal, FEDERACJE_PLAZA, EWC, mistrzPolskiPlaza } from "./europa";
export { UEFA_FUTSAL, KANDYDACI_EURO_2030, HISTORIA_REPREZENTACJI, gospodarzEuro2030, U19_FUTSAL, KOBIETY_EURO, MS, POZA_UEFA_FUTSAL, POZA_UEFA_PLAZA, EBSL, dywizjeEBSL, IGRZYSKA } from "./reprezentacje";
export { progKadry } from "./kadry";
export { tabelaRankingu, silaRank, punkty as punktyRankingu, aktualizujRanking, WAGI_RANKINGU } from "./ranking";
