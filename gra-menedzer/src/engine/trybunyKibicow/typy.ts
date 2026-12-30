// Łatka 1.10 — kibice, część 2 (trybuny): typy bez importów silnika. Oprawy niepowtarzalne w całej grze (hasz projektu),
// wędrująca oprawa „Do boju Polsko”, rozróby i kary (rejestr zdarzeń → kar), służby wg ustawy, policja, kary UEFA.

/** Rodzaj zdarzenia na trybunach. Treści zakazanych zachowań NIGDY nie zapisujemy — tylko rodzaj przewinienia. */
export type TypZdarzenia =
  | "pirotechnika" | "przedmioty" | "wtargniecie" | "bojka" | "zakazane_zachowanie" | "zniszczenia"
  | "obsada_ponizej_minimum" | "sektor_gosci_zamkniety";

export type Rozgrywki = "liga" | "puchar" | "uefa";

export interface ZdarzenieTrybun {
  id: string;
  sezon: number;
  kolejka: number;
  rozgrywki: Rozgrywki;
  /** mecz: „gospodarzId|gośćId” (dla UEFA klucze generatora) */
  mecz: string;
  /** klub, którego kibice (albo organizacja) odpowiadają za zdarzenie */
  klubId: string;
  typ: TypZdarzenia;
  sektor: "gospodarzy" | "gosci" | "organizator";
  opanowany: boolean;
  min?: number;
}

export type SankcjaTrybun =
  | "grzywna" | "zamkniety_sektor_gosci" | "zamknieta_trybuna" | "bez_publicznosci" | "zakaz_wyjazdowy" | "zakazy_stadionowe" | "rachunek_za_zniszczenia"
  | "uefa_grzywna" | "uefa_zamknieta_trybuna" | "uefa_zakaz_wyjazdow";

export interface KaraTrybun {
  id: string;
  /** zdarzenie, za które jest kara (zasada: kary tylko za zdarzenia) */
  zdarzenie: string;
  klubId: string;
  organ: string;
  sankcja: SankcjaTrybun;
  /** kwota w złotych (grzywny, rachunki); 0 dla sankcji bez grzywny */
  kwota: number;
  /** kary UEFA: kwota w euro */
  euro?: number;
  /** liczba meczów (zamknięcia, zakazy) albo osób (zakazy stadionowe) */
  ile?: number;
  sezon: number;
  kolejka: number;
}

/** Wpis na trasie wędrującej oprawy. */
export interface PrzystanekWedrujacej {
  klub: string;
  sezon: number;
  kolejka: number;
  /** jak trafiła do klubu */
  przez: "start" | "zgoda" | "uklad" | "sojusz" | "powrot";
  /** od kogo (nazwa klubu) */
  od?: string;
  /** pokazana na trybunie: mecz u siebie */
  pokaz?: { sezon: number; kolejka: number; rywal: string; widzowie: number; hasz: string };
}
export interface WedrujacaOprawa {
  wersja: 2;
  klub: string;
  sezon: number;
  kolejka: number;
  pokazana: boolean;
  trasa: PrzystanekWedrujacej[];
}

/** Oprawa pokazana w meczu (lista do widoku trybun — klub gracza i jego rywale). */
export interface WpisOprawy {
  sezon: number; kolejka: number; klub: string; rywal: string; sektor: "gospodarzy" | "gosci";
  rodzaj: string; skala: SkalaOprawy; haslo: string; opis: string; pirotechnika: boolean; hasz: string; wedrujaca?: boolean;
  /** gniazdowy, który prowadził oprawę (osoba świata — engine/ludzieSwiata) */ gniazdowy?: string;
}
export type SkalaOprawy = "mała" | "średnia" | "duża" | "wielka";

/** Ostatni mecz klubu gracza — atmosfera i służby (widok w obu karierach). */
export interface OstatniMeczTrybun {
  sezon: number; kolejka: number; dom: string; gosc: string; kategoria: 1 | 2 | 3; widzowie: number; gosci: number; atmosfera: number;
  wsparcie: string[]; sojusz?: string[]; sluzby?: PlanSluzb; incydenty: number; kary: number;
}

/** Plan służb (ustawa o bezpieczeństwie imprez masowych + policja). */
export interface PlanSluzb {
  masowa: boolean;
  podwyzszoneRyzyko: boolean;
  /** minimum ustawowe członków służby porządkowej i informacyjnej */
  minimum: number;
  porzadkowa: number;
  informacyjna: number;
  kierownikBezpieczenstwa: number;
  policja: number;
  /** pododdziały prewencji (pluton ≈ 30 funkcjonariuszy) — mecze podwyższonego ryzyka */
  plutonyPrewencji: number;
  /** konwój kibiców gości pod eskortą policji (radiowozy) — 0 = bez konwoju */
  konwoj: number;
  koszt: number;
}

export interface StanTrybun {
  wersja: 1;
  /** hasze projektów WSZYSTKICH opraw pokazanych w grze — żadna oprawa nie powtarza się w całym świecie */
  hasze: string[];
  /** 2.2.0: człony haseł użyte przez kluby w tym sezonie (nie wracają); pole opcjonalne — stare zapisy bez zmian */
  czlony?: { sezon: number; k: Record<string, string[]> };
  zdarzenia: ZdarzenieTrybun[];
  kary: KaraTrybun[];
  /** licznik identyfikatorów zdarzeń i kar */
  nr: number;
  /** sezon liczników */
  sezon: number;
  licz: { mecze: number; incydenty: number; kary: number; sumaZl: number; sumaEuro: number; oprawy: number; pirotechnika: number };
  /** sankcje UEFA klubów (klubId): mecze z zamkniętą trybuną, mecze wyjazdowe bez kibiców */
  uefa: Record<string, { trybuna: number; wyjazdy: number; /** 2.1.21 (P27): mecze u siebie bez publiczności (UEFA DR art. 14 ust. 3) */ bez?: number;
    /** sankcje nałożone w trakcie rozliczania meczu — wchodzą po jego zakończeniu (kibiceUefa) */ oczek?: { trybuna: number; wyjazdy: number; bez: number } }>;
  oprawy: WpisOprawy[];
  ostatniMecz?: OstatniMeczTrybun;
}
