// Prawdziwe dane reprezentacji Polski (sezon 2026/27, stan na 3.12.2026). Każda pozycja ma źródło w zrodla.md (ten katalog).
// Struktura kadr PZPN, roczniki, selekcjonerzy i sztaby, terminarze i rozegrane mecze, rozgrywki z prawdziwych losowań.
// Przyszłe sezony (od 2027/28) składa kalendarz.ts z cyklu UEFA/FIFA (ten sam rytm co w rzeczywistości).
import type { Kat } from "./typy";

export interface KadraPZPN {
  kat: Kat;
  nazwa: string; // „Polska U-19”
  pelna: string; // „Reprezentacja Polski U-19”
  /** rocznik (najstarszy uprawniony) w sezonie, którego jesień przypada w roku `rJ`; A — brak limitu */
  rocznik: (rJ: number) => number | null;
  licencja: "PRO" | "A"; // minimalna licencja trenerska selekcjonera (PZPN: kadry seniorska i U-21–U-19 — UEFA Pro; młodsze — UEFA A + Elite Youth)
  wiekMin: number; // najmłodszy wiek, w którym w grze można powołać zawodnika do kadry
  kadra: number; // liczba powołanych na zgrupowanie (okno)
  meczowa: number; // liczba zawodników w protokole meczowym
  zmiany: number; // zmiany w meczu
  opis: string;
}

/** Rocznik U-X w sezonie Y/Y+1: urodzeni w roku Y+1−X i młodsi (np. 2026/27: U-18 = 2009, U-19 = 2008, U-17 = 2010).
 *  U-21: cykl dwuletni ME U-21 — w eliminacjach startujących w roku C (nieparzysty) grają urodzeni od 1.01.(C−21). */
const rUx = (x: number) => (rJ: number) => rJ + 1 - x;
const rU21 = (rJ: number) => { const c = rJ % 2 === 1 ? rJ : rJ - 1; return c - 21; };

export const KADRY: Record<Kat, KadraPZPN> = {
  A: { kat: "A", nazwa: "Polska", pelna: "Reprezentacja Polski", rocznik: () => null, licencja: "PRO", wiekMin: 17, kadra: 26, meczowa: 23, zmiany: 5,
    opis: "Pierwsza reprezentacja — Liga Narodów, eliminacje EURO i MŚ, turnieje finałowe, mecze towarzyskie w oknach FIFA." },
  U21: { kat: "U21", nazwa: "Polska U-21", pelna: "Młodzieżowa reprezentacja Polski (U-21)", rocznik: rU21, licencja: "PRO", wiekMin: 17, kadra: 24, meczowa: 23, zmiany: 5,
    opis: "„Młodzieżówka” — eliminacje i turniej finałowy ME U-21 (cykl dwuletni), sparingi w oknach FIFA." },
  U20: { kat: "U20", nazwa: "Polska U-20", pelna: "Reprezentacja Polski U-20", rocznik: rUx(20), licencja: "PRO", wiekMin: 17, kadra: 23, meczowa: 23, zmiany: 5,
    opis: "Elite League U-20 (8 federacji) i — po awansie z ME U-19 — mistrzostwa świata U-20." },
  U19: { kat: "U19", nazwa: "Polska U-19", pelna: "Reprezentacja Polski U-19", rocznik: rUx(19), licencja: "PRO", wiekMin: 16, kadra: 20, meczowa: 20, zmiany: 5,
    opis: "Eliminacje ME U-19 (rundy turniejowe w listopadzie i marcu, liga A/B), turniej finałowy latem." },
  U18: { kat: "U18", nazwa: "Polska U-18", pelna: "Reprezentacja Polski U-18", rocznik: rUx(18), licencja: "A", wiekMin: 15, kadra: 22, meczowa: 20, zmiany: 7,
    opis: "Rocznik przejściowy — turnieje towarzyskie i dwumecze, przygotowanie do eliminacji ME U-19." },
  U17: { kat: "U17", nazwa: "Polska U-17", pelna: "Reprezentacja Polski U-17", rocznik: rUx(17), licencja: "A", wiekMin: 14, kadra: 20, meczowa: 20, zmiany: 5,
    opis: "Turniej Syrenki (wrzesień), eliminacje ME U-17 (runda 1 jesienią, runda 2 wiosną), ME U-17 i MŚ U-17." },
  U16: { kat: "U16", nazwa: "Polska U-16", pelna: "Reprezentacja Polski U-16", rocznik: rUx(16), licencja: "A", wiekMin: 14, kadra: 22, meczowa: 20, zmiany: 7,
    opis: "Turnieje towarzyskie (m.in. turnieje rozwojowe UEFA) i dwumecze — pierwsze mecze z orzełkiem na piersi." },
  U15: { kat: "U15", nazwa: "Polska U-15", pelna: "Reprezentacja Polski U-15", rocznik: rUx(15), licencja: "A", wiekMin: 13, kadra: 22, meczowa: 20, zmiany: 7,
    opis: "Najmłodsza kadra centralna — selekcja z kadr wojewódzkich (Unifikacja), konsultacje i dwumecze towarzyskie." },
};

export interface Sztab { selekcjoner: string; sztab: [string, string][]; zrodlo: string }
/** Selekcjonerzy i sztaby — stan z oficjalnych stron PZPN (pzpn.pl → sztab szkoleniowy) i Wikipedii (kadra A, lipiec 2026). */
export const SZTABY: Record<Kat, Sztab> = {
  A: { selekcjoner: "Jan Urban", zrodlo: "wiki-a", sztab: [["asystent selekcjonera", "Kibu Vicuña"], ["asystent", "Marcin Prasoł"], ["asystent", "Grzegorz Staszewski"],
    ["trener bramkarzy", "Andrzej Dawidziuk"], ["trener bramkarzy", "Józef Młynarczyk"], ["trener przygotowania fizycznego", "Cesar Sanjuan-Szklarz"], ["trener przygotowania fizycznego", "Juan Angel Iribarren Morras"],
    ["analityk meczowy", "Hubert Małowiejski"], ["analityk wideo", "Jakub Rejmoniak"], ["lekarz", "Jacek Jaroszewski"], ["fizjoterapeuta", "Paweł Bamber"], ["fizjoterapeuta", "Marcin Bator"],
    ["fizjoterapeuta", "Wojciech Herman"], ["fizjoterapeuta", "Adam Kurek"], ["dyrektor reprezentacji", "Adrian Mierzejewski"], ["kierownik ds. komunikacji", "Tomasz Kozłowski"], ["kierownik logistyki", "Łukasz Gawrjołek"]] },
  U21: { selekcjoner: "Jerzy Brzęczek", zrodlo: "pzpn-u21", sztab: [["asystent selekcjonera", "Dariusz Dudka"], ["asystent selekcjonera", "Michał Siwierski"], ["trener bramkarzy", "Arkadiusz Onyszko"],
    ["analityk", "Jędrzej Łągiewka"], ["trener przygotowania fizycznego", "Mateusz Oszust"], ["lekarz", "Krzysztof Rękawek"], ["fizjoterapeuta", "Dariusz Dalke"], ["fizjoterapeuta", "Patryk Sobczyk"],
    ["fizjoterapeuta", "Bartosz Majocha"], ["kierownik", "Krzysztof Bladocha"], ["kitman", "Michał Sieroń"], ["kucharz", "Paweł Ryckiewicz"], ["rzecznik prasowy", "Szymon Tomasik"]] },
  U20: { selekcjoner: "Miłosz Stępiński", zrodlo: "pzpn-u20", sztab: [["II trener", "Zygmunt Biliński"], ["asystent", "Arkadiusz Miklosik"], ["asystent", "Marcin Broniszewski"], ["analityk", "Łukasz Pachelski"],
    ["trener przygotowania motorycznego", "Paweł Drechsler"], ["trener bramkarzy", "Maciej Palczewski"], ["lekarz", "Adam Zaręba"], ["fizjoterapeuta", "Bartosz Kot"], ["masażysta", "Przemysław Domański"],
    ["kierownik", "Mateusz Wiech"], ["kitman", "Patryk Dittmer"]] },
  U19: { selekcjoner: "Radosław Sobolewski", zrodlo: "pzpn-u19", sztab: [["asystent selekcjonera", "Łukasz Nadolski"], ["trener bramkarzy", "Grzegorz Sandomierski"], ["analityk", "Andrzej Gomołysek"],
    ["trener przygotowania fizycznego", "Daniel Gołębiewski"], ["trener mentalny", "Hubert Trocikowski"], ["lekarz", "Szymon Urban"], ["fizjoterapeuta", "Marcin Dudzik"], ["kierownik", "Karol Maur"]] },
  U18: { selekcjoner: "Łukasz Surma", zrodlo: "pzpn-u18", sztab: [["II trener", "Paweł Kaim"], ["asystent selekcjonera", "Jakub Popielarz"], ["analityk", "Maciej Sikorski"],
    ["trener przygotowania motorycznego", "Wojciech Grzyb"], ["trener bramkarzy", "Aleksander Kozioł"], ["lekarz", "Łukasz Kuligowski"], ["fizjoterapeuta", "Filip Czapla"], ["kierownik", "Mateusz Gołas"]] },
  U17: { selekcjoner: "Rafał Lasocki", zrodlo: "pzpn-u17", sztab: [["II trener", "Grzegorz Żytkiewicz"], ["trener przygotowania motorycznego", "Maciej Listowski"], ["trener bramkarzy", "Jacek Skrzyński"],
    ["analityk", "Bartosz Grzelak"], ["lekarz", "Grzegorz Wyrobiec"], ["fizjoterapeuta", "Błażej Bomba"], ["kierownik", "Antoni Kordos"]] },
  U16: { selekcjoner: "Piotr Klepczarek", zrodlo: "pzpn-u16", sztab: [["II trener", "Jakub Frydrych"], ["trener przygotowania motorycznego", "Piotr Kotlarczyk"], ["trener bramkarzy", "Michał Olczak"],
    ["analityk", "Paweł Ernst"], ["lekarz", "Alexander Okraska"], ["fizjoterapeuta", "Alicja Ibek"], ["kierownik", "Filip Niewidok"]] },
  U15: { selekcjoner: "Piotr Kobierecki", zrodlo: "pzpn-u15", sztab: [["II trener", "Marcin Łazowski"], ["trener bramkarzy", "Mateusz Sławik"], ["trener przygotowania motorycznego", "Piotr Celeban"],
    ["analityk", "Krzysztof Hus"], ["lekarz", "Jarosław Jezierski"], ["fizjoterapeuta", "Jakub Korkiewicz"], ["fizjoterapeuta", "Wojciech Ruszer"], ["kierownik", "Daniel Garnicz-Garnicki"]] },
};
export const PREZES_PZPN = "Cezary Kulesza";

/** Ścieżka szkolenia PZPN poniżej kadr centralnych (realne programy — opis w UI i README). */
export const SCIEZKA_PZPN: [string, string][] = [
  ["Akademia Młodych Orłów", "program PZPN dla dzieci 6–11 lat w ośrodkach w całym kraju — pierwsza styczność z systemem szkolenia związku"],
  ["Kadry wojewódzkie (Unifikacja)", "16 wojewódzkich ZPN prowadzi kadry U-13–U-16 wg jednolitego programu PZPN; z nich trenerzy kadr centralnych wybierają kandydatów"],
  ["Puchar im. Kazimierza Górskiego", "rozgrywki reprezentacji WZPN najmłodszego rocznika — wszystkie 16 województw w turnieju finałowym"],
  ["Puchar im. Kazimierza Deyny", "rozgrywki reprezentacji WZPN starszego rocznika (faza grupowa jesienią, finał latem)"],
  ["Rozgrywki reprezentacji WZPN U-15", "turnieje kadr wojewódzkich U-15 (wrzesień–maj) — ostatni etap przed kadrą centralną"],
  ["Szkoły Mistrzostwa Sportowego", "SMS-y i akademie z certyfikatem PZPN: trening dwa razy dziennie, Centralna Liga Juniorów U-15–U-19"],
  ["Kadry centralne U-15 → A", "konsultacje szkoleniowe, zgrupowania i mecze międzypaństwowe; wyróżniający się przechodzą rocznik po roczniku"],
];

/** Okna międzynarodowe FIFA (mężczyźni, kalendarz 2026–2030) — daty pierwszego i ostatniego dnia zwolnienia zawodnika. */
export const OKNA_FIFA_REALNE: [string, string, string][] = [
  ["2026-09-21", "2026-10-06", "wrzesień/październik 2026 (okno podwójne)"], ["2026-11-09", "2026-11-17", "listopad 2026"], ["2027-03-22", "2027-03-30", "marzec 2027"],
  ["2027-06-07", "2027-06-15", "czerwiec 2027"], ["2027-09-20", "2027-10-05", "wrzesień/październik 2027"], ["2027-11-08", "2027-11-16", "listopad 2027"], ["2028-03-20", "2028-03-28", "marzec 2028"],
];

/** Ranking FIFA (mężczyźni) 18.11.2026: Polska 38. miejsce, 1506,49 pkt. */
export const RANKING_START = { pkt: 1506.49, miejsce: 38, data: "2026-11-18" };

// ——— Rozegrane (realne) i zaplanowane mecze sezonu 2026/27 ———
// [id, kat, data, gospodarz, gość, miejsce, wynik "g:g" lub "" (nierozegrany), faza, strzelcy gosp., strzelcy gości]
export type MeczReal = [string, Kat, string, string, string, string, string, string, string?, string?];
export const MECZE_2026: MeczReal[] = [
  // Liga Narodów UEFA 2026/27 — Dywizja B, grupa 4 (losowanie: luty 2026, Bruksela)
  ["ln1", "A", "2026-09-25", "Polska", "Bośnia i Hercegowina", "Stadion Narodowy, Warszawa", "0:0", "Liga Narodów B4 — 1. kolejka"],
  ["ln2", "A", "2026-09-25", "Szwecja", "Rumunia", "Nationalarenan, Solna", "2:1", "Liga Narodów B4 — 1. kolejka", "Isak, Gyökeres", "Man"],
  ["ln3", "A", "2026-09-28", "Rumunia", "Bośnia i Hercegowina", "Arena Națională, Bukareszt", "2:4", "Liga Narodów B4 — 2. kolejka", "Bîrligea, Cicâldău", "Gigović, Muharemović, Tabaković, Mahmić"],
  ["ln4", "A", "2026-09-28", "Szwecja", "Polska", "Nationalarenan, Solna", "3:1", "Liga Narodów B4 — 2. kolejka", "Nygren, Ayari, Gyökeres", "Szymański"],
  ["ln5", "A", "2026-10-02", "Bośnia i Hercegowina", "Szwecja", "Stadion Bilino Polje, Zenica", "1:1", "Liga Narodów B4 — 3. kolejka", "Alajbegović", "Gyökeres"],
  ["ln6", "A", "2026-10-02", "Polska", "Rumunia", "Stadion Narodowy, Warszawa", "6:0", "Liga Narodów B4 — 3. kolejka", "Lewandowski, Lewandowski, Lewandowski, Zieliński, Bednarek, sam. Ghiță", ""],
  ["ln7", "A", "2026-10-05", "Bośnia i Hercegowina", "Polska", "Stadion Bilino Polje, Zenica", "1:0", "Liga Narodów B4 — 4. kolejka", "Bašić", ""],
  ["ln8", "A", "2026-10-05", "Rumunia", "Szwecja", "Arena Națională, Bukareszt", "0:1", "Liga Narodów B4 — 4. kolejka", "", "Gyökeres"],
  ["ln9", "A", "2026-11-14", "Rumunia", "Polska", "Arena Națională, Bukareszt", "2:1", "Liga Narodów B4 — 5. kolejka", "Cicâldău, Man", "Reguła"],
  ["ln10", "A", "2026-11-14", "Szwecja", "Bośnia i Hercegowina", "Nationalarenan, Solna", "3:2", "Liga Narodów B4 — 5. kolejka", "Svensson, Gyökeres, Gyökeres", "Gigović, Kolašinac"],
  ["ln11", "A", "2026-11-17", "Bośnia i Hercegowina", "Rumunia", "Stadion Bilino Polje, Zenica", "2:1", "Liga Narodów B4 — 6. kolejka", "Tahirović, sam. Bajraktarević", "Bîrligea"],
  ["ln12", "A", "2026-11-17", "Polska", "Szwecja", "Stadion Wrocław, Wrocław", "1:1", "Liga Narodów B4 — 6. kolejka", "Benedyczak", "Larsson"],
  // Eliminacje ME U-21 2027 — grupa E (dwie ostatnie kolejki Polski po starcie gry) + sparingi
  ["u21e9", "U21", "2026-09-30", "Polska", "Szwecja", "Stadion Miejski, Katowice", "3:0", "el. ME U-21, grupa E — 9. kolejka"],
  ["u21e10", "U21", "2026-10-05", "Włochy", "Polska", "Stadio Adriatico, Pescara", "6:2", "el. ME U-21, grupa E — 10. kolejka"],
  ["u21t1", "U21", "2026-11-13", "Polska", "Norwegia", "Pinatar Arena, San Pedro del Pinatar", "2:0", "mecz towarzyski"],
  ["u21t2", "U21", "2026-11-17", "Polska", "Serbia", "Pinatar Arena, San Pedro del Pinatar", "1:0", "mecz towarzyski"],
  // ME U-21 2027 (Serbia i Albania, 16.06–3.07.2027) — grupa A (losowanie 26.11.2026, Belgrad)
  ["u21m1", "U21", "2027-06-16", "Serbia", "Polska", "Stadion Partizana, Belgrad", "", "ME U-21, grupa A — 1. kolejka"],
  ["u21m2", "U21", "2027-06-16", "Anglia", "Francja", "Stadion Dubočica, Leskovac", "", "ME U-21, grupa A — 1. kolejka"],
  ["u21m3", "U21", "2027-06-19", "Serbia", "Anglia", "Stadion Partizana, Belgrad", "", "ME U-21, grupa A — 2. kolejka"],
  ["u21m4", "U21", "2027-06-19", "Polska", "Francja", "Stadion Dubočica, Leskovac", "", "ME U-21, grupa A — 2. kolejka"],
  ["u21m5", "U21", "2027-06-22", "Polska", "Anglia", "Stadion Partizana, Belgrad", "", "ME U-21, grupa A — 3. kolejka"],
  ["u21m6", "U21", "2027-06-22", "Francja", "Serbia", "Stadion Dubočica, Leskovac", "", "ME U-21, grupa A — 3. kolejka"],
  // Elite League U-20 2026/27
  ["u20e1", "U20", "2026-09-26", "Portugalia", "Polska", "Algarve", "1:3", "Elite League U-20"],
  ["u20e2", "U20", "2026-09-29", "Polska", "Czechy", "Estádio da Nora, Albufeira", "2:0", "Elite League U-20"],
  ["u20e3", "U20", "2026-11-13", "Polska", "Niemcy", "Stadion Miejski, Białystok", "1:2", "Elite League U-20", "Bzdyl", "Meyer, da Silva Moreira"],
  ["u20e4", "U20", "2026-11-17", "Rumunia", "Polska", "Stadion Eugena Popescu, Târgoviște", "0:1", "Elite League U-20"],
  ["u20e5", "U20", "2027-03-26", "Polska", "Anglia", "", "", "Elite League U-20"],
  ["u20e6", "U20", "2027-03-30", "Włochy", "Polska", "", "", "Elite League U-20"],
  // Eliminacje ME U-19 2027 — runda 2, liga B, grupa B7 (gospodarz: Polska)
  ["u19r1", "U19", "2026-11-11", "Polska", "Andora", "Przeworsk", "5:0", "el. ME U-19, runda 2 (liga B) — grupa B7", "Szymczak, Burkiewicz, Burkiewicz, Zalewski, Śledziński", ""],
  ["u19r2", "U19", "2026-11-14", "Andora", "Luksemburg", "Leżajsk", "", "el. ME U-19, runda 2 (liga B) — grupa B7"],
  ["u19r3", "U19", "2026-11-17", "Polska", "Luksemburg", "Leżajsk", "2:1", "el. ME U-19, runda 2 (liga B) — grupa B7", "Rostek, Lauryn", "Gomes Rodrigues"],
  // U-17: Turniej Syrenki 2026 + eliminacje ME U-17 2027, runda 1, grupa 9 (St George's Park, Anglia)
  ["u17s1", "U17", "2026-09-25", "Polska", "Czechy", "Stadion Miejski, Grodzisk Mazowiecki", "4:1", "Turniej Syrenki 2026"],
  ["u17s2", "U17", "2026-09-27", "Polska", "Irlandia", "Stadion Miejski, Ząbki", "2:1", "Turniej Syrenki 2026"],
  ["u17s3", "U17", "2026-09-30", "Polska", "Gruzja", "Stadion Miejski, Grodzisk Mazowiecki", "3:1", "Turniej Syrenki 2026"],
  ["u17r1", "U17", "2026-11-11", "Ukraina", "Polska", "St George's Park, Burton upon Trent", "3:2", "el. ME U-17, runda 1 — grupa 9", "", "Leśniak, Bakhno"],
  ["u17r2", "U17", "2026-11-14", "Polska", "Anglia", "St George's Park, Burton upon Trent", "0:2", "el. ME U-17, runda 1 — grupa 9", "", "Blake, Abe"],
  ["u17r3", "U17", "2026-11-14", "Ukraina", "Czarnogóra", "St George's Park, Burton upon Trent", "", "el. ME U-17, runda 1 — grupa 9"],
  ["u17r4", "U17", "2026-11-11", "Anglia", "Czarnogóra", "St George's Park, Burton upon Trent", "", "el. ME U-17, runda 1 — grupa 9"],
  ["u17r5", "U17", "2026-11-17", "Polska", "Czarnogóra", "St George's Park, Burton upon Trent", "6:3", "el. ME U-17, runda 1 — grupa 9", "Madej, Madej, Madej, Stępniewski, Garwoliński, Garwoliński", ""],
  ["u17r6", "U17", "2026-11-17", "Anglia", "Ukraina", "St George's Park, Burton upon Trent", "", "el. ME U-17, runda 1 — grupa 9"],
];

/** Tabela grupy E el. ME U-21 2027 przed startem gry (lipiec 2026): wynik końcowy z Wikipedii minus mecze Polski po 1.07.2026.
 *  [drużyna, M, Z, R, P, bz, bs] */
export const U21_GRUPA_E_START: [string, number, number, number, number, number, number][] = [
  ["Włochy", 9, 8, 0, 1, 26, 5], ["Polska", 8, 8, 0, 0, 23, 2], ["Szwecja", 9, 4, 1, 4, 12, 19], ["Czarnogóra", 10, 3, 3, 4, 13, 16], ["Macedonia Północna", 10, 2, 1, 7, 8, 20], ["Armenia", 10, 0, 1, 9, 5, 25],
];
/** ME U-21 2027 — grupy turnieju finałowego (losowanie 26.11.2026, Sava Centar, Belgrad). */
export const ME_U21_2027_GRUPY: [string, string[]][] = [
  ["A", ["Serbia", "Polska", "Anglia", "Francja"]], ["B", ["Albania", "Hiszpania", "Włochy", "Finlandia"]],
  ["C", ["Czechy", "Portugalia", "Grecja", "Chorwacja"]], ["D", ["Norwegia", "Belgia", "Niemcy", "Holandia"]],
];
/** Elite League U-20 2026/27 — uczestnicy (8 federacji, każdy z każdym, wrzesień–marzec). */
export const ELITE_LEAGUE_U20: string[] = ["Polska", "Niemcy", "Anglia", "Włochy", "Portugalia", "Czechy", "Rumunia", "Szwajcaria"];
/** Losowanie eliminacji EURO 2028 — 6.12.2026, Belfast. Koszyki wg UEFA (pozycje z Ligi Narodów 2026/27). */
export const EURO2028_KOSZYKI: string[][] = [
  ["Francja", "Hiszpania", "Anglia", "Norwegia", "Portugalia", "Holandia", "Niemcy", "Belgia", "Grecja", "Włochy", "Dania", "Chorwacja"],
  ["Walia", "Serbia", "Turcja", "Czechy", "Szwajcaria", "Szwecja", "Austria", "Irlandia Północna", "Słowenia", "Bośnia i Hercegowina", "Węgry", "Irlandia"],
  ["Ukraina", "Szkocja", "Kosowo", "Polska", "Izrael", "Rumunia", "Gruzja", "Macedonia Północna", "Czarnogóra", "Albania", "Islandia", "Słowacja"],
  ["Estonia", "Białoruś", "Wyspy Owcze", "Cypr", "Finlandia", "Mołdawia", "Armenia", "Bułgaria", "Kazachstan", "Luksemburg", "Łotwa", "San Marino"],
  ["Malta", "Azerbejdżan", "Litwa", "Andora", "Gibraltar", "Liechtenstein"],
];
/** Ćwierćfinaliści Ligi Narodów 2026/27 (losowani do grup czterozespołowych A–F) i gospodarze EURO 2028 (rozdzieleni w losowaniu). */
export const LN_CWIERCFINALISCI = ["Hiszpania", "Francja", "Norwegia", "Anglia", "Holandia", "Portugalia", "Belgia", "Niemcy"];
/** Uczestnicy baraży o awans/utrzymanie LN 2026/27 (marzec 2027) — A/B: DEN, CRO, WAL, SRB, SVN, BIH, HUN, IRL; B/C: MKD, GEO, ISR, ROU, BLR, CYP, FRO, EST.
 *  Źródło: en.wikipedia.org/wiki/2026–27_UEFA_Nations_League_promotion/relegation_play-offs (pobrane 3.12.2026). */
export const LN_BARAZE_2027 = ["Dania", "Chorwacja", "Walia", "Serbia", "Słowenia", "Bośnia i Hercegowina", "Węgry", "Irlandia",
  "Macedonia Północna", "Gruzja", "Izrael", "Rumunia", "Białoruś", "Cypr", "Wyspy Owcze", "Estonia"];
export const GOSPODARZE_EURO2028 = ["Anglia", "Szkocja", "Walia", "Irlandia"];
/** Terminy kolejek eliminacji EURO 2028 (UEFA): 1–2 marzec, 3–4 czerwiec, 5–8 wrzesień/październik, 9–10 listopad 2027. */
export const EURO2028_TERMINY = ["2027-03-26", "2027-03-29", "2027-06-11", "2027-06-14", "2027-09-24", "2027-09-27", "2027-10-01", "2027-10-04", "2027-11-12", "2027-11-15"];
