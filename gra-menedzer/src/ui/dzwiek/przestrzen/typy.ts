// Typy dźwięku przestrzennego (dane — bez Web Audio i bez stanu gry, żeby dało się je liczyć w testerze i w workerze).
// Układ współrzędnych = układ gry 3D: środek boiska (0,0,0), x wzdłuż boiska (bramki w x = ±52,5), y w górę,
// z w poprzek (z > 0 = trybuna główna / strona kamery TV, jak w otoczeniu OSM). Jednostka: metr.
import type { KodPogody } from "../profil";

export type Wektor = [number, number, number];

/** Warstwy miksu (każda ma suwak w opcjach). */
export type Warstwa = "trybuny" | "doping" | "boisko" | "otoczenie" | "pogoda";

/** Sektor trybun jako źródło powierzchniowe: środek, rozpiętość, udział widzów. */
export interface Sektor {
  id: "glowna" | "naprzeciw" | "zaBramkaL" | "zaBramkaP" | "naroznik";
  /** Środek sektora (m). */
  poz: Wektor;
  /** Długość trybuny wzdłuż jej osi (m) — szerokie źródło brzmi szerzej. */
  dl: number;
  /** Część widzów gospodarzy w tym sektorze (0–1, suma ≈ 1). */
  udzial: number;
  mlyn?: boolean;
}
export interface UkladStadionu {
  sektory: Sektor[];
  /** Klatka/sektor gości (gdy są kibice gości). */
  gosci: Wektor | null;
  /** Sektor młyna gospodarzy. */
  mlyn: Wektor;
  laweczki: { dom: Wektor; gosc: Wektor };
  /** Odsunięcie trybun od linii boiska (m). */
  odsuniecie: number;
  /** Wysokość środka trybun nad murawą (m). */
  wysokosc: number;
}

/** Słuchacz = kamera 3D (pozycja + punkt, na który patrzy). */
export interface Sluchacz { poz: Wektor; cel: Wektor }

/** Akustyka meczu: pogłos (rozmiar, dach, wypełnienie) i pogoda. */
export interface Akustyka {
  rt60: number;
  /** Poziom wysyłki do pogłosu względem domyślnego (1 = jak w silniku bazowym). */
  mokro: number;
  /** Granica dolnoprzepustowa powrotu pogłosu (Hz) — deszcz/śnieg/mgła ciemnieją. */
  lpPoglosu: number;
  /** Współczynnik pochłaniania powietrza (1 = suche, ciepłe; więcej = szybciej znikają wysokie z odległością). */
  powietrze: number;
  /** Amplituda kołysania źródeł przez porywy (m) — wiatr „niesie” dźwięk. */
  kolysanie: number;
  /** Prędkość dźwięku (m/s) — temperatura przesuwa echo. */
  c: number;
  /** Mnożnik ech dyskretnych (wiatr rozmywa echo). */
  echo: number;
  opis: string;
}

export interface PogodaDzwieku { kod: KodPogody; wiatrKmh: number; porywyKmh: number; opadMm: number; temp: number; mgla: number }

export type KategoriaTlumu = "pusto" | "garstka" | "kameralnie" | "tlum" | "sciana";
export interface WarstwyTlumu {
  kategoria: KategoriaTlumu;
  widzow: number;
  /** Poziom gwaru w sektorach (0–1) i względny poziom pojedynczych głosów najbliżej słuchacza. */
  sektory: { id: Sektor["id"]; g: number }[];
  blisko: number;
  /** 0 = pojedyncze osoby, 1 = jednolita ściana. */
  masa: number;
  /** Średnie opóźnienie reakcji (s) i jej rozmycie — garstka reaguje „po kolei”, tłum naraz. */
  opoznienie: number;
  rozmycie: number;
  /** Okrzyki pojedynczych kibiców na minutę. */
  okrzykiNaMin: number;
  opis: string;
}

/** Krok rytmu: 16 szesnastek w takcie, wartość = siła 0–1 (0 = pauza). */
export type Wzor16 = number[];
export interface NutaFrazy { krok: number; dl: number; st: number; sam: "a" | "o" | "e" | "u" | "i" }
export interface DopingSektora {
  sektor: "mlyn" | "gosci";
  tempo: number;
  takty: number;
  beben: Wzor16[];
  klaskanie: Wzor16[];
  fraza: NutaFrazy[];
  /** Głośność i udział sektora śpiewającego (0–1). */
  sila: number;
  ludzi: number;
  /** Co ile sekund (średnio) sektor zaczyna rytmiczny doping. */
  co: number;
  nazwa: string;
}
export interface PlanDopingu { sektory: DopingSektora[]; wspolny: boolean }

export type RodzajOtoczenia = "pies" | "auto" | "dzwon" | "kosiarka" | "pociag" | "traktor";
export interface ZrodloOtoczenia {
  rodzaj: RodzajOtoczenia;
  /** Pozycja (m) — dla auta/pociągu początek toru. */
  poz: Wektor;
  /** Koniec toru przejazdu (auto, pociąg). */
  do?: Wektor;
  /** Średnio razy na minutę (0 = tylko wg harmonogramu). */
  naMin: number;
  /** Sekundy meczu, w których gra na pewno (dzwon o pełnej godzinie). */
  harmonogram: number[];
  g: number;
  /** Ziarno brzmienia (pies tej samej posesji szczeka tak samo). */
  ziarno: string;
  opis: string;
}

/** Styl gwizdka sędziego (z DNA i stylu sędziowania — generatorSedziow). */
export interface StylGwizdka { f: number; dl: number; sila: number; atak: number; drobne: number }

/** Plan dźwięku meczu — wszystko, co silnik przestrzenny wie o meczu (liczone z żywego stanu gry). */
export interface PlanDzwieku {
  klucz: string;
  pojemnosc: number; poziom: number; widzow: number; gosci: number; /** za którą bramką stoi młyn — ta sama strona co w obrazie 3D (goście za drugą) */ mlynZa?: "zaBramkaL" | "zaBramkaP";
  zadaszenie: "brak" | "czesciowe" | "pelne";
  nazwaKlubu: string;
  /** Strony trybun (projektTrybuny) i ich sektory — z nich układ stadionu. */
  trybuny: { strona: string; sektor?: string; miejsca: number; zadaszenie?: string }[];
  pogoda: PogodaDzwieku;
  atmosfera: { glosnosc: number; nastroj: string; napiecie: number; relacja: string };
  doping: PlanDopingu;
  sedzia: StylGwizdka & { klucz: string };
  trenerzy: { dom: string; gosc: string };
  /** Godzina rozpoczęcia (h, ułamek), dzień tygodnia 0=nd, miesiąc 0–11. */
  godzina: number; dzienTygodnia: number; miesiac: number;
  noc: boolean;
}
