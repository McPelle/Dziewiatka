// Katalog ról sztabu i personelu klubu: nazwy (M/K), grupy, atrybuty 1–20, drabiny kwalifikacji i licencji,
// zadania do przydzielenia, mnożniki pensji, przypisanie do ławki (generatorUbioru/lawka) i do rozmów (generatorRozmow).
// Realia (tylko w komentarzach):
// • licencje trenerskie PZPN zgodne z Konwencją Trenerską UEFA: Grassroots C (krajowa), UEFA C, UEFA B, UEFA A,
//   UEFA Elite Youth A, UEFA Pro, UEFA Goalkeeper B/A; ważność 3 lata, przedłużenie po doszkalaniu (w grze: 15 h w cyklu);
// • Podręczniki licencyjne PZPN (Ekstraklasa, 1. i 2. Liga, przepisy 3. Ligi): kryteria personalne — lekarz, fizjoterapeuta,
//   kierownik ds. bezpieczeństwa, oficer łącznikowy ds. kibiców (SLO), rzecznik prasowy, koordynator szkolenia młodzieży,
//   pełnomocnik ds. osób z niepełnosprawnościami (DAO — wymóg UEFA od 2018/19), trenerzy z licencjami;
// • ustawa o zawodzie fizjoterapeuty (PWZFz), ustawa o bezpieczeństwie imprez masowych (kierownik ds. bezpieczeństwa).
import type { RolaSztabuLawki } from "../generatorUbioru/lawka";
import type { RolaRozmowcy } from "../generatorRozmow/typy";
import type { RolaSztabu } from "../types";
import type { GrupaPersonelu, RolaPersonelu } from "./typy";

export interface Zadanie { kod: string; nazwa: string; opis: string }
export interface DefRoli {
  rola: RolaPersonelu;
  nazwa: string; nazwaK: string; ikona: string; grupa: GrupaPersonelu;
  opis: string;
  atr: string[];                 // klucze atrybutów (słownik ATR)
  kw: string[];                  // drabina kwalifikacji (od najniższej)
  zadania: Zadanie[];
  pensja: number;                // mnożnik względem pensjaSztabu (sztab.ts)
  wiek: [number, number];
  kobiety: number;               // udział kobiet w zawodzie (generator)
  rdzen?: RolaSztabu;            // etat w Klub.sztab
  lawka?: RolaSztabuLawki;       // kim jest na ławce (regulamin strefy technicznej)
  rozmowca: RolaRozmowcy;        // osobowość w rozmowach
  trener?: boolean;              // licencja trenerska (ważność 3 lata, doszkalanie)
}

/** Słownik atrybutów (1–20). */
export const ATR: Record<string, string> = {
  tak: "taktyka", met: "metodyka treningu", mlo: "praca z młodzieżą", mot: "motywacja", dys: "dyscyplina", kom: "komunikacja",
  anr: "analiza rywala", lud: "zarządzanie ludźmi", tbr: "technika bramkarska", nog: "gra nogami bramkarza", prz: "przedpole",
  psb: "psychika bramkarza", mtr: "przygotowanie motoryczne", pre: "prewencja urazów", gps: "monitoring (GPS, tętno)", reg: "regeneracja",
  wid: "analiza wideo", dan: "dane i statystyka", tech: "technologia (dron, oprogramowanie)", odp: "prezentacja na odprawie", szyb: "tempo pracy",
  presj: "praca z presją", ind: "rozmowy indywidualne", atm: "atmosfera w zespole", kryz: "sytuacje kryzysowe", dysk: "dyskrecja",
  diag: "diagnostyka", ort: "urazy ortopedyczne", ostr: "ostrożność przy powrotach", dost: "dyspozycyjność", antyd: "antydoping",
  man: "terapia manualna", reh: "rehabilitacja", zauf: "zaufanie zawodników", mas: "masaż", zrek: "„złota ręka”",
  ziw: "plany żywienia", supl: "suplementacja", waga: "kontrola wagi", edu: "edukacja zawodników", kuch: "współpraca z kuchnią",
  org: "organizacja", dok: "dokumenty i Extranet", log: "logistyka wyjazdów", aut: "autorytet w szatni", kont: "kontakty w związku",
  sprz: "przygotowanie sprzętu", pran: "pranie i naprawy", porz: "porządek w magazynie",
  ocen: "ocena umiejętności", pot: "ocena potencjału", siec: "sieć kontaktów", ryn: "znajomość rynku", rap: "jakość raportów", zas: "zasięg (kilometry)",
  neg: "negocjacje", plan: "planowanie", zarz: "relacje z zarządem", szk: "szkolenie młodzieży", tal: "wyszukiwanie talentów", szkoly: "współpraca ze szkołami",
  mur: "pielęgnacja murawy", masz: "maszyny i sprzęt", zima: "zima (odśnieżanie, plandeki)", wod: "nawadnianie", osz: "oszczędność",
  deesk: "deeskalacja", wyj: "wyjazdy kibiców", pol: "współpraca z policją", stew: "stewardzi i ochrona", prze: "przepisy imprez masowych",
  med: "kontakty z mediami", soc: "media społecznościowe", konf: "konferencje", pis: "komunikaty",
};

const KW_TRENER = ["bez uprawnień", "Grassroots C (PZPN)", "UEFA C", "UEFA B", "UEFA A", "UEFA Pro"];
const KW_SKAUT = ["obserwator lokalny", "kurs skautingu ZPN", "skaut z certyfikatem", "skaut międzynarodowy", "dyrektor skautingu (doświadczenie zagraniczne)"];
const Z = (kod: string, nazwa: string, opis: string): Zadanie => ({ kod, nazwa, opis });
const Z_ASYST = [
  Z("trening", "Prowadzi część treningu", "Szybszy rozwój umiejętności z karty zawodników."),
  Z("rywal", "Analiza rywala", "Raport o rywalu na odprawę — lepsze przygotowanie meczu."),
  Z("sfg", "Stałe fragmenty", "Rozpisuje i ćwiczy stałe fragmenty gry."),
  Z("rozmowy", "Rozmowy z zawodnikami", "Łagodzi spadki morale rezerwowych i niezadowolonych."),
  Z("mlodziez", "Opieka nad młodzieżowcami", "Prowadzi młodych z akademii i rezerw."),
];

export const ROLE: DefRoli[] = [
  // ——— trenerzy ———
  { rola: "asystent", nazwa: "Asystent trenera", nazwaK: "Asystentka trenera", ikona: "📋", grupa: "trenerzy", opis: "Prawa ręka trenera: trening, ustawienia, rozmowy.", atr: ["tak", "met", "mlo", "mot", "dys", "kom", "anr", "lud"], kw: KW_TRENER, zadania: Z_ASYST, pensja: 1, wiek: [29, 60], kobiety: 0.04, rdzen: "asystent", lawka: "asystent", rozmowca: "asystent", trener: true },
  { rola: "asystent2", nazwa: "Drugi asystent", nazwaK: "Druga asystentka", ikona: "🗒", grupa: "trenerzy", opis: "Drugi asystent — zwykle młody trener „na dorobku” albo były zawodnik klubu.", atr: ["tak", "met", "mlo", "mot", "dys", "kom", "anr", "lud"], kw: KW_TRENER, zadania: Z_ASYST, pensja: 0.7, wiek: [26, 50], kobiety: 0.05, lawka: "asystent2", rozmowca: "asystent", trener: true },
  { rola: "bramkarzy", nazwa: "Trener bramkarzy", nazwaK: "Trenerka bramkarzy", ikona: "🧤", grupa: "trenerzy", opis: "Rozwój i przygotowanie bramkarzy.", atr: ["tbr", "nog", "prz", "psb", "met", "kom"], kw: ["były bramkarz, bez uprawnień", "kurs trenera bramkarzy ZPN", "UEFA C + specjalizacja bramkarska", "UEFA Goalkeeper B", "UEFA Goalkeeper A"], zadania: [Z("bramkarze", "Trening bramkarzy", "Szybszy rozwój bramkarzy."), Z("przedpole", "Przedpole i dośrodkowania", "Pewniejsze wyjścia do dośrodkowań."), Z("noga", "Gra nogami", "Bramkarz lepiej rozpoczyna akcje."), Z("akademia", "Bramkarze akademii", "Raz w tygodniu z bramkarzami juniorów.")], pensja: 0.8, wiek: [32, 64], kobiety: 0.02, rdzen: "bramkarzy", lawka: "trenerBramkarzy", rozmowca: "bramkarzy", trener: true },
  { rola: "kondycja", nazwa: "Trener przygotowania motorycznego", nazwaK: "Trenerka przygotowania motorycznego", ikona: "💪", grupa: "trenerzy", opis: "Obciążenia, siła, szybkość, prewencja — mniej zmęczenia i urazów.", atr: ["mtr", "pre", "gps", "reg", "met", "kom"], kw: ["instruktor fitness", "absolwent AWF", "trener przygotowania motorycznego (AWF)", "kurs przygotowania motorycznego PZPN", "specjalista S&C (doświadczenie zagraniczne)"], zadania: [Z("obciazenia", "Monitoring obciążeń", "Pilnuje ACWR i zmęczenia."), Z("prewencja", "Prewencja urazów", "Mniej urazów mięśniowych."), Z("regeneracja", "Regeneracja", "Szybszy powrót świeżości po meczu."), Z("rehab", "Powroty po urazach", "Trening motoryczny kontuzjowanych.")], pensja: 0.85, wiek: [26, 52], kobiety: 0.08, rdzen: "kondycja", lawka: "trenerPrzygotowania", rozmowca: "kondycja", trener: false },
  { rola: "analityk", nazwa: "Trener analityk (wideo)", nazwaK: "Analityczka (wideo)", ikona: "📊", grupa: "trenerzy", opis: "Analiza wideo i danych — rywal, własna drużyna, odprawy.", atr: ["wid", "dan", "anr", "tech", "odp", "szyb"], kw: ["samouk (montaż z nagrań)", "kurs analizy wideo", "analityk z certyfikatem szkoły trenerów", "analityk danych (GPS + wideo)", "szef działu analiz"], zadania: [Z("rywal", "Rywal", "Klipy rywala na odprawę."), Z("wlasna", "Własna drużyna", "Błędy i wzorce własnej gry."), Z("skauting", "Wsparcie skautingu", "Wideo kandydatów do transferu."), Z("dron", "Nagrania z drona", "Treningi z góry — ustawienie linii.")], pensja: 0.7, wiek: [23, 44], kobiety: 0.15, rdzen: "analityk", lawka: "analityk", rozmowca: "analityk" },
  { rola: "psycholog", nazwa: "Psycholog sportu / trener mentalny", nazwaK: "Psycholożka sportu / trenerka mentalna", ikona: "🧠", grupa: "trenerzy", opis: "Presja, koncentracja, kryzysy — trening mentalny w planie tygodnia.", atr: ["presj", "ind", "atm", "kryz", "dysk"], kw: ["trener mentalny (kurs coachingu)", "psycholog (mgr)", "psycholog sportu (certyfikat)", "psycholog sportu z doświadczeniem w kadrze"], zadania: [Z("druzyna", "Sesje drużynowe", "Trening mentalny całej grupy."), Z("indywidualne", "Zawodnicy w kryzysie", "Rozmowy z tymi, którym nie idzie."), Z("mlodzi", "Młodzi przed debiutem", "Przygotowanie do presji pierwszej drużyny.")], pensja: 0.6, wiek: [27, 58], kobiety: 0.45, rozmowca: "fizjo" },
  // ——— medyczni i odnowa ———
  { rola: "lekarz", nazwa: "Lekarz klubowy", nazwaK: "Lekarka klubowa", ikona: "🩺", grupa: "medyczni", opis: "Diagnozy, decyzje o powrotach, badania okresowe i antydoping.", atr: ["diag", "ort", "pre", "ostr", "dost", "antyd"], kw: ["lekarz dyżurny (umowa na mecze)", "lekarz rodzinny z kursem medycyny sportowej", "specjalista medycyny sportowej", "ortopeda — traumatolog sportowy", "ortopeda z doświadczeniem w kadrze"], zadania: [Z("powroty", "Pilnuje powrotów", "Mniej nawrotów urazów."), Z("prewencja", "Badania i prewencja", "Wcześnie wyłapuje przeciążenia."), Z("badania", "Badania okresowe", "Orzeczenia sportowe zawsze ważne."), Z("antydoping", "Antydoping i leki", "Kontrola leków i suplementów.")], pensja: 0.9, wiek: [30, 68], kobiety: 0.4, lawka: "lekarz", rozmowca: "lekarz" },
  { rola: "fizjo", nazwa: "Fizjoterapeuta", nazwaK: "Fizjoterapeutka", ikona: "🩹", grupa: "medyczni", opis: "Rehabilitacja, terapia manualna, prewencja — krótsze urazy.", atr: ["man", "reh", "pre", "reg", "zauf"], kw: ["masażysta z kursem", "technik fizjoterapii", "mgr fizjoterapii (PWZFz)", "mgr fizjoterapii + terapia manualna", "fizjoterapeuta sportowy (kadra)"], zadania: [Z("rehab", "Rehabilitacja", "Krótsze urazy."), Z("prewencja", "Prewencja", "Mniej urazów."), Z("regeneracja", "Regeneracja", "Szybsza świeżość po meczu.")], pensja: 0.8, wiek: [24, 55], kobiety: 0.35, rdzen: "fizjo", lawka: "fizjoterapeuta", rozmowca: "fizjo" },
  { rola: "fizjo2", nazwa: "Drugi fizjoterapeuta", nazwaK: "Druga fizjoterapeutka", ikona: "🩼", grupa: "medyczni", opis: "Drugi fizjoterapeuta — rehabilitacja długich urazów, odnowa.", atr: ["man", "reh", "pre", "reg", "zauf"], kw: ["masażysta z kursem", "technik fizjoterapii", "mgr fizjoterapii (PWZFz)", "mgr fizjoterapii + terapia manualna", "fizjoterapeuta sportowy (kadra)"], zadania: [Z("rehab", "Rehabilitacja", "Krótsze urazy."), Z("prewencja", "Prewencja", "Mniej urazów."), Z("regeneracja", "Regeneracja", "Szybsza świeżość po meczu.")], pensja: 0.65, wiek: [23, 48], kobiety: 0.4, rozmowca: "fizjo" },
  { rola: "masazysta", nazwa: "Masażysta", nazwaK: "Masażystka", ikona: "💆", grupa: "medyczni", opis: "Masaż przed i po meczu, odnowa — i najlepsze plotki w szatni.", atr: ["mas", "reg", "zrek", "dost", "atm"], kw: ["masażysta po kursie", "technik masażysta", "masażysta sportowy", "masażysta sportowy + terapia tkanek miękkich"], zadania: [Z("regeneracja", "Odnowa po meczu", "Szybsza świeżość."), Z("mecz", "Przygotowanie przedmeczowe", "Rozgrzane mięśnie, mniej naciągnięć.")], pensja: 0.45, wiek: [24, 66], kobiety: 0.2, lawka: "masazysta", rozmowca: "fizjo" },
  { rola: "dietetyk", nazwa: "Dietetyk", nazwaK: "Dietetyczka", ikona: "🥗", grupa: "medyczni", opis: "Żywienie, waga, suplementacja bez ryzyka dopingowego.", atr: ["ziw", "supl", "waga", "edu", "kuch"], kw: ["kurs dietetyki", "dietetyk (licencjat)", "dietetyk kliniczny (mgr)", "dietetyk sportowy (certyfikat)"], zadania: [Z("waga", "Kontrola wagi", "Mniej nadwagi po urlopie."), Z("plan", "Plany żywienia", "Lepsza regeneracja."), Z("suplementy", "Suplementy", "Bezpieczna suplementacja (antydoping).")], pensja: 0.45, wiek: [24, 50], kobiety: 0.65, rozmowca: "fizjo" },
  // ——— organizacja drużyny ———
  { rola: "kierownik", nazwa: "Kierownik drużyny", nazwaK: "Kierowniczka drużyny", ikona: "🧺", grupa: "organizacja", opis: "Protokoły, Extranet, wyjazdy, porządek w szatni — dusza klubu.", atr: ["org", "dok", "log", "aut", "kont"], kw: ["społecznik (bez kursu)", "kurs kierownika drużyny ZPN", "team manager (kurs PZPN)", "team manager z doświadczeniem w pucharach"], zadania: [Z("dokumenty", "Dokumenty i Extranet", "Badania, karty, protokoły bez błędów."), Z("wyjazdy", "Wyjazdy", "Autokar, hotel, posiłki — świeżość na wyjazdach."), Z("szatnia", "Porządek w szatni", "Dyscyplina i atmosfera.")], pensja: 0.6, wiek: [35, 76], kobiety: 0.08, lawka: "kierownik", rozmowca: "kierownik" },
  { rola: "kitman", nazwa: "Kitman (kierownik sprzętu)", nazwaK: "Kierowniczka sprzętu", ikona: "👕", grupa: "organizacja", opis: "Stroje, korki, piłki, pranie — i rytuały, których nikt nie rusza.", atr: ["sprz", "pran", "log", "szyb", "porz"], kw: ["pomocnik od sprzętu", "magazynier sprzętu", "kierownik magazynu sprzętu", "kitman z doświadczeniem w Ekstraklasie"], zadania: [Z("sprzet", "Sprzęt meczowy", "Komplety, korki na każdą murawę."), Z("wyjazdy", "Wyjazdy", "Nic nie zostaje w szatni rywala.")], pensja: 0.4, wiek: [22, 72], kobiety: 0.15, lawka: "sprzetowy", rozmowca: "kierownik" },
  // ——— skauting ———
  { rola: "szefSkautingu", nazwa: "Szef skautingu", nazwaK: "Szefowa skautingu", ikona: "🔭", grupa: "skauting", opis: "Prowadzi dział skautingu, listę celów i raporty.", atr: ["ocen", "pot", "siec", "ryn", "rap", "zas"], kw: KW_SKAUT, zadania: [Z("polska", "Rynek krajowy", "Kandydaci z polskich lig."), Z("zagranica", "Zagranica", "Kandydaci z zagranicy."), Z("mlodziez", "Młodzież", "Talenty U-19."), Z("rywale", "Obserwacja rywali", "Wsparcie analizy rywala.")], pensja: 0.9, wiek: [32, 64], kobiety: 0.06, rdzen: "skaut", rozmowca: "skaut" },
  { rola: "skaut", nazwa: "Skaut", nazwaK: "Skautka", ikona: "🔎", grupa: "skauting", opis: "Jeździ na mecze, pisze raporty.", atr: ["ocen", "pot", "siec", "ryn", "rap", "zas"], kw: KW_SKAUT, zadania: [Z("region", "Region", "Mecze w województwie."), Z("polska", "Rynek krajowy", "Kandydaci z polskich lig."), Z("zagranica", "Zagranica", "Kandydaci z zagranicy."), Z("mlodziez", "Młodzież", "Talenty U-19."), Z("rywale", "Obserwacja rywali", "Wsparcie analizy rywala.")], pensja: 0.5, wiek: [24, 70], kobiety: 0.08, rozmowca: "skaut" },
  // ——— klub i obiekt ———
  { rola: "dyrektorSportowy", nazwa: "Dyrektor sportowy", nazwaK: "Dyrektorka sportowa", ikona: "🗂", grupa: "klub", opis: "Transfery, kontrakty, strategia — pomost między trenerem a zarządem.", atr: ["neg", "siec", "ocen", "plan", "zarz", "ryn"], kw: ["działacz z doświadczeniem", "menedżer sportu (studia)", "certyfikat UEFA z zarządzania w piłce", "dyrektor sportowy z sukcesami"], zadania: [Z("transfery", "Transfery", "Lepsze warunki w negocjacjach."), Z("kontrakty", "Przedłużenia", "Pilnuje wygasających umów."), Z("akademia", "Akademia", "Ścieżka z akademii do pierwszej drużyny.")], pensja: 1.4, wiek: [34, 62], kobiety: 0.08, rozmowca: "prezes" },
  { rola: "koordynatorAkademii", nazwa: "Koordynator akademii", nazwaK: "Koordynatorka akademii", ikona: "🌱", grupa: "klub", opis: "Szef szkolenia młodzieży — nabory, trenerzy grup, szkoły.", atr: ["szk", "tal", "org", "szkoly", "met"], kw: ["trener z UEFA C", "UEFA B", "UEFA A", "UEFA Elite Youth A"], zadania: [Z("nabor", "Nabory", "Więcej talentów z okolicy."), Z("szkolenie", "Szkolenie", "Lepszy rozwój juniorów."), Z("szkoly", "Szkoły i SMS", "Współpraca ze szkołami.")], pensja: 0.8, wiek: [30, 62], kobiety: 0.12, rozmowca: "asystent", trener: true },
  { rola: "greenkeeper", nazwa: "Greenkeeper (kierownik obiektu)", nazwaK: "Kierowniczka obiektu", ikona: "🌾", grupa: "klub", opis: "Murawa, maszyny, zima — boisko to jego świętość.", atr: ["mur", "masz", "zima", "wod", "osz"], kw: ["gospodarz obiektu (samouk)", "kurs pielęgnacji muraw", "technik ogrodnik — greenkeeper", "head greenkeeper (murawy hybrydowe)"], zadania: [Z("murawa", "Główna płyta", "Lepsza murawa meczowa."), Z("treningowe", "Boiska treningowe", "Mniej odwołanych zajęć."), Z("zima", "Zima", "Odśnieżanie i plandeki przed meczem.")], pensja: 0.5, wiek: [28, 72], kobiety: 0.05, rozmowca: "kierownik" },
  { rola: "slo", nazwa: "Oficer łącznikowy ds. kibiców (SLO)", nazwaK: "Oficer łącznikowa ds. kibiców (SLO)", ikona: "📣", grupa: "klub", opis: "Most między klubem a trybuną — dialog, wyjazdy, oprawy.", atr: ["kom", "deesk", "zauf", "wyj", "dok"], kw: ["wolontariusz z trybuny", "SLO po szkoleniu PZPN", "SLO z certyfikatem (szkolenie europejskie)", "SLO z doświadczeniem w pucharach"], zadania: [Z("dialog", "Dialog z kibicami", "Spokojniejsza trybuna."), Z("wyjazdy", "Wyjazdy", "Bilety i przejazdy kibiców."), Z("oprawy", "Oprawy", "Uzgadnianie opraw z policją i ochroną.")], pensja: 0.35, wiek: [24, 60], kobiety: 0.15, rozmowca: "kibic" },
  { rola: "bezpieczenstwo", nazwa: "Kierownik ds. bezpieczeństwa", nazwaK: "Kierowniczka ds. bezpieczeństwa", ikona: "🛡", grupa: "klub", opis: "Plan imprezy masowej, stewardzi, policja.", atr: ["plan", "pol", "stew", "prze", "kryz"], kw: ["porządkowy z kursem", "kierownik ds. bezpieczeństwa (szkolenie ustawowe)", "były oficer policji", "kierownik z doświadczeniem w meczach podwyższonego ryzyka"], zadania: [Z("mecze", "Mecze u siebie", "Mniej kar za incydenty."), Z("wyjazdy", "Wyjazdy", "Współpraca z gospodarzem."), Z("stewardzi", "Szkolenie stewardów", "Lepsza obsługa trybun.")], pensja: 0.55, wiek: [32, 66], kobiety: 0.06, rozmowca: "kierownik" },
  { rola: "rzecznik", nazwa: "Rzecznik prasowy", nazwaK: "Rzeczniczka prasowa", ikona: "🎙", grupa: "klub", opis: "Media, konferencje, komunikaty i kryzysy.", atr: ["med", "soc", "kryz", "konf", "pis"], kw: ["kibic prowadzący media klubu", "dziennikarz lokalny (dorywczo)", "rzecznik prasowy (studia dziennikarskie)", "szef komunikacji"], zadania: [Z("media", "Media", "Lepsze relacje z dziennikarzami."), Z("social", "Media społecznościowe", "Więcej kibiców w sieci."), Z("kryzys", "Kryzysy", "Gaszenie pożarów.")], pensja: 0.6, wiek: [22, 52], kobiety: 0.45, rozmowca: "dziennikarz" },
  { rola: "dao", nazwa: "Pełnomocnik ds. osób z niepełnosprawnościami", nazwaK: "Pełnomocniczka ds. osób z niepełnosprawnościami", ikona: "♿", grupa: "klub", opis: "Dostępność stadionu, miejsca i audiodeskrypcja.", atr: ["dost", "kom", "org"], kw: ["wolontariusz", "pełnomocnik ds. dostępności (szkolenie)", "pełnomocnik ds. dostępności (szkolenie europejskie)"], zadania: [Z("dostepnosc", "Dostępność", "Miejsca, toalety, audiodeskrypcja.")], pensja: 0.2, wiek: [24, 64], kobiety: 0.5, rozmowca: "kierownik" },
];

export const DEF: Record<RolaPersonelu, DefRoli> = Object.fromEntries(ROLE.map((r) => [r.rola, r])) as Record<RolaPersonelu, DefRoli>;
export const nazwaRoli = (r: RolaPersonelu, plec: "M" | "K" = "M") => (plec === "K" ? DEF[r].nazwaK : DEF[r].nazwa);
export const NAZWA_GRUPY: Record<GrupaPersonelu, string> = { trenerzy: "Trenerzy", medyczni: "Sztab medyczny i odnowa", organizacja: "Organizacja drużyny", skauting: "Skauting", klub: "Klub i obiekt" };
/** RolaSztabu (etat w Klub.sztab) → rola personelu. Skaut w Klub.sztab to główny skaut = szef skautingu. */
export const Z_RDZENIA: Record<RolaSztabu, RolaPersonelu> = { asystent: "asystent", bramkarzy: "bramkarzy", fizjo: "fizjo", kondycja: "kondycja", analityk: "analityk", skaut: "szefSkautingu" };
/** Nazwa kwalifikacji osoby. */
export const nazwaKw = (r: RolaPersonelu, kw: number) => DEF[r].kw[Math.max(0, Math.min(DEF[r].kw.length - 1, kw))];
/** Licencja trenerska z drabiny trenerów (dla porównań z wymaganiami: C/B/A/PRO). */
export function licencjaZKw(r: RolaPersonelu, kw: number): "brak" | "GC" | "C" | "B" | "A" | "PRO" {
  if (r === "koordynatorAkademii") return (["C", "B", "A", "A"] as const)[Math.min(3, kw)];
  if (!DEF[r].trener || DEF[r].kw !== KW_TRENER) return "brak";
  return (["brak", "GC", "C", "B", "A", "PRO"] as const)[Math.min(5, kw)];
}
