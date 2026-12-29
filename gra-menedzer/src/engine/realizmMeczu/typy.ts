// Typy modułu „Realizm meczu i transmisji” (engine/realizmMeczu) — oprawa wg szczebla, pogoda w symulacji na żywo,
// ławka i sztab (kartki), zachowanie sędziów i asystentów, analiza po meczu (heatmapy, mapa strzałów xG, przebieg xG),
// skróty meczu. Wszystkie pola w MeczLive/StanGry są OPCJONALNE — stare zapisy działają bez migracji.
import type { Szczebel } from "../obsadaSedziowska";
import type { Medium } from "../generatorTransmisji/typy";
import type { PunktAkcji } from "../meczNaZywo";

/** Poziom oprawy telewizyjnej / medialnej meczu. */
export type PoziomGrafiki = "pelna" | "regionalna" | "stream" | "amatorska" | "brak";

/** Profil oprawy meczu wg szczebla (i obiektu gospodarza). */
export interface OprawaSzczebla {
  szczebel: Szczebel;
  /** wymiary boiska w metrach (dł. × szer.) */
  boisko: { dl: number; szer: number; nawierzchnia: "naturalna" | "podgrzewana" | "sztuczna"; opis: string };
  trybuny: { rodzaj: "stadion" | "trybuna_glowna" | "lawki" | "brak"; opis: string; zadaszenie: boolean };
  /** opis publiczności (kilkudziesięciu przy barierce… komplet) */
  widownia: string;
  medium: Medium;
  grafika: PoziomGrafiki;
  /** liczba kamer realizacji (0 — brak; 1 — telefon/stream z jednej kamery) */
  kamery: number;
  var: boolean; avar: boolean; techniczny: boolean;
  /** asystenci związkowi / klubowi (gdy kolegium deleguje tylko sędziego głównego) */
  asystenci: "zwiazkowi" | "klubowi";
  /** kto deleguje obsadę */
  deleguje: string;
  delegat: boolean; obserwator: boolean;
  /** tablica wyników na obiekcie */
  tablica: "telebim" | "elektroniczna" | "reczna" | "brak";
  /** tablica zmian: elektroniczna (sędzia techniczny), ręczna (kierownik), brak (sędzia sygnalizuje) */
  tablicaZmian: "elektroniczna" | "reczna" | "brak";
  spiker: boolean; podajacy: number; fotoreporterzy: number;
  lawki: string; szatnie: string; protokol: string;
  oswietlenie: boolean;
  /** krótkie linijki do relacji przed meczem (bez źródeł) */
  linie: string[];
}

/** Pogoda w meczu na żywo — z generatora pogody (ta sama, co w prognozie, 3D i wyniku). */
export interface PogodaLive {
  kod: string; nazwa: string; temp?: number;
  /** mnożnik goli (Pogoda.gole) i atutu gospodarza (Pogoda.atut) — jak w zwykłej symulacji kolejki */
  gole: number; atut: number;
  /** 2.1.21: mnożnik ryzyka urazu od stanu boiska (Pogoda.kontuzje) — jak `boisko` w zagrajMecz */
  kontuzje?: number;
  /** wiatr: kto gra Z WIATREM w 1. połowie (w 2. — odwrotnie), siła 0..1 */
  wiatr?: { zWiatrem1: "dom" | "gosc"; sila: number };
  /** piłka zimowa — nazwa do relacji (tylko gdy sędzia zarządził grę piłką zimową) */
  pilkaZimowa?: string;
  /** decyzja sędziego o piłce zimowej (pilkaRozgrywek/zima — jedna dla silnika, sceny 3D i obu karier); brak: stary zapis */
  zimowa?: boolean;
  /** powód decyzji (PowodPilkiZimowej) */
  zimowaPowod?: string;
}

export interface KartkaSztabu { min: number; klubId: string; kto: string; typ: "upomnienie" | "zolta" | "czerwona"; powod: string; /** łatka 1.17: czerwona po dwóch żółtych (RD art. 62 § 1 — 1 mecz) */ dwieZolte?: boolean }

/** Stan modułu w MeczLive.realizm (przeżywa zapis/wznowienie meczu w localStorage). */
export interface StanRealizmu {
  wersja: 1;
  pogoda?: PogodaLive;
  /** wydarzenia już opisane (każde raz) */
  uzyte: string[];
  kartkiSztabu: KartkaSztabu[];
  /** trener gracza na trybunach (czerwona kartka w meczu albo kara zakazu ławki) */
  trenerNaTrybunach?: "kara" | "czerwona";
  /** minuty i wykonawcy strzałów (równolegle do m.staty.strzaly) */
  strzalyMin: number[]; strzalyKto: (string | null)[];
  /** liczniki z poprzedniej minuty (wykrywanie nowych zdarzeń) */
  wid: { spalone: [number, number]; zmiany: number; kartki: number; gole: number };
  /** licznik wpisów pogodowych / ławki (limit, żeby nie zagłuszyć relacji) */
  ilePogody: number; ileLawki: number; ileSedziow: number;
}

/** Jeden strzał w analizie po meczu. */
export interface StrzalAnalizy { x: number; y: number; xg: number; gol: boolean; strona: "dom" | "gosc"; min: number; kto?: string | null }

/** Jeden moment skrótu meczu. */
export interface MomentSkrotu {
  min: string; typ: "gol" | "karny" | "czerwona" | "slupek" | "obrona" | "okazja" | "var";
  tytul: string; tekst: string; waga: number; strona?: "dom" | "gosc";
  /** tor piłki (współrzędne boiska 0–100) do odtworzenia 2D/3D */
  sek?: PunktAkcji[];
}

/** Kompaktowa analiza meczu zapisywana w stanie gry (ostatnie mecze gracza). */
export interface AnalizaMeczu {
  wersja: 1;
  sezon: number; kolejka: number; dom: string; gosc: string; gd: number; gg: number; nazwa?: string;
  /** heatmapy drużyn: siatka 12×8 (wiersze od y=0) */
  cieplo: { dom: number[]; gosc: number[] };
  /** heatmapy zawodników: siatka 6×4 (kompaktowo), klucz = id zawodnika */
  cieploZaw: Record<string, number[]>;
  strzaly: StrzalAnalizy[];
  xg: [number, number];
  /** P48: strefy strat piłki i xG z okresami (statystykiMeczu/strefy — ten sam generator co przerwa; stare zapisy — brak) */
  strefy?: import("../statystykiMeczu/strefy").AnalizaStref;
  skroty: MomentSkrotu[];
  kartkiSztabu?: KartkaSztabu[];
  /** sumy kontaktów z piłką (top zawodnicy) */
  kontakty: Record<string, number>;
  /** kto zagrał (do podziału heatmap zawodników na drużyny) */
  zagrali?: { dom: string[]; gosc: string[] };
  pogoda?: string; oprawa?: string;
}
