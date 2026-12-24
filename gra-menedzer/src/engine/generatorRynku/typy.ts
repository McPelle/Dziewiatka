// Typy generatora rynku transferowego (stan zapisywany w s.rynekGen — zwięźle, krótkie klucze, bo zapis gry ma być mały).

/** Oferta jednego klubu w licytacji (kwota + klauzule). */
export interface OfertaLic {
  k: string;          // klubId oferenta (albo "" dla klubu zagranicznego)
  zg?: string;        // klub zagraniczny (opis do wyświetlenia), gdy k === ""
  kw: number;         // kwota odstępnego (zł)
  ods?: number;       // % od następnego transferu dla sprzedającego (sell-on)
  bon?: number;       // bonus warunkowy (zł)
  bw?: "mecze" | "awans"; // warunek bonusu
  raty?: number;      // liczba rat (sezony)
  dz: number;         // dzień złożenia
}

/** Licytacja (kilka klubów zabiega o jednego zawodnika). Faza „sondaż” poprzedza oferty — z niej biorą się prawdziwe plotki. */
export interface Licytacja {
  id: string;
  z: string;          // id zawodnika
  sprz: string;       // klubId sprzedającego
  start: number;      // dzień rozpoczęcia
  rozstrz: number;    // dzień rozstrzygnięcia
  kl: string[];       // zainteresowane kluby (klubId; "" = zagraniczny)
  zg?: string;        // opis zainteresowanego klubu zagranicznego
  of: OfertaLic[];
  faza: "sondaz" | "oferty" | "koniec";
  wyn?: string;       // klubId zwycięzcy / „zostaje” / „zagr”
  gr?: boolean;       // licytacja o zawodnika gracza (oferty idą do s.oferty)
}

/** Plotka transferowa (prawdziwa — z licytacji/odejścia; fałszywa — od agenta albo z „przecieku” mediów). */
export interface Plotka {
  id: string;
  d: number;          // dzień gry
  s: number;          // sezon
  z: string;          // id zawodnika
  t: string;          // tekst (gotowy, odmieniony)
  zr: string;         // źródło (wymyślone medium / „z otoczenia agenta”)
  p: boolean;         // prawdziwa?
  lic?: string;       // id licytacji (prawdziwe)
  st?: "potw" | "dem"; // potwierdzona / zdementowana / brak = otwarta
  moj?: boolean;      // dotyczy zawodnika gracza
  w?: number;         // waga/wiarygodność 1–5 (gwiazdki w UI)
}

/** Bonus z umowy transferowej, wypłacany po spełnieniu warunku. */
export interface BonusTransferu {
  z: string;          // zawodnik
  dla: string;        // klubId beneficjenta (sprzedający)
  pl: string;         // klubId płacącego (kupujący)
  kw: number;
  war: "mecze" | "awans";
  prog?: number;      // próg występów
  pz: number;         // poziom kupującego w chwili transferu (warunek awansu)
  do: number;         // ostatni sezon, w którym bonus może wpaść
}

/** Wyjazd za granicę / przyjazd z zagranicy (krótki wpis do kroniki rynku). */
export interface RuchZagr {
  z: string; n: string; od: string; do: string; kraj: string; s: number; kw: number; t: "wyjazd" | "przyjazd" | "emigracja" | "powrot";
  /** Wyjazd: kluby gry, które szkoliły zawodnika w wieku 12–23 lat, i ich udział (% kwoty) w wkładzie solidarnościowym
   *  FIFA (RSTP zał. 5) przy jego DALSZYCH transferach międzynarodowych — liczone raz, w chwili wyjazdu. */
  sol?: [string, number][];
  /** Wiek zawodnika w chwili wyjazdu (dalsze transfery za granicą). */
  w?: number;
  /** Wyjazd: klauzula sell-on klubu gry, który sprzedał zawodnika za granicę — [id klubu, % kwoty]; wypłacana przy
   *  pierwszym dalszym transferze (jednorazowa, jak Zawodnik.odsprzedaz). */
  ods?: [string, number];
  /** Ostatni dalszy transfer za granicą: sezon i kwota (zł). */
  dal?: { s: number; kw: number };
}

export interface StanRynku {
  w: number;          // wersja stanu (migracje)
  n: number;          // licznik zdarzeń (ziarno)
  lic: Licytacja[];
  pl: Plotka[];
  bon: BonusTransferu[];
  zagr: RuchZagr[];
  wiad: { t: number; g: number; l: number; sw: number }; // budżet wiadomości: tydzień, licznik gracz/liga/świat
  dz?: number;        // ostatni przetworzony dzień
}

export type Osobowosc = "rzetelny" | "szybki" | "twardy" | "przeciaga" | "medialny" | "rodzinny" | "handlarz" | "lokalny";

export interface ProfilAgenta {
  nazwa: string;
  agencja: string;
  woj?: string;               // region działalności (ziarno nazwy agencji)
  os: Osobowosc;
  opis: string;               // krótki opis charakteru
  interes: "zagranica" | "region" | "wyzej" | "pieniadze" | "spokoj"; // czego pilnuje w karierze klientów
  kraj?: string;              // kontakty zagraniczne (gdy interes = zagranica)
  prowizja: number;           // % wartości kontraktu zawodnika (strona zawodnika)
  prowizjaKlub: number;       // % kwoty odstępnego, którego żąda od klubu sprzedającego przy transferze (0 = nie bierze)
  chciwosc: number;           // mnożnik żądań płacowych (1,00–1,14)
  plotkarz: number;           // 0–1: skłonność do puszczania „kontrolowanych przecieków”
}
