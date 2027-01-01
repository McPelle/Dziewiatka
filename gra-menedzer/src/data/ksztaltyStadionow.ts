// Przybliżony PRAWDZIWY kształt stadionów (3D): które boki mają trybuny, ile poziomów, dachy, narożniki, bieżnia,
// kolorystyka krzesełek i elewacji. Klucz = nazwa klubu dokładnie jak w danych gry (kluby.ts / pomorskie.ts / …).
// Źródła: stadiony.net / stadiumdb.com / Wikipedia, zdjęcia obiektów (stan wiedzy: listopad 2026). To UPROSZCZENIE —
// gra rysuje stadion z prostych brył; pojemność i tak bierze z klubu (rozbudowa stadionu dokłada rzędy).
// Pola oznaczone „(?)" w opisie to fakty niepotwierdzone w źródłach — przybliżenie na podstawie zdjęć/barw klubu.
//
// Układ boków w 3D: S = trybuna główna (po stronie ławek rezerwowych i kamery TV), N = naprzeciw głównej,
// W i E = trybuny za bramkami.

import { KSZTALTY_OSM } from "./stadionyOsm";
import { NAPISY_KRZESEL, type NapisKrzesel } from "./napisyKrzesel";
export type BokTrybuny = "S" | "N" | "W" | "E";

export interface TrybunaKsztalt {
  /** udział w pojemności (wagi — normalizowane względem pozostałych trybun) */
  u: number;
  /** liczba poziomów (domyślnie 1) */
  p?: 1 | 2 | 3;
  /** zadaszona */
  dach?: boolean;
  /** długość jako ułamek boku (domyślnie 1 = cała długość) */
  d?: number;
  /** stara trybuna: dach na słupach od strony boiska, beton */
  stara?: boolean;
  /** własna paleta krzesełek tej trybuny (inaczej paleta stadionu) */
  k?: string[];
}

export interface KsztaltStadionu {
  trybuny: Partial<Record<BokTrybuny, TrybunaKsztalt>>;
  /** zabudowane narożniki (zamknięta „misa") */
  narozniki?: boolean;
  /** kształt dachu: płaski (domyślnie) albo łukowy/falisty */
  dachTyp?: "plaski" | "luk" | /** szereg walcowych łupin */ "fale";
  /** część dachu od strony boiska z przezroczystego poliwęglanu/ETFE/membrany (0..1 głębokości dachu) — murawa widoczna z lotu ptaka */
  dachPrzezr?: number;
  /** dach rozsuwany nad murawą: domyślnie otwarty, zamknięty przy deszczu, śniegu albo mrozie */
  dachRozsuwany?: boolean;
  /** bieżnia wokół boiska: lekkoatletyczna (czerwony tartan) albo żużlowa */
  bieznia?: "lekkoatletyczna" | "zuzlowa";
  /** barwa nawierzchni bieżni lekkoatletycznej (domyślnie czerwony tartan) */
  biezniaKolor?: string;
  /** paleta krzesełek (powtórzenie koloru = większy udział); brak → barwy klubu */
  krzeselka?: string[];
  /** paleta górnego poziomu (jeśli inna niż dolnego) */
  krzeselkaGorne?: string[];
  /** rozkład kolorów: jednolity, sektory (naprzemiennie), mozaika (losowo), pasy (rzędami) */
  wzor?: "jednolity" | "sektory" | "mozaika" | "pasy";
  /** napisy ułożone z krzesełek (data/napisyKrzesel) */
  napis?: NapisKrzesel[];
  /** kolor elewacji/zewnętrznych ścian trybun */
  elewacja?: string;
  /** kolor pokrycia dachu */
  dachKolor?: string;
  /** otoczenie stadionu (nadpisuje heurystykę miasto/wieś) */
  otoczenie?: "metropolia" | "miasto" | "wies";
  /** strona sektora gości — tylko ze źródłem (komentarz przy klubie); brak = „E”, patrz stronaSektoraGosci */
  sektorGosci?: BokTrybuny;
  /** krótki opis obiektu */
  opis: string;
  /** kształt opracowany ręcznie (KSZTALTY_STADIONOW) — dopasowanie do pojemności (trybuny3d) rusza go tylko, gdy miejsca się nie mieszczą */
  reczny?: boolean;
  /** ustalony typ obiektu (pierścienie, narożniki, dach — data/ksztaltyDuzychStadionow): dopasowanie do pojemności zmienia tylko rzędy */
  typ?: boolean;
}

// pomocnicze: pełna zamknięta misa (4 trybuny + narożniki, pełny dach)
const misa = (p: 1 | 2, krzeselka: string[], wzor: KsztaltStadionu["wzor"], opis: string, extra: Partial<KsztaltStadionu> = {}): KsztaltStadionu => ({
  trybuny: { S: { u: 0.3, p, dach: true }, N: { u: 0.28, p, dach: true }, W: { u: 0.21, p, dach: true }, E: { u: 0.21, p, dach: true } },
  narozniki: true, krzeselka, wzor, opis, ...extra,
});
// 4 osobne zadaszone trybuny z otwartymi narożnikami
const czteryOsobne = (krzeselka: string[], wzor: KsztaltStadionu["wzor"], opis: string, extra: Partial<KsztaltStadionu> = {}): KsztaltStadionu => ({
  trybuny: { S: { u: 0.32, dach: true }, N: { u: 0.3, dach: true }, W: { u: 0.19, dach: true }, E: { u: 0.19, dach: true } },
  krzeselka, wzor, opis, ...extra,
});
// mały stadion: zadaszona trybuna główna + odkryta naprzeciw
const glownaIOdkryta = (krzeselka: string[] | undefined, opis: string, extra: Partial<KsztaltStadionu> = {}, dN = 0.7): KsztaltStadionu => ({
  trybuny: { S: { u: 0.65, dach: true, d: 0.75 }, N: { u: 0.35, d: dN } },
  krzeselka, wzor: "sektory", opis, ...extra,
});

export const KSZTALTY_STADIONOW: Record<string, KsztaltStadionu> = {
  // ——— stadion narodowy (finał STS Pucharu Polski, teren neutralny) ———
  "PGE Narodowy": misa(2, ["#c8102e", "#c8102e", "#ffffff", "#c8102e", "#ffffff"], "mozaika",
    "Stadion Narodowy w Warszawie: dwupoziomowa misa na ok. 58 tys. miejsc, rozsuwany dach nad całą widownią, elewacja z siatki w biało-czerwonych barwach; finał Pucharu Polski co roku 2 maja.",
    { krzeselkaGorne: ["#ffffff", "#c8102e", "#c8102e"], elewacja: "#c9c2b8", dachKolor: "#e8e8ea", otoczenie: "metropolia" }),
  // ——— PKO BP Ekstraklasa ———
  "Lech Poznań": misa(2, ["#1d3f94", "#1d3f94", "#16306e", "#1d3f94"], "mozaika",
    "Enea Stadion: zamknięta misa, dwa poziomy na wszystkich bokach (trybuna za bramką trzypoziomowa), pełny dach — kremowa membrana na białej kratownicy, telebim pod dachem; krzesełka niebieskie na obu poziomach, biel tylko w napisie „POZNAŃ” z krzesełek na dolnym poziomie (napisu z krzesełek gra jeszcze nie rysuje — brak mechanizmu; dawniej losowe białe krzesełka w mozaice) (sesja 7, nagranie meczu).",
    { trybuny: { S: { u: 0.3, p: 2, dach: true }, N: { u: 0.28, p: 2, dach: true }, W: { u: 0.21, p: 2, dach: true }, E: { u: 0.21, p: 2, dach: true } }, elewacja: "#8a8f96", dachKolor: "#e6dfcb" }),
  "Legia Warszawa": misa(2, ["#00703c", "#00703c", "#0b5e33"], "mozaika",
    "Stadion Wojska Polskiego: zamknięta misa, dwa poziomy, pełny dach; dolny poziom zielony, górny mieszanka zieleni, bieli i czerwieni.",
    { krzeselkaGorne: ["#00703c", "#00703c", "#ffffff", "#c8102e"], elewacja: "#3d9464", trybuny: { S: { u: 0.3, p: 2, dach: true }, N: { u: 0.28, p: 2, dach: true }, W: { u: 0.21, p: 2, dach: true, k: ["#a4cdb9", "#a4cdb9", "#b4d8c6"] }, E: { u: 0.21, p: 2, dach: true } } }),
  "Śląsk Wrocław": misa(2, ["#157a42", "#1c9048"], "mozaika",
    "Tarczyński Arena: jedna wielka zielona misa z pasem promenady w środku, pełny dach z przezroczystym środkiem, powłoka z siatki na pierścieniach.",
    { elewacja: "#b4b9ba" }),
  "Górnik Zabrze": {
    trybuny: { S: { u: 0.3, p: 2, dach: true }, N: { u: 0.22, dach: true }, W: { u: 0.24, p: 2, dach: true }, E: { u: 0.24, p: 2, dach: true } },
    narozniki: true, krzeselka: ["#c8102e", "#ffffff", "#1d3f94", "#1d3f94"], wzor: "mozaika", elewacja: "#2b2c30",
    opis: "Arena Zabrze: trzy dwupoziomowe zadaszone trybuny w podkowę z zamkniętymi narożnikami (2016) + domykana czwarta trybuna (?); mozaika czerwono-biało-niebieska, ciemna elewacja z rur.",
  },
  "Wisła Kraków": misa(2, ["#28479c", "#b8263c"], "sektory",
    "Stadion im. Henryka Reymana: dwupoziomowe trybuny z zabudowanymi narożnikami pod dachem; sektory niebieskie i czerwone na przemian, białe napisy „WISŁA” i „1906” z krzesełek.", { elewacja: "#b9bdc0" }),
  "Jagiellonia Białystok": misa(1, ["#f2b632", "#eea42c"], "mozaika",
    "Chorten Arena (Stadion Miejski w Białymstoku): zamknięta misa, dwa poziomy przy dłuższych bokach, jeden za bramkami, pełny dach; krzesełka żółte, ku dołowi czerwone.",
    { trybuny: { S: { u: 0.3, p: 2, dach: true }, N: { u: 0.28, p: 2, dach: true }, W: { u: 0.21, dach: true }, E: { u: 0.21, dach: true } }, elewacja: "#a9aca9" }),
  "Pogoń Szczecin": misa(1, ["#3a3d42", "#3a3d42", "#2a2c30", "#3a3d42", "#1b2a5c", "#7a1a2a"], "mozaika",
    "Stadion im. Floriana Krygiera (2022): jednopoziomowa zamknięta misa, pełny dach; dominują antracytowe krzesełka z akcentami granatu i bordo.",
    { elewacja: "#c9ccd0" }),
  "Cracovia": misa(1, ["#e9ebea", "#c8102e", "#e9ebea"], "sektory",
    "Stadion Cracovii im. J. Piłsudskiego: jednopoziomowe trybuny pod dachem, zadaszone narożniki; krzesełka białe z czerwonymi sektorami („Pasy\").", { elewacja: "#a7abad" }),
  "Korona Kielce": misa(1, ["#f2c230", "#c8102e", "#f2c230"], "sektory",
    "Exbud Arena (Suzuki Arena): misa z pełnym dachem, wzdłuż boiska dwa poziomy rozdzielone pasem reklam; od lipca 2026 krzesełka żółto-czerwone na całym stadionie", // źródło barw krzesełek: cksport.pl, 23.07.2026
    { trybuny: { S: { u: 0.3, dach: true, k: ["#f2c230", "#c8102e"] }, N: { u: 0.28, p: 2, dach: true }, W: { u: 0.21, dach: true }, E: { u: 0.21, dach: true } }, krzeselka: ["#f2c230", "#c8102e"], elewacja: "#b9bab4" }),
  "Motor Lublin": misa(1, ["#2468b8", "#2f86cc"], "pasy",
    "Arena Lublin: jednopoziomowa misa z zaokrąglonymi narożnikami, dach z membrany i przezroczystego pasa, elewacja z metalowych lameli; krzesełka w odcieniach błękitu.", { elewacja: "#b9bec2" }),
  "Widzew Łódź": misa(1, ["#c8242f", "#c01f2b"], "mozaika",
    "Stadion Widzewa („Serce Łodzi\", 2017): jednopoziomowa zamknięta misa z zaokrąglonymi narożnikami, granatowy dach, ceglany budynek główny; krzesełka czerwone.", { elewacja: "#8f918e" }),
  "Zagłębie Lubin": misa(1, ["#e2602a", "#dc5a26"], "mozaika",
    "Stadion Zagłębia Lubin: jednopoziomowa misa z pełnym dachem; krzesełka pomarańczowe z ciemnym napisem „ZAGŁĘBIE”.", { elewacja: "#a9aba7" }),
  "GKS Katowice": misa(1, ["#f0c51c", "#f0c51c", "#e9bd18"], "mozaika",
    "Arena Katowice (2024): jednopoziomowy stadion pod wielkim płaskim dachem na smukłych słupach; krzesełka żółte z czarnym napisem „KATOWICE”.", { elewacja: "#26282b" }),
  "Wisła Płock": misa(1, ["#1c4a9e", "#2a78c6", "#2a78c6"], "mozaika",
    "Orlen Stadion im. Kazimierza Górskiego: jednopoziomowa misa pod białym dachem, zaokrąglone narożniki, elewacja z jasnych poziomych pasów; krzesełka błękitne z białymi u góry.", { elewacja: "#a9aba8" }),
  "Radomiak Radom": misa(1, ["#1f7a3a", "#1f7a3a", "#ffffff"], "mozaika",
    "Stadion im. Braci Czachorów (2023): jednopoziomowy, zadaszony, zamknięte narożniki; krzesełka zielono-białe (?)."),
  "Piast Gliwice": misa(1, ["#1c3f9c", "#1f46a8"], "mozaika",
    "Stadion Miejski w Gliwicach (2011): jednopoziomowa misa pod ciemnym dachem; krzesełka niebieskie z czerwonym napisem „GLIWICE”, trybuna główna czerwona.",
    { trybuny: { S: { u: 0.3, dach: true, k: ["#d3202c"] }, N: { u: 0.28, dach: true }, W: { u: 0.21, dach: true }, E: { u: 0.21, dach: true } }, elewacja: "#c4cacd" }),
  "Raków Częstochowa": {
    // układ i miejsca: stadiony.net (z wyniku wyszukiwania, strona niepobierana) + obrys OSM; krzesełka i ściany — MODEL w barwach klubu
    trybuny: { S: { u: 0.19, dach: true }, N: { u: 0.54 }, E: { u: 0.22 }, W: { u: 0.05, d: 0.5 } },
    krzeselka: ["#c8102e", "#1d3f94"], wzor: "sektory", sektorGosci: "W", // za północną bramką (stadiony.net, z wyniku wyszukiwania); x < 0 to północ
    opis: "Stadion Rakowa: cztery osobne trybuny, główna pod dachem, naprzeciw duża odkryta, za bramkami niższe; mała dla gości.",
  },
  // Wieczysta (Ekstraklasa 2026/27) gra na stadionie im. Reymana — WSPOLNE_STADIONY niżej; Chałupnika 16 zostaje rezerwom (III liga)
  "Wieczysta II Kraków": glownaIOdkryta(["#f2c230", "#222222"], "Stadion przy Chałupnika: kameralny obiekt, zadaszona trybuna główna (?).", {}, 0.5),

  // ——— Betclic 1. Liga ———
  "Lechia Gdańsk": misa(2, ["#1f6b3a", "#2d8a4a", "#5aa05a", "#1f6b3a", "#8ab45a"], "mozaika",
    "Polsat Plus Arena Gdańsk: dwupoziomowa misa pod pełnym dachem, bursztynowa elewacja z poliwęglanu; krzesełka w odcieniach zieleni (po proteście kibiców zamiast żółtych).",
    { elewacja: "#d98a1c", dachKolor: "#d9a54a" }),
  "Arka Gdynia": misa(1, ["#f0c41c", "#f0c41c", "#f0c41c", "#2f7cc8", "#2f7cc8"], "mozaika",
    "Stadion Miejski w Gdyni (2011): jednopoziomowa misa z zabudowanymi narożnikami pod białym falistym dachem, cztery pochylone maszty; krzesełka żółte i błękitne wymieszane."),
  "ŁKS Łódź": misa(1, ["#eceded", "#eceded", "#dfe1e2", "#eceded", "#dfe1e2", "#eceded", "#b51f2e"], "mozaika",
    "Stadion im. Władysława Króla: jednopoziomowa zadaszona misa; krzesełka biało-czerwone, z przewagą bieli."),
  "Polonia Warszawa": {
    trybuny: { S: { u: 0.45, dach: true, stara: true, d: 0.8 }, N: { u: 0.35, stara: true, d: 0.9 }, E: { u: 0.2, stara: true, d: 0.7 } },
    krzeselka: ["#222222", "#ffffff", "#c8102e"], wzor: "sektory",
    opis: "Stadion przy Konwiktorskiej: stara zadaszona trybuna główna, pozostałe odkryte betonowe łuki/trybuny; czarno-biało-czerwone krzesełka (?).",
  },
  "Ruch Chorzów": {
    trybuny: { S: { u: 0.4, dach: true }, N: { u: 0.25, stara: true }, W: { u: 0.18, stara: true, d: 0.8 }, E: { u: 0.17, stara: true, d: 0.8 } },
    krzeselka: ["#2b62b5", "#2b62b5", "#3573c2"], wzor: "mozaika", // zdjęcia: stadiumguide.com, footballtripper.com
    opis: "Stadion przy Cichej: zadaszona trybuna główna z niebieską blachą, pozostałe odkryte i stare; krzesełka niebieskie.",
  },
  "Miedź Legnica": { // zdjęcie z lotu ptaka: osir.legnica.eu (OSiR, zarządca); krzesełka — MODEL
    trybuny: { S: { u: 0.35, dach: true }, N: { u: 0.3, dach: true }, W: { u: 0.17, dach: true }, E: { u: 0.18, dach: true } },
    krzeselka: ["#1f7a3a", "#1d3f94", "#c8102e"], wzor: "sektory", dachTyp: "fale", dachKolor: "#c9ced2",
    opis: "Stadion im. Orła Białego: cztery osobne trybuny, każda pod srebrnym dachem z rzędu łupin, w narożnikach wysokie maszty.",
  },
  "Puszcza Niepołomice": { // puszcza-niepolomice.pl (Stadion): zadaszona 950, odkryta 1050 miejsc; zdjęcia
    trybuny: { S: { u: 0.48, dach: true }, E: { u: 0.52 } }, krzeselka: ["#c4202c", "#c4202c", "#b51b27"], wzor: "mozaika", dachKolor: "#eceeed",
    opis: "Stadion Miejski w Niepołomicach: długa niska trybuna pod białym płaskim dachem, za bramką odkryta; krzesełka czerwone.",
  },
  "Polonia Bytom": { // bspb.pl (właściciel stadionu, opis i zdjęcia): trybuna zachodnia z 2025 r., razem ponad 2 tys. miejsc; za bramką długi budynek klubowy (pominięty)
    trybuny: { S: { u: 0.5, dach: true }, N: { u: 0.5, d: 0.95 } }, krzeselka: ["#b8242c", "#1d3f94"], wzor: "sektory", dachKolor: "#8f959a", elewacja: "#d9dad8",
    opis: "Stadion przy Piłkarskiej: długa trybuna pod szarym dachem, naprzeciw niska odkryta, w narożnikach cztery maszty, sztuczna murawa.",
  },
  // Pogoń (1. Liga) gra u Znicza w Pruszkowie — WSPOLNE_STADIONY niżej; stadion przy Mokronoskich zostaje rezerwom
  "Pogoń II Grodzisk Mazowiecki": glownaIOdkryta(undefined, "Stadion Pogoni w Grodzisku Maz.: mała zadaszona trybuna (?).", { otoczenie: "miasto" }, 0.4),
  "Pogoń III Grodzisk Mazowiecki": glownaIOdkryta(undefined, "Stadion Pogoni w Grodzisku Maz.: mała zadaszona trybuna (?).", { otoczenie: "miasto" }, 0.4),
  "Odra Opole": misa(1, ["#2c4f8c", "#2c4f8c", "#cf2c33"], "mozaika",
    "Itaka Arena (2025): jednopoziomowa misa pod jasnym dachem, elewacja z białej membrany wyciętej w łuki; krzesełka czerwone i niebieskie z napisem „OPOLE”."),
  "Stal Rzeszów": { // stalrzeszow.pl (Stadion): trybuna zachodnia 6831 i wschodnia 4716 miejsc, zdjęcie z lotu ptaka
    trybuny: { S: { u: 0.55, dach: true }, N: { u: 0.33 }, W: { u: 0.06, stara: true, d: 0.7 }, E: { u: 0.06, stara: true, d: 0.7 } }, bieznia: "zuzlowa",
    krzeselka: ["#2f6fb4", "#2f6fb4", "#e6eaec"], wzor: "sektory", dachTyp: "fale", dachKolor: "#cfd5d9",
    opis: "Stadion Miejski „Stal” w Rzeszowie: tor żużlowy dookoła boiska, trybuna główna pod szarym łamanym dachem, naprzeciw długa odkryta, na łukach niskie; krzesełka niebieskie.",
  },
  "Stal Mielec": { // zdjęcia: stalmielec.com (strona klubu, Stadion) — dwie trybuny pod ciemnym dachem, niebieska bieżnia, maszty kratowe w narożnikach
    trybuny: { S: { u: 0.52, dach: true, d: 0.95 }, N: { u: 0.48, dach: true, d: 0.95 } }, bieznia: "lekkoatletyczna", biezniaKolor: "#4f86ad",
    krzeselka: ["#e9ecee", "#e9ecee", "#1f4fa3", "#e9ecee"], wzor: "mozaika", dachKolor: "#d6dade",
    opis: "Stadion Miejski w Mielcu: niebieska bieżnia dookoła boiska, dwie długie trybuny pod jasnym dachem z rzędem lamp, krzesełka białe i niebieskie wymieszane.",
  },
  "Bruk-Bet Termalica Nieciecza": { // bruk-bet.pl (opis i zdjęcie z lotu ptaka), termalica.brukbet.com: dwie trybuny, główna 1866 i odkryta 2738 miejsc
    trybuny: { S: { u: 0.41, dach: true }, N: { u: 0.59 } }, krzeselka: ["#e2673a", "#e2673a", "#d85a2e"], wzor: "mozaika", dachTyp: "fale", dachKolor: "#eef0ef", elewacja: "#b9c6d2",
    otoczenie: "wies", // pominięte: wysokie jasne ściany z pomarańczowym pasem za bramkami i wejście w narożniku
    opis: "Stadion w Niecieczy: dwie trybuny wzdłuż boiska, główna pod białym dachem z łukowych łupin, naprzeciw odkryta, w narożnikach maszty; krzesełka pomarańczowe, dookoła pola.",
  },
  "Unia Skierniewice": {
    trybuny: { S: { u: 0.7, dach: true, d: 0.8 }, N: { u: 0.3, d: 0.6 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Skierniewicach: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Warta Poznań": glownaIOdkryta(["#1f7a3a", "#ffffff"], "Stadion przy Drodze Dębińskiej („Ogródek\"): kameralny, zadaszona trybuna główna (?).", { otoczenie: "metropolia" }),
  "Podbeskidzie Bielsko-Biała": misa(1, ["#b3271f", "#d4532a", "#dd9d2c", "#3c8453", "#2f5fa4"], "mozaika",
    "Stadion Miejski w Bielsku-Białej (2016): zamknięta misa, dwa poziomy na długiej trybunie, dach na stalowych kratownicach; krzesełka od czerwieni po błękit z napisem „BIELSKO=BIAŁA”.",
    { trybuny: { S: { u: 0.3, p: 2, dach: true }, N: { u: 0.3, p: 2, dach: true }, W: { u: 0.2, dach: true }, E: { u: 0.2, dach: true } }, elewacja: "#a9aaa6" }),

  // ——— Betclic 2. Liga ———
  "Zawisza Bydgoszcz": { // zdjęcia: footballtripper.com (barwy krzesełek wg wysokości — brylyStadionow.ts)
    trybuny: { S: { u: 0.34, p: 2, dach: true }, N: { u: 0.3 }, W: { u: 0.18 }, E: { u: 0.18 } }, bieznia: "lekkoatletyczna", biezniaKolor: "#4aa3da",
    krzeselka: ["#23262b", "#2f7fc4", "#e0b63a"], wzor: "mozaika", dachTyp: "luk", dachKolor: "#50555b", elewacja: "#d3d5d4",
    opis: "Stadion im. Zdzisława Krzyszkowiaka: owal dookoła błękitnej bieżni, trybuna główna pod wielkim ciemnym dachem na kratownicy, reszta odkryta; krzesełka u dołu czarne, wyżej błękitne, na górze żółte.",
  },
  "GKS Tychy": misa(2, ["#d2452c", "#c93f2a"], "mozaika",
    "Stadion Miejski w Tychach (2015): zamknięta misa pod czarnym dachem, dolny poziom pomarańczowoczerwony, górny ciemnozielony.",
    { krzeselkaGorne: ["#1f6b40", "#1f6b40", "#24312b"], elewacja: "#8c8e90" }),
  "Olimpia Grudziądz": {
    trybuny: { S: { u: 0.6, dach: true, d: 0.9 }, N: { u: 0.4, d: 0.8 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Grudziądzu: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Śląsk II Wrocław": {
    // wroclaw.pl (29.09.2026): odkryta trybuna naprzeciw głównej wyburzona; stadiumdb.com: kryta 2784, północna 1104, gości 476; obrys OSM
    trybuny: { S: { u: 0.64, dach: true, stara: true }, W: { u: 0.25, stara: true, d: 0.7 }, E: { u: 0.11, stara: true, d: 0.4 } },
    krzeselka: ["#1f7a3a", "#ffffff", "#c8102e"], wzor: "sektory",
    opis: "Stadion Oporowska: dawny stadion Śląska, zadaszona trybuna główna i niskie trybuny za bramkami; strona naprzeciw po rozbiórce pusta.",
  },
  "Sandecja Nowy Sącz": misa(1, ["#e4e7e8", "#e4e7e8", "#c3c9cc", "#5a6066"], "mozaika",
    "Stadion Miejski w Nowym Sączu (2025): zamknięta misa pod czarnym dachem o ściętych narożnikach, krzesełka białe i szare z czarnym napisem „SANDECJA”.", { elewacja: "#26282b" }),
  "Podhale Nowy Targ": glownaIOdkryta(["#1f7a3a", "#c8102e"], "Stadion Podhala: mała zadaszona trybuna główna (?).", {}, 0.4),
  "Chojniczanka Chojnice": glownaIOdkryta(["#c8102e", "#ffffff"], "Stadion Miejski Chojniczanka 1930: zadaszona trybuna główna, odkryta naprzeciw (?)."),
  "Rekord Bielsko-Biała": glownaIOdkryta(undefined, "Centrum Sportu Rekord: mała zadaszona trybuna (?).", {}, 0.4),
  "Stal Stalowa Wola": {
    trybuny: { S: { u: 0.55, dach: true }, N: { u: 0.45, dach: true, d: 0.8 } },
    krzeselka: ["#2b5aa8", "#2b5aa8", "#3d8a3d"], wzor: "sektory",
    opis: "Podkarpackie Centrum Piłki Nożnej (2020): dwie zadaszone trybuny wzdłuż boiska (?).",
  },
  "Hutnik Kraków": { // radiokrakow.pl (opis i zdjęcie): trybuna długości 100 m, tysiąc krzesełek białych, błękitnych i niebieskich; łącznie 1669 miejsc. Druga strona i bieżnia — MODEL
    trybuny: { S: { u: 0.6, dach: true, d: 0.95 }, N: { u: 0.4, stara: true, d: 0.6 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#2a5fb0", "#6fb1e0", "#eef1f3"], wzor: "mozaika", dachKolor: "#e6e9ea", otoczenie: "metropolia",
    opis: "Stadion Suche Stawy: długa trybuna pod lekkim jasnym dachem, krzesełka u dołu niebieskie, wyżej błękitne i białe.",
  },
  "Świt Szczecin": glownaIOdkryta(["#1f7a3a", "#f2c230"], "Obiekt MOSRiR Skolwin: mała trybuna (?).", { otoczenie: "miasto" }, 0.4),
  // Resovia (2. Liga) gra na Stadionie Miejskim ze Stalą — WSPOLNE_STADIONY niżej
  "Sokół Kleczew": { // sokolkleczew.pl (Stadion): 800 miejsc siedzących, zdjęcia trybuny
    trybuny: { S: { u: 0.7, dach: true, d: 0.5 }, N: { u: 0.3, d: 0.3 } }, bieznia: "lekkoatletyczna", krzeselka: ["#2f62b8", "#e8eaec"], wzor: "sektory", dachKolor: "#4f6f96", otoczenie: "wies",
    opis: "Stadion Miejski w Kleczewie: czerwona bieżnia, mała trybuna pod lekkim dachem na niebieskich słupach.",
  },
  "Górnik Łęczna": { // zdjęcia i plan: footballtripper.com; dachy długich trybun także na mapie (OpenStreetMap)
    trybuny: { S: { u: 0.38, dach: true }, N: { u: 0.4, dach: true }, E: { u: 0.22 } },
    krzeselka: ["#1f8a4c", "#1f8a4c", "#e6bd2a"], wzor: "sektory", dachTyp: "fale", dachKolor: "#e2ddd0",
    opis: "Stadion Górnika Łęczna: dwie długie trybuny pod jasnymi dachami z rzędu łupin, za jedną bramką odkryta, za drugą hala sportowa; krzesełka zielone i żółte.",
  },
  "Znicz Pruszków": glownaIOdkryta(["#c8102e", "#ffffff"], "Stadion Znicza: zadaszona trybuna główna i mniejsza naprzeciw (?)."),
  "Legia II Warszawa": glownaIOdkryta(["#00703c", "#ffffff", "#c8102e"], "Legia Training Center: mała zadaszona trybuna przy boisku treningowym.", { otoczenie: "wies" }, 0.3),
  "Lechia Zielona Góra": { // mosir.zgora.pl (zarządca, zdjęcie z lotu ptaka): trybuna po jednej stronie, wał ziemny dookoła
    trybuny: { S: { u: 1, d: 0.6 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#2f62b8", "#2f62b8", "#e8eaec"], wzor: "sektory",
    opis: "Stadion lekkoatletyczny w Zielonej Górze: czerwona bieżnia, jedna odkryta trybuna z niebieskimi krzesełkami, dookoła wał porośnięty drzewami.",
  },
  "Avia Świdnik": {
    trybuny: { S: { u: 0.7, dach: true, d: 0.75 }, N: { u: 0.3, d: 0.6 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Świdniku: bieżnia, zadaszona trybuna główna (?).",
  },

  // ——— Rozpoznawalne obiekty niższych lig (4 województwa gry) ———
  "Elana Toruń": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4, d: 0.8 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#f2c230", "#1d3f94"], wzor: "sektory",
    opis: "Stadion Miejski im. G. Duneckiego w Toruniu: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Unia Tarnów": {
    trybuny: { S: { u: 0.35, dach: true }, N: { u: 0.35 }, W: { u: 0.15 }, E: { u: 0.15 } }, bieznia: "zuzlowa",
    krzeselka: ["#1d3f94", "#f2c230", "#ffffff"], wzor: "sektory",
    opis: "Stadion w Mościcach: owal z torem żużlowym, trybuny dookoła, zadaszona część główna (?).",
  },
  "Polonia Bydgoszcz": {
    trybuny: { S: { u: 0.35, dach: true }, N: { u: 0.35 }, W: { u: 0.15 }, E: { u: 0.15 } }, bieznia: "zuzlowa",
    krzeselka: ["#c8102e", "#ffffff", "#1d3f94"], wzor: "sektory",
    opis: "Stadion Polonii Bydgoszcz: obiekt żużlowy — owal trybun wokół toru (?).",
  },
  "Gryf Słupsk": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion 650-lecia w Słupsku: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Bałtyk Koszalin": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Bałtyku w Koszalinie: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Kotwica Kołobrzeg": {
    trybuny: { S: { u: 0.65, dach: true, d: 0.8 }, N: { u: 0.35, d: 0.7 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Kołobrzegu: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Błękitni Stargard": {
    trybuny: { S: { u: 0.65, dach: true, d: 0.8 }, N: { u: 0.35, d: 0.7 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#2b6fd6", "#ffffff"], wzor: "sektory", opis: "Stadion Miejski w Stargardzie: bieżnia, zadaszona trybuna główna (?).",
  },
  "Flota Świnoujście": {
    trybuny: { S: { u: 0.65, dach: true, d: 0.8 }, N: { u: 0.35, d: 0.6 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Świnoujściu: bieżnia, zadaszona trybuna główna (?).",
  },
  "Cuiavia Inowrocław": {
    trybuny: { S: { u: 0.6, dach: true, d: 0.8 }, N: { u: 0.4, d: 0.8 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Inowrocławiu: bieżnia lekkoatletyczna, zadaszona trybuna główna (?).",
  },
  "Garbarnia Kraków": glownaIOdkryta(undefined, "Stadion na Rydlówce: kameralna zadaszona trybuna (?).", { otoczenie: "metropolia" }, 0.4),
  // ——— Warmińsko-mazurskie i podlaskie (stadiony.net + pl.wikipedia, sprawdzone 11.2026; krzesełka — barwy klubu) ———
  "Stomil Olsztyn": {
    trybuny: { S: { u: 0.85, dach: true, stara: true }, E: { u: 0.15, d: 0.45 } },
    wzor: "sektory", opis: "Stadion OSiR w Olsztynie (1978): kryta trybuna prosta i czynny tylko łuk północno-wschodni (sektor gości ~500); bieżnię zlikwidowano w 2018. Nowy stadion na 10 tys. — w projektowaniu (PiG Architekci, 2026–2027).",
  },
  "Olimpia Elbląg": {
    trybuny: { S: { u: 0.45, dach: true, d: 0.9 }, N: { u: 0.35, d: 0.8 }, E: { u: 0.2, d: 0.5 } },
    wzor: "sektory", opis: "Stadion Miejski w Elblągu (ul. Agrykola 8): kryta trybuna prosta (814 miejsc pod dachem), sektor VIP i sektor gości na 750; od 08.2026 przebudowa płyty (podgrzewanie).",
  },
  "Wigry Suwałki": {
    trybuny: { S: { u: 0.55, p: 2, dach: true, d: 0.8 }, N: { u: 0.45, d: 0.85, stara: true } },
    wzor: "sektory", opis: "Stadion Miejski w Suwałkach: dwupoziomowa trybuna główna z 2011 (1 100 miejsc, 200 VIP), stara odkryta trybuna naprzeciw; podgrzewana murawa, oświetlenie.",
  },
  "ŁKS Łomża": {
    trybuny: { S: { u: 0.52, dach: true }, N: { u: 0.42 }, E: { u: 0.06, d: 0.3 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Łomży: kryta trybuna główna (1 800), odkryta od strony Narwi (1 450), sektor gości ~200; bieżnia lekkoatletyczna, podgrzewana murawa.",
  },
  "Olimpia Zambrów": glownaIOdkryta(undefined, "Stadion Miejski w Zambrowie (999 miejsc): zadaszona trybuna główna, sektor gości 128; bieżnia.", { bieznia: "lekkoatletyczna" }, 0.5),
  "Polonia Lidzbark Warmiński": {
    trybuny: { S: { u: 0.6, dach: true, d: 0.55 }, N: { u: 0.4, d: 0.7 } }, bieznia: "lekkoatletyczna", dachKolor: "#7a4a24",
    wzor: "sektory", opis: "Stadion Miejski im. Henryka Wobalisa (1 600): trybuna główna z drewnianym zadaszeniem (480 miejsc pod dachem); bieżnia, oświetlenie.",
  },
  "Sokół Ostróda": {
    trybuny: { S: { u: 0.5, dach: true }, N: { u: 0.5 } },
    wzor: "sektory", opis: "Stadion Miejski w Ostródzie (2011): 4 998 krzesełek w sześciu trybunach wyłącznie wzdłuż boków — zachodnie kryte, wschodnie bez dachu; za bramkami brak trybun; podgrzewana murawa nad Jeziorem Drwęckim.",
  },
  "MKS Mazur Ełk": {
    trybuny: { S: { u: 0.74, dach: true }, N: { u: 0.26, d: 0.7, stara: true } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski im. Stefana Marcinkiewicza w Ełku: żelbetowa kryta trybuna od ul. Piłsudskiego (2 000) i odkryta na starym nasypie (720); bieżnia, brak oświetlenia.",
  },
  "Czarni Olecko": {
    trybuny: { S: { u: 1, d: 0.7 } },
    wzor: "sektory", opis: "Stadion w Olecku: jedyna trybuna — trawiasty nasyp z krzesełkami (599) i zadaszonym sektorem honorowym (126); sektor gości 56.",
  },
  "Warmia Grajewo": glownaIOdkryta(undefined, "Stadion Miejski im. Witolda Terleckiego (1 740): żelbetowa trybuna z zapleczem, częściowo zadaszona; sektor gości 240; brak oświetlenia.", {}, 0.35),
  "Puszcza Hajnówka": {
    trybuny: { S: { u: 0.74, dach: true, d: 0.75 }, N: { u: 0.26, d: 0.55 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion w Hajnówce: w pełni kryta trybuna główna z trzech segmentów (693) i dwie odkryte naprzeciw (2×124); 4-torowa bieżnia.",
  },
  // ——— Uzupełnienie 11.2026 (stadiony.net — zapisane strony, pl.wikipedia, radiokielce.pl) ———
  // ——— Uzupełnienie 11.2026 (pl.wikipedia, stadiony.net [kopie stron], radiokielce.pl, stadiumdb.com przez wyszukiwarkę) ———
  "Pogoń Siedlce": {
    trybuny: { S: { u: 1, dach: true } },
    wzor: "sektory", opis: "Stadion ROSRRiT w Siedlcach (2011): stadion piłkarski bez bieżni, na razie tylko jedna zadaszona trybuna (zachodnia) na ok. 2,9 tys. miejsc z sektorem gości; pozostałe trzy trybuny tylko w planach (źródło: pl.wikipedia – Pogoń Siedlce, Stadion ROSRRiT w Siedlcach).",
  },
  "Chrobry Głogów": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Głogowie (przebudowa 2010): zadaszona trybuna główna (2 000 miejsc pod dachem z 2 817 siedzących, 3 817 ogółem), sześciotorowa tartanowa bieżnia; podgrzewana murawa (2021). Układ pozostałych trybun nieopisany (?) (źródło: pl.wikipedia – Stadion Miejski w Głogowie).",
  },
  "Chełmianka Chełm": {
    trybuny: { S: { u: 0.55 }, N: { u: 0.45 } },
    wzor: "sektory", opis: "Nowy Stadion Miejski w Chełmie (budowa od 2025, Mirbud, 95 mln zł, zakończenie planowane na koniec 2026): zwarta, prostokątna arena piłkarska bez bieżni, dwie trybuny wzdłuż boiska na łącznie 4,5 tys. widzów; zadaszenie — brak danych (?). Stary stadion z 1959 (nasypy z kredy, bieżnia) rozebrany (źródło: pl.wikipedia – Stadion Miejski w Chełmie, za stadiony.net).",
  },
  "Siarka Tarnobrzeg": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4, stara: true } },
    wzor: "sektory", opis: "Stadion Miejski w Tarnobrzegu: dominująca nowa zadaszona trybuna główna po stronie południowej (2010–2011, zaplecze do 2016), po przeciwnej stronie starsza trybuna nasypowa (źródło: pl.wikipedia – Stadion Miejski w Tarnobrzegu).",
  },
  "Star Starachowice": {
    trybuny: { S: { u: 0.75, dach: true }, W: { u: 0.25, dach: true, d: 0.5 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski przy ul. Szkolnej (przebudowa 2023–2025, Polski Ład): nowe, częściowo zadaszone trybuny dla ponad 2 tys. kibiców — główna zachodnia (1 559 miejsc w 9 rzędach) i zadaszona trybuna południowa dla gości; część siedzisk tworzy napis STAR; niebieska bieżnia lekkoatletyczna (źródło: radiokielce.pl 03.2025 i 2021, cus.starachowice.eu przez wyszukiwarkę).",
  },
  "BKS Bochnia": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4 } },
    wzor: "sektory", opis: "Stadion im. dr. Władysława Krupy (ul. Parkowa): kryta trybuna główna (ok. 1 000 siedzisk) i trybuna zachodnia z plastikowymi krzesełkami (2007; położenie względem głównej niepewne (?)); metalowa klatka dla gości; ok. 2 000 miejsc (źródło: pl.wikipedia – Bocheński KS).",
  },
  "KKS 1925 Kalisz": {
    trybuny: { S: { u: 0.19, dach: true }, N: { u: 0.18, dach: true }, W: { u: 0.315, stara: true }, E: { u: 0.315, stara: true } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski w Kaliszu (ul. Łódzka, 2011–2017, otwarty 10.03.2018): częściowo zadaszona trybuna południowo-zachodnia (1 523) zintegrowana z trzykondygnacyjnym budynkiem, zadaszona trybuna północno-wschodnia (1 436), trybuna ziemna na 4 807 miejsc (rozmieszczenie na łukach — przybliżenie (?)), sektor gości 400; ośmiotorowa bieżnia, podgrzewana murawa (źródło: pl.wikipedia – Stadion Miejski w Kaliszu).",
  },
  "Gryf Wejherowo": {
    trybuny: { S: { u: 0.55, dach: true }, N: { u: 0.45 } },
    krzeselka: ["#f2c230", "#222222"], wzor: "sektory", otoczenie: "miasto",
    opis: "Stadion WKS Gryf na Wzgórzu Wolności (w lesie): dwie trybuny wzdłuż boiska (1 050 krzesełek bez oparć, 6 sektorów); trybuna północna ze stalowym zadaszeniem na 10 dźwigarach, spikerką i szatniami; siedziska w żółto-czarne kwadraty, w sektorach kibiców czarne z żółtym napisem „GRYF” (źródło: pl.wikipedia – Gryf Wejherowo).",
  },
  "Radunia Stężyca": {
    trybuny: { S: { u: 1, dach: true } }, bieznia: "lekkoatletyczna", otoczenie: "wies",
    wzor: "sektory", opis: "Arena Radunia (2015–2017): zadaszona trybuna na 450 miejsc (pojemność obiektu 950), 4-torowa (6 na prostej) tartanowa bieżnia; reszta widowni nieopisana (źródło: pl.wikipedia – Arena Radunia, Radunia Stężyca).",
  },
  "KP Starogard Gdański": {
    trybuny: { S: { u: 0.5 }, N: { u: 0.3 }, E: { u: 0.1, d: 0.5 }, W: { u: 0.1, d: 0.5 } },
    wzor: "sektory", opis: "Stadion Miejski im. Kazimierza Deyny (przebudowa 2010–2011): dwie trybuny w kształcie litery L — wyższa główna zachodnia i niższa wschodnia (ramiona za bramkami — przybliżenie (?)); tylko 207 miejsc zadaszonych, 3 291 ogółem (źródło: stadiumdb.com przez wyszukiwarkę; stadiony.net lista).",
  },
  "Arkonia Szczecin": {
    trybuny: { S: { u: 1, stara: true } }, otoczenie: "metropolia",
    wzor: "sektory", opis: "Stadion Arkonii w Lasku Arkońskim (1923): w modernizacji od 2018 rozebrano dwie trybuny, pozostawiając jedną przy ul. Arkońskiej; boisko główne ze sztuczną trawą (źródło: pl.wikipedia – Stadion Arkonii Szczecin; zakończenie prac niepotwierdzone (?)).",
  },
  "Pogoń Barlinek": {
    trybuny: { S: { u: 1, dach: true, d: 0.7 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion im. Bronisława Bagińskiego (przebudowa 2010–2011): nowa trybuna główna z 960 krzesełkami i częściowym zadaszeniem, tartanowa 4-torowa (6 na prostej) bieżnia; nowy budynek klubowy 2018–2023; pojemność 2 000 (źródło: pl.wikipedia – Stadion Sportowy im. Bronisława Bagińskiego w Barlinku).",
  },
  "Unia Wąbrzeźno": {
    trybuny: { S: { u: 1, dach: true } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski im. Jana Wesołowskiego: kryta trybuna przy boisku na 790 miejsc siedzących, 4-torowa poliuretanowa bieżnia i pełne zaplecze lekkoatletyczne (źródło: pl.wikipedia – Unia Wąbrzeźno).",
  },
  "Pomorzanin Toruń": {
    trybuny: { S: { u: 0.6, dach: true }, N: { u: 0.4, d: 0.8 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#1d5aa8", "#f2c230"], wzor: "sektory", otoczenie: "metropolia",
    opis: "Stadion Miejski im. G. Duneckiego w Toruniu (6 000, 4 300 siedzących): 8-torowa bieżnia z certyfikatem IAAF, zadaszona trybuna wschodnia, krzesełka niebieskie i żółte; układ trybuny naprzeciw nieopisany (?) (źródło: pl.wikipedia – Stadion Miejski im. Grzegorza Duneckiego w Toruniu).",
  },
  "KTS Weszło": {
    trybuny: { S: { u: 0.55, dach: true }, N: { u: 0.45, dach: true } },
    krzeselka: ["#f07d00", "#222222"], wzor: "sektory", otoczenie: "metropolia",
    opis: "Stadion Hutnika Warszawa (Marymoncka, PIG Architekci, otwarty 25.08.2021): po likwidacji wałów i bieżni dwie nowe zadaszone trybuny po obu stronach boiska (1 328 miejsc), ławki rezerwowych, prasa i VIP przy trybunie zachodniej; fotele pomarańczowe i czarne (źródło: stadiony.net, pl.wikipedia – Stadion Hutnika Warszawa).",
  },
  "Świt Nowy Dwór Mazowiecki": {
    trybuny: { S: { u: 0.55, stara: true }, N: { u: 0.45, stara: true } },
    wzor: "sektory", opis: "Stadion Miejski przy ul. Sportowej: dwie nasypowe trybuny wzdłuż linii bocznych (lata 60.), 2 900 miejsc siedzących z 3 400; tylko niewielka część trybuny głównej zadaszona, wieża komentatorska z 1974; oświetlenie 1 800 lx (źródło: stadiony.net, pl.wikipedia – Stadion Świtu Nowy Dwór Mazowiecki).",
  },
  "Pelikan Łowicz": {
    trybuny: { S: { u: 0.55, dach: true }, W: { u: 0.45 } },
    wzor: "sektory", opis: "Stadion Pelikana (ul. Starzyńskiego): zachodnia trybuna główna na 1 080 miejsc (dach od 2012), trybuna południowa za bramką na 860 (2008); strona wschodnia otwarta, na północy siedziba klubu i parkingi (źródło: stadiony.net).",
  },
  "Ząbkovia Ząbki": {
    trybuny: { S: { u: 0.85, dach: true }, N: { u: 0.15, d: 0.4 } },
    wzor: "sektory", opis: "Dozbud Arena (dawniej Dolcan Arena): pokaźna południowa trybuna główna z zadaszonymi miejscami dla 1 783 osób i zapleczem (2010–2012), sektor gości 250 na tymczasowej konstrukcji naprzeciw; tymczasową trybunę wschodnią rozebrano; oświetlenie 3 000 lx (źródło: stadiony.net, pl.wikipedia – Dozbud Arena).",
  },
  "Lechia Tomaszów Mazowiecki": {
    trybuny: { S: { u: 0.7, dach: true }, N: { u: 0.3, d: 0.4 } }, bieznia: "lekkoatletyczna",
    krzeselka: ["#c8102e", "#1f7a3a"], wzor: "sektory",
    opis: "Stadion Miejski im. Braci Gadajów: trybuna zachodnia wzdłuż boiska i fragmentu południowego łuku (2019), ok. 300 miejsc w środku pod membranowym dachem, sektor gości na jej północnym końcu; po wschodniej stronie dwie metalowe przenośne trybuny; krzesełka czerwone i zielone; nowa pełnowymiarowa bieżnia (I etap 2025), II etap z nową trybuną od ul. Nowowiejskiej (źródło: stadiony.net, pl.wikipedia – Lechia Tomaszów Mazowiecki).",
  },
  "Tęcza Biskupiec": {
    trybuny: { S: { u: 0.6 }, E: { u: 0.4 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Miejski im. A. Biedrzyckiego (nowy, otwarty 29.05.2022): 1 500 miejsc siedzących na dwóch odkrytych trybunach — północnej i wschodniej, bieżnia 415 m, boisko boczne (źródło: pl.wikipedia – Stadion Miejski w Biskupcu).",
  },
  "Polonia Pasłęk": {
    trybuny: { S: { u: 0.64 }, N: { u: 0.36 } }, bieznia: "lekkoatletyczna",
    wzor: "sektory", opis: "Stadion Polonii (ul. Kraszewskiego): dwie trybuny zbudowane niemal od podstaw w 2009 — główna północna na 700 i południowa na 396; 6-torowa bieżnia (2012) (źródło: stadiony.net; pl.wikipedia – Pasłęk).",
  },
  "Ruch Wysokie Mazowieckie": {
    trybuny: { S: { u: 1, dach: true } },
    wzor: "sektory", opis: "Stadion Miejski w Wysokiem Mazowieckiem (przebudowa, otwarcie 07.08.2016): zadaszone trybuny na 999 miejsc siedzących, oświetlenie 500 lx, tablica wyników (źródło: pl.wikipedia – Stadion Miejski w Wysokiem Mazowieckiem).",
  },
  "Polonia Środa Wielkopolska": {
    trybuny: { S: { u: 1 } },
    wzor: "sektory", opis: "Stadion Średzki (otwarty 23.09.2024, obok starego Stadionu 700-lecia): skromny obiekt piłkarski z jedną trybuną po stronie zachodniej, ok. 1 100 miejsc; zadaszenie — brak danych (źródło: stadiumdb.com przez wyszukiwarkę; stadiony.net lista).",
  },
  // Dolnośląskie i śląskie (pl.wikipedia, europlan-online.de, stadiumdb — opisy ze źródłami)
  "WTS Odra Wodzisław Śląski": {"trybuny": {"S": {"u": 0.17, "dach": true}, "N": {"u": 0.27}, "W": {"u": 0.28, "stara": true}, "E": {"u": 0.28, "stara": true}}, "bieznia": "zuzlowa", "krzeselka": ["#ffffff", "#c8102e"], "wzor": "sektory", "opis": "Stadion MOSiR (Aleja) przy Bogumińskiej 8 (1958, na usypanym wale ziemnym; przebudowa 1994–95): dwie trybuny z krzesełkami równoległe do boiska — zachodnia kryta (~1000 miejsc) i wschodnia odkryta (~1760), na łukach i za bramkami miejsca stojące (~3900); po przebudowie drewniane ławki zastąpiono biało-czerwonymi krzesełkami; murawę otacza bieżnia żużlowa (lekkoatletyczna, nie tor speedway); 4 maszty oświetlenia 2000 lx (2003), podgrzewana murawa (2007), +500 krzesełek (2009). Rekord ok. 10 tys. (Legia, 1997). Obecna pojemność wg stadiumdb 3 500 (oficjalnie 5 835, w tym 3 000 siedzących)."},
  "Górnik Wałbrzych": {"trybuny": {"S": {"u": 0.55, "stara": true, "dach": true, "d": 0.35}, "N": {"u": 0.45, "stara": true}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Tysiąclecia („Biały Kamień”, ul. Ratuszowa 6, 1966): trybuny na nasypach ziemnych, dawniej 25 tys. miejsc na ławkach; dziś czynne tylko trybuny zachodnia (wyraźnie wyższa od reszty) i wschodnia — 3 500 krzesełek, łuki/strefy za bramkami wyłączone. W 2014 r. odnowiono sektory E i F (kilkaset nowych krzeseł) i zbudowano trybunę krytą — jej położenie na zachodniej stronie to przybliżenie (?). Bieżnia wokół boiska (europlan), typ nawierzchni bieżni (?); oświetlenie wymieniono w 2014 wg wiki, europlan podaje brak oświetlenia (?)."},
  "Szombierki Bytom": {"trybuny": {"S": {"u": 0.6, "stara": true, "dach": true, "d": 0.3}, "N": {"u": 0.25, "stara": true, "d": 0.8}, "E": {"u": 0.15, "stara": true, "d": 0.6}}, "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion Szombierek (ul. Modrzewskiego 3, 1968, zbudowany przez KWK Szombierki na 20 tys. widzów): wielki betonowy owal na nasypach, dziś w większości zarośnięty (16 z 23 sektorów pokrytych roślinnością); w 2009 poszerzono stopnie i zamontowano 537 plastikowych krzesełek, wyremontowano zadaszenie sektora centralnego, a boczne części starego dachu trybuny zachodniej rozebrano. Pojemność oficjalna 1 000–2 000, brak oświetlenia; dawna bieżnia (europlan: „ehemals”). Układ zarośniętych sektorów — przybliżenie (?)."},
  "Karkonosze Jelenia Góra": {"trybuny": {"S": {"u": 0.4, "dach": true}, "N": {"u": 0.35, "stara": true}, "W": {"u": 0.125, "stara": true, "d": 0.7}, "E": {"u": 0.125, "stara": true, "d": 0.7}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski przy Złotniczej (Park Sportowy Złotnicza, lata 20. XX w.; przebudowa 2011–2013 za 16 mln zł, Tamex, 15 mies. opóźnienia): nowa kryta trybuna główna na 1 558 krzesełek; pozostała widownia to lekko nachylone nasypy ziemne za bieżnią lekkoatletyczną, daleko od boiska (łączna pojemność 7 558). Oświetlenie jest (europlan). Rozkład nasypów na pozostałych bokach — przybliżenie (?)."},
  "Polonia-Stal Świdnica": {"trybuny": {"S": {"u": 0.65, "dach": true, "d": 0.6}, "N": {"u": 0.35, "d": 0.6}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski im. Janusza Kusocińskiego (ul. Śląska 35, otwarty 1933 jako Helmuth-Brückner-Kampfbahn): gruntownie przebudowany 2017–2018 (8 mln zł, otwarcie 20.09.2018) — nowa tartanowa bieżnia lekkoatletyczna i zupełnie nowe, częściowo zadaszone trybuny na 999 widzów (dokładnie limit imprezy masowej; wcześniej 3 000). Brak oświetlenia (europlan). Podział trybun na boki — przybliżenie (?)."},
  "Lechia Dzierżoniów": {"trybuny": {"S": {"u": 0.6, "stara": true}, "N": {"u": 0.4, "stara": true, "d": 0.8}}, "wzor": "sektory", "opis": "Stadion im. Jerzego Michałowicza (ul. Wrocławska 47): pojemność 4 500 dzięki metalowym ławkom zamiast krzesełek w większości sektorów; indywidualne fotele tylko w 189-miejscowym sektorze VIP w środku trybuny głównej, przy jednym jej końcu stojący sektor gości na 500. Bez bieżni i oświetlenia (europlan). Rekord: komplet 4 500 (Lechia – Śląsk Wrocław, 1993). Modernizacja z RFIL (4 mln zł): nowe siedziska i zadaszenie środkowej części trybuny zachodniej — stan realizacji niepotwierdzony (?); układ trybuny naprzeciw (?)."},
  "Lechia II Dzierżoniów": {"trybuny": {"S": {"u": 0.6, "stara": true}, "N": {"u": 0.4, "stara": true, "d": 0.8}}, "wzor": "sektory", "opis": "Rezerwy grają na stadionie pierwszej drużyny — Stadion im. Jerzego Michałowicza (ul. Wrocławska 47): pojemność 4 500 dzięki metalowym ławkom zamiast krzesełek w większości sektorów; indywidualne fotele tylko w 189-miejscowym sektorze VIP w środku trybuny głównej, przy jednym jej końcu stojący sektor gości na 500. Bez bieżni i oświetlenia (europlan). Rekord: komplet 4 500 (Lechia – Śląsk Wrocław, 1993). Modernizacja z RFIL (4 mln zł): nowe siedziska i zadaszenie środkowej części trybuny zachodniej — stan realizacji niepotwierdzony (?); układ trybuny naprzeciw (?)."},
  "BKS Stal Bielsko-Biała": {"trybuny": {"S": {"u": 1, "d": 0.6}}, "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion „Na Górce” (BBOSiR, ul. Młyńska 52; otwarty 24.09.1911 w dawnym kamieniołomie — najpewniej najstarszy czynny stadion w Polsce): kameralny obiekt na 660–730 widzów; drewnianą trybunę główną rozebrano w 1991, nowa z zapleczem (1993), przebudowana w remoncie 2004–2007; sztuczna murawa (wymieniona 2019) i oświetlenie (2012). Zadaszenie trybuny — brak danych (?)."},
  "Concordia Knurów": {"trybuny": {"S": {"u": 0.35, "stara": true, "dach": true, "d": 0.3}, "N": {"u": 0.35, "stara": true}, "W": {"u": 0.15, "stara": true, "d": 0.7}, "E": {"u": 0.15, "stara": true, "d": 0.7}}, "wzor": "sektory", "opis": "Stadion Miejski przy ul. Dworcowej 28 (obok KWK Knurów): ok. 7 000 miejsc siedzących, z czego tylko ok. 400 to krzesełka pod zadaszeniem, reszta plastikowe ławki; jupitery zdemontowano po spadku z II ligi; od 2015 przebudowa (widownia, murawa, wieża zegarowa, zadaszenie trybuny). Rozkład ławek na bokach — przybliżenie (?). Uwaga: europlan (2026/27) podaje jako boisko Concordii kompleks Orlik przy al. Lipowej (?)."},
  "Unia Racibórz": {"trybuny": {"S": {"u": 0.6, "dach": true, "d": 0.3}, "N": {"u": 0.4, "d": 0.6}}, "wzor": "sektory", "opis": "Stadion Unii przy ul. Srebrnej 12 (Płonia; tu Unia grała w I lidze 1963–65): 2 500 miejsc, w tym 1 140 siedzących (500 pod dachem), sektor gości po przeciwnej stronie boiska; przebudowa zakończona w 2023 usunęła większość nasypów; oświetlenie jest. Gra tu Unia wg europlan i relacji z derbów 2025; dane gry wskazują Stadion OSiR (Zamkowa 4, Ostróg — wielki owal z 1964–71, 10 000 miejsc, 6 000 siedzisk bez oparć, zarośnięte łuki) (?)."},
  "ROW 1964 Rybnik": {"trybuny": {"S": {"u": 0.32, "dach": true}, "N": {"u": 0.32}, "W": {"u": 0.18, "d": 0.9}, "E": {"u": 0.18, "d": 0.9}}, "bieznia": "zuzlowa", "narozniki": true, "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion MOSiR przy Gliwickiej 72 (od 1939; piłkarsko-żużlowy): owal trybun wokół toru speedway (przebudowa 2000, dmuchane bandy 2006), 10 304 miejsc — wszystkie siedzące, w tym trybuna kryta (modernizacja trybun od 2001); cztery 40-metrowe maszty 1200 lx (2003); w 2013 powiększono i podgrzano boisko, przebudowując tor. Część kompleksu z kąpieliskiem „Ruda”. Rozmieszczenie dachu — przybliżenie (?)."},
  "Górnik Polkowice": {"trybuny": {"S": {"u": 0.45, "dach": true, "d": 0.7}, "N": {"u": 0.35, "dach": true}, "W": {"u": 0.1, "d": 0.6}, "E": {"u": 0.1, "d": 0.6}}, "wzor": "sektory", "opis": "Stadion Miejski przy Kopalnianej 4 (otwarty 22.07.1975, rekord 10 tys.; Ekstraklasa 2003/04): przebudowa od 2003 — przebudowane i zadaszone trybuny (zachodnia częściowo), oświetlenie 1400 lx; 4 044 miejsc (3 324 siedzących), europlan: 4 635; dawną bieżnię zlikwidowano. Udział trybun za bramkami i dokładny zasięg dachów — przybliżenie (?)."},
  "Warta Zawiercie": {"trybuny": {"S": {"u": 0.4, "dach": true, "d": 0.4}, "N": {"u": 0.3}, "W": {"u": 0.15, "stara": true}, "E": {"u": 0.15, "stara": true}}, "bieznia": "zuzlowa", "wzor": "sektory", "opis": "Stadion 1000-lecia Państwa Polskiego (otwarty 1.05.1966 na 16 000 miejsc): 8 sektorów, z czego 2 zadaszone, sektor gości po drugiej stronie; 9 000 miejsc, w tym 1 200 krzesełek (europlan: dziś 2 000); wokół boiska tor żużlowy (europlan: Speedway), brak oświetlenia. Rozkład sektorów — przybliżenie (?)."},
  "Sarmacja Będzin": {"trybuny": {"S": {"u": 0.5, "stara": true}, "N": {"u": 0.3, "stara": true}, "W": {"u": 0.1, "stara": true, "d": 0.6}, "E": {"u": 0.1, "stara": true, "d": 0.6}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion OSiR w Będzinie (ul. Sportowa 4–6, Śródmieście): stadion piłkarsko-lekkoatletyczny z 400-metrową bieżnią i rzutnią; pojemność maksymalna 10 000, z czego tylko 1 000 plastikowych krzesełek; boisko 100,2×64,5 m; brak oświetlenia. Grali tu też Zagłębie Steelers (futbol amerykański). Zadaszenie i rozkład widowni — brak danych (?)."},
  "Nysa Kłodzko": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion OSiR w Kłodzku (ul. Kusocińskiego 2, nad Nysą Kłodzką): stadion piłkarsko-lekkoatletyczny z 400-metrową bieżnią; dwie trybuny z plastikowymi krzesełkami — zachodnia (pierwotna, za nią boiska pomocnicze) i dobudowana wschodnia — łącznie ok. 2 000 miejsc, wszystkie siedzące; w południowej części trybuny zachodniej klatka dla gości; brak oświetlenia. Zadaszenie — brak danych (?)."},
  "Pogoń Oleśnica": {"trybuny": {"S": {"u": 0.6, "dach": true, "stara": true, "d": 0.4}, "N": {"u": 0.4, "d": 0.7}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski im. Mirosława Mularczyka (otwarty 1925 w niemieckim Oels): boisko z bieżnią i niewielką zadaszoną trybuną po stronie południowo-zachodniej, która stoi do dziś; modernizacja 2013–2016 — tartanowa bieżnia; 3 000 widzów. Widownia po drugiej stronie — przybliżenie (?)."},
  "Nysa Zgorzelec": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski im. Józefa Wiatrowskiego (MOSiR, ul. Maratońska 1, obok hali CSR): wielofunkcyjny, 4 500 widzów, bieżnia (w 2012 część konkurencji lekkoatletycznych ME weteranów); brak oświetlenia (europlan). Układ i zadaszenie trybun — brak danych (?)."},
  "Moto Jelcz Oława": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Oławskiego Centrum Kultury Fizycznej (ul. Sportowa 1): wielofunkcyjny, 3 000 widzów, z bieżnią, bez oświetlenia; w latach 1974–1992 13 sezonów II ligi. Układ i zadaszenie trybun — brak danych (?)."},
  "Łużyce Lubań": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4, "d": 0.7}}, "bieznia": "zuzlowa", "wzor": "sektory", "opis": "Stadion Miejski w Lubaniu (ul. Ludowa 2): 3 000 miejsc (1 000 siedzących), 400-metrowa bieżnia o nawierzchni szutrowej, boczne boisko treningowe, małe zaplecze, brak oświetlenia. W 2026/27 Łużyce grają wg europlan na bocznym boisku ze sztuczną trawą (?). Układ trybun (?)."},
  "Czarni Lwówek Śląski": {"trybuny": {"S": {"u": 0.7, "d": 0.5}, "N": {"u": 0.3, "d": 0.5}}, "bieznia": "zuzlowa", "wzor": "sektory", "opis": "Stadion Miejski przy Kościuszki 3 (otwarty 22.07.1974 jako „XXX-lecia PRL”): ok. 1 000 widzów, w tym 200 miejsc siedzących; 400-metrowa bieżnia szutrowa, boczne i małe boisko, hotel „Olimp” (1986) przy stadionie; brak oświetlenia. Renowacja z 7,2 mln zł (RPIS) planowana od 07.2024 — stan (?)."},
  "Niwka Sosnowiec": {"trybuny": {"S": {"u": 0.4, "d": 0.5}, "N": {"u": 0.6, "stara": true}}, "wzor": "sektory", "opis": "Stadion AKS-u Niwka (ujście Bobrka do Białej Przemszy, sprzed II wojny; rekord 20 tys. z Lechem 1971): dawną zadaszoną trybunę główną po stronie wschodniej rozebrano w 2007 i postawiono skromne, niezadaszone trybuny z 300 plastikowymi krzesełkami; łącznie 1 000 widzów. Pozostała widownia — przybliżenie (?)."},
  "Grunwald Ruda Śląska": {"trybuny": {"S": {"u": 0.5}, "N": {"u": 0.5, "stara": true}}, "wzor": "sektory", "opis": "Stadion Grunwaldu w Halembie (ul. Kłodnicka 54): ok. 3 000 widzów, z czego 528 miejsc siedzących; gościł II ligę 1998–2000 (rekord ok. 5 000 w barażu z Polarem 1998). Układ i zadaszenie trybun — brak danych (?)."},
  "Śląsk Świętochłowice": {"trybuny": {"S": {"u": 0.35, "stara": true}, "N": {"u": 0.35, "stara": true}, "W": {"u": 0.15, "stara": true}, "E": {"u": 0.15, "stara": true}}, "bieznia": "zuzlowa", "narozniki": true, "wzor": "sektory", "opis": "Stadion Skałka im. Pawła Waloszka (Piaśniki, ul. Bytomska 40; otwarty 1.06.1979 na terenie dawnych hałd): owal trybun wokół toru żużlowego (speedway wrócił 2015), nominalnie 26 000 miejsc, dziś ok. 4 200; w 2018 zaczęto rozbiórkę trybun pod niedokończoną modernizację, od 2023 remont budynku i toru; brak oświetlenia. Stan poszczególnych łuków (?)."},
  "Naprzód Lipiny": {"trybuny": {"S": {"u": 0.5, "dach": true, "stara": true}, "N": {"u": 0.5, "stara": true, "d": 0.7}}, "wzor": "sektory", "opis": "Stadion im. Ryszarda Pieca (Lipiny, ul. Łagiewnicka, obok bocznicy do Huty Zygmunt; sprzed II wojny): 1 000 widzów, z tego 487 miejsc siedzących na zadaszonej trybunie; reszta widowni — przybliżenie (?)."},
  "Victoria Częstochowa": {"trybuny": {"S": {"u": 0.6, "stara": true}, "N": {"u": 0.4, "stara": true, "d": 0.7}}, "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion Victorii przy Krakowskiej 80 (Stare Miasto; otwarty 1961 z 10-tysięcznymi trybunami, finał Pucharu Ligi 1977 przy 12 tys.): dziś 800–1 500 miejsc, trybuna zachodnia wyremontowana w 2016; dawna bieżnia, brak oświetlenia, boisko 105×68 m. Zadaszenie i układ pozostałych trybun (?)."},
  "Zagłębie Dąbrowa Górnicza": {"trybuny": {"S": {"u": 1, "d": 0.5}}, "wzor": "sektory", "opis": "Stadion CSiR-u (ul. Konopnickiej 29; od 1933 boisko Zagłębia, II liga 1951 jako Stal): 1 000 widzów, z czego 200 miejsc siedzących. Układ i zadaszenie trybun — brak danych (?)."},
  "Zagłębie Wałbrzych": {"trybuny": {"S": {"u": 1, "stara": true, "d": 0.7}}, "wzor": "sektory", "opis": "Stadion Stare Zagłębie (ul. Dąbrowskiego 21a; przedwojenny obiekt Germanii Weißstein): 2 000 widzów; Zagłębie grało tu 1946–1966, potem rezerwy, od 2007 znów pierwsza drużyna. Układ trybun (?)."},
  "Podlesianka Katowice": {"trybuny": {"S": {"u": 0.93, "dach": true, "d": 0.4}, "E": {"u": 0.07, "d": 0.15}}, "wzor": "sektory", "otoczenie": "miasto", "opis": "Stadion Podlesianki (ul. Sołtysia 25, Podlesie; modernizacja 2010–2011): boisko 105×65 m, zadaszona trybuna główna z 276 miejscami siedzącymi i mały sektor gości (20 miejsc, osobne wejście), dwukondygnacyjny budynek, boiska ze sztuczną nawierzchnią obok; brak oświetlenia. Grają tu też piłkarki GKS Katowice. W danych gry adres: ośrodek Kolejarz (?); położenie sektora gości (?)."},
  "Rozwój Katowice": {"trybuny": {"S": {"u": 1, "dach": true, "d": 0.6}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "otoczenie": "miasto", "opis": "Ośrodek sportowy MOSiR przy Asnyka (Piotrowice, w miejscu starego boiska Kolejarza; budowa od 2020, 36,8 mln zł, otwarty 2023): stadion lekkoatletyczny z bieżnią, murawa hybrydowa, oświetlenie, pojemność 2 500 (europlan); w kompleksie także boisko baseballowe i do siatkówki plażowej. Rozwój przeniósł się tu ze stadionu przy ul. Zgody (sprzedany). Układ i zadaszenie trybuny — brak danych (?)."},
  "Sparta Lubliniec": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Sparty (Miejski) w Lublińcu: wielofunkcyjny, 2 000–2 200 widzów, z bieżnią i oświetleniem (europlan); arena Turnieju Juniorów UEFA 1978 (ZSRR–Norwegia przy 6 000). Układ i zadaszenie trybun — brak danych (?)."},
  "MOSiR Sparta Zabrze": {"trybuny": {"S": {"u": 0.4, "stara": true}, "N": {"u": 0.3, "stara": true}, "W": {"u": 0.15, "stara": true}, "E": {"u": 0.15, "stara": true}}, "bieznia": "zuzlowa", "wzor": "sektory", "opis": "Stadion Sparty w Mikulczycach (ul. Mickiewicza 66; przedwojenny, w dawnym kamieniołomie wapienia; II liga 1972–77): nominalnie 13 000 widzów, nieużywana bieżnia (europlan: „vorhanden, ungenutzt”, nawierzchnia (?)), brak oświetlenia; grają tu też rezerwy Górnika Zabrze i piłkarki KKS. Układ trybun na nasypach — przybliżenie (?)."},
  "MKS Myszków": {"trybuny": {"S": {"u": 0.62}, "N": {"u": 0.38, "d": 0.6}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion MOSiR w Myszkowie (ul. Pułaskiego 13b; II liga 1994–2002): 780 widzów, z czego 480 miejsc siedzących; nieużywana bieżnia (nawierzchnia (?)), brak oświetlenia. Układ trybun (?)."},
  "Górnik Radlin": {"trybuny": {"S": {"u": 1, "d": 0.5}}, "wzor": "sektory", "opis": "Stadion MOSiR „Emma Plac” (ul. Mariacka; dawny ligowiec — I liga 1950–59, wicemistrz 1951): 350 miejsc wg wiki (europlan 1 000), boisko 105×68 m tuż przy linii kolejowej — w złotych latach pociągi z kibicami zatrzymywały się obok stadionu; brak oświetlenia. Układ trybun (?)."},
  "Górnik Pszów": {"trybuny": {"S": {"u": 0.6, "stara": true}, "N": {"u": 0.4, "stara": true}}, "wzor": "sektory", "opis": "Stadion Miejski w Pszowie (otwarty 1935; II liga 1988/89 i 1991–93): 6 000 widzów. Układ i zadaszenie trybun — brak danych (?)."},
  "GKS 62 Jastrzębie": {"trybuny": {"S": {"u": 0.4, "dach": true}, "N": {"u": 0.3}, "W": {"u": 0.15}, "E": {"u": 0.15}}, "wzor": "sektory", "opis": "Stadion Miejski MOSiR w Jastrzębiu-Zdroju (ul. Harcerska 14b): 5 650 miejsc siedzących, oświetlenie 1400 lx, zaplecze z salą gimnastyczną, siłownią i sauną; modernizacja 2007 (licencja II ligi), w 2020 przebudowa pod wymogi zaplecza (GKS grał wtedy w Wodzisławiu). Układ trybun i zadaszenie — przybliżenie (?)."},
  "CKS Piast Cieszyn": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion MOSiR-u w Cieszynie (od 1931; „gimpel”, przebudowa i otwarcie 1955 przy 8 tys.; pawilon 1972; arena Turnieju Juniorów UEFA 1978): wielofunkcyjny, 4 000 widzów. Bieżnia, układ i zadaszenie trybun — brak potwierdzenia (?)."},
  "Rymer Rybnik": {"trybuny": {"S": {"u": 1, "d": 0.6}}, "wzor": "sektory", "opis": "Stadion Rymera w Niedobczycach (ul. Górnośląska 46): 3 000 widzów; od 2020 grają tu też piłkarki TS ROW Rybnik (Ekstraliga). Układ i zadaszenie trybun — brak danych (?)."},
  "Ruch Radzionków": {"trybuny": {"S": {"u": 1, "d": 0.6}}, "wzor": "sektory", "opis": "Stadion Szkoły Mistrzostwa Sportowego (ul. Knosały 113): od 2018 dom Ruchu po zburzeniu stadionu na Stroszku (1973–2018, trybuny na wale ziemnym, budynek klubowy w trybunie głównej, 15 tys. — dziś centrum handlowe); obecny obiekt ze sztuczną murawą i oświetleniem, ok. 1 000 widzów (en.wiki: 532). Układ i zadaszenie trybuny — brak danych (?)."},
  "Bielawianka Bielawa": {"trybuny": {"S": {"u": 0.6}, "N": {"u": 0.4}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski im. Jakuba Bandery (KS Bielawianka, ul. Sportowa 10): 980 miejsc siedzących (europlan: 3 000), wąskie boisko 106×54 m, nieużywana bieżnia (nawierzchnia (?)), brak oświetlenia. Układ i zadaszenie trybun (?)."},
  "Orzeł Ząbkowice Śląskie": {"trybuny": {"S": {"u": 0.7}, "N": {"u": 0.3, "d": 0.6}}, "wzor": "sektory", "opis": "Stadion OSiR (Miejski) przy Kusocińskiego 17: 1 400 widzów, dawna bieżnia zlikwidowana, brak oświetlenia (europlan); kompleksowa modernizacja Budimeksu (umowa 7.09.2023, 19,2 mln zł, „Arena Przyszłych Mistrzów Sportu”: nowy budynek z szatniami i salą wykładową, strefa rekreacji, pumptrack). Kształt trybun po modernizacji — brak danych (?)."},
  "Gwarek Tarnowskie Góry": {"trybuny": {"S": {"u": 0.5, "stara": true}, "N": {"u": 0.5, "stara": true}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion TS Gwarek (ul. Wojska Polskiego 2, otwarty 1979): pojemność 4 000, w użyciu ok. 1 000; bieżnia, brak oświetlenia (europlan). Nawierzchnia bieżni, układ i zadaszenie trybun — brak danych (?)."},
  "LKS Goczałkowice-Zdrój": {"trybuny": {"S": {"u": 1, "d": 0.6}}, "wzor": "sektory", "otoczenie": "wies", "opis": "Panattoni Arena (dawny Stadion Gminny, ul. Uzdrowiskowa): 1 500 widzów, naturalna murawa bez bieżni, oświetlenie; obok Akademia BVB im. Łukasza Piszczka (przebudowa boisk i zaplecza od końca 2018). Układ i zadaszenie trybun — brak danych (?)."},
  "Ślęza Wrocław": {"trybuny": {"S": {"u": 1, "d": 0.5}}, "wzor": "sektory", "otoczenie": "metropolia", "opis": "Centrum Piłkarskie Ślęzy (ul. Kłokoczycka 5, otwarte 2020): sztuczna murawa, bez bieżni, oświetlenie, ok. 1 000 widzów (europlan). Układ i zadaszenie trybun — brak danych (?)."},
  "BKS Bolesławiec": {"trybuny": {"S": {"u": 1, "d": 0.7}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Miejski przy Spółdzielczej 2 (otwarty po przebudowie 19.06.2025 wg europlan; inwestycja miejska za ok. 24,5 mln zł — powiązanie z tym otwarciem (?)): boisko z bieżnią lekkoatletyczną i wieżą sędziowską, oświetlenie, 4 000 widzów (europlan); nowa trybuna przewidziana w kolejnym etapie — stan i zadaszenie (?)."},
  "Piast Nowa Ruda": {"trybuny": {"S": {"u": 1, "d": 0.6}}, "bieznia": "lekkoatletyczna", "wzor": "sektory", "opis": "Stadion Centrum Turystyczno-Sportowego (CTS, ul. Kłodzka 16, Słupiec): sztuczna murawa, bieżnia, oświetlenie, 1 483 widzów (europlan). Dawny Stadion Piasta (sprzed II wojny, 3 500 miejsc, II liga) to inny obiekt (?). Układ trybun (?)."},
  "CKS Czeladź": {"trybuny": {"S": {"u": 0.6, "stara": true}, "N": {"u": 0.4, "stara": true}}, "bieznia": "zuzlowa", "wzor": "sektory", "opis": "Stadion im. Józefa Pawełczyka (ul. Sportowa 7; przedwojenny, rozbudowany w latach 70. do 20 000 miejsc): w latach 1956–1960 obiekt żużlowy CKS/Górnik Czeladź z pierwszym w Polsce sztucznym oświetleniem toru (1956); pojemność stopniowo ograniczana do 1 300; od 10.2019 gruntowna modernizacja; dziś wokół boiska bieżnia (europlan), brak oświetlenia. Nawierzchnia bieżni po modernizacji, układ i zadaszenie trybun (?)."},
};

/** Kluby grające na cudzym stadionie w sezonie 2026/27 (gospodarz obiektu → ten sam kształt). Źródła: pl.wikipedia.org —
 *  Wieczysta Kraków („obiekt sportowy = Stadion Miejski”, artykuł Stadion Miejski w Krakowie: użytkownicy Wisła i Wieczysta),
 *  Pogoń Grodzisk Mazowiecki („obiekt sportowy = Stadion Znicza Pruszków”, własny nie spełnia wymogów licencji).
 *  Otoczenie OSM tych klubów buduje scripts/stadiony-dane/obiekty.py (WSPOLNE) — te same pary. */
export const WSPOLNE_STADIONY: Record<string, string> = { "Wieczysta Kraków": "Wisła Kraków", "Pogoń Grodzisk Mazowiecki": "Znicz Pruszków", "Resovia": "Stal Rzeszów" };
for (const [k, g] of Object.entries(WSPOLNE_STADIONY)) if (KSZTALTY_STADIONOW[g] && !KSZTALTY_STADIONOW[k]) KSZTALTY_STADIONOW[k] = KSZTALTY_STADIONOW[g];

/** Kształt stadionu klubu (rezerwy „X II" grające na stadionie pierwszego zespołu — bez dopasowania). */
export function ksztaltStadionu(nazwa: string): KsztaltStadionu | undefined {
  const r = KSZTALTY_STADIONOW[nazwa];
  return r ? { ...r, reczny: true, ...(NAPISY_KRZESEL[nazwa] ? { napis: NAPISY_KRZESEL[nazwa] } : {}) } : KSZTALTY_OSM[nazwa];
}
/** Strona, za którą siedzą goście (z opisu stadionu; bez źródła — „E”). */
export const stronaSektoraGosci = (nazwa: string): BokTrybuny => KSZTALTY_STADIONOW[WSPOLNE_STADIONY[nazwa] ?? nazwa]?.sektorGosci ?? "E";
