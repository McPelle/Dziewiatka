// Podział terytorialny 16 wojewódzkich ZPN w sezonie 2026/27: okręgi/podokręgi (OZPN, PPN, podokręgi Śl. ZPN, podokręgi
// Podkarpackiego ZPN) i reguły rozpoznawania podokręgu z nazwy grupy (liga okręgowa / klasa A / B / C).
// Moduł danych — bez importów silnika. Używa go src/engine/generatorPrzynaleznosci/ (README tamże).
//
// Źródła (stan 12.2026):
//  • lista jednostek: etapy Pucharu Polski na szczeblu okręgów/podokręgów ZPN 2026/27 i nazwy grup rozgrywek w kalendarzu
//    regiowyniki.pl (system rozgrywek ZPN — „Extranet”): https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/<Województwo>/
//    (np. …/Malopolskie/Puchar_Polski/OZPN_Krakow/, …/PPN_Wieliczka/, …/Slaskie/Puchar_Polski/Slaski_ZPN_-_Rybnik/),
//  • statuty i regulaminy rozgrywek ZPN 2026/27 (strony związków w polu `www`; regulaminy wskazane w scripts/wojewodztwa/konfig
//    i w nagłówkach plików src/data/<województwo>.ts),
//  • przypisanie gmin i powiatów do jednostek: z grup, w których kluby grają w 2026/27 (scripts/przynaleznosc/buduj.ts —
//    gmina z położenia stadionu, PRG/TERYT), wynik w src/data/przynaleznosc/<woj>.ts.
// ZPN bez podokręgów (rozgrywki wszystkich klas prowadzi Wydział Gier ZPN, grupy wyłącznie terytorialne):
// opolski, podlaski, świętokrzyski, warmińsko-mazurski, zachodniopomorski — jednostką jest sam ZPN.

export type TypJednostki = "ZPN" | "OZPN" | "PPN" | "podokręg";
/** Rodzaj ligi (szczebel wojewódzki). */
export type RodzajLigi = "IV" | "V" | "OKR" | "A" | "B" | "C";

export interface JednostkaZpn {
  id: string;            // stały identyfikator, np. "MZPN/Wieliczka"
  nazwa: string;         // „PPN Wieliczka”, „OZPN Kraków”, „Podokręg Rybnik”
  typ: TypJednostki;
  siedziba: string;
  nad?: string;          // jednostka nadrzędna (PPN → OZPN w Małopolsce)
  zrodlo: string;        // URL etapu Pucharu Polski / strony jednostki
}
export interface RegulaNazwy {
  rodzaje: RodzajLigi[]; // których lig dotyczy
  wzor: RegExp;          // wzorzec w nazwie grupy (albo w nazwie ścieżki przy `zeSciezki`)
  jednostki: string[];   // id jednostek obejmowanych przez grupę
  zeSciezki?: boolean;   // wzorzec dopasowywany do nazw ścieżek (grupy numerowane, podokręg w nazwie ścieżki)
}
export interface PodzialZpn {
  woj: string;
  kod: string;           // kod ZPN w grze (engine/zpn.ts, wojewodztwaGen)
  nazwa: string;
  skrot: string;
  www: string;
  bezPodokregow?: boolean;
  /** Najniższa klasa rozgrywek jednostki, gdy niższej w 2026/27 nie ma (linia klubu kończy się na niej — bez grupy wirtualnej). */
  najnizszaKlasa?: Record<string, { rodzaj: RodzajLigi; zrodlo: string }>;
  jednostki: JednostkaZpn[];
  reguly: RegulaNazwy[];
  zrodla: string[];
  opis: string;
}

const RW = "https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027";
const J = (zpn: string, n: string, typ: TypJednostki, nazwa: string, siedziba: string, zrodlo: string, nad?: string): JednostkaZpn =>
  ({ id: `${zpn}/${n}`, nazwa, typ, siedziba, zrodlo, ...(nad ? { nad: `${zpn}/${nad}` } : {}) });
const NIZSZE: RodzajLigi[] = ["OKR", "A", "B", "C"];

export const PODZIAL_ZPN: PodzialZpn[] = [
  {
    woj: "dolnośląskie", kod: "DOL", nazwa: "Dolnośląski Związek Piłki Nożnej", skrot: "DZPN", www: "https://dzpn.pl",
    jednostki: [
      J("DOL", "Wrocław", "OZPN", "OZPN Wrocław", "Wrocław", `${RW}/Dolnoslaskie/Puchar_Polski/OZPN_Wroclaw/`),
      J("DOL", "Legnica", "OZPN", "OZPN Legnica", "Legnica", `${RW}/Dolnoslaskie/Puchar_Polski/OZPN_Legnica/`),
      J("DOL", "Wałbrzych", "OZPN", "OZPN Wałbrzych", "Wałbrzych", `${RW}/Dolnoslaskie/Puchar_Polski/OZPN_Walbrzych/`),
      J("DOL", "Jelenia Góra", "OZPN", "OZPN Jelenia Góra", "Jelenia Góra", `${RW}/Dolnoslaskie/Puchar_Polski/OZPN_Jelenia_Gora/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Wrocław\b/, jednostki: ["DOL/Wrocław"] },
      { rodzaje: NIZSZE, wzor: /\(Legnica\b/, jednostki: ["DOL/Legnica"] },
      { rodzaje: NIZSZE, wzor: /\(Wałbrzych\b/, jednostki: ["DOL/Wałbrzych"] },
      { rodzaje: NIZSZE, wzor: /\(Jelenia Góra\b/, jednostki: ["DOL/Jelenia Góra"] },
    ],
    zrodla: ["https://dzpn.pl", `${RW}/Dolnoslaskie/`, "Regulamin Rozgrywek DZPN 2026/27 v1.3"],
    opis: "4 okręgowe ZPN (Wrocław, Legnica, Wałbrzych, Jelenia Góra) — każdy prowadzi własną klasę okręgową, klasy A i B; w OZPN Wałbrzych etapy Pucharu Polski prowadzą też PPN Kłodzko i PPN Świdnica.",
  },
  {
    woj: "kujawsko-pomorskie", kod: "KP", nazwa: "Kujawsko-Pomorski Związek Piłki Nożnej", skrot: "K-PZPN", www: "https://kpzpn.pl",
    jednostki: [
      J("KP", "Bydgoszcz", "OZPN", "OZPN Bydgoszcz", "Bydgoszcz", `${RW}/Kujawsko-Pomorskie/Puchar_Polski/OZPN_Bydgoszcz/`),
      J("KP", "Toruń", "OZPN", "OZPN Toruń", "Toruń", `${RW}/Kujawsko-Pomorskie/Puchar_Polski/OZPN_Torun/`),
      J("KP", "Włocławek", "OZPN", "OZPN Włocławek", "Włocławek", `${RW}/Kujawsko-Pomorskie/Puchar_Polski/OZPN_Wloclawek/`),
    ],
    reguly: [
      { rodzaje: ["A", "B"], wzor: /— Bydgoszcz\b/, jednostki: ["KP/Bydgoszcz"] },
      { rodzaje: ["A", "B"], wzor: /— Toruń(?![A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż])/, jednostki: ["KP/Toruń"] },
      { rodzaje: ["A", "B"], wzor: /— Włocławek\b/, jednostki: ["KP/Włocławek"] },
    ],
    zrodla: ["https://kpzpn.pl", `${RW}/Kujawsko-Pomorskie/`],
    opis: "3 okręgi (Bydgoszcz, Toruń, Włocławek) prowadzą klasy A i B; dwie grupy klasy okręgowej K-PZPN są wspólne (terytorialne).",
  },
  {
    woj: "lubelskie", kod: "LUBL", nazwa: "Lubelski Związek Piłki Nożnej", skrot: "LZPN", www: "https://www.lzpn.pl",
    jednostki: [
      J("LUBL", "Lublin", "OZPN", "OZPN Lublin", "Lublin", `${RW}/Lubelskie/Puchar_Polski/OZPN_Lublin/`),
      J("LUBL", "Biała Podlaska", "OZPN", "OZPN Biała Podlaska", "Biała Podlaska", `${RW}/Lubelskie/Puchar_Polski/OZPN_Biala_Podlaska/`),
      J("LUBL", "Chełm", "OZPN", "OZPN Chełm", "Chełm", `${RW}/Lubelskie/Puchar_Polski/OZPN_Chelm/`),
      J("LUBL", "Zamość", "OZPN", "OZPN Zamość", "Zamość", `${RW}/Lubelskie/Puchar_Polski/OZPN_Zamosc/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Lublin\b/, jednostki: ["LUBL/Lublin"] },
      { rodzaje: NIZSZE, wzor: /\(Biała Podlaska\b/, jednostki: ["LUBL/Biała Podlaska"] },
      { rodzaje: NIZSZE, wzor: /\(Chełm\b/, jednostki: ["LUBL/Chełm"] },
      { rodzaje: NIZSZE, wzor: /\(Zamość(?![A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż])/, jednostki: ["LUBL/Zamość"] },
    ],
    zrodla: ["https://www.lzpn.pl/regulaminy", `${RW}/Lubelskie/`],
    opis: "4 okręgi (Lublin, Biała Podlaska, Chełm, Zamość): każdy ma klasę okręgową, A i B; klasa B awansuje do klasy A swojego okręgu (zał. 7 LZPN).",
  },
  {
    woj: "lubuskie", kod: "LUB", nazwa: "Lubuski Związek Piłki Nożnej", skrot: "LZPN Zielona Góra", www: "https://lzpn.org.pl",
    jednostki: [
      J("LUB", "Gorzów Wlkp.", "OZPN", "OZPN Gorzów Wielkopolski", "Gorzów Wielkopolski", `${RW}/Lubuskie/Puchar_Polski/OZPN_Gorzow_Wielkopolski/`),
      J("LUB", "Zielona Góra", "OZPN", "OZPN Zielona Góra", "Zielona Góra", `${RW}/Lubuskie/Puchar_Polski/OZPN_Zielona_Gora/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Gorzów Wlkp\./, jednostki: ["LUB/Gorzów Wlkp."] },
      { rodzaje: NIZSZE, wzor: /\(Zielona Góra\b/, jednostki: ["LUB/Zielona Góra"] },
    ],
    zrodla: ["https://lzpn.org.pl", `${RW}/Lubuskie/`, "Regulamin rozgrywek IV ligi i niższych klas LZPN 2026/27 (uchwała 26/2026), art. 17"],
    opis: "2 podokręgi: Gorzów Wlkp. (północ) i Zielona Góra (południe) — klasa okręgowa, A i B; klasa B Zielonej Góry w grupach powiatowych.",
  },
  {
    woj: "łódzkie", kod: "LOD", nazwa: "Łódzki Związek Piłki Nożnej", skrot: "ŁZPN", www: "https://lodzkizpn.pl",
    jednostki: [
      J("LOD", "Łódź", "OZPN", "OZPN Łódź", "Łódź", `${RW}/Lodzkie/Puchar_Polski/OZPN_Lodz/`),
      J("LOD", "Piotrków Trybunalski", "OZPN", "OZPN Piotrków Trybunalski", "Piotrków Trybunalski", `${RW}/Lodzkie/Puchar_Polski/OZPN_Piotrkow_Tryb/`),
      J("LOD", "Sieradz", "OZPN", "OZPN Sieradz", "Sieradz", `${RW}/Lodzkie/Puchar_Polski/OZPN_Sieradz/`),
      J("LOD", "Skierniewice", "OZPN", "OZPN Skierniewice", "Skierniewice", `${RW}/Lodzkie/Puchar_Polski/OZPN_Skierniewice/`),
    ],
    reguly: [
      { rodzaje: ["OKR"], wzor: /\(Łódź\)/, jednostki: ["LOD/Łódź"] },
      { rodzaje: ["OKR"], wzor: /\(Piotrków Trybunalski\)/, jednostki: ["LOD/Piotrków Trybunalski"] },
      { rodzaje: ["OKR"], wzor: /\(Sieradz\)/, jednostki: ["LOD/Sieradz"] },
      { rodzaje: ["OKR"], wzor: /\(Skierniewice\)/, jednostki: ["LOD/Skierniewice"] },
      { rodzaje: ["B"], wzor: /— Łódź \//, jednostki: ["LOD/Łódź"], zeSciezki: true },
      { rodzaje: ["B"], wzor: /— Piotrków Trybunalski \//, jednostki: ["LOD/Piotrków Trybunalski"], zeSciezki: true },
      { rodzaje: ["B"], wzor: /— Sieradz \//, jednostki: ["LOD/Sieradz"], zeSciezki: true },
      { rodzaje: ["B"], wzor: /— Skierniewice \//, jednostki: ["LOD/Skierniewice"], zeSciezki: true },
    ],
    zrodla: ["https://lodzkizpn.pl", `${RW}/Lodzkie/`, "Regulamin Rozgrywek ŁZPN 2026/27 (RR_ŁZPN_2627_180626.pdf) i Aneks nr 1"],
    opis: "4 okręgi (Łódź, Piotrków Tryb., Sieradz, Skierniewice) — klasa okręgowa okręgu; klasy A (gr. I–VIII) i B (gr. I–XII) numerowane w całym ŁZPN, ale przypisane do okręgów.",
  },
  {
    woj: "małopolskie", kod: "MZPN", nazwa: "Małopolski Związek Piłki Nożnej", skrot: "MZPN", www: "https://mzpnkrakow.pl",
    // PPN Gorlice nie prowadzi klasy B w 2026/27 (lista grup klasy B MZPN bez Gorlic) — kluby gorlickie kończą na klasie A
    najnizszaKlasa: { "MZPN/Gorlice": { rodzaj: "A", zrodlo: `${RW}/Malopolskie/Klasa_B/` } },
    jednostki: [
      J("MZPN", "OZPN Kraków", "OZPN", "OZPN Kraków", "Kraków", `${RW}/Malopolskie/Puchar_Polski/OZPN_Krakow/`),
      J("MZPN", "OZPN Nowy Sącz", "OZPN", "OZPN Nowy Sącz", "Nowy Sącz", `${RW}/Malopolskie/Puchar_Polski/OZPN_Nowy_Sacz/`),
      J("MZPN", "OZPN Tarnów", "OZPN", "OZPN Tarnów", "Tarnów", `${RW}/Malopolskie/Puchar_Polski/OZPN_Tarnow/`),
      J("MZPN", "Kraków", "PPN", "PPN Kraków", "Kraków", `${RW}/Malopolskie/Puchar_Polski/PPN_Krakow/`, "OZPN Kraków"),
      J("MZPN", "Chrzanów", "PPN", "PPN Chrzanów", "Chrzanów", `${RW}/Malopolskie/Puchar_Polski/PPN_Chrzanow/`, "OZPN Kraków"),
      J("MZPN", "Myślenice", "PPN", "PPN Myślenice", "Myślenice", `${RW}/Malopolskie/Puchar_Polski/PPN_Myslenice/`, "OZPN Kraków"),
      J("MZPN", "Olkusz", "PPN", "PPN Olkusz", "Olkusz", `${RW}/Malopolskie/Puchar_Polski/PPN_Olkusz/`, "OZPN Kraków"),
      J("MZPN", "Oświęcim", "PPN", "PPN Oświęcim", "Oświęcim", `${RW}/Malopolskie/Puchar_Polski/PPN_Oswiecim/`, "OZPN Kraków"),
      J("MZPN", "Wadowice", "PPN", "PPN Wadowice", "Wadowice", `${RW}/Malopolskie/Puchar_Polski/PPN_Wadowice/`, "OZPN Kraków"),
      J("MZPN", "Wieliczka", "PPN", "PPN Wieliczka", "Wieliczka", `${RW}/Malopolskie/Puchar_Polski/PPN_Wieliczka/`, "OZPN Kraków"),
      J("MZPN", "Nowy Sącz", "PPN", "PPN Nowy Sącz", "Nowy Sącz", `${RW}/Malopolskie/Puchar_Polski/PPN_Nowy_Sacz/`, "OZPN Nowy Sącz"),
      J("MZPN", "Gorlice", "PPN", "PPN Gorlice", "Gorlice", `${RW}/Malopolskie/Puchar_Polski/PPN_Gorlice/`, "OZPN Nowy Sącz"),
      J("MZPN", "Limanowa", "PPN", "PPN Limanowa", "Limanowa", `${RW}/Malopolskie/Puchar_Polski/PPN_Limanowa/`, "OZPN Nowy Sącz"),
      J("MZPN", "Podhale", "PPN", "PPN Podhale", "Nowy Targ", `${RW}/Malopolskie/Puchar_Polski/PPN_Podhale/`, "OZPN Nowy Sącz"),
      J("MZPN", "Tarnów", "PPN", "PPN Tarnów", "Tarnów", `${RW}/Malopolskie/Puchar_Polski/PPN_Tarnow/`, "OZPN Tarnów"),
      J("MZPN", "Bochnia", "PPN", "PPN Bochnia", "Bochnia", `${RW}/Malopolskie/Puchar_Polski/PPN_Bochnia/`, "OZPN Tarnów"),
      J("MZPN", "Brzesko", "PPN", "PPN Brzesko", "Brzesko", `${RW}/Malopolskie/Puchar_Polski/PPN_Brzesko/`, "OZPN Tarnów"),
      J("MZPN", "Żabno", "PPN", "PPN Żabno", "Żabno", `${RW}/Malopolskie/Puchar_Polski/PPN_Zabno/`, "OZPN Tarnów"),
    ],
    reguly: [
      // klasy A/B: grupy podokręgów (PPN)
      { rodzaje: ["A", "B", "C"], wzor: /\(Kraków (I|II|III|IV)\)/, jednostki: ["MZPN/Kraków"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Chrzanów\)/, jednostki: ["MZPN/Chrzanów"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Myślenice\)/, jednostki: ["MZPN/Myślenice"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Olkusz\)/, jednostki: ["MZPN/Olkusz"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Oświęcim\)/, jednostki: ["MZPN/Oświęcim"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Wadowice( I| II)?\)/, jednostki: ["MZPN/Wadowice"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Wieliczka\)/, jednostki: ["MZPN/Wieliczka"] },
      // „Klasa A (Nowy Sącz-Gorlice)” = grupa PPN Gorlice (same kluby pow. gorlickiego); PPN Nowy Sącz ma własną klasę A
      { rodzaje: ["A", "B", "C"], wzor: /\(Nowy Sącz-Gorlice\)/, jednostki: ["MZPN/Gorlice"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Nowy Sącz\)/, jednostki: ["MZPN/Nowy Sącz"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Gorlice\)/, jednostki: ["MZPN/Gorlice"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Limanowa\)/, jednostki: ["MZPN/Limanowa"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Podhale( I| II)?\)/, jednostki: ["MZPN/Podhale"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Bochnia\)|Tarnów I \(Bochnia\)/, jednostki: ["MZPN/Bochnia"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Brzesko\)|Tarnów II \(Brzesko\)/, jednostki: ["MZPN/Brzesko"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Żabno\)|Tarnów III \(Żabno\)/, jednostki: ["MZPN/Żabno"] },
      { rodzaje: ["A", "B", "C"], wzor: /\(Tarnów (IV|V)\b/, jednostki: ["MZPN/Tarnów"] },
      // ligi okręgowe: grupy okręgów (OZPN)
      { rodzaje: ["OKR"], wzor: /\(Kraków|\(Chrzanów\)/, jednostki: ["MZPN/OZPN Kraków"] },
      { rodzaje: ["OKR"], wzor: /\(Nowy Sącz-Gorlice\)|\(Limanowa-Podhale\)/, jednostki: ["MZPN/OZPN Nowy Sącz"] },
      { rodzaje: ["OKR"], wzor: /\(Bochnia-Brzesko\)|\(Żabno-Tarnów\)/, jednostki: ["MZPN/OZPN Tarnów"] },
      { rodzaje: ["V"], wzor: /\(zachód\)/, jednostki: ["MZPN/OZPN Kraków"] },
      { rodzaje: ["V"], wzor: /\(wschód\)/, jednostki: ["MZPN/OZPN Nowy Sącz", "MZPN/OZPN Tarnów"] },
    ],
    zrodla: ["https://mzpnkrakow.pl", `${RW}/Malopolskie/`],
    opis: "3 okręgi (OZPN Kraków, Nowy Sącz, Tarnów) i 15 podokręgów (PPN). Ligi okręgowe: Kraków I–III, Chrzanów, Nowy Sącz I (Nowy Sącz-Gorlice), Nowy Sącz II (Limanowa-Podhale), Tarnów I (Bochnia-Brzesko), Tarnów II (Żabno-Tarnów); klasy A i B prowadzą podokręgi.",
  },
  {
    woj: "mazowieckie", kod: "MAZ", nazwa: "Mazowiecki Związek Piłki Nożnej", skrot: "MZPN Warszawa", www: "https://mzpn.pl",
    jednostki: [
      J("MAZ", "Warszawa", "OZPN", "OZPN Warszawa", "Warszawa", `${RW}/Mazowieckie/Puchar_Polski/OZPN_Warszawa/`),
      J("MAZ", "Ciechanów-Ostrołęka", "OZPN", "OZPN Ciechanów-Ostrołęka", "Ciechanów", `${RW}/Mazowieckie/Puchar_Polski/OZPN_Ciechanow-Ostroleka/`),
      J("MAZ", "Płock", "OZPN", "OZPN Płock", "Płock", `${RW}/Mazowieckie/Puchar_Polski/OZPN_Plock/`),
      J("MAZ", "Radom", "OZPN", "OZPN Radom", "Radom", `${RW}/Mazowieckie/Puchar_Polski/OZPN_Radom/`),
      J("MAZ", "Siedlce", "OZPN", "OZPN Siedlce", "Siedlce", `${RW}/Mazowieckie/Puchar_Polski/OZPN_Siedlce/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Warszawa\b/, jednostki: ["MAZ/Warszawa"] },
      { rodzaje: NIZSZE, wzor: /\(Ciechanów|\(Ostrołęka/, jednostki: ["MAZ/Ciechanów-Ostrołęka"] },
      { rodzaje: NIZSZE, wzor: /\(Płock\b/, jednostki: ["MAZ/Płock"] },
      { rodzaje: NIZSZE, wzor: /\(Radom\b/, jednostki: ["MAZ/Radom"] },
      { rodzaje: NIZSZE, wzor: /\(Siedlce\b/, jednostki: ["MAZ/Siedlce"] },
    ],
    zrodla: ["https://mzpn.pl", `${RW}/Mazowieckie/`, "Zasady awansów i spadków w rozgrywkach seniorów po sezonie 2026/27 (mzpn.pl)"],
    opis: "5 okręgów (Warszawa, Ciechanów-Ostrołęka, Płock, Radom, Siedlce): ligi okręgowe, klasy A i B okręgów; V liga w 2 grupach terytorialnych.",
  },
  {
    woj: "opolskie", kod: "OPO", nazwa: "Opolski Związek Piłki Nożnej", skrot: "OZPN", www: "https://pilkaopolska.pl", bezPodokregow: true,
    jednostki: [J("OPO", "Opole", "ZPN", "Wydział Gier OZPN (bez podokręgów)", "Opole", `${RW}/Opolskie/Puchar_Polski/Opolski_ZPN/`)],
    reguly: [],
    zrodla: ["https://pilkaopolska.pl", `${RW}/Opolskie/`, "Regulamin rozgrywek OZPN 2026/27 (uchwała 14/2026), § 21"],
    opis: "Brak podokręgów — wszystkie klasy prowadzi Wydział Gier OZPN; grupy klasy okręgowej (2), A (4) i B (13) terytorialne wg powiatów.",
  },
  {
    woj: "podkarpackie", kod: "PKR", nazwa: "Podkarpacki Związek Piłki Nożnej", skrot: "PZPN Rzeszów", www: "https://podkarpackizpn.pl",
    jednostki: [
      J("PKR", "Rzeszów", "podokręg", "Podokręg Rzeszów", "Rzeszów", `${RW}/Podkarpackie/Puchar_Polski/ZPN_Rzeszow-Debica/`),
      J("PKR", "Dębica", "podokręg", "Podokręg Dębica", "Dębica", `${RW}/Podkarpackie/Puchar_Polski/ZPN_Rzeszow-Debica/`),
      J("PKR", "Jarosław", "podokręg", "Podokręg Jarosław", "Jarosław", `${RW}/Podkarpackie/Puchar_Polski/ZPN_Jaroslaw/`),
      J("PKR", "Krosno", "podokręg", "Podokręg Krosno", "Krosno", `${RW}/Podkarpackie/Puchar_Polski/ZPN_Krosno/`),
      J("PKR", "Stalowa Wola", "podokręg", "Podokręg Stalowa Wola", "Stalowa Wola", `${RW}/Podkarpackie/Puchar_Polski/ZPN_Stalowa_Wola/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Rzeszów\b/, jednostki: ["PKR/Rzeszów"] },
      { rodzaje: NIZSZE, wzor: /\(Dębica\b/, jednostki: ["PKR/Dębica"] },
      { rodzaje: NIZSZE, wzor: /\(Jarosław\b/, jednostki: ["PKR/Jarosław"] },
      { rodzaje: NIZSZE, wzor: /\(Krosno\b/, jednostki: ["PKR/Krosno"] },
      { rodzaje: NIZSZE, wzor: /\(Stalowa Wola\b/, jednostki: ["PKR/Stalowa Wola"] },
    ],
    zrodla: ["https://podkarpackizpn.pl", `${RW}/Podkarpackie/`, "Regulamin Rozgrywek Podkarpackiego ZPN 2026/27; uchwała Zarządu Podokręgu Rzeszów (Rzeszow-seniorzy.pdf, pkt 12–19)"],
    opis: "5 podokręgów (Rzeszów, Dębica, Jarosław, Krosno, Stalowa Wola) — klasy okręgowe, A i B; grupy Rzeszów III (Mielec) awansują do okręgówki Stalowa Wola.",
  },
  {
    woj: "podlaskie", kod: "POD", nazwa: "Podlaski Związek Piłki Nożnej", skrot: "Podlaski ZPN", www: "https://www.pzpn.bialystok.pl", bezPodokregow: true,
    jednostki: [J("POD", "Białystok", "ZPN", "Wydział Gier Podlaskiego ZPN (bez podokręgów)", "Białystok", `${RW}/Podlaskie/Puchar_Polski/Podlaski_ZPN/`)],
    reguly: [],
    zrodla: ["https://www.pzpn.bialystok.pl", `${RW}/Podlaskie/`, "Regulamin rozgrywek Podlaskiego ZPN 2026/27, zał. 3"],
    opis: "Brak podokręgów — jedna klasa okręgowa i 3 grupy klasy A (północ/zachód, Białystok, południe); klasy B nie ma.",
  },
  {
    woj: "pomorskie", kod: "POM", nazwa: "Pomorski Związek Piłki Nożnej", skrot: "PomZPN", www: "https://www.pomorskifutbol.pl",
    jednostki: [
      J("POM", "Gdańsk", "OZPN", "OZPN Gdańsk", "Gdańsk", `${RW}/Pomorskie/Puchar_Polski/OZPN_Gdansk/`),
      J("POM", "Malbork", "OZPN", "OZPN Malbork", "Malbork", `${RW}/Pomorskie/Puchar_Polski/OZPN_Malbork/`),
      J("POM", "Słupsk", "OZPN", "OZPN Słupsk", "Słupsk", `${RW}/Pomorskie/Puchar_Polski/OZPN_Slupsk/`),
    ],
    reguly: [
      { rodzaje: NIZSZE, wzor: /\(Gdańsk\b/, jednostki: ["POM/Gdańsk"] },
      // V liga gr. Gdańsk II obejmuje też okręg Malbork (Pomezania Malbork, Żuławy Nowy Dwór Gdański, Pogoń Prabuty — terminarz 2026/27)
      { rodzaje: ["OKR"], wzor: /\(Gdańsk II\)/, jednostki: ["POM/Malbork"] },
      { rodzaje: NIZSZE, wzor: /\(Malbork\b/, jednostki: ["POM/Malbork"] },
      { rodzaje: NIZSZE, wzor: /\(Słupsk\b/, jednostki: ["POM/Słupsk"] },
    ],
    zrodla: ["https://www.pomorskifutbol.pl", `${RW}/Pomorskie/`],
    opis: "3 okręgi (Gdańsk, Malbork, Słupsk); V liga pomorska (= klasa okręgowa) w 3 grupach, klasy A i B okręgów.",
  },
  {
    woj: "śląskie", kod: "SLA", nazwa: "Śląski Związek Piłki Nożnej", skrot: "Śl. ZPN", www: "https://www.slzpn.katowice.pl",
    jednostki: ["Bielsko-Biała", "Bytom", "Częstochowa", "Katowice", "Lubliniec", "Racibórz", "Rybnik", "Skoczów", "Sosnowiec", "Tychy", "Zabrze", "Żywiec"]
      .map((n) => J("SLA", n, "podokręg", `Podokręg ${n}`, n, `${RW}/Slaskie/Puchar_Polski/Slaski_ZPN_-_${n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ż/g, "Z")}/`)),
    reguly: [
      ...["Bielsko-Biała", "Bytom", "Częstochowa", "Katowice", "Lubliniec", "Racibórz", "Rybnik", "Skoczów", "Sosnowiec", "Tychy", "Zabrze", "Żywiec"]
        .map((n): RegulaNazwy => ({ rodzaje: ["A", "B", "C"], wzor: new RegExp(`\\(${n}( \\d)?\\)`), jednostki: [`SLA/${n}`] })),
      { rodzaje: ["OKR"], wzor: /\(Bytom-Zabrze\)/, jednostki: ["SLA/Bytom", "SLA/Zabrze"] },
      { rodzaje: ["OKR"], wzor: /\(Częstochowa-Lubliniec\)/, jednostki: ["SLA/Częstochowa", "SLA/Lubliniec"] },
      { rodzaje: ["OKR"], wzor: /\(Racibórz-Rybnik\)/, jednostki: ["SLA/Racibórz", "SLA/Rybnik"] },
      { rodzaje: ["OKR"], wzor: /\(Katowice-Sosnowiec\)/, jednostki: ["SLA/Katowice", "SLA/Sosnowiec"] },
      { rodzaje: ["OKR"], wzor: /\(Bielsko-Biała-Tychy\)/, jednostki: ["SLA/Bielsko-Biała", "SLA/Tychy"] },
      { rodzaje: ["OKR"], wzor: /\(Skoczów-Żywiec\)/, jednostki: ["SLA/Skoczów", "SLA/Żywiec"] },
    ],
    zrodla: ["https://www.slzpn.katowice.pl", `${RW}/Slaskie/`],
    opis: "12 podokręgów; 6 grup klasy okręgowej (pary podokręgów), V liga w grupach północnej i południowej, klasy A/B (i C w Zabrzu i Raciborzu) prowadzą podokręgi.",
  },
  {
    woj: "świętokrzyskie", kod: "SWK", nazwa: "Świętokrzyski Związek Piłki Nożnej", skrot: "ŚZPN", www: "https://szpnkielce.pl", bezPodokregow: true,
    jednostki: [J("SWK", "Kielce", "ZPN", "Wydział Gier ŚZPN (bez podokręgów)", "Kielce", `${RW}/Swietokrzyskie/Puchar_Polski/Swietokrzyski_ZPN/`)],
    reguly: [],
    zrodla: ["https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf", `${RW}/Swietokrzyskie/`],
    opis: "Brak podokręgów — wszystkie klasy prowadzi ŚZPN; grupy klasy A i B (Kielce I, Kielce II, Sandomierz) terytorialne.",
  },
  {
    woj: "warmińsko-mazurskie", kod: "WM", nazwa: "Warmińsko-Mazurski Związek Piłki Nożnej", skrot: "WMZPN", www: "https://wmzpn.pl", bezPodokregow: true,
    jednostki: [J("WM", "Olsztyn", "ZPN", "Wydział Gier WMZPN (bez podokręgów)", "Olsztyn", `${RW}/Warminsko-Mazurskie/Puchar_Polski/Warminsko-Mazurski_ZPN/`)],
    reguly: [],
    zrodla: ["https://wmzpn.pl", `${RW}/Warminsko-Mazurskie/`, "Regulamin rozgrywek WMZPN 2026/27, zał. 7"],
    opis: "Brak podokręgów — klasa okręgowa (2 grupy), A (4) i B (5) w grupach terytorialnych.",
  },
  {
    woj: "wielkopolskie", kod: "WLKP", nazwa: "Wielkopolski Związek Piłki Nożnej", skrot: "WZPN", www: "https://www.wielkopolskizpn.pl",
    jednostki: [
      J("WLKP", "Poznań", "OZPN", "OZPN Poznań", "Poznań", `${RW}/Wielkopolskie/Puchar_Polski/OZPN_Poznan/`),
      J("WLKP", "Kalisz", "OZPN", "OZPN Kalisz", "Kalisz", `${RW}/Wielkopolskie/Puchar_Polski/OZPN_Kalisz/`),
      J("WLKP", "Konin", "OZPN", "OZPN Konin", "Konin", `${RW}/Wielkopolskie/Puchar_Polski/OZPN_Konin/`),
      J("WLKP", "Leszno", "OZPN", "OZPN Leszno", "Leszno", `${RW}/Wielkopolskie/Puchar_Polski/OZPN_Leszno/`),
      J("WLKP", "Piła", "OZPN", "OZPN Piła", "Piła", `${RW}/Wielkopolskie/Puchar_Polski/OZPN_Pila/`),
    ],
    reguly: ["Poznań", "Kalisz", "Konin", "Leszno", "Piła"].map((n): RegulaNazwy => ({ rodzaje: ["B"], wzor: new RegExp(`— ${n} \\/`), jednostki: [`WLKP/${n}`], zeSciezki: true })),
    zrodla: ["https://www.wielkopolskizpn.pl/regulaminy", `${RW}/Wielkopolskie/`, "Zał. nr 1 do regulaminu WZPN 2026/27 — zasady awansów i spadków (uchw. 07/2026)"],
    opis: "5 okręgów (Poznań, Kalisz, Konin, Leszno, Piła); grupy numerowane w całym WZPN (V liga I–III, okręgowa I–VI, A I–IX, B I–XIV), przypisane do okręgów wg Pucharu Polski okręgów.",
  },
  {
    woj: "zachodniopomorskie", kod: "ZZPN", nazwa: "Zachodniopomorski Związek Piłki Nożnej", skrot: "ZZPN", www: "https://www.zzpn.pl", bezPodokregow: true,
    jednostki: [J("ZZPN", "Szczecin", "ZPN", "Wydział Gier ZZPN (bez podokręgów)", "Szczecin", `${RW}/Zachodniopomorskie/Puchar_Polski/Zachodniopomorski_ZPN/`)],
    reguly: [],
    zrodla: ["https://www.zzpn.pl", `${RW}/Zachodniopomorskie/`],
    opis: "Brak podokręgów w rozgrywkach — klasa okręgowa (4 grupy), A (8) i B (9) w grupach terytorialnych.",
  },
];

/** Podział ZPN województwa (nazwa województwa jak w grze, np. „małopolskie”). */
export const podzialWoj = (woj: string | undefined): PodzialZpn | undefined => PODZIAL_ZPN.find((p) => p.woj === woj);
/** Jednostka po id (np. „MZPN/Wieliczka”). */
export function jednostkaZpn(id: string | undefined): JednostkaZpn | undefined {
  if (!id) return undefined;
  for (const p of PODZIAL_ZPN) for (const j of p.jednostki) if (j.id === id) return j;
  return undefined;
}
/** Rodzaj ligi wojewódzkiej z nazwy (V liga pomorska = klasa okręgowa PomZPN). */
export function rodzajLigi(nazwa: string): RodzajLigi | null {
  if (/klasa c\b/i.test(nazwa)) return "C";
  if (/klasa b\b/i.test(nazwa)) return "B";
  if (/klasa a\b/i.test(nazwa)) return "A";
  if (/okręgow/i.test(nazwa)) return "OKR";
  if (/^V liga/i.test(nazwa)) return /pomorsk/i.test(nazwa) ? "OKR" : "V";
  if (/IV liga|4\.? ?liga/i.test(nazwa)) return "IV";
  return null;
}
/** Jednostki wskazane wprost nazwą grupy (albo nazwą ścieżki przy grupach numerowanych). Pusta tablica — nazwa nic nie mówi. */
export function jednostkiZNazwy(woj: string, nazwaLigi: string, sciezki: readonly string[] = []): string[] {
  const p = podzialWoj(woj); const r = rodzajLigi(nazwaLigi);
  if (!p || !r) return [];
  if (p.bezPodokregow) return [p.jednostki[0].id];
  const out = new Set<string>();
  for (const g of p.reguly) {
    if (!g.rodzaje.includes(r)) continue;
    const ok = g.zeSciezki ? sciezki.length > 0 && sciezki.every((s) => g.wzor.test(s)) : g.wzor.test(nazwaLigi);
    if (ok) { for (const j of g.jednostki) out.add(j); if (!g.zeSciezki && r !== "OKR" && r !== "V") break; }
  }
  return [...out];
}

/** Terytorium jednostek wg statutów/regulaminów ZPN (powiaty TERYT 4-cyfrowe, gminy 7-cyfrowe) — używane tam, gdzie w danych
 *  gry brak klubów niższych klas danej gminy/powiatu (m.in. podokręgi MZPN, których klasy A/B gra nie rozgrywa).
 *  Pierwszeństwo ma zawsze rzeczywista gra klubów gminy w grupach 2026/27 (scripts/przynaleznosc/buduj.ts).
 *  MZPN: podokręgi (PPN) = powiaty (Wadowice obejmuje też pow. suski; Podhale — nowotarski i tatrzański; Chrzanów — także
 *  Jaworzno z woj. śląskiego; Olkusz — także gm. Pilica). WZPN: okręgi w granicach dawnych województw (1975–98). */
export const TERYTORIUM_DEKLAROWANE: Record<string, string[]> = {
  "MZPN/Kraków": ["1261", "1206", "1208", "1214"],
  "MZPN/Olkusz": ["1212", "2416073"],
  "MZPN/Chrzanów": ["1203", "2468011"],
  "MZPN/Oświęcim": ["1213"],
  "MZPN/Wadowice": ["1218", "1215"],
  "MZPN/Myślenice": ["1209"],
  "MZPN/Wieliczka": ["1219"],
  "MZPN/Nowy Sącz": ["1262", "1210"],
  "MZPN/Gorlice": ["1205"],
  "MZPN/Limanowa": ["1207"],
  "MZPN/Podhale": ["1211", "1217"],
  "MZPN/Tarnów": ["1263", "1216"],
  "MZPN/Bochnia": ["1201"],
  "MZPN/Brzesko": ["1202"],
  "MZPN/Żabno": ["1204"],
  "WLKP/Poznań": ["3064", "3021", "3016", "3024", "3015", "3005", "3026", "3025", "3030", "3003", "3014"],
  "WLKP/Piła": ["3019", "3001", "3002", "3031", "3028"],
  "WLKP/Kalisz": ["3061", "3007", "3017", "3020", "3012", "3018", "3008", "3006"],
  "WLKP/Konin": ["3062", "3010", "3009", "3027", "3023"],
  "WLKP/Leszno": ["3063", "3013", "3011", "3004", "3022", "3029", "0204013"],
};
/** Jednostka z terytorium deklarowanego (gmina ma pierwszeństwo przed powiatem). */
export function jednostkaDeklarowana(terc: string, dozwolone?: readonly string[]): string | undefined {
  let pow: string | undefined;
  for (const [j, l] of Object.entries(TERYTORIUM_DEKLAROWANE)) {
    if (dozwolone && !dozwolone.includes(j)) continue;
    if (l.includes(terc)) return j;
    if (!pow && l.includes(terc.slice(0, 4))) pow = j;
  }
  return pow;
}
