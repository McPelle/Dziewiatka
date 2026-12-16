// Koniec kariery (łatka 2.0.5) — typy. Liść: importuje tylko typy. Moduł jest WSPÓLNY dla kariery menedżera (zawodnicy
// klubów świata, w tym kadra gracza) i kariery zawodnika (postać gracza) — jedne reguły, jedne ścieżki, jeden zapis.
import type { Zawodnik } from "../types";

/** Czynniki decyzji o końcu kariery (0..1 — im więcej, tym bliżej końca). */
export interface CzynnikiKonca {
  wiek: number;        // wiek względem progu szczebla i pozycji
  kontuzje: number;    // bieżący uraz, historia urazów, orzeczenie lekarza
  forma: number;       // spadek poziomu względem ligi, mało minut
  oferty: number;      // brak ofert: poziom poniżej dolnej granicy ligi (zejście niżej albo koniec)
  rodzina: number;     // rodzina, praca zawodowa, dom (z DNA osoby — stała cecha, rośnie z wiekiem)
}

/** Wynik oceny końca kariery (wspólna funkcja dla AI i postaci gracza). */
export interface OcenaKonca {
  szansa: number;           // 0..1 — prawdopodobieństwo zakończenia po tym sezonie
  rzut: number;             // 0..1 — deterministyczny rzut (ziarno: osoba + sezon)
  konczy: boolean;          // rzut < szansa albo twardy powód
  twardy?: "orzeczenie" | "wiek";
  czynniki: CzynnikiKonca;
  glowny: keyof CzynnikiKonca; // najważniejszy powód
  prog: number;             // wiek, od którego rośnie szansa (szczebel + pozycja)
  maks: number;             // wiek, w którym prawie każdy kończy na tym szczeblu
}

/** Powód zakończenia (opis dla gracza i historia). */
export type PowodKonca = "wybor" | "wiek" | "kontuzje" | "forma" | "brakOfert" | "rodzina" | "orzeczenie" | "propozycjaKlubu";

/** Ceremonia pożegnania (mecz pożegnalny, kibice, numer). */
export interface Ceremonia {
  zasluzony: boolean;        // legenda / zasłużony dla klubu
  meczPozegnalny: boolean;
  zastrzezonyNumer: number | null;
  trybuna?: string;          // nazwa trybuny (tylko legenda bez trybuny imienia w klubie)
  szpaler: boolean;          // pożegnanie przed meczem (każdy zawodnik klubu)
  opisy: string[];           // teksty dla gracza (wiadomości / dziennik)
}

/** Ścieżki po karierze (kontynuacja tej samej osoby). */
export type SciezkaPoKarierze = "trener" | "dyrektor" | "skaut" | "ekspertTV" | "agent" | "dzialacz" | "sedzia" | "rekreacja" | "wyjscie";

/** Uprawnienie zdobyte po karierze (licencja trenerska, licencja agenta, klasa sędziowska…). */
export interface Uprawnienie { kod: string; nazwa: string; od: number /* sezon */; data?: string; wazneDo?: number }

/** Kurs / egzamin w toku. */
export interface KursWToku { kod: string; nazwa: string; startDzien: number; dni: number; koszt: number; sezon: number }

/** Wpis osi czasu (kariera zawodnicza i po niej). */
export interface WpisOsi { sezon: number; data?: string; ikona: string; tekst: string; rodzaj: "start" | "debiut" | "klub" | "trofeum" | "nagroda" | "rekord" | "koniec" | "ceremonia" | "sciezka" | "uprawnienie" | "praca" }

/** Podsumowanie kariery zawodniczej (liczone raz przy zakończeniu, zapisywane jako pamiątka). */
export interface PodsumowanieKariery {
  imie: string; nazwisko: string; poz: string; dataUr?: string; dna?: number;
  wiekStart: number; wiekKoniec: number; sezonOd: number; sezonDo: number;
  mecze: number; gole: number; asysty: number; minuty: number; srNota: number | null;
  kluby: { klub: string; od: number; do: number; mecze: number; gole: number; poziomMax: number }[];
  najwyzszyPoziom: number; najwyzszaLiga: string;
  trofea: { sezon: number; nazwa: string; klub: string }[];
  nagrody: { sezon: number; nazwa: string }[];
  rekordy: { opis: string; wartosc: string }[];
  os: WpisOsi[];
  galeria: { sezon: number; wiek: number; klub: string; rola: "junior" | "zawodnik" | "bramkarz" | "trener"; przyszlosc?: boolean }[];
  historiaKlubu: { klub: string; miejsceMecze: number | null; miejsceGole: number | null; legenda: boolean; opis: string };
  powod: PowodKonca;
  ceremonia?: Ceremonia;
}

/** Stan „po karierze” postaci gracza (StanGry.poKarierze) — przechodzi z kariery zawodnika do kariery menedżera. */
export interface StanPoKarierze {
  wersja: 1;
  /** kopia zawodnika z dnia zakończenia (wygląd z edytora, DNA, statystyki) — ta sama osoba w trenerze */
  zawodnik: Zawodnik;
  podsumowanie: PodsumowanieKariery;
  koniecSezon: number;
  koniecDzien: number;       // licznikDni
  poziomy?: Record<number, number>; // szczebel ligi w każdym sezonie kariery (staż do kursów PZPN)
  sciezka?: SciezkaPoKarierze;
  sciezkaOd?: number;        // sezon wyboru
  historiaSciezek: { sciezka: SciezkaPoKarierze; od: number; do: number | null; opis: string }[];
  uprawnienia: Uprawnienie[];
  kurs?: KursWToku;
  praca?: { rola: string; klub?: string; od: number; opis: string };
  os: WpisOsi[];             // oś czasu po karierze
  /** przejście w karierę menedżera (płynne — ta sama osoba) */
  przejscie?: { sezon: number; klubId: string; klub: string; licencja: string };
  nrZdarzenia?: number;
}

/** Wpis archiwum emerytur świata (zawodnicy AI; tylko do historii, encyklopedii i testów). */
export interface EmeryturaSwiata {
  id: string; imie: string; nazwisko: string; dna?: number; wiek: number; poz: string; klub: string; klubId: string; poziom: number; sezon: number;
  powod: PowodKonca; sciezka: SciezkaPoKarierze; mecze: number; zasluzony: boolean; doSztabu?: string;
}
