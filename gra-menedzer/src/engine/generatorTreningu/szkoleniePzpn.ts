// Szkolenie dzieci i młodzieży wg modelu PZPN (kategorie wiekowe, formy gry, akcenty treningowe, wymagane licencje
// trenerskie) i zasad UEFA Grassroots. Dane do centrum treningowego (akademia klubu) i metodyki treningu juniorów.
// Kategorie i formy gry: regulaminy rozgrywek młodzieżowych PZPN/ZPN (Żak 5 na 5, Orlik 7 na 7, Młodzik 9 na 9,
// od Trampkarza 11 na 11); etapy szkolenia i akcenty: Program Szkolenia PZPN / Narodowy Model Gry; licencje: Konwencja
// Trenerska UEFA (Grassroots C, B, A, Pro, Elite Youth A), certyfikacja szkółek PZPN (brązowy, srebrny, złoty, platynowy).
import type { StanGry, Zawodnik } from "../types";
import type { KluczUm } from "../umiejetnosci";
import { poziomAkad as poziomAkademii } from "../generatorTalentow/roczniki"; // ten sam wzór co sezon.poziomAkademii — bez importu sezon.ts (akademia importuje ten moduł; unika cyklu)

export interface EtapPzpn {
  kat: string;               // nazwa kategorii
  wiek: [number, number];    // przedział wieku (lata w danym roku)
  gra: string;               // forma gry w rozgrywkach
  etap: string;              // etap szkolenia
  akcenty: string[];         // akcenty treningowe
  um: KluczUm[];             // umiejętności priorytetowe
  licencja: string;          // minimalne kwalifikacje trenera grupy
  treningi: string;          // typowa liczba zajęć w tygodniu
}

export const ETAPY_PZPN: EtapPzpn[] = [
  { kat: "Skrzaty", wiek: [5, 7], gra: "małe gry 3 na 3 – 4 na 4 na mini boiskach", etap: "zabawa z piłką", treningi: "2 × 45–60 min",
    akcenty: ["zabawy ruchowe i koordynacja", "jak najwięcej kontaktów z piłką", "radość z gry, bez wyników i tabel"], um: ["dryb", "przyj", "zwin", "rown"], licencja: "UEFA Grassroots C" },
  { kat: "Żaki", wiek: [8, 9], gra: "5 na 5 (4 + bramkarz)", etap: "nauczanie podstaw", treningi: "2–3 × 60–75 min",
    akcenty: ["prowadzenie piłki i zwody", "przyjęcie i podanie obiema nogami", "gry 1 na 1 i 2 na 2"], um: ["dryb", "przyj", "podK", "slabN"], licencja: "UEFA Grassroots C" },
  { kat: "Orliki", wiek: [10, 11], gra: "7 na 7 (6 + bramkarz)", etap: "nauczanie podstaw", treningi: "3 × 75–90 min",
    akcenty: ["technika w ruchu i pod presją", "podstawy współpracy w małych grupach", "strzał i gra głową — nauka"], um: ["tech", "podK", "wyk", "dec"], licencja: "UEFA Grassroots C / UEFA B" },
  { kat: "Młodziki", wiek: [12, 13], gra: "9 na 9 (8 + bramkarz)", etap: "rozwój — „złoty wiek motoryczny”", treningi: "3–4 × 90 min",
    akcenty: ["szybkość i koordynacja (najlepszy wiek na naukę techniki)", "zasady gry w ataku i obronie", "pierwsze zadania taktyczne"], um: ["szyb", "przysp", "dec", "bezP", "ust"], licencja: "UEFA B" },
  { kat: "Trampkarze", wiek: [14, 15], gra: "11 na 11", etap: "rozwój — gra na pełnym boisku", treningi: "4 × 90 min",
    akcenty: ["taktyka zespołowa wg Narodowego Modelu Gry", "wytrzymałość tlenowa, pierwsze ćwiczenia siłowe z masą ciała", "specjalizacja pozycyjna"], um: ["zesp", "ust", "wytrz", "podD"], licencja: "UEFA B" },
  { kat: "Juniorzy młodsi", wiek: [16, 17], gra: "11 na 11 (CLJ U-17, ligi wojewódzkie)", etap: "doskonalenie", treningi: "4–5 × 90 min",
    akcenty: ["siła i moc (siłownia pod okiem trenera)", "gra pod presją wyniku", "praca indywidualna nad mocnymi stronami"], um: ["sila", "opan", "konc", "wyk"], licencja: "UEFA A / UEFA Elite Youth A (CLJ)" },
  { kat: "Juniorzy starsi", wiek: [18, 19], gra: "11 na 11 (CLJ U-19, ligi wojewódzkie)", etap: "wejście do piłki seniorskiej", treningi: "5–6 jednostek",
    akcenty: ["treningi z pierwszą drużyną i minuty w rezerwach", "przygotowanie mentalne do seniorów", "zarządzanie obciążeniem (szkoła, matura, mecze)"], um: ["dec", "det", "opan", "zesp"], licencja: "UEFA A / UEFA Elite Youth A (CLJ)" },
];

/** Etap szkolenia wg wieku (null = senior). */
export function etapPzpn(wiek: number): EtapPzpn | null {
  return ETAPY_PZPN.find((e) => wiek >= e.wiek[0] && wiek <= e.wiek[1]) ?? null;
}

export const CERTYFIKATY_SZKOLEK = [
  { nazwa: "brązowy", opis: "podstawowe standardy: wykwalifikowani trenerzy, boisko i sprzęt, program zajęć" },
  { nazwa: "srebrny", opis: "więcej grup wiekowych i trenerów z wyższymi licencjami, opieka medyczna" },
  { nazwa: "złoty", opis: "pełna struktura szkolenia, trener koordynator, szkolenie bramkarzy, współpraca ze szkołami" },
  { nazwa: "platynowy", opis: "akademia na najwyższym poziomie: drużyny w CLJ, analiza, psycholog, internat, ścieżka do pierwszej drużyny" },
];

/** Certyfikat szkółki, na jaki stać akademię klubu (z poziomu akademii i szczebla). */
export function certyfikatAkademii(s: StanGry): string {
  const k = s.kluby[s.mojKlub];
  const a = poziomAkademii(k);
  const p = k.poziom;
  const pkt = a + (p <= 2 ? 2 : p <= 4 ? 1 : 0);
  return pkt >= 6 ? "platynowy" : pkt >= 4 ? "złoty" : pkt >= 2 ? "srebrny" : "brązowy";
}

/** Juniorzy klubu pogrupowani wg kategorii PZPN. */
export function juniorzyWgKategorii(s: StanGry): { etap: EtapPzpn; zawodnicy: Zawodnik[] }[] {
  const k = s.kluby[s.mojKlub];
  const ids = [...(k.juniorzy ?? []), ...k.zawodnicy.filter((id) => (s.zawodnicy[id]?.wiek ?? 99) <= 19)];
  const zs = [...new Set(ids)].map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  return ETAPY_PZPN.map((etap) => ({ etap, zawodnicy: zs.filter((z) => z.wiek >= etap.wiek[0] && z.wiek <= etap.wiek[1]) })).filter((x) => x.zawodnicy.length);
}

/** Zasady UEFA Grassroots / PZPN dla dzieci (do UI) — piłka dla wszystkich, gra przed ćwiczeniem. */
export const ZASADY_GRASSROOTS = [
  "Każde dziecko gra — w kategoriach dziecięcych nie prowadzi się oficjalnych tabel, liczy się rozwój, nie wynik.",
  "Małe gry zamiast długich kolejek: jak najwięcej kontaktów z piłką na zajęciach.",
  "Wszechstronność: dzieci grają na różnych pozycjach, specjalizacja dopiero od trampkarzy.",
  "Trening dopasowany do wieku biologicznego, nie tylko metrykalnego — późno dojrzewający dostają czas.",
  "Trener z licencją odpowiednią do kategorii, a w akademii — trener koordynator i trener bramkarzy.",
];
