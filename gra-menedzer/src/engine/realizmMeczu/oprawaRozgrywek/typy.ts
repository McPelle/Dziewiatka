// Typy „oprawy rozgrywek” — tożsamość wizualna transmisji KAŻDYCH rozgrywek w grze (PKO BP Ekstraklasa … klasa C, STS Puchar
// Polski wg rundy, puchary 16 ZPN i ich etapy podokręgowe, Superpuchary, LM/LE/LK wg fazy). Czysty TypeScript — bez React Native.
// Zasady: oryginalne emblematy lig, które gra już ma (assets/ligi przez LogoLigi), barwy z identyfikacji danej ligi (z jej
// emblematu — scripts/oprawa-rozgrywek/paleta.py — albo z identyfikacji rozgrywek), WYMYŚLONE stacje (generatorTransmisji),
// bez kopiowania grafik prawdziwych nadawców.

/** Rodzaj rozgrywek z punktu widzenia oprawy (dokładniej niż generatorNaszywek: osobno puchar okręgowy/podokręgowy). */
export type RodzajOprawy =
  | "liga" | "baraz"
  | "pucharPolski" | "superpuchar"
  | "pucharZPN" | "pucharOkregowy" | "superpucharZPN"
  | "uefa" | "reprezentacja" | "sparing";

/** Skąd są barwy oprawy (tester pilnuje, żeby nic nie zostało na „domyslna”). */
export type ZrodloBarw = "identyfikacja" | "logo" | "zpn" | "podokreg" | "domyslna";

/** Jak mecz jest pokazywany (realizacja) — zgodnie z realiami szczebla i rozgrywek. */
export type Realizacja =
  | "tv"          // pełna realizacja telewizyjna (Ekstraklasa, PP od 1/16, LM/LE/LK, Superpuchar)
  | "tv_lekka"    // transmisja każdego meczu ligi z mniejszą liczbą kamer (Betclic 1. i 2. Liga, PP 1/32)
  | "stream_zpn"  // stream związku (mecz kolejki IV ligi, finały PP ZPN, runda wstępna STS PP na platformie związku)
  | "stream_klub" // stream klubowy z 1–3 kamer (III liga, IV/V liga, okręgówka u większych klubów)
  | "telefon";    // nagranie telefonem zza barierki (klasy A/B/C, mniejsze okręgówki, wczesne rundy pucharu podokręgu)

export type KsztaltBelki = "skos" | "kapsula" | "prosty" | "tabliczka" | "rec";
export type FakturaBelki = "gradient" | "plaski" | "szklo" | "zloto" | "gwiazdy" | "siatka";
export type WejscieBelki = "wysuniecie" | "rozwiniecie" | "zanikanie" | "brak";

export interface PaletaOprawy {
  tlo: string; tlo2: string; akcent: string; akcent2: string; tekst: string;
  wynikTlo: string; wynikTekst: string; zegarTlo: string; zegarTekst: string; linia: string;
}

export interface StylBelki {
  ksztalt: KsztaltBelki;
  /** pełny: logo + herby + skróty + zegar + dodatki; zwarty: bez części dodatków; minimalny: wynik i zegar */
  uklad: "pelny" | "zwarty" | "minimalny";
  faktura: FakturaBelki;
  wejscie: WejscieBelki;
  typografia: { waga: "700" | "800" | "900"; rozstaw: number; kursywa: boolean; rozmiar: number };
  promien: number;
  logo: "duze" | "male" | "brak";
  herby: boolean; paskiBarw: boolean;
}

/** Tożsamość rozgrywek — STAŁA dla danych rozgrywek (niezależna od konkretnego meczu). */
export interface TozsamoscRozgrywek {
  /** unikalny klucz rozgrywek/etapu (np. „liga:Betclic 3. Liga, gr. II”, „pp:1/16”, „LM:ligowa”, „ppzpn:SLA:woj:final”) */
  klucz: string;
  rodzaj: RodzajOprawy;
  /** oficjalna nazwa z aktualnym sponsorem tytularnym (sezon 2026/27; potem — nazwa handlowa epoki) */
  nazwa: string;
  /** nazwa na belkę (wersaliki, krótsza) */
  krotka: string;
  /** etykieta szczebla / grupy / rundy na plakietce obok logo (np. „GR. II”, „1/16 FINAŁU”, „FAZA LIGOWA”) */
  znak?: string;
  organizator: string;
  /** dane dla <LogoLigi nazwa poziom /> — emblemat rozgrywek albo związku */
  logo: { nazwa: string; poziom?: number } | null;
  /** logo EDYCJI rozgrywek jako obraz wektorowy bez tła (reprezentacje: engine/naszywkiReprezentacji) — UI: <LogoEdycji>;
   *  ma pierwszeństwo przed `logo` */
  logoObraz?: { uri: string; prop: number };
  /** plik emblematu (assets/ligi/<plik>.png) — gdy brak, oprawa jest niepełna (tester) */
  plikLogo?: string;
  paleta: PaletaOprawy;
  zrodloBarw: ZrodloBarw;
  /** rodzina stylu belki (wynika ze szczebla/rangi rozgrywek) — realizacja może ją uprościć */
  styl: StylBelki;
  /** ranga uroczystości 0–3 (3 = finał STS PP na Narodowym, finał LM) */
  uroczystosc: number;
  /** krótki motyw przewodni oprawy (do planszy otwierającej) */
  motyw?: string;
  /** szczebel ligi (1 = Ekstraklasa …) albo najwyższy szczebel uczestników */
  poziom: number;
  /** kod ZPN (rozgrywki wojewódzkie) */
  zpn?: string;
  /** 1.11.2: ZBADANE barwy identyfikacji tych rozgrywek (z emblematu, z identyfikacji 2026/27 albo z katalogu rozgrywek kadr) —
   *  paleta oprawy jest z nich zbudowana (tester łatki 1.11.2) */
  barwyZrodla: string[];
  /** 1.11.2: skąd są nazwa, barwy i logo (np. „id:ekstraklasa-2026/27”, „logo:4liga_slaska”, „katalogR:uefa:euro”) */
  zrodloDanych: string;
  /** 1.11.2: pełna oficjalna nazwa z partnerem tytularnym na nośniki stadionu (łuk, tablica, koło, owijki) — wersaliki */
  nazwaStadion: string;
  /** 1.11.2: mecz kadr — rodzaj, kategoria, konfederacja, etap (piłka meczowa i fazy) */
  kadra?: { repr: string; kat?: string; konf?: string; skrot?: string; etap?: string };
}

/** Zasady meczu ważne dla grafiki (wg regulaminów PZPN/ZPN/UEFA — z istniejących generatorów gry). */
export interface ZasadyOprawy {
  var: boolean; techniczny: boolean;
  tablicaZmian: "elektroniczna" | "reczna" | "brak";
  /** limit zmian w tekście (np. „5 zmian w 3 przerwach”) */
  zmiany: string;
  /** wymagana liczba młodzieżowców (0 = brak wymogu) */
  mlodziezowcy: number;
  /** co przy remisie (liga: nic; puchar: dogrywka i karne / od razu karne; dwumecz) */
  remis: string;
  dogrywka: boolean; karne: boolean;
  /** dwumecz (UEFA eliminacje i faza pucharowa, baraże dwumeczowe) */
  dwumecz: boolean;
}

/** Elementy grafiki dostępne w tej oprawie (realizacja × rozgrywki). */
export interface ElementyOprawy {
  belka: boolean; herby: boolean; zegar: boolean; doliczony: boolean; kartki: boolean; varSygnal: boolean;
  planszaOtwarcia: boolean; skladyGraficzne: boolean; tabelaNaZywo: boolean; pasekKolejki: boolean;
  przerywnikPowtorki: boolean; statystykiXg: boolean; planszaWyniku: boolean;
}

/** Pełna oprawa konkretnego meczu. */
export interface OprawaRozgrywek extends TozsamoscRozgrywek {
  realizacja: Realizacja;
  /** nazwa realizacji do UI (wymyślone stacje / „stream klubowy …”) */
  realizator: string;
  zasady: ZasadyOprawy;
  elementy: ElementyOprawy;
  /** faza meczu na belkę: „15. KOLEJKA”, „1/16 FINAŁU”, „FAZA LIGOWA · 3. KOLEJKA”, „RUNDA PLAY-OFF” */
  faza: string;
  /** styl po uwzględnieniu realizacji (telefon → rec, stream → tabliczka …) */
  stylBelki: StylBelki;
}
