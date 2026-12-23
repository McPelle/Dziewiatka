// Karuzela trenerska — typy stanu (opcjonalne pole s.karuzela; stare zapisy działają bez migracji, stan tworzy się sam).
// Moduł obejmuje: trenerów tymczasowych klubów AI (#18), rozstanie gracza z klubem (#32), okres „trener bez pracy” (#33)
// i tożsamość taktyczną trenerów AI (#38). Opis: README.md w tym katalogu.
import type { Licencja } from "../licencje";

export type RolaTymczasowego = "asystent" | "rezerwy" | "u19" | "dyrektor" | "juniorzy" | "kierownik" | "bramkarzy";
/** Status licencyjny tymczasowego: ma wymaganą / okres przejściowy (P112: 30 dni — podręcznik licencyjny I ligi, P.21; klucz „60dni” dla starych zapisów) / zgoda warunkowa związku / brak zgody (kary). */
export type ZgodaLicencyjna = "ok" | "60dni" | "warunkowa" | "brak";

export interface TrenerTymczasowy {
  klubId: string;
  imie: string; nazwisko: string; wiek: number;
  rola: RolaTymczasowego;
  licencja: Licencja;
  wymagana: Licencja;
  zgoda: ZgodaLicencyjna;
  sezon: number; odKolejki: number; doKolejki: number;
  /** punkty i mecze klubu w lidze w chwili objęcia (do bilansu tymczasowego) */
  pktStart: number; mStart: number;
  /** bilans poprzednika w tym sezonie (pkt/mecz) — porównanie „czy tymczasowy coś zmienił” */
  ppgPoprzednika: number;
  poprzednik: string;
  /** łączna kara związku za brak uprawnień (zł) */
  kary?: number;
  /** przedłużony, bo klub czeka na odpowiedź gracza (oferta dla trenera bez pracy) */
  czekaNaGracza?: boolean;
}

export interface ZmianaNaLawce { klubId: string; sezon: number; kolejka: number; kto: string; tymczasowy?: boolean; powod: "zwolnienie" | "tymczasowy" | "naStale" | "nastepca" | "gracz" }

export type AktywnoscBezPracy = "odpoczynek" | "obserwacje" | "staz" | "tv" | "kadraWoj" | "doszkalanie";

export interface WpisPrzerwy { sezon: number; kolejka: number; tydzien: number; ikona: string; tekst: string }

export interface OfertaBezPracy {
  klubId: string;
  pensja: number; lata: number;
  /** „strażak” — umowa do końca sezonu (z opcją przedłużenia po wykonaniu celu) */
  tymczasowy?: boolean;
  cel: string;
  premia?: number;
  wazneTygodni: number;
  /** licencja poniżej wymogu — umowa możliwa warunkowo (zapis na kurs / 30 dni — P.21) */
  warunkowo?: string;
  /** klub zwolni obecnego trenera, jeśli przyjmiesz ofertę (rozmowy za plecami szkoleniowca) */
  zaPlecami?: boolean;
  powod: string;
}

export interface StanBezPracy {
  sezon: number; kolejka: number;
  /** tygodnie bez pracy */
  tygodnie: number;
  /** oszczędności trenera (zł) — z nich płaci za kursy, staże, doszkalanie */
  portfel: number;
  /** 0–100: zmęczenie po poprzedniej pracy → regeneracja */
  swiezosc: number;
  /** ostatni klub (nazwa) i szczebel */
  klub: string; poziom: number;
  powod: "zwolniony" | "wygasl" | "rezygnacja" | "porozumienie";
  plan: AktywnoscBezPracy;
  /** staż w toku: tygodnie do końca */
  staz?: { klub: string; kraj?: string; tygodnie: number; koszt: number };
  oferty: OfertaBezPracy[];
  odrzucone: string[];
  /** kluby urażone wypowiedziami eksperta TV — nie złożą oferty w tym sezonie */
  urazeni: string[];
  wpisy: WpisPrzerwy[];
  wystepyTV: number; ostatnieTV?: number;
  staze: number;
  tygodnieKadry: number;
  /** nabór na kurs UEFA Pro: odrzucone zgłoszenie w danym sezonie */
  naborProOdrzucony?: number;
}

export interface WpisRozstania { sezon: number; kolejka: number; klub: string; typ: "rezygnacja" | "porozumienie" | "zapowiedz" | "zwolnienie" | "wygasniecie"; kwota: number; opis: string }

export interface StanKaruzeli {
  tymczasowi: Record<string, TrenerTymczasowy>;
  zmiany: ZmianaNaLawce[];
  /** ostatnio zgłoszone ustawienie klubów ligi gracza (wykrywanie zmian stylu) */
  ustawienia: Record<string, { f: string; t: string; kryzys?: boolean }>;
  bezPracy?: StanBezPracy;
  rozstania: WpisRozstania[];
  /** korekta renomy trenera gracza (rezygnacje, media, staże) */
  renomaMod: number;
  /** zapowiedziane odejście z końcem sezonu */
  zapowiedz?: { sezon: number; klub: string };
  /** pamięć ostatnio użytych wariantów tekstów (bez powtórek) */
  pamiec: string[];
  /** 2.1.22: pierwszy trener klubu AI bez wymaganej licencji (dane startowe, awans) — od kiedy, wymóg, zgoda, kary */
  brakLicAI?: Record<string, { sezon: number; odKolejki: number; wym: "C" | "B" | "A" | "PRO"; zgoda: ZgodaLicencyjna; kary?: number }>;
  /** świeżość po przerwie — bonus na start nowej pracy (jednorazowy) */
  bonusStartu?: number;
}
