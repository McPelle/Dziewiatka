// Typy generatora transmisji i komentarza meczowego (engine/generatorTransmisji).

/** Rodzaj medium — zależy od szczebla rozgrywek (i deterministycznie od klubu gospodarza). */
export type Medium =
  | "tv" //        Ekstraklasa — ogólnopolska telewizja (wymyślona stacja), sprawozdawca + ekspert w studiu
  | "region" //    I liga — regionalne pasmo telewizyjne
  | "stream" //    II–III liga — stream na kanale klubowym gospodarza (sympatia dla „naszych”)
  | "radio" //     IV liga, V liga, okręgówka — lokalne radio (opis dla słuchaczy)
  | "tekst" //     okręgówka / klasa A — relacja tekstowa na profilu klubu (+ komentarze kibiców)
  | "kibic"; //    klasa B / C — kibic z telefonem (+ szwagier obok)

/** Osobowość głównego głosu (sprawozdawcy / admina / kibica). */
export type CharakterS = "emocjonalny" | "rzeczowy" | "poeta" | "gawedziarz";
/** Osobowość drugiego głosu (eksperta / gościa / komentujących). */
export type CharakterE = "taktyk" | "zrzeda" | "luzak" | "byly_napastnik" | "byly_bramkarz";

export interface Glos {
  imie: string;
  nazwisko: string;
  /** Jak go przedstawić (np. „sprawozdawca”, „były obrońca, dziś trener juniorów”). */
  rola: string;
  charakter: CharakterS | CharakterE;
  /** Ulubione powiedzonko (używane oszczędnie). */
  powiedzonko: string;
}

export interface Ekipa {
  medium: Medium;
  /** Nazwa stacji / kanału / profilu (zawsze wymyślona albo opisowa). */
  stacja: string;
  /** Krótki dopisek do nagłówka transmisji (np. „transmisja na żywo”, „relacja minuta po minucie”). */
  format: string;
  s: Glos;
  e: Glos;
  /** Id klubu, „po którego stronie” jest medium (stream, profil, kibic) — null = neutralne. */
  nasz: string | null;
}

export type TypLinii = "gol" | "akcja" | "kartka" | "zmiana" | "uraz" | "info" | "staty" | "ciekawostka" | "studio" | "kibice" | "var" | "karny";

export interface LiniaTransmisji {
  min: string;
  /** "s" — główny głos, "e" — drugi głos (ekspert / komentarz kibica / szwagier). */
  kto: "s" | "e";
  tekst: string;
  typ: TypLinii;
}

/** Stan transmisji jednego meczu (trzymany w MeczLive.transmisja — przeżywa zapis/wznowienie meczu). */
export interface StanTransmisji {
  wersja: 1;
  ziarno: number;
  licznik: number;
  ekipa: Ekipa;
  linie: LiniaTransmisji[]; // najnowsze na początku
  /** Ile zdarzeń z tablic meczu już skomentowano. */
  wid: { gole: number; kartki: number; urazy: number; zmiany: number; celne: [number, number]; strz: [number, number]; slupki: [number, number] };
  /** Podpis najnowszego przetworzonego wpisu silnika (min|tekst). */
  ostKom?: string;
  ostMin: number;
  ostPolowa: number;
  /** Minuta ostatniej linii „wypełniacza” (żeby nie gadać bez przerwy). */
  ostWyp: number;
  /** Klucze fragmentów użytych w tym meczu. */
  uzyte: string[];
  /** Hasze całych zdań w tym meczu (zero powtórzeń). */
  hasze: number[];
  /** Użyte ciekawostki (id faktów). */
  fakty: string[];
  /** Kontekst ustalony przy starcie (pogoda, widzowie, derby, godzina). */
  kontekst: KontekstMeczu;
  przed?: StudioPrzed;
  po?: StudioPo;
  zakonczona?: boolean;
}

export interface KontekstMeczu {
  pogoda?: string; // kod: slonce | pochmurno | wiatr | deszcz | sztorm | snieg | mroz | mgla | upal
  widzowie?: number;
  derby?: string | null;
  godz?: string;
  noc?: boolean;
  puchar?: string;
  /** Stacja wymuszona przez rozgrywki (puchar: oprawa TV rundy z generatorPucharow/oprawa.ts). */
  stacja?: { medium: Medium; stacja: string; format: string };
}

export interface StudioPrzed {
  zapowiedz: string[];
  sklady: { klub: string; formacja: string; xi: string[]; uwagi: string[] }[];
  klucz: string[];
  typ: string;
}

export interface StudioPo {
  oceny: { id: string; nazwisko: string; klub: string; ocena: number }[];
  zawodnikMeczu: { id: string; tekst: string } | null;
  analiza: string[];
  naglowki: string[];
}

/** Pamięć fraz między meczami (StanGry.transmisja) — ostatnio użyte klucze fragmentów. */
export interface PamiecTransmisji {
  ostatnie: string[];
  mecze: number;
}
