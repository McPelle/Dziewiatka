// Kontrakty i transfery (łatka 2.0.2) — typy wspólnego modułu obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md).
// Funkcje działają na dowolnym zawodniku świata: w karierze zawodnika decyduje gracz (o sobie), a klub — AI; w karierze
// menedżera decyduje gracz-menedżer (o klubie), a zawodnik — AI. Stan: StanGry.kontrakty (leniwy), Zawodnik.mandat.
import type { WarunkiKontraktu } from "../transfery";

/** Rodzaj umowy zawodnika: amator (deklaracja gry, bez wynagrodzenia), zawodnik kontraktowy (umowa cywilnoprawna
 *  w lidze półzawodowej), zawodowiec (kontrakt o profesjonalne uprawianie piłki). Mapowanie na `Zawodnik.kontraktTyp`. */
export type TypKontraktu = "amator" | "kontraktowy" | "zawodowy";

/** Umowa o reprezentację z agentem (zawodnik ↔ agent). Brak = zawodnik bez agenta. */
export interface Mandat {
  agent: string;
  licencja: boolean;   // licencja agenta FIFA (bez licencji: „znajomy menedżer” — tylko rynek lokalny)
  proc: number;        // prowizja (% wynagrodzenia z kontraktu)
  jakosc: number;      // 1–5: zasięg i skuteczność (więcej i lepsze oferty)
  od: number;          // sezon podpisania
  do: number;          // ostatni sezon umowy (włącznie) — najwyżej 2 lata
}

/** Warunki oferty dla zawodnika: kontrakt (pensja, długość, premie, odstępne) + udział zawodnika w kolejnym transferze. */
export interface WarunkiOferty extends WarunkiKontraktu { udzial?: number }

export type TypOferty = "transfer" | "wolny" | "wypozyczenie" | "test" | "przedluzenie";
export type EtapOferty = "nowa" | "negocjacje" | "test" | "zgodaKlubu" | "medyczne" | "czekaNaOkno" | "zrealizowana" | "odrzucona" | "wygasla";

/** Oferta klubu dla zawodnika (transfer, wypożyczenie, zaproszenie na testy, nowa umowa w obecnym klubie). */
export interface OfertaZawodnika {
  id: string;
  zid: string;
  klubId: string;           // klub składający ofertę (przy przedłużeniu — obecny klub)
  typ: TypOferty;
  kontrakt: TypKontraktu;   // rodzaj umowy w nowym klubie
  kwota: number;            // kwota dla obecnego klubu (transfer / ekwiwalent / porozumienie; 0 — wolny)
  ods?: number;             // % od następnego transferu zastrzeżony przez klub sprzedający
  procPensji?: number;      // wypożyczenie: % pensji płacony przez klub wypożyczający
  warunki: WarunkiOferty;   // ostatnia propozycja klubu
  max: WarunkiOferty;       // ukryty limit klubu (do oceny żądań)
  zadanie?: WarunkiOferty;  // ostatnie żądania zawodnika
  etap: EtapOferty;
  dzien: number;            // dzień złożenia (licznik dni)
  wazna: number;            // ostatni dzień ważności w etapie „nowa”
  odp: number;              // dzień odpowiedzi klubu (negocjacje, zgoda, badania, test)
  rundy: number;            // rundy negocjacji
  zrodlo: "rynek" | "skauci" | "agent" | "zarzad" | "test" | "zagranica" | "wolny";
  powod?: string;           // dlaczego odrzucona / wygasła
  test?: { do: number; ocena?: number };
  dziennik: string[];
}

/** Spór kontraktowy przed izbą PZPN (zaległości, premie, rozwiązanie umowy z winy klubu). */
export type PowodSporu = "zaleglosci" | "premie" | "rozwiazanie";
export interface SporKontraktowy {
  id: string; zid: string; klubId: string; powod: PowodSporu;
  kwota: number;            // kwota roszczenia
  zasadny: boolean;         // czy roszczenie ma pokrycie (ukryte do decyzji)
  oplata: number;           // opłata od wniosku
  zlozony: number; decyzja: number; // dni gry
  st: "toczy" | "uwzgledniony" | "oddalony";
  wynik?: string;
  zastosowany?: boolean;    // skutki decyzji dla klubu (zakaz transferów) już naniesione
}

/** Portfel zawodnika: wypłaty z kontraktu (pensja za kolejkę, premie), zaległości, udział w transferach. */
export interface Portfel {
  saldo: number;
  zalegle: number;          // niewypłacone pensje (zł)
  kolejkiZaleglosci: number; // ile kolejek z rzędu bez wypłaty
  premie: number;           // premie w bieżącym sezonie
  pensje: number;           // pensje w bieżącym sezonie
  licz?: { k: string; g: number; m: number }; // ostatnie rozliczenie (klucz kolejki, gole i mecze kariery)
  sezony: { sezon: number; pensje: number; premie: number; inne: number }[];
}

export interface Prezentacja { zid: string; klubId: string; dzien: number; kwota: number; typ: TypOferty; pokazana?: boolean }

export interface StanKontraktow {
  wersja: 1;
  n: number;
  oferty: OfertaZawodnika[];
  spory: SporKontraktowy[];
  portfele: Record<string, Portfel>;
  prezentacje: Prezentacja[];
  wiesci: Record<string, { ikona: string; tekst: string }[]>; // wiadomości dla zawodnika (opróżnia tryb gry)
  ostatniaGeneracja: Record<string, number>; // zid → dzień ostatniego przeglądu ofert
  odszk?: RoszczenieOdszk[]; // P73: roszczenia zawodników o odszkodowanie (kontrakty/odszkodowanie.ts)
}
/** Roszczenie zawodnika o odszkodowanie za przedterminowe rozwiązanie umowy z winy klubu (RSTP art. 17 ust. 1). */
export interface RoszczenieOdszk {
  zid: string; klubId: string;
  reszta: number;      // pozostała wartość umowy w chwili rozwiązania (zł)
  pensja: number;      // pensja na kolejkę w rozwiązanej umowie
  n: number;           // kolejek w sezonie (szczebel klubu)
  zaleglosci: boolean; // rozwiązanie z powodu zaległości (dodatkowe 3 pensje)
  dzien: number;       // dzień rozwiązania (dzienK)
  kwota?: number;      // zasądzona kwota (po decyzji)
}
