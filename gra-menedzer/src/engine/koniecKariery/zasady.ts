// Koniec kariery (2.0.5) — realia ścieżek po karierze. Źródła tylko w kodzie (UI pokazuje treść przez bezZrodel).
// Każda reguła ma `pewnosc`: „zweryfikowane” (przeczytany dokument), „model” (wartość gry — luka opisana w README).
import { KURSY } from "../licencje";

export interface Zasada { kod: string; tresc: string; zrodlo: string; pewnosc: "zweryfikowane" | "model" }

/** Uchwała nr V/75 Zarządu PZPN z 25.05.2017 w sprawie organizacji kursów kształcenia trenerów (tekst opublikowany
 *  ponownie przez Śl. ZPN w 02.2025; późniejsza uchwała PZPN nr III/29 z 09.02.2022 — dokument niedostępny do odczytu,
 *  luka w README). */
const ZR_KURSOW = { zrodlo: "Uchwała Zarządu PZPN nr V/75 z 25.05.2017 (organizacja kursów kształcenia trenerów), publ. slzpn.pl 02.2025" }; // pole źródła — tylko dla autorów (strażnik bez-źródeł)
const UCHWALA_KURSY = ZR_KURSOW.zrodlo;

export const ZASADY: Zasada[] = [
  { kod: "kurs-c", tresc: "Kurs Grassroots C / UEFA C: wystarczą warunki formalne (wniosek w systemie PZPN24, świadectwo szkoły średniej, zaświadczenie o niekaralności, badania, kurs pierwszej pomocy); o przyjęciu decyduje kolejność zgłoszeń.", zrodlo: `${UCHWALA_KURSY}, § 4 i § 46`, pewnosc: "zweryfikowane" },
  { kod: "kurs-b", tresc: "Kurs UEFA B: ważna licencja UEFA C (Grassroots C) i dyplom co najmniej rok przed kursem — albo udokumentowane minimum 5 lat gry na poziomie III ligi (dawnej IV ligi) lub wyżej (start od razu od UEFA B); egzamin wstępny.", zrodlo: `${UCHWALA_KURSY}, § 30`, pewnosc: "zweryfikowane" },
  { kod: "kurs-a", tresc: "Kurs UEFA A: ważna licencja UEFA B i dyplom co najmniej rok przed kursem; egzamin wstępny; staż trenerski, praca dyplomowa i egzamin końcowy.", zrodlo: `${UCHWALA_KURSY}, § 14–15`, pewnosc: "zweryfikowane" },
  { kod: "kurs-pro", tresc: "Kurs UEFA Pro (tylko Szkoła Trenerów PZPN, do 24 osób): ważna licencja UEFA A (lub Elite Youth A), dyplom UEFA A co najmniej rok przed kursem, egzamin wstępny i rozmowa; zagraniczny staż i praca dyplomowa.", zrodlo: `${UCHWALA_KURSY}, § 5–7`, pewnosc: "zweryfikowane" },
  { kod: "kurs-ba", tresc: "Kurs UEFA B+A dla byłych profesjonalnych zawodników (Szkoła Trenerów PZPN, do 20 osób): minimum 7 lat gry na poziomie Ekstraklasy lub dawnej I ligi; dwa staże, praca dyplomowa, egzamin — absolwent dostaje dyplom i licencję UEFA A.", zrodlo: `${UCHWALA_KURSY}, § 17–20`, pewnosc: "zweryfikowane" },
  { kod: "licencja-3", tresc: "Licencja trenerska jest wydawana na minimum 3 lata (do 31 grudnia) i przedłużana po doszkalaniu.", zrodlo: `${UCHWALA_KURSY}, § 1 ust. 6; trenerProfil.ts`, pewnosc: "zweryfikowane" },
  { kod: "obecnosc", tresc: "Na kursie obowiązuje 100% obecności (do 10% nieobecności do odrobienia w ciągu 2 lat); dwie poprawki egzaminu w ciągu 2 lat.", zrodlo: `${UCHWALA_KURSY}, § 1 ust. 5 i 7`, pewnosc: "zweryfikowane" },
  { kod: "czas-kursow", tresc: "Czas trwania kursów: model gry (UEFA C ok. 3 miesięcy zjazdów, UEFA B ok. 4, UEFA A ok. 6, UEFA Pro i B+A ok. 10 miesięcy).", zrodlo: "licencje.ts: KURSY (model gry) — uchwała nie podaje liczby godzin; plan kursów 2026/27 WZPN nieprzeczytany", pewnosc: "model" },
  { kod: "agent", tresc: "Agent piłkarski: licencja FIFA po egzaminie FIFA (20 pytań testowych, 60 minut, próg 75%), coroczna opłata licencyjna i doszkalanie (20 punktów rocznie przez pierwsze lata). Agent nie może jednocześnie pełnić funkcji w klubie.", zrodlo: "FIFA Football Agent Regulations (FFAR) art. 5–7; inside.fifa.com — How to become a licensed football agent, CPD (dostęp 12.2026)", pewnosc: "zweryfikowane" },
  { kod: "agent-terminy", tresc: "Sesje egzaminu agenta: w grze raz w roku (wiosną).", zrodlo: "Football Australia (od 2025 egzamin online, raz w roku) — terminów 2026/27 FIFA nie przeczytano", pewnosc: "model" },
  { kod: "sedzia", tresc: "Sędzia: kurs sędziowski kolegium sędziów wojewódzkiego ZPN, absolwent zaczyna od najniższej klasy (klasa B) i awansuje po ocenach; granice wieku zależą od kolegium.", zrodlo: "generatorSedziow (cykl.ts, wiek.ts: uchwały ZPN i Konwencja Sędziowska PZPN § 41)", pewnosc: "zweryfikowane" },
  { kod: "dyrektor", tresc: "Dyrektor sportowy: PZPN prowadzi Program UEFA CFM (certyfikat zarządzania w piłce nożnej) — nabór wg zasad rekrutacji PZPN.", zrodlo: "pzpn.pl — Zasady rekrutacji i przyjęć do Programu UEFA CFM (dokument nieprzeczytany w całości)", pewnosc: "model" },
  { kod: "dlugo-w-nizszych", tresc: "W niższych ligach gra się długo: w klasach A–C zawodnicy po czterdziestce, a nawet po pięćdziesiątce, nie są rzadkością.", zrodlo: "sezon.ts: progEmerytury/wiekKonca (model gry od 1.x); brak statystyki wieku PZPN", pewnosc: "model" },
];

/** Licencje trenerskie w kolejności (drabina PZPN). „BA” = kurs B+A dla byłych zawodników → licencja UEFA A. */
export type KodLicencji = "C" | "B" | "A" | "PRO";
export const RANGA_LIC: Record<KodLicencji, number> = { C: 0, B: 1, A: 2, PRO: 3 };
export const NAZWA_LIC: Record<KodLicencji, string> = { C: "UEFA C", B: "UEFA B", A: "UEFA A", PRO: "UEFA Pro" };

/** Kursy trenerskie: czas (tygodnie) i koszt — UEFA B/A/Pro ze wspólnego `licencje.ts: KURSY` (ten sam co kurs trenera menedżera). */
export const KURSY_TRENERA: Record<"C" | "B" | "A" | "PRO" | "BA", { nazwa: string; tygodnie: number; koszt: number; daje: KodLicencji }> = {
  C: { nazwa: "Kurs UEFA C", tygodnie: 12, koszt: 3200, daje: "C" },                       // model (luka: liczba godzin)
  B: { nazwa: "Kurs UEFA B", tygodnie: KURSY.B.tygodnie, koszt: KURSY.B.koszt, daje: "B" },
  A: { nazwa: "Kurs UEFA A", tygodnie: KURSY.A.tygodnie, koszt: KURSY.A.koszt, daje: "A" },
  PRO: { nazwa: "Kurs UEFA Pro", tygodnie: KURSY.PRO.tygodnie, koszt: KURSY.PRO.koszt, daje: "PRO" },
  BA: { nazwa: "Kurs UEFA B+A dla byłych zawodników", tygodnie: KURSY.PRO.tygodnie, koszt: KURSY.A.koszt, daje: "A" },
};
/** Wymagany odstęp (sezony) między dyplomem a kolejnym kursem: „co najmniej rok przed rozpoczęciem”. */
export const ODSTEP_KURSOW = 1;
/** Staż zawodniczy uprawniający do skrótów: 5 lat na III lidze lub wyżej (poziom ≤ 4) → od razu UEFA B; 7 lat
 *  Ekstraklasa/I liga (poziom ≤ 2) → kurs B+A. */
export const STAZ_B = { lat: 5, poziomMaks: 4 }, STAZ_BA = { lat: 7, poziomMaks: 2 };
/** Ważność licencji trenerskiej (lata). */
export const WAZNOSC_LICENCJI = 3;

/** Egzamin agenta FIFA: liczba pytań, czas, próg. */
export const EGZAMIN_AGENTA = { pytania: 20, minuty: 60, prog: 0.75 } as const;
