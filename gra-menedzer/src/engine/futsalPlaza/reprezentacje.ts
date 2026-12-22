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
import { zarejestruj } from "./swiat";
import type { DruzynaT } from "./turniej";

export const UEFA_FUTSAL = [...FEDERACJE_FUTSAL, "Cypr", "Izrael", "Grecja", "Kosowo", "Estonia", "Turcja", "Islandia", "Malta", "Andora", "San Marino", "Gibraltar", "Walia"];
export const KANDYDACI_EURO_2030 = ["Chorwacja", "Finlandia", "Francja", "Gruzja", "Kazachstan", "Polska", "Hiszpania"];
/** Turnieje rozegrane przed startem gry — zapis historyczny (źródła w README). */
export const HISTORIA_REPREZENTACJI = [
  { nazwa: "Mistrzostwa Europy w futsalu 2026 (Ryga, Kowno, Lublana)", dysc: "futsal" as const, wynik: "mistrz: Hiszpania (5:3 z Portugalią), 3. miejsce: Chorwacja", polska: "faza grupowa: Węgry 2:4, Włochy 0:4, Portugalia 2:3" },
];
const silaRepr = (lista: string[], kraj: string, f: number) => Math.round(86 - Math.max(0, lista.indexOf(kraj)) * 0.95 + (f - 0.5) * 8);
export const gospodarzEuro2030 = (s: StanGry) => losFP(s, "reprFP", "euro2030", "gospodarz").wybierz(KANDYDACI_EURO_2030);
const polskaKadra = (kod: string) => (s: StanGry, z: Parameters<typeof progKadry>[1], o: Parameters<typeof progKadry>[2], E: { druzyny: DruzynaT[] }) => (progKadry(s, z, o, kod) ? E.druzyny.findIndex((d) => d.polska) : undefined);

zarejestruj({
  kod: "euroFutsal", dysc: "futsal", rodzaj: "reprezentacje", tag: "reprFP", ikona: "🇪🇺", organ: "UEFA", kadra: nazwaKadry("fA"),
  nazwa: (R) => `Mistrzostwa Europy w futsalu ${R} (z eliminacjami)`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); const out: { sezon: number; od: string }[] = []; for (let R = 2030; R <= y + 3; R += 4) out.push({ sezon: R, od: `${R - 3}-09-30` }); return out.filter((x) => x.sezon >= y - 1); },
  druzyny: (s, R) => {
    const r = losFP(s, "reprFP", "euroFutsal", R, "druzyny"); const gosp = R === 2030 ? gospodarzEuro2030(s) : r.wybierz(UEFA_FUTSAL.slice(0, 20));
    const el = UEFA_FUTSAL.filter((k) => k !== gosp).slice(0, 46);
    return [...el, gosp].map((k) => ({ nazwa: k, kraj: k, sila: silaRepr(UEFA_FUTSAL, k, r.f()), polska: k === "Polska" || undefined }));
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
