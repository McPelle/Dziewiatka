// Smaczki (2.0.6) — teksty zdarzeń i rozmów: szkoła, dieta, fizjo, rodzina, agent, plebiscyty, rekordy, Galeria Sław, kontrole,
// życie prywatne, praca, dojazdy, pieniądze, lokalne media, festyny. Wyłącznie przez wspólny generator rozmów (gramatyka +
// strażnik unikalności zapisu `tekstRozmowy`, system „smaczki”) — w obu trybach te same funkcje, każdy tekst inny,
// ten sam zapis daje te same teksty. Punkty 16–30 dopisują własne symbole do `GRAMATYKA_SMACZKOW` (dopiszGramatyke).
import type { StanGry, Zawodnik } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "../generatorRozmow/gramatyka";
import { losZ } from "../generatorRozmow/los";
import { imieP, nazwiskoP, type Przyp } from "../generatorRozmow/odmiana";
import { tekstRozmowy } from "../generatorRozmow/rejestr";
import { wMiejscowosci } from "../generatorKarier/miejsca";

const G: Record<string, string[]> = {
  // ——— wspólne wtrącenia ———
  pora: ["[Rano|Z samego rana|Przed południem|Po południu|Wieczorem|Późnym wieczorem]", "[W poniedziałek|We wtorek|W środę|W czwartek|W piątek|W sobotę|W niedzielę] [rano|po południu|wieczorem]"],
  kolega: ["[kolega z drużyny|kumpel z szatni|bramkarz rezerw|kapitan|najmłodszy w kadrze|kierownik drużyny]"],
  // ——— 1. szkoła / matura ———
  szkola_sprawdzian: [
    "#pora# {imie} [siedzi nad zeszytem|ślęczy nad notatkami|powtarza wzory] — [jutro sprawdzian z {przedmiot}|w czwartek kartkówka z {przedmiot}|wychowawczyni zapowiedziała test z {przedmiot}]. [Trening czy nauka?|Trener czeka na boisku, a {przedmiot} nie odpuszcza.|Torba z butami stoi przy drzwiach, podręcznik leży otwarty.]",
    "[Wychowawczyni klasy|Nauczycielka {przedmiotD} {wSzkole}] [przypomina|mówi wprost|pisze w dzienniku elektronicznym], że [średnia spada|frekwencja jest na granicy|zbliża się klasyfikacja] — [„piłka piłką, ale świadectwo też trzeba mieć”|„sport to nie zwolnienie z myślenia”|„na boisku też liczysz, prawda?”].",
  ],
  szkola_zwolnienie: [
    "[Klub wysyła do szkoły prośbę o zwolnienie|Kierownik drużyny dzwoni do sekretariatu szkoły] [na wyjazdowy mecz|na zgrupowanie|na badania]. [Dyrekcja się zgadza, ale prosi o nadrobienie materiału|Zgoda jest — pod warunkiem, że {imie} zaliczy zaległości|Wicedyrektor kręci nosem, lecz podpisuje].",
  ],
  szkola_matura_przed: [
    "[Do matury zostało {dni} dni|Matura za {dni} dni|Za {dni} dni pisemny z polskiego]. {imie} [dzieli dzień między boisko a arkusze|rozwiązuje arkusze w autokarze na mecze|uczy się z aplikacją na telefonie w drodze na trening] — [rozszerzenie: {rozszerzenie}|zdaje rozszerzenie z przedmiotu: {rozszerzenie}].",
    "[Trener sam pyta|Nawet trener pyta przy rozgrzewce], [jak idzie nauka|czy matma jest ogarnięta|czy wypracowanie z polskiego wychodzi]. [„Matura raz w życiu, mecze co tydzień”|„Najpierw papier, potem piłka”|„Nie chcę cię widzieć na treningu w dniu egzaminu”] — [mówi bez uśmiechu|dodaje półżartem|kwituje krótko].",
  ],
  szkola_matura_wynik: [
    "[Wyniki matury są już w systemie|Przyszły wyniki matur|Świadectwo dojrzałości do odbioru]: polski {polski}%, matematyka {matematyka}%, angielski {angielski}%, {rozszerzenie} {roz}%. [{werdykt}|{werdykt} Rodzice nie kryją emocji.|{werdykt} W szatni ktoś krzyczy „magister!”, choć to dopiero matura.]",
  ],
  szkola_swiadectwo: [
    "[Koniec roku szkolnego|Rozdanie świadectw {wSzkole}|Ostatni dzwonek przed wakacjami]: średnia {srednia}, frekwencja {frekwencja}%. [{komentarz}|{komentarz} Teraz już tylko piłka do września.]",
  ],
  // ——— 2. dieta i sen ———
  dieta_waga: [
    "[Ważenie w szatni|Poranne ważenie|Kontrola wagi przed treningiem]: {waga} kg [przy wadze meczowej {wagaM} kg|— meczowa to {wagaM} kg]. [{ocena}|{ocena} Lista zakupów leży już na lodówce.|{ocena} Trzeba coś zmienić w talerzu.]",
  ],
  dieta_sen: [
    "[Ostatnie noce|Ten tydzień|Ostatnie dni] to [średnio {sen} h snu|po {sen} h w łóżku|ledwie {sen} h snu na dobę]. [Nogi są ciężkie na rozgrzewce|Reakcje wolniejsze o pół sekundy|Głowa jakby w mgle] — [{powod}|a wszystko przez to, że {powod}].",
  ],
  dieta_pokusa: [
    "[Po meczu|W drodze powrotnej z wyjazdu|Po wieczornym treningu] #kolega# [rzuca hasło: pizza i kebab na całą ekipę|zamawia burgery do autokaru|proponuje grill z kiełbasą i napojami]. [Wszyscy czekają, co powie {imie}.|Ślina cieknie, a plan żywienia mówi co innego.|{imie} zerka na rozpiskę posiłków w telefonie.]",
  ],
  dieta_dobrze: [
    "[Plan żywienia|Nowe nawyki|Regularne posiłki i sen] [zaczynają działać|przynoszą efekt|widać już na pomiarach]: [mniej tkanki tłuszczowej|lepsze wyniki biegowe|szybsza regeneracja po meczu]. [{dietetyk} chwali dyscyplinę|Trener przygotowania motorycznego notuje postęp|Koledzy pytają o przepis na owsiankę].",
  ],
  // ——— 3. kontuzje i fizjoterapia ———
  zdrowie_start: [
    "[Diagnoza|Wynik badania|Werdykt po USG]: {uraz}. [{fizjo} rozkłada plan na kartce|{fizjo} pyta wprost o tempo powrotu|Lekarz mówi o {dni} dniach przerwy] — [można iść szybciej albo spokojniej|są dwie drogi: ryzyko albo cierpliwość|decyzja zapadnie dziś].",
    "[Uraz: {uraz}.|{uraz} — tak brzmi wpis w karcie zdrowia.] [Przerwa ok. {dni} dni|Prognoza: około {dni} dni bez gry]. [{opisFizjo}|{opisFizjo} Pierwszy tydzień to lód, odciążenie i ćwiczenia izometryczne.]",
  ],
  zdrowie_sesja: [
    "[{fizjo} prowadzi sesję|Kolejny dzień rehabilitacji|Zabiegi w gabinecie]: [terapia manualna i taśmy|krioterapia i ćwiczenia propriocepcji|rower stacjonarny, potem basen|praca na poduszkach sensomotorycznych]. [{etap}|Etap: {etap}.|Plan idzie zgodnie z rozpiską — {etap}.]",
  ],
  zdrowie_nfz: [
    "[Klub nie ma fizjoterapeuty na etacie|W klubie nie ma gabinetu odnowy], więc [zostaje skierowanie do poradni|trzeba szukać terminu w przychodni]. [Najbliższy wolny termin: za {dni} dni.|Rejestracja podaje termin za {dni} dni.] [Prywatna wizyta kosztuje {cena} zł.|Gabinet prywatny weźmie {cena} zł za sesję.]",
  ],
  zdrowie_powrot: [
    "[Koniec rehabilitacji|Pełny trening z drużyną|Zielone światło od sztabu medycznego] — {imie} [wraca po {dni} dniach|znów w grze po {dni} dniach przerwy]. [Program: {program}.|Wybrana droga: {program}.] [{komentarz}|Teraz najważniejsze trzy tygodnie bez nawrotu.]",
  ],
  // ——— 4. rodzina i agent ———
  bliscy_mecz: [
    "[Na trybunie|Przy barierce|W trzecim rzędzie] [siedzą rodzice|stoi tata z termosem|jest mama z ciocią|siedzi dziadek w klubowym szaliku] — [przyjechali {skad}|przyjechali specjalnie na ten mecz|pierwszy raz w tym sezonie]. [Po meczu wspólny obiad|Po meczu uściski przy wyjściu z szatni|Mama robi zdjęcie tablicy wyników].",
  ],
  bliscy_presja: [
    "[Telefon od taty|Rozmowa przy kolacji|Wiadomość od mamy]: [„A może jednak studia na poważnie?”|„Ile jeszcze będziesz tak jeździł po boiskach?”|„Pamiętaj, że piłka to nie wszystko”|„Kiedy w końcu zagrasz w pierwszym składzie?”]. [{imie} odpowiada krótko|Rozmowa kończy się ciszą|Ciężko to słuchać przed weekendem].",
  ],
  bliscy_agent: [
    "[Dzwoni agent|Agent pisze z samego rana|Spotkanie z agentem w kawiarni przy rynku]: [„{tresc}”|„Słuchaj, {tresc}”]. [{imie} obiecuje przemyśleć|Decyzja należy do {imieD}|To może zmienić kolejny sezon].",
  ],
  bliscy_partner: [
    "[Partnerka {imieD}|Dziewczyna {imieD}] [narzeka, że weekendy znikają w autokarze|pyta, czy w wakacje uda się wyjechać choćby na tydzień|przychodzi na mecz z koleżankami|piecze ciasto dla całej drużyny]. [{komentarz}|Życie piłkarza ma też drugą stronę.]",
  ],
  // ——— 5. plebiscyty ———
  pleb_nominacja: [
    "{gazeta} [ogłasza nominacje|publikuje listę nominowanych|startuje z głosowaniem] w plebiscycie „{plebiscyt}”. [W kategorii {kategoria} jest {imie} {nazwisko}|{imie} {nazwisko} wśród nominowanych w kategorii {kategoria}]. [Kupony w gazecie, głosy też przez internet|Głosowanie potrwa do końca stycznia|Gala {gala}].",
  ],
  pleb_wynik: [
    "[Gala plebiscytu „{plebiscyt}” {gala}|Wyniki plebiscytu „{plebiscyt}”]: {imie} {nazwisko} — {miejsce}. miejsce w kategorii {kategoria} ({glosy}). [{komentarz}|Statuetka trafi na półkę obok medali z juniorów.|Wręcza ją sołtys razem z redaktorem gazety.]",
  ],
  // ——— 6. rekordy, jubileusze ———
  rekord_jubileusz: [
    "[Jubileusz|Okrągła liczba|Kamień milowy]: {jubileusz}. [Klub przygotował pamiątkową koszulkę|Koledzy robią szpaler po meczu|Spiker ogłasza to przed pierwszym gwizdkiem|Na profilu klubu pojawia się grafika z numerem {numer}].",
  ],
  rekord_klubu: [
    "[Nowy rekord klubu|Historyczny moment w {klubP}|To się w klubie jeszcze nie zdarzyło]: {opis}. [Poprzedni należał do {poprzedni}|Dotąd najlepszy był {poprzedni}]. [Kronikarz klubu dopisuje linijkę|W klubowej gablocie zrobi się ciaśniej|Starsi kibice kiwają głowami z uznaniem].",
  ],
  rekord_osobisty: [
    "[Rekord kariery|Nowy osobisty rekord|Najlepszy wynik w karierze]: {opis}. [{komentarz}|Statystyk klubu od razu to wyłapał.|Ten mecz zostanie w pamięci.]",
  ],
  // ——— 7. Galeria Sław ———
  galeria: [
    "[Galeria Sław {klubD} ma nowego członka|Do Galerii Sław {klubD} dołącza {kto}|Uroczystość w przerwie meczu: {kto} w Galerii Sław]: {opis}. [Tablica z nazwiskiem zawiśnie przy wejściu na trybunę|Wręczenie pamiątkowego ryngrafu przy pełnych trybunach|Na uroczystość przyszli dawni koledzy z drużyny].",
  ],
  // ——— 8. badania i antydoping ———
  badania_kontrola: [
    "[Po meczu|Zaraz po końcowym gwizdku|W drodze do szatni] [kontroler antydopingowy wręcza wezwanie|osoba z identyfikatorem prosi o podpis na protokole|{imie} słyszy: „wylosowany do kontroli”]. [Próbka A i B, plomby, numer zestawu|Trzeba wypić wodę i czekać|Lekarz klubowy towarzyszy przy procedurze] — [{wynik}|wynik: {wynik}].",
  ],
  badania_suplement: [
    "#kolega# [poleca odżywkę zamówioną z zagranicznej strony|chwali się nowym „spalaczem” bez polskiej etykiety|przynosi „cudowne” proszki na regenerację z bazaru]. [{lekarz} od razu ostrzega|Lekarz klubowy kręci głową|Dietetyk mówi, że to proszenie się o kłopoty]: [lista zabroniona zmienia się co roku|takie produkty bywają skażone|bezpieczniej brać tylko certyfikowane].",
  ],
  badania_tue: [
    "[Przeziębienie, gorączka i recepta|Silna alergia wiosenna|Zapalenie oskrzeli] — [lek z recepty|preparat od lekarza rodzinnego] [może być na liście zabronionych|wymaga sprawdzenia przed meczem]. [{lekarz} składa wniosek o wyłączenie terapeutyczne|Trzeba wypełnić wniosek o wyłączenie dla celów terapeutycznych|Bez zgody na wyłączenie lepiej nie grać].",
  ],
  badania_pozytywny: [
    "[Zła wiadomość z laboratorium|Wynik próbki A: pozytywny|Telefon, którego nikt nie chce odebrać] — [w odżywce znaleziono substancję z listy zabronionej|skażony suplement]. [Tymczasowe zawieszenie|Zawieszenie do czasu wyjaśnienia]. [{imie} składa wyjaśnienia|Prawnik radzi otworzyć próbkę B|Klub wydaje krótkie oświadczenie].",
  ],
  // ——— 9. życie prywatne ———
  prywatne_impreza: [
    "[#kolega# zaprasza na osiemnastkę siostry|Kumpel z liceum robi urodziny w piątek|W piątek wieczorem jest wesele kuzyna|Znajomi wybierają się na koncert] — [dzień przed meczem|w noc przed wyjazdem na mecz|a w sobotę gramy o punkty]. [{imie} waha się|Telefon nie przestaje wibrować|Trudno odmówić przyjaciołom].",
  ],
  prywatne_mieszkanie: [
    "[Ogłoszenie o kawalerce {wMiescie}|Kolega z drużyny szuka współlokatora|Rodzice proponują pokój u babci bliżej boiska]: [czynsz {cena} zł|{cena} zł miesięcznie z mediami]. [Bliżej treningów, mniej dojazdów|Koniec z autobusem o szóstej rano|Ale portfel to odczuje].",
  ],
  prywatne_auto: [
    "[Ogłoszenie: używane auto, przebieg spory, cena {cena} zł|Wujek sprzedaje swoje kombi za {cena} zł|Komis przy wylotówce kusi ratami] — [{imie} liczy, ile kosztuje paliwo i ubezpieczenie|na treningi byłoby wygodniej|dojazdy skróciłyby się o połowę].",
  ],
  prywatne_hobby: [
    "[Wolny wieczór|Niedziela bez meczu|Dzień przerwy] — {imie} [poświęca czas na {hobby}|wraca do swojego hobby: {hobby}|odpoczywa przy {hobby}]. [Głowa odpoczywa od piłki|Takich dni trzeba więcej|Koledzy śmieją się, ale to działa].",
  ],
  // ——— 11. praca i studia ———
  praca_konflikt: [
    "[Grafik w pracy na przyszły tydzień|Kierownik zmiany przysyła grafik|W {firma} wisi nowy grafik]: [sobota — zmiana|niedziela — dyżur|weekend w pracy] [dokładnie w dzień meczu|akurat na mecz z {rywal}]. [Urlop, zamiana zmiany czy mecz bez {imieD}?|Trzeba porozmawiać z szefem.|{imie} ma {urlop} dni urlopu do wykorzystania.]",
  ],
  praca_zmeczenie: [
    "[Po ośmiu godzinach|Po zmianie|Po całym dniu] [w {firma}|na budowie|za kierownicą|przy klientach] {imie} [przyjeżdża na trening w ostatniej chwili|przebiera się w aucie|ledwo trzyma się na nogach]. [Trener to widzi|Rozgrzewka idzie ciężko|Amatorska piłka ma swoją cenę].",
  ],
  praca_awans: [
    "[Szef z {firma} proponuje awans|W {firma} zwolniło się stanowisko kierownika|Dostaje propozycję stałego etatu] — [więcej pieniędzy, ale i nadgodziny|lepsza pensja, tylko popołudnia zajęte|stabilnie, ale treningi we wtorki odpadają]. [Piłka czy kariera zawodowa?|Decyzja na lata.]",
  ],
  praca_sesja: [
    "[Sesja na uczelni|Egzaminy na studiach|Kolokwia zaliczeniowe] — [{kierunek}, rok {rok}|kierunek: {kierunek}]. [Noce nad notatkami|Biblioteka do zamknięcia|Kawa zamiast snu] — [trening przegrywa z egzaminem|trzeba pogodzić jedno z drugim].",
  ],
  // ——— 12. dojazdy ———
  dojazd_zima: [
    "[Śnieżyca|Gołoledź na drodze wojewódzkiej|Zasypane drogi gminne] — [{km} km do klubu zamienia się w godzinę jazdy|pług jeszcze nie przejechał|autobus nie przyjechał]. [{imie} spóźnia się na trening|Rozgrzewka zaczyna się bez {imieD}|Trener patrzy na zegarek].",
  ],
  dojazd_korek: [
    "[Remont na obwodnicy|Wypadek na krajówce|Wahadło na moście] — [stoi w korku|ruch idzie w żółwim tempie]. [{imie} pisze do kierownika, że będzie później|Do klubu {km} km, a nawigacja pokazuje coraz więcej minut|Dojazd zjada pół wieczoru].",
  ],
  dojazd_awaria: [
    "[Auto nie odpala|Złapana guma|Kontrolka silnika świeci na czerwono] — [{imie} dzwoni do kolegów po podwózkę|zostaje stary rower|trzeba jechać pociągiem]. [Mechanik wyceni naprawę na {cena} zł|Naprawa: {cena} zł|Portfel zapłaci {cena} zł].",
  ],
  dojazd_wyjazd: [
    "[Wyjazd na mecz|Mecz wyjazdowy|Wyjazd do rywala] — [bus klubowy zbiera chłopaków spod stadionu|kierownik organizuje trzy auta|zbiórka na stacji paliw o siódmej]. [{km} km w jedną stronę|Po drodze postój na kanapki|W busie gra radio i trwa dyskusja o składzie].",
  ],
  // ——— 13. pieniądze ———
  kasa_premia: [
    "[Premia za wygraną|Pieniądze za zwycięstwo|Przelew po meczu] — [{kwota} zł zgodnie z umową|{kwota} zł na konto, jak w regulaminie premiowym]. [Skromnie, ale zawsze coś|Wystarczy na paliwo na dwa tygodnie|Część pójdzie na nowe korki].",
  ],
  kasa_stypendium: [
    "[Gmina ogłasza nabór na stypendia sportowe|Urząd gminy przyznaje stypendia za wyniki sportowe|Komisja sportu przy gminie rozpatrzyła wnioski] — {imie} [dostaje {kwota} zł miesięcznie|otrzymuje stypendium {kwota} zł na miesiąc|jest na liście stypendystów: {kwota} zł]. [Pieniądze na sprzęt i dojazdy|Wsparcie na dalszy rozwój|Wypłata do końca roku szkolnego].",
  ],
  kasa_umowa: [
    "[Klub proponuje nową umowę|Prezes kładzie na stole umowę|Rozmowa o warunkach na nowy sezon]: {forma}. [{opis}|{opis} Wszystko na papierze, z podpisem obu stron.]",
  ],
  kasa_dlug: [
    "[Konto pokazuje minus|Saldo na koncie spada pod kreskę|Wyciąg z banku nie wygląda dobrze] — [{saldo} zł|debet: {saldo} zł]. [Rata za auto, paliwo i czynsz|Dojazdy, odżywki i telefon] [zjadają wszystko|robią swoje]. [Stres nie pomaga w grze|Trzeba coś zmienić].",
  ],
  // ——— 14. lokalne media ———
  media_artykul: [
    "{gazeta}: [„{tytul}”|w relacji z meczu: „{tytul}”|na stronie sportowej: „{tytul}”]. [Ocena redakcji: {ocena} w skali szkolnej.|Redakcja wystawia {ocena}.|W ramce obok zdjęcie z akcji i ocena {ocena}.]",
  ],
  media_fanpage: [
    "[Na {fanpage}|Kibice na {fanpage}] [głosują na zawodnika meczu|wybierają piłkarza spotkania] — [wygrywa {imie} {nazwisko} ({glosy})|{imie} {nazwisko} zbiera {glosy}]. [Pod wpisem kilkadziesiąt komentarzy|Ktoś wrzuca zdjęcie z trybuny|Prezes daje „lubię to”].",
  ],
  media_radio: [
    "[{radio} zaprasza do studia|{radio} dzwoni z prośbą o rozmowę na żywo|Rozmowa w audycji sportowej: {radio}] — [o meczu, o pracy i o planach|o drużynie, o kibicach i o nadchodzącej kolejce]. [{imie} mówi spokojnie|Słuchacze dzwonią z pytaniami|Redaktor pyta o derby].",
  ],
  media_jedenastka: [
    "{gazeta} [publikuje jedenastkę kolejki|wybiera najlepszą jedenastkę weekendu] — [jest w niej {imie} {nazwisko}|{imie} {nazwisko} na pozycji: {poz}]. [Wycinek trafi na lodówkę|Mama już kupiła trzy egzemplarze|Koledzy wrzucają zdjęcie strony do grupy drużyny].",
  ],
  // ——— 15. życie lokalne ———
  lokalne_zaproszenie: [
    "[{organizator} zaprasza zawodników|Klub dostaje zaproszenie|{urzad} prosi klub o pomoc] na {wydarzenie} ({data}). [Na miejscu: {zadanie}.|Potrzebni zawodnicy do: {zadanie}.] [Przyjdą dzieci z okolicznych szkół|Będzie scena, grill i loteria fantowa|Wstęp wolny dla wszystkich].",
  ],
  lokalne_udzial: [
    "{wydarzenie}: {imie} [rozdaje autografy|prowadzi konkurs strzałów na celność|sędziuje mecze dzieci|robi zdjęcia z kibicami] — [kolejka do stolika klubu nie maleje|dzieciaki zapamiętają ten dzień|lokalna gazeta robi zdjęcie]. [{komentarz}|Klub zyskuje nowych kibiców.]",
  ],
  lokalne_kamp: [
    "[Kamp piłkarski dla dzieci|Letni obóz dzienny dla młodzieży|Półkolonie piłkarskie] — {imie} [jako instruktor przez {dni} dni|prowadzi zajęcia przez {dni} dni|pracuje z grupą sześciolatków przez {dni} dni]. [Wynagrodzenie: {kwota} zł|Płatne {kwota} zł z umowy zlecenia]. [Zmęczenie jest, ale uśmiechy dzieci wynagradzają wszystko|Po kampie kilka dzieci zapisuje się do akademii].",
  ],
};

let dodatki: Gramatyka = {};
/** Punkty 16–30 dopisują własne symbole gramatyki (bez kopiowania generatora). */
export function dopiszGramatyke(g: Gramatyka) { dodatki = { ...dodatki, ...g }; }
export const GRAMATYKA_SMACZKOW = G as Gramatyka;

export function slotyOsoby(z: Pick<Zawodnik, "imie" | "nazwisko" | "numer">, x: Record<string, WartoscSlotu> = {}): Record<string, WartoscSlotu> {
  const pel = (p: Przyp) => { const i = imieP(z.imie, p), n = nazwiskoP(z.nazwisko, p); return i && n ? `${i} ${n}` : null; };
  return { imie: z.imie, nazwisko: z.nazwisko, imieB: pel("B"), imieD: imieP(z.imie, "D"), numer: z.numer || null, ...x };
}
export const wMiescieS = (m: string) => wMiejscowosci(m);

/** Tekst zdarzenia smaczka (każdy unikalny w zapisie, deterministyczny). */
export function tekstS(s: StanGry, rodzaj: string, ziarno: string, sloty: Record<string, WartoscSlotu>): string {
  const gram: Gramatyka = { ...G, ...dodatki };
  if (!gram[rodzaj]) return "";
  const gen = (p: number) => {
    const g = new Generator({ r: losZ(`smaczki|${rodzaj}|${ziarno}|${p}`), gram, sloty, plecMowiacego: "M", plecAdresata: "M", pamiec: new PamiecFraz(80) });
    return popraw(g.rozwin(`#${rodzaj}#`) ?? "");
  };
  return tekstRozmowy(s, "smaczki", `${rodzaj}|${ziarno}`, gen).tekst;
}
