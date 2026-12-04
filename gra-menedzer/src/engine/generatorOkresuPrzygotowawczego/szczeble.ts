// Profile szczebli (Ekstraklasa → klasa C): rytm treningów, obozy, liczba sparingów, zakres badań. Wartości z praktyki
// polskich klubów (zrodla.ts: OBOZY_ZIMA_PRAKTYKA, BADANIA, ZPN_TERMINARZE). Szczebel 1 = Ekstraklasa … 9 = klasa C.
export type Rodzaj = "lato" | "zima";
export interface ProfilSzczebla {
  nazwa: string;
  zawodowy: boolean;
  /** treningi w typowym tygodniu przygotowań (bez sparingów); kluby amatorskie trenują wieczorami po pracy */
  treningiTydz: number;
  /** maks. treningów jednego dnia (na obozie) */
  dwaTreningi: boolean;
  /** szansa obozu zagranicznego / krajowego (lato, zima) */
  zagr: Record<Rodzaj, number>;
  kraj: Record<Rodzaj, number>;
  /** długość obozu w dniach [min, max] */
  dniObozu: [number, number];
  /** liczba sparingów [min, max] */
  sparingi: Record<Rodzaj, [number, number]>;
  /** liczebność grupy na obozie (zawodnicy + sztab) */
  grupa: number;
  /** testy na starcie */
  testy: "pelne" | "rozszerzone" | "podstawowe" | "proste";
  /** typowa widownia sparingu u siebie [min, max] */
  widzowie: [number, number];
  /** transmisja sparingów w klubowych mediach (szansa) */
  transmisja: number;
}

export const PROFILE: ProfilSzczebla[] = [
  { nazwa: "Ekstraklasa", zawodowy: true, treningiTydz: 10, dwaTreningi: true, zagr: { lato: 0.62, zima: 0.97 }, kraj: { lato: 0.35, zima: 0.03 }, dniObozu: [8, 14], sparingi: { lato: [4, 7], zima: [5, 8] }, grupa: 38, testy: "pelne", widzowie: [0, 1500], transmisja: 0.95 },
  { nazwa: "1. Liga", zawodowy: true, treningiTydz: 9, dwaTreningi: true, zagr: { lato: 0.25, zima: 0.72 }, kraj: { lato: 0.6, zima: 0.25 }, dniObozu: [7, 11], sparingi: { lato: [4, 7], zima: [6, 8] }, grupa: 34, testy: "pelne", widzowie: [0, 800], transmisja: 0.75 },
  { nazwa: "2. Liga", zawodowy: true, treningiTydz: 8, dwaTreningi: true, zagr: { lato: 0.05, zima: 0.32 }, kraj: { lato: 0.6, zima: 0.5 }, dniObozu: [5, 9], sparingi: { lato: [4, 7], zima: [6, 9] }, grupa: 30, testy: "rozszerzone", widzowie: [0, 400], transmisja: 0.5 },
  { nazwa: "III liga", zawodowy: false, treningiTydz: 6, dwaTreningi: true, zagr: { lato: 0.01, zima: 0.07 }, kraj: { lato: 0.38, zima: 0.42 }, dniObozu: [3, 7], sparingi: { lato: [4, 6], zima: [6, 9] }, grupa: 28, testy: "rozszerzone", widzowie: [20, 300], transmisja: 0.3 },
  { nazwa: "IV liga", zawodowy: false, treningiTydz: 4, dwaTreningi: false, zagr: { lato: 0, zima: 0.005 }, kraj: { lato: 0.18, zima: 0.22 }, dniObozu: [2, 4], sparingi: { lato: [3, 5], zima: [5, 8] }, grupa: 25, testy: "podstawowe", widzowie: [20, 200], transmisja: 0.15 },
  { nazwa: "klasa okręgowa", zawodowy: false, treningiTydz: 3, dwaTreningi: false, zagr: { lato: 0, zima: 0 }, kraj: { lato: 0.08, zima: 0.1 }, dniObozu: [1, 3], sparingi: { lato: [3, 4], zima: [4, 7] }, grupa: 22, testy: "proste", widzowie: [10, 150], transmisja: 0.06 },
  { nazwa: "klasa A", zawodowy: false, treningiTydz: 3, dwaTreningi: false, zagr: { lato: 0, zima: 0 }, kraj: { lato: 0.04, zima: 0.04 }, dniObozu: [1, 2], sparingi: { lato: [2, 4], zima: [3, 6] }, grupa: 20, testy: "proste", widzowie: [5, 100], transmisja: 0.03 },
  { nazwa: "klasa B", zawodowy: false, treningiTydz: 2, dwaTreningi: false, zagr: { lato: 0, zima: 0 }, kraj: { lato: 0.02, zima: 0.02 }, dniObozu: [1, 2], sparingi: { lato: [1, 3], zima: [2, 5] }, grupa: 18, testy: "proste", widzowie: [0, 60], transmisja: 0.01 },
  { nazwa: "klasa C", zawodowy: false, treningiTydz: 2, dwaTreningi: false, zagr: { lato: 0, zima: 0 }, kraj: { lato: 0.01, zima: 0.01 }, dniObozu: [1, 1], sparingi: { lato: [1, 2], zima: [1, 4] }, grupa: 16, testy: "proste", widzowie: [0, 40], transmisja: 0 },
];
export const profil = (poziom: number): ProfilSzczebla => PROFILE[Math.min(PROFILE.length - 1, Math.max(0, poziom - 1))];

/** Plan obciążeń wybrany przez trenera (decyzja gracza). */
export type Obciazenie = "lekkie" | "umiarkowane" | "wysokie";
export const OBCIAZENIA: Record<Obciazenie, { nazwa: string; opis: string; kondycja: number; rozwoj: number; uraz: number; morale: number }> = {
  lekkie: { nazwa: "Lekkie", opis: "Mniej biegania, więcej piłki — świeżość i dobre humory, ale kondycja na start rundy niższa.", kondycja: 0.75, rozwoj: 0.85, uraz: 0.6, morale: 0.15 },
  umiarkowane: { nazwa: "Zrównoważone", opis: "Klasyczny plan: bloki siły i wytrzymałości, potem szybkość i taktyka.", kondycja: 1, rozwoj: 1, uraz: 1, morale: 0 },
  wysokie: { nazwa: "Wysokie", opis: "„Zbieranie paliwa na rundę” — najlepsza kondycja, ale ryzyko przeciążeń i urazów mięśniowych, narzekania w szatni.", kondycja: 1.3, rozwoj: 1.12, uraz: 1.9, morale: -0.2 },
};
