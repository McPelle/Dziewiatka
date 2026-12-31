// Typy danych prawdziwych flag kibiców (src/data/flagiKibicow.ts) — osobno, żeby kod startowy nie wciągał danych.
/** Układ pól flagi: kolory `k` liczone od góry (pasy poziome) albo od lewej (pasy pionowe, połówki). */
export type UkladFlagi =
  | "gladka" // jedno tło k[0]
  | "pasy_poziom" // pasy poziome k[0], k[1], … (np. biało-niebiesko-białe)
  | "pasy_pion" // pasy pionowe
  | "obszycie" // tło k[0], pas górny i dolny k[1] (typowa flaga na płot)
  | "ramka" // tło k[0], obramowanie k[1]
  | "pol_pion" // dwie połowy pionowo
  | "ukos" // pas ukośny k[1] na tle k[0]
  | "krzyz" // krzyż k[1] na tle k[0]
  | "pol_ukos" // dwa pola przecięte po przekątnej: k[0] u góry z lewej, k[1] u dołu z prawej
  | "pasy_dwa" // połówki w pasach poziomych dwóch klubów: lewa k[0..2], prawa k[3..5] od góry
  | "krzyz_ukos" // ukośny krzyż k[1] na tle k[0]
  | "szachownica"; // szachownica k[0]/k[1]
/** Kształt / rodzaj: płot (podłużna na ogrodzenie), sektorówka (duża, nad sektorem), transparent (napis na płótnie), kij (flaga na drzewcu). */
export type KsztaltFlagi = "plot" | "sektorowka" | "transparent" | "kij";
/** Krój napisu odczytany ze zdjęcia: gotyk (litery łamane), pedzel (malowane pędzlem), skrypt (pisane); brak = blokowe. */
export type FontFlagi = "gotyk" | "pedzel" | "skrypt";
export type TypFlagiRealnej = "ekipa" | "grupa" | "fanklub" | "haslo" | "klub" | "dzielnica";
export interface FlagaRealna {
  /** napis dokładnie jak na fladze (pisownia, wielkość liter); wulgaryzmy zamaskowane */
  t: string;
  typ: TypFlagiRealnej;
  /** kolory pól (hex) w kolejności układu; brak = barwy klubu */
  k?: string[];
  /** kolor napisu; brak = kontrastowy */
  n?: string;
  u?: UkladFlagi;
  ks?: KsztaltFlagi;
  /** symbol na fladze rysowany generatorem: herb klubu, korona, gwiazda, kotwica, gryf… */
  sym?: string;
  /** krój pisma napisu (fonty OFL: src/ui/zasoby/fontyFlag.ts) */
  font?: FontFlagi;
  /** „z” = wygląd odczytany ze zdjęcia; brak = nazwa pewna, wygląd niepewny (barwy z karty ekipy albo klubu) */
  st?: "z";
  /** proporcja szerokość : wysokość ze zdjęcia */ pr?: number;
  /** miejsce herbu: L z lewej, P z prawej, LP po obu, S<n> po n-tej literze napisu (S0 — pośrodku, napis nad nim); M / G — ostatnie słowo w dolnym rzędzie, herb pośrodku albo z lewej górnego; F — cała flaga kraju; końcówka U przy S<n> — uścisk dłoni zamiast herbu */ hp?: string;
  /** mały napis u góry i u dołu */ g?: string; d?: string;
  /** kolor obwódki liter */ o?: string;
}
