// Opis bryły prawdziwych stadionów ponad układ trybun (ksztaltyStadionow.ts): dach, tył trybun, podstawa, fasada, napis z krzesełek,
// telebimy. Bryłę buduje src/ui/three/brylaStadionu.ts wzdłuż PRAWDZIWEGO obrysu budynku (obrysyStadionow.ts — OpenStreetMap).
// Każdy obiekt ma listę źródeł; czego źródła nie podają, ma dopisek MODEL (i wpis w docs/LUKI_STADIONY.md).
// Strony w układzie gry: S — trybuna główna, N — naprzeciw, W i E — za bramkami; rogi: znak x, znak z.
import type { BokTrybuny } from "./ksztaltyStadionow";

export interface BrylaStadionu {
  zrodla: string[];
  /** kolor ścian tylnych trybun (bez tego — elewacja z kształtu) */
  sciany?: string;
  /** dach z membrany rozpiętej na wspornikach: grzbiet nad każdym dźwigarem, dolina między nimi; pas przy boisku z poliwęglanu */
  membrana?: { kol: string; dzwigar: string; /** dźwigary na bok (w każdym narożniku jeden) */ n: Record<BokTrybuny, number>; /** część głębokości z poliwęglanu 0…1 */ poliweglan: number };
  /** dach płaski do obrysu na wspornikach: pas z poliwęglanu przy boisku, blacha za nim; `wznos` — o ile tył wyżej od przodu (m) */
  dachPlaski?: { kol: string; dzwigar: string; poliweglan: number; wznos: number; krok: number; /** zaplecze lub hala pod tym samym obrysem: od ilu m za trybuną, o ile niżej, barwa dachu */ zaplecze?: { od: number; nizej: number; kol: string }; /** wsporniki wystają nad dach (trójnogi z odciągami) */ nadDachem?: boolean; /** lampy na krótkich masztach nad krawędzią */ maszty?: { boki: BokTrybuny[]; n: number; h: number } };
  /** powłoka elewacji wzdłuż obrysu od wysokości `od` do dachu; `profil` — [część wysokości, wychylenie na zewnątrz w m] */
  powloka?: { typ: "lamele" | "siatka" | "panele" | "szklo" | "stelaz"; kol: string; od: number; profil?: [number, number][]; /** poziome pierścienie i pionowe podziały */ pierscienie?: number; podzial?: number };
  /** odległość elewacji od tyłu trybuny (m), gdy mapa nie ma obrysu całej misy */
  zapas?: number;
  /** najdalej tyle metrów za ostatnim rzędem stoi elewacja — gdy obrys na mapie obejmuje też taras albo place */
  maks?: number;
  /** boki z otwartym tyłem: pod górnym poziomem promenada na wysokości `podest` m, słupy i ukośne belki z betonu */
  otwartyTyl?: { boki: BokTrybuny[]; podest: number };
  /** podstawa od promenady do obrysu: trawiasty nasyp w tarasach ze schodami */
  nasyp?: { tarasy: number };
  /** budynek przed trybuną do obrysu (biura, wejścia) i zachowana stara fasada w jego środku */
  budynek?: { bok: BokTrybuny; h: number; kol: string; szklo: string; /** osobne okna w ścianie zamiast pasów; kolor pasów między piętrami */ okna?: string; fasada?: { x0: number; x1: number; h: number; kol: string; wejscie: [number, number] } };
  /** napis z krzesełek na dolnym (jedynym) poziomie i na górnym; jedna litera na sektor; dwa kolory tła — sektory na przemian */
  napis?: { bok: BokTrybuny; tekst: string; kol: string; /** brak — krzesełka wokół liter z palety stadionu */ tlo?: string | [string, string]; gora?: string };
  /** górny poziom: kolory od dołu do góry, krzesełka losowo mieszane między sąsiednimi progami */
  gradientGora?: [number, string][];
  /** to samo na dolnym (albo jedynym) poziomie */
  gradientDol?: [number, string][];
  /** telebimy w narożnikach pod dachem [znak x, znak z], wymiary w metrach */
  telebimy?: { rogi: [1 | -1, 1 | -1][]; szer: number; wys: number };
}

export const BRYLY_STADIONOW: Record<string, BrylaStadionu> = {
  // Legia: trybuna główna (S) stoi od zachodu, x > 0 to południe (obrys: kierunek osi 265°)
  "Legia Warszawa": {
    zrodla: [
      "sbp.de — Legia Warsaw Stadium (konstruktor dachu): przestrzenne dźwigary trójpasowe z rur, membrana z linami dolinowymi, pas przy boisku z poliwęglanu; zdjęcia: nasyp z trawą i schodami, promenada na betonowych słupach",
      "polimex-mostostal.pl — wykonawca: 18 000 m2 membrany i 4 200 m2 poliwęglanu, czyli 19 % dachu",
      "pl.wikipedia.org — Stadion Wojska Polskiego w Warszawie: 28 dźwigarów (24 na bokach, 4 w narożnikach), promenada na 6 m, telebimy 5,4 × 9,4 m w narożnikach północno-zachodnim i południowo-wschodnim, zachowana fasada trybuny głównej",
      "Wikimedia Commons — Stadion Wojska Polskiego w Warszawie 2024: barwy krzesełek, napis LEGIA na trybunie wschodniej, dźwigary",
      "OpenStreetMap: obrys, położenie starej fasady i ryzalitu wejścia, 27 m wysokości",
      "projects.pilkington.com — zdjęcia wnętrza: biały tynk i wąskie okna starej fasady w trójkach",
    ],
    sciany: "#a3a49f",
    membrana: { kol: "#efe6cf", dzwigar: "#5f5c4d", n: { S: 7, N: 7, W: 5, E: 5 }, poliweglan: 0.3 },
    otwartyTyl: { boki: ["N", "W", "E"], podest: 6 },
    nasyp: { tarasy: 4 },
    // MODEL: wysokość starej fasady i układ okien (źródła dają tylko długość, ryzalit, tynk i okna w trójkach), barwa ścian obok niej
    budynek: { bok: "S", h: 15, kol: "#b9bab6", szklo: "#33454f", fasada: { x0: -57, x1: 57, h: 12, kol: "#e9e4d6", wejscie: [-5.8, 5.8] } },
    napis: { bok: "N", tekst: "LEGIA", kol: "#f2f3f0", tlo: "#1d8a3c" },
    gradientGora: [[0, "#0d5a3a"], [0.35, "#d9ddd6"], [0.7, "#d9ddd6"], [1, "#6a1f26"]],
    telebimy: { rogi: [[-1, 1], [1, -1]], szer: 9.4, wys: 5.4 },
  },
  "Śląsk Wrocław": {
    zrodla: [
      "archdaily.com — Stadium Miejski Wrocław / JSK (projektant): trzy stalowe pierścienie pod różnymi kątami, na nich siatka z włókna szklanego pokrytego PTFE; zdjęcia i przekrój: powłoka zaczyna się nad esplanadą i rozchyla ku górze, środek dachu przeszklony, krzesełka zielone (niżej jaśniejsze)",
      "inzynierbudownictwa.pl — Stadion Miejski we Wrocławiu: półprzezroczysta elewacja z włókna szklanego pokrytego teflonem, wzór: lampion",
      "stadiumguide.com — Municipal Stadium Wrocław (zdjęcie): biały napis „ŚLĄSK” na górnej i „WROCŁAW” na dolnej części trybuny naprzeciw głównej",
      "OpenStreetMap: obrys",
    ],
    powloka: { typ: "siatka", kol: "#b4b9ba", od: 4.5, profil: [[0, -8], [0.3, -7], [0.62, -4], [1, 0]], pierscienie: 3, podzial: 7 },
    dachPlaski: { kol: "#9aa0a2", dzwigar: "#6d7376", poliweglan: 0.62, wznos: 2, krok: 9 },
    gradientDol: [[0, "#27a651"], [1, "#157a42"]], gradientGora: [[0, "#0f6a3f"], [1, "#0c5535"]],
    napis: { bok: "N", tekst: "WROCŁAW", gora: "ŚLĄSK", kol: "#e6e9e6", tlo: "#1c9048" },
  },
  "Lech Poznań": {
    zrodla: [
      "inzynierbudownictwa.pl — Stadion Miejski w Poznaniu: kratownice oparte w narożnikach, membrana w kolorze naturalnego jedwabiu dzielona co kilka metrów, przechodzi z dachu na elewacje; promenada na ponad 6 m",
      "stadiumguide.com — INEA Stadion (zdjęcia): białe łukowe pasy membrany nad trybunami, pod nimi słupy; krzesełka niebieskie, na dolnym poziomie biały napis „POZnan*” z krzesełek",
      "OpenStreetMap: obrys",
    ],
    powloka: { typ: "siatka", kol: "#eeece4", od: 6, profil: [[0, 0], [0.45, 0.6], [0.7, -1.5], [0.88, -6], [1, -13]], podzial: 6 },
    dachPlaski: { kol: "#eeece4", dzwigar: "#c9cdcf", poliweglan: 0.25, wznos: 7, krok: 10 },
    napis: { bok: "N", tekst: "POZnan*", kol: "#f4f5f3", tlo: "#1f55a8" },
  },
  "Motor Lublin": {
    zrodla: [
      "archdaily.com — Lublin City Stadium / Estudio Lamela (projektant, zdjęcia): elewacja z poziomych metalowych lameli nad przeszklonym parterem, zaokrąglone narożniki; dach z białej membrany i przezroczystego pasa na białych kratownicach; lampy na krótkich masztach nad dachem obu długich trybun; krzesełka w dwóch odcieniach błękitu",
      "birdair.com — Lublin Stadium (wykonawca membrany): dach z membrany PTFE",
      "stadiumguide.com — Arena Lublin (zdjęcia wnętrza)",
      "OpenStreetMap: obrys",
    ],
    powloka: { typ: "lamele", kol: "#b9bec2", od: 3.6, podzial: 8 },
    dachPlaski: { kol: "#eef0ee", dzwigar: "#d3d8da", poliweglan: 0.5, wznos: 1, krok: 8, maszty: { boki: ["S", "N"], n: 7, h: 8 } },
    gradientDol: [[0, "#1f4fa6"], [0.35, "#2468b8"], [0.6, "#2f86cc"], [1, "#3391d4"]],
  },
  "Korona Kielce": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski Kielce (zdjęcia z lotu ptaka i wnętrza): ścięte narożniki, dach z jasnoszarej blachy bez przezroczystego pasa, z tyłu odsłonięte jasne słupy i schody, po cztery ramy z lampami nad każdą długą trybuną, krzesełka szare",
      "OpenStreetMap: obrys",
    ],
    powloka: { typ: "stelaz", kol: "#d5d6d2", od: 0.1, pierscienie: 2, podzial: 4.5 },
    dachPlaski: { kol: "#c3ced4", dzwigar: "#d8dbdb", poliweglan: 0, wznos: -1, krok: 9, maszty: { boki: ["S", "N"], n: 4, h: 7 } },
  },
  "Piast Gliwice": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski Gliwice (zdjęcie): ciemny dach z blachy na czarnych wspornikach, ramy lamp nad trybuną naprzeciw głównej, krzesełka niebieskie z czerwonym napisem „GLIWICE”, trybuna główna czerwona, za ostatnim rzędem ściana z jasnych paneli",
    ],
    // MODEL: elewacja zewnętrzna (brak obrysu i zdjęcia z zewnątrz)
    zapas: 5, sciany: "#c4cacd",
    powloka: { typ: "panele", kol: "#c4cacd", od: 0.1 },
    dachPlaski: { kol: "#59616a", dzwigar: "#3a4048", poliweglan: 0, wznos: 2, krok: 9, maszty: { boki: ["N", "S"], n: 5, h: 5 } },
    napis: { bok: "N", tekst: "GLIWICE", kol: "#d3202c", tlo: "#1c3f9c" },
  },
  "Jagiellonia Białystok": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski w Białymstoku (zdjęcia wnętrza): dach na gęstych stalowych kratownicach z obłym otworem, krzesełka żółte, ku dołowi coraz więcej czerwonych; dwa poziomy przy dłuższych bokach",
      "stadiumdb.com — opis projektu (z wyniku wyszukiwania, strona niepobierana): dwa poziomy przy dłuższych bokach, za bramkami połączone w jeden",
      "en.wikipedia.org — Białystok Municipal Stadium: projekt APA Kuryłowicz, z trzech stron wysokie tereny zielone",
    ],
    // MODEL: elewacja zewnętrzna i odległość dachu od trybun (brak obrysu na mapie)
    zapas: 6,
    powloka: { typ: "stelaz", kol: "#b5babc", od: 0.1, pierscienie: 3, podzial: 5 },
    dachPlaski: { kol: "#a7adaf", dzwigar: "#858c90", poliweglan: 0.45, wznos: 1, krok: 6 },
    gradientDol: [[0, "#d5462a"], [0.45, "#eea42c"], [1, "#f2b632"]], gradientGora: [[0, "#f0ac2e"], [1, "#f2b632"]],
  },
  "GKS Katowice": {
    zrodla: [
      "arena-katowice.pl — strona obiektu (zdjęcia z lotu ptaka i wnętrza): płaski jasny dach sięgający daleko poza trybuny, oparty na wysokich smukłych słupach, za nimi czarne ściany i szkło; lampy na masztach nad oboma długimi bokami; krzesełka żółte z czarnym napisem „KATOWICE”",
      "stadiumdb.com — opis projektu (z wyniku wyszukiwania, strona niepobierana): kryta kolumnada ze słupów 50 × 50 cm wokół całego obiektu, na niej stalowa konstrukcja dachu",
      "OpenStreetMap: obrys",
    ],
    sciany: "#26282b",
    powloka: { typ: "stelaz", kol: "#c9ccce", od: 0.1, podzial: 8 },
    dachPlaski: { kol: "#cfd4d8", dzwigar: "#3b4045", poliweglan: 0.12, wznos: 0.5, krok: 8, zaplecze: { od: 19, nizej: 1.6, kol: "#6d747a" }, maszty: { boki: ["S", "N"], n: 11, h: 6 } },
    napis: { bok: "N", tekst: "KATOWICE", kol: "#1d1e20", tlo: "#f0c51c" },
  },
  "Widzew Łódź": {
    zrodla: [
      "lodz.travel — Stadion Miejski, al. Piłsudskiego 138 (zdjęcia z lotu ptaka, z ulicy i wnętrza): budynek główny z czerwonej cegły z jasnymi pasami i pionowymi oknami, pozostałe boki z odsłoniętym betonem i stalą, granatowy dach z przezroczystym brzegiem, wsporniki wystające nad dach jak trójnogi, krzesełka czerwone",
      "rmf24.pl — opis budowy: elewacja z czerwonej cegły przy głównym wejściu, dach z blachy trapezowej i przezroczystego materiału, czerwone krzesełka",
      "OpenStreetMap: obrys",
    ],
    sciany: "#8f918e",
    budynek: { bok: "S", h: 14, kol: "#a5442c", szklo: "#d9e2e6", okna: "#d8cdb8" },
    powloka: { typ: "stelaz", kol: "#a4a8aa", od: 0.1, pierscienie: 2, podzial: 9 },
    dachPlaski: { kol: "#37435e", dzwigar: "#9aa1a6", poliweglan: 0.3, wznos: -1.5, krok: 10, nadDachem: true },
    gradientDol: [[0, "#c01f2b"], [1, "#c8242f"]],
  },
  "Zagłębie Lubin": {
    zrodla: [
      "stadiumguide.com — Stadion Zagłębia Lubin (zdjęcie wnętrza): krzesełka pomarańczowe z ciemnym napisem „ZAGŁĘBIE”, za ostatnim rzędem otwarta przestrzeń z betonowymi słupami, szary dach na jasnych wspornikach, nad nim pochylone maszty z lampami",
      "OpenStreetMap: obrys",
    ],
    // MODEL: elewacja z zewnątrz (zdjęcie pokazuje tylko wnętrze)
    sciany: "#a9aba7",
    powloka: { typ: "stelaz", kol: "#c8cbca", od: 0.1, pierscienie: 2, podzial: 8 },
    dachPlaski: { kol: "#b8bec1", dzwigar: "#dfe3e4", poliweglan: 0.15, wznos: 1, krok: 8, maszty: { boki: ["S", "N"], n: 10, h: 8 } },
    napis: { bok: "N", tekst: "ZAGŁĘBIE", kol: "#2f3436", tlo: "#e2602a" },
  },
  "Górnik Zabrze": {
    zrodla: [
      "stadiumdb.com — Arena Zabrze (z wyniku wyszukiwania, strona niepobierana): dwupoziomowa żelbetowa misa, z zewnątrz lekka metalowa okładzina, dach częściowo przeszklony, najwyższy punkt 31,5 m",
      "stadiumguide.com — Arena Zabrze (zdjęcia wnętrza): dwa poziomy z pasem przeszkleń między nimi, światła pod krawędzią dachu",
      "OpenStreetMap: obrys",
    ],
    // MODEL: rytm i barwa okładziny, odległość elewacji od trybun (obrys obejmuje też place od strony północnej)
    maks: 16,
    powloka: { typ: "lamele", kol: "#6f7478", od: 4, podzial: 9 },
    dachPlaski: { kol: "#8d9397", dzwigar: "#5b6064", poliweglan: 0.3, wznos: 1, krok: 9 },
  },
  "Wisła Kraków": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski Kraków (zdjęcie): dwupoziomowa trybuna z sektorami na przemian niebieskimi i czerwonymi, biały napis „WISŁA” na górnym i „1906” na dolnym poziomie, dach z przezroczystych płyt, nad nim pochylone maszty z lampami",
      "radiokrakow.pl — remont przed igrzyskami europejskimi: nowe poszycie dachów trybun północnej i południowej z aluminium komorowego",
      "OpenStreetMap: obrys i zadaszone narożniki",
    ],
    // MODEL: elewacja po przebudowie z 2023 r. (brak opisu i zdjęcia), jej odległość od trybun
    maks: 16,
    sciany: "#b9bdc0",
    powloka: { typ: "panele", kol: "#b9bdc0", od: 4, podzial: 8 },
    dachPlaski: { kol: "#c5ccd0", dzwigar: "#b9c0c4", poliweglan: 0.35, wznos: 1, krok: 8, maszty: { boki: ["S", "N"], n: 6, h: 9 } },
    napis: { bok: "N", tekst: "1906", gora: "WISŁA", kol: "#eef0ef", tlo: ["#28479c", "#b8263c"] },
  },
  "Cracovia": {
    zrodla: [
      "stadiumguide.com — Stadion Cracovii (zdjęcie wnętrza): dachy dookoła boiska, na trybunie głównej gruby brzeg z żebrowanej blachy, spód dachu ciemny, krzesełka białe z czerwonymi sektorami",
      "OpenStreetMap: obrys zadaszenia z narożnikami",
    ],
    // MODEL: elewacja z zewnątrz
    sciany: "#a7abad",
    powloka: { typ: "panele", kol: "#a7abad", od: 3.2, podzial: 8 },
    dachPlaski: { kol: "#9ba1a5", dzwigar: "#4a4340", poliweglan: 0, wznos: 0.5, krok: 9 },
  },
  "Radomiak Radom": {
    zrodla: [
      "wartowiedziec.pl — Stadion Radomskiego Centrum Sportu (odczytane raz 31.12.2026; robots strony wyklucza roboty AI, więc nie pobierać ponownie; do potwierdzenia innym źródłem): budynek główny z trybuną południową ma trzy kondygnacje, trybuny północna, wschodnia i zachodnia po dwie; całość oddana do użytku",
      "OpenStreetMap: obrys czterech trybun stykających się w narożnikach",
    ],
    // MODEL: barwa i materiał ścian, dach, krzesełka
    sciany: "#b4b7b6",
    budynek: { bok: "S", h: 10, kol: "#b9bcbb", szklo: "#3a4a52" },
    powloka: { typ: "panele", kol: "#b4b7b6", od: 0.1, podzial: 8 },
    dachPlaski: { kol: "#a4aaad", dzwigar: "#70777b", poliweglan: 0.15, wznos: 1, krok: 8 },
  },
  "Wisła Płock": {
    zrodla: [
      "wisla-plock.pl — Stadion (klub; parametry i zdjęcia): 15 004 miejsca, 23,7 m wysokości z zadaszeniem, 149 × 176,4 m; biały dach z podłużnych płyt, elewacja z jasnych poziomych pasów nad przeszklonym parterem, za ostatnim rzędem betonowe słupy i szkło, krzesełka w dwóch odcieniach błękitu, im wyżej, tym więcej białych",
      "inzynierbudownictwa.pl — Nowy stadion w Płocku (wizualizacja): zaokrąglona bryła z poziomymi pasami",
      "OpenStreetMap: obrys (zgodny z wymiarami klubu)",
    ],
    sciany: "#a9aba8",
    powloka: { typ: "lamele", kol: "#dfe2e3", od: 5, podzial: 7 },
    dachPlaski: { kol: "#f0f1f1", dzwigar: "#8b9296", poliweglan: 0, wznos: 0.5, krok: 8 },
    gradientDol: [[0, "#1c4a9e"], [0.5, "#2a78c6"], [1.6, "#eef0f0"]],
  },
  // MODEL do czasu potwierdzenia: barwy, napis i granatowy pas (źródło ze zdjęciami nie jest dostępne dla robotów)
  "Raków Częstochowa": {
    zrodla: [
      "gol24.pl — Stadion Rakowa z drona (obejrzane raz 31.12.2026; robots strony wyklucza roboty AI, więc nie pobierać ponownie; do potwierdzenia innym źródłem): trybuna naprzeciw głównej odkryta, czerwono-niebieska z białym napisem „RAKÓW”, za nią granatowy pas; niska trybuna główna pod szarym dachem; cztery maszty",
      "stadiony.net — opis (z wyniku wyszukiwania, strona niepobierana): zachodnia zadaszona 1056, wschodnia ok. 3000, północna dla gości ok. 300, południowa 1200",
      "OpenStreetMap: obrys czterech osobnych trybun",
    ],
    sciany: "#22427f",
    napis: { bok: "N", tekst: "RAKÓW", kol: "#eef0f0" },
  },
  "Pogoń Szczecin": {
    zrodla: [
      "rmf24.pl — zakończenie przebudowy: cztery trybuny połączone w zamknięty obiekt, trybuna północna to pięciokondygnacyjny budynek z szatniami, biurami i częścią dla gości",
      "OpenStreetMap: obrys trybun i budynku z pięcioma kondygnacjami",
    ],
    // MODEL: materiał elewacji i dach (wzmianka o czarnej siatce z projektu nie jest potwierdzona na gotowym obiekcie)
    sciany: "#9da2a6",
    powloka: { typ: "panele", kol: "#a9aeb2", od: 0.1, podzial: 7 },
    dachPlaski: { kol: "#a3a9ad", dzwigar: "#60676c", poliweglan: 0.15, wznos: 1, krok: 8 },
  },
};
