// Prawdziwa obsada sezonu 2026/27 (kolejność ligowa kwalifikowanych drużyn i zdobywcy pucharów krajowych) — pierwszy sezon gry.
// Kolejne sezony generator symuluje (ligi zagraniczne z siły klubów). Polskie drużyny zawsze z tabel gry.
// ŹRÓDŁA: https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Champions_League (tabela uczestników, droga wejścia),
//         https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Europa_League (CW = zdobywca pucharu, 3rd/4th/5th…),
//         https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Conference_League
// Kolejność w ramach miejsc premiowanych fazą ligową LM (np. Anglia 1–4) — wg kolejności listy (gdy źródło nie podaje miejsc,
// porządek nie zmienia drogi wejścia). Karviná (CZE) wykluczona za ustawianie meczów — miejsce wg UEFA (Hradec Králové).
export interface ObsadaKraju { liga: string[]; puchar?: string }

export const OBSADA_2026: Record<string, ObsadaKraju> = {
  ENG: { liga: ["Arsenal", "Manchester City", "Manchester United", "Aston Villa", "Liverpool", "AFC Bournemouth", "Sunderland"] },
  ITA: { liga: ["Inter Mediolan", "Napoli", "AS Roma", "Como 1907", "AC Milan", "Juventus"] },
  ESP: { liga: ["FC Barcelona", "Real Madryt", "Villarreal", "Atletico Madryt", "Real Betis", "Celta de Vigo"], puchar: "Real Sociedad" },
  GER: { liga: ["Bayern Monachium", "Borussia Dortmund", "RB Lipsk", "VfB Stuttgart", "1899 Hoffenheim", "Bayer Leverkusen"] },
  FRA: { liga: ["Paris Saint-Germain", "RC Lens", "Lille OSC", "Olympique Lyon", "Olympique Marsylia", "Stade Rennais"] },
  NED: { liga: ["PSV Eindhoven", "Feyenoord", "NEC Nijmegen", "FC Twente Enschede"], puchar: "AZ Alkmaar" },
  POR: { liga: ["FC Porto", "Sporting Lizbona", "Benfica"], puchar: "Torreense" },
  BEL: { liga: ["Club Brugge", "Union Saint-Gilloise", "Sint-Truiden", "Anderlecht"] },
  CZE: { liga: ["Slavia Praga", "Sparta Praga", "Viktoria Plzen", "Hradec Králové"] },
  TUR: { liga: ["Galatasaray", "Fenerbahce"], puchar: "Trabzonspor" },
  NOR: { liga: ["Viking Stavanger", "Bodø/Glimt", "Tromsø IL"], puchar: "Lillestrøm SK" },
  GRE: { liga: ["AEK Ateny", "Olympiakos", "PAOK Saloniki"], puchar: "OFI Kreta" },
  AUT: { liga: ["LASK", "Sturm Graz", "FC Salzburg"] },
  SCO: { liga: ["Celtic", "Hearts FC", "Rangers"] },
  DEN: { liga: ["AGF Aarhus"], puchar: "FC Midtjylland" },
  SUI: { liga: ["FC Thun"], puchar: "FC Sankt Gallen" },
  ISR: { liga: ["Hapoel Beer Szewa"], puchar: "Maccabi Tel Awiw" },
  CYP: { liga: ["Omonia Nicosia"], puchar: "Pafos FC" },
  SWE: { liga: ["Mjällby AIF", "Hammarby IF"] },
  CRO: { liga: ["Dinamo Zagrzeb", "Hajduk Split"], puchar: "Dinamo Zagrzeb" },
  SRB: { liga: ["Crvena zvezda", "Vojvodina Novi Sad"], puchar: "Crvena zvezda" },
  UKR: { liga: ["Szachtar Donieck", "ŁNZ Czerkasy", "Polissya Zhytomyr"], puchar: "Dynamo Kijów" }, // ŁNZ i Połissia — LK, II runda el. (zgłoszenia UEFA 2026/27)
  HUN: { liga: ["ETO Györ"], puchar: "Ferencváros" },
  ROU: { liga: ["Universitatea Craiova", "Universitatea Cluj"], puchar: "Universitatea Craiova" },
  SVK: { liga: ["Slovan Bratislava"], puchar: "MSK Zilina" },
  SVN: { liga: ["NK Celje"], puchar: "Aluminij" },
  BUL: { liga: ["Lewski Sofia"], puchar: "CSKA Sofia" },
  AZE: { liga: ["Sabah FK", "Qarabag"], puchar: "Sabah FK" },
  IRL: { liga: ["Shamrock Rovers", "Derry City"], puchar: "Shamrock Rovers" },
  MDA: { liga: ["Petrocub Hîncesti"], puchar: "Szeryf Tyraspol" },
  ISL: { liga: ["Vikingur Reykjavik"], puchar: "Vestri" },
  BIH: { liga: ["Borac Banja Luka"] }, ARM: { liga: ["Ararat-Armenia"] }, LVA: { liga: ["Riga FC"] }, KOS: { liga: ["FC Drita"] },
  FIN: { liga: ["KuPS Kuopio"] }, KAZ: { liga: ["Kajrat Ałmaty"] }, FRO: { liga: ["KI Klaksvik"] }, MLT: { liga: ["Floriana"] },
  NIR: { liga: ["Larne FC"] }, LTU: { liga: ["Kauno Žalgiris"] }, EST: { liga: ["Flora Tallinn"] }, ALB: { liga: ["Egnatia Rrogozhinë"] },
  MNE: { liga: ["Sutjeska Niksic"] }, LUX: { liga: ["Atert Bissen"] }, WAL: { liga: ["The New Saints"] }, GEO: { liga: ["Iberia 1999"] },
  MKD: { liga: ["Vardar Skopje"] }, BLR: { liga: ["ML Witebsk"] }, AND: { liga: ["Inter Club d'Escaldes"] }, GIB: { liga: ["Lincoln Red Imps"] },
  SMR: { liga: ["Tre Fiori"] },
};

/** Obrońcy tytułów przed sezonem 2026/27 (zwycięzcy 2025/26): LM — PSG, LE — Aston Villa, LK — Crystal Palace (źródła jw.). */
export const OBROCY_2026 = { LM: "Paris Saint-Germain", LE: "Aston Villa", LK: "Crystal Palace" } as const;
