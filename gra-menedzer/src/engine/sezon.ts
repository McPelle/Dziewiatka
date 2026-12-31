import { klubGenerowany } from "./osobyGenerowane/osoby";
import { zglosOdszkodowanie } from "./kontrakty/odszkodowanie";
import { znacznikMeczu } from "./znacznikLosu"; // 2.1.18: testy parytetu krok w krok
import { zapewnijDna } from "./dna";
import { ujednolicOsoby } from "./osobyGenerowane/unikalnosc";
import { wplywStylu } from "./kreatorMenedzera";
import { przebiegDoHistorii, zapiszPozycjeKolejki } from "./pozycjeSezonu"; // punkt 194
import { kadraProtokolu } from "./zmiany"; // 2.1.22: minimum kadry AI = pełny protokół
import { zapiszPrzelozenie } from "./przelozeniaMeczow"; // P95
import { opisRaportu, raportTransferowy } from "./raportTransferowy";
import { przelomWlascicieli } from "./zmianaWlasciciela";
import { mnoznikZwolnieniaStylu, przelomStyluKlubow } from "./aiKlubu/stylKlubu";
import { premiaZaRole, wartoscDlaKupca, potrzebyKlubu } from "./aiKlubu/potrzeby";
import { kosztZapisowKolejki, migawkaZapisow, premiePunktoweKolejki, rozliczZapisySezonu } from "./kontrakty/zapisy";
import { notujPremie, zapiszPremieMeczu, zbierajPremieMeczu } from "./kontrakty/premieMeczu"; // punkt 41: premie za mecz na ekranie po meczu
import { przedawnieniePauzZaZolte } from "./dyscyplinaRealia/kasowanie";
import { zlMies } from "./przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { kronikaSezonu } from "./kronikaSwiata";
import { KALIBRACJA, zSzczebla } from "./kalibracja";
import { dodajStresTrenera } from "./historiaOsob"; // 2.0.0: stres trenera gracza → generator starzenia
import { dwumecz, opisWyniku, rozstrzygnij, seriaKarnych } from "./rozstrzygniecie";
import { zalegtySuperpuchar, zaplanujSuperpuchar } from "./superpucharNaZywo";
import { dopKlubu, narzKlubu, narzOsoby, dopOsoby, zKlubem, zKlubu, zZe, bierOsoby, imieINazwisko } from "./odmiana";
import { ocenaKonca, maksKonca } from "./koniecKariery/decyzja"; // 2.0.5: wspólna reguła końca kariery
import { emeryturaSwiata } from "./koniecKariery/swiat";
import { sciezkaAI } from "./koniecKariery/sciezki";
import { rynekKonca } from "./koniecKariery/rynek"; // 2.0.5: „brak ofert” z rynku kontraktów (engine/kontrakty)
import type { OcenaKonca } from "./koniecKariery/typy";
import { przytnijDoJednejRundy, rozliczWyzwanie } from "./tryby";
import { realnyTransfer, wolnyPodpisze, miejsceWKadrze, realniOdchodzaPoSpadku } from "./rynekRealia";
import { ofertyRynkuGracza, przyjmijWypozyczenie } from "./rynekGracza";
import { ofertyPoSezonie, przyjmijOferte as przyjmijOferteTr, tydzienOfert } from "./ofertyPracy";
import { tydzienL2R, wykonajFuzjeGracza } from "./lista2Reszta";
import { pilnujBramkarza, straznikPlanu, uzupelnijZPlanu } from "./poprawkiGracza/sklad";
import { nowaNazwaSponsora, rozliczRatySponsorow, wzbogacOferty, zaliczkaPrzyPodpisie, zapiszPremieCelu } from "./poprawkiGracza/sponsorzy";
import { tydzienListy2, tydzienListy2b, tydzienListy2c, tydzienListy2d, tydzienListy2e, tydzienListy2f, tydzienListy2g, tydzienListy2h, tydzienListy2i, tydzienListy2j, tydzienListy2k, tydzienListy2m, tydzienListy2n, tydzienListy2o, tydzienListy2p, tydzienListy2q, tydzienListy2r, tydzienListy2s, tydzienListy2t, tydzienListy2u, nieobecnosciListy2o, przedKolejkaListy2, przedKolejkaListy2b, nieobecnosciListy2, wybierzFuzje, polaczKluby } from "./realia5";
import { sezonoweNieobecnosci, tydzienRealiow, tydzienRealiow2, tydzienRealiow3, tydzienRealiow4 } from "./realia";
import { aktualizujExtranet, dataGry, nrDnia, poOstatnimMeczuJesieni } from "./extranet";
import { rozliczPodatekNieruchomosci } from "./podatekNieruchomosci"; // punkt 108
import { oknoWDniu } from "./generatorRynku/okna";
import { wolnoRejestrowac, zakazRejestracji } from "./nadzorFinansowy";
import { sezonKontraktow } from "./kontrakty";
import { zmianySwiataNaDzis } from "./aktualizacjaSwiata/rocznik"; // sesja 7: odłożone zmiany prawdziwego świata
import { bramkarzAwaryjnyAI, chronionyBramkarzAI } from "./kadryLimity/bramkarze"; // B5: kluby AI bez bramkarza
import { kadraTygodniaAI, oknoKlubu, oknoKtoregokolwiek, pozyskanyWTymSezonie, przelomKadrAI } from "./aktualizacjaSwiata"; // #78 żywy świat: okna wg szczebla klubu, kadry AI na przełomie sezonów
import { popytKupca, wycenaTransferowa } from "./rynekTransferowy/wycena";
import { blokadaZgloszenia, przegladKadrAI, przegladKadrAIEtapami, przepisyKadry, wolneMiejsca } from "./kadryLimity"; // cennik transferów polskich lig (kadryLimity / kalibracja cen)
import { ostatniKlub, zapiszTransfer } from "./rejestrTransferow";
import { ogloszenieReorganizacji, zastosujReorganizacje } from "./reorganizacja";
import { ileNowychWGrupie, maPule as maPuleNowych, rozwiazStareWycofane, szansaWycofaniaNajnizszej, zalozKlubZPuli } from "./generatorNowychKlubow";
import { epokaPoSezonie, miejscowosciOkregu, migawkaEpoki, nadajTozsamosc, nazwaNowegoKlubu, skrotKlubu } from "./generatorEpoki";
import { stanSwiata } from "./generatorSwiata/stan";
import { zakazTransferow } from "./wydzialGier";
import { pzpnPoKolejce, pzpnPrzedKolejka, pzpnPrzedSkladem } from "./pzpnCykl";
import { osobyFunkcyjne } from "./protokolMeczu"; // P47
import { zastosujReformePkr } from "./przepisyPzpn/reformaPkr";
import { aktualizujKronike } from "./dziennik";
import { serwisKolejki } from "./serwisKraj";
import { tydzienSklepu } from "./sklep";
import { meczSklepuKibica, poDerbach } from "./sklepKibica";
import { kolnierzePrzyWczytaniu } from "../ui/zapisKolnierze"; // sesja 2: kołnierze nowych klubów na koniec przełomu (jak przy wczytaniu; precedens: swiat.ts → ui/kolnierzeSwiata)
import { zapewnijWarunki } from "./generatorSponsorow/obsluga"; // sesja 2: koniec przełomu — umowy nowych sponsorów od razu (jak przy wczytaniu)
import { meczDomowySponsorow, przelomSezonuSponsorow } from "./generatorSponsorow/haki"; // generatorSponsorow: frekwencja/TV dla sponsorów, przełom sezonu (premie, klauzule, przedłużenia) // sklep kibica: stoisko w dniu meczu u siebie
import { tydzienKart } from "./karty";
import { wydarzeniaSezonowe } from "./wydarzeniaKlubu";
import { kwartalZarzadu } from "./budzetZarzadu";
import { poMeczuWydzial, tydzienWydzialu } from "./wydzialGier";
import { migawkaDyscypliny, tydzienDyscypliny } from "./generatorDyscypliny";
import { sprawdzWyzwanieKolejka, sprawdzWyzwanieSezon } from "./wyzwania";
import { dotacjaGminy, godzinaMeczu, kosztBusa, poMeczu, wyjazdBusem } from "./zywySwiat";
import { zycieAmatorowKolejki } from "./generatorZywegoSwiata/amatorzy";
import { mediaRegionu, realiaNizszychLig, transmisjaRegionalna, tydzienRegionu } from "./region";
import { czasNaKadre, przerwaNaKadre } from "./reprezentacje";
import { naKadrzePrzedSkladem, reprezentacjeAktywne, reprezentacjeDo, reprezentacjeNowySezon } from "./generatorReprezentacji";
import { powolaniWInnychKlubach, wniosekOPrzelozenie } from "./generatorSwiataReprezentacji";
import { hierarchiaKapitanow, kapitanowieNowySezon, utrwalKapitanow } from "./kapitanowie";
import { nowySezonSzatni, poKolejceSzatni, przedKolejkaSzatni } from "./szatnia/ustalenia"; // łatka 2.0.1: szatnia i trener (oba tryby)
import { utrudnieniaMeczu } from "./budowy";
import { los, losInt, odm, szansa, tasuj, wybierz, wybierzWazone, zl } from "./losuj";
import { AFILIACJE, PRZYJAZNIE } from "../data/derby";
import { klubyLigiZDanych, rodzenstwo, trafiaDo, wojKlubu, wojLigi, wojSciezki } from "./regiony";
import { docelowaLiga, inneGrupyJednostki, zapewnijPrzynaleznosc } from "./generatorPrzynaleznosci";
import { dotacjeSamorzadu } from "./audyt2026/samorzad";
import { doMiejscowosci, wMiejscowosci } from "./audyt2026/miejsce";
import { LICZEBNOSC_STALA, liczebnoscRegulaminowa } from "./generatorAwansowSpadkow/liczebnosc";
import { prognozaGranic, SLAD_GRANIC, wyzszeZespoly } from "./generatorAwansowSpadkow/prognoza";
import { poKolejceLigi, zapiszBaraz as dziennikBaraz } from "./generatorAwansowSpadkow/wydarzenia";
import { dopLigi } from "./generatorAwansowSpadkow/tekst";
import { glebokoscNaboru, indeksWolnegoAI, korektaProguExodusu, pomiarSzczebli, przesuniecieRekruta } from "./rownowaga/szczeble"; // stabilny rozkład siły szczebli (dryf OVR niższych lig)
import { wyznaczCelDlugo, celDlugoOsiagniety, celSezonuZgodny, sezonCelu, type KontekstCelu } from "./celeZarzadu"; // cele zarządu wg aktualnej ligi, siły, budżetu i ambicji
import { rozliczAwanseSpozaStrefy, strefaRegulaminowa, wyczyscAwanseSpozaStrefy } from "./generatorAwansowSpadkow/awanseSpozaStrefy";
import { regulaGranicy, spadekMinEfekt, typLigi, type RegulaGranicy } from "./regulyZpn";
import { maksGrupyZpn, ograniczWzrostGrupy } from "./liczebnoscGrupZpn";
import { odrealnijImiennikow, odrealnijKluby } from "./osobyGenerowane/straz";
import { nazwaLigi as oficjalnaLigi } from "../data/nazwyLigOficjalne";
import { brakLicencjiNaAwans, brakLicencjiNaAwansKlubu, LIC_POJEMNOSC as LIC_POJEMNOSC_PZPN, minPojemnoscLicencji, pojemnoscMeczowa } from "./licencjaKlubu";
import { premieUmowyAI, premieUmowyBezNegocjacji } from "./aiKlubu/premieUmowy";
import { rozliczObietnice } from "./rozmowy";
import { tydzienRozmow } from "./generatorRozmow/swiatReaguje";
import { dataOkresu, dniRazem, rozpocznijOkres } from "./okres";
import { realizujUmowyWstepne, wykupZWypozyczenia } from "./transfery";
import { umowyWstepneAI } from "./umowyWstepneAI";
import { bramkarzZInnegoZespolu, nrZespolu, powolaniaAI, powolajZZespolu, zespolyKlubu } from "./rezerwy";
import { awansRezerwMozliwy, kolejkaRezerw, porzadkiRezerw, POLITYKA_KLUBU } from "./rezerwyKlubu";
import { medianaLigi } from "./rezerwyKlubu/silaRezerw";
import { konferencjaPo, konferencjaPrzed } from "./konferencje";
import { zapiszWidzow, stanStatystyk } from "./statystykiLigowe/rejestr";
import { zapewnijKibiceRelacji } from "./kibiceRelacje/stan"; // sesja 2: koniec przełomu — nowy sezon relacji kibiców od razu (jak przy wczytaniu)
import { FORMACJE_SLOTY, autoSklad, raportAsystenta, skladZPlanu, dostepny, ileSpozaUE, limitSpozaUE, zagrajMecz, blokadaOdejsciaPolaka, brakujePolakow, premiaPolakaAI } from "./mecz";
import { asystentTaktyki } from "./generatorTaktyki"; // asystent AUTO: pełna taktyka przed kolejką
import { skladKlubuAI } from "./generatorTaktyki/wybor"; // sesja 6: skład klubów AI = rdzeń oceny asystenta
import { pogodaWDniuMeczu, gorskie, mrozne } from "./pogoda";
import { pogodaMeczuKlubu, pogodaZWarunkow, warunkiMeczuKlubu } from "./generatorPogody";
import { nrDaty } from "./generatorPogody/przebieg";
import { czyPilkaZimowa } from "./pilkaRozgrywek/zima"; // łatka 1.11.3: jedna decyzja o piłce zimowej (mecz na żywo, 3D, kolejka)
import { rozwinAtrybuty } from "./atrybuty";
import { spadekWiekowy } from "./spadekWiekowy";
import { losujUraz, nadajUraz, synchronizujUrazy } from "./urazy";
import { karyTrybunSwiata } from "./karyTrybunSwiata";
import { kosztSztabuNaKolejke, modRozwoj, obsadzSztabKlubu, sztabNowySezon } from "./sztab";
import { przerwaWSzatni, regeneracjaSztabu } from "./rownowaga"; // równowaga gracz ↔ AI: sztab względem standardu szczebla
import { graWRezerwachAI, kompensataPrzygotowan, mnoznikRozwojuKlubu, tygodniePrzygotowanAI } from "./rownowaga/rozwoj"; // rozwój: te same mnożniki dla wszystkich
import { poMeczuAI } from "./rownowaga/morale";
import { atmosferaMeczuAI } from "./rownowaga/kalendarzAI";
import { meczGracza, przelozeniaAktywne, zaplanujZalegly, zalegle, zalegleDo, usunZalegly, wlaczPrzelozenia, type ZaleglyMecz } from "./zalegleMecze";
import { formacjaKlubuAI, nastawienieKlubuAI } from "./karuzelaTrenerska/formacja";
import { planPodRywala } from "./karuzelaTrenerska/planMeczu"; // P33: plan trenera AI na rywala // N33 + punkt 43: formacja AI (tożsamość trenera, pod rywala, poziom trudności)
import { dopisekStylu, raportSkautaTrenera, tydzienTozsamosci } from "./karuzelaTrenerska/tozsamosc"; // punkt 43: tożsamość taktyczna trenerów AI
import { zwolnienieAI, tydzienTymczasowych } from "./karuzelaTrenerska/tymczasowi";
import { mnoznikPoziomuZwolnien, przegladTrenerowLigi } from "./karuzelaTrenerska/przeglad"; // sesja 6: przegląd trenerów AI zimą i latem // punkt 43: trenerzy tymczasowi klubów AI
import { egzekwujLimitUE } from "./przepisyKadrowe/limitSpozaUe";
import { wykonajDegradacje } from "./przepisyKadrowe/wycofanie";
import { warunkiPrzerwania, poPrzerwaniu, bezWypozyczonychOdRywala, bezWypozyczonychWMeczu } from "./przepisyKadrowe/wypozyczenia"; // punkt 43 (#29): umowa wypożyczenia // punkt 43: degradacja po wycofaniu drużyny // punkt 43: egzekwowanie limitu spoza UE wg szczebla
import { wypozyczeniZZagr } from "./przepisyKadrowe/stan"; // wypożyczeni z zagranicy — bez sprzedaży, zwolnienia i podwypożyczenia (RSTP art. 10)
import { kibiceKolejka, rozliczSezonKibicow } from "./zaufanieKibicow/model"; // punkt 43: zaufanie kibiców z punktem równowagi
import { poZmianieKlubuGracza } from "./karuzelaTrenerska/zmianaKlubu"; // punkt 43: wakat w starym klubie, koniec przerwy
import { personelNowySezon } from "./generatorSztabu/nowySezon";
import { sztabWCzasieNowySezon } from "./generatorSztabu/rozwojSztabu"; // P5 (punkt 25): sztab w czasie
import { przypiszTrenera, trenerzyNowySezon, zwolnijTreneraAI } from "../data/trenerzy";
import { ludzieNowySezon, zamrozStalych, zapewnijLudziSwiata } from "./ludzieSwiata"; // łatka 1.6.7: trwali ludzie świata
import { jestKlubemCzekajacegoCzlowieka, taktykaCzlowieka } from "./hotseat/stan"; // gra wieloosobowa: taktyka czekających menedżerów
import { meczGraczaModelemNaZywo, meczTlaModelemNaZywo } from "./silnikSymulacja/hakTla"; // hak bez zależności (implementację rejestruje silnikSymulacja/index)
import { przerwanieMeczu } from "./modelWyniku"; // mecz przerwany z winy drużyny → weryfikacja PZPN (walkower / wynik z boiska)
import { obsadaMiedzynarodowa, obsadaMeczu } from "../data/sedziowie";
import { rozliczSezonSedziow } from "./generatorSedziow/cykl";
import { karaZaKrytyke, ostroscKrytyki } from "./generatorSedziow/kary";
import { prestizKlubu } from "../data/renoma";
import { dojrzewanieTalentow, zakonczMisjeJesliCzas, skautingNowySezon } from "./skauting";
import { autoFokus, kontuzjaTreningowa, mnoznikFokus, treningGracza, zmeczenieIntensywnosci } from "./trening";
import { juniorzyNowySezon, naborDyrektoraAkademii, naborAkademiiDoJuniorow, naborUlicy, rozwojJuniorow, zasiejAkademie, promujJuniora } from "./juniorzy";
import { mnoznikRozwojuTalentu, profilujTalent, rocznyPrzegladTalentow } from "./generatorTalentow";
import { rocznyRozwojCiala } from "./budowaGra";
import { awanseSpadkiJun, dokonczLigiJun, inicjujRozgrywkiJun, juniorKolejka, tabelaJun } from "./ligaJuniorow";
import { maKontraktAkademii, sezonAkademii } from "./akademia";
import { dataMeczuKolejki, dateKolejki, dzienMeczuTygodnia, kalendarzSzczebla, okresyDlaPoziomu, oknoTransferowe, rokJesieni, type InfoOkna, polowaLigi, poniedzialekTygodnia } from "./kalendarz";
import { odlegloscDrogowa } from "../data/miasta";
import { odswiezRynekTestow, rozwojTestow, sprzatnijRynekTestow } from "./testy";
import { nagrodyIndywidualneSezonu, nagrodyMiesieczne, plebiscytPilkiNoznej, sezonNagrody, trofeaKoncaSezonu, trofeumPucharu } from "./nagrody";
import { chronieniZawodnicy, koniecUmowy, CEL_PUCHARY, celCzolowki, progCeluMiejsca, generujStadion, uzupelnijNumery, unikalneNazwiska, BILET, noweId, celSezonu, dlugoscKontraktu, KADRA, kontraktTyp, ligaKlubu, losujAgenta, maAgenta, nadajNumery, NAZWA_KONTRAKTU, nowyZawodnik, pensjaDla, jestMlodziezowcem, naliczSezonDoKariery, przejscieDoKlubu, PREMIA_AWANS, polaczRezerwy, silaKlubu, SPONSOR_SEZON, tabelaLigi, terminarz, uzupelnijWolnych, wartosc, WIDZOWIE, widzowiePoziomu, wpisKarieryOtwarty, straznikKarier, wymogMlodziezowca, zakresUmiej, liczySieJakoMlodziezowiec , nadajNumerNowemu, naPolaka, type EtapSwiata } from "./swiat";

/** Prowizja agenta przy podpisaniu/przedłużeniu (zł) — P71: zawsze w limitach regulaminu agentów (generatorRynku/agenciFifa:
 *  rozliczenieAgenta, ten sam kod co negocjacje i transfery AI). Z zawodnikiem — stawka z profilu jego agenta; bez — dawne ~8%
 *  przycięte do limitu 5% / 3% (MODEL). */
export function prowizjaAgenta(pensjaKol: number, dlugosc: number, z?: Pick<Zawodnik, "agent" | "wiek" | "kontraktTyp">): number {
  return z?.agent ? prowizjaAgentaDla(z.agent, pensjaKol, dlugosc, z) : rozliczenieAgenta(8, pensjaKol, dlugosc).kwota;
}
import { atutBoiska, frekwencja, jestDerby, jestPrzyjazn } from "./derby";
import { mnoznikGodzinyTV, obslugaFinansowania, podzialPuliTV, sprzedazBiletow, umowaDotacji } from "./finanseRealia";
import { europaNaKolejke, kwalifikacjaEuropejska, nowaEuropa, rundaEuropy } from "./europa";
import { uefaZaladowany, zalozSezonUefa } from "./generatorPucharowEuropejskich/most";
import { zapisKraju } from "./generatorPucharow/kraj"; // łatka 1.6.5: zdobywca/finalista STS PP do Superpucharu
import { druzynaZNazwy } from "./generatorPucharow/centralny";
import { klubDlaDruzyny, zdejmijGosciWLigach } from "./generatorPucharow/silnik"; // puchary europejskie: silnik leniwy, tu tylko flaga
import { rundaPucharuAI, moznaPuchar, nowyPuchar, rundaPucharu } from "./puchar";
import { tydzienJezykow } from "./jezyki";
import { tydzienLicencji, wymaganaLicencja } from "./licencje";
import { bonusTrudnosci, sprawdzOsiagniecia } from "./osiagniecia";
import { naciskWspolnikow, oczekiwaniaZarzadu, ofertaKupcaAI, premiaRegeneracji, progZwolnieniaPoSezonie, szansaPrzeciazenia, wlascicielZalozyciel, zwolnienieWSezonie } from "./trudnosc/haki";
import { rozliczBezpieczenstwo, rozliczWyjazd, zuzyjSankcje, rozrobySwiata, karaZaOprawe, zarejestrujAkcje, karaZaSektorGosci, organDyscyplinarny, planZabezpieczenia } from "./bezpieczenstwo";
import { meczRelacji, opisMeczuRelacji, planSluzb, opisSluzb, pokazWedrujaca, wedrujacaTydzien, zapewnijTrybuny } from "./trybunyKibicow"; // łatka 1.10: kibice cz. 2 (oba tryby)
import { profilKibicowMeczu, wiadomosciPrzedMeczem, poMeczuKibicow, gwizdyZaTransfer } from "./kibiceRelacje"; // łatka 1.9: zgody, układy, kosy pierwszych drużyn (oba tryby)
import { akcjeKibicow, dojazdKibicow, karaZaAkcje, sektorGosci, szkodyZaAkcje, tydzienZgod, wsparcieKibicow, zgodaKibicow } from "./kibice";
import { przerwaPokazu } from "./generatorKibicow/pokazPiro";
import { planOpraw } from "./oprawy";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { kulturaTrybun, noweFlagiTydzien, odslonieteFlagi } from "./flagi";
import type { GraczXI, Historia, Klub, Konferencja, Wynik, Liga, Nastawienie, Sponsor, SponsorTyp, StanGry, WlasnoscKlubu, WpisTrenera, Zawodnik } from "./types";
import { zpnSciezki, zpnGracza } from "./zpn";
import { koniecSezonuRynku, prowizjaAgentaDla, transferRynkuAI, wiescRynku, wypozyczenieRynkuAI } from "./generatorRynku";
import { rozliczenieAgenta } from "./generatorRynku/agenciFifa";
import { limitWypozyczenPro, wolnoWypozyczycAI } from "./rynekTransferowy/przepisy";
import { maPrawoGracza, progZakupuAI } from "./rynekTransferowy/operacje";
import { zapiszWplywZPrawa } from "./rynekTransferowy/stan";
import { kasaStartu } from "./generatorFinansow/stawki";
import { komunikatSkaliGT, migrujSkaleGT } from "./generatorFinansow/migracja";
import { budzetKlubu, debetSekcjiNaMatke, hamulecNadwyzki, karaZaDlug, PRAWA_TV, przelomSezonuFinanse, rozliczKolejkeAI, SPONSOR_MIN, narzutSezonuGracza, nagrodyKoncaSezonuAI, placeWyplacane, premiaSamorzaduZaAwans, premieZwyciestwAmatorow, wlascicielKlubu, wplywyKolejkiGraczaKsiega, wplywyStaleGracza } from "./generatorFinansow";
import { etap, ksieguj, uzgodnij, wplac } from "./ksiegaFinansow/ksiega";
import { przelomSezonuFinansow } from "./ksiegaFinansow/haki"; // księga operacji finansowych (kategorie wpływów i wydatków)
import { mnoznikOferty } from "./generatorReklamStroju/wycena";
import { komunikatNaszywek } from "./generatorBrandinguLig/komunikat";
import { wLidze } from "./audyt2026/ligi";
import { czKlubu, ukaranyKlub, czTer, rodzajNazwyKlubu } from "./audyt2026/rodzaj";
import { przytnijSkrzynke } from "./skrzynka";
import { rozliczM20 } from "./mlodziezowiec20";
import { ogloszenieFairPlay } from "./fairPlay";
import { ogloszenieLosowania } from "./tabelaLosowanie";
import { przyNowejGrze } from "./resetModulow";
import { kondycjaPoRegeneracji } from "./generatorOkresuPrzygotowawczego/przygotowanie"; // sesja 5 (L1)

/** Najlepsza jedenastka kolejki w danej lidze (1 BR, 4 OBR, 4 POM, 2 NAP) wg ocen meczu. */
function liczXIKolejki(s: StanGry, liga: Liga, przedMecze: Map<string, number>, kolejkaNr: number) {
  const grali = liga.kluby
    .flatMap((kid) => s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id]))
    .filter((z) => z && z.ocenaMeczu != null && z.mecze > (przedMecze.get(z.id) ?? 0));
  if (grali.length < 11) { return; } // za mało rozegranych (np. walkowery) — pomiń
  const najlepsi = (poz: Zawodnik["poz"], ile: number) =>
    grali.filter((z) => z.poz === poz).sort((a, b) => (b.ocenaMeczu ?? 0) - (a.ocenaMeczu ?? 0)).slice(0, ile);
  const wybrani = [...najlepsi("BR", 1), ...najlepsi("OBR", 4), ...najlepsi("POM", 4), ...najlepsi("NAP", 2)];
  if (wybrani.length < 11) return;
  const gracze: GraczXI[] = wybrani.map((z) => ({
    id: z.id, imie: z.imie, nazwisko: z.nazwisko, klub: s.kluby[z.klubId!]?.nazwa ?? "", poz: z.poz, ocena: z.ocenaMeczu ?? 0,
  }));
  s.xiKolejki = { kolejka: kolejkaNr, liga: liga.nazwa, gracze };
  if (!s.xiHistoria) s.xiHistoria = [];
  s.xiHistoria.push(s.xiKolejki);
}

/** Lead relacji z konferencji: bez powtórzonych nagłówków i bez powtarzania tej samej formułki przed cytatem
 *  („Bez nerwów w Hutniku. „…” · Bez nerwów w Hutniku. „…”” → druga już tylko jako cytat) — audyt 2026 r6. */
function leadKonferencji(n: string[]): string {
  const bylo = new Set<string>(), wst = new Set<string>(); const out: string[] = [];
  for (const t of n) {
    if (bylo.has(t)) continue; bylo.add(t);
    const m = /^([^„]{4,60}?)[.:]\s+(„.*)$/.exec(t);
    if (m && wst.has(m[1])) { out.push(m[2]); continue; }
    if (m) wst.add(m[1]);
    out.push(t);
  }
  return out.join(" · ");
}

/** Bilans trenera (KarieraTrenera) — jeden licznik dla ligi i pucharów europejskich, zgodny z s.archiwumMeczow (rekordy kariery). */
export function wpiszMeczTrenera(s: StanGry, moje: number, ich: number) {
  const tw = trenerOtwarty(s);
  if (tw) { tw.mecze++; tw.bz += moje; tw.bp += ich; if (moje > ich) tw.w++; else if (moje < ich) tw.p++; else tw.r++; }
}

/** Otwarty etap pracy trenera (klub obecny). */
function trenerOtwarty(s: StanGry): WpisTrenera | undefined {
  const t = s.trenerKariera;
  if (!t || !t.length) return undefined;
  const o = t[t.length - 1];
  return o.do === null ? o : undefined;
}

/** Ocena na kapitana: przywództwo (prz) + cecha lider, pomocniczo doświadczenie i jakość. */
function kapitanScore(z: import("./types").Zawodnik): number {
  const prz = z.atrybuty?.prz ?? (z.umiej * 0.5 + z.wiek);
  return prz + (z.cechy?.includes("lider") ? 18 : 0) + z.wiek * 0.2 + z.umiej * 0.05;
}

const PENSJA_TRENERA = [600_000, 200_000, 80_000, 30_000, 12_000, 6_000, 3_000, 1_500, 800, 500, 400, 300];

/** Wartość kontraktu trenera (zł/sezon) wg poziomu i renomy klubu. */
export function wartoscKontraktuTrenera(poziom: number, renoma: number): number {
  const b = PENSJA_TRENERA[Math.min(PENSJA_TRENERA.length - 1, poziom - 1)];
  return Math.max(200, Math.round((b * (0.7 + renoma * 0.6)) / 100) * 100);
}

/** Podpisuje kontrakt trenera przy obejmowaniu klubu (długość 2–4 sezony). */
function podpiszKontraktTrenera(s: StanGry, klub: Klub) {
  const dlug = klub.poziom <= 3 ? losInt(2, 4) : losInt(2, 3);
  s.trenerKontraktDo = s.sezon + (dlug - 1);
  s.trenerPensja = wartoscKontraktuTrenera(klub.poziom, klub.renoma);
  s.powodWolny = undefined;
}

/** Przedłużenie kontraktu trenera (zależne od zaufania zarządu). */
export function przedluzKontraktTrenera(s: StanGry): string | null {
  if (s.zwolniony) return "Jesteś bez klubu.";
  if (s.zarzad < 40) return "Zarząd nie chce teraz przedłużać umowy — popraw wyniki.";
  const k = s.kluby[s.mojKlub];
  s.trenerKontraktDo = Math.max(s.trenerKontraktDo ?? s.sezon, s.sezon) + losInt(2, 3);
  s.trenerPensja = Math.round(((s.trenerPensja ?? wartoscKontraktuTrenera(k.poziom, k.renoma)) * los(1.05, 1.2)) / 100) * 100;
  return null;
}

// ——— Przedłużenie kontraktu trenera: propozycja zarządu + negocjacje przez agenta ———
/** Jak daleko zarząd może się posunąć (pensja zł/sezon, maks. długość umowy) — zależy od zaufania. */
function granicaZarzadu(s: StanGry): { maxPensja: number; maxLata: number; baza: number } {
  const k = s.kluby[s.mojKlub];
  const baza = s.trenerPensja ?? wartoscKontraktuTrenera(k.poziom, k.renoma);
  return { baza, maxPensja: Math.round((baza * (0.95 + s.zarzad * 0.004)) / 100) * 100, maxLata: s.zarzad >= 80 ? 4 : s.zarzad >= 60 ? 3 : 2 };
}
/** Raz na kolejkę: w ostatnim sezonie umowy, od półmetka, zarząd składa propozycję przedłużenia (gdy ufa trenerowi). */
export function sprawdzPropozycjeTrenera(s: StanGry) {
  if (s.zwolniony || latTrenera(s) > 0) return;
  const polowa = Math.floor(ileKolejek(s) / 2);
  if (s.kolejka < polowa) return;
  if (s.propozycjaTrenera) return;
  if (s.zarzad < 45) {
    if (s.kolejka === polowa) wiadomosc(s, `⏳ Ostatni sezon Twojego kontraktu, a zarząd (zaufanie ${Math.round(s.zarzad)}%) wstrzymuje się z decyzją o przedłużeniu. Popraw wyniki — inaczej po sezonie umowa wygaśnie.`);
    return;
  }
  const { baza, maxLata } = granicaZarzadu(s);
  const pensja = Math.round((baza * (1 + Math.max(0, s.zarzad - 50) * 0.002)) / 100) * 100;
  const lata = Math.min(maxLata, s.zarzad >= 70 ? 3 : 2);
  s.propozycjaTrenera = { pensja, lata, rundy: 0, status: "otwarta" };
  wiadomosc(s, `📝 Zarząd proponuje przedłużenie Twojego kontraktu o ${lata} ${lata === 1 ? "sezon" : "sezony"} za ${zl(pensja)}/sezon. Przyjmij, negocjuj przez agenta albo odrzuć — szczegóły na pulpicie.`);
}
/** Przyjęcie propozycji zarządu bez negocjacji. */
export function przyjmijPropozycjeTrenera(s: StanGry): string | null {
  const p = s.propozycjaTrenera;
  if (!p || p.status !== "otwarta") return "Brak aktualnej propozycji.";
  podpiszPrzedluzenie(s, p.pensja, p.lata);
  return null;
}
function podpiszPrzedluzenie(s: StanGry, pensja: number, lata: number) {
  s.trenerKontraktDo = s.sezon + lata;
  s.trenerPensja = pensja;
  s.propozycjaTrenera = undefined;
  s.zarzad = Math.min(100, s.zarzad + 3);
  wiadomosc(s, `✍ Podpisałeś nowy kontrakt: do ${s.trenerKontraktDo + 1} r. (sezon ${s.trenerKontraktDo}/${String((s.trenerKontraktDo + 1) % 100).padStart(2, "0")}), ${zl(pensja)}/sezon.`);
}
/** Negocjacje przez agenta: żądanie pensji i długości. Zarząd przyjmuje, daje kontrofertę albo (po 3 rundach) zrywa rozmowy. */
export function negocjujKontraktTrenera(s: StanGry, pensja: number, lata: number): { status: "przyjeta" | "kontra" | "zerwane"; tekst: string } {
  const p = s.propozycjaTrenera;
  if (!p || p.status !== "otwarta") return { status: "zerwane", tekst: "Brak aktualnej propozycji do negocjacji." };
  const agent = s.trenerAgent ?? "Twój agent";
  const { maxPensja, maxLata } = granicaZarzadu(s);
  // Agent negocjuje lepiej, gdy klub jest zadowolony — mała premia „na otarcie" przy wysokim zaufaniu.
  const prog = maxPensja * (s.zarzad >= 80 ? 1.03 : 1);
  if (pensja <= prog && lata <= maxLata) {
    podpiszPrzedluzenie(s, Math.round(pensja / 100) * 100, lata);
    return { status: "przyjeta", tekst: `${agent}: „Załatwione! Zarząd przyjął nasze warunki — ${zl(pensja)}/sezon na ${lata} ${lata === 1 ? "sezon" : "sezony"}."` };
  }
  p.rundy++;
  p.ostatniaProsba = { pensja, lata };
  s.zarzad = Math.max(0, s.zarzad - 1); // twarde negocjacje lekko irytują zarząd
  if (p.rundy >= 3) {
    p.status = "wycofana";
    wiadomosc(s, `🚪 Zarząd zerwał rozmowy o przedłużeniu kontraktu po ${p.rundy} rundach negocjacji. Po sezonie umowa wygaśnie.`);
    return { status: "zerwane", tekst: `${agent}: „Przesadziliśmy — zarząd zerwał rozmowy. Po sezonie będziemy szukać nowego klubu.”` };
  }
  const kontraPensja = Math.round(Math.min(maxPensja, (pensja + p.pensja) / 2) / 100) * 100;
  const kontraLata = Math.min(lata, maxLata);
  p.pensja = Math.max(p.pensja, kontraPensja);
  p.lata = kontraLata;
  return { status: "kontra", tekst: `${agent}: „Zarząd nie zgodził się na ${zl(pensja)}${lata > maxLata ? ` i ${odm(lata, "sezon", "sezony", "sezonów")}` : ""}. Kontroferta: ${zl(p.pensja)}/sezon na ${odm(p.lata, "sezon", "sezony", "sezonów")}. ${3 - p.rundy === 1 ? "Została 1 runda" : `Zostały ${3 - p.rundy} rundy`} rozmów."` };
}
/** Odrzucenie propozycji — po sezonie umowa wygaśnie, a agent poszuka ofert. */
export function odrzucPropozycjeTrenera(s: StanGry) {
  if (s.propozycjaTrenera) s.propozycjaTrenera.status = "odrzucona";
  wiadomosc(s, "Odrzuciłeś propozycję przedłużenia. Po sezonie umowa wygaśnie — agent zbierze oferty z innych klubów.");
}
/** Oferty pracy po wygaśnięciu kontraktu: obecny klub (jeśli dalej chce) + kluby zainteresowane wg dorobku. */
function ofertyPoWygasnieciu(s: StanGry) {
  const obecny = s.kluby[s.mojKlub];
  const lista: NonNullable<StanGry["ofertyTrenera"]> = [];
  if (s.zarzad >= 40 && s.propozycjaTrenera?.status !== "wycofana") {
    lista.push({ klubId: obecny.id, sezon: s.sezon, pensja: wartoscKontraktuTrenera(obecny.poziom, obecny.renoma), lata: 2, obecny: true });
  }
  const dorobek = (s.trenerKariera ?? []).reduce((a, w) => a + w.tytuly + w.awanse, 0);
  const gora = dorobek >= 2 ? 2 : dorobek >= 1 || s.zarzad >= 60 ? 1 : 0;
  const kand = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.rezerwaDla && k.id !== obecny.id
    && k.poziom >= Math.max(1, obecny.poziom - gora) && k.poziom <= Math.min(s.ligi.length, obecny.poziom + 1));
  for (const k of tasuj(kand).slice(0, losInt(2, 5))) {
    lista.push({ klubId: k.id, sezon: s.sezon, pensja: wartoscKontraktuTrenera(k.poziom, k.renoma), lata: losInt(1, 3) });
  }
  // SIL-082: oferty „za dobry sezon” (ofertyPoSezonie) zostają — dokładamy nowe bez dublowania klubów
  const wczesniej = (s.ofertyTrenera ?? []).filter((o) => !o.obecny && !lista.some((x) => x.klubId === o.klubId));
  s.ofertyTrenera = [...lista, ...wczesniej];
  if (lista.length) wiadomosc(s, `📨 ${s.trenerAgent ?? "Agent"} zebrał ${lista.length} ofert pracy${lista.some((o) => o.obecny) ? ` (w tym ${obecny.nazwa} — chcą Cię zatrzymać)` : ""}. Wybierz klub na pulpicie.`);
}

/** Lata do końca kontraktu trenera (0 = ostatni sezon). */
export function latTrenera(s: StanGry): number {
  return Math.max(0, (s.trenerKontraktDo ?? s.sezon) - s.sezon);
}

/** Zamyka poprzedni etap pracy trenera i otwiera nowy w danym klubie. */
export function otworzKarieraTrenera(s: StanGry, klubNazwa: string) {
  if (!s.trenerKariera) s.trenerKariera = [];
  const o = trenerOtwarty(s);
  if (o) { if (o.klub === klubNazwa) return; o.do = s.sezon; }
  s.trenerKariera.push({ klub: klubNazwa, od: s.sezon, do: null, mecze: 0, w: 0, r: 0, p: 0, bz: 0, bp: 0, awanse: 0, spadki: 0, tytuly: 0 });
}

// Zdarzenia losowe absencji amatorów — dwie pule: życiowo-zawodowe i imprezowo-weekendowe.
const POWODY_ZYCIE = [
  "praca na zmianę", "wesele kuzyna", "komunia w rodzinie", "wyjazd do pracy za granicę", "egzamin na studiach",
  "żniwa", "chore dziecko", "nie dostał wolnego", "remont domu", "zepsuty samochód",
  "delegacja w pracy", "nocka w robocie", "pogrzeb w rodzinie", "przeprowadzka", "narodziny dziecka",
  "grypa", "obowiązki w gospodarstwie", "brak kierowcy na mecz", "nadgodziny", "wizyta u teściowej",
];
const POWODY_IMPREZA = [
  "kac po weselu", "zabawa do białego rana", "impreza u kumpla", "zaspał po imprezie", "wieczór kawalerski",
  "za dużo wczoraj na grillu", "poprawiny po weselu", "dożynki trwały za długo", "urodziny szwagra",
  "wrócił nad ranem z dyskoteki", "ognisko do rana", "kac giganta po meczu wyjazdowym",
];
/** Dobiera powód absencji wg poziomu: A/B klasa — często imprezowe, V liga/okręgówka raczej życiowe (ale też imprezowe). */
function losujPowod(poziom: number): string {
  const imprezowy = poziom >= 8 ? 0.5 : poziom >= 7 ? 0.32 : 0.2; // poziom 6 = V liga
  return wybierz(szansa(imprezowy) ? POWODY_IMPREZA : POWODY_ZYCIE);
}

export const wiadomosc = (s: StanGry, tekst: string) => {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
};

// ——— Regionalny rynek transferowy ———
// W polskim futbolu kluby niższych lig ściągają zawodników głównie z okolicy (amator nie jedzie przez pół
// Polski do B-klasy), a im wyższy szczebel, tym rynek bardziej ogólnopolski. „Promień rynku" (km) rośnie z poziomem.
function promienRynku(poziom: number): number {
  return poziom <= 2 ? 900 : poziom === 3 ? 500 : poziom === 4 ? 320 : poziom === 5 ? 170 : poziom === 6 ? 90 : 55;
}
/** Waga zainteresowania kupca wg odległości od klubu sprzedającego (bliżej = chętniej; słabiej na niskich szczeblach). */
function wagaBliskosci(s: StanGry, sprzedajacy: Klub, kupiec: Klub): number {
  const dist = odlegloscDrogowa(sprzedajacy.miasto, kupiec.miasto, sprzedajacy.woj, kupiec.woj);
  const skala = promienRynku(Math.max(sprzedajacy.poziom, kupiec.poziom));
  return 1 / (1 + dist / skala);
}
/** Opis zasięgu zainteresowania (do komunikatu): lokalne / regionalne / ogólnopolskie. */
function zasiegOferty(s: StanGry, a: Klub, b: Klub): string {
  const d = odlegloscDrogowa(a.miasto, b.miasto, a.woj, b.woj);
  return d <= 60 ? "lokalny rywal" : d <= 160 ? "klub z regionu" : d <= 350 ? "klub z sąsiedniego regionu" : "klub z drugiego końca Polski";
}

// ——— Duma kibiców z wychowanka ———
// Miejscowy wychowanek, który wyrósł na realne ogniwo składu, staje się ulubieńcem trybun:
// ściąga kibiców na stadion, a jego sprzedaż jest odbierana przez fanów jako zdrada.
function ulubieniecTrybun(s: StanGry, z: Zawodnik | undefined, klubId: string): boolean {
  const k = s.kluby[klubId];
  if (!z || !k || (z.wychowanek !== k.nazwa && z.wychowanek !== klubId)) return false; // SIL-015: wychowanek = NAZWA klubu
  return !!k && z.umiej >= zakresUmiej(k.poziom)[0]; // co najmniej na poziom ligi, nie ławkowy epizodzista
}

// Tożsamość lokalna: udział „swoich" w kadrze (wychowankowie klubu + zawodnicy miejscowego pochodzenia).
function udzialMiejscowych(s: StanGry, klub: Klub): number {
  const kadra = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  if (!kadra.length) return 0;
  return kadra.filter((z) => z.wychowanek === klub.nazwa || z.wychowanek === klub.id || !!z.pochodzenie).length / kadra.length;
}

// Więzi rynkowe między klubami (chodzony transfer): wspólny obóz patrona (AFILIACJE) lub zgoda (PRZYJAZNIE).
function wieziRynkowe(aNazwa: string, bNazwa: string): number {
  const pa = AFILIACJE[aNazwa], pb = AFILIACJE[bNazwa];
  if (pa && (pa === bNazwa || pa === pb)) return 2.4; // ten sam obóz / patron ściąga „swoich"
  if (pb && pb === aNazwa) return 2.4;
  if (PRZYJAZNIE.some((p) => (p.a === aNazwa && p.b === bNazwa) || (p.a === bNazwa && p.b === aNazwa))) return 1.9;
  return 1;
}

export function mojaLiga(s: StanGry) {
  return ligaKlubu(s, s.mojKlub);
}

/** Wieloletni cel zarządu dla OBECNEJ ligi klubu (engine/celeZarzadu): siła kadry, budżet, renoma; po spadku — powrót,
 *  po awansie — utrzymanie (albo kolejny awans dla mocnych), w Ekstraklasie — puchary / górna połowa / stabilizacja. */
function ustawCelDlugo(s: StanGry, klubId: string, kontekst: KontekstCelu = "start", poSezonie = false, podnies = false) {
  const c = wyznaczCelDlugo(s, klubId, kontekst, poSezonie, podnies);
  if (c) s.celDlugo = c;
}

/** Czytelny opis modelu własności klubu. */
export function opisWlasciciela(w: WlasnoscKlubu): string {
  return w === "samorzad" ? "klub miejski/gminny (samorząd)"
    : w === "stowarzyszenie" ? "stowarzyszenie kibiców (klub społeczny)"
    : w === "inwestor" ? "prywatny inwestor"
    : "spółka akcyjna";
}

/**
 * Przypisuje model własności klubu gracza na starcie kariery, zgodnie z realiami polskiej piłki:
 * zawodowe/duże kluby częściej spółka albo prywatny inwestor, amatorskie/małomiasteczkowe —
 * samorząd (klub miejski/gminny) albo stowarzyszenie kibiców. Ustawiane raz; potem może się zmienić zdarzeniami.
 */
export function ustalWlasciciela(s: StanGry, k: Klub): WlasnoscKlubu {
  if (k.wlasciciel) return k.wlasciciel;
  let w: WlasnoscKlubu;
  if (k.poziom <= 2) w = szansa(0.5) ? "spolka" : "inwestor";
  else if (k.poziom <= 4) w = szansa(0.4) ? "inwestor" : szansa(0.5) ? "spolka" : "samorzad";
  else if (k.poziom <= 6) w = szansa(0.5) ? "samorzad" : szansa(0.5) ? "stowarzyszenie" : "spolka";
  else w = szansa(0.6) ? "samorzad" : "stowarzyszenie";
  k.wlasciciel = w;
  if (w === "inwestor") k.inwestorCierpliwosc = 60;
  return w;
}

/** Hak kalendarza przy zmianie klubu w trakcie sezonu (rejestruje go dzien.ts — bez cyklu importów): liga nowego klubu ma
 *  własne daty kolejek (Ekstraklasa wznawia wiosnę wcześniej niż I liga, II liga później), a numer kolejki jest wspólny.
 *  Bez wyrównania data „dziś” liczona z terminarza nowej ligi cofała się albo przeskakiwała tygodnie. */
let hakKalendarzaZmianyKlubu: ((s: StanGry, nrDniaPrzed: number) => void) | null = null;
export function ustawHakKalendarzaZmianyKlubu(f: (s: StanGry, nrDniaPrzed: number) => void) { hakKalendarzaZmianyKlubu = f; }

/** Start kariery w klubie (także zmiana klubu w trakcie gry) — wariant synchroniczny: ten sam kod co rozpocznijKariereEtapami. */
export function rozpocznijKariere(s: StanGry, klubId: string) {
  const g = rozpocznijKariereEtapami(s, klubId);
  while (!g.next().done) { /* etapy od razu */ }
}

/** JEDEN SILNIK startu kariery (paczka P17): etapy z oddaniem sterowania między nimi (ekran „Tworzę świat…” — engine/etapyAsync.ts),
 *  ta sama kolejność obliczeń i losowań co zawsze. */
export function* rozpocznijKariereEtapami(s: StanGry, klubId: string): Generator<EtapSwiata, void, undefined> {
  let krok = 0; const razem = 14;
  const etap = (opis: string): EtapSwiata => ({ krok: ++krok, razem, opis });
  { const ids = Object.keys(s.kluby); for (let i = 0; i < ids.length; i++) { unikalneNazwiska(s, ids[i]); if (i % 40 === 39) yield { krok, razem, opis: "Nazwiska" }; } }
  yield etap("Nazwiska");
  s.startPoziom ??= s.kluby[klubId]?.poziom;
  s.kadrySam ??= false; // 2.1.20 [sztab]: nowa kariera — dyrektor sportowy domyślnie włączony (stare zapisy: engine/dyrektorzy.ts)
  // Początek sezonu (nowa kariera) vs przejęcie klubu w trakcie / po sezonie — wtedy NIE restartujemy sezonu, pucharu i juniorów.
  // łowca N26: zmiana klubu przed 1. kolejką NOWEGO sezonu (okres przygotowawczy) to nie start kariery — wcześniej odtwarzało to
  // okres przygotowawczy od zera (kalendarz cofał się o tydzień, nowy Puchar Polski); start kariery = brak dotychczasowego klubu.
  const poczatek = s.kolejka === 0 && !s.koniecSezonu && !(s.mojKlub && s.kluby[s.mojKlub]);
  const okresPrzed = s.mojKlub !== klubId && !poczatek ? s.okres : undefined;
  // województwo klubów regionalnych z danych ścieżki (nazwy wsi powtarzają się w różnych województwach)
  { const wj = wojSciezki(s.sciezka ?? ""); if (wj) for (const l of s.ligi) if (l.poziom >= 5) for (const id of l.kluby) { const kk = s.kluby[id]; if (kk && !kk.woj) kk.woj = wj; } }
  const zmianaKlubu = s.mojKlub !== klubId;
  // data „dziś” u poprzedniego klubu — nowy klub przejmujesz tego samego dnia (kalendarz nie cofa się i nie przeskakuje)
  const nrDniaPrzed = zmianaKlubu && !poczatek && !s.okres && !s.koniecSezonu && s.mojKlub && s.kluby[s.mojKlub] ? nrDnia(dataGry(s)) : null;
  // G136 (sekcja 351): „dziś” przed zmianą klubu także po ostatniej kolejce (przed przełomem) — liga nowego klubu mogła skończyć sezon wcześniej
  const dataPrzed = zmianaKlubu && !poczatek && !s.okres && s.mojKlub && s.kluby[s.mojKlub] ? dataGry(s) : null;
  // Odchodząc z klubu zostawiasz jego akademię: juniorzy poprzedniego klubu nie są już prowadzeni przez grę (nie „zamarzają").
  if (zmianaKlubu && s.mojKlub && s.kluby[s.mojKlub]) { const stary = s.kluby[s.mojKlub]; for (const id of stary.juniorzy ?? []) delete s.zawodnicy[id]; stary.juniorzy = []; for (const id of stary.testowani ?? []) { const z = s.zawodnicy[id]; if (z) { z.test = undefined; if (!z.klubId && !s.wolni.includes(id)) s.wolni.push(id); } } stary.testowani = []; if (s.budowy?.length) { wiadomosc(s, `🏗 Budowy na stadionie ${dopKlubu(stary.nazwa)} prowadzi dalej tamtejszy zarząd — nie przechodzą z Tobą do nowego klubu.`); s.budowy = []; } }
  // SIL-014: przejęcie innego klubu w trakcie / po sezonie — europejskie puchary, droga w Pucharze Polski, kwalifikacja do STS PP,
  // negocjacje transferowe, powołania i wykonawcy stałych fragmentów należały do poprzedniego klubu.
  if (zmianaKlubu && s.mojKlub && s.kluby[s.mojKlub] && !poczatek) {
    const staryId = s.mojKlub;
    if (s.europa && s.europa.faza === "w_toku") wiadomosc(s, `🌍 Mecze w europejskich pucharach rozgrywa dalej ${s.kluby[staryId].nazwa} — z nowym trenerem.`);
    s.europa = undefined;
    s.kwalifikacjaPP = undefined;
    const p = s.puchar;
    if (p && (p.faza === "regionalny" || p.faza === "glowny")) {
      const pole = (p.pole ?? []).filter((id) => id !== staryId);
      if (pole.includes(klubId)) p.pole = [...pole.filter((id) => id !== klubId), staryId]; // nowy klub też jest jeszcze w pucharze — grasz dalej z nim
      else { p.pole = [...pole, staryId]; p.fazaGry = p.faza; p.rundaAI = p.runda; p.faza = "odpadl"; p.przeciwnik = null; p.najblizszy = undefined; }
    }
    for (const n of s.negocjacje ?? []) if (n.etap !== "zakonczona" && n.etap !== "zerwana") { n.etap = "zerwana"; n.dziennik.push("❌ Zmiana klubu przez trenera — rozmowy prowadzone w imieniu poprzedniego klubu wygasły."); }
    s.powolaniKlubowi = []; s.wykonawcy = undefined; s.niedostepni = {};
  }
  s.mojKlub = klubId;
  if (poczatek) try { pomiarSzczebli(s); } catch { /* rownowaga/szczeble: siła szczebli na starcie (kotwica naboru AI) */ }
  yield etap("Siła szczebli");
  if (poczatek) try { for (const _ of przegladKadrAIEtapami(s, true)) yield { krok, razem, opis: "Kadry rywali" }; } catch (e) { console.warn("kadryLimity — start", e); } // limity kadr: kluby AI z realnymi kadrami (do 37 nazwisk) porządkują się przed sezonem
  yield etap("Kadry rywali");
  if (!s.trenerAgent) s.trenerAgent = losujAgenta(s.kluby[klubId]?.poziom);
  otworzKarieraTrenera(s, s.kluby[klubId].nazwa);
  podpiszKontraktTrenera(s, s.kluby[klubId]);
  ustawCelDlugo(s, klubId); // nowy klub (także po zwolnieniu) = nowy cel, liczony dla jego obecnej ligi
  s.cel = celSezonuZgodny(s, celSezonu(s, klubId));
  yield etap("Cele zarządu");
  if (zmianaKlubu || poczatek) { s.zarzad = 60; s.zaufanieKibicow = 60; }
  // Licencja startowa wg szczebla: klub zatrudnia trenera z licencją wymaganą przez PZPN/ZPN (Ekstraklasa, I liga — UEFA Pro;
  // II–III liga — UEFA A; IV liga/okręgówka — UEFA B; klasy A–C — UEFA C). Kariera z niższej ligi zaczyna się od C.
  if (!s.trenerLicencja) { const kl = s.kluby[klubId]; s.trenerLicencja = wymaganaLicencja(kl.poziom, s.ligi[kl.poziom - 1]?.nazwa, s.sciezka); s.trenerLicencjaOd = s.sezon; }
  s.zwolniony = false;
  if (zmianaKlubu || poczatek) s.taktyka = { formacja: "4-4-2", nastawienie: "zrownowazone", sklad: [], auto: true, ...(s.taktyka?.wlasneFormacje ? { wlasneFormacje: s.taktyka.wlasneFormacje } : {}) }; // własne formacje trener zabiera ze sobą
  if (!poczatek) { przygotujKolejke(s); if (zmianaKlubu) { s.budzetSezonu = undefined; s.zakazTrybun = undefined; } } // reszta sezonu toczy się dalej
  if (poczatek) {
  for (const _ of przygotujKolejkeEtapami(s)) yield { krok, razem, opis: "Pierwsza kolejka" };
  yield etap("Pierwsza kolejka");
  s.puchar = nowyPuchar(s);
  yield etap("Puchar Polski");
  s.trening = "ogolny";
  yield etap("Okres przygotowawczy");
  rozpocznijOkres(s, "lato"); if (s.okres) { const st0 = new Date(s.okres.start); st0.setDate(st0.getDate() + s.okres.dniUrlopu); s.okres.start = st0.toISOString(); s.okres.dniUrlopu = 0; } // nowa kariera zaczyna się od okresu przygotowawczego
  // Start kariery w okresie przygotowawczym: zdarzenia „przed meczem" z przygotowania 1. kolejki nie dotyczą jeszcze tego dnia.
  if (s.okres) { s.konferencja = undefined; s.niedostepni = {}; s.extranet = undefined; aktualizujExtranet(s); /* Extranet od nowa z datą okresu (zastane karty są w porządku) */ }
  // Nieobecności z przygotowania 1. kolejki wyczyszczone — asystent układa skład od nowa (inaczej w XI zostaje dziura po bramkarzu).
  if (s.okres && s.taktyka.auto) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); s.taktyka.reczneSloty = true; }
  }
  yield etap("Skład");
  zasiejAkademie(s);          // startowy skład akademii U-19/U-17
  yield etap("Akademia");
  if (poczatek || !s.juniorRozgrywki) inicjujRozgrywkiJun(s);     // ligi i puchary juniorów w regionie (w trakcie sezonu — bez restartu)
  yield etap("Ligi juniorów");
  if (zmianaKlubu || poczatek) s.sponsorzy = sponsorzyStartowi(s); // umowy sponsorskie należą do klubu
  // Kapitan: największe przywództwo (prz) + cecha lider; pomocniczo doświadczenie i jakość.
  // Hierarchia (kapitan, wice, 3.) — prawdziwa w Ekstraklasie/1./2. Lidze, inaczej AI (engine/kapitanowie); stary wybór gracza z innego klubu nie przechodzi.
  if (s.kapitan && !s.kluby[klubId].zawodnicy.includes(s.kapitan)) s.kapitan = null;
  s.kapitan = utrwalKapitanow(s, klubId)[0] ?? [...s.kluby[klubId].zawodnicy].sort((a, b) => kapitanScore(s.zawodnicy[b]) - kapitanScore(s.zawodnicy[a]))[0] ?? null;
  const k = s.kluby[klubId];
  const w = ustalWlasciciela(s, k);
  wiadomosc(s, `Witaj w klubie ${k.nazwa}! Cel zarządu: „${s.cel}”. Budżet: ${zl(k.kasa)}.`);
  wiadomosc(s, `🏷 Właściciel klubu: ${opisWlasciciela(w)}${w === "inwestor" ? " — pieniądze są, ale inwestor patrzy na wyniki." : w === "stowarzyszenie" ? " — kasy mało, ale kibice stoją za Wami murem." : w === "samorzad" ? " — stabilna dotacja, bez wielkich ambicji." : " — profesjonalne zarządzanie i stabilne wpływy."}`);
  if (s.celDlugo) wiadomosc(s, `🎯 Długofalowy cel zarządu: ${s.celDlugo.opis} (do sezonu ${sezonCelu(s.celDlugo.doSezonu)}).`);
  // start kariery: osoby wygenerowane przy starcie (akademie, puchary, sztab) w III lidze i niżej — bez imion i nazwisk prawdziwych osób
  yield etap("Kapitan i sponsorzy");
  if (poczatek && !(s.historia ?? []).length) odrealnijKluby(s, "start"); // tylko pierwszy start (nie zmiana klubu w trakcie kariery)
  yield etap("Osoby");
  straznikKarier(s); // ścieżki klubowe kadr dołożonych przy starcie kariery (generatorKarier/sciezka.ts)
  yield etap("Kariery");
  if (okresPrzed && s.okres === okresPrzed) { // N26: trwający okres przygotowawczy — ten sam dzień, koniec wg kalendarza ligi nowego klubu
    const o = okresPrzed; const nw = okresyDlaPoziomu(s, s.kluby[klubId].poziom, o.rodzaj);
    const razem = Math.max(o.dzien + 1, nrDnia(nw.start) + nw.urlop + nw.przygotowania - nrDnia(new Date(o.start)));
    if (razem !== dniRazem(o)) { if (razem - o.dniUrlopu < 1) o.dniUrlopu = Math.max(0, razem - 1); o.dniPrzygotowan = razem - o.dniUrlopu; }
  }
  if (nrDniaPrzed != null) hakKalendarzaZmianyKlubu?.(s, nrDniaPrzed); // wyrównanie kalendarza do terminarza ligi nowego klubu (dzien.ts)
  if (dataPrzed && s.koniecSezonu && !s.okres && nrDnia(dataGry(s)) < nrDnia(dataPrzed)) // po sezonie w lidze nowego klubu: zostaje dzień przejęcia (przełom i lato liczą się od niego)
    s.dataKoncaSezonu = `${dataPrzed.getFullYear()}-${String(dataPrzed.getMonth() + 1).padStart(2, "0")}-${String(dataPrzed.getDate()).padStart(2, "0")}`;
  try { zapewnijLudziSwiata(s); } catch (e) { console.warn("ludzie świata — start", e); } // łatka 1.6.7: ludzie ligi klubu (oba tryby)
  // sesja 7 (audyt 10 sezonów): osoby urodzone przy starcie kariery (kluby Pucharu Polski, akademia, kadry rywali) — unikalne
  // od razu, zanim gracz je zobaczy; wcześniej dopiero przejście pierwszego dnia zmieniało imiona już pokazanych osób (71–189
  // imienników po starcie). Tylko nowe od przejścia nowej gry (granica licznika / znane DNA) — jak bariera przełomu sezonu.
  try { for (let i = 0; i < 3 && ujednolicOsoby(s).zmienionych; i++) zapewnijDna(s); } catch { /* unikalność nowych osób startu kariery */ }
}

/** Skład Twojego zespołu bez dostępnego bramkarza w kadrze: asystent powołuje zmiennika-bramkarza z innego zespołu klubu
 *  (PZPN IX/140 §4), a gdy go nie ma — bramkarza z akademii (16+). Dopiero gdy nie ma nikogo, zostaje ostrzeżenie. */
function zapewnijBramkarza(s: StanGry) {
  const mk = s.kluby[s.mojKlub]; if (!mk || s.taktyka.sklad.length === 0) return;
  if (s.taktyka.sklad.some((id) => s.zawodnicy[id]?.poz === "BR")) return;
  if (mk.zawodnicy.some((id) => { const z = s.zawodnicy[id]; return z?.poz === "BR" && dostepny(s, z); })) { // bramkarz jest — asystent (tryb auto) układa od nowa; ręczny skład gracza zostaje
    if (s.taktyka.auto) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); s.taktyka.reczneSloty = true; }
    return;
  }
  const wstaw = (id: string) => {
    const sk = s.taktyka.sklad; // ze slotami — pierwszy slot każdej formacji to BR; bez slotów — za najsłabszego
    const i = s.taktyka.reczneSloty ? 0 : sk.reduce((m, x, j) => ((s.zawodnicy[x]?.umiej ?? 0) < (s.zawodnicy[sk[m]]?.umiej ?? 0) ? j : m), 0);
    if (s.taktyka.sklad.length >= 11) s.taktyka.sklad[i] = id; else s.taktyka.sklad.unshift(id);
  };
  const zajeci = new Set(zespolyKlubu(s, s.mojKlub).filter((k) => k.id !== s.mojKlub).flatMap((k) => s.ostatnieSklady?.[k.id] ?? []));
  const br = bramkarzZInnegoZespolu(s, s.mojKlub, zajeci);
  if (br && !powolajZZespolu(s, br)) {
    const z = s.zawodnicy[br]; wstaw(br);
    wiadomosc(s, `🧤 Asystent: w kadrze nie ma dostępnego bramkarza — na mecz powołany ${imieINazwisko(z)} ${zKlubu(s.kluby[z.klubId!]?.nazwa ?? "drugiego zespołu")}.`);
    return;
  }
  const jun = (mk.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "BR" && z.wiek >= 16 && dostepny(s, z)).sort((a, b) => b.umiej - a.umiej)[0];
  if (jun && !promujJuniora(s, jun.id)) { wstaw(jun.id); return; }
  wiadomosc(s, "⚠️ Asystent: nie mamy żadnego dostępnego bramkarza — w bramce stanie zawodnik z pola. Ściągnij bramkarza (transfery, wolni zawodnicy, akademia).");
}

/** Losuje nieobecności amatorów (klasa okręgowa i niżej) przed kolejką i ustawia skład. */
/** Premie kontraktowe za gole i występy (z negocjacji transferowych) — od ostatniego rozliczenia. SIL-034: wołane też
 *  w nowySezon przed wyzerowaniem statystyk, żeby ostatnia kolejka sezonu nie przepadała. */
export function rozliczPremieKontraktowe(s: StanGry, tylkoKlub?: string) { // eksport: tester klauzul (P67)
  // 2.1.19 P76: każdy klub (gracz i AI) płaci premie z umów za gole i występy — z księgi („premie”)
  // punkt 41: `tylkoKlub` — rozliczenie klubu gracza zaraz po jego meczu (premie za ten mecz w raporcie meczu)
  let moja = 0;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z?.bonusy || !z.klubId || (tylkoKlub && z.klubId !== tylkoKlub)) continue; const k = s.kluby[z.klubId]; if (!k) continue;
    const lg = z.bonusLicz ?? { g: z.gole, m: z.mecze };
    const dg = z.gole >= lg.g ? z.gole - lg.g : z.gole, dm = z.mecze >= lg.m ? z.mecze - lg.m : z.mecze;
    const kw = dg * z.bonusy.gol + dm * z.bonusy.mecz;
    z.bonusLicz = { g: z.gole, m: z.mecze };
    if (kw <= 0) continue;
    k.kasa -= kw; ksieguj(s, k.id, -kw, "premie");
    notujPremie(s, k.id, "gol", dg * z.bonusy.gol, z.id, dg); notujPremie(s, k.id, "wystep", dm * z.bonusy.mecz, z.id, dm); // punkt 41
    if (k.id === s.mojKlub) moja += kw;
  }
  if (moja > 0) wiadomosc(s, `💵 Premie kontraktowe za gole i występy: ${zl(moja)}.`);
}
export function przygotujKolejke(s: StanGry) {
  const g = przygotujKolejkeEtapami(s);
  while (!g.next().done) { /* od razu */ }
}
/** To samo w dwóch kawałkach (paczka P17 — start kariery bez długich zadań): wydarzenia tygodnia | skład asystenta. */
function* przygotujKolejkeEtapami(s: StanGry): Generator<void, void, undefined> {
  { const mk = s.kluby[s.mojKlub]; if (mk) uzupelnijNumery(s, mk); }
  // Liczniki do zasad gry w rezerwach (PZPN IX/140 §4): mecze w rezerwach, stan meczów po rundzie jesiennej.
  if (s.kolejka === polowaLigi(s, undefined, ileKolejek(s)) && s.jesienZapisana !== s.sezon) {
    s.jesienZapisana = s.sezon;
    for (const z of Object.values(s.zawodnicy)) z.meczeJesien = z.mecze;
  }
  rozliczPremieKontraktowe(s);
  // Powołani z innych zespołów klubu wracają do swoich drużyn po meczu.
  if (s.powolaniKlubowi?.length) { s.taktyka.sklad = s.taktyka.sklad.filter((id) => !s.powolaniKlubowi!.includes(id)); s.powolaniKlubowi = []; }
  sprawdzPropozycjeTrenera(s);
  if (s.mojKlub && !s.zwolniony) rozliczObietnice(s, (t) => wiadomosc(s, t));
  if (s.mojKlub && !s.zwolniony) { try { tydzienRozmow(s, (t) => wiadomosc(s, t)); } catch (e) { console.warn("Generator rozmów — tydzień", e); } }
  konferencjaPrzedKolejka(s);
  s.niedostepni = {};
  const poziom = s.kluby[s.mojKlub].poziom;
  if (poziom >= 6) { // V liga i niżej (amatorzy/półamatorzy)
    const p = poziom >= 8 ? 0.14 : poziom >= 7 ? 0.09 : 0.07; // poziom 6 = V liga
    for (const id of s.kluby[s.mojKlub].zawodnicy) if (szansa(p)) s.niedostepni[id] = losujPowod(poziom);
  }
  sezonoweNieobecnosci(s, ileKolejek(s)); for (const w of zycieAmatorowKolejki(s, ileKolejek(s), dzienMeczuTygodnia(s))) wiadomosc(s, w); /* życie amatorów: praca za granicą, ślub, dziecko (generatorZywegoSwiata) */ nieobecnosciListy2(s, ileKolejek(s)); for (const w of nieobecnosciListy2o(s, ileKolejek(s))) wiadomosc(s, w); przedKolejkaListy2(s); przedKolejkaListy2b(s); // żniwa, matura, wesela, praca sezonowa
  pzpnPrzedSkladem(s); // Extranet: badania lekarskie, ITC, potwierdzenia — niedostępni
  naKadrzePrzedSkladem(s, dateKolejki(s.sezon, ileKolejek(s), s.kolejka, kalMojejLigi(s))); // Twoi zawodnicy na zgrupowaniu kadry — niedostępni
  wniosekOPrzelozenie(s, dateKolejki(s.sezon, ileKolejek(s), s.kolejka, kalMojejLigi(s))); // I–III liga: wniosek o przełożenie meczu w oknie FIFA (art. 18 regulaminów; generatorSwiataReprezentacji)
  straznikPlanu(s); // poprawkiGracza: odeszli z zapisanego składu → trwałe zastępstwo w planie gracza
  yield;
  const zle = s.taktyka.sklad.filter((id) => !s.kluby[s.mojKlub].zawodnicy.includes(id) || !dostepny(s, s.zawodnicy[id]));
  if (s.taktyka.auto) {
    const przed = [...s.taktyka.sklad];
    const gen = asystentTaktyki(s); // generatorTaktyki: formacja, XI tygodnia, ławka, role, SFG, instrukcje pod rywala (null = stary automat)
    if (!gen) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); s.taktyka.reczneSloty = true; } // asystent ustawia zawodników dokładnie na slotach formacji
    const rap = raportAsystenta(s, przed, s.taktyka.sklad, s.taktyka.formacja);
    if ((rap.length && przed.length === 11) || gen?.length) wiadomosc(s, `🧑‍🏫 Asystent ustalił skład na mecz:\n${[...(przed.length === 11 ? rap : []), ...(gen ?? [])].join("\n")}`);
  } else if (s.taktyka.plan && s.taktyka.plan.sklad.length) {
    // Ręczny skład gracza: wraca co kolejkę dokładnie tak, jak go ustawiłeś; tylko niedostępni są zastępowani na swojej pozycji.
    const { sklad, zmiany } = skladZPlanu(s, s.taktyka.plan);
    s.taktyka.formacja = s.taktyka.plan.formacja; s.taktyka.sklad = sklad; s.taktyka.reczneSloty = !!s.taktyka.plan.reczneSloty && sklad.length === 11;
    if (zmiany.length) wiadomosc(s, `🧑‍🏫 Twój skład na mecz — zastępstwa za niedostępnych (na tych samych pozycjach): ${zmiany.join("; ").replace(/\.$/, "")}. Po meczu wraca Twoja jedenastka.`);
  } else if (s.taktyka.sklad.length !== 11 || zle.length) {
    // zostaw dobrych, dopełnij automatem
    const zostaja = s.taktyka.sklad.filter((id) => !zle.includes(id));
    const auto = autoSklad(s, s.mojKlub, s.taktyka.formacja).filter((id) => !zostaja.includes(id));
    // dokładnie jeden bramkarz: gdy zostaje bramkarz gracza, automat nie dokłada drugiego (i odwrotnie)
    const maBR = zostaja.some((id) => s.zawodnicy[id]?.poz === "BR");
    const dop = auto.filter((id) => (s.zawodnicy[id]?.poz === "BR") !== maBR || s.zawodnicy[id]?.poz !== "BR");
    const brAuto = auto.find((id) => s.zawodnicy[id]?.poz === "BR");
    s.taktyka.sklad = [...zostaja, ...(maBR ? dop.filter((id) => s.zawodnicy[id]?.poz !== "BR") : [...(brAuto ? [brAuto] : []), ...dop.filter((id) => id !== brAuto && s.zawodnicy[id]?.poz !== "BR")])].slice(0, 11);
    s.taktyka.reczneSloty = false;
  }
  if (s.taktyka.auto) for (const w of przedKolejkaSzatni(s)) wiadomosc(s, `🧑‍🏫 ${w}`); // 2.0.1: ustalenia z rozmów (SFG, obiecane minuty) — trener AI / asystent dotrzymuje słowa
  // B2: dopełnienie do 11 dopiero przy ostatniej kontroli w dniu meczu (pzpnCykl.pzpnPrzedKolejka) — chwilowy brak ludzi w tygodniu nie zmienia kadry
  zapewnijBramkarza(s); // nigdy zawodnik z pola w bramce, gdy klub ma kogo powołać
  pilnujBramkarza(s); // poprawkiGracza: bramkarz w bramce, zawodnik z pola w bramce tylko świadomie, jeden bramkarz w XI
  // Przepis PZPN o młodzieżowcu: gdy po zmianach w składzie brakuje wymaganych U-21, asystent wstawia dostępnego młodzieżowca
  // w miejsce najsłabszego zawodnika z pola (bez tego mecz zostałby zweryfikowany jako walkower 0:3).
  { const wym = wymogMlodziezowca(poziom, s.sciezka, s.ligi[poziom - 1]?.nazwa); const mlodzi = () => s.taktyka.sklad.filter((id) => liczySieJakoMlodziezowiec(s.zawodnicy[id], poziom, s.sciezka)).length;
    let zmiana = 0;
    while (mlodzi() < wym) {
      const kandydat = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && liczySieJakoMlodziezowiec(z, poziom, s.sciezka) && z.poz !== "BR" && !s.taktyka.sklad.includes(z.id) && dostepny(s, z)).sort((a, b) => b.umiej - a.umiej)[0];
      const slaby = s.taktyka.sklad.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR" && !liczySieJakoMlodziezowiec(z, poziom, s.sciezka)).sort((a, b) => a.umiej - b.umiej)[0];
      if (!slaby) break;
      if (!kandydat) {
        // brak młodzieżowca w kadrze — asystent powołuje najlepszego uprawnionego juniora z akademii (zgłoszonego do rozgrywek seniorów)
        const mk = s.kluby[s.mojKlub];
        const jun = (mk.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR" && liczySieJakoMlodziezowiec(z, poziom, s.sciezka) && dostepny(s, z)).sort((a, b) => b.umiej - a.umiej)[0];
        if (!jun || blokadaZgloszenia(s, mk.id, jun)) {
          wiadomosc(s, `⚠️ Brakuje uprawnionego młodzieżowca (wymóg: ${wym}) — grozi walkower 0:3! Ściągnij młodzieżowca (transfery/akademia) albo zwolnij miejsce w kadrze dla juniora.`);
          break;
        }
        if (promujJuniora(s, jun.id)) break; // umowa wg szczebla, numer, wpis do historii transferów
        s.taktyka.sklad = s.taktyka.sklad.map((id) => (id === slaby.id ? jun.id : id)); zmiana++;
        wiadomosc(s, `🎓 Asystent: brak młodzieżowca w kadrze — z akademii do pierwszego zespołu dołącza ${imieINazwisko(jun)} (${jun.wiek} l.) i zagra zamiast ${imieINazwisko(slaby)}.`);
        continue;
      }
      s.taktyka.sklad = s.taktyka.sklad.map((id) => (id === slaby.id ? kandydat.id : id)); zmiana++;
      wiadomosc(s, `🧑‍🏫 Asystent: w składzie zabrakło młodzieżowca (przepis PZPN) — ${imieINazwisko(kandydat)} zagra zamiast ${imieINazwisko(slaby)}.`);
    }
    if (zmiana) s.taktyka.reczneSloty = false;
  }
  // Zaległe mecze: odrabianie przełożonego spotkania w środku tygodnia zostawia kadrę zmęczoną na najbliższą kolejkę.
  if ((s.zaleglosc ?? 0) > 0) {
    for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(30, z.kondycja - 6); }
    s.zaleglosc = (s.zaleglosc ?? 0) - 1;
    wiadomosc(s, "🗓️ Zaległy mecz rozegrany w środku tygodnia — drużyna przystępuje do kolejki zmęczona (niższa kondycja).");
  }
}

function nastawienieAI(s: StanGry, klubId: string, rywalId: string): Nastawienie {
  return nastawienieKlubuAI(s, klubId, rywalId); // punkt 43: charakter trenera (hazardzista atakuje, asekurant się cofa, kryzys)
}

export function formacjaAI(klubId: string, s?: StanGry, rywalId?: string) {
  // N33 (łatka 1.6): z rywalem — trener AI dobiera ustawienie pod przeciwnika jak asystent AUTO gracza (rownowaga/formacjaAI,
  // liczone raz na kolejkę); bez rywala — ulubiona formacja trenera (dawna stała reguła).
  // Punkt 43 (ocalone): ulubione ustawienie = tożsamość taktyczna trenera (DNA osoby; kryzys, plan na faworyta) — przechodzi
  // z trenerem do nowego klubu. Na rywala gracza trener dobiera ustawienie ze swojego repertuaru wg poziomu trudności.
  return formacjaKlubuAI(s, klubId, rywalId);
}

/** Opis stylu gry rywala (do podglądu meczu): nastawienie wg formacji + mocna/słaba strona składu. */
export function stylRywala(s: StanGry, klubId: string): string {
  const f = formacjaAI(klubId, s);
  const czesci = f.split("-").map(Number);
  const obr = czesci[0] ?? 4;
  const nap = czesci[czesci.length - 1] ?? 2;
  const nast = nap >= 3 || obr <= 3 ? "ofensywny" : obr >= 5 || nap <= 1 ? "defensywny" : "zrównoważony";
  const zaw = s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const sr = (poz: string) => { const g = zaw.filter((z) => z.poz === poz); return g.length ? g.reduce((a, z) => a + z.umiej, 0) / g.length : 0; };
  const atak = sr("NAP"), obrona = sr("OBR"), pom = sr("POM");
  const linie: [string, number][] = [["groźny atak", atak], ["mocna obrona", obrona], ["silny środek pola", pom]];
  const mocna = linie.sort((a, b) => b[1] - a[1])[0][0];
  let dop = ""; try { dop = ` · ${dopisekStylu(s, klubId)}`; } catch { /* tożsamość trenera */ }
  return `${nast}, ${f} · ${mocna}${dop}`;
}

/** P33: plan trenera rywala na mecz z nami (raport skauta) — to samo nastawienie, którym zagra w każdym trybie. */
function planNaNas(s: StanGry, rywalId: string): { etyk: string; wart: string; alarm?: boolean } {
  const n = nastawienieKlubuAI(s, rywalId, s.mojKlub), p = planPodRywala(s, rywalId, s.mojKlub);
  const nz: Record<string, string> = { autobus: "autobus", obronne: "defensywnie", zrownowazone: "zrównoważenie", ofensywne: "ofensywnie" };
  return { etyk: "Plan na nas", wart: `${nz[n] ?? n}${n === p.nastawienie ? ` — ${p.powod}` : ""}`, alarm: n === "ofensywne" };
}

/** Scouting rywala: miejsce, forma, siła względem Twojej, gwiazda, najlepszy strzelec, formacja. */
export function scoutRywala(s: StanGry, rywalId: string) {
  const k = s.kluby[rywalId];
  const liga = s.ligi[k.poziom - 1];
  const tab = tabelaLigi(s, liga);
  const idx = tab.findIndex((w) => w.klubId === rywalId);
  const row = idx >= 0 ? tab[idx] : undefined;
  const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const gwiazda = [...zaw].sort((a, b) => b.umiej - a.umiej)[0];
  const strzelec = [...zaw].filter((z) => z.gole > 0).sort((a, b) => b.gole - a.gole)[0];
  const sila = silaKlubu(s, rywalId);
  const mojaSila = silaKlubu(s, s.mojKlub);
  const roznica = sila - mojaSila;
  const ocena = roznica > 4 ? "wyraźnie silniejszy" : roznica > 1.5 ? "silniejszy" : roznica < -4 ? "wyraźnie słabszy" : roznica < -1.5 ? "słabszy" : "wyrównany";
  return {
    nazwa: k.nazwa, pozycja: idx + 1, liczba: tab.length, pkt: row?.pkt ?? 0, m: row?.m ?? 0, bz: row?.bz ?? 0, bs: row?.bs ?? 0,
    forma: (row?.forma ?? []).slice(-5), gwiazda, strzelec, sila, mojaSila, ocena, formacja: formacjaAI(rywalId, s), styl: stylRywala(s, rywalId), renoma: k.renoma, poziom: k.poziom,
    trener: (() => { try { return [...raportSkautaTrenera(s, rywalId), planNaNas(s, rywalId)]; } catch { return []; } })(), // punkt 43: trener rywala (tożsamość, tymczasowy, zmiana na ławce)
  };
}

// ——— Obozy piłkarskie (zgrupowania w przerwie zimowej) ———
export const OBOZY = [
  { id: "wlasne", nazwa: "Zgrupowanie na własnych obiektach", kosztF: 0, rozwoj: 0.3, morale: 1, opis: "Tanio, na miejscu — niewielki, ale darmowy progres." },
  { id: "krajowy", nazwa: "Obóz krajowy", kosztF: 0.12, rozwoj: 0.7, morale: 3, opis: "Dobry balans kosztu i rozwoju, świeższa kadra." },
  { id: "zagraniczny", nazwa: "Obóz zagraniczny", kosztF: 0.3, rozwoj: 1.2, morale: 5, opis: "Najdroższy, największy skok formy i rozwoju, zgranie zespołu." },
] as const;

/** Koszt danego obozu wg poziomu klubu. */
export function kosztObozu(s: StanGry, idx: number): number {
  const poziom = s.kluby[s.mojKlub].poziom;
  return Math.round((OBOZY[idx].kosztF * NAGRODA_LIGA[poziom - 1]) / 100) * 100;
}
/** Czy obóz jest dostępny — w przerwie (od połowy sezonu), raz na sezon. */
export function obozDostepny(s: StanGry): boolean {
  return false; // obozy tylko w okresach przygotowawczych (lato/zima) — patrz okres.ts
  if (s.koniecSezonu || s.zwolniony) return false;
  if (s.obozSezon === s.sezon) return false;
  return s.kolejka >= Math.floor(ileKolejek(s) / 2);
}
/** Wysyła kadrę na obóz: rozwój (młodzi mocniej), pełna kondycja, morale. Raz na sezon. */
export function wyslijNaOboz(s: StanGry, idx: number): string | null {
  if (!obozDostepny(s)) return "Obóz niedostępny (dopiero w przerwie, raz na sezon).";
  const o = OBOZY[idx];
  const koszt = kosztObozu(s, idx);
  const moj = s.kluby[s.mojKlub];
  if (moj.kasa < koszt) return `Brakuje ${zl(koszt - moj.kasa)} na ten obóz.`;
  moj.kasa -= koszt;
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id];
    if (z.umiej < z.potencjal) {
      const wiekMn = z.wiek <= 21 ? 1.7 : z.wiek <= 25 ? 1 : 0.6; // młodzi korzystają najwięcej
      const talent = z.cechy?.includes("talent") ? 1.35 : 1; // młody talent rozwija się szybciej
      rozwinAtrybuty(z, o.rozwoj * wiekMn * talent * modRozwoj(s) * los(0.6, 1.3));
    }
    z.kondycja = 100;
    z.morale = Math.min(100, z.morale + o.morale);
  }
  s.obozSezon = s.sezon;
  // Zimowe zgrupowanie a pogoda: obóz zagraniczny (ciepłe kraje) daje lepsze wejście w rundę wiosenną — bezcenne,
  // gdy w kraju trzyma mróz/śnieg (Kujawsko-Pomorskie, Zachodniopomorskie, Warmia i Mazury, Podlasie, górska Małopolska). Boost formy na start.
  if (o.id === "zagraniczny") {
    const sc = (s.sciezka || "").toLowerCase();
    const zimnoRegion = /kujawsko|zachodniopomor|warmi[ńn]sko|podlask/.test(sc) || gorskie(moj.miasto) || mrozne(moj.miasto);
    const boost = zimnoRegion ? 2 : 1;
    for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.forma = Math.min(5, z.forma + boost); }
    wiadomosc(s, zimnoRegion
      ? `☀️ Obóz w cieple zaprocentował — gdy w regionie zima, wracacie w świetnej formie na rundę wiosenną (forma +${boost}).`
      : `☀️ Ciepły obóz zagraniczny dał drużynie świeżość na rundę wiosenną (forma +${boost}).`);
  }
  wiadomosc(s, `🏕 ${o.nazwa} za ${zl(koszt)} — kadra wróciła wzmocniona (rozwój, pełna forma, lepsze morale).`);
  return null;
}

// ——— Konferencje prasowe (rozbudowane, kontekstowe) ———
type KonfSzablon = { kontekst: string; pytanie: string; opcje: { tekst: string; morale: number; zarzad: number; kibice?: number; odzew: string }[] };
const KONF_WYSOKA: KonfSzablon[] = [
  { kontekst: "Po wysokiej wygranej", pytanie: "Rozbiliście rywala. To już kandydat do awansu?", opcje: [
    { tekst: "Idziemy po awans — nikt nas nie zatrzyma!", morale: 4, zarzad: 3, odzew: "Buta zmotywowała szatnię, ale zarząd zapamiętał tę deklarację." },
    { tekst: "Jeden mecz niczego nie przesądza.", morale: 1, zarzad: 3, odzew: "Profesjonalna powściągliwość — zarząd docenił." },
    { tekst: "Cały zespół zagrał koncertowo.", morale: 4, zarzad: 1, odzew: "Zawodnicy poczuli się docenieni." } ] },
  { kontekst: "Po wysokiej wygranej", pytanie: "Napastnik strzelił hat-tricka. Gwiazda zespołu?", opcje: [
    { tekst: "Zasłużył — ciężko pracuje.", morale: 3, zarzad: 1, odzew: "Pochwała ucieszyła drużynę." },
    { tekst: "Gramy zespołowo, nie wyróżniam nikogo.", morale: 2, zarzad: 2, odzew: "Jedność drużyny doceniona." } ] },
];
const KONF_WYGRANA: KonfSzablon[] = [
  { kontekst: "Po wygranej", pytanie: "Ciasne, ale cenne zwycięstwo. Zadowolony z gry?", opcje: [
    { tekst: "Liczą się trzy punkty, gra przyjdzie.", morale: 2, zarzad: 2, odzew: "Pragmatyzm doceniony." },
    { tekst: "Musimy grać ładniej i pewniej.", morale: -1, zarzad: 1, odzew: "Wymagający ton — zawodnicy pod presją." },
    { tekst: "Charakter zespołu robi różnicę.", morale: 3, zarzad: 1, odzew: "Pochwała charakteru zmotywowała szatnię." } ] },
  { kontekst: "Po wygranej", pytanie: "Kolejne zwycięstwo z rzędu. Wasza forma zachwyca.", opcje: [
    { tekst: "Jedziemy po serię i awans.", morale: 3, zarzad: 2, odzew: "Ambitnie — oczekiwania rosną." },
    { tekst: "Nie czarujmy się, sezon długi.", morale: 1, zarzad: 2, odzew: "Chłodna głowa doceniona." } ] },
  { kontekst: "Po wygranej", pytanie: "Młodzieżowiec znów błysnął. Przyszłość klubu?", opcje: [
    { tekst: "To talent, dajemy mu grać.", morale: 3, zarzad: 2, odzew: "Stawianie na młodych spodobało się zarządowi." },
    { tekst: "Spokojnie, nie nakładajmy presji.", morale: 2, zarzad: 1, odzew: "Ochrona młodego zawodnika doceniona." } ] },
  { kontekst: "Po wygranej", pytanie: "Kibice dopisali i nieśli zespół. Słowo do trybun?", opcje: [
    { tekst: "To zwycięstwo jest dla nich — dziękujemy!", morale: 2, zarzad: 1, kibice: 4, odzew: "Ukłon w stronę trybun — kibice poczuli się docenieni." },
    { tekst: "Skupiamy się na boisku, nie na otoczce.", morale: 1, zarzad: 1, kibice: -2, odzew: "Chłodny ton — część kibiców poczuła się zbyta." } ] },
  { kontekst: "Po wygranej", pytanie: "Gwiazda zespołu znów decydowała. Nie boisz się ofert za nią?", opcje: [
    { tekst: "To nasz lider, nie jest na sprzedaż.", morale: 3, zarzad: -1, kibice: 3, odzew: "Kibice i szatnia usłyszeli deklarację wierności." },
    { tekst: "Każdy ma swoją cenę — futbol to biznes.", morale: -2, zarzad: 2, kibice: -2, odzew: "Pragmatyzm zarządu, ale niepokój na trybunach." } ] },
];
const KONF_DERBY_W: KonfSzablon[] = [
  { kontekst: "Po wygranych derbach", pytanie: "Wygrane derby! Co czują kibice?", opcje: [
    { tekst: "To mecz dla kibiców — ich duma!", morale: 4, zarzad: 2, kibice: 6, odzew: "Trybuny oszalały, szatnia w euforii." },
    { tekst: "Szacunek dla rywala, ale cieszymy się.", morale: 3, zarzad: 2, kibice: 3, odzew: "Klasa doceniona po obu stronach." } ] },
  { kontekst: "Po wygranych derbach", pytanie: "Rywal twierdzi, że był lepszy. Odpowiesz?", opcje: [
    { tekst: "Tabela i wynik mówią same za siebie.", morale: 3, zarzad: 1, kibice: 4, odzew: "Pewna siebie riposta rozgrzała kibiców." },
    { tekst: "Nie wchodzę w przepychanki słowne.", morale: 1, zarzad: 2, kibice: 0, odzew: "Spokój doceniony przez zarząd." } ] },
];
const KONF_REMIS: KonfSzablon[] = [
  { kontekst: "Po remisie", pytanie: "Remis — niedosyt czy punkt zgodnie z planem?", opcje: [
    { tekst: "Straciliśmy dwa punkty, stać nas na więcej.", morale: 0, zarzad: 2, odzew: "Ambitny ton — zarząd zadowolony, zawodnicy pod presją." },
    { tekst: "Cenny punkt, budujemy formę.", morale: 2, zarzad: 1, odzew: "Spokój udzielił się szatni." } ] },
  { kontekst: "Po remisie", pytanie: "Prowadziliście, ale rywal wyrównał. Zabrakło koncentracji?", opcje: [
    { tekst: "Musimy dowozić wyniki do końca.", morale: -1, zarzad: 1, odzew: "Słuszna uwaga — zespół wziął to do siebie." },
    { tekst: "Doceniam walkę do ostatniej minuty.", morale: 2, zarzad: 0, odzew: "Wsparcie podniosło morale." } ] },
];
const KONF_PORAZKA: KonfSzablon[] = [
  { kontekst: "Po porażce", pytanie: "Słaby mecz. Kto zawinił?", opcje: [
    { tekst: "Biorę winę na siebie.", morale: 4, zarzad: -2, odzew: "Ochroniłeś zespół — zawodnicy docenili, zarząd mniej." },
    { tekst: "Zawodnicy muszą dać więcej.", morale: -3, zarzad: 2, odzew: "Ostre słowa — zarząd przytaknął, szatnia spięta." },
    { tekst: "Spokojnie, wrócimy silniejsi.", morale: 1, zarzad: 0, odzew: "Wyważony przekaz." } ] },
  { kontekst: "Po porażce", pytanie: "Kibice są rozczarowani. Co im powiesz?", opcje: [
    { tekst: "Przepraszamy, odrobimy to.", morale: 2, zarzad: 1, kibice: 2, odzew: "Pokorny ton uspokoił atmosferę." },
    { tekst: "Potrzebujemy ich wsparcia, nie krytyki.", morale: 1, zarzad: -1, kibice: -2, odzew: "Apel o jedność, choć część kibiców poczuła się pouczana." } ] },
  { kontekst: "Po porażce", pytanie: "Czy to jeszcze Twój zespół? Krążą plotki o zwolnieniu.", opcje: [
    { tekst: "Ufam tej drużynie i planowi.", morale: 3, zarzad: 1, odzew: "Pewność siebie uspokoiła szatnię." },
    { tekst: "Wyniki muszą się poprawić, wiem o tym.", morale: 0, zarzad: 2, odzew: "Szczerość doceniona przez zarząd." },
    { tekst: "Nie komentuję plotek.", morale: 0, zarzad: -1, odzew: "Unik nie spodobał się dziennikarzom." } ] },
];
const KONF_WYSOKA_PORAZKA: KonfSzablon[] = [
  { kontekst: "Po wysokiej porażce", pytanie: "Dostaliście lanie. Co poszło nie tak?", opcje: [
    { tekst: "Pełna odpowiedzialność jest po mojej stronie.", morale: 4, zarzad: -3, odzew: "Zasłoniłeś zespół własną piersią." },
    { tekst: "To był czarny dzień, wyciągniemy wnioski.", morale: 1, zarzad: 0, odzew: "Spokój mimo klęski." },
    { tekst: "Tak grać nie wolno — będą konsekwencje.", morale: -4, zarzad: 2, odzew: "Twarde słowa zmroziły szatnię, zarząd przytaknął." } ] },
];
const KONF_DERBY_P: KonfSzablon[] = [
  { kontekst: "Po przegranych derbach", pytanie: "Porażka w derbach boli kibiców podwójnie. Przeprosisz?", opcje: [
    { tekst: "Przepraszam kibiców, zawiedliśmy ich.", morale: 1, zarzad: 1, kibice: 2, odzew: "Pokora po gorzkiej porażce — kibice to usłyszeli." },
    { tekst: "Wrócimy po rewanż — obiecuję.", morale: 3, zarzad: 0, kibice: 1, odzew: "Zapowiedź rewanżu podniosła morale." },
    { tekst: "Bez dramatów, to tylko trzy punkty.", morale: 0, zarzad: 0, kibice: -4, odzew: "Bagatelizowanie derbów rozwścieczyło trybuny." } ] },
];

/** Audyt r8: pytanie szablonu musi pasować do meczu i ligi — „hat-trick” tylko po hat-tricku, „prowadziliście” tylko po
 *  prowadzeniu, „kolejne zwycięstwo z rzędu” tylko w serii, „plotki o zwolnieniu” tylko przy niskim zaufaniu zarządu,
 *  a w Ekstraklasie zamiast „awansu” — mistrzostwo / puchary. */
function szablonKonf(s: StanGry, pula: KonfSzablon[], moje: number, ich: number, w?: Wynik): KonfSzablon {
  const moj = s.kluby[s.mojKlub];
  const zd = w?.zdarzenia ?? [];
  const pasuje = (k: KonfSzablon): boolean => {
    if (/hat-trick/.test(k.pytanie)) { const ile: Record<string, number> = {}; for (const e of zd) if ((e.typ === "gol" || e.typ === "karny") && e.klubId === s.mojKlub) ile[e.zawodnikId] = (ile[e.zawodnikId] ?? 0) + 1; return Object.values(ile).some((n) => n >= 3); }
    if (/Prowadziliście/.test(k.pytanie)) { const g = zd.filter((e) => e.typ === "gol" || e.typ === "karny" || e.typ === "samoboj").sort((a, b) => a.min - b.min)[0]; return !!w && moje > 0 && moje === ich && !!g && g.klubId === s.mojKlub; }
    if (/z rzędu/.test(k.pytanie)) return (moj?.seria ?? 0) >= 2;
    if (/plotki o zwolnieniu/.test(k.pytanie)) return s.zarzad < 45;
    return true;
  };
  const ok = pula.filter(pasuje);
  const k = wybierz(ok.length ? ok : KONF_WYGRANA.concat(KONF_REMIS, KONF_PORAZKA).filter((x) => pasuje(x) && (moje > ich ? x.kontekst === "Po wygranej" : moje < ich ? x.kontekst === "Po porażce" : x.kontekst === "Po remisie")));
  if ((moj?.poziom ?? 2) > 1) return k;
  const e = (t: string) => t.replace("kandydat do awansu", "kandydat do mistrzostwa").replace("Idziemy po awans", "Idziemy po mistrzostwo").replace("serię i awans", "serię i europejskie puchary");
  return { ...k, pytanie: e(k.pytanie), opcje: k.opcje.map((o) => ({ ...o, tekst: e(o.tekst) })) };
}

/** Po meczu gracza czasem pojawia się konferencja prasowa — 3–4 pytania: wynik, sędzia, zawodnik meczu, kibice. */
export function generujKonferencje(s: StanGry, moje: number, ich: number, derby: boolean, w?: Wynik) {
  s.motywacjaMeczu = 0; // efekt konferencji przedmeczowej wykorzystany
  if (s.konferencja) return;
  const roznica = moje - ich;
  const pewna = derby || Math.abs(roznica) >= 3; // po derbach i wysokich wynikach prawie zawsze
  if (!pewna && !szansa(0.55)) return;
  let pula: KonfSzablon[];
  if (roznica > 0) pula = derby ? KONF_DERBY_W : roznica >= 3 ? KONF_WYSOKA : KONF_WYGRANA;
  else if (roznica < 0) pula = derby ? KONF_DERBY_P : roznica <= -3 ? KONF_WYSOKA_PORAZKA : KONF_PORAZKA;
  else pula = KONF_REMIS;
  const k = szablonKonf(s, pula, moje, ich, w);
  const pakiet = w ? konferencjaPo(s, w, moje, ich, k) : { media: "prasa", pytania: [k] };
  ustawKonferencje(s, "po", pakiet.media, pakiet.pytania);
}
function ustawKonferencje(s: StanGry, typ: "przed" | "po", media: string, pytania: { kontekst: string; pytanie: string; opcje: Konferencja["opcje"] }[]) {
  if (!pytania.length) return;
  const [p0, ...reszta] = pytania;
  s.konferencja = { ...p0, typ, media, kolejne: reszta, nr: 1, ile: pytania.length };
}
/** Konferencja przed meczem (wywoływana przy przygotowaniu kolejki). */
function konferencjaPrzedKolejka(s: StanGry) {
  if (s.konferencja || s.zwolniony || !s.mojKlub) return;
  const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return;
  const rywal = para[0] === s.mojKlub ? para[1] : para[0];
  if (!s.kluby[rywal]) return;
  const k = konferencjaPrzed(s, rywal, moznaPuchar(s));
  if (k) ustawKonferencje(s, "przed", k.media, k.pytania);
}

/** Audyt r7: odzew zaczyna się od nazwiska/nazwy („Gorzędowski uskrzydlony”, „Legia…”) — po myślniku zostaje wielka litera. */
function odzewOdNazwy(s: StanGry, odzew: string, zawId?: string): boolean {
  const w = odzew.split(/[\s,.:;!?—–-]/)[0] ?? "";
  if (!w || w.length < 2 || w.slice(1) === w.slice(1).toUpperCase()) return true; // skrót (PZPN, VAR) — bez zmian
  const z = zawId ? s.zawodnicy[zawId] : undefined;
  if (z && (w === z.nazwisko || w === z.imie)) return true;
  const mk = s.kluby[s.mojKlub];
  return !!mk && mk.nazwa.split(" ").includes(w);
}
/** Odpowiedź na pytanie konferencji: morale (drużyna i zawodnik), zarząd, kibice, motywacja; potem kolejne pytanie. */
export function odpowiedzKonferencja(s: StanGry, idx: number) {
  const k = s.konferencja;
  if (!k) return;
  const o = k.opcje[idx];
  if (o) {
    for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; z.morale = Math.max(0, Math.min(100, z.morale + o.morale)); }
    s.zarzad = Math.max(0, Math.min(100, s.zarzad + o.zarzad));
    if (o.kibice) s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + o.kibice));
    if (o.motywacja) s.motywacjaMeczu = Math.max(-0.05, Math.min(0.05, (s.motywacjaMeczu ?? 0) + o.motywacja));
    if (o.zawodnik && s.zawodnicy[o.zawodnik.id]) { const z = s.zawodnicy[o.zawodnik.id]; z.morale = Math.max(0, Math.min(100, z.morale + o.zawodnik.morale)); }
    const red = k.dziennikarz?.redakcja ?? k.media;
    // r6: po myślniku małą literą; r8: nagłówek z własnym myślnikiem („„…” — wielkie słowa o X”) → odzew po kropce, bez łańcucha „ — … — ”;
    // redakcja na początku wiadomości wielką literą („Radio studenckie Akademik FM:”)
    const redW = red ? red.charAt(0).toUpperCase() + red.slice(1) : "";
    const kropka = !!o.naglowek && (/ — /.test(o.naglowek.replace(/„[^”]*”/g, "")) || / — /.test(o.odzew ?? ""));
    const nagl = o.naglowek ? (/[„"]/.test(o.naglowek) ? o.naglowek : `„${o.naglowek}”`) + (kropka ? (/[.!?…]$/.test(o.naglowek) ? " " : ". ") : " — ") : "";
    wiadomosc(s, `🎙 ${redW ? redW + ": " : ""}${nagl}${o.naglowek && o.odzew && !kropka && !odzewOdNazwy(s, o.odzew, o.zawodnik?.id) ? o.odzew.charAt(0).toLowerCase() + o.odzew.slice(1) : o.odzew}`);
    // studio sędziów: publiczna krytyka sędziego → organ dyscyplinarny (upomnienie / nagana / kara pieniężna — generatorSedziow/kary.ts)
    { const ost = ostroscKrytyki(k.kontekst, o.tekst); if (ost) karaZaKrytyke(s, { kto: `trener ${dopKlubu(s.kluby[s.mojKlub]?.nazwa ?? "")}`.trim(), klubId: s.mojKlub, ostrosc: ost, klucz: `${s.sezon}:${s.kolejka}:${k.typ ?? "konf"}` }); }
  } else if (idx < 0 && k.typ) {
    s.zarzad = Math.max(0, s.zarzad - 1);
    wiadomosc(s, "🎙 Odmówiłeś odpowiedzi na pytania dziennikarzy — media niezadowolone, zarząd też (−1).");
    s.konferencja = undefined;
    return;
  }
  const naglowki = [...(k.naglowki ?? []), ...(o?.naglowek ? [o.naglowek] : [])];
  // wymijająca odpowiedź → dziennikarz dopytuje (generator rozmów); dopytanie nie wydłuża licznika pytań
  const nast = o?.dopytanie ?? k.kolejne?.[0];
  const reszta = o?.dopytanie ? (k.kolejne ?? []) : (k.kolejne ?? []).slice(1);
  if (nast && idx >= 0) s.konferencja = { ...nast, typ: k.typ, media: k.media, kolejne: reszta, nr: o?.dopytanie ? (k.nr ?? 1) : (k.nr ?? 1) + 1, ile: k.ile, naglowki };
  else {
    s.konferencja = undefined;
    // najmocniejszy nagłówek trafia do prasy
    if (naglowki.length) s.prasa = [{ sezon: s.sezon, kolejka: s.kolejka, gazeta: k.dziennikarz?.redakcja ?? k.media ?? "prasa", tytul: naglowki[naglowki.length - 1], lead: `Konferencja ${k.typ === "przed" ? "przedmeczowa" : "pomeczowa"}: ${leadKonferencji(naglowki.slice(0, -1)) || "trener odpowiadał na pytania dziennikarzy."}`, ocena: 0 }, ...(s.prasa ?? [])].slice(0, 40);
  }
}

// ——— Bankructwa / wycofania klubów (V liga → B klasa) ———
const RDZEN_AMATOR = ["LKS", "GKS", "Orzeł", "Sokół", "Victoria", "Naprzód", "Zryw", "Iskra", "Płomień", "Grom", "Czarni", "Zieloni", "Huragan", "Start"];
/** Co sezon część amatorskich klubów (poziom 6+) może wycofać się z powodów finansowych; zastępuje je nowy klub z tej samej miejscowości. */
function wycofanieKlubow(s: StanGry) {
  let wycofanych = 0;
  for (const liga of s.ligi) {
    if (liga.poziom < 6 || wycofanych >= 2) continue;
    for (const id of liga.kluby) {
      if (wycofanych >= 2) break;
      const k = s.kluby[id];
      if (!k || id === s.mojKlub || k.rezerwaDla) continue; // nie Twój i nie zespół rezerw
      if (!szansa(0.012 + (1 - k.renoma) * 0.02)) continue; // biedniejsze/mniejsze częściej
      const staraNazwa = k.nazwa;
      for (const zid of k.zawodnicy) delete s.zawodnicy[zid];
      k.zawodnicy = [];
      k.nazwa = `${wybierz(RDZEN_AMATOR)} ${k.miasto}`;
      k.skrot = k.nazwa.split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
      k.renoma = Math.max(0.1, k.renoma * 0.55);
      k.kasa = Math.max(0, Math.round(k.kasa * 0.3));
      k.herb = undefined; k.prawdziwy = false; k.rezerwaId = undefined;
      const minPoz: Record<string, number> = { BR: 2, OBR: 5, POM: 5, NAP: 3 };
      for (const [poz, ile] of Object.entries(minPoz)) for (let i = 0; i < ile; i++) { const z = nowyZawodnik(s, k.poziom, poz as never); z.klubId = k.id; k.zawodnicy.push(z.id); }
      while (k.zawodnicy.length < 18) { const z = nowyZawodnik(s, k.poziom, wybierz(KADRA)); z.klubId = k.id; k.zawodnicy.push(z.id); }
      nadajNumery(s, k);
      wycofanych++;
      wiadomosc(s, `${staraNazwa} ${czKlubu(staraNazwa, "wycofał", "wycofali")} się z rozgrywek z powodów finansowych. W ${rodzajNazwyKlubu(staraNazwa) === "mn" ? "ich" : rodzajNazwyKlubu(staraNazwa) === "z" ? "jej" : "jego"} miejsce zgłoszono nowy klub: ${k.nazwa} (${liga.nazwa}).`);
    }
  }
}


/** Ekwiwalent za wyszkolenie (uchwała PZPN V/88): E = L × W × M — suma stawek za lata szkolenia od 12. r.ż.
 *  (12–14 l.: 500 zł/rok, 15–18: 2 000 zł/rok, 19–21: 3 000 zł/rok) × mnożnik szczebla klubu pozyskującego
 *  (Ekstraklasa ×6, 1. i 2. Liga ×3, 3. Liga ×1, IV liga i okręgowa ×0,5, klasy A–C — 0). Od 22 lat 75%, od 23 — 50%, od 24 — 0. */
/** R006: JEDEN wzór ekwiwalentu za wyszkolenie dla wszystkich ścieżek (zakup amatora, oferty za amatorów, podkupienie
 *  z akademii) — uchwała Zarządu PZPN nr V/88 z 23.05.2018 (tekst jednolity): E = L × W × M, W = 500 zł (12–14 lat),
 *  2000 zł (15–18), 3000 zł (19–21); M wg kategorii klubu POZYSKUJĄCEGO: Ekstraklasa 6, I i II liga 3, III liga 1,
 *  IV liga / V liga / klasa okręgowa 0,5, klasy A–C 0 (kwoty roczne z tabeli ZPN: 18 000 / 9 000 / 3 000 / 1 500 / 0 zł
 *  dla 19–21 lat). Gra przyjmuje, że całe szkolenie od 12. roku życia odbyło się w klubie odstępującym. */
/** `wiekOd` (V/88 art. 1–2: L liczone „od dnia rozpoczęcia do dnia zakończenia szkolenia w klubie odstępującym”, a
 *  ekwiwalent należy się tylko OSTATNIEMU klubowi — art. 2 ust. 3): wiek, w którym zawodnik zaczął szkolenie w klubie
 *  odstępującym; domyślnie 12 (gra nie prowadzi rejestru przynależności juniorów sprzed akademii — MODEL). Ułamek = niepełny rok.
 *  Porównanie z przepisem: src/engine/ekwiwalentSms.README.md, tester scripts/audyt-szkolenia/ekwiwalentSms.ts. */
export function ekwiwalentPZPN(wiek: number, poziomNabywcy: number, nazwaLigiNabywcy = "", nazwaLigiOdstepujacego?: string, wiekOd = 12): number {
  let suma = 0;
  for (let w = 12; w <= Math.min(21, wiek); w++) suma += (w <= 14 ? 500 : w <= 18 ? 2000 : 3000) * Math.max(0, Math.min(1, w + 1 - Math.max(12, wiekOd)));
  const typ = typLigi(nazwaLigiNabywcy);
  // łatka 1.17 (V/88 art. 1): M = 0 tylko przy przejściu klub V kat. → klub V kat.; klub z klas A–C pozyskujący z klubu
  // IV kategorii lub wyższej (IV liga, V liga, okręgówka i wyżej) — M = 0,5
  const odst = nazwaLigiOdstepujacego == null ? null : typLigi(nazwaLigiOdstepujacego);
  const odstVkat = odst === "A" || odst === "B" || odst === "C";
  const M = typ === "A" || typ === "B" || typ === "C" ? (nazwaLigiOdstepujacego != null && !odstVkat ? 0.5 : 0) : poziomNabywcy <= 1 ? 6 : poziomNabywcy <= 3 ? 3 : poziomNabywcy === 4 ? 1 : poziomNabywcy <= 6 || typ ? 0.5 : 0;
  const red = wiek >= 24 ? 0 : wiek >= 23 ? 0.5 : wiek >= 22 ? 0.75 : 1;
  return Math.round((suma * M * red) / 100) * 100;
}

/** Ekwiwalent za zawodnika `z` dla klubu pozyskującego `nabywca` — JEDNA ścieżka dla gracza i klubów AI.
 *  V/88 art. 2 ust. 4: klub pozostający w związku prawnym/organizacyjnym z klubem wyższej kategorii (w grze: zespół
 *  rezerw, `rezerwaDla`) płaci wg mnożnika tego klubu. */
export function ekwiwalentKlubu(s: StanGry, z: Zawodnik, nabywca: Klub | undefined, poziomDomyslny = 1): number {
  const glowny = nabywca?.rezerwaDla ? s.kluby[nabywca.rezerwaDla] : undefined;
  const p = glowny && glowny.poziom < (nabywca?.poziom ?? 99) ? glowny.poziom : nabywca?.poziom ?? poziomDomyslny;
  return ekwiwalentPZPN(z.wiek, p, s.ligi[p - 1]?.nazwa ?? "", ligaKlubuZawodnika(s, z));
}

/** Nazwa ligi klubu, w którym zawodnik jest zarejestrowany (klub odstępujący przy ekwiwalencie V/88); undefined — wolny. */
export function ligaKlubuZawodnika(s: StanGry, z: Zawodnik): string | undefined {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; return k ? s.ligi[k.poziom - 1]?.nazwa ?? "" : undefined;
}

/** Premia, jaką da zarząd za zrealizowanie celu sezonu (orientacyjnie). */
export function premiaZaCel(s: StanGry): number {
  return Math.round((NAGRODA_LIGA[s.kluby[s.mojKlub].poziom - 1] * 0.35) / 100) * 100;
}

/** Zasady barażowe na granicy lig (poziomGorny = liga wyższa): ile awansów (b) i utrzymań (rb) rozstrzyga baraż (play-off).
 * Wierne reformie PZPN z 7.06.2024 (obowiązuje od 2024/25) oraz regulaminom Pomorskiego/Małopolskiego ZPN:
 *  • Ekstraklasa↔I liga: I liga 1–2 awans bezpośredni + 3–6 baraż o 1 miejsce; Ekstraklasa spada 16–18 BEZ barażu o utrzymanie → b=1, rb=0.
 *  • I↔II liga: II liga 1–2 bezpośrednio + 3–6 baraż; I liga baraż o utrzymanie zniesiony (2018) → b=1, rb=0.
 *  • II↔III liga (Regulamin 1./2./3. Ligi 2026/27, uchwała VI/78, art. 11): 4 mistrzów grup III ligi bezpośrednio; II liga 15–18
 *    spada; wicemistrzowie grup — I etap baraży (2 mecze, pary i gospodarze losowani), II etap — dwumecze z 13. i 14. drużyną
 *    II ligi (pierwszy mecz u drużyny III ligi) → osobna funkcja granicaIIiIII.
 *  • III↔IV liga (uchwała VI/85 z 7.06.2024, art. 5–6): w każdej grupie awansują mistrzowie IV lig jej 4 województw + zwycięzca
 *    baraży ich wicemistrzów (półfinały i finał, pary i gospodarze losowani); spadek z III ligi zmienny → granicaIIIiIV.
 *  • IV↔V liga: V liga/okręgowa mistrz + baraż awansowy; IV liga spada bezpośrednio → b=1, rb=0.
 *  • V↔klasa A: klasa A mistrz + baraż o awans do klasy okręgowej/V ligi (Pomorski/Małopolski ZPN) → b=1, rb=0.
 *  • klasa A↔klasa B: zwycięzca grupy B awansuje bezpośrednio, bez barażu → b=0, rb=0.
 * Model gra jedną ścieżką (jedna grupa na szczebel), więc liczby są per grupa — realny system ma równoległe grupy III ligi i niżej. */
function regulyBarazy(poziomGorny: number, n: number): { b: number; rb: number } {
  if (n < 2) return { b: 0, rb: 0 };
  if (poziomGorny === 1) return { b: 1, rb: 0 }; // Ekstraklasa/I liga
  if (poziomGorny === 2) return { b: 1, rb: 0 }; // I/II liga
  if (poziomGorny === 3) return { b: 0, rb: 0 }; // II/III liga — osobny format PZPN (granicaIIiIII)
  if (poziomGorny === 4) return { b: 0, rb: 0 }; // III/IV liga — osobny format PZPN (granicaIIIiIV)
  if (poziomGorny === 5) return { b: 1, rb: 0 }; // IV liga/V liga — baraż awansowy do IV ligi
  if (poziomGorny === 6) return { b: 1, rb: 0 }; // V liga/klasa A — baraż o awans do klasy okręgowej/V ligi
  return { b: 0, rb: 0 };                        // klasa A/klasa B — mistrz grupy bezpośrednio
}

/** Strefy tabeli wg PZPN 2026/27 (do kolorowania): bezpośredni awans, baraż o awans, baraż o utrzymanie, spadek.
 *  Ekstraklasa: 16–18 spadek. I liga: 1–2 awans, 3–6 baraż, 16–18 spadek. II liga: 1–2 awans, 3–6 baraż, 13–14 baraż
 *  (dwumecz z wicemistrzem III ligi), 15–18 spadek. III liga: 1 awans, 2 baraż (I etap wicemistrzów), 15–18 spadek
 *  (bazowo — liczba zależy od spadkowiczów z II ligi). Niżej — wg regulaminów ZPN (wymiana ścieżki). */
export function strefyTabeli(s: StanGry, poziom: number, n: number): { awans: number; barazA: [number, number] | null; barazU: [number, number] | null; spadek: number; spadekMin?: number; dodatkoweAwanse?: number; pomin?: number[] } {
  const central = /Ekstraklasa|[123]\.? ?Liga/i.test(s.ligi[poziom - 1]?.nazwa ?? "");
  if (central && poziom === 1) return { awans: 0, barazA: null, barazU: null, spadek: 3 };
  if (central && poziom === 2) return { awans: 2, barazA: [3, 6], barazU: null, spadek: 3 };
  if (central && poziom === 3) return { awans: 2, barazA: [3, 6], barazU: [n - 5, n - 4], spadek: 4, pomin: pominAwans(s, poziom) };
  // generatorAwansowSpadkow/prognoza: spadki zależne przy OBECNYM układzie tabel (spadkowicze z ligi wyżej z tego okręgu, dodatkowe
  // awanse wyżej) — ta sama arytmetyka co rozliczenie po sezonie, więc tabela pokazuje tylu spadkowiczów, ilu spadnie (poza barażami).
  const prog = prognozaStref(s);
  if (central && poziom === 4) return { awans: 1, barazA: [2, 2], barazU: null, spadek: Math.max(4, prog?.[3]?.spadek ?? 4), spadekMin: 4, pomin: pominAwans(s, poziom) };
  // IV liga i niżej: strefy wg regulaminu wojewódzkiego ZPN / podokręgu (engine/regulyZpn.ts)
  const rGora = poziom >= 6 ? regulaGranicy(s, poziom - 2) : null; // granica z ligą wyżej (awans z tej ligi)
  const rDol = poziom >= 5 && poziom < s.ligi.length ? regulaGranicy(s, poziom - 1) : null; // granica z ligą niżej (spadek)
  if (rGora || rDol) {
    const bz = rGora?.baraz;
    const zCentralnej = poziom === 5 && /3\.? ?Liga|III liga/i.test(s.ligi[3]?.nazwa ?? ""); // IV liga → III liga: mistrz awansuje, wicemistrz gra baraż PZPN
    const dodatkowe = rGora ? prog?.[poziom - 2]?.dodatkowe ?? 0 : 0; // dodatkowe awanse: z ligi wyżej spadło mniej drużyn z okręgu
    const awansR = rGora ? rGora.awans + dodatkowe : zCentralnej ? 1 : (poziom > 1 ? s.wymiana[poziom - 2] : 0);
    const barazA: [number, number] | null = !rGora && zCentralnej ? [2, 2] : bz && !bz.vsWyzsza ? [Math.max(bz.od, awansR + 1), Math.max(bz.od, bz.do, awansR + 1)] : bz?.vsWyzsza ? [bz.od, bz.do] : null;
    const bzD = rDol?.baraz;
    const barazU: [number, number] | null = bzD?.vsWyzsza ? (Array.isArray(bzD.vsWyzsza) ? bzD.vsWyzsza : bzD.vsWyzsza === "przedostatni" ? [n - 1, n - 1] : bzD.vsWyzsza === "pierwszySpadkowy" ? [n - rDol!.spadekMin + 1, n - rDol!.spadekMin + 1] : [n - rDol!.spadekMin, n - rDol!.spadekMin]) : rDol?.barazUtrzymania ? [rDol.barazUtrzymania.miejsce, rDol.barazUtrzymania.miejsce] : null; // OZPN: 13. miejsce — baraż warunkowy
    const spadekStat = poziom < s.ligi.length ? (rDol ? Math.max(rDol.spadekMin, s.wymiana[poziom - 1] ?? 0) : s.wymiana[poziom - 1]) : 0;
    const spadek = poziom < s.ligi.length ? (rDol && prog?.[poziom - 1] ? Math.max(rDol.uzupelnienie === "utrzymanie" ? 0 : prog[poziom - 1]!.spadekMin, Math.min(n - 2, prog[poziom - 1]!.spadek)) : spadekStat) : 0;
    return { awans: awansR, barazA, barazU, spadek, spadekMin: rDol?.spadekMin, dodatkoweAwanse: dodatkowe || undefined, pomin: poziom >= 5 ? pominAwans(s, poziom) : undefined };
  }
  const awans = poziom > 1 ? s.wymiana[poziom - 2] : 0;
  const { b } = poziom > 1 ? regulyBarazy(poziom - 1, awans) : { b: 0 };
  return { awans: awans - b, barazA: b > 0 ? [awans - b + 1, awans - b + 4 * b] : null, barazU: null, spadek: poziom < s.ligi.length ? s.wymiana[poziom - 1] : 0 };
}
/** Prognoza granic ścieżki z bieżących tabel (null, gdy stan nie ma tabel — np. pseudostan opisu zasad). */
function prognozaStref(s: StanGry) {
  try {
    if (!s.kluby || !s.ligi.every((l) => Array.isArray(l.terminarz) && Array.isArray(l.kluby))) return null;
    // przed 1. kolejką (tabele puste, kolejność alfabetyczna) — liczby bazowe z regulaminów, bez spadków zależnych z „tabel” lig wyżej
    return prognozaGranic(s, s.ligi.map((l) => tabelaLigi(s, l).map((w) => w.klubId)), { bazowo: !s.kolejka && !s.koniecSezonu });
  } catch { return null; }
}
/** Miejsca (1–n) drużyn, które nie mogą awansować (rezerwy: najwyżej klasę niżej niż I zespół, nie wyżej niż 2. Liga — PZPN IX/140
 *  § 2 ust. 7–8) — strefa awansu/baraży przesuwa się na kolejne drużyny tabeli, tak jak w rozliczeniu sezonu. */
function pominAwans(s: StanGry, poziom: number): number[] | undefined {
  const liga = s.ligi[poziom - 1]; if (!liga || !s.kluby || !Array.isArray(liga.terminarz)) return undefined;
  let t: string[]; try { t = tabelaLigi(s, liga).map((w) => w.klubId); } catch { return undefined; }
  const out: number[] = [];
  t.forEach((id, k) => { const r = s.kluby[id]?.rezerwaDla; if (r && (wyzszeZespoly(s, id).some((w) => poziom - 1 <= (s.kluby[w]?.poziom ?? 99)) || poziom - 1 <= 2)) out.push(k + 1); });
  return out.length ? out : undefined;
}

/** Jeden mecz barażowy wg PZPN: na boisku WYŻEJ sklasyfikowanego (przewaga własnego boiska).
 * Remis → dogrywka, dalej remis → rzuty karne (lekko po stronie gospodarza). Zwraca zwycięzcę (awansuje/zostaje). */
let ostatniBaraz = ""; // tekst wyniku ostatniego meczu barażowego (do komunikatu)
let ostatniDwumecz = false; // ostatni baraż rozegrany jako dwumecz (pierwszy mecz u drużyny niżej sklasyfikowanej)
przyNowejGrze(() => { ostatniBaraz = ""; ostatniDwumecz = false; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (wynik barażu)
/** Czy w barażu przy remisie gra się dogrywkę (regulaminy 2026/27): baraże PZPN (o I, II, III ligę) i K-PZPN — dogrywka
 *  i karne; Pomorski, Zachodniopomorski i Małopolski ZPN (o IV/V ligę) — przy remisie od razu rzuty karne. */
export function dogrywkaWBarazu(s: StanGry, poziomGorny: number): boolean {
  if (poziomGorny <= 4) return true;
  return zpnSciezki(s.sciezka).dogrywkaBaraz;
}
function meczBarazowy(s: StanGry, wyzej: string, nizej: string, poziomGorny = 1, format?: string): string {
  // mecz rozegrany wcześniej przez gracza (na żywo albo symulowany z ekranu baraży) — liczy się jego wynik
  // [rozgrywki] tylko baraże TEGO sezonu (wcześniej para z zeszłorocznych baraży gracza przenosiła stary wynik)
  const z = s.barazeGracza?.sezon === s.sezon ? s.barazeGracza.mecze.find((m) => m.dom === wyzej && m.gosc === nizej && m.zwyc) : undefined;
  ostatniDwumecz = false;
  if (z) { ostatniBaraz = z.wynik ?? ""; return z.zwyc!; }
  if (format === "dwumecz" || (format !== "mecz" && poziomGorny >= 5 && zpnSciezki(s.sciezka).barazDwumecz)) {
    // WMZPN / Podlaski ZPN: baraż jako dwumecz — pierwszy mecz u drużyny z niższej ligi, dogrywka i karne na koniec rewanżu
    const d = dwumecz(silaKlubu(s, nizej), silaKlubu(s, wyzej));
    ostatniBaraz = d.tekst; ostatniDwumecz = true; return d.zwyciezcaA ? nizej : wyzej;
  }
  const r = rozstrzygnij(silaKlubu(s, wyzej), silaKlubu(s, nizej), { dogrywka: dogrywkaWBarazu(s, poziomGorny) }); // 90' → (dogrywka) → karne
  ostatniBaraz = r.tekst;
  return r.zwyciezca === "dom" ? wyzej : nizej;
}

/** Baraż (play-off) PZPN — mecze JEDNOMECZOWE u wyżej sklasyfikowanego, rozstawienie najlepszy↔najgorszy
 * (np. 3–6, 4–5), zwycięzcy grają dalej u lepiej rozstawionego. Zwraca `ileZostaje` zwycięzców.
 * `klubIds` MUSZĄ być w kolejności tabeli (najlepszy pierwszy) — to decyduje o rozstawieniu i gospodarzu. */
function baraz(s: StanGry, klubIds: string[], ileZostaje: number, kontekst: "awans" | "utrzymanie", format?: string): string[] {
  let pula = klubIds.filter(Boolean);
  while (pula.length > ileZostaje) {
    const polowa = Math.floor(pula.length / 2);
    const next: string[] = [];
    for (let i = 0; i < polowa; i++) {
      const wyzej = pula[i], nizej = pula[pula.length - 1 - i]; // rozstawienie: lepszy ↔ gorszy
      const zwyc = meczBarazowy(s, wyzej, nizej, kontekst === "awans" ? s.kluby[wyzej].poziom - 1 : s.kluby[wyzej].poziom, format);
      // [rozgrywki] dziennik „Baraże sezonu” także dla baraży PZPN o Ekstraklasę i 1. Ligę (wcześniej tylko baraże ZPN)
      { const [d, g] = ostatniDwumecz ? [nizej, wyzej] : [wyzej, nizej];
        dziennikBaraz(s, { liga: s.ligi[s.kluby[wyzej].poziom - 1]?.nazwa ?? "", etap: `${kontekst === "awans" ? "baraż o awans" : "baraż o utrzymanie"} — ${pula.length === 2 ? "finał" : pula.length <= 4 ? "półfinał" : `runda ${pula.length} drużyn`}${ostatniDwumecz ? " (dwumecz)" : ""}`,
          dom: s.kluby[d].nazwa, gosc: s.kluby[g].nazwa, wynik: ostatniBaraz, zwyciezca: s.kluby[zwyc].nazwa, gracza: s.mojKlub === wyzej || s.mojKlub === nizej }); }
      if (s.mojKlub === wyzej || s.mojKlub === nizej) {
        const rywal = s.mojKlub === wyzej ? nizej : wyzej;
        const uSiebie = s.mojKlub === wyzej;
        wiadomosc(s, s.mojKlub === zwyc
          ? `⚽ Baraż ${kontekst === "awans" ? "o awans" : "o utrzymanie"} (${uSiebie ? "u siebie" : "na wyjeździe"}): ${s.kluby[wyzej].nazwa} ${ostatniBaraz} ${s.kluby[nizej].nazwa} — wygraliście ${zKlubem(s.kluby[rywal].nazwa)}!`
          : `⚽ Baraż ${kontekst === "awans" ? "o awans" : "o utrzymanie"} (${uSiebie ? "u siebie" : "na wyjeździe"}): ${s.kluby[wyzej].nazwa} ${ostatniBaraz} ${s.kluby[nizej].nazwa} — porażka ${zKlubem(s.kluby[rywal].nazwa)}.`);
      }
      next.push(zwyc);
    }
    if (pula.length % 2 === 1) next.push(pula[polowa]); // nieparzysta pula: środkowy wolny los
    // PZPN (VI/77, VI/78): w finale gospodarzem jest drużyna WYŻEJ sklasyfikowana w tabeli sezonu zasadniczego
    pula = next.sort((a, b) => klubIds.indexOf(a) - klubIds.indexOf(b));
  }
  return pula;
}

export function ileKolejek(s: StanGry) {
  return mojaLiga(s).terminarz.length;
}

/** Rozgrywa najbliższą kolejkę we wszystkich ligach. */
let zawieszeniPrzed = new Set<string>(), kontuzjowaniPrzed = new Set<string>();
/** [rozgrywki] sonda 10 sezonów: mecz przełożony (zaległy) — zawieszeni obu klubów NIE odbywają pauzy w tej kolejce (dotąd −1
 *  w tygodniu bez meczu, a w terminie zastępczym znów pauza nieodbyta); odbywają ją w meczu zaległym (odbadzPauzy). */
function bezPauzyWKolejce(s: StanGry, dom: string, gosc: string) { for (const kid of [dom, gosc]) for (const zid of s.kluby[kid]?.zawodnicy ?? []) zawieszeniPrzed.delete(zid); }
/** [rozgrywki] sonda 10 sezonów: pauza odbyta w meczu rozegranym poza zwykłą kolejką (mecz zaległy, dogranie dłuższej ligi) —
 *  ta sama reguła co w tygodniu kolejki: −1 dla zawieszonych PRZED meczem w klubach, które go rozegrały. */
function zawieszeniKlubow(s: StanGry, kluby: string[]): string[] { return kluby.flatMap((kid) => s.kluby[kid]?.zawodnicy ?? []).filter((zid) => (s.zawodnicy[zid]?.zawieszenie ?? 0) > 0); }
function odbadzPauzy(s: StanGry, ids: string[]) { for (const zid of ids) { const z = s.zawodnicy[zid]; if (z && z.zawieszenie > 0) z.zawieszenie--; } }
export function zagrajKolejke(s: StanGry) {
  if (s.koniecSezonu || s.zwolniony) return;
  uzgodnij(s, "inne", "przed-kolejka");
  pzpnPrzedKolejka(s); // wpisowe / wycofania
  try { kolejkaRezerw(s); } catch (e) { console.warn("rezerwyKlubu", e); } // rezerwy: półrocze minut (450), sekcja rezerw gracza, plan na kolejkę
  uzgodnij(s, "administracja", "wpisowe");
  try { powolaniWInnychKlubach(s); } catch { /* generatorSwiataReprezentacji: powołani zawodnicy klubów AI (okna FIFA, turnieje) — niedostępni */ }
  for (const t of synchronizujUrazy(s)) wiadomosc(s, t); // urazy w dniach: powroty wg kalendarza (engine/urazy.ts)
  const r = s.kolejka;
  // [rozgrywki] sonda 10 sezonów: zaległe mecze przed ostatnią kolejką ligi — PRZED migawką pauz (dotąd w pętli kolejki, po niej:
  // kara z meczu zaległego wykluczała zawodnika z ostatniej kolejki, ale nie była w niej odbywana → pauza wykonywana dwa razy)
  // 2.1.22 (przegląd pkt 5): także zaległe z terminem do dnia kolejki (tryb bez kalendarza dni = gra dzień po dniu)
  { let zalGracza = false;
    for (const liga of s.ligi) if (r < liga.terminarz.length) for (const w of rozegrajZalegle(s, r === liga.terminarz.length - 1 ? null : dateKolejki(s.sezon, liga.terminarz.length, r, kalendarzSzczebla(liga.nazwa, liga.poziom)), liga.nazwa)) if (w.dom === s.mojKlub || w.gosc === s.mojKlub) zalGracza = true;
    // 2.1.23: zaległy mecz gracza rozegrany tuż przed kolejką zwolnił powołanych (S6) — ostatnia kontrola składu na mecz kolejki jeszcze raz
    if (zalGracza) pzpnPrzedKolejka(s); }
  // B5: siatka bezpieczeństwa — klub AI bez bramkarza dobiera go przed meczem w tle (tygodniowa kontrola kadry działa tylko
  // w tygodniu kolejki ligi gracza); ta sama ścieżka w obu karierach
  for (const l of s.ligi) for (const [a, b] of l.terminarz[r] ?? []) for (const kid of [a, b]) bramkarzAwaryjnyAI(s, s.kluby[kid], uzupelnijKadreAI);
  // Kto pauzuje/leczy się PRZED tą kolejką (kara odbywana tylko w meczu, który klub faktycznie rozgrywa; nowe kary od następnej).
  zawieszeniPrzed = new Set(); kontuzjowaniPrzed = new Set();
  for (const l of s.ligi) for (const [a, b] of l.terminarz[r] ?? []) for (const kid of [a, b]) for (const zid of s.kluby[kid]?.zawodnicy ?? []) { const z = s.zawodnicy[zid]; if (z && z.zawieszenie > 0) zawieszeniPrzed.add(zid); }
  for (const z of Object.values(s.zawodnicy)) if (z.kontuzja > 0) kontuzjowaniPrzed.add(z.id);
  migawkaDyscypliny(s); // generatorDyscypliny: żółte/pauzy ligi przed meczami (różnica po kolejce = nowe kary)
  { const mk = s.kluby[s.mojKlub]; if (mk && (mk.rezerwaDla || mk.rezerwaId)) {
    (s.ostatnieSklady ??= {})[s.mojKlub] = [...s.taktyka.sklad];
    // występy w innym zespole klubu (meczeRezerwy) nalicza sam mecz — engine/mecz.ts → zaliczWystep (tylko ci, którzy zagrali)
  } }
  // Snapshot rozegranych meczów graczy Twojej ligi — po kolejce policzymy XI kolejki z przyrostu.
  const mojaL = mojaLiga(s);
  const przedMecze = new Map<string, number>();
  for (const kid of mojaL.kluby) for (const id of s.kluby[kid].zawodnicy) przedMecze.set(id, s.zawodnicy[id].mecze);
  const premieKolejki = zbierajPremieMeczu(); // punkt 41: premie wypłacone za mecz kolejki (do przygotujKolejke włącznie) → raport meczu
  for (const liga of s.ligi) {
    if (r >= liga.terminarz.length) continue;
    // zaległe mecze — rozegrane wyżej, przed migawką pauz (sonda 10 sezonów); mecz odwołany teraz: pauza nie odbywa się w tej kolejce
    const wyniki = liga.terminarz[r].map(([dom, gosc]) => { const w = meczKolejki(s, liga, r, dom, gosc); if (!w) bezPauzyWKolejce(s, dom, gosc); return w; }).filter((w): w is Wynik => !!w); // [rozgrywki] 2.1.22: mecz kolejki w osobnej funkcji (zaległe mecze — ta sama ścieżka)
    liga.wyniki[r] = wyniki;
    { const pp = premiePunktoweKolejki(s, wyniki); if (pp > 0) wiadomosc(s, `💵 Premie za punkty z umów zawodników: ${zl(pp)}.`); } // 2.1.19 P76: każdy klub, z księgi
    premieZwyciestwAmatorow(s, liga, wyniki); // łatka 1.6: premie za zwycięstwo w klasach A–C płacą też kluby AI (gracz — realia.ts #65)
    for (const m of poKolejceLigi(s, liga, r)) wiadomosc(s, m); // generatorAwansowSpadkow: walkowery i skreślenia (klasy A–C)
    { const mw = wyniki.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (mw && !mw.walkower) poMeczuWydzial(s, mw, s.ligi.indexOf(liga), r); if (mw) { try { poKolejceSzatni(s, mw); } catch { /* relacje w szatni — bez wpływu na kolejkę */ } } } // walkower (z własnej winy) nie podlega protestowi // ocena sędziego, ew. protest
    // Passa drużyn: wygrana przedłuża serię dodatnią, porażka ujemną, remis zeruje.
    for (const w of wyniki) {
      const kd = s.kluby[w.dom], kg = s.kluby[w.gosc];
      if (!kd || !kg) continue;
      if (w.gd > w.gg) { kd.seria = (kd.seria ?? 0) > 0 ? (kd.seria ?? 0) + 1 : 1; kg.seria = (kg.seria ?? 0) < 0 ? (kg.seria ?? 0) - 1 : -1; }
      else if (w.gd < w.gg) { kg.seria = (kg.seria ?? 0) > 0 ? (kg.seria ?? 0) + 1 : 1; kd.seria = (kd.seria ?? 0) < 0 ? (kd.seria ?? 0) - 1 : -1; }
      else { kd.seria = 0; kg.seria = 0; }
      // Komunikaty tylko dla mojego klubu przy progach passy.
      if (liga === mojaL && (w.dom === s.mojKlub || w.gosc === s.mojKlub)) {
        const se = s.kluby[s.mojKlub].seria ?? 0;
        if (se <= -3 && !s.karieraZawodnika) dodajStresTrenera(s, 0.012); // 2.0.0 generator starzenia: seria porażek = stres (siwienie, zmarszczki)
        if (se === 3) wiadomosc(s, "🔥 Trzecie zwycięstwo z rzędu — drużyna złapała wiatr w żagle! Rośnie pewność siebie i frekwencja.");
        else if (se === 5) wiadomosc(s, "🔥🔥 Pięć wygranych pod rząd! O tej serii mówi cała liga.");
        else if (se === -3) wiadomosc(s, "🥶 Trzecia porażka z rzędu — szatnia spuściła głowy, trzeba przerwać tę serię.");
        else if (se === -5) wiadomosc(s, "🥶🥶 Pięć porażek pod rząd — kryzys. Kibice tracą cierpliwość.");
      }
    }
  }
  rozliczPremieKontraktowe(s, s.mojKlub); // punkt 41: premie z umów za gole i występy w meczu kolejki — od razu (raport meczu; też ostatnia kolejka sezonu)
  uzgodnij(s, "kosztyMeczowe", "mecze-kolejki");
  juniorKolejka(s, r); // liga i puchar juniorów (U-19, U-17)
  uzgodnij(s, "akademia", "juniorzy");
  // Mecz charytatywny / towarzyski w przerwie zimowej (raz w sezonie): dla miasta i kibiców — wpływy, dobra wola, lekki rozruch.
  { const half = polowaLigi(s, undefined, ileKolejek(s));
    if (r === half && !s.zwolniony) {
      const mk = s.kluby[s.mojKlub];
      const wplyw = Math.round((NAGRODA_LIGA[Math.max(0, mk.poziom - 1)] * 0.06) / 100) * 100;
      wplac(s, mk.id, wplyw, "bilety");
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
      for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.min(100, z.kondycja + 4); }
      wiadomosc(s, `🤝 Zimowy mecz charytatywny ${mk.nazwa} — pełne trybuny dla dobrej sprawy, wpływy ${zl(wplyw)}, kibice wdzięczni, kadra rozruszana.`);
    } }
  { // przerwy FIFA (wrzesień, październik, listopad, marzec) — kadra Polski, U-21 i obcokrajowcy z Twojego klubu
    const lg = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    const dk = dateKolejki(s.sezon, ileKolejek(s), r, kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1));
    if (reprezentacjeAktywne()) reprezentacjeDo(s, dk); // generatorReprezentacji: kadry PZPN dzień po dniu (powołania, mecze, tabele)
    else if (czasNaKadre(s, dk)) przerwaNaKadre(s, dk);
  }
  uzgodnij(s, "inne", "kadry-charytatywny");
  etap(s, "transfery", () => { const half = polowaLigi(s, undefined, ileKolejek(s)); if (r === 1 || r === half + 1) rynekAI(s); else if (oknoKtoregokolwiek(s)) rynekAI(s, 0.35); }, "rynekAI"); // żywy rynek AI przez całe okno (lato/zima)
  if (r >= polowaLigi(s, undefined, ileKolejek(s))) umowyWstepneAI(s); // P72: umowy wstępne klubów AI (ostatnie 6 mies. umowy — okno w oknoUmowyWstepnej)
  if (r > 0 && r % 4 === 3) zawodnikMiesiaca(s); // co ~miesiąc (wyróżnienie klubowe)
  if (r === polowaLigi(s, undefined, ileKolejek(s)) + 1) plebiscytPilkiNoznej(s); // łowca B3: plebiscyt „Piłki Nożnej” w styczniu (wydarzeniaKlubu.dzienWydarzenKlubu); tu tylko rezerwa (s.plebiscytRok chroni przed dublem)
  nagrodyMiesieczne(s, r, ileKolejek(s)); // Piłkarz/Młodzieżowiec Miesiąca Ekstraklasy, Piłkarz Miesiąca 1. Ligi — wg miesięcy kalendarza
  if (r > 0 && r % 5 === 4) szatnia(s); // wydarzenia w szatni
  { const half = polowaLigi(s, undefined, ileKolejek(s)); if (r === half - 1) dynamiczneCele(s); } // zarząd podnosi cel po 1. części sezonu
  { const gralem = mojaL.terminarz[r]?.some(([a, b]) => a === s.mojKlub || b === s.mojKlub); // licznik występów młodzieżowca
    if (gralem && s.taktyka.sklad.some((id) => s.zawodnicy[id] && jestMlodziezowcem(s.zawodnicy[id]))) s.mlodziezoweWystepy = (s.mlodziezoweWystepy ?? 0) + 1; }
  liczXIKolejki(s, mojaL, przedMecze, r + 1);
  uzgodnij(s, "inne", "kolejka-srodek");
  if (moznaPuchar(s) && s.puchar && s.puchar.grano !== s.sezon * 100 + s.kolejka) {
    const premiePucharu = zbierajPremieMeczu(); // punkt 41: premie za mecz pucharu w ramach kolejki → jego raport
    const rp = rundaPucharu(s); if (s.puchar) s.puchar.grano = s.sezon * 100 + s.kolejka; // (zwykle już rozegrana w środę)
    if (rp.rozegrano) rozliczPremieKontraktowe(s, s.mojKlub); zapiszPremieMeczu(rp.rozegrano ? rp.wynik : undefined, premiePucharu());
    // 2.0.0 kariera zawodnika: runda pucharu rozegrana w ramach kolejki to drugi mecz dnia — rejestr zawodnika liczy go osobno
    if (s.karieraZawodnika && rp.rozegrano && rp.wynik) s.relacjaPuchar = { w: rp.wynik, nazwa: rp.nazwa ?? "Puchar Polski", licznik: s.licznikDni ?? 0, sezon: s.sezon };
  }
  else rundaPucharuAI(s); // po odpadnięciu reszta drabinki toczy się dalej
  uzgodnij(s, "nagrody", "puchar-kolejki");
  for (const w of tydzienJezykow(s)) wiadomosc(s, w); // nauka polskiego cudzoziemców, kurs, tłumacz
  for (const w of sprawdzOsiagniecia(s)) wiadomosc(s, w); // osiągnięcia trenera
  { const t = sprawdzWyzwanieKolejka(s); if (t) wiadomosc(s, t); } // tryb Wyzwania
  { const t = kwartalZarzadu(s, ileKolejek(s)); if (t) wiadomosc(s, t); } // budżet sezonu: rozliczenie kwartalne
  for (const w of wydarzeniaSezonowe(s, r, ileKolejek(s))) wiadomosc(s, w);
  { const t = ogloszenieReorganizacji(s, r, ileKolejek(s)); if (t) wiadomosc(s, t); } // opłatek, plebiscyt, gala ZPN
  uzgodnij(s, "inne", "jezyki-wydarzenia");
  tydzienWydzialu(s); // Wydział Gier, Kolegium Sędziów, Izba PZPN (zaległości płacowe)
  for (const w of tydzienDyscypliny(s, r)) wiadomosc(s, w); // generatorDyscypliny: komunikaty WD/WG/KO, kary, protesty, odwołania
  uzgodnij(s, "kary", "wydzial-dyscyplina");
  { const t = tydzienZgod(s, s.kluby[s.mojKlub]); if (t) wiadomosc(s, t); }
  { const t = tydzienLicencji(s); if (t) wiadomosc(s, t); } // kurs UEFA, egzamin, wymogi licencyjne ligi // życie zgód: jubileusze, zerwania, nowe układy
  uzgodnij(s, "inne", "zgody-licencja");
  for (const w of tydzienRegionu(s, r, ileKolejek(s))) wiadomosc(s, w);
  uzgodnij(s, "inne", "region");
  for (const w of realiaNizszychLig(s, r, ileKolejek(s))) wiadomosc(s, w);
  uzgodnij(s, "inne", "realiaNizszych");
  for (const w of tydzienRealiow(s, r, ileKolejek(s))) wiadomosc(s, w);
  uzgodnij(s, "inne", "realia1");
  for (const w of tydzienRealiow2(s, r, ileKolejek(s))) wiadomosc(s, w);
  uzgodnij(s, "inne", "realia2");
  for (const w of tydzienRealiow3(s, r, ileKolejek(s))) wiadomosc(s, w);
  uzgodnij(s, "inne", "realia3");
  tydzienOfert(s, r, ileKolejek(s)); uzgodnij(s, "inne", "oferty"); // oferty pracy w trakcie sezonu, wygasanie, przecieki
  for (const [n, f] of [["2", () => tydzienListy2(s, r, ileKolejek(s))], ["2b", () => tydzienListy2b(s, r, ileKolejek(s))], ["2c", () => tydzienListy2c(s, r, ileKolejek(s))], ["2d", () => tydzienListy2d(s, r, ileKolejek(s))], ["2e", () => tydzienListy2e(s, r, ileKolejek(s))], ["2f", () => tydzienListy2f(s, r, ileKolejek(s))], ["2g", () => tydzienListy2g(s, r, ileKolejek(s))], ["2h", () => tydzienListy2h(s, r, ileKolejek(s))], ["2i", () => tydzienListy2i(s, r, ileKolejek(s))], ["2j", () => tydzienListy2j(s, r, ileKolejek(s))], ["2k", () => tydzienListy2k(s, r, ileKolejek(s))], ["2m", () => tydzienListy2m(s, r, ileKolejek(s))], ["2n", () => tydzienListy2n(s, r, ileKolejek(s))], ["2o", () => tydzienListy2o(s, r, ileKolejek(s))], ["2p", () => tydzienListy2p(s, r, ileKolejek(s), oknoOtwarte(s))], ["2q", () => tydzienListy2q(s, r, ileKolejek(s))], ["2r", () => tydzienListy2r(s, r, ileKolejek(s))], ["2s", () => tydzienListy2s(s, r, ileKolejek(s))], ["2t", () => tydzienListy2t(s, r)], ["2u", () => tydzienListy2u(s, r, ileKolejek(s))], ["L2R", () => tydzienL2R(s, r, ileKolejek(s))]] as [string, () => string[]][]) { const out = f(); uzgodnij(s, "inne", "lista" + n); for (const w of out) wiadomosc(s, w); } // lista 2, partia 1: umowy zawodowe, art. 14bis, badania U-23, polisy, solidarność FIFA, godziny meczów, protokół
  uzgodnij(s, "inne", "lista2");
  for (const w of tydzienRealiow4(s, r, ileKolejek(s))) wiadomosc(s, w); uzgodnij(s, "inne", "realia4"); // partia 4: przepisy, zdrowie, finanse meczowe, media // partia 3: boisko, przygotowania, koloryt regionu, amatorzy // partia 2: kibice, finanse, kadra, sztab, media // bufet, ochrona, prąd, drużyny młodzieżowe, Puchar Wójta, dni miasta, emigracja, walne zebranie, SZS // badania i NNW, lokalni sponsorzy, ryczałt sędziowski, turniej halowy // media regionalne, TVP3, kadry ZPN, Program KLUB, 1,5%
  { const t = tydzienSklepu(s); if (t) wiadomosc(s, t); } uzgodnij(s, "sklep", "sklepKlubowy"); // sklep klubowy: sprzedaż szalików/koszulek
  for (const w of tydzienKart(s)) if (!/Zawodnik Kolejki/.test(w)) wiadomosc(s, w); // karty kolekcjonerskie (karty ZK bez komunikatów — za dużo)
  { // łatka 1.10: wędrująca oprawa „Do boju Polsko” (własny projekt) — przechodzi przez zgody i układy pierwszych drużyn (oba tryby)
    const t = wedrujacaTydzien(s); if (t?.wazny) wiadomosc(s, t.tekst);
  }
  { const ml = s.ligi[s.kluby[s.mojKlub].poziom - 1]; for (const id of ml?.kluby ?? []) { const t = noweFlagiTydzien(s, s.kluby[id]); if (t && id === s.mojKlub) wiadomosc(s, t); } const o = odslonieteFlagi(s, s.kluby[s.mojKlub]); if (o) wiadomosc(s, o); } // flagi dorabiane z czasem
  uzgodnij(s, "inne", "karty-oprawy");
  if (europaNaKolejke(s)) rundaEuropy(s);
  uzgodnij(s, "nagrody", "europa");
  tydzien(s);
  uzgodnij(s, "inne", "tydzien-koniec");
  s.kolejka++;
  zapiszPozycjeKolejki(s); // punkt 194: miejsce klubu gracza po kolejce (wykres przebiegu sezonu w historii kariery)
  trenerzyWTrakcie(s); // karuzela trenerska: zwolnienia rywali za słabe wyniki w trakcie sezonu
  { const h = polowaLigi(s, undefined, ileKolejek(s)); serwisKolejki(s, s.kolejka - 1, s.kolejka - 1 === 1 || s.kolejka - 1 === h); } // wiadomości z kraju
  zakonczMisjeJesliCzas(s); // skaut mógł właśnie wrócić z misji
  if (s.kolejka >= ileKolejek(s)) {
    s.koniecSezonu = true;
    try { dograjDluzszeLigi(s, true); } catch (e) { console.warn("dograjDluzszeLigi", e); } // N23: tabele innych lig końcowe już teraz
    wiadomosc(s, "Koniec sezonu w Twojej lidze! Zobacz tabelę i przejdź do nowego sezonu.");
    { const t = ogloszenieLosowania(s, tabelaLigi); if (t) wiadomosc(s, t); } // P93: losowanie organu jako ostatnie kryterium tabeli
    { const t = ogloszenieFairPlay(s); if (t) wiadomosc(s, t); } // engine/fairPlay: klasyfikacja ligi zaraz po ostatniej kolejce (dzień gry już się nie toczy)
    { const l = mojaLiga(s); const t = tabelaLigi(s, l); const m = t.findIndex((w) => w.klubId === s.mojKlub) + 1; const pz = s.kluby[s.mojKlub].poziom; const w = rozliczWyzwanie(s, m > t.length - strefyTabeli(s, pz, t.length).spadek && pz < s.ligi.length); /* SIL-040: faktyczna strefa spadku wg regulaminu */ if (w) wiadomosc(s, w); }
    przygotujBarazeGracza(s); // Twoje baraże (jeśli jesteś w strefie) — do rozegrania przed zakończeniem sezonu
  } else {
    przygotujKolejke(s);
  }
  { const pm = premieKolejki(); let mw: Wynik | undefined; for (const l of s.ligi) { mw = l.wyniki[r]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (mw) break; } zapiszPremieMeczu(mw, pm); }
  pzpnPoKolejce(s);
  straznikKarier(s, false); // ścieżki klubowe: zawodnicy dołożeni w tygodniu (kadry pucharowe, amatorzy, przyjazdy) i ruchy bez etapu
  aktualizujKronike(s); // dziennik kariery, muzeum (legendy), zdjęcie drużyny
}

/** Karuzela trenerska: kluby AI ze słabymi wynikami (znacznie poniżej oczekiwań wg renomy) zwalniają trenera w trakcie sezonu. */
/** [rozgrywki] 2.1.22: jeden mecz kolejki `r` ligi `liga` (dom–gość) — wynik, finanse, oceny, wiadomości. Wołane z zagrajKolejke
 *  dla każdej pary terminarza; ta sama ścieżka dla meczu zaległego (przełożenia). */
function meczKolejki(s: StanGry, liga: Liga, r: number, dom: string, gosc: string, opcje?: { zalegly?: boolean; data?: string }): Wynik | null {
  const mojaL = mojaLiga(s); // jak w zagrajKolejke (liga klubu gracza — stała w obrębie kolejki)
    znacznikMeczu(dom, gosc); // 2.1.18: pozycja strumienia losowań na starcie meczu (testy parytetu krok w krok; w grze — nic)
    const druz = (id: string, rywal: string) =>
      id === s.mojKlub
        ? { klubId: id, sklad: s.taktyka.sklad, formacja: s.taktyka.formacja, nastawienie: s.taktyka.nastawienie }
        : taktykaCzlowieka(s, id, () => autoSkladAI(s, id, rywal)) // engine/hotseat: klub czekającego menedżera gra jego ustawieniem
          ?? { klubId: id, sklad: autoSkladAI(s, id, rywal), formacja: formacjaAI(id, s, rywal), nastawienie: nastawienieAI(s, id, rywal) };
    const moj = dom === s.mojKlub || gosc === s.mojKlub;
    // Skład, który faktycznie wyszedł na boisko: przy meczu oglądanym na żywo — jedenastka z transmisji.
    const live = moj && s.meczLive?.koniec && s.meczLive.dom.klubId === dom && s.meczLive.gosc.klubId === gosc ? s.meczLive : undefined;
    // Niższe ligi (V liga → B klasa): czasem walkower za nieuprawnionego zawodnika (zawieszony / bez karty / błąd w składzie).
    // Losowanie zostaje (ten sam strumień), ale nie dotyczy meczu już rozegranego na żywo: skład z transmisji jest znany
    // i sprawdzony przy wyjściu na boisko (zawieszeni/niezgłoszeni nie wchodzą) — wcześniej walkower kasował rozegrany mecz,
    // a z nim minuty, notę, gole i kartki zawodnika (scripts/latka203 B1, ujawnione przesunięciem losowań w 2.1.11).
    if (moj && s.kluby[s.mojKlub].poziom >= 6 && szansa(0.012) && !live) {
      const uSiebie = dom === s.mojKlub;
      const naszaWina = szansa(0.55);
      const powod = wybierz(["zagrał zawieszony zawodnik (przekroczone kartki)", "zawodnik bez ważnej karty zgłoszeniowej", "błąd w protokole / zgłoszeniu składu", "na boisku nieuprawniony zawodnik"]);
      const gd = naszaWina ? (uSiebie ? 0 : 3) : (uSiebie ? 3 : 0);
      const gg = naszaWina ? (uSiebie ? 3 : 0) : (uSiebie ? 0 : 3);
      const w = { dom, gosc, gd, gg, zdarzenia: [], walkower: true };
      s.ostatnieOceny = [];
      po_meczu(s, uSiebie, w.gd, w.gg, dom, gosc);
      wiadomosc(s, naszaWina
        ? `Walkower 0:3 przeciw Wam — ${powod}. Weryfikacja PZPN oddała mecz rywalowi.`
        : `Walkower 3:0 dla Was — rywal wystawił nieuprawnionego zawodnika (${powod}).`);
      return w;
    }
    const skladMoj = live ? (live.dom.klubId === s.mojKlub ? live.dom.start : live.gosc.start) : s.taktyka.sklad;
    // Przepis PZPN: za mało młodzieżowców w jedenastce = walkower 0:3 (I liga 1, II/III liga 2, IV+ 1).
    const pM = s.kluby[s.mojKlub].poziom; const wymogM = moj ? wymogMlodziezowca(pM, s.sciezka, s.ligi[pM - 1]?.nazwa) : 0;
    const maM = skladMoj.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], pM, s.sciezka)).length;
    // mecz rozegrany na żywo nie zamienia się później w walkower: skład z transmisji sprawdzono przy wyjściu na boisko (jak losowanie wyżej)
    if (!live && wymogM > 0 && maM < wymogM) {
      const uSiebie = dom === s.mojKlub;
      const w = { dom, gosc, gd: uSiebie ? 0 : 3, gg: uSiebie ? 3 : 0, zdarzenia: [], walkower: true };
      s.ostatnieOceny = [];
      po_meczu(s, uSiebie, w.gd, w.gg, dom, gosc);
      wiadomosc(s, `Walkower 0:3 — w jedenastce wymagani młodzieżowcy (rocznik 2006 i młodsi): ${maM}/${wymogM} (przepis PZPN).`);
      return w;
    }
    // Przepis PZPN o cudzoziemcach: za dużo zawodników spoza UE w jedenastce = walkower 0:3.
    if (moj && !live) {
      const limit = limitSpozaUE(pM, s.sciezka, s.ligi[pM - 1]?.nazwa);
      if (ileSpozaUE(s, skladMoj, pM) > limit) {
        const uSiebie = dom === s.mojKlub;
        // punkt 43 (#21): egzekwowanie wg szczebla — centralnie weryfikacja automatyczna, IV liga i okręgówka: Wydział Gier
        // przy weryfikacji protokołu, klasy A–C: tylko po proteście rywala
        const e = egzekwujLimitUE(s, pM, skladMoj, uSiebie ? gosc : dom, uSiebie);
        wiadomosc(s, e.tekst);
        if (e.walkower) {
          const w = { dom, gosc, gd: uSiebie ? 0 : 3, gg: uSiebie ? 3 : 0, zdarzenia: [], walkower: true };
          s.ostatnieOceny = [];
          po_meczu(s, uSiebie, w.gd, w.gg, dom, gosc);
          return w;
        }
      }
    }
    const derbyNazwa = jestDerby(s, dom, gosc);
    const przyjaznNazwa = derbyNazwa ? null : jestPrzyjazn(s, dom, gosc);
    // Derby / mecz podwyższonego ryzyka ściąga kibiców z całego obozu zgód → komplet; zgoda też pełne trybuny.
    const bonusFrek = derbyNazwa ? 0.85 : przyjaznNazwa ? 0.65 : 0;
    const kd = s.kluby[dom];
    const profK = profilKibicowMeczu(s, dom, gosc); // łatka 1.9: relacja kibiców pierwszych drużyn (frekwencja, sektory, służby, kategoria)
    let pog = moj ? pogodaWDniuMeczu(s, kd.miasto, s.kolejka, liga.terminarz.length) : pogodaMeczuKlubu(s, dom); // generator pogody: klimat miejsca + data + boisko (Twój mecz: ta sama aura co w prognozie/na żywo)
    // 2.1.22: mecz zaległy — aura z dnia terminu zastępczego; drugiego odwołania w etapie 1 nie ma (MODEL: organ wyznacza termin z obiektem zdatnym do gry)
    if (opcje?.zalegly && opcje.data) {
      try { const [y, m, d] = opcje.data.split("-").map(Number); pog = pogodaZWarunkow(warunkiMeczuKlubu(s, dom, { nr: nrDaty(new Date(y, m - 1, d)), zTerminem: false })); } catch { /* jak w kolejce */ }
      if (pog.odbywa === false) pog = { ...pog, odbywa: true, decyzja: undefined };
    }
    // [rozgrywki] 2.1.22 (d2, etap 1): mecz klubów AI odwołany przez sędziego — zaległy, rozgrywany w terminie zastępczym (zalegleMecze.ts)
    if (!opcje?.zalegly && !live && pog.odbywa === false && przelozeniaAktywne(s) && r < liga.terminarz.length - 1) { // mecz obejrzany na żywo już się odbył
      const z = zaplanujZalegly(s, liga, r, dom, gosc, pog.decyzja ?? pog.nazwa);
      if (moj) { // etap 1B: mecz klubu gracza — osobny dzień meczowy w tygodniu następnej kolejki (planTygodnia)
        const [rr, mm, dd] = z.data.split("-").map(Number);
        wiadomosc(s, `${/mgła/.test(pog.decyzja ?? "") ? "🌫" : /wiatr|Burza/i.test(pog.decyzja ?? "") ? "🌪" : /śnieg|zmroż|lód|oblodz/i.test(pog.decyzja ?? "") ? "❄️" : "🌧"} Mecz ${wMiejscowosci(kd.miasto)} nie odbył się w terminie. ${pog.decyzja ?? ""} Termin zastępczy: ${dd}.${String(mm).padStart(2, "0")}.${rr} (w tygodniu następnej kolejki) — do tego czasu mecz zaległy w tabeli.`);
        zapiszPrzelozenie(s, { powod: "aura", organ: "sędzia i organ prowadzący rozgrywki", opis: "boisko nie nadaje się do gry — mecz zaległy w terminie zastępczym w środku tygodnia", zgoda: true }); // P95
      }
      return null;
    }
    if (moj && !opcje?.zalegly && s.prognoza?.zmiana) wiadomosc(s, `🌦 Prognoza się nie sprawdziła: zamiast „${s.prognoza.p.nazwa}” ${wMiejscowosci(kd.miasto)} — ${pog.nazwa}.`);
    // Rodzaj murawy gospodarza (fallback wg szczebla dla starszych zapisów).
    const murawa = kd.murawa ?? (kd.poziom <= 2 ? "podgrzewana" : kd.poziom <= 4 ? "naturalna" : "sztuczna");
    const mrozSnieg = pog.kod === "snieg" || pog.kod === "mroz";
    // Generator pogody i boisk: decyzja sędziego po kontroli boiska (zalane / zmrożone / zaśnieżone), mgła, wichura;
    // termin zastępczy wyznacza organ prowadzący rozgrywki. Mecz odrabiany w środku tygodnia (zaległość → zmęczenie).
    if (moj && pog.odbywa === false) {
      wiadomosc(s, `${/mgła/.test(pog.decyzja ?? "") ? "🌫" : /wiatr|Burza/i.test(pog.decyzja ?? "") ? "🌪" : /śnieg|zmroż|lód|oblodz/i.test(pog.decyzja ?? "") ? "❄️" : "🌧"} Mecz ${wMiejscowosci(kd.miasto)} nie odbył się w terminie. ${pog.decyzja ?? ""}`);
      pog = { nazwa: "Termin rezerwowy", ikona: "🗓️", gole: 1, frek: 0.95, atut: 1 };
      s.zaleglosc = (s.zaleglosc ?? 0) + 1;
      zapiszPrzelozenie(s, { powod: "aura", organ: "sędzia i organ prowadzący rozgrywki", opis: "boisko nie nadaje się do gry — termin rezerwowy w środku tygodnia", zgoda: true }); // P95
    } else if (moj && pog.odbywa === true && (pog.naSztucznej || pog.opoznienie || pog.przerwy || (pog.kodBoiska && !/^(dobra|idealna|mokra)$/.test(pog.kodBoiska)))) {
      wiadomosc(s, `🌦 Warunki ${wMiejscowosci(kd.miasto)}: ${((t: string) => t.charAt(0).toLowerCase() + t.slice(1))(pog.opis ?? pog.nazwa)}.${pog.decyzja ? ` ${pog.decyzja}` : ""}${pog.przerwy ? ` Sędzia zarządził: ${pog.przerwy.join("; ")}.` : ""}${czyPilkaZimowa(pog) ? " Płyta pod śniegiem — sędzia zarządził grę piłką zimową." : ""}`);
    } else if (moj && pog.odbywa == null && pog.frek <= 0.72 && murawa === "naturalna" && szansa(0.32)) { // stare zapisy (pogoda bez generatora)
      wiadomosc(s, `❄️ Mecz przełożony z powodu aury (${pog.nazwa}) — naturalna murawa nie nadaje się do gry, termin rezerwowy w środku tygodnia.`);
      pog = { nazwa: "Termin rezerwowy", ikona: "🗓️", gole: 1, frek: 0.95, atut: 1 };
      zapiszPrzelozenie(s, { powod: "aura", organ: "sędzia i organ prowadzący rozgrywki", opis: `aura (${pog.nazwa})`, zgoda: true }); // P95
      s.zaleglosc = (s.zaleglosc ?? 0) + 1; // zaległy mecz spycha terminarz → kumulacja zmęczenia w kolejnej kolejce
    } else if (moj && mrozSnieg) {
      wiadomosc(s, murawa === "podgrzewana"
        ? `🔥 Podgrzewana murawa ${wMiejscowosci(kd.miasto)} — mimo aury (${pog.nazwa}) boisko gotowe, mecz się odbywa.`
        : murawa === "sztuczna"
        ? `🟩 Sztuczna murawa ${wMiejscowosci(kd.miasto)} — gracie mimo zimy (${pog.nazwa}).`
        : `🥶 Mimo aury (${pog.nazwa}) sędzia dopuścił naturalną murawę ${wMiejscowosci(kd.miasto)} do gry — ciężkie, zmrożone boisko.`); // SIL-055: wcześniej pusty komunikat
    }
    // Termin/pora meczu: przy reflektorach (oświetlenie + szczebel transmisyjny) mecz u siebie bywa wieczorną
    // transmisją — prime time podkręca atmosferę i daje premię TV; zimą najniższe klasy grają na orliku/w hali.
    let terminWieczorny = false;
    if (moj && kd.id === s.mojKlub && maOswietlenie(kd) && kd.poziom <= 4 && pog.nazwa !== "Termin rezerwowy" && (derbyNazwa ? szansa(0.6) : szansa(0.22))) terminWieczorny = true;
    if (moj && kd.id === s.mojKlub && !maOswietlenie(kd) && kd.poziom <= 3 && szansa(0.3)) wiadomosc(s, `🕒 Brak masztów oświetleniowych — mecz w terminie popołudniowym (transmisje wolą prime time). Rozważ inwestycję w oświetlenie.`);
    if (moj && kd.poziom >= 7 && mrozSnieg && pog.odbywa == null) wiadomosc(s, `🏟 Mecz przeniesiony na orlik/halę ${wMiejscowosci(kd.miasto)} — zimą najniższe klasy grają na sztucznej nawierzchni, bez przekładania.`);
    // łatka 2.1.19 (P86, P87): popyt zależny od ceny i kontekstu meczu; w ligach centralnych godzina ustalona przez nadawcę
    const godzTV = kd.poziom <= 3 ? (() => { try { const d = dataMeczuKolejki(s, liga.terminarz.length, r, kalendarzSzczebla(liga.nazwa, kd.poziom)); return { ...godzinaMeczu(s, kd.id, r, d), mies: d.getMonth() + 1 }; } catch { return undefined; } })() : undefined;
    const kontPopytu = { derby: !!derbyNazwa, pogoda: pog.frek, godz: godzTV?.godz };
    let widzowie = frekwencja(s, dom, gosc, bonusFrek, kontPopytu);
    if (godzTV) widzowie = Math.min(kd.pojemnosc, Math.round(widzowie * mnoznikGodzinyTV(kd.poziom, godzTV.godz, godzTV.mies)));
    if (profK.frekwencja !== 1) widzowie = Math.min(kd.pojemnosc, Math.round(widzowie * profK.frekwencja)); // łatka 1.9: mobilizacja kibiców (zgoda, sojusz, kosa)
    // Dobra passa gospodarza przyciąga kibiców (do +12% przy serii 4+), zła lekko zniechęca.
    { const se = kd.seria ?? 0; if (se > 0) widzowie = Math.round(widzowie * (1 + Math.min(0.12, se * 0.03))); else if (se <= -3) widzowie = Math.round(widzowie * 0.93); }
    // Zaufanie kibiców (mój klub): entuzjazm podbija frekwencję, zniechęcenie ją tnie (±15%).
    if (kd.id === s.mojKlub) {
      widzowie = Math.round(widzowie * (0.85 + (s.zaufanieKibicow ?? 60) / 100 * 0.3));
      // Duma z wychowanków: miejscowi ulubieńcy trybun w składzie ściągają dodatkowych kibiców (do +9%).
      const ulub = s.taktyka.sklad.filter((id) => ulubieniecTrybun(s, s.zawodnicy[id], kd.id)).length;
      if (ulub > 0) widzowie = Math.round(widzowie * (1 + Math.min(0.09, ulub * 0.03)));
      // Regionalny dzień meczowy: bliski rywal = większe zainteresowanie + kibice gości z dojazdu (poza formalnym derbym/zgodą).
      if (!derbyNazwa && !przyjaznNazwa) {
        const dG = odlegloscDrogowa(kd.miasto, s.kluby[gosc].miasto, kd.woj, s.kluby[gosc].woj);
        if (dG <= 70) widzowie = Math.round(widzowie * 1.08);
        else if (dG <= 150) widzowie = Math.round(widzowie * 1.04);
      }
      if (kd.trybunaImienia) widzowie = Math.round(widzowie * 1.02); // trybuna legendy — duma, komplet częściej
      if (kd.poziom >= 3 && kd.oswietlenie) widzowie = Math.round(widzowie * 1.02); // mecze pod światłami — więcej chętnych wieczorem
      if (terminWieczorny) widzowie = Math.round(widzowie * 1.03); // wieczorna transmisja prime time ściąga więcej widzów
      { const tv3 = transmisjaRegionalna(s, kd.id, gosc); if (tv3.frek > 1) { widzowie = Math.round(widzowie * tv3.frek); if (kd.id === s.mojKlub) { wplac(s, kd.id, tv3.premia, "tv"); wiadomosc(s, `📺 ${tv3.stacja} transmitowała mecz — premia za transmisję ${zl(tv3.premia)}, kamery ściągnęły kibiców.`); } } }
      widzowie = Math.round(widzowie * mnoznikKomfortu(kd.obiekty, mrozSnieg || /deszcz|ulew|burz/i.test(pog.nazwa)));
      // Budowy na stadionie: zamknięte sektory i mniej chętnych (hałas, brak parkingu, kolejki).
      const ut = utrudnieniaMeczu(s);
      if (ut.ograniczenie > 0 || ut.frekKara > 0) {
        widzowie = Math.min(Math.round(kd.pojemnosc * (1 - ut.ograniczenie)), Math.round(widzowie * (1 - ut.frekKara)));
        if (moj) wiadomosc(s, `🚧 Prace budowlane na stadionie: ${ut.ograniczenie ? `${Math.round(ut.ograniczenie * 100)}% miejsc wyłączonych, ` : ""}frekwencja niższa o ok. ${Math.round(ut.frekKara * 100)}%.`);
      }

    }
    // Zjazd kibiców z całego obozu zgód → derby/podwyższone ryzyko to praktycznie komplet, zgoda prawie komplet.
    // Łatka 1.3: od IV ligi w dół „komplet” na derbach/zgodzie liczony od skali szczebla, nie od pojemności dawnego stadionu
    // (IV-ligowa Unia na 10-tysięczniku miała ~8 tys. widzów na mecz; realnie derby IV ligi to 1–2 tys.)
    const sufitFrek = kd.poziom >= 5 ? widzowiePoziomu(s, kd.poziom) * (derbyNazwa ? 6 : 4) : Infinity;
    if (derbyNazwa) widzowie = Math.min(kd.pojemnosc, Math.max(widzowie, Math.round(Math.min(sufitFrek, kd.pojemnosc * 0.9))));
    else if (przyjaznNazwa) widzowie = Math.min(kd.pojemnosc, Math.max(widzowie, Math.round(Math.min(sufitFrek, kd.pojemnosc * 0.8))));
    // Kara ZPN: mecz u siebie przy pustych trybunach (zakaz po oprawach) — bez publiczności i wpływów z biletów.
    let zakazTeraz = false;
    if (kd.id === s.mojKlub && (s.zakazTrybun ?? 0) > 0) {
      zakazTeraz = true;
      widzowie = 0;
      s.zakazTrybun = (s.zakazTrybun ?? 0) - 1;
      wiadomosc(s, `🚷 Mecz przy pustych trybunach — kara ZPN za oprawy. Brak wpływów z biletów${(s.zakazTrybun ?? 0) > 0 ? `; pozostało takich meczów: ${s.zakazTrybun}` : ""}.`);
    }
    // Pogoda tnie frekwencję (sztorm/deszcz) — nawet na derbach.
    widzowie = Math.max(0, Math.round(widzowie * pog.frek));
    // Rekord frekwencji klubu (mecz u siebie) — tablica rekordów.
    widzowie = Math.min(widzowie, pojemnoscMeczowa(s, kd) || widzowie); // nie więcej niż pojemność obiektu (R102: także zastępczego)
    if (kd.id === s.mojKlub && widzowie > 0 && widzowie > (s.rekordy?.rekordFrekwencji?.widzowie ?? 0)) {
      const poprz = s.rekordy?.rekordFrekwencji?.widzowie ?? 0;
      s.rekordy = { ...(s.rekordy ?? {}), rekordFrekwencji: { sezon: s.sezon, widzowie, rywal: s.kluby[gosc].nazwa } };
      if (poprz > 0) wiadomosc(s, `📈 Rekord frekwencji klubu! ${widzowie.toLocaleString("pl")} widzów na meczu ${zKlubem(s.kluby[gosc].nazwa)} (poprzedni: ${poprz.toLocaleString("pl")}).`);
    }
    // Kibice gości (sektor gości): liczba wg renomy/bazy kibiców rywala i odległości (bliżej = więcej, derby = tłumnie),
    // ograniczona sektorem gości (~8% pojemności, 15% na derby) i wolnymi miejscami. Dolicza się do frekwencji i wpływów gospodarza.
    const kg = s.kluby[gosc];
    // sankcje: stadion bez publiczności / zamknięta trybuna gospodarzy (decyzje wojewody i Komisji Ligi)
    if (kd.sankcje?.stadionZamkniety && !zakazTeraz) { widzowie = 0; zakazTeraz = true; if (moj) wiadomosc(s, `🏛 Mecz na stadionie ${dopKlubu(kd.nazwa)} bez publiczności — decyzja wojewody po zadymie.`); }
    else if (kd.sankcje?.trybunaZamknieta) { widzowie = Math.round(widzowie * 0.65); if (moj) wiadomosc(s, `🚷 Trybuna z gniazdem dopingu ${kd.nazwa} zamknięta (kara Komisji Ligi) — ciszej na stadionie.`); }
    const sektorZamk = !!kd.sankcje?.sektorGosciZamkniety, zakazWyj = !!kg.sankcje?.zakazWyjazdowy;
    if (moj && (sektorZamk || zakazWyj)) wiadomosc(s, sektorZamk ? `🧱 Sektor gości na stadionie ${dopKlubu(kd.nazwa)} zamknięty decyzją wojewody — kibice ${dopKlubu(kg.nazwa)} zostają w domach.` : `🚫 Kibice ${dopKlubu(kg.nazwa)} mają zakaz wyjazdowy — sektor gości pusty.`);
    let gosci = 0;
    const mr = meczRelacji(s, kd, kg, profK); // łatka 1.10: wsparcie zgód gości na wyjeździe, sojusz (układ trójstronny)
    if (!zakazTeraz && !sektorZamk && !zakazWyj) {
      const dist = odlegloscDrogowa(kd.miasto, kg.miasto, kd.woj, kg.woj);
      const distMn = dist <= 0 ? 1 : Math.max(0.22, 1 - dist / 600);
      const baza = widzowiePoziomu(s, kd.poziom) * (0.04 + kg.renoma * 0.06) * distMn;
      gosci = Math.round(baza * (derbyNazwa ? 2.3 : przyjaznNazwa ? 1.4 : 1) * pog.frek * profK.goscie * mr.mnoznikGosci);
      // PZPN: min. 5% miejsc dla zorganizowanej grupy gości; łatka 1.9: przy zgodzie mieszane sektory — goście także na trybunach gospodarzy
      const sektor = Math.round(sektorGosci(s, kd, !!derbyNazwa).miejsca * (profK.mieszaneSektory ? 1.6 : 1));
      gosci = Math.max(0, Math.min(gosci, sektor, Math.max(0, kd.pojemnosc - widzowie)));
    }
    widzowie = Math.min(kd.pojemnosc, widzowie + gosci);
    // Głośny sektor gości lekko osłabia atut własnego boiska (do −8%).
    const atutGosci = 1 - Math.min(0.08, (gosci / Math.max(1, widzowie)) * 0.25);
    zuzyjSankcje(kd, kg); // ten mecz „odbywa" karę (zamknięty sektor / trybuna / zakaz wyjazdowy)
    // derby innych klubów też bywają gorące — sankcje działają w całym świecie gry (np. zakaz wyjazdowy rywala)
    // łatka 1.10: rozróby w meczach świata (deterministycznie: kosa, kategoria, frekwencja) — kary tylko za zdarzenia; wędrująca oprawa u gospodarza
    if (!moj) { rozrobySwiata(s, kd, kg, widzowie, gosci, !!derbyNazwa || profK.kategoria === 3); pokazWedrujaca(s, kd, kg, widzowie); uzgodnij(s, "kosztyMeczowe", "mecze-kolejki"); karyTrybunSwiata(s, kd, kg, widzowie, gosci, derbyNazwa ?? null); uzgodnij(s, "kary", "trybuny-swiat"); } // 2.1.25: pirotechnika w oprawach i akcje kibiców — kary jak w meczu gracza
    zapewnijTrybuny(s).licz.mecze++;
    const incLive = moj && s.meczLive?.koniec ? s.meczLive.incydenty : undefined;
    if (moj) { uzgodnij(s, "kosztyMeczowe", "mecz-przed"); // księga (1.4.2): wcześniejsze mecze kolejki (koszty meczowe klubów ligi — jak „mecze-kolejki”)
       const bus = wyjazdBusem(s, dom); if (bus) wiadomosc(s, bus); uzgodnij(s, "wyjazdy", "bus"); } // wyjazd PRZED meczem: zmęczenie podróżą liczy się w meczu (generatorZywegoSwiata/podroz)
    const dD = druz(dom, gosc), dG = druz(gosc, dom); // mecze tła: model meczu na żywo (engine/silnikSymulacja — ustawienie „silnik tła”), inaczej szybki model kolejki
    // 2.1.19 (zgłoszenie sesji 2 P45/P47): mecz gracza nieoglądany na żywo — modelem meczu na żywo w tle (asystent robi zmiany,
    // trening, przygotowanie, motywacja i taktyka jak w meczu symulowanym; rozkład wyników wyrównany: kalibracja.asystentNaZywo)
    const w = bezWypozyczonychWMeczu(s, dom, gosc, () => (moj ? (live ? null : meczGraczaModelemNaZywo(s, dD, dG, { domAtut: atutBoiska(widzowie, kd.pojemnosc, !!derbyNazwa) * pog.atut * atutGosci, derby: !!derbyNazwa })) : meczTlaModelemNaZywo(s, liga === mojaL, dD, dG, { domAtut: atutBoiska(widzowie, kd.pojemnosc, !!derbyNazwa) * atutGosci, derby: !!derbyNazwa })) ?? zagrajMecz(s, dD, dG, moj, { domAtut: atutBoiska(widzowie, kd.pojemnosc, !!derbyNazwa) * pog.atut * atutGosci, derby: !!derbyNazwa, mojTrening: moj ? s.trening : undefined, mojaStrona: moj ? (dom === s.mojKlub ? "dom" : "gosc") : undefined, pogoda: pog.gole, boisko: pog.kontuzje, kompakt: !moj })); // P79: wypożyczeni z klauzulą nie grają (ani z ławki) przeciw klubowi macierzystemu
    if (!moj) { const prz = przerwanieMeczu(liga.poziom, w.gd, w.gg); if (prz) { w.gd = prz.gd; w.gg = prz.gg; w.walkower = true; } } // rzadko: mecz przerwany (modelWyniku)
    if (liga === mojaL) zapiszWidzow(s, dom, gosc, widzowie); // statystyki ligowe: frekwencja ligi gracza (engine/statystykiLigowe)
    poMeczuAI(s, dom, dD.sklad, w.gd, w.gg); poMeczuAI(s, gosc, dG.sklad, w.gg, w.gd); // engine/rownowaga: morale i forma klubów AI jak u gracza (klub gracza — po_meczu/tydzien)
    for (const t of poMeczuKibicow(s, dom, gosc, w.gd, w.gg, profK)) wiadomosc(s, t); // łatka 1.9: liczniki relacji; klub gracza — nastrój trybun po meczu z kosą (oba tryby)
    atmosferaMeczuAI(s, dom, gosc, dD.sklad, { derby: !!derbyNazwa && !zakazTeraz, przyjazn: !!przyjaznNazwa, widzowie, los: Math.random }); // łatka 1.10: derby, zgody, wieczorne transmisje klubów AI (rownowaga/kalendarzAI.ts)
    if (moj && !live) przerwaWSzatni(s, [dD.sklad, dG.sklad]); // engine/rownowaga: szybki model bez przerwy — jak model na żywo (mecze tła ligi gracza)
    if (moj) {
      poMeczu(s, w, derbyNazwa ?? null);
      if (pog.zmeczenie) for (const id of skladMoj) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(30, z.kondycja - pog.zmeczenie); } // upał / ciężkie boisko (generator pogody)
      if (w.kara) ksieguj(s, s.mojKlub, -w.kara, "kary"); // punkt 41: kary za kartki (Wynik.kara) w „kary”, żeby „premie” meczu = premie z raportu meczu
      uzgodnij(s, "premie", "mecz-silnik"); // księga (1.4.2): premie kontraktowe za gole (silnik meczu) i drobne kary za kartki — wcześniej „Pozostałe”
      { // łatka 1.9: kategoria meczu, służby (ludzie świata), wspólny doping i transparent przyjaźni; gwizdy za transfer do klubu z kosą
        const zab = w.dom === s.mojKlub && widzowie > 0 ? planZabezpieczenia(s, kd, widzowie, !!derbyNazwa || profK.kategoria === 3, kg) : undefined;
        for (const t of wiadomosciPrzedMeczem(s, dom, gosc, profK, { widzowie, gosci, policja: zab?.policja, stewardzi: zab?.ochroniarze })) wiadomosc(s, t);
        // łatka 1.10: służby wg ustawy (porządkowa/informacyjna, prewencja, konwój) i relacje na trybunach (zgody na wyjeździe, sojusz)
        const sl = widzowie > 0 ? planSluzb(s, kd, kg, widzowie, gosci, !!derbyNazwa || profK.kategoria === 3) : undefined;
        if (sl && w.dom === s.mojKlub && sl.podwyzszoneRyzyko) wiadomosc(s, `🛡 ${opisSluzb(sl)}`);
        const tr = opisMeczuRelacji(kd, kg, mr, gosci); if (tr && widzowie > 0) wiadomosc(s, tr);
        zapewnijTrybuny(s).ostatniMecz = { sezon: s.sezon, kolejka: s.kolejka, dom: kd.nazwa, gosc: kg.nazwa, kategoria: profK.kategoria, widzowie, gosci, atmosfera: profK.atmosfera, wsparcie: mr.wsparcie, sojusz: mr.sojusz, sluzby: sl, incydenty: 0, kary: 0 };
        if (widzowie > 0) for (const t of gwizdyZaTransfer(s, dom, gosc, [...dD.sklad, ...dG.sklad])) wiadomosc(s, t);
      }
      if (w.dom === s.mojKlub) for (const t of rozliczBezpieczenstwo(s, kd, kg, widzowie, !!derbyNazwa || profK.kategoria === 3, incLive)) wiadomosc(s, t);
      else for (const t of rozliczWyjazd(s, kd, s.kluby[s.mojKlub], gosci, !!derbyNazwa)) wiadomosc(s, t);
      uzgodnij(s, "kosztyMeczowe", "ochrona"); // nasi kibice w klatce gości
      // oprawy (kilka na derbach / zgodach / wielkich meczach; każda inna, nigdy się nie powtarza)
      if (!incLive && widzowie > 0) {
        const zg = zgodaKibicow(s, kd, kg);
        for (const p of planOpraw(s, kd, kg, { derby: derbyNazwa ?? null, zgoda: zg, gosci, silaD: kulturaTrybun(s, kd).pirotechnika, silaG: kulturaTrybun(s, kg).pirotechnika })) {
          const kl = p.sektor === "gospodarzy" ? kd : kg;
          const kara = p.o.pirotechnika ? karaZaOprawe(s, kd, kg, kl, p.min, przerwaPokazu(p.o)) : 0; // łatka 1.10: pirotechnika = kara (zdarzenie w rejestrze, recydywa)
          wiadomosc(s, `🎆 ${p.min >= 46 ? "Po przerwie — " : ""}Oprawa kibiców ${dopKlubu(kl.nazwa)}: ${p.o.opis}${p.o.pirotechnika ? " Odpalający zamaskowani — nikogo nie zidentyfikowano." : ""}${przerwaPokazu(p.o) ? ` Dym zasłonił boisko — przerwa w grze: ${przerwaPokazu(p.o)} min.` : ""}${kara ? ` Kara (${organDyscyplinarny(kd.poziom)}) dla ${dopKlubu(kl.nazwa)}: ${zl(kara)}.` : ""}`);
        }
      }
      if (!incLive && gosci > 0 && (derbyNazwa || w.gosc === s.mojKlub)) { const t = dojazdKibicow(s, kg, kd, gosci, !!derbyNazwa); if (t) wiadomosc(s, t); }
      if (!incLive && widzowie > 0) { // zgody i obóz na trybunach
        const wd = wsparcieKibicow(s, kd, kd.miasto, !!derbyNazwa, kg), wg = gosci > 0 ? wsparcieKibicow(s, kg, kd.miasto, !!derbyNazwa, kd).filter((k) => !mr.wsparcie.includes(k.nazwa)) : []; // łatka 1.10: wsparcie zgód gości opisuje opisMeczuRelacji
        if (wd.length || wg.length) wiadomosc(s, `🤝 Wsparcie na trybunach: ${wd.length ? `${zKlubem(kd.nazwa)} — ${wd.slice(0, 5).map((k) => k.nazwa).join(", ")}` : ""}${wd.length && wg.length ? "; " : ""}${wg.length ? `w klatce ${zKlubem(kg.nazwa)} — ${wg.slice(0, 5).map((k) => k.nazwa).join(", ")}` : ""}.`);
      }
      // kibice z charakterem (gdy mecz nie był oglądany na żywo — wtedy akcje były w relacji)
      if (!incLive && widzowie > 0) for (const a of akcjeKibicow(s, kd, kg, !!derbyNazwa, !!derbyNazwa || profK.kategoria === 3, gosci)) {
        const winny = a.sektor === "gospodarzy" ? kd : kg; // każdy odpowiada za swoich kibiców
        const kara = karaZaAkcje(kd, a), szk = szkodyZaAkcje(kd, a);
        if (kara + szk) { winny.kasa = Math.max(0, winny.kasa - kara - szk); zarejestrujAkcje(s, kd, kg, winny, a.sektor === "gospodarzy" ? "gospodarzy" : "gosci", a.min, kara, szk); }
        if (winny.id !== s.mojKlub && !derbyNazwa && !a.kara && !a.szkody) continue; // u innych tylko ważniejsze wieści
        wiadomosc(s, `${a.tekst}${a.zatrzymani ? ` Policja zatrzymała ${a.zatrzymani} os.` : ""}${kara ? ` Kara dla ${dopKlubu(winny.nazwa)}: ${zl(kara)}.` : ""}${szk ? ` Rachunek za zniszczenia dla ${dopKlubu(winny.nazwa)}: ${zl(szk)}.` : ""}`);
      }
      // zamknięty sektor gości bez decyzji służb — kara licencyjna (jak w realiach Ekstraklasy)
      if (w.dom === s.mojKlub && sektorGosci(s, kd, !!derbyNazwa).zamkniety && kd.poziom <= 4) { const k = [250000, 80000, 30000, 12000][kd.poziom - 1]; wplac(s, kd.id, -k, "kary"); karaZaSektorGosci(s, kd, kg, k); wiadomosc(s, `⚖️ Komisja Licencyjna: zamknięty sektor gości (wymóg PZPN — min. 5% miejsc) — kara ${zl(k)}.`); }
      { const T = zapewnijTrybuny(s), m = `${kd.id}|${kg.id}`, om = T.ostatniMecz; // łatka 1.10: bilans trybun meczu (widok w obu karierach)
        if (om && om.sezon === s.sezon && om.kolejka === s.kolejka) { const ids = new Set(T.zdarzenia.filter((z) => z.mecz === m && z.sezon === s.sezon && z.kolejka === s.kolejka).map((z) => z.id)); om.incydenty = ids.size; om.kary = T.kary.filter((k) => ids.has(k.zdarzenie)).reduce((a, k) => a + k.kwota, 0); } }
      if (pog.gole < 1) wiadomosc(s, `${pog.ikona} ${pog.nazwa} ${wMiejscowosci(kd.miasto)} — trudne warunki do gry${pog.frek < 0.9 ? ", część kibiców została w domach" : ""}.`);
      if (terminWieczorny && !zakazTeraz) {
        const premia = Math.round((widzowiePoziomu(s, kd.poziom) * 4) / 500) * 500;
        wplac(s, kd.id, premia, "tv");
        wiadomosc(s, `📺 Wieczorna transmisja pod światłami — prime time — ${kd.stadion}. Premia telewizyjna ${zl(premia)}, atmosfera jak na wielkim meczu.`);
        for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, z.morale + 1); }
      }
      if (derbyNazwa) {
        wiadomosc(s, `⚔ ${derbyNazwa}${/podwyższonego ryzyka/i.test(derbyNazwa) ? "" : " — mecz podwyższonego ryzyka"}! Na trybunach ${widzowie.toLocaleString("pl")} kibiców.`);
        if (w.dom === s.mojKlub && !zakazTeraz) { // oprawa u siebie podkręca drużynę
          wiadomosc(s, wybierz([`🎆 Kibice przygotowali wielką oprawę na ${derbyNazwa} — sektory buzują, drużyna niesiona dopingiem!`, `🔥 Race, flagi i gardłowy doping na ${derbyNazwa} — nasz stadion to dziś kocioł!`]));
          for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, z.morale + 2); }
          // incydenty (race, zadymy) rozlicza teraz moduł bezpieczeństwa — zależnie od firmy ochroniarskiej i obsady
        }
      }
      else if (przyjaznNazwa) {
        wiadomosc(s, `🤝 ${przyjaznNazwa} — świetna atmosfera, ${widzowie.toLocaleString("pl")} kibiców obu drużyn na trybunach.`);
        for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; z.morale = Math.min(100, z.morale + 2); }
      }
      s.ostatnieOceny = (live ? (live.dom.klubId === s.mojKlub ? live.dom.zagrali : live.gosc.zagrali) : [...s.taktyka.sklad, ...(w.zdarzenia ?? []).filter((e) => e.typ === "zmiana" && e.klubId === s.mojKlub && !s.taktyka.sklad.includes(e.zawodnikId)).map((e) => e.zawodnikId)]).map((id) => ({ id, ocena: s.zawodnicy[id]?.ocenaMeczu ?? 0 })); /* 2.0.3: mecz na żywo — wszyscy, którzy zagrali (protokół); inaczej XI + rezerwowi, którzy weszli */ w.oceny = s.ostatnieOceny.map((o) => ({ ...o, ocena: Math.round(o.ocena * 10) / 10 }));
      // P47 (2.1.22, sesja 2): składy obu drużyn i widzowie do protokołu meczu (engine/protokolMeczu) — sim i na żywo
      w.sklady = live ? { dom: { xi: [...live.dom.start], lawka: [...new Set([...live.dom.lawka, ...live.dom.zagrali.filter((id) => !live.dom.start.includes(id))])] }, gosc: { xi: [...live.gosc.start], lawka: [...new Set([...live.gosc.lawka, ...live.gosc.zagrali.filter((id) => !live.gosc.start.includes(id))])] } }
        : { dom: { xi: [...dD.sklad] }, gosc: { xi: [...dG.sklad] } }; w.widzowie = widzowie;
      w.lawkaSztab = { dom: osobyFunkcyjne(s, w.dom), gosc: osobyFunkcyjne(s, w.gosc) }; // P47 (2.1.26): osoby funkcyjne na ławce w dniu meczu
      uzgodnij(s, "kary", "mecz-sankcje"); // księga (1.4.2): kary Komisji Ligi za oprawy/pirotechnikę i rachunki za zniszczenia kibiców — wcześniej „Pozostałe”
      po_meczu(s, w.dom === s.mojKlub, w.gd, w.gg, w.dom, w.gosc);
      uzgodnij(s, "premie", "po-meczu");
      generujKonferencje(s, w.dom === s.mojKlub ? w.gd : w.gg, w.dom === s.mojKlub ? w.gg : w.gd, !!derbyNazwa, w);
      // Reakcja mediów na głośny wynik.
      { const uS = w.dom === s.mojKlub, moje = uS ? w.gd : w.gg, ich = uS ? w.gg : w.gd, m = moje - ich;
        if (m >= 3) wiadomosc(s, wybierz([`📰 „${s.kluby[s.mojKlub].nazwa} w gazowym tempie!” — prasa chwali ${moje}:${ich}.`, `📰 Media: „Pokaz siły — ${moje}:${ich}. Kibice zachwyceni.”`]));
        else if (m <= -3) wiadomosc(s, wybierz([`📰 Prasa bezlitosna po ${moje}:${ich}: „Gdzie był ten zespół?”`, `📰 Media: „Blamaż — ${moje}:${ich}. Trener pod presją.”`]));
        else if (derbyNazwa && m > 0) wiadomosc(s, `📰 „Derby nasze! ${s.kluby[s.mojKlub].nazwa} górą” — media świętują z kibicami.`); }
      // Kibice gości (sektor gości) — poza derbami/zgodami (te mają własne komunikaty).
      if (!derbyNazwa && !przyjaznNazwa && gosci >= 200) {
        if (w.dom === s.mojKlub) wiadomosc(s, `🎟 Sektor gości wypełniony — ${gosci.toLocaleString("pl")} kibiców ${dopKlubu(kg.nazwa)} na naszym stadionie.`);
        else wiadomosc(s, `🚍 Nasz wyjazdowy sektor: ${gosci.toLocaleString("pl")} kibiców pojechało ${doMiejscowosci(kd.miasto)}.`);
      }
      // Wyjazd: koszt transportu i zmęczenie wg odległości.
      if (w.gosc === s.mojKlub) {
        const dist = odlegloscDrogowa(s.kluby[s.mojKlub].miasto, kd.miasto, s.kluby[s.mojKlub].woj, kd.woj);
        // koszt busa niższych lig liczy już wyjazdBusem — tu tylko kluby zawodowe (autokar/samolot, hotel)
        const koszt = s.kluby[s.mojKlub].poziom <= 2 ? Math.round(dist * (6 + s.kluby[s.mojKlub].poziom * 0.5) / 10) * 10 : 0;
        wplac(s, s.mojKlub, -koszt, "wyjazdy");
        if (dist > 160) for (const id of s.taktyka.sklad) { const z = s.zawodnicy[id]; if (z) z.kondycja = Math.max(30, z.kondycja - Math.min(6, (dist - 160) / 40)); }
        // Amator (V liga i niżej): daleki wyjazd potrafi przewyższyć tygodniowe wpływy — klub ratuje się zrzutką kibiców / dopłatą gminy.
        const amator = s.kluby[s.mojKlub].poziom >= 6;
        const kosztTransportu = koszt || (s.kluby[s.mojKlub].poziom > 2 ? kosztBusa(s.kluby[s.mojKlub].poziom, dist) : 0); // SIL-056: bus niższych lig (pobrany w wyjazdBusem) — do zrzutki i komunikatów
        if (amator && dist > 130 && szansa(0.5)) {
          const wsparcie = Math.round(kosztTransportu * los(0.3, 0.6) / 10) * 10;
          wplac(s, s.mojKlub, wsparcie, "wyjazdy");
          wiadomosc(s, `🧾 Daleki wyjazd ${doMiejscowosci(kd.miasto)} (${dist} km): zrzutka kibiców / dopłata gminy pokryła ${zl(wsparcie)} z transportu (koszt ${zl(kosztTransportu)}).`);
        } else if (dist > 220 && s.kluby[s.mojKlub].poziom <= 2) wiadomosc(s, `🚌 Daleki wyjazd ${doMiejscowosci(kd.miasto)} (${dist} km) — koszt ${zl(kosztTransportu)}, drużyna wróciła zmęczona.`);
        if (amator && s.kluby[s.mojKlub].kasa < 0) wiadomosc(s, `💸 Kasa na minusie po wyjeździe ${doMiejscowosci(kd.miasto)} — w niższych ligach każdy daleki mecz to realny wydatek.`);
      }
      // Rekord: największa wygrana (margines, remis-break wyższym wynikiem).
      { const uS = w.dom === s.mojKlub, moje = uS ? w.gd : w.gg, ich = uS ? w.gg : w.gd;
        if (moje > ich) {
          const rek = s.rekordy?.najwieksza;
          const pm = rek ? (() => { const [a, b] = rek.wynik.split(":").map(Number); return [a - b, a] as [number, number]; })() : [-1, -1];
          if (!rek || moje - ich > pm[0] || (moje - ich === pm[0] && moje > pm[1])) {
            s.rekordy = { ...(s.rekordy ?? {}), najwieksza: { sezon: s.sezon, wynik: `${moje}:${ich}`, rywal: s.kluby[uS ? w.gosc : w.dom].nazwa, uSiebie: uS } };
          }
        } }
    }
    wplac(s, kd.id, przychodObiektow(kd.id === s.mojKlub ? { ...kd.obiekty, sklep: 0 } : kd.obiekty, widzowie), "dzienMeczowy"); // klub gracza: pamiątki liczy sklep kibica (stoisko w dniu meczu)
    if (kd.id === s.mojKlub) etap(s, "sklep", () => { try { const db = !!derbyNazwa && /Derby/.test(derbyNazwa); meczSklepuKibica(s, widzowie, db); if (db && w.gd > w.gg) poDerbach(s, true); } catch { /* sklep kibica */ } }, "sklep-mecz");
    if (kd.id === s.mojKlub) etap(s, "sponsorzy", () => { try { meczDomowySponsorow(s, widzowie, !!derbyNazwa, false); } catch { /* generatorSponsorow */ } }, "sponsorzy-mecz");
    // B3: wpływ z bramki — klub gracza wg ceny biletu, z wyłączeniem posiadaczy karnetów (zapłacili z góry na start sezonu).
    { const mojG = kd.id === s.mojKlub;
      const cena = mojG ? (s.cenaBiletu ?? 1) : 1;
      const karnH = mojG ? Math.round((s.karnety ?? 0) * kd.pojemnosc) : 0;
      const bramka = Math.max(0, widzowie - karnH);
      wplac(s, kd.id, bramka * BILET[kd.poziom - 1] * cena * sprzedazBiletow(1000, cena, kontPopytu).mnoznikPrzychodu, "bilety"); // 2.1.19 P86: strefy cenowe
      if (mojG) { const f = s.frekwencjaSezonu?.sezon === s.sezon && s.frekwencjaSezonu.klubId === kd.id ? s.frekwencjaSezonu : (s.frekwencjaSezonu = { sezon: s.sezon, klubId: kd.id, suma: 0, mecze: 0 }); f.suma += widzowie; f.mecze++; } }
    // Dzień meczowy: loże VIP/hospitality + catering (gospodarz).
    const dm = przychodDniaMeczowego(kd, widzowie, !!derbyNazwa || !!przyjaznNazwa);
    // SIL-091: w klubie gracza od IV ligi w dół gastronomię (bufet/grill) liczy tydzienRealiow z tej frekwencji — bez dublowania
    if (kd.id === s.mojKlub && kd.poziom >= 5) { dm.razem -= dm.catering; dm.catering = 0; s.widzowieOstatniDom = { sezon: s.sezon, kolejka: s.kolejka, widzowie }; }
    else if (kd.id !== s.mojKlub) { dm.razem = 0; } // Audyt 2026: klub AI ma catering i loże w planie budżetu (rozliczKolejkeAI: stale.catering) — bez dublowania wpływu
    wplac(s, kd.id, dm.razem, "dzienMeczowy");
    if (moj && w.dom === s.mojKlub && kd.poziom <= 4 && dm.razem > 0) {
      wiadomosc(s, `💺 Dzień meczowy: loże VIP ${zl(dm.vip)} + catering ${zl(dm.catering)} = ${zl(dm.razem)} przy ${widzowie.toLocaleString("pl")} widzach.`);
    }
    return w;
}

export function trenerzyWTrakcie(s: StanGry) {
  try { tydzienTymczasowych(s); tydzienTozsamosci(s); } catch (e) { if (typeof console !== "undefined") console.warn("karuzelaTrenerska:", e); } // punkt 43: tymczasowi (licencje, 60 dni) i zmiany stylu rywali
  const mL = mojaLiga(s);
  // sesja 6 (2.1.21, MODEL): limit 2 zwolnień na kolejkę liczony na ligę (wcześniej na cały świat — Ekstraklasa ~6 zmian/sezon wobec
  // ~14 w rzeczywistości; scripts/ekonomia-rownowaga/trenerzyDziesiec.ts), strefa dolne 35% tabeli, rozczarowanie ≥ 4 miejsca; przerwy — karuzelaTrenerska/przeglad
  for (const liga of s.ligi) {
    let zwolnien = 0; // limit na kolejkę w lidze, by nie zasypać wiadomości
    const total = liga.terminarz.length || 30;
    const frac = s.kolejka / total;
    if (frac < 0.34 || frac > 0.95) continue; // nie na starcie i nie tuż przed końcem
    const tab = tabelaLigi(s, liga);
    const n = tab.length;
    if (n < 6) continue;
    // sesja 6 (MODEL): przerwa zimowa — po rundzie jesiennej zarząd ocenia trenera (przegladTrenerowLigi)
    if ((s.kolejka - 1) / total < 0.5 && frac >= 0.5) { przegladTrenerowLigi(s, liga, tab.map((w) => w.klubId), "zima", (id) => jestKlubemCzekajacegoCzlowieka(s, id)); continue; }
    // oczekiwana pozycja wg renomy (najmocniejszy = 1.)
    const wgRenomy = [...liga.kluby].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
    const oczek = new Map(wgRenomy.map((id, i) => [id, i + 1]));
    const strefaSpadku = Math.max(2, Math.round(n * 0.35)); // dolne 35% (MODEL, sesja 6)
    for (let pos = n - strefaSpadku; pos < n; pos++) {
      const kid = tab[pos]?.klubId;
      if (!kid || kid === s.mojKlub || jestKlubemCzekajacegoCzlowieka(s, kid)) continue; // hot-seat: człowieka nie zwalnia AI
      const klub = s.kluby[kid];
      if (!klub) continue;
      const rank = pos + 1;
      const rozczarowanie = rank - (oczek.get(kid) ?? rank); // dodatnie = gorzej niż oczekiwano
      if (rozczarowanie < 4) continue; // słaby, ale mniej-więcej zgodnie z rangą — trener zostaje (MODEL, sesja 6: próg 4 — ~7 zmian w trakcie rundy)
      // świeżo zatrudniony dostaje czas
      if (klub.trenerOd != null && klub.trenerOd >= s.sezon && frac < 0.6) continue;
      const szansaZwol = (0.04 + Math.min(0.12, rozczarowanie * 0.02)) * mnoznikZwolnieniaStylu(s, klub.id) * mnoznikPoziomuZwolnien(klub.poziom); // im większe rozczarowanie, tym bardziej gorąca posada; P40: trener wbrew stylowi klubu — krótsza cierpliwość
      if (!szansa(szansaZwol)) continue;
      // punkt 43 (#18): okres tymczasowy (asystent, trener rezerw / U-19…) z realiami licencyjnymi albo od razu następca
      const tekst = zwolnienieAI(s, klub, rank);
      zwolnien++;
      // wiadomość tylko dla Twojej ligi i czołowych szczebli (reszta cicho, by nie spamować)
      if (liga === mL || klub.poziom <= 2) wiadomosc(s, tekst);
      if (zwolnien >= 2) break; // maks. 2 zwolnienia na kolejkę w lidze
    }
  }
}

function autoSkladAI(s: StanGry, klubId: string, rywalId?: string) {
  // AI też ma nieobecności amatorów (prosto: losowo wypada jeden-dwóch)
  const poziom = s.kluby[klubId].poziom;
  // Rezerwy: dołóż do puli powołanych z pierwszego zespołu (przepis PZPN), zanim wybierzemy XI.
  const kk = s.kluby[klubId];
  const powolani = kk.rezerwaDla && zespolyKlubu(s, klubId).length > 1
    ? powolaniaAI(s, klubId, new Set(zespolyKlubu(s, klubId).filter((z) => nrZespolu(z) < nrZespolu(kk)).flatMap((z) => s.ostatnieSklady?.[z.id] ?? [])))
    : undefined;
  let sklad = bezWypozyczonychOdRywala(s, klubId, rywalId, () => skladKlubuAI(s, klubId, formacjaAI(klubId, s, rywalId), powolani)); // P79: klauzula umowy wypożyczenia // sesja 6: rdzeń oceny asystenta (jeden mechanizm z AUTO gracza)
  if (!sklad.some((id) => s.zawodnicy[id]?.poz === "BR")) { // brak dostępnego bramkarza: zmiennik z innego zespołu klubu (IX/140)
    const br = bramkarzZInnegoZespolu(s, klubId, new Set(zespolyKlubu(s, klubId).filter((z) => z.id !== klubId).flatMap((z) => s.ostatnieSklady?.[z.id] ?? [])));
    if (br && s.zawodnicy[br].klubId !== s.mojKlub) { s.niedostepni[br] = `powołany do ${dopKlubu(kk.nazwa)}`; sklad = [br, ...sklad.slice(1)]; }
  }
  if (kk.rezerwaDla || kk.rezerwaId) {
    (s.ostatnieSklady ??= {})[klubId] = [...sklad];
  }
  if (poziom >= 7 && szansa(0.5)) {
    const kadra = [...s.kluby[klubId].zawodnicy, ...(powolani ?? [])].filter((id) => !sklad.includes(id) && dostepny(s, s.zawodnicy[id]));
    const ile = losInt(1, 2);
    // SIL-057: zastępca tej samej formacji (i młodzieżowiec za młodzieżowca — wymóg regulaminu), najlepszy dostępny
    for (let i = 0; i < ile && kadra.length; i++) {
      const slot = losInt(1, Math.min(10, sklad.length - 1)); const wyp = s.zawodnicy[sklad[slot]]; if (!wyp) continue;
      const mlody = liczySieJakoMlodziezowiec(wyp, poziom, s.sciezka);
      const ocen = (id: string) => { const z = s.zawodnicy[id]; return (z.poz === wyp.poz ? 100 : 0) + (mlody && liczySieJakoMlodziezowiec(z, poziom, s.sciezka) ? 200 : 0) + z.umiej; };
      let best = 0; for (let j = 1; j < kadra.length; j++) if (ocen(kadra[j]) > ocen(kadra[best])) best = j;
      sklad[slot] = kadra.splice(best, 1)[0];
    }
  }
  return sklad;
}

function po_meczu(s: StanGry, uSiebie: boolean, gd: number, gg: number, dom: string, gosc: string) {
  const moje = uSiebie ? gd : gg;
  const ich = uSiebie ? gg : gd;
  const rywal = s.kluby[uSiebie ? gosc : dom];
  const wynik = moje > ich ? "wygrana" : moje < ich ? "porażka" : "remis";
  wpiszMeczTrenera(s, moje, ich);
  // Audyt 2026: walkower nie przechodzi przez poMeczu → bez wpisu w archiwum rekordy kariery („Mecze 1”) rozjeżdżały się z bilansem („Mecze 4”)
  { const a = (s.archiwumMeczow ??= []); const ost = a[a.length - 1];
    if (!ost || ost.sezon !== s.sezon || ost.kolejka !== s.kolejka || ost.rywal !== rywal.nazwa) { a.push({ sezon: s.sezon, kolejka: s.kolejka, rywal: rywal.nazwa, dom: uSiebie, my: moje, oni: ich, strzelcy: [] }); if (a.length > 600) s.archiwumMeczow = a.slice(-600); } }
  // Mały, natychmiastowy odruch zarządu (dla odczucia). Główna ocena = miejsce w tabeli (ocenZarzad w tydzien()).
  const upset = rywal.renoma > s.kluby[s.mojKlub].renoma + 0.1 ? 1.6 : 1;
  const zmiana = moje > ich ? 1.5 * upset : moje < ich ? -1.2 : 0.2;
  s.zarzad = Math.max(0, Math.min(100, s.zarzad + zmiana));
  for (const id of s.taktyka.sklad) {
    const z = s.zawodnicy[id];
    // forma po meczu wraca ku zeru (×0,8): bez tego seria porażek spychała całą XI do −5 (a seria zwycięstw do +5) i wynik
    // napędzał sam siebie — gracz bez decyzji spadał na dno i był zwalniany, a mocny klub odjeżdżał lidze (kluby AI tej pętli nie mają)
    z.forma = Math.max(-5, Math.min(5, z.forma * 0.8 + (moje > ich ? 0.8 : moje < ich ? -0.8 : 0) + los(-0.8, 0.8)));
  }
  wiadomosc(s, `${wynik[0].toUpperCase()}${wynik.slice(1)} ${moje}:${ich} ${zKlubem(rywal.nazwa)} (${uSiebie ? "dom" : "wyjazd"}).`);
}

/** Pozycja, do której zmierza zaufanie zarządu, wg miejsca w tabeli względem celu sezonu (0–100). */
function zasluzoneZaufanie(s: StanGry): number {
  const liga = mojaLiga(s);
  const tab = tabelaLigi(s, liga);
  const n = tab.length;
  const poz = tab.findIndex((w) => w.klubId === s.mojKlub) + 1;
  if (poz === 0) return s.zarzad;
  const poziom = s.kluby[s.mojKlub].poziom;
  const st = strefyTabeli(s, poziom, n);
  const promo = poziom > 1 ? st.awans + (st.barazA ? 1 : 0) : 2; // awans bezpośredni lub przez baraże (PZPN)
  const spadkowcy = st.spadek;
  const nadSpadkiem = n - spadkowcy;
  if (s.cel === CEL_PUCHARY) return poz <= 4 ? 85 : poz <= 6 ? 60 : poz <= n / 2 ? 45 : 28;
  if (s.cel === "Awans") return poz <= promo ? 85 : poz <= promo + 2 ? 60 : poz <= n / 2 ? 45 : 28;
  if (s.cel === "Górna połowa tabeli") return poz <= n / 2 ? 75 : poz <= n / 2 + 2 ? 52 : poz <= nadSpadkiem ? 40 : 25;
  const px = progCeluMiejsca(s.cel); // najniższa klasa: „Miejsce w pierwszej ósemce”
  if (px) return poz <= Math.ceil(n / 2) ? 80 : poz <= px ? 68 : poz <= px + 2 ? 46 : 30;
  // Utrzymanie
  return poz <= n / 2 ? 82 : poz <= nadSpadkiem ? 62 : poz === nadSpadkiem + 1 ? 38 : 24;
}

/** Pensje, sponsor, trening, regeneracja, kontuzje, oferty. */
/** Realna liczba treningów w tygodniu wg poziomu: Ekstraklasa/I liga codziennie (~6), B/C klasa ~2 + mecz. */
export function treningiWTygodniu(poziom: number): number {
  return [6, 6, 5, 4, 4, 3, 3, 2, 2][Math.min(8, Math.max(0, poziom - 1))];
}
/** Dozwolony zakres treningów w tygodniu (możesz trenować nieco rzadziej/częściej niż standard poziomu). */
export function zakresTreningow(poziom: number): [number, number] {
  const d = treningiWTygodniu(poziom);
  return [Math.max(1, d - 1), Math.min(7, d + 2)];
}
/** Wybrana liczba treningów Twojego klubu (domyślnie standard poziomu). */
export function treningiMoje(s: StanGry): number {
  const d = treningiWTygodniu(s.kluby[s.mojKlub].poziom);
  return s.treningiTydzien ?? d;
}
/** Mnożnik rozwoju z częstotliwości treningów (więcej treningów = szybszy progres). */
function treningMn(freq: number): number {
  return 0.4 + freq * 0.12; // 6 treningów ≈ 1.12, 2 treningi ≈ 0.64
}

// Przychody z praw TV/transmisji na sezon wg szczebla (tylko ligi profesjonalne; niżej amatorzy bez TV).
// (PRAWA_TV — generatorFinansow/stawki.ts)

// Prawa TV: podział puli wg szczebla — jedna funkcja dla AI i gracza (finanseRealia/prawaMedialne.ts, łatka 2.1.19 P84).
function tvEkstraklasy(s: StanGry): Map<string, number> {
  const out = new Map<string, number>(); for (const x of podzialPuliTV(s, 1)) out.set(x.klubId, x.razem); return out;
}

/** SIL-003: wpływy (sponsor, TV) i pensje klubu AI za jedną kolejkę jego ligi — wołane z tydzien() i przy dograwaniu
 *  kolejek dłuższych lig w nowySezon (dzięki temu każdy klub dostaje i płaci dokładnie roczną kwotę). */
function finanseKolejkiAI(s: StanGry, k: Klub, kolejek: number, tvE: Map<string, number>, bezMeczu = false) {
  if (k.id === s.mojKlub) { // P92 (2.1.18): klub postaci w karierze zawodnika — ten sam hamulec akumulacji co kluby AI (dotąd bez limitu: 2× budżetu po 5 sezonach)
    if (s.karieraZawodnika && !bezMeczu) { const c = hamulecNadwyzki(k, Math.max(1, budzetKlubu(s, k).przychodyRazem)); if (c > 0) { k.kasa -= c; ksieguj(s, k.id, -c, "inwestycje"); } }
    return;
  }
  // generatorFinansow: plan budżetu klubu (dotacja, sponsorzy, właściciel, bufet, sklepik, koszty pozapłacowe) + pensje kadry
  rozliczKolejkeAI(s, k, kolejek, k.poziom === 1 && tvE.has(k.id) ? tvE.get(k.id)! : (PRAWA_TV[k.poziom - 1] ?? 0), bezMeczu);
}
function tydzien(s: StanGry) {
  try { zmianySwiataNaDzis(s); } catch { /* sesja 7: odłożone zmiany prawdziwego świata (transfer z datą potwierdzenia) nie zatrzymują tygodnia */ }
  const tvE = tvEkstraklasy(s);
  for (const k of Object.values(s.kluby)) {
    if ((k.pozaPiramida || k.pozaLiga || k.wycofany) && k.id !== s.mojKlub) continue; // poza symulowanymi ligami: bez wpływów i kosztów (nie rośnie im kasa w nieskończoność)
    const kolejek = Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30);
    if (k.id !== s.mojKlub || s.karieraZawodnika) kadraTygodniaAI(s, k, uzupelnijKadreAI); // 2.1.12: kariera zawodnika — klub zawodnika jak klub AI // Audyt 2026: minimum kadry AI w sezonie; #78: 2 bramkarzy i młodzieżowcy z akademii (także gdy liga klubu ma mniej kolejek)
    if (k.id !== s.mojKlub && s.kolejka >= kolejek) continue; // SIL-003: liga klubu skończyła już sezon — roczne kwoty dzielone na JEGO liczbę kolejek
    finanseKolejkiAI(s, k, kolejek, tvE);
    // łatka 2.1.19 (P88, P91): raty kredytu i pożyczki, potrącenia faktora; umowa dotacji gminy na sezon — każdy klub
    { const tvK = k.poziom === 1 && tvE.has(k.id) ? tvE.get(k.id)! : (PRAWA_TV[k.poziom - 1] ?? 0); obslugaFinansowania(s, k, kolejek, tvK); umowaDotacji(s, k); }
    if (k.rezerwaDla) debetSekcjiNaMatke(s, k); // B7: po wszystkich rozliczeniach tygodnia — debet rezerw AI na klub-matkę
    if (k.id !== s.mojKlub) continue;
    uzgodnij(s, "inne", "tydzien-przed-gracz"); wplywyKolejkiGraczaKsiega(s, kolejek, k.poziom === 1 && tvE.has(k.id) ? tvE.get(k.id)! : (PRAWA_TV[k.poziom - 1] ?? 0)); // generatorFinansow (księga: dotacje / partnerzy / właściciel / TV): dotacja, stali partnerzy, dopłata właściciela + prawa TV
    try { for (const w of rozliczPodatekNieruchomosci(s)) wiadomosc(s, w); } catch { /* punkt 108: podatek od nieruchomości za własny obiekt */ }
    // #127 Niższe ligi (okręgówka i niżej): amatorzy bez stałej pensji — „dieta” za występ w meczu, reszta tylko zwrot kosztów dojazdu
    const zaMecz = k.id === s.mojKlub && k.poziom >= 6;
    k.kasa -= kosztZapisowKolejki(s, k); // 2.1.9: świadczenia z umów (mieszkanie, samochód, praca u sponsora) i umowy szkoleniowe — razem z pensjami
    k.kasa -= placeWyplacane(s, k); // łatka 1.6: ta sama funkcja, co u klubów AI (diety amatorów; w klasach A–C wspólne widełki szczebla)
    uzgodnij(s, "pensje"); // księga: pensje i diety kadry
    if (zaMecz && s.kolejka === 0 && !(s as { _dietaInfo?: boolean })._dietaInfo && ((s as { _dietaInfo?: boolean })._dietaInfo = true)) wiadomosc(s, "💵 W klubie amatorskim nie ma stałych pensji: zawodnicy dostają „dietę” za mecz, w którym zagrali, a pozostali — zwrot kosztów dojazdu na trening i mecz."); // SIL-070: raz, po 1. kolejce
    if (k.id === s.mojKlub) { wplac(s, k.id, -kosztSztabuNaKolejke(s), "sztab"); etap(s, "sponsorzy", () => { k.kasa += rozliczRatySponsorow(s, kolejek); }, "raty-sponsorow"); } // pensje sztabu; raty umów sponsorskich (+ premie za zwycięstwa, księga wpływów — poprawkiGracza)
  }
  if (s.treningAuto) autoFokus(s); // asystent dobiera fokus treningu wg słabości kadry
  // Rezerwy (PZPN): rezerwiści pierwszego zespołu grają w rezerwach — mniej tracą kondycji, młodzi szybciej rosną.
  const mamRezerwy = !!s.kluby[s.mojKlub].rezerwaId;
  const aMoj = poziomAkademii(s.kluby[s.mojKlub]) / 5; // poziom akademii (do treningu młodzieży)
  const juniorSet = new Set(s.kluby[s.mojKlub].juniorzy ?? []); // juniorów rozwijamy osobno (rozwojJuniorow)
  const maWeterana = s.kluby[s.mojKlub].zawodnicy.some((id) => s.zawodnicy[id]?.cechy?.includes("weteran")); // mentor przyspiesza młodych
  const koniecLigi = (kid: string) => { const kk = s.kluby[kid]; return !!kk && s.kolejka >= (s.ligi[kk.poziom - 1]?.terminarz.length ?? Infinity); };
  for (const z of Object.values(s.zawodnicy)) {
    if (juniorSet.has(z.id)) continue;
    if (z.klubId && z.klubId !== s.mojKlub && koniecLigi(z.klubId)) continue; // SIL-003: liga zawodnika już nie gra — bez dodatkowych tygodni treningu
    const moj = z.klubId === s.mojKlub;
    const wSkladzie = s.taktyka.sklad.includes(z.id);
    const graWRezerwach = !wSkladzie && moj && mamRezerwy && z.zawieszenie === 0 && z.kontuzja === 0;
    const poziom = z.klubId ? s.kluby[z.klubId].poziom : 9;
    const freq = moj ? treningiMoje(s) : treningiWTygodniu(poziom);
    const kondBonus = moj && s.trening === "kondycja" ? 4 : 0;
    // Więcej treningów niż standard poziomu + intensywność = większe zmęczenie (gorsza regeneracja).
    const zmeczenie = moj ? (freq - treningiWTygodniu(poziom)) * 1.3 + zmeczenieIntensywnosci(s) : 0;
    // Zmęczenie SEZONOWE: kumuluje się u ogranych zawodników, najmocniej późną wiosną — rotacja je ogranicza.
    const kolejekZ = s.ligi[poziom - 1]?.terminarz.length ?? 30;
    const fracSez = Math.min(1, s.kolejka / kolejekZ);
    const przeciazenie = Math.max(0, (z.mecze ?? 0) - kolejekZ * 0.4);
    const zmeczSez = fracSez * Math.min(6, przeciazenie * 0.2) * (moj ? 1 : 0.7); // kluby AI też (sztaby rotują nieco chętniej) — zmęczeni tracą miejsce w składzie AI
    // Półprofesjonalizm: amatorzy (V liga i niżej) trenują po pracy — wolniejsza regeneracja kondycji (symetrycznie dla wszystkich klubów szczebla).
    const amatorFit = poziom >= 7 ? 0.7 : poziom === 6 ? 0.85 : 1;
    // Regeneracja tygodnia: jedna kolejka = pełny mikrocykl (odnowa po meczu), tak samo dla klubu gracza i klubów AI.
    // Wcześniej jedenastka gracza odzyskiwała 10 pkt (rezerwy 12), a kluby AI — 18 wszyscy (silnik nie wie, kto u nich grał):
    // gracz bez decyzji wychodził na mecz zmęczony (klasa B: ~58% vs ~87%). Różnice robią decyzje: sztab ponad standard
    // szczebla (engine/rownowaga), liczba i intensywność treningów, fokus kondycyjny, rotacja (zmęczenie sezonowe).
    z.kondycja = kondycjaPoRegeneracji(s, z, z.kondycja + 18 * amatorFit + kondBonus - zmeczenie - zmeczSez + (z.klubId ? regeneracjaSztabu(s, z.klubId) : 0) + (moj ? premiaRegeneracji(s) : 0)); // trudnosc: regeneracja klubu gracza · sesja 5 (L1): sufit z przygotowania (generatorOkresuPrzygotowawczego/przygotowanie.ts)
    // Przeciążenie: ogrywany zawodnik z niską kondycją późną wiosną łapie uraz mięśniowy (rotuj skład!).
    if (moj && zmeczSez >= 3 && z.kondycja < 50 && z.kontuzja === 0 && z.zawieszenie === 0 && szansa(szansaPrzeciazenia(s, 0.05))) {
      z.kontuzja = losInt(1, 2);
      wiadomosc(s, `🧎 ${imieINazwisko(z)} nabawił się urazu z przeciążenia (zmęczenie sezonowe) — pauza ${z.kontuzja} kol. Rozważ rotację składu.`);
    }
    if (z.kontuzja > 0 && kontuzjowaniPrzed.has(z.id) && !z.uraz) { z.kontuzja--; if (z.kontuzja === 0) { z.forma = Math.max(-5, z.forma - 1.5); z.kondycja = Math.min(z.kondycja, 72); } } // powrót po urazie: brak rytmu meczowego (uraz z tej kolejki liczy się od następnej)
    if (z.zawieszenie > 0 && zawieszeniPrzed.has(z.id)) z.zawieszenie--; // pauza odbyta w meczu rozegranym przez klub
    { // forma falowa: każdy zawodnik ma własny cykl (szczyt formy i dołek co ~8–14 kolejek)
      let h = 0; for (let i = 0; i < z.id.length; i++) h = (h * 31 + z.id.charCodeAt(i)) >>> 0;
      const okres = 8 + (h % 7), faza = (h % 100) / 100 * Math.PI * 2;
      z.forma = Math.max(-5, Math.min(5, z.forma + 0.22 * Math.cos((s.kolejka / okres) * Math.PI * 2 + faza)));
    }
    // trening: rozwój ku potencjałowi; fokus klubowy + intensywność działają na Twoją kadrę.
    // Twoja kadra: część tygodnia mogła już zostać wytrenowana dzień po dniu (kalendarz) — tu dokładamy resztę.
    // Urazy treningowe klubów AI (klub gracza ma własne — kontuzjaTreningowa / plan dnia): UEFA ECIS — ok. 40% urazów
    // powstaje na treningu; szansa rośnie z liczbą zajęć w tygodniu, podatnością i wiekiem. Typ i długość — engine/urazy.ts.
    if (!moj && z.klubId && z.kontuzja === 0 && szansa(KALIBRACJA.urazy.treningAINaSesje * freq * (z.podatnosc ?? 1) * (z.wiek >= 30 ? 1.3 : 1))) {
      const ur = losujUraz(s, z, { lekki: szansa(0.75), murawa: s.kluby[z.klubId]?.murawa });
      nadajUraz(s, z, ur.typ, ur.dni, ur.ciezki); z.urazy = (z.urazy ?? 0) + 1;
    }
    const frac = moj ? Math.max(0, 1 - (s.treningiDni ?? 0) / 3) : 1;
    if (frac > 0) rozwojTreningowy(s, z, frac, { moj, wSkladzie, graWRezerwach, freq, aMoj, maWeterana }, (m) => wiadomosc(s, m));
  }
  s.treningiDni = 0;
  naborUlicy(s);     // adept „z ulicy" może trafić do akademii U-21
  rozwojJuniorow(s); // juniorzy rozwijają się (gra U-21 + szkolenie)
  rozwojTestow(s); odswiezRynekTestow(s); sprzatnijRynekTestow(s); // zawodnicy na testach (niższe ligi)
  const moj = s.kluby[s.mojKlub];
  // Morale Twojej kadry: gra/ławka, ostatni wynik, pensja vs żądanie, ambicja (overqualified).
  const wyn = mojaLiga(s).wyniki[s.kolejka]?.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub);
  const wynikMoralny = wyn ? ((wyn.dom === s.mojKlub ? wyn.gd : wyn.gg) - (wyn.dom === s.mojKlub ? wyn.gg : wyn.gd)) : 0;
  // punkt 43 (zaufanieKibicow): wynik działa przez niespodziankę względem oczekiwań (siła rywala, boisko, derby) i wygasa ku
  // punktowi równowagi — zamiast stałego ±3 bez wygaszania (zaufanie przyklejało się do 100 albo spadało do kilku punktów)
  if (wyn) { try { kibiceKolejka(s, wyn); } catch (e) { if (typeof console !== "undefined") console.warn("zaufanieKibicow:", e); } }
  // Rada kibiców: przy bardzo niskim zaufaniu trybuny protestują (transparenty, bojkot) — psują atmosferę i naciskają na zarząd.
  if ((s.zaufanieKibicow ?? 60) < 18 && szansa(0.5)) {
    for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, z.morale - 2); }
    s.zarzad = Math.max(0, s.zarzad - 2);
    wiadomosc(s, wybierz([
      "📣 Rada Kibiców wywiesiła transparent: Działacze precz, gramy o honor! Atmosfera wokół klubu gęstnieje.",
      "🚫 Kibice zapowiedzieli bojkot trybun w proteście — pustki na stadionie, ciężka atmosfera w szatni.",
      "📣 Protest pod stadionem: fani żądają zmian i wygwizdują zarząd. Presja rośnie.",
    ]));
  }
  const gornaUmiej = zakresUmiej(moj.poziom)[1];
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id];
    const lojalny = z.cechy?.includes("lojalny");
    const niespokojny = z.cechy?.includes("niespokojny");
    const naLawce = !s.taktyka.sklad.includes(id);
    let d = !naLawce ? 2 : mamRezerwy ? 0.5 : -1.6;
    d += wynikMoralny > 0 ? 1.2 : wynikMoralny < 0 ? -1.2 : 0.2;
    d += z.pensja >= zadaniePlacowe(s, z, moj.poziom) ? 0.4 : -1;
    if (s.kapitan && moj.zawodnicy.includes(s.kapitan)) d += 0.3; // kapitan scala szatnię
    if (z.umiej > gornaUmiej + 4) d -= 0.9; // za dobry na tę ligę — chce wyżej
    // Osobowość (B3): lojalny znosi gorszy czas i szybciej się podnosi, niespokojny traci cierpliwość.
    if (d < 0) d *= lojalny ? 0.5 : niespokojny ? 1.4 : 1;
    else if (lojalny) d += 0.3;
    z.morale = Math.max(0, Math.min(100, z.morale + d));
    const prog = lojalny ? 12 : niespokojny ? 32 : 22; // niespokojny odchodzi łatwo, lojalny tylko przy dnie
    const szansaPro = lojalny ? 0.12 : niespokojny ? 0.5 : 0.3;
    if (z.morale < prog && !z.prosiOTransfer && szansa(szansaPro)) {
      z.prosiOTransfer = true;
      const powod = naLawce ? "za mało gra" : z.umiej > gornaUmiej + 4 ? "czuje, że przerósł tę ligę"
        : z.pensja < zadaniePlacowe(s, z, moj.poziom) ? "jest niezadowolony z kontraktu" : "stracił motywację w klubie";
      wiadomosc(s, `✈️ ${imieINazwisko(z)} ${niespokojny ? "otwarcie domaga się transferu" : "prosi o transfer"} — ${powod}.`);
    } else if (z.morale > (lojalny ? 40 : 50)) z.prosiOTransfer = false;
    // forma dryfuje ku morale
    z.forma = Math.max(-5, Math.min(5, z.forma + (z.morale > 70 ? 0.1 : z.morale < 35 ? -0.1 : 0)));
  }
  // Oferty za moich zawodników. Wystawieni na sprzedaż dostają je dużo chętniej (blisko ceny wywoławczej).
  { const wygasle = s.oferty.filter((o) => o.waznaDo != null && o.waznaDo < s.kolejka);
    for (const o of wygasle.slice(0, 2)) { const z = s.zawodnicy[o.zawodnikId]; if (z) wiadomosc(s, `⌛ Oferta ${dopKlubu(s.kluby[o.klubId]?.nazwa ?? "klubu")} za ${bierOsoby(z)} wygasła bez odpowiedzi.` /* audyt 45 pkt 10: biernik */); } }
  s.oferty = s.oferty.filter((o) => moj.zawodnicy.includes(o.zawodnikId) && (o.waznaDo == null || o.waznaDo >= s.kolejka)).slice(0, 12);
  ofertyRynkuGracza(s); // wypożyczenia, licytacje, oferty za amatorów (engine/rynekGracza.ts)
  // Deadline day: w ostatniej kolejce otwartego okna ofert jest więcej (gorączka transferowa).
  const deadline = oknoOtwarte(s) && !oknoTransferowe(s.sezon, ileKolejek(s), s.kolejka + 1, false, moj.poziom, kalMojejLigi(s)).otwarte;
  if (oknoOtwarte(s) && moj.zawodnicy.length > 14) {
    const kupcyZa = (z: Zawodnik) => Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.poziom <= moj.poziom + 1 && k.poziom >= moj.poziom - 2 && wolneMiejsca(s, k) > 1);
    // 1) Wystawieni na sprzedaż — oferty tym chętniej, im rozsądniejsza cena wywoławcza.
    const wystawieni = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => (z.wystawiony ?? 0) > 0 && !z.macierzysty);
    for (const z of wystawieni) {
      if (s.oferty.some((o) => o.zawodnikId === z.id)) continue; // już jest oferta — czeka na decyzję
      const rynkowa = Math.max(1, wycenaTransferowa(s, z)); // rynekTransferowy/wycena: realna kwota wg szczebla
      const ask = z.wystawiony!;
      const stos = ask / rynkowa; // >1 = drożej niż rynek
      const baza = deadline ? 0.65 : 0.45;
      const szansaZ = Math.max(0.06, baza * (stos <= 1 ? 1.2 : stos <= 1.3 ? 0.85 : stos <= 1.6 ? 0.45 : 0.22));
      if (!szansa(szansaZ)) continue;
      const kupcy = kupcyZa(z);
      if (!kupcy.length) continue;
      const kupiec = wybierzWazone(kupcy, (k) => wagaBliskosci(s, moj, k) * wieziRynkowe(moj.nazwa, k.nazwa));
      const mnoznik = stos <= 1 ? los(0.9, 1.0) : stos <= 1.3 ? los(0.8, 0.96) : los(0.65, 0.85);
      let kwota = Math.round(ofertaKupcaAI(s, ask * mnoznik) / 100) * 100; // trudnosc: sprytniejsi kupcy na trudniejszych poziomach
      if (kupiec.kasa < kwota) kwota = Math.round((kupiec.kasa * 0.9) / 100) * 100;
      if (kwota < rynkowa * 0.4 || kwota < (moj.poziom <= 3 ? 1000 : 50)) continue; // za niska — kupiec odpuszcza (w klasach amatorskich kwoty są symboliczne)
      // ambitny zawodnik w sile wieku nie chce schodzić o 2+ szczeble — kupiec z niższej ligi dostaje odmowę od samego zawodnika
      if (kupiec.poziom >= moj.poziom + 2 && z.wiek <= 29 && !z.prosiOTransfer && szansa(0.6)) continue;
      s.oferty.push({ zawodnikId: z.id, klubId: kupiec.id, kwota, waznaDo: s.kolejka + 2 });
      wiadomosc(s, `🏷 ${kupiec.nazwa} (${zasiegOferty(s, moj, kupiec)}) oferuje ${zl(kwota)} za wystawionego na sprzedaż ${bierOsoby(z)} — wywoławcza ${zl(ask)}.`);
    }
    // 1b) Talent przerasta ligę: kluby z wyższych szczebli zgłaszają się same (również po amatorów — odstępne).
    for (const z of moj.zawodnicy.map((id) => s.zawodnicy[id])) {
      if (!z || z.macierzysty || z.kontraktTyp === "amator" || (z.wystawiony ?? 0) > 0 || s.oferty.some((o) => o.zawodnikId === z.id)) continue;
      if (moj.poziom <= 1 || z.umiej < zakresUmiej(moj.poziom - 1)[0] + 2) continue; // gra na poziomie wyższej ligi
      if (!szansa(deadline ? 0.25 : 0.1)) continue;
      const kupcy = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.poziom < moj.poziom && k.poziom >= moj.poziom - 3 && wolneMiejsca(s, k) > 0);
      if (!kupcy.length) continue;
      const kupiec = wybierzWazone(kupcy, (k) => wagaBliskosci(s, moj, k) * (1 + k.renoma));
      const baza = wycenaTransferowa(s, z) * popytKupca(kupiec.poziom, moj.poziom); // wycena wg szczebla sprzedawcy (talent ponad ligę — część ceny wyższej ligi) + dopłata klubu z wyższej ligi
      const kwota = Math.max(1000, Math.round((baza * los(0.8, 1.25)) / 100) * 100);
      if (kupiec.kasa < kwota) continue;
      s.oferty.push({ zawodnikId: z.id, klubId: kupiec.id, kwota });
      wiadomosc(s, `🔭 ${kupiec.nazwa} (${s.ligi[kupiec.poziom - 1]?.nazwa ?? "wyższa liga"}) chce ${bierOsoby(z)} — oferuje ${zl(kwota)}. Talent przerasta naszą ligę.`);
    }
    // 2) Sporadyczna oferta za niewystawionego (jak dawniej, rzadziej).
    if (szansa(deadline ? 0.4 : 0.18)) {
      const z = s.zawodnicy[wybierz(moj.zawodnicy)];
      if (!(z.wystawiony ?? 0) && !z.macierzysty && !s.oferty.some((o) => o.zawodnikId === z.id)) {
        const kupcy = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.poziom <= moj.poziom && k.poziom >= moj.poziom - 2);
        if (kupcy.length) {
          const kupiec = wybierzWazone(kupcy, (k) => wagaBliskosci(s, moj, k) * wieziRynkowe(moj.nazwa, k.nazwa));
          const kwota = Math.round((wycenaTransferowa(s, z) * los(0.7, 1.3) * (deadline ? 1.1 : 1)) / 100) * 100;
          if (kupiec.kasa > kwota) {
            s.oferty.push({ zawodnikId: z.id, klubId: kupiec.id, kwota });
            wiadomosc(s, `${deadline ? "⏳ Deadline day! " : ""}${kupiec.nazwa} (${zasiegOferty(s, moj, kupiec)}) oferuje ${zl(kwota)} za ${bierOsoby(z)}.`);
          }
        }
      }
    }
  }
  // Aktywacja KLAUZULI WYKUPU Twojego zawodnika przez bogatszy/wyżej grający klub — klub nie może zablokować.
  if (oknoOtwarte(s) && szansa(0.16) && moj.zawodnicy.length > 15) {
    const zKl = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z.klauzula && !z.macierzysty && !z.przyszlyKlub && z.id !== s.karieraZawodnika?.zawodnikId); // 2.0.2: odstępne zawodnika kariery to oferta w engine/kontrakty (decyduje gracz), nie przymusowy transfer
    if (zKl.length) {
      const zz = s.zawodnicy[wybierz(zKl.map((z) => z.id))];
      const kwota = zz.klauzula!;
      const kupcy = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.kasa >= kwota && (k.poziom < moj.poziom || (k.poziom === moj.poziom && k.renoma > moj.renoma + 0.04)));
      if (kupcy.length) {
        const kupiec = kupcy.sort((a, b) => a.poziom - b.poziom || b.renoma - a.renoma)[0];
        const chce = kupiec.poziom < moj.poziom || kupiec.renoma > moj.renoma + 0.06 || zz.morale < 45;
        if (chce && szansa(0.7)) {
          const ulubiony = ulubieniecTrybun(s, zz, moj.id);
          moj.zawodnicy = moj.zawodnicy.filter((x) => x !== zz.id);
          kupiec.zawodnicy.push(zz.id);
          moj.kasa += kwota; kupiec.kasa -= kwota; ksieguj(s, moj.id, kwota, "transfery"); ksieguj(s, kupiec.id, -kwota, "transfery");
          wyplacOdsprzedaz(s, zz, kwota, moj.id, kupiec.id);
          if (s.kapitan === zz.id) s.kapitan = null;
          s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== zz.id);
          przejscieDoKlubu(s, zz, kupiec.nazwa); zapiszTransfer(s, zz, moj.nazwa, kupiec.nazwa, "klauzula", kwota);
          zz.klubId = kupiec.id; zz.kontraktDo = koniecUmowy(s, dlugoscKontraktu(kupiec.poziom, false, zz.wiek), zz.wiek); delete zz.klauzula;
          zz.kontraktTyp = kontraktTyp(kupiec.poziom); zz.pensja = Math.max(zz.pensja, pensjaDla(zz.umiej, kupiec.poziom, s)); premieUmowyAI(s, zz, kupiec); delete zz.wystawiony; nadajNumerNowemu(s, kupiec, zz); // SIL-031
          s.oferty = s.oferty.filter((o) => o.zawodnikId !== zz.id); // plan składu (sloty) sam zastępuje nieobecnych — skladZPlanu
          wiadomosc(s, `💸 ${kupiec.nazwa} ${czKlubu(kupiec.nazwa, "aktywował", "aktywowali")} klauzulę wykupu (${zl(kwota)}) ${imieINazwisko(zz)} — zawodnik odchodzi, klauzuli nie dało się zablokować.`);
          if (ulubiony) { // klauzula to nie Twoja wina — kibice smutni, ale łagodniej
            s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 4);
            wiadomosc(s, `😔 Trybuny żegnają wychowanka ${imieINazwisko(zz)} — klauzula zabrała ulubieńca (zaufanie −4).`);
          }
        }
      }
    }
  }
  // Główna ocena: zaufanie dryfuje do poziomu zasłużonego miejscem w tabeli (łagodnie, by nie skakało).
  if (mojaLiga(s).wyniki.length > 0) {
    s.zarzad = Math.max(0, Math.min(100, s.zarzad * 0.86 + oczekiwaniaZarzadu(s, zasluzoneZaufanie(s)) * 0.14)); // trudnosc: oczekiwania wg poziomu
  }
  if (moj.kasa < -SPONSOR_SEZON[moj.poziom - 1] * 0.1 && szansa(0.5)) {
    s.zarzad = Math.max(0, s.zarzad - 2);
    wiadomosc(s, "Zarząd: klub jest pod kreską! Sprzedaj kogoś albo obetnij pensje.");
  }
  // Zwolnienie dopiero przy naprawdę złej rundzie, w drugiej połowie sezonu.
  if (zwolnienieWSezonie(s, ileKolejek(s)) && wlascicielZalozyciel(s)) { // sesja 6: właściciel-założyciel — nacisk zamiast zwolnienia
    if (naciskWspolnikow(s)) wiadomosc(s, "🏛 Wspólnicy i sponsorzy tracą cierpliwość — wyniki są daleko od celu. Jako właściciel nie możesz zostać zwolniony, ale kibice i pieniądze odejdą, jeśli to się nie zmieni.");
  } else if (zwolnienieWSezonie(s, ileKolejek(s))) { // trudnosc: próg i najwcześniejsza kolejka wg poziomu (Średni: ≤ 8 od 55% sezonu)
    const o = trenerOtwarty(s); if (o) o.do = s.sezon;
    s.zwolniony = true;
    s.powodWolny = "zwolniony";
    dodajStresTrenera(s, 0.14); // 2.0.0 generator starzenia: zwolnienie zostawia ślad (wspólny moduł historia.ts)
    wiadomosc(s, "Zarząd stracił cierpliwość — zostałeś zwolniony. Znajdź nowy klub bez trenera.");
  }
}

// ——— Zakończenie kariery: wspólny moduł engine/koniecKariery (łatka 2.0.5) ———
// Jedna reguła dla świata, kadry menedżera i postaci gracza (u niej — sugestia i propozycja klubu): wiek wg szczebla
// i pozycji (amatorzy grają najdłużej, w klasach A–C także po 40.–50.), kontuzje, forma, brak ofert, rodzina.
// Rzut deterministyczny (osoba + sezon). `wiekKonca` zostaje jako API (wiek „szczebla”).
/** Wiek, w którym prawie każdy na tym szczeblu kończy (koniecKariery/decyzja.ts: maksKonca). */
export function wiekKonca(poziom: number, poz: string): number { return maksKonca(poziom, poz); }
/** Ocena końca kariery zawodnika świata po sezonie (null — gra dalej). */
function konczyKariere(z: Zawodnik, poziom: number, s: StanGry, meczeSezonu?: number): OcenaKonca | null {
  const o = ocenaKonca(z, poziom, s.sezon, { meczeSezonu, kolejek: s.ligi[poziom - 1]?.terminarz.length, najnizszy: poziom >= s.ligi.length, rynek: rynekKonca(s, z) });
  return o.konczy ? o : null;
}

/** Kończy sezon: dogrywa resztę lig, awanse/spadki, starzenie, nowy terminarz. */
/**
 * Superpuchar Polski (zasady PZPN): jeden mecz MISTRZ Ekstraklasy vs ZDOBYWCA Pucharu Polski przed sezonem.
 * Przy dublecie (ten sam klub) rywalem jest finalista Pucharu Polski (R057), awaryjnie wicemistrz. Remis po 90 min → od razu
 * rzuty karne, bez dogrywki. Obsada: sędziowie centralni + VAR. Termin: 2026 — 16.07 (potwierdzony), od 2027 MODEL
 * (generatorPucharow/terminy.ts). Tester: scripts/rozgrywki/superpuchar.ts.
 */
function superpucharPolski(s: StanGry, ekstraklasa: string[]) {
  // Superpuchar gracza z poprzedniego lata nierozegrany (sezon przeklikany bez dni — zagrajKolejke) — rozstrzyga silnik, żeby
  // stary mecz nie wisiał w nowym sezonie (tester scripts/rozgrywki/superpuchar.ts).
  if (s.superpucharMecz && s.superpucharMecz.sezon < s.sezon) zalegtySuperpuchar(s, new Date(2100, 0, 1));
  if (ekstraklasa.length < 2) return;
  const mistrzId = ekstraklasa[0];
  // Zdobywca Pucharu Polski: gracz, jeśli go zdobył; inaczej mocny klub Ekstraklasy (≠ mistrz).
  // SIL-012: zdobywcaGlowny trzyma id klubu (także klubu AI) — rywalem jest faktyczny zdobywca PP; losowanie tylko awaryjnie.
  const p = s.puchar;
  const graczZdobyl = !!p && (p.faza === "zdobyty" || p.zdobywcaGlowny === s.mojKlub);
  const zdobywcaAI = p?.zdobywcaGlowny ?? (p?.fazaGry === "glowny" ? p.zdobywcaAI : undefined);
  const kandydaci = ekstraklasa.slice(0, 6).filter((id) => id !== mistrzId);
  // łatka 1.6.5: zdobywca i finalista STS PP z zapisu kraju (generatorPucharow) — także gdy klub gracza nie grał na szczeblu centralnym
  // albo zdobywca jest spoza świata gry (gość, np. drużyna z niższej ligi); losowanie z czołówki ligi tylko awaryjnie (stare zapisy)
  const zapSts = zapisKraju(s)[rokJesieni(s.sezon)]?.sts;
  const klubPoNazwie = (n?: string) => { if (!n) return undefined; const k = Object.values(s.kluby).find((x) => x.nazwa === n && !x.pozaLiga); try { return k?.id ?? klubDlaDruzyny(s, druzynaZNazwy(s, n, 2)); } catch { return undefined; } };
  let ppId = graczZdobyl ? s.mojKlub : zdobywcaAI && s.kluby[zdobywcaAI] ? zdobywcaAI : klubPoNazwie(zapSts?.zw) ?? (kandydaci.length ? wybierz(kandydaci) : ekstraklasa[1]);
  if (ppId === mistrzId) { // R057: dublet — rywalem jest finalista Pucharu Polski (zasada Superpucharu); brak danych → wicemistrz
    const fin = [...(p?.historia ?? [])].reverse().find((h) => h.faza === "glowny" && h.pary.length === 1)?.pary[0];
    const finalista = fin ? (fin.dom === mistrzId ? fin.gosc : fin.gosc === mistrzId ? fin.dom : undefined) : undefined;
    const finZapis = zapSts && zapSts.zw === s.kluby[mistrzId]?.nazwa ? klubPoNazwie(zapSts.fin) : undefined;
    ppId = finalista && s.kluby[finalista] ? finalista : finZapis && finZapis !== mistrzId ? finZapis : ekstraklasa[1];
  }
  if (!ppId) ppId = ekstraklasa[1];
  const A = s.kluby[mistrzId], B = s.kluby[ppId];
  if (!A || !B) return;
  if (mistrzId === s.mojKlub || ppId === s.mojKlub) { // klub gracza w Superpucharze — mecz na żywo w swoim terminie (lipiec), engine/superpucharNaZywo.ts
    if (!(s.trofeaKlubow?.[ppId] ?? []).some((t) => t.sezon === s.sezon && t.kod === "pp-zdobywca") && ppId !== mistrzId) trofeumPucharu(s, "glowny", ppId);
    zaplanujSuperpuchar(s, mistrzId, ppId);
    wiadomosc(s, `🏆 STS Superpuchar Polski: ${A.nazwa} – ${B.nazwa} na stadionie mistrza, w lipcu przed startem Ekstraklasy (${s.superpucharMecz?.data.split("-").reverse().join(".")}). Przy remisie od razu rzuty karne.`);
    return;
  }
  // Regulamin Superpucharu: jeden mecz na stadionie mistrza; przy remisie po 90 min od razu rzuty karne (bez dogrywki).
  const r = rozstrzygnij(silaKlubu(s, mistrzId), silaKlubu(s, ppId), { dogrywka: false });
  const aWin = r.zwyciezca === "dom";
  const zwyc = aWin ? A : B, przeg = aWin ? B : A;
  const wynik = r.tekst;
  const sedzia = obsadaMeczu(s, 1, los(0.6, 1.4), { cupPolski: true }).glowny;
  // Superpuchar: PZPN nie przewiduje nagród finansowych (weszlo.com, 2026) — tylko trofeum (patera), data/nagrodyCentralne.ts.
  s.superpuchar = { sezon: s.sezon, zwyciezca: zwyc.nazwa, przegrany: przeg.nazwa, wynik };
  // Zdobywca PP (gdy losowany awaryjnie — nikt nie zapisał trofeum) i Superpuchar w historii trofeów klubów.
  if (!(s.trofeaKlubow?.[ppId] ?? []).some((t) => t.sezon === s.sezon && t.kod === "pp-zdobywca") && ppId !== mistrzId) trofeumPucharu(s, "glowny", ppId);
  trofeumPucharu(s, "superpuchar", zwyc.id, przeg.id, s.sezon + 1);
  const udzial = mistrzId === s.mojKlub || ppId === s.mojKlub;
  wiadomosc(s, `🏆 STS Superpuchar Polski ${s.sezon + 1}: ${A.nazwa} ${wynik} ${B.nazwa} — trofeum dla ${dopKlubu(zwyc.nazwa)} (sędzia: ${sedzia}).${udzial ? (zwyc.id === s.mojKlub ? " Zdobyliście Superpuchar Polski! 🎉" : " Zabrakło trofeum.") : ""}`);
  if (udzial && zwyc.id === s.mojKlub) s.zarzad = Math.min(100, s.zarzad + 2);
}

/** Kary finansowe PZPN (B1): kluby z utrzymującym się zadłużeniem dostają ujemne punkty na nowy sezon — jak w polskim futbolu.
 * Próg zależny od szczebla; po uregulowaniu finansów kara cofnięta. Odejmowana w tabelaLigi (nie schodzi poniżej 0 pkt). */
function karyFinansowe(s: StanGry) {
  przelomStyluKlubow(s); // 2.1.22 P40: styl klubu budowany latami (każdy klub)
  przelomWlascicieli(s); // 2.1.20 P85: sprzedaż klubów nowym inwestorom (każdy klub, ta sama reguła)
  przelomSezonuFinanse(s); // generatorFinansow: klauzule spadkowe w kontraktach AI, oddłużanie klubów przez gminy/właścicieli
  for (const k of Object.values(s.kluby)) {
    const poprz = k.karaPunktowa ?? 0;
    const kara = karaZaDlug(s, k); // generatorFinansow: próg względem rocznego budżetu klubu (−20% / −40% / −70%)
    k.karaPunktowa = kara;
    delete k.wycofanaZRozgrywek; // wycofanie dotyczy minionego sezonu (spadek już rozliczony)
    if (k.id === s.mojKlub) {
      if (kara && kara !== poprz) wiadomosc(s, `⚖️ PZPN: za zadłużenie klubu nałożono ${kara} pkt ujemnych na nowy sezon. Ureguluj finanse, by uniknąć kolejnych sankcji.`);
      else if (!kara && poprz) wiadomosc(s, `✅ PZPN: finanse uregulowane — kara punktowa cofnięta.`);
    } else if (kara >= 6 && szansa(0.5)) {
      wiadomosc(s, `⚖️ PZPN: ${k.nazwa} ${ukaranyKlub(k.nazwa)} ${kara} pkt ujemnymi za zadłużenie.`);
    }
  }
}

const RANGA_KONTRAKTU: Record<string, number> = { amator: 0, polprofesjonalny: 1, zawodowy: 2 };
/** Po awansie klubu kontrakty zawodników „dorastają" do szczebla (PZPN): w III–IV lidze półprofesjonalne,
 *  od II ligi zawodowe. Pensja rośnie do poziomu ligi, a krótka umowa jest przedłużana o sezon.
 *  Spadek NIE obniża umów (kontrakty zawodowe obowiązują dalej). */
export function aktualizujTypyKontraktow(s: StanGry) {
  let ileMoich = 0, wzrostPensji = 0;
  for (const k of Object.values(s.kluby)) {
    const docelowy = kontraktTyp(k.poziom);
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id];
      if (!z || z.macierzysty) continue;
      if (RANGA_KONTRAKTU[z.kontraktTyp] >= RANGA_KONTRAKTU[docelowy]) continue;
      const stara = z.pensja;
      z.kontraktTyp = docelowy;
      z.pensja = Math.max(z.pensja, Math.round(pensjaDla(z.umiej, k.poziom, s) * 0.85));
      if (z.kontraktDo < s.sezon + 1) z.kontraktDo = s.sezon + 1;
      if (k.id === s.mojKlub) { ileMoich++; wzrostPensji += z.pensja - stara; }
    }
  }
  if (ileMoich) wiadomosc(s, `📝 Awans = nowe realia: ${ileMoich} zawodników przeszło na kontrakt: ${NAZWA_KONTRAKTU[kontraktTyp(s.kluby[s.mojKlub].poziom)]} (zgodnie z przepisami PZPN dla szczebla). Pensje wzrosły łącznie o ${zl(wzrostPensji)}/kolejkę — zawodnicy mają teraz kwotę transferową i można ich sprzedawać za pieniądze.`);
}

/** Czy liga to klasa okręgowa / A / B / C (liczba drużyn zmienia się co sezon; IV liga i wyżej — stała, regulaminowa). */
function klasaZmienna(nazwa: string): boolean { return /klasa (a|b|c)\b/i.test(nazwa) && !/okręgow/i.test(nazwa); }
/** Rozwój treningowy zawodnika za część tygodnia (`frac`: 1 = cały tydzień, 1/3 = jeden dzień treningowy). */
export function rozwojTreningowy(s: StanGry, z: Zawodnik, frac: number,
  c: { moj: boolean; wSkladzie: boolean; graWRezerwach: boolean; freq: number; aMoj: number; maWeterana: boolean }, msg: (t: string) => void) {
  let bazaDelta = 0;
  if (z.umiej < z.potencjal) {
    let mn = (z.wiek <= 20 ? 0.18 : z.wiek <= 24 ? 0.1 : 0.04) * treningMn(c.freq) * KALIBRACJA.rozwojTreningowy * (z.wiek <= 20 ? KALIBRACJA.rozwojWiek.do20 : z.wiek <= 24 ? KALIBRACJA.rozwojWiek.do24 : 1); // kalibracja: realne tempo rozwoju (engine/kalibracja.ts)
    if (z.tal) mn *= mnoznikRozwojuTalentu(z); // generatorTalentow: profil wczesny/późny + pracowitość (średnio neutralne)
    // engine/rownowaga/rozwoj: akademia, minuty i mentoring młodych, baza, asystent, trener bramkarzy, rezerwy — dla KAŻDEGO
    // klubu i względem standardu szczebla (dawniej tylko gracz i bezwzględnie: ten sam zawodnik rósł u gracza 2–4× szybciej)
    mn *= mnoznikRozwojuKlubu(s, z, { graWRezerwach: c.graWRezerwach || (!c.moj && graWRezerwachAI(s, z)), maWeterana: c.moj ? c.maWeterana : undefined });
    if (c.moj) mn *= mnoznikFokus(s, z); // decyzja gracza: fokus (ogólny = standard) + intensywność
    if (c.moj && z.wiek <= 21) mn *= wplywStylu(s, "mlodzi"); // łatka 1.12: styl pracy „wychowawca młodzieży” (kreator menedżera)
    if (!s.okres && z.klubId) mn *= kompensataPrzygotowan(s, s.kluby[z.klubId]?.poziom ?? 9); // rok = rundy + przygotowania (bez inflacji)
    bazaDelta = mn * los(0.5, 1.5) * frac;
    rozwinAtrybuty(z, bazaDelta);
  }
  // Trening ukierunkowany w atrybuty + indywidualny + nauka pozycji (tylko Twoja kadra).
  if (c.moj) {
    for (const m of treningGracza(s, z, bazaDelta, frac)) msg(m);
    if (szansa(kontuzjaTreningowa(s, z) * frac)) {
      z.kontuzja = losInt(1, 2);
      msg(`🤕 ${imieINazwisko(z)} nabawił się drobnego urazu na treningu — pauza ${z.kontuzja} ${z.kontuzja === 1 ? "kolejka" : "kolejki"}.`);
    }
  }
}
/** Okres przygotowawczy klubów AI (lato/zima): kluby AI też trenują w przerwie — dawniej rosła tylko kadra gracza
 *  (+0,2…+1,0 OVR top 14 na sezon, AI 0). Standardowe przygotowania: tyle tygodni treningu, ile daje zwykły okres gracza. */
export function rozwojPrzygotowanAI(s: StanGry, dniPrzygotowan: number) {
  if (dniPrzygotowan <= 0) return;
  const juniorzy = new Set(Object.values(s.kluby).flatMap((k) => k.juniorzy ?? []));
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.klubId || z.klubId === s.mojKlub || z.kontuzja > 0 || juniorzy.has(z.id)) continue;
    const k = s.kluby[z.klubId];
    if (!k || k.pozaPiramida || k.pozaLiga || k.wycofany) continue;
    rozwojTreningowy(s, z, tygodniePrzygotowanAI(dniPrzygotowan, k.poziom), { moj: false, wSkladzie: false, graWRezerwach: false, freq: treningiWTygodniu(k.poziom), aMoj: 0, maWeterana: false }, () => {});
  }
}
/** Kontekst treningu Twojej kadry (do treningu dziennego w kalendarzu). */
export function kontekstTreningu(s: StanGry, z: Zawodnik) {
  const mk = s.kluby[s.mojKlub];
  const wSkladzie = s.taktyka.sklad.includes(z.id);
  return { moj: true, wSkladzie, graWRezerwach: !wSkladzie && !!mk.rezerwaId && z.zawieszenie === 0 && z.kontuzja === 0, freq: treningiMoje(s),
    aMoj: poziomAkademii(mk) / 5, maWeterana: mk.zawodnicy.some((id) => s.zawodnicy[id]?.cechy?.includes("weteran")) };
}
/** Mistrzowie grup-rodzeństwa (spoza symulowanej piramidy) awansujący do ligi poziomu i (np. mistrz IV ligi innego województwa).
 *  Klub z danych wraca do gry (albo zostaje utworzony) z kadrą na poziomie ligi. */
function awanseZRodzenstwa(s: StanGry, i: number, n: number, extra = 0, juzDodani: string[] = []): string[] {
  const nazwaG = s.ligi[i].nazwa, nazwaD = s.ligi[i + 1].nazwa;
  const out: string[] = [];
  const wGrze = new Set([...s.ligi.flatMap((l) => l.kluby), ...juzDodani].map((id) => s.kluby[id]?.nazwa)); // także kluby dodane w tym przebiegu (bez duplikatów)
  const wolni = (lista: ReturnType<typeof klubyLigiZDanych>) => lista.filter((d) => !wGrze.has(d.nazwa) && !/\s(II|III|IV)(\s|$)/.test(d.nazwa) && !wycofanyKlub(s, d.nazwa));
  const grupy = rodzenstwo(nazwaG, nazwaD);
  let brak = 0; // awanse, których grupa nie obsadziła — wszystkie jej kluby z danych grają już w symulowanej piramidzie
  for (const grupa of grupy) {
    const wszystkie = klubyLigiZDanych(grupa);
    const dane = wolni(wszystkie);
    const ile = Math.max(1, Math.min(n, 3)) + (extra > 0 ? 1 : 0); if (extra > 0) extra--; // awanse wg regulaminu + zwycięzcy baraży z innych grup
    const wybrani = tasuj(dane).slice(0, ile);
    for (const d of wybrani) {
      const id = wprowadzKlub(s, d, i + 2);
      out.push(id); wGrze.add(d.nazwa);
    }
    if (wszystkie.length && wybrani.length < ile) brak += ile - wybrani.length; // grupa bez danych (ogólna nazwa ligi) nie liczy się do bilansu
  }
  // Po wielu sezonach kluby z danych grupy-rodzeństwa bywają wyczerpane (awansowały wcześniej i grają wyżej). Miejsce awansu nie
  // przepada — inaczej liga traciła drużynę (paczka P5, punkt 24: 30 sezonów): bierze je klub z innej grupy-rodzeństwa, a gdy i tam
  // brak — klub grający na tym szczeblu poza symulacją (wcześniej wypadł z piramidy), z regionu ligi.
  if (brak > 0) {
    for (const d of tasuj(wolni(grupy.flatMap((g) => klubyLigiZDanych(g)))).slice(0, brak)) {
      if (wGrze.has(d.nazwa)) continue;
      out.push(wprowadzKlub(s, d, i + 2)); wGrze.add(d.nazwa); brak--;
    }
    const wojG = wojLigi(nazwaG);
    const poza = Object.values(s.kluby).filter((k) => k.pozaPiramida && !k.wycofany && !k.rozwiazany && !k.rezerwaDla && k.poziom === i + 2
      && !/\s(II|III|IV)(\s|$)/.test(k.nazwa) && !wGrze.has(k.nazwa) && (!wojG || ((w) => !!w && wojG.includes(w))(wojKlubu(k)))).sort((a, b) => b.renoma - a.renoma);
    for (const k of poza.slice(0, brak)) { out.push(wprowadzKlub(s, k, i + 2)); wGrze.add(k.nazwa); brak--; }
  }
  return out;
}

// ——— Baraże wojewódzkie wg regulaminów ZPN 2026/27 (engine/regulyZpn.ts) ———
/** Rozgrywa baraż awansowy Twojej grupy: drużyny z miejsc `od–do` grają z rywalami z innych grup (wirtualnymi — poza
 *  symulowaną piramidą) albo z drużyną ligi wyższej. Format: mecz (remis → dogrywka albo od razu karne), dwumecz, turniej. */
function barazZpn(s: StanGry, reg: RegulaGranicy, i: number, gorna: string[], dolna: string[]): { awans: string[]; wymuszonySpadek: string[]; wirtualnychZwyciezcow: number; uratowani: string[] } {
  const bz = reg.baraz!; const out = { awans: [] as string[], wymuszonySpadek: [] as string[], wirtualnychZwyciezcow: 0, uratowani: [] as string[] };
  const moi = dolna.slice(bz.od - 1, bz.do).filter((id) => !dolna.slice(0, reg.awans).includes(id));
  if (!moi.length) return out;
  const silaWirt = silaWirtualna(s, dolna.slice(0, 4));
  const mecz = (a: number, b: number, nazwaA: string, nazwaB: string, idA?: string, idB?: string): boolean => {
    let wygrA: boolean, tekst: string;
    if (bz.format === "dwumecz") { const d = dwumecz(a, b); wygrA = d.zwyciezcaA; tekst = d.tekst; }
    else { const r = rozstrzygnij(a, b, { dogrywka: bz.dogrywka }); wygrA = r.zwyciezca === "dom"; tekst = r.tekst; }
    if (idA === s.mojKlub || idB === s.mojKlub) {
      const moj = idA === s.mojKlub ? wygrA : !wygrA;
      wiadomosc(s, `⚽ Baraż (${bz.format === "dwumecz" ? "dwumecz" : bz.format === "turniej" ? "turniej barażowy" : "mecz"}${bz.dogrywka ? "" : ", remis → od razu karne"}): ${nazwaA} ${tekst} ${nazwaB} — ${moj ? "awans dalej!" : "odpadacie."}`);
    }
    dziennikBaraz(s, { liga: s.ligi[i]?.nazwa ?? "", etap: bz.vsWyzsza ? "baraż z drużyną ligi wyższej" : `baraż o awans (${bz.format})`, dom: nazwaA, gosc: nazwaB, wynik: tekst, zwyciezca: wygrA ? nazwaA : nazwaB, gracza: idA === s.mojKlub || idB === s.mojKlub });
    return wygrA;
  };
  if (bz.vsWyzsza) {
    // baraż z drużyną ligi wyższej: gospodarzem pierwszego/jedynego meczu drużyna z niższej ligi (ZZPN, WMZPN, Podlaski ZPN)
    const n = gorna.length;
    const cele = Array.isArray(bz.vsWyzsza) ? bz.vsWyzsza.map((m) => gorna[m - 1]) : bz.vsWyzsza === "przedostatni" ? [gorna[n - 2]] : bz.vsWyzsza === "pierwszySpadkowy" ? [gorna[Math.max(0, n - reg.spadekMin)]] : [gorna[Math.max(0, n - reg.spadekMin - 1)]];
    let uczestnicy = moi;
    if (bz.uczestnikow > cele.length && moi.length) { // najpierw runda z wicemistrzami innych grup
      uczestnicy = moi.filter((id) => mecz(silaKlubu(s, id), silaWirt, s.kluby[id].nazwa, "wicemistrz innej grupy", id));
    }
    uczestnicy.slice(0, cele.length).forEach((id, k) => {
      const cel = cele[k]; if (!cel) return;
      if (mecz(silaKlubu(s, id), silaKlubu(s, cel), s.kluby[id].nazwa, s.kluby[cel].nazwa, id, cel)) { out.awans.push(id); out.wymuszonySpadek.push(cel); }
      else if (bz.vsWyzsza === "pierwszySpadkowy") out.uratowani.push(cel); // najwyżej sklasyfikowany spadkowicz obronił się w barażu
    });
    return out;
  }
  if (bz.uczestnikow <= moi.length) { // baraż wewnątrz Twojej grupy (np. mini-baraż 2.–5.)
    out.awans = baraz(s, moi.slice(0, bz.uczestnikow), bz.awansuje, "awans", bz.format);
    return out;
  }
  // baraż z drużynami innych grup: każdy nasz uczestnik musi wygrać log2(uczestników/awansujących) rund
  const rundy = Math.max(1, Math.round(Math.log2(bz.uczestnikow / Math.max(1, bz.awansuje))));
  for (const id of moi) {
    let ok = true;
    for (let r = 0; r < rundy && ok; r++) ok = mecz(silaKlubu(s, id), silaWirt * (1 + r * 0.02), s.kluby[id].nazwa, r === rundy - 1 ? "rywal w finale baraży" : "wicemistrz innej grupy", id);
    if (ok && out.awans.length < bz.awansuje) out.awans.push(id);
  }
  out.wirtualnychZwyciezcow = Math.max(0, bz.awansuje - out.awans.length);
  return out;
}

// ——— Granice lig centralnych wg PZPN 2026/27 (uchwały VI/77, VI/78 z 14.05.2026; VI/85 z 7.06.2024) ———
/** Siła „wirtualnego" rywala z grupy spoza symulacji (np. wicemistrz innej grupy III ligi) — średnia czołówki symulowanej ligi. */
function silaWirtualna(s: StanGry, ids: string[]): number {
  const t = ids.filter(Boolean).map((id) => silaKlubu(s, id));
  return (t.length ? t.reduce((a, b) => a + b, 0) / t.length : 55) * los(0.94, 1.06);
}
/** Prawdziwy klub z danego województwa, który „przychodzi" z rozgrywek spoza symulacji (mistrz IV ligi innego województwa,
 *  zwycięzca baraży innej grupy): najpierw kluby, które wcześniej wypadły z piramidy, potem kluby z danych (IV liga, III liga). */
function klubZWojewodztwa(s: StanGry, woj: string, poziom: number, zrodla: string[] = []): string | null {
  const wGrze = new Set([...s.ligi.flatMap((l) => l.kluby).map((id) => s.kluby[id]?.nazwa), ...wprowadzoneTeraz]);
  const poza = Object.values(s.kluby).filter((k) => k.pozaPiramida && !k.wycofany && !k.rezerwaDla && !/\s(II|III|IV)(\s|$)/.test(k.nazwa) && wojKlubu(k) === woj && !wGrze.has(k.nazwa));
  if (poza.length) { const k = [...poza].sort((a, b) => b.renoma - a.renoma)[Math.min(poza.length - 1, losInt(0, 2))]; return wprowadzKlub(s, k, poziom); }
  for (const lg of zrodla) {
    const dane = klubyLigiZDanych(lg).filter((d) => !wGrze.has(d.nazwa) && !wycofanyKlub(s, d.nazwa) && !/\s(II|III|IV)(\s|$)/.test(d.nazwa) && (wojKlubu(d) === woj || !wojKlubu(d)));
    if (dane.length) return wprowadzKlub(s, dane[losInt(0, Math.min(dane.length - 1, 4))], poziom);
  }
  return null;
}
/** Klub z innej grupy III ligi (zwycięzca baraży spoza symulacji). */
function klubZGrupy(s: StanGry, grupy: string[], poziom: number): string | null {
  const wGrze = new Set([...s.ligi.flatMap((l) => l.kluby).map((id) => s.kluby[id]?.nazwa), ...wprowadzoneTeraz]);
  const dane = tasuj(grupy.flatMap((g) => klubyLigiZDanych(g))).filter((d) => !wGrze.has(d.nazwa) && !wycofanyKlub(s, d.nazwa) && !/\s(II|III|IV)(\s|$)/.test(d.nazwa));
  return dane.length ? wprowadzKlub(s, dane[0], poziom) : null;
}

const WICE_INNEJ_GRUPY = "wicemistrz innej grupy 3. Ligi";
/** R101: klub gracza wycofany z baraży o awans z braku licencji (przygotujBarazeGracza) — w drabince PZPN jego miejsce bierze kolejna drużyna. */
const bezBarazyGracza = (s: StanGry, id: string) => id === s.mojKlub && s.barazeGracza?.sezon === s.sezon && s.barazeGracza.kontekst === "awans" && !!s.barazeGracza.koniec && !s.barazeGracza.mecze.length && brakLicencjiNaAwans(s);
/** II liga ↔ III liga (VI/78 art. 11): mistrz Twojej grupy III ligi awansuje bezpośrednio; II liga 15–18 spada;
 *  I etap baraży — 4 wicemistrzów grup, 2 mecze (pary i gospodarze losowani, dogrywka i karne);
 *  II etap — zwycięzcy grają DWUMECZE z 13. i 14. drużyną II ligi (pierwszy mecz u drużyny z III ligi). */
function granicaIIiIII(s: StanGry, gorna: string[], dolnaE: string[]): { awans: string[]; wirt: string[]; spadaja: string[] } {
  const nazwaG = s.ligi[2].nazwa, nazwaD = s.ligi[3].nazwa;
  // R101 (sesja 2): wicemistrz gracza bez licencji nie przystępuje do baraży (przygotujBarazeGracza: mecze = []) — jego miejsce
  // w barażach bierze kolejna drużyna tabeli; wcześniej z grupy gracza nikt nie grał, a miejsce dostawał klub spoza symulacji
  const mistrz = dolnaE[0], wice = dolnaE.slice(1).find((x) => !bezBarazyGracza(s, x));
  const awans = mistrz ? [mistrz] : [], wirt: string[] = [];
  const spadaja = gorna.slice(Math.max(0, gorna.length - 4)); // 15–18 bezpośrednio
  if (!wice || gorna.length < 16) return { awans, wirt, spadaja };
  const moj = (id?: string) => !!id && id === s.mojKlub;
  const sV = () => silaWirtualna(s, dolnaE.slice(1, 5));
  const bg = s.barazeGracza?.sezon === s.sezon && s.barazeGracza.format === "IIiIII" && !bezBarazyGracza(s, s.mojKlub) ? s.barazeGracza : null;
  if (bg) return granicaIIiIIIGracz(s, bg, gorna, dolnaE, awans, wirt, spadaja, sV);
  // I etap: 4 wicemistrzów (Twój + 3 z grup spoza symulacji), losowanie par i gospodarzy
  type U = { id?: string; sila: number };
  const uczestnicy: U[] = tasuj([{ id: wice, sila: silaKlubu(s, wice) }, { sila: sV() }, { sila: sV() }, { sila: sV() }]);
  const zwyc1: U[] = [];
  for (const [a, b] of [[uczestnicy[0], uczestnicy[1]], [uczestnicy[2], uczestnicy[3]]]) {
    const r = rozstrzygnij(a.sila, b.sila, { dogrywka: true });
    const w = r.zwyciezca === "dom" ? a : b;
    zwyc1.push(w);
    { const nz = (u: U) => (u.id ? s.kluby[u.id].nazwa : WICE_INNEJ_GRUPY); // [rozgrywki] dziennik baraży o 2. Ligę
      dziennikBaraz(s, { liga: nazwaD, etap: "baraż o 2. Ligę — I etap (wicemistrzowie grup)", dom: nz(a), gosc: nz(b), wynik: r.tekst, zwyciezca: nz(w), gracza: moj(a.id) || moj(b.id) }); }
    if (moj(a.id) || moj(b.id)) {
      const uSiebie = moj(a.id);
      wiadomosc(s, moj(w.id) ? `⚽ Baraże o II ligę — I etap (${uSiebie ? "u siebie" : "na wyjeździe"}, wicemistrz innej grupy): ${r.tekst} — wygrana! Teraz dwumecz z drużyną II ligi.`
        : `⚽ Baraże o II ligę — I etap (${uSiebie ? "u siebie" : "na wyjeździe"}): ${r.tekst} — porażka, zostajecie w III lidze.`);
    }
  }
  // II etap: losowanie, kto gra z 13., a kto z 14. drużyną II ligi; dwumecz, pierwszy mecz u drużyny z III ligi
  const [p1, p2] = tasuj(zwyc1);
  const g13 = gorna[gorna.length - 6], g14 = gorna[gorna.length - 5];
  for (const [u, g] of [[p1, g13], [p2, g14]] as [U, string][]) {
    const d = dwumecz(u.sila, silaKlubu(s, g));
    const wygralIII = d.zwyciezcaA;
    { const nu = u.id ? s.kluby[u.id].nazwa : WICE_INNEJ_GRUPY;
      dziennikBaraz(s, { liga: nazwaG, etap: `baraż o 2. Ligę — II etap (dwumecz z ${gorna.indexOf(g) + 1}. drużyną)`, dom: nu, gosc: s.kluby[g].nazwa, wynik: d.tekst, zwyciezca: wygralIII ? nu : s.kluby[g].nazwa, gracza: moj(u.id) || moj(g) }); }
    if (moj(u.id) || moj(g)) {
      const ja = moj(u.id) ? "III" : "II";
      const wygralem = ja === "III" ? wygralIII : !wygralIII;
      wiadomosc(s, `⚽ Baraże o II ligę — II etap, dwumecz ${moj(u.id) ? `${zKlubem(s.kluby[g].nazwa)}` : "z wicemistrzem grupy III ligi"}: ${d.tekst} — ${wygralem ? (ja === "III" ? "AWANS do II ligi!" : "UTRZYMANIE w II lidze!") : (ja === "III" ? "porażka, zostajecie w III lidze." : "spadek do III ligi.")}`);
    }
    if (!wygralIII) continue;
    spadaja.push(g);
    if (u.id) awans.push(u.id);
    else { const id = klubZGrupy(s, rodzenstwo(nazwaG, nazwaD), 3); if (id) wirt.push(id); }
  }
  return { awans, wirt, spadaja };
}


/** II↔III liga, gdy grałeś baraże (jako wicemistrz III ligi albo 13./14. drużyna II ligi) — wyniki z Twoich meczów,
 *  reszta drabinki symulowana. */
function granicaIIiIIIGracz(s: StanGry, bg: NonNullable<StanGry["barazeGracza"]>, gorna: string[], dolnaE: string[], awans: string[], wirt: string[], spadaja: string[], sV: () => number) {
  const g13 = gorna[gorna.length - 6], g14 = gorna[gorna.length - 5];
  const nazwaG = s.ligi[2].nazwa, nazwaD = s.ligi[3].nazwa, N = (id?: string) => (id ? s.kluby[id]?.nazwa ?? id : WICE_INNEJ_GRUPY);
  for (const m of bg.mecze) if (m.wynik) dziennikBaraz(s, { liga: m.runda === "I etap" ? nazwaD : nazwaG, etap: `baraż o 2. Ligę — ${m.runda === "I etap" ? "I etap (wicemistrzowie grup)" : `II etap, ${m.runda}`}`, dom: N(m.dom), gosc: N(m.gosc), wynik: m.wynik, zwyciezca: m.zwyc ? N(m.zwyc) : "—", gracza: true });
  const zwDwumeczu = bg.mecze.find((m) => m.noga === 2)?.zwyc;
  const etap1 = bg.mecze.find((m) => m.runda === "I etap");
  const gdzieII = bg.rywalII ?? (bg.rola === "II" ? s.mojKlub : undefined);
  // Twój dwumecz (jeśli doszedł do skutku)
  if (gdzieII && zwDwumeczu) {
    const III = bg.mecze.find((m) => m.noga === 1)!.dom === gdzieII ? bg.mecze.find((m) => m.noga === 1)!.gosc : bg.mecze.find((m) => m.noga === 1)!.dom;
    if (zwDwumeczu !== gdzieII) { spadaja.push(gdzieII); if (III === s.mojKlub) awans.push(III); else { s.kluby[III].pozaPiramida = false; wirt.push(III); } }
  }
  // drugi dwumecz: pozostała drużyna II ligi vs zwycięzca drugiej pary I etapu
  const inny2L = gdzieII === g13 ? g14 : gdzieII === g14 ? g13 : (bg.rola === "III" && etap1?.zwyc !== s.mojKlub ? (szansa(0.5) ? g13 : g14) : undefined);
  const lista2L = gdzieII ? [inny2L] : [g13, g14];
  // gdy przegrałeś I etap: Twój rywal z I etapu gra dwumecz z jedną z drużyn II ligi
  const zwyciezcyI: { id?: string; sila: number }[] = [];
  if (bg.rola === "III" && etap1?.zwyc && etap1.zwyc !== s.mojKlub) zwyciezcyI.push({ id: etap1.zwyc, sila: silaKlubu(s, etap1.zwyc) });
  if (bg.rola === "II") { const wice = dolnaE[1]; if (wice) { const r = rozstrzygnij(silaKlubu(s, wice), sV(), { dogrywka: true }); zwyciezcyI.push(r.zwyciezca === "dom" ? { id: wice, sila: silaKlubu(s, wice) } : { sila: sV() });
    dziennikBaraz(s, { liga: nazwaD, etap: "baraż o 2. Ligę — I etap (wicemistrzowie grup)", dom: N(wice), gosc: N(), wynik: r.tekst, zwyciezca: r.zwyciezca === "dom" ? N(wice) : N() }); } }
  while (zwyciezcyI.length < lista2L.filter(Boolean).length) zwyciezcyI.push({ sila: sV() });
  lista2L.filter(Boolean).forEach((g, i) => {
    const u = zwyciezcyI[i]; const d = dwumecz(u.sila, silaKlubu(s, g!));
    dziennikBaraz(s, { liga: nazwaG, etap: `baraż o 2. Ligę — II etap (dwumecz z ${gorna.indexOf(g!) + 1}. drużyną)`, dom: N(u.id), gosc: N(g), wynik: d.tekst, zwyciezca: d.zwyciezcaA ? N(u.id) : N(g) });
    if (!d.zwyciezcaA) return;
    spadaja.push(g!);
    if (u.id) { if (u.id !== dolnaE[1]) s.kluby[u.id].pozaPiramida = false; (u.id === dolnaE[1] ? awans : wirt).push(u.id); }
    else { const id = klubZGrupy(s, rodzenstwo(s.ligi[2].nazwa, s.ligi[3].nazwa), 3); if (id) wirt.push(id); }
  });
  return { awans, wirt, spadaja };
}
/** III liga ↔ IV liga (uchwała VI/85, art. 5–6): w grupie III ligi awansują mistrzowie IV lig wszystkich jej województw
 *  oraz zwycięzca baraży ich wicemistrzów (półfinały i finał — jeden mecz, pary i gospodarze losowani). */
function granicaIIIiIV(s: StanGry, dolnaE: string[]): { awans: string[]; wirt: string[] } {
  const nazwaG = s.ligi[3].nazwa, nazwaD = s.ligi[4].nazwa;
  const mojeWoj = wojLigi(nazwaD)?.[0];
  const wojGrupy = (wojLigi(nazwaG) ?? []).filter((w) => w !== mojeWoj);
  // R101 (sesja 2): wicemistrz gracza bez licencji nie przystępuje do baraży (przygotujBarazeGracza: mecze = []) — jego miejsce
  // w barażach bierze kolejna drużyna tabeli; wcześniej z grupy gracza nikt nie grał, a miejsce dostawał klub spoza symulacji
  const mistrz = dolnaE[0], wice = dolnaE.slice(1).find((x) => !bezBarazyGracza(s, x));
  const awans = mistrz ? [mistrz] : [], wirt: string[] = [];
  const zrodlaWoj = (w: string) => { const out: string[] = []; for (const g of rodzenstwo(nazwaG, nazwaD)) if ((wojLigi(g) ?? []).includes(w as never)) out.push(g); return out; };
  // mistrzowie IV lig pozostałych województw grupy
  for (const w of wojGrupy) { const id = klubZWojewodztwa(s, w, 4, zrodlaWoj(w)); if (id) wirt.push(id); }
  if (!wice) return { awans, wirt };
  const bg = s.barazeGracza?.sezon === s.sezon && s.barazeGracza.format === "IIIiIV" && !bezBarazyGracza(s, s.mojKlub) ? s.barazeGracza : null;
  if (bg) { // Twoje baraże rozegrane (na żywo/symulacja) — rozstrzygnięcie z ich wyników
    const fin = bg.mecze.find((m) => m.runda === "Finał");
    const zw = fin?.zwyc ?? bg.mecze.find((m) => m.runda === "Półfinał" && m.zwyc && m.zwyc !== s.mojKlub)?.zwyc;
    let zwyciezca = fin?.zwyc;
    if (!zwyciezca && zw) { // przegrałeś półfinał — rywal gra finał z wirtualnym zwycięzcą drugiego półfinału
      const r = rozstrzygnij(silaKlubu(s, zw), silaWirtualna(s, dolnaE.slice(1, 4)), { dogrywka: true });
      zwyciezca = r.zwyciezca === "dom" ? zw : undefined;
    }
    if (zwyciezca === s.mojKlub) awans.push(s.mojKlub);
    else if (zwyciezca) { s.kluby[zwyciezca].pozaPiramida = false; wirt.push(zwyciezca); }
    else { const w = wojGrupy[losInt(0, Math.max(0, wojGrupy.length - 1))]; const id = w ? klubZWojewodztwa(s, w, 4, zrodlaWoj(w)) : null; if (id) wirt.push(id); }
    return { awans, wirt };
  }
  // baraż wicemistrzów: Twój + 3 z pozostałych województw grupy
  type U = { id?: string; sila: number; woj?: string };
  const sV = () => silaWirtualna(s, dolnaE.slice(1, 4));
  const pula: U[] = tasuj([{ id: wice, sila: silaKlubu(s, wice) }, ...wojGrupy.slice(0, 3).map((w) => ({ sila: sV(), woj: w }))]);
  while (pula.length < 4) pula.push({ sila: sV() });
  const gra = (a: U, b: U, runda: string): U => {
    const r = rozstrzygnij(a.sila, b.sila, { dogrywka: dogrywkaWBarazu(s, 4) });
    const w = r.zwyciezca === "dom" ? a : b;
    if (a.id === s.mojKlub || b.id === s.mojKlub) {
      const uSiebie = a.id === s.mojKlub;
      wiadomosc(s, w.id === s.mojKlub ? `⚽ Baraże o III ligę — ${runda} (${uSiebie ? "u siebie" : "na wyjeździe"}, wicemistrz IV ligi ${uSiebie ? (b.woj ?? "") : (a.woj ?? "")}): ${r.tekst} — wygrana!`
        : `⚽ Baraże o III ligę — ${runda} (${uSiebie ? "u siebie" : "na wyjeździe"}): ${r.tekst} — porażka.`);
    }
    return w;
  };
  const f1 = gra(pula[0], pula[1], "półfinał"), f2 = gra(pula[2], pula[3], "półfinał");
  const [fa, fb] = tasuj([f1, f2]); // gospodarz finału losowany
  const zw = gra(fa, fb, "finał");
  if (zw.id) { awans.push(zw.id); if (zw.id === s.mojKlub) wiadomosc(s, "🎉 Awans do III ligi przez baraże wicemistrzów IV lig!"); }
  else { const id = zw.woj ? klubZWojewodztwa(s, zw.woj, 4, zrodlaWoj(zw.woj)) : null; if (id) wirt.push(id); }
  return { awans, wirt };
}
/** Wprowadza do piramidy klub z danych (reaktywuje go, jeśli wcześniej z niej wypadł). Kadra generowana na poziomie `poziom`. */
function wprowadzKlub(s: StanGry, d: { nazwa: string; skrot: string; miasto: string; herb?: string; stadion?: string; adres?: string }, poziom: number): string {
  wprowadzoneTeraz.add(d.nazwa);
  const wojDocel = (() => { const w = wojLigi(s.ligi[poziom - 1]?.nazwa ?? ""); return w && w.length === 1 ? w[0] : undefined; })();
  const stary = Object.values(s.kluby).find((k) => k.nazwa === d.nazwa && k.pozaPiramida);
  if (stary) {
    stary.pozaPiramida = false; stary.wycofany = undefined; /* 2.1.28: kto wraca do ligi, nie jest już wycofany — inaczej klub AI nie dobierał zawodników i po kilku sezonach miał jednego */ stary.poziom = poziom; if (!stary.woj && wojDocel) stary.woj = wojDocel;
    delete (stary as Klub & { goscPP?: number }).goscPP; // B2 (2.1.22): klub w piramidzie nie jest już gościem PP
    if (stary.zawodnicy.length < 15) { for (const poz of KADRA) { const z = nowyZawodnik(s, poziom, poz); z.klubId = stary.id; stary.zawodnicy.push(z.id); } nadajNumery(s, stary); }
    return stary.id;
  }
  const wzor = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.pozaLiga) ?? s.kluby[s.mojKlub];
  const id = noweId(s, "k");
  // SIL-009: nowy klub budowany z jawnej listy pól (wcześniej płytka kopia innego klubu — współdzielony sztab, raty,
  // sankcje, trybuny, herb i barwy, a nawet trener i kasa wzorca, czasem klubu gracza).
  const renoma = Math.max(0.1, (wzor?.renoma ?? 0.2) * 0.9);
  const k: Klub = { id, nazwa: d.nazwa, skrot: d.skrot, miasto: d.miasto, herb: d.herb, poziom, zawodnicy: [], prawdziwy: true, renoma,
    kasa: Math.round(kasaStartu(s, poziom) * los(0.6, 1.2) / 100) * 100,
    ...generujStadion(d.miasto, poziom, renoma),
    adres: d.adres ?? `ul. Sportowa ${losInt(1, 40)}, ${d.miasto}`, obiekty: { gastronomia: 0, parking: 0, sklep: 0 }, juniorzy: [] };
  if (d.stadion) k.stadion = d.stadion;
  k.murawa = poziom <= 2 ? "podgrzewana" : poziom <= 4 ? "naturalna" : szansa(0.7) ? "sztuczna" : "naturalna";
  if (wojDocel) k.woj = wojDocel;
  przypiszTrenera(s, k);
  obsadzSztabKlubu(s, k);
  s.kluby[id] = k;
  for (const poz of KADRA) { const z = nowyZawodnik(s, poziom, poz); z.klubId = id; k.zawodnicy.push(z.id); }
  nadajNumery(s, k);
  return id;
}
/** Zakłada nowy klub w najniższej lidze (miejscowość z okręgu, w której nie ma jeszcze klubu o tej nazwie).
 *  Eksport: program nowego sezonu (podgląd #1160) i testery — ta sama ścieżka co w przejściu sezonu. */
export function zalozNowyKlub(s: StanGry, ost: number, n = 0): string | null {
  // #1160 generatorNowychKlubow: gdy jest pula prawdziwych miejscowości województwa — fikcyjny klub tylko z puli (prawdziwa
  // miejscowość, ulica i boisko z OSM); pula okręgu wyczerpana → brak zgłoszenia (geografii nie wymyślamy).
  if (maPuleNowych(s, ost)) {
    const id = zalozKlubZPuli(s, ost, wprowadzKlub, n);
    if (id) { const k = s.kluby[id]; wiadomosc(s, `🆕 Nowy klub: ${k.nazwa} (założony ${k.zalozony}, ${k.adres}) — zgłoszony do rozgrywek ${s.ligi[ost].nazwa}, zaczyna od najniższej klasy.`); }
    return id;
  }
  // generatorEpoki: miejscowości z okręgu tej grupy (dane gry, także nowe województwa) i nazwa realistyczna dla regionu
  const okreg = miejscowosciOkregu(s, ost);
  const miasta = okreg.length ? okreg : [...new Set(s.ligi.slice(Math.max(0, ost - 2)).flatMap((l) => l.kluby).map((id) => s.kluby[id]?.miasto).filter(Boolean))] as string[];
  if (!miasta.length) return null;
  const woj = wojLigi(s.ligi[ost].nazwa)?.[0];
  for (let p = 0; p < 10; p++) {
    const miasto = wybierz(miasta);
    const { nazwa } = nazwaNowegoKlubu(s, stanSwiata(s).ziarno, miasto, woj, s.sezon + 1, p + Object.keys(s.kluby).length);
    if (Object.values(s.kluby).some((k) => k.nazwa === nazwa) || wprowadzoneTeraz.has(nazwa)) continue;
    const id = wprowadzKlub(s, { nazwa, skrot: skrotKlubu(nazwa), miasto, stadion: /^(UKS|AP|Akademia)|Academy/.test(nazwa) ? `Orlik ${wMiejscowosci(miasto)}` : `Boisko ${wMiejscowosci(miasto)}` }, ost + 1);
    const k = s.kluby[id];
    k.prawdziwy = false; k.zalozony = s.sezon + 1; k.renoma = 0.05; k.kasa = Math.round(k.kasa * 0.5); k.pojemnosc = 100;
    nadajTozsamosc(s, k, s.sezon + 1); // barwy, herb, przydomek z DNA klubu (spójne z nazwą)
    wiadomosc(s, `🆕 Nowy klub: ${nazwa} (założony ${s.sezon + 1}) — zgłoszony do rozgrywek ${s.ligi[ost].nazwa}, zaczyna od najniższej klasy.`);
    return id;
  }
  return null;
}
/** Klub opuszcza symulowaną piramidę (gra dalej w lidze swojego regionu, której gra nie rozgrywa). Zostaje w świecie (zawodnicy, historia). */
function opuscPiramide(s: StanGry, id: string) {
  const k = s.kluby[id];
  if (!k || id === s.mojKlub) return;
  k.pozaPiramida = true;
  s.oferty = s.oferty.filter((o) => o.klubId !== id);
  // Kadra klubu poza symulacją nie jest potrzebna (zapis nie puchnie) — przy powrocie klub dostaje nową kadrę.
  const ids = new Set(k.zawodnicy);
  for (const zid of k.zawodnicy) delete s.zawodnicy[zid];
  k.zawodnicy = [];
  s.wolni = s.wolni.filter((x) => !ids.has(x));
}
/** Nowe zgłoszenia do najniższej ligi: kluby z grup tej samej klasy w regionie (z danych), których nie ma w grze. */
/** Nazwy klubów wprowadzonych w bieżącym przebiegu nowySezon (jeszcze nie w s.ligi) — bez dublowania tego samego klubu. */
let wprowadzoneTeraz = new Set<string>();
let zarzadPrzedOcena = 50;
/** generatorAwansowSpadkow (IX/140 § 19): klub wycofany z rozgrywek nie wraca przez uzupełnianie lig przed terminem reaktywacji. */
function wycofanyKlub(s: StanGry, nazwa: string): boolean {
  return Object.values(s.kluby).some((k) => k.nazwa === nazwa && k.pozaPiramida && !!k.wycofany);
}
/** #1160: ile nowych klubów z puli zgłoszono już do grupy `ost` na nadchodzący sezon (limit 3 na grupę — wszystkie ścieżki). */
const nowychZPuli = (s: StanGry, ost: number) => Object.values(s.kluby).filter((k) => k.adresUrzedowy && k.zalozony === s.sezon + 1 && k.poziom === ost + 1).length;
function uzupelnijLige(s: StanGry, ost: number, ile: number): string[] {
  const nazwa = s.ligi[ost].nazwa;
  // generatorAwansowSpadkow (IX/140 § 2 ust. 7): rezerwy nie wchodzą do klasy, w której (albo niżej) gra ich pierwszy zespół
  // …ani do klasy, w której (albo niżej) gra zespół rezerw tego klubu o niższym numerze („III” nie wraca z danych obok „II”)
  const NR: Record<string, number> = { II: 2, III: 3, IV: 4 }, RZ = /\s(II|III|IV)(?=\s|$)/;
  const rezerwyKolizja = (n: string) => {
    const m = RZ.exec(n); if (!m) return false; const baza = n.replace(RZ, ""), nr = NR[m[1]];
    return Object.values(s.kluby).some((k) => !k.pozaPiramida && k.poziom >= ost + 1 && k.nazwa !== n
      && (k.nazwa === baza || (k.nazwa.replace(RZ, "") === baza && (NR[RZ.exec(k.nazwa)?.[1] ?? ""] ?? 99) < nr)));
  };
  const wGrze = new Set([...s.ligi.flatMap((l) => l.kluby).map((id) => s.kluby[id]?.nazwa), ...wprowadzoneTeraz]);
  const kandydaci = [...klubyLigiZDanych(nazwa), ...(s.ligi[ost - 1] ? rodzenstwo(s.ligi[ost - 1].nazwa, nazwa).flatMap((g) => klubyLigiZDanych(g)) : [])]
    .filter((d) => !wGrze.has(d.nazwa) && trafiaDo(d, s.ligi[ost - 1]?.nazwa ?? nazwa, nazwa) && !rezerwyKolizja(d.nazwa) && !wycofanyKlub(s, d.nazwa));
  const out: string[] = [];
  for (const d of tasuj(kandydaci).slice(0, ile)) { out.push(wprowadzKlub(s, d, ost + 1)); wprowadzoneTeraz.add(d.nazwa); }
  while (out.length < ile) {
    // #1160: luka w najniższej klasie — najpierw nowe zgłoszenie z puli prawdziwych miejscowości (łącznie najwyżej 3 na grupę
    // w sezonie), dopiero potem dotychczasowy model (nazwa z miejscowości okręgu)
    if (ost === s.ligi.length - 1 && maPuleNowych(s, ost) && nowychZPuli(s, ost) < 3) {
      const idP = zalozNowyKlub(s, ost, 10 + out.length);
      if (idP) { out.push(idP); continue; }
    }
    const okreg = miejscowosciOkregu(s, ost);
    const miasto = okreg.length ? okreg[(s.sezon * 7 + out.length * 13 + Object.keys(s.kluby).length) % okreg.length] : s.kluby[s.ligi[ost].kluby[out.length % s.ligi[ost].kluby.length]]?.miasto ?? "Gmina";
    const zajete = new Set([...Object.values(s.kluby).map((k) => k.nazwa), ...wprowadzoneTeraz]);
    let nazwaN = nazwaNowegoKlubu(s, stanSwiata(s).ziarno, miasto, wojLigi(nazwa)?.[0], s.sezon + 1, out.length).nazwa;
    for (let p = 1; p < 20 && zajete.has(nazwaN); p++) nazwaN = nazwaNowegoKlubu(s, stanSwiata(s).ziarno, miasto, wojLigi(nazwa)?.[0], s.sezon + 1, out.length + p * 31).nazwa;
    if (zajete.has(nazwaN)) nazwaN = `${wybierz(RDZEN_AMATOR)} ${miasto} ${s.sezon % 100}`;
    const idN = wprowadzKlub(s, { nazwa: nazwaN, skrot: skrotKlubu(nazwaN), miasto }, ost + 1);
    const kN = s.kluby[idN]; kN.prawdziwy = false; kN.zalozony ??= s.sezon + 1; nadajTozsamosc(s, kN, s.sezon + 1);
    out.push(idN);
  }
  return out;
}

/** [rozgrywki] 2.1.22: rozgrywa zaległe mecze z terminem do `dzis` (null — wszystkie; `ligaNazwa` — tylko tej ligi), tą samą ścieżką
 *  co mecz kolejki; wynik trafia do liga.wyniki[kolejka]. Mecz klubu gracza w etapie 1 nie jest przekładany. */
export function rozegrajZalegle(s: StanGry, dzis: Date | null, ligaNazwa?: string, tylko?: ZaleglyMecz): Wynik[] {
  const out: Wynik[] = [];
  const lista = (tylko ? [tylko] : zalegleDo(s, dzis)).filter((z) => !ligaNazwa || z.liga === ligaNazwa);
  if (lista.length) przedMeczamiZaleglymi(s, lista.some((z) => meczGracza(s, z)));
  for (const z of lista) {
    usunZalegly(s, z);
    const liga = s.ligi.find((l) => l.nazwa === z.liga); if (!liga || !liga.kluby.includes(z.dom) || !liga.kluby.includes(z.gosc)) continue;
    const pauzujacy = zawieszeniKlubow(s, [z.dom, z.gosc]); // [rozgrywki] pauza odbywana w meczu zaległym (przegląd 2.1.22 + sonda 10 sezonów)
    for (const kid of [z.dom, z.gosc]) bramkarzAwaryjnyAI(s, s.kluby[kid], uzupelnijKadreAI); // B5 (S6): mecz zaległy też nie bez bramkarza
    const premieZal = zbierajPremieMeczu(); // punkt 41: premie meczu zaległego gracza → raport meczu
    const w = meczKolejki(s, liga, z.kolejka, z.dom, z.gosc, { zalegly: true, data: z.data });
    // S6: powołani na mecz zaległy klubu gracza (rezerwy, juniorzy z dopelnijSklad) wracają do swoich drużyn — jak po kolejce
    if (meczGracza(s, z) && s.powolaniKlubowi?.length) { s.taktyka.sklad = s.taktyka.sklad.filter((id) => !s.powolaniKlubowi!.includes(id)); s.powolaniKlubowi = []; }
    if (!w) { premieZal(); continue; }
    odbadzPauzy(s, pauzujacy);
    (liga.wyniki[z.kolejka] ??= []).push(w); out.push(w);
    poZaleglym(s, liga, z.kolejka, w);
    if (w.dom === s.mojKlub || w.gosc === s.mojKlub) rozliczPremieKontraktowe(s, s.mojKlub);
    { const pm = premieZal(); if (w.dom === s.mojKlub || w.gosc === s.mojKlub) zapiszPremieMeczu(w, pm); }
    if (meczGracza(s, z) && !tylko) wiadomosc(s, `📋 Zaległy mecz ${z.kolejka + 1}. kolejki rozegrany bez Ciebie (drużynę prowadził asystent): ${s.kluby[z.dom]?.nazwa} – ${s.kluby[z.gosc]?.nazwa} ${w.gd}:${w.gg}.`);
    else if (liga === mojaLiga(s) && !meczGracza(s, z)) wiadomosc(s, `📋 Zaległy mecz ${z.kolejka + 1}. kolejki (${z.powod.replace(/\.$/, "")}): ${s.kluby[z.dom]?.nazwa} – ${s.kluby[z.gosc]?.nazwa} ${w.gd}:${w.gg}.`);
  }
  return out;
}
/** Przed meczami zaległymi dnia — to, co zagrajKolejke robi przed meczami kolejki: urazy w dniach, powołania w klubach AI, kontrola
 *  składu gracza w Extranecie. Przy scaleniu S6: tu też bramkarzAwaryjnyAI i dopelnijSklad (jak w zagrajKolejke). */
function przedMeczamiZaleglymi(s: StanGry, gracz: boolean) {
  if (gracz) pzpnPrzedKolejka(s);
  try { powolaniWInnychKlubach(s); } catch { /* jak w zagrajKolejke */ }
  for (const t of synchronizujUrazy(s)) wiadomosc(s, t);
}
/** Po meczu zaległym — to, co po meczu kolejki liczy się per mecz: premie za punkty i zwycięstwa, passa, wydział gier i szatnia. */
function poZaleglym(s: StanGry, liga: Liga, r: number, w: Wynik) {
  const moj = w.dom === s.mojKlub || w.gosc === s.mojKlub;
  { const pp = premiePunktoweKolejki(s, [w]); if (pp > 0 && moj) wiadomosc(s, `💵 Premie za punkty z umów zawodników: ${zl(pp)}.`); }
  premieZwyciestwAmatorow(s, liga, [w]);
  if (moj && !w.walkower) poMeczuWydzial(s, w, s.ligi.indexOf(liga), r);
  if (moj) { try { poKolejceSzatni(s, w); } catch { /* relacje w szatni */ } }
  const kd = s.kluby[w.dom], kg = s.kluby[w.gosc]; if (!kd || !kg) return;
  if (w.gd > w.gg) { kd.seria = (kd.seria ?? 0) > 0 ? (kd.seria ?? 0) + 1 : 1; kg.seria = (kg.seria ?? 0) < 0 ? (kg.seria ?? 0) - 1 : -1; }
  else if (w.gd < w.gg) { kg.seria = (kg.seria ?? 0) > 0 ? (kg.seria ?? 0) + 1 : 1; kd.seria = (kd.seria ?? 0) < 0 ? (kd.seria ?? 0) - 1 : -1; }
  else { kd.seria = 0; kg.seria = 0; }
}

export function nowySezon(s: StanGry) {
  const ostatniDzien = (() => { try { return dataGry(s); } catch { return undefined; } })(); // G136: ostatni dzień starego sezonu — przed awansami (data ze szczebla, na którym klub grał)
  rozegrajZalegle(s, null); // 2.1.22: zaległe mecze — najpóźniej przed rozliczeniem sezonu (np. koniec sezonu po zmianie klubu)
  wlaczPrzelozenia(s); // 2.1.22: zaległe mecze w terminie zastępczym — stary zapis od nowego sezonu
  try { zamrozStalych(s); } catch { /* sesja 7: imiona osób stałych do narodzin ludzi świata w tym przełomie — zanim gałęzie trybu rozejdą losowania */ }
  const skalaGTTeraz = (() => { try { return migrujSkaleGT(s); } catch (e) { console.warn("Skala GT", e); s.skalaGT = 1; return false; } })(); // 2.1.21: stare zapisy — skala ekonomii GT 2025/26 od kolejnego sezonu (generatorFinansow/migracja)
  s.frekwencjaL1 = 1; // sesja 6: stare zapisy — frekwencja I ligi wg raportu GT od kolejnego sezonu (swiat.widzowiePoziomu)
  try { for (const liga of s.ligi) przegladTrenerowLigi(s, liga, tabelaLigi(s, liga).map((w) => w.klubId), "lato", (id) => jestKlubemCzekajacegoCzlowieka(s, id)); } catch (e) { console.warn("przegląd trenerów — lato", e); } // sesja 6 (MODEL): zarządy oceniają sezon — zmiany przed przygotowaniami
  try { rozliczSezonSedziow(s); } catch { /* generator sędziów nie może zatrzymać zmiany sezonu */ } // kolegium: awanse/spadki sędziów
  try { zapewnijPrzynaleznosc(s); } catch { /* przynależność nie może zatrzymać zmiany sezonu */ } // kluby dodane w trakcie sezonu (klub gracza, rezerwy)
  const mZap = (() => { try { return migawkaZapisow(s); } catch { return {}; } })(); // 2.1.9: zapisy umów — stan przed awansami i spadkami
  const styk = (() => { try { return migawkaStykuAI(s); } catch { return undefined; } })(); // G136 (sekcja 352): koniec lig klubów AI — przed awansami i spadkami
  try { nowySezonWlasciwy(s, ostatniDzien); } finally { wprowadzoneTeraz = new Set(); /* lista jednego przełomu — nie przechodzi do następnego ani do innej gry */ for (const id of Object.keys(s.kluby)) { unikalneNazwiska(s, id); uzupelnijNumery(s, s.kluby[id]); } przytnijDoJednejRundy(s); }
  if (styk) { const zmiany: Record<string, number> = {}; for (const [id, p] of Object.entries(styk.poziomy)) { const k = s.kluby[id]; if (k && k.poziom !== p) zmiany[id] = p; }
    s.stykSezonuAI = { sezon: s.sezon, dni: styk.dni, zmiany }; } // G136: ramy lata klubów AI (generatorOkresuPrzygotowawczego/terminy.najwczesniejKlubu)
  try { zmianySwiataNaDzis(s); } catch { /* sesja 7: zmiany prawdziwego świata od nowego sezonu (nazwy lig i klubów, przepisy) */ }
  try { rozliczZapisySezonu(s, mZap, (zid) => s.karieraZawodnika?.zawodnikId === zid); } catch (e) { console.warn("Zapisy umów po sezonie", e); } // premie za awans/utrzymanie/występy/lojalność, obniżka i klauzula po spadku
  try { realniOdchodzaPoSpadku(s, (z, kl) => zapiszTransfer(s, z, kl, undefined, "rozwiazanie")); } catch { /* łowca N24: prawdziwi zawodowcy nie zostają w IV lidze i niżej po spadku klubu */ }
  try { odrealnijImiennikow(s); } catch { /* siatka: generowani nie są imiennikami prawdziwych osób (osobyGenerowane/straz.ts) */ }
  try { straznikKarier(s); } catch { /* ścieżki klubowe po transferach i naborach lata (generatorKarier/sciezka.ts) */ }
  try { porzadkiRezerw(s); } catch { /* rezerwyKlubu: liczniki minut tylko obecnych zawodników */ }
  try { przelomKadrAI(s, uzupelnijKadreAI); } catch (e) { console.warn("Przełom kadr AI", e); } // #78 (po wszystkich odejściach lata): limity kadr, 2 bramkarzy, młodzieżowcy na nowy sezon
  try { komunikatNaszywek(s); } catch { /* generatorBrandinguLig: „Nowe naszywki ligowe na koszulkach” po awansie/spadku/zmianie sponsora ligi */ }
  try { kronikaSezonu(s); } catch { /* łatka 1.13: kronika żywego świata — końce karier, rozwój młodych, karuzela trenerska */ }
  try { for (let i = 0; i < 3 && ujednolicOsoby(s).zmienionych; i++) zapewnijDna(s); } catch { /* unikalność imion i nazwisk nowych osób (nabory, kadry AI, nowi trenerzy) — osobyGenerowane/unikalnosc; strażnik DNA po zmianach może odtworzyć kolizję — bariera aż do braku zmian (parytet 86: po każdym przełomie 0 duplikatów) */ }
  // sesja 2 (zapis = gra bez przerwy): strażnicy, których wczytanie zapisu używa — od razu na koniec przełomu, a nie
  // dopiero przy pierwszym użyciu (zapis tuż po przełomie wczytywał się z przynależnością nowych klubów spoza lig,
  // nowym sezonem trybun i umową nowego sponsora, a gra bez przerwy dostawała je później). Wartości te same.
  try { zapewnijPrzynaleznosc(s); zapewnijTrybuny(s); zapewnijKibiceRelacji(s); stanStatystyk(s); zapewnijWarunki(s); } catch { /* strażnicy nie zatrzymują przełomu */ }
  try { kolnierzePrzyWczytaniu(s.kluby); } catch { /* strażnicy nie zatrzymują przełomu */ }
  if (skalaGTTeraz) komunikatSkaliGT(s);
  przytnijSkrzynke(s); // przejście sezonu dodaje ~80 wiadomości — ważne (nagroda, zarząd, gala, Superpuchar, awanse) zostają (engine/skrzynka.ts)
}
/** R024: art. 15 RSTP FIFA — „sportowo uzasadniona przyczyna”: zawodnik uznany (established professional), który w sezonie
 *  zagrał w mniej niż 10% oficjalnych meczów klubu, może w ciągu 15 dni po ostatnim meczu sezonu rozwiązać umowę
 *  (bez kar sportowych; klub może dochodzić odszkodowania). W grze korzysta z tego zawodnik klubu gracza z umową
 *  zawodową, w wieku 21+, z umiejętnościami na poziomie kadry (nie rezerwowy z braku jakości), niezadowolony z roli. */
function sportowoUzasadnionaPrzyczyna(s: StanGry) {
  const k = s.kluby[s.mojKlub]; const lg = k ? s.ligi[k.poziom - 1] : undefined; if (!k || !lg) return;
  const kolejek = lg.terminarz.length; if (!kolejek) return;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const prog = kadra[Math.min(kadra.length - 1, 13)]?.umiej ?? 0; // „uznany” = w czołowej czternastce kadry pod względem umiejętności
  for (const z of kadra) {
    if (z.kontraktTyp !== "zawodowy" || z.wiek < 21 || z.macierzysty || z.kontraktDo <= s.sezon || z.umiej < prog) continue;
    if ((z.mecze ?? 0) >= kolejek * 0.1 || z.kontuzja > 0) continue; // < 10% meczów — i nie z powodu kontuzji
    if (!(z.prosiOTransfer || z.morale < 35) || !szansa(0.5)) continue;
    k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
    zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
    z.klubId = null; z.kontraktDo = s.sezon; if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
    s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null;
    wiadomosc(s, `📜 ${imieINazwisko(z)} rozwiązał kontrakt ze sportowo uzasadnionej przyczyny: jako zawodnik uznany zagrał w ${z.mecze ?? 0} z ${kolejek} meczów (<10%). Odchodzi jako wolny zawodnik — bez kar sportowych.`);
  }
}
/** R001 + audyt r9 #12/#30: Młodzieżowiec 2.0 — osobne pule (Ekstraklasa 10 mln, 1. Liga 12 mln, 2. Liga 6 mln), punkty za
 *  REALNE minuty młodzieżowców w lidze, Pucharze Polski, pucharach UEFA i reprezentacjach, progi zawodnika, wypożyczenia,
 *  spadkowicz i druga drużyna 50% — engine/mlodziezowiec20. */
function mlodziezowiec20(s: StanGry) { rozliczM20(s, (t) => wiadomosc(s, t)); }
/** N23 (łatka 1.6): dogranie kolejek lig dłuższych niż liga gracza (np. okręgówka 34 kolejki przy klasie C 30) — już przy
 *  końcu sezonu gracza, żeby tabele innych lig na ekranie końca sezonu były końcowe (wcześniej dopiero w nowySezon).
 *  Te same mecze i finanse co dawniej w nowySezonWlasciwy; kolejka rozegrana raz (liga.wyniki[r] już jest → pomijana).
 *  `przywroc`: przy końcu sezonu licznik kolejki wraca do długości ligi gracza (reszta gry czyta s.kolejka). */
function dograjDluzszeLigi(s: StanGry, przywroc: boolean) {
  rozegrajZalegle(s, null); // [rozgrywki] 2.1.22: zaległe mecze lig dłuższych niż liga gracza — przed końcowymi tabelami
  const max = Math.max(...s.ligi.map((l) => l.terminarz.length));
  const start = s.kolejka;
  if (start >= max) return;
  const tvDogr = tvEkstraklasy(s);
  while (s.kolejka < max) {
    const r = s.kolejka;
    for (const liga of s.ligi) {
      if (r >= liga.terminarz.length || liga.wyniki[r]?.length) continue;
      for (const [dom, gosc] of liga.terminarz[r]) for (const kid of [dom, gosc]) bramkarzAwaryjnyAI(s, s.kluby[kid], uzupelnijKadreAI); // B5: mecz w tle nie bez bramkarza
      for (const id of liga.kluby) { const k = s.kluby[id]; if (k && !k.pozaPiramida && !k.pozaLiga && !k.wycofany) finanseKolejkiAI(s, k, Math.max(1, liga.terminarz.length), tvDogr, true); } // SIL-003 (bez meczu w kalendarzu — bilety z planu)
      // [rozgrywki] sonda 10 sezonów: pauzy odbyte w dogranych kolejkach (dotąd zawieszony nie grał, a pauza zostawała — kara
      // wykonywana drugi raz w nowym sezonie) i krótki protokół meczu tła (zt — kartki/gole w relacji, jak w zwykłej kolejce)
      const pauzujacy = zawieszeniKlubow(s, liga.terminarz[r].flat());
      liga.wyniki[r] = liga.terminarz[r].map(([dom, gosc]) =>
        bezWypozyczonychWMeczu(s, dom, gosc, () => zagrajMecz( // P79: klauzula umowy wypożyczenia (skład i ławka)
          s,
          { klubId: dom, sklad: skladKlubuAI(s, dom, formacjaAI(dom, s, gosc)), formacja: formacjaAI(dom, s, gosc), nastawienie: "zrownowazone" },
          { klubId: gosc, sklad: skladKlubuAI(s, gosc, formacjaAI(gosc, s, dom)), formacja: formacjaAI(gosc, s, dom), nastawienie: "zrownowazone" },
          false, { kompakt: true },
        )),
      );
      odbadzPauzy(s, pauzujacy);
    }
    s.kolejka++;
  }
  if (przywroc) s.kolejka = start;
}

/** Numer zespołu klubu: 1 — pierwszy, 2 — „II”, 3 — „III”… (z nazwy rezerw). */
const numerZespolu = (k: Klub): number => !k.rezerwaDla ? 1 : ({ II: 2, III: 3, IV: 4, V: 5 } as Record<string, number>)[/\s(II|III|IV|V)(\s|$)/.exec(k.nazwa)?.[1] ?? "II"] ?? 2;
/** PZPN IX/140 § 2 ust. 6–8: czy w lidze `ids` gra inny zespół tego samego klubu wyższego stopnia (I zespół albo rezerwy z niższym
 *  numerem, np. „II” wobec „III”) — wtedy rezerwy `k` schodzą klasę niżej. */
function wyzszyZespolWLidze(s: StanGry, k: Klub, ids: string[]): boolean {
  if (!k.rezerwaDla) return false;
  if (ids.includes(k.rezerwaDla)) return true;
  const n = numerZespolu(k);
  return ids.some((x) => x !== k.id && s.kluby[x]?.rezerwaDla === k.rezerwaDla && numerZespolu(s.kluby[x]) < n);
}

/** G136 (sekcja 352): ostatni dzień sezonu każdego szczebla (jak dataGry po ostatniej kolejce: poniedziałek po tygodniu ostatniej
 *  kolejki) i szczebel każdego klubu przed awansami i spadkami — lato klubu AI rusza najwcześniej dzień po końcu JEGO ligi. */
function migawkaStykuAI(s: StanGry): { dni: Record<number, string>; poziomy: Record<string, number> } {
  const dni: Record<number, string> = {};
  for (const lg of s.ligi) { const n = lg.terminarz.length; if (n < 1) continue;
    const d = poniedzialekTygodnia(dateKolejki(s.sezon, n, n - 1, kalendarzSzczebla(lg.nazwa, lg.poziom))); d.setDate(d.getDate() + 7);
    dni[lg.poziom] = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  const poziomy: Record<string, number> = {}; for (const k of Object.values(s.kluby)) if (s.ligi[k.poziom - 1]?.kluby.includes(k.id)) poziomy[k.id] = k.poziom;
  return { dni, poziomy };
}
function nowySezonWlasciwy(s: StanGry, ostatniDzien?: Date) {
  wprowadzoneTeraz = new Set();
  wyczyscAwanseSpozaStrefy(s.sezon); // generatorAwansowSpadkow: rejestr awansów spoza strefy (rezerwy, uzupełnienie) — dla testów gry
  skautingNowySezon(s);
  { // rynek testów rotuje co sezon (kandydaci wracają do puli wolnych)
    for (const id of s.testRynek ?? []) { const z = s.zawodnicy[id]; if (z) { z.test = undefined; if (!z.klubId && !s.wolni.includes(id)) s.wolni.push(id); } }
    s.testRynek = [];
  }
  for (let i = 0; i < 4 && barazDoRozegrania(s); i++) symulujBarazGracza(s); // nierozegrane Twoje baraże → symulacja
  dograjDluzszeLigi(s, false); // dogranie pozostałych kolejek w dłuższych ligach (zwykle już przy koniecSezonu — N23)

  { const rt = s.mojKlub ? raportTransferowy(s, s.mojKlub) : null; if (rt && (rt.przyszli || rt.odeszli)) wiadomosc(s, `📊 Raport transferowy ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}: ${opisRaportu(rt, zl)}.`); } // 2.1.19 P80 (obie kariery)
  koniecSezonuRynku(s); sezonKontraktow(s); // 2.0.2: wygasanie umów z agentami // generatorRynku: wykupy z wypożyczeń AI, bonusy z umów (przed zerowaniem statystyk)
  const tabele = s.ligi.map((l) => tabelaLigi(s, l).map((w) => w.klubId));
  const migEpoki = migawkaEpoki(s, tabele); // generator epoki: stan świata na koniec sezonu (porównanie po przejściu)
  // STS Puchar Polski 2026/27 (uchwała PZPN VI/79): runda wejścia zależy od miejsca w POPRZEDNIM sezonie — zapamiętujemy tabele końcowe
  (s as unknown as { _ppPoprz?: { e: string[]; l1: string[]; l2: string[]; sezon: number } })._ppPoprz = { e: tabele[0] ?? [], l1: tabele[1] ?? [], l2: tabele[2] ?? [], sezon: s.sezon };
  const mojPoziom = s.kluby[s.mojKlub].poziom;
  const mojeMiejsce = tabele[mojPoziom - 1].indexOf(s.mojKlub) + 1;
  // Premie sponsorskie za cele sezonu (klauzule umów): awans, podium, utrzymanie, sukces w pucharze.
  {
    const n = tabele[mojPoziom - 1].length; const z = strefyTabeli(s, mojPoziom, n);
    const puchar = !!s.puchar && (s.puchar.faza === "zdobyty" || s.puchar.faza === "kwalifikacja" || (s.puchar.sciezka ?? []).filter((x) => x.awans).length >= 3); // SIL-083: sukces = trofeum albo 3 wygrane rundy (nie surowy indeks rundy)
    for (const sp of aktywniSponsorzy(s)) {
      if (!sp.premia) continue;
      const ok = sp.premia.cel === "awans" ? mojeMiejsce <= Math.max(1, z.awans) : sp.premia.cel === "podium" ? mojeMiejsce <= 3 : sp.premia.cel === "utrzymanie" ? mojeMiejsce <= n - z.spadek : puchar;
      if (ok) { s.kluby[s.mojKlub].kasa += sp.premia.kwota; zapiszPremieCelu(s, sp); wiadomosc(s, `💰 ${sp.nazwa} wypłaca premię za ${({ awans: "awans", podium: "miejsce na podium", utrzymanie: "utrzymanie", puchar: "sukces w pucharze" })[sp.premia.cel]}: ${zl(sp.premia.kwota)}.`); }
    }
  }
  superpucharPolski(s, tabele[0] ?? []); // Superpuchar Polski: mistrz vs zdobywca Pucharu Polski (przed nowym sezonem)
  // Kwalifikacja do europejskich pucharów (wg miejsca w Ekstraklasie + zdobycia Pucharu Polski).
  const zPP = s.puchar?.zdobywcaGlowny; const msPP = zPP ? (tabele[0]?.indexOf(zPP) ?? -1) + 1 || undefined : undefined;
  const kwalEuropa = kwalifikacjaEuropejska(mojPoziom, mojeMiejsce, zPP === s.mojKlub, msPP);
  // B4: renoma/prestiż ewoluuje z wynikami sezonu — mistrzowie łagodnie rosną, ogon tabeli opada (kumuluje się przez lata;
  // osobno od skokowego +0,1/−0,1 za awans/spadek). Dzięki temu klub przez lata ponadprzeciętny realnie zyskuje na prestiżu.
  for (let i = 0; i < s.ligi.length; i++) {
    const t = tabele[i];
    for (let r = 0; r < t.length; r++) {
      const k = s.kluby[t[r]];
      if (!k) continue;
      const perf = t.length > 1 ? (0.5 - r / (t.length - 1)) * 2 : 0; // +1 mistrz … −1 ostatni
      k.renoma = Math.max(0.02, Math.min(1, k.renoma + perf * 0.012));
    }
  }
  const nowe: string[][] = tabele.map((t) => [...t]);
  // ——— Awanse i spadki z zachowaniem REGIONÓW (PZPN/ZPN) ———
  // Spadkowicz trafia tylko do ligi swojego województwa / podokręgu. Kto spada „do innego regionu", opuszcza
  // symulowaną piramidę (gra dalej w swojej lidze, poza Twoją ścieżką). Liczba spadających z ligi zależy od tego,
  // ilu klubów z jej regionu spadło z góry (jak „spadek zależny" w regulaminach ZPN), więc rozmiary lig się nie zmieniają.
  { const t = zastosujReorganizacje(s); if (t) wiadomosc(s, t); } // reorganizacja ZPN (zmiana liczby awansów)
  const zGory: string[][] = s.ligi.map(() => []);   // przybyli z wyższej ligi (zgodni regionalnie)
  const wGore: string[][] = s.ligi.map(() => []);   // awansowali z danej ligi wyżej
  const wychodza: string[] = [];                    // opuszczają symulowaną piramidę
  const fuzjeB = new Map<string, string>();         // #22: klub wchłonięty w fuzji → klub przejmujący (miejsce zwalnia się w jego lidze)
  { const t = wykonajFuzjeGracza(s, fuzjeB); if (t) wiadomosc(s, t); } // #22: fuzja zatwierdzona przez gracza (lista2Reszta)
  let spadloZWyzszej = 0;                           // generatorAwansowSpadkow: spadkowicze z ligi wyżej w tym przejściu (parzystość baraży OZPN)
  for (let i = 0; i < s.ligi.length - 1; i++) {
    const n = s.wymiana[i];
    const gorna = tabele[i];      // wyższa liga (spadki)
    const dolna = tabele[i + 1];  // niższa liga (awanse)
    // PZPN: zespół rezerw nie może awansować do ligi pierwszego zespołu (ani wyżej) — pomijamy go, slot bierze kolejny klub.
    const dolnaE = dolna.filter((id) => { const k = s.kluby[id]; return !fuzjeB.has(id) && !(k.rezerwaDla && (wyzszeZespoly(s, id).some((w) => (i + 1) <= (s.kluby[w]?.poziom ?? 99)) || i + 1 <= 2)); }); // rezerwy: najwyżej II liga (PZPN) i zawsze niżej niż pierwszy zespół
    const reg = regulaGranicy(s, i); // regulamin wojewódzkiego ZPN / podokręgu 2026/27 (IV liga i niżej)
    let { b, rb } = reg ? { b: 0, rb: 0 } : regulyBarazy(i + 1, n);
    if (dolnaE.length < n + b) b = 0;  // za mało drużyn na baraż awansowy
    if (gorna.length < n + rb) rb = 0; // za mało na baraż o utrzymanie
    // Awans: (n-b) bezpośrednio z czoła + b wyłonionych w barażu spośród kolejnych drużyn.
    const directUp = reg ? Math.min(reg.awans, dolnaE.length) : n - b;
    // [rozgrywki] baraże PZPN o Ekstraklasę i 1. Ligę: klub bez licencji na wyższy szczebel nie awansuje i nie gra w barażach —
    // miejsce (bezpośrednie i barażowe) przechodzi na kolejne drużyny tabeli (jak R101 dla gracza w przygotujBarazeGracza).
    // Wcześniej klub AI bez licencji grał baraż, a po wygranej awans dostawał przegrany półfinalista lub 7. drużyna. MODEL.
    const dolnaB = !reg && b > 0 && i <= 1 ? dolnaE.filter((x) => !brakLicencjiNaAwansKlubu(s, x)) : dolnaE;
    for (const x of dolnaE.slice(0, directUp + 4 * b)) if (!dolnaB.includes(x))
      wiadomosc(s, `⛔ Brak licencji na grę ${wLidze(s.ligi[i].nazwa)}: ${s.kluby[x].nazwa} (${dolna.indexOf(x) + 1}. miejsce ${dopLigi(s.ligi[i + 1].nazwa)}) nie awansuje i nie gra w barażach — miejsce przechodzi na kolejną drużynę tabeli.`);
    const strefaAwans = b > 0 ? dolnaB.slice(directUp, directUp + 4 * b) : [];
    const bz = reg?.baraz ? barazZpn(s, reg, i, gorna, dolnaE) : null;
    const awansBaraz = bz ? bz.awans : b > 0 ? baraz(s, strefaAwans, b, "awans") : [];
    let awansuja = [...dolnaB.slice(0, directUp), ...awansBaraz];
    // Wycofania z rozgrywek (problemy finansowe) — amatorskie szczeble (V liga i niżej). W ligach o stałej liczbie drużyn
    // (do V ligi i klas okręgowych) lukę wypełnia KOLEJNA drużyna z tabeli niższej ligi tego okręgu (dodatkowy awans);
    // w klasach A/B/C grupa po prostu się zmniejsza.
    const zFuzji = gorna.filter((id) => fuzjeB.has(id) && !wGore[i].includes(id));
    const wycofani = zFuzji.length ? zFuzji : i + 1 >= 6 ? gorna.filter((id) => id !== s.mojKlub && !s.kluby[id]?.rezerwaDla && !wGore[i].includes(id) && szansa(0.008 + (1 - (s.kluby[id]?.renoma ?? 0.5)) * 0.012)).slice(0, 1) : [];
    // generatorAwansowSpadkow: dodatkowy awans za wycofanego jest odroczony (komunikat po bilansie) — gdy grupa i tak musi przyjąć
    // nadwyżkę spadkowiczów, wycofany zalicza się do spadkowiczów (OZPN § 21 ust. 15, ZZPN § 15 ust. 4b) zamiast dodatkowego awansu.
    const zastepcy = new Map<string, string>();
    for (const id of wycofani) {
      const k = s.kluby[id];
      nowe[i] = nowe[i].filter((x) => x !== id);
      wychodza.push(id);
      if (fuzjeB.has(id)) { // #22: miejsce klubu wchłoniętego w fuzji — uzupełnienie jak po wycofaniu (uchwała PZPN XII/183)
        const przejal = s.kluby[fuzjeB.get(id)!]?.nazwa ?? "inny klub";
        const kolejny = !klasaZmienna(s.ligi[i].nazwa) ? dolnaE.find((x) => !awansuja.includes(x)) : undefined;
        if (kolejny) { awansuja = [...awansuja, kolejny]; zastepcy.set(kolejny, `🤝 Po fuzji ${dopKlubu(k.nazwa)} ${zKlubem(przejal)} zwolniło się miejsce (${s.ligi[i].nazwa}) — awansuje kolejna drużyna z ligi niżej (${s.ligi[i + 1].nazwa}): ${s.kluby[kolejny].nazwa} (${dolna.indexOf(kolejny) + 1}. miejsce).`); }
        else wiadomosc(s, `🤝 Po fuzji ${dopKlubu(k.nazwa)} ${zKlubem(przejal)} grupa (${s.ligi[i].nazwa}) będzie w nowym sezonie mniejsza o jedną drużynę.`);
        continue;
      }
      k.wycofany = { sezon: s.sezon, powrot: s.sezon + 1 + (szansa(0.3) ? 1 : szansa(0.5) ? 2 : szansa(0.6) ? 3 : 4) }; // reaktywacja po 1–4 sezonach (gdy spłacą długi)
      // #21 (lista 2): drużyna wycofana z rozgrywek — najlepsi zawodnicy dostają wolną kartę i szukają nowych klubów.
      { const najlepsi = k.zawodnicy.map((x) => s.zawodnicy[x]).filter((z) => z && z.wiek >= 18).sort((a, b) => b.umiej - a.umiej).slice(0, 6);
        for (const z of najlepsi) { k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); z.klubId = null; z.kontraktDo = s.sezon; if (!s.wolni.includes(z.id)) s.wolni.push(z.id); } }
      if (!klasaZmienna(s.ligi[i].nazwa)) {
        const kolejny = dolnaE.find((x) => !awansuja.includes(x));
        if (kolejny) {
          awansuja = [...awansuja, kolejny];
          zastepcy.set(kolejny, `📉 ${k.nazwa} ${czKlubu(k.nazwa, "wycofał", "wycofali")} się z rozgrywek ${dopLigi(s.ligi[i].nazwa)} (problemy finansowe). Na zwolnione miejsce awansuje kolejna drużyna ${dopLigi(s.ligi[i + 1].nazwa)}: ${s.kluby[kolejny].nazwa} (${dolna.indexOf(kolejny) + 1}. miejsce).`);
        }
      } else wiadomosc(s, `📉 ${k.nazwa} ${czKlubu(k.nazwa, "wycofał", "wycofali")} się z rozgrywek ${dopLigi(s.ligi[i].nazwa)} (problemy finansowe) — grupa w nowym sezonie będzie mniejsza.`);
    }
    const ileWycofanych = wycofani.length;
    // Granice centralne wg PZPN 2026/27: II↔III liga i III↔IV liga mają własny format baraży.
    let spadajaPZPN: string[] | null = null, wirtPZPN: string[] = [];
    if (i === 2 && /2\.? ?Liga|II liga/i.test(s.ligi[2].nazwa) && rodzenstwo(s.ligi[2].nazwa, s.ligi[3].nazwa).length) { /* bez grup-rodzeństwa (np. „Losowy region") — ogólny bilans */ const g = granicaIIiIII(s, gorna, dolnaE); awansuja = g.awans; wirtPZPN = g.wirt; spadajaPZPN = g.spadaja; }
    else if (i === 3 && /3\.? ?Liga|III liga/i.test(s.ligi[3].nazwa)) { const g = granicaIIIiIV(s, dolnaE); awansuja = g.awans; wirtPZPN = g.wirt; }
    // R101: klub gracza bez licencji na wyższy szczebel nie awansuje — miejsce przechodzi na kolejną drużynę tabeli
    const zLicencji: string[] = dolnaB !== dolnaE ? awansuja.filter((x) => dolnaE.indexOf(x) > dolnaB.indexOf(x)) : []; // B4: zastępcy za WSZYSTKIE kluby bez licencji (gracza i AI) — rejestr awansów spoza strefy; [rozgrywki] także strefa baraży przesunięta za kluby bez licencji
    // 2.1.20 P89: ta sama ocena licencyjna dla klubów AI (pojemność, oświetlenie, murawa, monitoring — engine/licencjaKlubu)
    const bezLic = i <= 3 ? awansuja.filter((x) => brakLicencjiNaAwansKlubu(s, x)) : [];
    for (const odrzucony of bezLic) { // także licencja na 3. Ligę (IV liga → III liga, proces nadzwyczajny pkt 3.6)
      const kolejny = dolnaE.find((x) => !bezLic.includes(x) && !awansuja.includes(x) && !brakLicencjiNaAwansKlubu(s, x));
      awansuja = awansuja.filter((x) => x !== odrzucony).concat(kolejny ? [kolejny] : []);
      if (kolejny) zLicencji.push(kolejny);
      wiadomosc(s, `⛔ Brak licencji na grę ${wLidze(s.ligi[i].nazwa)}: mimo miejsca premiowanego awansem ${s.kluby[odrzucony].nazwa} zostaje ${wLidze(s.ligi[i + 1].nazwa)}${kolejny ? ` — awansuje ${s.kluby[kolejny].nazwa}` : ""}.`);
    }
    wGore[i + 1] = awansuja;
    // Awanse z grup-rodzeństwa (spoza Twojej piramidy, np. mistrzowie pozostałych grup III ligi → II liga).
    const wirtualni = i === 3 && wirtPZPN.length ? wirtPZPN
      : i === 2 && spadajaPZPN !== null ? [...awanseZRodzenstwa(s, i, 1, 0, wirtPZPN), ...wirtPZPN] // mistrzowie pozostałych grup III ligi + zwycięzcy baraży spoza symulacji
      : [...awanseZRodzenstwa(s, i, reg ? reg.awans : n, bz?.wirtualnychZwyciezcow ?? 0), ...wirtPZPN];
    // Ilu musi spaść, by liga zachowała rozmiar: przybywają awansujący + zgodni regionalnie z góry, ubywają awansujący wyżej.
    // Baraż z drużyną ligi wyższej (WMZPN zał. 7 pkt 6–7): miejsce barażowe jest „zajęte” niezależnie od wyniku — gdy spadkowicz
    // obroni się w barażu (uratowani), liczy się jak przybysz, inaczej liga rosłaby o jedną drużynę (raport scripts/zgodnosc).
    let bilansSurowy = awansuja.length + wirtualni.length + (bz?.uratowani?.length ?? 0) + zGory[i].length - wGore[i].length - (klasaZmienna(s.ligi[i].nazwa) ? 0 : ileWycofanych);
    // generatorAwansowSpadkow: kaskada spadków zależnych w JEDNEJ grupie ścieżki (wszyscy spadkowicze z ligi wyżej trafiają tu, a
    // realnie ZPN rozdziela ich na kilka grup klasy niższej przy podziale na grupy) — nadwyżkę ponad regulaminowe minimum + 2
    // kierujemy do grup równoległych, zamiast spychać drużyny z górnej połowy tabeli (inwariant testów gry „SPADEK z górnej połowy").
    // Przypisanie terytorialne (generatorPrzynaleznosci): do grupy równoległej przechodzi tylko klub, który ma inną grupę TEJ klasy
    // w SWOIM podokręgu/jednostce (inneGrupyJednostki) z wolnym miejscem — najpierw kluby z grupą wskazaną nazwą jednostki.
    if (LICZEBNOSC_STALA && reg && i >= 4 && bilansSurowy > Math.min(gorna.length - 2, Math.max(reg.spadekMin, 1) + 2)) {
      const limit = Math.min(gorna.length - 2, Math.max(reg.spadekMin, 1) + 2);
      const dodane = new Map<string, number>();
      const kand = [...zGory[i]].reverse().filter((id) => id !== s.mojKlub && !!s.kluby[id])
        .map((id) => ({ id, gr: inneGrupyJednostki(s.kluby[id], s.ligi[i].nazwa) })).filter((x) => x.gr.length);
      for (const { id, gr } of kand) {
        if (bilansSurowy <= limit) break;
        const g = gr.find((x) => x.kluby + (dodane.get(x.nazwa) ?? 0) < (maksGrupyZpn(x.nazwa) ?? 18));
        if (!g) continue;
        dodane.set(g.nazwa, (dodane.get(g.nazwa) ?? 0) + 1);
        zGory[i] = zGory[i].filter((x) => x !== id); nowe[i] = nowe[i].filter((x) => x !== id);
        if (!wychodza.includes(id)) wychodza.push(id);
        bilansSurowy--;
      }
      // Brak grupy równoległej w jednostce: wycofany zalicza się do spadkowiczów — bez dodatkowego awansu za niego.
      for (const id of [...zastepcy.keys()]) {
        if (bilansSurowy <= limit) break;
        if (id === s.mojKlub) continue;
        awansuja = awansuja.filter((x) => x !== id); wGore[i + 1] = awansuja; zastepcy.delete(id);
        if (s.ligi[i + 1]?.kluby.includes(s.mojKlub)) wiadomosc(s, `📉 Drużyna wycofana ${zKlubem(s.ligi[i].nazwa)} zalicza się do spadkowiczów — ${zKlubem(s.ligi[i + 1].nazwa)} nie będzie dodatkowego awansu.`);
        bilansSurowy--;
      }
    }
    for (const m of zastepcy.values()) wiadomosc(s, m);
    let ileSpada = Math.max(0, Math.min(gorna.length - 2, bilansSurowy));
    // Klasy okręgowe/A/B/C: liczebność grup realnie waha się co sezon (wycofania, nowe zgłoszenia, spadki zależne) — ±1.
    if (klasaZmienna(s.ligi[i].nazwa) && !LICZEBNOSC_STALA) { // generatorAwansowSpadkow: liczebność stała wg regulaminu
      const d = szansa(0.3) ? (szansa(0.5) ? 1 : -1) : 0;
      const poRoz = gorna.length - (ileSpada + d) + awansuja.length + wirtualni.length + zGory[i].length - wGore[i].length;
      if (poRoz >= 10 && poRoz <= 18 && ileSpada + d >= 0) ileSpada += d;
    }
    const rbE = Math.min(rb, Math.max(0, ileSpada - 0));
    const directDown = Math.max(0, ileSpada - rbE);
    const kandydaci = gorna.filter((id) => !wGore[i].includes(id) && !wycofani.includes(id));
    const strefaUtrzym = rbE > 0 ? kandydaci.slice(kandydaci.length - directDown - 2 * rbE, kandydaci.length - directDown) : [];
    const utrzymani = rbE > 0 ? baraz(s, strefaUtrzym, rbE, "utrzymanie") : [];
    const spadekBaraz = strefaUtrzym.filter((id) => !utrzymani.includes(id));
    let spadaja = spadajaPZPN ?? [...kandydaci.slice(kandydaci.length - directDown), ...spadekBaraz];
    // Regulamin ZPN: obowiązkowa liczba spadających z grupy (np. „16.–18.", „zawsze ostatni") — gdy bilans dał mniej.
    const minSpadek = reg ? spadekMinEfekt(s, i, reg, wGore[i].length) : 0; // PomZPN art. 6–8: dodatkowy awans wyżej (baraż) zmniejsza liczbę spadających
    if (reg && !spadajaPZPN && reg.uzupelnienie !== "utrzymanie" && spadaja.length < minSpadek) spadaja = kandydaci.slice(kandydaci.length - Math.min(minSpadek, kandydaci.length - 2)); // „utrzymanie”: wolne miejsca zajmują najwyżej sklasyfikowani spadkowicze
    // generatorAwansowSpadkow: baraż o utrzymanie drużyn z tego samego miejsca równoległych grup (OZPN 2026/27: 13. drużyny obu grup
    // okręgówki) — tylko przy nieparzystej łącznej liczbie spadkowiczów; przegrany spada (wolne miejsce: spadki zależne niżej).
    const bu = !spadajaPZPN ? reg?.barazUtrzymania : undefined;
    if (bu && (spadloZWyzszej + bu.korektaSumy) % 2 === 1) {
      // OZPN § 21 ust. 6: gdy spadków jest więcej, baraż przesuwa się w górę (np. 12. drużyny) — gra najniższa drużyna nad strefą spadku.
      const id = [...kandydaci].reverse().find((x) => !spadaja.includes(x));
      const miejsceB = id ? gorna.indexOf(id) + 1 : bu.miejsce;
      if (id && miejsceB >= bu.miejsce - 2) {
        const bu2 = { ...bu, miejsce: miejsceB };
        const sa = silaKlubu(s, id), sb = silaWirtualna(s, gorna.slice(bu2.miejsce - 2, bu2.miejsce + 1));
        const wyg = bu2.format === "dwumecz" ? dwumecz(sa, sb) : (() => { const r = rozstrzygnij(sa, sb, { dogrywka: bu2.dogrywka }); return { zwyciezcaA: r.zwyciezca === "dom", tekst: r.tekst }; })();
        if (!wyg.zwyciezcaA) spadaja = [...spadaja, id];
        dziennikBaraz(s, { liga: s.ligi[i].nazwa, etap: `baraż o utrzymanie ${bu2.miejsce}. drużyn grup`, dom: s.kluby[id].nazwa, gosc: `${bu2.miejsce}. drużyna drugiej grupy`, wynik: wyg.tekst, zwyciezca: wyg.zwyciezcaA ? s.kluby[id].nazwa : `${bu2.miejsce}. drużyna drugiej grupy`, gracza: id === s.mojKlub });
        if (id === s.mojKlub) wiadomosc(s, `⚽ Baraż o utrzymanie ${bu2.miejsce}. drużyn grup (${bu2.format === "dwumecz" ? "dwumecz" : "mecz"} — z okręgówek spada w tym roku nieparzysta liczba drużyn): ${s.kluby[id].nazwa} ${wyg.tekst} ${bu2.miejsce}. drużyna drugiej grupy — ${wyg.zwyciezcaA ? "utrzymanie!" : "spadek."}`);
      }
    }
    // Spadki zależne: gdy obowiązkowych spadkowiczów jest więcej, niż wynika z bilansu (mniej drużyn z regionu spadło z ligi wyżej),
    // wolne miejsce zajmuje kolejna drużyna z ligi niżej — liga zachowuje regulaminowy rozmiar.
    // Bilans liczony bez obcięcia do zera: gdy wyżej awansowało więcej drużyn, niż przybyło (bilans ujemny), luka jest większa
    // o tę różnicę — inaczej liga o stałej liczebności traciła drużynę (raport scripts/zgodnosc; K-PZPN zał. 7 pkt 2–5,
    // WMZPN zał. 7 pkt 8, LZPN § 21: miejsce uzupełnia kolejna drużyna z ligi niżej).
    const bilansSpadkow = Math.min(ileSpada, bilansSurowy);
    let dodatkoweAwanse: string[] = [];
    if (reg && !spadajaPZPN && reg.uzupelnienie !== "utrzymanie" && (!klasaZmienna(s.ligi[i].nazwa) || LICZEBNOSC_STALA) && spadaja.length > bilansSpadkow) {
      const dodatkowi = dolnaE.filter((x) => !awansuja.includes(x) && !(i <= 3 && brakLicencjiNaAwansKlubu(s, x))).slice(0, spadaja.length - bilansSpadkow);
      dodatkoweAwanse = dodatkowi;
      if (dodatkowi.length) { awansuja = [...awansuja, ...dodatkowi]; wGore[i + 1] = awansuja;
        if (dodatkowi.includes(s.mojKlub)) wiadomosc(s, `🎉 Awans z ${dolna.indexOf(s.mojKlub) + 1}. miejsca — zwolniło się miejsce piętro wyżej (${s.ligi[i].nazwa}), bo z ligi nadrzędnej spadło mniej drużyn z regionu.`); }
    }
    // Baraż z drużyną ligi wyższej przegrany przez nią — spada w miejsce najwyżej sklasyfikowanego spadkowicza.
    if (bz?.uratowani?.length) spadaja = spadaja.filter((id) => !bz.uratowani.includes(id));
    // generatorAwansowSpadkow: rywal z ligi wyższej, który w międzyczasie wycofał się z rozgrywek (albo awansował) — jego miejsce
    // w barażu „zajmuje” najniżej sklasyfikowana drużyna nad strefą spadku (XII/183 § 1 ust. 2); inaczej liga rosła o 1 (raport zgodności).
    const wymuszone = (bz?.wymuszonySpadek ?? []).map((id) => kandydaci.includes(id) ? id : [...kandydaci].reverse().find((x) => !spadaja.includes(x) && x !== s.mojKlub)).filter((x): x is string => !!x);
    if (bz) bz.wymuszonySpadek = wymuszone;
    for (const id of wymuszone) if (!spadaja.includes(id)) { const zw = spadaja.find((x) => !(bz?.wymuszonySpadek ?? []).includes(x)); spadaja = [...spadaja.filter((x) => x !== zw), id]; }
    // 2.1.28: liczebność lig centralnych i III ligi stała także wtedy, gdy zabraknie mistrzów pozostałych grup (po kilkunastu sezonach
    // wszystkie kluby z danych grają już w piramidzie — 2. Liga topniała 18 → 4) albo liga wyżej oddała inną liczbę drużyn niż zwykle
    // (18 → 19). Wolne miejsce zajmuje najwyżej sklasyfikowana drużyna ligi niżej (najpierw z licencją), nadmiar spada z dołu tabeli.
    if (i <= 3) {
      spadaja = spadaja.filter((id) => !wGore[i].includes(id)); // kto awansował wyżej, nie spada
      const zostaje = new Set([...nowe[i].filter((id) => !spadaja.includes(id)), ...awansuja, ...wirtualni]);
      let brak = (s.rozmiaryStart?.[i] ?? gorna.length) - zostaje.size;
      if (brak > 0) {
        const chetni = dolnaE.filter((x) => !awansuja.includes(x) && !zostaje.has(x)), zLic = chetni.filter((x) => !brakLicencjiNaAwansKlubu(s, x));
        const wchodza = [...zLic, ...chetni.filter((x) => x !== s.mojKlub && !zLic.includes(x))].slice(0, Math.min(brak, Math.max(0, dolnaE.length - awansuja.length - 2)));
        dodatkoweAwanse = [...dodatkoweAwanse, ...wchodza]; awansuja = [...awansuja, ...wchodza]; wGore[i + 1] = awansuja;
        if (wchodza.includes(s.mojKlub)) wiadomosc(s, `🎉 Awans z ${dolna.indexOf(s.mojKlub) + 1}. miejsca — piętro wyżej (${s.ligi[i].nazwa}) zwolniło się miejsce.`);
      }
      for (const id of [...kandydaci].reverse()) {
        if (brak >= 0) break;
        if (id === s.mojKlub || spadaja.includes(id)) continue;
        spadaja = [...spadaja, id]; brak++;
      }
    }
    if (s.mojKlub && awansBaraz.includes(s.mojKlub)) wiadomosc(s, "🎉 Awans przez baraże!");
    if (s.mojKlub && spadekBaraz.includes(s.mojKlub)) wiadomosc(s, "💔 Spadek po przegranym barażu o utrzymanie.");
    // generatorAwansowSpadkow: awans spoza strefy regulaminowej (rezerwy wyżej w tabeli, uzupełnienie wolnych miejsc) — rejestr
    // dla testów gry i wyjaśnienie dla gracza grającego w jednej z lig granicy.
    for (const m of rozliczAwanseSpozaStrefy(s, i, { dolna, dolnaE, awansuja, strefa: strefaRegulaminowa(i, directUp, bz ? reg?.baraz?.do ?? 0 : 0, b), dodatkowi: dodatkoweAwanse, zastepcy: zastepcy.keys(), zLicencji })) wiadomosc(s, m);
    if (SLAD_GRANIC.wlaczony) SLAD_GRANIC.wpisy.push({ i, awans: awansuja.length, wirtualni: wirtualni.length, zGory: zGory[i].length, wGore: wGore[i].length, spadek: spadaja.length, uratowani: bz?.uratowani?.length ?? 0, wycofani: ileWycofanych, barazAwans: awansBaraz.length }); // tester regulaminów ZPN (prognoza spadków zależnych)
    // Podział spadkowiczów: do Twojej ligi niżej tylko ci z tego regionu; reszta — do swoich lig (poza symulacją).
    const nazwaG = s.ligi[i].nazwa, nazwaD = s.ligi[i + 1].nazwa;
    const doDolnej: string[] = [];
    for (const id of spadaja) {
      if (trafiaDo(s.kluby[id], nazwaG, nazwaD)) doDolnej.push(id);
      else if (id === s.mojKlub && !wojLigi(nazwaD)) doDolnej.push(id); // liga centralna niżej — każdy klub
      else if (id === s.mojKlub) {
        // Twój klub spada do ligi INNEGO województwa/podokręgu niż ta w grze — nigdy nie trafia do obcej grupy.
        // Gra w swoim województwie (poza symulacją), a trener kończy pracę i szuka nowego klubu.
        s.kluby[id].pozaPiramida = true;
        const cel = docelowaLiga(s.kluby[id], i + 2); // generatorPrzynaleznosci: grupa klubu na szczeblu niżej
        s.wypadlZPiramidy = `${s.kluby[id].nazwa} spada do ${cel ? dopLigi(cel.nazwa) : `rozgrywek swojego województwa${wojKlubu(s.kluby[id]) ? ` (woj. ${wojKlubu(s.kluby[id])})` : ""}`} — nie do ${dopLigi(nazwaD)}`;
      } else wychodza.push(id);
    }
    zGory[i + 1] = doDolnej;
    nowe[i] = nowe[i].filter((id) => !spadaja.includes(id)).concat(awansuja, wirtualni);
    nowe[i + 1] = nowe[i + 1].filter((id) => !awansuja.includes(id)).concat(doDolnej);
    // #22 Fuzja klubów AI w niższych ligach (rzadko): klub ligi niżej łączy się z klubem tej ligi; jego miejsce zwolni się
    // w następnym kroku pętli (uzupełnienie jak po wycofaniu).
    if (i + 1 >= 5 && i + 2 < s.ligi.length) {
      const zajete = new Set<string>([...wGore[i], ...spadaja, ...wycofani, ...awansuja, ...wirtualni, ...fuzjeB.keys(), ...fuzjeB.values()]);
      const f = wybierzFuzje(s, nowe[i].filter((id) => tabele[i].includes(id)), dolnaE, zajete);
      if (f) { fuzjeB.set(f.b, f.a); wiadomosc(s, polaczKluby(s, f.a, f.b, s.ligi[i].nazwa, s.ligi[i + 1].nazwa)); }
    }
    for (const id of [...awansuja, ...wirtualni]) {
      const k = s.kluby[id];
      k.poziom = i + 1;
      k.renoma = Math.min(1, k.renoma + 0.1);
      k.kasa += PREMIA_AWANS[i]; ksieguj(s, id, PREMIA_AWANS[i], "nagrody");
      if (id === s.mojKlub) wiadomosc(s, `Premia za awans: ${zl(PREMIA_AWANS[i])}.`);
      else { const dot = premiaSamorzaduZaAwans(wlascicielKlubu(k), NAGRODA_LIGA[i] ?? 0, i + 1); if (dot > 0) { k.kasa += dot; ksieguj(s, id, dot, "dotacje"); } } // jak u gracza (niżej): samorząd nagradza awans wg modelu własności
    }
    spadloZWyzszej = spadaja.length;
    for (const id of spadaja) {
      s.kluby[id].poziom = i + 2;
      exodusPoSpadku(s, s.kluby[id]);
      // Historyczny prestiż jest podłogą — wielkie marki po spadku nie tracą całej renomy (kibice/marka trwają).
      s.kluby[id].renoma = Math.max(0.1, prestizKlubu(s.kluby[id].nazwa), s.kluby[id].renoma - 0.1);
    }
    const obcy = spadaja.filter((id) => !doDolnej.includes(id));
    if (obcy.length && s.kluby[s.mojKlub].poziom >= i + 1 && s.kluby[s.mojKlub].poziom <= i + 2)
      wiadomosc(s, `🗺 Spadek z ${dopLigi(nazwaG)}: ${obcy.map((id) => s.kluby[id].nazwa).join(", ")} — trafiają do lig swoich województw/podokręgów (nie do ${dopLigi(nazwaD)}).`);
  }
  try { for (const t of wykonajDegradacje(s, nowe, tabele)) wiadomosc(s, t); } catch (e) { if (typeof console !== "undefined") console.warn("przepisyKadrowe:", e); } // punkt 43 (#25): degradacja o dwie klasy po wycofaniu (łańcuch uzupełnień)
  const nadmiarOst: string[] = []; // drużyny usunięte z przepełnionej najniższej grupy — wydział gier przydziela je niżej (przenieśNadmiar)
  // Najniższa liga: po awansach uzupełniamy ją nowymi zgłoszeniami z regionu (nowe kluby / spadkowicze z klasy C),
  // a nadmiar (gdy z góry przybyło więcej) — spada do klasy C (poza symulacją).
  {
    const ost = s.ligi.length - 1;
    const typowaOst = s.rozmiaryStart?.[ost] ?? tabele[ost].length;
    let docel = tabele[ost].length;
    if (klasaZmienna(s.ligi[ost].nazwa) && szansa(0.4)) docel += szansa(0.5) ? 1 : -1; // nowe zgłoszenia / wycofania
    docel = Math.max(Math.max(8, typowaOst - 2), Math.min(Math.max(16, typowaOst), typowaOst + 2, docel));
    docel = ograniczWzrostGrupy(s.ligi[ost].nazwa, docel, tabele[ost].length); // limit liczebności grupy wg regulaminu ZPN (liczebnoscGrupZpn.ts)
    if (LICZEBNOSC_STALA) docel = liczebnoscRegulaminowa(typowaOst); // generatorAwansowSpadkow: grupa stała wg regulaminu (rozmiar z danych 2026/27)
    let lista = nowe[ost].filter((id) => !wGore[ost].includes(id));
    // Nadmiar odpada z DOŁU tabeli tej ligi (nie spadkowicze, którzy właśnie do niej trafili) — jak wycofania/degradacje w ZPN.
    const kolejnoscOst = tabele[ost];
    while (lista.length > docel) {
      const ofiara = [...kolejnoscOst].reverse().find((id) => lista.includes(id) && id !== s.mojKlub);
      if (!ofiara) break;
      lista = lista.filter((x) => x !== ofiara); wychodza.push(ofiara); nadmiarOst.push(ofiara);
    }
    if (lista.length < docel) lista = lista.concat(uzupelnijLige(s, ost, docel - lista.length));
    nowe[ost] = lista;
  }
  // Klasy A/B/C: liczebność waha się, ale wokół typowej (z początku kariery) — gdy grupa za bardzo się skurczy,
  // uzupełniają ją nowe zgłoszenia klubów z tego okręgu (z danych), gdy za bardzo urośnie — nadmiar spada niżej.
  if (!s.rozmiaryStart) s.rozmiaryStart = tabele.map((t) => t.length);
  for (let i = 0; i < s.ligi.length - 1; i++) {
    if (!klasaZmienna(s.ligi[i].nazwa) && i < 4) continue; // od IV ligi w dół: luki po wymuszonych spadkach uzupełniają nowe zgłoszenia / kolejne drużyny z regionu
    const typowa = s.rozmiaryStart[i] ?? tabele[i].length;
    // Ligi o stałej liczebności (IV liga, V liga, okręgówki): luka uzupełniana do pełnego składu (regulaminy ZPN: „tyle, aby liga
    // liczyła N drużyn”); klasy A/B/C — tolerancja ±1 jak dotąd.
    if (!klasaZmienna(s.ligi[i].nazwa)) { if (nowe[i].length < typowa) nowe[i] = nowe[i].concat(uzupelnijLige(s, i, typowa - nowe[i].length)); }
    else if (LICZEBNOSC_STALA) { if (nowe[i].length < typowa) nowe[i] = nowe[i].concat(uzupelnijLige(s, i, typowa - nowe[i].length)); }
    else if (nowe[i].length < typowa - 1) nowe[i] = nowe[i].concat(uzupelnijLige(s, i, typowa - 1 - nowe[i].length + (szansa(0.5) ? 1 : 0)));
  }
  // Nowo założone kluby: każdy nowy klub w Polsce zaczyna od najniższej klasy (B, a gdzie jest — C). Co sezon w grupie
  // zgłasza się 0–2 świeżo założone drużyny z miejscowości tego okręgu (orlikowe ekipy, akademie, kluby wiejskie).
  // Działa w każdym województwie (także dodanym w przyszłości) — tylko na najniższym szczeblu.
  {
    const ost = s.ligi.length - 1;
    // najniższa klasa ŚCIEŻKI = najniższa klasa podokręgu (B/C, a tam, gdzie ZPN nie prowadzi klasy B — np. podlaskie, część
    // zachodniopomorskiego, Gorlice — klasa A): tam zgłaszają się nowe kluby (#1160)
    if (klasaZmienna(s.ligi[ost].nazwa)) {
      // #1160: wycofania drużyn najniższej klasy z częstością z list ZPN (tylko gdy zmierzona dla województwa) — jak wycofania
      // wyżej: reaktywacja po 1–4 sezonach, najlepsi zawodnicy z wolną kartą; zwolnione miejsce bierze nowy klub z puli.
      { const sz = szansaWycofaniaNajnizszej(wojLigi(s.ligi[ost].nazwa)?.[0], nowe[ost].length);
        const id = sz ? nowe[ost].find((x) => x !== s.mojKlub && !s.kluby[x]?.rezerwaDla && !wychodza.includes(x) && szansa(sz)) : undefined;
        if (id) {
          const k = s.kluby[id];
          nowe[ost] = nowe[ost].filter((x) => x !== id); wychodza.push(id);
          k.wycofany = { sezon: s.sezon, powrot: s.sezon + 1 + (szansa(0.3) ? 1 : szansa(0.5) ? 2 : szansa(0.6) ? 3 : 4) };
          const najlepsi = k.zawodnicy.map((x) => s.zawodnicy[x]).filter((z) => z && z.wiek >= 18).sort((a, b) => b.umiej - a.umiej).slice(0, 6);
          for (const z of najlepsi) { k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); z.klubId = null; z.kontraktDo = s.sezon; if (!s.wolni.includes(z.id)) s.wolni.push(z.id); }
          wiadomosc(s, `📉 ${k.nazwa} ${czKlubu(k.nazwa, "wycofał", "wycofali")} się z rozgrywek ${dopLigi(s.ligi[ost].nazwa)} (problemy finansowe).`);
        } }
      const typowa = s.rozmiaryStart?.[ost] ?? tabele[ost].length;
      // Sufit grupy: typowa +2 i najwyżej +2 względem minionego sezonu (ZPN nie powiększa grupy skokowo w jedno lato).
      const sufit = LICZEBNOSC_STALA ? liczebnoscRegulaminowa(typowa) : ograniczWzrostGrupy(s.ligi[ost].nazwa, Math.min(typowa + 2, tabele[ost].length + 2), Math.max(typowa, tabele[ost].length));
      // Reaktywacje: kluby wycofane z rozgrywek wracają pod tą samą nazwą (herb, barwy, stadion, historia) — od najniższej klasy.
      for (const n of rozwiazStareWycofane(s).slice(0, 3)) wiadomosc(s, `🗂 ${n}: po latach bez powrotu do rozgrywek klub został rozwiązany — boisko czeka na nową drużynę.`); // P5 (punkt 24)
      // PZPN IX/140 (rezerwy zawsze niżej niż I zespół): klub, którego rezerwy nadal grają w piramidzie, nie reaktywuje się
      // od najniższej klasy — rezerwy byłyby wtedy wyżej niż pierwszy zespół (regresja wychwycona przez awanse-spadki).
      const rezerwyGraja = (k: Klub) => { const r = k.rezerwaId ? s.kluby[k.rezerwaId] : undefined; return !!r && !r.pozaPiramida && !r.wycofany; };
      const doReaktywacji = Object.values(s.kluby).filter((k) => k.pozaPiramida && k.wycofany && !k.rozwiazany && k.wycofany.powrot <= s.sezon + 1 && !rezerwyGraja(k) && trafiaDo(k, s.ligi[ost - 1]?.nazwa ?? s.ligi[ost].nazwa, s.ligi[ost].nazwa));
      for (const k of doReaktywacji.slice(0, 2)) {
        if (nowe[ost].length >= sufit) break;
        const przerwa = s.sezon + 1 - k.wycofany!.sezon;
        k.wycofany = undefined;
        const id = wprowadzKlub(s, { nazwa: k.nazwa, skrot: k.skrot, miasto: k.miasto, herb: k.herb }, ost + 1);
        nowe[ost].push(id);
        wiadomosc(s, `🔁 Reaktywacja! ${k.nazwa} wraca do gry po ${przerwa} ${przerwa === 1 ? "sezonie" : "sezonach"} przerwy — długi spłacone, klub startuje w rozgrywkach: ${s.ligi[ost].nazwa}.`);
      }
      let ile = ileNowychWGrupie(wojLigi(s.ligi[ost].nazwa)?.[0]) ?? (szansa(0.45) ? 1 : 0) + (szansa(0.15) ? 1 : 0); // #1160: częstość z list ZPN, gdy zmierzona
      // #1160: wolne miejsca w grupie (awanse, wycofania) wypełniają w pierwszej kolejności NOWE zgłoszenia — do 3 na grupę
      // w sezonie (Wydział Gier przyjmuje zgłoszenia do najniższej klasy); resztę luki — drużyny z okręgu (dane gry)
      if (LICZEBNOSC_STALA) ile = Math.max(ile, Math.min(3, typowa - nowe[ost].length));
      ile = Math.min(ile, Math.max(0, 3 - nowychZPuli(s, ost)), Math.max(0, sufit - nowe[ost].length)); // łącznie z wcześniejszymi uzupełnieniami
      for (let j = 0; j < ile; j++) {
        const id = zalozNowyKlub(s, ost, j);
        if (id) nowe[ost].push(id);
      }
      if (LICZEBNOSC_STALA && nowe[ost].length < typowa) nowe[ost] = nowe[ost].concat(uzupelnijLige(s, ost, typowa - nowe[ost].length));
    }
  }
  // PZPN IX/140 §2 ust.6–8: dwa zespoły klubu nie mogą grać w tej samej klasie — gdy I zespół spadnie do klasy rezerw
  // (albo rezerwy by do niej awansowały), zespół rezerw jest automatycznie przesuwany klasę niżej.
  for (let i = 0; i < s.ligi.length - 1; i++) {
    for (const id of [...nowe[i]]) {
      const k = s.kluby[id];
      if (!k?.rezerwaDla) continue;
      const pierwszy = s.kluby[k.rezerwaDla];
      if (pierwszy && wyzszyZespolWLidze(s, k, nowe[i]) && id !== s.mojKlub) { // I zespół albo rezerwy wyższego stopnia (II przed III)
        nowe[i] = nowe[i].filter((x) => x !== id);
        // generatorPrzynaleznosci: rezerwy schodzą do grupy SWOJEGO podokręgu — gdy to inna grupa niż ta w grze, grają poza symulacją
        const doSwojej = trafiaDo(k, s.ligi[i].nazwa, s.ligi[i + 1].nazwa);
        if (doSwojej) nowe[i + 1] = [...nowe[i + 1], id]; else if (!wychodza.includes(id)) wychodza.push(id);
        k.poziom = i + 2;
        wiadomosc(s, `⚖ ${k.nazwa} przesunięty ${doSwojej ? `do ${dopKlubu(s.ligi[i + 1].nazwa)}` : "klasę niżej (grupa swojego podokręgu)"} — przepis PZPN: dwa zespoły klubu nie mogą grać w jednej klasie.`);
        // zwolnione miejsce zajmuje najwyżej sklasyfikowana drużyna ligi niżej, która nie awansowała (liga trzyma rozmiar)
        if (!klasaZmienna(s.ligi[i].nazwa) || LICZEBNOSC_STALA) {
          const nast = (tabele[i + 1] ?? []).find((x) => x !== id && nowe[i + 1].includes(x) && !wychodza.includes(x) && !s.kluby[x]?.wycofany && x !== s.mojKlub && /* SIL-044 */ !(s.kluby[x]?.rezerwaDla && (nowe.slice(i).some((l) => l.includes(s.kluby[x].rezerwaDla!)) || wyzszyZespolWLidze(s, s.kluby[x], nowe[i]))));
          if (nast) { nowe[i + 1] = nowe[i + 1].filter((x) => x !== nast); nowe[i] = [...nowe[i], nast]; s.kluby[nast].poziom = i + 1; s.kluby[nast].renoma = Math.min(1, s.kluby[nast].renoma + 0.05); }
        }
        if (!doSwojej && (!klasaZmienna(s.ligi[i + 1].nazwa) || LICZEBNOSC_STALA)) nowe[i + 1] = nowe[i + 1].concat(uzupelnijLige(s, i + 1, 1)); // liga niżej trzyma rozmiar
      }
    }
  }
  // Najniższa klasa po przesunięciach rezerw (IX/140 §2) i nowych zgłoszeniach: grupa nie rośnie ponad sufit regulaminowy
  // (stała liczebność regulaminowa albo typowa +2 / +2 względem minionego sezonu i limit ZPN). Wcześniej przesunięte rezerwy
  // dochodziły już PO limicie (np. ŁZPN klasa B gr. I: 10 → 15, gdy AKS SMS II i III zeszły z klasy A za pierwszym zespołem).
  // Nadmiar odpada z dołu minionej tabeli, dopiero potem — świeże zgłoszenia; przydział niżej robi blok „Wydział gier”.
  if (klasaZmienna(s.ligi[s.ligi.length - 1].nazwa)) {
    const ost = s.ligi.length - 1;
    const typowa = s.rozmiaryStart?.[ost] ?? tabele[ost].length;
    const sufit = LICZEBNOSC_STALA ? liczebnoscRegulaminowa(typowa) : ograniczWzrostGrupy(s.ligi[ost].nazwa, Math.min(typowa + 2, tabele[ost].length + 2), Math.max(typowa, tabele[ost].length));
    const chronieni = new Set([s.mojKlub]);
    const kolejka = [...[...tabele[ost]].reverse(), ...nowe[ost].filter((x) => !tabele[ost].includes(x) && !s.kluby[x]?.rezerwaDla).reverse()];
    for (const ofiara of kolejka) {
      if (nowe[ost].length <= sufit) break;
      if (chronieni.has(ofiara) || !nowe[ost].includes(ofiara)) continue;
      nowe[ost] = nowe[ost].filter((x) => x !== ofiara); if (!wychodza.includes(ofiara)) wychodza.push(ofiara); nadmiarOst.push(ofiara);
    }
  }
  // Wydział gier: nadmiarowa drużyna najniższej grupy trafia do innej grupy tej samej klasy w SWOIM podokręgu
  // (generatorPrzynaleznosci.inneGrupyJednostki), jeśli tamta ma miejsce (limit ZPN albo 14); gdy miejsca nie ma — nie zostaje
  // dopuszczona do rozgrywek ligowych. W obu przypadkach klub gra dalej poza symulacją; gracz z tej grupy dostaje komunikat.
  if (nadmiarOst.length) {
    const ost = s.ligi.length - 1, nazwaOst = s.ligi[ost].nazwa;
    const dodane = new Map<string, number>(); const komunikaty: string[] = [];
    for (const id of nadmiarOst) {
      const k = s.kluby[id]; if (!k) continue;
      const gr = inneGrupyJednostki(k, nazwaOst).find((g) => g.kluby + (dodane.get(g.nazwa) ?? 0) < (maksGrupyZpn(g.nazwa) ?? Math.max(14, nowe[ost].length)));
      if (gr) { dodane.set(gr.nazwa, (dodane.get(gr.nazwa) ?? 0) + 1); komunikaty.push(`${k.nazwa} przeniesiony do grupy: ${oficjalnaLigi(gr.nazwa)}`); }
      else komunikaty.push(`${k.nazwa} nie dopuszczony do rozgrywek ligowych w tym sezonie (brak miejsca w grupach podokręgu)`);
    }
    if (komunikaty.length && nowe[ost].includes(s.mojKlub))
      wiadomosc(s, `📋 Wydział Gier ZPN: ${oficjalnaLigi(nazwaOst)} liczy w nowym sezonie ${odm(nowe[ost].length, "drużynę", "drużyny", "drużyn")} (więcej nie pozwala regulamin). ${komunikaty.join("; ")}.`);
  }
  // generatorAwansowSpadkow: IX/140 § 2 ust. 7–8 także w najniższej klasie ścieżki — rezerwy, których pierwszy zespół spadł do tej
  // samej grupy, schodzą klasę niżej (klasa C / inna grupa podokręgu — poza symulacją); miejsce zajmuje nowe zgłoszenie z okręgu.
  {
    const ost = s.ligi.length - 1;
    const rez = nowe[ost].filter((id) => { const k = s.kluby[id]; return !!k?.rezerwaDla && wyzszyZespolWLidze(s, k, nowe[ost]); });
    if (rez.length) {
      nowe[ost] = nowe[ost].filter((x) => !rez.includes(x));
      for (const id of rez) {
        if (id === s.mojKlub) { // Twoje rezerwy schodzą do klasy, której gra nie rozgrywa — jak spadek do ligi innego okręgu
          s.kluby[id].pozaPiramida = true;
          s.wypadlZPiramidy = `${s.kluby[id].nazwa} schodzi klasę niżej — pierwszy zespół spadł do ${dopKlubu(s.ligi[ost].nazwa)}, a dwa zespoły jednego klubu nie mogą grać w tej samej klasie`;
          continue;
        }
        if (!wychodza.includes(id)) wychodza.push(id); wiadomosc(s, `⚖ ${s.kluby[id].nazwa} schodzi klasę niżej — pierwszy zespół gra w ${dopKlubu(s.ligi[ost].nazwa)} (dwa zespoły klubu nie mogą grać w jednej klasie).`); }
      const typowa = s.rozmiaryStart?.[ost] ?? tabele[ost].length;
      if (LICZEBNOSC_STALA && nowe[ost].length < typowa) nowe[ost] = nowe[ost].concat(uzupelnijLige(s, ost, typowa - nowe[ost].length));
    }
  }
  for (const id of wychodza) opuscPiramide(s, id);
  // rywale z baraży spoza symulacji, którzy nie awansowali — wracają do swoich rozgrywek (kadra nie jest już potrzebna)
  for (const id of s.barazeGracza?.sezon === s.sezon ? s.barazeGracza.tymczasowi ?? [] : []) if (s.kluby[id]?.pozaPiramida) opuscPiramide(s, id);
  aktualizujTypyKontraktow(s); // awans: amatorzy → półprofesjonaliści → zawodowcy (wg szczebla, PZPN)
  const nowyPoziom = s.kluby[s.mojKlub].poziom;
  const stara = s.ligi[mojPoziom - 1].nazwa;
  const wynik = mojPoziom === 1 && mojeMiejsce === 1 ? "mistrz" : nowyPoziom < mojPoziom ? "awans" : nowyPoziom > mojPoziom ? "spadek" : "utrzymanie";
  if (nowyPoziom < mojPoziom) sprawdzLicencje(s); // awans → wymogi licencyjne na wyższy szczebel
  const mojaNazwa = s.kluby[s.mojKlub].nazwa;
  const pucharWynik = s.puchar?.zdobywcaGlowny === s.mojKlub || s.puchar?.zdobywcaGlowny === mojaNazwa ? "glowny" : s.puchar?.zdobywcaRegion === s.mojKlub || s.puchar?.zdobywcaRegion === mojaNazwa ? "region" : undefined;
  const moiLaury: string[] = [];
  { const mojeTrofea = trofeaKoncaSezonu(s, tabele); for (const t of mojeTrofea) if (!s.zwolniony) wiadomosc(s, `🏆 Do gabloty: ${t.nazwa} (${t.rozgrywki}, ${sezonNagrody(s.sezon)})${t.medal ? ` — ${t.medal === "zloty" ? "złote" : t.medal === "srebrny" ? "srebrne" : "brązowe"} medale dla zawodników` : ""}.`); }
  const wpisHist: Historia = { sezon: s.sezon, liga: stara, miejsce: mojeMiejsce, wynik, puchar: pucharWynik, wyroznienia: moiLaury, ...przebiegDoHistorii(s, stara) };
  if (!s.zwolniony) s.historia.push(wpisHist); // SIL-043: zwolniony trener nie dopisuje sezonu klubu do swojej historii
  { const tw = trenerOtwarty(s); if (tw) { if (mojeMiejsce === 1) tw.tytuly++; if (nowyPoziom < mojPoziom) tw.awanse++; if (nowyPoziom > mojPoziom) tw.spadki++; } }
  // Dotacja samorządu po awansie: miasto/gmina świętuje sukces jednorazowym zastrzykiem do budżetu (realne w PL).
  if (wynik === "awans" || wynik === "mistrz") {
    const wlM = ustalWlasciciela(s, s.kluby[s.mojKlub]);
    const dot = premiaSamorzaduZaAwans(wlM, NAGRODA_LIGA[Math.max(0, nowyPoziom - 1)] ?? 0, nowyPoziom); // jak u klubów AI: wg modelu własności
    if (dot > 0) {
      wplac(s, s.mojKlub, dot, "dotacje");
      wiadomosc(s, wlM === "samorzad" ? `🏛 Gmina — właściciel klubu — świętuje ${wynik === "mistrz" ? "mistrzostwo" : "awans"}: dopłata ${zl(dot)} z budżetu ${nowyPoziom >= 6 ? "gminy" : "miasta"} na przyszły sezon.`
        : wlM === "spolka" ? `🏛 Miasto (akcjonariusz) po ${wynik === "mistrz" ? "mistrzostwie" : "awansie"} rozszerza umowę promocyjną — ${zl(dot)} na przyszły sezon.`
        : `🏛 Samorząd świętuje ${wynik === "mistrz" ? "mistrzostwo" : "awans"} — dodatkowa dotacja celowa ${zl(dot)} w konkursie na przyszły sezon.`);
    } else if (wlM === "inwestor") wiadomosc(s, `🏛 Prezydent miasta gratuluje ${wynik === "mistrz" ? "mistrzostwa" : "awansu"}, ale prywatna spółka nie może liczyć na dotację — finanse to sprawa właściciela.`);
  }

  // ——— Oferty pracy dla TRENERA: realny zasięg szczebli, licencje UEFA (engine/ofertyPracy.ts) ———
  ofertyPoSezonie(s, { wynik, puchar: !!pucharWynik, miejsce: mojeMiejsce, liczba: tabele[mojPoziom - 1].length });

  // Nagroda finansowa za miejsce w lidze (im wyżej, tym więcej).
  const ligaMoja = s.ligi[mojPoziom - 1];
  const liczbaD = tabele[mojPoziom - 1].length;
  // Ekstraklasa: premia za miejsce jest w podziale praw TV (33,5% puli ESA wg tabeli) — bez drugiej nagrody; kluby AI dostają
  // te same nagrody (generatorFinansow/rownowaga.ts: nagrodyKoncaSezonuAI)
  const nagroda = mojPoziom === 1 ? 0 : Math.round((NAGRODA_LIGA[mojPoziom - 1] * (liczbaD - mojeMiejsce + 1)) / liczbaD / 100) * 100;
  wplac(s, s.mojKlub, nagroda, "nagrody"); // nagroda należy się klubowi także po zwolnieniu trenera
  try { nagrodyKoncaSezonuAI(s, tabele, NAGRODA_LIGA, ksieguj); } catch { /* równowaga gracz–AI */ }
  if (!s.zwolniony && nagroda > 0) wiadomosc(s, `Nagroda za ${mojeMiejsce}. miejsce ${wLidze(stara)}: ${zl(nagroda)}.`); // r8: „w Betclic 3. Lidze, gr. II”
  // Realizacja celu zarządu = premia finansowa i zaufanie (SIL-043: tylko dla trenera, który dalej prowadzi klub).
  if (!s.zwolniony) {
    const n = liczbaD;
    const awans = nowyPoziom < mojPoziom, spadek = nowyPoziom > mojPoziom;
    let stan: "przekroczony" | "spelniony" | "niespelniony";
    if (s.cel === CEL_PUCHARY) stan = mojeMiejsce <= 2 ? "przekroczony" : mojeMiejsce <= 4 ? "spelniony" : "niespelniony"; // 1.–2. LM, 3.–4. LK (lista dostępu 2026/27)
    else if (s.cel === "Awans") stan = mojeMiejsce === 1 ? "przekroczony" : awans ? "spelniony" : "niespelniony";
    else if (s.cel === "Górna połowa tabeli") stan = mojeMiejsce <= 3 ? "przekroczony" : mojeMiejsce <= Math.ceil(n / 2) ? "spelniony" : "niespelniony";
    else if (progCeluMiejsca(s.cel)) stan = mojeMiejsce <= Math.ceil(n / 2) ? "przekroczony" : mojeMiejsce <= progCeluMiejsca(s.cel)! ? "spelniony" : "niespelniony"; // najniższa klasa
    else stan = spadek ? "niespelniony" : mojeMiejsce <= Math.ceil(n / 2) ? "przekroczony" : "spelniony"; // Utrzymanie
    const premia = Math.round((NAGRODA_LIGA[mojPoziom - 1] * (stan === "przekroczony" ? 0.6 : stan === "spelniony" ? 0.35 : 0) * 0.5) / 100) * 100; // jak premia właściciela klubu AI (rownowaga.ts)
    if (premia > 0) { wplac(s, s.mojKlub, premia, "wlasciciel"); s.zarzad = Math.min(100, s.zarzad + (stan === "przekroczony" ? 10 : 5)); }
    wiadomosc(s, stan === "niespelniony"
      ? `Zarząd rozczarowany — cel „${s.cel}” niezrealizowany (${mojeMiejsce}. miejsce).`
      : `✅ Cel zarządu „${s.cel}” ${stan === "przekroczony" ? "PRZEKROCZONY" : "zrealizowany"}! Premia ${zl(premia)}.`);
  }
  // Wieloletni cel zarządu — ocena po sezonie (zanim s.sezon wzrośnie). Wpływa tylko na kasę/zaufanie/komunikaty.
  if (s.celDlugo && !s.zwolniony) {
    const cd = s.celDlugo;
    const teraz = s.kluby[s.mojKlub].poziom;
    const osiag = celDlugoOsiagniety(cd, mojPoziom, teraz, mojeMiejsce, liczbaD);
    const nowyCel = (kontekst: KontekstCelu, podnies = false) => { ustawCelDlugo(s, s.mojKlub, kontekst, true, podnies); if (s.celDlugo && s.celDlugo !== cd) wiadomosc(s, `🎯 Nowy długofalowy cel zarządu: ${s.celDlugo.opis} (do sezonu ${sezonCelu(s.celDlugo.doSezonu)}).`); };
    if (teraz > mojPoziom) {
      // spadek: cel z wyższej ligi przestaje mieć sens — zarząd żąda powrotu (realia: „natychmiastowy powrót”)
      wiadomosc(s, `📉 Spadek przekreśla długofalowy cel „${cd.opis}”. Zarząd stawia nowe zadanie.`);
      nowyCel("spadek");
    } else if (osiag && cd.typ !== "stabilizacja") {
      s.zarzad = Math.min(100, s.zarzad + (cd.typ === "awans" ? 15 : 12));
      wplac(s, s.mojKlub, Math.round((NAGRODA_LIGA[Math.max(0, teraz - 1)] * (cd.typ === "awans" ? 0.4 : 0.25) * 0.5) / 100) * 100, "wlasciciel");
      wiadomosc(s, `🎯 Długofalowy cel zarządu ZREALIZOWANY: ${cd.opis}! Zarząd pełen uznania.`);
      nowyCel(teraz < mojPoziom ? "awans" : "kolejny", teraz === mojPoziom);
    } else if (teraz < mojPoziom) {
      // awans ponad plan (cel: stabilizacja) — premia zaufania i cel na nowym szczeblu
      s.zarzad = Math.min(100, s.zarzad + 10);
      wiadomosc(s, `🎯 Awans ponad plan zarządu (cel: ${cd.opis}).`);
      nowyCel("awans");
    } else if (s.sezon >= cd.doSezonu) {
      if (osiag) { s.zarzad = Math.min(100, s.zarzad + 12); wiadomosc(s, `🎯 Długofalowy cel osiągnięty w terminie: ${cd.opis}.`); nowyCel("kolejny", true); }
      else { s.zarzad = Math.max(0, s.zarzad - 15); wiadomosc(s, `⌛ Długofalowy cel „${cd.opis}” nieosiągnięty w terminie — zarząd traci cierpliwość (daje jeszcze 2 sezony).`); s.celDlugo = { ...cd, doSezonu: s.sezon + 2 }; }
    } else {
      wiadomosc(s, `🎯 Długofalowy cel zarządu: ${cd.opis} — ${odm(cd.doSezonu - s.sezon, "został", "zostały", "zostało").split(" ")[1]} ${odm(cd.doSezonu - s.sezon, "sezon", "sezony", "sezonów")}.`);
    }
  }
  // Nagrody indywidualne (z zakończonego sezonu, przed resetem statystyk) — tylko realne: Gala Ekstraklasy, król strzelców ligi,
  // plebiscyty regionalne potwierdzone w danych ZPN (engine/nagrody.ts, data/nagrodyCentralne.ts, data/nagrodyZpn.ts).
  const tabMoja = tabelaLigi(s, ligaMoja);
  moiLaury.push(...nagrodyIndywidualneSezonu(s, ligaMoja, tabMoja));
  if (moiLaury.length) s.zarzad = Math.min(100, s.zarzad + Math.min(6, moiLaury.length * 2));
  // Rekordy klubu (trwałe): najlepsze miejsce (wg szczebla→miejsce), najwięcej punktów, król strzelców klubu.
  {
    s.rekordy ??= {};
    const mojaRow = tabMoja.find((w) => w.klubId === s.mojKlub);
    const lepszeMiejsce = !s.rekordy.najlepszeMiejsce
      || mojPoziom < (s.ligi.findIndex((l) => l.nazwa === s.rekordy!.najlepszeMiejsce!.liga) + 1 || 99)
      || (stara === s.rekordy.najlepszeMiejsce.liga && mojeMiejsce < s.rekordy.najlepszeMiejsce.miejsce);
    if (lepszeMiejsce) s.rekordy.najlepszeMiejsce = { sezon: s.sezon, liga: stara, miejsce: mojeMiejsce };
    if (mojaRow && (!s.rekordy.najwiecejPkt || mojaRow.pkt > s.rekordy.najwiecejPkt.pkt)) s.rekordy.najwiecejPkt = { sezon: s.sezon, liga: stara, pkt: mojaRow.pkt };
    const topZ = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.gole - a.gole)[0];
    if (topZ && topZ.gole > 0 && (!s.rekordy.topStrzelec || topZ.gole > s.rekordy.topStrzelec.gole)) s.rekordy.topStrzelec = { sezon: s.sezon, imie: topZ.imie, nazwisko: topZ.nazwisko, gole: topZ.gole };
  }
  // Premia zarządu za stawianie na wychowanków (homegrown z dorobkiem minut w minionym sezonie).
  { const wych = s.kluby[s.mojKlub].zawodnicy.filter((id) => { const z = s.zawodnicy[id]; return z?.wychowanek === s.kluby[s.mojKlub].nazwa && z.mecze >= 5; }).length;
    if (wych >= 3) { s.zarzad = Math.min(100, s.zarzad + 3); wiadomosc(s, `👏 Zarząd docenia stawianie na wychowanków (${wych} z dorobkiem minut) — rośnie zaufanie i prestiż akademii.`); } }

  // Nowy sezon = nowe otwarcie. Zaufanie startowe zależy od tego, jak skończył się poprzedni sezon
  // względem celu — ale zawsze w granicach, które dają szansę na odbudowę (firing rzadki).
  let start: number;
  if (wynik === "mistrz") start = 92;
  else if (wynik === "awans") start = 80;
  else if (wynik === "spadek") {
    const beniaminek = s.historia.length >= 2 && s.historia[s.historia.length - 2].wynik === "awans";
    start = beniaminek ? 48 : 34; // spadek beniaminka wybaczalny
  } else if (s.cel === CEL_PUCHARY) start = mojeMiejsce <= 4 ? 70 : mojeMiejsce <= 6 ? 52 : 40;
  else if (s.cel === "Awans") start = mojeMiejsce <= 5 ? 52 : 40; // nie awansował mimo celu
  else if (progCeluMiejsca(s.cel) && mojeMiejsce > progCeluMiejsca(s.cel)!) start = 46; // najniższa klasa: poza pierwszą ósemką
  else start = 58; // utrzymanie/górna połowa osiągnięte
  zarzadPrzedOcena = s.zarzad; // ocena końcowa: fatalny sezon (zaufanie bliskie zera) = zwolnienie mimo nowego „otwarcia"
  s.zarzad = Math.round(s.zarzad * 0.25 + start * 0.75);

  // punkt 43 (zaufanieKibicow): rozliczenie sezonu względem celu — zostaje w pamięci kibiców na jesień
  try {
    const benK = s.historia.length >= 2 && s.historia[s.historia.length - 2].wynik === "awans";
    const celOk = wynik === "mistrz" || wynik === "awans" || (s.cel === CEL_PUCHARY ? mojeMiejsce <= 4 : s.cel !== "Awans" && wynik !== "spadek" && !(mojeMiejsce > (progCeluMiejsca(s.cel) ?? 99)));
    const stanK = (wynik === "mistrz" || wynik === "awans") && s.cel !== "Awans" ? "przekroczony" : celOk ? "spelniony" : "niespelniony";
    const tk = rozliczSezonKibicow(s, { stan: stanK, miejsce: mojeMiejsce, n: tabMoja.length, wynik, beniaminek: benK });
    if (tk) wiadomosc(s, tk);
  } catch (e) { if (typeof console !== "undefined") console.warn("zaufanieKibicow:", e); }

  // Tożsamość lokalna: w niższych ligach (IV liga i niżej) kibice chcą „swoich" — przewaga wychowanków/miejscowych
  // podnosi zaufanie trybun, a skład zbudowany z samych najemników z daleka je obniża.
  if (s.kluby[s.mojKlub].poziom >= 5) {
    const u = udzialMiejscowych(s, s.kluby[s.mojKlub]);
    const d = u >= 0.4 ? 4 : u >= 0.25 ? 2 : u < 0.1 ? -4 : 0;
    if (d !== 0) {
      s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + d));
      wiadomosc(s, d > 0
        ? `🏡 Kibice doceniają, że grają u Was „swoi” (${Math.round(u * 100)}% kadry to miejscowi/wychowankowie) — zaufanie +${d}.`
        : `🧳 Trybuny narzekają: za dużo przyjezdnych, za mało „swoich” (${Math.round(u * 100)}% miejscowych) — zaufanie ${d}.`);
    }
  }

  // Sponsorzy: usuń tych z wygasłym kontraktem, uzupełnij brakujące role (lepsze warunki po awansie).
  // (wołane jeszcze przed s.sezon++: umowa kończąca się w tym sezonie wygasa teraz, by slot od razu dostał nowego sponsora)
  try { przelomSezonuSponsorow(s, wynik, !!s.puchar && (s.puchar.faza === "zdobyty" || s.puchar.faza === "kwalifikacja" || (s.puchar.sciezka ?? []).filter((x) => x.awans).length >= 3)); } catch { /* generatorSponsorow: premie z umów, klauzule, przedłużenia zadowolonych */ }
  const wygasli = s.sponsorzy.filter((sp) => sp.sezonDo <= s.sezon);
  for (const sp of wygasli) wiadomosc(s, `Wygasł kontrakt ze sponsorem ${sp.nazwa} — zniknął ze strojów.`);
  s.sponsorzy = s.sponsorzy.filter((sp) => sp.sezonDo > s.sezon);
  const bonusSpon = wynik === "mistrz" ? 1.3 : wynik === "awans" ? 1.2 : wynik === "spadek" ? 0.8 : 1;
  const noweOferty = nowiSponsorzy(s, bonusSpon);
  for (const n of noweOferty) {
    if (!s.sponsorzy.some((sp) => sp.typ === n.typ)) {
      s.sponsorzy.push(n);
      wiadomosc(s, `Nowy ${nazwaSponsora(n.typ).toLowerCase()}: ${n.nazwa} (${zl(n.wartosc)}/sezon, do ${n.sezonDo}).`);
    }
  }

  // Strefa kibica: miejsce spotkań przed meczem — buduje więź z klubem (+1 zaufania na poziom, max +3/sezon).
  {
    const fz = s.kluby[s.mojKlub].obiekty.strefaKibica ?? 0;
    if (fz > 0) s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + Math.min(3, fz));
  }

  // Lokalny patron / zakład pracy: dopóki trzyma z klubem — podnosi zaufanie trybun (firma „nasza, z miasta").
  // W trudnych czasach (słaby sezon albo po prostu kryzys) patron może się wycofać: zrywa umowę i zostawia dziurę.
  {
    const patron = s.sponsorzy.find((sp) => sp.patron);
    if (patron) {
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 1);
      const ryzyko = (wynik === "spadek" ? 0.22 : 0.1);
      if (szansa(ryzyko)) {
        s.sponsorzy = s.sponsorzy.filter((sp) => sp !== patron);
        const strata = Math.round((patron.wartosc * 0.3) / 500) * 500;
        s.kluby[s.mojKlub].kasa = Math.max(0, s.kluby[s.mojKlub].kasa - strata);
        s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 2);
        wiadomosc(s, `🏭 Patron klubu „${patron.nazwa}” wycofał się ze sponsoringu (kłopoty firmy) — zerwana umowa i ${zl(strata)} mniej w budżecie. Trzeba szukać nowego partnera.`);
      }
    }
  }

  // Model własności klubu — roczne skutki finansowe, nastroje trybun i ryzyka charakterystyczne dla właściciela.
  {
    const mk = s.kluby[s.mojKlub];
    const w = ustalWlasciciela(s, mk);
    const baza = NAGRODA_LIGA[Math.max(0, nowyPoziom - 1)] || 50000;
    const spelniony = wynik === "mistrz" || wynik === "awans" || (s.cel === CEL_PUCHARY ? mojeMiejsce <= 4 : s.cel !== "Awans" && wynik !== "spadek" && !(mojeMiejsce > (progCeluMiejsca(s.cel) ?? 99)));
    const tys = (x: number) => Math.round(x / 1000) * 1000;
    if (w === "samorzad") {
      // równowaga gracz–AI: pieniądze gminy-właściciela są w planie budżetu (dopłata + umowa promocyjna) — bez drugiej wpłaty
      wiadomosc(s, `🏛 ${nowyPoziom >= 6 ? "Rada Gminy" : "Rada Miasta"} uchwaliła budżet: pieniądze dla klubu na nowy sezon w planie (Finanse → Struktura budżetu).`);
      if (s.sezon % 4 === 0) { // cykl wyborów samorządowych
        if (szansa(0.5)) { const b = tys(baza * 0.08); wplac(s, mk.id, b, "dotacje"); s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2); wiadomosc(s, `🗳 Po wyborach nowy włodarz stawia na sport — dodatkowe ${zl(b)} dla klubu.`); }
        else { s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 3); wiadomosc(s, `🗳 Po wyborach cięcia w budżecie — dotacja dla klubu zamrożona, kibice zaniepokojeni.`); }
      }
    } else if (w === "stowarzyszenie") {
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2); // klub społeczny — trybuny zawsze blisko
      if (mk.kasa < 0) { const zb = tys(Math.min(-mk.kasa, baza * 0.2)); if (zb > 0) { wplac(s, mk.id, zb, "inne"); wiadomosc(s, `🤝 Zrzutka kibiców ratuje budżet — społeczność zebrała ${zl(zb)}. „Nasz klub, nasza sprawa”.`); } }
      else if (s.sezon % 3 === 0) wiadomosc(s, `🧾 Walne zebranie członków stowarzyszenia zatwierdziło plan na sezon — skromnie, ale po swojemu.`);
    } else if (w === "inwestor") {
      wiadomosc(s, `💼 Właściciel zatwierdza dopłaty na nowy sezon (Finanse → Struktura budżetu) — ale oczekuje wyników.`); // równowaga gracz–AI: dopłata właściciela jest w planie
      mk.inwestorCierpliwosc = Math.max(0, Math.min(100, (mk.inwestorCierpliwosc ?? 60) + (spelniony ? 10 : -22)));
      if (mk.inwestorCierpliwosc <= 0) { // inwestor się wycofuje → urwisko finansowe, klub ratuje samorząd
        mk.wlasciciel = "samorzad"; mk.inwestorCierpliwosc = undefined;
        const ciecie = tys(Math.max(0, mk.kasa) * 0.4);
        mk.kasa = Math.max(0, mk.kasa - ciecie);
        s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 6);
        wiadomosc(s, `📉 Inwestor wycofał się z klubu — zabrał ${zl(ciecie)} i zostawił dziurę w budżecie. Klub przechodzi pod skrzydła samorządu.`);
      } else if (mk.inwestorCierpliwosc < 30) {
        wiadomosc(s, `⏳ Cierpliwość inwestora na wyczerpaniu (${mk.inwestorCierpliwosc}/100) — bez wyników może się wycofać z finansowania.`);
      }
    } else { // spolka akcyjna
      if (s.sezon % 2 === 0) wiadomosc(s, `🏢 Walne zgromadzenie akcjonariuszy zatwierdziło sprawozdanie finansowe i plan dokapitalizowania na sezon (Finanse → Struktura budżetu).`); // równowaga gracz–AI: dopłaty akcjonariuszy są w planie
    }
  }

  // Podkupienie z akademii: duży klub uruchamia transfer młodego wychowanka za ekwiwalent za wyszkolenie.
  // Dotyczy rezerwy juniorskiej (nie rusza pierwszej kadry); klub dostaje gotówkę + 20% z przyszłej odsprzedaży.
  {
    const mk = s.kluby[s.mojKlub];
    const jun = (mk.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && !maKontraktAkademii(s, z.id) && z.id !== s.karieraZawodnika?.zawodnikId).sort((a, b) => b.potencjal - a.potencjal)[0]; // 2.0.2: zawodnik kariery dostaje oferty przez engine/kontrakty; engine/akademia: kontrakt zawodowy wychowanka chroni przed podkupieniem
    if (jun && mk.poziom >= 4 && jun.potencjal >= 72 && szansa(0.25)) {
      const duzy0 = tasuj(Object.values(s.kluby).filter((k) => k.poziom <= 2 && k.id !== mk.id))[0];
      const ekwiwalent = ekwiwalentKlubu(s, jun, duzy0); // uchwała PZPN V/88: E = L × W × M
      mk.juniorzy = (mk.juniorzy ?? []).filter((id) => id !== jun.id);
      jun.odsprzedaz = { klubId: mk.id, proc: 20 };
      const duzy = duzy0;
      jun.klubId = duzy?.id ?? null; if (duzy) { duzy.zawodnicy.push(jun.id); przejscieDoKlubu(s, jun, duzy.nazwa); zapiszTransfer(s, jun, mk.nazwa, duzy.nazwa, "ekwiwalent", ekwiwalent);
        // SIL-032: umowa w nowym klubie wg jego szczebla (podpis przed nowym sezonem; U-18 maks. 3 lata — FIFA art. 18)
        jun.kontraktTyp = kontraktTyp(duzy.poziom); jun.kontraktDo = s.sezon + Math.min(jun.wiek < 18 ? 3 : 5, dlugoscKontraktu(duzy.poziom, true, jun.wiek)); jun.pensja = Math.round(pensjaDla(jun.umiej, duzy.poziom, s) * 0.6); jun.kontraktOd = s.sezon + 1; nadajNumerNowemu(s, duzy, jun); }
      mk.kasa += ekwiwalent; ksieguj(s, mk.id, ekwiwalent, "transfery"); if (duzy) ksieguj(s, duzy.id, -ekwiwalent, "transfery");
      s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 2);
      wiadomosc(s, `🦅 ${duzy?.nazwa ?? "Duży klub"} ${czKlubu(duzy?.nazwa ?? "klub", "podkupił", "podkupili")} z akademii młodego ${imieINazwisko(jun)} (pot. ${Math.floor(jun.potencjal)}). Ekwiwalent za wyszkolenie ${zl(ekwiwalent)} + 20% od dalszej odsprzedaży. Kibice żałują, ale to szansa dla chłopaka.`);
    }
  }

  sportowoUzasadnionaPrzyczyna(s); // R024: art. 15 RSTP FIFA
  mlodziezowiec20(s); // R001: Młodzieżowiec 2.0 — podział puli wg punktów (przed wyzerowaniem statystyk i starzeniem)
  const chronieni = chronieniZawodnicy(s); // SIL-087
  rozliczPremieKontraktowe(s); // SIL-034: premie za ostatnią kolejkę sezonu, zanim statystyki się wyzerują
  straznikKarier(s); // ścieżki klubowe: zawodnicy dołożeni w trakcie sezonu, ruchy bez etapu — przed doliczeniem sezonu
  for (const t of przedawnieniePauzZaZolte(s)) wiadomosc(s, t); // 2.1.21 (P25): RD art. 20 § 4 — pauza za napomnienia nie przechodzi na nowy sezon
  // starzenie, rozwój, emerytury
  for (const k of Object.values(s.kluby)) {
    // SIL-001: kluby poza symulowanymi ligami (poza piramidą, spoza lig, wycofane) nie dostają naboru z akademii ani
    // dopełnienia kadry — ich kadry są celowo czyszczone (opuscPiramide), a przy powrocie do gry klub dostaje nową kadrę.
    const pozaGra = (k.pozaPiramida || k.pozaLiga || k.wycofany) && k.id !== s.mojKlub;
    for (const id of [...k.zawodnicy]) {
      const z = s.zawodnicy[id];
      const meczeSezonuK = (z.mecze ?? 0) + (z.meczeRezerwy ?? 0); // 2.0.5: minuty sezonu do oceny końca kariery (przed wyzerowaniem)
      naliczSezonDoKariery(z, s.sezon, k.nazwa); // zapisz sezon w historii zanim wyzeruję
      if (!z.rozwoj) z.rozwoj = []; // próbka umiejętności na koniec sezonu (do wykresu rozwoju)
      z.rozwoj.push(Math.round(z.umiej * 10) / 10);
      // R015 (UEFA — „zawodnik wyszkolony w klubie”): 3 pełne sezony w klubie między 15. a 21. rokiem życia → wychowanek
      if (!z.wychowanek) { const w = z.kariera?.find((x) => x.do === null && x.klub === k.nazwa && !x.wypozyczenie);
        if (w) { const wStart = z.wiek - (s.sezon - w.od); const lat = Math.min(z.wiek, 21) - Math.max(wStart, 15) + 1; if (lat >= 3) z.wychowanek = k.nazwa; } }
      if (z.rozwoj.length > 15) z.rozwoj = z.rozwoj.slice(-15);
      // Lista 2 #136–#137: rozwój zależny od minut w meczach o stawkę (ograny młody rośnie, „ławkowicz” stoi w miejscu)
      // i „późni” zawodnicy (część rozwija się dopiero po 24. roku życia) — wszystko w granicy potencjału.
      { const kol = Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30); const udzial = ((z.mecze ?? 0) + (z.meczeRezerwy ?? 0)) / kol; /* minuty w każdym zespole klubu (rezerwy też ogrywają) */ const zapas = z.potencjal - z.umiej;
        if (zapas > 0.5 && z.wiek <= 23) { if (udzial >= 0.5) rozwinAtrybuty(z, Math.min(zapas, los(0.4, 1.4))); else if (udzial < 0.15 && szansa(0.5)) rozwinAtrybuty(z, -los(0, 0.4)); }
        const pozny = (z.id.charCodeAt(z.id.length - 1) + z.id.length) % 12 === 0; // ok. 8% zawodników — późny rozwój (stała cecha)
        if (pozny && z.wiek >= 24 && z.wiek <= 27 && zapas > 1 && udzial >= 0.3) rozwinAtrybuty(z, Math.min(zapas, los(0.6, 1.8))); }
      // SIL-007: obietnica trenera przechodzi przez przerwę letnią — termin liczony w kolejkach, dorobek meczów zachowany
      if (z.obietnica) { const o = z.obietnica; const zostalo = Math.max(1, o.doKolejki - (s.sezon * 100 + s.kolejka)); o.doKolejki = (s.sezon + 1) * 100 + zostalo; o.mecze = o.mecze - (z.mecze ?? 0); }
      if (!s.wiekUr) z.wiek++; // engine/urodziny: po migracji wiek rośnie w dniu urodzin
      z.gole = 0;
      z.asysty = 0;
      z.czysteKonta = 0;
      z.mecze = 0;
      z.meczeJesien = 0; z.meczeRezerwy = 0; z.goleRezerwy = 0;
      if (z.bonusy) z.bonusLicz = { g: 0, m: 0 }; // SIL-034: licznik premii od zera w nowym sezonie
      z.forma = 0;
      z.kondycja = 100;
      if (!z.uraz) z.kontuzja = Math.max(0, (z.kontuzja ?? 0) - 6); // SIL-035 (urazy w dniach goją się wg kalendarza — engine/urazy.ts): przerwa letnia ≈ 6 tygodni — długi uraz nie znika w całości
      z.kartki = 0;
      // niewykonana kara dyskwalifikacji przechodzi na kolejny sezon (Regulamin Dyscyplinarny PZPN) — kartki się zerują, pauza zostaje
      { const sp = spadekWiekowy(z); if (sp < 0) rozwinAtrybuty(z, sp); } // 2.0.0: spadek wiekowy — wspólna reguła (engine/spadekWiekowy), przez atrybuty
      const ocenaK = s.karieraZawodnika?.zawodnikId !== id ? konczyKariere(z, k.poziom, s, meczeSezonuK) : null; // postać gracza: decyzja gracza (karieraZawodnika/koniec.ts — ta sama ocena jako propozycja)
      if (ocenaK) {
        k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
        delete s.zawodnicy[id];
        for (const t of emeryturaSwiata(s, z, k, ocenaK)) wiadomosc(s, t); // ceremonia, ścieżka po karierze, sztab (klub gracza)
      }
    }
    if (pozaGra) continue;
    // Juniorzy z akademii. Lepsza akademia = więcej i zdolniejszych wychowanków.
    const aN = poziomAkademii(k) / 5; // 0.2..1
    const ilu = 1 + (szansa(0.4 + aN * 0.5) ? 1 : 0) + (poziomAkademii(k) >= 4 && szansa(0.45) ? 1 : 0);
    for (let i = 0; i < ilu; i++) {
      const z = nowyZawodnik(s, k.poziom, wybierz(KADRA), { mlody: true });
      // podbicie potencjału wg poziomu akademii; rzadko prawdziwy talent
      const talent = szansa(0.03 + aN * 0.08);
      z.potencjal = Math.min(96, z.potencjal + Math.round(aN * 9) + (talent ? losInt(8, 18) : 0));
      z.klubId = k.id;
      z.kariera = [{ klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }]; // wychowanek — pierwszy etap
      profilujTalent(s, z, k, "nabor"); // generatorTalentow: rocznik, miejscowość, szkółka, profil rozwoju, perełka
      if (k.id === s.mojKlub) {
        // Twoja akademia zasila zespół U-21 (nie od razu pierwszy skład).
        (z as { _nabor?: number })._nabor = s.sezon; naborAkademiiDoJuniorow(s, z);
        const ocena = z.potencjal - z.umiej > 22 && z.potencjal >= 60 ? " — duży talent! 🌟" : z.potencjal - z.umiej > 14 && z.potencjal >= 45 ? " — zapowiada się dobrze" : "";
        wiadomosc(s, `Z akademii do drużyny juniorów (U-19) dołącza ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}, umiej. ${Math.floor(z.umiej)}/pot. ${Math.floor(z.potencjal)})${ocena}.`);
      } else {
        k.zawodnicy.push(z.id); zapiszTransfer(s, z, undefined, k.nazwa, "akademia");
        nadajNumerNowemu(s, k, z);
      }
    }
    if (k.id !== s.mojKlub) odswiezAI(s, k.id, chronieni);
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id];
      z.pensja = Math.max(z.pensja * 0.9, pensjaDla(z.umiej, k.poziom, s));
    }
  }

  // Strażnik regionów (PZPN/ZPN): w ligach wojewódzkich (IV liga i niżej) grają tylko kluby z tego województwa.
  // Naprawia także stare zapisy gry: obcy klub wraca do rozgrywek swojego województwa (poza symulacją),
  // a jego miejsce zajmuje klub z danych tej ligi albo najlepszy klub ligi niżej z właściwego regionu.
  for (let i = 0; i < s.ligi.length; i++) {
    const w = wojLigi(s.ligi[i].nazwa); if (!w) continue;
    const obcy = nowe[i].filter((id) => { if (id === s.mojKlub) return false; const k = s.kluby[id]; const kw = k ? wojKlubu(k) : undefined; return !!kw && !w.includes(kw); });
    if (!obcy.length) continue;
    const wGrze = new Set(nowe.flat().map((id) => s.kluby[id]?.nazwa));
    const zDanych = klubyLigiZDanych(s.ligi[i].nazwa).filter((d) => !wGrze.has(d.nazwa) && !/\s(II|III|IV)(\s|$)/.test(d.nazwa));
    for (const id of obcy) {
      nowe[i] = nowe[i].filter((x) => x !== id);
      const k = s.kluby[id];
      opuscPiramide(s, id);
      const d = zDanych.shift();
      let nowy: string | undefined;
      if (d) nowy = wprowadzKlub(s, d, i + 1);
      else if (nowe[i + 1]) { nowy = (tabele[i + 1] ?? []).find((x) => nowe[i + 1].includes(x) && x !== s.mojKlub && !s.kluby[x]?.rezerwaDla); if (nowy) nowe[i + 1] = nowe[i + 1].filter((x) => x !== nowy); }
      if (nowy) { nowe[i].push(nowy); s.kluby[nowy].poziom = i + 1; }
      if (k && (i === s.kluby[s.mojKlub].poziom - 1)) wiadomosc(s, `🗺 ${k.nazwa} ${czTer(k.nazwa, "gra", "grają")} w rozgrywkach swojego województwa (${wojKlubu(k)}) — korekta Wydziału Gier${nowy ? `; miejsce w ${dopKlubu(s.ligi[i].nazwa)} zajmuje ${s.kluby[nowy].nazwa}` : ""}.`);
    }
  }
  // Reorganizacja Podkarpackiego ZPN od 2027/28 (przepisyPzpn/reformaPkr): nowa V liga między IV ligą a okręgówką
  for (const w of zastosujReformePkr(s, nowe, tabele, { wprowadz: (d, p) => wprowadzKlub(s, d, p), opusc: (id) => opuscPiramide(s, id), uzupelnij: (i, ile) => uzupelnijLige(s, i, ile) })) wiadomosc(s, w);
  for (let i = 0; i < s.ligi.length; i++) {
    const liga = s.ligi[i];
    liga.kluby = nowe[i];
    liga.terminarz = terminarz(nowe[i]);
    liga.wyniki = [];
  }
  zapewnijPrzynaleznosc(s); // generatorPrzynaleznosci: nowe kluby dostają stałą przynależność (podokręg ligi, w której startują)
  dojrzewanieTalentow(s); // obserwowane talenty starzeją się i rozwijają
  // SIL-008: zawodnicy bez klubu (pula wolnych, kandydaci na testy) też się starzeją, zerują statystyki sezonu i kończą kariery.
  { const odkr = new Set(s.odkryci ?? []); const chron = new Set([...(s.obserwowani ?? []), ...(s.negocjacje ?? []).filter((n) => n.etap !== "zakonczona" && n.etap !== "zerwana").map((n) => n.zawodnikId)]); const mojP = s.kluby[s.mojKlub]?.poziom ?? 6; const koniec = new Set<string>();
    const ids = new Set([...s.wolni, ...(s.testRynek ?? [])]);
    for (const id of ids) {
      const z = s.zawodnicy[id]; if (!z || z.klubId || odkr.has(id)) continue;
      naliczSezonDoKariery(z);
      if (!s.wiekUr) z.wiek++; z.gole = 0; z.asysty = 0; z.czysteKonta = 0; z.mecze = 0; z.meczeJesien = 0; z.meczeRezerwy = 0; z.goleRezerwy = 0; z.kartki = 0; z.forma = 0;
      { const sp = spadekWiekowy(z); if (sp < 0) rozwinAtrybuty(z, sp); } // ta sama reguła co w kadrach (engine/spadekWiekowy)
      if (!z.test && !chron.has(id) && konczyKariere(z, mojP, s, 0)) { koniec.add(id); (s.emerytury ??= []).push({ id, imie: z.imie, nazwisko: z.nazwisko, dna: z.dna, wiek: z.wiek, poz: z.poz, klub: "", klubId: "", poziom: mojP, sezon: s.sezon, powod: "brakOfert", sciezka: sciezkaAI(z, mojP, false, s.sezon), mecze: (z.kariera ?? []).reduce((a, w) => a + (w.mecze || 0), 0), zasluzony: false }); }
    }
    if (koniec.size) { s.wolni = s.wolni.filter((x) => !koniec.has(x)); if (s.testRynek) s.testRynek = s.testRynek.filter((x) => !koniec.has(x)); for (const id of koniec) delete s.zawodnicy[id]; } }
  juniorzyNowySezon(s);   // juniorzy U-21 starzeją się; absolwenci awansują albo odchodzą
  rocznyPrzegladTalentow(s); // generatorTalentow: przekwalifikowania, kadra wojewódzka, skoki wzrostowe, roczniki akademii
  rocznyRozwojCiala(s); // engine/budowaGra: juniorzy rosną (krzywa z DNA + skok wzrostowy), waga meczowa idzie za wiekiem
  for (const k of Object.values(s.kluby)) k.seria = 0; // nowy sezon — passa od zera
  s.mlodziezoweWystepy = 0; // licznik młodzieżowca od nowa
  s.miesiacSnapshot = {};    // Zawodnik Miesiąca liczony od nowa
  s.celPodniesiony = false;  // dynamiczny cel znów możliwy
  rozwojSztabuILicencji(s);  // sztab rośnie, trener zdobywa licencje
  realizujUmowyWstepne(s); // umowy wstępne: wolne transfery latem
  { const t = sprawdzWyzwanieSezon(s); if (t) wiadomosc(s, t); } // tryb Wyzwania: ocena celu
  przelomSezonuFinansow(s); // księga finansów (+ monitoring kosztów kadry UEFA): domknięcie sezonu (sumy kategorii → historia)
  s.sezon++;
  dotacjaGminy(s); // klub amatorski: dotacja z gminy na nowy sezon
  // okres letni: urlop + przygotowania (sparingi, obóz, testy). G136 (sekcja 351): także gdy trener jest bez pracy, a lato mija w
  // tydzienSwiata (karuzelaTrenerska/bezPracy — klub prowadzi AI) — wcześniej bez okresu kalendarz skakał w jednym „tygodniu”
  // z końca maja do 1. kolejki (8 tygodni lata), a oferta w lipcu trafiała w sezon bez przygotowań. Jak po zwolnieniu po sezonie.
  if (s.kluby[s.mojKlub]) rozpocznijOkres(s, "lato", ostatniDzien);
  // Jubileusz klubu: okrągła rocznica założenia (25/50/75/100…) — mecz gali, oprawa kibiców, zastrzyk entuzjazmu.
  { const mk = s.kluby[s.mojKlub];
    if (mk?.zalozony) {
      const lat = s.sezon - mk.zalozony;
      if (lat > 0 && lat % 25 === 0) {
        const ranga = lat % 100 === 0 ? 3 : lat % 50 === 0 ? 2 : 1; // 100-lecie > 50-lecie > 25-lecie
        s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 4 + ranga * 3);
        for (const id of mk.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, z.morale + 2 + ranga); }
        const prezent = Math.round((NAGRODA_LIGA[Math.max(0, mk.poziom - 1)] * 0.15 * ranga) / 1000) * 1000;
        mk.kasa += prezent;
        wiadomosc(s, `🎉 ${lat}-lecie ${mk.nazwa}! Klub świętuje jubileusz — mecz gali i oprawa kibiców, wpływy z pamiątek ${zl(prezent)}. Entuzjazm trybun i szatni w górę.`);
      }
    }
  }
  { const mk = s.kluby[s.mojKlub]; // R102: powrót na własny stadion, gdy spełnia już wymóg licencyjny szczebla
    if (mk?.stadionZastepczy && (mk.pojemnosc ?? 0) >= minPojemnoscLicencji(mk.poziom)) { delete mk.stadionZastepczy; wiadomosc(s, `🏟 Wasz stadion spełnia wymogi licencyjne ${s.ligi[mk.poziom - 1]?.nazwa ?? "szczebla"} — mecze u siebie znów na własnym obiekcie.`); } }
  sztabNowySezon(s);       // sztab: wygaśnięcia kontraktów, przedłużenia, rotacja (wszystkie kluby)
  try { personelNowySezon(s); } catch { /* generatorSztabu: personel klubu gracza — umowy, emerytury, licencje, mistrz typera */ }
  try { sztabWCzasieNowySezon(s); } catch { /* P5: rozwój i rotacja sztabów (kluby AI, personel w obu karierach, kursy w KZ) */ }
  trenerzyNowySezon(s);    // trenerzy klubów AI: odejścia/zwolnienia i nowe angaże
  try { ludzieNowySezon(s); } catch (e) { console.warn("ludzie świata — nowy sezon", e); } // łatka 1.6.7: kibice, stewardzi, policja, dziennikarze, prezesi: +1 rok, emerytury i następcy (oba tryby)
  rozliczRaty(s);          // spłata zaległych rat transferowych
  karyFinansowe(s);        // PZPN: ujemne punkty za zadłużenie na nowy sezon (B1)
  // B3: sprzedaż karnetów na start sezonu (klub gracza) — posiadacze płacą z góry (karnet ≈ 7 meczów po aktualnej cenie biletu).
  { const mk = s.kluby[s.mojKlub]; const q = s.karnety ?? 0;
    if (mk && q > 0) { const przychod = Math.round(q * mk.pojemnosc * BILET[mk.poziom - 1] * (s.cenaBiletu ?? 1) * 7);
      wplac(s, mk.id, przychod, "bilety"); wiadomosc(s, `🎟 Sprzedaż karnetów (${Math.round(q * 100)}% pojemności): wpływ ${zl(przychod)} na start sezonu.`); } }
  if (reprezentacjeAktywne()) reprezentacjeNowySezon(s); // generatorReprezentacji: czerwcowe turnieje + plan kadr na nowy sezon
  else turniejReprezentacji(s); // (stara ścieżka) lata parzyste: turniej (EURO/MŚ); nieparzyste: eliminacje
  s.kolejka = 0;
  s.niedzielaPo = undefined;
  s.tydzienPrzerwy = 0; // przerwa reprezentacyjna (dzien.ts) nie przechodzi na nowy sezon
  s.koniecSezonu = false;
  if (s.dataKoncaSezonu) delete s.dataKoncaSezonu; // G136: dzień przejęcia po sezonie — już w ostatnimDniu (nowySezon)
  s.oferty = [];
  s.xiHistoria = [];
  s.xiKolejki = undefined;
  s.ostatnieOceny = undefined;
  // (wycofania klubów rozstrzygane są przy awansach/spadkach — patrz nowySezon: dodatkowy awans z niższej ligi)
  zakonczWypozyczenia(s);
  wygasanieKontraktow(s);
  uzupelnijWolnych(s);
  s.cel = celSezonuZgodny(s, celSezonu(s, s.mojKlub)); // po spadku z celem „natychmiastowy powrót” — cel sezonu: awans
  (s as unknown as { _ppObronca?: string })._ppObronca = s.puchar?.zdobywcaRegion ?? undefined; // obrońca trofeum PP ZPN (MZPN, K-PZPN — od 1/8)
  zalozSezonUefa(s, s.okres ? dataOkresu(s) : dataGry(s)); // łatka 1.6.5: lista dostępu UEFA przed drabinką STS PP (drużyny UEFA od 1/16)
  try { zdejmijGosciWLigach(s); } catch { /* B2 */ } // B2 (2.1.22): kluby nowych lig nie są gośćmi PP (sprzatnijGosci)
  s.puchar = nowyPuchar(s);
  dokonczLigiJun(s);      // SIL-075: zaległe kolejki lig juniorów
  try { sezonAkademii(s, { ekwiwalent: ekwiwalentPZPN, tabelaJun }); } catch (e) { console.warn("Akademia — przełom sezonu", e); } // engine/akademia: mistrzostwa juniorów, agenci, certyfikat, obóz, zdjęcie roczników, złoty rocznik
  naborDyrektoraAkademii(s); // 2.1.20 [akademia]: po odejściach (agenci, umowy) dyrektor akademii uzupełnia U-17/U-19 do minimum, gdy gracz nie prowadzi naboru
  awanseSpadkiJun(s);     // awanse/spadki w piramidzie juniorskiej wg minionych tabel (PZPN)
  inicjujRozgrywkiJun(s); // nowe ligi/puchary juniorów wg zaktualizowanych szczebli juniorskich
  // Europejska kampania, jeśli zakwalifikowani w minionym sezonie.
  // generatorPucharowEuropejskich (gdy załadowany): lista dostępu UEFA wg rankingu federacji, mecze po datach — stary moduł tylko awaryjnie
  s.europa = kwalEuropa && !uefaZaladowany() ? nowaEuropa(s, kwalEuropa) : undefined;
  if (kwalEuropa && !uefaZaladowany()) wiadomosc(s, `🌍 Zakwalifikowaliście się do ${kwalEuropa === "LM" ? "Ligi Mistrzów" : kwalEuropa === "LE" ? "Ligi Europy" : "Ligi Konferencji Europy"}! Europejskie mecze czekają w tym sezonie.`);
  polaczRezerwy(s);
  const wygaslKontrakt = s.trenerKontraktDo != null && s.sezon > s.trenerKontraktDo;
  if (s.wypadlZPiramidy) {
    const o = trenerOtwarty(s); if (o) o.do = s.sezon - 1;
    s.zwolniony = true;
    s.powodWolny = "wygasl";
    wiadomosc(s, `🗺 ${s.wypadlZPiramidy}. Rozgrywki tego województwa/podokręgu nie są prowadzone w grze — Twoja praca w klubie dobiega końca. Sprawdź oferty pracy.`);
    s.wypadlZPiramidy = undefined;
    s.propozycjaTrenera = undefined;
    ofertyPoWygasnieciu(s);
  } else if (!wlascicielZalozyciel(s) && (s.zarzad <= progZwolnieniaPoSezonie(s) || (zarzadPrzedOcena <= 10 && wynik === "spadek") || wygaslKontrakt)) { // sesja 6: właściciel-założyciel nie zwalnia sam siebie // trudnosc: próg po sezonie wg poziomu (Średni: 5)
    const o = trenerOtwarty(s); if (o) o.do = s.sezon - 1; // zamknij etap na ostatnim prowadzonym sezonie
    s.zwolniony = true;
    s.powodWolny = s.zarzad <= progZwolnieniaPoSezonie(s) || zarzadPrzedOcena <= 10 ? "zwolniony" : "wygasl";
    wiadomosc(s, s.powodWolny === "zwolniony"
      ? "Zarząd stracił cierpliwość — zostałeś zwolniony. Znajdź nowy klub bez trenera."
      : "Twój kontrakt wygasł i nie został przedłużony. Jesteś bez klubu — sprawdź oferty pracy.");
    s.propozycjaTrenera = undefined;
    if (s.powodWolny === "wygasl") ofertyPoWygasnieciu(s);
  } else {
    if (wlascicielZalozyciel(s) && (s.zarzad <= progZwolnieniaPoSezonie(s) || (zarzadPrzedOcena <= 10 && wynik === "spadek") || wygaslKontrakt)) {
      // sesja 6: właściciel-założyciel — kontrakt przedłużony, zła ocena sezonu zostaje naciskiem (MODEL)
      if (wygaslKontrakt) s.trenerKontraktDo = s.sezon + 1;
      wiadomosc(s, wygaslKontrakt && s.zarzad > progZwolnieniaPoSezonie(s)
        ? "🏛 Jako właściciel klubu przedłużasz swój kontrakt trenera o kolejny sezon."
        : "🏛 Wspólnicy są rozczarowani sezonem — jako właściciel zostajesz na ławce, ale cierpliwość sponsorów i kibiców ma granice.");
    }
    wiadomosc(s, `Sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}: ${(s.ligi[(s.kluby[s.mojKlub]?.poziom ?? nowyPoziom) - 1] ?? s.ligi[nowyPoziom - 1]).nazwa}. Cel zarządu: ${s.cel}.`);
  }
  try { kapitanowieNowySezon(s); } catch (e) { console.warn("kapitanowie — nowy sezon", e); } // odejścia kapitanów: wicekapitan awansuje, AI dobiera kolejnych
  try { nowySezonSzatni(s); } catch (e) { console.warn("szatnia — nowy sezon", e); } // 2.0.1: głosowanie na kapitana (trener AI / asystent AUTO), sprzątanie relacji
  epokaPoSezonie(s, migEpoki); // historia alternatywna świata: nazwy, sponsorzy lig, stadiony, trenerzy, sędziowie, legendy, strażnik piramidy
  przygotujKolejke(s);
  aktualizujKronike(s);
  try { pomiarSzczebli(s); } catch (e) { console.warn("równowaga szczebli — pomiar", e); } // rownowaga/szczeble: siła lig na start sezonu + korekta naboru AI
}

/** Spadek klubu AI: część zawodników wyraźnie ponad poziom nowej ligi odchodzi (klauzule spadkowe, oferty z wyższych lig,
 *  cięcie budżetu) — realnie spadkowicz traci zwykle kilku kluczowych graczy. Bez tego spadkowicze zachowywały całe kadry
 *  i co sezon „wnosiły” do niższej ligi ~6 OVR ponad jej średnią (diagnoza laboratorium silnika: inflacja OVR lig). */
function exodusPoSpadku(s: StanGry, k: Klub) {
  if (!k || k.id === s.mojKlub || k.rezerwaDla) return;
  const [lo, gora] = zakresUmiej(k.poziom);
  const hi = lo + (gora - lo) * zSzczebla(KALIBRACJA.exodusProg, k.poziom) + korektaProguExodusu(s, k.poziom); // od III ligi w dół próg niżej niż górna granica ligi; rownowaga/szczeble: niżej, gdy liga odpłynęła w górę
  const zZagr = wypozyczeniZZagr(s);
  for (const id of [...k.zawodnicy]) {
    const z = s.zawodnicy[id];
    if (!z || z.macierzysty || zZagr.has(id) || z.umiej <= hi || !szansa(KALIBRACJA.exodusPoSpadku)) continue;
    if (blokadaOdejsciaPolaka(s, k.id, z)) continue; // B3: w zespole zostaje co najmniej 8 Polaków (VIII/124 § 35 ust. 8)
    k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
    zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
    z.klubId = null; if (!s.wolni.includes(id)) s.wolni.push(id);
  }
}

/** Nabór AI przy letniej przebudowie: realnie kluby uzupełniają kadrę zawodnikami z NIŻSZYCH lig (o szczebel niżej),
 *  a nie graczami ze środka własnej ligi — inaczej co sezon zastąpienie 3 najsłabszych „średniakami” podnosiło średni OVR
 *  ligi o ~1 pkt (inflacja świata wykryta laboratorium silnika). Kontrakt i pensja — wg szczebla klubu. */
function rekrutAI(s: StanGry, k: Klub, poz: import("./types").Pozycja): Zawodnik {
  const o = glebokoscNaboru(s, k.poziom, zSzczebla(KALIBRACJA.naborAIOszczebel, k.poziom)), oc = Math.floor(o); // rownowaga/szczeble: korekta dryfu szczebla
  const pr = k.poziom + oc + (Math.random() < o - oc ? 1 : 0);
  const z = nowyZawodnik(s, pr, poz);
  if (brakujePolakow(s, k.id)) naPolaka(s, z); // B3: klub poniżej 8 Polaków bierze Polaka (jak dopelnijPolakow)
  { const d = przesuniecieRekruta(pr); if (d < 0) { rozwinAtrybuty(z, d); z.potencjal = Math.max(z.umiej, z.potencjal + d); } } // dół piramidy: „głębiej” niż klasa C = słabszy rekrut
  z.klubId = k.id;
  z.pensja = pensjaDla(z.umiej, k.poziom, s); z.kontraktTyp = kontraktTyp(k.poziom);
  return z;
}

/** AI: wymienia najsłabszych na zawodników z poziomu ligi, trzyma kadrę wg szczebla (KALIBRACJA.kadraAI: 27 w Ekstraklasie … 18 w klasie C). */
function odswiezAI(s: StanGry, klubId: string, chron?: Set<string>) {
  const k = s.kluby[klubId];
  const docel = zSzczebla(KALIBRACJA.kadraAI, k.poziom);
  // Łatka 21.22 (B6): wypożyczonych (z.macierzysty) klub AI nie zwalnia ani nie usuwa ze świata — nie jest ich właścicielem
  // (tak jak exodusPoSpadku); wracają do klubu macierzystego w zakonczWypozyczenia (wywoływane po tej przebudowie).
  const zZagr = wypozyczeniZZagr(s); // wypożyczeni z zagranicy wracają za granicę (przepisyKadrowe: koniecWypozyczenZZagr) — nie zwalniamy
  const zs = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty && !zZagr.has(z.id)).sort((a, b) => a.umiej - b.umiej);
  const usun = zs.slice(0, Math.max(0, k.zawodnicy.length - docel) + 3);
  for (const z of usun) {
    if (blokadaOdejsciaPolaka(s, k.id, z)) continue; // B3: Polak zostaje, gdy w zespole byłoby < 8 Polaków (VIII/124 § 35 ust. 8)
    k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
    zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
    z.klubId = null; z.klauzula = undefined; // koniec umowy = koniec klauzuli odstępnego
    // Amatorzy (IV liga i niżej) zwolnieni z klubu często kończą z piłką (praca, rodzina) zamiast schodzić klasę niżej —
    // bez tego odpływ „w dół” kumulował się w najniższych klasach (inflacja OVR, laboratorium silnika).
    const porzuca = k.poziom >= KALIBRACJA.porzucenieAmatorow.odPoziomu && szansa(KALIBRACJA.porzucenieAmatorow.szansa);
    if (chron?.has(z.id) || (z.wiek < 33 && !porzuca)) s.wolni.push(z.id); // SIL-087: obserwowani/negocjowani zostają w świecie
    else delete s.zawodnicy[z.id];
  }
  // dopilnuj pozycji: min 2 BR, 5 OBR, 5 POM, 3 NAP
  const min: Record<string, number> = { BR: 2, OBR: 5, POM: 5, NAP: 3 };
  for (const [poz, ile] of Object.entries(min)) {
    let jest = k.zawodnicy.filter((id) => s.zawodnicy[id].poz === poz).length;
    while (jest < ile) {
      const z = rekrutAI(s, k, poz as import("./types").Pozycja);
      k.zawodnicy.push(z.id); zapiszTransfer(s, z, undefined, k.nazwa, "nowy");
      jest++;
    }
  }
  while (k.zawodnicy.length < docel) {
    const z = rekrutAI(s, k, wybierz(KADRA));
    k.zawodnicy.push(z.id); zapiszTransfer(s, z, undefined, k.nazwa, "nowy");
  }
}

/** Audyt 2026: klub AI nie może zejść w trakcie sezonu poniżej minimum kadry (11 + 5 rezerwowych do protokołu, w tym 2 bramkarzy)
 *  — po sprzedażach, wypożyczeniach i odejściach dobiera najpierw wolnego zawodnika (niezrzeszonego można potwierdzić do gry także
 *  poza oknem transferowym — Uchwała PZPN o statusie zawodników), a gdy nikt nie pasuje — zawodnika „z miejscowej drużyny” (nowy, z DNA). */
export const MIN_KADRA_AI = 16;
export function uzupelnijKadreAI(s: StanGry, k: Klub) { // B7: eksport dla testera (latka2122)
  const brakBR = () => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length < 2;
  // drużyna rezerw nie dobiera wolnego „klasy ponad ligę” (zasada klubu: OVR > mediana samodzielnych klubów ligi + progPonadLige) —
  // grałby w rezerwach każdy mecz poza limitem zejść (2.1.17: Wieczysta II z wolnymi seniorami ~65 OVR w IV lidze, 34-0-0)
  const medRez = k.rezerwaDla ? medianaLigi(s, k.poziom) : null, sufitRez = medRez != null ? medRez + POLITYKA_KLUBU.progPonadLige : Infinity;
  const min = Math.max(MIN_KADRA_AI, kadraProtokolu(s, k.poziom)); // 2.1.22: pełny protokół szczebla (11 + rezerwowi z przepisu)
  for (let i = 0; i < 6 && (k.zawodnicy.length < min || brakBR()); i++) {
    const poz: import("./types").Pozycja = brakBR() ? "BR" : wybierz(KADRA);
    const idx = !wolnoRejestrowac(s, k.id) ? -1 : indeksWolnegoAI(s, k, (z) => !z.klubId && !z.test && z.poz === poz && z.umiej >= zakresUmiej(k.poziom)[0] - 6 && z.umiej <= sufitRez && wolnyPodpisze(s, z, k)); // rownowaga/szczeble: wolny na miarę ligi, nie najmocniejszy z puli
    if (idx >= 0) {
      const z = s.zawodnicy[s.wolni[idx]]; s.wolni.splice(idx, 1);
      zapiszTransfer(s, z, ostatniKlub(z), k.nazwa, "wolny");
      z.klubId = k.id; k.zawodnicy.push(z.id); z.pensja = pensjaDla(z.umiej, k.poziom, s); przejscieDoKlubu(s, z, k.nazwa); z.klauzula = undefined; // nowa umowa (wolny) — bez starej klauzuli
      z.kontraktTyp = kontraktTyp(k.poziom); z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, false, z.wiek), z.wiek); premieUmowyAI(s, z, k); // 2.1.25
      nadajNumerNowemu(s, k, z);
    } else {
      const z = rekrutAI(s, k, poz); k.zawodnicy.push(z.id); zapiszTransfer(s, z, undefined, k.nazwa, "nowy"); nadajNumerNowemu(s, k, z);
    }
  }
}

/** Żywy rynek: kluby AI handlują między sobą i biorą wolnych w otwartym oknie (nie dotyka Twojego klubu). */
export function rynekAI(s: StanGry, skala = 1) {
  const kluby = Object.values(s.kluby).filter((k) => (k.id !== s.mojKlub || !!s.karieraZawodnika) && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany); // SIL-002: tylko kluby z symulowanych lig; 2.1.22 P41: klub postaci w karierze zawodnika — jak klub AI (decyduje trener AI)
  const postac = s.karieraZawodnika?.zawodnikId; // postać gracza nie jest towarem rynku AI (sama wybiera klub — karieraZawodnika/rynek.ts)
  const juniorSet = new Set(s.kluby[s.mojKlub].juniorzy ?? []);
  for (const id of wypozyczeniZZagr(s)) juniorSet.add(id); // wypożyczeni z zagranicy: bez odsprzedaży i podwypożyczenia (FIFA RSTP art. 10)
  const ile = Math.max(1, Math.round(losInt(6, 16) * skala));
  for (let t = 0; t < ile; t++) {
    const kupcy = kluby.filter((k) => oknoKlubu(s, k) && k.zawodnicy.length < przepisyKadry(s, k.poziom).celAI && wolneMiejsca(s, k) > 1 && k.kasa > progZakupuAI(k.poziom) && !zakazRejestracji(s, k.id)); // 2.1.18: zakaz rejestracji za długi (nadzorFinansowy) // rynekTransferowy: próg wg szczebla (klasa B nie ma 60 tys.)
    const buyer = kupcy[losInt(0, Math.max(0, kupcy.length - 1))];
    if (!buyer) continue;
    const sprz = kluby.filter((k) => k.id !== buyer.id && k.zawodnicy.length > Math.max(16, kadraProtokolu(s, k.poziom))); // 2.1.22: sprzedający zostaje z pełnym protokołem
    if (!sprz.length) continue;
    // Regionalny rynek + „chodzony transfer": kupiec sięga po zawodnika z pobliskiego klubu, a jeszcze chętniej
    // z klubu zaprzyjaźnionego / z tego samego obozu patrona (sieć kontaktów działaczy i trenerów).
    const seller = wybierzWazone(sprz, (k) => wagaBliskosci(s, buyer, k) * wieziRynkowe(buyer.nazwa, k.nazwa));
    if (!seller) continue;
    const prog = zakresUmiej(buyer.poziom)[0] - 4;
    const potrz = potrzebyKlubu(s, buyer.id, FORMACJE_SLOTY[formacjaAI(buyer.id, s)] ?? FORMACJE_SLOTY["4-4-2"]); // P41 (aiKlubu/potrzeby)
    const ppK = premiaPolakaAI(s, buyer.id);
    // Realizm (engine/rynekRealia.ts): kandydaci pasujący do szczebla kupca; młodzi z wyższych lig — tylko wypożyczenie,
    // zawodnik w sile wieku nie schodzi o kilka lig (chyba że bogaty klub), weterani — jak najbardziej.
    const kandydaci = seller.zawodnicy.map((id) => s.zawodnicy[id])
      .filter((z) => z && z.id !== postac && !z.macierzysty && !juniorSet.has(z.id) && !(z.realny && klubGenerowany(buyer)) /* prawdziwi tylko w ligach z danych (E–II liga) — osobyGenerowane */ && z.umiej >= prog && !z.przyszlyKlub && !pozyskanyWTymSezonie(s, z) /* #78: bez odsprzedaży w tym samym sezonie */ && !maPrawoGracza(s, z.id) && !chronionyBramkarzAI(s, seller, z) /* B5: dwóch bramkarzy zostaje */ && !blokadaOdejsciaPolaka(s, seller.id, z) /* B3: sprzedający zostaje z 8 Polakami */) // prawo pierwokupu/odkupu gracza — tylko przez licytację
      .sort((a, b) => wartoscDlaKupca(b, potrz) + ppK(b) - wartoscDlaKupca(a, potrz) - ppK(a) || b.umiej - a.umiej); // B3 (MODEL): kupiec z < 8 (+ zapas) Polakami woli Polaka // P41: brakująca rola w formacji trenera, nie tylko „najlepszy dostępny”
    let kand: Zawodnik | undefined; let forma: "kupno" | "wypozyczenie" | null = null;
    for (const z of kandydaci) { forma = realnyTransfer(s, z, seller, buyer); if (forma && blokadaZgloszenia(s, buyer.id, z)) forma = null; /* kadryLimity: lista A Ekstraklasy; B3: miejsce dla 8 Polaków — każdy szczebel (MIN_POLAKOW) */ if (forma) { kand = z; break; } }
    if (!kand || !forma) continue;
    if (forma === "wypozyczenie") { wypozyczenieAI(s, kand, seller, buyer); continue; }
    // generatorRynku: kwota wg kalibracji i długości kontraktu (efekt Bosmana), klauzule (sell-on, raty, bonusy, odstępne),
    // amator — zgoda klubu (deklaracja gry PZPN) + ekwiwalent zamiast kwoty transferowej. null = do transferu nie dochodzi.
    const cena = transferRynkuAI(s, kand, seller, buyer);
    if (cena == null) continue;
    // Głośniejszy transfer (wyższa kwota) trafia do wiadomości jako koloryt rynku — przez budżet wiadomości (bez spamu).
    if (cena >= 400000) wiescRynku(s, `💬 Transfer: ${imieINazwisko(kand)} (${Math.floor(kand.umiej)}) ${zKlubu(seller.nazwa)} do ${dopKlubu(buyer.nazwa)} za ${zl(cena)}.`, [seller, buyer]);
  }
  // Wolni transferzy — kilka klubów AI dobiera z rynku wolnych.
  const ileWolnych = losInt(3, 8); // SIL-064: liczba podpisań losowana raz
  for (let i = 0; i < ileWolnych && s.wolni.length; i++) {
    const chetni = kluby.filter((k) => k.zawodnicy.length < przepisyKadry(s, k.poziom).celAI - 1 && wolneMiejsca(s, k) > 1); // kadryLimity: cel kadry szczebla
    const buyer = chetni[losInt(0, Math.max(0, chetni.length - 1))];
    if (!buyer) break;
    const wNeg = new Set((s.negocjacje ?? []).filter((n) => n.etap !== "zakonczona" && n.etap !== "zerwana").map((n) => n.zawodnikId));
    const potrzW = potrzebyKlubu(s, buyer.id, FORMACJE_SLOTY[formacjaAI(buyer.id, s)] ?? FORMACJE_SLOTY["4-4-2"]); // P41: wolny na brakującą rolę
    const idx = indeksWolnegoAI(s, buyer, (z) => !z.klubId && !z.test && !wNeg.has(z.id) && z.umiej >= zakresUmiej(buyer.poziom)[0] - 6 && wolnyPodpisze(s, z, buyer), Math.random, (z) => premiaZaRole(z, potrzW)); // rownowaga/szczeble: wolny na miarę ligi
    if (idx < 0) continue;
    const z = s.zawodnicy[s.wolni[idx]]; s.wolni.splice(idx, 1);
    zapiszTransfer(s, z, ostatniKlub(z), buyer.nazwa, "wolny");
    z.klubId = buyer.id; buyer.zawodnicy.push(z.id); z.pensja = pensjaDla(z.umiej, buyer.poziom, s); przejscieDoKlubu(s, z, buyer.nazwa); z.klauzula = undefined; // nowa umowa (wolny) — bez starej klauzuli
    z.kontraktTyp = kontraktTyp(buyer.poziom); z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(buyer.poziom, false, z.wiek), z.wiek); premieUmowyAI(s, z, buyer); // 2.1.25
    nadajNumerNowemu(s, buyer, z);
  }
  wypozyczeniaMlodziezowcowAI(s, kluby, juniorSet);
  powrotyWeteranow(s, kluby);
}

/** Wypożyczenie AI→AI „na ogranie”: zawodnik zostaje własnością klubu macierzystego, wraca po sezonie. */
/** Sesja 6 (2.1.20): limit przyjęć z wypożyczenia w sezonie dla klubów AI III ligi (MODEL). */
export const LIMIT_WYP_AI_3LIGA = 4;
/** Licznik przyjęć z wypożyczenia w bieżącym sezonie na klub — budowany raz na dzień gry (przegląd kodu: zamiast filtrowania
 *  wszystkich zawodników przy każdej próbie), aktualizowany przy każdym wypożyczeniu AI. */
const LICZNIK_WYP = new WeakMap<StanGry, { klucz: string; m: Map<string, number> }>();
function wypozyczeniDoKlubu(s: StanGry): Map<string, number> {
  const klucz = `${s.sezon}|${s.licznikDni ?? 0}|${s.kolejka}|${s.dzien ?? 0}`; let c = LICZNIK_WYP.get(s);
  if (!c || c.klucz !== klucz) { const m = new Map<string, number>(); for (const x of Object.values(s.zawodnicy)) if (x.klubId && x.macierzysty && x.wypozyczenieDo === s.sezon) m.set(x.klubId, (m.get(x.klubId) ?? 0) + 1); c = { klucz, m }; LICZNIK_WYP.set(s, c); }
  return c.m;
}
function wypozyczenieAI(s: StanGry, z: Zawodnik, seller: Klub, buyer: Klub) {
  if (!wolnoWypozyczycAI(s, z, seller, buyer) || !wolnoRejestrowac(s, buyer.id, z)) return;
  if (blokadaOdejsciaPolaka(s, seller.id, z) || blokadaZgloszenia(s, buyer.id, z)) return; // B3: wypożyczający zostaje z 8 Polakami; biorący — miejsce dla 8 Polaków (VIII/124 § 35 ust. 8) // 2.1.19: zakaz rejestracji (nadzorFinansowy) // rynekTransferowy: limity wypożyczeń FIFA/PZPN także dla klubów AI
  // sesja 6 (2.1.20): klub AI III ligi przyjmuje w sezonie najwyżej LIMIT_WYP_AI_3LIGA zawodników z wypożyczenia — bez limitu
  // w 10-sezonowej grze rosło to do 8–11 na klub (rynekDziesiec). MODEL (przepis PZPN dopuszcza 8 krajowych — rynekTransferowy).
  if (buyer.id !== s.mojKlub && buyer.poziom === 4 && (wypozyczeniDoKlubu(s).get(buyer.id) ?? 0) >= LIMIT_WYP_AI_3LIGA) return;
  seller.zawodnicy = seller.zawodnicy.filter((x) => x !== z.id);
  z.klubId = buyer.id; buyer.zawodnicy.push(z.id);
  z.macierzysty = seller.id; z.wypozyczenieDo = s.sezon; z.wypZwolniony = z.wiek <= 21; // limit wypożyczeń: status z dnia zawarcia umowy (VIII/124 § 26)
  z.pensjaPelna = z.pensja; z.pensja = Math.min(z.pensja, pensjaDla(z.umiej, buyer.poziom, s)); // resztę dopłaca klub macierzysty
  { const lw = wypozyczeniDoKlubu(s); lw.set(buyer.id, (lw.get(buyer.id) ?? 0) + 1); }
  zapiszTransfer(s, z, seller.nazwa, buyer.nazwa, "wypozyczenie");
  nadajNumerNowemu(s, buyer, z);
  wypozyczenieRynkuAI(s, z, seller, buyer); // generatorRynku: część wypożyczeń z opcją / obowiązkiem wykupu
  if (seller.poziom <= 2 && szansa(0.4)) wiadomosc(s, `🔁 Wypożyczenie: ${imieINazwisko(z)} (${z.wiek} l.) ${zKlubu(seller.nazwa)} do ${dopKlubu(buyer.nazwa)} — na rok, żeby się ograć.`);
}

/** Kluby Ekstraklasy i I ligi wypożyczają młodzieżowców bez miejsca w składzie do klubów 1–2 szczeble niżej. */
function wypozyczeniaMlodziezowcowAI(s: StanGry, kluby: Klub[], juniorSet: Set<string>) {
  for (const seller of kluby.filter((k) => k.poziom <= 2 && k.zawodnicy.length > 22)) {
    if (!szansa(0.5)) continue;
    const mlody = seller.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.id !== s.karieraZawodnika?.zawodnikId && z.wiek <= 21 && !z.macierzysty && !juniorSet.has(z.id) && miejsceWKadrze(s, z) > 3 && !chronionyBramkarzAI(s, seller, z) /* B5 */).sort((a, b) => b.potencjal - a.potencjal)[0];
    if (!mlody) continue;
    const cele = kluby.filter((k) => !(mlody.realny && klubGenerowany(k)) /* prawdziwi tylko w ligach z danych (E–II liga) */ && oknoKlubu(s, k) && k.poziom > seller.poziom && k.poziom <= seller.poziom + 2 && k.zawodnicy.length < 24 && wolneMiejsca(s, k) > 1 && !k.pozaLiga && !k.pozaPiramida);
    if (!cele.length) continue;
    wypozyczenieAI(s, mlody, seller, wybierzWazone(cele, (k) => wagaBliskosci(s, seller, k) * (k.poziom === seller.poziom + 1 ? 2 : 1)));
  }
}

/** Weteran wraca na koniec kariery do klubu, którego jest wychowankiem (niższa liga, za darmo / symbolicznie). */
function powrotyWeteranow(s: StanGry, kluby: Klub[]) {
  for (const z of Object.values(s.zawodnicy)) {
    if (z.wiek < 33 || !z.wychowanek || !z.klubId || z.klubId === s.mojKlub || z.macierzysty || !szansa(0.15)) continue;
    const obecny = s.kluby[z.klubId]; const dom = kluby.find((k) => k.nazwa === z.wychowanek);
    if (!obecny || !dom || dom.id === obecny.id || dom.poziom <= obecny.poziom || wolneMiejsca(s, dom) < 1 || !wolnoRejestrowac(s, dom.id, z) || chronionyBramkarzAI(s, obecny, z) || blokadaOdejsciaPolaka(s, obecny.id, z)) continue; // B3: 8 Polaków; B5: ostatni bramkarze zostają
    obecny.zawodnicy = obecny.zawodnicy.filter((x) => x !== z.id);
    z.klubId = dom.id; dom.zawodnicy.push(z.id); z.pensja = pensjaDla(z.umiej, dom.poziom, s);
    z.kontraktTyp = kontraktTyp(dom.poziom); z.kontraktDo = koniecUmowy(s, 1, z.wiek); premieUmowyAI(s, z, dom); // 2.1.25
    przejscieDoKlubu(s, z, dom.nazwa); zapiszTransfer(s, z, obecny.nazwa, dom.nazwa, "wolny");
    nadajNumerNowemu(s, dom, z);
    if (obecny.poziom <= 3) wiadomosc(s, `🏡 ${imieINazwisko(z)} (${z.wiek} l.) wraca do ${dopKlubu(dom.nazwa)}, gdzie zaczynał karierę — „chcę ją zakończyć w domu”.`);
  }
}

// ——— Finanse ———

/** Średni bilans klubu na kolejkę: sponsor + bilety (co drugi mecz u siebie) − pensje. */
export function bilansKolejki(s: StanGry, dodatkowaPensja = 0) {
  const k = s.kluby[s.mojKlub];
  const kolejek = s.ligi[k.poziom - 1].terminarz.length;
  const sponsor = wplywyStaleGracza(s) / kolejek + przychodSponsorow(s) / kolejek; // plan budżetu (generatorFinansow) + umowy sponsorskie
  const bilety = (widzowiePoziomu(s, k.poziom) * (0.6 + k.renoma * 0.8) * BILET[k.poziom - 1]) / 2;
  const doplaty = Object.values(s.zawodnicy).reduce((a, z) => a + (z.macierzysty === k.id && z.klubId !== k.id ? (z.doplataMacierzystego ?? 0) : 0), 0);
  const pensje = k.zawodnicy.reduce((a, id) => a + s.zawodnicy[id].pensja, 0) + doplaty + dodatkowaPensja;
  const stale = narzutSezonuGracza(s) / kolejek + kosztSztabuNaKolejke(s); // koszty stałe klubu (narzut planu) + sztab
  return { sponsor, bilety, pensje, stale, bilans: sponsor + bilety - pensje - stale };
}

export function pensjaPoTransferze(s: StanGry, zawodnikId: string) {
  return zadaniePlacowe(s, s.zawodnicy[zawodnikId], s.kluby[s.mojKlub].poziom);
}

/** Wygasanie kontraktów na starcie sezonu: kluby AI przedłużają większość, część puszczają za darmo (Bosman).
 * Twoi zawodnicy, którym nie przedłużyłeś umowy, odchodzą za darmo. */
function wygasanieKontraktow(s: StanGry) {
  const chron = chronieniZawodnicy(s);
  for (const k of Object.values(s.kluby)) {
    for (const id of [...k.zawodnicy]) {
      const z = s.zawodnicy[id];
      if (z.kontraktDo >= s.sezon) continue; // kontrakt wciąż ważny
      // #3 Opcja klubu: jednostronne przedłużenie zapisane w umowie — klub korzysta, gdy zawodnik jest przydatny
      if (z.opcjaKlubu && z.kontraktTyp === "zawodowy" && miejsceWKadrze(s, z) <= ({ BR: 2, OBR: 6, POM: 6, NAP: 4 } as Record<string, number>)[z.poz]) {
        z.kontraktDo = koniecUmowy(s, z.opcjaKlubu, z.wiek); z.opcjaKlubu = undefined;
        if (k.id === s.mojKlub) wiadomosc(s, `🖊 Klub skorzystał z opcji jednostronnego przedłużenia umowy ${dopOsoby(z)} — kontrakt ważny do ${z.kontraktDo} na dotychczasowych warunkach (opcja zapisana w kontrakcie).`);
        continue;
      }
      if (k.id === s.mojKlub && !s.karieraZawodnika) { // 2.0.0: w karierze zawodnika umowy kolegów przedłuża klub jak każdy klub AI
        // nie przedłużyłeś — zawodnik odchodzi za darmo (prawo Bosmana)
        k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
        zapiszTransfer(s, z, k.nazwa, undefined, "bosman");
        z.klubId = null;
        z.kontraktDo = s.sezon;
        s.wolni.push(id);
        s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== id);
        wiadomosc(s, `${imieINazwisko(z)} odszedł za darmo — wygasł kontrakt (Bosman).`);
      } else if (szansa(0.8)) {
        z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, false, z.wiek), z.wiek); // AI przedłuża
        z.kontraktTyp = kontraktTyp(k.poziom); premieUmowyAI(s, z, k); // 2.1.25: przedłużenie = nowa umowa z premiami
      } else {
        k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
        zapiszTransfer(s, z, k.nazwa, undefined, "koniec");
        z.klubId = null;
        z.kontraktDo = s.sezon;
        if (z.wiek < 33 || chron.has(id)) s.wolni.push(id); // SIL-087
        else delete s.zawodnicy[id];
      }
    }
  }
  // Ostrzeżenie: Twoi zawodnicy z kontraktem na ostatni sezon.
  const moj = s.kluby[s.mojKlub];
  const koncza = moj.zawodnicy.filter((id) => s.zawodnicy[id].kontraktDo === s.sezon);
  if (koncza.length) {
    const lista = koncza.slice(0, 4).map((id) => s.zawodnicy[id].nazwisko).join(", ");
    wiadomosc(s, `Kontrakt kończy się po tym sezonie: ${lista}${koncza.length > 4 ? ` i ${koncza.length - 4} innych` : ""}. Przedłuż, by nie odeszli za darmo.`);
  }
}

// Nagroda dla mistrza ligi wg poziomu (ostatnie miejsce dostaje ~1/liczba tej kwoty).
const NAGRODA_LIGA = [8_000_000, 2_000_000, 600_000, 200_000, 80_000, 35_000, 15_000, 7_000, 3_000, 2_000, 1_500, 1_000];

// ——— Sponsorzy ———
/** Dawne nazwy sponsorów zbyt podobne do prawdziwych firm → wyraźnie wymyślone (migracja starych zapisów). */
export const ZMIANY_NAZW_SPONSOROW: Record<string, string> = {"BudimexPro": "Cegłomur", "PolMlek": "Mleczna Dolina", "StalExport": "Stalwal", "GazPolska": "GazoTerm", "InterCar": "Motozbyt", "TeleKom": "Telesfera", "MaxBet": "TypGol", "GrandBet": "KuponPlus", "AutoStar": "Autokomis Bystry", "NaftaPol": "Paliwex", "ProBank": "Kasa Gminna", "EnerGo": "Prądex", "LechPol": "Polanex", "RadioMałopolska": "Radio Sąsiad", "BankSpółdz": "Kasa Spółdzielcza Zgoda", "FortBank": "Skarbiec Lokalny", "SolidBet": "Typer Gola"};
export const SPONSORZY_NAZWY = [
  "Tarnobud", "KuponPlus", "EuroTrans", "Mleczna Dolina", "StalPol", "AgroMax", "BudEko", "KrakStal", "GórTrans", "TatraSport",
  "MałopolEnergia", "WiślanBank", "NowBud", "CarpatOil", "EkoFarm", "SilesiaStal", "PolTrans", "DomBud", "Skarbiec Lokalny",
  "WawelGaz", "BeskidPlus", "Paliwex", "MostStal", "ZłotyKłos", "TechnoBud", "PiastInvest", "Polanex", "ArkaLogistic",
  "VistulaTrade", "Typer Gola", "KoronaMedia", "GryfTel", "OdraChem", "BałtykFish", "TatryTour", "KrakFarm", "RolMax", "Prądex",
  "TypGol", "Kasa Gminna", "Stalwal", "GazoTerm", "Cegłomur", "AgroStal", "PolSpożywczy", "TransGór", "MetalPlus", "ElektroPol",
  "Motozbyt", "PolFarm", "ZielonaEnergia", "DrewPol", "MleczarniaKrak", "PiekarniaPiast", "UbezpieczBank", "LogiStar", "NaftoChem",
  "WęgielPol", "SzkłoPol", "CementBud", "PlastMax", "RybkaPol", "OwocPlus", "MięsPol", "ChłodniaKrak", "SprzętBud", "Autokomis Bystry",
  "TurystykaBeskid", "HoteleKarpaty", "SklepySport", "Telesfera", "DomMedia", "Radio Sąsiad", "GazetaLok", "PortalSport", "Kasa Spółdzielcza Zgoda",
]; // ponad 60 fikcyjnych sponsorów (firmy dające pieniądze klubowi)
// Fikcyjne marki sportowe (dostawcy strojów) — lista w data/producenciStrojow.ts (paczka P2: 100 marek; czyste dane, bez cyklu importów).
export { PRODUCENCI } from "../data/producenciStrojow";
import { PRODUCENCI } from "../data/producenciStrojow";
// Udział w bazowej puli sponsorskiej. Kluczowe 4 jak dotąd; dodatkowe sloty są mniejsze (razem ~+30% przy komplecie).
const SPONSOR_UDZIAL: Record<SponsorTyp, number> = {
  glowny: 1, techniczny: 0.4, stadionowy: 0.3, producent: 0.5,
  rekaw: 0.1, plecy: 0.08, spodenki: 0.04, bandy: 0.07, telebim: 0.05, trybuna: 0.05,
  napoje: 0.03, medyczny: 0.03, motoryzacyjny: 0.03, finansowy: 0.04, bukmacher: 0.06, medialny: 0.02, akademia: 0.03,
  tytularny: 0.6, treningowy: 0.05, przewoznik: 0.03, // generatorSponsorow
};
const SPONSOR_ETYKIETA: Record<SponsorTyp, string> = {
  glowny: "Sponsor główny", techniczny: "Sponsor techniczny (sprzęt)", stadionowy: "Sponsor stadionu (naming)", producent: "Producent strojów",
  rekaw: "Sponsor na rękawie", plecy: "Sponsor na plecach koszulki", spodenki: "Sponsor na spodenkach",
  bandy: "Bandy reklamowe", telebim: "Reklama na telebimie", trybuna: "Nazwa trybuny",
  napoje: "Oficjalny dostawca napojów", medyczny: "Partner medyczny", motoryzacyjny: "Partner motoryzacyjny",
  finansowy: "Partner finansowy", bukmacher: "Partner bukmacherski", medialny: "Partner medialny", akademia: "Sponsor akademii",
  tytularny: "Sponsor tytularny (nazwa drużyny)", treningowy: "Sponsor stroju treningowego", przewoznik: "Oficjalny przewoźnik",
};
/** Grupy slotów (do UI). */
export const SPONSOR_GRUPY: { nazwa: string; typy: SponsorTyp[] }[] = [
  { nazwa: "Kluczowi sponsorzy", typy: ["glowny", "techniczny", "stadionowy", "producent"] },
  { nazwa: "Stroje meczowe", typy: ["rekaw", "plecy", "spodenki"] },
  { nazwa: "Reklama na stadionie", typy: ["bandy", "telebim", "trybuna"] },
  { nazwa: "Partnerzy klubu", typy: ["napoje", "medyczny", "motoryzacyjny", "finansowy", "bukmacher", "medialny", "akademia", "treningowy", "przewoznik", "tytularny"] },
];
const ROLE: SponsorTyp[] = ["glowny", "techniczny", "stadionowy", "producent"];
const ROLE_DODATKOWE: SponsorTyp[] = SPONSOR_GRUPY.slice(1).flatMap((g) => g.typy);

/** Czy slot jest dostępny dla klubu (null = tak; tekst = czego brakuje). */
export function blokadaSlotu(k: Klub, typ: SponsorTyp): string | null {
  if (k.rezerwaDla) return "drużyna rezerw nie podpisuje własnych umów — sponsorzy, reklamy i stroje należą do klubu macierzystego"; // rezerwyKlubu: sekcja klubu
  const ob = k.obiekty;
  if (typ === "telebim" && !(ob.telebim ?? 0)) return "wymaga telebimu (obiekty stadionu)";
  if (typ === "trybuna" && k.pojemnosc < 1000) return "wymaga stadionu min. 1000 miejsc";
  if (typ === "napoje" && !ob.gastronomia) return "wymaga stoisk z jedzeniem";
  if (typ === "bukmacher" && k.poziom > 6) return "bukmacherzy sponsorują od klasy okręgowej w górę";
  if (typ === "medialny" && k.poziom > 6) return "media regionalne — od klasy okręgowej w górę";
  return null;
}

// Pule nazw dla partnerów branżowych (fikcyjne marki).
const PULA_BRANZ: Partial<Record<SponsorTyp, string[]>> = {
  napoje: ["Górski Potok", "Zdrojowa", "Beskidzka Woda", "Energix", "Malinowy Sad", "Ice-Pol", "Kryształowa", "Sokpol"],
  medyczny: ["MediCentrum", "Klinika Sport-Med", "FizjoPlus", "OrtoMed", "Centrum Rehabilitacji Ruch", "Przychodnia Zdrowie", "DiagnoLab"],
  motoryzacyjny: ["AutoStar", "Pol-Car Salon", "MotoPol", "AutoCentrum", "KarPol Dealer", "Opony Max", "AutoGaz Serwis"],
  finansowy: ["WiślanBank", "FortBank", "ProBank", "BankSpółdz", "Kasa Regio", "UbezpieczBank", "Leasing Plus"],
  bukmacher: ["GrandBet", "SolidBet", "MaxBet", "BetPol", "TypStar", "GolBet", "Fortuna Typu"],
  medialny: ["PortalSport", "Radio Fala", "TV Region", "Sport24 Portal", "Gazeta Lokalna", "Radio Plus Region"],
  akademia: ["EduSport", "Fundacja Młody Sport", "Kids Arena", "Szkoła Językowa Atlas", "ZdrowyStart", "Junior Bank"],
};

// B5: finanse amatorów. Kluby okręgówki i niżej żyją głównie z dotacji gminy/miasta
// i drobnych lokalnych firm, nie z komercyjnych sponsorów tytularnych.
const DOTACJE = (miasto: string) => [
  `Dotacja — Gmina ${miasto}`, `Dotacja — Urząd Miasta ${miasto}`, `Budżet Gminy ${miasto}`,
  `OSiR ${miasto}`, `Gminny Fundusz Sportu`, `Urząd Gminy ${miasto}`,
];
export const LOKALNI = [
  "Piekarnia Gminna", "Delikatesy u Zbyszka", "Stacja Paliw", "Hurtownia Bud-Mat", "Transport-Sped",
  "Zakład Mięsny", "Stolarnia", "Market Spożywczy", "Apteka pod Lipą", "Firma Remontowa",
  "Ubojnia Drobiu", "Skup Złomu", "Kwiaciarnia Róża", "Pizzeria Roma", "Warsztat Samochodowy",
  "Tartak", "Gospodarstwo Rolne", "Zakład Kamieniarski", "Myjnia Ręczna", "Sklep Rolno-Spożywczy",
  "Pub pod Kasztanem", "Firma Brukarska", "Hurt-Pol", "Agro-Handel", "Usługi Koparką",
]; // drobni, lokalni sponsorzy klubów amatorskich (bez znaków towarowych)

// Lokalni patroni / zakłady pracy związane z klubem (realia PL — klub „przy fabryce"). Nazwa często z miastem.
const PATRONI = (miasto: string) => [
  `Zakłady Mięsne ${miasto}`, `Mleczarnia ${miasto}`, `Cegielnia ${miasto}`, `Tartak ${miasto}`,
  `Fabryka Mebli ${miasto}`, `Przedsiębiorstwo Komunalne ${miasto}`, `Zakład Przetwórstwa ${miasto}`,
  `Browar ${miasto}`, `Spółdzielnia Rolna ${miasto}`, `Huta Szkła ${miasto}`,
];
/** Czy główny sponsor na danym szczeblu bywa lokalnym patronem (półprofesjonalne i amatorskie kluby). */
function losujPatron(poziom: number): boolean {
  return poziom >= 4 && poziom <= 7 && szansa(poziom >= 6 ? 0.45 : 0.3);
}

function nazwaDla(typ: SponsorTyp, uzyte: Set<string>, poziom = 1, miasto = "", s?: StanGry, klub?: Klub): string {
  let pula: string[];
  if (typ === "techniczny") { if (s) return nowaNazwaSponsora(s, "producent", uzyte); typ = "producent"; } // sponsor techniczny = marka sprzętu/strojów (generatorSponsorow), nigdy pub czy piekarnia
  if (poziom >= 6 && s && ["napoje", "medyczny", "motoryzacyjny", "finansowy", "akademia", "przewoznik", "treningowy"].includes(typ)) return nowaNazwaSponsora(s, typ, uzyte); // partner branżowy = firma z tej branży (generatorSponsorow), nie przypadkowy warsztat
  if (poziom >= 6 && typ === "glowny") pula = (klub && dotacjeSamorzadu(klub)) || DOTACJE(miasto); // okręgówka i niżej: główny „sponsor" = gmina (audyt 2026: prawdziwa gmina z TERYT)
  else if (poziom >= 6) pula = LOKALNI;                        // pozostałe sloty amatora: lokalne firmy
  else if (poziom === 5 && typ !== "producent") pula = szansa(0.5) ? LOKALNI : SPONSORZY_NAZWY; // IV liga: mix regionalny/lokalny
  else pula = typ === "producent" ? PRODUCENCI : SPONSORZY_NAZWY;
  if (PULA_BRANZ[typ] && (poziom < 6 || typ === "bukmacher" || typ === "medialny")) pula = PULA_BRANZ[typ]!;
  if (s && (pula === SPONSORZY_NAZWY || pula === PRODUCENCI || pula === PULA_BRANZ[typ])) return nowaNazwaSponsora(s, typ, uzyte); // poprawkiGracza: wymyślone marki z generatora (bez podobieństwa do prawdziwych firm)
  let n = wybierz(pula); let i = 0;
  while (uzyte.has(n) && i++ < 40) n = wybierz(pula);
  uzyte.add(n); return n;
}
/** Najniższa realna kwota umowy sponsorskiej na szczeblu (lokalny biznes płaci choć kilkaset złotych za sezon). */
// SPONSOR_MIN — generatorFinansow/rownowaga.ts (wspólne z planem budżetu klubów AI)
/** Zaokrąglenie kwoty do „ludzkiej" wartości umowy (setki zł w klasach A/B, tysiące wyżej). */
const zaokrUmowy = (x: number) => x >= 20_000 ? Math.round(x / 1000) * 1000 : x >= 5_000 ? Math.round(x / 500) * 500 : Math.max(100, Math.round(x / 100) * 100);
function wartoscSponsora(s: StanGry, typ: SponsorTyp, bonus = 1): number {
  const k = s.kluby[s.mojKlub];
  const p = Math.max(0, Math.min(SPONSOR_SEZON.length - 1, k.poziom - 1));
  const baza = SPONSOR_SEZON[p] * (0.18 + k.renoma * 0.22) * bonus * SPONSOR_UDZIAL[typ];
  const minimum = SPONSOR_MIN[p] * (0.35 + SPONSOR_UDZIAL[typ]) * bonus; // każda umowa daje realne pieniądze
  return zaokrUmowy(Math.max(baza, minimum));
}
/** Premia sponsorska za cel sezonu (klauzula w umowie) — ~25–60% wartości rocznej. */
function premiaSponsora(s: StanGry, wartosc: number): Sponsor["premia"] {
  const k = s.kluby[s.mojKlub];
  if (!szansa(0.55)) return undefined;
  const cel = (["awans", "podium", "utrzymanie", "puchar"] as const)[k.poziom <= 2 ? losInt(1, 3) : losInt(0, 3)];
  const proc = { awans: 0.6, podium: 0.4, utrzymanie: 0.25, puchar: 0.35 }[cel];
  return { cel, kwota: zaokrUmowy(wartosc * proc) };
}

/** Oferty sponsorów danego typu do wyboru (gdy slot wolny/wygasły). */
export function ofertySponsorow(s: StanGry, typ: SponsorTyp): Sponsor[] {
  const uzyte = new Set(s.sponsorzy.map((x) => x.nazwa));
  const k = s.kluby[s.mojKlub];
  if (k?.rezerwaDla) return []; // rezerwy: umowy podpisuje klub macierzysty
  return wzbogacOferty(s, [0, 1, 2].map((i) => ({
    nazwa: nazwaDla(typ, uzyte, k.poziom, k.miasto, s, k),
    ...(() => { const w = zaokrUmowy(wartoscSponsora(s, typ) * (0.8 + i * 0.25) * mnoznikOferty(s, typ).mnoznik); /* miejsce ekspozycji wg regulaminu rozgrywek (generatorReklamStroju) */ return { wartosc: w, premia: premiaSponsora(s, w) }; })(),
    typ,
    sezonDo: s.sezon + [1, 2, 3][i],
  }))); // poprawkiGracza: część ofert z premią za każde zwycięstwo
}
/** Aktualna (obowiązująca) umowa w danym slocie. */
export function umowaSponsora(s: StanGry, typ: SponsorTyp): Sponsor | undefined {
  return s.sponsorzy.find((x) => x.typ === typ && x.sezonDo >= s.sezon);
}
/** Kara umowna za zerwanie trwającej umowy: 50% wartości wszystkich pozostałych sezonów (wliczając bieżący). 0 = brak umowy. */
export function karaZaZerwanie(s: StanGry, typ: SponsorTyp): number {
  const u = umowaSponsora(s, typ);
  if (!u) return 0;
  const sezonow = u.sezonDo - s.sezon + 1;
  return Math.round((u.wartosc * sezonow * 0.5) / 500) * 500;
}
/** Zrywa umowę (płaci karę). Zwraca komunikat błędu albo null. */
export function zerwijSponsora(s: StanGry, typ: SponsorTyp): string | null {
  const u = umowaSponsora(s, typ);
  if (!u) return "Ten slot nie ma aktywnej umowy.";
  const kara = karaZaZerwanie(s, typ);
  const k = s.kluby[s.mojKlub];
  if (k.kasa < kara) return `Zerwanie umowy ${zKlubem(u.nazwa)} kosztuje ${zl(kara)} kary umownej — brakuje ${zl(kara - k.kasa)}.`;
  k.kasa -= kara;
  s.sponsorzy = s.sponsorzy.filter((x) => x !== u);
  wiadomosc(s, `✂ Zerwano umowę ${zKlubem(u.nazwa)} (${nazwaSponsora(typ).toLowerCase()}) przed terminem — zapłacono ${zl(kara)} kary umownej.`);
  return null;
}
/** Podpisuje sponsora. Jeśli slot ma trwającą umowę — najpierw ją zrywa (kara umowna). Zwraca błąd albo null. */
export function podpiszSponsora(s: StanGry, oferta: Sponsor): string | null {
  const blok = blokadaSlotu(s.kluby[s.mojKlub], oferta.typ);
  if (blok) return `Slot niedostępny: ${blok}.`;
  if (umowaSponsora(s, oferta.typ)) {
    const b = zerwijSponsora(s, oferta.typ);
    if (b) return b;
  }
  s.sponsorzy = s.sponsorzy.filter((x) => x.typ !== oferta.typ).concat(oferta);
  zaliczkaPrzyPodpisie(s, oferta); // poprawkiGracza: 20% rocznej umowy od razu w kasie (reszta w ratach)
  wiadomosc(s, `Podpisano umowę: ${nazwaSponsora(oferta.typ).toLowerCase()} ${oferta.nazwa} (${zl(oferta.wartosc)}/sezon, do ${oferta.sezonDo}).`);
  // Konflikt kibice–klub o tożsamość: komercyjny sponsor tytularny / naming rights stadionu w klubie z tradycją
  // budzi protest twardych fanów („tradycji się nie sprzedaje"). Kasa kontra tożsamość — kompromis kosztuje zaufanie.
  const mk = s.kluby[s.mojKlub];
  const stary = mk.zalozony ? (s.sezon - mk.zalozony) >= 60 : false;
  if ((oferta.typ === "glowny" || oferta.typ === "stadionowy") && mk.poziom <= 5 && stary) {
    let spadek = oferta.typ === "stadionowy" ? 5 : 3;
    if (mk.wlasciciel === "stowarzyszenie") spadek += 3; // klub społeczny — tożsamość święta, protest najmocniejszy
    s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - spadek);
    wiadomosc(s, `🪧 Część kibiców protestuje przeciw komercyjnej nazwie „${oferta.nazwa}” — w klubie z tradycją tożsamość ponad pieniądze (zaufanie −${spadek}).`);
  }
  return null;
}
export function producentStrojow(s: StanGry): string | undefined {
  return aktywniSponsorzy(s).find((sp) => sp.typ === "producent")?.nazwa;
}

/** Startowy zestaw: 4 kluczowych + część dodatkowych slotów (reszta do pozyskania z ofert). */
export function sponsorzyStartowi(s: StanGry): Sponsor[] {
  const lista = nowiSponsorzy(s);
  const k = s.kluby[s.mojKlub];
  const uzyte = new Set(lista.map((x) => x.nazwa));
  const ile = k.poziom <= 3 ? 6 : k.poziom <= 6 ? 4 : 2;
  for (const typ of tasuj(ROLE_DODATKOWE.filter((t) => !blokadaSlotu(k, t))).slice(0, ile)) {
    lista.push({ nazwa: nazwaDla(typ, uzyte, k.poziom, k.miasto, s, k), wartosc: wartoscSponsora(s, typ), typ, sezonDo: s.sezon + losInt(1, 3) });
  }
  return lista;
}
export function nowiSponsorzy(s: StanGry, bonus = 1): Sponsor[] {
  const uzyte = new Set<string>();
  const k = s.kluby[s.mojKlub];
  if (k?.rezerwaDla) return []; // rezerwy = sekcja klubu macierzystego: bez własnych sponsorów i „Budżetu Gminy” (rezerwyKlubu)
  return ROLE.map((typ) => {
    // Główny slot na niższych szczeblach bywa lokalnym patronem: płaci ~85%, ale wiąże się na dłużej.
    if (typ === "glowny" && losujPatron(k.poziom)) {
      let n = wybierz(PATRONI(k.miasto)); let i = 0; while (uzyte.has(n) && i++ < 20) n = wybierz(PATRONI(k.miasto)); uzyte.add(n);
      return { nazwa: n, wartosc: zaokrUmowy(wartoscSponsora(s, typ, bonus) * 0.85), typ, sezonDo: s.sezon + losInt(2, 4), patron: true };
    }
    return { nazwa: nazwaDla(typ, uzyte, k.poziom, k.miasto, s, k), wartosc: wartoscSponsora(s, typ, bonus), typ, sezonDo: s.sezon + losInt(1, 3) };
  });
}
export function aktywniSponsorzy(s: StanGry): Sponsor[] {
  return s.sponsorzy.filter((sp) => sp.sezonDo >= s.sezon);
}
export function przychodSponsorow(s: StanGry): number {
  return aktywniSponsorzy(s).reduce((a, x) => a + x.wartosc, 0);
}
export const nazwaSponsora = (typ: SponsorTyp) => SPONSOR_ETYKIETA[typ];

// ——— Stadion: rozbudowa i obiekty ———
const KOSZT_MIEJSCA = [900, 400, 200, 120, 70, 45, 30, 20, 15, 12, 10, 8]; // zł za 1 miejsce wg poziomu
const KOSZT_OBIEKTU = [2_000_000, 500_000, 150_000, 50_000, 20_000, 9_000, 4_000, 2_000, 1_200, 800, 600, 400];
const MAX_OBIEKT = 5;
type TypObiektu = keyof import("./types").Obiekty;
export const OBIEKTY_NAZWY: Record<TypObiektu, string> = {
  parking: "Parking", gastronomia: "Stoiska z jedzeniem", sklep: "Sklep klubowy", toalety: "Sanitariaty",
  kasy: "Kasy i bramki biletowe", strefaKibica: "Strefa kibica (fan zone)", loze: "Loże VIP / skyboxy",
  telebim: "Telebim i bandy LED", zadaszenie: "Zadaszenie trybun", muzeum: "Muzeum klubu", hotel: "Hotel klubowy",
  baza: "Boiska treningowe",
};
export const OBIEKTY_IKONY: Record<TypObiektu, string> = {
  parking: "🅿️", gastronomia: "🌭", sklep: "🛍", toalety: "🚻", kasy: "🎫", strefaKibica: "🎪", loze: "🥂",
  telebim: "📺", zadaszenie: "⛱", muzeum: "🏆", hotel: "🏨", baza: "🥅",
};
/** Co daje obiekt (opis do UI). */
export const OBIEKTY_OPIS: Record<TypObiektu, string> = {
  parking: "przychód z parkowania i +frekwencja (łatwiejszy dojazd)",
  gastronomia: "przychód z jedzenia na każdym meczu; odblokowuje partnera napojowego",
  sklep: "sprzedaż pamiątek i koszulek na meczach",
  toalety: "+frekwencja (komfort kibiców)",
  kasy: "+frekwencja i drobny przychód (sprawne wejście, mniej kolejek)",
  strefaKibica: "przychód z fan zone i +zaufanie kibiców co sezon",
  loze: "więcej miejsc VIP — wyższy przychód z hospitality",
  telebim: "przychód z reklam; odblokowuje sponsora telebimu",
  zadaszenie: "+frekwencja przy złej pogodzie, +renoma",
  muzeum: "przychód z biletów do muzeum, +renoma klubu",
  hotel: "przychód z noclegów kibiców gości i konferencji",
  baza: "szybszy rozwój młodych zawodników (+trening)",
};
/** Mnożnik kosztu wg typu (względem bazowego kosztu obiektu na danym szczeblu). */
const KOSZT_TYPU: Record<TypObiektu, number> = {
  parking: 0.8, gastronomia: 1, sklep: 1, toalety: 0.5, kasy: 0.7, strefaKibica: 1.2, loze: 2, telebim: 1.6,
  zadaszenie: 3, muzeum: 1.5, hotel: 4, baza: 2.5,
};
export const poziomObiektu = (k: Klub, typ: TypObiektu): number => k.obiekty[typ] ?? 0;
/** Wymóg do budowy obiektu (null = można budować). */
export function wymogObiektu(k: Klub, typ: TypObiektu, sezon = 2026): string | null {
  if (typ === "loze" && k.pojemnosc < 500) return "wymaga stadionu min. 500 miejsc";
  if (typ === "zadaszenie" && k.pojemnosc < 800) return "wymaga stadionu min. 800 miejsc";
  if (typ === "hotel" && k.pojemnosc < 2000) return "wymaga stadionu min. 2000 miejsc";
  if (typ === "muzeum" && k.zalozony && (sezon - k.zalozony) < 20) return /* SIL-071: bieżący sezon */ "klub musi mieć min. 20 lat historii";
  return null;
}
/** Warianty rozbudowy stadionu: [nazwa, liczba miejsc, mnożnik ceny za miejsce]. */
export function wariantyRozbudowy(s: StanGry): { nazwa: string; miejsca: number; koszt: number }[] {
  const k = s.kluby[s.mojKlub];
  const r50 = (x: number) => Math.max(50, Math.round(x / 50) * 50);
  const cena = KOSZT_MIEJSCA[k.poziom - 1];
  return [
    { nazwa: "Dostawka miejsc", miejsca: r50(Math.max(100, k.pojemnosc * 0.1)), koszt: 0 },
    { nazwa: "Rozbudowa trybuny", miejsca: r50(Math.max(200, k.pojemnosc * 0.2)), koszt: 0 },
    { nazwa: "Nowa trybuna", miejsca: r50(Math.max(500, k.pojemnosc * 0.4)), koszt: 0 },
  ].map((w, i) => ({ ...w, koszt: Math.round((w.miejsca * cena * [1, 0.95, 0.9][i]) / 100) * 100 }));
}

export function miejscaRozbudowy(s: StanGry): number {
  return wariantyRozbudowy(s)[1].miejsca;
}
export function kosztRozbudowy(s: StanGry): number {
  return wariantyRozbudowy(s)[1].koszt;
}
export function rozbudujStadion(s: StanGry, wariant = 1): string | null {
  const k = s.kluby[s.mojKlub];
  const w = wariantyRozbudowy(s)[wariant] ?? wariantyRozbudowy(s)[1];
  if (k.kasa < w.koszt) return `Brakuje ${zl(w.koszt - k.kasa)}.`;
  k.kasa -= w.koszt;
  k.pojemnosc += w.miejsca;
  k.renoma = Math.min(1, k.renoma + (wariant === 2 ? 0.015 : 0.008));
  wiadomosc(s, `🏗 ${w.nazwa}: +${w.miejsca.toLocaleString("pl")} miejsc (teraz ${k.pojemnosc.toLocaleString("pl")}). Koszt ${zl(w.koszt)}.`);
  return null;
}
/** Łatka 1.19 (pkt 17, łowca N9): obiekty, których koszt to głównie sprzęt (ekran, moduły LED, sterowanie), nie tanieją
 *  razem ze szczeblem ligi jak praca budowlana — w klasie C telebim kosztował ok. 700 zł. Dolna granica = baza kosztu
 *  obiektu z poziomu IV ligi (indeks 4). To założenie balansu gry, nie cena rynkowa (brak oficjalnego cennika — luka). */
const SPRZETOWE: Partial<Record<TypObiektu, number>> = { telebim: 4 };
export function bazaKosztuObiektu(poziomLigi: number, typ: TypObiektu): number {
  const i = Math.max(0, Math.min(poziomLigi - 1, KOSZT_OBIEKTU.length - 1));
  const dolny = SPRZETOWE[typ];
  return dolny === undefined ? KOSZT_OBIEKTU[i] : Math.max(KOSZT_OBIEKTU[i], KOSZT_OBIEKTU[dolny]);
}
export function kosztObiektuKlubu(k: Klub, typ: TypObiektu): number {
  return Math.round((bazaKosztuObiektu(k.poziom, typ) * KOSZT_TYPU[typ] * (poziomObiektu(k, typ) + 1)) / 100) * 100;
}
export function kosztObiektu(s: StanGry, typ: TypObiektu): number {
  return kosztObiektuKlubu(s.kluby[s.mojKlub], typ);
}

// ——— Akademia młodzieży ———
/** Poziom akademii 1–5 (domyślnie wg renomy, jeśli jeszcze nieustawiony). */
export function poziomAkademii(k: Klub): number {
  return k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1));
}
/** Koszt rozbudowy akademii o 1 poziom (droższy na wyższych poziomach). */
export function kosztAkademii(s: StanGry): number {
  const k = s.kluby[s.mojKlub];
  return (poziomAkademii(k) + 1) * KOSZT_OBIEKTU[k.poziom - 1] * 2;
}
export function rozbudujAkademie(s: StanGry): string | null {
  const k = s.kluby[s.mojKlub];
  if (poziomAkademii(k) >= 5) return "Akademia jest już na najwyższym poziomie (5).";
  const koszt = kosztAkademii(s);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  k.kasa -= koszt;
  k.akademia = poziomAkademii(k) + 1;
  wiadomosc(s, `Rozbudowano akademię młodzieży do poziomu ${k.akademia}/5. Koszt ${zl(koszt)}. Więcej i lepszych wychowanków w nowym sezonie.`);
  return null;
}
/** Podgląd naboru: ilu wychowanków i do jakiego potencjału akademia może wydać w nowym sezonie. */
export function naborAkademii(s: StanGry): { minIlu: number; maxIlu: number; potencjalDo: number; szansaTalentu: number } {
  const k = s.kluby[s.mojKlub];
  const aN = poziomAkademii(k) / 5;
  const bazowyPot = zakresUmiej(k.poziom)[1];
  return {
    minIlu: 1,
    maxIlu: 1 + 1 + (poziomAkademii(k) >= 4 ? 1 : 0),
    potencjalDo: Math.min(96, Math.round(bazowyPot + aN * 9 + 18)),
    szansaTalentu: Math.round((0.03 + aN * 0.08) * 100),
  };
}
/** Młodzi wychowankowie (U-21) w Twojej kadrze. */
export function wychowankowie(s: StanGry): Zawodnik[] {
  return s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z.wiek <= 21).sort((a, b) => b.potencjal - a.potencjal);
}
export const MAX_POZIOM_OBIEKTU = MAX_OBIEKT;
export function rozbudujObiekt(s: StanGry, typ: TypObiektu): string | null {
  const k = s.kluby[s.mojKlub];
  if (poziomObiektu(k, typ) >= MAX_OBIEKT) return "Osiągnięto maksymalny poziom.";
  const wym = wymogObiektu(k, typ, s.sezon);
  if (wym) return `Nie można budować: ${wym}.`;
  const koszt = kosztObiektu(s, typ);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  k.kasa -= koszt;
  k.obiekty[typ] = poziomObiektu(k, typ) + 1;
  k.renoma = Math.min(1, k.renoma + (typ === "muzeum" || typ === "zadaszenie" ? 0.01 : 0.005));
  wiadomosc(s, `${OBIEKTY_NAZWY[typ]}: rozbudowa do poziomu ${k.obiekty[typ]}. Koszt ${zl(koszt)}.`);
  return null;
}
// ——— Infrastruktura licencyjna: oświetlenie, monitoring, podgrzewana murawa ———
/** Czy klub ma maszty oświetleniowe (domyślnie zakładane na szczeblach zawodowych). */
export function maOswietlenie(k: Klub): boolean { return k.oswietlenie ?? k.poziom <= 3; }
/** Czy klub ma monitoring stadionu (domyślnie na wyższych szczeblach). */
export function maMonitoring(k: Klub): boolean { return k.monitoring ?? k.poziom <= 3; } // łatka 1.17: wymóg licencyjny do 2. Ligi (PLE I.23, PL2 I.22)
/** Rodzaj murawy (z pola lub pochodna szczebla). */
export function rodzajMurawy(k: Klub): "podgrzewana" | "naturalna" | "sztuczna" {
  return k.murawa ?? (k.poziom <= 2 ? "podgrzewana" : k.poziom <= 4 ? "naturalna" : "sztuczna");
}
/** Koszt inwestycji infrastrukturalnej wg szczebla (droższe niżej? nie — droższe wyżej, bo wymogi ostrzejsze). */
function kosztInfra(k: Klub, mnoznik: number): number {
  const baza = KOSZT_OBIEKTU[Math.min(k.poziom - 1, KOSZT_OBIEKTU.length - 1)];
  return Math.round((baza * mnoznik) / 1000) * 1000;
}
export function kosztOswietlenia(s: StanGry): number { return kosztInfra(s.kluby[s.mojKlub], 1.5); }
export function kosztMonitoringu(s: StanGry): number { return kosztInfra(s.kluby[s.mojKlub], 0.8); }
export function kosztPodgrzewanejMurawy(s: StanGry): number { return kosztInfra(s.kluby[s.mojKlub], 3); }
export function zainstalujOswietlenie(s: StanGry): string | null {
  const k = s.kluby[s.mojKlub];
  if (maOswietlenie(k) && k.oswietlenie) return "Stadion ma już maszty oświetleniowe.";
  const koszt = kosztOswietlenia(s);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  k.kasa -= koszt; k.oswietlenie = true; k.renoma = Math.min(1, k.renoma + 0.008);
  wiadomosc(s, `💡 Zamontowano maszty oświetleniowe (koszt ${zl(koszt)}) — mecze pod światłami i wymóg licencyjny spełniony.`);
  return null;
}
export function zainstalujMonitoring(s: StanGry): string | null {
  const k = s.kluby[s.mojKlub];
  if (maMonitoring(k) && k.monitoring) return "Stadion ma już monitoring.";
  const koszt = kosztMonitoringu(s);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  k.kasa -= koszt; k.monitoring = true;
  wiadomosc(s, `📹 Zainstalowano monitoring stadionu (koszt ${zl(koszt)}) — bezpieczeństwo i wymóg licencyjny spełniony.`);
  return null;
}
export function polozPodgrzewanaMurawe(s: StanGry): string | null {
  const k = s.kluby[s.mojKlub];
  if (rodzajMurawy(k) === "podgrzewana") return "Boisko ma już podgrzewaną murawę.";
  const koszt = kosztPodgrzewanejMurawy(s);
  if (k.kasa < koszt) return `Brakuje ${zl(koszt - k.kasa)}.`;
  k.kasa -= koszt; k.murawa = "podgrzewana"; k.renoma = Math.min(1, k.renoma + 0.008);
  wiadomosc(s, `🔥 Położono podgrzewaną murawę (koszt ${zl(koszt)}) — gra przez całą zimę i wymóg licencyjny I ligi spełniony.`);
  return null;
}

/** Przychód z obiektów na mecz u siebie (zł), wg frekwencji. */
export function przychodObiektow(ob: import("./types").Obiekty, widzowie: number): number {
  const p = (t: TypObiektu) => ob[t] ?? 0;
  return Math.round(widzowie * (p("gastronomia") * 1.5 + p("parking") * 1 + p("sklep") * 0.8 + p("kasy") * 0.2
    + p("strefaKibica") * 0.9 + p("telebim") * 0.5 + p("muzeum") * 0.4 + p("hotel") * 0.7));
}
/** Mnożnik frekwencji z komfortu obiektów (parking, sanitariaty, kasy; dach przy złej pogodzie). */
export function mnoznikKomfortu(ob: import("./types").Obiekty, zlaPogoda: boolean): number {
  const p = (t: TypObiektu) => ob[t] ?? 0;
  return 1 + p("parking") * 0.008 + p("toalety") * 0.01 + p("kasy") * 0.008 + (zlaPogoda ? p("zadaszenie") * 0.03 : p("zadaszenie") * 0.005);
}

/** Przychód dnia meczowego: loże/strefa VIP (hospitality) + catering. Zależny od pojemności, rangi i szczebla; na duże mecze pakiety droższe. Niższe ligi (>V) bez strefy VIP. */
export function przychodDniaMeczowego(k: Klub, widzowie: number, duzyMecz: boolean): { vip: number; catering: number; razem: number } {
  const loze = k.poziom <= 5 || (k.obiekty.loze ?? 0) > 0 ? Math.round(k.pojemnosc * (0.004 + (k.obiekty.loze ?? 0) * 0.002)) : 0; // ~0.4% miejsc to loże/skyboxy (realna liczba miejsc VIP)
  const zajete = Math.min(loze, Math.round(loze * (0.5 + k.renoma * 0.5) * (duzyMecz ? 1.25 : 1)));
  const cenaPakietu = [900, 500, 250, 120, 60][k.poziom - 1] ?? 40;
  const vip = zajete * cenaPakietu;
  const catering = Math.round(widzowie * (0.25 + k.renoma * 0.15) * (duzyMecz ? 1.3 : 1)); // gastronomia dnia meczowego (napoje/jedzenie)
  return { vip, catering, razem: vip + catering };
}

// ——— Rynek transferowy (realne zasady) ———

/** Lata do końca kontraktu (0 = wygasły / wolny zawodnik). */
export function latDoKonca(s: StanGry, z: Zawodnik): number {
  if (!z.klubId) return 0;
  return Math.max(0, z.kontraktDo - s.sezon);
}

/** Żądanie płacowe zawodnika w klubie danego poziomu (zł/kolejkę). Lepsi żądają więcej; wiek i forma korygują. */
export function zadaniePlacowe(s: StanGry, z: Zawodnik, poziomDocelowy: number): number {
  const baza = pensjaDla(z.umiej, poziomDocelowy, s);
  const wiekMn = z.wiek <= 23 ? 0.9 : z.wiek <= 30 ? 1.1 : 0.85;
  const formaMn = 1 + Math.max(0, z.forma) * 0.03;
  const agentMn = z.agent ? 1.12 : 1; // agent wywalcza wyższą pensję
  return Math.max(z.pensja, Math.round((baza * wiekMn * formaMn * agentMn) / 10) * 10);
}

/** Premia za podpis (dla wolnych zawodników i przy przedłużeniu) — kilka pensji. */
export function premiaPodpisu(pensja: number): number {
  return Math.round((pensja * losInt(2, 5)) / 10) * 10;
}

/** Cena transferu: amatorzy i wolni zawodnicy za darmo; im krótszy kontrakt, tym taniej (efekt Bosmana). */
export function cenaKupna(s: StanGry, zawodnikId: string): number {
  const z = s.zawodnicy[zawodnikId];
  if (!z.klubId) return 0; // wolny zawodnik
  if (z.kontraktTyp === "amator") return 0; // amatorzy zmieniają kluby bez kwot
  const lata = latDoKonca(s, z);
  // ostatni rok umowy: latem (cały sezon przed nim) ~20% wartości, zimą ~10% — za darmo dopiero po wygaśnięciu (Bosman)
  const wsp = lata < 0 ? 0 : lata === 0 ? (s.kolejka >= polowaLigi(s, undefined, ileKolejek(s)) ? 0.1 : 0.2) : lata === 1 ? 0.35 : lata === 2 ? 0.7 : lata === 3 ? 1.05 : 1.3;
  return Math.round((wycenaTransferowa(s, z) * wsp) / 100) * 100; // rynekTransferowy/wycena: cennik polskich lig
}

// ——— Okna transferowe ———
/** Kalendarz szczebla mojej ligi (start jesieni/wiosny wg ZPN/PZPN) — do okien transferowych i dat. */
export function kalMojejLigi(s: StanGry) { const p = s.kluby[s.mojKlub]?.poziom ?? 1; return kalendarzSzczebla(s.ligi[p - 1]?.nazwa ?? "", p); }

export function oknoOtwarte(s: StanGry): boolean {
  // łowca B2: w przerwie zimowej (i w dniu ostatniego meczu jesieni) okno wg dzisiejszej daty (zimowe od 1 II wg uchwały PZPN),
  // a nie wg daty 1. kolejki wiosny — wcześniej w ligach regionalnych „otwierało się” już pod koniec listopada.
  if (!s.koniecSezonu && (s.okres?.rodzaj === "zima" || poOstatnimMeczuJesieni(s))) { try { return oknoWDniu(dataGry(s), s.kluby[s.mojKlub].poziom) != null; } catch { /* dalej po staremu */ } }
  return oknoTransferowe(s.sezon, ileKolejek(s), s.kolejka, s.koniecSezonu, s.kluby[s.mojKlub].poziom, kalMojejLigi(s)).otwarte;
}

// Wymogi licencyjne na szczebel (minimalna pojemność stadionu, minimalny poziom akademii).
const LIC_AKADEMIA = [4, 3, 2, 2, 1, 1, 1, 1, 1];
// łączenie 2.1.18: bez kopii stałej przy ładowaniu modułu — cykl importów sezon ↔ licencjaKlubu (od dc34c21d0) dawał „before initialization”
/** Licencja na grę w lidze (PZPN): przy awansie klub musi spełnić wymogi infrastrukturalne. */
export function sprawdzLicencje(s: StanGry) {
  const k = s.kluby[s.mojKlub];
  const p = k.poziom;
  const nazwa = s.ligi[p - 1]?.nazwa ?? `poziom ${p}`;
  const minPoj = LIC_POJEMNOSC_PZPN[Math.min(p - 1, 8)];
  // R102: licencja przyznana ze stadionem zastępczym — klub gra u siebie na cudzym obiekcie (bez „magicznej” rozbudowy)
  if ((k.pojemnosc ?? 0) < minPoj && s.licencjaAwans?.zastepczyId && s.kluby[s.licencjaAwans.zastepczyId]) {
    const z = s.kluby[s.licencjaAwans.zastepczyId];
    k.stadionZastepczy = { klubId: z.id, od: s.sezon + 1 };
    wiadomosc(s, `🏟 ${nazwa}: wasz stadion nie spełnia wymogu ${minPoj.toLocaleString("pl")} miejsc — mecze u siebie rozgrywacie na obiekcie „${z.stadion}” (${z.miasto}) na podstawie umowy ${zKlubem(z.nazwa)}. Po rozbudowie własnych trybun wrócicie do siebie.`);
  } else if ((k.pojemnosc ?? 0) < minPoj) {
    const pelny = Math.max(0, Math.round((minPoj - (k.pojemnosc ?? 0)) * 300 / 100) * 100);
    const koszt = k.kasa > 0 ? Math.max(Math.min(pelny, Math.round(k.kasa * 0.6)), Math.round(pelny * 0.5)) : Math.round(pelny * 0.5); // reszta: dotacja gminy/miasta; bez pieniędzy — dług (połowa kosztu)
    k.kasa -= koszt;
    k.pojemnosc = minPoj;
    wiadomosc(s, `📋 Licencja na grę ${wLidze(nazwa)}: stadion musiał spełnić minimum ${minPoj.toLocaleString("pl")} miejsc — zarząd zmodernizował trybuny (koszt ${zl(koszt)}).`);
  }
  const minAk = LIC_AKADEMIA[Math.min(p - 1, 8)];
  if (poziomAkademii(k) < minAk) {
    wiadomosc(s, `📋 Licencja na grę ${wLidze(nazwa)}: wymagana akademia młodzieżowa min. ${minAk}/5 (masz ${poziomAkademii(k)}/5) — rozbuduj ją, inaczej grożą sankcje licencyjne.`);
  }
  // Infrastruktura: II liga+ wymaga masztów oświetleniowych i monitoringu, I liga+ podgrzewanej murawy.
  // Zarząd modernizuje obiekt, jeśli starcza kasy; inaczej ostrzeżenie o sankcjach licencyjnych.
  const brak: string[] = [];
  const modernizuj = (koszt: number): boolean => {
    const realny = Math.min(koszt, Math.max(0, Math.round(k.kasa * 0.6)));
    if (k.kasa >= koszt) { k.kasa -= koszt; return true; }
    if (realny > 0 && k.kasa - realny >= 0 && realny >= koszt * 0.9) { k.kasa -= realny; return true; }
    return false;
  };
  if (p <= 3 && !maOswietlenie(k)) { if (modernizuj(kosztInfra(k, 1.5))) { k.oswietlenie = true; wiadomosc(s, `📋 Licencja na grę ${wLidze(nazwa)}: zarząd zamontował maszty oświetleniowe (wymóg szczebla).`); } else { k.oswietlenie = false; brak.push("oświetlenie"); } }
  // R112: monitoring z rejestracją obrazu to także warunek imprezy masowej (ustawa o bezpieczeństwie imprez masowych —
  // stadion z min. 1000 udostępnionych miejsc), niezależnie od szczebla
  if ((p <= 3 || (k.pojemnosc ?? 0) >= 1000) && !maMonitoring(k)) { if (modernizuj(kosztInfra(k, 0.8))) { k.monitoring = true; wiadomosc(s, `📋 ${p <= 3 ? `Licencja na grę ${wLidze(nazwa)}` : "Impreza masowa (stadion od 1000 miejsc)"}: zainstalowano monitoring stadionu z rejestracją obrazu (wymóg ${p <= 3 ? "szczebla" : "ustawy o bezpieczeństwie imprez masowych"}).`); } else { k.monitoring = false; brak.push("monitoring"); } }
  if (p <= 2 && rodzajMurawy(k) !== "podgrzewana") { if (modernizuj(kosztInfra(k, 3))) { k.murawa = "podgrzewana"; wiadomosc(s, `📋 Licencja na grę ${wLidze(nazwa)}: położono podgrzewaną murawę (wymóg szczebla).`); } else brak.push("podgrzewana murawa"); }
  if (brak.length) wiadomosc(s, `⚠️ Licencja na grę ${wLidze(nazwa)}: brakuje wymogów infrastrukturalnych (${brak.join(", ")}). Dokończ inwestycje w zakładce Stadion, inaczej grożą sankcje PZPN.`);
}

/** Rozwój sztabu (specjaliści rosną z czasem) i awans licencji trenerskiej wg dorobku. Wołane co sezon. */
export function rozwojSztabuILicencji(s: StanGry) {
  const klub = s.kluby[s.mojKlub];
  const sztab = klub?.sztab ?? {};
  for (const rola of Object.keys(sztab) as (keyof typeof sztab)[]) {
    const p = sztab[rola];
    if (p && p.poziom < 5 && szansa(0.22)) {
      p.poziom++;
      wiadomosc(s, `📈 ${imieINazwisko(p)} (sztab) podniósł kwalifikacje — poziom ${p.poziom}/5.`);
    }
  }
  // Licencja trenerska UEFA wg dorobku (sezony + awanse + mistrzostwa).
  const sezony = s.historia?.length ?? 0;
  const awanse = (s.historia ?? []).filter((h) => h.wynik === "awans" || h.wynik === "mistrz").length;
  const tytuly = (s.historia ?? []).filter((h) => h.wynik === "mistrz").length;
  const pkt = sezony + awanse * 2 + tytuly * 3;
  const docelowa: "C" | "B" | "A" | "PRO" = pkt >= 16 ? "PRO" : pkt >= 9 ? "A" : pkt >= 4 ? "B" : "C";
  const ranga = { C: 0, B: 1, A: 2, PRO: 3 };
  if (ranga[docelowa] > ranga[s.trenerLicencja ?? "C"] && !s.kursLicencji) {
    wiadomosc(s, `🎓 Twój dorobek pozwala zapisać się na kurs trenerski UEFA (Sztab → Licencja UEFA) — licencję zdobywa się na kursie i egzaminie.`);
  }
}

/** Szatnia: przy niskim morale lider ją podrywa; przy wysokim — dobra atmosfera; niezadowolona gwiazda psuje nastroje. */
/** Wynik przywództwa zawodnika (do rady drużyny): przywództwo + doświadczenie + status weterana/wychowanka. */
function wynikLidera(s: StanGry, z: Zawodnik): number {
  return (z.atrybuty?.prz ?? 0) + Math.max(0, z.wiek - 25) * 0.5 + (z.cechy?.includes("weteran") ? 3 : 0) + (z.wychowanek ? 1 : 0) + (z.id === s.kapitan ? 100 : 0);
}
/** Rada drużyny: kapitan + najwięksi liderzy (do 4 osób). Pierwszy wicekapitan/wicekapitanowie = kolejni po kapitanie. */
export function radaDruzyny(s: StanGry, klubId: string): Zawodnik[] {
  const zs = (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  return zs.sort((a, b) => wynikLidera(s, b) - wynikLidera(s, a)).slice(0, Math.min(4, zs.length));
}
/** Wicekapitanowie klubu gracza (rada bez kapitana, maks. 2). */
export function wicekapitanowie(s: StanGry): Zawodnik[] {
  return hierarchiaKapitanow(s, s.mojKlub).slice(1, 3).map((id) => s.zawodnicy[id]).filter(Boolean); // engine/kapitanowie: wicekapitan i 3. kapitan
}

// ——— Wykonawcy stałych fragmentów gry ———
type RodzajSFG = "karne" | "wolne" | "rozne";
/** Ocena przydatności do danego stałego fragmentu (karne: wykończenie; wolne: wykończenie+technika; rożne: podanie+technika). */
function ocenaSFG(z: Zawodnik, rodzaj: RodzajSFG): number {
  const a = z.atrybuty; if (!a) return z.umiej;
  if (rodzaj === "karne") return a.str + (z.cechy?.includes("egzekutor") ? 8 : 0);
  if (rodzaj === "wolne") return a.str * 0.6 + a.dry * 0.5 + a.pod * 0.2;
  return a.pod * 0.6 + a.dry * 0.5; // rożne: dośrodkowania
}
/** Domyślny wykonawca danego stałego fragmentu w klubie (najlepszy wg oceny). Zwraca id albo undefined. */
export function domyslnyWykonawca(s: StanGry, klubId: string, rodzaj: RodzajSFG): string | undefined {
  const zs = (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR");
  return zs.sort((a, b) => ocenaSFG(b, rodzaj) - ocenaSFG(a, rodzaj))[0]?.id;
}
/** Aktualny wykonawca (wybrany przez gracza albo domyślny) — do UI i silnika. */
export function wykonawca(s: StanGry, rodzaj: RodzajSFG): string | undefined {
  const wyb = s.wykonawcy?.[rodzaj];
  if (wyb && s.kluby[s.mojKlub]?.zawodnicy.includes(wyb)) return wyb;
  return domyslnyWykonawca(s, s.mojKlub, rodzaj);
}
/** Ustawia (lub czyści) wykonawcę stałego fragmentu dla klubu gracza. */
export function ustawWykonawca(s: StanGry, rodzaj: RodzajSFG, id: string | null): void {
  s.wykonawcy = { ...(s.wykonawcy ?? {}), [rodzaj]: id ?? undefined };
}

export function szatnia(s: StanGry) {
  const moj = s.kluby[s.mojKlub];
  const zs = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  if (!zs.length) return;
  const sr = zs.reduce((a, z) => a + z.morale, 0) / zs.length;
  const rada = radaDruzyny(s, moj.id);
  const lider = rada[0];
  // Siła rady (średnie przywództwo) wzmacnia podrywanie szatni: silna rada = większy zastrzyk morale i wyższy próg reakcji.
  const silaRady = rada.length ? rada.reduce((a, z) => a + (z.atrybuty?.prz ?? 0), 0) / rada.length : 0;
  const lift = silaRady >= 75 ? 5 : silaRady >= 60 ? 4 : 3;
  const prog = silaRady >= 70 ? 46 : 42; // doświadczona rada reaguje wcześniej
  if (sr < prog && lider) {
    for (const z of zs) z.morale = Math.min(100, z.morale + lift);
    const wice = rada[1];
    wiadomosc(s, `🗣 Rada drużyny: ${imieINazwisko(lider)}${wice ? ` i ${imieINazwisko(wice)}` : ""} poderwali zespół — morale w górę (+${lift}).`);
  } else if (sr > 76) {
    wiadomosc(s, "😄 Znakomita atmosfera w szatni — zespół gra jeden za drugiego.");
  }
  const gwiazda = [...zs].filter((z) => z.prosiOTransfer).sort((a, b) => b.umiej - a.umiej)[0];
  if (gwiazda && gwiazda.umiej >= zakresUmiej(moj.poziom)[1] - 4) {
    wiadomosc(s, `⚠ Szatnia: ${imieINazwisko(gwiazda)} głośno domaga się odejścia — psuje atmosferę. Porozmawiaj albo rozważ sprzedaż.`);
  }
}

/** Dynamiczne oczekiwania zarządu: po dobrej pierwszej części sezonu zarząd podnosi cel (raz na sezon). */
export function dynamiczneCele(s: StanGry) {
  if (s.celPodniesiony) return;
  const liga = mojaLiga(s);
  const tab = tabelaLigi(s, liga);
  const poz = tab.findIndex((w) => w.klubId === s.mojKlub) + 1;
  if (poz === 0) return;
  const n = tab.length;
  let nowy: string | null = null;
  const czolo = awansRezerwMozliwy(s, s.kluby[s.mojKlub]) ? celCzolowki(s.kluby[s.mojKlub].poziom) : "Górna połowa tabeli"; // rezerwy bez prawa awansu: bez „Awansu”
  // łowca N19: jeden spójny głos zarządu — bez „podnoszenia poprzeczki”, gdy ostatnie rozliczenie kwartalne (budzetZarzadu)
  // wypadło źle albo zaufanie jest niskie; awans celu tylko przy wyraźnie lepszym miejscu (górna tercja, nie 8. z 18).
  const kw = s.budzetSezonu?.kwartaly; const ostKw = kw?.length ? kw[kw.length - 1] : undefined;
  if (ostKw?.ocena === "niezadowolony" || (s.zarzad ?? 50) < 40) return;
  if ((s.cel === "Utrzymanie" || progCeluMiejsca(s.cel)) && poz <= Math.ceil(n / 3)) nowy = poz <= 3 ? czolo : "Górna połowa tabeli";
  else if (s.cel === "Górna połowa tabeli" && poz <= 3) nowy = czolo;
  if (nowy && nowy !== s.cel) {
    s.cel = nowy; s.celPodniesiony = true;
    wiadomosc(s, `📣 Zarząd podnosi poprzeczkę: nowy cel to „${nowy}” — ${poz <= 3 ? "świetna" : "udana"} pierwsza część sezonu (${poz}. miejsce)!`);
  }
}

/** Letni turniej reprezentacji (EURO/MŚ) co 2 lata — Twoi gwiazdorzy jadą: prestiż, zmęczenie, drobne ryzyko. */
export function turniejReprezentacji(s: StanGry) {
  const turniej = s.sezon % 2 === 0;
  const nazwa = turniej ? (s.sezon % 4 === 0 ? "Mistrzostwa Europy" : "Mistrzostwa Świata") : (s.sezon % 4 === 3 ? "eliminacje Mistrzostw Europy" : "eliminacje Mistrzostw Świata") /* SIL-072: 2027 → el. EURO 2028, 2029 → el. MŚ 2030 */;
  const moj = s.kluby[s.mojKlub];
  const powolani: string[] = [];
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const polak = !z.kraj;
    const jedzie = (polak && z.umiej >= 74) || (!polak && z.umiej >= 77) || (z.wiek <= 23 && z.umiej >= 70);
    if (!jedzie) continue;
    z.reprezentant = polak ? "Polska" : z.kraj!;
    z.morale = Math.min(100, z.morale + (turniej ? 8 : 4));
    z.kondycja = Math.max(55, (z.kondycja || 100) - (turniej ? 15 : 7)); // turniej męczy mocniej niż eliminacje
    if (szansa(turniej ? 0.05 : 0.03)) z.kontuzja = losInt(1, turniej ? 3 : 2);
    powolani.push(`${imieINazwisko(z)}`);
  }
  if (powolani.length) {
    s.zarzad = Math.min(100, s.zarzad + (turniej ? 2 : 1));
    const sedziaFifa = obsadaMiedzynarodowa({ ranga: "reprezentacja" }).glowny;
    wiadomosc(s, turniej
      ? `🌍 ${nazwa} ${s.sezon} — Wasi zawodnicy reprezentowali kraje (${powolani.join(", ")}). Mecze prowadzili sędziowie FIFA (m.in. ${sedziaFifa}). Prestiż klubu w górę, ale wrócą zmęczeni.`
      : `🌍 ${nazwa} — Wasi reprezentanci grali w eliminacjach (${powolani.join(", ")}). Sędzia FIFA: ${sedziaFifa}. Prestiż dla klubu.`);
  } else if (turniej) {
    wiadomosc(s, `🌍 Trwały ${nazwa} ${s.sezon} — nikt z Waszego klubu nie dostał powołania. Czas wypromować gwiazdę!`);
  }
}

/** Zawodnik Miesiąca: najlepszy dorobek (gole/asysty/czyste konta) Twojej kadry od ostatniego wyboru. */
export function zawodnikMiesiaca(s: StanGry) {
  const moj = s.kluby[s.mojKlub];
  const score = (z: Zawodnik) => z.gole * 2 + z.asysty + z.czysteKonta * 1.5;
  const snap = s.miesiacSnapshot ?? {};
  let best: Zawodnik | null = null, bestD = -1;
  for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; const d = score(z) - (snap[id] ?? 0); if (d > bestD) { bestD = d; best = z; } }
  const nowy: Record<string, number> = {};
  for (const id of moj.zawodnicy) if (s.zawodnicy[id]) nowy[id] = score(s.zawodnicy[id]);
  s.miesiacSnapshot = nowy;
  if (best && bestD >= 1) {
    best.morale = Math.min(100, best.morale + 4);
    wiadomosc(s, `⭐ Zawodnik miesiąca: ${imieINazwisko(best)} (${best.poz}) — forma nie do zatrzymania!`);
  }
}

/** Przerwa na kadrę: powołania Twoich najlepszych/młodych do reprezentacji (prestiż + zmęczenie, ryzyko urazu). */
export function powolaniaReprezentacji(s: StanGry) {
  const moj = s.kluby[s.mojKlub];
  const powolani: string[] = [];
  for (const id of moj.zawodnicy) {
    const z = s.zawodnicy[id];
    if (z.kontuzja > 0) continue;
    const polak = !z.kraj;
    let kadra: string | null = null;
    if (polak && z.umiej >= 74) kadra = "Polska";
    else if (polak && z.wiek <= 21 && z.umiej >= 64) kadra = "Polska U-21";
    else if (!polak && z.umiej >= 76) kadra = z.kraj!;
    else if (!polak && z.wiek <= 21 && z.umiej >= 66) kadra = `${z.kraj} U-21`;
    if (!kadra) continue;
    z.reprezentant = kadra;
    z.morale = Math.min(100, z.morale + 6);
    z.kondycja = Math.max(40, z.kondycja - 8);
    if (szansa(0.04)) { z.kontuzja = losInt(1, 2); powolani.push(`${imieINazwisko(z)} (${kadra}, wrócił z urazem)`); }
    else powolani.push(`${imieINazwisko(z)} (${kadra})`);
  }
  if (powolani.length) {
    s.zarzad = Math.min(100, s.zarzad + 1);
    wiadomosc(s, `🏟 Przerwa na kadrę — powołania: ${powolani.join(", ")}. Prestiż dla klubu, ale wrócą zmęczeni.`);
  }
}
/** Pełna informacja o oknie transferowym dla klubu gracza (do UI). */
export function oknoInfo(s: StanGry): InfoOkna {
  return oknoTransferowe(s.sezon, ileKolejek(s), s.kolejka, s.koniecSezonu, s.kluby[s.mojKlub].poziom, kalMojejLigi(s));
}

/** Nazwa aktywnego okna transferowego (do UI): „letnie" / „zimowe" / null. */
export function oknoNazwa(s: StanGry): "letnie" | "zimowe" | null {
  return oknoInfo(s).nazwa;
}

export function statusOkna(s: StanGry): string {
  const info = oknoInfo(s);
  const szczebel = info.zawodowe ? "liga zawodowa" : "liga amatorska";
  if (!info.nazwa) return `Okno transferowe zamknięte · ${szczebel} (${info.zakres})`;
  return `🟢 Okno ${info.nazwa} otwarte · ${szczebel} (${info.zakres})`;
}

export function rynek(s: StanGry) {
  const moj = s.kluby[s.mojKlub];
  const zKlubow = Object.values(s.kluby)
    .filter((k) => k.id !== moj.id && Math.abs(k.poziom - moj.poziom) <= 1)
    .flatMap((k) => k.zawodnicy)
    .map((id) => s.zawodnicy[id])
    .filter((z) => !z.macierzysty); // na wypożyczeniu — nie do kupienia
  const wolni = s.wolni.map((id) => s.zawodnicy[id]).filter(Boolean);
  return { wolni, zKlubow };
}

// ——— Wypożyczenia ———
/** Opłata za wypożyczenie zawodnika (zł) — tanio, zależnie od wartości; amatorzy za darmo. */
export function oplataWypozyczenia(s: StanGry, z: Zawodnik): number {
  if (z.kontraktTyp === "amator") return 0;
  return Math.round((wycenaTransferowa(s, z) * 0.1) / 100) * 100;
}

/** Zawodnicy do wypożyczenia od innych klubów (młodzi/rezerwowi, nie kluczowi). */
export function rynekWypozyczen(s: StanGry): Zawodnik[] {
  const moj = s.kluby[s.mojKlub];
  return Object.values(s.kluby)
    .filter((k) => k.id !== moj.id && k.poziom <= moj.poziom + 1 && k.zawodnicy.length > Math.max(16, kadraProtokolu(s, k.poziom)))
    .flatMap((k) => k.zawodnicy.map((id) => s.zawodnicy[id]))
    .filter((z) => !z.macierzysty && (z.wiek <= 23 || z.umiej < silaKlubu(s, z.klubId!) - 3))
    .sort((a, b) => b.potencjal - a.potencjal)
    .slice(0, 40);
}

/** Ile procent pensji pokrywa klub macierzysty przy wypożyczeniu wyższa→niższa liga (różnica poziomów). */
function doplataProc(poziomMacierzysty: number, poziomDocelowy: number): number {
  const roznica = poziomDocelowy - poziomMacierzysty; // >0 = cel w niższej lidze (biedniejszy)
  if (roznica <= 0) return 0;
  return Math.min(0.75, 0.35 + roznica * 0.2); // im większa przepaść, tym więcej dopłaca bogatszy
}

/** Wypożyczenie zawodnika z innego klubu do siebie (na jeden sezon). Wyższa liga może dopłacać do pensji. */
/** Limity wypożyczeń: zawodowcy wg FIFA RSTP art. 10 (od 2024/25: 6 do / 6 od klubu, 3 z jednym klubem; U-21 i wychowankowie
 *  poza limitem), amatorzy wg PZPN (8 / 4) — rynekTransferowy/przepisy.ts. */
function limitWypozyczen(s: StanGry, mojId: string, innyId: string, z: Zawodnik, kierunek: "do" | "z"): string | null {
  return limitWypozyczenPro(s, mojId, innyId, z, kierunek); // rynekTransferowy/przepisy: FIFA art. 10 (6/6, 3 z klubem, bez U-21 i wychowanków), amatorzy PZPN 8/4
}

export function wypozyczDoSiebie(s: StanGry, zawodnikId: string): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";

  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return `⛔ ${bl}`; }
  if (!z.klubId || z.klubId === moj.id) return "Nie możesz wypożyczyć tego zawodnika.";
  if (z.macierzysty) return `${z.nazwisko} jest już na wypożyczeniu.`;
  const parent = s.kluby[z.klubId];
  { const bp = blokadaOdejsciaPolaka(s, parent.id, z); if (bp) return `${parent.nazwa} nie puści ${bierOsoby(z)}: ${bp.charAt(0).toLowerCase()}${bp.slice(1)}`; } // B3: klub AI zostaje z 8 Polakami (VIII/124 § 35 ust. 8)
  { const l = limitWypozyczen(s, moj.id, parent.id, z, "do"); if (l) return l; }
  if (parent.zawodnicy.length <= 16) return `${parent.nazwa} nie wypożyczy — ma za małą kadrę.`;
  if (moj.poziom + 1 < parent.poziom) return `${imieINazwisko(z)} gra za wysoko, żeby zejść do Was na wypożyczenie.`;
  // Z wyższej ligi (ogranie młodego) zwykle bez opłaty; z równej/niższej — mała opłata.
  const oplata = parent.poziom < moj.poziom ? 0 : oplataWypozyczenia(s, z);
  if (moj.kasa < oplata) return `Brakuje na opłatę za wypożyczenie (${zl(oplata)}).`;
  // Gdy Ty (biedniejszy) bierzesz z wyższej ligi — klub macierzysty dopłaca część pensji.
  const proc = doplataProc(parent.poziom, moj.poziom);
  z.pensjaPelna = z.pensja;
  z.doplataMacierzystego = Math.round((z.pensja * proc) / 10) * 10;
  z.pensja = Math.max(0, z.pensja - z.doplataMacierzystego); // płacisz tylko swoją część
  moj.kasa -= oplata;
  z.macierzysty = parent.id; z.wypZwolniony = z.wiek <= 21; // limit wypożyczeń: status z dnia zawarcia umowy (VIII/124 § 26)
  z.wypozyczenieDo = s.sezon;
  parent.zawodnicy = parent.zawodnicy.filter((x) => x !== z.id);
  z.klubId = moj.id;
  moj.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, moj.nazwa); zapiszTransfer(s, z, parent.nazwa, moj.nazwa, "wypozyczenie", oplata);
  nadajNumerNowemu(s, moj, z);
  const dop = z.doplataMacierzystego ? `, ${parent.nazwa} dopłaca ${zlMies(s, z.doplataMacierzystego)} do pensji` : "";
  wiadomosc(s, `Wypożyczono ${imieINazwisko(z)} ${zKlubem(parent.nazwa)} do końca sezonu${oplata ? ` (opłata ${zl(oplata)})` : ""}${dop}.`);
  return null;
}

/** Wypożyczenie swojego zawodnika do mniejszego klubu (ogranie, rozwój). Dopłacasz część pensji, gdy biedniejszego nie stać. */
export function wypozyczNaZewnatrz(s: StanGry, zawodnikId: string): string | null {
  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  if (z.klubId !== moj.id) return "To nie jest Twój zawodnik.";
  if (z.macierzysty) return "Tego zawodnika sam masz na wypożyczeniu — nie możesz go podnająć.";
  if (moj.zawodnicy.length <= 15) return "Za mała kadra, żeby wypożyczać (min 15).";
  // Klub docelowy: najchętniej mniejszy (niższa liga), z miejscem w kadrze.
  const kandydaci = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla && k.id !== moj.id && k.rezerwaDla !== moj.id && k.zawodnicy.length < 24 && wolneMiejsca(s, k) > 1);
  const zgodny = kandydaci.find((k) => k.poziom > moj.poziom && k.poziom <= moj.poziom + 2 && !!zgodaKibicow(s, moj, k)); // klub zaprzyjaźniony (zgoda kibiców) chętniej przyjmuje
  const cel = zgodny ?? kandydaci.filter((k) => k.poziom > moj.poziom).sort((a, b) => a.poziom - b.poziom)[0]
    ?? kandydaci.filter((k) => k.poziom >= moj.poziom).sort((a, b) => a.poziom - b.poziom)[0]
    ?? kandydaci[0];
  if (!cel) return "Żaden klub nie szuka teraz wypożyczenia.";
  return wypozyczDoKlubu(s, z.id, cel.id);
}

/** Wypożyczenie Twojego zawodnika do wskazanego klubu (także z oferty). procKlubu = ile % pensji płaci klub wypożyczający. */
export function wypozyczDoKlubu(s: StanGry, zawodnikId: string, celId: string, procKlubu?: number): string | null {
  const z = s.zawodnicy[zawodnikId]; const moj = s.kluby[s.mojKlub]; const cel = s.kluby[celId];
  if (!z || !cel || z.klubId !== moj.id) return "Wypożyczenie nieaktualne.";
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  if (moj.zawodnicy.length <= 15) return "Za mała kadra, żeby wypożyczać (min 15).";
  { const zr = zakazRejestracji(s, cel.id, z); if (zr) return `${cel.nazwa}: ${zr}`; } // 2.1.19
  { const bp = blokadaOdejsciaPolaka(s, moj.id, z); if (bp) return `⛔ ${bp} Najpierw pozyskaj innego zawodnika z polskim obywatelstwem.`; } // B3: VIII/124 § 35 ust. 8 — jak kluby AI
  { const l = limitWypozyczen(s, moj.id, cel.id, z, "z"); if (l) return l; }
  // Dopłata: gdy wypożyczasz do niższej (biedniejszej) ligi, pokrywasz część pensji.
  const proc = procKlubu != null ? Math.max(0, Math.min(1, 1 - procKlubu / 100)) : doplataProc(moj.poziom, cel.poziom);
  z.pensjaPelna = z.pensja;
  z.doplataMacierzystego = Math.round((z.pensja * proc) / 10) * 10;
  z.pensja = Math.max(0, z.pensja - z.doplataMacierzystego); // tyle płaci klub goszczący
  z.macierzysty = moj.id; z.wypZwolniony = z.wiek <= 21; // limit wypożyczeń: status z dnia zawarcia umowy (VIII/124 § 26)
  z.wypozyczenieDo = s.sezon;
  moj.zawodnicy = moj.zawodnicy.filter((x) => x !== z.id);
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id);
  if (s.kapitan === z.id) s.kapitan = null;
  z.klubId = cel.id;
  uzupelnijSkladPoOdejsciu(s);
  cel.zawodnicy.push(z.id); przejscieDoKlubu(s, z, cel.nazwa); zapiszTransfer(s, z, moj.nazwa, cel.nazwa, "wypozyczenie");
  const dop = z.doplataMacierzystego ? ` (dopłacasz ${zlMies(s, z.doplataMacierzystego)} do pensji)` : "";
  wiadomosc(s, `${imieINazwisko(z)} wypożyczony do ${dopKlubu(cel.nazwa)}${cel.poziom > moj.poziom ? " (niższa liga)" : ""} na sezon${dop} — będzie grał i się rozwijał.`);
  return null;
}

/** Po odejściu zawodnika w trakcie tygodnia: dopełnij jedenastkę (bez czekania na przygotowanie kolejki). */
function uzupelnijSkladPoOdejsciu(s: StanGry) {
  const moj = s.kluby[s.mojKlub];
  s.taktyka.sklad = s.taktyka.sklad.filter((id) => moj.zawodnicy.includes(id));
  if (s.kapitan && !moj.zawodnicy.includes(s.kapitan)) s.kapitan = null;
  if (s.taktyka.sklad.length !== 11 && !uzupelnijZPlanu(s)) { s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja); s.taktyka.reczneSloty = false; } // ręczny plan gracza ma pierwszeństwo (poprawkiGracza)
}

/** Powrót jednego zawodnika z wypożyczenia do klubu macierzystego (przywraca pensję, numer, rozwój). */
export function wrocZWypozyczenia(s: StanGry, z: Zawodnik) {
  const dom = z.macierzysty ? s.kluby[z.macierzysty] : undefined;
  { const gdzie = z.klubId ? s.kluby[z.klubId]?.nazwa : undefined; const wraca = (dom ?? s.kluby[s.mojKlub])?.nazwa; if (gdzie && wraca && gdzie !== wraca) zapiszTransfer(s, z, gdzie, wraca, "powrot"); }
  if (z.klubId && s.kluby[z.klubId]) s.kluby[z.klubId].zawodnicy = s.kluby[z.klubId].zawodnicy.filter((x) => x !== z.id);
  // ogranie (SIL-016: przez atrybuty) — tylko gdy na wypożyczeniu naprawdę grał (audyt szkolenia b, engine/wypozyczeniaRozwoj.README.md):
  // udział w meczach klubu wypożyczającego jak w regule minut końca sezonu (≥ 50%); dawniej premia należała się każdemu wracającemu
  { const w = wpisKarieryOtwarty(z); const kl = z.klubId ? s.kluby[z.klubId] : undefined;
    const kol = Math.max(1, s.kolejka > 0 ? s.kolejka : s.ligi[(kl?.poziom ?? 1) - 1]?.terminarz.length ?? 30); // w trakcie sezonu — rozegrane kolejki
    const udzialWyp = w?.wypozyczenie ? (w.mecze + (w.rez?.mecze ?? 0) + (z.mecze ?? 0) + (z.meczeRezerwy ?? 0)) / kol : 0;
    if (z.wiek <= 23 && z.umiej < z.potencjal && udzialWyp >= 0.5) rozwinAtrybuty(z, los(0.5, 1.5)); }
  const wrocDo = dom ?? s.kluby[s.mojKlub];
  if (z.pensjaPelna != null) z.pensja = z.pensjaPelna; // przywróć pełną pensję
  z.pensjaPelna = undefined;
  z.doplataMacierzystego = undefined;
  z.klubId = wrocDo.id;
  // Wypożyczony junior wraca do akademii, jeśli dalej jest w wieku U-19.
  if (z.juniorMacierzysty && wrocDo.id === s.mojKlub && z.wiek <= 19) {
    z.juniorMacierzysty = undefined;
    z.macierzysty = undefined; z.wypozyczenieDo = undefined;
    wrocDo.juniorzy = wrocDo.juniorzy ?? [];
    if (!wrocDo.juniorzy.includes(z.id)) wrocDo.juniorzy.push(z.id);
    przejscieDoKlubu(s, z, wrocDo.nazwa); // ścieżka klubowa: wypożyczenie się zamyka
    return;
  }
  z.juniorMacierzysty = undefined;
  if (!wrocDo.zawodnicy.includes(z.id)) wrocDo.zawodnicy.push(z.id);
  z.macierzysty = undefined;
  z.wypozyczenieDo = undefined;
  nadajNumerNowemu(s, wrocDo, z);
  przejscieDoKlubu(s, z, wrocDo.nazwa); // ścieżka klubowa: wypożyczenie się zamyka, etap właściciela trwa (każdy klub, nie tylko gracza)
}

/** Powroty z wypożyczeń po sezonie (do klubu macierzystego). */
function zakonczWypozyczenia(s: StanGry) {
  for (const z of Object.values(s.zawodnicy)) {
    if (z.macierzysty == null || z.wypozyczenieDo == null || s.sezon <= z.wypozyczenieDo) continue;
    const moj = z.macierzysty === s.mojKlub;
    if (z.wykup?.obowiazek && z.klubId === s.mojKlub) { const b = wykupZWypozyczenia(s, z.id); if (!b) continue; wiadomosc(s, `⚠ Obowiązkowy wykup ${imieINazwisko(z)} nieudany: ${b}`); }
    if (z.wykup && z.klubId === s.mojKlub) { wiadomosc(s, `🔁 Nie skorzystałeś z opcji wykupu ${imieINazwisko(z)} — wraca do klubu macierzystego.`); z.wykup = undefined; }
    wrocZWypozyczenia(s, z);
    if (moj) { const n = s.kluby[s.mojKlub].zawodnicy.length; wiadomosc(s, `${imieINazwisko(z)} wrócił z wypożyczenia.${n > przepisyKadry(s, s.kluby[s.mojKlub].poziom).limit ? ` ⚠ Kadra ${n}/${przepisyKadry(s, s.kluby[s.mojKlub].poziom).limit} — ponad limit zgłoszeń: zwolnij, sprzedaj, wypożycz albo przesuń kogoś do rezerw (inaczej najsłabsi nie zostaną zgłoszeni do gry).` : ""}`); }
    else if (s.kapitan === z.id) s.kapitan = null;
  }
}

/** Łatka 1.17 (uchwała PZPN VIII/124 § 26 ust. 3): skrócenie wypożyczenia — aneksem za zgodą obu klubów i zawodnika, powrót
 *  tylko w okienku transferowym. Drugi klub (AI) zgadza się, gdy zawodnik nie jest u niego podstawowym (poza najlepszą
 *  jedenastką), a klub macierzysty przyjmuje swojego zawodnika z powrotem, gdy ma miejsce w kadrze. */
export function zgodaNaSkrocenieWypozyczenia(s: StanGry, z: Zawodnik, drugiKlubId: string): boolean {
  const k = s.kluby[drugiKlubId]; if (!k) return true;
  if (z.klubId === drugiKlubId) { // klub wypożyczający oddaje zawodnika
    const lepsi = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id && x.umiej > z.umiej).length;
    return lepsi >= 11;
  }
  return k.zawodnicy.length < 30; // klub macierzysty przyjmuje z powrotem
}
/** Natychmiastowy powrót z wypożyczenia (odwołanie swojego gracza albo oddanie wcześniej wypożyczonego). */
export function zakonczWypozyczenieTeraz(s: StanGry, zawodnikId: string): string | null {
  const z = s.zawodnicy[zawodnikId];
  if (z.macierzysty == null) return "Ten zawodnik nie jest na wypożyczeniu.";
  const moje = z.macierzysty === s.mojKlub; // Ty go wypożyczyłeś na zewnątrz
  const uCiebie = z.klubId === s.mojKlub && z.macierzysty !== s.mojKlub; // masz go u siebie na wypożyczeniu
  if (!moje && !uCiebie) return "To nie jest Twoje wypożyczenie.";
  if (!oknoOtwarte(s)) return "Wypożyczenie można skrócić tylko w okienku transferowym (aneks do umowy wypożyczenia).";
  { const drugi = moje ? z.klubId : z.macierzysty; if (drugi && !zgodaNaSkrocenieWypozyczenia(s, z, drugi)) return `${s.kluby[drugi]?.nazwa ?? "Drugi klub"} nie zgadza się na skrócenie wypożyczenia — ${moje ? "zawodnik gra tam w podstawowym składzie" : "nie ma miejsca w kadrze"}.`; }
  if (moje) { const bl = blokadaZgloszenia(s, s.mojKlub, z); if (bl) return `⛔ ${bl} Zrób miejsce przed powrotem.`; }
  const wp = warunkiPrzerwania(s, z, moje); if (wp.blokada) return wp.blokada; // punkt 43 (#29): klauzula odwołania / rekompensata, zawodnik z zagranicy
  const docelowy = moje ? s.kluby[s.mojKlub].nazwa : (z.macierzysty ? s.kluby[z.macierzysty].nazwa : "klub macierzysty");
  wrocZWypozyczenia(s, z);
  try { poPrzerwaniu(s, zawodnikId, moje, wp.koszt); } catch { /* rozliczenie umowy wypożyczenia */ }
  if (uCiebie) { s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null; uzupelnijSkladPoOdejsciu(s); }
  wiadomosc(s, moje
    ? `${imieINazwisko(z)} odwołany z wypożyczenia i wraca do Was.`
    : `${imieINazwisko(z)} wraca wcześniej do ${docelowy} — zakończyłeś wypożyczenie.`);
  return null;
}

/** FFP: roczne płace vs roczne przychody (sponsor + TV). Zwraca { place, przychod, ratio, przekroczony }. */
export function ffpStan(s: StanGry) {
  const k = s.kluby[s.mojKlub];
  const kolejek = s.ligi[k.poziom - 1].terminarz.length;
  const place = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0) * kolejek;
  // przychody jak w Finansach: sponsor ligi + umowy sponsorskie + prawa TV + bilety (co drugi mecz u siebie)
  const bilety = (widzowiePoziomu(s, k.poziom) * (0.6 + k.renoma * 0.8) * BILET[k.poziom - 1]) / 2 * kolejek;
  const przychod = wplywyStaleGracza(s) + przychodSponsorow(s) + (k.poziom === 1 ? (tvEkstraklasy(s).get(k.id) ?? PRAWA_TV[0]) : (PRAWA_TV[k.poziom - 1] ?? 0)) + bilety;
  const ratio = przychod > 0 ? place / przychod : 99;
  return { place, przychod, ratio, przekroczony: ratio > 1.3 };
}
// ——— ROZBUDOWANE NEGOCJACJE TRANSFEROWE ———
/** Oferta transferowa gracza: kwota + struktura płatności + warunki osobiste zawodnika. */
export interface OfertaTransferu {
  kwota: number;            // proponowana kwota transferu do klubu
  ratySezony?: number;      // rozłożenie kwoty na N sezonów (1 lub brak = całość od razu)
  odsprzedazProc?: number;  // klauzula odsprzedaży dla klubu sprzedającego (% z przyszłego transferu)
  pensja: number;           // oferowana pensja zł/kolejkę
  premia?: number;          // premia za podpis
  lata: number;             // długość kontraktu (sezony)
  klauzula?: number;        // klauzula wykupu wpisana w nowy kontrakt (0/brak = bez)
}
export interface WynikNegocjacji {
  ok: boolean;
  etap?: "okno" | "kadra" | "ffp" | "klub" | "zawodnik" | "budzet";
  powod?: string;
  kontraKlub?: number;       // kontroferta klubu sprzedającego (kwota)
  oczekiwaniaPensja?: number; // pensja, której żąda zawodnik
}

/** Cena wywoławcza klubu sprzedającego (wyższa od rynkowej dla ważnych graczy). */
export function cenaWywolawcza(s: StanGry, zawodnikId: string): number {
  const z = s.zawodnicy[zawodnikId];
  const baza = cenaKupna(s, zawodnikId);
  if (!z.klubId || baza <= 0) return baza;
  const stary = s.kluby[z.klubId];
  const wazny = z.umiej >= silaKlubu(s, stary.id) - 2 && latDoKonca(s, z) >= 2;
  const mnoznik = wazny ? 1.35 : 1.12;
  return Math.round((baza * mnoznik) / 100) * 100;
}

/** Jak sprzedający wycenia ofertę (raty = lekka zniżka w odbiorze, klauzula odsprzedaży = doliczony potencjał). */
function wartoscOfertyDlaKlubu(s: StanGry, z: Zawodnik, o: OfertaTransferu): number {
  const raty = Math.max(1, o.ratySezony ?? 1);
  const dyskonto = 1 - 0.035 * (raty - 1); // im dłużej na raty, tym mniej atrakcyjne „na teraz"
  const sellon = (o.odsprzedazProc ?? 0) > 0 ? (o.odsprzedazProc! / 100) * wycenaTransferowa(s, z) * 0.6 : 0;
  return Math.round(o.kwota * dyskonto + sellon);
}

/**
 * Pełna negocjacja transferu zawodnika. Dwa etapy: klub (kwota/struktura) i zawodnik (warunki).
 * Zwraca wynik: ok=true → transfer sfinalizowany; inaczej powód + ewentualna kontroferta/żądanie pensji.
 */
export function negocjujTransfer(s: StanGry, zawodnikId: string, o: OfertaTransferu, opc: { uzgodnione?: boolean } = {}): WynikNegocjacji {
  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  if (!oknoOtwarte(s) && z.klubId && !opc.uzgodnione) return { ok: false, etap: "okno", powod: "Okno transferowe jest zamknięte." }; // wolny zawodnik — rejestracja także poza oknem; SIL-030: transfer uzgodniony w oknie (wniosek złożony w terminie) rejestruje się po badaniach
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return { ok: false, etap: "kadra", powod: `⛔ ${bl}` }; } // kadryLimity: limit kadry / lista A Ekstraklasy
  if (ffpStan(s).przekroczony) return { ok: false, etap: "ffp", powod: "⚖️ Finansowe fair play: najpierw zredukuj płace / sprzedaj." };
  const wolny = !z.klubId;
  const raty = Math.max(1, Math.min(4, o.ratySezony ?? 1));

  if (z.macierzysty) return { ok: false, etap: "klub", powod: `${imieINazwisko(z)} jest tylko wypożyczony — negocjuj z klubem macierzystym po powrocie.` };
  if (z.klubId && z.klubId !== moj.id) { const st = s.kluby[z.klubId]; const bp = st && blokadaOdejsciaPolaka(s, st.id, z); if (bp) return { ok: false, etap: "klub", powod: `${st.nazwa} nie puści ${bierOsoby(z)}: ${bp.charAt(0).toLowerCase()}${bp.slice(1)}` }; } // B3: klub zostaje z 8 Polakami (VIII/124 § 35 ust. 8)
  // ——— Etap 1: klub sprzedający (tylko gdy zawodnik ma klub i nie jest amatorem; pominięty, gdy kwota już uzgodniona) ———
  if (z.klubId && z.kontraktTyp !== "amator" && !opc.uzgodnione) {
    const stary = s.kluby[z.klubId];
    if (stary.zawodnicy.length <= 16) return { ok: false, etap: "klub", powod: `${stary.nazwa} nie sprzeda — ma za małą kadrę.` };
    const asking = cenaWywolawcza(s, zawodnikId);
    const eff = wartoscOfertyDlaKlubu(s, z, o);
    const wazny = z.umiej >= silaKlubu(s, stary.id) - 2 && latDoKonca(s, z) >= 2;
    if (eff >= asking) {
      /* przyjęte */
    } else if (eff >= asking * (wazny ? 0.9 : 0.8)) {
      const kontra = Math.round(((asking + eff) / 2) / 100) * 100;
      return { ok: false, etap: "klub", powod: `${stary.nazwa} ${czTer(stary.nazwa, "odrzuca", "odrzucają")}, ale negocjuje. Kontroferta: ${zl(kontra)}.`, kontraKlub: kontra };
    } else {
      return { ok: false, etap: "klub", powod: `${stary.nazwa} ${czTer(stary.nazwa, "odrzuca", "odrzucają")} ofertę — zbyt niska (oczekują ~${zl(asking)}).`, kontraKlub: asking };
    }
  }

  // ——— Etap 2: zawodnik (chęć gry + warunki płacowe) ———
  const poziomZaw = z.klubId ? s.kluby[z.klubId].poziom : moj.poziom + 1;
  if (!wolny && moj.poziom - poziomZaw > 1) return { ok: false, etap: "zawodnik", powod: `${imieINazwisko(z)} nie zejdzie aż tak nisko.` };
  if (!opc.uzgodnione && moj.poziom > poziomZaw && z.umiej > zakresUmiej(moj.poziom)[1] && !szansa(0.3)) return { ok: false, etap: "zawodnik", powod: `${imieINazwisko(z)} chce grać wyżej — nie podpisze teraz.` };
  const zada = zadaniePlacowe(s, z, moj.poziom);
  const bonusKlauzula = (o.klauzula ?? 0) > 0 ? 0.95 : 1; // wpisana klauzula = zawodnik akceptuje nieco niższą pensję
  if (!opc.uzgodnione && o.pensja < zada * 0.97 * bonusKlauzula) return { ok: false, etap: "zawodnik", powod: `${imieINazwisko(z)} oczekuje ~${zl(zada)}/kolejkę.`, oczekiwaniaPensja: zada };

  // ——— Budżet ———
  const dlug = Math.max(1, o.lata);
  const prowizja = z.agent ? prowizjaAgentaDla(z.agent, o.pensja, dlug, { wiek: z.wiek, kontraktTyp: kontraktTyp(moj.poziom) }) : 0; // generatorRynku: stawka wg profilu agenta
  const premia = wolny ? (o.premia ?? premiaPodpisu(o.pensja)) : (o.premia ?? 0);
  const terazKwota = z.klubId && z.kontraktTyp !== "amator" ? Math.ceil(o.kwota / raty / 100) * 100 : 0;
  const terazRazem = terazKwota + premia + prowizja;
  if (moj.kasa < terazRazem) return { ok: false, etap: "budzet", powod: `Nie stać Cię teraz. Potrzeba ${zl(terazRazem)}${raty > 1 ? ` (1. rata z ${raty})` : ""}.` };
  if (bilansKolejki(s, o.pensja).bilans < -SPONSOR_SEZON[moj.poziom - 1] * 0.05) return { ok: false, etap: "budzet", powod: `Ta pensja (${zl(o.pensja)}/kolejkę) rozwali budżet.` };

  // ——— Finalizacja ———
  if (z.klubId && z.kontraktTyp !== "amator") {
    const stary = s.kluby[z.klubId];
    stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
    stary.kasa += o.kwota; // sprzedający dostaje całość od razu (resztę rat finansuje nabywca w kolejnych sezonach)
    wyplacOdsprzedaz(s, z, o.kwota, stary.id, moj.id); // stara klauzula sell-on (np. dla klubu-wychowawcy) — jak w transferach AI (generatorRynku/umowy)
    if ((o.odsprzedazProc ?? 0) > 0) z.odsprzedaz = { klubId: stary.id, proc: Math.min(50, o.odsprzedazProc!) };
    if (raty > 1) {
      const reszta = o.kwota - terazKwota;
      const perSezon = Math.round(reszta / (raty - 1) / 100) * 100;
      moj.raty = [...(moj.raty ?? []), { kwota: perSezon, sezonow: raty - 1 }];
    }
  } else if (z.klubId && s.kluby[z.klubId]) {
    // amator z innego klubu (karta zawodnika amatora — bez kwoty odstępnego): zawsze znika z kadry dotychczasowego klubu
    const stary = s.kluby[z.klubId]; stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
  }
  s.wolni = s.wolni.filter((x) => x !== z.id);
  { const st = z.klubId && z.kontraktTyp !== "amator" ? s.kluby[z.klubId] : undefined; zapiszTransfer(s, z, st?.nazwa ?? (z.klubId ? s.kluby[z.klubId]?.nazwa : ostatniKlub(z)), moj.nazwa, st && o.kwota > 0 ? "kupno" : (z as { _umowaWstepna?: boolean })._umowaWstepna ? "umowaWstepna" : "wolny", st ? o.kwota : undefined); }
  moj.kasa -= terazRazem;
  // Amator, który w tym sezonie grał już w innym klubie i zmienia barwy poza oknem — karencja (kilka kolejek bez prawa gry).
  if (!oknoOtwarte(s) && z.klubId && z.kontraktTyp === "amator" && z.mecze > 0) (z as { karencja?: { sezon: number; do: number } }).karencja = { sezon: s.sezon, do: s.kolejka + 4 };
  z.klubId = moj.id;
  z.pensja = o.pensja;
  z.kontraktTyp = kontraktTyp(moj.poziom);
  z.kontraktDo = koniecUmowy(s, dlug, z.wiek);
  if ((o.klauzula ?? 0) > 0) z.klauzula = o.klauzula; else delete z.klauzula;
  if (!z.agent && maAgenta(moj.poziom)) z.agent = losujAgenta(moj.poziom);
  moj.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, moj.nazwa);
  nadajNumerNowemu(s, moj, z);
  const czScheme = wolny ? `wolny transfer${premia ? `, premia ${zl(premia)}` : ""}` : raty > 1 ? `${zl(o.kwota)} w ${raty} ratach` : `za ${zl(o.kwota)}`;
  const dod = [(o.odsprzedazProc ?? 0) > 0 ? `odsprzedaż ${o.odsprzedazProc}%` : "", (o.klauzula ?? 0) > 0 ? `klauzula ${zl(o.klauzula!)}` : ""].filter(Boolean).join(", ");
  wiadomosc(s, `✍️ Transfer dobity: ${imieINazwisko(z)} (${z.poz}) — ${czScheme}, pensja ${zlMies(s, o.pensja)}, umowa do ${z.kontraktDo}${dod ? ` (${dod})` : ""}${prowizja ? `, prowizja agenta ${zl(prowizja)}` : ""}.`);
  return { ok: true };
}

/** Rozlicza zaległe raty transferowe klubów (co sezon). Klub gracza dostaje komunikat. */
export function rozliczRaty(s: StanGry) {
  for (const k of Object.values(s.kluby)) {
    if (!k.raty?.length) continue;
    let suma = 0;
    for (const r of k.raty) { k.kasa -= r.kwota; suma += r.kwota; r.sezonow--; }
    k.raty = k.raty.filter((r) => r.sezonow > 0);
    if (k.id === s.mojKlub && suma > 0) wiadomosc(s, `💳 Zapłacono raty transferowe: ${zl(suma)}${k.raty.length ? ` (pozostało rat: ${k.raty.length})` : " — spłacone w całości"}.`);
  }
}

/** Wypłaca klauzulę odsprzedaży (sell-on) przy sprzedaży zawodnika: beneficjent dostaje % kwoty, sprzedający resztę.
 *  Jeden kod dla każdego transferu definitywnego (gracz i AI, kupno, klauzula odstępnego, wykup z wypożyczenia, odkup,
 *  pierwokup, wyjazd za granicę). Praktyka umów transferowych: „sell-on clause” — % kwoty NASTĘPNEGO transferu dla klubu,
 *  który sprzedał zawodnika (zwykle 10–30%; FIFA RSTP art. 18ter zakazuje udziału w przyszłych kwotach tylko OSOBOM TRZECIM,
 *  a definicja „osoby trzeciej” w RSTP wyłącza z niej poprzednie kluby zawodnika). Wpis w księdze (kategoria „transfery”) po obu stronach i wiadomość, gdy dotyczy klubu gracza.
 *  `sprzedajacyId` = null — sprzedający spoza świata gry (dalszy transfer za granicą, generatorRynku/zagranica).
 *  `kupujacyId` — gdy zawodnik wraca do klubu-beneficjenta (odkup, wykup, kupno), klauzula wygasa bez wypłaty: udział dotyczy
 *  transferu do klubu trzeciego (MODEL — kupujący nie płaci sam sobie; cena odkupu jest z góry ustalona). Zwraca wypłatę. */
export function wyplacOdsprzedaz(s: StanGry, z: Zawodnik, cena: number, sprzedajacyId: string | null, kupujacyId: string | null): number {
  if (!z.odsprzedaz || cena <= 0) return 0; // bez kwoty (wolny, zgoda amatora) — klauzula czeka na płatny transfer
  const payout = z.odsprzedaz.klubId !== kupujacyId ? wyplacUdzialOdsprzedazy(s, z.odsprzedaz, cena, sprzedajacyId, imieINazwisko(z)) : 0;
  delete z.odsprzedaz; // jednorazowa — dotyczy najbliższej sprzedaży
  return payout;
}
/** Sama wypłata udziału sell-on (także dla zawodnika, który opuścił już świat gry — zapis w generatorRynku/zagranica). */
export function wyplacUdzialOdsprzedazy(s: StanGry, ods: { klubId: string; proc: number }, cena: number, sprzedajacyId: string | null, kto: string, gdzie = ""): number {
  const benef = s.kluby[ods.klubId];
  const payout = Math.round((cena * ods.proc) / 100 / 100) * 100;
  if (!benef || benef.id === sprzedajacyId || payout <= 0) return 0;
  benef.kasa += payout; ksieguj(s, benef.id, payout, "transfery");
  const sprz = sprzedajacyId ? s.kluby[sprzedajacyId] : undefined;
  if (sprz) { sprz.kasa -= payout; ksieguj(s, sprz.id, -payout, "transfery"); }
  if (sprz && sprz.id === s.mojKlub) wiadomosc(s, `📄 Klauzula odsprzedaży: ${zl(payout)} (${ods.proc}%) trafia do ${dopKlubu(benef.nazwa)} z transferu ${kto}.`);
  if (benef.id === s.mojKlub) zapiszWplywZPrawa(s, { n: kto, typ: "odsprzedaz", kw: payout, proc: ods.proc, gdzie: gdzie || (sprz ? sprz.nazwa : undefined) }); // P68
  if (benef.id === s.mojKlub) wiadomosc(s, `📄 Klauzula odsprzedaży: ${kto} zmienia klub${gdzie ? ` ${gdzie}` : sprz ? ` (sprzedaje ${sprz.nazwa})` : ""} za ${zl(cena)} — ${ods.proc}% kwoty, ${zl(payout)}, wpływa do Waszej kasy.`);
  return payout;
}

/** Sugerowana kwota wywoławcza przy wystawianiu własnego zawodnika na sprzedaż (≈ wartość rynkowa). */
export function sugerowanaCenaSprzedazy(s: StanGry, zawodnikId: string): number {
  const z = s.zawodnicy[zawodnikId];
  const w = wycenaTransferowa(s, z);
  return w >= 20000 ? Math.round(w / 10000) * 10000 : Math.max(200, Math.round(w / 100) * 100);
}

/** Wystaw swojego zawodnika na rynek transferowy z ceną wywoławczą — inne kluby częściej złożą ofertę. */
export function wystawNaSprzedaz(s: StanGry, zawodnikId: string, kwota: number): string | null {
  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  if (!z || z.klubId !== moj.id) return "To nie jest zawodnik Twojego klubu.";
  if (z.macierzysty) return "Zawodnik jest u Was na wypożyczeniu — nie możesz go sprzedać.";
  // amator: „sprzedaż” = zgoda na zmianę barw za ekwiwalent / opłatę (uchwała PZPN o ekwiwalencie za wyszkolenie)
  if (!(kwota > 0)) return "Podaj kwotę wywoławczą większą od zera.";
  z.wystawiony = Math.round(kwota / 100) * 100;
  wiadomosc(s, `🏷 Wystawiono ${imieINazwisko(z)} na sprzedaż — cena wywoławcza ${zl(z.wystawiony)}.`);
  return null;
}

/** Zdejmij zawodnika z rynku transferowego. */
export function zdejmijZeSprzedazy(s: StanGry, zawodnikId: string): string | null {
  const z = s.zawodnicy[zawodnikId];
  if (!z) return "Nie ma takiego zawodnika.";
  delete z.wystawiony;
  return null;
}

export function kup(s: StanGry, zawodnikId: string): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";

  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  const wolny = !z.klubId;
  // PZPN: wolnego zawodnika (bez klubu) wolno zarejestrować także POZA oknem — na każdym szczeblu.
  // Kupno z innego klubu — wyłącznie w otwartym oknie transferowym.
  if (!wolny && !oknoOtwarte(s))
    return "Okno zamknięte — z innego klubu kupisz tylko w oknie. Wolnych zawodników (bez klubu) możesz podpisać też poza oknem.";
  if (ffpStan(s).przekroczony) return "⚖️ Finansowe fair play: płace przekraczają przychody. Najpierw zredukuj pensje / sprzedaj, zanim dokupisz.";
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return `⛔ ${bl}`; }
  const cena = cenaKupna(s, zawodnikId);
  const pensja = zadaniePlacowe(s, z, moj.poziom);
  const pozaOknem = wolny && !oknoOtwarte(s);
  const premia = wolny ? premiaPodpisu(pensja) : 0;
  const dlug = dlugoscKontraktu(moj.poziom, false, z.wiek);
  const prowizja = z.agent ? prowizjaAgenta(pensja, dlug, { agent: z.agent, wiek: z.wiek, kontraktTyp: kontraktTyp(moj.poziom) }) : 0;
  if (moj.kasa < cena + premia + prowizja) return `Nie stać Cię. Potrzeba ${zl(cena + premia + prowizja)}${prowizja ? ` (w tym prowizja agenta ${zl(prowizja)})` : premia ? " (z premią za podpis)" : ""}.`;
  if (bilansKolejki(s, pensja).bilans < -SPONSOR_SEZON[moj.poziom - 1] * 0.05)
    return `Ta pensja (${zl(pensja)}/kolejkę) rozwali budżet. Najpierw zwiększ wpływy albo sprzedaj kogoś.`;

  // Chęć zawodnika: nie spadnie o >1 poziom (chyba że wolny i desperat); gwiazda nie idzie do dużo słabszego.
  const poziomZaw = z.klubId ? s.kluby[z.klubId].poziom : moj.poziom + 1;
  if (!wolny && moj.poziom - poziomZaw > 1) return `${imieINazwisko(z)} nie zejdzie aż tak nisko.`;
  if (moj.poziom > poziomZaw && z.umiej > zakresUmiej(moj.poziom)[1] && !szansa(0.3))
    return `${imieINazwisko(z)} chce grać wyżej — nie podpisze z Wami teraz.`;

  if (z.klubId) {
    const stary = s.kluby[z.klubId];
    if (stary.zawodnicy.length <= 16) return `${stary.nazwa} nie sprzeda — ma za małą kadrę.`;
    { const bp = blokadaOdejsciaPolaka(s, stary.id, z); if (bp) return `${stary.nazwa} nie puści ${bierOsoby(z)}: ${bp.charAt(0).toLowerCase()}${bp.slice(1)}`; } // B3: klub AI zostaje z 8 Polakami (VIII/124 § 35 ust. 8)
    // Klub broni ważnego gracza z długim kontraktem, chyba że oferta sowita.
    const wazny = z.umiej >= silaKlubu(s, stary.id) - 2 && latDoKonca(s, z) >= 2;
    if (wazny && !szansa(0.25)) return `${stary.nazwa} nie chce sprzedać ${z.nazwisko} — to ważny zawodnik.`;
    stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
    stary.kasa += cena;
    wyplacOdsprzedaz(s, z, cena, stary.id, moj.id); // stara klauzula sell-on — jak przy każdym transferze definitywnym
    zapiszTransfer(s, z, stary.nazwa, moj.nazwa, cena > 0 ? "kupno" : "wolny", cena);
  } else {
    s.wolni = s.wolni.filter((x) => x !== z.id);
    zapiszTransfer(s, z, ostatniKlub(z), moj.nazwa, "wolny");
  }
  moj.kasa -= cena + premia + prowizja;
  z.klubId = moj.id;
  z.pensja = pensja;
  z.kontraktTyp = kontraktTyp(moj.poziom);
  z.kontraktDo = koniecUmowy(s, dlug, z.wiek);
  premieUmowyBezNegocjacji(s, z, moj); // P67: premie i zapisy z oczekiwań zawodnika (jak w negocjacjach i umowach AI)
  if (!z.agent && maAgenta(moj.poziom)) z.agent = losujAgenta(moj.poziom); // u zawodowców pojawia się agent
  moj.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, moj.nazwa);
  nadajNumerNowemu(s, moj, z);
  const jak = wolny ? `wolny transfer${pozaOknem ? " (poza oknem — dozwolone dla wolnych zawodników)" : ""}${premia ? `, premia za podpis ${zl(premia)}` : ""}` : `za ${zl(cena)}`;
  wiadomosc(s, `Podpisano ${imieINazwisko(z)} (${z.poz}, ${NAZWA_KONTRAKTU[z.kontraktTyp]}, do ${z.kontraktDo}) — ${jak}, pensja ${zl(pensja)}/kolejkę${prowizja ? `, prowizja agenta ${zl(prowizja)}` : ""}.`);
  return null;
}

/** Wykup przez KLAUZULĘ: płacisz klauzulę do klubu (ten nie może zablokować), potem zawodnik decyduje o przenosinach. */
export function wykupKlauzula(s: StanGry, zawodnikId: string): string | null {
  const z = s.zawodnicy[zawodnikId];
  const moj = s.kluby[s.mojKlub];
  if (!z.klauzula) return "Ten zawodnik nie ma klauzuli wykupu.";
  if (!z.klubId) return "Zawodnik jest bez klubu — po prostu go podpisz.";
  if (z.klubId === moj.id) return "To już Twój zawodnik.";
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return `⛔ ${bl}`; }
  const pensja = zadaniePlacowe(s, z, moj.poziom);
  const dlug = dlugoscKontraktu(moj.poziom, false, z.wiek);
  const prowizja = z.agent ? prowizjaAgenta(pensja, dlug, { agent: z.agent, wiek: z.wiek, kontraktTyp: kontraktTyp(moj.poziom) }) : 0;
  const koszt = z.klauzula + prowizja;
  if (moj.kasa < koszt) return `Nie stać Cię na klauzulę. Potrzeba ${zl(koszt)}${prowizja ? ` (w tym prowizja agenta ${zl(prowizja)})` : ""}.`;
  if (bilansKolejki(s, pensja).bilans < -SPONSOR_SEZON[moj.poziom - 1] * 0.05)
    return `Ta pensja (${zl(pensja)}/kolejkę) rozwali budżet. Najpierw zwiększ wpływy albo sprzedaj kogoś.`;
  const poziomZaw = s.kluby[z.klubId].poziom;
  if (moj.poziom > poziomZaw && z.morale > 60 && !szansa(0.5))
    return `${imieINazwisko(z)} jest zadowolony i mimo klauzuli nie chce schodzić niżej.`;
  const stary = s.kluby[z.klubId];
  stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, stary.nazwa, moj.nazwa, "klauzula", z.klauzula);
  stary.kasa += z.klauzula;
  wyplacOdsprzedaz(s, z, z.klauzula, stary.id, moj.id); // sell-on liczy się także od kwoty odstępnego
  moj.kasa -= koszt;
  z.klubId = moj.id; z.pensja = pensja; z.kontraktTyp = kontraktTyp(moj.poziom); z.kontraktDo = koniecUmowy(s, dlug, z.wiek);
  const kwota = z.klauzula; delete z.klauzula; // nowy klub negocjuje własne warunki — stara klauzula znika
  premieUmowyBezNegocjacji(s, z, moj); // P67: premie i zapisy z oczekiwań zawodnika (jak w negocjacjach i umowach AI)
  if (!z.agent && maAgenta(moj.poziom)) z.agent = losujAgenta(moj.poziom);
  moj.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, moj.nazwa);
  nadajNumerNowemu(s, moj, z);
  wiadomosc(s, `💸 Aktywowano klauzulę wykupu ${imieINazwisko(z)} (${zl(kwota)}) — dołącza ${zKlubem(stary.nazwa)}, pensja ${zl(pensja)}/kolejkę.`);
  return null;
}

/** Przedłużenie kontraktu — zawodnik żąda (zwykle wyższej) pensji; chroni przed odejściem za darmo. */
export function przedluzKontrakt(s: StanGry, zawodnikId: string): string | null {
  const moj = s.kluby[s.mojKlub];
  const z = s.zawodnicy[zawodnikId];
  if (z.klubId !== moj.id) return "To nie jest Twój zawodnik.";
  if (z.macierzysty) return `${z.nazwisko} jest u Was tylko na wypożyczeniu — kontrakt przedłuża klub macierzysty.`;
  if (z.przyszlyKlub && z.przyszlyKlub.klubId !== moj.id) return `${z.nazwisko} podpisał już umowę wstępną z innym klubem — latem odejdzie za darmo.`; // P72
  const nowaPensja = zadaniePlacowe(s, z, moj.poziom);
  const premia = premiaPodpisu(nowaPensja);
  const dlug = dlugoscKontraktu(moj.poziom, false, z.wiek);
  const prowizja = z.agent ? prowizjaAgenta(nowaPensja, dlug, { agent: z.agent, wiek: z.wiek, kontraktTyp: kontraktTyp(moj.poziom) }) : 0;
  if (moj.kasa < premia + prowizja) return `Brakuje na premię za podpis${prowizja ? " i prowizję agenta" : ""} (${zl(premia + prowizja)}).`;
  if (bilansKolejki(s, nowaPensja - z.pensja).bilans < -SPONSOR_SEZON[moj.poziom - 1] * 0.05)
    return `Nowa pensja (${zl(nowaPensja)}/kolejkę) rozwali budżet.`;
  moj.kasa -= premia + prowizja;
  z.pensja = nowaPensja;
  z.kontraktDo = koniecUmowy(s, dlug, z.wiek); // nowa umowa od teraz (maks. 5 lat, U-18: 3 — FIFA art. 18)
  z.kontraktOd = s.sezon;
  // #3 Jednostronna opcja przedłużenia (o rok) — tylko w umowie zawodowej i gdy łączny czas nie przekroczy 5 lat
  if (z.kontraktTyp === "zawodowy" && z.wiek >= 18 && z.kontraktDo - s.sezon <= 3 && z.wiek <= 27) z.opcjaKlubu = 1; else z.opcjaKlubu = undefined;
  // Bonus lojalnościowy: przedłużenie poprawia morale (zwłaszcza młodych i chcących zostać).
  z.morale = Math.min(100, z.morale + (z.wiek <= 23 ? 10 : 7));
  z.prosiOTransfer = false;
  wiadomosc(s, `Przedłużono kontrakt ${zZe(narzOsoby(z))} do ${z.kontraktDo} (pensja ${zl(nowaPensja)}, premia ${zl(premia)}${prowizja ? `, prowizja agenta ${zl(prowizja)}` : ""}). Zawodnik zadowolony z zaufania.`);
  return null;
}

export function przyjmijOferte(s: StanGry, idx: number): string | null {
  const o = s.oferty[idx];
  if (!o) return "Oferta wygasła.";
  if (o.typ === "wypozyczenie") return przyjmijWypozyczenie(s, idx);
  const moj = s.kluby[s.mojKlub];
  if (moj.zawodnicy.length <= 14) return "Za mała kadra, żeby sprzedawać (min 14).";
  const z = s.zawodnicy[o.zawodnikId];
  if (!z || z.klubId !== moj.id || !moj.zawodnicy.includes(z.id)) { s.oferty.splice(idx, 1); return "Oferta nieaktualna — zawodnik nie jest już w Twoim klubie."; }
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte — sprzedaż możliwa w następnym oknie.";
  if (z.macierzysty) return `${z.nazwisko} jest u Was na wypożyczeniu — nie możesz go sprzedać.`;
  if (z.przyszlyKlub) return `${z.nazwisko} podpisał już umowę wstępną z innym klubem — latem odejdzie za darmo, sprzedać go już nie można.`; // 2.1.28
  { const bp = blokadaOdejsciaPolaka(s, moj.id, z); if (bp) return `⛔ ${bp} Najpierw pozyskaj innego zawodnika z polskim obywatelstwem.`; } // B3: VIII/124 § 35 ust. 8 — jak kluby AI
  const ulubiony = ulubieniecTrybun(s, z, moj.id); // wychowanek-ulubieniec → sprzedaż rozgniewa trybuny
  const kupiec = s.kluby[o.klubId];
  if (!kupiec) { s.oferty.splice(idx, 1); return "Oferta nieaktualna — klub kupujący nie istnieje (oferty zagraniczne obsługuje rynek)."; }
  if (s.kapitan === z.id) s.kapitan = null;
  moj.zawodnicy = moj.zawodnicy.filter((x) => x !== z.id);
  kupiec.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, kupiec.nazwa); zapiszTransfer(s, z, moj.nazwa, kupiec.nazwa, "kupno", o.kwota);
  z.klubId = kupiec.id;
  z.kontraktTyp = kontraktTyp(kupiec.poziom);
  z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(kupiec.poziom, false, z.wiek), z.wiek);
  z.pensja = Math.max(z.pensja, pensjaDla(z.umiej, kupiec.poziom, s)); delete z.wystawiony; // SIL-033: pensja na szczebel kupca
  moj.kasa += o.kwota;
  kupiec.kasa -= o.kwota;
  wyplacOdsprzedaz(s, z, o.kwota, moj.id, kupiec.id); // klauzula odsprzedaży dla poprzedniego klubu, jeśli była
  // Sprzedając wychowanka, klub zostawia sobie 15% z jego PRZYSZŁEJ odsprzedaży — wraca do kasy, gdy zabłyśnie gdzie indziej.
  if (z.wychowanek === moj.nazwa && !z.odsprzedaz) {
    z.odsprzedaz = { klubId: moj.id, proc: 15 };
    wiadomosc(s, `📄 W umowie zastrzegliście 15% od przyszłej odsprzedaży wychowanka ${imieINazwisko(z)} — jeśli pójdzie dalej, część kwoty wróci do klubu.`);
  }
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id);
  s.oferty = s.oferty.filter((x) => x.zawodnikId !== z.id);
  uzupelnijSkladPoOdejsciu(s); // SIL-017: bez ponownego losowania nieobecności i zdarzeń przedmeczowych
  wiadomosc(s, `Sprzedano ${bierOsoby(z)} do ${dopKlubu(kupiec.nazwa)} za ${zl(o.kwota)}.`);
  if (ulubiony) {
    const spadek = Math.round(7 + Math.max(0, z.umiej - zakresUmiej(moj.poziom)[0]) * 0.6);
    s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - spadek);
    wiadomosc(s, `😡 Kibice wściekli: sprzedałeś wychowanka ${imieINazwisko(z)}! Trybuny czują się zdradzone — zaufanie −${spadek}.`);
  }
  return null;
}

/** `porozumienie` — odprawa uzgodniona przy rozwiązaniu za porozumieniem stron (płatna od razu, bez roszczenia z art. 17). */
export function zwolnijZawodnika(s: StanGry, zawodnikId: string, porozumienie?: number): string | null {
  const moj = s.kluby[s.mojKlub];
  // Junior z akademii (poza kadrą pierwszej drużyny): rozwiązanie umowy szkoleniowej / deklaracji — zwalnia miejsce w akademii.
  if ((moj.juniorzy ?? []).includes(zawodnikId) && !moj.zawodnicy.includes(zawodnikId)) {
    const zj = s.zawodnicy[zawodnikId]; if (!zj) return "Brak zawodnika.";
    moj.juniorzy = (moj.juniorzy ?? []).filter((x) => x !== zawodnikId);
    zapiszTransfer(s, zj, moj.nazwa, undefined, "rozwiazanie");
    zj.klubId = null; zj.kontraktDo = s.sezon; zj.juniorMacierzysty = undefined;
    if (!s.wolni.includes(zj.id)) s.wolni.push(zj.id);
    wiadomosc(s, `🎓 ${imieINazwisko(zj)} (${zj.wiek} l.) opuszcza akademię — ${zj.wiek < 18 ? "rodzice odebrali kartę zawodnika (zgoda opiekunów), może dołączyć do innej szkółki" : "otrzymał kartę na wolny transfer"}. Miejsc w akademii: ${(moj.juniorzy ?? []).length}.`);
    return null;
  }
  if (moj.zawodnicy.length <= 14) return "Za mała kadra (min 14).";
  const z = s.zawodnicy[zawodnikId];
  if (z.macierzysty) return `${z.nazwisko} jest u Was na wypożyczeniu — wraca do klubu macierzystego po sezonie.`;
  { const bp = blokadaOdejsciaPolaka(s, moj.id, z); if (bp) return `⛔ ${bp} Najpierw pozyskaj innego zawodnika z polskim obywatelstwem.`; } // B3: VIII/124 § 35 ust. 8 — jak kluby AI
  if (s.kapitan === zawodnikId) s.kapitan = null;
  // P73: rozwiązanie przez klub bez uzasadnionej przyczyny — zawodnikowi należy się pozostała wartość umowy, pomniejszona
  // o zarobki w nowym klubie (RSTP art. 17 ust. 1 pkt ii); wypłata po decyzji izby (kontrakty/odszkodowanie.ts). Amator — bez.
  if (porozumienie != null && moj.kasa < porozumienie) return `Brakuje na odprawę (${zl(porozumienie)}).`;
  if (porozumienie) moj.kasa -= porozumienie;
  const odprawa = porozumienie != null ? 0 : zglosOdszkodowanie(s, z, moj.id, false);
  { const o = wpisKarieryOtwarty(z); if (o) { naliczSezonDoKariery(z); o.do = s.sezon; } } // zamknij etap kariery
  moj.zawodnicy = moj.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, moj.nazwa, undefined, "rozwiazanie");
  z.klubId = null;
  z.kontraktDo = s.sezon;
  s.wolni.push(z.id);
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id);
  uzupelnijSkladPoOdejsciu(s); // SIL-017
  wiadomosc(s, `Rozwiązano umowę ${zZe(narzOsoby(z))}${odprawa ? ` (odszkodowanie do ${zl(odprawa)} — pozostała wartość umowy, pomniejszona o zarobki w nowym klubie; zasądzi izba)` : ""}. Jest teraz wolnym zawodnikiem.`);
  return null;
}

export function przejmijKlub(s: StanGry, klubId: string) {
  const stary = s.mojKlub;
  rozpocznijKariere(s, klubId);
  try { poZmianieKlubuGracza(s, stary, klubId); } catch (e) { if (typeof console !== "undefined") console.warn("karuzelaTrenerska:", e); } // punkt 43: wakat w starym klubie, trener AI nowego na rynek, koniec przerwy
}

/** Przyjęcie oferty pracy od innego klubu (gdy masz dobre wyniki) — przenosisz się i zaczynasz nowy rozdział. */
export function przyjmijOferteTrenera(s: StanGry, idx: number): string | null {
  return przyjmijOferteTr(s, idx);
}

/** Kluby bez trenera, które możesz objąć — zakres poziomów zależny od reputacji (tytuły/awanse). */
export function wolneKlubyDlaZwolnionego(s: StanGry): string[] {
  const bazowy = s.kluby[s.mojKlub].poziom;
  const dorobek = (s.trenerKariera ?? []).reduce((a, w) => a + w.tytuly + w.awanse, 0);
  // Po wygaśnięciu kontraktu (odszedłeś z podniesioną głową) albo z dorobkiem — można mierzyć wyżej.
  const gora = s.powodWolny === "wygasl" || dorobek > 0 ? 1 : 0;
  const odP = Math.max(1, bazowy - gora);
  const doP = Math.min(s.ligi.length, bazowy + 2); // niżej zawsze chętnie Cię wezmą
  const lista: string[] = [];
  for (let p = odP; p <= doP; p++) {
    // SIL-065: bez zespołów rezerw i klubów spoza gry; pierwszeństwo dla klubów w dolnej połowie tabeli (tam zmienia się trenerów)
    const ok = (id: string) => { const k = s.kluby[id]; return !!k && id !== s.mojKlub && !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga && !k.wycofany; };
    const tab = tabelaLigi(s, s.ligi[p - 1]).map((w) => w.klubId).filter(ok);
    const hz = (id: string) => { let h = s.sezon * 131 + s.kolejka; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }; // stała kolejność w obrębie kolejki (funkcja wołana przy renderze)
    const mies = (a: string[]) => [...a].sort((x, y) => hz(x) - hz(y));
    const dol = mies(tab.slice(Math.floor(tab.length / 2))), gor = mies(tab.slice(0, Math.floor(tab.length / 2)));
    for (const id of [...dol, ...gor].slice(0, 5)) lista.push(id);
  }
  return lista;
}


// ——— Twoje baraże jako prawdziwe mecze (na żywo albo symulacja) — zgodnie z rozstawieniem PZPN ———
// Po ostatniej kolejce gra sprawdza, czy Twój klub jest w strefie barażowej. Pary jak w `baraz()`: najlepszy ↔ najgorszy
// w strefie, mecz u wyżej sklasyfikowanego, zwycięzcy grają dalej (finał u lepiej rozstawionego). Pozostałe pary są
// rozgrywane od razu (symulacja z dogrywką i karnymi), więc rywala w finale znasz po swoim półfinale.
export function przygotujBarazeGracza(s: StanGry) {
  const juz = s.barazeGracza?.sezon === s.sezon; const przed = juz ? null : new Set(s.wiadomosci);
  przygotujBarazeGraczaW(s);
  // R101: bez licencji na wyższy szczebel klub nie przystępuje do baraży o awans (miejsce w barażach bierze kolejna drużyna)
  const b = s.barazeGracza;
  if (!juz && b?.sezon === s.sezon && b.kontekst === "awans" && brakLicencjiNaAwans(s) && b.mecze.some((m) => m.dom === s.mojKlub || m.gosc === s.mojKlub)) {
    b.mecze = []; b.koniec = true;
    if (przed) s.wiadomosci = s.wiadomosci.filter((w) => przed.has(w) || !w.tekst.startsWith("⚔️")); // sesja 2: bez zaproszenia „Zagraj na żywo” do baraży, do których klub nie przystępuje
    wiadomosc(s, `⛔ Brak licencji na wyższy szczebel — ${s.kluby[s.mojKlub].nazwa} nie przystępuje do baraży o awans (regulamin rozgrywek).`);
  }
}
function przygotujBarazeGraczaW(s: StanGry) {
  const k = s.kluby[s.mojKlub]; if (!k || s.barazeGracza?.sezon === s.sezon) return;
  const p = k.poziom; const tab = (lv: number) => (s.ligi[lv - 1] ? tabelaLigi(s, s.ligi[lv - 1]).map((w) => w.klubId) : []);
  if (przygotujBarazePZPN(s, p, tab)) return;
  let pula: string[] = [], kontekst: "awans" | "utrzymanie" = "awans", nazwa = "";
  if (p >= 2) { // baraż o awans: moja liga = dolna, wyższa liga = poziom p-1
    const i = p - 2, n = s.wymiana[i] ?? 0; const dolna = tab(p);
    const dolnaE = dolna.filter((id) => { const kk = s.kluby[id]; return !(kk.rezerwaDla && (wyzszeZespoly(s, id).some((w) => (i + 1) <= (s.kluby[w]?.poziom ?? 99)) || i + 1 <= 2)); });
    const regZ = regulaGranicy(s, i); // granice wojewódzkie: format wg regulaminu ZPN/podokręgu
    if (regZ) {
      const bz = regZ.baraz;
      // grywalny jest baraż wewnątrz Twojej grupy (np. mini-baraż 2.–5.); turnieje z innymi grupami i mecze z ligą wyżej rozgrywa symulacja
      if (bz && !bz.vsWyzsza && bz.uczestnikow <= bz.do - bz.od + 1) {
        const strefa = dolnaE.slice(bz.od - 1, bz.do).filter((id) => !dolnaE.slice(0, regZ.awans).includes(id));
        if (strefa.includes(s.mojKlub) && strefa.length >= 2) { pula = strefa; nazwa = `Baraże o awans do ${s.ligi[p - 2] ? dopLigi(s.ligi[p - 2].nazwa) : "wyższej ligi"} (${zpnSciezki(s.sciezka).skrot})`; }
      }
    } else {
      const { b } = regulyBarazy(i + 1, n);
      // [rozgrywki] jak nowySezonWlasciwy: kluby AI bez licencji (Ekstraklasa, 1. Liga) nie grają baraży — strefa przesuwa się w dół
      const dolnaL = b > 0 && i <= 1 ? dolnaE.filter((x) => x === s.mojKlub || !brakLicencjiNaAwansKlubu(s, x)) : dolnaE;
      if (b > 0 && dolnaL.length >= n + b) { const strefa = dolnaL.slice(n - b, n - b + 4 * b); if (strefa.includes(s.mojKlub)) { pula = strefa; nazwa = `Baraże o awans do ${s.ligi[p - 2] ? dopLigi(s.ligi[p - 2].nazwa) : "wyższej ligi"}`; } }
    }
  }
  if (!pula.length && p < s.ligi.length && !regulaGranicy(s, p - 1)) { // baraż o utrzymanie (np. II liga): drużyny tuż nad strefą bezpośredniego spadku
    const n = s.wymiana[p - 1] ?? 0; const { rb } = regulyBarazy(p, n);
    if (rb > 0) { const g = tab(p); const directDown = Math.max(0, n - rb); const strefa = g.slice(g.length - directDown - 2 * rb, g.length - directDown);
      if (strefa.includes(s.mojKlub)) { pula = strefa; kontekst = "utrzymanie"; nazwa = `Baraż o utrzymanie ${wLidze(s.ligi[p - 1].nazwa)}`; } }
  }
  if (!pula.length) return;
  const mecze: NonNullable<StanGry["barazeGracza"]>["mecze"] = [];
  const polowa = Math.floor(pula.length / 2);
  for (let i = 0; i < polowa; i++) mecze.push({ runda: pula.length > 2 ? "Półfinał baraży" : "Finał baraży", dom: pula[i], gosc: pula[pula.length - 1 - i] });
  s.barazeGracza = { sezon: s.sezon, kontekst, nazwa, mecze, dogrywka: dogrywkaWBarazu(s, kontekst === "awans" ? p - 1 : p) };
  if (pula.length > 2 && pula.length % 2 === 1) s.barazeGracza.wolnyLos = pula[polowa]; // SIL-041: nieparzysta pula — środkowa drużyna z wolnym losem do finału
  for (const m of mecze) if (m.dom !== s.mojKlub && m.gosc !== s.mojKlub) rozegrajBarazAI(s, m);
  if (s.barazeGracza.wolnyLos === s.mojKlub) utworzFinalBarazy(s, s.barazeGracza); // gracz z wolnym losem — od razu finał
  const moj = mecze.find((m) => m.dom === s.mojKlub || m.gosc === s.mojKlub)!;
  wiadomosc(s, `⚔️ ${nazwa}! ${moj.runda}: ${s.kluby[moj.dom].nazwa} — ${s.kluby[moj.gosc].nazwa} (${moj.dom === s.mojKlub ? "u siebie" : "na wyjeździe"}). Jeden mecz, przy remisie ${s.barazeGracza.dogrywka ? "dogrywka i rzuty karne" : "od razu rzuty karne (regulamin ZPN)"}. Zagraj na żywo z pulpitu albo zasymuluj.`);
}

/** Baraże w formacie PZPN 2026/27 dla Twojego klubu (granie na żywo): I etap wicemistrzów III ligi + dwumecz z II ligą,
 *  dwumecz 13./14. drużyny II ligi z III ligą, półfinał/finał wicemistrzów IV lig. Rywale z grup spoza symulacji to
 *  prawdziwe kluby z danych (dołączają do gry tylko na czas baraży, a przy awansie — na stałe). */
function przygotujBarazePZPN(s: StanGry, p: number, tab: (lv: number) => string[]): boolean {
  const moj = s.mojKlub;
  const bezRez = (lista: string[], doPoziomu: number) => lista.filter((id) => { const kk = s.kluby[id]; return !(kk.rezerwaDla && (doPoziomu <= (s.kluby[kk.rezerwaDla]?.poziom ?? 99) || doPoziomu <= 2)); });
  const tymczasowy = (id: string | null) => { if (id) s.kluby[id].pozaPiramida = true; return id; };
  // wicemistrz grupy III ligi → I etap
  if (p === 4 && /3\.? ?Liga|III liga/i.test(s.ligi[3]?.nazwa ?? "") && bezRez(tab(4), 3)[1] === moj) {
    const r = tymczasowy(klubZGrupy(s, rodzenstwo(s.ligi[2].nazwa, s.ligi[3].nazwa), 4)); if (!r) return false;
    const [dom, gosc] = szansa(0.5) ? [moj, r] : [r, moj];
    s.barazeGracza = { sezon: s.sezon, kontekst: "awans", nazwa: "Baraże o II ligę (PZPN)", format: "IIiIII", rola: "III", tymczasowi: [r], dogrywka: true, mecze: [{ runda: "I etap", dom, gosc }] };
    wiadomosc(s, `⚔️ Wicemistrzostwo grupy = baraże o II ligę! I etap (losowanie): ${s.kluby[dom].nazwa} — ${s.kluby[gosc].nazwa} (wicemistrz innej grupy III ligi). Jeden mecz, przy remisie dogrywka i karne. Zwycięzca gra dwumecz z 13. albo 14. drużyną II ligi.`);
    return true;
  }
  // 13./14. miejsce w II lidze → dwumecz z wicemistrzem III ligi (pierwszy mecz u rywala)
  const t3 = tab(3);
  if (p === 3 && /2\.? ?Liga|II liga/i.test(s.ligi[2]?.nazwa ?? "") && t3.length >= 16 && (t3[t3.length - 6] === moj || t3[t3.length - 5] === moj)) {
    const r = tymczasowy(klubZGrupy(s, rodzenstwo(s.ligi[2].nazwa, s.ligi[3].nazwa), 4)); if (!r) return false;
    s.barazeGracza = { sezon: s.sezon, kontekst: "utrzymanie", nazwa: "Baraż o utrzymanie w II lidze (dwumecz)", format: "IIiIII", rola: "II", tymczasowi: [r], dogrywka: true,
      mecze: [{ runda: "1. mecz", dom: r, gosc: moj, noga: 1 }, { runda: "Rewanż", dom: moj, gosc: r, noga: 2 }] };
    wiadomosc(s, `⚔️ ${t3.indexOf(moj) + 1}. miejsce = baraż o utrzymanie! Dwumecz ${zKlubem(s.kluby[r].nazwa)} (zwycięzca I etapu baraży III ligi). Pierwszy mecz na wyjeździe, rewanż u siebie; przy remisie w dwumeczu dogrywka i karne.`);
    return true;
  }
  // wicemistrz IV ligi → półfinał baraży wicemistrzów IV lig grupy III ligi
  if (p === 5 && /3\.? ?Liga|III liga/i.test(s.ligi[3]?.nazwa ?? "") && bezRez(tab(5), 4)[1] === moj) {
    const mojeWoj = wojLigi(s.ligi[4].nazwa)?.[0];
    const inne = (wojLigi(s.ligi[3].nazwa) ?? []).filter((w) => w !== mojeWoj);
    const w = inne[losInt(0, Math.max(0, inne.length - 1))]; if (!w) return false;
    const zr: string[] = []; for (const g of rodzenstwo(s.ligi[3].nazwa, s.ligi[4].nazwa)) if ((wojLigi(g) ?? []).includes(w as never)) zr.push(g);
    const r = tymczasowy(klubZWojewodztwa(s, w, 5, zr)); if (!r) return false;
    const [dom, gosc] = szansa(0.5) ? [moj, r] : [r, moj];
    s.barazeGracza = { sezon: s.sezon, kontekst: "awans", nazwa: "Baraże o III ligę (wicemistrzowie IV lig)", format: "IIIiIV", rola: "IV", tymczasowi: [r], dogrywka: dogrywkaWBarazu(s, 4), mecze: [{ runda: "Półfinał", dom, gosc }] };
    wiadomosc(s, `⚔️ Wicemistrzostwo IV ligi = baraże o III ligę! Półfinał (losowanie): ${s.kluby[dom].nazwa} — ${s.kluby[gosc].nazwa} (wicemistrz IV ligi, woj. ${w}). Zwycięzca finału awansuje do III ligi.`);
    return true;
  }
  return false;
}
function rozegrajBarazAI(s: StanGry, m: { dom: string; gosc: string; wynik?: string; zwyc?: string }) {
  const r = rozstrzygnij(silaKlubu(s, m.dom), silaKlubu(s, m.gosc), { dogrywka: s.barazeGracza?.dogrywka ?? true });
  m.wynik = r.tekst; m.zwyc = r.zwyciezca === "dom" ? m.dom : m.gosc;
}
/** Najbliższy Twój mecz barażowy do rozegrania. */
export function barazDoRozegrania(s: StanGry) {
  const b = s.barazeGracza; if (!b || b.sezon !== s.sezon) return null;
  return b.mecze.find((m) => !m.zwyc && !m.rozegrany && (m.dom === s.mojKlub || m.gosc === s.mojKlub)) ?? null;
}
/** Zapis wyniku Twojego meczu barażowego (z meczu na żywo albo symulacji) i ewentualne utworzenie finału. */
export function zapiszBaraz(s: StanGry, gd: number, gg: number, dogrywka: boolean, karne?: [number, number]) {
  const b = s.barazeGracza, m = barazDoRozegrania(s); if (!b || !m) return;
  if (b.format) { zapiszBarazPZPN(s, b, m, gd, gg, dogrywka, karne); return; }
  m.wynik = opisWyniku(gd, gg, dogrywka, karne);
  m.zwyc = karne ? (karne[0] > karne[1] ? m.dom : m.gosc) : gd > gg ? m.dom : m.gosc;
  const wygral = m.zwyc === s.mojKlub;
  wiadomosc(s, `${wygral ? "🎉" : "💔"} ${m.runda}: ${s.kluby[m.dom].nazwa} ${m.wynik} ${s.kluby[m.gosc].nazwa}${wygral ? (m.runda === "Finał baraży" ? (b.kontekst === "awans" ? " — AWANS!" : " — UTRZYMANIE!") : " — gracie dalej!") : (b.kontekst === "awans" ? " — koniec marzeń o awansie." : " — spadek.")}`);
  // runda zakończona → finał (zwycięzcy w kolejności par; gospodarzem lepiej rozstawiony)
  const runda = b.mecze.filter((x) => x.runda === m.runda);
  if (m.runda === "Półfinał baraży") utworzFinalBarazy(s, b);
}
/** Finał baraży po półfinałach (zwycięzcy + ewentualny wolny los); gospodarz — drużyna wyżej w tabeli. */
function utworzFinalBarazy(s: StanGry, b: NonNullable<StanGry["barazeGracza"]>) {
  const runda = b.mecze.filter((x) => x.runda === "Półfinał baraży");
  if (runda.every((x) => x.zwyc)) {
    const tabM = tabelaLigi(s, s.ligi[s.kluby[s.mojKlub].poziom - 1]).map((w) => w.klubId);
    const zw = [...runda.map((x) => x.zwyc!), ...(b.wolnyLos ? [b.wolnyLos] : [])].sort((a, b) => tabM.indexOf(a) - tabM.indexOf(b)); // gospodarz finału: wyżej w tabeli
    if (zw.length >= 2 && !b.mecze.some((x) => x.runda === "Finał baraży")) {
      const fin = { runda: "Finał baraży", dom: zw[0], gosc: zw[1] } as { runda: string; dom: string; gosc: string; wynik?: string; zwyc?: string };
      b.mecze.push(fin);
      if (fin.dom !== s.mojKlub && fin.gosc !== s.mojKlub) rozegrajBarazAI(s, fin);
      else wiadomosc(s, `⚔️ Finał baraży: ${s.kluby[fin.dom].nazwa} — ${s.kluby[fin.gosc].nazwa} (${fin.dom === s.mojKlub ? "u siebie" : "na wyjeździe"}).`);
    }
  }
}
type MeczBG = NonNullable<StanGry["barazeGracza"]>["mecze"][number];
/** Zapis meczu baraży w formacie PZPN (jednomeczowe etapy i dwumecze) + kolejne etapy drabinki. */
function zapiszBarazPZPN(s: StanGry, b: NonNullable<StanGry["barazeGracza"]>, m: MeczBG, gd: number, gg: number, dogrywka: boolean, karne?: [number, number]) {
  const moj = s.mojKlub, N = (id: string) => s.kluby[id].nazwa;
  m.gd = gd; m.gg = gg; m.wynik = opisWyniku(gd, gg, dogrywka, karne); m.rozegrany = true;
  if (m.noga === 1) { wiadomosc(s, `⚽ ${b.nazwa} — 1. mecz: ${N(m.dom)} ${m.wynik} ${N(m.gosc)}. Rozstrzygnięcie w rewanżu.`); return; }
  if (m.noga === 2) {
    const n1 = b.mecze.find((x) => x.noga === 1)!; const sd = gd + (n1.gg ?? 0), sg = gg + (n1.gd ?? 0);
    if (sd === sg && !karne) { // SIL-042: remis w dwumeczu bez podanej serii — rzuty karne (bramki na wyjeździe nie decydują)
      const sk = seriaKarnych(silaKlubu(s, m.dom), silaKlubu(s, m.gosc)); karne = [sk.d.filter(Boolean).length, sk.g.filter(Boolean).length];
      m.wynik = opisWyniku(gd, gg, dogrywka, karne);
    }
    m.zwyc = karne ? (karne[0] > karne[1] ? m.dom : m.gosc) : sd > sg ? m.dom : m.gosc;
    const wygral = m.zwyc === moj;
    wiadomosc(s, `${wygral ? "🎉" : "💔"} Rewanż: ${N(m.dom)} ${m.wynik} ${N(m.gosc)} — dwumecz ${sd}:${sg}${karne ? " (karne)" : ""}. ${wygral ? (b.rola === "II" ? "UTRZYMANIE w II lidze!" : "AWANS do II ligi!") : (b.rola === "II" ? "Spadek do III ligi." : "Koniec marzeń o II lidze.")}`);
    b.koniec = true; return;
  }
  m.zwyc = karne ? (karne[0] > karne[1] ? m.dom : m.gosc) : gd > gg ? m.dom : m.gosc;
  const wygral = m.zwyc === moj;
  if (b.format === "IIiIII" && m.runda === "I etap") {
    if (!wygral) { wiadomosc(s, `💔 Baraże o II ligę — I etap: ${N(m.dom)} ${m.wynik} ${N(m.gosc)}. Koniec marzeń o awansie.`); b.koniec = true; return; }
    const t3 = tabelaLigi(s, s.ligi[2]).map((w) => w.klubId); const g = szansa(0.5) ? t3[t3.length - 6] : t3[t3.length - 5];
    b.rywalII = g;
    b.mecze.push({ runda: "II etap — 1. mecz", dom: moj, gosc: g, noga: 1 }, { runda: "II etap — rewanż", dom: g, gosc: moj, noga: 2 });
    wiadomosc(s, `🎉 I etap wygrany (${m.wynik})! Losowanie II etapu: dwumecz z ${N(g)} (${t3.indexOf(g) + 1}. miejsce w II lidze). Pierwszy mecz u Was, rewanż na wyjeździe.`);
    return;
  }
  if (b.format === "IIIiIV" && m.runda === "Półfinał") {
    if (!wygral) { wiadomosc(s, `💔 Baraże o III ligę — półfinał: ${N(m.dom)} ${m.wynik} ${N(m.gosc)}. Koniec marzeń o awansie.`); b.koniec = true; return; }
    const mojeWoj = wojLigi(s.ligi[4].nazwa)?.[0]; const rywalSF = m.dom === moj ? m.gosc : m.dom;
    const inne = (wojLigi(s.ligi[3].nazwa) ?? []).filter((w) => w !== mojeWoj && w !== wojKlubu(s.kluby[rywalSF]));
    const w = inne[losInt(0, Math.max(0, inne.length - 1))];
    const zr: string[] = []; if (w) for (const g of rodzenstwo(s.ligi[3].nazwa, s.ligi[4].nazwa)) if ((wojLigi(g) ?? []).includes(w as never)) zr.push(g);
    const r = w ? klubZWojewodztwa(s, w, 5, zr) : null;
    if (!r) { m.zwyc = moj; b.mecze.push({ runda: "Finał", dom: moj, gosc: rywalSF, zwyc: moj, wynik: "wolny los", rozegrany: true }); b.koniec = true; return; }
    s.kluby[r].pozaPiramida = true; (b.tymczasowi ??= []).push(r);
    const [dom, gosc] = szansa(0.5) ? [moj, r] : [r, moj];
    b.mecze.push({ runda: "Finał", dom, gosc });
    wiadomosc(s, `🎉 Półfinał wygrany (${m.wynik})! Finał baraży o III ligę (losowanie gospodarza): ${N(dom)} — ${N(gosc)}.`);
    return;
  }
  if (b.format === "IIIiIV" && m.runda === "Finał") {
    wiadomosc(s, wygral ? `🎉 Finał baraży: ${N(m.dom)} ${m.wynik} ${N(m.gosc)} — AWANS do III ligi!` : `💔 Finał baraży: ${N(m.dom)} ${m.wynik} ${N(m.gosc)} — tym razem bez awansu.`);
    b.koniec = true;
  }
}

/** Symulacja Twojego meczu barażowego (90' → dogrywka → karne). */
export function symulujBarazGracza(s: StanGry) {
  const m = barazDoRozegrania(s); if (!m) return;
  if (m.noga === 1) { const r = rozstrzygnij(silaKlubu(s, m.dom), silaKlubu(s, m.gosc), { dogrywka: false, wymagaZwyciezcy: false }); zapiszBaraz(s, r.gd, r.gg, false); return; }
  if (m.noga === 2) { const n1 = s.barazeGracza!.mecze.find((x) => x.noga === 1)!; const r = rozstrzygnij(silaKlubu(s, m.dom), silaKlubu(s, m.gosc), { dogrywka: true, startD: n1.gg ?? 0, startG: n1.gd ?? 0 }); zapiszBaraz(s, r.gd, r.gg, r.dogrywka, r.karne); return; }
  const r = rozstrzygnij(silaKlubu(s, m.dom), silaKlubu(s, m.gosc), { dogrywka: s.barazeGracza?.dogrywka ?? true });
  zapiszBaraz(s, r.gd, r.gg, r.dogrywka, r.karne);
}
