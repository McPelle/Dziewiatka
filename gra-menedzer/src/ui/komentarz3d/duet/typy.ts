// Typy duetu komentatorów (K1). Czysty moduł bez importów silnika. Z tych typów korzystają przydział (przydzial.ts),
// generator osób (osoby.ts), komentator meczu (komentator.ts), napisy i głos.
// K2 (profile transmisji, szczebel z nazwy ligi): duet/profile.ts i duet/szczebel.ts. K3/K4 (pula ~400 osób w stanie
// gry, kariery i emerytury) zastąpią generator z klucza pulą zapisaną w grze. Kształt `OsobaKomentatora` zostaje ten sam.

/** Rola w duecie: sprawozdawca prowadzi akcję, ekspert ocenia, dopowiada i się spiera. */
export type RolaKomentatora = "sprawozdawca" | "ekspert";

/** Grupa komentatorów wg rodzaju meczu (plan, sekcja 4). Na K1 decyduje o kluczu duetu, na K2 o profilu transmisji. */
export type GrupaKomentatorow = "zawodowi" | "regionalni" | "lokalni" | "mlodziez" | "futsal" | "plaza";

/** Rodzaj rozgrywek meczu. Ten sam klub ma inny duet w lidze, w pucharze i w Europie. */
export type RodzajRozgrywek = "liga" | "puchar" | "uefa" | "kadra";
export type SkladKomentarza = "duet" | "jeden" | "amator";

/** Kim ekspert był przed mikrofonem. Postać jest fikcyjna: bez prawdziwych klubów i bez zmyślonych liczb z kariery. */
export type Rodowod = "dziennikarz" | "bylyPilkarz" | "bylyBramkarz" | "bylyTrener";

/** Cechy charakteru w skali 1–20 (jak atrybuty piłkarza). Wpływają na dobór zdań i na to, jak często ktoś zabiera głos. */
export interface CechyKomentatora {
  /** spokój (1) … wybuchowość (20): siła reakcji przy golu i okazji */
  temperament: number;
  humor: number;
  wiedzaTaktyczna: number;
  wiedzaHistoryczna: number;
  /** 20 = pełny obiektywizm, 1 = otwarcie kibicuje gospodarzom */
  obiektywizm: number;
  /** pomyłki i poprawki (K3), na K1 tylko zapisane */
  dokladnosc: number;
  /** jak często ekspert się wtrąca */
  gadatliwosc: number;
  /** odwaga ocen: krytyka pudła, spór z sędzią i z partnerem */
  odwaga: number;
}

/** Profil mowy z głosu urządzenia (etap A): stałe przesunięcie tempa i wysokości oraz preferencja głosu. */
export interface ProfilMowy {
  /** mnożnik tempa (sprawozdawca żwawiej, ekspert spokojniej) */
  tempo: number;
  /** mnożnik wysokości */
  ton: number;
  /** który z polskich głosów urządzenia (0 = najlepszy, 1 = drugi, gdy jest równie dobry) */
  glos: 0 | 1;
}

export interface OsobaKomentatora {
  /** trwały identyfikator: z klucza duetu i roli (K3: id z puli w stanie gry) */
  id: string;
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  /** wiek w sezonie 2026/27 (K4: starzenie co sezon) */
  wiek: number;
  /** stałe ziarno DNA: z niego liczone są cechy, głos i (K3) wygląd awatara */
  dna: number;
  rola: RolaKomentatora;
  grupa: GrupaKomentatorow;
  rodowod: Rodowod;
  cechy: CechyKomentatora;
  mowa: ProfilMowy;
  /** własne powiedzonka (oryginalne, z puli gry; K3 rozbuduje słownik osoby) */
  powiedzonka: string[];
}

export interface DuetKomentatorow {
  klucz: string;
  grupa: GrupaKomentatorow;
  rozgrywki: RodzajRozgrywek;
  sprawozdawca: OsobaKomentatora;
  ekspert: OsobaKomentatora;
  /** pkt 48 (sesja 7, reguła z realizmMeczu zatwierdzona przez koordynatora 23.12): skład komentarza wg realizacji szczebla —
   *  Ekstraklasa…II liga, puchary UEFA i kadry: duet TV; III–IV liga: jeden głos (region / stream); niżej: jeden amatorski głos
   *  ze streamu klubowego. Nigdy bez komentarza. Przy „jeden” i „amator” ekspert milczy (mówi sam sprawozdawca). */
  sklad: SkladKomentarza;
  /** K2: profil transmisji meczu (styl, atmosfera, oprawa) */
  profil: import("./profile").ProfilTransmisji;
  /** chemia duetu 0–1: niska oznacza częstszy spór (K3/K4: rośnie z liczbą wspólnych meczów) */
  chemia: number;
}

/** Dane meczu potrzebne do przydziału duetu. Bez trybu kariery: ten sam mecz daje ten sam duet w 4 karierach. */
export interface MeczDoPrzydzialu {
  /** K2: nazwa ligi gospodarza z danych gry — szczebel wg struktury województwa (duet/szczebel) */
  liga?: string;
  /** K2: drużyna rezerw (komentatorzy szczebla, na którym grają) */
  rezerwy?: boolean;
  /** id klubu gospodarza (stały duet lokalny jest przypisany do gospodarza) */
  dom: string;
  gosc: string;
  /** 1 = Ekstraklasa … 9 = klasa C (jak m.poziom) */
  poziom: number;
  rozgrywki?: RodzajRozgrywek;
  /** nazwa pucharu (STS PP, wojewódzki PP…) dla osobnych duetów pucharowych */
  puchar?: string;
  /** rozgrywki młodzieżowe (CLJ, juniorzy, kadry U15–U21) */
  mlodziez?: boolean;
  dyscyplina?: "pilka" | "futsal" | "plaza";
  /** województwo gospodarza: nazwiska regionalne u lokalnych i regionalnych komentatorów */
  woj?: string;
}
