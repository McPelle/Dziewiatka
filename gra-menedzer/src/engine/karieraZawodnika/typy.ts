// Kariera zawodnika (łatka 2.0.0) — typy stanu. Stan siedzi w StanGry.karieraZawodnika (ten sam świat, ten sam silnik
// sezonu/lig/kalendarza co kariera menedżera). Brak pola = kariera menedżera (stare zapisy bez zmian).
import type { AtrybutKlucz, KatJun, Noga, PozycjaSzczegolowa, Zawodnik } from "../types";
import type { KluczUm } from "../umiejetnosci";
import type { SkillKey } from "../atrybuty";

/** Sposób startu kariery. */
export type TypStartu = "akademiaU17" | "akademiaU19" | "amator";

/** Status/umowa zawodnika: amator (deklaracja / umowa szkoleniowa akademii) albo — od 2.0.2 — kontrakt (engine/kontrakty). */
export type TypUmowy = "deklaracjaAmatora" | "umowaSzkoleniowa" | "kontraktowy" | "zawodowy";

/** Drużyna, w której zawodnik aktualnie gra. */
export type Druzyna = "seniorzy" | KatJun;

/** Fokus treningu 1:1: grupa umiejętności (dawny atrybut) albo jedna umiejętność szczegółowa. */
export type FokusTreningu = { grupa: AtrybutKlucz } | { umiej: KluczUm };
export type IntensywnoscTreningu = "lekka" | "normalna" | "mocna";
/** Co zawodnik robi w dniu (poza zajęciami drużyny): trening 1:1, odpoczynek albo tylko zajęcia z drużyną. */
export type AktywnoscDnia = { rodzaj: "trening1na1"; fokus: FokusTreningu; intensywnosc: IntensywnoscTreningu } | { rodzaj: "odpoczynek" } | { rodzaj: "druzyna" };

/** Dane z kreatora zawodnika. */
export interface DaneKreatora {
  imie: string;
  nazwisko: string;
  dataUr: string;              // „DD.MM.RRRR”
  pozS: PozycjaSzczegolowa;
  noga: Noga;
  wzrost: number;              // cm
  /** Rozkład punktów cech startowych względem profilu pozycji: −10…+10 na grupę, suma ≤ PULA_CECH. */
  cechy?: Partial<Record<SkillKey, number>>;
  /** DNA twarzy (z `propozycjeTwarzy`) — brak = losowe unikalne. */
  dna?: number;
  start: TypStartu;
  klubId: string;              // klub startowy (z `klubyStartowe`)
  numer?: number;              // wymarzony numer (1–99); zajęty = najbliższy wolny
  /** 2.0.0: wygląd z edytora (Głowa/Twarz/Włosy/Ciało/Detale/Sprzęt) — nadpisania na DNA (engine/wygladOsoby) */
  wyglad?: import("../wygladOsoby").WygladOsoby;
  /** łatka 1.12: napis na koszulce (nazwisko / imię / pseudonim / własny) — przepisy szczebla klubu */
  napis?: import("../napisKoszulki").NapisKoszulki;
  /** łatka 1.12: rejestracja w Extranecie PZPN (badania, zgoda rodzica) + smaczki (pochodzenie, pierwszy klub, ulubiony numer, idol) */
  rejestracja?: import("../rejestracjaZawodnika").DaneRejestracji;
  /** 2.1.10: osobowość i pochodzenie (charakter, cieszynki, województwo, klub młodzieżowy, ścieżka, agent, rodzina, cel, rytuał, styl) */
  tozsamosc?: import("../tozsamosc/typy").TozsamoscZawodnika;
  /** 2.1.10: miasto pochodzenia (z danych gry) → Zawodnik.pochodzenie */
  miasto?: string;
}

/** Jeden mecz z perspektywy zawodnika (szybki mecz: nota 1–10, gole, asysty, minuty). */
export interface MeczZawodnika {
  data: string;                // „DD.MM.RRRR”
  sezon: number;
  kolejka: number;
  rozgrywki: string;           // „Liga”, „Puchar”, „U-19”, „U-17”…
  druzyna: Druzyna;
  klubId: string;
  rywal: string;
  dom: boolean;
  wynik: string;               // „2:1” (z perspektywy drużyny zawodnika)
  rezultat: "W" | "R" | "P";
  karne?: string;              // puchar rozstrzygnięty w karnych: „k. 4:3” (wynik = z boiska)
  rola: "XI" | "zLawki" | "lawka" | "pozaKadra" | "niedostepny";
  minuty: number;
  gole: number;
  asysty: number;
  kartki: number;              // nowe żółte w meczu
  /** 2.1.23: czerwona kartka zawodnika w meczu (także za drugą żółtą) — z protokołu meczu; brak pola = stary zapis / mecz bez protokołu */
  czerwona?: boolean;
  nota: number | null;         // 1–10 (null = nie zagrał)
  opisNoty?: string;
  /** 2.0.3: mecz rozegrany „z oczu zawodnika” — podsumowanie decyzji (rozliczonych przez silnik meczu na żywo) */
  /** P44 (2.1.22): pełne statystyki meczu obu drużyn [gospodarz, gość] — z silnika (symulacja i mecz na żywo) */
  staty?: import("../statystykiMeczu").StatyMeczu;
  /** 2.1.19: statystyki zawodnika w meczu (strzały, celne, xG, podania, kluczowe, przechwyty, pojedynki) — z meczu modelem na żywo (engine/statystykiMeczu) */
  statyZaw?: import("../statystykiMeczu/typy").StatyZawodnikaMeczu;
  zOczu?: { decyzje: number; udane: number; auto: number; lista: { min: string; rodzaj: string; szansa: number; sukces: boolean; efekt: string }[] };
}

/** Statystyki zawodnika w jednym sezonie dla jednej drużyny jednego klubu. */
export interface StatySezonu {
  sezon: number;
  klubId: string;
  klub: string;
  druzyna: Druzyna;
  mecze: number;               // występy (min > 0)
  wXI: number;
  zLawki: number;
  naLawce: number;             // całe mecze na ławce
  minuty: number;
  gole: number;
  asysty: number;
  kartki: number;
  sumaNot: number;
  ileNot: number;
}

export interface CelSezonu { id: string; tekst: string; rodzaj: "mecze" | "gole" | "asysty" | "nota" | "xi" | "debiutSeniorzy" | "ovr" | "plan"; cel: number; start?: number }
export interface RozliczenieCelu { id: string; tekst: string; ok: boolean; stan: string }

/** Decyzja trenera AI na najbliższy mecz (selektor + zapis w dzienniku). */
export interface DecyzjaTrenera {
  druzyna: Druzyna;
  status: "XI" | "lawka" | "pozaKadra" | "kontuzja" | "zawieszenie" | "zaMlody" | "niedostepny";
  pozycja?: string;            // slot/pozycja, na której gra
  miejsceWHierarchii: number;  // 1 = pierwszy wybór na pozycji (kategorii)
  rywaleNaPozycji: number;
  powody: string[];
  trener: string;
}

/** Wpis dziennika kariery zawodnika (feed ekranu „Mój zawodnik”). */
export interface WpisDziennika { data: string; sezon: number; ikona: string; tekst: string }

/** Raport dnia zwracany przez `dalejDzienZawodnika`. */
export interface RaportDnia {
  data: string;
  typ: "trening" | "mecz" | "regeneracja" | "odprawa" | "wolne" | "okres" | "nowySezon" | "koniecSezonu";
  tytul: string;
  wpisy: string[];
  trening?: { opis: string; przyrostOvr: number; zmianaKondycji: number };
  mecz?: MeczZawodnika;
  /** Wszystkie mecze dnia, gdy były dwa (liga + runda pucharu w ramach kolejki); `mecz` = ten z większym udziałem. */
  mecze?: MeczZawodnika[];
  decyzja?: DecyzjaTrenera;
  /** 2.0.3: po meczu na żywo — krótki wywiad przy linii, wywiad dla mediów i rozmowa z fizjo (generator rozmów) */
  wywiad?: { kto: string; mowca: string; tekst: string }[];
  media?: { kto: string; mowca: string; tekst: string }[];
  fizjo?: { kto: string; mowca: string; tekst: string }[];
  /** P113 (2.1.18): w pierwszym dniu tygodnia — podsumowanie minionego tygodnia („Mój tydzień”) */
  tydzien?: import("./tydzien").RaportTygodniaZawodnika;
}

export interface UmowaZawodnika {
  typ: TypUmowy;
  klubId: string;
  od: number;                  // sezon
  do: number;                  // sezon (włącznie)
  opis: string;
}

export interface StanKarieryZawodnika {
  wersja: 1;
  zawodnikId: string;
  start: { typ: TypStartu; sezon: number; klubId: string; klub: string; woj: string; sciezka: string };
  umowa: UmowaZawodnika;
  druzyna: Druzyna;            // gdzie gra teraz (akademia U-17/U-19 albo seniorzy)
  numerAkademii?: number;      // numer w drużynie juniorów (silnik nie numeruje akademii)
  aktywnosc: AktywnoscDnia;    // domyślne zajęcia dodatkowe (ustawia gracz)
  planDni?: Record<string, AktywnoscDnia>; // nadpisania na konkretne dni („rrrr-mm-dd”)
  biezace: StatySezonu[];      // bieżący sezon (po jednym wpisie na klub × drużynę)
  historia: StatySezonu[];     // zamknięte sezony
  mecze: MeczZawodnika[];      // ostatnie mecze (najnowszy pierwszy, max 60)
  /** @deprecated do 2.0.0-rc: własny dziennik; teraz wpisy w s.dziennik (engine/dziennik.ts, klucz „kz|n”) — migracja przenosi. */
  dziennik?: WpisDziennika[];
  nrWpisu?: number;            // licznik wpisów dziennika (klucz momentu „kz|n”)
  /** 2.1.13: ostatni uraz wpisany do dziennika (dzień urazu) i czy wpisano już powrót */
  urazWDzienniku?: { od: number; powrot?: boolean };
  cele?: CelSezonu[];
  celeHist?: { sezon: number; wyniki: RozliczenieCelu[] }[];
  ovrStartSezonu?: number;
  debiutSeniorzy?: { data: string; klub: string; rywal: string };
  ostatniaDecyzja?: DecyzjaTrenera;
  /** 2.0.0: informacja, że klub chciałby podpisać kontrakt (od 2.0.2 — prawdziwa oferta w engine/kontrakty). */
  hakKontraktu?: { sezon: number; klubId: string; powod: string };
  /** punkt zaczepienia transferów (2.0.2): klub, do którego zawodnik powinien przejść, i powód */
  hakTransferu?: { sezon: number; klubId: string; powod: string };
  /** Kopia zawodnika (strażnik): moduły świata czasem usuwają/przenoszą zawodników — tu odtwarzamy „Mojego zawodnika”. */
  kopia?: Zawodnik;
  odtworzenia?: { data: string; powod: string }[]; // diagnostyka strażnika (tester liczy je jako błędy)
  /** 2.0.0: koniec kariery (z wyboru gracza albo z braku ofert) — dalsza gra zablokowana, zapis zostaje jako pamiątka */
  koniec?: { data: string; sezon: number; wiek: number; powod: import("../koniecKariery/typy").PowodKonca; opis: string };
  /** 2.0.5: propozycja zarządu zakończenia kariery (wspólna ocena engine/koniecKariery; decyduje gracz, wygasa po sezonie) */
  propozycjaKonca?: { sezon: number; szansa: number; powod: import("../koniecKariery/typy").PowodKonca; tekst: string; oferta: string };
  /** 2.0.5: szczebel ligi seniorów w każdym sezonie (staż do kursów trenerskich PZPN) */
  poziomy?: Record<number, number>;
  /** 2.0.0: sezony bez oferty w obecnej lidze (weteran schodzi niżej) */
  zejscia?: { sezon: number; z: string; do: string }[];
  /** P113 (2.1.18): licznik bieżącego tygodnia i raporty „Mój tydzień” (karieraZawodnika/tydzien.ts; stare zapisy bez pól) */
  tydz?: import("./tydzien").LicznikTygodniaZawodnika;
  raportyTyg?: import("./tydzien").RaportTygodniaZawodnika[];
}
