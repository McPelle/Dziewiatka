// Typy planu OPRAWY STADIONU (czysty TypeScript, bez three.js): co stoi na obiekcie w dniu meczu wg rozgrywek, szczebla
// i rodzaju meczu — bandy (sekwencja plansz LED / statycznych), tablica centralna rozgrywek, banery, ceremonia wyjścia (łuk,
// postument z piłką, koło środkowe, flagi), ścianka wywiadów, rękaw tunelu, kubiki i dywany 3D.
import type { RodzajBand } from "../reklamyStadionu";

/** Szczebel oprawy — decyduje, ile „ligi” widać na stadionie (realia: podręczniki marketingowe PZPN, regulaminy UEFA). */
export type SzczebelOprawy =
  | "ekstraklasa" | "1liga" | "2liga" | "3liga" | "regionalna" | "lokalna"
  | "pucharPolski" | "pucharPolskiCzysty" | "pucharPolskiFinal" | "superpuchar"
  | "pucharZPN" | "pucharZPNFinal"
  | "uefaEliminacje" | "uefa" | "uefaFinal"
  | "reprezentacja" | "reprezentacjaTurniej" | "reprezentacjaTowarzyski"
  | "sparing";

/** Rodzaj planszy (tablicy reklamowej / grafiki nośnika). */
export type RodzajPlanszy =
  | "rozgrywki"        // emblemat + nazwa rozgrywek na tle identyfikacji
  | "rozgrywkiNazwa"   // sama nazwa rozgrywek (wersaliki) z paskiem akcentu
  | "sponsorTytularny" // znak sponsora tytularnego rozgrywek (Betclic, STS) — tylko tam, gdzie gra już go używa
  | "organizator"      // napis organizatora (UEFA, FIFA, PZPN, ZPN)
  | "kampania"         // RESPECT / FAIR PLAY / kampania społeczna organizatora
  | "flagaPanstwowa";  // flaga reprezentacji gospodarza

export interface OpisPlanszy {
  rodzaj: RodzajPlanszy;
  /** napis główny */ tytul: string;
  /** napis pomocniczy (faza, grupa, organizator) */ podpis?: string;
  tlo: string; tlo2: string; akcent: string; tekst: string;
  /** emblemat rozgrywek do LogoLigi/zrodloLogoLigi (nazwa, poziom) */ logo?: { nazwa: string; poziom?: number } | null;
  /** logo edycji (reprezentacje) — obraz wektorowy */ logoObraz?: { uri: string; prop: number };
  /** znak sponsora tytularnego */ znak?: "Betclic" | "STS";
  /** flaga państwowa: kod FIFA */ kraj?: string;
}

export interface PlanOprawyStadionu {
  /** stały klucz oprawy (zmienia się przy awansie, spadku, zmianie rozgrywek, sponsora) */ klucz: string;
  szczebel: SzczebelOprawy;
  rozgrywki: { klucz: string; rodzaj: string; nazwa: string; krotka: string; znak?: string; organizator: string; poziom: number; uroczystosc: number; paleta: { tlo: string; tlo2: string; akcent: string; akcent2: string; tekst: string } };
  /** mecz w realizacji TV (decyduje o części nośników ligi — np. 2. Liga) */ transmisjaTV: boolean;
  /** stadion „czysty”: bez reklam klubowych (UEFA od play-off, PP od 1/4, Superpuchar, reprezentacja) */ czystyStadion: boolean;
  /** definicje plansz specjalnych (id „§…”) — rysuje je oprawa 3D */ plansze: Record<string, OpisPlanszy>;
  bandy: {
    rodzaj: RodzajBand;
    /** kolejność plansz na bandach: nazwy marek (klub, lokalne, partnerzy) i id plansz specjalnych „§…” */ sekwencja: string[];
    /** udział plansz rozgrywek/organizatora w sekwencji (0–1) */ udzialRozgrywek: number;
    /** w doliczonym czasie LED pokazują rozgrywki (Betclic 1./2. Liga, Ekstraklasa, UEFA) */ doliczonyDlaRozgrywek: boolean;
    /** ile sekund stoi jedna plansza LED */ sekundyPlanszy: number;
    /** marki klubowe na bandach (kontrola testera) */ klubowe: string[];
  };
  /** tablica centralna 6×1 m w pierwszym rzędzie na wysokości linii środkowej (po stronie widocznej w kamerze głównej) */ tablicaCentralna: string | null;
  /** niskie banery 200×35 cm przed pierwszym rzędem band */ jamniki: string[];
  /** kubiki 3D (120 cm) za chorągiewkami narożnymi */ kubiki: { plansza: string; ile: number } | null;
  /** dywany 3D na murawie za linią końcową obok bramek */ camCarpety: { plansza: string; ile: number } | null;
  /** banery: przy wyjściu z tunelu (roll-upy), na barierce (niższe ligi), na płocie za bramką */ banery: { miejsce: "wyjscie" | "barierka" | "zaBramka"; plansza: string }[];
  /** ceremonia: okrągły baner na kole środkowym (niesiony przy wyjściu drużyn) */ kolo: { plansza: string; niesie: number; banery: boolean } | null;
  /** łuk (brama) wejściowa przed tunelem */ luk: { plansza: string; sponsor?: string } | null;
  /** postument z oficjalną piłką przed wyjściem */ postument: { pilka: string; plansza: string } | null;
  /** flagi przy wyjściu (maszty) */ flagi: string[];
  /** ścianka wywiadów flash: plansze/marki w szachownicy */ scianka: { elementy: string[]; neutralna: boolean } | null;
  /** rękaw tunelu w identyfikacji rozgrywek (UEFA, turnieje) */ tunel: { plansza: string } | null;
  /** osłony czół trybun w barwach rozgrywek (UEFA od play-off, turnieje) */ oslonyTrybun: string | null;
  /** nazwa stadionu neutralna (bez sponsora nazwy — UEFA) */ nazwaNeutralna: boolean;
  /** opis dla UI (po polsku, bez źródeł) */ opisRozgrywek: string; opis: string[];
}
