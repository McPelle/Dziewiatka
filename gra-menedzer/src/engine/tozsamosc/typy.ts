// Tożsamość zawodnika (łatka 2.1.10) — osobowość i pochodzenie. Wspólne dla kariery zawodnika, zawodnika tworzonego przez
// menedżera i każdego generowanego piłkarza: brak pola (lub brak pozycji w polu) = wartość z DNA osoby, deterministycznie
// (rdzen.ts). Zapis: Zawodnik.tozsamosc — wszystkie pola opcjonalne, więc stare zapisy gry wczytują się bez migracji.

/** Charakter: lider szatni / cichy profesjonalista / porywczy (temperament) / showman. */
export type CharakterZawodnika = "lider" | "cichy" | "porywczy" | "showman";
/** Ścieżka do piłki seniorskiej (opis startu kariery). */
export type SciezkaKariery = "akademia" | "poznyTalent" | "powrotZZagranicy";
/** Typ agenta, z którym zawodnik chce pracować (wpływ na prowizję, twardość żądań i oferty z zagranicy). */
export type TypAgenta = "chciwy" | "lojalny" | "zagraniczny";
/** Rodzina: wsparcie / presja wyników / przeprowadzka bliżej klubu (wydarzenie w „Życiu”). */
export type TypRodziny = "wsparcie" | "presja" | "przeprowadzka";
export type IdCieszynki = "samolot" | "wslizg" | "salut" | "serce" | "zKolega" | "herb" | "uciszenie" | "dlaRodziny" | "doLawki" | "przewrot";
export type IdCelu = "ekstraklasa" | "kadra" | "gole100" | "zagranica" | "wierny";
/** Rytuał przedmeczowy (łatka 2.1.11): tekst w tunelu / raporcie dnia, mały bonus opanowania w silnikach meczu (rdzen.ts). */
export type IdRytualu = "prawaNoga" | "sluchawki" | "murawa" | "posilek" | "skarpety" | "ostatni" | "niebo" | "skok" | "kibice";
/** Styl gry (łatka 2.1.11): wagi zdarzeń w silnikach meczu (rdzen.ts WPLYW_STYLU); „klasyczny” — bez przesunięć. */
export type IdStylu = "klasyczny" | "drybler" | "rozgrywajacy" | "boxToBox" | "lis" | "odbiorca" | "staleFragmenty";

export interface TozsamoscZawodnika {
  charakter?: CharakterZawodnika;
  /** wybrane cieszynki (1–4) i ulubiona — na ważne gole */
  cieszynki?: IdCieszynki[];
  ulubiona?: IdCieszynki;
  /** pochodzenie: miasto i województwo z danych gry (Zawodnik.pochodzenie = miasto — biografia i dojazdy) */
  woj?: string;
  /** klub młodzieżowy — klub istniejący w świecie gry (niższe ligi) */
  klubMlodziezowyId?: string;
  klubMlodziezowy?: string;
  sciezka?: SciezkaKariery;
  agent?: TypAgenta;
  rodzina?: TypRodziny;
  cel?: IdCelu;
  /** ukończone etapy celu kariery (id etapów) */
  celEtapy?: string[];
  /** rytuał przedmeczowy i styl gry (łatka 2.1.11: działają w silnikach meczu, relacjach i raporcie dnia) */
  rytual?: IdRytualu;
  styl?: IdStylu;
  /** nagrody celu kariery: premia do ofert sponsorskich (proc., łącznie najwyżej 15) */
  bonusSponsor?: number;
  /** przeprowadzka rodziny już się odbyła (dzień gry) */
  przeprowadzkaDzien?: number;
  /** agent przyniósł zainteresowanie klubu z zagranicy (etap celu „Kariera międzynarodowa”) */
  zainteresowanieZagr?: boolean;
  /** ostatni klub, w którym „powrót do domu” był ogłoszony (bez dubli) */
  powrotKlub?: string;
}
