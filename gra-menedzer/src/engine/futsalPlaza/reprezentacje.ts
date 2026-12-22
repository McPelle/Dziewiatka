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
import { progKadry, nazwaKadry } from "./kadry";
import { silaRank, ustawStartRankingu } from "./ranking";
import { zarejestruj } from "./swiat";
import { odczytSwiata, wygranyT, type DruzynaT } from "./turniej";
import type { Dyscyplina } from "./typy";

export const UEFA_FUTSAL = [...FEDERACJE_FUTSAL, "Cypr", "Izrael", "Grecja", "Kosowo", "Estonia", "Turcja", "Islandia", "Malta", "Andora", "San Marino", "Gibraltar", "Walia"];
export const KANDYDACI_EURO_2030 = ["Chorwacja", "Finlandia", "Francja", "Gruzja", "Kazachstan", "Polska", "Hiszpania"];
/** Turnieje rozegrane przed startem gry — zapis historyczny (źródła w README). */
export const HISTORIA_REPREZENTACJI: { nazwa: string; dysc: Dyscyplina; wynik: string; polska: string }[] = [
  { nazwa: "Mistrzostwa Europy w futsalu 2026 (Ryga, Kowno, Lublana)", dysc: "futsal", wynik: "mistrz: Hiszpania (5:3 z Portugalią), 3. miejsce: Chorwacja", polska: "faza grupowa: Węgry 2:4, Włochy 0:4, Portugalia 2:3" },
];
const silaRepr = (lista: string[], kraj: string, f: number) => Math.round(86 - Math.max(0, lista.indexOf(kraj)) * 0.95 + (f - 0.5) * 8);
export const gospodarzEuro2030 = (s: StanGry) => losFP(s, "reprFP", "euro2030", "gospodarz").wybierz(KANDYDACI_EURO_2030);
const polskaKadra = (kod: string) => (s: StanGry, z: Parameters<typeof progKadry>[1], o: Parameters<typeof progKadry>[2], E: { druzyny: DruzynaT[] }) => (progKadry(s, z, o, kod) ? E.druzyny.findIndex((d) => d.polska) : undefined);

zarejestruj({
  kod: "euroFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🇪🇺", organ: "UEFA", kadra: nazwaKadry("fA"), ranking: "tak",
  nazwa: (R) => `Mistrzostwa Europy w futsalu ${R} (z eliminacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = 2030; R <= y + 3; R += 4) out.push({ sezon: R, od: `${R - 3}-09-30` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroFutsal", R, "druzyny"); const gosp = R === 2030 ? gospodarzEuro2030(s) : r.wybierz(UEFA_FUTSAL.slice(0, 20));
    const el = UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, 46);
    return [...el, gosp].map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); return [
    { kod: "wst", nazwa: "eliminacje — runda wstępna", data: `${R - 2}-01-25`, typ: "grupy", wchodza: N(12, 34), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "gl", nazwa: "eliminacje — runda główna", data: `${R - 2}-04-03`, typ: "grupy", wchodza: N(34, 0), grupa: 4, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 9 }, dni: [0, 3, 182, 185, 364, 367] },
    { kod: "po", nazwa: "baraże", data: `${R - 1}-09-15`, typ: "dwumecz", zEtapu: ["gl"], wycinek: { gl: [11, 19] }, dni: [0, 4] },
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
zarejestruj({
  kod: "euroU19Futsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🇪🇺", organ: "UEFA", kadra: nazwaKadry("fU19"),
  nazwa: (R) => `Mistrzostwa Europy U-19 w futsalu ${R} (z eliminacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = U19_FUTSAL.pierwsza; R <= y + 1; R += U19_FUTSAL.coLat) out.push({ sezon: R, od: `${R - 1}-10-01` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroU19Futsal", R, "druzyny"); const gosp = R === 2027 ? U19_FUTSAL.gospodarz2027 : r.wybierz(UEFA_FUTSAL.slice(0, 15));
    const el = UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, U19_FUTSAL.glowna + U19_FUTSAL.wstepna);
    return [...el, gosp].map((k) => ({ nazwa: `${k} U-19`, kraj: k, sila: silaRepr(UEFA_FUTSAL, k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); return [
    { kod: "wst", nazwa: "eliminacje — runda wstępna", data: `${R}-01-19`, typ: "grupy", wchodza: N(12, 25), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4] },
    { kod: "gl", nazwa: "eliminacje — runda główna", data: `${R}-03-30`, typ: "grupy", wchodza: N(25, 0), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-09-26`, typ: "grupy", zEtapu: ["gl"], wchodza: [37], grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "pf", nazwa: "półfinał", data: `${R}-10-01`, typ: "ko", neutralny: true },
    { kod: "f", nazwa: "finał", data: `${R}-10-03`, typ: "ko", neutralny: true },
  ]; },
  osoba: polskaKadra("fU19"),
});

//  • H20 — Mistrzostwa Europy kobiet w futsalu (katalog, w tle; postacie gry to mężczyźni — bez osób): uefa.com „UEFA Women's Futsal EURO
//    2027 dates and format” — 4. edycja: Osijek (Chorwacja), 14–21.03.2027, 8 drużyn, odtąd co 4 lata (2019, 2022, 2023 — turnieje 4 drużyn,
//    wszystkie wygrała Hiszpania); eliminacje: runda główna (marzec 2026, 12 drużyn — przed startem gry), runda elitarna 7–11.10.2026 — 4 grupy
//    po 4, awans zwycięzców i 2 najlepszych drugich drużyn; baraż w listopadzie 2026. MODEL GRY: skład rundy elitarnej (16 federacji wg siły —
//    wyniki rundy głównej 2026 nieznane w grze), baraż = dwumecz 3. i 4. najlepszej drugiej drużyny (listopad), finały: 2 grupy po 4,
//    półfinały i finał; następna edycja 2031 w tym samym formacie (gospodarz — los). Udział Polski — niezweryfikowany (w grze: losowo wg siły).
export const KOBIETY_EURO = { edycja: 2027, gospodarz2027: "Chorwacja", coLat: 4, elitarna: 16 };
zarejestruj({
  kod: "euroKFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "♀️", organ: "UEFA",
  nazwa: (R) => `Mistrzostwa Europy kobiet w futsalu ${R} (od rundy elitarnej)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = KOBIETY_EURO.edycja; R <= y + 1; R += KOBIETY_EURO.coLat) out.push({ sezon: R, od: `${R - 1}-07-20` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroKFutsal", R, "druzyny"); const gosp = R === KOBIETY_EURO.edycja ? KOBIETY_EURO.gospodarz2027 : r.wybierz(UEFA_FUTSAL.slice(0, 12));
    const el = r.tasuj(UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, 24)).slice(0, KOBIETY_EURO.elitarna);
    return [...el, gosp].map((k) => ({ nazwa: `${k} (kobiety)`, kraj: k, sila: silaRepr(UEFA_FUTSAL, k, r.f()), polska: k === "Polska" || undefined }));
  },
  etapy: (R) => [
    { kod: "el", nazwa: "eliminacje — runda elitarna", data: `${R - 1}-10-07`, typ: "grupy", wchodza: Array.from({ length: 16 }, (_, i) => i), grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 4 }, neutralny: true, dni: [0, 2, 4] },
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
// lista modelowa, bez rozkładu miejsc konfederacji), terminy MŚ plażowych 2027 (maj), kwalifikacje plażowe 2027 jak 2025 (październik 2026),
// z 1/8 do grup: zwycięzcy w kolejności par; format finałów plażowych: 4 grupy po 4, ćwierćfinały, półfinały, o 3. miejsce i finał (32 mecze).
HISTORIA_REPREZENTACJI.push(
  { nazwa: "Mistrzostwa Świata w futsalu 2024 (Uzbekistan)", dysc: "futsal", wynik: "mistrz: Brazylia (2:1 z Argentyną), 3. miejsce: Ukraina", polska: "bez udziału w turnieju finałowym" },
  { nazwa: "Mistrzostwa Świata w piłce nożnej plażowej 2025 (Seszele)", dysc: "plaza", wynik: "mistrz: Brazylia (4:3 z Białorusią), 3. miejsce: Portugalia", polska: "bez udziału w turnieju finałowym" },
  { nazwa: "Mistrzostwa Świata kobiet w futsalu 2025 (Filipiny)", dysc: "futsal", wynik: "mistrz: Brazylia (3:0 z Portugalią)", polska: "bez udziału w turnieju finałowym" },
);
export const POZA_UEFA_FUTSAL = ["Brazylia", "Argentyna", "Paragwaj", "Kolumbia", "Wenezuela", "Iran", "Japonia", "Tajlandia", "Uzbekistan", "Afganistan", "Maroko", "Angola", "Libia", "Panama", "Kostaryka", "Gwatemala", "Nowa Zelandia"];
export const POZA_UEFA_PLAZA = ["Brazylia", "Paragwaj", "Argentyna", "Senegal", "Mauretania", "Japonia", "Iran", "Oman", "Tahiti", "Meksyk", "Kolumbia"];
const EUROPA_PLAZA = ["Portugalia", "Hiszpania", "Włochy", "Białoruś", "Ukraina", "Szwajcaria", "Francja", "Polska", "Niemcy", "Turcja", "Azerbejdżan", "Gruzja", "Grecja", "Węgry", "Czechy", "Estonia", "Łotwa", "Litwa", "Mołdawia", "Rumunia", "Holandia", "Dania", "Anglia", "Norwegia"];
export const MS = { futsal: { edycja: 2028, uefa: 7, druzyn: 24 }, plaza: { edycja: 2027, gospodarz2027: "Salwador", europa: 4, druzyn: 16 } };
zarejestruj({
  kod: "msFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🌍", organ: "FIFA (eliminacje — UEFA)", kadra: nazwaKadry("fA"), ranking: "tak",
  nazwa: (R) => `Mistrzostwa Świata w futsalu ${R} (z eliminacjami UEFA)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = MS.futsal.edycja; R <= y + 2; R += 4) out.push({ sezon: R, od: `${R - 2}-07-20` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "msFutsal", R, "druzyny"); const eu = [...UEFA_FUTSAL, "Wyspy Owcze"];
    return [...eu.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()), polska: k === "Polska" || undefined })),
      ...POZA_UEFA_FUTSAL.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "futsal", k, r.f()) }))];
  },
  etapy: (R) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); return [
    { kod: "wst", nazwa: "eliminacje UEFA — runda wstępna", data: `${R - 1}-01-26`, typ: "grupy", wchodza: N(24, 24), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "gl", nazwa: "eliminacje UEFA — runda główna", data: `${R - 1}-04-02`, typ: "grupy", wchodza: N(24, 0), grupa: 3, rewanz: true, awans: 1, najlepsze: { miejsce: 2, ile: 8 }, dni: [0, 3, 6, 182, 185, 188] },
    { kod: "el", nazwa: "eliminacje UEFA — runda elitarna", data: `${R}-03-14`, typ: "grupy", grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 4 }, neutralny: true, dni: [0, 2, 4] },
    { kod: "po", nazwa: "eliminacje UEFA — baraże", data: `${R}-04-14`, typ: "dwumecz", zEtapu: ["el"], wycinek: { el: [5, 9] }, dni: [0, 4] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-10-07`, typ: "grupy", zEtapu: ["el", "po"], wycinek: { el: [0, 5] }, wchodza: N(POZA_UEFA_FUTSAL.length, 48), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 4 }, neutralny: true, dni: [0, 3, 6] },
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
    const r = losFP(s, "reprFP", "msPlaza", R, "druzyny"); const gosp = R === MS.plaza.edycja ? MS.plaza.gospodarz2027 : "gospodarz (nieogłoszony)";
    return [...EUROPA_PLAZA.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()), polska: k === "Polska" || undefined })),
      ...POZA_UEFA_PLAZA.map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()) })), { nazwa: gosp, kraj: gosp, sila: silaRank(s, "plaza", gosp, r.f()) }];
  },
  etapy: (R) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); return [
    { kod: "kg", nazwa: "kwalifikacje europejskie — faza grupowa", data: `${R - 1}-10-04`, typ: "grupy", wchodza: N(24, 0), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 4 }, neutralny: true, dni: [0, 1, 2] },
    { kod: "k16", nazwa: "kwalifikacje europejskie — 1/8 finału", data: `${R - 1}-10-08`, typ: "ko", neutralny: true },
    { kod: "kf", nazwa: "kwalifikacje europejskie — grupy finałowe", data: `${R - 1}-10-10`, typ: "grupy", grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
    { kod: "g", nazwa: "turniej finałowy — faza grupowa", data: `${R}-05-01`, typ: "grupy", zEtapu: ["kf"], wchodza: N(POZA_UEFA_PLAZA.length + 1, 24), grupa: 4, awans: 2, neutralny: true, dni: [0, 2, 4] },
    { kod: "cf", nazwa: "ćwierćfinał", data: `${R}-05-07`, typ: "ko", neutralny: true },
    { kod: "f4", nazwa: "półfinały, mecz o 3. miejsce i finał", data: `${R}-05-09`, typ: "final4", neutralny: true, dni: [0, 2] },
  ]; },
  osoba: polskaKadra("pA"),
});

//  • H22 — Euro Beach Soccer League (BSWW, reprezentacje): beachsoccer.com — sezon 2025: Superfinał Dywizji A w Viareggio (9–14.09.2025),
//    8 drużyn w 2 grupach po 4; 4 ostatnie drużyny Dywizji A grają rundę spadkową — 2 spadają (2025: Łotwa i Gruzja po porażkach z Turcją
//    i Estonią); awans: finał Dywizji B 6 drużyn (2 grupy po 3), zwycięzcy półfinałów (2) awansują (2025: Litwa i Rumunia). Sezon 2026
//    (en.wikipedia — źródło wtórne): wygrała Hiszpania, 2. Włochy, Polska — 5. w Dywizji A; Dywizja B — Azerbejdżan (beachsoccer.com).
//    Sezon 2026 rozegrany przed startem gry / w trakcie — gra zaczyna od 2027.
// MODEL GRY: Dywizja A — 12 drużyn (jak w 2025), faza zasadnicza w 3 grupach po 4 (turnieje maj–lipiec), do Superfinału 2 najlepsze z grup
// i 2 najlepsze trzecie; pozostałe 4 — runda spadkowa w parach (przegrani spadają); Superfinał: 2 grupy po 4, finał zwycięzców grup, mecz
// o 3. miejsce drugich drużyn; Dywizja B — 10 drużyn w 2 grupach po 5 (lipiec), po 3 najlepsze do finału B (2 grupy po 3), półfinały —
// zwycięzcy awansują; skład dywizji w kolejnych sezonach — awanse i spadki z poprzedniej edycji; siła; terminy.
export const EBSL = { odRoku: 2027, dywizjaA2027: ["Hiszpania", "Włochy", "Portugalia", "Białoruś", "Polska", "Ukraina", "Szwajcaria", "Francja", "Dania", "Turcja", "Estonia", "Litwa"],
  dywizjaB2027: ["Azerbejdżan", "Rumunia", "Łotwa", "Gruzja", "Niemcy", "Grecja", "Węgry", "Czechy", "Mołdawia", "Anglia"] };
HISTORIA_REPREZENTACJI.push({ nazwa: "Euro Beach Soccer League 2026", dysc: "plaza", wynik: "zwycięzca: Hiszpania, 2. Włochy; Dywizja B: Azerbejdżan", polska: "5. miejsce w Dywizji A" });
export function dywizjeEBSL(s: StanGry, R: number): { A: string[]; B: string[] } {
  const prev = odczytSwiata(s)?.[`ebsl|${R - 1}`];
  if (!prev?.koniec) return { A: EBSL.dywizjaA2027, B: EBSL.dywizjaB2027 };
  const n = (i: number) => prev.druzyny[i].kraj; const sp = prev.etapy.find((x) => x.kod === "spad"), aw = prev.etapy.find((x) => x.kod === "bsf");
  const spadli = sp ? sp.mecze.map((m) => n(wygranyT(m) === m.a ? m.b : m.a)) : []; const awans = aw ? aw.awans.slice(0, 2).map(n) : [];
  const A = prev.druzyny.slice(0, 12).map((d) => d.kraj).filter((k) => !spadli.includes(k)).concat(awans);
  const B = prev.druzyny.slice(12).map((d) => d.kraj).filter((k) => !awans.includes(k)).concat(spadli);
  return { A, B };
}
zarejestruj({
  kod: "ebsl", dysc: "plaza", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🏖", organ: "Beach Soccer Worldwide (BSWW)", kadra: nazwaKadry("pA"), ranking: "tak",
  nazwa: (R) => `Euro Beach Soccer League ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return y >= EBSL.odRoku ? [{ sezon: y, od: `${y}-04-15` }] : []; },
  druzyny: (s, R) => { const r = losFP(s, "reprFP", "ebsl", R, "druzyny"); const { A, B } = dywizjeEBSL(s, R); const lista = [...EBSL.dywizjaA2027, ...EBSL.dywizjaB2027];
    void lista; return [...A, ...B].map((k) => ({ nazwa: k, kraj: k, sila: silaRank(s, "plaza", k, r.f()), polska: k === "Polska" || undefined })); },
  etapy: (R) => { const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i); return [
    { kod: "a", nazwa: "Dywizja A — faza zasadnicza", data: `${R}-05-20`, typ: "grupy", wchodza: N(12, 0), grupa: 4, awans: 2, najlepsze: { miejsce: 3, ile: 2 }, neutralny: true, dni: [0, 30, 60] },
    { kod: "b", nazwa: "Dywizja B — faza zasadnicza", data: `${R}-07-15`, typ: "grupy", zEtapu: [], wchodza: N(10, 12), grupa: 5, awans: 3, neutralny: true, dni: [0, 1, 2, 3, 4] },
    { kod: "spad", nazwa: "Dywizja A — runda spadkowa", data: `${R}-09-10`, typ: "ko", zEtapu: ["a"], reszta: true, neutralny: true },
    { kod: "bf", nazwa: "Dywizja B — finał (grupy)", data: `${R}-09-09`, typ: "grupy", zEtapu: ["b"], grupa: 3, awans: 2, neutralny: true, dni: [0, 1, 2] },
    { kod: "bsf", nazwa: "Dywizja B — półfinały o awans", data: `${R}-09-12`, typ: "ko", zEtapu: ["bf"], neutralny: true },
    { kod: "sfg", nazwa: "Superfinał — grupy", data: `${R}-09-09`, typ: "grupy", zEtapu: ["a"], grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 2] },
    { kod: "o3", nazwa: "Superfinał — mecz o 3. miejsce", data: `${R}-09-14`, typ: "ko", zEtapu: ["sfg"], pary: [[[0, 2], [1, 2]]], neutralny: true },
    { kod: "f", nazwa: "Superfinał — finał", data: `${R}-09-14`, typ: "ko", zEtapu: ["sfg"], pary: [[[0, 1], [1, 1]]], neutralny: true },
  ]; },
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
