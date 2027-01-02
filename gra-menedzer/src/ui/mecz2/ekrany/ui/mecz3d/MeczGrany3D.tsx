// KOPIA dla nowego meczu — powstaje z src/ui/mecz3d/MeczGrany3D.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// Nowy mecz 3D z grą (sesja 4, etap B planu: kroki 9–14) — scena na nowym fundamencie:
//  • wynik każdej minuty z silnika (engine/meczNaZywo przez ui/mecz3d/most), rozgrywany fizyką i AI rdzenia (ui/mecz3d/rdzen),
//  • kamera TV z reżysera (rdzen/rezyser): wysoko z boku z wyprzedzeniem, pod polem karnym ujęcie z bramką na dole kadru,
//  • HUD (hud/Hud.tsx): tabelka wyniku z napisami, joystick + 3 przyciski kontekstowe, znacznik sterowanego, mini-mapa,
//  • stadion, murawa (koszenie), bandy LED i postacie — istniejące moduły sceny (stadion3d, zawodnik3d / pilkarzModel —
//    model i tekstury postaci należą do agenta 4K, tu używane przez jego API),
//  • fabryka renderera WebGPU → WebGL2 i regulator jakości (ui/mecz3d/wydajnosc) z dopiskiem w liczniku klatek.
// Przycisk = decyzja silnika („mecz z oczu zawodnika”: wybierzDecyzje) — rozstrzygnięcie zostaje w silniku (jeden organizm).
import { pora, oddechKroku } from "../../../silnik/obraz/szybkieWczytanie";
import { kartaKompresji, skompresuj, skompresujZdjecia } from "../../../../jakosc4k/kompresjaNaKarcie";
import { relacjaKlubow } from "../../../../../engine/kibiceRelacje/siec";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as THREE from "three";
import type { MeczLive } from "../../../../../engine/meczNaZywo";
import { przerwa as przerwaMeczu, wybierzDecyzje } from "../../../../../engine/meczNaZywo";
import type { Decyzja } from "../../../../../engine/silnikSymulacja/decyzje";
import { stanBelki } from "../../../../../engine/realizmMeczu/oprawaRozgrywek";
import type { StanGry } from "../../../../../engine/types";
import { barwyKlubu } from "../../../../../data/barwy";
import { HERBY } from "../../../../../data/herby";
import { kluczHerbu } from "../../../../Herb";
import { uriObrazka } from "../../../../three/Konferencja3D";
import { utworzRenderer, type UchwytRenderera } from "../../../../three/renderer/utworzRenderer";
import { odswiezLicznikFps, ustawDopisekFps } from "../../../../three/renderer/licznikFps";
import { swiatla, zbudujStadion, ustawWymiaryBoiska, zuzycieMurawy } from "../../../../three/stadion3d";
import { mrozDachu } from "../../../../three/dachMroz";
import { zalobaMeczu } from "../../../../mecz3d/realiaMeczu";
import { przygotujUbiorStadionu } from "../../../../three/ubiorStadionuMeczu";
import { misaNocaTV, tlumTV } from "../../../../mecz3d/tlumTV";
import { podlozeZProfilu, wymiaryZProfilu } from "../../../../mecz3d/dyscyplinaSceny";
import { scalStatyczne } from "../../../../mecz3d/scalanieSiatek";
import { InercjaPozy, statInercji } from "../../../../mecz3d/ruch/inercja";
import { RODZAJE_KORKOW, type RodzajKorkow } from "../../../../three/korki3d";
import { opaskaKapitana3D, opaskaKapitana3DKroki, ochraniaczeLokci } from "../../../../three/wyglad3d2110";
import { ochraniaczeKolan } from "../../../../ubior3d";
import { kitLotnegoFP } from "../../../../futsalPlaza/strojeFP";
import { graWRekawicachFP } from "../../../../../engine/generatorKorkow/akcesoria";
import { ochraniaczeBramkarzaFP } from "../../../../../engine/futsalPlaza/stroje";
import { mostOprawyAktywny } from "../../../../transmisja/most3d";
import { pokazPlansze, warstwaPlanszAktywna } from "../../../../transmisja/plansze/kolejka";
/** Zdarzenia, które scena podpisuje także przy oprawie rozgrywek (PLAN_MECZ3D pkt 10; reszta — oprawa sesji 7). */
const NAPISY_SCENY_PRZY_OPRAWIE = new Set(["aut", "rozny", "wolny", "obok"]);
import { uriHerbuGenerowanego } from "../../../../herbGenSvg";
import { opaskaNaBoisku } from "../../../../../engine/kapitanowie";
import { opaskaHali, strojMeczu } from "../../../../naszywkiObraz"; // G41: opaska hali / plaży jak 11 × 11
import { barwyKibicowGosci } from "../../../../kibice/barwyKibicowGosci";
import { ubiorKadry } from "../../../../kibice/ubiorKadry";
import { przydzielParySwiata, ustawCzasSprzetu } from "../../../../../engine/generatorKorkow";
import { dzisiaj } from "../../../../../engine/dzien";
import { opcjeSedziegoZHakow, wywolajHakiSedziego, wywolajHakiSedziegoKroki, type KontekstSedziego, opcjeZHakow, saHakiZdarzen, wywolajHakiFazy, type FazaMeczu, wywolajHakiPostaci, wywolajHakiPostaciKroki, wywolajHakiZdarzen, zalozOtoczenie, type KontekstPostaci, type ZdarzenieHaka } from "../../../../mecz3d/haki";
import { aiSedziowFP, meczHali, odgrywaczFP, type HalaSceny, type MeczHali } from "../../../../mecz3d/mostFP";
import { BOISKO, BRAMKA, ustawDyscypline, wymiary11 } from "../../../../mecz3d/rdzen/stale";
import { budowaSceny, stanPlanera, wBezczynnosci } from "../../../../magazyn/planer";
import { krokTkaninSceny, podepnijTkaniny, przywrocTkaniny, stanTkanin, type SiatkaSceny } from "../../../../three/siatkaTkanina";
import type { MigawkaGrafu } from "../../../../mecz3d/rdzen/migawkaStanu";
/** Migawka całej sceny meczu (zapis krok po kroku, sesja 2): rdzeń (odgrywacz) + stan siatek-tkanin. */
export interface MigawkaSceny { wersja: 1; rdzen: MigawkaGrafu; tkaniny: ReturnType<typeof stanTkanin> }
import { korygujRece } from "../../../../mecz3d/ruch/korektaRak";
import { poraMeczu } from "../../../../mecz3d/poraMeczu";
import { nadajMinute, nadajZRdzenia } from "../../../../mecz3d/szynaZdarzen";
import { BuforPowtorki, nowaKlatka } from "../../../../mecz3d/powtorka";
import { CZAS_PLANSZY, dobiegPilki, kameraUjecia, nowyStanKamery, OdtwarzaczPowtorki, planPowtorki, type StanKamery } from "../../../../mecz3d/powtorkaKamery";
import "../../../../pilkaHerby"; // znaki rozgrywek i związku na piłce
import { LOGO_TARCZA } from "../../../../zasoby/logo";
import { NapisyKomentarza } from "../../../../komentarz3d/NapisyKomentarza";
import { NapisySpikera } from "../../../../spiker"; // 2.1.25: napisy powitania spikera w przedmeczu
import { useTrwaPrzedmecz, wyjscieWGrze } from "../../../../mecz3d/przedmecz/flaga";
import { powitanieSpikera } from "../../../../three/realizm3d/powitanieSpikera"; // 2.1.25: powitanie spikera — wspólne ze starą sceną
import { grajMotywPrzedmeczu } from "../../../../hymnPrzedmeczu"; // 2.1.25: motyw przedmeczowy — wspólny z ekranem „Rozpocznij mecz” // 2.1.25: jedna flaga „trwa przedmecz” (lekki plik, bez three.js)
import { dodajRekwizyty, type Rekwizyty } from "../../../../mecz3d/rekwizytySedziow";
import { gestStudia, maKlipStudia } from "../../../../three/sedziowie3d";
import { dresAsystenta } from "../../../../ubior3d";
import { dnaOsoby } from "../../../../../engine/dna";
import { parametryKlubowegoAsystenta3d, parametrySedziego3d, zKompletemSedziow } from "../../../../three/strojSedziego3d";
import { U_UBIOR, zimaUbioru } from "../../../../three/zasoby/ubiorKibicow";
/** 2.1.27 (G58): od tej temperatury tłum plaży w samych koszulkach (MODEL; silnik plaży: VI 20–30 °C, VII–VIII 24–36 °C) */
const LATO_TLUMU = 20;
import { dobierzStroje, pelnyWzor } from "../../../../strojeDane";
import { kolegiumZWoj } from "../../../../../engine/generatorSedziow/stroje";
import { zespolSedziowski3D } from "../../../../../engine/aiSedziow3d/zespol";
import { kontaktKlipu, ladujRuchStudio } from "../../../../three/ruchStudio";
import { pilkaWDloniach, ciecie as cieciePozy, nowaKlatka as nowaKlatkaCial, odslonKadr, plynnaKlatka, poCieciu, policzPoze, ruchZSilnika, kontaktyPilki, kartkaWDloni, tablicaWDloniach, usciskSedziego, wyprostuj } from "../../../silnik/obraz/cialo3d";
import { cieszynkaDo, dojazdPoGolu, OdtwarzaczGola, planGola, trescPlanszy, zSedzia } from "../../../silnik/obraz/odtwarzaczGola";
import { Przenikanie } from "../../../silnik/obraz/przenikanie";
import { RozmyteTlo } from "../../../silnik/obraz/rozmycieTla";
import { krokiList, krotszeListy } from "../../../silnik/obraz/krotszeListy";
import { mniejszeOko } from "../../../silnik/obraz/mniejszeOko";
import { kondycjaZnacznika, nadGlowa, pierscienSterowanego, przygasMape } from "../../../silnik/obraz/znacznik";
import { kameryMeczu, strzalkaPilki } from "../../../silnik/obraz/kameryGry";
import { PanelKamer } from "../../../silnik/obraz/PanelKamer";
import { emocja as emocjaTwarzy } from "../../../../three/zawodnik3d";
import { RealizacjaPowtorek, type ZleceniePowtorki } from "../../../silnik/obraz/powtorki";
import { kadrPrzerwy, type Przerwy } from "../../../silnik/przerwy";
import { PomocMedyczna } from "../../../silnik/obraz/pomocMedyczna";
import { Podpowiedzi } from "../../../silnik/obraz/podpowiedzi";
import { Ludzie3D } from "../../../silnik/obraz/ludzie3d";
import { Okienka } from "../../../silnik/obraz/Okienka";
import { PanelTreningu } from "../../../silnik/obraz/PanelTreningu";
import { podlaczStudio, ustawieniaStudia } from "../../../../three/tv/studio"; // Poprawka w obszarze sceny 3D (właściciel: sesja 4) — studio zrzutów sesji 7
import { gwizdek as gwizdekDz, startDzwieku, stopDzwieku } from "../../../../dzwiek/zgodnosc";
import { animuj, osobaBezKadry, stworzPostac, stworzPostacKroki, wyglad3D, type Postac } from "../../../../three/zawodnik3d";
import { oddech, poKolei, wKrokach } from "../../../silnik/obraz/szybkieWczytanie";
import { napisyProjektu } from "../../../../three/nadrukKoszulki"; // 2.3.0
import { malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy } from "../../../../three/wzorStroju";
import { kontrastKolorow } from "../../../../naszywkiWektorowe";
import type { ProjektTekstura } from "../../../../three/pilkarzModel";
import { ladujModele, statRigow, ustawOszczednosc } from "../../../../three/pilkarzModel";
import { modeleNaMecz } from "../../../../three/pilkarzModel";
import { ustawLodSceny, wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../three/lodKsztalt";
import { Zwalnianie } from "../../../../mecz3d/zwolnieniePostaci";
import { Miejsce } from "../../../silnik/obraz/porzadki";
import { porzuconaOsoba } from "../../../silnik/obraz/koniecSceny";
import { morfyPolowki } from "../../../../jakosc4k/pamiecKarty";
import { wspolneKsztalty } from "../../../../jakosc4k/morfyBezBuforow"; import { NaKarcie, nieOddawaj, wolnoOddawac } from "../../../../jakosc4k/naKarcie"; import { lekkaGlebiaCieni, ObrazyNaKarcie } from "../../../../jakosc4k/obrazyNaKarcie"; import { zapiszTeraz } from "../../../../stabilnosc/wznowienie";
import { zwolnijFryzury } from "../../../../three/wlosy/wlosyModelu";
import { stylGry } from "../../../../three/realizm3d/stylGry";
import { ulepszObraz } from "../../../../three/jakoscObrazu";
import { cienKontaktu, ustawCien } from "../../../../three/detaleBoiska";
import { bezPytanDoKarty, oszczedneCienie, przygotujKlatke, tanieMacierze } from "../../../silnik/obraz/oszczednosc";
import { cienieLamp, lampyObiektu } from "../../../silnik/obraz/cienieLamp";
import { cienZLzejszej, drobiazgiZDaleka } from "../../../silnik/obraz/lekkiCien";
import { rozgrzejOsobe, rozgrzewka } from "../../../silnik/obraz/rozgrzewka";
import { odRazu, poLudziach, wszyscyLudzie, wTleMeczu, zObiektu } from "../../../silnik/obraz/dobudowa";
import { odchudzScene } from "../../../silnik/obraz/szybkieWczytanie";
import { galazNaKarcie, zSiatkamiModelu, osobyNaKarcie } from "../../../silnik/obraz/naKarcie"; // Astra test-7: cień kontaktowy piłki (wspólny ze starą sceną)
import { oslonaPilki } from "../../../../three/mechanika/kontaktPrzyPilce"; // Astra test-7: osłona piłki przy prowadzeniu (wspólna ze starą sceną)
import { materialPilki } from "../../../../three/pilkaTekstura";
import { pilkaSceny } from "../../../silnik/obraz/pilkaSceny";
import { napisNaKoszulce } from "../../../../../engine/napisKoszulki";
import { pilkaDlaMeczu } from "../../../../../engine/pilki";
import { KartySkladu, odegrajKarty } from "../../../silnik/obraz/KartySkladu";
import { KompozytorTV } from "../../../../three/tv/kompozytorTV"; // grafika 4K, etap 1: jeden łańcuch obrazu (okluzja, blask, głębia ostrości, krzywa filmowa, korekta barw)
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { nieboDlaMeczu, otoczenieHdri, SILA_HDRI } from "../../../../three/zasoby/niebaHdri";
import { kluczMinuty, nastepnaMinuta, odgrywaczHali, odgrywaczMeczu, przedMinuta, wejscieMinuty, znani } from "../../../most2";
import { Rezyser, napisZdarzenia, type RodzajUjecia } from "../../../../mecz3d/rdzen/rezyser";
import { R as R_PILKI, krokPilki } from "../../../../mecz3d/rdzen/pilka";
import { ObrotPilki } from "../../../../mecz3d/obrotPilki";
import { SmugaPilki } from "../../../silnik/obraz/smugaPilki";
import { PilkaNaPiasku } from "../../../silnik/obraz/pilkaNaPiasku";
import { KropleObiektywu } from "../../../silnik/obraz/kropleObiektywu";
import { nawierzchnia } from "../../../../mecz3d/rdzen/stale";
import { odlegloscWolnego, ZASIEG_WOLNEGO, type Odgrywacz } from "../../../../mecz3d/rdzen/odgrywacz";
import { KLIP_GLOWKI, lotKlipuGlowki, przesuniecieGlowki } from "../../../../mecz3d/rdzen/glowka"; // pojedynek główkowy: klip z wyskokiem w czasie lotu piłki
import { bokMapyCieni, obnizkaPoAwariach, probkiMsaaEkranu, PROFILE, profilPoAwariach, profilWgGracza, RegulatorJakosci, wykryjProfil, type NazwaProfilu } from "../../../../mecz3d/wydajnosc"; import { ustawienieProfilu } from "../../../../jakosc4k/profil";
import { historiaRestartow } from "../../../../stabilnosc/czarnaSkrzynka";
import { miejsceNaScene3D, TELEFON_APPLE } from "../../../../obraz3d/renderer"; import { zajmijKarteMeczem } from "../../../../obraz3d/wstrzymanie";
import { Tabelka, skrotKlubu, type StanTabelki } from "../../../../mecz3d/hud/Hud";
import type { Akcja } from "../../../../mecz3d/hud/Sterowanie";
import { Galka, MiniMapa, PrzyciskiMeczu, Znacznik } from "../../../silnik/obraz/SterowanieMeczu";
import { sytuacjaPrzyciskow, type SytuacjaPrzyciskow } from "../../../silnik/obraz/przyciski";
import { scenaRusza, scenaZamknieta } from "../../../silnik/obraz/sprzatanie";
import { PowlokaPozioma } from "../../../../mecz3d/PowlokaPozioma";
import { klinKameryTV } from "../../../../three/klinKameryTV";
import { cienSlonca } from "../../../../mecz3d/cienSlonca";
import { doswietl, swiatloMeczu } from "../../../silnik/obraz/swiatloOdbite"; /* światło odbite od murawy i trybun na postaciach */
import { projektKadr as projektKadrHali } from "../../../silnik/obraz/edycjaKadr";
import { cienieSceny } from "../../../../three/tv/cienieMiekkie";
import { materialMurawy, ustawMurawe, wariantKoszenia } from "../../../../three/zasoby/murawa";
import { EkranSkladow, ekranSkladow, PostepObiektu } from "../../../silnik/obraz/EkranSkladow";
import { zywaNawierzchnia, type ZywaNawierzchnia } from "../../../../three/zywaNawierzchnia/zywaNawierzchnia"; // grafika 4K: trawa ugina się pod butem i piłką, ślady do końca meczu, cząstki
import { MUR_MAPA_ZASIEG } from "../../../../three/zasoby/murawaDane";
import { uStopy } from "../../../../three/tv/cienStop";
import { murawa4k } from "../../../../three/zasoby/murawa4k"; // grafika 4K: darń ze źdźbeł 3D (menu i podglądy — dotychczasowa murawa)
import { widokMurawy } from "../../../../../engine/murawa";
import { NAPIS_POMINIECIA, stylNapisuPominiecia } from "../../../../mecz3d/napisPominiecia";

/** Narzędzia (zrzuty, laboratorium wizualne): sama piłka bez gry (fizyka rdzenia) i stała kamera. */
/** próbki MSAA celu kompozytora przy gęstości pikseli < 2,5 (pomiar na profilu „slaby”: zrzuty.mjs --msaa) */
const PROBKI_MSAA = 4;
export interface NarzedziaSceny { /** żywa nawierzchnia (testy, pomiar, mop w hali) */ zywa?: ZywaNawierzchnia; /** narzędzia: zmiana szczebla jakości w trakcie meczu (0 minimalna … 4 „4K”) — test przełączania cieni jupiterów */ ustawSzczebel?: (n: number) => void; /** maszty z cieniem nocą (indeksy jupiterów) */ masztyCienia?: number[]; /** liczba podpiętych siatek-tkanin */ siatki?: number; /** pora sceny (diagnostyka) */ pora?: string; /** trwa powtórka: ujęcie */ powtorka?: string | null;
  /** pomiar (testy): gdy tablica — każda klatka dopisuje [nr klatki bufora, x, y, z piłki w obrazie, 1 = powtórka, 2 = dobieg do siatki (poza nagraniem), |przesunięcie osłony|] */ diagPilki?: [number, number, number, number, number, number][];
  /** MSAA celu kompozytora: wymuszona liczba próbek (pomiar), bieżąca (−1: bez kompozytora, antialias płótna) */ msaa?: number; probkiMsaa?: number; /** cel z MSAA niekompletny na tym sprzęcie — MSAA wyłączone na stałe */ msaaZepsute?: boolean;
  /** diagnostyka: kibice gości w sektorach stadionu („W:ile/n”) i liczba z meczu (m.sektorGosci) */ goscie?: { sektory: string[]; mecz: number; kolory?: [string, string] };
  /** pomiar: bajty bufora powtórki */ buforPowtorkiB?: number; /** pomiar: piłka w obrazie z klatki bufora `n` (jak w powtórce) */ obrazBufora?: (n: number) => number[] | null; /** postęp ujęcia powtórki / planszy 0..1 */ powtorkaU?: number; /** pomiar: piłka w obrazie powtórki (x, y, z), x bramki, klatka dobiegu (−1 — nagranie) */ powtorkaPilka?: number[];
  /** pomiar rozkładu kosztu klatki: składnik sceny wł./wył. (murawa, postacie, trybuny z kibicami, cienie) albo prosta murawa zastępcza */
  skladnik?: (nazwa: "murawa" | "postacie" | "trybuny" | "cienie" | "murawaProsta", wl: boolean) => number;
  /** diagnostyka obrazu: ścieżka renderera i czy działa kompozytor (bloom, korekta barwna, winieta) */ tryb?: string; kompozytor?: boolean; /** łańcuch obrazu: kalibracja i pomiar pamięci */ lancuch?: KompozytorTV;
  /** 0 = szeroki plan, 1 = zbliżenie (ekspozycja i blask zbliżeń) */ bliskosc?: number;
  /** strojenie ekspozycji zbliżeń (narzędzia) */ zblizenie?: typeof ZBLIZENIE;
  /** diagnostyka: ostatnia cieszynka strzelca (klip studia, czy gest się ustawił) */ cieszynka?: Record<string, unknown>;
  /** testy (zrzuty.mjs --tozsamosc): postacie zawodników sceny wg id i przełącznik LOD */ postacie?: ReadonlyMap<string, Postac>; ustawLod?: (g: THREE.Object3D, n: 0 | 1 | 2) => void;
  /** liczba zamrożonych statycznych poddrzew stadionu (macierze raz) */ zamrozone?: number;
  /** słaby szczebel: siatki statyczne przed → po scaleniu */ scalone?: [number, number];
  /** G4.25: liczniki wygładzania inercyjnego (skoki celu / szarpnięcia wyjścia), przełącznik do pomiaru przed / po */ inercja?: typeof statInercji;
  /** misa nocą (tlumTV.misaNocaTV): mnożniki konstrukcji i krzesełek w locie */ misa?: ReturnType<typeof misaNocaTV>;
  /** daleki tłum TV (tlumTV): uniformy w locie i liczba podpiętych materiałów */ tlum?: { uDalTlum: { value: number }; uJasTlum: { value: number }; uTonTlum: { value: THREE.Color }; uKonTlum?: { value: number }; uDomTlum?: { value: number }; materialy: number };
  /** narzędzia kalibracji obrazu (pomiar murawy względem Gry B): ekspozycja ACES, nasycenie korekty barwnej, mnożnik jupiterów */
  obraz?: (u: { ekspozycja?: number; nasycenie?: number; jupitery?: number; otoczenie?: number; winieta?: number; ton?: [number, number, number]; barwaJupiterow?: number; slonce?: number; srodowisko?: number; cien?: number }) => { ekspozycja: number; nasycenie: number };
  /** narzędzia wydajności: obciążenie sceny wg grup (widoczne siatki, trójkąty z instancjami) */ rozbicie?: () => { grupa: string; siatki: number; trojkaty: number }[];
  /** pomiar (narzędzia wydajności): czas logiki klatki na CPU [ms, średnia krocząca], rysowania (wysłanie poleceń) [ms],
   *  szczebel jakości, trójkąty i wywołania rysowania ostatniej klatki, liczba geometrii i tekstur w pamięci GPU */
  pomiar?: { msLogiki: number; msRysowania: number; /** szkielety (mikser, IK, korekta rąk) w klatce */ msSzkieletow: number; szczebel: string; trojkaty: number; wywolania: number; geometrie: number; tekstury: number }; samaPilka: boolean; /** czas narzędzia [s] */ t: number; kamera: { poz: [number, number, number]; cel: [number, number, number]; fov: number } | null }
export interface OpcjeMeczuGranego {
  /** mecz silnika 11 × 11 (wymagany poza `hala`) */ s: StanGry; m?: MeczLive;
  /** futsal / plaża: minuty z silnika hali sesji 3 (engine/futsalPlaza/minutaFP przez mostFP) — razem z `dyscyplina`; zamiast `m` */
  hala?: HalaSceny;
  /** sterowany zawodnik (kariera zawodnika: postać gracza; menedżer: zawodnik najbliżej piłki — zmiana przyciskiem) */ sterowany?: string;
  /** [mecz3d] 2.1.24: decyzja z przycisku sceny — ta sama ścieżka co panel decyzji (MeczNaZywo.decyduj: wybierzDecyzje + wznowienie tempa) */ onDecyzja?: (r: Parameters<typeof wybierzDecyzje>[1]) => void;
  /** [mecz3d] 2.1.24: wznowienie gry przyciskiem w scenie, gdy tempo 0 (pauza przy decyzji) — bez szukania przycisku pod sceną */ onWznow?: () => void;
  /** wymuszenie nocy / dnia (narzędzia); bez — pora z daty gry, godziny meczu i miasta (poraMeczu) */ noc?: boolean;
  /** data i godzina meczu (terminarz, oprawa pucharu); bez — dzień gry i godzina z terminarza */ data?: Date; godz?: string;
  /** Poprawka w obszarze sceny 3D (właściciel: sesja 4) — 2.1.27 (G58, sesja 3): temperatura dnia meczu [°C] z silnika dyscypliny (plaża:
   *  scenaMeczuFP.terminScenyFP → temperaturaPlazy z terminu) dla ubioru zawodników, rezerwowych, sędziów i tłumu; tylko z profilem dyscypliny */ temp?: number;
  pogoda?: "slonce" | "deszcz" | "snieg" | "mgla"; widzowie?: number;
  /** wymuszony profil (test, ustawienia) */ profil?: NazwaProfilu;
  /** narzędzia (pomiar obciążenia szczebla): regulator jakości nie zmienia szczebla */ regulatorStaly?: boolean;
  /** narzędzia: szczebel jakości na starcie (0 minimalna … 4 „4K”) zamiast startowego profilu — pomiar MSAA na „slaby” przy „średniej” */ szczebel?: number;
  /** tempo gry (1 = czas rzeczywisty w trybie skrótu) */ tempo?: number;
  /** futsal / plaża: profil dyscypliny sesji 3 (profilDyscypliny3d) — ten sam pipeline, wymiary, obiekt, kamera i podłoże z profilu */
  dyscyplina?: import("../../../../mecz3d/dyscyplinaSceny").ProfilSceny;
  /** powtórka skrótu z zapisanego meczu (Terminarz → Analiza meczu → 3D): jedna akcja z MomentSkrotu.sek, bez minut silnika i HUD-u
   *  gry; nowa wartość `id` = nowa scena (klucz komponentu po stronie wywołującego) */ powtorkaAkcji?: { sek: readonly import("../../../../../engine/meczNaZywo").PunktAkcji[]; id: number };
  /** budowa za kurtyną (MeczNaZywo: scena montowana już pod ekranem przedmeczowym): bez dźwięku, rysowanie wstrzymane po
   *  rozgrzaniu shaderów — po GRAJ pierwsza klatka jest od razu */ ukryta?: boolean;
  /** pauza rysowania (menu pauzy sesji 2: rozmycie tła bez kosztu klatek) — też samo przy tempo 0 poza powtórką; zmiana rozmiaru dorysowuje klatkę */ wstrzymajRender?: boolean;
  /** AI zawodnika sesji 6 (engine/aiZawodnika3d) dla ruchu bez piłki — domyślnie tak; false — samo AI rdzenia (porównania) */ aiSesji6?: boolean;
  /** Silnik prowadzony z zewnątrz (MeczNaZywo — komentarz, zmiany, taktyka, zapis, przerwy): scena po odegraniu minuty woła
   *  `poKoncuMinuty` (tam krokMinuty), a nową sekwencję bierze, gdy zmieni się klucz minuty. Bez — scena sama woła silnik. */
  silnik?: { poKoncuMinuty: () => void };
  /** stroje meczu (MeczNaZywo: dobór wg uchwały PZPN, wybór gracza, komplet sędziów) — bez: barwy klubów */
  stroje?: import("../../../../strojeDane").StrojeMeczu & { kompletSedziow?: import("../../../../../engine/generatorSedziow/stroje").KompletSedziego };
  /** gol wpadł do siatki w 3D (odsłonięcie wyniku i komentarza w MeczNaZywo — jak sygnał starej sceny) */ onGol?: () => void;
  /** błąd grafiki (WebGL niedostępny, utrata kontekstu) — MeczNaZywo przełącza na zapasową scenę */ onBlad?: () => void;
  /** stop na minucie (narzędzia, zrzuty) — symulacja zatrzymuje się po rozegraniu tej minuty */ stopMinuta?: number;
  onKoniec?: () => void;
  /** narzędzia (zrzuty na wolnym renderowaniu programowym): stały czas gry na wyrenderowaną klatkę [s] zamiast zegara ściennego */ czasNaKlatke?: number | (() => number);
  /** dostęp do rdzenia (zapis krok po kroku sesji 2, zrzuty, testy): odgrywacz, siatki-tkaniny, migawka całej sceny */
  /** 2.1.26: nad sceną stoi przycisk „Rozpocznij mecz” — kurtyna bez własnego napisu (dwa napisy nachodziły na siebie) */ kurtynaBezNapisu?: boolean;
  onGotowe?: (u: { o: Odgrywacz; rezyser: Rezyser; kamera: THREE.PerspectiveCamera; narz: NarzedziaSceny; siatki: SiatkaSceny[];
    /** JSON-owalna migawka sceny: rdzeń + siatki */ migawka: () => MigawkaSceny; przywroc: (m: MigawkaSceny) => void }) => void;
}

/** Przycisk → decyzja silnika (rozstrzygnięcie w silniku: „mecz z oczu zawodnika”). ZMIANA i WYJŚCIE BR. — tylko sterowanie w 3D. */
/** Przyciski kopnięcia piłki — działają tylko w momencie decyzji silnika albo u bramkarza z piłką (2.1.x; prawdziwe kopnięcie 2.3.0). */
const KOPNIECIA: ReadonlySet<Akcja> = new Set<Akcja>(["strzal", "podanieZiemia", "prostopadle", "podanieGora"]);
const DEC: Partial<Record<Akcja, Decyzja>> = { podanieZiemia: "podanie", prostopadle: "podanie", podanieGora: "dosrodkowanie", strzal: "strzal", zwod: "drybling", oslona: "drybling", pressing: "pressing", podwojenie: "pressing", wslizg: "odbior", odbior: "odbior" };
const herbKlubu = (k: { herbWlasny?: string; nazwa: string; herb?: string }) => k.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(k) ?? ""]) ?? uriHerbuGenerowanego(k);

/** Mecz z grą — zawsze w układzie poziomym (PowlokaPozioma: obrót 90° na iPhonie w pionie, blokada poziomu na Androidzie). */
/** `bezPowloki` — scena wewnątrz ekranu, który już jest w PowlokaPozioma (MeczNaZywo): bez drugiego obrotu układu. */
export function MeczGrany3D(o: OpcjeMeczuGranego & { bezPowloki?: boolean }) { return o.bezPowloki ? <ScenaMeczu {...o} /> : <PowlokaPozioma><ScenaMeczu {...o} /></PowlokaPozioma>; }

/** Noc jak N4 (cały kadr, nie tylko murawa): misa ×misa, tłum ×tlum, winieta kadru (brzegi murawy ciemniej, jasno pod jupiterami),
 *  blask jupiterów (bloom). Cel: L całego kadru i pasa trybun/nieba ±0,05 od N4 (scripts/mecz3d/jasnosc_kadru.py). MODEL. */
/** Budżet kibiców 3D (osób, zasięg m) wg szczebla — propozycja sesji 5; 4K/wysoka: z profilu jakości stadionu. Słabe ~105 tys. trójkątów. */
// niska/minimalna (SE2/XR/Mali): bez kibiców 3D — pomiar CPU ×4: 120 osób/22 m podniosło klatkę z ~26 do 37–42 ms (< 30 kl./s)
const KIBICE_3D: Record<string, { budzet: number; zasieg: number }> = { "średnia": { budzet: 250, zasieg: 30 } };
const BLISKO_NAS = 1.02;
/** Noc bez kompozytora (szczeble niska / minimalna, ścieżka WebGPU): bez korekty barwnej, winiety i mapy otoczenia murawa PBR wychodzi
 *  ciemniejsza i bardziej nasycona niż W1 z kompozytorem — kompensacja ekspozycją ACES (×), światłem nieba (×) i nasyceniem albeda
 *  murawy (×). Cel: W1 noc „slaby” ≈ iPhone 17 (L murawy ~0,56, nasycenie ~0,65; kontrast_murawy.py). MODEL. */
const BEZ_KOMPOZYTORA_NOC = { ekspozycja: 1.3, niebo: 1, nasMurawy: 0.84 };
/** Po golu (2.1.26, kolejność transmisji wg koordynatora): gol na żywo z kamery TV, po ZBL_PO_GOLU s strzelec z bliska (3 s, cieszynka),
 *  powtórka GOL_DO_POWTORKI klatek (1/60 s gry) po golu — po zbliżeniu; potem wznowienie. Było: powtórka po 1,25 s. MODEL. */
const ZBL_PO_GOLU = 1.6, GOL_DO_POWTORKI = 265; // 2.1.27: zbliżenie 1,6 s po golu — koledzy zdążą dobiec (rdzeń: od 0,3 s)
/** Zbliżenia (rez „zblizenie”, kamera narzędzi / studia, odległość kamera–cel < odleglosc m; 2.1.24): niższa ekspozycja ACES (biel
 *  strojów ≤ ~90%, skóra z rysami — arkusz S5 2.1.24; noc pod jupiterami biel jaśniejsza → 0,6) i blask tylko ze źródeł światła (próg bloomu przed ACES wyżej, słabszy).
 *  Przejście płynne (stała czasu `tau` s, ~95% po 3·tau). Szeroki plan TV (W1 dzień/noc 74ecd27bd / 20bb1e032) bez zmian. MODEL. */
const ZBLIZENIE = { ekspozycja: 0.85, /* 2.1.26: 0,72 → 0,85 — zbliżenie dnia przy nowym, niższym słońcu było prawie czarne (koordynator); kąt ze słońcem za kamerą — rezyser */ ekspozycjaNoc: 0.8, prog: 2.6, sila: 0.6, odleglosc: 15, tau: 0.1 };
/** id3d cieszynki (engine/tozsamosc/katalog: 0 w miejscu, 1 narożnik, 2 ławka, 3 ślizg, 4 herb, 5 trybuny) → klip studia ruchu */
/** cieszynki na stojąco (pętla w ruchStudio) — kolejne po pierwszej w czasie jednej cieszynki (2.1.27) */
const STOJACE_RADOSCI = ["radoscSalut", "radoscNiebo", "radoscHerb", "radoscUcho", "radoscTaniec", "radoscKolyska"];
const KLIP_CIESZYNKI: Record<number, string> = { 0: "radoscNiebo", 1: "radoscTaniec", 2: "radoscGwiazda", 3: "radoscSlizgKolana", 4: "radoscHerb", 5: "radoscSalut" };
/** 2.2.0: wariant planu cieszynki (three/realizm3d/cieszynki) → klip; „nazwisko” — klipu brak, gra firmowa */
const KLIP_WARIANTU: Record<string, string> = { samolot: "radoscSamolot", cisza: "radoscUcho", skromnie: "radoscPiesc" };
const NOC_TV = { misa: 0.28, krzesla: 0.28, tlum: 0.25, tlumKoniec: 0.55, gora: 0.95 };

function ScenaMeczu(o: OpcjeMeczuGranego) {
  const host = useRef<HTMLDivElement | null>(null);
  const { s } = o;
  // hala / plaża: stan meczu z mostu hali (pola MeczLive, których scena używa) — jeden obiekt na życie komponentu
  const halaRef = useRef<MeczHali | null>(null); if (o.hala && !halaRef.current) halaRef.current = meczHali(o.hala);
  const HALA = halaRef.current, m = (HALA ? HALA.m : o.m!) as MeczLive;
  type KlubS = StanGry["kluby"][string];
  const kD = s.kluby[m.dom.klubId] ?? (HALA?.klub(0) as unknown as KlubS), kG = s.kluby[m.gosc.klubId] ?? (HALA?.klub(1) as unknown as KlubS);
  const barwy: [string, string] = [barwyKlubu(kD.nazwa)[0], (() => { const [a, b] = barwyKlubu(kG.nazwa); return a.toLowerCase() === barwyKlubu(kD.nazwa)[0].toLowerCase() ? b : a; })()];
  const [tab, setTab] = useState<StanTabelki>({ skroty: [skrotKlubu(kD.nazwa), skrotKlubu(kG.nazwa)], herby: [herbKlubu(kD), herbKlubu(kG)], barwy, wynik: [0, 0], zegar: "0'" });
  const [mapa, setMapa] = useState<{ kropki: { x: number; z: number; sd: 0 | 1; ja?: boolean }[]; pilka: [number, number]; /** ujęcie wolnego / karnego — czysty kadr */ ukryj?: boolean }>({ kropki: [], pilka: [0, 0] });
  const [tryb, setTryb] = useState<"atak" | "obrona">("atak"), [sytP, setSytP] = useState<SytuacjaPrzyciskow | null>(null);
  // [mecz3d] 2.1.24 (audyt): strzał i podania kopią piłkę tylko w „momencie” silnika (decyzja) albo jako wybór wznowienia
  // bramkarza z piłką — poza tym przycisk jest nieaktywny (przygaszony, bez reakcji), a nie udaje. Prawdziwe kopnięcie: 2.3.0.
  const [kopniecie, setKopniecie] = useState(true);
  const [zaslona, setZaslona] = useState<[number, number][]>([]);
  const [gotowa, setGotowa] = useState(false); // kurtyna do pierwszej narysowanej klatki (budowa porcjami, shadery)
  const planszaEl = useRef<HTMLDivElement | null>(null), pominEl = useRef<HTMLDivElement | null>(null); // plansza powtórki i „dotknij, aby pominąć” (styl z pętli, bez renderu Reacta)
  const [wPowtorce, setWPowtorce] = useState(false); const [scenka3d, setScenka3d] = useState(false); // powtórka: HUD gry schowany (jak w transmisji)
  const przedmecz = useTrwaPrzedmecz(); // Poprawka w obszarze sceny 3D (właściciel: sesja 4): napisy spikera tylko w przedmeczu (potem — most oprawy S7)
  const [ster, setSter] = useState<string | undefined>(o.sterowany);
  const znacznik = useRef<unknown>(null);
  const odRef = useRef<Odgrywacz | null>(null);
  const oRef = useRef(o); oRef.current = o; // aktualne właściwości (tempo, pauza) w pętli renderowania
  /** menedżer wybrał kamerę zawodnika: prowadzi tylko tego jednego */ const jedenRef = useRef<string | null>(null);
  const sterRef = useRef<{ joy: [number, number]; sprint: boolean; akcja: Akcja | null; id?: string }>({ joy: [0, 0], sprint: false, akcja: null, id: o.sterowany });
  sterRef.current.id = ster;
  // [mecz3d] 2.1.24: „Śledź zawodnika” włączone w trakcie meczu — sterowanie od razu (dotąd useState brał tylko wartość startową)
  useEffect(() => { if (o.sterowany) setSter(o.sterowany); }, [o.sterowany]);
  // menedżer bez śledzenia: po pierwszym ruchu gałką / przycisku steruje zawodnikiem własnej drużyny najbliżej piłki (z histerezą)
  const autoSter = useRef(false);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let anul = false, raf = 0, u: UchwytRenderera | null = null;
    // 2.3.0 (pamięć): każda część sceny zgłasza swoje sprzątanie w chwili powstania. Dawniej było ono podpinane dopiero po przedmeczu, więc wyjście w czasie wczytywania albo wyprowadzenia drużyn
    // zostawiało w pamięci cały mecz (ok. 450 MB za każdym razem). Błąd jednego kroku nie zatrzymuje pozostałych.
    const przedZwolnieniem: (() => void)[] = [], poZwolnieniu: (() => void)[] = []; let silnikSceny: unknown = null;
    let oddajKarte: (() => void) | null = null, naKarcie: NaKarcie | null = null;
    const posprzataj = () => { oddajKarte?.(); oddajKarte = null; const wolaj = (l: (() => void)[]) => { for (const f of l.splice(0)) try { f(); } catch (e) { console.warn("sprzątanie meczu", e); } };
      cancelAnimationFrame(raf); wolaj(przedZwolnieniem); try { scenaZamknieta(scena, silnikSceny, () => u?.zwolnij(scena)); } catch (e) { console.warn("sprzątanie meczu", e); } silnikSceny = null; wolaj(poZwolnieniu); };
    const timerySpikera: ReturnType<typeof setTimeout>[] = []; // 2.1.25: powitanie spikera w przedmeczu (kwestie z opóźnieniem)
    let zrzutStu7: ((url: string) => void) | null = null, zapisStu7: (t: number) => void = () => undefined, ujecieStu7: ReturnType<typeof setTimeout> | undefined; // Poprawka w obszarze sceny 3D (właściciel: sesja 4): studio zrzutów
    const scena = new THREE.Scene();
    // pas sceny planera (S2, 2.1.26): kroki budowy przed wszystkimi kolejkami, ciężkie obrazy ZWYKLE/ZALEGLE czekają do końca budowy
    const sesjaPlanera = budowaSceny("mecz 3D");
    (async () => {
      // budowa porcjami (planer bezczynności sesji 2: jedna ciężka praca na slot, wątek główny oddycha między krokami) —
      // pomiar faz w narz.start (ms od montażu), diagnostyka window.__startSceny
      const t0 = performance.now(), fazy: Record<string, number> = {}; ekranSkladow.nowy(); zObiektu.length = 0; const faza = (n: string) => { fazy[n] = Math.round(performance.now() - t0); ekranSkladow.etap(n); };
      (window as unknown as { __startSceny?: Record<string, number> }).__startSceny = fazy;
      // diagnostyka startu za flagą window.__diagStartu (test_mecz_na_zywo FAZY=1): podfazy budowy (d_*) i czas czekania porcji na
      // slot planera (czekanie_*: wg ostatniej fazy) — bez flagi bez zmian (porcja jak dotąd)
      const diagStartu = !!(window as unknown as { __diagStartu?: boolean }).__diagStartu, fz = (n: string) => { if (diagStartu) faza(n); };
      if (diagStartu) fazy.t0abs = Math.round(t0); let ostFaza = "start"; const fazaPrzed = faza; const faza2 = (n: string) => { ostFaza = n; fazaPrzed(n); };
      const porcja = !diagStartu ? () => wBezczynnosci(() => undefined, { scena: true, nazwa: "mecz 3D" }) : async () => {
        const t = performance.now(), k = `czekanie_${ostFaza}`, pl = stanPlanera(); await wBezczynnosci(() => undefined, { scena: true, nazwa: "mecz 3D" });
        fazy[k] = (fazy[k] ?? 0) + Math.round(performance.now() - t); { const ms = Math.round(performance.now() - t); if (ms > 100) ((window as unknown as { __czekaniePlanera?: unknown[] }).__czekaniePlanera ??= []).push({ f: ostFaza, ms, prace: pl.prace.slice(0, 6), trwa: pl.trwa }); } /* kto trzymał slot */ if (pl.ciezkaTrwa || pl.kolejki.some((x) => x > 0)) fazy[`planer_${ostFaza}`] = pl.kolejki.reduce((a, b) => a + b, 0) + (pl.ciezkaTrwa ? 100 : 0); };
      await Promise.race([ladujModele().catch(() => false), new Promise((r) => setTimeout(r, 6000))]);
      await modeleNaMecz(() => anul); // 2.3.0: wolny telefon — czeka dalej pod ekranem wczytywania, zamiast budować zawodników z brył
      if (anul) return; (diagStartu ? faza2 : faza)("modele"); await porcja(); if (anul) return;
      // GPU z WEBGL_debug_renderer_info (rozpoznanie najsłabszych Androidów: Mali-G52 itd.) — tymczasowy kontekst, od razu zwalniany
      const gpu = (() => { try { const c = document.createElement("canvas").getContext("webgl"); const e = c?.getExtension("WEBGL_debug_renderer_info"); const s = e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : undefined; c?.getExtension("WEBGL_lose_context")?.loseContext(); return s; } catch { return undefined; } })();
      fz("d_gpuWykryte");
      const profUrz = PROFILE[o.profil ?? wykryjProfil({ ua: navigator.userAgent, szer: innerWidth, wys: innerHeight, dpr: devicePixelRatio, rdzenie: navigator.hardwareConcurrency, pamiecGB: (navigator as { deviceMemory?: number }).deviceMemory, gpu })];
      // po awarii strony w meczu 3D (Safari zamknęło kartę) następny mecz zaczyna od lżejszej grafiki, zamiast paść drugi raz
      const prof = o.profil || o.szczebel !== undefined ? profUrz : profilPoAwariach(profilWgGracza(profUrz, ustawienieProfilu(), devicePixelRatio), obnizkaPoAwariach(historiaRestartow(), (window as unknown as { __WERSJA?: string }).__WERSJA, Date.now()));
      const reg = new RegulatorJakosci(prof); if (o.szczebel !== undefined) reg.st.szczebel = Math.max(0, Math.min(4, o.szczebel)); // narzędzia: szczebel na sztywno
      // Safari na iPhonie: główna ścieżka WebGL2 (decyzja: gracz gra w przeglądarce/PWA); WebGPU tam, gdzie stabilne (Chrome)
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      try { void (navigator as Navigator & { storage?: { persist?: () => Promise<boolean> } }).storage?.persist?.(); } catch { /* bez trwałej pamięci */ }
      fz("d_przedRendererem"); miejsceNaScene3D("mecz"); if (TELEFON_APPLE) oddajKarte ??= zajmijKarteMeczem(); u = await utworzRenderer({ nazwa: "mecz-grany", antialias: reg.jakosc.cienie > 0 && !reg.jakosc.bloom /* z kompozytorem płótno dostaje gotowy obraz: jego wygładzanie nic nie daje, a na iPhonie bierze ok. 100 MB */, glebia: !reg.jakosc.bloom, tylkoWebGL: true }); fz("d_rendererUtworzony"); tanieMacierze(); bezPytanDoKarty(u.renderer as never);
      if (anul) { u.zwolnij(); return; }
      if (TELEFON_APPLE && wolnoOddawac() && !(globalThis as { __naKarte?: unknown }).__naKarte) { // siatki tylko na karcie; wracają przed zamknięciem sceny i przed zejściem w tło
        const nk = (naKarcie = new NaKarcie((u.renderer as THREE.WebGLRenderer).getContext() as WebGL2RenderingContext)), wr = u.renderer as THREE.WebGLRenderer, ob = new ObrazyNaKarcie(wr.getContext() as WebGL2RenderingContext, (t) => wr.properties.get(t) as { __webglTexture?: WebGLTexture; __version?: number }), wTle = () => { if (document.visibilityState === "hidden") { nk.wrocWszystko(); ob.wrocWszystko(); } }; nk.dodatek = (ms) => ob.porcja(ms);
        document.addEventListener("visibilitychange", wTle); nk.pilnuj(scena); przedZwolnieniem.unshift(() => { document.removeEventListener("visibilitychange", wTle); nk.koniec(); ob.koniec(); naKarcie = null; }); }
      if (TELEFON_APPLE) lekkaGlebiaCieni((u.renderer as THREE.WebGLRenderer).getContext() as WebGL2RenderingContext);
      const W = () => el.clientWidth || 390, H = () => el.clientHeight || 700;
      const dopasuj = () => { const r = reg.rozmiar(W(), H(), devicePixelRatio); u!.setPixelRatio(r.ratio); u!.setSize(W(), H()); };
      dopasuj(); el.appendChild(u.domElement); u.domElement.style.display = "block";
      // utrata kontekstu WebGL (słaby telefon, przełączenie aplikacji) — zapasowa scena po stronie MeczNaZywo
      u.domElement.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); if (anul) return; if (naKarcie?.ile) { nieOddawaj(); void Promise.resolve(zapiszTeraz()).catch(() => undefined).then(() => location.reload()); return; } /* karta zabrana na ekranie razem z siatkami: zapis i start od tego samego miejsca */ try { oRef.current.onBlad?.(); } catch { /* */ } }, { once: true }); // własne zwolnienie (forceContextLoss przy odmontowaniu) to nie błąd — inaczej „↻ Jeszcze raz” (nowy klucz sceny powtórki) zamykał nową powtórkę
      // —— obraz: tonemapping Khronos PBR Neutral (barwy strojów i murawy bez przepaleń), miękkie cienie ——
      // najniższe szczeble (SE2/XR/Mali): bez mapy cieni — cienie kontaktowe postaci (ulepszObraz) zostają; mapa cieni rysowała
      // każdą postać drugi raz (pomiar CPU ×4: przebieg cieni ~1/3 wysyłania poleceń). Decyzja przy budowie (bez rekompilacji w grze)
      const nisko = reg.jakosc.nazwa === "niska" || reg.jakosc.nazwa === "minimalna";
      u.renderer.shadowMap.enabled = reg.jakosc.cienie > 0 && !nisko;
      // 2.1.27 (koordynator: schodkowa krawędź cienia stadionu w planie szerokim): PCF z promieniem rozmycia (PCFSoft ignoruje shadow.radius) —
      // krawędź cienia trybuny wygładzona o 2–3 teksele (pudło cienia szerokiego planu: teksel 10–15 cm); ten sam rozmiar mapy
      u.renderer.shadowMap.type = THREE.PCFShadowMap;
      // ten sam tonemapping co hala sesji 3 (wzorzec jakości całego meczu 3D — decyzja gracza 22.12): ACES; ekspozycja dobrana
      // pomiarem do jasności murawy w kadrze głównym 0,46–0,53 (FILMY_ANALIZA §5, scripts/mecz3d/kontrast_murawy.py)
      // JEDNO ŹRÓDŁO PORY DNIA (poraMeczu: data gry + godzina meczu + miasto → słońce); o.noc — wymuszenie narzędzi
      // Poprawka w obszarze sceny 3D (właściciel: sesja 4): studio zrzutów (localStorage dz_studio) może podać datę i godzinę meczu
      const stu7 = ustawieniaStudia(), dataStu7 = stu7?.data ? new Date(`${stu7.data}T12:00:00`) : undefined;
      const pm = poraMeczu(s, kD, { data: dataStu7 ?? o.data, godz: stu7?.godz ?? o.godz, pogoda: o.pogoda, wymus: o.noc === true ? "noc" : o.noc === false ? "dzien" : undefined });
      // pogoda obrazu zgodna z planem pogody (reguła S7 „śnieg tylko zimą”: śnieg poza zimą → deszcz) — bez tego oświetlenie, murawa i
      // stroje szły za „śniegiem”, a opady (ubiór stadionu, plan) za deszczem: smugi zamiast płatków (arkusz S5 2.1.24). Rdzeń bez zmian.
      const dataSceny = dataStu7 ?? o.data; // data gry dla ubioru, opadów, sezonu i postaci — ta sama co pora (studio zrzutów)
      const pogodaW = o.pogoda === "snieg" && pm.plan && pm.plan.pogoda !== "snieg" ? pm.plan.pogoda : o.pogoda;
      const noc = pm.noc, wieczor = pm.wieczor;
      u.renderer.toneMapping = THREE.ACESFilmicToneMapping; // szczeble bez łańcucha obrazu (KompozytorTV ma własną krzywą); ekspozycja — swiatloMeczu
      u.renderer.outputColorSpace = THREE.SRGBColorSpace;
      odswiezLicznikFps(); ustawDopisekFps(reg.opis());
      (diagStartu ? faza2 : faza)("renderer"); await porcja(); if (anul) return;
      // —— stadion, światło ——
      // dyscyplina (futsal / plaża — profil sesji 3): wymiary rdzenia przed odgrywaczem; 11 × 11 — domyślne (sprzątanie przy zwolnieniu)
      const dys = o.dyscyplina; ustawDyscypline(dys ? wymiaryZProfilu(dys) : wymiary11(m.juniorzy?.liga));
      ustawWymiaryBoiska(dys ? dys.boisko.dl : 105, dys ? dys.boisko.sz : 68);
      const lekka = reg.jakosc.tlum < 9000;
      // światła, tło, mgła i ekspozycja wg pory, pogody i dyscypliny (mecz3d/swiatloMeczu); nocą stadion nie rzuca cienia — tylko postacie i piłka od jupiterów
      const { sw, slonceKier, obraz: obr, hdri: hdriMoc } = swiatloMeczu(scena, u.renderer, { noc, wieczor, pogoda: pogodaW, lekka, dyscyplina: dys?.dyscyplina, plan: pm.plan });
      if (sw.slonce) { const ms = bokMapyCieni(reg.jakosc, ios); sw.slonce.castShadow = reg.jakosc.cienie > 0 && sw.slonce.intensity > 0 && !(noc && reg.jakosc.cienie > 1); sw.slonce.shadow.mapSize.set(ms, ms); } // noc: poświata bez własnego cienia, gdy cienie dają jupitery
      // ubiór stadionu wg rozgrywek (sesja 7, ubiorStadionuMeczu): reklamy z umów / czysty stadion UEFA, tablica wg szczebla, oprawa, LED
      fz("d_przedUbiorem"); const ubP = dys ? null : przygotujUbiorStadionu(s, m); fz("d_ubiorStadionu");
      const stad = dys ? dys.obiekt(lekka) : zbudujStadion(s, ubP!.obiekt(kD), { tablica: ubP!.tablica, wiatrRozny: pogodaW === "deszcz" || pogodaW === "snieg" ? { x: 4.5, z: 2.5, sila: 0.7 } : { x: 2.4, z: 1.3, sila: 0.42 }, noc, wieczor, snieg: pogodaW === "snieg", deszcz: pogodaW === "deszcz", mroz: mrozDachu(pm.plan?.temp, m.realizm?.pogoda), widzowie: o.widzowie ?? reg.jakosc.tlum, lekka,
        // kibice 3D z postaci 4K w bliskich rzędach (sesja 5, d1f4aff5) także na słabszych szczeblach; dalej sylwetki + ton sektora (tlumTV)
        ...(KIBICE_3D[reg.jakosc.nazwa] ? { kibice3d: KIBICE_3D[reg.jakosc.nazwa] } : {}),
        // 2.1.25 (S7, b95db55fe): budowa w krokach — od razu boisko z bandami, reszta w stad.kroki (wykonane niżej, przed scena.add)
        wKrokach: true,
        // sektor gości w barwach gości (S7: ranking widowni rezerwuje sektor i pas buforowy) — ta sama reguła co stara scena Mecz3D
        ...((o.widzowie ?? 1) > 0 && (kD.pojemnosc ?? 0) >= 3000 && (m.sektorGosci ?? 0) > 0
          // kibice noszą barwy KLUBU (szaliki, koszulki klubowe), nie strój meczowy dnia: komplet wyjazdowy (np. czarny Cracovii)
          // ubierał sektor gości na czarno — barwy klubu z data/barwy, strój meczu tylko gdy klub nie ma barw
          ? { goscie: { kolory: barwyKibicowGosci(kG.nazwa, o.stroje?.gosc.pole), ile: m.sektorGosci ?? 300, razem: !!m.zgodaMecz, kosa: relacjaKlubow(s, m.dom.klubId, m.gosc.klubId)?.typ === "kosa" } } : {}),
        kadry: [ubiorKadry(kD.nazwa), ubiorKadry(kG.nazwa)],
        ...(m.wsparcie ? { przyjaciele: { dom: m.wsparcie.dom.map((x) => x.kolory), gosc: m.wsparcie.gosc.map((x) => x.kolory), ileDom: m.wsparcie.dom.map((x) => x.osob ?? 40), ileGosc: m.wsparcie.gosc.map((x) => x.osob ?? 40) } } : {}) }); // pełne trybuny na szczeblu 4K (26 tys.), mniej na słabszych
      // kroki stadionu (S7): trybuny, kibice per sektor, widownia, detale, otoczenie klubu — wszystkie pola stadionu (obrysy, trybuny,
      // ledy, tablica, reflektory, otoczenie) są kompletne dopiero po ostatnim; lista rośnie w trakcie (kibice per trybuna) → indeks.
      // Kolejność: przed scena.add, ubiorem stadionu (nadpisuje uniformy kibiców), hakiem otoczenia, misą, tłumem i klinem TV.
      { const krokiSt = (stad as { kroki?: (() => void)[] }).kroki ?? [];
        for (let i = 0; i < krokiSt.length; i++) { krokiSt[i](); fz(`d_stadionKrok${i}`); await porcja(); if (anul) { (stad as { dokoncz?: () => void }).dokoncz?.(); return; } } }
      scena.add(stad.grupa);
      // murawa scen meczu (grafika 4K, zasoby/murawa4k): przed ubiorem stadionu, bo ten sadza na niej źdźbła 3D i ślady meczu. Stadion w trybie
      // lekkim kładzie na boisko teksturę z canvasu — tu dostaje ten sam materiał darni co reszta szczebli; najsłabsze szczeble: wariant tani.
      if (!dys) {
        if (lekka) for (const ch of stad.grupa.children) {
          const ms = ch as THREE.Mesh, mt = ms.material as THREE.MeshStandardMaterial | undefined, g = ms.geometry as THREE.PlaneGeometry | undefined;
          if (!ms.isMesh || !mt || Array.isArray(mt) || !mt.map || mt.userData?.murawa || g?.type !== "PlaneGeometry" || Math.abs(ms.rotation.x + Math.PI / 2) > 1e-3) continue;
          const pole = Math.abs(g.parameters.width - 105) < 0.5 && Math.abs(g.parameters.height - 68) < 0.5;
          const nowy = materialMurawy({ poziom: kD.poziom ?? 1, linie: pole, ...(pole ? { wymiary: [105, 68] as [number, number] } : {}) });
          nowy.polygonOffset = mt.polygonOffset; nowy.polygonOffsetFactor = mt.polygonOffsetFactor; nowy.polygonOffsetUnits = mt.polygonOffsetUnits;
          ms.material = nowy; mt.map?.dispose(); mt.dispose();
        }
        stad.grupa.traverse((x) => { const ms = x as THREE.Mesh; if (ms.isMesh && !Array.isArray(ms.material) && (ms.material as THREE.Material)?.userData?.murawa) ms.material = murawa4k(ms.material as THREE.Material, { tania: nisko, renderer: u!.renderer }) ?? ms.material; });
      }
      // Poprawka w obszarze sceny 3D (właściciel: sesja 4) — 2.1.27 (G58, sesja 3): plaża to lato — temperatura dnia meczu z silnika plaży
      // (o.temp) dla ubioru postaci (tempDysc → haki ubioru sesji 5) i tłumu areny (wspólne U_UBIOR kibiców: uZima z temperatury, jak
      // sezon3d 11 × 11; ≥ 20 °C — MODEL: same koszulki, bez czapek zimowych). Bez profilu dyscypliny albo temperatury — bez zmian.
      const tempDysc = dys && o.temp != null ? { temp: o.temp } : {};
      if (dys && o.temp != null) { U_UBIOR.uZima.value = o.temp >= LATO_TLUMU ? 0 : zimaUbioru(o.temp, dataSceny); U_UBIOR.uCzapki.value = 0; }
      U_UBIOR.uLato.value = dys && o.temp != null && o.temp >= LATO_TLUMU ? 1 : 0; // 2.1.27 (G58): letni ubiór tłumu tylko na plaży; zerowany przy zwolnieniu
      // 2.1.25 (rozpiska startu: stadion + ubiór + otoczenie szły jednym zadaniem 3,2 s, DLAW=4 11–12 s) — porcje między krokami
      await porcja(); if (anul) return;
      // ubiór stadionu wg rozgrywek (reklamy, tablica, oprawa) — tylko stadion 11 × 11; hala / arena ma własną oprawę (sesja 3)
      const ubior = ubP ? ubP.zaloz(scena, stad, { lekka, pogoda: pogodaW, noc, data: dataSceny }) : { plansza: (_c: number) => undefined, klatka: (..._a: unknown[]) => undefined, ustawJakosc: (..._a: unknown[]) => undefined, odlacz: () => undefined }; przedZwolnieniem.push(() => ubior.odlacz(), () => (stad as { odlacz?: () => void }).odlacz?.());
      ubior.plansza(12); fz("d_ubiorZalozony");
      await porcja(); if (anul) return;
      // [mecz3d] 2.1.24: hak otoczenia (sesja 7 — ludzie poza boiskiem, flagi, oprawy; mecz3d/haki.ts): raz po stadionie, klatka niżej
      fz("d_zbudujStadion"); const otoczenie = zalozOtoczenie({ scena, s, m, stadion: stad.grupa, boisko: { dl: BOISKO.dl, sz: BOISKO.sz }, profil: lekka ? "lekki" : "pelny",
        jakosc: reg.jakosc.nazwa === "minimalna" ? 0 : reg.jakosc.nazwa === "niska" ? 1 : reg.jakosc.nazwa === "średnia" ? 2 : 3, noc, pogoda: pogodaW, data: dataSceny, hala: !!HALA, ...(HALA ? { druzyny: ([0, 1] as const).map((i) => ({ nazwa: HALA.h.nazwy[i], herb: (() => { try { return HALA.h.projekt?.(i)?.herb; } catch { return null; } })() })) } : {}), powtorkaAkcji: !!o.powtorkaAkcji }); przedZwolnieniem.push(() => otoczenie.zwolnij());
      fz("d_otoczenieZalozone"); await porcja(); if (anul) return;
      // budowa otoczenia porcjami (S7: ludzie → flagi → oprawy → race → reżyser trybun i most dźwięku) — przed pierwszą klatką
      ustawCzasSprzetu(s.sezon, dataSceny ?? (() => { try { return dzisiaj(s).data; } catch { return new Date(2026, 8, 12); } })()); for (const r of ["buty", "hala"] as const) while (!anul && !przydzielParySwiata(r === "buty" ? s as never : null, r, 16)) await oddech(); /* pary butów całego świata: raz na sesję, zwykle policzone już w tle */
      { let i = 0; for (const f of otoczenie.kroki) { await poKolei(() => wKrokach(f)); ekranSkladow.postep(i + 1, otoczenie.kroki.length); fz(`d_otoczenieKrok${i++}`); await porcja(); if (anul) return; } }
      // daleki tłum jak w transmisji (bez mozaiki prostokątów), nocą ciemna misa (N4) — mecz3d/tlumTV
      const misa = noc ? misaNocaTV(stad.grupa, NOC_TV.misa, NOC_TV.krzesla) : null;
      fz("d_otoczenie"); const tlum = tlumTV(stad.grupa, { dal: 1, jasnosc: noc ? NOC_TV.tlum : 1, koniec: noc ? NOC_TV.tlumKoniec : 1, ton: new THREE.Color(barwy[0]).lerp(new THREE.Color("#2b2e35"), 0.6) });
      await porcja(); if (anul) return;
      // statyczne poddrzewa stadionu (trybuny, dach, bandy, tablica): macierze liczone raz — bez przechodzenia tysięcy obiektów
      // w updateMatrixWorld co klatkę (profil CPU ×4 na Mali: największy pojedynczy koszt JS klatki); flagi i detale żyją jak dotąd
      stad.grupa.updateMatrixWorld(true);
      let narzScalone: [number, number] = [0, 0];
      let zamrozone = 0; { let zam = 0; stad.grupa.traverse((x) => { if (x !== stad.grupa && x.matrixWorldAutoUpdate && /^(trybun|dach(?!-rozsuwany)|bandy|tablica)/.test(x.name)) { x.matrixAutoUpdate = false; x.matrixWorldAutoUpdate = false; zam++; } });
        zamrozone = zam; }
      // słaby szczebel: statyczne siatki trybun, dachu, band i otoczenia scalone wg materiału (mniej wywołań rysowania, ten sam wygląd)
      if (nisko) { let p0 = 0, p1 = 0; for (const ch of [...stad.grupa.children]) if (/^(trybun|dach(?!-rozsuwany)|bandy|otoczenie|detale-stadionu)/.test(ch.name)) { const [a, b] = scalStatyczne(ch); p0 += a; p1 += b; } narzScalone = [p0, p1]; }
      (diagStartu ? faza2 : faza)("stadion"); await porcja(); if (anul) return;
      // siatki bramek jako tkanina (węzły + linki): worek po strzale, fala, powrót, wiatr, kontakt zawodników — ten sam przebieg
      // piłki z rdzenia → ten sam ruch siatki (powtórki); gęstość wg szczebla jakości, nigdy wyłączona
      stad.grupa.updateMatrixWorld(true);
      const siatki = podepnijTkaniny(stad.grupa, reg.jakosc.nazwa);
      // wiatr dla siatek (tylko wygląd; lot piłki liczy rdzeń): lekka bryza, przy deszczu i śniegu porywistszy (MODEL)
      const wiatrSiatki: [number, number] = pogodaW === "deszcz" || pogodaW === "snieg" ? [4.5, 2.5] : [2.4, 1.3];
      const _pil = new THREE.Vector3(), _zaw: THREE.Vector3[] = [];
      const narz: NarzedziaSceny = { misa: misa ?? undefined, pora: `${pm.pora}${noc ? "/noc" : ""}${wieczor ? "/wieczor" : ""}/wymus:${String(o.noc)}`, siatki: siatki.length, samaPilka: false, t: 0, kamera: null, tlum: { ...tlum.uniformy, materialy: tlum.materialy }, zamrozone, scalone: narzScalone, inercja: statInercji }; const warNarz = { naw: nawierzchnia({}) };
      // ostrość murawy i band w głębi kadru: filtrowanie anizotropowe (kamera TV patrzy pod małym kątem — bez tego murawa się rozmywa)
      const aniso = Math.min(reg.jakosc.tekstury >= 2048 ? 16 : 4, u.renderer.capabilities?.getMaxAnisotropy?.() ?? 4);
      scena.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined; for (const mt of Array.isArray(mm) ? mm : mm ? [mm] : []) for (const k of ["map", "normalMap", "roughnessMap"] as const) { const tx = mt[k]; if (tx && tx.anisotropy < aniso) { tx.anisotropy = aniso; tx.needsUpdate = true; } } });
      // odbicia (stroje, piłka, bandy): mapa otoczenia z PMREM — tylko WebGL i szczeble ≥ średnia
      const natHdri = hdriMoc; // natężenie mapy nieba wg pory i pogody (swiatloMeczu)
      if (u.tryb === "webgl" && reg.jakosc.bloom) { try { const pm = new THREE.PMREMGenerator(u.renderer); scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scena.environmentIntensity = natHdri; pm.dispose(); } catch { /* bez mapy otoczenia */ }
        // niebo HDRI zamiast pokoju studyjnego (sesja 7, cb93b19e9: Poly Haven CC0, ładowane leniwie) — przy błędzie zostaje RoomEnvironment
        otoczenieHdri(u.renderer, nieboDlaMeczu(noc, wieczor, pogodaW)).then((tx) => { if (anul) return; scena.environment = tx; scena.environmentIntensity = natHdri * SILA_HDRI; }).catch(() => {}); }
      // cień słońca: ciasne pudło wokół akcji (przesuwane za kamerą) → ostre cienie zawodników przy tej samej mapie
      const slonce = sw.slonce; if (slonce) { Object.assign(slonce.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 400 }); slonce.shadow.camera.updateProjectionMatrix(); slonce.shadow.bias = -0.00025; slonce.shadow.normalBias = 0.03; }
      // murawa (wspólny moduł zasoby/murawa — bez kopii): wzór koszenia klubu (engine/murawa: wybór gracza) albo wariant stadionu;
      // dłuższe koszenie (34 mm) — pasy o kontraście ok. 6–9% w kadrze głównym, jak w nowszych filmach (FILMY_ANALIZA §5)
      // szczeble bez kompozytora (niska / minimalna) nocą: kompensacja braku korekty barwnej i mapy otoczenia — BEZ_KOMPOZYTORA_NOC niżej
      const bezKompozytora = !(u.tryb === "webgl" && reg.jakosc.bloom), kompNoc = bezKompozytora && noc && !dys;
      { const mats: THREE.Material[] = []; stad.grupa.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | undefined; if (mm && !Array.isArray(mm) && mm.userData?.murawa) mats.push(mm); });
        let wm: ReturnType<typeof widokMurawy> | null = null; try { wm = widokMurawy(s, kD.id, { mokro: pogodaW === "deszcz", wielki: false }); } catch { wm = null; }
        // [mecz3d] 2.1.23 (kolejka S4 pkt 2): szron przy opadzie śniegu zgodny z planem pogody S7 — płyta odśnieżona przed meczem
        // (śnieg na płycie z modułu murawy: wm.snieg) ma tylko lekki nalot świeżego opadu, linie i zieleń czytelne; płyta pod śniegiem —
        // mocniejszy szron między płatami pokrywy. Murawa podgrzewana — zielona. MODEL: 0,3 / 0,6 (było 0,85 zawsze — siwa płyta, słabe linie).
        const szronMurawy = pogodaW === "snieg" && (kD as { murawa?: string }).murawa !== "podgrzewana" ? ((wm?.snieg ?? 0) > 0.3 ? 0.6 : 0.3) : 0;
        // 2.2.0 (nicNieGinie): bez danych modułu murawy — zużycie z liczby meczów na boisku, pory roku i pogody, jak stara scena
        let zuzZapas = 0; if (!wm) try { zuzZapas = zuzycieMurawy(s, kD as Parameters<typeof zuzycieMurawy>[1], (kD.poziom ?? 1) >= 7, pogodaW === "deszcz" || pogodaW === "snieg"); } catch { zuzZapas = 0.2; }
        const wk = wariantKoszenia(kD.nazwa, kD.poziom ?? 1);
        for (const mm of mats) ustawMurawe(mm, wm ? { wzor: wm.wzor, pasy: wm.pasy, wysokosc: wm.wysokoscMm, logo: wm.logo, sztuczna: wm.sztuczna, zuzycie: wm.zuzycie, snieg: wm.snieg > 0.3, mokro: pogodaW === "deszcz" ? 0.8 : 0, szron: szronMurawy } : { wzor: wk.wzor === "brak" ? "pasy" : wk.wzor, pasy: Math.max(18, wk.pasy), wysokosc: 10, zuzycie: zuzZapas, snieg: false, mokro: pogodaW === "deszcz" ? 0.8 : 0, szron: szronMurawy }); } // wysokość — parametr modułu murawy dobrany pomiarem do kontrastu pasów 6–9% (FILMY_ANALIZA §5, scripts/mecz3d/kontrast_murawy.py)
        if (kompNoc) { const kol = new Set<THREE.Color>(); stad.grupa.traverse((x) => { const kU = ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.murawa?.uKol?.value as THREE.Color | undefined; if (kU && !kol.has(kU)) { kol.add(kU); const h = { h: 0, s: 0, l: 0 }; kU.getHSL(h); kU.setHSL(h.h, h.s * BEZ_KOMPOZYTORA_NOC.nasMurawy, h.l); } }); }
      // klin kamery TV: otoczenie (drzewa, domy, lampy) między kamerą główną a linią boczną nie wchodzi w dół kadru
      const klinTV = stad.otoczenie ? klinKameryTV(stad.otoczenie, stad.grupa, 34) : null; if (klinTV) u.renderer.localClippingEnabled = true;
      if (noc) stad.grupa.traverse((x) => { (x as THREE.Mesh).castShadow = false; }); // noc: trybuny, dach, bandy, ławki, tunel i reklamy bez cienia (wyżej: jupitery)
      if (slonce && !slonce.target.parent) scena.add(slonce.target);
      // pudło cienia słońca wg kadru (cienSlonca): bez trójkątnych klinów cienia dachu na krawędzi stałego pudła ±38 m
      const cienS = slonce ? cienSlonca(slonce, { misa: [BOISKO.dl / 2 + 45, BOISKO.sz / 2 + 45] }) : null;
      // druga mapa cienia wokół akcji, miękkie krawędzie, jupitery skupione na akcji (three/tv/cienieMiekkie) — szczeble „wysoka” i „4K”
      const duzeCienie: THREE.Object3D[] = []; if (reg.jakosc.cienie > 1) { const kula = new THREE.Sphere(); scena.updateMatrixWorld(true);
        scena.traverse((x) => { const ms = x as THREE.Mesh; if (!ms.isMesh || !ms.castShadow) return; const g = ms.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (kula.copy(g.boundingSphere!).applyMatrix4(ms.matrixWorld).radius > 9) duzeCienie.push(ms); });
        for (const sp of sw.spoty) { const b = reg.jakosc.nazwa === "4K" && !ios ? 2048 : 1024; sp.shadow.mapSize.set(b, b); } }
      const cienieSc = reg.jakosc.cienie > 1 ? cienieSceny(scena, { slonce: slonce?.castShadow ? slonce : null, jupitery: noc && dys?.dyscyplina !== "futsal" ? sw.spoty : [], statyczne: duzeCienie, bok: ios ? 1024 : 2048 }) : null;
      let celKadru: ArrayLike<number> = [0, 0, 0]; // punkt, na który patrzy kamera (ekspozycjaKadru — pętla meczu i przedmeczu)
      let lekkiC = false, oszcz: ReturnType<typeof oszczedneCienie> | undefined, lampyC: ReturnType<typeof cienieLamp> | undefined;
      const cienieKadru = () => { przygotujKlatke(u!.renderer as THREE.WebGLRenderer, kamera); if (lampyC === undefined) lampyC = dys && (dys.dyscyplina === "futsal" || noc) ? cienieLamp(scena, lampyObiektu(stad.grupa), () => [postacie.values(), sedziowie3d.values()]) : null; lampyC?.klatka(); if (!u!.renderer.shadowMap.enabled) return; if (slonce?.castShadow) cienS?.klatka(kamera); cienieSc?.klatka(kamera, celKadru); if (oszcz === undefined) oszcz = oszczedneCienie(scena, slonce, () => cienieSc?.promien() ?? 0, () => [postacie.values(), sedziowie3d.values()]); if (!lekkiC) { lekkiC = true; cienZLzejszej(u!.renderer as THREE.WebGLRenderer, scena, () => (cienieSc?.promien() ?? 99) > 8); } drobiazgiZDaleka(u!.renderer as THREE.WebGLRenderer, scena, kamera); oszcz?.klatka(kamera); };
      // —— rdzeń meczu ——
      HALA?.start(); // hala: mecz od pierwszej minuty przy każdej budowie sceny (ten sam przebieg z klucza)
      const od = HALA ? odgrywaczHali(HALA, { pogoda: {}, aiSedziow: aiSedziowFP(HALA.h.zrodlo.dyscyplina), ...(dys ? { podloze: podlozeZProfilu(dys) } : {}) }) : odgrywaczMeczu(s, m, { tryb: "skrot", ...(o.powtorkaAkcji ? { klasyczny: true, sekPowtorki: o.powtorkaAkcji.sek } : {}), aiSesji6: o.aiSesji6 ?? true, sedziowie: true, graczSd: o.sterowany ? (m.dom.naBoisku.includes(o.sterowany) ? 0 : 1) : undefined, pogoda: { mokro: o.pogoda === "deszcz", snieg: o.pogoda === "snieg" },
        ...(dys ? { dyscyplina: dys.dyscyplina, podloze: podlozeZProfilu(dys) } : {}) });
      if (ster) od.sterowany = ster;
      const rez = new Rezyser(1, dys?.kamera); // kamera główna po stronie +z: gospodarze (1. połowa) atakują w prawo ekranu
      odRef.current = od;
      const kamera = new THREE.PerspectiveCamera(31, W() / H(), 0.5, 1500);
      // —— postacie ——
      morfyPolowki(u!.renderer as THREE.WebGLRenderer); kartaKompresji(u!.renderer as THREE.WebGLRenderer); const zwalnianie = new Zwalnianie(), miejsce = new Miejsce(); let nastKszt = 0; /* puste kształty odmian siatek: 2 ms naraz */ (narz as { zwalnianie?: unknown }).zwalnianie = zwalnianie; // 2.2.0: kto zszedł na dobre (zmiana, czerwona), zwalnia pamięć
      const przen = new Przenikanie(u!.renderer.domElement); const czasPowt = { t: 0 }, real = new RealizacjaPowtorek(s, m, scena, u!.renderer.domElement.parentElement), pomocMed = new PomocMedyczna(s, m, scena, lekka, dataSceny), ludzie3d = new Ludzie3D(s, m, scena, lekka, dataSceny, () => { let w: THREE.Mesh | null = null; pilka.traverse((x) => { if (!w && (x as THREE.Mesh).isMesh) w = x as THREE.Mesh; }); return w; }), podp = new Podpowiedzi(scena, u!.renderer.domElement.parentElement), krople = new KropleObiektywu(u!.renderer.domElement.parentElement, pogodaW === 'deszcz'); (od as unknown as { nagrywaj?: boolean }).nagrywaj = true;
      const postacie = new Map<string, Postac>(); narz.postacie = postacie; poZwolnieniu.push(() => postacie.clear(), zwolnijFryzury); narz.ustawLod = ustawLodSceny; if (diagStartu) (window as unknown as { __scenaTestu?: THREE.Scene }).__scenaTestu = scena; // testy tożsamości (zrzuty.mjs --tozsamosc)
      const kapitanowie: [string | null, string | null] = HALA ? [0, 1].map((sd) => HALA.h.kapitanowie?.[sd] ?? HALA.h.zrodlo.sklady[sd][1] ?? null) as [string | null, string | null]
        : [m.dom, m.gosc].map((z) => { try { return (z as { opaska?: string }).opaska ?? opaskaNaBoisku(s, z.klubId, z.naBoisku); } catch { return null; } }) as [string | null, string | null];
      // [mecz3d] 2.1.24 (audyt koordynatora): opaska w barwach klubu / wg rozgrywek — ten sam strojMeczu co stara scena (Mecz3D.smSd),
      // liczona raz na drużynę; hala / plaża i błąd — dawna żółta „C”
      const OPASKA_ZAPAS = { kolor: "#f2c418", napis: "C" };
      // G41 (S7, 2.1.27): opaska kapitana w hali i na plaży z tego samego wzoru co 11 × 11 (znak rozgrywek z projektu kompletu, herb)
      const opaskaSd = ([m.dom, m.gosc] as const).map((z, sd) => { if (HALA) { try { const pr = HALA.h.projekt?.(sd as 0 | 1); return opaskaHali({ dyscyplina: HALA.h.zrodlo.dyscyplina, druzyna: { id: z.klubId, nazwa: HALA.h.nazwy[sd] }, barwy: ((k) => (k && kontrastKolorow(k.baza, k.dodatek) >= 1.5 ? [k.baza, k.dodatek] as [string, string] : barwyKlubu(HALA.h.nazwy[sd])))((sd === 0 ? o.stroje?.dom : o.stroje?.gosc)?.pole), naszywki: pr?.naszywki, herb: pr?.herb }) ?? OPASKA_ZAPAS; } catch { return OPASKA_ZAPAS; } } try { return strojMeczu(s, m, z.klubId, { bezEdycji: true, kit: (sd === 0 ? o.stroje?.dom : o.stroje?.gosc)?.pole }).opaski(true)?.kapitan ?? OPASKA_ZAPAS; } catch { return OPASKA_ZAPAS; } });
      const kolorKoszulki = new Map<string, string>();
      const ZALOBA = !HALA && zalobaMeczu(s, m) ? { kolor: "#111111" } : null; // 2.2.0: czarna opaska żałobna u każdego zawodnika (pamięć zmarłego kibica)
      const nalozOpaske = (id: string, kap: boolean) => { const p = postacie.get(id), c = od.ciala.get(id); if (!p?.rig || !c) return;
        const rigO = p.rig, wzorO = kap ? opaskaSd[c.sd] : null; if (wTleMeczu()) { void poKolei(() => (anul ? undefined : opaskaKapitana3DKroki(rigO, wzorO, lekka, kolorKoszulki.get(id), ZALOBA)), true).catch(() => undefined); return; }
        try { opaskaKapitana3D(rigO, wzorO, lekka, kolorKoszulki.get(id), ZALOBA); } catch { /* model bez rig */ } };
      const kapHali = [...kapitanowie] as typeof kapitanowie; // hala / plaża: kapitanowie z protokołu
      const aktualizujOpaski = () => {
        // 2.2.0 hala / plaża: kapitan poza boiskiem (wykluczenie) → pierwszy zawodnik z pola składu, który gra; kapitan, który gra, nosi ją sam (MODEL)
        if (HALA) { for (const sd of [0, 1] as const) { const gra = (sd === 0 ? m.dom : m.gosc).naBoisku, wl = kapHali[sd]; if (!gra.length || !wl) continue;
          const nowy = gra.includes(wl) ? wl : HALA.h.zrodlo.sklady[sd].slice(1).find((x) => gra.includes(x)) ?? gra.find((x) => x !== HALA.h.zrodlo.sklady[sd][0]); if (!nowy || nowy === kapitanowie[sd]) continue;
          const stary = kapitanowie[sd]; kapitanowie[sd] = nowy; if (stary) nalozOpaske(stary, false); nalozOpaske(nowy, true); } return; }
        ([m.dom, m.gosc] as const).forEach((z, sd) => { const nowy = (z as { opaska?: string }).opaska; if (!nowy || nowy === kapitanowie[sd]) return;
          const stary = kapitanowie[sd]; kapitanowie[sd] = nowy; if (stary) nalozOpaske(stary, false); nalozOpaske(nowy, true); }); };
      // 2.1.20 (sesja 3, zlecenie sesji głównej): hala / plaża — komplet z nadrukami (sponsorzy, producent, herb) tym samym malarzem
      // co mecz 11 × 11 (wzorStroju.projektZOpcji → malujProjekt, rękawy w tej samej teksturze); jedna tekstura na drużynę i bramkarza
      const projektyHali = new Map<string, ProjektTekstura>(), rekawyHali = new Map<ProjektTekstura, THREE.Texture>(); // 2.2.0: rękawy osobno (znak ligi, sponsor) jak w 11 × 11
      const projektHali = (sd: 0 | 1, br: boolean, baza: string, dodatek: string, spodenki: string, getry: string, wzor?: string, kolnierz?: string): ProjektTekstura | undefined => {
        if (lekka || typeof document === "undefined" || !HALA?.h.projekt) return undefined;
        const kl = `${sd}|${br}`; const jest = projektyHali.get(kl); if (jest) return jest;
        const cv = document.createElement("canvas"), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
        const pt: ProjektTekstura = { tex, gotowe: { value: 0 } }; projektyHali.set(kl, pt);
        const n = projektKadrHali(s, HALA.h.zrodlo, HALA.h.projekt(sd));
        const pr = projektZOpcji({ baza, dodatek, wzor: wzor ?? "jednolity", spodenki, getry, kolnierz, bramkarz: br, sponsorzy: n.sponsorzy, naszywki: n.naszywki, herb: n.herb ?? null });
        const cR = document.createElement("canvas"), tR = new THREE.CanvasTexture(cR); tR.colorSpace = THREE.SRGBColorSpace; tR.anisotropy = 8; rekawyHali.set(pt, tR);
        pt.napisy = napisyProjektu(pr); pr.nazwisko = " "; // 2.3.0: numer i nazwisko w tkaninie (nadrukKoszulki)
        void Promise.all([malujProjekt(pr, 1024, cv, { rekawy: "osobno" }), malujRekawy(pr, 512, cR, { opaska3d: true, opaskiDrugie3d: true })]).then(async () => { for (const t of [tex, tR]) if (!(await skompresuj(t))) t.needsUpdate = true; pt.gotowe.value = 1; }).catch(() => undefined);
        return pt;
      };
      /** Postać rzuca i przyjmuje cień (szczeble z mapą bliską); malowana plamka pod stopami zostaje tylko bez map cieni. */
      const cienPostaci = (g: THREE.Object3D) => g.traverse((x) => { const ms = x as THREE.Mesh; if (!ms.isMesh) return; const wl = reg.jakosc.cienie > 1 || (dys?.dyscyplina === "plaza" && reg.jakosc.cienie > 0); if (ms.geometry.type === "CircleGeometry") { ms.visible = !wl; return; } ms.castShadow = wl; ms.receiveShadow = reg.jakosc.cienie > 1; });
      const dodajPostac = (id: string, /** Poprawka w obszarze sceny 3D (właściciel: sesja 4): 2.1.27 — rezerwowy plaży na czas przedmeczu (bez ciała rdzenia, poza mapą postaci meczu) */ rez?: { sd: 0 | 1; bramkarz: boolean }): Postac | undefined => {
        if (!rez && postacie.has(id)) return;
        const c = rez ?? od.ciala.get(id); if (!c) return;
        const z = s.zawodnicy[id], br = c.bramkarz, kol = c.sd === 0 ? barwyKlubu(kD.nazwa) : barwyKlubu(kG.nazwa);
        // stroje z doboru meczu (MeczNaZywo: PZPN IX/140 § 13 — bez kolizji barw, bramkarz kontrastuje), inaczej barwy klubu
        const sdK = o.stroje ? (c.sd === 0 ? o.stroje.dom : o.stroje.gosc) : undefined, lotny = !!HALA && br && HALA.stan.lotni[c.sd] === id;
        // 2.2.0: lotny bramkarz — koszulka bramkarska z własnym numerem, spodenki i getry drużyny, bez rękawic i ochraniaczy bramkarza
        const kit = sdK ? (lotny ? kitLotnegoFP(sdK) : sdK[br ? "br" : "pole"]) : undefined;
        const kos = kit?.baza ?? (br ? (c.sd === 0 ? "#f2c418" : "#16a34a") : c.sd === 0 ? barwy[0] : barwy[1]);
        const dod = kit?.dodatek ?? (br ? "#111111" : kol[1]);
        const zh = HALA?.h.zawodnik?.(id); // hala: numer i nazwisko z protokołu sesji 3
        // 2.1.20 (sesja 3, za zgodą sesji głównej): strój wg dyscypliny z profilu (Przepis 4 FIFA) — plaża boso, futsal podeszwa halowa
        // bez kołków; „IC” tylko gdy model postaci go zna (sesja 5), inaczej płaska podeszwa TF (to samo mapowanie co KORKI_3D sesji 5)
        const mp = (o.dyscyplina as { modelPostaci?: { boso?: true; korki?: string } } | undefined)?.modelPostaci;
        const strojDyscypliny = mp ? { ...(mp.boso ? { boso: true } : {}), ...(mp.korki ? { korki: ((RODZAJE_KORKOW as readonly string[]).includes(mp.korki) ? mp.korki : "TF") as RodzajKorkow } : {}) } : {};
        // bramkarz (Przepis 4 IFAB / FIFA Futsal Laws 2025/26 / Beach Soccer Laws 2024/25 — rękawice dozwolone; uzgodnienie S3–S4 24.12):
        // rękawice bramkarskie w każdej dyscyplinie (ta sama ścieżka stworzPostac w meczu oglądanym i granym). Długie spodnie, czapka
        // i ochraniacze kolan bramkarza idą z generatora ubioru (generatorUbioru → opcjeModeluUbioru / warstwyPoUtworzeniu), którego
        // ta scena jeszcze nie woła — do uzgodnienia z S5 (model postaci).
        // 2.2.0: w meczu osobista para z rejestru (marka, krój, wzór, imię albo nazwisko na rzepie) — dotąd nadpisywał ją jednolity kolor stroju;
        // hala i plaża: tylko bramkarze, którzy grają w rękawicach (graWRekawicachFP); lotny bramkarz — bez rękawic
        const dyF = (dys as { dyscyplina?: "futsal" | "plaza" } | undefined)?.dyscyplina, zPara = br && !lotny && (!dyF || graWRekawicachFP({ id, dna: z?.dna }, dyF));
        const strojBramkarza = br ? { rekawiczki: dod, rekawiceBr: { dlon: dod } } : {}; // kolor rękawic = dodatek stroju bramkarza (MODEL)
        const pt = HALA?.h.projekt ? projektHali(c.sd, br, kos, dod, kit?.spodenki ?? (br ? "#111111" : kol[1]), kit?.getry ?? kos, pelnyWzor(kit), (kit as { kolnierz?: string } | undefined)?.kolnierz) : undefined;
        // [mecz3d] 2.1.24: haki sesji 5 — opcje ubioru PRZED budową (opcjeModeluUbioru), warstwy po budowie (warstwyPoUtworzeniu)
        const kh: KontekstPostaci = { id, sd: c.sd, bramkarz: br && !lotny, zawodnik: z, s, m, lekka, hala: !!HALA, pogoda: pogodaW, data: dataSceny, godz: stu7?.godz ?? o.godz, noc, wieczor, ...tempDysc,
          kit: { baza: kos, dodatek: dod, wzor: kit?.wzor, wzorSvg: pelnyWzor(kit), wyglad: (kit as { wyglad?: unknown } | undefined)?.wyglad, spodenki: kit?.spodenki ?? (br ? "#111111" : kol[1]), getry: kit?.getry ?? kos, kolnierz: (kit as { kolnierz?: string } | undefined)?.kolnierz } };
        const oh = { ...(!z && HALA ? wyglad3D(osobaBezKadry(id, br), { poziom: m.poziom }) : {}), ...opcjeZHakow(kh) }; /* 2.2.0: zawodnik AI hali i plaży — własna osoba */ // po wyglądzie, przed regułami dyscypliny (plaża boso, podeszwa halowa wygrywa), kolorami kompletu i numerem
        const paraBr = !br ? {} : !zPara ? { rekawiczki: undefined, rekawiceBr: undefined } : oh.rekawiceBr ? { rekawiczki: oh.rekawiczki, rekawiceBr: oh.rekawiceBr, rekawiceMarka: oh.rekawiceMarka } : {};
        const p = stworzPostac({ ...wyglad3D(z, { poziom: m.poziom }), ...oh, ...strojDyscypliny, ...strojBramkarza, ...paraBr, ...((oh as { podeszwaFP?: RodzajKorkow }).podeszwaFP ? { korki: (oh as { podeszwaFP?: RodzajKorkow }).podeszwaFP } : {}), ...(pt ? { projekt: pt } : {}), koszulka: kos, dodatek: dod, spodenki: kit?.spodenki ?? (br ? "#111111" : kol[1]), getry: kit?.getry ?? kos, ...(kit ? { wzor: pelnyWzor(kit) as typeof kit.wzor } : {}), nr: oh.nr ?? z?.numer ?? zh?.numer ?? 0, nazwisko: oh.nazwisko ?? (z && HALA ? napisNaKoszulce(z, { poziom: m.poziom || 1, zawszeNapis: true }) : z?.nazwisko) ?? zh?.nazwisko, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true, lekka });
        { const tR = pt && rekawyHali.get(pt); if (tR && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, tR, pt!.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); }
        // opaska kapitana (Przepis 4 — 11 × 11 i hala / plaża): 11 × 11 — hierarchia kapitanów silnika; hala — kapitan z protokołu
        // albo pierwszy zawodnik z pola składu (MODEL do czasu protokołu sesji 3); bryła na lewym ramieniu (wyglad3d2110)
        kolorKoszulki.set(id, kos);
        if (p.rig && (ZALOBA || id === kapitanowie[c.sd])) { try { opaskaKapitana3D(p.rig, id === kapitanowie[c.sd] ? opaskaSd[c.sd] : null, lekka, kos, ZALOBA); } catch { /* model bez rig */ } }
        if (p.rig && br && !lotny && dys) { try { const oc = ochraniaczeBramkarzaFP(id, dys.dyscyplina as "futsal" | "plaza", kit?.spodenki ?? "#111111"); if (oc.kolana && !(oh as { lajkryDlugie?: boolean }).lajkryDlugie) ochraniaczeKolan(p.rig, oc.kolana); if (oc.lokcie && !oh.dlugiRekaw) ochraniaczeLokci(p.rig, oc.lokcie, lekka); } catch { /* model bez rig */ } } // 2.2.0: miękkie ochraniacze (Przepis 4.4)
        wywolajHakiPostaci(p, kh); // [mecz3d] 2.1.24: hak sesji 5 (generator ubioru) — warstwy po budowie
        cienPostaci(p.g);
        // ręce nie wchodzą w biodra, spodenki, uda ani tułów (strażnik stroju sesji 5): korekta PO mikserze (klatkaRig → poMikserze)
        if (p.rig) { const inr = new InercjaPozy(); p.rig.poMikserze = (r) => { inr.krok(r.kosci, od.t + czasPowt.t); if (!((p.g.userData.lodAkt ?? 0) > 0)) korygujRece(r.kosci, r.korzen); }; } // G4.25: wygładzanie inercyjne przejść na każdym LOD (kamera TV = LOD 1/2); korekta rąk tylko z bliska
        wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); // 2.1.27: też strój i buty planu bliskiego (tekstury morfów −~60 MB). 2.1.26: kształt osoby w siatkach planów 1–2 zamiast tekstury morfów na osobę (pamięć iPhone'a)
        // 2.1.27 (tożsamość, koordynator: nr 59 z włosami w dzień, łysy nocą): postać oznaczona od utworzenia (lodAkt 0) — moduły sceny
        // rozpoznają postacie po userData.lodAkt (przedmecz: przycinanieKorytarza pomija je); bez znacznika przed pierwszą zmianą LOD
        // korytarz tunelu przycinał materiały postaci — nocą wspólny materiał czapki zimowej znikał, a włosy pod nią były już przycięte
        p.g.userData.lodAkt ??= 0;
        if (anul) { porzuconaOsoba(p); return undefined; } /* mecz zamknięty, zanim ta osoba powstała */ scena.add(p.g); if (rez) return p; postacie.set(id, p); return undefined;
      };
/** dodajPostac w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
const dodajPostacKroki = async (id: string, /** Poprawka w obszarze sceny 3D (właściciel: sesja 4): 2.1.27 — rezerwowy plaży na czas przedmeczu (bez ciała rdzenia, poza mapą postaci meczu) */ rez?: { sd: 0 | 1; bramkarz: boolean }): Promise<Postac | undefined> => {
        if (!rez && postacie.has(id)) return;
        if (pora()) await oddechKroku(); const c = rez ?? od.ciala.get(id); if (pora()) await oddechKroku(); if (!c) return;
        if (pora()) await oddechKroku(); const z = s.zawodnicy[id], br = c.bramkarz, kol = c.sd === 0 ? barwyKlubu(kD.nazwa) : barwyKlubu(kG.nazwa);
        // stroje z doboru meczu (MeczNaZywo: PZPN IX/140 § 13 — bez kolizji barw, bramkarz kontrastuje), inaczej barwy klubu
        if (pora()) await oddechKroku(); const sdK = o.stroje ? (c.sd === 0 ? o.stroje.dom : o.stroje.gosc) : undefined, lotny = !!HALA && br && HALA.stan.lotni[c.sd] === id;
        // 2.2.0: lotny bramkarz — koszulka bramkarska z własnym numerem, spodenki i getry drużyny, bez rękawic i ochraniaczy bramkarza
        if (pora()) await oddechKroku(); const kit = sdK ? (lotny ? kitLotnegoFP(sdK) : sdK[br ? "br" : "pole"]) : undefined;
        if (pora()) await oddechKroku(); const kos = kit?.baza ?? (br ? (c.sd === 0 ? "#f2c418" : "#16a34a") : c.sd === 0 ? barwy[0] : barwy[1]);
        if (pora()) await oddechKroku(); const dod = kit?.dodatek ?? (br ? "#111111" : kol[1]);
        if (pora()) await oddechKroku(); const zh = HALA?.h.zawodnik?.(id); // hala: numer i nazwisko z protokołu sesji 3
        // 2.1.20 (sesja 3, za zgodą sesji głównej): strój wg dyscypliny z profilu (Przepis 4 FIFA) — plaża boso, futsal podeszwa halowa
        // bez kołków; „IC” tylko gdy model postaci go zna (sesja 5), inaczej płaska podeszwa TF (to samo mapowanie co KORKI_3D sesji 5)
        if (pora()) await oddechKroku(); const mp = (o.dyscyplina as { modelPostaci?: { boso?: true; korki?: string } } | undefined)?.modelPostaci;
        if (pora()) await oddechKroku(); const strojDyscypliny = mp ? { ...(mp.boso ? { boso: true } : {}), ...(mp.korki ? { korki: ((RODZAJE_KORKOW as readonly string[]).includes(mp.korki) ? mp.korki : "TF") as RodzajKorkow } : {}) } : {};
        // bramkarz (Przepis 4 IFAB / FIFA Futsal Laws 2025/26 / Beach Soccer Laws 2024/25 — rękawice dozwolone; uzgodnienie S3–S4 24.12):
        // rękawice bramkarskie w każdej dyscyplinie (ta sama ścieżka stworzPostac w meczu oglądanym i granym). Długie spodnie, czapka
        // i ochraniacze kolan bramkarza idą z generatora ubioru (generatorUbioru → opcjeModeluUbioru / warstwyPoUtworzeniu), którego
        // ta scena jeszcze nie woła — do uzgodnienia z S5 (model postaci).
        // 2.2.0: w meczu osobista para z rejestru (marka, krój, wzór, imię albo nazwisko na rzepie) — dotąd nadpisywał ją jednolity kolor stroju;
        // hala i plaża: tylko bramkarze, którzy grają w rękawicach (graWRekawicachFP); lotny bramkarz — bez rękawic
        if (pora()) await oddechKroku(); const dyF = (dys as { dyscyplina?: "futsal" | "plaza" } | undefined)?.dyscyplina, zPara = br && !lotny && (!dyF || graWRekawicachFP({ id, dna: z?.dna }, dyF));
        if (pora()) await oddechKroku(); const strojBramkarza = br ? { rekawiczki: dod, rekawiceBr: { dlon: dod } } : {}; // kolor rękawic = dodatek stroju bramkarza (MODEL)
        if (pora()) await oddechKroku(); const pt = HALA?.h.projekt ? projektHali(c.sd, br, kos, dod, kit?.spodenki ?? (br ? "#111111" : kol[1]), kit?.getry ?? kos, pelnyWzor(kit), (kit as { kolnierz?: string } | undefined)?.kolnierz) : undefined;
        // [mecz3d] 2.1.24: haki sesji 5 — opcje ubioru PRZED budową (opcjeModeluUbioru), warstwy po budowie (warstwyPoUtworzeniu)
        if (pora()) await oddechKroku(); const kh: KontekstPostaci = { id, sd: c.sd, bramkarz: br && !lotny, zawodnik: z, s, m, lekka, hala: !!HALA, pogoda: pogodaW, data: dataSceny, godz: stu7?.godz ?? o.godz, noc, wieczor, ...tempDysc,
          kit: { baza: kos, dodatek: dod, wzor: kit?.wzor, wzorSvg: pelnyWzor(kit), wyglad: (kit as { wyglad?: unknown } | undefined)?.wyglad, spodenki: kit?.spodenki ?? (br ? "#111111" : kol[1]), getry: kit?.getry ?? kos, kolnierz: (kit as { kolnierz?: string } | undefined)?.kolnierz } };
        if (pora()) await oddechKroku(); const oh = { ...(!z && HALA ? wyglad3D(osobaBezKadry(id, br), { poziom: m.poziom }) : {}), ...opcjeZHakow(kh) }; /* 2.2.0: zawodnik AI hali i plaży — własna osoba */ // po wyglądzie, przed regułami dyscypliny (plaża boso, podeszwa halowa wygrywa), kolorami kompletu i numerem
        if (pora()) await oddechKroku(); const paraBr = !br ? {} : !zPara ? { rekawiczki: undefined, rekawiceBr: undefined } : oh.rekawiceBr ? { rekawiczki: oh.rekawiczki, rekawiceBr: oh.rekawiceBr, rekawiceMarka: oh.rekawiceMarka } : {};
        if (pora()) await oddechKroku(); const p = (await stworzPostacKroki({ ...wyglad3D(z, { poziom: m.poziom }), ...oh, ...strojDyscypliny, ...strojBramkarza, ...paraBr, ...((oh as { podeszwaFP?: RodzajKorkow }).podeszwaFP ? { korki: (oh as { podeszwaFP?: RodzajKorkow }).podeszwaFP } : {}), ...(pt ? { projekt: pt } : {}), koszulka: kos, dodatek: dod, spodenki: kit?.spodenki ?? (br ? "#111111" : kol[1]), getry: kit?.getry ?? kos, ...(kit ? { wzor: pelnyWzor(kit) as typeof kit.wzor } : {}), nr: oh.nr ?? z?.numer ?? zh?.numer ?? 0, nazwisko: oh.nazwisko ?? (z && HALA ? napisNaKoszulce(z, { poziom: m.poziom || 1, zawszeNapis: true }) : z?.nazwisko) ?? zh?.nazwisko, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true, lekka }));
        if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const tR = pt && rekawyHali.get(pt); if (pora()) await oddechKroku(); if (tR && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, tR, pt!.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); }
        // opaska kapitana (Przepis 4 — 11 × 11 i hala / plaża): 11 × 11 — hierarchia kapitanów silnika; hala — kapitan z protokołu
        // albo pierwszy zawodnik z pola składu (MODEL do czasu protokołu sesji 3); bryła na lewym ramieniu (wyglad3d2110)
        if (pora()) await oddechKroku(); kolorKoszulki.set(id, kos);
        if (pora()) await oddechKroku(); if (p.rig && (ZALOBA || id === kapitanowie[c.sd])) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); (await opaskaKapitana3DKroki(p.rig, id === kapitanowie[c.sd] ? opaskaSd[c.sd] : null, lekka, kos, ZALOBA)); } catch { /* model bez rig */ } }
        if (pora()) await oddechKroku(); if (p.rig && br && !lotny && dys) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); const oc = ochraniaczeBramkarzaFP(id, dys.dyscyplina as "futsal" | "plaza", kit?.spodenki ?? "#111111"); if (pora()) await oddechKroku(); if (oc.kolana && !(oh as { lajkryDlugie?: boolean }).lajkryDlugie) ochraniaczeKolan(p.rig, oc.kolana); if (pora()) await oddechKroku(); if (oc.lokcie && !oh.dlugiRekaw) ochraniaczeLokci(p.rig, oc.lokcie, lekka); } catch { /* model bez rig */ } } // 2.2.0: miękkie ochraniacze (Przepis 4.4)
        if (pora()) await oddechKroku(); (await wywolajHakiPostaciKroki(p, kh)); // [mecz3d] 2.1.24: hak sesji 5 (generator ubioru) — warstwy po budowie
        if (pora()) await oddechKroku(); cienPostaci(p.g);
        // ręce nie wchodzą w biodra, spodenki, uda ani tułów (strażnik stroju sesji 5): korekta PO mikserze (klatkaRig → poMikserze)
        if (pora()) await oddechKroku(); if (p.rig) { if (pora()) await oddechKroku(); const inr = new InercjaPozy(); if (pora()) await oddechKroku(); p.rig.poMikserze = (r) => { inr.krok(r.kosci, od.t + czasPowt.t); if (!((p.g.userData.lodAkt ?? 0) > 0)) korygujRece(r.kosci, r.korzen); }; } // G4.25: wygładzanie inercyjne przejść na każdym LOD (kamera TV = LOD 1/2); korekta rąk tylko z bliska
        if (pora()) await oddechKroku(); wypalKsztaltLod(p.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(p.g); // 2.1.27: też strój i buty planu bliskiego (tekstury morfów −~60 MB). 2.1.26: kształt osoby w siatkach planów 1–2 zamiast tekstury morfów na osobę (pamięć iPhone'a)
        // 2.1.27 (tożsamość, koordynator: nr 59 z włosami w dzień, łysy nocą): postać oznaczona od utworzenia (lodAkt 0) — moduły sceny
        // rozpoznają postacie po userData.lodAkt (przedmecz: przycinanieKorytarza pomija je); bez znacznika przed pierwszą zmianą LOD
        // korytarz tunelu przycinał materiały postaci — nocą wspólny materiał czapki zimowej znikał, a włosy pod nią były już przycięte
        if (pora()) await oddechKroku(); p.g.userData.lodAkt ??= 0;
        if (pora()) await oddechKroku(); if (anul) { porzuconaOsoba(p); return undefined; } /* mecz zamknięty, zanim ta osoba powstała */ scena.add(p.g); if (pora()) await oddechKroku(); if (rez) return p; if (pora()) await oddechKroku(); postacie.set(id, p); if (pora()) await oddechKroku(); return undefined;
      };
      const wBudowie = new Set<string>(), rezerwa = new Map<string, { p: Postac; br: boolean }>(); /* gotowi zmiennicy, jeszcze poza boiskiem */
      const zRezerwy = (id: string): boolean => { const q = rezerwa.get(id), c = od.ciala.get(id); if (!q || !c) return false; rezerwa.delete(id); if (q.br !== !!c.bramkarz || (HALA && c.bramkarz && HALA.stan.lotni[c.sd] === id)) { q.p.g.removeFromParent(); return false; } if (!q.p.g.parent) scena.add(q.p.g); q.p.g.visible = true; postacie.set(id, q.p); if (id === kapitanowie[c.sd]) nalozOpaske(id, true); return true; };
      const przygotuj = (id: string, sd: 0 | 1, pilnie: boolean): Promise<void> => { wBudowie.add(id); const br = s.zawodnicy[id]?.poz === "BR"; return poKolei(() => (anul || postacie.has(id) ? undefined : zSiatkamiModelu(() => dodajPostacKroki(id, { sd, bramkarz: br }), (p) => { if (!p) return; p.g.visible = false; /* stoi w scenie na środku boiska tylko na czas przygotowania */ krotszeListy(p); /* listy i lżejsze atrybuty poza klatką gry */ })), pilnie).then(async (p) => { if (!p) return; await poKolei(() => (u ? rozgrzejOsobe(u.renderer as THREE.WebGLRenderer, scena, celSceny as THREE.WebGLRenderTarget | null, p.g, () => anul) : undefined), pilnie); p.g.removeFromParent(); rezerwa.set(id, { p, br }); if (od.ciala.has(id)) zRezerwy(id); }).catch((e) => console.warn("[mecz3d] zmiennik", id, e)).finally(() => { wBudowie.delete(id); }); };
      const dobuduj = () => { for (const id of od.ciala.keys()) { if (postacie.has(id) || wBudowie.has(id) || zRezerwy(id)) continue; if (odRazu()) { dodajPostac(id); continue; } wBudowie.add(id); void poKolei(() => (anul ? undefined : zSiatkamiModelu(() => dodajPostacKroki(id))), true).catch((e) => console.warn("[mecz3d] zmiennik", id, e)).finally(() => wBudowie.delete(id)); } };
      (od as unknown as { maPostac?: (id: string) => boolean }).maPostac = (id) => postacie.has(id); /* zmiana przy linii czeka, aż zmiennik stoi */ silnikSceny = od;
      /** Decyzja o zmianie (gracza albo trenera rywala) zapada przed wejściem przy linii: budowa rusza od razu. */
      const zmianyWczesniej = () => { if (HALA || o.powtorkaAkcji || odRazu()) return; for (const sd of [0, 1] as const) for (const id of (sd ? m.gosc : m.dom).naBoisku) if (!postacie.has(id) && !od.ciala.has(id) && !rezerwa.has(id) && !wBudowie.has(id)) { miejsce.zmiana(); void przygotuj(id, sd, true); } };
      { let i = 0; for (const id of od.ciala.keys()) { await poKolei(() => dodajPostacKroki(id)); ekranSkladow.postep(++i, od.ciala.size); await porcja(); if (anul) return; } }
      (diagStartu ? faza2 : faza)("postacie");
      // diagnostyka powtórki akcji (test_powtorki_nz): postacie w scenie wg drużyny i bramkarze (ciała rdzenia, widoczne siatki)
      if (o.powtorkaAkcji) (window as unknown as { __powtorkaAkcji3d?: () => unknown }).__powtorkaAkcji3d = () => { const r = { ciala: [0, 0], bramkarze: [0, 0], widoczne: [0, 0] };
        for (const c of od.ciala.values()) { r.ciala[c.sd]++; if (c.bramkarz) r.bramkarze[c.sd]++; if (postacie.get(c.id)?.g.visible) r.widoczne[c.sd]++; } return r; };
      // —— zespół sędziowski (AI sesji 6: engine/aiSedziow3d) — strój kolegium rozgrywek, gesty IFAB z klipów studia ruchu ——
      void ladujRuchStudio().catch(() => false);
      const strojS = (() => { try { if (o.stroje?.kompletSedziow) return parametrySedziego3d(o.stroje.kompletSedziow, pogodaW === "snieg"); const kpl = zKompletemSedziow(dobierzStroje(kD, kG, m.moja === "gosc" ? "gosc" : "dom"), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom, m.puchar?.nazwa, false, kolegiumZWoj((kD as { woj?: string }).woj), s.sezon).kompletSedziow; return parametrySedziego3d(kpl, pogodaW === "snieg"); } catch { return { koszulka: "#161616", dodatek: "#e8e8e8", spodenki: "#111111", getry: "#111111" }; } })();
      const sedziowie3d = new Map<string, Postac>(), rekwizyty = new Map<string, Rekwizyty>(); poZwolnieniu.push(() => { sedziowie3d.clear(); rekwizyty.clear(); });
      // dźwięk meczu (silnik dzwiek/): start przy pierwszym dotknięciu (wymóg przeglądarek), gwizdek sędziego z intencji AI — raz na (t, rodzaj)
      const gwizdniete = new Set<string>(); let dzwiekStart = false;
      const startDz = () => { if (dzwiekStart) return; if (oRef.current.ukryta) { window.addEventListener("pointerdown", startDz, { once: true }); return; } dzwiekStart = true; try { startDzwieku(Math.min(1, (o.widzowie ?? reg.jakosc.tlum) / 26000)); } catch { /* bez dźwięku */ } }; przedZwolnieniem.push(() => window.removeEventListener("pointerdown", startDz), () => { if (dzwiekStart) stopDzwieku(); });
      window.addEventListener("pointerdown", startDz, { once: true });
      const klubowiAs = (() => { try { return !HALA && zespolSedziowski3D(s, m).asystenci === "klubowi"; } catch { return false; } })(); // 2.2.0: klasy A–C bez asystentów związkowych — dwaj klubowi w dresach swoich klubów (jak stara scena)
      const dodajSedziego = (id: string) => {
        // 2.1.26 (S5): ubiór sędziego z generatora przez hak (jak opcjeSedziego3d / warstwySedziego starej sceny); bez haka — strój kolegium
        const ks: KontekstSedziego = { id, s, m, lekka, pogoda: pogodaW, data: dataSceny, godz: stu7?.godz ?? o.godz, ...tempDysc, strojS: strojS as Record<string, unknown> };
        // Poprawka w obszarze sceny 3D (właściciel: sesja 4) — G56 (sesja 3): na plaży sędziowie boso, jak zawodnicy (opcja `boso` modelu
        // postaci sesji 5: bez butów, getrów i skarpet, bose stopy — każdy poziom LOD; sprzęt i warstwy ubioru bez getrów). Przepisy Gry
        // w Piłkę Nożną Plażową FIFA 2024/25 (Przepis 4 — obuwie zawodników niedozwolone) o sędziach nie mówią — praktyka BSWW = MODEL
        // (README futsalPlaza, nagrania transmisji): krótki rękaw, gołe nogi (bez lajkr, termo i rękawiczek), bez znaku producenta i naszywki
        // kolegium; kolor koszulki — komplet kolegium jak dotąd (odmienny od obu drużyn i bramkarzy). Po haku ubioru, żeby wygrał.
        const plazaS = (o.dyscyplina as { modelPostaci?: { boso?: true } } | undefined)?.modelPostaci?.boso ? { boso: true, lajkry: undefined, lajkryDlugie: false, termo: undefined, rekawiczki: undefined, dlugiRekaw: false, producent: undefined, naszywka: false } : {};
        const klubowy = klubowiAs && (id === "A1" || id === "A2");
        const p = stworzPostac({ ...wyglad3D(undefined, { poziom: m.poziom }), ...(klubowy ? { ...parametryKlubowegoAsystenta3d(barwyKlubu(id === "A1" ? kD.nazwa : kG.nazwa)[0]), cywil: undefined, dlugiRekaw: true, buty: "#17191d", butyAkcent: "#d9dce0", dna: dnaOsoby("inna", `asystent|${id === "A1" ? m.dom.klubId : m.gosc.klubId}`), rola: "inna" } : { ...strojS, ...opcjeSedziegoZHakow(ks) }), ...plazaS, nr: 0, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 13, 977), model: true, lekka } as Parameters<typeof stworzPostac>[0]);
        if (!klubowy) wywolajHakiSedziego(p, ks); else dresAsystenta(p, barwyKlubu(id === "A1" ? kD.nazwa : kG.nazwa)[0], lekka);
        cienPostaci(p.g);
        if (p.rig) { const inr = new InercjaPozy(); p.rig.poMikserze = (r) => { inr.krok(r.kosci, od.t + czasPowt.t); if (!((p.g.userData.lodAkt ?? 0) > 1)) korygujRece(r.kosci, r.korzen, 0.03); }; } // G4.25: wygładzanie inercyjne przejść na każdym LOD (kamera TV = LOD 1/2); korekta rąk tylko z bliska
        rekwizyty.set(id, dodajRekwizyty(p.g, p.rig, id));
        p.g.userData.sedziaMeczu = true; // krok boczny prawie wyprostowany (pilkarzModel)
        wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); p.g.userData.lodAkt ??= 0; if (anul) { porzuconaOsoba(p); return p; } scena.add(p.g); sedziowie3d.set(id, p); return p; // lodAkt — jak zawodnicy (tożsamość 2.1.27)
      };
/** dodajSedziego w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
const dodajSedziegoKroki = async (id: string) => {
        // 2.1.26 (S5): ubiór sędziego z generatora przez hak (jak opcjeSedziego3d / warstwySedziego starej sceny); bez haka — strój kolegium
        const ks: KontekstSedziego = { id, s, m, lekka, pogoda: pogodaW, data: dataSceny, godz: stu7?.godz ?? o.godz, ...tempDysc, strojS: strojS as Record<string, unknown> };
        // Poprawka w obszarze sceny 3D (właściciel: sesja 4) — G56 (sesja 3): na plaży sędziowie boso, jak zawodnicy (opcja `boso` modelu
        // postaci sesji 5: bez butów, getrów i skarpet, bose stopy — każdy poziom LOD; sprzęt i warstwy ubioru bez getrów). Przepisy Gry
        // w Piłkę Nożną Plażową FIFA 2024/25 (Przepis 4 — obuwie zawodników niedozwolone) o sędziach nie mówią — praktyka BSWW = MODEL
        // (README futsalPlaza, nagrania transmisji): krótki rękaw, gołe nogi (bez lajkr, termo i rękawiczek), bez znaku producenta i naszywki
        // kolegium; kolor koszulki — komplet kolegium jak dotąd (odmienny od obu drużyn i bramkarzy). Po haku ubioru, żeby wygrał.
        if (pora()) await oddechKroku(); const plazaS = (o.dyscyplina as { modelPostaci?: { boso?: true } } | undefined)?.modelPostaci?.boso ? { boso: true, lajkry: undefined, lajkryDlugie: false, termo: undefined, rekawiczki: undefined, dlugiRekaw: false, producent: undefined, naszywka: false } : {};
        if (pora()) await oddechKroku(); const klubowy = klubowiAs && (id === "A1" || id === "A2");
        if (pora()) await oddechKroku(); const p = (await stworzPostacKroki({ ...wyglad3D(undefined, { poziom: m.poziom }), ...(klubowy ? { ...parametryKlubowegoAsystenta3d(barwyKlubu(id === "A1" ? kD.nazwa : kG.nazwa)[0]), cywil: undefined, dlugiRekaw: true, buty: "#17191d", butyAkcent: "#d9dce0", dna: dnaOsoby("inna", `asystent|${id === "A1" ? m.dom.klubId : m.gosc.klubId}`), rola: "inna" } : { ...strojS, ...opcjeSedziegoZHakow(ks) }), ...plazaS, nr: 0, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 13, 977), model: true, lekka } as Parameters<typeof stworzPostac>[0]));
        if (pora()) await oddechKroku(); if (!klubowy) (await wywolajHakiSedziegoKroki(p, ks)); else dresAsystenta(p, barwyKlubu(id === "A1" ? kD.nazwa : kG.nazwa)[0], lekka);
        if (pora()) await oddechKroku(); cienPostaci(p.g);
        if (pora()) await oddechKroku(); if (p.rig) { if (pora()) await oddechKroku(); const inr = new InercjaPozy(); if (pora()) await oddechKroku(); p.rig.poMikserze = (r) => { inr.krok(r.kosci, od.t + czasPowt.t); if (!((p.g.userData.lodAkt ?? 0) > 1)) korygujRece(r.kosci, r.korzen, 0.03); }; } // G4.25: wygładzanie inercyjne przejść na każdym LOD (kamera TV = LOD 1/2); korekta rąk tylko z bliska
        if (pora()) await oddechKroku(); rekwizyty.set(id, dodajRekwizyty(p.g, p.rig, id));
        if (pora()) await oddechKroku(); p.g.userData.sedziaMeczu = true; // krok boczny prawie wyprostowany (pilkarzModel)
        if (pora()) await oddechKroku(); wypalKsztaltLod(p.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(p.g); if (pora()) await oddechKroku(); p.g.userData.lodAkt ??= 0; if (pora()) await oddechKroku(); if (anul) { porzuconaOsoba(p); return p; } scena.add(p.g); if (pora()) await oddechKroku(); sedziowie3d.set(id, p); if (pora()) await oddechKroku(); return p; // lodAkt — jak zawodnicy (tożsamość 2.1.27)
      };
      // oficjalna piłka rozgrywek (katalog 2026/27: wzór paneli, barwy, znak) — zimą wersja zimowa
      let matP: THREE.Material; try { const pS = pilkaSceny(s, m, HALA?.h as never, pogodaW); (globalThis as unknown as { __pilkaMeczu?: unknown }).__pilkaMeczu = pS; matP = materialPilki(pS.pilka, { zima: pS.zima, jakosc: reg.jakosc.tekstury >= 2048 ? 2 : 1, lekka }); } catch { matP = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }); }
      const pilka = new THREE.Mesh(new THREE.SphereGeometry(R_PILKI, 32, 22), matP), obrotP = new ObrotPilki(), smugaP = new SmugaPilki(matP), piasekP = new PilkaNaPiasku(stad.grupa.userData.terenPiasku as ((x: number, z: number) => number) | undefined, stad.grupa); // zawsze prawdziwy rozmiar z przepisów (engine/przepisyIfab/wymiary), w każdej kamerze; piłka się toczy i kręci (obrotPilki.ts)
      pilka.castShadow = reg.jakosc.cienie > 0; scena.add(pilka);
      // Astra test-7 → MeczGrany3D: miękki cień kontaktowy piłki (detaleBoiska — ten sam moduł co stara scena); bez niego piłka „wisi”
      // nad murawą (szczebel bez mapy cieni: brak cienia, z mapą: cień słońca odsunięty i rozmyty w kilku tekselach)
      const cienP = cienKontaktu(); cienP.renderOrder = 1; scena.add(cienP);
      // znacznik sterowanego pod stopami: gładki pierścień (64 segmenty, bez kanciastości) z kreską kierunku, w barwie drużyny
      const pierscien = pierscienSterowanego(m.moja === "dom" ? barwy[0] : barwy[1]);
      { pierscien.position.y = 0.025; pierscien.renderOrder = 2; pierscien.visible = false; scena.add(pierscien); }
      // znacznik miejsca dośrodkowania przy rożnym (PLAN_MECZ3D pkt 19, film 6): pulsujący krąg na murawie w celu zagrania z rdzenia
      const kursorSfg = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 48), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.8, depthWrite: false }));
      kursorSfg.rotation.x = -Math.PI / 2; kursorSfg.position.y = 0.03; kursorSfg.renderOrder = 2; kursorSfg.visible = false; scena.add(kursorSfg);
      // cienie kontaktowe postaci (jedna siatka instancjonowana); cień słońca / jupiterów rzuca każda postać, także w kamerze TV (ok. 100 m) —
      // dalekie postacie to siatki planu 1–2 (2 wywołania na osobę), a bez cienia zawodnicy „wisieli” nad murawą
      try { ulepszObraz({ renderer: u.renderer, scena, kamera }, { kontakt: true, cienieDalekie: 0 }); } catch { /* scena bez szkieletów */ }
      // blask reflektorów i świateł LED (WebGL, szczeble z efektem „bloom”): nocą mocniej
      let composer: KompozytorTV | null = null, korekta: KompozytorTV["korekta"] | null = null, blask: KompozytorTV["blask"] | null = null; const porObr = noc ? "noc" : wieczor ? "zlota" : "dzien"; let nasBaza = obr.nasycenie;
      if (u.tryb === "webgl" && reg.jakosc.bloom) {
        // okluzja i głębia ostrości: szczeble „wysoka” i „4K” poza iPhonem (Safari: osobna tekstura głębi z MSAA = +60 MB na buforze 3×)
        const bogaty = reg.jakosc.dof && !ios;
        composer = new KompozytorTV(u.renderer, scena, kamera, { ao: bogaty, dof: bogaty, wygladz: !ios, blask: bogaty ? 5 : 4, jakoscAo: prof.nazwa === "komputer" ? 2 : 1, pora: porObr, pogoda: pogodaW ?? "slonce" });
        korekta = composer.korekta; blask = composer.blask; blask.threshold = obr.prog; blask.strength = obr.blask;
        korekta.uniforms.nas.value = nasBaza; korekta.uniforms.win.value = obr.winieta; composer.przyslona.klucz = obr.klucz; composer.przyslona.sila = dys ? 0 : 0.55; if (noc) composer.przyslona.do = 1.02; // nocą ciemne trybuny i niebo w kadrze nie rozjaśniają murawy
        korekta.uniforms.gora.value = noc && !dys ? NOC_TV.gora : 0; (korekta.uniforms.ton.value as THREE.Vector3).set(...obr.ton);
      }
      narz.tryb = u.tryb; narz.kompozytor = !!composer; narz.lancuch = composer ?? undefined; if (kompNoc && !composer) { u.renderer.toneMappingExposure *= BEZ_KOMPOZYTORA_NOC.ekspozycja; sw.hemi.intensity *= BEZ_KOMPOZYTORA_NOC.niebo; } let ekspBaza = u.renderer.toneMappingExposure, bliskosc = 0; narz.zblizenie = ZBLIZENIE; const blaskBaza: [number, number] = blask ? [blask.threshold, blask.strength] : [0, 0];
      /** Ekspozycja i blask kadru (zbliżenia: biel strojów i skóra bez przepaleń) — JEDNO miejsce dla pętli meczu i przedmeczu
       *  (S3: tunel, szpaler, losowanie — ta sama ekspozycja co w meczu). `blisko` — wymuszenie zbliżenia (ujęcie reżysera, studio);
       *  inaczej z odległości kamery od celu (< 15 m). Przejście w czasie ściennym `ms` (działa też przy zatrzymanej grze). */
      const ekspozycjaKadru = (poz: ArrayLike<number>, cel: ArrayLike<number>, blisko: boolean, ms: number) => {
        const dK = Math.hypot(poz[0] - cel[0], poz[1] - cel[1], poz[2] - cel[2]); celKadru = cel;
        const celB = blisko || dK < ZBLIZENIE.odleglosc ? 1 : 0;
        bliskosc += (celB - bliskosc) * (1 - Math.exp(-Math.min(0.25, ms / 1000) / ZBLIZENIE.tau)); if (Math.abs(bliskosc - celB) < 1e-3) bliskosc = celB;
        u!.renderer.toneMappingExposure = ekspBaza * (1 + ((noc ? ZBLIZENIE.ekspozycjaNoc : ZBLIZENIE.ekspozycja) - 1) * bliskosc);
        if (blask) { blask.threshold = blaskBaza[0] + (Math.max(blaskBaza[0], ZBLIZENIE.prog) - blaskBaza[0]) * bliskosc; blask.strength = blaskBaza[1] * (1 + (ZBLIZENIE.sila - 1) * bliskosc); }
        if (composer) { composer.ostrosc.odleglosc = dK; composer.ostrosc.sila = bliskosc * Math.min(1, Math.max(0, (16 - dK) / 8)); composer.ostrosc.strefa = Math.max(0.3, dK * 0.09); composer.okluzja.promien = 0.75 - 0.35 * bliskosc; } // tło za bohaterem miękkie jak z teleobiektywu
        narz.bliskosc = bliskosc; };
      // MSAA celu kompozytora (kontury postaci i linii): antialias płótna nie działa, gdy scena idzie przez EffectComposer, więc przy
      // gęstości pikseli < 2,5 (dpr × skala po przycięciu do pikseleMax: telefony na „średniej”, iPhone SE/XR, DPR 1) cel ma próbki
      // MSAA (WebGL2 — three r170 nie ma WebGL1); przy ≥ 2,5 (iPhone 17 Pro Max ×3) gęstość wygładza sama — bez kosztu.
      // 2.1.26: ekran ≥ 2,5 nie dostaje MSAA także po obniżeniu gęstości przez regulator (+222 MB w chwili przeciążenia, iPhone).
      // Zmiana gęstości przez regulator: nowa liczba próbek, cel odtwarzany przy następnym rysowaniu. Pomiar: zrzuty.mjs --msaa.
      // cel kompozytora to HalfFloat: wielopróbkowy bufor RGBA16F wymaga EXT_color_buffer_(half_)float — bez niego bez MSAA (czarny kadr)
      const msaaMozliwe = (() => { try { const e = u.renderer.extensions; return e.has("EXT_color_buffer_float") || e.has("EXT_color_buffer_half_float"); } catch { return false; } })();
      // bezpiecznik (koordynator): po (od)tworzeniu celu z MSAA — checkFramebufferStatus; niekompletny bufor (sterownik bez RGBA16F
      // wielopróbkowego) → na stałe 0 próbek, żeby na żadnym telefonie nie wyszedł czarny kadr
      let msaaZepsute = false, sprawdzMsaa = false;
      const probkiMsaa = (r: number) => (!msaaMozliwe || msaaZepsute ? 0 : narz.msaa ?? probkiMsaaEkranu(devicePixelRatio, r, PROBKI_MSAA));
      const celMsaaKompletny = (rt: THREE.WebGLRenderTarget): boolean => { try { const gl = u!.renderer.getContext(), pop = u!.renderer.getRenderTarget();
          u!.renderer.setRenderTarget(rt); const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER); u!.renderer.setRenderTarget(pop); return st === gl.FRAMEBUFFER_COMPLETE; } catch { return false; } };
      const rozmTlo = composer && !(reg.jakosc.dof && !ios) ? new RozmyteTlo(u!.renderer as THREE.WebGLRenderer, scena, kamera) : null; (narz as { rozmTlo?: unknown }).rozmTlo = rozmTlo;
      const ludzieKadru = function* () { for (const p of postacie.values()) yield p.g; for (const p of sedziowie3d.values()) yield p.g; for (const x of scena.children) if (/^przedmecz/.test(x.name)) yield* x.children; };
      const rysuj = () => { if (rozmTlo && bliskosc > 0.5 && !(narz as { bezRozmycia?: boolean }).bezRozmycia) rozmTlo.przed(composer!.ostrosc.odleglosc, ludzieKadru()); try { rysujKadr(); } finally { rozmTlo?.po(); } };
      const rysujKadr = () => { if (composer) { const r = u!.renderer.getPixelRatio(), n = probkiMsaa(r);
          for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== n) { rt.samples = n; rt.dispose(); if (n > 0) sprawdzMsaa = true; }
          narz.probkiMsaa = n; composer.setPixelRatio(r); composer.setSize(W(), H()); composer.render();
          if (sprawdzMsaa) { sprawdzMsaa = false; if (![composer.renderTarget1, composer.renderTarget2].every(celMsaaKompletny)) { msaaZepsute = true; narz.msaaZepsute = true;
            for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.samples = 0; rt.dispose(); } composer.render(); } } }
        else { narz.probkiMsaa = -1; u!.render(scena, kamera); } };
      // —— pętla ——
      const flip = () => (m.polowa === 2 || m.polowa === 4 ? -1 : 1); // zmiana stron w 2. połowie (układ wyświetlania)
      let wynik: [number, number] = [m.gd, m.gg], napis: string | null = null, napisT = 0, hudT = 0, ost = performance.now(), acc = 0, ostZd = od.zdarzenia.length, koniec = false;
      let zmianNadanych = m.zmianyLog?.length ?? 0;
      const glowyPary: import("../../../../three/pogodaSwiatlo/paraZUst").GlowaOddechu[] = [];
      // powtórki (D11, PLAN_MECZ3D pkt 25–26): bufor 10 s, po golu 3–4 ujęcia (powtorkaKamery.ts) z cięciami i zwolnieniem
      // w kluczowej chwili, wejście i wyjście przez planszę z logo gry; dotknięcie — pominięcie
      const bufor = new BuforPowtorki(600), klBuf = nowaKlatka(bufor), klBuf2 = nowaKlatka(bufor); narz.buforPowtorkiB = bufor.bajty;
      narz.goscie = { sektory: (stad as { goscieDiag?: string[] }).goscieDiag ?? [], mecz: m.sektorGosci ?? 0, kolory: barwyKibicowGosci(kG.nazwa, o.stroje?.gosc.pole) };
      // piłka w obrazie z klatki bufora (rdzeń + przesunięcie osłony) — jedna funkcja dla powtórki i pomiaru zgodności z grą
      const obrazPilki = (k: import("../../../../mecz3d/powtorka").KlatkaPowtorki, out: THREE.Vector3) => out.set(k.pilka[0] + k.osl[0], k.pilka[1], k.pilka[2] + k.osl[1]);
      { const kd = nowaKlatka(bufor), v = new THREE.Vector3(); narz.obrazBufora = (n) => n < bufor.pierwszy || n >= bufor.licznik ? null : obrazPilki(bufor.odczyt(n, kd), v).toArray(); }
      let powt: { odtw: OdtwarzaczPowtorki; xBramki: number; zGolu: number; kam: StanKamery; tkaniny: ReturnType<typeof stanTkanin>; tR: number; wrocila: boolean; /** ostatnia klatka nagrania */ ostR: number; /** dobieg piłki do siatki (x, y, z po 1/60 s) */ ogon: Float64Array } | null = null;
      const klPrev = nowaKlatka(bufor); // klatka przed ostatnią (ruch ciał w dobiegu)
      let golZa = -1, golX = 0, golZ = 0, golT = -1, strzalT = -1, zblZa = -1;
      const pomin = () => { if (powt) powt.odtw.pomin(); else (od as unknown as { przerwy?: Przerwy }).przerwy?.pomin(); }; window.addEventListener("pointerdown", pomin); przedZwolnieniem.push(() => window.removeEventListener("pointerdown", pomin));
      let minutaGotowa = true, czekaNaMinute = false, przedM: ReturnType<typeof przedMinuta> | null = null, prosbaT = 0;
      // LOD szkieletów wg szczebla: dalekie postacie przeliczane co 2.–3. klatkę na słabszych szczeblach (wygląd z bliska bez zmian,
      // mechanika bez zmian — tylko częstotliwość miksera animacji)
      // noc: cienie postaci i piłki od jupiterów wg szczebla (decyzja koordynatora, wariant b): „4K” — 4 maszty, „wysoka” — 2 maszty po
      // przekątnej (lewy bliższy + prawy dalszy: cienie w dwóch różnych kierunkach, czytelne w szerokim planie TV), niżej — bez.
      // Wyłączany jupiter: castShadow = false, zwolniona mapa cienia (shadow.map), materiały do przebudowy (liczba cieni w shaderze).
      // Kolejność swiatla(): x −1, z −1 | x −1, z +1 | x +1, z −1 | x +1, z +1 (kamera TV po stronie +z).
      const cienieJupiterow = () => { if (!noc) return; const n = reg.jakosc.nazwa, wl = n === "4K" ? [0, 1, 2, 3] : reg.jakosc.cienie > 1 ? [1, 2] : [];
        let zm = false; sw.spoty.forEach((sp, i) => { const ma = wl.includes(i); if (sp.castShadow === ma) return; zm = true; sp.castShadow = ma;
          if (!ma && sp.shadow.map) { sp.shadow.map.dispose(); sp.shadow.map = null; } });
        narz.masztyCienia = wl;
        if (zm) scena.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (mm) for (const q of Array.isArray(mm) ? mm : [mm]) q.needsUpdate = true; }); };
      const oszczedz = () => { cienieJupiterow(); const n = reg.jakosc.nazwa; ustawOszczednosc(n === "minimalna" || n === "niska" ? 2 : n === "średnia" ? 1 : 0);
        ubior.ustawJakosc(n === "minimalna" ? 0 : n === "niska" ? 1 : n === "średnia" ? 2 : 3, lekka); otoczenie.ustawJakosc(n === "minimalna" ? 0 : n === "niska" ? 1 : n === "średnia" ? 2 : 3, lekka); };
      oszczedz(); narz.ustawSzczebel = (n) => { reg.st.szczebel = Math.max(0, Math.min(4, n)); oszczedz(); };
      const fazyNadane = new Set<FazaMeczu>();
      let urazyHaka = ((m as { urazy?: unknown[] }).urazy ?? []).length, koniecHaka = !!m.koniec;
      // żywa nawierzchnia (grafika 4K): ślady, ugięcie trawy i cząstki z kości stóp, piłki i czasu rdzenia — bez wpływu na grę; powtórka cofa ślady w dzienniku
      const zywa: ZywaNawierzchnia | null = (() => { try { let U: Record<string, THREE.IUniform> | null = null; stad.grupa.traverse((x) => { const mt = (x as THREE.Mesh).material as THREE.Material | undefined, q = mt && !Array.isArray(mt) ? mt.userData?.murawa as Record<string, THREE.IUniform> | undefined : undefined; if (q && (!U || q.uLinie?.value > 0.5)) U = q; });
        const mu = U as Record<string, THREE.IUniform> | null; if (!dys && !mu) return null; const kolT = mu ? (mu.uKol.value as THREE.Color).clone().multiply(uStopy.uOdcienMur.value) : undefined;
        return zywaNawierzchnia({ renderer: u!.renderer, scena, lekka, rPilki: R_PILKI, rodzaj: dys ? (dys.dyscyplina === "plaza" ? "piasek" : "parkiet") : mu!.uSztuczna.value > 0.5 ? "sztuczna" : "trawa", zasieg: dys ? [BOISKO.dl / 2 + 6, BOISKO.sz / 2 + 6] : MUR_MAPA_ZASIEG, mokro: pogodaW === "deszcz" ? 1 : mu ? Math.max(0, Math.min(1, mu.uMokro.value as number)) : 0, snieg: mu ? mu.uSnieg.value as number : 0, szron: mu ? mu.uSzron.value as number : 0, trawa: kolT });
      } catch { return null; } })(); narz.zywa = zywa ?? undefined; if (zywa) { przedZwolnieniem.push(() => zywa.zwolnij()); poZwolnieniu.push(() => { for (const k of Object.keys(zywa)) (zywa as unknown as Record<string, unknown>)[k] = undefined; narz.zywa = undefined; }); } const osobyNaw = function* () { for (const [id, p] of postacie) yield { id, g: p.g, rig: p.rig }; for (const [id, p] of sedziowie3d) yield { id, g: p.g, rig: p.rig }; };
      let klatek = 0, autoT = 0, rozmiarR = "", polUbioru = 0, powtWgrana = false, bezPostaci = false;
      const KLIP_Z_MIEJSCA = 0.46; // studio ruchu: przyjecieGlowa — kontakt 0,46 s (RUCH_STUDIO_KONTAKT)
      // 2.1.27 (sesja 3): przewrotka — chwile kontaktu (czas rdzenia) do uniesienia piłki w obrazie (na żywo i w powtórce ta sama krzywa)
      const przewK: number[] = [], H_PRZEW = 1.15;
      const uniesieniePrzewrotki = (t: number) => { let h = 0; for (const tk of przewK) { const d = t - tk;
        if (d >= -0.32 && d <= 0) { const s = (d + 0.32) / 0.32; h = Math.max(h, H_PRZEW * s * s * (3 - 2 * s)); } else if (d > 0 && d < 1.2) h = Math.max(h, H_PRZEW * Math.exp(-d / 0.18)); } return h; };
      const oslP: [number, number] = [0, 0]; // Astra test-7: przesunięcie piłki w obrazie (osłona przy prowadzeniu), układ rdzenia
      // LOD postaci (sesja 5: ustawLod 0/1/2 w locie, bez klonu) wg wysokości postaci na ekranie w pikselach bufora — kamera TV ma
      // wąski obiektyw, więc liczy się obraz, nie metry. Progi: pełna ≥ 160 px (zbliżenia, powtórki), średnia ≥ 55 px, dalej daleka;
      // histereza 15% (bez migotania na granicy). Progi wg szczebla: 4K ×0,55, wysoka ×0,7 (pełna postać w kadrze TV), średnia ×1,
      // niska/minimalna ×1,35 (wcześniej uproszczenie — wywołania rysowania na Mali). Mechanika bez zmian.
      const PROG_LOD = [160, 55] as const, _lp = new THREE.Vector3();
      const lodyPostaci = (dodatkowe?: readonly Postac[]) => { // 2.1.26: dodatkowe — dzieci z eskorty przedmeczu (ta sama reguła)
        const hb = u!.renderer.domElement.height, tg = Math.tan((kamera.fov * Math.PI) / 360), sl = (globalThis as { __progPlanu?: number }).__progPlanu ?? ({ "4K": 0.55, wysoka: 0.7, "średnia": 1, niska: 2.2, minimalna: 2.2 } as Record<string, number>)[reg.jakosc.nazwa] ?? 1;
        for (const [mp, min] of [[postacie.values(), 0], [sedziowie3d.values(), 0], [dodatkowe ?? [], 1]] as const) for (const p of mp) {
          if (!p.g.visible) continue;
          const d = Math.max(0.5, p.g.getWorldPosition(_lp).distanceTo(kamera.position)), px = (1.8 / (2 * d * tg)) * hb;
          const akt = (p.g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0, h = (n: 0 | 1 | 2) => (n === akt ? 1 : n < akt ? 1.15 : 1 / 1.15);
          // dzieci z eskorty (dodatkowe): najwyżej plan średni — 22 pełne postacie dzieci to ⅓ trójkątów klatki wyjścia (pomiar S3 25.12)
          const n: 0 | 1 | 2 = Math.max(min, px >= PROG_LOD[0] * sl * h(0) ? 0 : px >= PROG_LOD[1] * sl * h(1) ? 1 : 2) as 0 | 1 | 2;
          if (n !== akt) ustawLodSceny(p.g, n);
        }
      };
      const kamG = kameryMeczu(HALA ? HALA.h.zrodlo.dyscyplina : "11").wczytaj(), jaK = m.moja === "gosc" ? 1 : 0;
      const petla = () => {
        raf = requestAnimationFrame(petla); nowaKlatkaCial(u?.renderer);
        // pauza rysowania: ostatnia klatka zostaje na ekranie (bez logiki i GPU); nowy rozmiar ekranu — jedna klatka
        { const rz = `${W()}x${H()}`, stoj = (oRef.current.wstrzymajRender || oRef.current.ukryta || ((oRef.current.tempo ?? 1) === 0 && !powt)) && klatek > 3 && rz === rozmiarR && !zrzutStu7 && !narz.kamera; // studio zrzutów (sesja 7): ujęcie i zrzut rysują klatkę także w pauzie
          if (rz !== rozmiarR) { if (rozmiarR) dopasuj(); rozmiarR = rz; } /* zmiana okna (pełny ekran, pasek przeglądarki, obrót telefonu): płótno w nowym rozmiarze, dotąd obraz zostawał w starym i był ucięty */ if (stoj) { ost = performance.now(); return; } klatek++; }
        const teraz = performance.now(), msK = teraz - ost; ost = teraz; const tL0 = teraz;
        const ck = (typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke) ?? (window as unknown as { __czasNaKlatke?: number }).__czasNaKlatke;
        const dt = (ck ?? Math.min(0.05, msK / 1000)) * (oRef.current.tempo ?? 1) * (kamG.panel && !powt ? 0.12 : 1);
        if (!o.regulatorStaly && reg.klatka(msK)) { dopasuj(); ustawDopisekFps(reg.opis()); oszczedz(); }
        // silnik: nowa minuta, gdy odgrywacz skończył poprzednią
        if (!powt && minutaGotowa && od.gotowa && !koniec) {
          if (m.koniec || (o.stopMinuta !== undefined && m.min >= o.stopMinuta)) { koniec = m.koniec; if (m.koniec) { napis = "KONIEC MECZU"; napisT = 99; o.onKoniec?.(); } }
          else if (HALA) { od.minuta(HALA.nastepna()); dobuduj(); } // hala / plaża: minuta silnika hali
          else if (o.silnik) {
            // silnik prowadzi MeczNaZywo: prośba o minutę raz, potem czekamy na zmianę klucza minuty (krokMinuty po tamtej stronie)
            if (!czekaNaMinute) { przedM = przedMinuta(m); czekaNaMinute = true; prosbaT = -1; }
            if (kluczMinuty(m) !== przedM!.klucz) { czekaNaMinute = false; od.minuta(wejscieMinuty(s, m, przedM!, znani(od))); zmianNadanych = nadajMinute(m, [kD.nazwa, kG.nazwa], zmianNadanych); dobuduj(); }
            // prośba o minutę tylko przy grze (pauza: tempo 0); ponowienie co 4 s, gdyby tamta strona ją zgubiła
            else if ((oRef.current.tempo ?? 1) > 0 && (prosbaT < 0 || performance.now() - prosbaT > 4000)) { prosbaT = performance.now(); oRef.current.silnik?.poKoncuMinuty(); }
          }
          else if (o.powtorkaAkcji) { // powtórka skrótu (Analiza meczu): jedna akcja z zapisu, bez rozgrywania minut silnika
            if (!powtWgrana) { powtWgrana = true; od.minuta({ sek: o.powtorkaAkcji.sek, klucz: `powtorka|${o.powtorkaAkcji.id}`, delta: { strz: [0, 0], faule: [0, 0], gole: [0, 0] }, kartki: [] }); }
          }
          else { const { wejscie } = nastepnaMinuta(s, m, znani(od)); od.minuta(wejscie); zmianNadanych = nadajMinute(m, [kD.nazwa, kG.nazwa], zmianNadanych); dobuduj(); }
        }
        minutaGotowa = true; if (od.t > nastKszt && !powt) nastKszt = od.t + (wspolneKsztalty(scena, 2) ? 5 : 0.2); miejsce.krok(od as never, !!powt || !!o.powtorkaAkcji); if (klatek % 20 === 0) zmianyWczesniej(); if (klatek % 20 === 0 && !HALA && !o.powtorkaAkcji) zwalnianie.krok(od.t, !powt && !(od as unknown as { przerwy?: { wScence: boolean } }).przerwy?.wScence, { r: u!.renderer as THREE.WebGLRenderer, scena, postacie, ciala: od.ciala, m, inni: () => [...sedziowie3d.values(), ...[...rezerwa.values()].map((q) => q.p)] }); // w hali i na plaży zawodnik może wrócić
        // sterowanie
        const st = sterRef.current;
        const od2 = od as unknown as { silnik2?: true; obrotPilki?: (t?: number) => { w: readonly number[]; trzymana: boolean } | null; sterujacy?: string | null; akcjaObrazu?: (id: string) => Parameters<typeof ruchZSilnika>[1]; obrazCiala?: (id: string) => Parameters<typeof ruchZSilnika>[2]; ruchZapisany?: (id: string, t: number, kat: number, v: number) => { ak: Parameters<typeof ruchZSilnika>[1]; ob: NonNullable<Parameters<typeof ruchZSilnika>[2]> } | null; sedziaZapisany?: (id: string, t: number) => { p: [number, number]; v: [number, number]; h: [number, number] } | null; ostStrzal?: { kmh: number } | null; wezPowtorke?: () => ZleceniePowtorki | null; przerwy?: Przerwy; nrS?: Record<string, number>; ujecieSfg?: () => "karny" | "wolny" | "rozny" | null; bokKarnego?: () => 1 | -1; poPowtorce?: () => void; poGolu?: boolean };
        if (od2.silnik2 && autoSter.current && !oRef.current.sterowany && od2.sterujacy && od2.sterujacy !== st.id && od.sterowany === st.id) { st.id = od2.sterujacy; setSter(od2.sterujacy); }
        else if (autoSter.current && !oRef.current.sterowany && !s.karieraZawodnika && (autoT -= dt) <= 0 && !(od2.silnik2 && st.id)) { autoT = 0.3; // menedżer: najbliższy przy piłce (histereza 2 m)
          const sd = m.moja === "dom" ? 0 : 1; let naj: string | undefined, nd = 1e9, dObecny = 1e9;
          for (const c of od.ciala.values()) { if (c.sd !== sd || c.bramkarz) continue; const dd = Math.hypot(c.p[0] - od.pilka.p[0], c.p[1] - od.pilka.p[2]); if (dd < nd) { nd = dd; naj = c.id; } if (c.id === st.id) dObecny = dd; }
          if (naj && naj !== st.id && nd + 2 < dObecny) { st.id = naj; setSter(naj); } }
        if (!oRef.current.sterowany && !s.karieraZawodnika) { const g2 = (od as unknown as { g?: { tylko: boolean; po: Map<string, { poza: boolean }> }; o: { zablokowany?: boolean } }); if (jedenRef.current && (g2.g?.po.get(jedenRef.current)?.poza ?? !od.ciala.has(jedenRef.current))) { jedenRef.current = null; autoSter.current = true; } if (kamG.z.wl && !jedenRef.current && st.id) jedenRef.current = st.id; if (!kamG.z.wl) jedenRef.current = null; const tylko = !!jedenRef.current; if (tylko) { autoSter.current = false; st.id = jedenRef.current!; } if (g2.g && g2.g.tylko !== tylko) { g2.o.zablokowany = tylko; g2.g.tylko = tylko; } }
        const jk = kamG.galka(st.joy[0], st.joy[1]); od.sterowany = st.id ?? null; od.joy = [jk[0] * flip(), jk[1] * flip()]; od.sprint = st.sprint;
        acc += powt && !powt.odtw.naZywo && !(powt.odtw as unknown as { nadJeszcze?: boolean }).nadJeszcze ? 0 : dt; let n = 0; const nrKl0 = bufor.licznik; const nMax = ck ? 600 : 5; while (acc >= 1 / 60 && n < nMax) {
          if (narz.samaPilka) { krokPilki(od.pilka, 1 / 60, warNarz); narz.t += 1 / 60; } else od.krok(1 / 60);
          acc -= 1 / 60; n++;
          const fs = flip(), bpp = od.pilka.p; _pil.set(bpp[0] * fs, bpp[1], bpp[2] * fs);
          if (!(od as unknown as { nagranieStoi?: boolean }).nagranieStoi) { bufor.zacznij(bpp[0] * fs, bpp[1], bpp[2] * fs, od.t); for (const c of od.ciala.values()) bufor.cialo(c.id, c.p[0] * fs, c.y, c.p[1] * fs, Math.atan2(c.h[0] * fs, c.h[1] * fs), Math.hypot(c.v[0], c.v[1])); }
          if (golZa > 9999 && od.t >= cieszynkaDo(od)) golZa = 1;
          if (golZa > 0 && --golZa === 0) { const nk = Math.min(bufor.dlugosc, 60 * 9); if (nk > 60) { // 9 s: powtórka startuje ok. 4,4 s po golu (GOL_DO_POWTORKI)
            const pierwszy = bufor.licznik - nk, nG = bufor.numerCzasu(golT), gol = nG >= 0 ? nG : bufor.licznik - 76;
            // koniec nagrania: przed ustawieniem do wznowienia (rdzeń przenosi piłkę i ciała na środek — skok piłki > 3 m w klatce)
            let ostatni = bufor.licznik - 1; { const a = nowaKlatka(bufor), b = nowaKlatka(bufor); for (let n = Math.max(pierwszy, gol); n < ostatni; n++) { bufor.odczyt(n, a); bufor.odczyt(n + 1, b);
              if (Math.hypot(b.pilka[0] - a.pilka[0], b.pilka[2] - a.pilka[2]) > 3) { ostatni = n; break; } } }
            // dobieg piłki do siatki (obraz powtórki) za ostatnią klatką nagrania — rdzeń ustawia wznowienie zaraz po linii
            const og = (() => { if (ostatni - 1 < pierwszy) return new Float64Array(0); const a = nowaKlatka(bufor), b = nowaKlatka(bufor); bufor.odczyt(ostatni - 1, a); bufor.odczyt(ostatni, b); return dobiegPilki([...a.pilka], [...b.pilka], golX, BRAMKA, R_PILKI); })();
            const nS = strzalT >= 0 && golT - strzalT < 4 ? bufor.numerCzasu(strzalT) : -1, plan = planPowtorki({ pierwszy, ostatni: ostatni + og.length / 3, gol, strzal: nS >= 0 ? nS : gol - 42 });
            const zPlansza = !!od2.silnik2 && !(od as unknown as { klip?: unknown }).klip; if (zPlansza) plan.splice(0, plan.length, ...planGola({ pierwszy, ostatni: ostatni + og.length / 3, gol, strzal: nS >= 0 ? nS : gol - 42, nr: wynik[0] * 2 + wynik[1] * 3 + (golX > 0 ? 1 : 0) }));
            if (od2.silnik2) real.gol(plan, { bufor, f: fs, ciala: od.ciala.keys(), sedzia: (t) => od2.sedziaZapisany!("S", t), pierwszy, ostatni, gol, strzal: nS >= 0 ? nS : gol - 42, kmh: nS >= 0 ? od2.ostStrzal?.kmh : undefined }); if (zPlansza) zSedzia(plan, { pierwszy, ostatni, gol });
            if (plan.length) powt = { odtw: zPlansza ? (new OdtwarzaczGola(plan) as unknown as OdtwarzaczPowtorki) : new OdtwarzaczPowtorki(plan), xBramki: golX, zGolu: golZ, kam: nowyStanKamery(), tkaniny: stanTkanin(siatki), tR: 0, wrocila: false, ostR: ostatni, ogon: og }; } }
          let iz = 0; for (const c of od.ciala.values()) if (Math.abs(c.p[0]) > 46) { (_zaw[iz] ??= new THREE.Vector3()).set(c.p[0] * fs, c.y, c.p[1] * fs); iz++; }
          _zaw.length = iz;
          krokTkaninSceny(siatki, 1 / 60, narz.samaPilka ? narz.t : od.t, _pil, R_PILKI, _zaw, wiatrSiatki);
        } if (n === nMax) acc = 0;
        if (!powt && golZa <= 0 && od2.wezPowtorke) { const zl = od2.wezPowtorke(), kr = zl ? real.krotka(zl, { bufor, f: flip(), ciala: od.ciala.keys(), sedzia: (t) => od2.sedziaZapisany!("S", t) }) : null; if (kr) { powt = { odtw: new OdtwarzaczPowtorki(kr.plan), xBramki: kr.xBramki, zGolu: kr.zGolu, kam: nowyStanKamery(), tkaniny: stanTkanin(siatki), tR: 0, wrocila: false, ostR: kr.ostatni, ogon: new Float64Array(0) }; acc = 0; } }
        // zdarzenia → wynik, napisy, ujęcia, pozy
        for (; ostZd < od.zdarzenia.length; ostZd++) {
          const z = od.zdarzenia[ostZd];
          nadajZRdzenia(z, m, flip()); // szyna zdarzeń 3D: komentarz 3D, dźwięk, trybuny (jak przy starej scenie)
          if (z.kto && z.sd !== undefined && saHakiZdarzen()) { // [mecz3d] hak zdarzeń (sesja 5 — emocje twarzy), to samo źródło co reakcje sceny
            const rz: ZdarzenieHaka["rodzaj"] | null = z.typ === "gol" ? "gol" : z.typ === "obok" || z.typ === "slupek" ? "strzalObok" : z.typ === "obrona" ? "obrona" : z.typ === "faul" ? "faul" : null;
            if (rz) wywolajHakiZdarzen({ rodzaj: rz, id: z.kto, sd: z.sd, minuta: m.min, m, powtorka: !!powt, ofiara: z.ofiara });
            if (z.kartka) wywolajHakiZdarzen({ rodzaj: "kartka", id: z.kto, sd: z.sd, minuta: m.min, m, powtorka: !!powt, kartka: z.kartka }); }
          if (z.typ === "strzal") strzalT = z.t;
          if (z.typ === "gol") { try { oRef.current.onGol?.(); } catch { /* */ } golZa = (z as { seria?: true }).seria ? 0 : (od as unknown as { klip?: unknown }).klip ? 100 : cieszynkaDo(od) > od.t ? 99999 : GOL_DO_POWTORKI; golX = Math.sign(z.x * flip()) * (BOISKO.dl / 2); golZ = z.z * flip(); golT = z.t; } // bramka z wymiarów boiska (hala / plaża — nie 52,5 m 11 × 11) // powtórka: 1,25 s po golu (radość, siatka)
          if (z.typ === "gol" && z.sd !== undefined && !(z as { seria?: true }).seria) { wynik = z.sd === 0 ? [wynik[0] + 1, wynik[1]] : [wynik[0], wynik[1] + 1]; (ubior as { ledGola?: (mm: MeczLive, st: "dom" | "gosc", k?: string) => void }).ledGola?.(m, z.sd === 0 ? "dom" : "gosc", z.kto); // LED gola wg rozgrywek (sesja 7, cf8068629: tylko gospodarze, UEFA czysto) rez.wymus("zblizenie", 3.2);
            zblZa = (od as unknown as { klip?: unknown }).klip || cieszynkaDo(od) > od.t ? 0 : ZBL_PO_GOLU; // 2.1.26 (koordynator): gol na żywo → cieszynka → strzelec z bliska (ZBL_PO_GOLU s po golu, 3 s) → powtórka → wznowienie
            }
          const t = napisZdarzenia(z.typ); if (t && z.typ !== "gol") { napis = t; napisT = 2.6; }
          // rzut wolny (PLAN_MECZ3D pkt 18, film 6): w zasięgu strzału (≤ 35 m od środka bramki — MODEL) kamera nisko za wykonawcą
          // i odległość w metrach pod wynikiem („RZUT WOLNY · 22 m”); dalej — ujęcie TV (dośrodkowanie / rozegranie)
          const dWolny = z.typ === "wolny" && z.sd !== undefined ? odlegloscWolnego(z.x, z.z, z.sd) : Infinity;
          if (z.typ === "wolny" && dWolny <= ZASIEG_WOLNEGO) { napis = `RZUT WOLNY · ${Math.round(dWolny)} m`; napisT = 3.4; }
          if (z.typ === "wolny" && od.rodzajSfgTeraz === "dfksaf") { napis = "RZUT Z 10 M"; napisT = 3.4; } // futsal: rzut wolny od 6. faulu akumulowanego (Przepis 13, sesja 3)
          // [mecz3d] 2.1.24 (d, decyzja koordynatora): przy oprawie rozgrywek AUT / RZUT ROŻNY / RZUT WOLNY / RZUT OD BRAMKI idą
          // kolejką plansz sesji 7 (miejsce „góra” pod belką rozgrywek, w jej barwach i kroju) — nigdy nie nakładają się na jej plansze
          if (napis && NAPISY_SCENY_PRZY_OPRAWIE.has(z.typ) && mostOprawyAktywny() && warstwaPlanszAktywna()) {
            try { pokazPlansze("napisSytuacji", { tekst: napis }, { czas: Math.round(napisT * 1000) }); } catch { /* oprawa nie zatrzymuje meczu */ }
            napis = null; napisT = 0; }
          const uj: Partial<Record<string, RodzajUjecia>> = { rozny: "rozny", wolny: "wolny", karny: "karny" }; if (uj[z.typ] && (z.typ !== "wolny" || dWolny <= ZASIEG_WOLNEGO)) rez.wymus(uj[z.typ]!, z.typ === "wolny" ? 3.2 : z.typ === "karny" ? 4.4 : 2.2);
          const p = z.kto ? postacie.get(z.kto) : undefined;
          if (p && (z.typ === "strzal" || z.typ === "podanie")) { const pz = z.typ === "strzal" ? "strzal" : "podanie"; p.pozaT = p.poza === pz ? Math.max(p.pozaT, 0.4) : 0.45; p.poza = pz; if (HALA) p.g.userData.typStrzalu = pz === "strzal" ? HALA.technikaStrzalu(z.kto) : undefined; } // zamach zaczęty wcześniej (od.zamach) — bez restartu klipu
          if (p && z.typ === "obrona") { p.poza = "rzut"; p.pozaT = 0.7 + (HALA?.h.lezeniePoParadzie ?? 0); p.kierParady = z.z > 0 ? 1 : -1; } // plaża (sesja 3): bramkarz chwilę zostaje na piasku na boku (klip parady zatrzymany na końcu)
        }
        if (napisT > 0) { napisT -= dt; const nd = (od as unknown as { przerwy?: { napis?: { od: number; do: number } | null } }).przerwy?.napis; if (napisT <= 0 || (nd && !m.koniec && od.t >= nd.od && od.t < nd.do)) { napis = null; napisT = 0; } }
        if (zblZa > 0 && !powt && (zblZa -= dt) <= 0) rez.wymus("zblizenie", 4.5); // strzelec z bliska po golu, do planszy powtórki (bez mignięcia planu szerokiego przed nią)
        // powtórka: klatka z bufora wg odtwarzacza ujęć (zwolnienie, cięcia, plansza), siatki liczone z odtwarzanej piłki — przy cięciu
        // z migawki sprzed powtórki; od połowy planszy wyjścia gra (i siatki z migawki) wraca
        let kl: import("../../../../mecz3d/powtorka").KlatkaPowtorki | null = null, nrOdtw = -1, ogI = -1; const dtR = ck ?? Math.min(0.05, msK / 1000);
        if (powt) {
          const O = powt.odtw; O.krok(dtR); powt.tR += dtR; czasPowt.t += dtR;
          if (O.naZywo && !powt.wrocila) { powt.wrocila = true; przywrocTkaniny(siatki, powt.tkaniny); od2.poPowtorce?.(); }
          if (O.faza === "koniec") { powt = null; napis = null; napisT = 0; }
          else if (O.pokazuje) {
            nrOdtw = O.numerKlatki; ogI = powt.ogon.length && nrOdtw > powt.ostR ? Math.min(nrOdtw - powt.ostR - 1, powt.ogon.length / 3 - 1) : -1;
            kl = plynnaKlatka(bufor, ogI >= 0 ? powt.ostR : nrOdtw, ogI >= 0 ? 0 : O.i - Math.floor(O.i), powt.ostR, klBuf, klBuf2); napis = real.podpis(O.odcinek!.uj); napisT = 0.5;
            if (ogI >= 0) { const og = powt.ogon; kl.pilka[0] = og[ogI * 3]; kl.pilka[1] = og[ogI * 3 + 1]; kl.pilka[2] = og[ogI * 3 + 2]; kl.osl[0] = 0; kl.osl[1] = 0; bufor.odczyt(powt.ostR - 1, klPrev); }
            if (O.ciecie) przywrocTkaniny(siatki, powt.tkaniny);
            const bp0 = kl.pilka; _pil.set(bp0[0], bp0[1], bp0[2]); krokTkaninSceny(siatki, dtR * O.tempo, od.t + powt.tR, _pil, R_PILKI, [], wiatrSiatki);
          }
        }
        // postacie i piłka (układ wyświetlania)
        for (const e of od2.przerwy?.emocje?.splice(0) ?? []) { const p = postacie.get(e.id); if (p) emocjaTwarzy(p, e.co, 0.25); }
        const f = flip(); real.klatka(kl && powt ? powt.odtw.odcinek!.uj : null, powt?.odtw.i ?? 0);
        for (const [id, p] of postacie) {
          if (kl) { const q = kl.cialo(id); if (!q) { p.g.visible = false; continue; } p.g.visible = !bezPostaci; p.g.position.set(q[0], q[1], q[2]); p.g.rotation.y = q[3];
            let vq = q[4]; if (ogI >= 0) { const qp = klPrev.cialo(id); if (qp) { const t = 0.94 * (1 - Math.pow(0.94, ogI + 1)) / 0.06; p.g.position.x += (q[0] - qp[0]) * t; p.g.position.z += (q[2] - qp[2]) * t; } vq *= Math.pow(0.94, ogI + 1); } // dobieg: ciała wyhamowują z ostatniego ruchu
            const dtQ = dt * (powt?.odtw.tempo ?? 1), zr = ogI < 0 ? od2.ruchZapisany?.(id, kl.t, q[3] - (f < 0 ? Math.PI : 0), vq) ?? null : null; if (p.rig) p.rig.skalaCzasu = powt?.odtw.tempo ?? 1;
            if (zr) { zr.ob.nrC = -1 - (powt?.odtw.ujI ?? 0); const l = ruchZSilnika(p, zr.ak, zr.ob, vq, dtQ, f, pilka.position); p.g.position.y = Math.max(-0.25, q[1] - l); } else { animuj(p, vq, dtQ); wyprostuj(p); }
            policzPoze(p, kamera, id); if (p.rig) p.rig.skalaCzasu = 1; continue; }
          const c = od.ciala.get(id);
          if (!c) { p.g.visible = false; continue; }
          p.g.visible = !bezPostaci; p.g.position.set(c.p[0] * f, c.y, c.p[1] * f);
          p.g.rotation.y = Math.atan2(c.h[0] * f, c.h[1] * f);
          // pojedynek główkowy (rdzen/glowka): klip „glowka” (wyskok) albo przyjęcie głową z miejsca ze studia ruchu, puszczony tak,
          // by szczyt / kontakt klipu wypadł w przewidzianej chwili kontaktu z piłką; doskok rywala i wychylenie zwycięzcy — w obrazie
          let tauG = -1, skokG = false;
          // zamach strzału / podania przed kontaktem (rdzeń: odgrywacz.zamach — kopnięcie po stałym przygotowaniu): klip rusza wcześniej,
          // tak by kontakt stopy z klipu (KONTAKT klipu studia / generatora) wypadł w chwili, gdy rdzeń wypuszcza piłkę
          const zam = od.zamach, zamT = zam && zam.kto === id ? zam : null;
          if (zamT) { p.poza = zamT.strzal ? "strzal" : "podanie"; p.pozaT = Math.max(p.pozaT, 0.45); if (HALA) p.g.userData.typStrzalu = zamT.strzal ? HALA.technikaStrzalu(id) : undefined; }
          if (zamT?.strzal && HALA?.technikaStrzalu(id) === "przewrotka") { const tk = od.t + zamT.za, i = przewK.findIndex((x) => Math.abs(x - tk) < 0.6); if (i >= 0) przewK[i] = tk; else { przewK.push(tk); if (przewK.length > 8) przewK.shift(); } } // hala / plaża: gol z przewrotki / woleja wg relacji (klip studia)
          { const gl = od.glowka;
            if (gl && (id === gl.zw || id === gl.rw)) {
              const h = od.wyskokGlowki(id); skokG = h > 0;
              const tau = od.t - (gl.tK - (skokG ? KLIP_GLOWKI.szczyt : KLIP_Z_MIEJSCA));
              if (tau >= 0 && tau < (skokG ? 1.2 : 0.9) && (skokG || id === gl.zw)) {
                tauG = tau; p.poza = skokG ? "glowka" : "przyjecieKlatka"; p.pozaT = 0.1; if (!skokG) p.g.userData.przyjecie = "glowa"; }
              const [ox, oz] = przesuniecieGlowki(gl, c, od.t); p.g.position.x += ox * f; p.g.position.z += oz * f;
              if (tauG >= 0 && tau < 0.75) { const dx = gl.kx - c.p[0] - ox, dz = gl.kz - c.p[1] - oz; if (dx * dx + dz * dz > 0.04) p.g.rotation.y = Math.atan2(dx * f, dz * f); } // twarzą do piłki
            } }
          // AI sesji 6 „wolaPilke”: kolega w miejscu / truchcie podnosi rękę (w biegu woła samym wybiegiem — README sesji 6)
          // cieszynka strzelca (rdzeń: id3d z profilu kreatora, bieg do narożnika / ławki / trybun): klip studia, gdy dobiegł albo w miejscu
          { const cz = od.cieszy; if (cz && cz.kto === id && od.t < cz.do && cz.id3d !== 6 && (Math.hypot(c.v[0], c.v[1]) < 1.2 || cz.id3d === 0 || cz.id3d === 4)) {
            // 2.1.27 (koordynator): jeden gol = jedna cieszynka od początku do końca (klip w pętli — ruchStudio); kolejny gol tej osoby
            // w meczu = następna gotowa cieszynka na stojąco (kolejność stała z osoby); ślizg, na kolana, gwiazda — jak w profilu
            const k0 = (cz.wariant && KLIP_WARIANTU[cz.wariant]) || (KLIP_CIESZYNKI[cz.id3d] ?? "radoscNiebo"), i0 = STOJACE_RADOSCI.indexOf(k0);
            const nGol = od.zdarzenia.filter((z) => z.typ === "gol" && z.kto === id && z.t < cz.od - 0.01).length;
            const klip = nGol === 0 || i0 < 0 ? k0 : STOJACE_RADOSCI[(i0 + nGol) % STOJACE_RADOSCI.length];
            const ok = gestStudia(p, klip, 0.3); narz.cieszynka = { kto: id, id3d: cz.id3d, klip, gest: ok }; } }
          // 2.1.26 (wzór gracza, scena 26.12: po golu bramkarz rywali przy słupku ze spuszczoną głową): w czasie cieszynki strzelca
          // bramkarz drużyny, która straciła gola, kuca (klip studia „trenerKucki” — najbliższy istniejący; klipu „spuszczona głowa” brak, 2.2.0)
          { const cz = od.cieszy; if (cz && c.bramkarz && od.t < cz.do && od.t > cz.od + 1 && Math.hypot(c.v[0], c.v[1]) < 0.8) { const sz = od.ciala.get(cz.kto); if (sz && sz.sd !== c.sd) gestStudia(p, "trenerKucki", 0.3); } }
          // 2.1.27: koledzy przy strzelcu (rdzeń: biegCieszynki — każdy na własnym miejscu) cieszą się razem — poza „radosc” (klip
          // cieszynki osoby ze studia ruchu, ruchStudio), gdy stoją przy nim; klipu objęć grupy brak (2.2.0)
          { const cz = od.cieszy; if (cz && cz.kto !== id && !c.bramkarz && od.t < cz.do) { const sc = od.ciala.get(cz.kto);
            if (sc && sc.sd === c.sd && Math.hypot(c.p[0] - sc.p[0], c.p[1] - sc.p[1]) < 2.6 && Math.hypot(c.v[0], c.v[1]) < 1.5) { p.poza = "radosc"; p.pozaT = Math.max(p.pozaT, 0.3); } } }
          { const vw = Math.hypot(c.v[0], c.v[1]), tw = od.wolaPilke.get(id); if (tw !== undefined && od.t - tw < 1.4 && vw < 2.6) gestStudia(p, "wolaPilke", 0.2); }
          if (p.rig) p.rig.zmeczenieTwarzy = Math.min(1, c.zmecz * 1.3 + Math.max(0, (m.min ?? 0) / (HALA ? 40 : 90) - 0.08) * 0.85); // pot, zadyszka i rumieniec twarzy (bez wpływu na ruch)
          const lot2 = od2.silnik2 ? ruchZSilnika(p, od2.akcjaObrazu!(id), od2.obrazCiala!(id), Math.hypot(c.v[0], c.v[1]), dt, f, pilka.position) : (animuj(p, Math.hypot(c.v[0], c.v[1]), dt), 0);
          // wysokość: animuj zeruje korzeń modelu (y = 0) — ciało w powietrzu z rdzenia (Cialo.y), minus lot zawarty w klipie „glowka”
          // (bez podwójnego wyskoku); klip trzymany w czasie rdzenia (szczyt = kontakt), niezależnie od dopasowania startu akcji
          if (p.rig) {
            const r = p.rig, a = tauG >= 0 && skokG && r.jednorazowa && /^glowka/.test(r.jednorazowa) ? r.akcje[r.jednorazowa] : undefined;
            if (a) { a.timeScale = 1; a.time = Math.min(tauG, a.getClip().duration - 0.01); }
            const j = zamT && r.jednorazowa ? r.jednorazowa : undefined, az = j ? r.akcje[j] : undefined;
            if (az && j) { const kc = kontaktKlipu(j) ?? (/^strzal/.test(j) ? 0.43 : 0.4); az.timeScale = 1; az.time = Math.max(0, kc - zamT!.za); }
            p.g.position.y = Math.max(-0.25, c.y - (a ? lotKlipuGlowki(tauG, r.syl?.skok ?? 0) : lot2));
          } else p.g.position.y = c.y;
          if (tauG < 0 && p.g.userData.przyjecie === "glowa") delete p.g.userData.przyjecie;
          if (od2.silnik2) policzPoze(p, kamera, id);
        }
        // 2.1.27 (sesja 3, poprawka w obszarze sesji 4): przewrotka — nogi strzelca nie przechodzą przez sąsiadów. Tylko obraz (rdzeń bez zmian,
        // parytet sym = na żywo = 3D): w czasie klipu przewrotki postacie bliżej niż R = 2,5 m od strzelca (zasięg nóg i upadku na plecy w klipie) odsuwają się płynnie na R, potem wracają.
        { const R = 2.5, strz: THREE.Vector3[] = [], przew = (p: { rig?: { jednorazowa?: string } | null }) => /^strzalPrzewrotka/.test(p.rig?.jednorazowa ?? "");
          for (const [, p] of postacie) if (p.g.visible && przew(p)) strz.push(p.g.position);
          for (const [, p] of postacie) { const u = p.g.userData as { odsun?: [number, number] }; let tx = 0, tz = 0;
            if (strz.length && p.g.visible && !przew(p)) for (const s of strz) { const dx = p.g.position.x - s.x, dz = p.g.position.z - s.z, d = Math.hypot(dx, dz);
              if (d < R) { const k = (R - d) / Math.max(d, 0.05); tx += (d > 0.01 ? dx : 0.01) * k; tz += dz * k; } }
            if (!u.odsun && !tx && !tz) continue; const o = u.odsun ?? [0, 0], w = Math.min(1, dt * 12); o[0] += (tx - o[0]) * w; o[1] += (tz - o[1]) * w;
            if (Math.abs(o[0]) + Math.abs(o[1]) > 1e-3 || tx || tz) { u.odsun = o; p.g.position.x += o[0]; p.g.position.z += o[1]; } else delete u.odsun; } }
        const klS = kl, tempoS = kl ? powt?.odtw.tempo ?? 1 : 1; for (const [id, cZ] of od.sedziowie) {
          const c = (klS && od2.sedziaZapisany?.(id, klS.t) as typeof cZ | null | undefined) || cZ, p = sedziowie3d.get(id) ?? dodajSedziego(id), it = klS ? undefined : od.intencjeSedziow.get(id), oczyS = !!klS && id === "S" && (powt?.odtw.odcinek?.uj as string) === "widokSedziego";
          if (oczyS !== !!p.g.userData.oczyS) { p.g.userData.oczyS = oczyS; p.g.visible = !oczyS && !bezPostaci; } const vs = Math.hypot(c.v[0], c.v[1]);
          p.g.position.set(c.p[0] * f, 0, c.p[1] * f); p.g.rotation.y = Math.atan2(c.h[0] * f, c.h[1] * f);
          // gest IFAB (klip studia; brakujący — zastępczy z intencji), bieg bokiem asystenta wzdłuż linii
          const g = it?.gest;
          // spalony: chorągiewka wg części boiska (IFAB): dalsza 45° w górę, środek poziomo, bliższa 45° w dół — klip wariantu, gdy jest
          // warianty lustrzane L/P (wrzut asystenta, sygnały fauli futsalu): strona punktu `kierunek` względem twarzy postaci
          const lp = (): "L" | "P" => { const k = g?.kierunek; if (!k) return "P"; const dx = k[0] - c.p[0], dz = k[1] - c.p[1]; return c.h[1] * dx - c.h[0] * dz > 0 ? "L" : "P"; };
          const kg = g?.klip === "asystentSpalony" && g.spalony && g.spalony !== "srodek" ? (g.spalony === "blizsza" ? "asystentSpalonyBlizsza" : "asystentSpalonyDalsza")
            : g?.klip === "asystentWrzut" ? "asystentWrzut" + lp() : g?.klip === "sedziaPiatyFaul" ? "futsalPiatyFaul" + lp()
            : g?.klip === "sedziaFaulAkumulowany" ? "futsalFaulPoKorzysci" + lp() : g?.klip;
          const kl = g && od.t >= g.od && od.t <= g.do ? (kg && maKlipStudia(kg) ? kg : maKlipStudia(g.klip) ? g.klip : g.zastepczy) : undefined;
          if (kl) gestStudia(p, kl, 0.25);
          { const rk = rekwizyty.get(id), aktywny = !!kl && !!g;
            if (rk?.kartka) { rk.kartka.visible = aktywny && !!g!.kartka; if (g?.kartka) (rk.kartka.material as THREE.MeshStandardMaterial).color.set(g.kartka === "czerwona" ? 0xd0101c : 0xf5d000); }
            if (rk?.tablica) { rk.tablica.g.visible = aktywny && !!g!.tablica; if (g?.tablica) rk.tablica.ustaw(g.tablica); } }
          const gw = it?.gwizdek; if (gw && od.t >= gw.t && od.t - gw.t < 0.5) { const k = `${gw.t.toFixed(2)}:${gw.rodzaj}`; if (!gwizdniete.has(k)) { gwizdniete.add(k); try { gwizdekDz(gw.rodzaj === "dlugi", gw.rodzaj === "potrojny" ? 3 : gw.rodzaj === "podwojny" ? 2 : 1); } catch { /* */ } } }
          else if (it?.ruch.chod === "bokiem" && vs > (o.dyscyplina ? 2.5 : 0.6) /* hala i plaża: poprawki do 1,5 m wzdłuż linii — zwykły krok, nie nisko ugięty bieg bokiem */) { const bok = c.h[1] * c.v[0] - c.h[0] * c.v[1]; gestStudia(p, (id === "S" ? "sedziaBiegBokiem" : "asystentBiegBokiem") + (bok > 0 ? "L" : "P"), 0.15); }
          if (p.rig) { p.rig.patrz = pilka.position; p.rig.stopyIK = true; } { const cie = !!od2.silnik2 && cieciePozy(p, vs, klS ? -1 - (powt?.odtw.ujI ?? 0) : od2.nrS?.[id] ?? 0); animuj(p, vs, dt * tempoS); if (cie) poCieciu(p); } if (od2.silnik2) { usciskSedziego(p, od2 as never, id); policzPoze(p, kamera, id); { const kb = rekwizyty.get(id)?.kartka; if (kb) kartkaWDloni(p, kb); } const tb = rekwizyty.get(id)?.tablica; if (tb) tablicaWDloniach(p, tb.g); }
        }
        pomocMed.klatka(od2 as never, f, dt, !klS && !bezPostaci, kamera, (id) => postacie.get(id)); ludzie3d.klatka(od2 as never, dt, !bezPostaci, kamera, u!.renderer.domElement.height, (id) => postacie.get(id), (id) => kolorKoszulki.get(id)); if (od2.silnik2) { const uS = od2.ujecieSfg?.(); if (uS && !klS) { rez.bokKar = od2.bokKarnego?.() ?? -1; rez.wymus(uS, 0.3); } podp.klatka(od2 as never, f, teraz, !klS); } krople.klatka(kamera.position.y < 8, teraz / 1000);
        const bp = od.pilka.p; if (kl) obrazPilki(kl, pilka.position); else { pilka.position.set(bp[0] * f, bp[1], bp[2] * f);
          const mR = pilkaWDloniach(postacie.values(), pilka.position); if (mR) pilka.position.lerp(mR, 0.94); }
        // po główce: rdzeń trzyma piłkę od razu przy nodze zwycięzcy — w obrazie opada z czoła (spadek swobodny) do nogi
        { const og = od.ostGlowka; const tg = og ? od.t - og.t : 9;
          if (!kl && og && tg >= 0 && tg < 0.8) { const yv = og.p[1] - 4.905 * tg * tg;
            if (yv > bp[1]) { const s2 = Math.min(1, tg / Math.sqrt(Math.max(0.05, og.p[1] - R_PILKI) / 4.905)), e = s2 * s2 * (3 - 2 * s2);
              pilka.position.set((og.p[0] + (bp[0] - og.p[0]) * e) * f, yv, (og.p[2] + (bp[2] - og.p[2]) * e) * f); } } }
        // 2.1.27 (sesja 3, poprawka w obszarze sesji 4): przewrotka — piłka w powietrzu w chwili kontaktu (rdzeń prowadzi ją przy ziemi): w obrazie
        // unosi się w ostatnich 0,32 s przed kontaktem na ~1,15 m i po kontakcie płynnie wraca na tor strzału rdzenia. Tylko obraz (wynik bez zmian).
        if (przewK.length) pilka.position.y += uniesieniePrzewrotki(kl ? kl.t : od.t);
        // Astra test-7 → MeczGrany3D: osłona piłki przy prowadzeniu (kontaktPrzyPilce.oslonaPilki — ten sam moduł co stara scena). Rdzeń trzyma
        // piłkę stale 0,6 m przed zawodnikiem; w obrazie najbliższy rywal (< 2,3 m, nie w wślizgu/upadku) skraca wypuszczenie i odsuwa piłkę
        // na bok od siebie. Tylko przesunięcie w obrazie (wygładzone) — rdzeń, zdarzenia, wynik i losowania bez zmian.
        { let ox = 0, oz = 0; const cp = !kl && od.przy && !od2.silnik2 ? od.ciala.get(od.przy) : undefined;
          if (cp && !cp.bramkarz && bp[1] < 0.3) { const sp = Math.hypot(cp.v[0], cp.v[1]);
            if (sp > 0.2) { const kx = cp.v[0] / sp, kz = cp.v[1] / sp; let dd = 2.3 * 2.3, bokR = 0;
              for (const r of od.ciala.values()) if (r.sd !== cp.sd && r.blok <= 0) { const dx = r.p[0] - cp.p[0], dz = r.p[1] - cp.p[1], d2 = dx * dx + dz * dz; if (d2 < dd) { dd = d2; bokR = dz * kx - dx * kz; } }
              const at = s.zawodnicy[cp.id]?.atrybuty, skret = Math.max(0, 1 - (cp.h[0] * kx + cp.h[1] * kz));
              const cel = oslonaPilki(sp, skret, Math.sqrt(dd), bokR, at?.dry, at?.fiz), dp = cel.przod - (0.45 + 0.06 * sp); // tylko różnica względem swobodnego wypuszczenia
              ox = cp.h[0] * dp - kz * cel.bok; oz = cp.h[1] * dp + kx * cel.bok; } }
          // w powtórce przesunięcie z bufora (wyżej), a wygładzenie stoi — po powrocie do gry ciągnie się dalej bez skoku
          if (!kl) { const ko = 1 - Math.exp(-dt * 10); oslP[0] += (ox - oslP[0]) * ko; oslP[1] += (oz - oslP[1]) * ko;
            pilka.position.x += oslP[0] * f; pilka.position.z += oslP[1] * f; bufor.przesuniecie(Math.min(nrKl0, bufor.licznik - 1), oslP[0] * f, oslP[1] * f); } } // także bez kroku: klatka trzyma ostatni obraz
        if (narz.diagPilki) narz.diagPilki.push([kl ? nrOdtw : bufor.licznik - 1, pilka.position.x, pilka.position.y, pilka.position.z, kl ? (ogI >= 0 ? 2 : 1) : 0, kl ? Math.hypot(kl.osl[0], kl.osl[1]) : Math.hypot(oslP[0], oslP[1])]); // pomiar: piłka powtórki = piłka na żywo
        { const oP = od2.obrotPilki?.(kl ? kl.t : undefined) ?? null; obrotP.klatka(pilka, kl ? kl.t : od.t, R_PILKI, R_PILKI, oP ? oP.w : kl ? null : od.pilka.w, f, oP ? oP.trzymana : !kl && !!od.przy && bp[1] > 0.3); smugaP.krok(pilka, obrotP.w, kl ? powt?.odtw.tempo ?? 1 : 1); (narz as { obrotPilki?: unknown }).obrotPilki = obrotP; }
        ustawCien(cienP, pilka.position, R_PILKI);
        // kamera
        const atak = (od as unknown as { g?: { seria?: unknown } }).g?.seria ? f as 1 | -1 : od.ostSd === null ? 0 : ((od.ostSd === 0 ? 1 : -1) * f) as 1 | -1;
        let ktoB: string | undefined, kierB: [number, number] | undefined;
        const bohater = od.zdarzenia.length ? (() => { const z = [...od.zdarzenia].reverse().find((x) => x.typ === "gol" || x.typ === "strzal"); const c = z?.kto ? od.ciala.get(z.kto) : undefined; ktoB = c ? z!.kto : undefined; kierB = c ? [c.h[0] * f, c.h[1] * f] : undefined; return c ? [c.p[0] * f, c.p[1] * f] as [number, number] : undefined; })() : undefined;
        // zbliżenie: pozostali zawodnicy (kąt kamery bez zasłony — rezyser), tylko gdy reżyser jest w zbliżeniu
        const inni = rez.wymuszoneTeraz === "zblizenie" ? [...od.ciala.values()].filter((c) => c.id !== ktoB).map((c) => [c.p[0] * f, c.p[1] * f] as const) : undefined;
        const srodekK = !!powt && !!od2.poGolu; const uj = rez.krok({ pilka: srodekK ? [0, 0.11, 0] : [bp[0] * f, bp[1], bp[2] * f], vPilki: [od.pilka.v[0] * f, od.pilka.v[1], od.pilka.v[2] * f], atak, bohater, inni, bohaterKier: kierB, slonce: slonceKier }, dt);
        const kamC = st.id ? od.ciala.get(st.id) : undefined, kamO = od as unknown as { g?: { wl: { id: string } | null; dr: { kier: number }[] } }, ujG = uj.rodzaj === "tv" && !powt && !od2.przerwy?.wScence ? kamG.kadr({ uj, pilka: [bp[0] * f, bp[1], bp[2] * f], vPilki: [od.pilka.v[0] * f, od.pilka.v[1], od.pilka.v[2] * f], kier: ((kamO.g?.dr[jaK]?.kier ?? (jaK ? -1 : 1)) * f > 0 ? 1 : -1), ster: kamC ? { id: kamC.id, x: kamC.p[0] * f, z: kamC.p[1] * f, hx: kamC.h[0] * f, hz: kamC.h[1] * f, vx: kamC.v[0] * f, vz: kamC.v[1] * f, mam: kamO.g?.wl?.id === kamC.id } : null, inni: kamG.z.wl ? [...od.ciala.values()].filter((c) => c.id !== st.id).map((c) => [c.p[0] * f, c.p[1] * f] as const) : undefined, aspekt: W() / H(), telefon: H() < 520 }, dt, klatek) : null; if (!ujG) { kamG.kier = null; kamG.zPlecow = false; }
        rez.aspekt = W() / H(); klinTV?.ustaw(uj.rodzaj === "tv" && !od2.przerwy?.wScence ? kamera.position : null);
        { const O = powt?.odtw; narz.powtorka = O ? (O.faza === "ujecie" ? O.odcinek!.uj : "plansza") : null;
          narz.powtorkaPilka = kl && powt ? [pilka.position.x, pilka.position.y, pilka.position.z, powt.xBramki, ogI] : undefined;
          narz.powtorkaU = O ? (O.faza === "ujecie" ? O.postep : O.tP / (CZAS_PLANSZY.we + CZAS_PLANSZY.stoj + CZAS_PLANSZY.wy)) : undefined;
          { const zg = (O as unknown) instanceof OdtwarzaczGola ? [...od.zdarzenia].reverse().find((x) => x.typ === 'gol') : undefined; trescPlanszy(planszaEl.current, zg ? { nazwisko: (zg.kto && s.zawodnicy[zg.kto]?.nazwisko) || '', minuta: `${m.min}'`, wynik: `${kD.nazwa} ${wynik[0]}:${wynik[1]} ${kG.nazwa}` } : null); }
          const pl = planszaEl.current; if (pl) { const ps = O?.plansza ?? null; pl.style.display = ps === null ? "none" : "flex"; if (ps !== null) pl.style.transform = `translateX(${(ps * 135).toFixed(2)}%)`; }
          const pm = pominEl.current; if (pm) pm.style.opacity = O?.pokazuje ? "1" : "0"; }
        const ujK = narz.kamera ?? (kl && powt ? real.kadr(powt.odtw.odcinek!.uj, powt.odtw.i, kl, rez.bok, dtR, powt.odtw.ciecie) ?? real.naBramke(powt.odtw.odcinek!.uj, powt.odtw.i, { bufor, xBramki: powt.xBramki, zGolu: powt.zGolu, pilka: [pilka.position.x, kl.pilka[1], pilka.position.z], ciala: od.ciala.keys() }, dtR, powt.odtw.ciecie) ?? kameraUjecia(powt.odtw.odcinek!.uj, { pilka: [pilka.position.x, kl.pilka[1], pilka.position.z], xBramki: powt.xBramki, zGolu: powt.zGolu, bok: rez.bok, boisko: BOISKO, bramka: BRAMKA }, powt.kam, dtR, powt.odtw.ciecie) : (powt && !(powt.odtw as unknown as { nadJeszcze?: boolean }).nadJeszcze ? null : kadrPrzerwy(od2, f)) ?? dojazdPoGolu(ujG ?? uj, golZa > 0 ? od.t - golT : -1));
        kamera.position.set(...ujK.poz); kamera.lookAt(...ujK.cel); if (Math.abs(kamera.fov - ujK.fov) > 0.01) { kamera.fov = ujK.fov; kamera.updateProjectionMatrix(); }
        { const rol = (ujK as { rol?: number }).rol; if (rol) kamera.rotateZ(rol); }
        { kontaktyPilki(pilka.position.x, pilka.position.y, pilka.position.z, R_PILKI); piasekP.krok(pilka.position, R_PILKI, cienP, dt); }
        if (Math.abs(kamera.aspect - W() / H()) > 0.001) { kamera.aspect = W() / H(); kamera.updateProjectionMatrix(); }
        // ekspozycja i blask zbliżeń: cel 1 przy bliskim ujęciu, przejście w czasie ściennym (działa też przy zatrzymanej grze)
        odslonKadr(ujK.poz, ujK.cel, [postacie.values(), sedziowie3d.values()], powt ? 2.6 : od2.przerwy?.wScence || kamG.zPlecow ? 1.5 : 0); ekspozycjaKadru(ujK.poz, ujK.cel, !!narz.kamera || (!powt && !!od2.przerwy?.wScence) || (!powt && rez.teraz.rodzaj === "zblizenie"), msK);
        stad.ledy?.aktualizuj(dt);
        (stad as { krokEfektow?: (dt: number) => void }).krokEfektow?.(dt); // hala / plaża (sesja 3): rozprysk piasku w czasie sceny (pauza, zwolnienie)
        ubior.klatka(teraz / 1000, 0, dt, m, wynik);
        otoczenie.klatka(teraz / 1000, dt, { m, powtorka: !!powt, kamera, pilka: pilka.position });
        { // fazy meczu dla haków (sesja 5: dresy zdjęte najpóźniej przy pierwszej minucie gry); przedmecz (sesja 3) nadaje „wyjscie” i „hymn”
          const fz: FazaMeczu | null = m.koniec ? "koniec" : m.min <= 0 ? null : przerwaMeczu(m) ? "przerwa" : m.polowa === 2 ? "drugaPolowa" : "start";
          if (fz && !fazyNadane.has(fz)) { fazyNadane.add(fz); wywolajHakiFazy(fz, m); } }
        if (saHakiZdarzen()) { // kontuzja (nowy uraz w silniku) i koniec meczu — dla haka zdarzeń
          const ur = (m as { urazy?: { id: string }[] }).urazy ?? [];
          for (; urazyHaka < ur.length; urazyHaka++) { const id = ur[urazyHaka].id, c = od.ciala.get(id); if (c) wywolajHakiZdarzen({ rodzaj: "kontuzja", id, sd: c.sd, minuta: m.min, m, powtorka: !!powt }); }
          if (m.koniec && !koniecHaka) { koniecHaka = true; for (const sd of [0, 1] as const) wywolajHakiZdarzen({ rodzaj: "koniec", id: "", sd, minuta: m.min, m, powtorka: !!powt }); } }
        if ((klatek & 15) === 0) aktualizujOpaski(); // opaska kapitana przechodzi po zmianie / czerwonej / urazie (silnik: m[sd].opaska)
        // para z ust (sesja 7, 2bf82057a): usta ~1,62 m nad ciałem rdzenia, kierunek patrzenia, wysiłek z prędkości (sprint ≈ 7 m/s)
        const para = (ubior as { paraZUst?: (t: number, g: typeof glowyPary) => void }).paraZUst;
        // 26.12 (koordynator): para z ust tylko w zbliżeniach — w szerokim planie bez głów (para zanika), zamiast białych kulek przy głowach
        if (para) { glowyPary.length = 0; if (bliskosc > 0.5) for (const c of [...od.ciala.values(), ...od.sedziowie.values()]) { if (glowyPary.length >= 30) break;
            const rg = (postacie.get(c.id) ?? sedziowie3d.get(c.id))?.rig, kg = rg?.kosci.head, w = { p: new THREE.Vector3(c.p[0] * f, 1.62, c.p[1] * f), kier: new THREE.Vector3(c.h[0] * f, 0, c.h[1] * f), wysilek: Math.min(1, Math.max(rg?.wysilek ?? 0, Math.hypot(c.v[0], c.v[1]) / 7)), v: [c.v[0] * f, c.v[1] * f] as [number, number] };
            if (kg && rg?.przodGlowy) { w.p.setFromMatrixPosition(kg.matrixWorld); w.kier.copy(rg.przodGlowy).transformDirection(kg.matrixWorld); w.p.addScaledVector(w.kier, 0.125); w.p.y -= 0.035; } // usta z kości głowy — też u schylonego i niskiego
            glowyPary.push(w); }
          para(teraz / 1000, glowyPary); }
        if (m.polowa !== polUbioru) { if (polUbioru !== 0 && m.polowa === 2) ubior.plansza(7); polUbioru = m.polowa; }
        // kursor dośrodkowania: tylko w ujęciu rożnego, nie w powtórce
        { const cs = !powt && rez.wymuszoneTeraz === "rozny" ? od.celSfg : null; kursorSfg.visible = !!cs;
          if (cs) { kursorSfg.position.x = cs[0] * f; kursorSfg.position.z = cs[1] * f; const k = 1 + 0.12 * Math.sin(teraz / 160); kursorSfg.scale.set(k, k, k); } }
        // znacznik sterowanego
        const sc = st.id ? od.ciala.get(st.id) : undefined;
        if (sc && !powt && rez.teraz.rodzaj === "tv") { pierscien.visible = true; pierscien.scale.setScalar(kamG.zPlecow || HALA ? 0.62 : 1); pierscien.position.x = sc.p[0] * f; pierscien.position.z = sc.p[1] * f; pierscien.rotation.y = Math.atan2(sc.h[0] * f, sc.h[1] * f); } else pierscien.visible = false;
        const zn = znacznik.current as unknown as HTMLElement | null;
        if (zn && sc) { const v = new THREE.Vector3(sc.p[0] * f, nadGlowa(od, st.id!, sc.y), sc.p[1] * f).project(kamera); zn.style.transform = `translate(${Math.max(4, Math.min(W() - zn.offsetWidth - 4, ((v.x + 1) / 2) * W() - zn.offsetWidth / 2))}px, ${Math.max((od as { trening?: unknown }).trening ? 72 : 36, ((1 - v.y) / 2) * H() - zn.offsetHeight - 6)}px)`; zn.style.opacity = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.1 && !powt && !od2.przerwy?.wScence ? "1" : "0"; kondycjaZnacznika(zn, 1 - sc.zmecz); } if ((klatek & 7) === 0) przygasMape(host.current, kamera, od.ciala.values(), bp, f, W(), H());
        strzalkaPilki(host.current, kamG, kamera, [bp[0] * f, bp[1], bp[2] * f], kamC ? { x: kamC.p[0] * f, z: kamC.p[1] * f } : null, W(), H(), !!ujG);
        cienieKadru(); // bez mapy cieni (szczebel „niska”, słaby telefon) — nic nie liczy
        u!.renderer.info.autoReset = false; u!.renderer.info.reset(); // suma wszystkich przejść (kompozytor) w jednej klatce
        zywa?.klatka({ t: kl ? kl.t : od.t, powtorka: !!powt, kamera, pilka: pilka.position, osoby: osobyNaw(), wysPx: u!.renderer.domElement.height });
        lodyPostaci();
        // zbliżenia i powtórki (kamera inna niż TV): pełniejsze barwy skóry i strojów (N1 0:54: nasycenie kadru ~0,56) — MODEL
        if (korekta) korekta.uniforms.nas.value = nasBaza * (powt || kamG.zPlecow || rez.teraz.rodzaj !== "tv" ? BLISKO_NAS : 1);
        // noc: ciemne niebo i misa nad bandami tylko w ujęciu pola karnego (kamera niżej i bliżej łapie niebo — N4 2:06); w kadrze
        // głównym (N4 1:52) górny pas to daleka murawa i bandy pod jupiterami — bez przyciemnienia
        if (korekta && noc) { const g = NOC_TV.gora * (rez.teraz.rodzaj === "tv" && !ujG ? rez.blizBramki : 0.5); korekta.uniforms.gora.value += (g - (korekta.uniforms.gora.value as number)) * Math.min(1, dt * 3 + 0.02); }
        const sr0 = statRigow.ms; przen.krok(powt && (powt.odtw as unknown as { zarazKoniec?: boolean }).zarazKoniec ? 1e6 + od.t : od2.przerwy?.przenika ?? null, !!od2.przerwy?.wScence, dtR, !!powt); const tR0 = performance.now(); rysuj(); przen.poKlatce(); const tR1 = performance.now(); if (klatek <= 3) { fazy[`msLogiki${klatek}`] = Math.round(tR0 - tL0); fazy[`msRysuj${klatek}`] = Math.round(tR1 - tR0); fazy[`programyPoKl${klatek}`] = (u!.renderer.info as { programs?: unknown[] | null }).programs?.length ?? -1; fazy[`kompozytor${klatek}`] = composer ? 1 : 0; } if (klatek === 1 || klatek === 120) { const ps = (window as unknown as { __programySceny?: Record<string, string[][]> }).__programySceny; if (ps) ps[`poKl${klatek}`] = ((u!.renderer.info as { programs?: { name?: string; cacheKey?: string }[] | null }).programs ?? []).map((q) => [q.name ?? "", q.cacheKey ?? ""]); } // pomiar 1. klatek
        // Poprawka w obszarze sceny 3D (właściciel: sesja 4): studio zrzutów — klatka zaraz po renderze (no-op poza studiem)
        if (zrzutStu7) { const z = zrzutStu7; zrzutStu7 = null; try { z(u!.renderer.domElement.toDataURL("image/png")); } catch { z(""); } }
        zapisStu7(teraz);
        if (klatek === 2) { if (fazy.pierwszaKlatka === undefined) faza("pierwszaKlatka"); setGotowa(true); }
        // pomiar programów (zgłoszenie: długie zadanie po GRAJ — kompilacja i wysyłka w pierwszej klatce): programy renderera po 2. i 120.
        // klatce, materiały w scenie, unikalne klucze programu (typ + customProgramCacheKey) i ile z nich ma własny onBeforeCompile
        if (klatek === 2 || klatek === 120) { const pr = (u!.renderer.info as { programs?: unknown[] | null }).programs; fazy[`programyKl${klatek}`] = pr ? pr.length : -1;
          if (klatek === 2) { const mats = new Set<THREE.Material>(); scena.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const q of Array.isArray(mm) ? mm : mm ? [mm] : []) mats.add(q); });
            const klucze = new Set<string>(), zHakiem = new Set<string>(); for (const q of mats) { const k = `${q.type}|${q.customProgramCacheKey?.() ?? ""}`; klucze.add(k); if (q.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) zHakiem.add(k); }
            fazy.materialy = mats.size; fazy.kluczeProgramow = klucze.size; fazy.kluczeZOnBeforeCompile = zHakiem.size; } }
        { const pmr = narz.pomiar ??= { msLogiki: 0, msRysowania: 0, msSzkieletow: 0, szczebel: "", trojkaty: 0, wywolania: 0, geometrie: 0, tekstury: 0 }, inf = u!.renderer.info;
          pmr.msLogiki += (tR0 - tL0 - pmr.msLogiki) * 0.05; pmr.msRysowania += (tR1 - tR0 - pmr.msRysowania) * 0.05; pmr.msSzkieletow += (statRigow.ms - sr0 - pmr.msSzkieletow) * 0.05; pmr.szczebel = reg.jakosc.nazwa;
          pmr.trojkaty = inf.render.triangles; pmr.wywolania = inf.render.calls; pmr.geometrie = inf.memory.geometries; pmr.tekstury = inf.memory.textures; }
        // HUD ~6 razy na sekundę
        hudT -= dt;
        if (hudT <= 0) {
          hudT = 0.16;
          const b = HALA ? HALA.belka() : stanBelki(m, wynik);
          setTab((t) => ({ ...t, wynik: [...wynik] as [number, number], zegar: b.zegar, dolicz: b.dolicz, napis }));
          setMapa({ kropki: [...od.ciala.values()].map((c) => ({ x: c.p[0] * f, z: c.p[1] * f, sd: c.sd, ja: c.id === st.id })), pilka: [bp[0] * f, bp[2] * f], ukryj: rez.wymuszoneTeraz === "karny" || rez.wymuszoneTeraz === "wolny" });
          const mojSd = st.id ? od.sd(st.id) : m.moja === "dom" ? 0 : 1;
          { const mojT = od.ostSd === mojSd ? "atak" as const : "obrona" as const, sy = od2.silnik2 && !s.karieraZawodnika ? sytuacjaPrzyciskow(od2 as unknown as Parameters<typeof sytuacjaPrzyciskow>[0], mojSd as 0 | 1, mojT) : null; setTryb(sy ? sy.tryb : mojT); if (sy?.klucz === "koniecOkresu") { sterRef.current.joy = [0, 0]; sterRef.current.sprint = false; } setSytP((p) => (p?.klucz === sy?.klucz ? p : sy)); }
          { const sc = st.id ? od.ciala.get(st.id) : undefined; setKopniecie(!!od2.silnik2 || !!m.oczy?.moment || !!(sc?.bramkarz && od.przy === sc.id)); }
          // piłka i zawodnik z piłką na ekranie (układ poziomy) — przycisk nad nimi przygasa
          const ek = (x: number, y: number, z: number): [number, number] => { const v = new THREE.Vector3(x, y, z).project(kamera); return [((v.x + 1) / 2) * W(), ((1 - v.y) / 2) * H()]; };
          const pz: [number, number][] = [ek(bp[0] * f, bp[1], bp[2] * f)]; const cp = od.przy ? od.ciala.get(od.przy) : undefined; if (cp) pz.push(ek(cp.p[0] * f, 1, cp.p[1] * f));
          setZaslona(pz); setScenka3d(!powt && !!od2.przerwy?.wScence); setWPowtorce(!!powt || !!od2.przerwy?.wScence || (rez.wymuszoneTeraz === "zblizenie" && !!od.cieszy && od.t < od.cieszy.do)); /* 2.1.27: HUD gry schowany także w zbliżeniu cieszynki (belka wyniku zostaje) */
        }
      };
      // shadery przed pierwszą klatką: compileAsync (KHR_parallel_shader_compile — kompilacja poza wątkiem głównym, gdzie przeglądarka
      // to wspiera); bez tego pierwsza klatka była najdłuższym zadaniem (pomiar sesji 7: 3,5 s na słabym Androidzie)
      for (const id of od.sedziowie.size ? [...od.sedziowie.keys()] : dys ? dys.sedziowie.map((x) => x.id) : ["S", "A1", "A2", "T"]) if (!sedziowie3d.has(id)) { (await poKolei(() => dodajSedziegoKroki(id))).g.position.y = -60; /* poza widokiem, dopóki pętla albo wyjście drużyn go nie ustawi */ await porcja(); if (anul) return; } // sędziowie przed kompilacją (nie w 1. klatce gry)
      (diagStartu ? faza2 : faza)("sedziowie"); await porcja(); if (anul) return;
      const lawkaR = HALA && !o.powtorkaAkcji && !m.koniec && !odRazu() ? HALA.h.zrodlo.lawka ?? [[], []] : undefined; // hala: kto może wejść (most2: potrzebni); plaża z wyjściem drużyn: cała ławka
      if (lawkaR) { let i = 0; const L = [...(dys?.dyscyplina === "plaza" && wyjscieWGrze() && m.min === 0 && o.czasNaKlatke === undefined && o.stopMinuta === undefined ? ([0, 1] as const).flatMap((sd) => lawkaR[sd].map((id) => ({ id, sd }))) : []), ...((HALA!.h.zrodlo as { potrzebni?: { id: string; sd: 0 | 1 }[] }).potrzebni ?? [])]; for (const q of L) { if (!rezerwa.has(q.id) && !postacie.has(q.id) && !wBudowie.has(q.id)) await przygotuj(q.id, q.sd, false); ekranSkladow.postep(++i, L.length * 4); if (anul) return; } }
      if (!o.powtorkaAkcji) { poLudziach.splice(0, Infinity, ...zObiektu.splice(0), ...ludzie3d.kroki(od as never, (id: string) => kolorKoszulki.get(id)), ...pomocMed.kroki()); await wszyscyLudzie((n, ile) => ekranSkladow.postep(lawkaR ? ile + 3 * n : n, lawkaR ? ile * 4 : ile), () => anul); if (anul) return; }
      (diagStartu ? faza2 : faza)("ludzie"); await porcja(); if (anul) return;
      kamera.position.set(0, 30, 80); kamera.lookAt(0, 0, 0); kamera.updateMatrixWorld();
      // poziomy LOD 1/2 postaci są ukryte (compile pomija niewidoczne) — na czas kompilacji widoczne wszystkie, inaczej pierwsze
      // przełączenie LOD w grze kompilowało shadery w klatce (długie zadanie 0,5–1 s na słabym profilu)
      for (const mp of [postacie, sedziowie3d]) for (const p of mp.values()) doswietl(p.g);
      const lodWidoczne: THREE.Object3D[] = []; for (const mp of [postacie, sedziowie3d]) for (const p of mp.values()) p.g.traverse((x) => { if ((x as THREE.Mesh).isMesh && (x.userData.lod === 1 || x.userData.lod === 2) && !x.visible) { x.visible = true; lodWidoczne.push(x); } }); poZwolnieniu.push(() => { lodWidoczne.length = 0; });
      // kompilacja na TYM SAMYM celu co render: przy kompozytorze scena rysuje się do jego celu HalfFloat, a three dla celu
      // pozaekranowego wyłącza w programie tone mapping i konwersję sRGB (robi je OutputPass) — kompilacja na ekran (cel null) dawała
      // inny wariant każdego programu i pełną rekompilację w 1. klatce (pomiar: +46 programów, rysowanie 1. klatki 2,8 s)
      const celSceny = composer ? composer.renderTarget1 : null; fz("d_przedKompilacja");
      try { const ca = (u.renderer as unknown as { compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown> }).compileAsync; u.renderer.setRenderTarget?.(celSceny); if (ca) await ca.call(u.renderer, scena, kamera); } catch { /* starszy renderer: kompilacja przy pierwszej klatce */ } finally { try { u.renderer.setRenderTarget?.(null); } catch { /* */ } }
      for (const x of lodWidoczne) x.visible = false; lodWidoczne.length = 0; /* trzymała siatki pierwszego składu do końca meczu */ if (!o.powtorkaAkcji) galazNaKarcie(stad.grupa); for (const k of krokiList(() => [...postacie.values(), ...sedziowie3d.values()])) { k(); await porcja(); if (anul) return; } await mniejszeOko(u.renderer as THREE.WebGLRenderer, scena); if (anul) return; skompresujZdjecia(scena);
      ludzie3d.temp = o.temp ?? pm.plan?.temp; ludzie3d.skompiluj = (x) => { const r = u!.renderer as THREE.WebGLRenderer, bylo = r.getRenderTarget(); r.setRenderTarget(celSceny as THREE.WebGLRenderTarget | null); const p = r.compileAsync(x, kamera, scena); r.setRenderTarget(bylo); return p; };
      poLudziach.splice(0, Infinity, ...(o.powtorkaAkcji ? [...zObiektu.splice(0), ...ludzie3d.kroki(od as never, (id: string) => kolorKoszulki.get(id)), ...pomocMed.kroki()] : []), ...rozgrzewka(u.renderer as THREE.WebGLRenderer, scena, kamera, celSceny as THREE.WebGLRenderTarget | null, () => [...postacie.values(), ...sedziowie3d.values()], () => anul)); if (!o.powtorkaAkcji) { await wszyscyLudzie((n, ile) => ekranSkladow.postep(ile + n, ile * 2), () => anul); if (anul) return; } odchudzScene(scena); for (const f of (globalThis as { __naCzasMeczu?: Set<() => void> }).__naCzasMeczu ?? []) f(); /* zapasy menu, których mecz nie używa */ if (!o.powtorkaAkcji) osobyNaKarcie(scena);
      if (anul) return; (diagStartu ? faza2 : faza)("shadery"); fazy.programyPoKompilacji = (u.renderer.info as { programs?: unknown[] | null }).programs?.length ?? -1; const listaProg = () => ((u!.renderer.info as { programs?: { name?: string; cacheKey?: string }[] | null }).programs ?? []).map((q) => [q.name ?? "", q.cacheKey ?? ""]);
      (window as unknown as { __programySceny?: Record<string, string[][]> }).__programySceny = { poKompilacji: listaProg() }; // pomiar: które programy dochodzą w 1. klatce
      await porcja(); if (anul) return;
      // Poprawka w obszarze sceny 3D (właściciel: sesja 4): uchwyt studia zrzutów (window.__studio) — tylko przy localStorage dz_studio,
      // inaczej no-op (bez kosztu w grze). ujecie() przejmuje kamerę narzędzi (narz.kamera) na t sekund; zrzut() — następna klatka.
      zapisStu7 = podlaczStudio({ renderer: u.renderer, perf: () => { const pm = narz.pomiar; const jn = reg.jakosc.nazwa; // pola jak Mecz3D (scripts/studio-meczu/plynnosc.mjs)
          return { ...(pm ?? {}), logika: pm?.msLogiki ?? 0, rysowanie: pm?.msRysowania ?? 0, jakosc: jn === "minimalna" ? 0 : jn === "niska" ? 1 : jn === "średnia" ? 2 : 3, dpr: u!.renderer.getPixelRatio() }; }, pomiar: () => ({}), kamera: () => undefined,
        zrzut: () => new Promise<string>((ok) => { zrzutStu7 = ok; }), jakosc: (j: number) => j, powtorka: () => false,
        ujecie: (p: number[], c: number[], t = 6, fov = 50) => { narz.kamera = { poz: [p[0], p[1], p[2]], cel: [c[0], c[1], c[2]], fov }; // ujęcia studia: obiektyw 50° (TV 31°)
          clearTimeout(ujecieStu7); ujecieStu7 = setTimeout(() => { narz.kamera = null; }, t * 1000); } });
      // Poprawka w obszarze sceny 3D (właściciel: sesja 4): hak sekwencji przedmeczowej — 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5):
      // mecz3d/przedmecz (jedna wersja 11 × 11 / hala / plaża) z własną mini-pętlą i kamerą PRZED pętlą meczu, potem kamera wraca do
      // reżysera; odgrywacz i silnik nietknięte (bez rnd()); pominięcie dotknięciem; narzędzia na stałym kroku czasu — bez przedmeczu
      // 2.1.26 (koordynator: nocą zawodnicy w przedmeczu jaśniejsi niż w meczu): nocą stadion nie rzuca cienia (jupitery przez
      // trybunę), więc w tunelu postacie dostają pełne światło masztów, a ściany tunelu (barwy wierzchołków) są ciemne — zawodnik
      // świecił na tle czarnego korytarza. Gdy kamera jest w tunelu, jupitery płynnie do 0,55 (to samo światło co w pętli meczu,
      // tylko ciszej); po wyjściu kamery na boisko i po przedmeczu — wartości meczu. Cienie masztów nie pomagały: niższe szczeble ich nie mają.
      let tunelBox: THREE.Box3 | null | undefined, tunelMix = 0; const spBazaPM = sw.spoty.map((x) => x.intensity);
      const swiatloTunelu = (dtP: number) => {
        if (tunelBox === undefined) { const tn = scena.getObjectByName("przedmecz:tunel"); tunelBox = tn ? new THREE.Box3().setFromObject(tn).expandByScalar(0.5) : null; }
        const cel = tunelBox && tunelBox.containsPoint(kamera.position) ? 1 : 0; tunelMix += (cel - tunelMix) * Math.min(1, dtP * 4); if (Math.abs(tunelMix - cel) < 1e-3) tunelMix = cel;
        sw.spoty.forEach((x, i) => { x.intensity = spBazaPM[i] * (1 - 0.45 * tunelMix); }); }; // dzieci z eskorty (S3 przedmecz:eskorta) — LOD w hakach klatki przedmeczu
      const dodatkiPM = { // przed hakiem (hak przedmeczu krótki — test sekcji 100)
        // Poprawka w obszarze sceny 3D (właściciel: sesja 4): 2.1.25 — dzieci z eskorty (model podającego piłki, bez twarzy),
        // losowanie stron z silnika (m.losowanie — bez rnd()), powitanie spikera (11 × 11; hala i plaża — spiker FP sesji 3)
        // i motyw przedmeczowy: te same moduły co stara scena (realizm3d/losowanie3d, realizm3d/powitanieSpikera, ui/hymnPrzedmeczu)
        // 2.1.26 (usterki 26.12): warunki meczu dla eskorty (sesja 5: ubiorPostaci.warunkiOsobMeczu — te same co bluzy zawodników;
        // zimą kurtka i czapka) i ekspozycja kadru zbliżeń (ekspozycjaKadru — jedno miejsce stałych) w każdej klatce przedmeczu
        eskortaModel: { lekka, warunki: await import("./ubiorPostaci").then((u) => u.warunkiOsobMeczu(m)).catch(() => undefined) }, noc,
        ekspozycja: (poz: [number, number, number], cel: [number, number, number], blisko: boolean, ms: number) => ekspozycjaKadru(poz, cel, blisko, ms), // 2.1.26: pora meczu dla tunelu przedmeczu (nocą ciemniejsze wnętrze, mocniejszy blask lamp)
        // 2.1.26 (profil przedmeczu, pomiar S3): LOD postaci w każdej klatce przedmeczu — ta sama funkcja co w pętli meczu
        lod: (d?: readonly Postac[]) => lodyPostaci(d),
        // 2.1.26 (kadry S3 w hali): obiekt nie wchodzi do korytarza tunelu — lokalne przycinanie na czas przedmeczu (tunel.przycinanieKorytarza)
        // (klin kamery TV — klinKameryTV — może już mieć lokalne przycinanie włączone: po przedmeczu wraca poprzedni stan)
        przycinanie: (() => { let przed = false; return (on: boolean) => { const r = u!.renderer; if (on) { przed = r.localClippingEnabled; r.localClippingEnabled = true; } else r.localClippingEnabled = przed; }; })(),
        losowanie: m.losowanie && m.min === 0 && !m.koniec ? { los: m.losowanie, stroje: ([o.stroje?.dom.pole ?? { baza: barwy[0], dodatek: barwyKlubu(kD.nazwa)[1] }, o.stroje?.gosc.pole ?? { baza: barwy[1], dodatek: barwyKlubu(kG.nazwa)[1] }] as [{ baza: string; dodatek: string }, { baza: string; dodatek: string }]) } : null,
        powitanie: () => { if (dys || !o.silnik || (o.widzowie ?? 0) <= 0 || anul) return;
          powitanieSpikera(s, m, { odzew: true, wolno: () => (oRef.current.tempo ?? 1) <= 2 && !oRef.current.ukryta, timery: timerySpikera }); },
        hymn: () => (o.silnik && !anul ? grajMotywPrzedmeczu(m.puchar?.nazwa) : () => undefined),
        // 2.1.25: fazy „wyjscie” (postacie zbudowane, wyjście z tunelu) i „hymn” (motyw w szpalerze) dla haków — S5 bluzy przedmeczowe
        faza: (f: FazaMeczu) => { if (!fazyNadane.has(f)) { fazyNadane.add(f); wywolajHakiFazy(f, m); } },
        // 2.1.25: piłka przy losowaniu (S4 odlozPilke) — współrzędne wyświetlania → rdzeń przez flip(); tylko przed pierwszym gwizdkiem
        odlozPilke: (x: number, z: number) => { if (m.min !== 0 || m.koniec) return; const f = flip(); od.odlozPilke(x * f, z * f);
          const bp = od.pilka.p; pilka.position.set(bp[0] * f, Math.max(R_PILKI, bp[1]), bp[2] * f); pilka.visible = cienP.visible = true; ustawCien(cienP, pilka.position, R_PILKI); }
      };
      const plazaD = dys?.dyscyplina === "plaza";
      // Poprawka w obszarze sceny 3D (właściciel: sesja 4): 2.1.27 (S3, prośba gracza G44 — tunel także na plaży): wyjście wg rangi rozgrywek
      // (profil dyscypliny sesji 3: `przedmecz` — ranga, barwy i nazwa zawodów), piasek areny pod podestem i matą (stadionFP: terenPiasku),
      // rezerwowi z protokołu (HalaSceny.lawka) — postacie tym samym dodajPostac co w meczu, tylko na przedmecz — i bramkarze w kolumnie
      const plazaPM = plazaD ? (dys as { przedmecz?: { ranga: "pelny" | "krotszy" | "brama"; barwy: [string, string]; nazwa: string } | null } | undefined)?.przedmecz ?? null : null;
      const lawkaPM = plazaD ? HALA?.h.zrodlo.lawka : undefined;
      const dodatkiPlazy = plazaD ? { plaza: plazaPM, teren: stad.grupa.userData.terenPiasku as ((x: number, z: number) => number) | undefined,
        bramkarze: ([0, 1] as const).map((sd) => [...od.ciala.values()].find((c) => c.sd === sd && c.bramkarz)?.id ?? null) as [string | null, string | null],
        rezerwowi: lawkaPM ? { ids: lawkaPM, postac: (id: string, sd: 0 | 1) => rezerwa.get(id)?.p ?? dodajPostac(id, { sd, bramkarz: s.zawodnicy[id]?.poz === "BR" }) } : null } : {};
      if (!o.powtorkaAkcji && !(od as { trening?: unknown }).trening && wyjscieWGrze()) { const PM = await import("../../../../mecz3d/przedmecz"); if (anul) return; const dz = dys ? dys.dyscyplina : "11";
        if (PM.czyPrzedmecz({ min: m.min, koniec: m.koniec, narzedzia: o.czasNaKlatke !== undefined || o.stopMinuta !== undefined })) {
          const ids = (sd: 0 | 1) => [...od.ciala.values()].filter((c) => c.sd === sd).map((c) => c.id);
          // zespół sędziowski: z rdzenia, a przed pierwszą minutą (AI sędziów jeszcze nie ruszyło) — role z profilu / 11 × 11 (S, A1, A2, T)
          const sedz = od.sedziowie.size ? [...od.sedziowie.keys()] : dys ? dys.sedziowie.map((x) => x.id) : ["S", "A1", "A2", "T"]; for (const id of sedz) if (!sedziowie3d.has(id)) dodajSedziego(id);
          { if (!dys) await ekranSkladow.czekaj(() => anul, () => !!(oRef.current.ukryta || oRef.current.wstrzymajRender)); const { odegrajPrzelot, rozmiarObiektu } = await import("../../../silnik/obraz/przelot"); const gdz = stu7?.godz ?? o.godz, opis = [kD.miasto, gdz, noc ? "wieczór" : pogodaW === "deszcz" ? "deszcz" : pogodaW === "snieg" ? "śnieg" : pogodaW === "mgla" ? "mgła" : "", o.widzowie ? `${o.widzowie.toLocaleString("pl-PL")} widzów` : ""].filter(Boolean).join(" · "); const wSzatni = [...postacie.values(), ...sedziowie3d.values()].filter((x) => x.g.visible); for (const x of wSzatni) x.g.visible = false; /* we wstępie drużyny są jeszcze w szatni: boisko puste, tylko piłka */ await odegrajPrzelot({ bezLotu: !!dys, dys: dys ? dys.dyscyplina : null, boisko: { X: BOISKO.dl / 2, Z: BOISKO.sz / 2, karny: dys ? (dys.dyscyplina === "plaza" ? 9 : 6) : 11 }, pilka, rPilki: R_PILKI, teren: stad.grupa.userData.terenPiasku as ((x: number, z: number) => number) | undefined, ostrosc: (d: number, sila: number, strefa: number) => { const O = narz.lancuch?.ostrosc; if (O) { O.odleglosc = d; O.sila = sila; O.strefa = strefa; } }, host: el, scena, mgla: pogodaW === "mgla" ? 1 : pogodaW === "deszcz" || pogodaW === "snieg" ? 1.5 : 2.6, kamera, rysuj, W, H, promien: dys ? 72 : Math.max(72, Math.min(130, rozmiarObiektu(stad.grupa) / 2.6)), tytul: (dys ? (() => { let n = ""; stad.grupa.traverse((x) => { if (!n) n = (x.userData.nazwaObiektu as string | undefined) ?? ""; }); return n; })() : String(kD.stadion ?? kD.nazwa)).toUpperCase(), podtytul: opis, stoi: () => !!(oRef.current.ukryta || oRef.current.wstrzymajRender || (oRef.current.tempo ?? 1) === 0), anulowano: () => anul, klatka: (cz: number, dtP: number, celP: [number, number, number]) => { ubior.klatka(cz, 10, dtP, m, [0, 0]); stad.ledy?.aktualizuj(dtP); ludzie3d.przedGra(dtP, kamera); celKadru = celP; cienieKadru(); }, gotowa: () => { if (fazy.pierwszaKlatka === undefined) faza("pierwszaKlatka"); setGotowa(true); setWPowtorce(true); }, czasNaKlatke: () => (typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke) ?? (window as unknown as { __czasNaKlatke?: number }).__czasNaKlatke }); for (const x of wSzatni) x.g.visible = true; if (anul) return; }
          await PM.odegrajPrzedmecz({ host: el, scena, kamera, rysuj, W, H, dyscyplina: dz, boisko: dys ? dys.boisko : { dl: 105, sz: 68 }, druzyny: [ids(0), ids(1)], kapitanowie,
            zawodnik: (id) => s.zawodnicy[id], sedziowie: sedz, postacie, sedziowie3d,
            eskorta: PM.eskortaMeczu(!dys, m.poziom, !!m.puchar, o.widzowie ?? reg.jakosc.tlum, [o.stroje?.dom.pole.baza ?? barwy[0], o.stroje?.dom.pole.dodatek ?? barwyKlubu(kD.nazwa)[1]]),
            belka: { nazwy: [kD.nazwa, kG.nazwa], herby: [herbKlubu(kD), herbKlubu(kG)], barwy, podpis: PM.podpisBelki(s, m, dz, (dys as { nazwaRozgrywek?: string } | undefined)?.nazwaRozgrywek ?? plazaPM?.nazwa) }, start: (T) => ubior.plansza(T),
            klatkaSceny: (cz, wy, dtP) => { if (diagStartu) { const inf = u!.renderer.info; ((window as unknown as { __infoPM?: number[][] }).__infoPM ??= []).push([inf.render.calls, inf.render.triangles]); inf.autoReset = false; inf.reset(); } /* FAZY: wywołania i trójkąty poprzedniej klatki przedmeczu */ if (noc) swiatloTunelu(dtP); /* 2.1.26: kamera w tunelu nocą — jupitery ciszej (patrz swiatloTunelu) */ /* 2.1.26: LOD postaci i dzieci z eskorty wg kadru także w przedmeczu (bez tego kadr wyjścia ~5,2 mln trójkątów, eskorta 1,75 mln) */ ubior.klatka(cz, wy, dtP, m, [0, 0]); stad.ledy?.aktualizuj(dtP); ludzie3d.przedGra(dtP, kamera); cienieKadru(); }, // pudło cienia wg kadru — jak w klatce meczu
            hud: (w) => setWPowtorce(!w), gotowa: () => { if (fazy.pierwszaKlatka === undefined) faza("pierwszaKlatka"); setGotowa(true); }, czasNaKlatke: () => (typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke) ?? (window as unknown as { __czasNaKlatke?: number }).__czasNaKlatke,
            stoi: () => !!(oRef.current.ukryta || oRef.current.wstrzymajRender || (oRef.current.tempo ?? 1) === 0), anulowano: () => anul, ...dodatkiPM, ...dodatkiPlazy });
          if (!dys && !anul) await odegrajKarty({ s, m, kamera, rysuj, W, H, boisko: { dl: 105, sz: 68 }, stroje: [[o.stroje?.dom.pole.baza ?? barwy[0], o.stroje?.dom.pole.dodatek ?? "#ffffff"], [o.stroje?.gosc.pole.baza ?? barwy[1], o.stroje?.gosc.pole.dodatek ?? "#ffffff"]], stoi: () => !!(oRef.current.ukryta || oRef.current.wstrzymajRender || (oRef.current.tempo ?? 1) === 0), anulowano: () => anul, widac: (b) => { for (const p of [...postacie.values(), ...sedziowie3d.values()]) p.g.visible = b; pilka.visible = b; cienP.visible = b; setWPowtorce(!b); }, pilka: (b) => { pilka.visible = b; cienP.visible = b; pilka.position.set(0, R_PILKI, 0); ustawCien(cienP, pilka.position, R_PILKI); }, czasNaKlatke: () => (typeof o.czasNaKlatke === "function" ? o.czasNaKlatke() : o.czasNaKlatke) ?? (window as unknown as { __czasNaKlatke?: number }).__czasNaKlatke });
          sw.spoty.forEach((x, i) => { x.intensity = spBazaPM[i]; }); // jupitery meczu (przyciszone tylko z kamerą w tunelu)
          if (anul) return; } }
      raf = requestAnimationFrame(petla);
      { const sp0 = sw.spoty.map((x) => x.intensity), h0 = sw.hemi.intensity, s0 = sw.slonce?.intensity ?? 0, c0 = sw.slonce?.shadow.intensity ?? 1; let eB: number | undefined;
        narz.obraz = (k) => {
          if (k.ekspozycja !== undefined) { ekspBaza = k.ekspozycja; u!.renderer.toneMappingExposure = k.ekspozycja * (1 + ((noc ? ZBLIZENIE.ekspozycjaNoc : ZBLIZENIE.ekspozycja) - 1) * bliskosc); }
          if (k.nasycenie !== undefined) nasBaza = k.nasycenie;
          if (k.winieta !== undefined && korekta) korekta.uniforms.win.value = k.winieta;
          if (k.jupitery !== undefined) sw.spoty.forEach((x, i) => { x.intensity = sp0[i] * k.jupitery!; });
          if (k.otoczenie !== undefined) sw.hemi.intensity = h0 * k.otoczenie;
          if (k.ton && korekta) (korekta.uniforms.ton.value as THREE.Vector3).set(...k.ton);
          if (k.barwaJupiterow !== undefined) sw.spoty.forEach((x) => x.color.set(k.barwaJupiterow!));
          // strojenie światła (zrzuty.mjs --swiatlo): słońce / poświata, mapa otoczenia (HDRI), siła cienia słońca — mnożniki wartości sceny
          if (k.slonce !== undefined && sw.slonce) sw.slonce.intensity = s0 * k.slonce;
          if (k.srodowisko !== undefined) { eB ??= scena.environmentIntensity; scena.environmentIntensity = eB * k.srodowisko; } // baza przy pierwszym wywołaniu (HDRI wczytuje się później)
          if (k.cien !== undefined && sw.slonce) sw.slonce.shadow.intensity = Math.min(1, c0 * k.cien);
          return { ekspozycja: ekspBaza, nasycenie: nasBaza };
        }; }
      { const mur: THREE.Mesh[] = [], tryb: THREE.Object3D[] = []; const prostaMat = new THREE.MeshLambertMaterial({ color: 0x3f8f2c }); const orygMat = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
        stad.grupa.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | undefined; if ((x as THREE.Mesh).isMesh && mm && !Array.isArray(mm) && mm.userData?.murawa) mur.push(x as THREE.Mesh); });
        for (const ch of stad.grupa.children) if (/^(trybun|dach|kibice|trybuna-modulowa)/.test(ch.name)) tryb.push(ch);
        narz.skladnik = (n, wl) => {
          if (n === "murawa") mur.forEach((m) => { m.visible = wl; });
          else if (n === "murawaProsta") mur.forEach((m) => { if (wl) { orygMat.set(m, m.material); m.material = prostaMat; } else if (orygMat.has(m)) m.material = orygMat.get(m)!; });
          else if (n === "postacie") { bezPostaci = !wl; for (const p of sedziowie3d.values()) p.g.visible = wl; }
          else if (n === "trybuny") tryb.forEach((t) => { t.visible = wl; });
          else if (n === "cienie") { u!.renderer.shadowMap.enabled = wl; scena.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; }); }
          return n === "murawa" || n === "murawaProsta" ? mur.length : n === "trybuny" ? tryb.length : 0;
        }; }
      (window as unknown as { __scena?: THREE.Scene }).__scena = scena; scenaRusza(scena);
      narz.rozbicie = () => {
        const wynik = new Map<string, { siatki: number; trojkaty: number }>();
        const licz = (kor: THREE.Object3D, nazwa: string) => kor.traverseVisible((x) => {
          const mm = x as THREE.Mesh; if (!mm.isMesh) return; const g = mm.geometry as THREE.BufferGeometry;
          const tr = (g.index ? g.index.count : (g.getAttribute("position")?.count ?? 0)) / 3 * ((mm as THREE.InstancedMesh).isInstancedMesh ? (mm as THREE.InstancedMesh).count : 1);
          const w = wynik.get(nazwa) ?? { siatki: 0, trojkaty: 0 }; w.siatki++; w.trojkaty += tr; wynik.set(nazwa, w);
        });
        for (const ch of scena.children) {
          if (ch === stad.grupa) for (const s2 of ch.children) licz(s2, "stadion/" + (s2.name || s2.type)); else licz(ch, [...postacie.values(), ...sedziowie3d.values()].some((p) => p.g === ch) ? "postacie" : ch.name || ch.type);
        }
        return [...wynik].map(([grupa, w]) => ({ grupa, siatki: w.siatki, trojkaty: Math.round(w.trojkaty) })).sort((a, b) => b.trojkaty - a.trojkaty);
      };
      (window as unknown as { __poraSceny?: string }).__poraSceny = narz.pora; // diagnostyka narzędzi
      o.onGotowe?.({ o: od, rezyser: rez, kamera, narz, siatki,
        migawka: () => ({ wersja: 1, rdzen: od.migawkaStanu(), tkaniny: stanTkanin(siatki) }),
        przywroc: (mg) => { if (mg?.wersja !== 1) throw new Error("migawka sceny: inna wersja"); od.przywrocStan(mg.rdzen); if (mg.tkaniny.length === siatki.length) przywrocTkaniny(siatki, mg.tkaniny); } });
    })().catch((e) => { if (anul) return; console.error("MeczGrany3D", e); try { oRef.current.onBlad?.(); } catch { /* */ } }).finally(() => sesjaPlanera.koniec());
    return () => { anul = true; sesjaPlanera.koniec(); ustawDyscypline(null); U_UBIOR.uLato.value = 0; for (const x of timerySpikera) clearTimeout(x); timerySpikera.length = 0; ustawOszczednosc(0); ustawDopisekFps(null); posprzataj(); };
  }, []);

  const akcja = (a: Akcja, sila: number) => {
    const od = odRef.current;
    if (a === "zmiana" && s.karieraZawodnika) return; // 2.1.24: kariera zawodnika — gra się tylko swoją postacią („z oczu zawodnika”), bez przełączania na kolegę
    if (a === "zmiana" && jedenRef.current) return; // kamera zawodnika: gra się jednym
    if (!o.sterowany && !s.karieraZawodnika && !jedenRef.current) autoSter.current = true;
    if (a === "zmiana" && (od as unknown as { zmienSterowanego?: () => void } | null)?.zmienSterowanego) { if (sterRef.current.id) { (od as unknown as { zmienSterowanego: () => void }).zmienSterowanego(); return; } }
    if (a === "zmiana" && od) { // przejmij zawodnika własnej drużyny najbliżej piłki (tylko sterowanie ciałem w 3D)
      const sd = m.moja === "dom" ? 0 : 1; let naj: string | undefined, nd = 1e9;
      for (const c of od.ciala.values()) { if (c.sd !== sd || c.bramkarz) continue; const d = Math.hypot(c.p[0] - od.pilka.p[0], c.p[1] - od.pilka.p[2]); if (d < nd) { nd = d; naj = c.id; } }
      if (naj) setSter(naj); return;
    }
    const d = DEC[a]; if (d && m.oczy?.moment) { if (o.onDecyzja) o.onDecyzja(d); else wybierzDecyzje(m, d); } // 2.1.24: z wznowieniem tempa (MeczNaZywo.decyduj)
    if (od) od.akcjaGracza(a, sila);
    sterRef.current.akcja = a;
  };
  const mojeSd = m.moja === "dom" ? 0 : 1;
  const sterZ = ster ? s.zawodnicy[ster] : undefined;
  return (
    <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "#0b1622", overflow: "hidden" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      <Tabelka t={tab} tylkoNapis={mostOprawyAktywny()} />{/* przy oprawie: belka rozgrywek z mostu sesji 7 (bez podwójnego wyniku), scena daje tylko napis sytuacji */}
      {/* komentarz 3D (duet sprawozdawca + ekspert) — ten sam moduł co przy starej scenie, słucha szyny zdarzeń 3D */}
      {/* napisy komentarza nad mini-mapą (moduł stawia je 16% od dołu swojego pojemnika — pojemnik kończy się nad HUD-em) */}
      {o.silnik ? <View pointerEvents="none" style={{ position: "absolute", left: "22%", right: "22%", top: 0, bottom: "24%" }}><NapisyKomentarza s={o.s} m={m} o={{ widzow: o.widzowie ?? 0, pojemnosc: o.s.kluby[m.dom.klubId]?.pojemnosc ?? 10000 }} wlaczony={!wPowtorce} /></View> : null}
      {wPowtorce || o.powtorkaAkcji || mapa.ukryj || sytP?.klucz === "koniecOkresu" ? null : <MiniMapa kropki={mapa.kropki} pilka={mapa.pilka} barwy={[o.stroje?.dom.pole?.baza ?? barwy[0], o.stroje?.gosc.pole?.baza ?? barwy[1]]} nasi={m.moja === "gosc" ? 1 : 0} styl={HALA ? "1-2-1" : stylOpis(s, m)} boisko={o.dyscyplina?.boisko} />}
      <KartySkladu s={s} />
      {wPowtorce || o.powtorkaAkcji ? null : <Okienka s={s} moja={m.moja === 'gosc' ? 1 : m.moja === 'dom' ? 0 : null} />}<PanelTreningu />
      {sterZ && !wPowtorce && sytP?.klucz !== "koniecOkresu" ? <Znacznik nazwisko={sterZ.nazwisko} kolor={barwy[mojeSd]} refEl={(e) => { znacznik.current = e; }} /> : null}
      {wPowtorce || o.powtorkaAkcji || !gotowa ? null : <PanelKamer dysc={HALA ? HALA.h.zrodlo.dyscyplina : "11"} jeden={!!o.sterowany || !!s.karieraZawodnika} wybrany={ster} kogo={[...(odRef.current?.ciala.values() ?? [])].filter((c) => c.sd === mojeSd).map((c) => ({ id: c.id, nazwisko: s.zawodnicy[c.id]?.nazwisko ?? c.id, numer: s.zawodnicy[c.id]?.numer }))} wybierz={(id) => { jedenRef.current = id; if (id) { sterRef.current.id = id; autoSter.current = false; setSter(id); } else autoSter.current = !!sterRef.current.id; }} />}
      {/* ekran: w prawo = +x boiska, w dół = +z (do kamery); sprint = wychylenie gałki w strefę zewnętrznego pierścienia */}
      {wPowtorce || o.powtorkaAkcji || sytP?.klucz === "koniecOkresu" ? null : <Galka jasne={!!HALA} onZmiana={(x, y, sp) => { sterRef.current.joy = [x, y]; sterRef.current.sprint = sp; if (Math.abs(x) + Math.abs(y) > 0.15 && !o.sterowany && !s.karieraZawodnika && !jedenRef.current) autoSter.current = true; }} />}
      {/* [mecz3d] 2.1.24: gra stoi (pauza przy decyzji / pauza) — wyraźne wznowienie w scenie */}
      {o.onWznow && (o.tempo ?? 1) === 0 && (!wPowtorce || scenka3d) && !o.powtorkaAkcji && !o.wstrzymajRender ? <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: "38%", alignItems: "center" }}>
        <Pressable testID="wznow-gre-3d" accessibilityRole="button" accessibilityLabel="Wznów grę" onPress={() => o.onWznow?.()} style={{ backgroundColor: "rgba(11,22,34,0.82)", borderRadius: 24, paddingHorizontal: 22, paddingVertical: 12, borderWidth: 1, borderColor: "#cfd8e3" }}>
          <Text style={{ color: "#ffffff", fontWeight: "800", fontSize: 16, letterSpacing: 0.5 }}>{m.oczy?.moment ? "▶ Wznów grę · albo wybierz akcję przyciskiem" : "▶ Wznów grę"}</Text></Pressable></View> : null}
      {wPowtorce || o.powtorkaAkcji ? null : <PrzyciskiMeczu tryb={tryb} onAkcja={akcja} zaslona={zaslona} nieaktywne={sytP ? sytP.nieaktywne : kopniecie ? undefined : KOPNIECIA} podpisy={sytP?.podpisy} ukryj={sytP?.ukryj} bezMapy={mapa.ukryj} jasne={!!HALA} />}
      {/* powtórka (pkt 26): plansza z logo gry przelatuje przy wejściu i wyjściu; napis pominięcia w rogu (Gra B N1 @1:06) */}
      {/* 2.1.26 (usterki 26.12): jeden styl napisu pominięcia z przedmeczem (mecz3d/napisPominiecia) — prawy dolny róg nad bezpieczną strefą, nie na tłumie */}
      <div ref={pominEl} style={{ ...stylNapisuPominiecia(), opacity: 0, transition: "opacity .2s" }}>{NAPIS_POMINIECIA}</div>
      <div ref={planszaEl} style={{ position: "absolute", top: 0, bottom: 0, left: "-15%", width: "130%", display: "none", alignItems: "center", justifyContent: "center", flexDirection: "column", pointerEvents: "none", transform: "translateX(135%)",
        background: "#e5b53a", clipPath: "polygon(12% 0, 100% 0, 88% 100%, 0 100%)" }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(100deg, #0b1622 0%, #123a63 42%, #1a4f86 50%, #123a63 58%, #0b1622 100%)", clipPath: "polygon(12.8% 0, 99.2% 0, 87.2% 100%, 0.8% 100%)" }} />
        <img src={LOGO_TARCZA} alt="" style={{ position: "relative", height: "46%", objectFit: "contain", filter: "drop-shadow(0 4px 10px #0008)" }} />
        <div style={{ position: "relative", marginTop: "1.5%", color: "#f3d27a", font: "900 clamp(14px, 4.2vh, 30px) system-ui, sans-serif", letterSpacing: 6 }}>POWTÓRKA</div>
      </div>
      {/* kurtyna: do pierwszej klatki (porcje budowy i shadery za nią — bez widoku półgotowej sceny) */}
      {przedmecz && o.silnik ? <NapisySpikera wlaczony={!o.ukryta} /> : null}
      {gotowa ? null : <View testID="kurtyna-meczu" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "#0b1622", alignItems: "center", justifyContent: "center" }}>
        {!o.hala ? <EkranSkladow s={s} m={o.m as never} stroje={[[o.stroje?.dom.pole.baza ?? barwyKlubu(s.kluby[o.m!.dom.klubId]?.nazwa ?? "")[0], o.stroje?.dom.pole.dodatek ?? "#ffffff"], [o.stroje?.gosc.pole.baza ?? barwyKlubu(s.kluby[o.m!.gosc.klubId]?.nazwa ?? "")[0], o.stroje?.gosc.pole.dodatek ?? "#ffffff"]]} /> : <PostepObiektu dysc={(o.dyscyplina as { dyscyplina?: "futsal" | "plaza" } | undefined)?.dyscyplina} />}</View>}
    </View>
  );
}

/** Podpis stylu gry pod mini-mapą (z istniejącego modułu realizm3d/stylGry — ten sam w każdym trybie). */
function stylOpis(s: StanGry, m: MeczLive): string {
  const n = m.moja === "dom" ? m.dom.nastawienie : m.gosc.nastawienie;
  const nazwa: Record<string, string> = { autobus: "Głęboka obrona", obronne: "Obronny", zrownowazone: "Zrównoważony", ofensywne: "Ofensywny" };
  void stylGry; void s;
  return `${(m.moja === "dom" ? m.dom : m.gosc).formacja} · ${nazwa[n] ?? "Zrównoważony"}`;
}
