// Sesja 3 (2.1.19) — turnieje reprezentacji w hali i na plaży, w tle (wersja streszczona). Los: losFP "reprFP".
// Osoba gra w meczach reprezentacji Polski, gdy spełnia próg powołania kadry (kadry.ts — ten sam próg co zgrupowania); mecz → wpis do
// historii powołań (statystyki reprezentacyjne — H39), raport dnia; miejsce turnieju w gablocie.
//  • H18 — Mistrzostwa Europy w futsalu (UEFA Futsal EURO): uefa.com „Futsal EURO 2026: Entries, format, calendar” — od 2022 co 4 lata,
//    16 drużyn; eliminacje 2026: runda wstępna 12 drużyn w 3 mini-turniejach (awans 2), runda główna 40 drużyn w 10 grupach po 4 (mecz
//    i rewanż), 10 zwycięzców grup awansuje, 8 najlepszych drugich → 4 dwumecze barażowe; 34 najwyżej sklasyfikowane drużyny od rundy
//    głównej; turniej finałowy: 4 grupy po 4, dwie najlepsze do ćwierćfinałów. EURO 2026 (21.01–7.02.2026, Ryga, Kowno, Lublana):
//    Hiszpania — Portugalia 5:3, 3. miejsce Chorwacja (karne z Francją); Polska (grupa D): Węgry 2:4, Włochy 0:4, Portugalia 2:3
//    (uefa.com „Spain return to summit: Futsal EURO 2026 at a glance”). EURO 2030: styczeń–luty 2030, 7 kandydatów (Chorwacja, Finlandia,
//    Francja, Gruzja, Kazachstan, Polska, Hiszpania), wybór gospodarza we wrześniu 2027 (uefa.com „Record number of interested bidders”).
// MODEL GRY (README): eliminacje EURO 2030 wg formatu 2026 (format 2030 nieogłoszony), terminy eliminacji, wybór gospodarza (los spośród
// 7 kandydatów 30.09.2027), skład 16 (gospodarz + 10 zwycięzców grup + najlepsza druga drużyna + 4 zwycięzców baraży), mecz o 3. miejsce,
// siła reprezentacji (kolejność `FEDERACJE_FUTSAL` + pozostałe federacje UEFA).
import type { StanGry } from "../types";
import { losFP } from "./stan";
import { FEDERACJE_FUTSAL } from "./europa";
import { progKadry, nazwaKadry, oknaFifaFutsal, rocznikU19Futsal } from "./kadry";
import { silaRank, ustawStartRankingu } from "./ranking";
import { katalogSwiata, zarejestruj } from "./swiat";
import { gospodarzCyklu } from "../gospodarzeTurniejow/regionalne";
import { PO_KLUCZU } from "../naszywkiReprezentacji/katalog";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import { dodajDni, odczytSwiata, uczestnicy, wygranyT, type DefEtapu, type DruzynaT, type EdycjaT } from "./turniej";
import type { Dyscyplina } from "./typy";

export const UEFA_FUTSAL = [...FEDERACJE_FUTSAL, "Cypr", "Izrael", "Grecja", "Kosowo", "Estonia", "Turcja", "Islandia", "Malta", "Andora", "San Marino", "Gibraltar", "Walia", "Białoruś", "Irlandia Północna"]; // 2.1.19: Białoruś i Irlandia Północna — uczestnicy eliminacji UEFA w futsalu (uefa.com, losowania 2026); na końcu listy, wycinki bez zmian
export const KANDYDACI_EURO_2030 = ["Chorwacja", "Finlandia", "Francja", "Gruzja", "Kazachstan", "Polska", "Hiszpania"];
/** Turnieje rozegrane przed startem gry — zapis historyczny (źródła w README). */
export const HISTORIA_REPREZENTACJI: { nazwa: string; dysc: Dyscyplina; wynik: string; polska: string }[] = [
  { nazwa: "Mistrzostwa Europy w futsalu 2026 (Ryga, Kowno, Lublana)", dysc: "futsal", wynik: "mistrz: Hiszpania (5:3 z Portugalią), 3. miejsce: Chorwacja", polska: "faza grupowa: Węgry 2:4, Włochy 0:4, Portugalia 2:3" },
];
const silaRepr = (lista: string[], kraj: string, f: number) => Math.round(86 - Math.max(0, lista.indexOf(kraj)) * 0.95 + (f - 0.5) * 8);
/** Gospodarz edycji z rejestru gospodarzy (GP1): ten sam kraj na naszywce, piłce i maskotce, w zakładce Gospodarze i w turnieju. */
const gospodarzFP = (s: StanGry, klucz: string, R: number, zapas: string) => { const c = PO_KLUCZU[klucz]?.cyklD, k = c ? gospodarzCyklu(s, klucz, c, R)[0] : undefined; return k ? nazwaKraju(k) : zapas; };
export const gospodarzEuro2030 = (s: StanGry) => gospodarzFP(s, "uefa:euroF", 2030, KANDYDACI_EURO_2030[0]);
const polskaKadra = (kod: string) => (s: StanGry, z: Parameters<typeof progKadry>[1], o: Parameters<typeof progKadry>[2], E: { druzyny: DruzynaT[] }) => (progKadry(s, z, o, kod) ? E.druzyny.findIndex((d) => d.polska) : undefined);

zarejestruj({
  kod: "euroFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🇪🇺", organ: "UEFA", kadra: nazwaKadry("fA"), ranking: "tak",
  nazwa: (R) => `Mistrzostwa Europy w futsalu ${R} (z eliminacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = 2030; R <= y + 3; R += 4) out.push({ sezon: R, od: `${R - 3}-09-30` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroFutsal", R, "druzyny"); const gosp = gospodarzFP(s, "uefa:euroF", R, r.wybierz(UEFA_FUTSAL.slice(0, 20)));
    const el = UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, 46);
    return [...el, gosp].map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R, E) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
    // 2.1.23 (a): terminy eliminacji w oknach FIFA Futsal IMC 2025–2028 (FIFA, 28.08.2025) jak w cyklu EURO 2026 (uefa.com „Futsal EURO 2026:
    // Entries, format, calendar”: runda wstępna 8–17.04.2024, główna w 4 oknach 9–18.12.2024, 27.01–5.02, 3–12.03, 7–16.04.2025, baraże 18/19 i
    // 23/24.09.2025). Wstępna — okno 10–19.04 roku R−2, główna — okno 10–13.12 roku R−2 (Type II, 2 mecze) i okna roku R−1, baraże — wrzesień R−1.
    // MODEL: okna roku R−1 (2029) jak w 2027 (oknaFifaFutsal — kalendarz po 2028 nieopublikowany), dni meczów w oknach. Dawne terminy
    // (24.01 / 3.04 / 2.10 — poza oknami IMC 2028, październik w czasie MŚ) zostają tylko w edycjach z już rozegraną rundą wstępną.
    const stare = !!E?.etapy.some((x) => x.kod === "wst" && x.mecze[0]?.data.slice(5, 7) === "01");
    return [
    stare ? { kod: "wst", nazwa: "eliminacje — runda wstępna", data: `${R - 2}-01-25`, typ: "grupy", wchodza: N(12, 34), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] }
      : { kod: "wst", nazwa: "eliminacje — runda wstępna", data: `${R - 2}-04-10`, typ: "grupy", wchodza: N(12, 34), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    stare ? { kod: "gl", nazwa: "eliminacje — runda główna", data: `${R - 2}-04-03`, typ: "grupy", wchodza: N(34, 0), grupa: 4, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 9 }, dni: [0, 3, 182, 185, 364, 367] }
      : { kod: "gl", nazwa: "eliminacje — runda główna", data: `${R - 2}-12-10`, typ: "grupy", wchodza: N(34, 0), grupa: 4, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 9 }, dni: [0, 3, 77, 80, 125, 128] },
    stare ? { kod: "po", nazwa: "baraże", data: `${R - 1}-09-15`, typ: "dwumecz", zEtapu: ["gl"], wycinek: { gl: [11, 19] }, dni: [0, 4] }
      : { kod: "po", nazwa: "baraże", data: `${R - 1}-09-08`, typ: "dwumecz", zEtapu: ["gl"], wycinek: { gl: [11, 19] }, dni: [0, 4] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-01-21`, typ: "grupy", zEtapu: ["gl", "po"], wycinek: { gl: [0, 11] }, wchodza: [46], grupa: 4, awans: 2, neutralny: true, dni: [0, 3, 6] },
    { kod: "cf", nazwa: "ćwierćfinał", data: `${R}-01-30`, typ: "ko", neutralny: true },
    { kod: "f4", nazwa: "półfinały, mecz o 3. miejsce i finał", data: `${R}-02-03`, typ: "final4", neutralny: true, dni: [0, 3] },
  ]; },
  osoba: polskaKadra("fA"),
});
export { polskaKadra, silaRepr };

//  • H19 — Mistrzostwa Europy U-19 w futsalu: uefa.com „2027 U19 Futsal EURO: Match dates” — edycja 2027 w Astanie (26.09–3.10.2027),
//    8 drużyn (gospodarz Kazachstan + 7), dwie grupy po 4, półfinały i finał; eliminacje: 37 zgłoszeń, runda wstępna 19–24.01.2027
//    (12 drużyn, 3 grupy, awans zwycięzców), runda główna 30.03–4.04.2027 (7 grup po 4, awans zwycięzców). Poprzednie edycje: 2019, 2022,
//    2023, 2025 (UEFA nie podaje stałego cyklu). MODEL GRY: kolejne edycje co 2 lata (2029, 2031 …) z tym samym formatem i terminami,
//    gospodarz od 2029 — los z czołówki federacji, przydział do rund wg siły, półfinały A1–B2 / B1–A2 (bez meczu o 3. miejsce), siła.
//    Kadra: reprezentacja Polski U-19 w futsalu (próg i wiek powołania — kadry.ts).
export const U19_FUTSAL = { pierwsza: 2027, coLat: 2, gospodarz2027: "Kazachstan", glowna: 25, wstepna: 12 };
/** 2027 — grupy rundy głównej (uefa.com „Under-19 Futsal EURO main round groups”, 26.11.2026); liczba = zwycięzca grupy rundy wstępnej (0 — A, 1 — B, 2 — C). */
export const U19_GLOWNA_2027: (string | number)[][] = [["Słowenia", "Belgia", "Białoruś", 1], ["Włochy", "Serbia", "Finlandia", "Czarnogóra"], ["Francja", "Bośnia i Hercegowina", "Słowacja", "Mołdawia"],
  ["Czechy", "Turcja", "Łotwa", 0], ["Hiszpania", "Węgry", "Holandia", "Rumunia"], ["Portugalia", "Polska", "Anglia", 2], ["Ukraina", "Chorwacja", "Grecja", "Azerbejdżan"]];
/** Indeksy grup rundy głównej 2027 w liście drużyn edycji (bezpośredni uczestnicy po kolei; zwycięzcy wstępnej — 1000 + nr grupy). */
const grupyU19 = (R: number) => { void R; let i = 0; return U19_GLOWNA_2027.map((g) => g.map((k) => (typeof k === "number" ? 1000 + k : i++))); };
zarejestruj({
  kod: "euroU19Futsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🇪🇺", organ: "UEFA", kadra: nazwaKadry("fU19"),
  nazwa: (R) => `Mistrzostwa Europy U-19 w futsalu ${R} (z eliminacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = U19_FUTSAL.pierwsza; R <= y + 1; R += U19_FUTSAL.coLat) out.push({ sezon: R, od: `${R - 1}-10-01` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroU19Futsal", R, "druzyny"); const gosp = gospodarzFP(s, "uefa:u19F", R, U19_FUTSAL.gospodarz2027);
    const el0 = UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, U19_FUTSAL.glowna + U19_FUTSAL.wstepna);
    // 2027: 25 drużyn rundy głównej z losowania UEFA (kolejność grup), potem 12 drużyn rundy wstępnej (skład wstępnej — MODEL: kolejne federacje)
    const el = R === 2027 ? [...U19_GLOWNA_2027.flat().filter((k): k is string => typeof k === "string"), ...UEFA_FUTSAL.filter((k) => k !== gosp && !U19_GLOWNA_2027.flat().includes(k)).slice(0, U19_FUTSAL.wstepna)] : el0;
    return [...el, gosp].map((k) => ({ nazwa: `${k} U-19`, kraj: k, sila: silaRepr(UEFA_FUTSAL, k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R, E) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); const staly = R === 2027 && (!E || E.druzyny[0]?.kraj === "Słowenia"); return [
    { kod: "wst", nazwa: "eliminacje — runda wstępna", data: `${R}-01-19`, typ: "grupy", wchodza: N(12, 25), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4] },
    { kod: "gl", nazwa: "eliminacje — runda główna", data: `${R}-03-30`, typ: "grupy", wchodza: N(25, 0), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4], ...(staly ? { grupyStale: grupyU19(R) } : {}) },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-09-26`, typ: "grupy", zEtapu: ["gl"], wchodza: [37], grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "pf", nazwa: "półfinał", data: `${R}-10-01`, typ: "ko", neutralny: true },
    { kod: "f", nazwa: "finał", data: `${R}-10-03`, typ: "ko", neutralny: true },
  ]; },
  // 2.1.23 (a): rocznik edycji z regulaminu UEFA (2027: urodzeni 1.01.2008 i później) — także w turnieju finałowym (wrzesień), gdy dzień gry jest już w nowym roku szkolnym
  osoba: (s, z, o, E) => (progKadry(s, z, o, "fU19", rocznikU19Futsal(E.sezon)) ? E.druzyny.findIndex((d) => d.polska) : undefined),
});

//  • H20 — Mistrzostwa Europy kobiet w futsalu (katalog, w tle; postacie gry to mężczyźni — bez osób): uefa.com „UEFA Women's Futsal EURO
//    2027 dates and format” — 4. edycja: Osijek (Chorwacja), 14–21.03.2027, 8 drużyn, odtąd co 4 lata (2019, 2022, 2023 — turnieje 4 drużyn,
//    wszystkie wygrała Hiszpania); eliminacje: runda główna (marzec 2026, 12 drużyn — przed startem gry), runda elitarna 7–11.10.2026 — 4 grupy
//    po 4, awans zwycięzców i 2 najlepszych drugich drużyn; baraż w listopadzie 2026. MODEL GRY: skład rundy elitarnej (16 federacji wg siły —
//    wyniki rundy głównej 2026 nieznane w grze), baraż = dwumecz 3. i 4. najlepszej drugiej drużyny (listopad), finały: 2 grupy po 4,
//    półfinały i finał; następna edycja 2031 w tym samym formacie (gospodarz — los). Udział Polski — niezweryfikowany (w grze: losowo wg siły).
export const KOBIETY_EURO = { edycja: 2027, gospodarz2027: "Chorwacja", coLat: 4, elitarna: 16 };
/** 2027 — grupy rundy elitarnej (uefa.com „UEFA Women's Futsal EURO 2027 elite round guide”, 11.10.2026). */
export const KOBIETY_ELITARNA_2027 = [["Portugalia", "Finlandia", "Holandia", "Czechy"], ["Węgry", "Szwecja", "Słowacja", "Bośnia i Hercegowina"], ["Hiszpania", "Włochy", "Francja", "Słowenia"], ["Polska", "Norwegia", "Ukraina", "Belgia"]];
zarejestruj({
  kod: "euroKFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "♀️", organ: "UEFA",
  nazwa: (R) => `Mistrzostwa Europy kobiet w futsalu ${R} (od rundy elitarnej)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = KOBIETY_EURO.edycja; R <= y + 1; R += KOBIETY_EURO.coLat) out.push({ sezon: R, od: `${R - 1}-07-20` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroKFutsal", R, "druzyny"); const gosp = gospodarzFP(s, "uefa:euroFK", R, KOBIETY_EURO.gospodarz2027);
    const el = R === KOBIETY_EURO.edycja ? KOBIETY_ELITARNA_2027.flat() : r.tasuj(UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, 24)).slice(0, KOBIETY_EURO.elitarna); // 2027: grupy rundy elitarnej z losowania UEFA
    return [...el, gosp].map((k) => ({ nazwa: `${k} (kobiety)`, kraj: k, sila: silaRepr(UEFA_FUTSAL, k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R, E) => [
    { kod: "el", nazwa: "eliminacje — runda elitarna", data: `${R - 1}-10-07`, typ: "grupy", wchodza: Array.from({ length: 16 }, (_, i) => i), grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 4 }, neutralny: true, dni: [0, 2, 4],
      ...(R === KOBIETY_EURO.edycja && (!E || E.druzyny[0]?.kraj === "Portugalia") ? { grupyStale: [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]] } : {}) },
    { kod: "po", nazwa: "baraż", data: `${R - 1}-11-20`, typ: "dwumecz", zEtapu: ["el"], wycinek: { el: [6, 8] }, dni: [0, 4] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-03-14`, typ: "grupy", zEtapu: ["el", "po"], wycinek: { el: [0, 6], po: [0, 1] }, wchodza: [16], grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 3] },
    { kod: "pf", nazwa: "półfinał", data: `${R}-03-19`, typ: "ko", neutralny: true },
    { kod: "f", nazwa: "finał", data: `${R}-03-21`, typ: "ko", neutralny: true },
  ],
});

//  • H21 — Mistrzostwa Świata FIFA w futsalu i w piłce nożnej plażowej z eliminacjami europejskimi.
//    Futsal: uefa.com „2028 Futsal World Cup qualifying: how it works” — MŚ 2028: 7–29.10.2028, 24 drużyny (gospodarz nieogłoszony),
//    Europa — 7 miejsc (6, gdy gospodarz z UEFA); eliminacje UEFA: runda wstępna 24 drużyny (6 grup po 4, awans 2), runda główna 36 drużyn
//    (12 grup po 3, mecz i rewanż, plus baraże), runda elitarna 20 drużyn (5 grup po 4, plus baraże). inside.fifa.com — MŚ 2024 (Uzbekistan):
//    6 grup po 4, potem 1/8 finału; finał Brazylia — Argentyna 2:1, 3. miejsce Ukraina.
//    Plaża: inside.fifa.com — MŚ 2025 (Seszele, 1–11.05.2025): 16 drużyn, 32 mecze, Brazylia — Białoruś 4:3, 3. miejsce Portugalia; MŚ 2027 —
//    Salwador (Rada FIFA, 16.12.2026), terminy nieogłoszone; beachsoccer.com — europejskie kwalifikacje do MŚ 2025 (BSWW, Kadyks, 4–13.10.2024):
//    24 drużyny, 6 grup po 4, 1/8 finału, dwie grupy po 4, dwie najlepsze z grup — 4 miejsca.
//    FIFA Futsal Women's World Cup 2025 (Filipiny, 21.11–7.12.2025, pierwsza edycja): Brazylia — Portugalia 3:0 — zapis historyczny.
// MODEL GRY: przejście z rundy głównej do elitarnej (12 zwycięzców + 8 najlepszych drugich; baraże rundy głównej uproszczone), baraże
// elitarne (4 najlepsze drugie drużyny → 2 dwumecze), terminy eliminacji, uczestnicy spoza Europy i ich siła (kraje z ostatnich MŚ —
// lista modelowa, bez rozkładu miejsc konfederacji), terminy MŚ plażowych 2027 (listopad — FIFA: „druga połowa 2027”, inside.fifa.com, 16.12.2026; daty nieogłoszone), kolejne edycje — maj (jak 2025), kwalifikacje plażowe 2027 jak 2025 (październik 2026),
// z 1/8 do grup: zwycięzcy w kolejności par; format finałów plażowych: 4 grupy po 4, ćwierćfinały, półfinały, o 3. miejsce i finał (32 mecze).
HISTORIA_REPREZENTACJI.push(
  { nazwa: "Mistrzostwa Świata w futsalu 2024 (Uzbekistan)", dysc: "futsal", wynik: "mistrz: Brazylia (2:1 z Argentyną), 3. miejsce: Ukraina", polska: "bez udziału w turnieju finałowym" },
  { nazwa: "Mistrzostwa Świata w piłce nożnej plażowej 2025 (Seszele)", dysc: "plaza", wynik: "mistrz: Brazylia (4:3 z Białorusią), 3. miejsce: Portugalia", polska: "bez udziału w turnieju finałowym" },
  { nazwa: "Mistrzostwa Świata kobiet w futsalu 2025 (Filipiny)", dysc: "futsal", wynik: "mistrz: Brazylia (3:0 z Portugalią)", polska: "bez udziału w turnieju finałowym" },
);
export const POZA_UEFA_FUTSAL = ["Brazylia", "Argentyna", "Paragwaj", "Kolumbia", "Wenezuela", "Iran", "Japonia", "Tajlandia", "Uzbekistan", "Afganistan", "Maroko", "Angola", "Libia", "Panama", "Kostaryka", "Gwatemala", "Nowa Zelandia"];
export const POZA_UEFA_PLAZA = ["Brazylia", "Paragwaj", "Argentyna", "Senegal", "Mauretania", "Japonia", "Iran", "Oman", "Tahiti", "Meksyk", "Kolumbia"];
const EUROPA_PLAZA = ["Portugalia", "Hiszpania", "Włochy", "Białoruś", "Ukraina", "Szwajcaria", "Francja", "Polska", "Niemcy", "Turcja", "Azerbejdżan", "Gruzja", "Grecja", "Węgry", "Czechy", "Estonia", "Łotwa", "Litwa", "Mołdawia", "Rumunia", "Holandia", "Dania", "Anglia", "Norwegia"];
/** 2028 — grupy rundy głównej eliminacji UEFA (uefa.com „2028 Futsal World Cup qualifying: Main round groups”; losowanie 19.06.2026). */
export const MS_GLOWNA_2028 = [["Węgry", "Szwecja", "Armenia"], ["Czarnogóra", "Mołdawia", "Francja"], ["Niemcy", "Litwa", "Chorwacja"], ["Hiszpania", "Finlandia", "Macedonia Północna"],
  ["Bośnia i Hercegowina", "Irlandia Północna", "Polska"], ["Kazachstan", "Białoruś", "Albania"], ["Portugalia", "Dania", "Rumunia"], ["Serbia", "Andora", "Holandia"],
  ["Słowacja", "Estonia", "Ukraina"], ["Gruzja", "Kosowo", "Włochy"], ["Norwegia", "Belgia", "Słowenia"], ["Czechy", "Azerbejdżan", "Łotwa"]];
export const MS = { futsal: { edycja: 2028, uefa: 7, druzyn: 24 }, plaza: { edycja: 2027, gospodarz2027: "Salwador", europa: 4, druzyn: 16 } };
zarejestruj({
  kod: "msFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🌍", organ: "FIFA (eliminacje — UEFA)", kadra: nazwaKadry("fA"), ranking: "tak",
  nazwa: (R) => `Mistrzostwa Świata w futsalu ${R} (z eliminacjami UEFA)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = MS.futsal.edycja; R <= y + 2; R += 4) out.push({ sezon: R, od: `${R - 2}-07-20` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "msFutsal", R, "druzyny"); const eu0 = [...UEFA_FUTSAL, "Wyspy Owcze"];
    const eu = R === MS.futsal.edycja ? [...MS_GLOWNA_2028.flat(), ...eu0.filter((k) => !MS_GLOWNA_2028.flat().includes(k))] : eu0; // 2028: runda główna z losowania UEFA (19.06.2026)
    return [...eu.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()), polska: k === "Polska" || undefined })),
      ...POZA_UEFA_FUTSAL.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()) }))];
  },
  etapy: (R, E) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); const nEu = UEFA_FUTSAL.length + 1;
    if (R === MS.futsal.edycja && (!E || E.druzyny[0]?.kraj === MS_GLOWNA_2028[0][0])) return [
    // 2028 wg uefa.com „2028 Futsal World Cup qualifying: Main round groups” (9.12.2026): runda wstępna rozegrana przed startem gry; runda główna
    // 14–21.10, 6–11.11, 8–9.12.2026 i 23.02–3.03.2027 (12 grup po 3, mecz i rewanż); do elitarnej 12 zwycięzców + 4 najlepsze drugie, pozostałe 8 drugich —
    // baraże 12–21.04.2027 (losowanie otwarte); elitarna 6–15.09, 11–20.10, 13–22.12.2027 (5 grup po 4, mecz i rewanż); 5 zwycięzców do finałów,
    // 4 najlepsze drugie — baraże elitarne 10–19.04.2028; MODEL: rozkład meczów w oknach, gospodarz baraży.
    { kod: "gl", nazwa: "eliminacje UEFA — runda główna", data: `${R - 2}-10-14`, typ: "grupy", wchodza: N(36, 0), grupyStale: Array.from({ length: 12 }, (_, g) => [3 * g, 3 * g + 1, 3 * g + 2]), grupa: 3, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 12 }, dni: [0, 23, 55, 132, 135, 138] },
    { kod: "gpo", nazwa: "eliminacje UEFA — baraże rundy głównej", data: `${R - 1}-04-12`, typ: "dwumecz", zEtapu: ["gl"], wycinek: { gl: [16, 24] }, losuj: true, dni: [0, 9] },
    { kod: "el", nazwa: "eliminacje UEFA — runda elitarna", data: `${R - 1}-09-06`, typ: "grupy", zEtapu: ["gl", "gpo"], wycinek: { gl: [0, 16], gpo: [0, 4] }, grupa: 4, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 4 }, dni: [0, 3, 35, 38, 98, 101] },
    { kod: "po", nazwa: "eliminacje UEFA — baraże", data: `${R}-04-10`, typ: "dwumecz", zEtapu: ["el"], wycinek: { el: [5, 9] }, losuj: true, dni: [0, 9] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-10-07`, typ: "grupy", zEtapu: ["el", "po"], wycinek: { el: [0, 5] }, wchodza: N(POZA_UEFA_FUTSAL.length, nEu), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 4 }, neutralny: true, dni: [0, 3, 6] },
    { kod: "r16", nazwa: "1/8 finału", data: `${R}-10-16`, typ: "ko", neutralny: true },
    { kod: "cf", nazwa: "ćwierćfinał", data: `${R}-10-20`, typ: "ko", neutralny: true },
    { kod: "f4", nazwa: "półfinały, mecz o 3. miejsce i finał", data: `${R}-10-25`, typ: "final4", neutralny: true, dni: [0, 4] },
  ];
    return [
    { kod: "wst", nazwa: "eliminacje UEFA — runda wstępna", data: `${R - 1}-01-26`, typ: "grupy", wchodza: N(24, 24), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "gl", nazwa: "eliminacje UEFA — runda główna", data: `${R - 1}-04-02`, typ: "grupy", wchodza: N(24, 0), grupa: 3, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 8 }, dni: [0, 3, 6, 182, 185, 188] },
    { kod: "el", nazwa: "eliminacje UEFA — runda elitarna", data: `${R}-03-14`, typ: "grupy", grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 4 }, neutralny: true, dni: [0, 2, 4] },
    { kod: "po", nazwa: "eliminacje UEFA — baraże", data: `${R}-04-14`, typ: "dwumecz", zEtapu: ["el"], wycinek: { el: [5, 9] }, dni: [0, 4] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-10-07`, typ: "grupy", zEtapu: ["el", "po"], wycinek: { el: [0, 5] }, wchodza: N(POZA_UEFA_FUTSAL.length, E && E.druzyny.length === 48 + POZA_UEFA_FUTSAL.length ? 48 : nEu), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 4 }, neutralny: true, dni: [0, 3, 6] },
    { kod: "r16", nazwa: "1/8 finału", data: `${R}-10-16`, typ: "ko", neutralny: true },
    { kod: "cf", nazwa: "ćwierćfinał", data: `${R}-10-20`, typ: "ko", neutralny: true },
    { kod: "f4", nazwa: "półfinały, mecz o 3. miejsce i finał", data: `${R}-10-25`, typ: "final4", neutralny: true, dni: [0, 4] },
  ]; },
  osoba: polskaKadra("fA"),
});
zarejestruj({
  kod: "msPlaza", dysc: "plaza", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🌍", organ: "FIFA (kwalifikacje europejskie — BSWW)", kadra: nazwaKadry("pA"), ranking: "tak",
  nazwa: (R) => `Mistrzostwa Świata w piłce nożnej plażowej ${R} (z kwalifikacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = MS.plaza.edycja; R <= y + 2; R += 2) out.push({ sezon: R, od: `${R - 1}-07-20` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "msPlaza", R, "druzyny"); const gosp = gospodarzFP(s, "fifa:msP", R, MS.plaza.gospodarz2027), poza = POZA_UEFA_PLAZA.includes(gosp) ? [...POZA_UEFA_PLAZA.filter((k) => k !== gosp), "Salwador"] : POZA_UEFA_PLAZA;
    return [...EUROPA_PLAZA.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()), polska: k === "Polska" || undefined })),
      ...poza.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()) })), { nazwa: gosp, kraj: gosp, sila: silaRank(s, "plaza", gosp, r.f()) }];
  },
  etapy: (R, E) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
    // 2.1.23 (a): MŚ 2027 — beachsoccer.com „El Salvador appointed host nation for the FIFA Beach Soccer World Cup 2027” (16.12.2026): turniej
    // „w drugiej połowie 2027”, 4 miejsca UEFA jeszcze nierozstrzygnięte — kwalifikacje europejskie NIE odbyły się w październiku 2026.
    // MODEL: kwalifikacje 2027 — 28.06–6.07.2027 (lipcowy termin jak w Baku 2–9.07.2023, beachsoccer.com; poza turniejami EBSL), format jak 2025.
    // Edycja z kwalifikacjami rozegranymi już w październiku 2026 (zapis sprzed 2.1.23) zostaje w dawnym terminie.
    const kw = R === MS.plaza.edycja && !E?.etapy.some((x) => x.kod === "kg" && x.mecze[0]?.data.slice(0, 7) === `${R - 1}-10`) ? [`${R}-06-28`, `${R}-07-01`, `${R}-07-03`] : [`${R - 1}-10-04`, `${R - 1}-10-08`, `${R - 1}-10-10`];
    return [
    { kod: "kg", nazwa: "kwalifikacje europejskie — faza grupowa", data: kw[0], typ: "grupy", wchodza: N(24, 0), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 4 }, neutralny: true, dni: [0, 1, 2] },
    { kod: "k16", nazwa: "kwalifikacje europejskie — 1/8 finału", data: kw[1], typ: "ko", neutralny: true },
    { kod: "kf", nazwa: "kwalifikacje europejskie — grupy finałowe", data: kw[2], typ: "grupy", grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-${R === MS.plaza.edycja ? "11-05" : "05-01"}`, typ: "grupy", zEtapu: ["kf"], wchodza: N(POZA_UEFA_PLAZA.length + 1, 24), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "cf", nazwa: "ćwierćfinał", data: `${R}-${R === MS.plaza.edycja ? "11-11" : "05-07"}`, typ: "ko", neutralny: true },
    { kod: "f4", nazwa: "półfinały, mecz o 3. miejsce i finał", data: `${R}-${R === MS.plaza.edycja ? "11-13" : "05-09"}`, typ: "final4", neutralny: true, dni: [0, 2] },
  ]; },
  osoba: polskaKadra("pA"),
});

//  • H22 — Euro Beach Soccer League (BSWW, reprezentacje). Format od 2026 — beachsoccer.com „Road to Viareggio: Euro Beach Soccer League 2026
//    venues and dates defined” (20.03.2026): Dywizja A — 16 drużyn w 4 grupach po 4 wg tabeli 2025; grupy A i B — El Puerto de Santa María
//    (20–24.05), C i D — Mołdawia (29.07–2.08); do Superfinału (Viareggio, do 13.09) — 4 najlepsze drużyny z każdego turnieju (gdy gospodarz
//    Włochy jest 5. lub 6. — Włochy, po 3 najlepsze i najlepsza 4. drużyna); Superfinał: 2 grupy po 4 rozstawione wg fazy zasadniczej, półfinały
//    1A–2B i 1B–2A, mecz o 3. miejsce, finał; runda spadkowa: po 2 najsłabsze drużyny z każdego turnieju, w Viareggio, każdy z każdym, 2 ostatnie
//    spadają do Dywizji B; Dywizja B — jeden turniej (Batumi, 15–19.07), 4 najlepsze z fazy grupowej do półfinałów, obaj zwycięzcy półfinałów
//    awansują. „Euro Beach Soccer League Superfinal Viareggio 2026 groups confirmed” (6.08.2026): grupa A — Włochy, Dania, Niemcy, Mołdawia;
//    grupa B — Hiszpania, Portugalia, Białoruś, Szwajcaria (Polski w Superfinale nie ma). Sezon 2025 (beachsoccer.com): Superfinał w Viareggio
//    (9–14.09.2025), spadek Łotwy i Gruzji, awans Litwy i Rumunii. Wynik Superfinału 2026 (zwycięzca Hiszpania, 2. Włochy) — en.wikipedia (źródło wtórne).
// MODEL GRY: skład Dywizji A 2027 poza ośmioma drużynami Superfinału 2026 i skład Dywizji B (wyniki rundy spadkowej i Dywizji B 2026 niepotwierdzone
// w źródle oficjalnym); wariant „Włochy 5.–6.” pominięty (zawsze 4 najlepsze z turnieju, tj. 2 pierwsze z każdej grupy); „2 najsłabsze z turnieju”
// = 4. miejsca grup; półfinały i finały turniejów fazy zasadniczej pominięte (nie wpływają na awans); Dywizja B — 10 drużyn w 2 grupach po 5;
// rozstawienie Superfinału — los; siła; terminy kolejnych sezonów (te same dni). Edycje zapisane w formacie sprzed 2.1.19 (22 drużyny) kończą się
// w starym formacie.
export const EBSL = { odRoku: 2027,
  /** 8 drużyn Superfinału 2026 (beachsoccer.com) + 8 — MODEL (dawny skład gry z Dywizji A, Rumunia i Litwa — awans 2025, Azerbejdżan — Dywizja B 2026 wg źródła wtórnego) */
  dywizjaA2027: ["Hiszpania", "Włochy", "Portugalia", "Białoruś", "Szwajcaria", "Dania", "Niemcy", "Mołdawia", "Polska", "Ukraina", "Francja", "Turcja", "Estonia", "Litwa", "Rumunia", "Azerbejdżan"],
  dywizjaB2027: ["Łotwa", "Gruzja", "Grecja", "Węgry", "Czechy", "Anglia", "Kazachstan", "Belgia", "Holandia", "Norwegia"],
  /** format sprzed 2.1.19 (12 + 10) — tylko dla edycji już zapisanych */ stary: { A: 12, B: 10 } };
HISTORIA_REPREZENTACJI.push({ nazwa: "Euro Beach Soccer League 2026", dysc: "plaza", wynik: "Superfinał (Viareggio): Włochy, Dania, Niemcy, Mołdawia; Hiszpania, Portugalia, Białoruś, Szwajcaria — zwycięzca: Hiszpania, 2. Włochy", polska: "poza Superfinałem" });
const nA = (E: { druzyny: unknown[] }) => (E.druzyny.length === EBSL.stary.A + EBSL.stary.B ? EBSL.stary.A : 16);
export function dywizjeEBSL(s: StanGry, R: number): { A: string[]; B: string[] } {
  const prev = odczytSwiata(s)?.[`ebsl|${R - 1}`];
  if (!prev?.koniec || nA(prev) === EBSL.stary.A) return { A: EBSL.dywizjaA2027, B: EBSL.dywizjaB2027 }; // po edycji w starym formacie — nowy format od składów wyjściowych
  const n = (i: number) => prev.druzyny[i].kraj; const sp = prev.etapy.find((x) => x.kod === "spad"), aw = prev.etapy.find((x) => x.kod === "bsf"); const a = nA(prev);
  const spadli = !sp ? [] : sp.tabele ? sp.tabele.flat().filter((w) => !sp.awans.includes(w.i)).map((w) => n(w.i)) : sp.mecze.map((m) => n(wygranyT(m) === m.a ? m.b : m.a));
  const awans = aw ? aw.awans.slice(0, 2).map(n) : [];
  const A = prev.druzyny.slice(0, a).map((d) => d.kraj).filter((k) => !spadli.includes(k)).concat(awans);
  const B = prev.druzyny.slice(a).map((d) => d.kraj).filter((k) => !awans.includes(k)).concat(spadli);
  return { A, B };
}
const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
/** Format sprzed 2.1.19 (edycje już zapisane). */
const etapyEBSLStare = (R: number) => [
  { kod: "a", nazwa: "Dywizja A — faza zasadnicza", data: `${R}-05-20`, typ: "grupy" as const, wchodza: N(12, 0), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 2 }, neutralny: true, dni: [0, 30, 60] },
  { kod: "b", nazwa: "Dywizja B — faza zasadnicza", data: `${R}-07-15`, typ: "grupy" as const, zEtapu: [], wchodza: N(10, 12), grupa: 5, awans: 3, neutralny: true, dni: [0, 1, 2, 3, 4] },
  { kod: "spad", nazwa: "Dywizja A — runda spadkowa", data: `${R}-09-10`, typ: "ko" as const, zEtapu: ["a"], reszta: true, neutralny: true },
  { kod: "bf", nazwa: "Dywizja B — finał (grupy)", data: `${R}-09-09`, typ: "grupy" as const, zEtapu: ["b"], grupa: 3, awans: 2, neutralny: true, dni: [0, 1, 2] },
  { kod: "bsf", nazwa: "Dywizja B — półfinały o awans", data: `${R}-09-12`, typ: "ko" as const, zEtapu: ["bf"], neutralny: true },
  { kod: "sfg", nazwa: "Superfinał — grupy", data: `${R}-09-09`, typ: "grupy" as const, zEtapu: ["a"], grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
  { kod: "o3", nazwa: "Superfinał — mecz o 3. miejsce", data: `${R}-09-14`, typ: "ko" as const, zEtapu: ["sfg"], pary: [[[0, 2], [1, 2]]] as [[number, number], [number, number]][], neutralny: true },
  { kod: "f", nazwa: "Superfinał — finał", data: `${R}-09-14`, typ: "ko" as const, zEtapu: ["sfg"], pary: [[[0, 1], [1, 1]]] as [[number, number], [number, number]][], neutralny: true },
];
/** Format od 2026 (beachsoccer.com — „Road to Viareggio”). */
const etapyEBSL = (R: number) => [
  { kod: "a1", nazwa: "Dywizja A — faza zasadnicza, turniej 1 (grupy A–B)", data: `${R}-05-20`, typ: "grupy" as const, wchodza: N(8, 0), grupa: 4, awans: 3, neutralny: true, dni: [0, 1, 2] },
  { kod: "a2", nazwa: "Dywizja A — faza zasadnicza, turniej 2 (grupy C–D)", data: `${R}-07-29`, typ: "grupy" as const, zEtapu: [], wchodza: N(8, 8), grupa: 4, awans: 3, neutralny: true, dni: [0, 1, 2] },
  { kod: "b", nazwa: "Dywizja B — faza grupowa", data: `${R}-07-15`, typ: "grupy" as const, zEtapu: [], wchodza: N(10, 16), grupa: 5, awans: 2, neutralny: true, dni: [0, 0, 1, 1, 2] },
  { kod: "bsf", nazwa: "Dywizja B — półfinały (awans do Dywizji A)", data: `${R}-07-18`, typ: "ko" as const, zEtapu: ["b"], neutralny: true },
  { kod: "spad", nazwa: "Dywizja A — runda spadkowa (Viareggio)", data: `${R}-09-08`, typ: "grupy" as const, zEtapu: ["a1", "a2"], reszta: true, grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
  { kod: "sfg", nazwa: "Superfinał — grupy (Viareggio)", data: `${R}-09-08`, typ: "grupy" as const, zEtapu: ["a1", "a2"], wycinek: { a1: [0, 4], a2: [0, 4] } as Partial<Record<string, [number, number]>>, grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
  { kod: "sf", nazwa: "Superfinał — półfinały", data: `${R}-09-12`, typ: "ko" as const, zEtapu: ["sfg"], neutralny: true },
  { kod: "o3", nazwa: "Superfinał — mecz o 3. miejsce", data: `${R}-09-13`, typ: "ko" as const, zEtapu: ["sf"], reszta: true, neutralny: true },
  { kod: "f", nazwa: "Superfinał — finał", data: `${R}-09-13`, typ: "ko" as const, zEtapu: ["sf"], neutralny: true },
];
zarejestruj({
  kod: "ebsl", dysc: "plaza", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🏖", organ: "Beach Soccer Worldwide (BSWW)", kadra: nazwaKadry("pA"), ranking: "tak",
  nazwa: (R) => `Euro Beach Soccer League ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return y >= EBSL.odRoku ? [{ sezon: y, od: `${y}-04-15` }] : []; },
  druzyny: (s, R) => { const r = losFP(s, "reprFP", "ebsl", R, "druzyny"); const { A, B } = dywizjeEBSL(s, R);
    return [...A, ...B].map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()), polska: k === "Polska" || undefined })); },
  etapy: (R, E) => (E && nA(E) === EBSL.stary.A ? etapyEBSLStare(R) : etapyEBSL(R)),
  osoba: polskaKadra("pA"),
});

//  • H23 — Igrzyska Europejskie i turnieje towarzyskie reprezentacji.
//    Igrzyska Europejskie 2027 (Stambuł): program 26 dyscyplin zatwierdzony 13.03.2026 — BEZ piłki nożnej plażowej (ANOC „4th European Games
//    Istanbul 2027 confirmed with 26 sports in the programme”) — w grze brak turnieju. Igrzyska Europejskie 2023 (Kraków-Małopolska): piłka
//    nożna plażowa w Tarnowie — 8 drużyn mężczyzn, 6 kobiet (beachsoccer.com, european-games.org) — zapis historyczny (medaliści —
//    niezweryfikowani, nie podajemy).
//    Turniej towarzyski reprezentacji futsalu — MODEL GRY (brak źródła: reprezentacje rozgrywają towarzyskie turnieje 4 drużyn w oknach
//    meczowych, terminy i rywale co rok inne): co roku w listopadzie, Polska + 3 reprezentacje UEFA (los), każdy z każdym w 3 dni, w Polsce.
HISTORIA_REPREZENTACJI.push({ nazwa: "Igrzyska Europejskie 2023 (Kraków-Małopolska) — piłka nożna plażowa w Tarnowie", dysc: "plaza", wynik: "turniej mężczyzn (8 drużyn) i kobiet (6 drużyn)", polska: "gospodarz turnieju" });
export const IGRZYSKA = { 2027: { miasto: "Stambuł", plaza: false, zrodlo: "ANOC, 13.03.2026" }, 2023: { miasto: "Kraków-Małopolska (Tarnów)", plaza: true, mezczyzn: 8, kobiet: 6 } };
zarejestruj({
  kod: "towFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🤝", organ: "PZPN (turniej towarzyski — model gry)", kadra: nazwaKadry("fA"), ranking: "tow",
  nazwa: (R) => `Turniej towarzyski reprezentacji w futsalu ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [{ sezon: y, od: `${y}-10-15` }]; },
  druzyny: (s, R) => { const r = losFP(s, "reprFP", "towFutsal", R, "rywale"); const ryw = r.tasuj(UEFA_FUTSAL.filter((k) => k !== "Polska").slice(0, 24)).slice(0, 3);
    return ["Polska", ...ryw].map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()), polska: k === "Polska" || undefined })); },
  etapy: (R) => { const x = new Date(R, 10, 20); while (x.getDay() !== 5) x.setDate(x.getDate() + 1); const d = `${R}-11-${String(x.getDate()).padStart(2, "0")}`;
    return [{ kod: "g", nazwa: "turniej (każdy z każdym)", data: d, typ: "grupy", grupyStale: [[0, 1, 2, 3]], awans: 4, dni: [0, 1, 2] }]; },
  osoba: polskaKadra("fA"),
});

// H24: punkty startowe rankingu (model) — listy federacji z tego modułu
ustawStartRankingu({ uefa: [...UEFA_FUTSAL, "Wyspy Owcze"], inne: POZA_UEFA_FUTSAL }, { europa: [...EBSL.dywizjaA2027, ...EBSL.dywizjaB2027, ...EUROPA_PLAZA], inne: POZA_UEFA_PLAZA });
export const RANKING_SENIORZY = ["euroFutsal", "msFutsal", "towFutsal", "msPlaza", "ebsl"];

/** 2.1.23 (a): zwolnienie z klubu na mecze reprezentacji Polski w turniejach w tle (EURO, MŚ, U-19 EURO, EBSL, turniej towarzyski) — dotąd
 *  mecz turnieju nie zwalniał z meczu klubowego hali (tylko zgrupowania z `kadryFPDnia`). Kadra A futsalu — FIFA Futsal International Match
 *  Calendar 2025–2028 (FIFA, 28.08.2025): mecz w oknie Type I / II → zwolnienie na całe okno; turniej finałowy (poza oknami) — MŚ od rana
 *  12 dni przed startem, EURO (mistrzostwa konfederacji) od rana 10 dni przed startem, do dnia ostatniego meczu Polski w etapie.
 *  MODEL: pozostałe kadry (U-19 futsalu, plaża — kalendarza zwolnień FIFA dla plaży w źródłach brak) i mecze poza oknami — tylko dni meczów.
 *  Tylko odczyt (bez losowania): zwraca nazwę rozgrywek albo undefined. */
export function zwolnienieReprFP(s: StanGry, zid: string, iso: string): string | undefined {
  const W = odczytSwiata(s); if (!W) return undefined; const kadraA = nazwaKadry("fA");
  for (const E of Object.values(W) as EdycjaT[]) {
    const P = E.osoby?.[zid]; if (E.koniec || P === undefined) continue;
    const K = katalogSwiata().find((k) => k.kod === E.kod); if (!K?.kadra) continue;
    const defs = K.etapy(E.sezon, E); const i = defs.findIndex((d) => !E.etapy.some((x) => x.kod === d.kod)); if (i < 0) continue;
    const d: DefEtapu = defs[i]; const ucz = uczestnicy(E, defs, i); if (!ucz?.includes(P)) continue;
    const dni = d.typ === "dwumecz" ? [d.dni?.[0] ?? 0, d.dni?.[1] ?? 7] : d.typ === "final4" ? [d.dni?.[0] ?? 0, d.dni?.[1] ?? 2] : (d.dni ?? [0]);
    const daty = dni.map((x) => dodajDni(d.data, x));
    if (daty.includes(iso)) return E.nazwa;
    if (K.kadra !== kadraA) continue;
    if (daty.some((dm) => oknaFifaFutsal(Number(dm.slice(0, 4))).some((w) => w.od <= dm && dm <= w.do && w.od <= iso && iso <= w.do))) return E.nazwa;
    const iG = defs.findIndex((x) => x.kod === "g");
    if ((E.kod === "euroFutsal" || E.kod === "msFutsal") && iG >= 0 && i >= iG) {
      const od = dodajDni(defs[iG].data, E.kod === "msFutsal" ? -12 : -10); const doD = daty.reduce((a, b) => (b > a ? b : a));
      if (od <= iso && iso <= doD) return E.nazwa;
    }
  }
  return undefined;
}
