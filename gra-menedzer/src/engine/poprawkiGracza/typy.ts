// Poprawki gracza (7 zgłoszeń): typy stanu. Wszystko opcjonalne w StanGry.poprawki — stare zapisy dostają pusty stan
// (migrujPoprawki w stan.ts, wołane z ui/zapis.ts → przygotuj).
import type { RegionSkaut } from "../skauting";

/** Skaut sieci skautingowej klubu (poza głównym skautem sztabu). Osoba z trwałym id i DNA. */
export interface SkautSieci {
  id: string; imie: string; nazwisko: string; dna?: number; wiek: number; kraj?: string;
  /** ocena obecnych umiejętności zawodnika (1–20): węższy przedział OVR w raporcie */
  oko: number;
  /** wyczucie potencjału (1–20): trafność oceny potencjału młodych */
  nos: number;
  /** sieć kontaktów (1–20): więcej nazwisk z misji, szybsze dotarcie do zawodników */
  kontakty: number;
  /** region, który zna najlepiej (premia w misjach w tym regionie) */
  region: RegionSkaut;
  specjalizacja: "młodzież" | "seniorzy" | "bramkarze" | "zagranica" | "region";
  jezyki?: string[];
  pensja: number; // zł za kolejkę
  kontraktDo: number; // ostatni sezon umowy
  od: number; // sezon zatrudnienia
  misje?: number; // liczba odbytych misji
  odkrycia?: number; // ilu poleconych podpisał klub
}

export interface OdpowiedzSparingu {
  klubId?: string; nazwa: string; kraj?: string; p?: number;
  dzien: number; // licznikDni, w którym przyjdzie odpowiedź
  ok?: boolean; powod?: string; oplata?: number; ogloszona?: boolean;
}
export interface ZaproszenieSparingu {
  id: string; data: string; // rrrr-mm-dd terminu sparingu
  uSiebie: boolean; graja: "rezerwowi" | "mieszany" | "pierwszy";
  zasieg: string; zagraniczni?: boolean;
  wyslano: number; // licznikDni rozesłania
  dzienSparingu: number; // licznikDni terminu (po nim zaproszenie wygasa)
  odpowiedzi: OdpowiedzSparingu[];
  rozeslano?: number; bezOdpowiedzi?: number;
  wybrany?: string; zamkniete?: boolean;
}

export type RodzajWplywu = "rata" | "zaliczka" | "premia" | "wygrana" | "barter"; // barter: świadczenia rzeczowe (generatorSponsorow)
export interface WplywSponsora { sezon: number; kolejka: number; nazwa: string; kwota: number; rodzaj: RodzajWplywu }

/** Prośba do klubu o zgodę na testy jego zawodnika (wypatrzonego w sparingu / przez skauta). */
export interface ProsbaOTesty { zId: string; klubId: string; dzien: number; wyslana: number }

export interface StanPoprawek {
  wersja: number;
  siecSkautow: SkautSieci[];
  rynekSkautow?: { klucz: string; lista: SkautSieci[] };
  zaproszenia: ZaproszenieSparingu[];
  ksiegaSponsorow: WplywSponsora[];
  prosbyTesty: ProsbaOTesty[];
  /** zawodnik → licznikDni, do którego nie chce wracać do rozmów o przedłużeniu (po zerwaniu/odmowie) */
  odmowyPrzedluzen: Record<string, number>;
  /** klub → numery dokupionych koszulek ponad komplet 1–22 (kluby amatorskie) */
  numeryDokupione: Record<string, number[]>;
  /** dni (licznikDni) przedłużenia testów — raz na zawodnika */
  testyPrzedluzone: string[];
  licznik: number;
  /** Migracja: nazwy sponsorów z dawnych pul już podmienione. */
  nazwyOdswiezone?: boolean;
}
