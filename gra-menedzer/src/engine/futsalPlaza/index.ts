// Futsal i piłka plażowa (2.0.6 B) — czynny piłkarz w drugiej dyscyplinie. Jeden silnik dla obu trybów.
export { futsalPlazaDnia, przyjmijOferteFP, odrzucOferteFP, zakonczUdzial, ocenaDyscypliny, type FlagiDniaFP } from "./dzien";
export { poprosOZgode, poprosOAneks, rozpatrzAneks, rozpatrzWniosek, cofnijZgode, uprawnienie, klauzula, sekcjaFutsalu, decyzjaKlubuAI, NAZWA_DYSC, zgodaJuniora, stanJuniora, ZGODA_JUNIORA } from "./zgoda";
export { widokFP, zasadyFPDoUI, historiaFP, ostatniMeczFP, type WidokFP } from "./widok";
export { minutaFP, skladZastepczyFP, STRZALY_FP, planRzutow10mFP, RZUT_10M, type MinutaFP, type Rzut10mFP } from "./minutaFP"; // 2.1.19: minuta meczu hali i plaży dla sceny 3D (sesja 4)
export { planRelacjiFP, type PlanRelacjiFP } from "./relacja";
export { ligaFP, symulujMecz, tabelaFP, punktyFP, zwyciezcaFP, CZERWONA_FP, KARTKI_FP, FAULE_FP, DOGRYWKA_PLAZA } from "./liga";
export { ROZGRYWKI, KADRY_FP, INNE_ROZGRYWKI, terminy } from "./rozgrywki";
export { ZASADY_FP, LACZENIE, PLAZA_2026 } from "./przepisy";
export { BOOST, NAWYKI, LIMIT_SEZON } from "./rozwoj";
export { odczytFP, osobaFPOdczyt } from "./stan";
export type { Dyscyplina, OsobaFP, LigaFP } from "./typy";
export { nagrodySezonuFP, krolRywaliFP, udzialLideraFP, NAGRODY_PROGI, type NagrodaFP } from "./nagrody";
export { pucharyDnia, postepPucharu, widokPucharu, zdobywcyZPN, nazwaPucharuZPN, meczPP, tabelaGrupyPP, rundyFutsalu, rundyPlazy, MAKROREGIONY, NAZWA_PP, type PucharPP } from "./puchar";
export { finalyDnia, postepFinalu, wygrany as wygranyF, rozliczLige, ksiegujSekcje, superpuchar, playoffFutsal, turniejMP, startMP, tabelaGrupyMP, dwumecz, meczF, widokFinalu, finalyOsoby, TERMINY_F, NAZWA_SP, NAZWA_MP, type FinalFP, type NastepnyFP } from "./finaly";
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
export { UEFA_FUTSAL, KANDYDACI_EURO_2030, HISTORIA_REPREZENTACJI, gospodarzEuro2030, U19_FUTSAL, KOBIETY_EURO, MS, POZA_UEFA_FUTSAL, POZA_UEFA_PLAZA, EBSL, dywizjeEBSL, IGRZYSKA, zwolnienieReprFP } from "./reprezentacje";
export { progKadry, edycjaU19Futsal, rocznikU19Futsal } from "./kadry";
export { tabelaRankingu, silaRank, punkty as punktyRankingu, aktualizujRanking, WAGI_RANKINGU } from "./ranking";
export { sedziowieFP, obsadaFP, sedziowieDoUI, SEDZIOWIE_FP, type SedziaFP, type ObsadaFP } from "./sedziowie";
export { licencjaDruzyny, licencjaLigi, ujemneLicencji, KRYTERIA_LICENCJI, TERMINY_LICENCJI, type LicencjaFP } from "./licencja";
export { obiektDruzyny, zgodnyZPrzepisem1, arenaStoi, PRZEPIS_1, type ObiektFP } from "./obiekty";
export { budzetDruzyny, NAGRODY_REGULAMINOWE, type BudzetFP } from "./budzet";
export { oknaLigi, uprawnionyOd, oknoOtwarte, type OknoFP } from "./okna";
export { WYPOZYCZENIA_FP, ligaZWypozyczeniami, koniecWypozyczenia, limitWypozyczenFP, wypozyczenieDozwolone, poTerminieList, dopisaniePlazy } from "./wypozyczeniaFP";
export { frekwencjaMeczu, frekwencjaDruzyny, BILET, type FrekwencjaFP } from "./frekwencja";
export { przejdzDoDyscypliny, glowna, glownaDnia, GLOWNA } from "./glowna";
export { zapiszNaKurs, warunkiKursu, trenerDnia, trenerFP, widokTrenera, KURSY_FUTSAL, type LicencjaTr } from "./trener";
export { statystykiKadry } from "./kadry";
export { treningDnia, wybierzProgram, programDoUI, PROGRAMY, DNI_TRENINGU } from "./trening";
export { przeniesienieNa11 } from "./przeniesienie";
export { urazNawierzchni, temperaturaPlazy, upal, URAZY_NAWIERZCHNI, UPAL } from "./nawierzchnia";
export { artykulFP, odpowiedzFP, prasaDoUI, MEDIA_FP, ODPOWIEDZI } from "./prasa";
export { relacjaMeczu, type WpisRelacji } from "./relacja";
export { tablicaTV, planszaTabeliTV, skrotTV, type TablicaTV } from "./grafikaTV";
export { oprawaRozgrywekFP, profilOprawyFP, realizacjaFP, zasadyFP, GESTY_SEDZIEGO_FP, zdarzenieSedziegoFP, type MeczOprawyFP, type FazaFP, type ProfilOprawyFP } from "./oprawaTV";
export { ustawStroj, dozwolony as strojDozwolony, strojOsoby, STROJ_FP, KOLORY_FP, KOLORY_FP_HEX, strojSceny3dFP, wybraneStopyFP, type StopyFP } from "./stroje";
export { walkowerPlaza, ZGLOSZENIA_PLAZY, terminZgloszeniaPlazy, KADRA_PLAZY, kadraPlazyOk, czerwonePlaza, uzupelnienie, poGoluWOslabieniu, kolejnoscKarnych, KARY_SEKCJI, karaSekcji, WYKONAWCA_RZUTU_PLAZA, wykonawcaRzutu, ROZSTRZYGNIECIE, czasDogrywki, UBEZPIECZENIE, dopuszczenieNaPlaze, IMPREZA_MASOWA, imprezaMasowa, FAIR_PLAY, punktyFairPlay, PROTESTY, rozpatrzProtest, WIEK_SENIORA, juniorMozeGracSeniorow, EXTRANET, wniosekWTerminie, badaniaWazne, LIMITY_PROTOKOLU, mlodziezowiec, brakMlodziezowcow, polacyNaBoisku, walkowerFutsal, wycofanieFutsal, WALKOWER, PRZEPISY_MECZU, PROTOKOL, sprawdzProtokol, zmianaDozwolona, WARUNKI_PROTOKOLU, type ZawodnikProtokolu } from "./przepisyMeczu";
export { profilFP } from "./profil";
export { pogodaPlazy, burzaPrzeklada, POGODA_PLAZY, type PogodaPlazy } from "./nawierzchnia";
export { graWOkresiePrzygotowawczym, wyborOboz, zakazOboz, okresPrzygotowawczy, OKRES_PRZYGOTOWAWCZY, obozDoUI } from "./oboz";
export { kontrolaPoMeczu, KONTROLE_FP } from "./antydopingFP";
export { raportTygodniaFP, raportTygodniaDnia } from "./raportTygodnia";
export { wplywNaWycene, PREMIA_WYCENY } from "./wycena";
export { dlaczegoNieGra, type PowodFP } from "./dlaczego";
export { kronikaFPDnia, kronikaFPDoUI, wpisLigiFP, LIMIT_KRONIKI, type WpisKronikiFP } from "./statystykiFP"; // 2.1.23 (c): historia mistrzów i strzelców
export { protokolZawodowFP, fairPlayLigiFP, type ProtokolZawodowFP, type DruzynaZawodowFP, type WierszFairPlayFP } from "./protokolZawodow"; // P122 / P140 protokół zawodów, P128 Fair Play drużyn
