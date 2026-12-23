// Trenerzy klubów (pierwsi szkoleniowcy). REALNI, AKTUALNI trenerzy tylko od Ekstraklasy do II ligi (poziom 1–3),
// z historią kariery. Od III ligi do klasy B (we wszystkich województwach) silnik zawsze dobiera wiarygodnego,
// wygenerowanego szkoleniowca z własną historią — w tym pliku NIE MA (i nie może być) prawdziwych trenerów klubów
// III ligi i niżej (zasada „generowani ludzie od III ligi w dół”; test: scripts/osoby-generowane). Źródła realnych danych: Wikipedia, 90minut.pl, Transfermarkt, strony klubów.
import { zajetaWSwiecie, zajmijWSwiecie } from "../engine/osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../engine/osobyGenerowane/unikalnosc";
import { losInt, wybierz } from "../engine/losuj";
import type { Klub, KontraktTyp, StanGry } from "../engine/types";
import { IMIONA, MIANA, MIEJSCOWOSCI, NAZWISKA } from "./nazwy";
import { NARODOWOSCI } from "./narodowosci";
import { bezImiennika, imiennikRealnej } from "../engine/osobyGenerowane/bariera"; // moduł-liść bez importów (bez cyklu z realne.ts)
import { notujZmianeTrenera, type ZmianaTreneraK } from "../engine/kronikaSwiata/stan"; // łatka 1.13: kronika żywego świata (moduł-liść)
import { haszDna, kluczDna } from "../engine/dna";

/** Narodowość realnych trenerów-cudzoziemców (pozostali realni — Polacy). Znajomość polskiego — szacunek gry. */
const KRAJ_TRENERA: Record<string, { kraj: string; polski: number }> = {
  Frederiksen: { kraj: "Dania", polski: 10 }, "Gašparík": { kraj: "Słowacja", polski: 45 }, Golem: { kraj: "Chorwacja", polski: 20 },
  "García Junyent": { kraj: "Hiszpania", polski: 5 }, "Vuković": { kraj: "Serbia", polski: 95 }, Carver: { kraj: "Anglia", polski: 3 },
  Lupashko: { kraj: "Ukraina", polski: 60 }, Jarolim: { kraj: "Czechy", polski: 45 }, "Szatałow": { kraj: "Ukraina", polski: 100 }, "Struhár": { kraj: "Słowacja", polski: 70 },
};

// Kontrakt trenera z klubem — te same formy co u piłkarzy (bez importu swiat, by uniknąć cyklu).
function kontraktTypPoziom(poziom: number): KontraktTyp { return poziom <= 3 ? "zawodowy" : poziom <= 6 ? "polprofesjonalny" : "amator"; }
function dlugoscKontraktuTrenera(poziom: number): number { return poziom <= 3 ? losInt(1, 4) : poziom <= 6 ? losInt(1, 3) : losInt(1, 2); }
// Pensja trenera (zł/kolejkę) — skaluje się ze szczeblem.
const PENSJA_TRENERA = [9000, 5000, 2600, 1300, 650, 320, 180, 120, 100]; // poziom 1..9
function pensjaTrenera(poziom: number): number { return PENSJA_TRENERA[Math.max(0, Math.min(8, poziom - 1))]; }

export interface WpisHistorii { klub: string; od: number; do: number | null }
export interface TrenerReal {
  imie: string;
  nazwisko: string;
  od?: number; // sezon (rok) objęcia obecnego klubu
  odMiesiac?: string;
  licencja?: "C" | "B" | "A" | "PRO";
  historia?: WpisHistorii[]; // wcześniejsze kluby, najnowsze pierwsze
  kraj?: string; // narodowość (brak = Polska)
}

// Realni trenerzy — klucz = dokładna nazwa klubu (jak w danych ścieżki). Uzupełniane z badań sieciowych.
// (na starcie częściowo puste — wypełniane partiami po weryfikacji; brak wpisu = trener generowany)
export const TRENERZY: Record<string, TrenerReal> = {
  // === EKSTRAKLASA 2026/27 (stan ~listopad 2026; źródła: WebSearch — flashscore/soccerway/meczyki/kluby) ===
  "Lech Poznań": { imie: "Niels", nazwisko: "Frederiksen", od: 2024, odMiesiac: "maj", licencja: "PRO", historia: [{ klub: "Brøndby IF", od: 2019, do: 2023 }, { klub: "Reprezentacja Danii U-21", od: 2016, do: 2019 }, { klub: "Esbjerg fB", od: 2015, do: 2016 }, { klub: "FC Vestsjælland", od: 2011, do: 2014 }] },
  "Legia Warszawa": { imie: "Marek", nazwisko: "Papszun", od: 2025, odMiesiac: "grudzień", licencja: "PRO", historia: [{ klub: "Raków Częstochowa", od: 2016, do: 2023 }, { klub: "ŁKS Łódź", od: 2015, do: 2016 }, { klub: "Puszcza Niepołomice", od: 2013, do: 2015 }, { klub: "Pogoń Siedlce", od: 2011, do: 2013 }] },
  "Górnik Zabrze": { imie: "Michal", nazwisko: "Gašparík", od: 2025, odMiesiac: "czerwiec", licencja: "PRO", historia: [{ klub: "Spartak Trnawa", od: 2021, do: 2025 }, { klub: "ViOn Zlaté Moravce", od: 2019, do: 2020 }, { klub: "Reprezentacja Słowacji U-18/U-19", od: 2017, do: 2019 }] },
  "Śląsk Wrocław": { imie:  "Toni", nazwisko:  "Golem", od:  2026, odMiesiac:  "listopad"},
  "Wisła Płock": { imie: "Adam", nazwisko: "Majewski", od: 2026, odMiesiac: "czerwiec", licencja: "PRO", historia: [{ klub: "Reprezentacja Polski U-19/U-20", od: 2022, do: 2026 }, { klub: "Wisła Płock (asystent)", od: 2019, do: 2021 }] },
  "Jagiellonia Białystok": { imie:  "Adrian", nazwisko:  "Siemieniec", od:  2023, odMiesiac:  "kwiecień"},
  "Pogoń Szczecin": { imie: "Óscar", nazwisko: "García Junyent", od: 2026, odMiesiac: "czerwiec", licencja: "PRO", historia: [{ klub: "AFC Ajax (asystent)", od: 2024, do: 2026 }, { klub: "Celta Vigo", od: 2021, do: 2022 }, { klub: "Stade Reims", od: 2020, do: 2021 }, { klub: "AS Saint-Étienne", od: 2017, do: 2018 }, { klub: "Red Bull Salzburg", od: 2015, do: 2017 }] },
  "Cracovia": { imie: "Aleksandar", nazwisko: "Vuković", od: 2026, odMiesiac: "listopad", licencja: "PRO", historia: [{ klub: "Widzew Łódź", od: 2026, do: 2026 }, { klub: "Al-Tai", od: 2022, do: 2023 }, { klub: "Legia Warszawa", od: 2019, do: 2021 }] },
  "Korona Kielce": { imie: "Robert", nazwisko: "Kolendowicz", od: 2026, odMiesiac: "listopad", licencja: "PRO", historia: [{ klub: "Pogoń Szczecin", od: 2024, do: 2025 }, { klub: "Legia Warszawa II", od: 2021, do: 2023 }, { klub: "Warta Poznań (asystent)", od: 2019, do: 2020 }] },
  "Motor Lublin": { imie: "Mariusz", nazwisko: "Misiura", od: 2026, odMiesiac: "lato", licencja: "PRO", historia: [{ klub: "Wisła Płock", od: 2025, do: 2026 }, { klub: "Stal Rzeszów", od: 2023, do: 2024 }, { klub: "Resovia", od: 2021, do: 2022 }, { klub: "GKS Tychy", od: 2019, do: 2020 }] },
  "Widzew Łódź": { imie:  "Mateusz", nazwisko:  "Stolarski", od:  2026, odMiesiac:  "wrzesień"},
  "Zagłębie Lubin": { imie:  "Leszek", nazwisko:  "Ojrzyński", od:  2025, odMiesiac:  "marzec"},
  "GKS Katowice": { imie: "Rafał", nazwisko: "Górak", od: 2019, odMiesiac: "lato", licencja: "PRO", historia: [{ klub: "GKS Katowice (akademia/asystent)", od: 2016, do: 2019 }] },
  "Piast Gliwice": { imie:  "Daniel", nazwisko:  "Myśliwiec", od:  2025, odMiesiac:  "październik"},
  "Radomiak Radom": { imie: "John", nazwisko: "Carver", od: 2026, odMiesiac: "wrzesień", licencja: "PRO", historia: [{ klub: "Omonia Nikozja", od: 2016, do: 2016 }, { klub: "Newcastle United", od: 2015, do: 2015 }, { klub: "Toronto FC", od: 2011, do: 2013 }] },
  "Raków Częstochowa": { imie:  "Dawid", nazwisko:  "Szwarga", od:  2026, odMiesiac:  "październik", licencja:  "PRO", historia:  [{klub:  "GKS Katowice (asystent)", od:  2026, do:  2026}, {klub:  "Arka Gdynia", od:  2024, do:  2026}, {klub:  "Raków Częstochowa (asystent)", od:  2024, do:  2024}, {klub:  "Raków Częstochowa", od:  2023, do:  2024}, {klub:  "Raków Częstochowa (asystent)", od:  2021, do:  2023}, {klub:  "GKS Katowice (asystent)", od:  2018, do:  2021}]},
  "Wieczysta Kraków": { imie: "Jacek", nazwisko: "Zieliński", od: 2026, odMiesiac: "listopad", licencja: "PRO", historia: [{ klub: "Korona Kielce", od: 2024, do: 2026 }, { klub: "Cracovia", od: 2021, do: 2023 }, { klub: "Zagłębie Sosnowiec", od: 2018, do: 2019 }, { klub: "Pogoń Szczecin", od: 2013, do: 2015 }] },

  // === I LIGA (Betclic 1. Liga) 2026/27 (stan ~listopad 2026; źródła: WebSearch — część dat orientacyjna) ===
  "Lechia Gdańsk": { imie: "Vladyslav", nazwisko: "Lupashko", od: 2026, odMiesiac: "lipiec", licencja: "PRO", historia: [{ klub: "Rukh Lwów", od: 2022, do: 2026 }] },
  "Arka Gdynia": { imie:  "Tomasz", nazwisko:  "Grzegorczyk", od:  2026, odMiesiac:  "wrzesień", licencja:  "PRO", historia:  [{klub:  "Pogoń Szczecin (tymczasowo)", od:  2025, do:  2025}, {klub:  "Pogoń Szczecin (asystent)", od:  2025, do:  2025}, {klub:  "Arka Gdynia (tymczasowo)", od:  2024, do:  2024}, {klub:  "Arka Gdynia (asystent)", od:  2023, do:  2024}, {klub:  "Górnik Polkowice", od:  2022, do:  2023}, {klub:  "Resovia", od:  2022, do:  2022}, {klub:  "Olimpia Elbląg", od:  2021, do:  2022}, {klub:  "Błękitni Stargard", od:  2020, do:  2021}, {klub:  "TSG Neustrelitz", od:  2018, do:  2020}, {klub:  "Torgelower FC Greif", od:  2013, do:  2018}]},
  "Bruk-Bet Termalica Nieciecza": { imie: "Marcin", nazwisko: "Brosz", od: 2024, licencja: "PRO", historia: [{ klub: "GKS Tychy", od: 2022, do: 2023 }, { klub: "Górnik Zabrze", od: 2016, do: 2020 }] },
  "Chrobry Głogów": { imie:  "Łukasz", nazwisko:  "Becella", od:  2024, odMiesiac:  "listopad"},
  "ŁKS Łódź": { imie:  "Grzegorz", nazwisko:  "Szoka", od:  2025, odMiesiac:  "listopad"},
  "Miedź Legnica": { imie: "Dawid", nazwisko: "Kroczek", od: 2026, odMiesiac: "wrzesień", licencja: "PRO", historia: [{ klub: "Raków Częstochowa", od: 2026, do: 2026 }, { klub: "Miedź Legnica (asystent)", od: 2025, do: 2026 }] },
  "Odra Opole": { imie: "Piotr", nazwisko: "Plewnia", od: 2026, odMiesiac: "październik", licencja: "A", historia: [{ klub: "Odra Opole (rezerwy/p.o.)", od: 2026, do: 2026 }] },
  "Podbeskidzie Bielsko-Biała": { imie: "Marcin", nazwisko: "Włodarski", od: 2025, odMiesiac: "listopad", licencja: "PRO", historia: [] },
  "Pogoń Grodzisk Mazowiecki": { imie: "Tomasz", nazwisko: "Kafarski", od: 2026, licencja: "PRO", historia: [{ klub: "Chojniczanka Chojnice", od: 2021, do: 2023 }] },
  "Polonia Bytom": { imie: "Konrad", nazwisko: "Gerega", od: 2026, odMiesiac: "czerwiec", licencja: "PRO", historia: [{ klub: "ŁKS Łódź II", od: 2024, do: 2026 }, { klub: "Skra Częstochowa", od: 2022, do: 2024 }] },
  "Polonia Warszawa": { imie:  "Piotr", nazwisko:  "Stokowiec", od:  2026, odMiesiac:  "czerwiec", licencja:  "PRO", historia:  [{klub:  "Pogoń Grodzisk Mazowiecki", od:  2025, do:  2026}, {klub:  "ŁKS Łódź", od:  2023, do:  2024}, {klub:  "Zagłębie Lubin", od:  2021, do:  2022}, {klub:  "Lechia Gdańsk", od:  2018, do:  2021}, {klub:  "Zagłębie Lubin", od:  2014, do:  2017}, {klub:  "Jagiellonia Białystok", od:  2013, do:  2014}, {klub:  "Polonia Warszawa", od:  2012, do:  2013}, {klub:  "Polonia Warszawa (asystent)", od:  2010, do:  2011}, {klub:  "Widzew Łódź (asystent)", od:  2007, do:  2010}, {klub:  "Wigry Suwałki", od:  2006, do:  2007}]},
  "Puszcza Niepołomice": { imie:  "Tomasz", nazwisko:  "Tułacz", od:  2015, odMiesiac:  "sierpień"},
  "Ruch Chorzów": { imie: "Waldemar", nazwisko: "Fornalik", od: 2025, odMiesiac: "sierpień", licencja: "PRO", historia: [{ klub: "Piast Gliwice", od: 2017, do: 2023 }, { klub: "Ruch Chorzów", od: 2014, do: 2017 }, { klub: "Reprezentacja Polski", od: 2012, do: 2013 }] },
  "Stal Rzeszów": { imie: "Marek", nazwisko: "Zub", od: 2023, licencja: "PRO", historia: [{ klub: "Sandecja Nowy Sącz", od: 2019, do: 2021 }, { klub: "Podbeskidzie Bielsko-Biała", od: 2017, do: 2018 }] },
  "Unia Skierniewice": { imie:  "Kamil", nazwisko:  "Socha", od:  2023, odMiesiac:  "czerwiec"},
  "Warta Poznań": { imie: "Maciej", nazwisko: "Tokarczyk", od: 2025, licencja: "PRO", historia: [] },

  // === II LIGA (Betclic 2. Liga) 2026/27 — potwierdzeni (pewność ≥ średnia); część dat orientacyjna ===
  "Górnik Łęczna": { imie: "Jurij", nazwisko: "Szatałow", od: 2025, historia: [] },
  "Znicz Pruszków": { imie:  "Łukasz", nazwisko:  "Smolarow", od:  2026, odMiesiac:  "marzec", licencja:  "A", historia:  [{klub:  "ŁKS Łódź (asystent)", od:  2023, do:  2024}, {klub:  "Zagłębie Lubin (asystent)", od:  2021, do:  2022}, {klub:  "Lechia Gdańsk (asystent)", od:  2018, do:  2021}, {klub:  "Zagłębie Lubin (asystent)", od:  2014, do:  2017}, {klub:  "Jagiellonia Białystok (asystent)", od:  2013, do:  2014}, {klub:  "Polonia Warszawa (asystent)", od:  2012, do:  2013}]},
  "Rekord Bielsko-Biała": { imie:  "Artur", nazwisko:  "Kosznicki", od:  2026, odMiesiac:  "listopad", licencja:  "A", historia:  [{klub:  "Olimpia Grudziądz", od:  2024, do:  2026}]},
  "Sandecja Nowy Sącz": { imie:  "Ireneusz", nazwisko:  "Mamrot", od:  2026, odMiesiac:  "październik", licencja:  "PRO", historia:  [{klub:  "Stal Mielec", od:  2025, do:  2026}, {klub:  "Miedź Legnica", od:  2024, do:  2025}, {klub:  "Górnik Łęczna", od:  2023, do:  2023}, {klub:  "Jagiellonia Białystok", od:  2021, do:  2021}, {klub:  "ŁKS Łódź", od:  2021, do:  2021}, {klub:  "Arka Gdynia", od:  2020, do:  2020}, {klub:  "Jagiellonia Białystok", od:  2017, do:  2019}, {klub:  "Chrobry Głogów", od:  2010, do:  2017}]},
  "Zawisza Bydgoszcz": { imie: "Adrian", nazwisko: "Stawski", od: 2024, odMiesiac: "czerwiec", historia: [] },
  "Hutnik Kraków": { imie: "Krzysztof", nazwisko: "Świątek", od: 2025, historia: [] },
  "Świt Szczecin": { imie:  "Przemysław", nazwisko:  "Cecherz", od:  2026, odMiesiac:  "sierpień", licencja:  "PRO", historia:  [{klub:  "Stal Stalowa Wola", od:  2026, do:  2026}, {klub:  "Wieczysta Kraków", od:  2025, do:  2025}, {klub:  "Star Starachowice", od:  2024, do:  2025}, {klub:  "Vineta Wolin", od:  2023, do:  2024}, {klub:  "Wieczysta Kraków", od:  2019, do:  2021}, {klub:  "Chojniczanka Chojnice", od:  2018, do:  2018}, {klub:  "KSZO 1929 Ostrowiec Świętokrzyski", od:  2017, do:  2018}, {klub:  "Widzew Łódź", od:  2016, do:  2017}, {klub:  "Raków Częstochowa", od:  2015, do:  2016}, {klub:  "Kolejarz Stróże", od:  2011, do:  2014}]},
  "Podhale Nowy Targ": { imie: "Tomasz", nazwisko: "Kuźma", od: 2024, historia: [] },
  // Od III ligi w dół (do klasy B, oba województwa) — trenerzy GENEROWANI z generowaną historią (decyzja właściciela).
  // === uzupełnienia E–II liga (stan 28.11.2026) ===
  "Wisła Kraków": { imie:  "Mariusz", nazwisko:  "Jop", od:  2024, odMiesiac:  "wrzesień", licencja:  "PRO", historia:  [{klub:  "Wisła Kraków (asystent)", od:  2023, do:  2024}, {klub:  "Wisła Kraków (tymczasowo)", od:  2023, do:  2023}, {klub:  "Wisła II Kraków", od:  2023, do:  2023}, {klub:  "Jagiellonia Białystok (asystent)", od:  2022, do:  2023}, {klub:  "Reprezentacja Polski U-21 (asystent)", od:  2020, do:  2022}, {klub:  "Wisła II Kraków", od:  2019, do:  2020}, {klub:  "Wisła Kraków (asystent)", od:  2018, do:  2020}, {klub:  "Wisła Kraków U-19", od:  2016, do:  2018}]},
  "Pogoń Siedlce": { imie:  "Adam", nazwisko:  "Nocoń", od:  2024, odMiesiac:  "październik", licencja:  "PRO", historia:  [{klub:  "Odra Opole", od:  2022, do:  2024}, {klub:  "Górnik Zabrze U-19", od:  2022, do:  2022}, {klub:  "Chojniczanka Chojnice", od:  2020, do:  2021}, {klub:  "Olimpia Elbląg", od:  2018, do:  2020}, {klub:  "Podbeskidzie Bielsko-Biała", od:  2017, do:  2018}, {klub:  "BKS Stal Bielsko-Biała", od:  2017, do:  2017}, {klub:  "Ruch Zdzieszowice", od:  2015, do:  2017}, {klub:  "Nadwiślan Góra", od:  2012, do:  2015}, {klub:  "GKS Tychy", od:  2010, do:  2011}]},
  "Stal Mielec": { imie:  "Damian", nazwisko:  "Skiba", od:  2026, odMiesiac:  "lipiec", licencja:  "PRO"},
  "GKS Tychy": { imie:  "René", nazwisko:  "Poms", od:  2026, odMiesiac:  "marzec", licencja:  "PRO", historia:  [{klub:  "Grazer AK", od:  2024, do:  2025}, {klub:  "PAS Janina", od:  2024, do:  2024}, {klub:  "DSV Leoben", od:  2023, do:  2024}, {klub:  "NK Osijek", od:  2022, do:  2023}, {klub:  "SC Bruck/Mur", od:  2016, do:  2016}, {klub:  "Wolfsberger AC II", od:  2012, do:  2013}, {klub:  "SC Bruck/Mur", od:  2007, do:  2011}], kraj:  "Austria"},
  "Olimpia Grudziądz": { imie:  "Dawid", nazwisko:  "Pędziałek", od:  2026, odMiesiac:  "czerwiec", licencja:  "A", historia:  [{klub:  "ŁKS Łódź (asystent)", od:  2024, do:  2025}, {klub:  "GKS Jastrzębie", od:  2023, do:  2024}]},
  "Lechia Zielona Góra": { imie:  "Sebastian", nazwisko:  "Mordal", od:  2024, odMiesiac:  "lipiec", licencja:  "A", historia:  [{klub:  "Śląsk Wrocław U-17", od:  2023, do:  2024}, {klub:  "Śląsk Wrocław U-15 (asystent)", od:  2021, do:  2023}]},
  "Chojniczanka Chojnice": { imie:  "Marek", nazwisko:  "Brzozowski", od:  2025, odMiesiac:  "wrzesień", licencja:  "A", historia:  [{klub:  "Pogoń Siedlce", od:  2023, do:  2024}, {klub:  "Escola Varsovia (młodzież)", od:  2016, do:  2023}, {klub:  "Wisła II Płock", od:  2014, do:  2016}, {klub:  "Świt Nowy Dwór Mazowiecki", od:  2013, do:  2014}]},
  "Stal Stalowa Wola": { imie:  "Mariusz", nazwisko:  "Arczewski", od:  2026, odMiesiac:  "wrzesień", licencja:  "A", historia:  [{klub:  "Stal Stalowa Wola (asystent)", od:  2026, do:  2026}, {klub:  "Moravia Morawica", od:  2025, do:  2026}]},
  "Avia Świdnik": { imie:  "Wojciech", nazwisko:  "Szacoń", od:  2024, odMiesiac:  "wrzesień", licencja:  "A", historia:  [{klub:  "Avia Świdnik (asystent)", od:  2020, do:  2024}, {klub:  "Gryf Gmina Zamość", od:  2019, do:  2020}]},
  "Legia II Warszawa": { imie:  "Marcin", nazwisko:  "Matysiak", od:  2026, odMiesiac:  "czerwiec", licencja:  "PRO", historia:  [{klub:  "Znicz Pruszków", od:  2025, do:  2025}, {klub:  "ŁKS Łódź (asystent)", od:  2025, do:  2025}, {klub:  "ŁKS Łódź", od:  2024, do:  2024}, {klub:  "ŁKS Łódź (asystent)", od:  2023, do:  2024}, {klub:  "ŁKS Łódź II", od:  2020, do:  2023}, {klub:  "Warta Sieradz (asystent)", od:  2017, do:  2018}]},
  "Sokół Kleczew": { imie:  "Krzysztof", nazwisko:  "Urtnowski", od:  2026, odMiesiac:  "październik", licencja:  "A", historia:  [{klub:  "Sandecja Nowy Sącz (asystent)", od:  2026, do:  2026}, {klub:  "Wda Świecie", od:  2024, do:  2026}]},
  "Śląsk II Wrocław": { imie:  "Michał", nazwisko:  "Hetel", od:  2024, odMiesiac:  "grudzień", licencja:  "A", historia:  [{klub:  "Śląsk Wrocław (tymczasowo, z M. Dymkowskim)", od:  2024, do:  2024}, {klub:  "Śląsk II Wrocław", od:  2023, do:  2024}]},
  "Resovia": { imie:  "Dariusz", nazwisko:  "Kantor", od:  2026, odMiesiac:  "wrzesień", licencja:  "A", historia:  [{klub:  "Stal Stalowa Wola", od:  2026, do:  2026}, {klub:  "Siarka Tarnobrzeg", od:  2023, do:  2025}, {klub:  "Wisłoka Dębica", od:  2019, do:  2022}]},
};

/** Licencja UEFA właściwa dla szczebla (realia PZPN: im wyżej, tym wyższy wymóg). */
function licencjaDlaPoziomu(poziom: number): "C" | "B" | "A" | "PRO" {
  if (poziom <= 2) return "PRO"; // Ekstraklasa, I liga — wymóg UEFA Pro
  if (poziom === 3) return "A"; // II liga — UEFA A (Pro przy wyższych wymaganiach)
  if (poziom <= 5) return "A"; // III–IV liga — UEFA A
  if (poziom <= 7) return "B"; // V liga, klasa okręgowa — UEFA B
  return "C"; // klasa A/B — UEFA C / amator
}

/** Krótka, wiarygodna historia wygenerowanego trenera (kluby „z niższych półek", najnowsze pierwsze). */
function generujHistorie(aktObjecie: number, poziom: number): WpisHistorii[] {
  const ile = poziom <= 3 ? losInt(2, 4) : poziom <= 6 ? losInt(1, 3) : losInt(0, 2);
  const out: WpisHistorii[] = [];
  let koniec = aktObjecie; // praca kończyła się, gdy zaczynała następna
  for (let i = 0; i < ile; i++) {
    const dlugosc = losInt(1, 4);
    const od = koniec - dlugosc;
    out.push({ klub: `${wybierz(MIANA)} ${wybierz(MIEJSCOWOSCI)}`, od, do: koniec });
    koniec = od;
  }
  return out;
}

/** Stare zapisy: kluby od III ligi w dół dostają wygenerowanego trenera zamiast prawdziwego (prawdziwi tylko E → II liga). */
export function trenerzyGenerowaniNizej(s: StanGry): void {
  for (const [id, k] of Object.entries(s.kluby)) if (k.poziom >= 4 && k.trenerReal && id !== s.mojKlub) przypiszTrenera(s, k);
}

/** Przypisuje trenera do klubu: realny jeśli udokumentowany, inaczej wygenerowany (z historią). */
export function przypiszTrenera(s: StanGry, klub: Klub): void {
  const sezon = s.sezon;
  klub.trenerKontraktTyp = kontraktTypPoziom(klub.poziom);
  klub.trenerPensja = pensjaTrenera(klub.poziom);
  // prawdziwi trenerzy tylko Ekstraklasa → II liga (poziom 1–3); od III ligi w dół zawsze wygenerowani (z historią)
  const real = klub.poziom <= 3 ? TRENERZY[klub.nazwa] : undefined;
  if (real) {
    klub.trenerImie = real.imie;
    klub.trenerNazwisko = real.nazwisko;
    klub.trenerOd = real.od ?? sezon - losInt(0, 2);
    klub.trenerReal = true;
    klub.trenerLicencja = real.licencja ?? licencjaDlaPoziomu(klub.poziom);
    klub.trenerHistoria = real.historia ? real.historia.map((h) => ({ ...h })) : [];
    klub.trenerWiek = losInt(38, 62);
    klub.trenerKontraktDo = sezon + dlugoscKontraktuTrenera(klub.poziom);
    const kt = KRAJ_TRENERA[real.nazwisko]; if (kt) { klub.trenerKraj = real.kraj ?? kt.kraj; klub.trenerPolski = kt.polski; } else { delete klub.trenerKraj; delete klub.trenerPolski; }
    return;
  }
  // Wygenerowany szkoleniowiec — wiarygodny, lokalny, z krótką historią.
  // imię i nazwisko unikalne w świecie — DNA trenera wynika z osoby (generatorAkcji/trenerAI: idTrenera), dwaj różni trenerzy nie mogą go dzielić
  // … i nigdy imiennik prawdziwej osoby z danych gry (twarz dziedziczyłaby jej cechy) — osobyGenerowane/bariera
  const zajety = (im: string, na: string) => imiennikRealnej(im, na) || osobaTreneraZajeta(s, im, na, klub.id);
  let proba = 0;
  do { klub.trenerImie = wybierz(IMIONA); klub.trenerNazwisko = wybierz(NAZWISKA); } while (zajety(klub.trenerImie, klub.trenerNazwisko) && ++proba < 30);
  if (zajety(klub.trenerImie, klub.trenerNazwisko)) { const w = wolneImieWSwiecie(s, `trener:${klub.id}:${sezon}`, { imie: klub.trenerImie, nazwisko: klub.trenerNazwisko }); if (w) { klub.trenerImie = w.imie; klub.trenerNazwisko = w.nazwisko; } } // pule wyczerpane — szersze pule gry
  delete klub.trenerKraj; delete klub.trenerPolski;
  zajmijWSwiecie(s, klub.trenerImie, klub.trenerNazwisko);
  // wygenerowany cudzoziemiec — częściej na wyższych szczeblach (wygenerowany, nie realny)
  if (Math.random() < SZANSA_OBCEGO[Math.min(8, klub.poziom - 1)]) {
    let t = generujObcegoTrenera(klub.poziom, sezon), pr = 0;
    while (osobaTreneraZajeta(s, t.imie, t.nazwisko, klub.id) && ++pr < 30) t = generujObcegoTrenera(klub.poziom, sezon);
    zajmijWSwiecie(s, t.imie, t.nazwisko);
    klub.trenerImie = t.imie; klub.trenerNazwisko = t.nazwisko; klub.trenerKraj = t.kraj; klub.trenerPolski = t.polski; klub.trenerWiek = t.wiek;
    klub.trenerReal = false; // wygenerowany (wcześniej zostawała flaga poprzednika — np. po realnym trenerze)
    klub.trenerOd = sezon - losInt(0, 2); klub.trenerHistoria = t.historia; klub.trenerLicencja = licencjaDlaPoziomu(klub.poziom); klub.trenerKontraktDo = sezon + dlugoscKontraktuTrenera(klub.poziom);
    return;
  }
  klub.trenerOd = sezon - losInt(0, 3);
  klub.trenerReal = false;
  klub.trenerLicencja = licencjaDlaPoziomu(klub.poziom);
  klub.trenerHistoria = generujHistorie(klub.trenerOd, klub.poziom);
  klub.trenerWiek = losInt(34, 63);
  klub.trenerKontraktDo = sezon + dlugoscKontraktuTrenera(klub.poziom);
}

const RANGA_LIC = { C: 0, B: 1, A: 2, PRO: 3 } as const;

/** Szansa, że wakat obsadzi trener-cudzoziemiec (wyżej częściej; w klasach A/B rzadko — zwykle ktoś mieszkający w Polsce). */
const SZANSA_OBCEGO = [0.32, 0.24, 0.16, 0.1, 0.06, 0.04, 0.025, 0.02, 0.015];
const SASIEDZI = ["Ukraina", "Słowacja", "Czechy", "Białoruś", "Litwa"];
const PRZYDOMKI = ["FC", "FK", "SK", "CD", "AS", "SV", "NK", "AC", "KF", "IF"];
/** Wygenerowany trener z zagranicy (nie realna osoba): kraj, imię i nazwisko z tego kraju, znajomość polskiego, historia za granicą. */
export function generujObcegoTrenera(poziom: number, sezon: number): { imie: string; nazwisko: string; kraj: string; polski: number; wiek: number; historia: WpisHistorii[] } {
  const nisko = poziom >= 6;
  const pula = NARODOWOSCI.filter((x) => x.kraj !== "Polska" && (!nisko || SASIEDZI.includes(x.kraj) || Math.random() < 0.15));
  const n = pula[Math.floor(Math.random() * pula.length)] ?? NARODOWOSCI[0];
  const polski = nisko ? losInt(45, 95) : SASIEDZI.includes(n.kraj) ? losInt(20, 80) : losInt(0, 35); // w niższych ligach — zwykle osiadli w Polsce
  const historia: WpisHistorii[] = [];
  let koniec = sezon;
  for (let i = 0; i < losInt(1, 4); i++) { const d = losInt(1, 3); historia.push({ klub: `${wybierz(PRZYDOMKI)} ${wybierz(n.nazwiska)} (${n.kraj})`, od: koniec - d, do: koniec }); koniec -= d; }
  const { imie, nazwisko } = bezImiennika(wybierz(n.imiona), wybierz(n.nazwiska), () => wybierz(n.imiona), () => wybierz(n.nazwiska)); // nie imiennik prawdziwej osoby
  return { imie, nazwisko, kraj: n.kraj, polski, wiek: losInt(36, 62), historia };
}
/** Rynek trenerów: co sezon zgłaszają się szkoleniowcy z zagranicy szukający pracy w Polsce. */
export function zasilRynekTrenerow(s: StanGry): void {
  s.trenerzyWolni ??= [];
  const obcych = s.trenerzyWolni.filter((t) => t.kraj).length;
  for (let i = obcych; i < 14; i++) {
    const poz = [1, 1, 2, 2, 3, 3, 4, 5, 6, 7][i % 10];
    let t = generujObcegoTrenera(poz, s.sezon);
    for (let p = 0; p < 30 && osobaTreneraZajeta(s, t.imie, t.nazwisko); p++) t = generujObcegoTrenera(poz, s.sezon); // 2.1.18: jedyny w świecie
    zajmijWSwiecie(s, t.imie, t.nazwisko);
    s.trenerzyWolni.push({ imie: t.imie, nazwisko: t.nazwisko, licencja: licencjaDlaPoziomu(poz), wiek: t.wiek, historia: t.historia, kraj: t.kraj, polski: t.polski });
  }
  if (s.trenerzyWolni.length > 60) s.trenerzyWolni = s.trenerzyWolni.slice(-60);
}

/** Trener bez klubu (zwolniony / odszedł) — czeka na rynku na nowy angaż, z zachowaną historią kariery. */
export interface TrenerWolny {
  imie: string;
  nazwisko: string;
  licencja: "C" | "B" | "A" | "PRO";
  wiek?: number;
  historia: WpisHistorii[]; // spell w ostatnim klubie na początku
  kraj?: string; polski?: number; // trener-cudzoziemiec
  real?: boolean; // prawdziwa osoba (z danych E–II liga) — zatrudniona gdziekolwiek zostaje prawdziwa (trenerReal)
  /** łatka 1.13: DNA osoby (twarz) — ten sam trener w nowym klubie ma tę samą twarz */ dna?: number;
}

/** Uwalnia obecnego trenera klubu na rynek (dopisuje jego spell w tym klubie do historii). Nie obsadza wakatu. */
export function uwolnijTrenera(s: StanGry, klub: Klub): void {
  if (!klub.trenerNazwisko) return;
  const spell: WpisHistorii = { klub: klub.nazwa, od: klub.trenerOd ?? s.sezon, do: s.sezon };
  const w: TrenerWolny = {
    imie: klub.trenerImie ?? "", nazwisko: klub.trenerNazwisko ?? "",
    licencja: klub.trenerLicencja ?? licencjaDlaPoziomu(klub.poziom),
    wiek: klub.trenerWiek,
    historia: [spell, ...(klub.trenerHistoria ?? [])].slice(0, 8),
    ...(klub.trenerKraj ? { kraj: klub.trenerKraj, polski: klub.trenerPolski } : {}),
    ...(klub.trenerReal ? { real: true } : {}),
    ...(klub.trenerDna != null && klub.trenerId === idOsobyTrenera(klub) ? { dna: klub.trenerDna } : {}),
  };
  s.trenerzyWolni ??= [];
  // nie trzymamy emerytów ani zbyt długiej listy
  if ((w.wiek ?? 0) < 66) s.trenerzyWolni.push(w);
  if (s.trenerzyWolni.length > 60) s.trenerzyWolni = s.trenerzyWolni.slice(-60);
}

/** Obsadza wakat w klubie: angażuje pasującego trenera z rynku (awans z niższego szczebla) albo generuje nowego. */
export function obsadzWakat(s: StanGry, klub: Klub): void {
  const wymog = RANGA_LIC[licencjaDlaPoziomu(klub.poziom)];
  s.trenerzyWolni ??= [];
  // nie angażuj z powrotem trenera, który WŁAŚNIE odszedł z tego klubu w tym sezonie
  const swiezoZtego = (t: TrenerWolny) => t.historia[0]?.klub === klub.nazwa && t.historia[0]?.do === s.sezon;
  zasilRynekTrenerow(s);
  // cudzoziemiec bez polskiego w amatorskim klubie to rzadkość; w Ekstraklasie — codzienność
  const pasuje = (t: TrenerWolny) => !t.kraj ? Math.random() > SZANSA_OBCEGO[Math.min(8, klub.poziom - 1)] * 1.5 : Math.random() < SZANSA_OBCEGO[Math.min(8, klub.poziom - 1)] * 2.5 && (klub.poziom < 6 || (t.polski ?? 0) >= 40);
  // ta sama osoba nie prowadzi dwóch klubów: kandydat z rynku, którego imię i nazwisko nosi już trener innego klubu, odpada
  const naLawce = (t: TrenerWolny) => Object.values(s.kluby).some((k) => k.id !== klub.id && k.trenerImie === t.imie && k.trenerNazwisko === t.nazwisko);
  const i = s.trenerzyWolni.findIndex((t) => RANGA_LIC[t.licencja] >= wymog - 1 && (t.wiek ?? 50) < 64 && !swiezoZtego(t) && !naLawce(t) && pasuje(t));
  let imie: string, nazwisko: string, licencja: "C" | "B" | "A" | "PRO", wiek: number, historia: WpisHistorii[];
  let kraj: string | undefined, polski: number | undefined, real = false, dnaZRynku: number | undefined;
  if (i >= 0) {
    const t = s.trenerzyWolni.splice(i, 1)[0];
    real = !!t.real; dnaZRynku = t.dna;
    imie = t.imie; nazwisko = t.nazwisko; wiek = t.wiek ?? losInt(40, 60);
    licencja = RANGA_LIC[t.licencja] >= wymog ? t.licencja : licencjaDlaPoziomu(klub.poziom); // awans bywa z licencją w górę
    historia = t.historia; kraj = t.kraj; polski = t.polski;
  } else if (Math.random() < SZANSA_OBCEGO[Math.min(8, klub.poziom - 1)]) {
    const t = generujObcegoTrenera(klub.poziom, s.sezon);
    imie = t.imie; nazwisko = t.nazwisko; wiek = t.wiek; licencja = licencjaDlaPoziomu(klub.poziom); historia = t.historia; kraj = t.kraj; polski = t.polski;
  } else {
    ({ imie, nazwisko } = bezImiennika(wybierz(IMIONA), wybierz(NAZWISKA), () => wybierz(IMIONA), () => wybierz(NAZWISKA))); wiek = losInt(34, 60); // nie imiennik prawdziwej osoby
    // łatka 1.13: ta sama osoba = to samo imię i nazwisko = ta sama twarz — nowy trener nie może być imiennikiem trenera innego klubu
    for (let p = 0; p < 30 && osobaTreneraZajeta(s, imie, nazwisko, klub.id); p++)
      ({ imie, nazwisko } = bezImiennika(wybierz(IMIONA), wybierz(NAZWISKA), () => wybierz(IMIONA), () => wybierz(NAZWISKA)));
    if (osobaTreneraZajeta(s, imie, nazwisko, klub.id)) { const w = wolneImieWSwiecie(s, `trener:${klub.id}:${s.sezon}`, { imie, nazwisko }); if (w) ({ imie, nazwisko } = w); }
    licencja = licencjaDlaPoziomu(klub.poziom); historia = generujHistorie(s.sezon, klub.poziom);
  }
  klub.trenerImie = imie;
  klub.trenerNazwisko = nazwisko;
  zajmijWSwiecie(s, imie, nazwisko); // 2.1.18: od razu w indeksie świata (kolejne nowe osoby tego dnia nie dostaną tego imienia)
  klub.trenerLicencja = licencja;
  klub.trenerWiek = wiek;
  klub.trenerOd = s.sezon;
  klub.trenerReal = real; // prawdziwy trener z rynku zostaje prawdziwą osobą (także w niższej lidze — jak w rzeczywistości)
  klub.trenerKontraktTyp = kontraktTypPoziom(klub.poziom);
  klub.trenerKontraktDo = s.sezon + dlugoscKontraktuTrenera(klub.poziom);
  klub.trenerHistoria = historia;
  if (kraj) { klub.trenerKraj = kraj; klub.trenerPolski = polski; } else { delete klub.trenerKraj; delete klub.trenerPolski; }
  // łatka 1.13: tożsamość i DNA (twarz) od razu przy zatrudnieniu — trener z rynku zabiera swoją twarz do nowego klubu
  klub.trenerId = idOsobyTrenera(klub);
  klub.trenerDna = i >= 0 && dnaZRynku != null ? dnaZRynku : haszDna(kluczDna("trener", klub.trenerId!));
}

/** Nowy sezon dla trenerów klubów AI: starzenie, wygaśnięcia, przedłużenia i rotacja (odejścia/zwolnienia). */
export function trenerzyNowySezon(s: StanGry): void {
  for (const klub of Object.values(s.kluby)) {
    if (klub.id === s.mojKlub) continue; // trenerem klubu gracza jest gracz
    if (klub.trenerWiek != null) klub.trenerWiek++;
    if (klub.trenerKraj && (klub.trenerPolski ?? 0) < 100) klub.trenerPolski = Math.min(100, (klub.trenerPolski ?? 0) + losInt(8, 22)); // trenerzy z zagranicy uczą się polskiego
    const wygasl = klub.trenerKontraktTyp !== "amator" && klub.trenerKontraktDo != null && klub.trenerKontraktDo < s.sezon;
    const emerytura = (klub.trenerWiek ?? 0) >= 66;
    if (emerytura || (wygasl && Math.random() < 0.35)) {
      // odejście/zwolnienie → stary trener na rynek, wakat obsadza ktoś z rynku (awans) albo nowy
      const stary = `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim();
      uwolnijTrenera(s, klub);
      obsadzWakat(s, klub);
      notujZmianeTrenera(s, klub, stary, `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim(), emerytura ? "emerytura" : "umowa");
    } else if (wygasl) {
      klub.trenerKontraktDo = s.sezon + dlugoscKontraktuTrenera(klub.poziom);
      klub.trenerKontraktTyp = kontraktTypPoziom(klub.poziom);
    }
  }
  // starzenie i czyszczenie rynku wolnych trenerów (emeryci odchodzą)
  s.trenerzyWolni = (s.trenerzyWolni ?? []).map((t) => ({ ...t, wiek: (t.wiek ?? 50) + 1 })).filter((t) => (t.wiek ?? 0) < 66).slice(-40);
}

/** Zwolnienie trenera AI w trakcie sezonu (słabe wyniki) — stary na rynek, natychmiastowy następca. Zwraca następcę. */
export function zwolnijTreneraAI(s: StanGry, klub: Klub, powod: ZmianaTreneraK["powod"] = "wyniki"): { imie: string; nazwisko: string } {
  const stary = `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim();
  uwolnijTrenera(s, klub);
  obsadzWakat(s, klub);
  notujZmianeTrenera(s, klub, stary, `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim(), powod); // łatka 1.13: kronika żywego świata
  return { imie: klub.trenerImie ?? "", nazwisko: klub.trenerNazwisko ?? "" };
}

/**
 * Czy imię i nazwisko nowego (wygenerowanego) trenera należy już do innej osoby: trenera innego klubu albo trenera
 * czekającego na rynku (trenerzyWolni). Ta sama osoba = to samo imię i nazwisko = to samo DNA — imiennik z rynku, zatrudniony
 * później, prowadziłby drugi klub jako „ta sama osoba” (łatka 2.1.10: trener tymczasowy imiennikiem trenera z rynku).
 */
export function osobaTreneraZajeta(s: StanGry, imie: string, nazwisko: string, pomijajKlub?: string): boolean {
  if (Object.values(s.kluby).some((k) => k.id === pomijajKlub && k.trenerImie === imie && k.trenerNazwisko === nazwisko)) return false; // ten sam trener tego klubu
  return Object.values(s.kluby).some((k) => k.id !== pomijajKlub && k.trenerImie === imie && k.trenerNazwisko === nazwisko)
    || (s.trenerzyWolni ?? []).some((t) => t.imie === imie && t.nazwisko === nazwisko)
    || zajetaWSwiecie(s, imie, nazwisko); // 2.1.18: ani nikt inny w świecie gry (zawodnik, sztab, sędzia, ludzie świata…) — osobyGenerowane/indeks
}

/** Trwały identyfikator osoby trenera (jak generatorAkcji/trenerAI: idTrenera i dna.ts: zapewnijDna) — imię, nazwisko, kraj. */
export function idOsobyTrenera(k: Pick<Klub, "trenerImie" | "trenerNazwisko" | "trenerKraj">): string | undefined {
  if (!k.trenerNazwisko) return undefined;
  return `${(k.trenerImie ?? "").trim()} ${k.trenerNazwisko.trim()}`.trim() + (k.trenerKraj && k.trenerKraj !== "Polska" ? `|${k.trenerKraj}` : "");
}

/** Pełne imię i nazwisko trenera klubu (do UI). */
export function trenerKlubu(klub: Klub): string {
  if (klub.trenerImie || klub.trenerNazwisko) return `${klub.trenerImie ?? ""} ${klub.trenerNazwisko ?? ""}`.trim() + (klub.trenerKraj ? ` ${NARODOWOSCI.find((n) => n.kraj === klub.trenerKraj)?.flaga ?? "🌍"}` : "");
  return "—";
}

/** Staż trenera w klubie (sezony) — do UI/opisów. */
export function stazTrenera(klub: Klub, sezon: number): number {
  return klub.trenerOd != null ? Math.max(0, sezon - klub.trenerOd) : 0;
}
