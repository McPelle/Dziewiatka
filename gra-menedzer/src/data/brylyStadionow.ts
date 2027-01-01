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
  membrana?: { kol: string; dzwigar: string; /** ukośne nogi w kształcie litery V przed elewacją, od placu do krawędzi dachu */ nogi?: string; /** dźwigary na bok (w każdym narożniku jeden) */ n: Record<BokTrybuny, number>; /** część głębokości z poliwęglanu 0…1 */ poliweglan: number };
  /** dach płaski do obrysu na wspornikach: pas z poliwęglanu przy boisku, blacha za nim; `wznos` — o ile tył wyżej od przodu (m) */
  dachPlaski?: { kol: string; dzwigar: string; poliweglan: number; wznos: number; krok: number; /** zaplecze lub hala pod tym samym obrysem: od ilu m za trybuną, o ile niżej, barwa dachu */ zaplecze?: { od: number; nizej: number; kol: string }; /** wsporniki wystają nad dach (trójnogi z odciągami) */ nadDachem?: boolean; /** lampy na krótkich masztach nad krawędzią */ maszty?: { boki: BokTrybuny[]; n: number; /** inna liczba na danym boku */ nBoki?: Partial<Record<BokTrybuny, number>>; h: number } };
  /** jedna łukowa połać z pikowanej membrany nad trybunami S, N i W (od otworu po promenadę na wysokości `od`), ucięta płaszczyzną x = `koniec`; za nią starsza trybuna E z osobnym, niższym
   *  dachem do x = `tylStarej`. `polSzer` — pół szerokości budynku (z), `tyl` — odległość końca W od środka boiska */
  muszla?: { kol: string; dzwigar: string; od: number; polSzer: number; tyl: number; koniec: number; tylStarej: number };
  /** powłoka elewacji wzdłuż obrysu od wysokości `od` do dachu; `profil` — [część wysokości, wychylenie na zewnątrz w m] */
  powloka?: { typ: "lamele" | "siatka" | "panele" | "szklo" | "stelaz" | "luski"; kol: string; od: number; /** dolna krawędź w łuk: w narożnikach na wysokości `od`, w środku boku o tyle metrów wyżej */ luk?: number; /** typ „luski”: poziome płytki losowo w tych barwach */ kolory?: string[]; profil?: [number, number][]; /** poziome pierścienie i pionowe podziały */ pierscienie?: number; podzial?: number; /** barwa podświetlenia po zmroku (tylko ze zdjęcia) */ podswietlenie?: string };
  /** odległość elewacji od tyłu trybuny (m), gdy mapa nie ma obrysu całej misy */
  zapas?: number;
  /** wymiary budynku w metrach [wzdłuż boiska, w poprzek], gdy mapa nie ma obrysu — owal; trzecia liczba: 2 — elipsa, więcej — bardziej prostokątny */
  wymiary?: [number, number, number?];
  /** cztery wysokie maszty w narożnikach za dachem, pochylone ku boisku */
  masztyRogi?: { h: number; kol: string };
  /** krzesełka przechodzące barwami wzdłuż długich trybun: od bramki W do bramki E */
  gradientWzdluz?: string[];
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
    powloka: { typ: "siatka", kol: "#b4b9ba", od: 4.5, profil: [[0, -8], [0.3, -7], [0.62, -4], [1, 0]], pierscienie: 3, podzial: 7, podswietlenie: "#00a862" }, // po zmroku zielona, najjaśniejszy dolny pas (zdjęcie wieczorne: stadiumguide.com)
    dachPlaski: { kol: "#9aa0a2", dzwigar: "#6d7376", poliweglan: 0.62, wznos: 2, krok: 9 },
    gradientDol: [[0, "#27a651"], [1, "#157a42"]], gradientGora: [[0, "#0f6a3f"], [1, "#0c5535"]],
    napis: { bok: "N", tekst: "WROCŁAW", gora: "ŚLĄSK", kol: "#e6e9e6", tlo: "#1c9048" },
  },
  "Lech Poznań": {
    zrodla: [
      "inzynierbudownictwa.pl — Stadion Miejski w Poznaniu: kratownice oparte w narożnikach, membrana w kolorze naturalnego jedwabiu dzielona co kilka metrów, przechodzi z dachu na elewacje; promenada na ponad 6 m",
      "stadiumguide.com — INEA Stadion (zdjęcia): białe łukowe pasy membrany nad trybunami, pod nimi słupy; krzesełka niebieskie, na dolnym poziomie biały napis „POZnan*” z krzesełek",
      "OpenStreetMap: obrys (połowa szerokości 98 m, szczelina między muszlą a starszą trybuną 64,5 m od środka), wysokość 56 m",
      "Wikimedia Commons — Stadion Miejski Poznań, zdjęcie z lotu ptaka 2011-08-23: biała pikowana muszla nad trzema trybunami, niebieskie kratownice wokół otworu i na uciętym brzegu, starsza trybuna za bramką z osobnym niskim dachem na niebieskich belkach, pod nim piętra z betonu",
      "pl.wikipedia.org — Stadion Miejski w Poznaniu: starsza trybuna zbudowana przed muszlą",
    ],
    // MODEL: krzywizna przekroju muszli, wielkość poduszek, wysokość dachu starszej trybuny nad rzędami
    muszla: { kol: "#ffffff", dzwigar: "#5d74a0", od: 6, polSzer: 98, tyl: 109, koniec: 64.5, tylStarej: 103 },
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
      "OpenStreetMap: obrys czterech trybun stykających się w narożnikach, każda z trzema kondygnacjami",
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
  // ——— I i II liga ———
  "Lechia Gdańsk": {
    zrodla: [
      "inzynierbudownictwa.pl — opis budowy: wymiary 236 × 203 × 45 m, elewacja z 17 tys. płytek poliwęglanu w odcieniach brązu przypominających bursztyn, 82 zakrzywione stalowe dźwigary, ściany u góry coraz bardziej przejrzyste",
      "stadiumguide.com — Stadion Energa Gdańsk (zdjęcia): wydęta złota powłoka z poziomych płytek z kilkoma szarymi, trawiaste zbocze pod nią, gęste ciemnobrązowe żebra dachu, krzesełka w odcieniach zieleni",
      "footballtripper.com — zdjęcie z lotu ptaka: bursztyn na ścianie, ku górze coraz więcej srebrnych płytek, dach srebrzysty",
    ],
    wymiary: [236, 203, 2.5],
    sciany: "#6b5a3c",
    powloka: { typ: "luski", kol: "#b2b7b8", od: 7, profil: [[0, -7], [0.2, -2], [0.45, 0], [0.7, -2.5], [0.88, -8], [1, -15]], kolory: ["#c08f28", "#b58325", "#c99c3e", "#a67420", "#94631f", "#c08f28", "#b58325", "#cfa851", "#a19e93"] },
    dachPlaski: { kol: "#b7bdc0", dzwigar: "#4a3524", poliweglan: 0.4, wznos: 3, krok: 8.4 },
    nasyp: { tarasy: 1 },
    telebimy: { rogi: [[-1, 1], [1, -1]], szer: 11, wys: 6 },
  },
  "Arka Gdynia": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski w Gdyni (zdjęcia z daleka i wnętrza): biały falisty dach z membrany nad całą misą, cztery wysokie maszty w narożnikach pochylone ku boisku, jeden poziom z zabudowanymi narożnikami, krzesełka żółte i błękitne wymieszane",
      // MODEL: wymiary budynku (brak obrysu na mapie) i ściany pod dachem
    ],
    wymiary: [160, 124],
    sciany: "#c9ccca",
    membrana: { kol: "#eef0ee", dzwigar: "#d7dbdc", n: { S: 9, N: 9, W: 6, E: 6 }, poliweglan: 0.12 },
    masztyRogi: { h: 52, kol: "#dfe2e3" },
  },
  "Odra Opole": {
    zrodla: [
      "moresports.network — Itaka Arena (opis i zdjęcia z lotu ptaka, z ulicy i wnętrza): biała membrana na elewacji wycięta w łuk na każdym boku i schodząca do ziemi w narożnikach, pod łukiem ciemne szkło i słupy, jasny dach z przejrzystym pasem i panelami słonecznymi, lampy na krawędzi, krzesełka czerwone dołem i niebieskie górą z czerwonym napisem „OPOLE”",
      "tensinet.com — Opole Stadium: biała tkanina szklana rozpięta od górnej krawędzi do łukowej konstrukcji",
      "OpenStreetMap: obrys",
    ],
    sciany: "#d9d8d3",
    powloka: { typ: "siatka", kol: "#efece6", od: 0.4, luk: 9, podzial: 5, podswietlenie: "#b9c0cc" },
    dachPlaski: { kol: "#e6e3dd", dzwigar: "#e3e4e2", poliweglan: 0.22, wznos: 0.4, krok: 7.5, maszty: { boki: ["S", "N"], n: 14, h: 2.4 } },
    gradientDol: [[0, "#cf2c33"], [0.12, "#cc2a33"], [0.32, "#2c4f8c"], [1, "#27477f"]],
    napis: { bok: "N", tekst: "OPOLE", kol: "#d02a33" },
  },
  "ŁKS Łódź": {
    zrodla: [
      "mirbud.pl — Stadion Miejski ŁKS (wykonawca; zdjęcia z ulicy i z lotu ptaka, 2022): biały dach z membrany w stożkach nad całą misą, przed nim dookoła białe nogi w kształcie litery V, pod dachem otwarty szary beton trybun z galerią i szerokimi schodami, krzesełka białe z czerwonym wzorem",
      "OpenStreetMap: obrys",
    ],
    sciany: "#85868a",
    membrana: { kol: "#eceef0", dzwigar: "#d9dcde", nogi: "#e9ebec", n: { S: 11, N: 11, W: 7, E: 7 }, poliweglan: 0.1 },
    maks: 14,
  },
  "Podbeskidzie Bielsko-Biała": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski w Bielsku-Białej (zdjęcia wnętrza): dwa poziomy na długiej trybunie, nad nimi jasny dach na gęstych stalowych kratownicach, sześć masztów z lampami nad dachem, krzesełka od czerwieni przez pomarańcz, żółć i zieleń do błękitu, na dole biały napis „BIELSKO=BIAŁA”",
      "OpenStreetMap: obrys", // MODEL: elewacja i barwy trybun za bramkami
    ],
    sciany: "#a9aaa6",
    powloka: { typ: "panele", kol: "#b7b9b6", od: 0.1, podzial: 8 },
    dachPlaski: { kol: "#cfd2d1", dzwigar: "#a59f8d", poliweglan: 0.2, wznos: -1, krok: 6, maszty: { boki: ["N"], n: 6, h: 8 } },
    gradientWzdluz: ["#b3271f", "#d4532a", "#dd9d2c", "#3c8453", "#2f5fa4"],
    napis: { bok: "N", tekst: "BIELSKO=BIAŁA", kol: "#eceae4" },
  },
  "GKS Tychy": {
    zrodla: [
      "stadiumguide.com — Stadion Miejski Tychy (zdjęcie wnętrza): czarny dach na ciemnych kratownicach, zabudowane narożniki z tunelem, dolny poziom pomarańczowoczerwony, górny ciemnozielony, pas szkła za górnym poziomem",
      "OpenStreetMap: obrys", // MODEL: elewacja
    ],
    sciany: "#8c8e90",
    powloka: { typ: "panele", kol: "#9a9ea1", od: 0.1, podzial: 8 },
    dachPlaski: { kol: "#3a3d41", dzwigar: "#2a2c2f", poliweglan: 0.05, wznos: 1.5, krok: 7.5 },
  },
  "Sandecja Nowy Sącz": {
    zrodla: [
      "radiokrakow.pl — otwarcie stadionu w Nowym Sączu, 30.08.2025 (zdjęcie z lotu ptaka): zamknięta misa pod czarnym dachem o ściętych narożnikach, na dachu maszty z lampami ze wszystkich stron, czarne pionowe pasy elewacji, przy trybunie głównej grafitowy budynek klubowy, krzesełka białe i szare z czarnym napisem „SANDECJA”",
      "OpenStreetMap: obrys",
    ],
    sciany: "#26282b",
    budynek: { bok: "S", h: 10, kol: "#6b7075", szklo: "#30353a" },
    powloka: { typ: "stelaz", kol: "#1f2124", od: 0.1, podzial: 4 },
    dachPlaski: { kol: "#3b3e43", dzwigar: "#24262a", poliweglan: 0, wznos: 1, krok: 7, maszty: { boki: ["S", "N", "W", "E"], n: 6, nBoki: { W: 2, E: 3 }, h: 6.5 } },
    napis: { bok: "N", tekst: "SANDECJA", kol: "#24272b" },
  },
  "Zawisza Bydgoszcz": {
    zrodla: ["footballtripper.com — Stadion Zdzislawa Krzyszkowiaka (zdjęcia czterech trybun): krzesełka u dołu czarne, wyżej błękitne, na górze żółte, białe betonowe mury, błękitna bieżnia"],
    sciany: "#d3d5d4",
    gradientDol: [[0, "#23262b"], [0.45, "#262a30"], [0.62, "#2f80c6"], [0.85, "#3c8fd2"], [1, "#e2b835"]],
    gradientGora: [[0, "#23262b"], [0.4, "#2f80c6"], [0.8, "#3c8fd2"], [1, "#e2b835"]],
  },
  "Hutnik Kraków": {
    zrodla: ["radiokrakow.pl — powrót na Suche Stawy (zdjęcie): lekki jasny dach na kratowych słupkach, krzesełka niebieskie w dolnych rzędach, błękitne wyżej, białe na górze"],
    gradientDol: [[0, "#2a5fb0"], [0.35, "#3a78c4"], [0.6, "#7db8e4"], [0.8, "#eef1f3"], [1, "#f1f3f4"]],
  },
};
