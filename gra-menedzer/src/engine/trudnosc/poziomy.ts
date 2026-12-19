// Poziomy trudności kariery (#1159) — definicje i parametry. Moduł BEZ importów silnika (tylko typy) — można go wołać
// z dowolnego miejsca (księga finansów, urazy, skauting, transfery) bez cykli importów.
//
// Zasada: trudność zmienia ŚRODOWISKO pracy trenera (pieniądze, cierpliwość zarządu i kibiców, media, spryt klubów AI na
// rynku i w doborze taktyki, wiedzę skautów, urazy, podpowiedzi asystenta, tolerancję zarządu przy licencji, oferty pracy),
// a NIE wynik meczu: silnik meczu jest uczciwy — żadnych dodatków do atrybutów ani siły drużyn (dawny `bonusTrudnosci`
// dodawał/odejmował siłę Twojej drużynie — usunięty). Regulaminy PZPN/ZPN/UEFA działają tak samo na każdym poziomie
// (licencje, kary dyscyplinarne, okna, limity) — różni się tylko reakcja ludzi wokół klubu i terminy wewnętrzne zarządu.
//
// Historia: system wszedł w commicie e7fa197 (4 poziomy: latwy/normalny/trudny/legendarny, ukryty w panelu „Osiągnięcia”
// w zakładce Więcej, pola `budzet` i `cierpliwosc` nigdy nie były podpięte). Stary klucz „normalny” = dzisiejszy „sredni”.
import type { StanGry } from "../types";

export type PoziomTrudnosci = "latwy" | "sredni" | "trudny" | "bardzoTrudny" | "legendarny";
export const POZIOMY: PoziomTrudnosci[] = ["latwy", "sredni", "trudny", "bardzoTrudny", "legendarny"];
/** 0 = Łatwy … 4 = Legendarny. */
export const rangaPoziomu = (p: PoziomTrudnosci) => POZIOMY.indexOf(p);

/** Parametry poziomu. Mnożniki „1” = Średni (realia polskiej piłki bez taryfy ulgowej). */
export interface ParametryTrudnosci {
  // ——— pieniądze ———
  budzetStart: number;      // kasa klubu na start kariery (×); dług w trybie „Ratuj klub” — odwrotnie
  wplywy: number;           // wpływy od sponsorów i dotacje samorządu dla klubu gracza (×)
  // ——— zarząd ———
  zarzadKary: number;       // spadki zaufania zarządu (× — wszystkie źródła: wyniki, finanse, licencja, ultimatum)
  zarzadNagrody: number;    // wzrosty zaufania zarządu (×)
  oczekiwania: number;      // przesunięcie „zasłużonego” zaufania z miejsca w tabeli (pkt) — wyższe oczekiwania = mniej
  progZwolnienia: number;   // zwolnienie w trakcie sezonu, gdy zaufanie ≤ próg
  odKolejki: number;        // … ale nie wcześniej niż po tej części sezonu (0–1)
  progZwolnieniaKoniec: number; // ocena po sezonie: zwolnienie przy zaufaniu ≤ próg
  celZarzadu: -1 | 0 | 1 | 2; // −1 cel o stopień niżej, 1 wyżej (gdy klub w górnej połowie rankingu), 2 zawsze wyżej
  ultimatumPoSerii: number; // prezes stawia ultimatum po tylu porażkach z rzędu
  // ——— kibice i media ———
  kibiceKary: number; kibiceNagrody: number;
  media: number;            // szansa „presji medialnej” po porażce / serii (0–1)
  pamiecKibicow: number;    // ile sezonów kibice pamiętają bolesne porażki (0 = wybaczają od razu)
  // ——— rynek transferowy (spryt klubów AI) ———
  cenaAI: number;           // ile żąda klub sprzedający (×)
  progKontry: number;       // poniżej tego ułamka żądania klub AI od razu odrzuca (zamiast kontroferty)
  rundyKlubu: number;       // ile rund negocjacji z klubem
  konkurencja: number;      // szansa, że inny klub wejdzie do licytacji / podkupi
  ofertyAI: number;         // ile klub AI oferuje za Twoich zawodników (× — sprytniejsi kupcy dają mniej)
  zawRundy: number;         // cierpliwość zawodnika/agenta (rundy)
  zawProg: number;          // poniżej tej oceny propozycji zawodnik zrywa rozmowy
  zawZadania: number;       // żądania płacowe zawodników (×)
  // ——— taktyka rywali i wiedza ———
  kontraTaktyczna: number;  // szansa, że trener AI dobierze ustawienie pod Twoje (ze swojego repertuaru)
  bystrosc: number;         // trafność i szybkość reakcji trenera AI w meczu (generatorTaktyki/silnikSymulacja)
  mglaSkautow: number;      // szerokość widełek raportów skautów (×)
  podpowiedzi: 0 | 1 | 2;   // asystent: 2 — przypomina o licencji, kontraktach, zmęczeniu; 1 — o najważniejszym; 0 — milczy
  // ——— zdrowie ———
  urazyDni: number;         // długość przerw (×)
  urazyCiezkie: number;     // waga ciężkich urazów w losowaniu (×)
  regeneracja: number;      // dodatek do tygodniowej regeneracji kondycji (pkt)
  przeciazenie: number;     // szansa urazu z przeciążenia (×)
  // ——— kariera trenera ———
  ofertyPracy: number;      // szansa i liczba ofert pracy (×)
  licencjaTolerancja: number; // zarząd przy problemach licencyjnych: dodatkowa kara zaufania (pkt) przy odmowie licencji
  // ——— zasady specjalne ———
  jedenZapisMozliwy: boolean; // tryb „jeden zapis” (bez wczytywania wcześniejszych zapisów) do wyboru
}

export interface OpisPoziomu { nazwa: string; krotko: string; opis: string; ikona: string; kolor: string; gwiazdki: number; dla: string }

export const OPISY: Record<PoziomTrudnosci, OpisPoziomu> = {
  latwy: { nazwa: "Łatwy", ikona: "serce", kolor: "#3fd47f", gwiazdki: 1, dla: "Na start i dla relaksu",
    krotko: "Cierpliwy zarząd, mecenas z gminy, wyrozumiali kibice.",
    opis: "Klub ma więcej pieniędzy, a gmina i lokalny mecenas chętniej dokładają. Zarząd wybacza wpadki, kibice dają czas, media piszą łagodnie. Kluby AI nie kombinują przy transferach, a trenerzy rywali grają swoje. Skauci mylą się rzadziej, urazy są krótsze, a asystent przypomina o wszystkim (licencja, kontrakty, zmęczenie)." },
  sredni: { nazwa: "Średni", ikona: "pilka", kolor: "#5aa9ff", gwiazdki: 2, dla: "Realia polskiej piłki",
    krotko: "Realia polskiej piłki bez taryfy ulgowej.",
    opis: "Tak, jak jest naprawdę: zarząd rozlicza z celu, kibice z wyników, a media z serii porażek. Rywale czasem dobierają ustawienie pod Ciebie, kluby targują się o każdy grosz, a skaut widzi tyle, ile zdążył obejrzeć." },
  trudny: { nazwa: "Trudny", ikona: "tarcza", kolor: "#ffb547", gwiazdki: 3, dla: "Dla doświadczonych",
    krotko: "Mniej pieniędzy, wymagający zarząd, sprytni rywale.",
    opis: "Budżet skromniejszy, sponsorzy i samorząd ostrożni. Zarząd szybciej traci cierpliwość, media rozliczają każdą porażkę, kibice gwiżdżą. Kluby AI żądają więcej i chętniej podkupują, trenerzy rywali częściej przygotowują się pod Twoje ustawienie. Raporty skautów są mniej dokładne." },
  bardzoTrudny: { nazwa: "Bardzo trudny", ikona: "ogien", kolor: "#ff7a45", gwiazdki: 4, dla: "Dla weteranów",
    krotko: "Ambitne cele, krótka smycz zarządu, twardy rynek.",
    opis: "Zarząd stawia poprzeczkę wyżej niż wynika z siły kadry i zwalnia przy dłuższym kryzysie także jesienią. Kibice długo pamiętają klęski, media wypominają porażki. Agenci i zawodnicy są niecierpliwi, klub sprzedający rzadko schodzi z ceny, a asystent przypomina tylko o najważniejszym." },
  legendarny: { nazwa: "Legendarny", ikona: "korona", kolor: "#e5303f", gwiazdki: 5, dla: "Dla mistrzów",
    krotko: "Wszystko pod górkę. Zarząd z klasy B chce awansu w 1. sezonie.",
    opis: "Każdy punkt trzeba wyszarpać poza boiskiem: najmniejszy budżet, cel zawsze o stopień wyżej (w najniższej klasie — awans w pierwszym sezonie), ultimatum po trzech porażkach, kibice pamiętają klęski latami, media nie odpuszczają. Rywale prawie zawsze grają pod Ciebie, rynek jest bezlitosny, skauci często się mylą, asystent milczy. Opcjonalnie: tryb „jeden zapis” — bez wczytywania wcześniejszych zapisów." },
};

/** 2.1.12: opis poziomu dla kariery zawodnika — te same kafle, ale bez „zarządu z klasy B” (zawodnik nie odpowiada za cel klubu).
 *  Trudność w karierze zawodnika: trener (cierpliwość do formy), urazy, media i kibice, rozmowy kontraktowe i oferty. */
export const OPISY_ZAWODNIKA: Record<PoziomTrudnosci, Pick<OpisPoziomu, "krotko" | "opis">> = {
  latwy: { krotko: "Cierpliwy trener, krótkie urazy, życzliwe media.",
    opis: "Trener daje szansę mimo słabszych meczów, urazy goją się szybciej, media i kibice piszą łagodnie, a kluby chętniej rozmawiają o kontrakcie." },
  sredni: { krotko: "Realia polskiej piłki: o miejsce w składzie walczysz formą.",
    opis: "Tak, jak jest naprawdę: trener stawia na formę, urazy trwają tyle, ile powinny, media rozliczają słabsze mecze, a kontrakt trzeba wywalczyć." },
  trudny: { krotko: "Wymagający trener, ostrzejsza konkurencja, twardsze negocjacje.",
    opis: "Trener szybciej sadza na ławce po słabym meczu, urazy są dłuższe, media i kibice surowsi, kluby dają skromniejsze oferty." },
  bardzoTrudny: { krotko: "Krótka smycz trenera, długie urazy, twardy rynek.",
    opis: "O każdą minutę trzeba walczyć: trener nie wybacza serii słabych meczów, urazy wyłączają na dłużej, agenci i kluby targują się do końca." },
  legendarny: { krotko: "Wszystko pod górkę — każda minuta i każdy kontrakt wywalczony.",
    opis: "Najsurowszy trener, najdłuższe urazy, media wypominają każdą wpadkę, a kluby proponują najmniej. Kariera od juniora do reprezentacji tylko dla najwytrwalszych." },
};
/** Opis poziomu dla danej kariery (menedżer — OPISY, zawodnik — OPISY_ZAWODNIKA). Jedno źródło dla kafli wyboru i panelu. */
export function opisPoziomu(p: PoziomTrudnosci, kariera: "menedzer" | "zawodnik" = "menedzer"): OpisPoziomu {
  return kariera === "zawodnik" ? { ...OPISY[p], ...OPISY_ZAWODNIKA[p] } : OPISY[p];
}

export const PARAMETRY: Record<PoziomTrudnosci, ParametryTrudnosci> = {
  latwy: {
    budzetStart: 1.35, wplywy: 1.12, zarzadKary: 0.6, zarzadNagrody: 1.25, oczekiwania: 8, progZwolnienia: 3, odKolejki: 0.65, progZwolnieniaKoniec: 2, celZarzadu: -1, ultimatumPoSerii: 7,
    kibiceKary: 0.65, kibiceNagrody: 1.2, media: 0.04, pamiecKibicow: 0,
    cenaAI: 0.9, progKontry: 0.74, rundyKlubu: 5, konkurencja: 0.05, ofertyAI: 1.08, zawRundy: 4, zawProg: 0.82, zawZadania: 0.95,
    kontraTaktyczna: 0, bystrosc: 0.8, mglaSkautow: 0.7, podpowiedzi: 2,
    urazyDni: 0.8, urazyCiezkie: 0.6, regeneracja: 2, przeciazenie: 0.6,
    ofertyPracy: 1.4, licencjaTolerancja: 0, jedenZapisMozliwy: false,
  },
  sredni: {
    budzetStart: 1, wplywy: 1, zarzadKary: 1, zarzadNagrody: 1, oczekiwania: 0, progZwolnienia: 8, odKolejki: 0.55, progZwolnieniaKoniec: 5, celZarzadu: 0, ultimatumPoSerii: 5,
    kibiceKary: 1, kibiceNagrody: 1, media: 0.15, pamiecKibicow: 1,
    cenaAI: 1, progKontry: 0.8, rundyKlubu: 4, konkurencja: 0.12, ofertyAI: 1, zawRundy: 3, zawProg: 0.85, zawZadania: 1,
    kontraTaktyczna: 0.3, bystrosc: 1, mglaSkautow: 1, podpowiedzi: 1,
    urazyDni: 1, urazyCiezkie: 1, regeneracja: 0, przeciazenie: 1,
    ofertyPracy: 1, licencjaTolerancja: 0, jedenZapisMozliwy: false,
  },
  trudny: {
    budzetStart: 0.85, wplywy: 0.95, zarzadKary: 1.2, zarzadNagrody: 0.92, oczekiwania: -4, progZwolnienia: 12, odKolejki: 0.45, progZwolnieniaKoniec: 9, celZarzadu: 0, ultimatumPoSerii: 4,
    kibiceKary: 1.15, kibiceNagrody: 0.95, media: 0.3, pamiecKibicow: 1,
    cenaAI: 1.07, progKontry: 0.84, rundyKlubu: 3, konkurencja: 0.18, ofertyAI: 0.95, zawRundy: 3, zawProg: 0.87, zawZadania: 1.04,
    kontraTaktyczna: 0.55, bystrosc: 1.15, mglaSkautow: 1.2, podpowiedzi: 1,
    urazyDni: 1.08, urazyCiezkie: 1.15, regeneracja: -0.5, przeciazenie: 1.2,
    ofertyPracy: 0.8, licencjaTolerancja: 3, jedenZapisMozliwy: false,
  },
  bardzoTrudny: {
    budzetStart: 0.72, wplywy: 0.9, zarzadKary: 1.4, zarzadNagrody: 0.85, oczekiwania: -8, progZwolnienia: 16, odKolejki: 0.4, progZwolnieniaKoniec: 13, celZarzadu: 1, ultimatumPoSerii: 4,
    kibiceKary: 1.3, kibiceNagrody: 0.9, media: 0.45, pamiecKibicow: 2,
    cenaAI: 1.14, progKontry: 0.87, rundyKlubu: 3, konkurencja: 0.24, ofertyAI: 0.9, zawRundy: 2, zawProg: 0.89, zawZadania: 1.08,
    kontraTaktyczna: 0.75, bystrosc: 1.25, mglaSkautow: 1.4, podpowiedzi: 1,
    urazyDni: 1.15, urazyCiezkie: 1.3, regeneracja: -1, przeciazenie: 1.35,
    ofertyPracy: 0.6, licencjaTolerancja: 6, jedenZapisMozliwy: false,
  },
  legendarny: {
    budzetStart: 0.6, wplywy: 0.85, zarzadKary: 1.65, zarzadNagrody: 0.75, oczekiwania: -12, progZwolnienia: 20, odKolejki: 0.33, progZwolnieniaKoniec: 18, celZarzadu: 2, ultimatumPoSerii: 3,
    kibiceKary: 1.5, kibiceNagrody: 0.8, media: 0.6, pamiecKibicow: 3,
    cenaAI: 1.22, progKontry: 0.9, rundyKlubu: 2, konkurencja: 0.3, ofertyAI: 0.85, zawRundy: 2, zawProg: 0.91, zawZadania: 1.12,
    kontraTaktyczna: 0.9, bystrosc: 1.35, mglaSkautow: 1.65, podpowiedzi: 0,
    urazyDni: 1.22, urazyCiezkie: 1.45, regeneracja: -1.5, przeciazenie: 1.5,
    ofertyPracy: 0.45, licencjaTolerancja: 10, jedenZapisMozliwy: true,
  },
};

/** Klucz z zapisu (także dawny „normalny”, literówki, brak) → poziom. */
export function normalizujPoziom(v: unknown): PoziomTrudnosci {
  if (v === "normalny" || v === "sredni" || v == null || v === "") return "sredni";
  if (v === "bardzo_trudny" || v === "bardzotrudny") return "bardzoTrudny";
  return (POZIOMY as string[]).includes(v as string) ? (v as PoziomTrudnosci) : "sredni";
}
/** Poziom trudności bieżącego menedżera (w hot-seat pole `trudnosc` jest w profilu każdego gracza). */
export const poziomTrudnosci = (s: StanGry): PoziomTrudnosci => normalizujPoziom(s.trudnosc);
export const parametryTrudnosci = (s: StanGry): ParametryTrudnosci => PARAMETRY[poziomTrudnosci(s)];
export const nazwaPoziomu = (p: PoziomTrudnosci | string) => OPISY[normalizujPoziom(p)].nazwa;

/** Tabela różnic do ekranu wyboru (wiersze: etykieta + wartość dla każdego poziomu). */
export function tabelaRoznic(): { etykieta: string; wartosci: string[] }[] {
  const proc = (x: number) => (x === 1 ? "—" : `${x > 1 ? "+" : "−"}${Math.round(Math.abs(x - 1) * 100)}%`);
  const slowo = (x: number, t: [string, string, string, string, string]) => t[Math.max(0, Math.min(4, x))];
  const P = POZIOMY.map((p) => PARAMETRY[p]);
  return [
    { etykieta: "Budżet na start", wartosci: P.map((p) => proc(p.budzetStart)) },
    { etykieta: "Sponsorzy i gmina", wartosci: P.map((p) => proc(p.wplywy)) },
    { etykieta: "Cierpliwość zarządu", wartosci: P.map((_, i) => slowo(i, ["anielska", "zwykła", "krótka", "bardzo krótka", "żadna"])) },
    { etykieta: "Cel sezonu", wartosci: P.map((p) => (p.celZarzadu < 0 ? "niższy" : p.celZarzadu === 0 ? "wg kadry" : p.celZarzadu === 1 ? "ambitny" : "zawsze wyżej")) },
    { etykieta: "Próg zwolnienia", wartosci: P.map((p) => `${p.progZwolnienia}%`) },
    { etykieta: "Kibice", wartosci: P.map((_, i) => slowo(i, ["wyrozumiali", "wymagający", "krytyczni", "pamiętliwi", "bezlitośni"])) },
    { etykieta: "Presja mediów", wartosci: P.map((_, i) => slowo(i, ["łagodna", "zwykła", "duża", "bardzo duża", "nieustanna"])) },
    { etykieta: "Ceny klubów AI", wartosci: P.map((p) => proc(p.cenaAI)) },
    { etykieta: "Konkurencja o zawodnika", wartosci: P.map((p) => `${Math.round(p.konkurencja * 100)}%`) },
    { etykieta: "Cierpliwość agentów", wartosci: P.map((p) => `${p.zawRundy} ${p.zawRundy >= 5 ? "rund" : p.zawRundy >= 2 ? "rundy" : "runda"}`) },
    { etykieta: "Rywale grają pod Ciebie", wartosci: P.map((p) => `${Math.round(p.kontraTaktyczna * 100)}%`) },
    { etykieta: "Widełki skautów", wartosci: P.map((p) => proc(p.mglaSkautow)) },
    { etykieta: "Długość urazów", wartosci: P.map((p) => proc(p.urazyDni)) },
    { etykieta: "Podpowiedzi asystenta", wartosci: P.map((p) => (p.podpowiedzi === 2 ? "wszystkie" : p.podpowiedzi === 1 ? "ważne" : "brak")) },
    { etykieta: "Oferty pracy", wartosci: P.map((p) => proc(p.ofertyPracy)) },
    { etykieta: "Jeden zapis", wartosci: P.map((p) => (p.jedenZapisMozliwy ? "do wyboru" : "—")) },
  ];
}
