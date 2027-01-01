import type { RegionZpnGen } from "../data/wojewodztwaGen";
export type Pozycja = "BR" | "OBR" | "POM" | "NAP"; // kategoria (używana przez formacje i silnik meczu)
/** Szczegółowa pozycja boiskowa (nad kategorią). Każda mapuje się na jedną z 4 kategorii. */
export type PozycjaSzczegolowa =
  | "BR"                                  // bramkarz
  | "LO" | "SO" | "PO" | "LWA" | "PWA"    // obrona: lewy/środkowy/prawy obrońca, lewy/prawy wahadłowy
  | "DP" | "SP" | "LP" | "PP" | "OP"      // pomoc: defensywny/środkowy/lewy/prawy/ofensywny pomocnik
  | "LS" | "PS" | "NAP" | "DN";           // atak: lewy/prawy skrzydłowy, napastnik, drugi napastnik
export type Nastawienie = "autobus" | "obronne" | "zrownowazone" | "ofensywne";
/** Cecha specjalna zawodnika (wpływa na mecz/rozwój). */
export type Cecha =
  | "snajper" | "egzekutor" | "lider" | "talent" | "mur" | "szybki" | "weteran"
  // behawioralne (wpływ na mecz, kontuzje, formę, transfery):
  | "nerwowy"          // więcej kartek
  | "kontuzjogenny"    // częstsze urazy
  | "bigmecz"          // lepszy w derbach i pucharze
  | "profesjonalista"  // wolniej traci formę/kondycję, dłuższa kariera
  | "lojalny"          // trzyma się klubu — rzadziej prosi o transfer
  | "niespokojny";     // szybciej się frustruje — częściej chce odejść

/** Atrybuty składowe (0–99). Overall (umiej) = ich ważone złożenie wg pozycji.
 *  „prz" (przywództwo) nie wchodzi do overall — decyduje o kapitaństwie i wsparciu drużyny. */
export interface Atrybuty {
  br: number;  // bramkarstwo (refleks, interwencje) — kluczowe dla BR
  obr: number; // obrona (odbiór, krycie)
  czy: number; // czytanie gry / pozycjonowanie
  pod: number; // podanie (rozegranie)
  dry: number; // drybling / technika
  str: number; // wykończenie (strzał)
  szy: number; // szybkość
  fiz: number; // fizyczność (siła, wytrzymałość)
  prz: number; // przywództwo (kapitańskość) — poza overall
}

export type AtrybutKlucz = keyof Atrybuty;

export interface Rekordy {
  najlepszeMiejsce?: { sezon: number; liga: string; miejsce: number };
  najwiecejPkt?: { sezon: number; liga: string; pkt: number };
  topStrzelec?: { sezon: number; imie: string; nazwisko: string; gole: number };
  najwieksza?: { sezon: number; wynik: string; rywal: string; uSiebie: boolean };
  rekordFrekwencji?: { sezon: number; widzowie: number; rywal: string }; // rekord frekwencji na meczu u siebie
}

export type KatJun = "U19" | "U17";
export interface WierszJun { klubId: string; m: number; w: number; r: number; p: number; bz: number; bs: number; pkt: number }
export interface WynikJun { dom: string; gosc: string; gd: number; gg: number }
export interface LigaJun { kat: KatJun; poziom: number; nazwa: string; kluby: string[]; terminarz: [string, string][][]; wyniki: WynikJun[][] }
export interface ParaJun { a: string; b: string | null; gd?: number; gg?: number; kolejka?: number }
export interface PucharJun { kat: KatJun; nazwa: string; runda: number; pary: ParaJun[]; zwyciezca?: string }
export interface RozgrywkiJun { ligi: LigaJun[]; puchary: PucharJun[] }

export interface Zawodnik {
  id: string;
  dna?: number; // „DNA wyglądu” (engine/dna.ts): twarz, mimika, postura, chód — unikalne i stałe dla osoby
  imie: string;
  nazwisko: string;
  poz: Pozycja; // kategoria (formacje/silnik)
  pozS?: PozycjaSzczegolowa; // szczegółowa pozycja boiskowa (np. „LO", „OP", „LS")
  pozycjeDodatkowe?: PozycjaSzczegolowa[]; // wyuczone dodatkowe pozycje (gra na nich z pełną siłą, nie tracąc podstawowej)
  treningIndywidualny?: AtrybutKlucz | null; // atrybut rozwijany w treningu indywidualnym (ponad trening drużyny)
  naukaPozycji?: { poz: PozycjaSzczegolowa; postep: number } | null; // nauka nowej pozycji (postęp 0–100)
  juniorMacierzysty?: boolean; // wypożyczony junior — po powrocie wraca do akademii (jeśli dalej U-19)
  kadraStat?: { kraj: string; mecze: number; gole: number; debiut?: string }; // kariera reprezentacyjna
  kadry?: { druzyna: string; od?: number; do: number | null; mecze: number; gole: number; debiut?: string; turnieje?: string[] }[]; // prawdziwe występy w reprezentacjach (seniorska + młodzieżowe); debiut „DD.MM.RRRR vs rywal”, turnieje („Euro 2024”, „ME U-21 2023”)
  reprezentant?: string; // ostatnie powołanie do kadry (np. „Polska", „Polska U-21", kraj) — prestiż
  wychowanek?: string; // klub, którego jest wychowankiem (homegrown) — prestiż i premia zarządu
  test?: { do: number; sezon?: number; obs: number; min: number; max: number; werdykt?: string; zKlubu?: string; przedluzony?: boolean }; // okres testowy: narastająca ocena skauta (przedział szac. OVR zwęża się z obserwacjami)
  meczeKariera?: number; // łączne mecze w karierze (do jubileuszy)
  goleKariera?: number; // łączne gole w karierze (do jubileuszy)
  cechy?: Cecha[]; // cechy specjalne (snajper, egzekutor, lider…)
  atrybuty?: Atrybuty; // podsumowanie grup umiejętności (pamięć podręczna; liczone z `at`) — dawne 9 atrybutów
  at?: string; // umiejętności szczegółowe (engine/umiejetnosci.ts): 57 wartości, 2 znaki base64 na wartość — źródło prawdy dla OVR
  wiek: number;
  realny?: boolean; // prawdziwy zawodnik (Ekstraklasa → II liga) — oryginalne dane osobowe i numer
  dyskwalifikacjaDo?: string; // łatka 1.17: prawomocna dyskwalifikacja czasowa do dnia (ISO) — w tym czasie bez zmiany klubu (VIII/124 § 25)
  zgodaSeniorzy?: { rodzice: boolean; lekarz: boolean; komisjaTechniczna?: boolean }; // łatka 1.17: gra w seniorach przed 16. r.ż. (IX/140 § 3 ust. 2)
  dataUr?: string; // prawdziwa data urodzenia „DD.MM.RRRR" (zawodnicy Ekstraklasa → II liga; źródło: Transfermarkt)
  wzrost?: number; // wzrost w cm (prawdziwy, gdy znany; inaczej z DNA — engine/budowa.ts; juniorzy rosną co sezon)
  waga?: number; // aktualna waga w kg (urlop, uraz, „po weselu” ją podnoszą; trening zbija) — engine/budowaGra.ts
  wagaMeczowa?: number; // optymalna waga meczowa w kg (prawdziwa, gdy znana; zmienia się z wiekiem)
  wartoscReal?: number; // realna wartość rynkowa w EUR w chwili startu gry (Transfermarkt) — tylko informacyjnie
  umiej: number; // OVERALL 1–100 — liczony z atrybutów (ułamki = postęp treningu)
  potencjal: number;
  kondycja: number; // 0–100
  przygotowanie?: import("./generatorOkresuPrzygotowawczego/przygotowanie").PrzygotowanieZawodnika; // sesja 5 (L1–L3): przygotowanie na rundę — sufit kondycji i ochrona przed urazami mięśniowymi (brak = jak przed zmianą)
  forma: number; // -5..+5
  pensja: number; // zł za kolejkę
  klubId: string | null;
  kontuzja: number; // niedostępność po urazie (≈ tygodnie; synchronizowane z `uraz.do` — engine/urazy.ts)
  uraz?: import("./urazy").Uraz; // bieżący uraz w DNIACH: typ, data urazu, etapy powrotu, data powrotu
  powrotPoUrazie?: number; // dzień powrotu po ostatnim urazie (okno ryzyka nawrotu)
  skrotRehab?: number; // P56 (2.1.20): o ile dni skrócono rehabilitację ostatniego urazu (szybszy powrót / leczenie zachowawcze) — większe ryzyko nawrotu
  podatnosc?: number; // podatność na urazy (mnożnik ~0.8–1.6; wyższy = częstsze i dłuższe kontuzje)
  urazy?: number; // historia: liczba doznanych urazów w karierze
  gole: number;
  asysty: number;
  czysteKonta: number; // czyste konta (bramkarze)
  mecze: number;
  kontraktTyp: KontraktTyp;
  kontraktDo: number;
  kontraktOd?: number; // sezon podpisania obecnej umowy (okres ochronny — art. 17 RSTP FIFA)
  opcjaKlubu?: number; // jednostronna opcja przedłużenia (lata) zapisana w kontrakcie — tylko klub może ją uruchomić
  wystawionyWyp?: boolean; // wystawiony na wypożyczenie (kluby składają oferty wypożyczenia)
  wystawiony?: number; // kwota wywoławcza, gdy klub gracza wystawił go na sprzedaż (brak = nie na rynku)
  kartki: number; // żółte kartki w sezonie
  zawieszenie: number; // kolejki zawieszenia (czerwona / kumulacja żółtych)
  morale: number; // 0–100 — zadowolenie (gra, wyniki, pensja, ambicja)
  prosiOTransfer: boolean; // zawodnik chce odejść (niskie morale)
  noga: Noga; // lepsza noga
  kraj?: string; // narodowość (brak = Polska); obcokrajowcy wg przepisów PZPN o cudzoziemcach
  obywatelstwo2?: string; // lista 2 #8: drugie obywatelstwo wpisane ręcznie ("" = brak); domyślnie liczone z id (engine/lista2Reszta/obywatelstwo.ts)
  federacja?: string; // lista 2 #8: federacja, z którą zawodnik z podwójnym obywatelstwem się związał (brak = jeszcze nie wybrał)
  zmianaFederacji?: { z: string; na: string; sezon: number }; // lista 2 #8: jednorazowa zmiana federacji (przepisy FIFA)
  kadraObca?: import("./lista2Reszta/obywatelstwo").KadraObca; // lista 2 #8: występy w kadrach drugiej federacji
  umowaZaMecz?: number; // lista 2 #127: umowa „za mecz” — stawka (zł) za każdy rozegrany mecz zamiast stałej pensji (IV liga i niżej)
  zaMeczLicz?: number; // lista 2 #127: licznik meczów sezonu przy ostatnim rozliczeniu stawek za występ
  szkolonyPZPN?: boolean; // lista 2 #15: cudzoziemiec szkolony w klubach PZPN (3 sezony / 36 mies. między 15. a 21. r.ż.) — młodzieżowiec w części ZPN
  polski?: number; // znajomość języka polskiego 0–100 (cudzoziemcy uczą się z czasem)
  numer: number; // numer na koszulce
  kariera: WpisKariery[]; // historia kariery (generowana — realne staty amatorów nie istnieją)
  zdjecie?: string; // wgrane zdjęcie (data URI) — wgrywa użytkownik, trzymane lokalnie
  twarz?: TwarzCechy; // nadpisania wyglądu generowanego awatara
  wyglad?: import("./wygladOsoby").WygladOsoby; // 2.0.0: wygląd z edytora (kreator zawodnika) — nadpisania na DNA, starzeje się wspólnym generatorem
  napisKoszulki?: import("./napisKoszulki").NapisKoszulki; // łatka 1.12: napis nad numerem (brak = nazwisko) — wg szczebla (engine/napisKoszulki)
  rejestracja?: import("./rejestracjaZawodnika").RejestracjaZawodnika; // łatka 1.12: rejestracja w Extranecie PZPN przy tworzeniu (karta, klub macierzysty, smaczki)
  maskaDo?: number; // 2.2.0: dzień gry, do którego zawodnik po złamaniu nosa gra w masce ochronnej (generatorUbioru/maska; brak — bez maski)
  slady?: import("./generatorStarzenia/historia").SladyKariery; // 2.0.0: trwałe ślady kariery (złamany nos, blizna) po urazach
  agent?: string; // agent piłkarski (profesjonaliści) — negocjuje kontrakt
  zapisy?: import("./kontrakty/zapisy").ZapisyZawodnika; // 2.1.9: zapisy umowy (hala i plaża, premie za awans/utrzymanie/występy/lojalność, spadek, świadczenia, szkoła) — engine/kontrakty/zapisy
  mandat?: import("./kontrakty/typy").Mandat; // 2.0.2: umowa o reprezentację z agentem (licencja FIFA, prowizja, jakość, termin) — engine/kontrakty
  udzialTransferu?: number; // 2.0.2: % kwoty następnego transferu dla zawodnika (klauzula w jego kontrakcie)
  klauzula?: number; // klauzula wykupu (zł) — zapłacenie jej wymusza negocjacje z zawodnikiem, klub nie może zablokować
  odsprzedaz?: { klubId: string; proc: number }; // klauzula odsprzedaży: % z przyszłego transferu dla klubu-sprzedawcy
  jun?: { sezon: number; kat: KatJun; m: number; g: number; a: number; oc: number; wyr: number }; // statystyki w lidze juniorów (sezon): mecze, gole, asysty, suma ocen, wyróżnienia
  junKariera?: { sezon: number; kat: KatJun; m: number; g: number; a: number; sr: number; oc?: number; wyr?: number }[]; // historia sezonów juniorskich (oc/wyr: sumy — 2.0.0, wznowienie kategorii w tym samym sezonie)
  meczeJesien?: number; // mecze rozegrane do końca rundy jesiennej (limity gry w rezerwach liczone per runda)
  meczeRezerwy?: number; // mecze w INNYM zespole klubu w sezonie (powołanie I↔II↔III, PZPN IX/140) — poza z.mecze; zasada >50% po zakończeniu sezonu wyższego zespołu
  goleRezerwy?: number; // gole w meczach innego zespołu klubu (jak meczeRezerwy) — poza z.gole, żeby statystyki sezonu zgadzały się z meczami własnej drużyny
  przyszlyKlub?: { klubId: string; warunki: import("./transfery").WarunkiKontraktu; /** P72: prowizja agenta zapłacona przy podpisie (zł) */ prowizja?: number; /** P72: kiedy podpisana (sezon*100+kolejka) */ od?: number }; // umowa wstępna — przejdzie latem za darmo
  bonusy?: { gol: number; mecz: number };
  bonusLicz?: { g: number; m: number }; // stan goli/meczów przy ostatnim rozliczeniu premii // premie kontraktowe (zł) za gola / występ
  wykup?: { kwota: number; obowiazek: boolean; klubId: string }; // wypożyczenie z opcją / obowiązkiem wykupu
  relacja?: number; // zaufanie zawodnika do trenera 0–100 (rozmowy, dotrzymane/złamane obietnice); brak = 60
  ostatniaRozmowa?: number; // sezon*100+kolejka ostatniej rozmowy (druga rozmowa w tygodniu waży mniej)
  obietnica?: { typ: "minuty" | "kontrakt"; doKolejki: number; mecze: number; kontraktDo: number }; // obietnica trenera do rozliczenia
  cieszynka?: number; // łatka 2.0.1: wybrana cieszynka (0–5, engine/szatnia/cieszynki.ts); brak = firmowa z DNA
  kryzys?: { od: number; powod: string; mecze: number; pomoc?: number }; // P66 (2.1.20): kryzys mentalny po nieudanym meczu (od = dzień gry; pomoc = dzień rozmowy z psychologiem)
  nastroj?: { p: number; pr: number; do: number }; // łatka 2.0.1: chwilowy impuls pewności siebie (p) i presji (pr) do dnia `do` (licznikDni) — engine/szatnia/nastroj.ts
  ocenaMeczu?: number; // ocena z ostatniego rozegranego meczu (1–10)
  postepNauki?: { k: string; poz?: number; slabN: number }[]; // P57 (2.1.20): co tydzień — postęp nauki pozycji (%) i słabsza noga (1–5, ułamki), max 12
  testyHist?: { s: number; r: string; yoyo: number; sprint30: number; cmj: number; tluszcz: number; beep: string }[]; // P65 (2.1.20): wyniki testów okresu przygotowawczego (max 8, najnowszy na końcu)
  rozwoj?: number[]; // historia umiejętności (próbka co sezon) — do wykresu rozwoju
  macierzysty?: string; // klub właściciel, gdy zawodnik jest na wypożyczeniu (klubId)
  wypZwolniony?: boolean; // sesja 6 (2.1.23): wypożyczenie zawarte przed końcem sezonu, w którym kończy 21 lat — poza limitem do końca tej umowy (VIII/124 § 26)
  wypozyczenieDo?: number; // sezon, po którym wraca do klubu macierzystego
  pensjaPelna?: number; // pełna pensja na czas wypożyczenia (do przywrócenia po powrocie)
  doplataMacierzystego?: number; // zł/kolejkę, które klub macierzysty dopłaca za wypożyczonego (gdy biedniejszy nie daje rady)
  nagrody?: WpisNagrody[]; // nagrody indywidualne i medale (engine/nagrody.ts)
  zgranie?: number; // chemia/zgranie z drużyną 0–100 (nowy transfer startuje nisko, rośnie z meczami); brak = zgrany skład (C3)
  pochodzenie?: string; // miasto pochodzenia (wychowankowie akademii — miasto z województwa klubu) (B2)
  bio?: import("./generatorKarier/typy").KotwicaBio; // kotwica biografii + wydarzenia z życia (engine/generatorKarier)
  tozsamosc?: import("./tozsamosc/typy").TozsamoscZawodnika; // łatka 2.1.10: charakter, cieszynki, pochodzenie, ścieżka, agent, rodzina, cel kariery (brak pola = z DNA)
  tal?: import("./generatorTalentow/typy").KotwicaTalentu; // talent z akademii: profil rozwoju, pochodzenie, szkółka, perełka, wydarzenia (engine/generatorTalentow)
  koszulka?: import("./koszulkaTransferu").KoszulkaZawodnika; // numery noszone w klubach + ostatni wybór numeru po transferze (engine/koszulkaTransferu)
  stL?: import("./statystykiLigowe/typy").StatySezonuZaw; // statystyki ligowe: minuty, oceny, forma, kartki wg rozgrywek (sezon; tylko liga gracza)
  stLH?: import("./statystykiLigowe/typy").WierszStatHist[]; // statystyki ligowe: zamknięte sezony/kluby (kariera wg rozgrywek)
}

/** Cechy generowanego awatara (indeksy do palet w Twarz.tsx). */
export interface TwarzCechy {
  skora: number;
  wektor?: boolean; // twarz zaprojektowana ręcznie w edytorze (rysunek wektorowy zamiast portretu z Blendera)
  wlosy: number;
  stylWlosow: number;
  zarost: number;
}

/** Jeden etap kariery: klub, sezony, rozegrane mecze i gole (narasta w trakcie gry). */
export interface WpisKariery {
  klub: string;
  od: number; // sezon rozpoczęcia
  do: number | null; // sezon odejścia; null = klub obecny
  mecze: number;
  gole: number;
  wypozyczenie?: boolean; // wypożyczenie (prawdziwa kariera)
  z?: string; // klub-właściciel przy wypożyczeniu (generatorKarier/sciezka.ts — reguły spójności)
  rez?: { mecze: number; gole: number }; // gra w rezerwach TEGO SAMEGO klubu w tym okresie (to nie wypożyczenie; liczone osobno)
  ck?: number; // czyste konta (bramkarze)
  bezStat?: boolean; // statystyki etapu nieznane (brak danych) — UI pokazuje „–”, nie zero
  czesciowe?: boolean; // statystyki niepełne (brak danych za część sezonów) — UI pokazuje „N+”
  sez?: [number, number, number, number?][]; // sezony rozegrane w grze w tym etapie: [sezon, mecze, gole, czyste konta]
}

export type Noga = "prawa" | "lewa" | "obie";

export interface Obiekty {
  gastronomia: number; // stoiska z jedzeniem
  parking: number;
  sklep: number; // sklep klubowy
  // Nowe obiekty (opcjonalne — stare zapisy ich nie mają, brak = poziom 0)
  toalety?: number; // sanitariaty
  kasy?: number; // kasy biletowe i bramki wejściowe
  strefaKibica?: number; // fan zone przed stadionem
  loze?: number; // loże VIP / skyboxy
  telebim?: number; // telebim i bandy LED
  zadaszenie?: number; // dach nad trybunami
  muzeum?: number; // muzeum klubu / sala trofeów
  hotel?: number; // hotel klubowy / centrum konferencyjne
  baza?: number; // boiska treningowe (baza treningowa przy stadionie)
}

export type KontraktTyp = "zawodowy" | "polprofesjonalny" | "amator";

// Model własności klubu (polskie realia): samorządowy (miejski/gminny), społeczny (stowarzyszenie kibiców),
// prywatny inwestor, spółka akcyjna. Każdy ma inny przepływ pieniędzy, nastroje trybun i ryzyka.
/** 2.0.0 kreator klubu (engine/tworzenieKlubu.ts): herb, tożsamość i komplety z pola. */
export interface ProjektHerbu { kolo?: boolean; wzor?: string; mono?: string; gwiazdy?: number; rokNaWstedze?: boolean; symbol?: string }
export interface TozsamoscKlubu { przydomek?: string; motto?: string; hymn?: string; maskotka?: string; grupaKibicow?: string; rywal?: string; historia?: string; filozofia?: string; tradycja?: string; kolor3?: string; trybuny?: string; zadaszenie?: string; boisko?: string }
export interface StrojPolaWlasny { nazwa: string; baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; wzorSvg?: string; spodenki?: string }
export type WlasnoscKlubu = "samorzad" | "stowarzyszenie" | "inwestor" | "spolka";

export interface Klub {
  id: string;
  nazwa: string;
  skrot: string;
  miasto: string;
  poziom: number; // 1 = Ekstraklasa … 9 = klasa C
  renoma: number; // 0..1
  kasa: number;
  zawodnicy: string[];
  prawdziwy: boolean;
  wycofany?: { sezon: number; powrot: number }; // wycofał się z rozgrywek (finanse) — może reaktywować się w sezonie `powrot` (od najniższej klasy)
  rozwiazany?: number; // P5 (punkt 24): fikcyjny klub rozwiązany (sezon) po latach bez reaktywacji — nie wraca, jego miejscowość wraca do puli nowych klubów
  polaczonyZ?: string; // #22: klub połączył się z innym (fuzja) — id klubu, który przejął jego zawodników; nie reaktywuje się
  wlasny?: boolean; // klub stworzony przez gracza
  woj?: string; // województwo klubu (ustalone przy tworzeniu z danych ligi — nazwy wsi powtarzają się w różnych województwach)
  przynaleznosc?: { woj: string; jednostka: string; terc?: string; liga?: string }; // stała przynależność terytorialna: ZPN, podokręg (id jednostki), gmina TERYT, liga 2026/27 (engine/generatorPrzynaleznosci)
  /** 2.2.0: wykończenie opaski kapitana klubu (brak — klasyczne) */ opaskaWariant?: "A" | "B" | "C";
  barwyWlasne?: [string, string]; // barwy klubu gracza (podstawowa, dodatkowa)
  strojeBramkarskie?: StrojBramkarskiWlasny[]; // 3 komplety bramkarskie zaprojektowane w kreatorze klubu (łatka 1.6.6); brak = generowane kontrastowe
  pozaPiramida?: boolean; // klub spadł/awansował do ligi swojego regionu poza symulowaną piramidą (gra dalej, ale nie w Twoich ligach)
  pozaLiga?: boolean; // drużyna spoza rozgrywek ligowych (zgłoszona tylko do regionalnego Pucharu Polski)
  opisPozaLiga?: string; // kim jest drużyna spoza lig (orlikowa, firmowa, OSP, oldboje…)
  herb?: string;
  herbWlasny?: string; // własny herb wgrany przez gracza (data URI, PNG z przezroczystością) — klub gracza
  herbProjekt?: ProjektHerbu; // herb z projektanta (kształt, wzór, godło, monogram, gwiazdki, wstęga)
  tozsamosc?: TozsamoscKlubu; // tożsamość klubu gracza
  strojePola?: StrojPolaWlasny[]; // 2.0.0 kreator klubu: komplety domowy / wyjazdowy / trzeci (brak = generowane z barw)
  zakladanie?: import("./zakladanieKlubu").ZakladanieKlubu; // łatka 1.12: jak klub gracza został założony (forma prawna, obiekt, nabór, sztab)
  projektKlubu?: { dna: number; v: Record<string, number> }; // 2.0.0: DNA klubu i wartości kreatora (jedna struktura — edycja, zapis i wczytanie)
  rezerwaId?: string; // id zespołu rezerw (dla pierwszego zespołu)
  juniorzy?: string[]; // skład U-21 (akademia) — id zawodników poza kadrą pierwszego zespołu (Twój klub)
  testowani?: string[]; // zawodnicy na testach (niższe ligi): obserwowani przed decyzją o transferze
  juniorPoziom?: number; // szczebel w piramidzie juniorskiej (niezależny od seniorów; awanse/spadki wg wyników juniorów)
  raty?: { kwota: number; sezonow: number }[]; // zaległe raty transferowe (płacone co sezon)
  rezerwaDla?: string; // id pierwszego zespołu (dla rezerw)
  /** kołnierze klubu spoza rejestru: numery rozwiązań kolizji nadane w świecie gry (ui/kolnierzeSwiata.ts) */
  kolnierzSol?: Record<string, number>;
  zgranieInstrukcji?: import("./taktykaZespolu/typy").ZgranieInstrukcji; // sesja 6 (P38): zgranie zestawu instrukcji (każdy klub)
  znajomoscFormacji?: Record<string, number>; // zgranie z ustawieniem: ile meczów rozegrano w danej formacji (rośnie znajomość)
  karaPunktowa?: number; // ujemne punkty nałożone przez PZPN w TYM sezonie (zadłużenie/licencja) — odejmowane w tabeli
  wycofanaZRozgrywek?: number; // 2.1.11: sezon wycofania / skreślenia drużyny — w tabeli na ostatnim miejscu (spadek), bez sztucznych −999 pkt na ekranach
  stadion: string; // nazwa stadionu
  murawa?: "podgrzewana" | "naturalna" | "sztuczna"; // rodzaj boiska: podgrzewana (Ekstraklasa/I liga), naturalna (środek), sztuczna (niższe ligi — gra zimą)
  pojemnosc: number; // pojemność stadionu
  pojemnoscObiektu?: number; // 2.4.0: pełna wielkość cudzego obiektu, na którym klub gra (data/obiektyDomowe); finanse i frekwencja liczą się z `pojemnosc`
  adres: string; // adres klubu (edytowalny)
  adresUrzedowy?: { ulica?: string; nr?: string; kod: string; miejscowosc: string; gmina: string; powiat: string; woj: string; obiekt?: string; lat: number; lon: number; osmBoisko?: string; osmMiejsce?: string; teryt?: string }; // #1160: prawdziwy adres nowego klubu (OSM/TERYT; numer tylko z obiektu niemieszkalnego)
  obiekty: Obiekty; // obiekty wokół stadionu (poziomy 0–4)
  akademia?: number; // poziom akademii młodzieży 1–5 (wpływa na liczbę i jakość wychowanków)
  numeryZastrzezone?: number[]; // numery zastrzeżone po legendach klubu (nie nadawane nowym zawodnikom)
  trybuny?: import("./projektTrybuny").Trybuna[]; // zaprojektowane i zbudowane trybuny (lokalizacja, krzesełka, kolory, wzór)
  trybunaImienia?: string; // trybuna/stadion nazwany po zasłużonej legendzie (duma, atmosfera)
  stylKlubu?: Partial<Record<import("./generatorAkcji/trenerAI").StylTrenera, number>>; // 2.1.22 P40: pamięć stylu trenerów (średnia krocząca po sezonach) — aiKlubu/stylKlubu
  wlasciciel?: WlasnoscKlubu; // model własności klubu (realia PL): wpływa na kasę, nastroje kibiców i ryzyka
  inwestorCierpliwosc?: number; // 0–100, tylko dla inwestora: wyniki poniżej celu obniżają; przy 0 wycofuje się z klubu
  oswietlenieLx?: number; // łatka 1.17: zmierzone natężenie oświetlenia (lx) — kryterium licencyjne
  oswietlenie?: boolean; // maszty oświetleniowe (wymóg licencyjny II ligi+; umożliwiają mecze pod światłami)
  stadionZastepczy?: { klubId: string; od: number }; // R102: mecze u siebie na cudzym stadionie (umowa) — własny nie spełnia wymogu licencji
  monitoring?: boolean; // monitoring stadionu / system identyfikacji kibiców (wymóg licencyjny wyższych szczebli)
  zalozony?: number; // rok założenia klubu (jeśli znany — fakt publiczny)
  seria?: number; // passa: dodatnia = seria zwycięstw, ujemna = seria porażek (0 = brak / po remisie)
  sztab?: Sztab; // sztab szkoleniowy (tylko klub gracza) — zatrudniani specjaliści
  // Trener rywala (pierwszy szkoleniowiec klubu) — realny gdzie udokumentowany, inaczej wygenerowany.
  trenerImie?: string;
  rownSmaczkiAI?: [number, number, number]; // łatka 1.19: [sezon, morale, forma] — ile klub AI dostał z wyrównania smaczków (rownowaga/smaczkiAI.ts)
  trenerNazwisko?: string;
  trenerOd?: number; // sezon (rok) objęcia zespołu
  trenerReal?: boolean; // true = realny, udokumentowany szkoleniowiec; false = wygenerowany
  trenerLicencja?: "C" | "B" | "A" | "PRO"; // licencja UEFA trenera klubu
  trenerHistoria?: { klub: string; od: number; do: number | null }[]; // wcześniejsze kluby (najnowsze pierwsze)
  trenerKontraktTyp?: KontraktTyp; // kontrakt trenera z klubem — jak u piłkarzy (zawodowy/półprof./amator wg szczebla)
  trenerKontraktDo?: number; // ostatni sezon umowy trenera (po wygaśnięciu bez przedłużenia — odchodzi)
  trenerWiek?: number;
  trenerKraj?: string; // narodowość trenera (brak = Polska)
  /** Sankcje stadionowe (liczba najbliższych meczów): zakaz wyjazdowy kibiców, zamknięty sektor gości / trybuna gospodarzy / stadion. */
  sankcje?: { zakazWyjazdowy?: number; sektorGosciZamkniety?: number; trybunaZamknieta?: number; stadionZamkniety?: number; zakazyStadionowe?: number };
  trenerPolski?: number; // znajomość polskiego przez trenera-cudzoziemca 0–100
  trenerId?: string; // trwałe id trenera klubu (imię nazwisko [|kraj]) — DNA idzie za osobą (engine/generatorAkcji/trenerAI.ts)
  trenerDna?: number; // DNA trenera klubu (engine/dna.ts, rola „trener”): wygląd, mimika, chód, charakter i styl taktyczny
  trenerPensja?: number; // zł/kolejkę
  trenerWzrost?: number; // wzrost trenera klubu (cm) — prawdziwy (budowa-realna) albo z DNA (engine/budowaGra.ts)
  trenerWaga?: number; // waga trenera klubu (kg)
  trenerCialoId?: string; // id trenera, dla którego policzono wzrost/wagę (zmiana trenera = nowe liczby)
}

/** Punkt 41: premia wypłacona za mecz (zapis w raporcie meczu — engine/kontrakty/premieMeczu). `id` — zawodnik; bez `id` — drużyna. */
export interface PremiaMeczu { id?: string; za: "golSzczebla" | "gol" | "wystep" | "punkty" | "zwyciestwo"; ile: number; kwota: number }

export interface Wynik {
  dom: string;
  gosc: string;
  gd: number;
  gg: number;
  zdarzenia?: Zdarzenie[]; // tylko mecze gracza
  kara?: number; // kara dyscyplinarna Twojego klubu za kartki w tym meczu (zł, PZPN)
  premie?: PremiaMeczu[]; // punkt 41: premie wypłacone przez Twój klub za ten mecz (engine/kontrakty/premieMeczu)
  anulowany?: boolean; // wynik anulowany (drużyna wycofana w rundzie jesiennej) — nie liczy się do tabeli
  walkower?: boolean; // wynik zweryfikowany jako walkower (bez protestu do Wydziału Gier)
  karne?: [number, number]; // puchar: seria rzutów karnych (trafione gospodarzy, gości) — gd/gg mają wtedy +1 dla zwycięzcy serii (puchar.ts)
  staty?: { pos: [number, number]; strz: [number, number]; celne: [number, number]; rozne: [number, number]; xg?: [number, number]; faule?: [number, number]; spalone?: [number, number]; slupki?: [number, number]; obronione?: [number, number] }; // statystyki meczu (posiadanie %, strzały, celne, rożne, xG, faule, spalone, słupki, obrony)
  sedzia?: { /** 2.1.19: delegat meczowy (PZPN: 1.–3. Liga i Ekstraklasa; ZPN: mecz podwyższonego ryzyka) — przepisyPzpn/delegat */ delegat?: { nazwisko: string; organ: "PZPN" | "ZPN"; profil: string; /** P47: ocena organizacji i uwagi z raportu delegata (przepisyPzpn/delegat) */ ocena?: string; uwagi?: string[] }; /** P47: obserwator sędziów (generatorSedziow/oceny): obecność i rodzaj obserwacji, imię i nazwisko (gdy znane) */ obserwacja?: "stadion" | "tv" | "komisja" | "brak"; obserwator?: string; glowny: string; styl: "łagodny" | "normalny" | "surowy"; asystenci: string[]; techniczny?: string; var: boolean; avar: boolean; klasa?: string; varSedzia?: string; avarSedzia?: string; fifa?: boolean; real?: boolean; region?: string; /** P22: chorągiewki u klubowych asystentów gospodarzy i gości (klasy A–C) */ klubowi?: true }; // obsada sędziowska meczu (PZPN): komplet + uprawnienia/klasa + VAR/AVAR; realni na szczeblu centralnym
  oceny?: { id: string; ocena: number }[]; // oceny Twoich zawodników w tym meczu (Mecze → relacja)
  doliczony?: [number, number]; // doliczony czas gry [I połowa, II połowa] w minutach
  /** P47 (2.1.22): składy meczu gracza obu drużyn do protokołu (XI z protokołu meczu; ławka — w meczu na żywo cała, w symulacji z rezerwowych, którzy weszli) */
  sklady?: { dom: { xi: string[]; lawka?: string[] }; gosc: { xi: string[]; lawka?: string[] } };
  /** P47: liczba widzów meczu gracza (ten sam licznik co frekwencja ligi) */
  widzowie?: number;
  /** P47 (2.1.26): osoby funkcyjne na ławce obu drużyn w dniu meczu (IFAB Przepis 3 — osoby funkcyjne zespołu; engine/protokolMeczu) */
  lawkaSztab?: { dom: OsobaLawki[]; gosc: OsobaLawki[] };
  zt?: string; // mecz tła (każda liga piramidy): krótki zapis strzelców/kartek/urazów (engine/zdarzeniaKompakt.ts) — relacja w karcie meczu
}

/** P47: osoba funkcyjna drużyny w protokole meczu (funkcja, imię i nazwisko). */
export interface OsobaLawki { funkcja: string; nazwa: string }

export interface Zdarzenie {
  min: number;
  klubId: string;
  typ: "gol" | "kontuzja" | "zolta" | "czerwona" | "zawieszenie" | "zmiana" | "karny" | "samoboj" | "var" | "przepis"; // przepis: P1–P4 (engine/przepisyIfab) — rzut sędziowski, procedura karnego, wolny pośredni, gol z wrzutu
  zawodnikId: string;
  za?: string; // przy zmianie: zawodnik schodzący z boiska
  opis: string;
  /** 2.1.19: połowa (1–4) i minuta doliczona — „45+1” ≠ „46” (engine/czasZdarzen; brak — stary zapis, połowa z minuty) */
  pol?: 1 | 2 | 3 | 4; dol?: number;
  /** Gol meczu tła: krótki kod akcji (engine/generatorAkcji/tla.ts) — pełny opis składany leniwie. */
  akcja?: string;
}

export interface Liga {
  poziom: number;
  nazwa: string;
  kluby: string[];
  terminarz: [string, string][][]; // kolejki → pary [gospodarz, gość]
  wyniki: Wynik[][]; // wyniki per kolejka
}

export interface Taktyka {
  formacja: string; // np. "4-4-2"
  nastawienie: Nastawienie;
  sklad: string[]; // 11 id
  reczneSloty?: boolean; // true = kolejność `sklad` = sloty formacji ustawione ręcznie w edytorze boiska (bez przetasowań)
  auto: boolean; // true = asystent co kolejkę wybiera najlepszą jedenastkę (wg formy i kondycji)
  tempo?: "wolne" | "normalne" | "szybkie"; // tempo gry: szybkie = więcej bramek i zmęczenia
  pressing?: "niski" | "sredni" | "wysoki"; // pressing: wysoki = więcej odbiorów wysoko, ale ryzyko z tyłu i zmęczenie
  stylAtaku?: "posiadanie" | "skrzydla" | "dlugie" | "kontra" | "normalny"; // sposób rozegrania/ataku
  liniaObrony?: "niska" | "normalna" | "wysoka"; // ustawienie linii obrony (pułapka ofsajdowa vs blok)
  szerokosc?: "waska" | "normalna" | "szeroka"; // szerokość gry
  krycie?: "strefowe" | "za_czlowiekiem"; // sposób krycia w obronie
  role?: Record<string, string>; // rola taktyczna zawodnika: id → kod roli (np. NAP: "falszywa9", SP: "box2box")
  plan?: { formacja: string; sklad: string[]; reczneSloty?: boolean };
  awaryjnyBR?: string; // zawodnik z pola świadomie ustawiony przez gracza w bramce (awaryjnie) — strażnik bramkarza go nie zdejmuje // skład ustawiony ręcznie — wraca po każdej kolejce (zmienia go tylko gracz)
  zapisane?: { nazwa: string; formacja: string; sklad: string[] }[]; // zapisane składy gracza (wczytywane jednym kliknięciem)
  // ——— Własne formacje (siatka FM, engine/taktyka.ts) ———
  wlasneFormacje?: { nazwa: string; sloty: string[]; robocza?: boolean }[]; // zapisane ustawienia: 11 id slotów siatki (BR, DL, S1–S3, DR, WL, WR, D1–D3, ML, P1–P3, MR, OL, O1–O3, OR, N1–N3)
  // ——— Instrukcje zespołowe (engine/taktyka.ts — efekt zależy od umiejętności zawodników i jakości sztabu/licencji) ———
  liniaPressingu?: "niska" | "srednia" | "wysoka"; // gdzie zaczynamy pressing
  rozegranie?: "krotkie" | "mieszane" | "dlugie" | "bezposrednie"; // styl podań
  kanal?: "skrzydla" | "mieszany" | "srodek"; // którędy atakujemy
  kontry?: boolean; // nastawienie na kontrataki (oddajemy piłkę, wychodzimy szybko)
  przejscie?: "kontra" | "mieszane" | "utrzymanie"; // zachowanie po odbiorze
  // P29: fazy gry — kształt z piłką i bez piłki (na bazie formacji) i przejście po stracie (engine/taktyka.ts: efektTaktyki)
  ksztaltZPilka?: "formacja" | "boczni_wysoko" | "trojka_z_tylu"; // z piłką: jak formacja / boczni obrońcy wysoko (2-3-5) / boczny do środka, trójka z tyłu (3-2-5)
  ksztaltBezPilki?: "formacja" | "kompaktowy" | "piatka" | "wysoki"; // bez piłki: jak formacja / blok 4-5-1 / obrona piątką / napastnicy zostają z przodu
  poStracie?: "kontrpressing" | "mieszane" | "powrot"; // przejście po stracie: natychmiastowy odbiór / zależnie od sytuacji / szybki powrót za linię piłki
  graNaCzas?: boolean; // gra na czas przy prowadzeniu (końcówka)
  pulapka?: boolean; // pułapka ofsajdowa
  wznowienie?: "krotko" | "mieszane" | "dlugo" | "szybko"; // zachowanie bramkarza przy wznowieniu
  sfg?: { rozne?: "mieszane" | "bliski" | "daleki" | "krotko"; obronaRoznych?: "strefowe" | "indywidualne" | "mieszane"; mur?: "maly" | "normalny" | "duzy"; wolne?: "mieszane" | "strzal" | "dosrodkowanie" };
  kryjNaj?: { aktywne: boolean; kryjacy?: string }; // krycie indywidualne najgroźniejszego zawodnika rywala
  plany?: { prowadzimy?: PlanTaktyczny; przegrywamy?: PlanTaktyczny }; // plany na wynik (od danej minuty, automatycznie)
  instrukcjeZaw?: Record<string, string[]>; // instrukcje indywidualne: id zawodnika → kody (engine/taktyka.ts INSTRUKCJE_ZAW)
  lawka?: string[]; // generatorTaktyki: ławka rezerwowych wybrana przez asystenta (mecz na żywo bierze ją przy auto)
  asystent?: import("./generatorTaktyki/typy").StanAsystenta; // generatorTaktyki: zakres AUTO, raport, SFG, analiza rywala, plan zmian
  zespol?: import("./taktykaZespolu/typy").TaktykaZespoluStan; // sesja 6 (taktykaZespolu): krycie wskazanego rywala, plan stałych fragmentów
}
/** Plan taktyczny na sytuację meczową (prowadzimy / przegrywamy) — włącza się automatycznie od minuty `odMinuty`. */
export interface PlanTaktyczny { nastawienie?: Nastawienie; formacja?: string; tempo?: "wolne" | "normalne" | "szybkie"; graNaCzas?: boolean; odMinuty?: number }

export interface Wiadomosc {
  sezon: number;
  kolejka: number;
  tekst: string;
  wazna?: boolean; // ważna (nagroda, zarząd, trofeum, awans…) — nie wypada przy przycinaniu skrzynki (engine/skrzynka.ts)
}

export interface Oferta {
  zawodnikId: string;
  klubId: string;
  kwota: number;
  typ?: "kupno" | "wypozyczenie"; // brak = kupno
  procPensji?: number; // wypożyczenie: ile % pensji płaci klub wypożyczający
  opcjaWykupu?: number; // wypożyczenie z opcją wykupu (kwota)
  waznaDo?: number; // kolejka, do której oferta jest ważna
  odDnia?: number; // licznikDni złożenia oferty — ważność także w dniach (okres przygotowawczy, gdy kolejka stoi)
  kontra?: boolean; // już złożono kontrofertę
  odsprzedazProc?: number; // generatorRynku: % od następnego transferu zastrzeżony dla Twojego klubu (sell-on)
  bonus?: { kwota: number; war: "mecze" | "awans"; prog?: number }; // generatorRynku: bonus warunkowy z umowy
  zagr?: string; // generatorRynku: oferta klubu zagranicznego (opis; klubId = "")
  licytacja?: string; // generatorRynku: id licytacji, z której pochodzi oferta
}

export interface Historia {
  sezon: number;
  liga: string;
  miejsce: number;
  wynik: "awans" | "spadek" | "utrzymanie" | "mistrz";
  puchar?: "region" | "glowny"; // zdobyty puchar w tym sezonie
  wyroznienia?: string[]; // indywidualne nagrody Twoich zawodników (król strzelców, jedenastka itd.)
  pozycje?: number[]; // punkt 194: miejsce w tabeli po każdej kolejce (engine/pozycjeSezonu)
  druzyn?: number; // liczba drużyn w lidze (skala wykresu przebiegu)
}

/** Trofeum zespołowe w historii klubu / gablocie trenera (engine/nagrody.ts; katalog i źródła: data/nagrodyCentralne.ts, data/nagrodyZpn.ts). */
export interface WpisTrofeum {
  sezon: number;          // sezon (rok jesieni, np. 2026 = 2026/27)
  kod: string;            // kod katalogowy (np. „ekstraklasa-1”, „pp-zdobywca”, „zpn-liga”)
  nazwa: string;          // nazwa trofeum / tytułu
  rozgrywki: string;      // liga / puchar
  klub: string;           // nazwa klubu w chwili zdobycia
  model3d?: string | null; // model z trofea.glb (null = medale / sam tytuł)
  forma?: string;         // puchar | statuetka | patera | medale | tytul
  miejsce?: number;
  medal?: "zloty" | "srebrny" | "brazowy";
  premia?: number;
  pewnosc?: string;       // potwierdzone | prawdopodobne | brak-danych (forma nagrody)
  trener?: string;
  juniorzy?: boolean;
}
/** Nagroda indywidualna (Galeria Sław, profil zawodnika, kariera trenera). */
export interface WpisNagrody {
  sezon: number;
  kod: string;
  nazwa: string;
  kto: string;            // imię i nazwisko (zawodnik / trener) albo nazwa drużyny
  zawodnikId?: string;
  klub?: string;
  poz?: string;
  rozgrywki?: string;
  opis?: string;
  miesiac?: string;       // nagrody miesięczne: „październik 2026”
  moj?: boolean;          // klub gracza
}

/** Najlepsza jedenastka kolejki (liczona po każdej kolejce dla Twojej ligi). */
export interface GraczXI {
  id: string;
  imie: string;
  nazwisko: string;
  klub: string;
  poz: Pozycja;
  ocena: number; // ocena meczu 1–10
}
export interface XIKolejki {
  kolejka: number; // numer kolejki (1-indeksowany)
  liga: string;
  gracze: GraczXI[];
}

export interface Puchar {
  faza: "regionalny" | "glowny" | "odpadl" | "zdobyty" | "kwalifikacja"; // kwalifikacja = zdobyty PP regionu → 1/32 STS PP w następnym sezonie
  runda: number;
  harmonogram: number[]; // indeksy kolejek, w których gra się rundę
  przeciwnik: string | null;
  ostatniMecz: Wynik | null;
  nazwaRundy: string;
  zdobywcaRegion: string | null;
  zdobywcaGlowny: string | null;
  sciezka?: { nazwa: string; przeciwnik: string; wynik: string; awans: boolean; uSiebie: boolean }[]; // drabinka: przebyte rundy
  pole?: string[]; // pełne pole uczestników (id klubów) wciąż w grze — do losowania par
  pary?: { dom: string; gosc: string; wynik: string }[]; // pełne losowanie par ostatniej rundy (wszystkie mecze, nie tylko mój)
  najblizszy?: { sezon: number; kolejka: number; runda: number; faza: string; rywal: string; uSiebie: boolean };
  historia?: { nazwa: string; faza: string; pary: { dom: string; gosc: string; wynik: string }[]; wolnyLos?: string; wolneLosy?: string[] }[]; // wszystkie rozegrane rundy (pełna drabinka); wolneLosy — gdy więcej niż jeden
  grano?: number; // klucz sezon*100+kolejka — runda gracza rozegrana już w dniu pucharowym
  fazaGry?: "regionalny" | "glowny"; // w której fazie gracz odpadł (dalsze rundy toczą się bez niego)
  rundaAI?: number; // numer rundy rozgrywanej bez gracza
  zdobywcaAI?: string; // zdobywca pucharu (gdy gracz odpadł wcześniej) // rozlosowany mój następny mecz (przed rozegraniem)
}

/** Jeden etap pracy trenera: klub, sezony i statystyki (narasta w trakcie gry). */
export interface WpisTrenera {
  klub: string;
  od: number; // sezon rozpoczęcia pracy
  do: number | null; // sezon odejścia; null = klub obecny
  mecze: number;
  w: number; // wygrane
  r: number; // remisy
  p: number; // porażki
  bz: number; // bramki zdobyte
  bp: number; // bramki stracone
  awanse: number;
  spadki: number;
  tytuly: number; // mistrzostwa ligi
}

/** Konferencja prasowa: pytanie dziennikarza + opcje odpowiedzi z efektami. */
export interface Konferencja {
  pytanie: string;
  kontekst: string; // krótki nagłówek (np. "Po wygranej")
  opcje: { tekst: string; morale: number; zarzad: number; kibice?: number; motywacja?: number; zawodnik?: { id: string; morale: number }; odzew: string; naglowek?: string; unik?: boolean; dopytanie?: { kontekst: string; pytanie: string; opcje: Konferencja["opcje"]; dziennikarz?: DziennikarzKonf; dopytanieNr?: number } }[];
  typ?: "przed" | "po";
  media?: string; // redakcja prowadząca pytania
  kolejne?: { kontekst: string; pytanie: string; opcje: Konferencja["opcje"]; dziennikarz?: DziennikarzKonf; dopytanieNr?: number; scena?: string; wspomnienie?: string }[]; // pozostałe pytania
  nr?: number; ile?: number;
  dziennikarz?: DziennikarzKonf; // kto pyta (generator rozmów; fikcyjne redakcje)
  dopytanieNr?: number; // >0 = dopytanie po wymijającej odpowiedzi
  naglowki?: string[]; // nagłówki z tej konferencji (do prasy na koniec)
  scena?: string; // v2: scena otwarcia konferencji (sala, rzecznik, atmosfera)
  wspomnienie?: string; // v2: cytat trenera sprzed tygodni, do którego wraca dziennikarz
}
/** Dziennikarz zadający pytanie (engine/generatorRozmow/konferencja.ts). */
export interface DziennikarzKonf { imie: string; nazwisko: string; plec: "M" | "K"; redakcja: string; styl: string; dna?: number; klucz?: string; opis?: string }

/** Realne dane europejskiego rywala (fakty publiczne + barwy klubu — bez herbu/składu). */
export interface EuroRywal {
  nazwa: string;
  kraj: string;
  miasto: string;
  stadion: string;
  pojemnosc: number;
  zalozony: number;
  kolor: string;
  kolor2: string;
}

/** Jeden mecz fazy ligowej (nowy format 36 drużyn). */
export interface MeczLigowy {
  przeciwnik: string;
  wynik: string;
  uSiebie: boolean;
  dane?: EuroRywal;
  sedzia?: string; // realny sędzia międzynarodowy (główny + VAR)
}

/** Europejska kampania pucharowa (Liga Mistrzów / Europy / Konferencji) — format od sezonu 2024/25. */
export interface Europa {
  rozgrywki: "LM" | "LE" | "LK";
  faza: "w_toku" | "odpadl" | "zdobyty";
  runda: number; // indeks bieżącego etapu
  przeciwnik: string | null; // nazwa europejskiego rywala (tekstowo)
  przeciwnikDane?: EuroRywal; // realne dane bieżącego rywala
  nazwaRundy: string;
  harmonogram: number[];
  fazaLigowa?: MeczLigowy[]; // mecze fazy ligowej (8 lub 6)
  pktLigowe?: number; // punkty zdobyte w fazie ligowej
  miejsceLigowe?: number; // miejsce w tabeli fazy ligowej (1–36)
  sciezka?: { nazwa: string; przeciwnik: string; wynik: string; awans: boolean; uSiebie: boolean; dane?: EuroRywal; sedzia?: string }[];
  zGeneratora?: boolean; // widok tworzony przez generatorPucharowEuropejskich (stary rundaEuropy nie gra)
}

export interface StanGry {
  frekwencjaL1?: number; // sesja 6 (2.1.20): 1 = frekwencja I ligi wg raportu GT 2025/26 (swiat.widzowiePoziomu); stare zapisy — od kolejnego sezonu
  skalaGT?: number; // 2.1.21: 1 = skala ekonomii Ekstraklasy i I ligi wg raportów Grant Thornton 2025/26 (generatorFinansow/stawki.skalaGT); stare zapisy — od kolejnego sezonu (migrujSkaleGT)
  prezesiRealni?: number; // sesja 7 (2.1.22): prawdziwi prezesi klubów E/I/II (data/prezesiKlubow) — tylko nowe gry (znacznik przy tworzeniu świata); stary zapis bez znacznika = prezes generowany jak dotąd
  aktualizacjaSwiata?: import("./aktualizacjaSwiata/rocznik/typy").StanAktualizacji; // sesja 7 (P119/#78): ostatnia zastosowana paczka zmian prawdziwego świata + krótkie raporty (engine/aktualizacjaSwiata/rocznik)
  karieraZawodnika?: import("./karieraZawodnika/typy").StanKarieryZawodnika; // łatka 2.0.0: tryb „kariera zawodnika” (brak = kariera menedżera) — engine/karieraZawodnika
  poKarierze?: import("./koniecKariery/typy").StanPoKarierze; // łatka 2.0.5: życie po karierze postaci gracza (ścieżki, licencje, podsumowanie) — zostaje po przejściu w karierę menedżera (ta sama osoba)
  emerytury?: import("./koniecKariery/typy").EmeryturaSwiata[]; // łatka 2.0.5: archiwum zakończonych karier świata (ostatnie 400) — wspólne reguły engine/koniecKariery
  szatnia?: import("./szatnia/typy").StanSzatni; // łatka 2.0.1: szatnia i trener (relacje, wybory kapitana, ustalenia z trenerem) — wspólne dla obu trybów (engine/szatnia)
  karuzela?: import("./karuzelaTrenerska/typy").StanKaruzeli; // punkt 43 (ocalone): karuzela trenerska — tymczasowi trenerzy AI, rozstanie z klubem, okres bez pracy (engine/karuzelaTrenerska, brak = domyślne)
  przepisyKadrowe?: import("./przepisyKadrowe/stan").StanPK; // punkt 43 (ocalone): zgody na grę w seniorach, przyjęcia do akademii, umowy wypożyczeń, degradacje (engine/przepisyKadrowe)
  kibiceZaufanie?: import("./zaufanieKibicow/typy").StanZaufania; // punkt 43 (ocalone): zaufanie kibiców — punkt równowagi, pamięć, sondaże (engine/zaufanieKibicow)
  zywySwiatAZ?: import("./kronikaSwiata/stan").StanKroniki; // łatka 1.13: kronika żywego świata (transfery AI, karuzela trenerska, urazy, końce karier) — oba tryby
  rozglos?: import("./rozglos/typy").StanRozglosu; // łatka 2.0.4: kadra, media (Kibicownik, Rynkoskop), kibice i sponsor zawodnika — wspólne dla obu trybów (engine/rozglos)
  smaczki?: import("./smaczki/typy").StanSmaczkow; // łatka 2.0.6: smaczki codzienności (szkoła, dieta, zdrowie, praca, dojazdy, portfel, media, życie lokalne, Galeria Sław) — wspólne dla obu trybów (engine/smaczki)
  kontrakty?: import("./kontrakty/typy").StanKontraktow; // łatka 2.0.2: oferty dla zawodnika, testy, spory w Izbie, portfel zawodnika — wspólne dla obu trybów (engine/kontrakty)
  poprawki?: import("./poprawkiGracza/typy").StanPoprawek; // poprawki gracza: sieć skautów, zaproszenia na sparingi, księga wpływów sponsorów, prośby o testy, numery (engine/poprawkiGracza)
  lista2Reszta?: import("./lista2Reszta/typy").StanL2R; // lista urealnień 2 (8, 15, 22, 38, 42, 127, 161): decyzje, akademia, fuzja gracza
  planDni?: Record<string, import("./planDnia").Aktywnosc>; // zaplanowane zajęcia drużyny na dni kalendarza (rrrr-mm-dd)
  archiwumMeczow?: import("./zywySwiat").MeczArchiwum[]; // wszystkie mecze Twojego klubu w karierze
  fetaSezon?: number; // sezon, którego fetę już pokazano
  fetaPoPrzelomie?: number; // łatka 1.14: sezon zamknięty przełomem z kalendarza — pulpit pokazuje fetę (jeśli należy się)
  ostatniPrzelom?: { sezon: number; tryb: "menedzer" | "zawodnik"; dzien: number }; // łatka 1.14: ostatni przełom sezonu (wspólny kod obu trybów: engine/przelomSezonu.ts)
  magazynSezon?: number; // sezon, którego magazyn-podsumowanie już obejrzano
  prasa?: import("./zywySwiat").Artykul[]; // lokalna prasa: artykuły po meczach
  social?: import("./zywySwiat").Wpis[]; // wpisy kibiców w sieci
  kadraOkna?: string[]; // przerwy FIFA już rozegrane („sezon-miesiąc")
  kadraMecze?: import("./reprezentacje").MeczKadry[]; // ostatnie mecze reprezentacji
  reprezentacjePZPN?: import("./generatorReprezentacji/typy").StanReprezentacji; // generator reprezentacji (kadry PZPN, rozgrywki, powołania, ranking FIFA)
  swiatReprezentacji?: import("./generatorSwiataReprezentacji/typy").StanSwiata; // świat reprezentacji (rozgrywki wszystkich federacji, ranking FIFA SUM, powołania obcokrajowców)
  tlumacz?: boolean; // tłumacz klubowy (szatnia, konferencje, rozmowy)
  ochrona?: import("./bezpieczenstwo").UstawieniaOchrony; // firma ochroniarska i obsada meczów u siebie
  licencjaAwans?: { sezon: number; przyznana: boolean; zastepczyId?: string }; // R101: decyzja licencyjna na wyższy szczebel (klub gracza)
  widzowieOstatniDom?: { sezon: number; kolejka: number; widzowie: number }; // frekwencja ostatniego meczu ligowego u siebie (bufet w niższych ligach)
  ostatnieZabezpieczenie?: import("./bezpieczenstwo").Zabezpieczenie & { widzowie: number; rywal: string; incydenty: import("./bezpieczenstwo").Incydent[] };
  sektorGosciProcent?: number; // wielkość sektora gości na Twoim stadionie (min. 5% wg PZPN; 0 = zamknięty)
  opiniaPolicji?: number;
  samouczekZrobiony?: boolean;
  kursLicencji?: { cel: "B" | "A" | "PRO"; pozostalo: number }; // trwający kurs trenerski UEFA
  relacjeDyn?: { a: string; b: string; typ: "zgoda" | "uklad" | "kosa"; od: number }[]; // relacje kibicowskie zmienione w trakcie gry
  znaniZawodnicy?: string[]; // kadra przy ostatniej prezentacji (do wykrywania nowych)
  prognoza?: import("./pogoda").Prognoza; // prognoza pogody na mecz tej kolejki
  ziarnoPogody?: string; // ziarno generatora pogody (engine/generatorPogody) — stała historia pogody kariery
  ziarnoMeczow?: string; // P43 (sesja 2): baza ziarna meczów gracza (engine/ziarnoMeczuGracza) — przypięta przed meczem, jedzie w zapisie
  wedrujacaOprawa?: import("./trybunyKibicow/typy").WedrujacaOprawa; // łatka 1.10: wędrująca oprawa „Do boju Polsko” (własny projekt) — przechodzi przez zgody i układy, historia trasy
  trudnosc?: string; // poziom trudności (engine/trudnosc): latwy | sredni | trudny | bardzoTrudny | legendarny (dawny „normalny” = sredni)
  trudnoscKariery?: import("./trudnosc/stan").StanTrudnosci; // historia poziomu: start, obniżenia, jeden zapis, pamięć kibiców
  osiagniecia?: Record<string, number>; // id osiągnięcia → sezon odblokowania
  osiagnieciaFlagi?: { trening?: boolean; mowa?: boolean; [k: string]: boolean | undefined };
  barazeGracza?: { sezon: number; kontekst: "awans" | "utrzymanie"; nazwa: string; dogrywka?: boolean; wolnyLos?: string; mecze: { runda: string; dom: string; gosc: string; wynik?: string; zwyc?: string; noga?: 1 | 2; gd?: number; gg?: number; rozegrany?: boolean }[];
    /** Format PZPN: II↔III liga (wicemistrzowie III ligi / dwumecze z 13.–14. II ligi) albo III↔IV liga (wicemistrzowie IV lig). */
    format?: "IIiIII" | "IIIiIV"; rola?: "III" | "II" | "IV"; rywalII?: string; koniec?: boolean; tymczasowi?: string[] }; // Twoje baraże (mecze do rozegrania na żywo)
  dziennik?: import("./dziennik").DziennikKariery; // dziennik kariery trenera (kluczowe momenty)
  muzeum?: Record<string, import("./muzeum").MuzeumKlubu>; // muzeum klubów (legendy, zastrzeżone numery)
  zdjeciaDruzyny?: import("./zdjeciaDruzyny").ZdjecieDruzyny[]; // zdjęcia drużyny (jedno na sezon i klub)
  extranet?: import("./extranet").StanExtranetu; // Extranet PZPN: karty zawodników, badania lekarskie, ITC
  zgloszenie?: import("./zgloszenie").StanZgloszenia; // zgłoszenie drużyny do rozgrywek (opłata wpisowa, wycofania)
  kartyKolekcja?: import("./karty").StanKart; // karty kolekcjonerskie: zdobyte karty specjalne
  ekonomia?: import("./generatorFinansow/typy").StanEkonomii; // generatorFinansow: wersja modelu finansów (migracja) + zatwierdzony plan klubu gracza na sezon
  frekwencjaSezonu?: { sezon: number; klubId: string; suma: number; mecze: number }; // średnia frekwencja ligowa u siebie (klub gracza, bieżący sezon) — popyt sklepu kibica
  ksiega?: import("./ksiegaFinansow/typy").StanKsiegi; // księga operacji finansowych: sumy kategorii sezonu (gracz + kluby jego ligi), kasa co tydzień, historia sezonów (engine/ksiegaFinansow)
  kmsOgloszono?: number; // 2.1.20 P98: rok ostatniego ogłoszenia uczestników KMŚ
  zmianyWlascicieli?: import("./zmianaWlasciciela").ZmianaWlasciciela[]; // 2.1.20 P85: sprzedaże klubów (gracz i AI)
  uefaKal?: import("./ksiegaFinansow/uefaKosztyKadry").StanUefaKal; // 2.1.20 P90: stan „na 31 grudnia” do roku kalendarzowego wskaźnika
  uefaKoszty?: import("./ksiegaFinansow/uefaKosztyKadry").WpisUefaKoszty[]; // wskaźnik kosztów kadry UEFA (70%): ostrzeżenia, kary, ograniczenie listy A
  sklepKlubowy?: import("./sklep").StanSklepu; // sklep klubowy: projekt szalika/koszulki, ceny, statystyki sezonów
  sklepKibica?: import("./sklepKibica/typy").StanSklepuKibica; // sklep kibica (fanshop): asortyment, magazyn, kanały, akcje, statystyki (engine/sklepKibica)
  murawa?: import("./murawa/typy").StanMurawy; // murawa jako gałąź klubu gracza (engine/murawa): nawierzchnia, wzrost i stan trawy, zużycie, zabiegi, podgrzewanie, licencja, greenkeeper
  osrodek?: import("./osrodek/stan").StanOsrodka; // engine/osrodek: wybór siatek bramkowych klubu gracza (wzór, kolor, napięcie) i historia zakupów
  stykSezonuAI?: { sezon: number; dni: Record<number, string>; zmiany: Record<string, number> }; // G136 (sekcja 352): ostatni dzień sezonu szczebli (RRRR-MM-DD, poniedziałek po ostatniej kolejce) i szczeble sprzed awansów/spadków klubów, które zmieniły ligę — lato klubów AI od dnia po końcu ich ligi (brak = jak dotąd)
  okresAIWe?: Record<string, { b: string[]; u: Record<string, string[]> }>; // generatorOkresuPrzygotowawczego/ai: wejścia planów klubów AI (kasa, UEFA) z chwili pierwszego planu
  biografieZDnia?: 1; // ui/zapis przygotujNowaGre: biografie nowej gry nadaje dzień gry, nie wczytanie
  karieryRegionalne?: 1; // ui/zapis: jednorazowe uregulowanie fikcyjnych klubów w karierach starego zapisu wykonane
  czasSprzetu?: { sezon: number; data?: string; /** 2.3.0: pary noszone dłużej niż pakiet (generatorKorkow.pamiecPar) — te same buty po wczytaniu */ pary?: Record<string, number>; /** okres przydziału par: w nim po wczytaniu wracają dosłownie */ okres?: string; /** halówki inne niż pierwszy wybór */ hala?: Record<string, number>; /** osoby po zmianie klubu lub szczebla: dane z chwili wyboru pary (generatorKorkow.DanePary) */ dane?: Record<string, Record<number, unknown>>; /** drużyny sprawdzone w dniu zegara sprzętu: skrót składu */ druzyny?: Record<string, number> }; // ui/zapis doZapisu: zegar sprzętu (generatorKorkow) z chwili zapisu — po wczytaniu ten sam
  formacjeAI?: { klucz: string; m: Record<string, string> }; // rownowaga/formacjaAI: formacje trenerów AI w bieżącej kolejce (para klub>rywal)
  budzetyWe?: { sezon: number; pasma: Record<number, [number, number]>; k: Record<string, [number, number | null, number | null, number, number, number, number?, WlasnoscKlubu?]> }; // generatorFinansow/budzet: wejścia planów sezonu klubów (zapis = gra bez przerwy)
  standardySezonu?: { sezon: number; sztab: Record<number, Record<RolaSztabu, number>>; rozwoj: Record<number, { akademia: number; baza: number }> }; // rownowaga: standardy szczebla sezonu (średni sztab, akademia i baza klubów AI) z chwili pierwszego użycia w sezonie (zapis = gra bez przerwy)
  weteraniKolejki?: { klucz: string; m: Record<string, 0 | 1> }; // rownowaga/rozwoj: czy klub ma weterana (mentoring młodych) — z chwili pierwszego użycia w kolejce
  kadryPPWe?: { sezon: number; k: Record<string, 0 | ([string, "BR" | "OBR" | "POM" | "NAP", number, number] | [string, "BR" | "OBR" | "POM" | "NAP", number, number, string, string, number, 0 | 1])[]> }; // 2.1.23: + imię, nazwisko, DNA, realny (kadra niezależna od tego, kto później odszedł ze świata) // generatorPucharow/kadry: kadry klubów świata w pucharach bieżącego sezonu z chwili pierwszego użycia (id, poz, nr, q); 0 = bez własnej kadry (zapis = gra bez przerwy)
  budzetSezonu?: import("./budzetZarzadu").BudzetSezonu; // budżet sezonu uzgodniony z zarządem + rozliczenia kwartalne
  wydzial?: import("./wydzialGier").StanWydzialu; // protesty, oceny sędziów, zaległości płacowe / Izba PZPN
  wyzwanie?: import("./wyzwania").StanWyzwania; // tryb Wyzwania: aktywny scenariusz
  startPoziom?: number; // szczebel klubu na starcie kariery
  /** PK37: od kiedy flagi dzielnic i miejscowości odsłaniają się z czasem (brak w starym zapisie: wiszą wszystkie) */ flagiOd?: { sezon: number; kolejka: number };
  /** PW1: transparenty do rywala już pokazane w tej karierze (klub → [mecz, tekst]) — nie wracają */ zaczepkiPokazane?: Record<string, [string, string][]>;
  noweFlagi?: Record<string, { tekst: string; typ: string; sezon: number }[]>; // flagi dorabiane przez kibiców z czasem
  oprawyUzyte?: Record<string, string[]>; // podpisy pokazanych opraw każdego klubu — oprawa nigdy się nie powtarza // opinia policji o organizacji meczów 0–100
  tlumacze?: Tlumacz[]; // zatrudnieni tłumacze (każdy zna swoje języki)
  rynekTlumaczy?: Tlumacz[]; // kandydaci na tłumaczy
  kursPolskiego?: boolean; // kurs języka polskiego dla obcokrajowców opłacany przez klub
  trenerAngielski?: boolean; // (stare) trener porozumiewa się po angielsku
  jezykiTrenera?: Record<string, number>; // języki obce trenera gracza: kod → poziom 0–100
  naukaJezykaTrenera?: string; // język, którego trener gracza aktualnie się uczy (kurs)
  treningLive?: import("./treningLive").SesjaTreningu; // trening obejrzany na żywo — rozliczany w raporcie dnia
  meczLiveSparing?: import("./meczNaZywo").MeczLive; // sparing obejrzany na żywo — wynik przejmuje rozliczenie sparingu
  /** mecz juniorów (kariera zawodnika) rozegrany na żywo — wynik, strzelców i oceny przejmuje liga juniorów (juniorKolejka) */
  /** Kariera zawodnika: kadra meczowa rywala w meczu ligi juniorów na żywo (karieraZawodnika/rywalJun) — znika po meczu. */
  goscieJun?: { klubId: string; kat: KatJun; ids: string[] };
  meczLiveJun?: { kat: KatJun; sezon: number; kolejka: number; dom: string; gosc: string; gd: number; gg: number; xi: string[]; strzelcy: string[]; asysty: string[]; oceny: Record<string, number>; /** łatka 1.13: mecz pucharu juniorów (nazwa) */ puchar?: string; /** zwycięzca serii rzutów karnych (puchar) */ karne?: "dom" | "gosc" };
  meczLiveUefa?: import("./meczNaZywo").MeczLive; // mecz UEFA obejrzany na żywo — rozlicza go generatorPucharowEuropejskich
  przelozeniaWersja?: number; // 2.1.22: zaległe mecze w terminie zastępczym (zalegleMecze.ts) — 1 od nowej gry / nowego sezonu
  zalegle?: import("./zalegleMecze").ZaleglyMecz[]; // 2.1.22: zaległe mecze ligowe (bez wyniku w kolejce do terminu zastępczego)
  wersjaKalendarza?: number; // 2 — tydzień kolejki od poniedziałku, stałe dni od 2027/28, przełożenia z powodu pucharów (kalendarz.ts: migrujKalendarz)
  uefa?: import("./generatorPucharowEuropejskich/typy").SezonUefa; // bieżący sezon LM/LE/LK (generatorPucharowEuropejskich)
  uefaHist?: import("./generatorPucharowEuropejskich/typy").HistoriaUefa; // współczynniki, zwycięzcy, polskie kluby w Europie
  meczLivePuchar?: import("./meczNaZywo").MeczLive; // mecz pucharowy obejrzany na żywo — rozliczany z rundą pucharu
  meczLive?: import("./meczNaZywo").MeczLive; // mecz obejrzany na żywo — czeka na rozliczenie w kolejce
  przetarg?: import("./budowy").Przetarg; // otwarty przetarg na budowę
  budowy?: import("./budowy").Budowa[]; // trwające budowy na stadionie
  slotId?: string; // id slotu zapisu tej kariery („Zapisz grę" nadpisuje ten slot)
  wersja: 1;
  trener: string;
  trenerDataUr?: string; // data urodzenia trenera gracza (DD.MM.RRRR)
  trenerWzrost?: number; // wzrost trenera gracza (cm; kreator/DNA)
  trenerWaga?: number; // waga trenera gracza (kg)
  budowaWersja?: number; // liczba wpisów prawdziwych danych budowy przy ostatnim uzupełnieniu (nowe dane = aktualizacja)
  budowaWesele?: number; // licznikDni ostatniego „po weselu” (z umiarem)
  budowaUwaga?: number; // licznikDni ostatniego komentarza o nadwadze w raporcie treningu
  trenerDna?: number; // „DNA wyglądu” trenera gracza (engine/dna.ts)
  trenerStres?: number; // 2.0.0: skumulowany stres trenera gracza 0..1 (zwolnienia, serie porażek) — generator starzenia (historia.ts)
  glosTrenera?: { plec: "M" | "K"; wiek: number; wysokosc: number; barwa: number; tempo: number; chrypka: number; akcent?: string; ziarno?: number }; // własny głos trenera gracza (ui/glosy: generator głosów); brak = głos z DNA
  trenerSeed?: string; // stałe „ziarno” wyglądu trenera (twarz nie zmienia się po edycji nazwiska)
  trenerMiasto?: string; // miejsce urodzenia / pochodzenia trenera gracza
  trenerNarodowosc?: string; // narodowość trenera gracza (brak = Polska)
  trenerBylyPilkarz?: string; // kariera zawodnicza trenera (opis, np. „III liga, obrońca”)
  trenerWyglad?: import("./wygladOsoby").WygladOsoby; // łatka 1.12: wygląd trenera gracza z kreatora menedżera (nadpisania na trenerDna)
  trenerProfil?: import("./kreatorMenedzera").ProfilMenedzera; // łatka 1.12: kreator menedżera — strój na ławkę, styl pracy, przeszłość
  trenerLicencjaOd?: number; // sezon uzyskania / ostatniego przedłużenia licencji trenerskiej
  trenerDyplomy?: Partial<Record<"C" | "B" | "A" | "PRO", number>>; // P111 (2.1.18): sezon dyplomu każdej licencji (odstęp między kursami; stare zapisy bez pola)
  trenerStaz?: { centralny: number; doIII: number };
  /** 2.1.20 [sztab]: true — gracz prowadzi kadry sam (wygasłe etaty i umowy personelu odchodzą, zatrudnia następców);
   *  brak/false (także stare zapisy) — dyrektor sportowy przedłuża albo rotuje wygasłe umowy regułą klubów AI */
  kadrySam?: boolean;
  /** 2.1.21 [sztab] W6: wakaty etatów wymaganych licencją (wymogiLicencyjne) w klubie gracza — licznik terminu 60 dni
   *  (UEFA CL&FS Regulations 2025, art. 58.01). `od`/`kara` = licznikDni; `zastany` — brak sprzed kontroli w 3. kolejce
   *  (okres letni, kolejki do kontroli): rozlicza go kontrola coroczna. Stare zapisy bez pola: licznik startuje od wczytania. */
  wakatySztabu?: { klub: string; role: Partial<Record<RolaSztabu, { od: number; kara?: number; zastany?: true }>> };
  brakLicencji?: { od: number; wym: string; info?: boolean }; // P112 (2.1.18): od kiedy (licznikDni) trener I ligi nie ma wymaganej licencji — termin P.21 // P111: staż zawodniczy byłego piłkarza (skróty kursów PZPN — uchwała V/75 § 17–20, § 30)
  trenerDoszkalanie?: { sezon: number; kolejka: number; h: number; forma?: string }[]; // szkolenia uzupełniające w cyklu licencji: h = punkty (15 pkt → przedłużenie; Konwencja Trenerska PZPN 2025, art. 42 i zał. 4); wpisy bez `forma` — dawne konferencje (5)
  trenerZdjecie?: string; // wgrane zdjęcie trenera (data URI) — lokalnie
  trenerKariera?: WpisTrenera[]; // historia prowadzonych klubów ze statystykami
  treningiTydzien?: number; // wybrana liczba treningów w tygodniu Twojego klubu (domyślnie wg poziomu)
  obozSezon?: number; // sezon, w którym wykorzystano już obóz (zgrupowanie) w przerwie
  trenerKontraktDo?: number; // ostatni sezon objęty kontraktem trenera
  trenerPensja?: number; // wartość kontraktu trenera (zł/sezon)
  trenerAgent?: string; // agent trenera — negocjuje kontrakt i załatwia kluby
  trenerLicencja?: "C" | "B" | "A" | "PRO"; // licencja trenerska UEFA (rośnie z doświadczeniem)
  wypadlZPiramidy?: string; // Twój klub spadł do ligi województwa spoza gry (opis)
  powodWolny?: "zwolniony" | "wygasl"; // dlaczego trener jest bez klubu
  ofertyTrenera?: { klubId: string; sezon: number; pensja: number; lata?: number; obecny?: boolean; kiedy?: "teraz" | "latem"; wazneDo?: number; odstepne?: number; negocjowana?: boolean; kontra?: boolean }[];
  kwalifikacjaPP?: number; // sezon, w którym klub gracza (zdobywca PP na szczeblu ZPN) startuje w 1/32 STS Pucharu Polski
  propozycjaTrenera?: { pensja: number; lata: number; rundy: number; status: "otwarta" | "wycofana" | "odrzucona"; ostatniaProsba?: { pensja: number; lata: number } }; // przedłużenie od zarządu (ostatni sezon umowy) // oferty pracy od innych klubów (gdy masz dobre wyniki)
  skauting?: { region: string; kolejkiDo: number; dzienDo?: number }; // aktywna misja skautingowa (region + kolejka zakończenia)
  misjeSkautow?: MisjaSkauta[]; // aktywne misje skautingowe (sieć skautów: kilka naraz wg poziomu skauta)
  raportySkauta?: Record<string, RaportSkauta>; // raporty skautów o zawodnikach (id zawodnika → raport)
  przelozenia?: { sezon: number; kolejka: number; powod: "aura" | "kadra" | "uefa"; organ: string; opis: string; zgoda: boolean }[]; // P95 (2.1.20): rejestr przełożeń meczów klubu gracza (max 30)
  filtrySkauta?: { nazwa: string; filtr: FiltrSkauta }[]; // P116 (2.1.18): zapisane filtry skautingu (engine/wyszukiwarka)
  tvRegion?: { sezon: number; kolejka: number; dom: string; gosc: string; stacja: string }; // mecz kolejki w telewizji regionalnej (nazwa wymyślona)
  programKlub?: { sezon: number; zlozony: boolean }; // wniosek do Programu „KLUB" MSiT
  raportRywala?: { klubId: string; sezon: number; kolejka: number; tekst: string[] }; // analiza najbliższego rywala (bonus taktyczny)
  akademiaKlubu?: import("./akademia/typy").StanAkademii; // akademia klubu gracza (engine/akademia): certyfikacja PZPN, umowy, agenci, szkoła, finanse, kronika
  talenty?: import("./generatorTalentow/typy").StanTalentow; // generator talentów: liczniki wirtualnych roczników akademii (engine/generatorTalentow)
  odkryci?: string[]; // id odkrytych talentów (bezklubowi, obserwowani — watchlista skauta)
  perelkiSkauta?: Record<string, number>; // „odkrycie życia” skautów gracza: kraj talentu → sezon ostatniego (maks. 1 na kraj na sezon; engine/skauting)
  sciezka: string; // nazwa ścieżki (region)
  wymiana: number[]; // [i] = ile drużyn awansuje z poziomu i+2 do i+1 (= ile spada)
  sezon: number;
  kolejka: number; // indeks najbliższej kolejki
  mojKlub: string;
  kluby: Record<string, Klub>;
  zawodnicy: Record<string, Zawodnik>;
  ligi: Liga[];
  wolni: string[]; // bez klubu
  taktyka: Taktyka;
  niedostepni: Record<string, string>; // id → powód (amatorzy)
  zarzad: number; // zaufanie zarządu 0–100
  cenaBiletu?: number; // mnożnik ceny biletu klubu gracza (0,7–1,7; 1 = normalnie) — wpływa na frekwencję i wpływy z biletów (B3)
  karnety?: number; // udział pojemności sprzedany jako karnety (0–0,5) — gwarantowana frekwencja + wpływ z góry na start sezonu (B3)
  zaufanieKibicow?: number; // zaufanie/entuzjazm kibiców 0–100 (wpływa na frekwencję i presję)
  zakazTrybun?: number; // liczba najbliższych meczów u siebie do rozegrania przy pustych/ograniczonych trybunach (kara ZPN za oprawy)
  celPodniesiony?: boolean; // czy zarząd podniósł już cel w tym sezonie (dynamiczne oczekiwania)
  cel: string;
  kotwiceSzczebli?: Record<string, number>; // rownowaga/szczeble: siła lig (top 14) z początku kariery — nabór AI trzyma rozkład szczebli
  silaSzczebli?: Record<string, number>; // rownowaga/szczeble: siła lig na starcie bieżącego sezonu (pomiar po przełomie)
  korektaSzczebli?: Record<string, number>; // rownowaga/szczeble: człon całkujący korekty naboru AI (szczeble głębiej/płycej)
  celDlugo?: { opis: string; typ: "awans" | "gornapolowa" | "stabilizacja" | "puchary"; doSezonu: number; startPoziom: number }; // wieloletni cel zarządu (np. awans w ciągu 3 sezonów)
  wiadomosci: Wiadomosc[];
  wiadomosciWazne?: Wiadomosc[]; // archiwum ważnych wiadomości (engine/skrzynka.ts) — przypinane na Pulpicie
  oferty: Oferta[];
  historia: Historia[];
  migracjaAgentow?: number; // G2-B: jednorazowe uzupełnienie agentów starego zapisu (ui/zapis) — wykonane
  migracjaMarek?: number; // czas wczytania: migracja dawnych nazw marek (1.6.3) przejście całego stanu — raz na zapis (ui/zapis)
  pozycjeSezonu?: import("./pozycjeSezonu").PozycjeSezonu; // punkt 194: przebieg bieżącego sezonu (miejsce po kolejkach)
  rejTr?: import("./rejestrTransferow").RejestrTransferow; // pełna historia transferów wszystkich klubów (zapis zwięzły)
  karieryWersja?: number; // wersja bazy prawdziwych karier, z którą zsynchronizowano zapis
  naprawaB1?: 1; // B1 (2.1.20): zapis sprawdzony (i w 1. sezonie naprawiony) po podwojeniu dorobku prawdziwych zawodników przy pierwszym wczytaniu (generatorKarier/naprawaB1.ts) — raz na zapis
  xiKolejki?: XIKolejki; // najlepsza jedenastka ostatniej kolejki (Twoja liga)
  xiHistoria?: XIKolejki[]; // archiwum jedenastek kolejek z sezonu
  konferencja?: Konferencja;
  motywacjaMeczu?: number;
  rynekGen?: import("./generatorRynku/typy").StanRynku; // generator rynku: licytacje, plotki, bonusy, wyjazdy za granicę
  rynekTr?: import("./rynekTransferowy/typy").StanRynkuTr; // rynek transferowy gracza: propozycje sprzedaży/wypożyczeń/wymian, prawa (pierwokup, odkup), klauzule gry, raty, kronika okna
  negocjacje?: import("./transfery").Negocjacja[]; // transfery w toku (etapy rozłożone w dniach)
  licznikDni?: number; // licznik dni gry (kalendarz)
  obserwowani?: string[]; // lista obserwowanych zawodników
  jesienZapisana?: number; // sezon, w którym zapisano stan meczów po rundzie jesiennej
  okres?: import("./okres").Okres; // trwający okres przygotowawczy (lato/zima)
  okresyArchiwum?: import("./generatorOkresuPrzygotowawczego/typy").ArchiwumOkresu[]; // przebyte okresy przygotowawcze klubu gracza (sparingi poza oficjalnymi statystykami)
  zimaSezon?: number; // sezon, w którym rozegrano już przerwę zimową
  pilkaKobieca?: import("./pilkaKobieca").StanKobiecy; // engine/pilkaKobieca: sekcja kobieca (szczebel, historia), nabór dziewcząt — wyniki generowane z ziarna
  uczciwosc?: import("./uczciwoscRozgrywek/stan").StanUczciwosci; // engine/uczciwoscRozgrywek: raport integralności (podejścia, zakłady, szkolenia)
  fairPlayOgl?: number; // engine/fairPlay: sezon, w którym ogłoszono klasyfikację fair play ligi gracza
  hotseat?: import("./hotseat/stan").StanHotseat; // engine/hotseat: gra kilku osób na jednym urządzeniu — menedżerowie, kolejka tury, profile czekających
  wiekUr?: string; // engine/urodziny: wiek zawodników liczony wg dnia urodzin — ostatni przeliczony dzień (ISO); brak = dawny wiek sezonowy
  dzien?: number; // dzień tygodnia w kalendarzu (0 = poniedziałek … 6 = niedziela); mecz ligowy w sobotę
  niedzielaPo?: string; // 2.2.0: „dziś” = niedziela po sobotnim meczu ligowym; poniedziałek rozegranego tygodnia (RRRR-MM-DD). Kolejka jest już podbita, następny tydzień rusza jutro
  tydzienPrzerwy?: number; // ile tygodni przerwy reprezentacyjnej (okno FIFA, liga pauzuje) zostało przed tygodniem bieżącej kolejki — dni symulowane, bez meczu ligowego
  przerwaPoZmianieKlubu?: boolean; // tygodnie tydzienPrzerwy wynikają z terminarza ligi nowego klubu (zmiana klubu w trakcie sezonu — liga gra kolejkę później), nie z okna FIFA
  treningiDni?: number; // ile dni treningowych tego tygodnia już wykonano (każdy = 1/3 tygodniowego treningu)
  raportyDni?: { data: string; tytul: string; ikona: string; wpisy: string[] }[]; // dziennik kalendarza (ostatnie dni)
  powolaniKlubowi?: string[]; // zawodnicy z innych zespołów klubu (I/II/III) powołani na najbliższy mecz Twojego zespołu
  ostatnieSklady?: Record<string, string[]>; // ostatnia XI zespołów klubów wielozespołowych (do limitów powołań)
  rezerwyKlubu?: import("./rezerwyKlubu/typy").StanRezerwKlubu; // rezerwy: minuty w półroczu (450 min), plan gracza na kolejkę, dziennik meczów rezerw, budżet sekcji
  rozmiaryStart?: number[];
  meczeJun?: { kat: KatJun; sezon: number; kolejka: number; rywal: string; dom: boolean; moje: number; ich: number; strzelcy: string[]; najlepszy?: string; xi?: string[]; asysty?: string[]; oceny?: Record<string, number>; /** łatka 1.13: mecz pucharu juniorów (nazwa pucharu) */ puchar?: string }[]; // ostatnie mecze juniorów (2.0.0: skład, asysty i noty — raport dnia kariery zawodnika) Twojego klubu // typowe liczebności lig (z początku kariery) — klasy A/B/C wahają się wokół nich // efekt konferencji przedmeczowej (±) na najbliższy mecz gracza // oczekująca konferencja prasowa (pytanie + opcje odpowiedzi)
  europa?: Europa; // europejska kampania w tym sezonie (jeśli zakwalifikowani)
  relacjaPuchar?: { w: Wynik; nazwa: string; licznik: number; sezon: number }; // ostatni mecz pucharowy / sparing (relacja w zakładce Mecze)
  ostatnieOceny?: { id: string; ocena: number }[]; // oceny Twoich zawodników z ostatniego meczu
  zwolniony: boolean;
  licznikId: number;
  koniecSezonu: boolean;
  dataKoncaSezonu?: string; // G136 (sekcja 351): „dziś” po ostatniej kolejce (RRRR-MM-DD), gdy zmiana klubu przed przełomem przeszła do ligi, która skończyła sezon wcześniej — data nie cofa się (brak = z terminarza ligi, jak dotąd)
  puchar: Puchar | null;
  juniorRozgrywki?: RozgrywkiJun; // ligi i puchary juniorów (U-19, U-17) w regionie
  rekordy?: Rekordy; // rekordy klubu (najlepsze miejsce, punkty, król strzelców, największa wygrana)
  testRynek?: string[]; // pula kandydatów na testy (niższe ligi) — do przeglądania w oknie transferowym
  sztabWolni?: Pracownik[]; // rynek wolnych specjalistów sztabu (bez klubu) — zatrudniasz stąd, odchodzący tu wracają
  sztabPozaPiramida?: Pracownik[]; // P1 (sesja 5): specjaliści sztabu poza piramidą (za granicą, w reprezentacji, przerwa) — zachowują id i historię; po 1–3 sezonach wracają na rynek (sztabWolni)
  personel?: import("./generatorSztabu/typy").StanPersonelu; // pełny sztab i personel klubu gracza (generatorSztabu): każda osoba z atrybutami, licencją, umową i smaczkami
  trenerzyWolni?: { imie: string; nazwisko: string; licencja: "C" | "B" | "A" | "PRO"; wiek?: number; historia: { klub: string; od: number; do: number | null }[]; kraj?: string; polski?: number; real?: boolean; dna?: number }[]; // rynek wolnych trenerów (zwolnieni/odeszli) — kluby biorą stąd następców
  ludzieSwiata?: import("./ludzieSwiata/typy").StanLudziSwiata; // łatka 1.6.7: trwali ludzie wokół klubów i miast (kibice, ultrasi, stewardzi, policja, dziennikarze, prezesi) — starzeją się jak piłkarze
  komentatorzy?: import("../ui/komentarz3d/duet/pula").StanKomentatorow; // łatka 2.1.18 (K3–K6): pula ~400 komentatorów świata (osoby, kariery, pamięć meczów, typy) — tworzona leniwie, stare zapisy bez pola działają
  trybunyKibicow?: import("./trybunyKibicow/typy").StanTrybun; // łatka 1.10: hasze projektów opraw (unikalność w całej grze), rejestr zdarzeń i kar, sankcje UEFA, ostatnie oprawy
  kibiceRelacje?: import("./kibiceRelacje/typy").StanKibiceRelacji; // łatka 1.9: relacje kibiców pierwszych drużyn — recydywa kar w sezonie, transfery do klubów z kosą, liczniki meczów
  sedziowie?: Sedziowie; // kadra sędziowska świata: realna (szczebel centralny) + generowana regionalna (wg PZPN)
  superpuchar?: { sezon: number; zwyciezca: string; przegrany: string; wynik: string }; // ostatni Superpuchar Polski (mistrz vs zdobywca PP)
  superpucharMecz?: { sezon: number; dom: string; gosc: string; data: string }; // Superpuchar z udziałem klubu gracza — czeka na rozegranie na żywo (lipiec; engine/superpucharNaZywo.ts)
  superpucharUefa?: import("./superpucharUefa").SuperpucharUefa; // paczka P3: Superpuchar UEFA sezonu (obrońca LM – obrońca LE, sierpień; engine/superpucharUefa)
  superpucharUefaHist?: Record<number, import("./superpucharUefa").ArchiwumSuperpucharuUefa>; // archiwum Superpucharów UEFA świata gry
  wystepyLM?: Record<string, string>; // paczka P3: zawodnik → data pierwszego występu w Lidze Mistrzów (naszywka „debiut”, engine/debiutLM.ts)
  wykonawcy?: { karne?: string; wolne?: string; rozne?: string; /** P5: wolne pośrednie (z boku) */ wolneDosr?: string; /** P5: rożne z prawej (rozne = z lewej) */ rozneP?: string; /** P5: długie wrzuty z autu */ wrzut?: string }; // wyznaczeni wykonawcy stałych fragmentów (id zawodników klubu gracza)
  trening: Trening; // ukierunkowanie treningu klubowego
  treningIntensywnosc?: Intensywnosc; // intensywność treningu (rozwój vs zmęczenie/kontuzje)
  treningAuto?: boolean; // true = sztab (asystent) sam dobiera fokus treningu co tydzień
  mlodziezoweWystepy?: number; // ile kolejek w sezonie wystawiłeś młodzieżowca U-21 w pierwszym składzie
  zaleglosc?: number; // przełożone mecze do odrobienia w środtygodniu — kumulują zmęczenie w kolejnej kolejce
  trofeaKlubow?: Record<string, WpisTrofeum[]>; // historia trofeów wszystkich klubów świata gry (od wprowadzenia systemu nagród)
  trofeaTrenera?: WpisTrofeum[]; // gablota kariery trenera (trofea zdobyte z prowadzonymi klubami)
  galeriaSlaw?: WpisNagrody[]; // nagrody indywidualne (Gala Ekstraklasy, miesięczne, plebiscyty) — Galeria Sław
  nagrodyTrenera?: WpisNagrody[]; // nagrody indywidualne trenera (Trener Sezonu, Trener Roku)
  miesiacLigi?: Record<string, { sezon: number; snap: Record<string, number>; ostatni: string }>; // migawki do nagród miesięcznych lig centralnych
  plebiscytRok?: number; // rok, za który rozstrzygnięto plebiscyt „Piłki Nożnej”
  miesiacSnapshot?: Record<string, number>; // migawka dorobku zawodników do wyboru Zawodnika Miesiąca
  pamiecTreningu?: import("./generatorTreningu/typy").PamiecTreningu; // generator treningów: ostatnie konflikty na treningu (ciągłość) i licznik wyróżnień
  planTreningu?: import("./generatorTreningu/stan").StanTreningu; // trening klubowy: plan tygodnia, monitoring obciążeń (ACWR, wellness), plany indywidualne, mentorzy, raporty asystenta
  pamiecRozmow?: import("./generatorRozmow/pamiec").StanRozmow; // pamięć rozmów: obietnice, pochwały, awantury, echa w szatni i prasie, kształty rozmów (unikalność)
  kapitan: string | null; // id kapitana
  kapitanowie?: Record<string, string[]>; // hierarchia kapitanów KAŻDEGO klubu: [kapitan, wicekapitan, 3. kapitan] (engine/kapitanowie; klub gracza: [0] = s.kapitan)
  epoka?: import("./generatorEpoki/stan").StanEpoki; // generator historii alternatywnej: sponsorzy lig/klubów, Galeria Sław epoki, rekordy, statystyki zmian świata
  transmisja?: import("./generatorTransmisji/typy").PamiecTransmisji; // pamięć fraz komentatorów między meczami (bez powtórek)
  sponsoring?: import("./generatorSponsorow/typy").StanSponsoringu; // generatorSponsorow: oferty i negocjacje, sprawy, raporty ekwiwalentu, historia umów
  sponsorzy: Sponsor[]; // sponsorzy klubu gracza (główny, techniczny, stadionowy)
  statyLigowe?: import("./statystykiLigowe/typy").StanStatystykLigowych; // statystyki ligi gracza: frekwencja, xG, fair play, rekordy, plany rozwoju (engine/statystykiLigowe)
}

/** Role w sztabie szkoleniowym. */
/** Jeden sędzia w kadrze świata: imię/nazwisko, klasa uprawnień (szczebel PZPN), region kolegium, odznaka FIFA. */
export interface SedziaOsoba { imie: string; nazwisko: string; klasa: string; region: "centralny" | "pomorskie" | "malopolskie" | "zachodniopomorskie" | "kujawsko-pomorskie" | "warminsko-mazurskie" | "podlaskie" | "lubuskie" | "opolskie" | "dolnoslaskie" | "slaskie" | RegionZpnGen; fifa?: boolean; dna?: number; wzrost?: number; waga?: number; } // dna: dnaSedziego() — trwałe (imię+nazwisko+okręg)
/** Kadra sędziowska świata. Szczebel centralny = realni (Ekstraklasa/I/II liga + Puchar Polski); region = generowani (III liga→B klasa + puchary wojewódzkie). */
export interface Sedziowie {
  ekstraklasa: SedziaOsoba[]; // sędziowie główni Ekstraklasy (realni)
  asystenci: SedziaOsoba[];   // sędziowie asystenci szczebla centralnego (realni)
  var: SedziaOsoba[];         // sędziowie VAR (realni)
  iLiga: SedziaOsoba[];       // sędziowie główni I ligi (realni)
  iiLiga: SedziaOsoba[];      // sędziowie główni II ligi (realni)
  region: SedziaOsoba[];      // generowani sędziowie regionu gry (III liga→B klasa + puchar wojewódzki)
}

/** Tłumacz klubowy — osoba z konkretnymi językami, jakością 1–5 i pensją (zł/tydz.). */
export interface Tlumacz { id: string; imie: string; nazwisko: string; jezyki: string[]; jakosc: number; pensja: number; wiek?: number }

/** Cel misji skauta: talenty (młodzi bez klubu), kluby (zawodnicy z klubów — pod transfer), wolni (bez kontraktu, od zaraz). */
export type CelMisji = "talenty" | "kluby" | "wolni";
export interface FiltrSkauta {
  cel: CelMisji;
  pozycja: PozycjaSzczegolowa | "dowolna";
  pozycje?: PozycjaSzczegolowa[]; // kilka pozycji szczegółowych naraz (np. LO + LWA); puste/brak = wg `pozycja`
  wiekOd: number; wiekDo: number;
  minOvr: number; minPot: number; maxOvr?: number; maxPot?: number; // 0/brak = bez górnej granicy
  szczebel: "moj" | "wyzej" | "nizej" | "wszystkie"; // dla celu „kluby": które ligi przeglądać
  kontrakt: "dowolny" | "wygasajacy"; // wygasający = do końca sezonu (wolny transfer / umowa wstępna)
  noga: "dowolna" | "lewa" | "prawa";
  maxCena: number; // 0 = bez limitu (szacowana wartość)
  status?: import("./skautingZlecenia/typy").StatusWyszukiwania; // zlecenia wyszukiwania (#1157 B): wolny / do wypożyczenia / do kwoty / z klauzulą
  minDopasowanie?: number; // minimalne dopasowanie do naszej taktyki 0–100 (generatorTaktyki), 0/brak = bez progu
  kraj?: string; // konkretny kraj (zasięg „wybrany kraj”)
}
export interface MisjaSkauta { id: string; region: string; kolejkiDo: number; dzienDo?: number; mecze?: number; filtr: FiltrSkauta; skautId?: string; koszt: number } // dzienDo: dzień powrotu (nrDnia), mecze: ile meczów obejrzy
export interface RaportSkauta {
  zId: string; sezon: number; kolejka: number; obs: number; // liczba obserwacji (więcej = dokładniej)
  ovrMin: number; ovrMax: number; potMin: number; potMax: number;
  ocena: "A" | "B" | "C" | "D"; // rekomendacja względem Twojej kadry
  mocne: string[]; slabe: string[]; uwagi: string[]; // w tym status prawny PZPN/FIFA
  cena: number; pensja: number; // szacunki
  zl?: import("./skautingZlecenia/typy").DodatekRaportu; // zlecenia skautingowe (#1158): dopasowanie, koszty, ryzyka, charakter, smaczki
}
export type RolaSztabu = "asystent" | "bramkarzy" | "fizjo" | "kondycja" | "skaut" | "analityk";
/** Jeden członek sztabu — działa jak piłkarz: kontrakt (typ + do kiedy), wiek, może być bez klubu (wolny). */
export interface Pracownik {
  id?: string; // stabilna tożsamość (rynek wolnych / historia)
  dna?: number; // „DNA wyglądu” (engine/dna.ts)
  imie: string;
  nazwisko: string;
  rola?: RolaSztabu; // specjalizacja
  poziom: number; // 1–5 (jakość)
  pensja: number; // zł za kolejkę
  wiek?: number;
  kontraktTyp?: KontraktTyp; // zawodowy / półprofesjonalny / amator — wg szczebla klubu
  kontraktDo?: number; // ostatni sezon umowy (jak u piłkarzy); brak = wolny/bezterminowy
  lata?: number; // doświadczenie (sezony w zawodzie) — do opisu/rynku
  kraj?: string; // narodowość (brak = Polska)
  polski?: number; // znajomość polskiego 0–100 (cudzoziemiec w sztabie)
  specjalizacja?: string; // specjalizacja (skaut: młodzież / seniorzy / bramkarze / zagranica / region)
  poza?: { dokad: "zagranica" | "reprezentacja" | "rynek"; od: number; powrot: number }; // P1 (sesja 5): specjalista, który wyszedł z piramidy (klub zagraniczny, sztab reprezentacji, bez klubu) — wraca na rynek sztabu w sezonie `powrot`
  wzrost?: number; // cm (engine/budowaGra.ts)
  waga?: number; // kg
}
/** Sztab szkoleniowy klubu — po jednym etacie na rolę (pusty = wakat). Każdy klub (Ekstraklasa→B klasa) ma swój. */
export type Sztab = Partial<Record<RolaSztabu, Pracownik>>;

export type SponsorTyp =
  | "glowny" | "techniczny" | "stadionowy" | "producent"               // 4 kluczowe (odnawiane automatycznie co sezon)
  | "rekaw" | "plecy" | "spodenki"                                     // dodatkowe miejsca na stroju
  | "bandy" | "telebim" | "trybuna"                                    // reklama na stadionie (bandy LED, telebim, nazwa trybuny)
  | "napoje" | "medyczny" | "motoryzacyjny" | "finansowy" | "bukmacher" | "medialny" | "akademia" // partnerzy branżowi
  | "tytularny" | "treningowy" | "przewoznik"; // generatorSponsorow: sponsor w nazwie drużyny, strój treningowy, oficjalny przewoźnik

export interface Sponsor {
  nazwa: string;
  wartosc: number; // zł za sezon
  typ: SponsorTyp;
  sezonDo: number; // sezon, do którego obowiązuje kontrakt
  patron?: boolean; // lokalny patron / zakład pracy związany z klubem: płaci mniej, ale lojalny i podnosi zaufanie trybun
  premia?: { cel: "awans" | "podium" | "utrzymanie" | "puchar"; kwota: number }; // premia za cel sezonu (wypłacana po sezonie)
  premiaWygrana?: number; // premia za każde zwycięstwo ligowe (zł) — wypłacana z ratą po kolejce
  wplaconoSezon?: number; wplaconoNr?: number; // ile wpłynęło w sezonie wplaconoNr (raty + zaliczka) — raty liczone od reszty umowy
  wygraneLicz?: number; // stan zwycięstw przy ostatnim rozliczeniu premii za wygraną
  umowa?: import("./generatorSponsorow/typy").WarunkiUmowy; // generatorSponsorow: branża, premie, klauzule, barter, wymogi, satysfakcja, zgłoszenie stroju
}

export type Trening =
  | "ogolny" | "atak" | "obrona" | "mlodziez" | "kondycja" | "stale" | "technika" | "zgranie"
  | "wykonczenie" | "podania" | "drybling" | "szybkosc" | "fizycznosc" | "czytanie" | "bramkarski";

export type Intensywnosc = "lekki" | "normalny" | "intensywny";

/** Komplet bramkarski z projektanta w kreatorze własnego klubu (koszulka, dodatek, wzór). */
export interface StrojBramkarskiWlasny { baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw" }
