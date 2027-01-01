// SŁOWNIK RUCHÓW DO EMOCJI (radość, zawód, koniec meczu). Żadna reakcja nie jest gotową scenką: układacz (ukladacz.ts) składa ją z części, które tu leżą —
// ruch całego ciała, lewa i prawa ręka, głowa, mina, droga i zakończenie. Każda część mówi, kiedy wolno jej użyć (podłoże, postawa, siła emocji, kto), więc złych połączeń nie da się wylosować.
// Podstawa: nagrania ruchu i klipy, które gra już ma (pilkarzModel, studio ruchu). Częstości gestów po golu: Lev i in., PLoS One 2020 (366 goli Ligi Mistrzów): rozłożone ręce 34%, pięść 30%, zwrot do trybun 26%,
// gest religijny 17%, wskazanie podającego 9%, ruch całej drużyny 90%. Salutu nie ma celowo: gesty wojskowe i polityczne są poza słownikiem, tak jak obraźliwe i udające przemoc.

export type Podloze = "trawa" | "parkiet" | "piasek";
export type Zdarzenie = "gol" | "strata" | "wygrana" | "przegrana" | "remis";
/** Ułożenie ciała, od którego zależy, gdzie sięgną ręce i z czego wolno przejść dalej. */
export type Postawa = "stoi" | "idzie" | "biegnie" | "kuca" | "kleczy" | "siedzi" | "lezyPlecy" | "lezyBrzuch";
export type Rola = "strzelec" | "podajacy" | "pole" | "winny" | "bramkarz" | "kapitan" | "rezerwowy" | "trener" | "sztab" | "medyk" | "podajacyPilki" | "foto" | "operator" | "sedzia" | "asystent" | "techniczny";

/** Na co patrzy i dokąd sięga: punkt podaje scena. */
export type Cel = "trybuny" | "kamera" | "podajacy" | "kolega" | "pilka" | "siatka" | "ziemia" | "niebo" | "tablica" | "sedzia" | "lawka" | "przed" | "winny" | "srodek";
/** Od czego mierzy się miejsce dłoni: kość ciała albo punkt w świecie. Osie: bok (na zewnątrz od środka ciała), góra, przód [m, człowiek 180 cm]. */
export type Kotwica = "glowa" | "barki" | "biodra" | "kolano" | "ziemia" | "cel";
export interface UlozenieReki { id: string; kotw: Kotwica; p: readonly [number, number, number]; /** w którą stronę wystaje łokieć (bok, góra, przód) */ lok: readonly [number, number, number]; /** rozrzut miejsca [m] */ roz: number; /** drganie: kierunek [m] i częstość [1/s] */ fala?: readonly [number, number, number, number]; /** wyciągnięta do punktu `cel` */ cel?: Cel; /** w jakich postawach wolno */ post: readonly Postawa[]; znak: -1 | 0 | 1; /** druga ręka musi robić to samo (splecione dłonie, serce) */ para?: boolean; /** najwyższe pochylenie tułowia [rad], przy którym dłoń sięga celu */ pochyl?: readonly [number, number]; waga: number; role?: readonly Rola[] }

const PION = ["stoi", "idzie"] as const, BIEG = ["stoi", "idzie", "biegnie"] as const, WSZ = ["stoi", "idzie", "biegnie", "kuca", "kleczy", "siedzi"] as const, NISKO = ["stoi", "idzie", "kuca", "kleczy", "siedzi"] as const;
const SZT = ["trener", "sztab", "rezerwowy"] as const;

/** Ręce. `znak`: 1 radość, −1 zawód, 0 pasuje do obu. */
export const RECE: readonly UlozenieReki[] = [
  // ——— zawód ———
  { id: "naGlowie", kotw: "glowa", p: [0.1, 0.17, -0.01], lok: [1, 0.25, 0.15], roz: 0.025, post: WSZ, znak: -1, waga: 16 },
  { id: "czolo", kotw: "glowa", p: [0.035, 0.1, 0.115], lok: [0.8, -0.35, 0.45], roz: 0.015, post: NISKO, znak: -1, waga: 6 },
  { id: "twarz", kotw: "glowa", p: [0.045, 0.045, 0.125], lok: [0.55, -0.9, 0.3], roz: 0.012, post: NISKO, znak: -1, waga: 7 },
  { id: "kark", kotw: "glowa", p: [0.055, 0.02, -0.11], lok: [0.9, 0.35, 0.3], roz: 0.015, post: WSZ, znak: -1, waga: 6 },
  { id: "biodro", kotw: "biodra", p: [0.185, 0.07, 0.02], lok: [1, 0.05, -0.55], roz: 0.02, post: PION, znak: -1, waga: 20 },
  { id: "kolana", kotw: "kolano", p: [0.02, 0.07, 0.05], lok: [0.8, 0.3, -0.3], roz: 0.02, post: ["stoi", "kuca", "siedzi"], znak: -1, pochyl: [0.5, 0.85], waga: 9 },
  { id: "opuszczona", kotw: "biodra", p: [0.27, -0.12, 0.03], lok: [0.5, 0.1, -1], roz: 0.03, post: BIEG, znak: -1, waga: 14 },
  { id: "pytanie", kotw: "barki", p: [0.36, -0.3, 0.33], lok: [0.5, -1, -0.2], roz: 0.05, post: NISKO, znak: 0, waga: 7 },
  { id: "pretensje", kotw: "cel", cel: "winny", p: [0, 0, 0], lok: [0.6, -0.8, 0], roz: 0.05, post: BIEG, znak: -1, waga: 4 },
  { id: "spalony", kotw: "barki", p: [0.06, 0.62, 0.1], lok: [1, 0.1, -0.2], roz: 0.04, post: BIEG, znak: -1, waga: 2, role: ["pole", "winny", "kapitan", "bramkarz"] },
  { id: "ziemia", kotw: "ziemia", p: [0.24, 0.02, 0.38], lok: [0.7, 0.5, -0.4], roz: 0.04, post: ["kleczy", "siedzi"], znak: -1, pochyl: [0.35, 0.75], waga: 5 },
  { id: "zaSoba", kotw: "ziemia", p: [0.25, 0.02, -0.28], lok: [0.7, 0.3, -1], roz: 0.04, post: ["siedzi"], znak: 0, pochyl: [-0.3, -0.1], waga: 8 },
  { id: "machniecie", kotw: "barki", p: [0.3, -0.28, 0.34], lok: [0.7, -0.7, -0.3], roz: 0.05, fala: [0.16, -0.2, 0.05, 1.1], post: BIEG, znak: -1, waga: 4 },
  { id: "zaPlecami", kotw: "biodra", p: [0.03, 0.06, -0.17], lok: [1, 0.1, -0.4], roz: 0.015, post: PION, znak: -1, para: true, waga: 2, role: ["trener", "sztab", "pole", "bramkarz"] },
  { id: "rekawice", kotw: "barki", p: [0.05, -0.26, 0.3], lok: [0.9, -0.5, -0.1], roz: 0.012, fala: [0.02, 0.02, 0.01, 1.2], post: NISKO, znak: -1, para: true, waga: 5, role: ["bramkarz"] },
  // ——— leżąc (osie tułowia: przód to góra, gdy leży na plecach) ———
  { id: "lezyRozrzucone", kotw: "barki", p: [0.58, 0.02, -0.03], lok: [0.2, -1, 0], roz: 0.07, post: ["lezyPlecy", "lezyBrzuch"], znak: 0, waga: 16 },
  { id: "lezyPrzyCiele", kotw: "biodra", p: [0.3, 0.02, -0.02], lok: [1, 0, 0], roz: 0.04, post: ["lezyPlecy", "lezyBrzuch"], znak: 0, waga: 10 },
  { id: "lezyTwarz", kotw: "glowa", p: [0.045, 0.045, 0.13], lok: [0.8, -0.6, 0.3], roz: 0.012, post: ["lezyPlecy"], znak: -1, waga: 16 },
  { id: "lezyNaGlowie", kotw: "glowa", p: [0.1, 0.15, 0.03], lok: [1, 0.3, 0.1], roz: 0.02, post: ["lezyPlecy", "lezyBrzuch"], znak: -1, waga: 12 },
  { id: "lezyPodCzolem", kotw: "glowa", p: [0.07, 0.06, 0.09], lok: [1, 0.1, 0], roz: 0.012, post: ["lezyBrzuch"], znak: -1, waga: 16 },
  { id: "lezyPiersi", kotw: "barki", p: [-0.03, -0.2, 0.15], lok: [1, -0.3, 0], roz: 0.02, post: ["lezyPlecy"], znak: 0, waga: 7 },
  { id: "lezyPiescGora", kotw: "barki", p: [0.14, 0.12, 0.56], lok: [1, -0.2, 0], roz: 0.05, fala: [0.03, 0.03, 0.05, 1.5], post: ["lezyPlecy"], znak: 1, waga: 14 },
  // ——— pobudzanie drużyny (po stracie i w trudnej chwili) ———
  { id: "brawa", kotw: "barki", p: [0.035, -0.18, 0.36], lok: [0.8, -0.6, -0.2], roz: 0.02, fala: [0.085, 0.01, 0, 2.6], post: WSZ, znak: 0, para: true, waga: 9 },
  { id: "spokojnie", kotw: "barki", p: [0.26, -0.3, 0.42], lok: [0.7, -0.6, -0.3], roz: 0.04, fala: [0, 0.05, 0, 1.3], post: BIEG, znak: 0, waga: 4, role: ["kapitan", "bramkarz", "trener", "sztab", "pole"] },
  { id: "doPrzodu", kotw: "barki", p: [0.28, 0.02, 0.45], lok: [0.8, -0.5, -0.2], roz: 0.05, fala: [0.06, 0.03, 0.12, 1.4], post: BIEG, znak: 0, waga: 4, role: ["kapitan", "bramkarz", "trener", "pole"] },
  // ——— radość ———
  { id: "szeroko", kotw: "barki", p: [0.56, 0.04, 0.06], lok: [0.2, -1, -0.5], roz: 0.06, post: WSZ, znak: 1, waga: 34 },
  { id: "szerokoWysoko", kotw: "barki", p: [0.44, 0.33, 0.08], lok: [0.6, -0.7, -0.5], roz: 0.06, post: WSZ, znak: 1, waga: 18 },
  { id: "piesc", kotw: "barki", p: [0.14, 0.02, 0.3], lok: [0.6, -1, -0.1], roz: 0.035, fala: [0, 0.06, 0.05, 2.2], post: WSZ, znak: 1, waga: 24 },
  { id: "piescGora", kotw: "barki", p: [0.1, 0.56, 0.12], lok: [0.7, 0, 0.3], roz: 0.04, fala: [0, 0.07, 0.02, 1.9], post: WSZ, znak: 1, waga: 20 },
  { id: "niebo", kotw: "barki", p: [0.12, 0.6, 0.1], lok: [0.6, 0.1, 0.5], roz: 0.05, post: WSZ, znak: 1, waga: 16 },
  { id: "doTrybun", kotw: "cel", cel: "trybuny", p: [0, 0.1, 0], lok: [0.5, -1, 0], roz: 0.05, post: WSZ, znak: 1, waga: 16 },
  { id: "doPodajacego", kotw: "cel", cel: "podajacy", p: [0, 0, 0], lok: [0.5, -1, 0], roz: 0.04, post: BIEG, znak: 1, waga: 9, role: ["strzelec"] },
  { id: "herb", kotw: "barki", p: [-0.045, -0.12, 0.14], lok: [0.9, -0.5, 0.2], roz: 0.012, post: WSZ, znak: 1, waga: 12 },
  { id: "ucho", kotw: "glowa", p: [0.13, 0.03, 0.02], lok: [1, -0.1, 0.1], roz: 0.01, post: WSZ, znak: 1, waga: 6 },
  { id: "calus", kotw: "glowa", p: [0.01, -0.05, 0.14], lok: [0.7, -0.8, 0.2], roz: 0.01, fala: [0.1, 0.05, 0.2, 0.7], post: WSZ, znak: 1, waga: 6 },
  { id: "serce", kotw: "barki", p: [0.035, 0.04, 0.32], lok: [1, -0.3, 0], roz: 0.01, post: WSZ, znak: 1, para: true, waga: 7 },
  { id: "serceNadGlowa", kotw: "glowa", p: [0.03, 0.36, 0.04], lok: [1, 0.1, 0], roz: 0.01, post: WSZ, znak: 1, para: true, waga: 4 },
  { id: "muskuly", kotw: "barki", p: [0.36, 0.24, 0.05], lok: [1, 0, 0], roz: 0.03, post: NISKO, znak: 1, waga: 6 },
  { id: "modlitwa", kotw: "barki", p: [0.16, -0.06, 0.34], lok: [0.8, -0.7, -0.1], roz: 0.02, post: NISKO, znak: 1, para: true, waga: 7 },
  { id: "lornetka", kotw: "glowa", p: [0.04, 0.055, 0.13], lok: [1, 0, 0.1], roz: 0.006, post: PION, znak: 1, para: true, waga: 2 },
  { id: "sen", kotw: "glowa", p: [0.1, 0.0, 0.05], lok: [0.7, -0.8, 0.3], roz: 0.01, post: ["stoi"], znak: 1, para: true, waga: 1.5 },
  { id: "machanie", kotw: "barki", p: [0.24, 0.48, 0.14], lok: [0.8, -0.2, 0.1], roz: 0.04, fala: [0.12, 0, 0, 1.5], post: WSZ, znak: 1, waga: 8 },
  { id: "przepraszam", kotw: "barki", p: [0.24, -0.04, 0.36], lok: [0.7, -0.8, 0], roz: 0.02, post: BIEG, znak: 1, para: true, waga: 0.01 /* tylko przeciw byłemu klubowi: wybiera ją układacz */ },
  { id: "palecDoUst", kotw: "glowa", p: [0.008, -0.045, 0.125], lok: [0.7, -0.9, 0.2], roz: 0.006, post: BIEG, znak: 1, waga: 3, role: ["strzelec"] },
  { id: "naBarku", kotw: "cel", cel: "kolega", p: [0, 0.12, 0], lok: [0.8, -0.6, 0], roz: 0.03, post: PION, znak: 0, waga: 6 },
  { id: "luzno", kotw: "biodra", p: [0.29, 0.02, 0.1], lok: [0.6, -0.2, -1], roz: 0.04, post: WSZ, znak: 0, waga: 10 },
  { id: "kieszen", kotw: "biodra", p: [0.17, -0.06, 0.07], lok: [0.9, 0.1, -0.6], roz: 0.01, post: PION, znak: -1, waga: 9, role: ["trener", "sztab"] },
  { id: "zalozone", kotw: "barki", p: [-0.12, -0.3, 0.19], lok: [0.9, -0.5, 0.2], roz: 0.01, post: PION, znak: 0, para: true, waga: 5, role: [...SZT, "strzelec"] },
];

/** Ruch całego ciała. `klip` — nazwa klipu gry; `chwila` — zatrzymany w tej chwili klipu (siad, klęk, leżenie to klatki wstawania i cieszynek), z lekkim oddechem. */
export interface Ruch { id: string; klip?: string; chwila?: readonly [number, number]; postawa: Postawa; podloze: readonly Podloze[]; znak: -1 | 0 | 1; /** siła emocji, przy której wolno */ sila: readonly [number, number]; czas: readonly [number, number]; /** klip sam prowadzi te ręce */ zajete?: "obie" | "zadna"; /** potrzebuje rozbiegu [m] i tyle wolnego miejsca przed sobą */ rozbieg?: number; wolne?: number; role?: readonly Rola[]; /** po nim trzeba wstać: klip wstawania i jego długość */ wstaje?: readonly [string, number]; waga: number; /** osoba tej drużyny tylko raz na zdarzenie (gwiazda, kołyska) */ jedna?: boolean }
const TR = ["trawa"] as const, TP = ["trawa", "piasek"] as const, TH = ["trawa", "parkiet"] as const, KAZDE = ["trawa", "parkiet", "piasek"] as const, GRACZE = ["strzelec", "podajacy", "pole", "winny", "bramkarz", "kapitan"] as const, STRZ = ["strzelec"] as const;
export const RUCHY: readonly Ruch[] = [
  // ——— radość strzelca ———
  { id: "slizgKolana", klip: "radoscSlizgKolana", postawa: "kleczy", podloze: TR, znak: 1, sila: [0.35, 1], czas: [2, 3.4], rozbieg: 5, wolne: 6, role: STRZ, wstaje: ["wstawaniePlecy", 1.2], waga: 14, jedna: true },
  { id: "slizgKrotki", klip: "radoscSlizgKolana", chwila: [0.9, 1.6], postawa: "kleczy", podloze: ["parkiet"], znak: 1, sila: [0.55, 1], czas: [1.6, 2.6], rozbieg: 3, wolne: 3.2, role: STRZ, wstaje: ["wstawaniePlecy", 1.2], waga: 6, jedna: true },
  { id: "naKolana", klip: "radoscNaKolana", postawa: "kleczy", podloze: KAZDE, znak: 1, sila: [0.4, 1], czas: [1.8, 3.6], role: [...STRZ, "bramkarz", "pole"], wstaje: ["wstawaniePlecy", 1.2], waga: 9 },
  { id: "wyskok", klip: "radoscSkok", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.3, 1], czas: [0.9, 1.1], waga: 14 },
  { id: "wyskokPiesc", klip: "radoscPiesc", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.2, 1], czas: [0.9, 1.2], waga: 12 },
  { id: "gwiazda", klip: "radoscGwiazda", postawa: "stoi", podloze: TP, znak: 1, sila: [0.45, 1], czas: [3.2, 3.5], zajete: "obie", rozbieg: 3, wolne: 5, role: STRZ, waga: 3, jedna: true },
  { id: "taniec", klip: "radoscTaniec", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.2, 0.85], czas: [1.4, 4.2], zajete: "obie", waga: 7 },
  { id: "kolyska", klip: "radoscKolyska", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.2, 0.9], czas: [1.4, 3], zajete: "obie", role: STRZ, waga: 2, jedna: true },
  { id: "padWPiasek", klip: "wstawanieBrzuch", chwila: [0, 0.25], postawa: "lezyBrzuch", podloze: ["piasek"], znak: 1, sila: [0.5, 1], czas: [1, 2], rozbieg: 3, wolne: 4, role: STRZ, wstaje: ["wstawanieBrzuch", 2.1], waga: 7, jedna: true },
  { id: "naPlecach", klip: "wstawaniePlecy", chwila: [0, 0.2], postawa: "lezyPlecy", podloze: KAZDE, znak: 1, sila: [0.6, 1], czas: [1.4, 3.4], role: [...STRZ, "bramkarz", "pole"], wstaje: ["wstawaniePlecy", 2.5], waga: 4 },
  { id: "stoiDumnie", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0, 0.9], czas: [1.4, 3.4], waga: 16 },
  { id: "biegSzeroko", postawa: "biegnie", podloze: KAZDE, znak: 1, sila: [0.15, 1], czas: [1.2, 2.8], rozbieg: 5, role: [...STRZ, "pole", "podajacy", "kapitan", "rezerwowy"], waga: 20 },
  { id: "podskoki", klip: "radoscSkok", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.45, 1], czas: [1.8, 4.5], waga: 11 },
  { id: "spokojnyChod", postawa: "idzie", podloze: KAZDE, znak: 1, sila: [0, 0.45], czas: [1.5, 4], waga: 14 },
  { id: "uklon", postawa: "stoi", podloze: KAZDE, znak: 1, sila: [0.1, 0.8], czas: [1.4, 2.4], role: STRZ, waga: 3, jedna: true },
  // ——— zawód ———
  { id: "stoiZgaszony", postawa: "stoi", podloze: KAZDE, znak: -1, sila: [0, 1], czas: [1.6, 5], waga: 22 },
  { id: "idzieZgaszony", postawa: "idzie", podloze: KAZDE, znak: -1, sila: [0, 1], czas: [2, 7], waga: 24 },
  { id: "przysiad", klip: "trenerKucki", postawa: "kuca", podloze: KAZDE, znak: -1, sila: [0.3, 1], czas: [1.8, 5.5], waga: 9 },
  { id: "klek", klip: "radoscNaKolana", chwila: [1.15, 1.45], postawa: "kleczy", podloze: KAZDE, znak: -1, sila: [0.45, 1], czas: [1.8, 5], role: GRACZE, wstaje: ["wstawaniePlecy", 1.2], waga: 6 },
  { id: "siad", klip: "wstawaniePlecy", chwila: [0.85, 1.05], postawa: "siedzi", podloze: KAZDE, znak: -1, sila: [0.55, 1], czas: [3, 12], role: GRACZE, wstaje: ["wstawaniePlecy", 1.7], waga: 8 },
  { id: "lezyPlecy", klip: "wstawaniePlecy", chwila: [0, 0.2], postawa: "lezyPlecy", podloze: KAZDE, znak: -1, sila: [0.65, 1], czas: [2, 9], role: GRACZE, wstaje: ["wstawaniePlecy", 2.5], waga: 5 },
  { id: "lezyBrzuch", klip: "wstawanieBrzuch", chwila: [0, 0.2], postawa: "lezyBrzuch", podloze: TP, znak: -1, sila: [0.7, 1], czas: [2, 7], role: GRACZE, wstaje: ["wstawanieBrzuch", 2.2], waga: 3 },
  { id: "pochylony", postawa: "stoi", podloze: KAZDE, znak: -1, sila: [0.15, 1], czas: [1.8, 5], waga: 9 },
  { id: "odwraca", postawa: "idzie", podloze: KAZDE, znak: -1, sila: [0.1, 1], czas: [1.2, 2.6], waga: 9 },
  { id: "zlosc", klip: "trenerZlosc", postawa: "stoi", podloze: KAZDE, znak: -1, sila: [0.5, 1], czas: [1.6, 3], zajete: "obie", role: ["trener", "kapitan", "bramkarz", "sztab"], waga: 4, jedna: true },
  // ——— jedno i drugie ———
  { id: "pobudza", postawa: "idzie", podloze: KAZDE, znak: 0, sila: [0, 1], czas: [1.6, 4], role: ["kapitan", "bramkarz", "pole", "trener", "sztab"], waga: 8 },
  { id: "poPilke", postawa: "biegnie", podloze: KAZDE, znak: 0, sila: [0.5, 1], czas: [2, 5], role: ["strzelec", "podajacy", "pole", "kapitan", "bramkarz"], waga: 5, jedna: true },
  { id: "rozmawia", postawa: "stoi", podloze: KAZDE, znak: 0, sila: [0, 0.8], czas: [2, 5], waga: 7 },
];

/** Dokąd biegnie po golu. `daleko` — najmniejsza droga [m], `przy` — co musi być na obiekcie. */
export interface Droga { id: string; dokad: "naroznik" | "trybunaZaBramka" | "trybunaBok" | "lawka" | "podajacy" | "srodek" | "siatka" | "nigdzie" | "odKolegow" | "swojaPolowa"; luk: readonly [number, number]; /** prędkość względem sprintu */ v: readonly [number, number]; sila: readonly [number, number]; znak: -1 | 0 | 1; waga: number; przy?: "lawka" | "trybunaZaBramka" }
export const DROGI: readonly Droga[] = [
  { id: "naroznik", dokad: "naroznik", luk: [-0.35, 0.35], v: [0.8, 1], sila: [0.3, 1], znak: 1, waga: 26 },
  { id: "zaBramke", dokad: "trybunaZaBramka", luk: [-0.3, 0.3], v: [0.75, 1], sila: [0.35, 1], znak: 1, waga: 14, przy: "trybunaZaBramka" },
  { id: "bok", dokad: "trybunaBok", luk: [-0.45, 0.45], v: [0.75, 0.98], sila: [0.25, 1], znak: 1, waga: 18 },
  { id: "doLawki", dokad: "lawka", luk: [-0.25, 0.25], v: [0.8, 1], sila: [0.4, 1], znak: 1, waga: 8, przy: "lawka" },
  { id: "doPodajacego", dokad: "podajacy", luk: [-0.2, 0.2], v: [0.55, 0.85], sila: [0.05, 0.9], znak: 1, waga: 14 },
  { id: "ucieka", dokad: "odKolegow", luk: [-0.8, 0.8], v: [0.85, 1], sila: [0.5, 1], znak: 1, waga: 7 },
  { id: "wMiejscu", dokad: "nigdzie", luk: [0, 0], v: [0, 0], sila: [0, 0.85], znak: 1, waga: 12 },
  { id: "spokojnieWraca", dokad: "swojaPolowa", luk: [-0.15, 0.15], v: [0.2, 0.35], sila: [0, 0.35], znak: 1, waga: 12 },
  { id: "poPilke", dokad: "siatka", luk: [-0.1, 0.1], v: [0.8, 1], sila: [0.5, 1], znak: 0, waga: 2 },
  { id: "zostaje", dokad: "nigdzie", luk: [0, 0], v: [0, 0], sila: [0, 1], znak: -1, waga: 30 },
  { id: "wraca", dokad: "swojaPolowa", luk: [-0.25, 0.25], v: [0.16, 0.32], sila: [0, 1], znak: -1, waga: 26 },
  { id: "naSrodek", dokad: "srodek", luk: [-0.2, 0.2], v: [0.28, 0.6], sila: [0, 0.7], znak: -1, waga: 16 },
  { id: "krazy", dokad: "odKolegow", luk: [-0.9, 0.9], v: [0.14, 0.24], sila: [0.2, 1], znak: -1, waga: 12 },
];

/** Jak ktoś dołącza do innej osoby. `n` — ilu naraz, `od` — najbliżej [m]. */
export interface Dolacza { id: string; n: readonly [number, number]; od: number; sila: readonly [number, number]; znak: -1 | 0 | 1; waga: number; postawa: Postawa; /** ręka na osobie */ reka?: "jedna" | "obie" }
export const DOLACZA: readonly Dolacza[] = [
  { id: "obejmuje", n: [1, 2], od: 0.48, sila: [0.1, 1], znak: 1, waga: 22, postawa: "stoi", reka: "obie" },
  { id: "kolko", n: [3, 6], od: 0.6, sila: [0.35, 1], znak: 1, waga: 20, postawa: "stoi", reka: "obie" },
  { id: "piatka", n: [1, 3], od: 0.78, sila: [0, 0.75], znak: 1, waga: 18, postawa: "idzie", reka: "jedna" },
  { id: "klepie", n: [1, 2], od: 0.6, sila: [0, 0.9], znak: 1, waga: 14, postawa: "idzie", reka: "jedna" },
  { id: "biegnieObok", n: [1, 4], od: 1.5, sila: [0.3, 1], znak: 1, waga: 16, postawa: "biegnie" },
  { id: "czekaZRekami", n: [1, 3], od: 1.6, sila: [0.2, 1], znak: 1, waga: 9, postawa: "stoi" },
  { id: "brawaZDaleka", n: [1, 4], od: 6, sila: [0, 0.8], znak: 1, waga: 14, postawa: "idzie" },
  { id: "pociesza", n: [1, 2], od: 0.62, sila: [0.35, 1], znak: -1, waga: 20, postawa: "stoi", reka: "jedna" },
  { id: "podajeReke", n: [1, 1], od: 0.72, sila: [0, 1], znak: -1, waga: 12, postawa: "stoi", reka: "jedna" },
  { id: "mowiCos", n: [1, 2], od: 1, sila: [0, 1], znak: -1, waga: 14, postawa: "stoi" },
];

/** Zakończenie: ostatnie sekundy, gdy emocja opada i trzeba wracać do gry albo do szatni. */
export interface Koniec { id: string; znak: -1 | 0 | 1; rece: readonly string[]; patrz: Cel; dokad: Droga["dokad"]; v: readonly [number, number]; waga: number; role?: readonly Rola[] }
export const KONCE: readonly Koniec[] = [
  { id: "wracaMachajac", znak: 1, rece: ["machanie", "luzno"], patrz: "trybuny", dokad: "swojaPolowa", v: [0.2, 0.35], waga: 10 },
  { id: "wracaTruchtem", znak: 1, rece: ["luzno", "luzno"], patrz: "przed", dokad: "swojaPolowa", v: [0.35, 0.5], waga: 18 },
  { id: "wracaZKolega", znak: 1, rece: ["naBarku", "luzno"], patrz: "kolega", dokad: "swojaPolowa", v: [0.18, 0.28], waga: 14 },
  { id: "brawaDlaTrybun", znak: 1, rece: ["brawa", "brawa"], patrz: "trybuny", dokad: "swojaPolowa", v: [0.18, 0.3], waga: 14 },
  { id: "calusNaKoniec", znak: 1, rece: ["calus", "luzno"], patrz: "trybuny", dokad: "swojaPolowa", v: [0.2, 0.3], waga: 5, role: STRZ },
  { id: "wskazujePodajacego", znak: 1, rece: ["doPodajacego", "luzno"], patrz: "podajacy", dokad: "swojaPolowa", v: [0.2, 0.32], waga: 8, role: STRZ },
  { id: "kciukDoLawki", znak: 1, rece: ["piesc", "luzno"], patrz: "lawka", dokad: "swojaPolowa", v: [0.22, 0.4], waga: 8 },
  { id: "glowaWDol", znak: -1, rece: ["opuszczona", "opuszczona"], patrz: "ziemia", dokad: "swojaPolowa", v: [0.14, 0.26], waga: 20 },
  { id: "podnosiGlowe", znak: -1, rece: ["luzno", "luzno"], patrz: "przed", dokad: "swojaPolowa", v: [0.2, 0.4], waga: 16 },
  { id: "jednoBiodro", znak: -1, rece: ["biodro", "opuszczona"], patrz: "srodek", dokad: "swojaPolowa", v: [0.14, 0.24], waga: 14 },
  { id: "klaszczeDoSwoich", znak: -1, rece: ["brawa", "brawa"], patrz: "kolega", dokad: "swojaPolowa", v: [0.2, 0.4], waga: 9 },
  { id: "poprawiaRekawice", znak: -1, rece: ["rekawice", "rekawice"], patrz: "ziemia", dokad: "swojaPolowa", v: [0.1, 0.2], waga: 9, role: ["bramkarz"] },
  { id: "rozmowaWDrodze", znak: 0, rece: ["pytanie", "luzno"], patrz: "kolega", dokad: "swojaPolowa", v: [0.18, 0.3], waga: 9 },
];

/** Głowa i mina do znaku emocji. Nazwy min te same, których używa reszta meczu (emocjePostaci). */
export const MINY: Record<-1 | 0 | 1, readonly (readonly [string, number])[]> = { 1: [["gol", 3], ["radosc", 5]], 0: [["spokoj", 3], ["zlosc", 1]], [-1]: [["porazka", 5], ["zmeczenie", 2], ["zlosc", 1.5], ["spokoj", 1]] };
export const PATRZY: Record<-1 | 0 | 1, readonly (readonly [Cel, number])[]> = { 1: [["trybuny", 5], ["kolega", 4], ["niebo", 2], ["kamera", 2], ["przed", 2]], 0: [["kolega", 5], ["srodek", 2], ["przed", 2]], [-1]: [["ziemia", 7], ["tablica", 2], ["siatka", 2], ["niebo", 1.5], ["sedzia", 1], ["przed", 2], ["winny", 1]] };
