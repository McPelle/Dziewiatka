// Sesja 3 (2.1.19) — europejskie puchary klubowe w hali i na plaży, w tle (wersja streszczona). Los: losFP "europaFP".
//  • H16 — Liga Mistrzów UEFA w futsalu (UEFA Futsal Champions League): Regulamin UEFA Futsal Champions League 2026/27, art. 14 (faza
//    kwalifikacyjna w mini-turniejach 3–4 drużyn u jednego z klubów, 3/1/0; Path A — obrońca tytułu i kluby z miejsc 1–11 i 16–19 rankingu;
//    pozostałe — runda wstępna albo Path B; z rundy wstępnej zwycięzcy grup i najlepsze drugie drużyny → Path B; do 1/8: trzy pierwsze drużyny
//    grup Path A i zwycięzcy grup Path B); uefa.com „2026/27 UEFA Futsal Champions League dates, format”: Path A 4 grupy po 4 (awans 3),
//    Path B 4 grupy po 4 (awans zwycięzców), 1/8 i 1/4 w dwumeczach (drużyny z miejsc 1–2 Path A grają pierwszy mecz 1/8 na wyjeździe), turniej
//    finałowy 4 drużyn z meczem o 3. miejsce; terminy 2026/27: runda wstępna 25–30.08.2026, runda główna 27–31.10, 1/8 23.11 i 4.12,
//    1/4 8 i 19.02.2027, finały 7 i 9.05.2027 (Biel/Bienne); każda federacja — mistrz, trzy najwyżej sklasyfikowane w rankingu reprezentacji —
//    po dwa kluby (2025/26 i 2026/27: Portugalia, Hiszpania, Kazachstan, Ukraina); Rosja wykluczona. Mistrz Polski 2025/26 Piast Gliwice — runda
//    główna, Path B, grupa 5 (gospodarz) z Buba Mara, Araz-Naxçivan i Újpest (uefa.com „Main round groups”).
// MODEL GRY (README): od 2.1.22 — patrz audyt przy `ZGLOSZENIA_UFCL_2026` (56 zgłoszeń z losowania 2026/27); format sprzed 2.1.22
// (44 zgłoszenia) zostaje tylko dla edycji już zapisanych (`etapyUFCLStare`). Terminy sezonów od 2027/28 — te same dni i miesiące.
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { odczytSwiata, type DefEtapu, type DruzynaT } from "./turniej";
import { zarejestruj } from "./swiat";

/** Kolejność federacji (model siły reprezentacji — reprezentacje.ts; od 2.1.22 kluby UFCL mają siłę z rankingu zgłoszeń `ZGLOSZENIA_UFCL_2026`). */
export const FEDERACJE_FUTSAL = ["Hiszpania", "Portugalia", "Kazachstan", "Ukraina", "Chorwacja", "Francja", "Włochy", "Słowenia", "Czechy", "Serbia", "Gruzja",
  "Polska", "Bośnia i Hercegowina", "Azerbejdżan", "Węgry", "Rumunia", "Belgia", "Holandia", "Finlandia", "Słowacja", "Armenia", "Łotwa", "Litwa",
  "Bułgaria", "Macedonia Północna", "Czarnogóra", "Albania", "Mołdawia", "Szwecja", "Dania", "Norwegia", "Niemcy", "Anglia", "Szwajcaria", "Austria"];
/** 2026/27 — grupa 5 Path B po rundzie wstępnej (uefa.com „Main round groups”; Buba Mara i Újpest — zwycięzcy rundy wstępnej). Dane referencyjne. */
export const GRUPA_PIASTA_2026 = [{ nazwa: "Piast Gliwice", kraj: "Polska" }, { nazwa: "Buba Mara", kraj: "Bośnia i Hercegowina" }, { nazwa: "Araz-Naxçivan", kraj: "Azerbejdżan" }, { nazwa: "Újpest", kraj: "Węgry" }];
export const UFCL = { pathA: 16, pathB: 8, wstepna: 32, terminy2026: { losowanie: "07-08", wstepna: "08-25", glowna: "10-27", r16: ["11-23", "12-04"], cf: ["02-08", "02-19"], finaly: ["05-07", "05-09"] }, zgloszen: 56, stare: 44 };

/** Mistrz Polski w futsalu sezonu R−1/R (zwycięzca play-off z gry; 2025/26 — Piast Gliwice). */
export function mistrzPolskiFutsal(s: StanGry, R: number): string {
  const F = stanFP(s).finaly?.[`po|fEkstra|${R - 1}|PL`]; if (F?.rozliczone || F?.klasyfikacja?.length) return F!.druzyny[F!.klasyfikacja[0]].nazwa;
  return "Piast Gliwice"; // 2025/26 — mistrz Polski (uefa.com: Piast w rundzie głównej 2026/27); kolejne sezony bez play-off w grze — model: ostatni znany
}
const iso = (R: number, md: string) => `${R}-${md}`;

// 2.1.22 (b) — audyt formatu UFCL względem źródeł (uefa.com; editorial.uefa.com „UEFA Futsal Champions League 2026/27 Preliminary & Main
//   Round Draw Procedure”, 8.07.2026, i „Round of 16 and Quarter-Finals – Draw Procedure”, 4.11.2026):
//   ✓ Path A — „the titleholder, Sporting Clube de Portugal, the top 11 teams and the teams ranked 16 to 19”, 4 grupy po 4, „the top three
//     teams of each group … qualify for the Round of 16”; terminy (losowanie 8.07, wstępna 25–30.08, główna 27.10–1.11, 1/8 23.11 i 4.12,
//     1/4 8 i 19.02, finały 7 i 9.05.2027); mini-turnieje 4 drużyn, 3/1/0; Final Four z meczem o 3. miejsce.
//   ✗ → poprawione: „a total of 56 clubs from 52 national associations entered” (było 44); runda wstępna — „clubs ranked 24 to 55. The 32 teams
//     are split into eight groups of four … The eight group winners qualify for Main Round Path B” (było 12 drużyn, 3 grupy i najlepsza druga);
//     Path B — „the eight Preliminary Round winners and the teams ranked 12 to 15 and 20 to 23” (było 12 + 4); grupy 2026/27 — z losowania
//     8.07.2026 (wszystkie trzy rundy; zwycięzcy rundy wstępnej na pozycjach Path B z losowania, wymiana przy parach zakazanych: „Armenia –
//     Azerbaijan, Kosovo – Bosnia-Herzegovina, Kosovo – Serbia, Ukraine – Belarus … exchanged with the team occupying the same position in the
//     next suitable Main Round Path B group”); 1/8 — losowanie z dwóch koszyków: „group winners and runners-up from the Main Round Path A are
//     seeded and play the second leg at home. The third-placed clubs from Main Round Path A and the group winners from Main Round Path B are
//     unseeded and play the first leg at home” (było: pary bez losowania); „Ukrainian and Belarusian clubs cannot be drawn against each other”;
//     1/4 — „pre-determined” drabinką 1/8 (było: osobne losowanie po 1/8); Białoruś (FC Stalitsa Minsk w Path A) — w lidze, nie wykluczona.
//   MODEL GRY: dokładne miejsca w rankingu współczynników (znamy tylko przedziały koszyków), kolejność pozycji 3/4 zwycięzców rundy wstępnej
//     w grupach Path B (poza wymianą Unisport — Újpest, którą uefa.com opisuje), drabinka 1/4 (mecz 1–2, 3–4 … — obraz drabinki w PDF bez
//     tekstu), gospodarz 1. meczu 1/4, pary półfinałów, mecze mini-turniejów na obiekcie neutralnym (u UEFA — u gospodarza grupy), siła klubów
//     z miejsca w rankingu, sezony od 2027/28: te same przedziały i federacje co 2026/27 (etykiety „<kraj> — mistrz”), mistrz Polski
//     w miejscu Piasta (rankingi 12–15, Path B), obrońca tytułu w miejscu Sporting CP. United Galati (ROU) wycofał się z rundy głównej 2026/27
//     (uefa.com „Main round groups”) — daty wycofania brak w źródle, w grze gra (świat od 20.07.2026).
/** Pozycja w losowaniu → przedział rankingu współczynników (Draw Procedure 2026/27). */
const PRZEDZIALY: Record<string, [number, number]> = { A1: [0, 3], A2: [4, 7], A3: [8, 11], A4: [16, 19], B1: [12, 15], B2: [20, 23], W1: [24, 31], W2: [32, 39], W3: [40, 47], W4: [48, 55] };
type ZgloszenieUFCL = { nazwa: string; kraj: string; poz: keyof typeof PRZEDZIALY };
const z = (nazwa: string, kraj: string, poz: ZgloszenieUFCL["poz"]): ZgloszenieUFCL => ({ nazwa, kraj, poz });
/** 2026/27 — 56 klubów z losowania 8.07.2026 (indeksy: 0–15 Path A, 16–23 Path B, 24–55 runda wstępna — grupy A–H po 4, pozycje 1–4). */
export const ZGLOSZENIA_UFCL_2026: ZgloszenieUFCL[] = [
  z("Sporting CP", "Portugalia", "A1"), z("Barça", "Hiszpania", "A1"), z("Kairat Almaty", "Kazachstan", "A1"), z("Benfica", "Portugalia", "A1"),
  z("ElPozo Murcia", "Hiszpania", "A2"), z("Semey", "Kazachstan", "A2"), z("Étoile Lavalloise", "Francja", "A2"), z("Sporting Anderlecht", "Belgia", "A2"),
  z("HIT Kyiv", "Ukraina", "A3"), z("United Galati", "Rumunia", "A3"), z("Olmissum", "Chorwacja", "A3"), z("Lučenec", "Słowacja", "A3"),
  z("Futsal Minerva", "Szwajcaria", "A4"), z("TFK Beitar", "Łotwa", "A4"), z("Stalitsa Minsk", "Białoruś", "A4"), z("Tigers Roermond", "Holandia", "A4"),
  z("Piast Gliwice", "Polska", "B1"), z("Loznica-Grad 2018", "Serbia", "B1"), z("Kauno Žalgiris", "Litwa", "B1"), z("Luxol St. Andrews", "Malta", "B1"),
  z("L84 Torino", "Włochy", "B2"), z("Differdange 03", "Luksemburg", "B2"), z("Araz-Naxçivan", "Azerbejdżan", "B2"), z("Athletic Futsal", "Ukraina", "B2"),
  z("Vrhnika", "Słowenia", "W1"), z("Athletic Club Graz", "Austria", "W2"), z("Proekt", "Macedonia Północna", "W3"), z("Maccabi Netanya", "Izrael", "W4"),
  z("Hjørring", "Dania", "W1"), z("Tirana Futsal", "Albania", "W2"), z("APOEL Nicosia", "Cypr", "W3"), z("Cardiff", "Walia", "W4"),
  z("Buba Mara", "Bośnia i Hercegowina", "W1"), z("CIU", "Gruzja", "W2"), z("Utleira", "Norwegia", "W3"), z("Lynx", "Gibraltar", "W4"),
  z("Drenica", "Kosowo", "W1"), z("Újpest", "Węgry", "W2"), z("Murata", "San Marino", "W3"), z("Sakarya Karasu 1933", "Turcja", "W4"),
  z("Weilimdorf", "Niemcy", "W1"), z("Tallinn B.P.", "Estonia", "W2"), z("Unisport", "Armenia", "W3"), z("Reykjavik", "Islandia", "W4"),
  z("Doukas", "Grecja", "W1"), z("Blue Magic Dublin", "Irlandia", "W2"), z("Sparta Belfast", "Irlandia Północna", "W3"), z("London Genesis", "Anglia", "W4"),
  z("Chrudim", "Czechy", "W1"), z("Studentski Dom", "Czarnogóra", "W2"), z("Kalmar", "Szwecja", "W3"), z("Saltires", "Szkocja", "W4"),
  z("Futsal Mad Max", "Finlandia", "W1"), z("Clic Chişinău", "Mołdawia", "W2"), z("Amigo Northwest", "Bułgaria", "W3"), z("Ranger's", "Andora", "W4"),
];
/** Grupy z losowania 8.07.2026 (indeksy zgłoszeń; ≥ 1000 — zwycięzca grupy rundy wstępnej A…H). Path B przed wymianą par zakazanych. */
export const LOSOWANIE_UFCL_2026 = {
  wstepna: Array.from({ length: 8 }, (_, g) => [24 + 4 * g, 25 + 4 * g, 26 + 4 * g, 27 + 4 * g]),
  pathA: [[1, 5, 11, 12], [2, 7, 9, 13], [0, 6, 10, 14], [3, 4, 8, 15]],
  pathB: [[16, 22, 1002, 1004], [18, 21, 1005, 1003], [19, 20, 1007, 1001], [17, 23, 1000, 1006]],
};
export const ZAKAZANE_UFCL: [string, string][] = [["Armenia", "Azerbejdżan"], ["Kosowo", "Bośnia i Hercegowina"], ["Kosowo", "Serbia"], ["Ukraina", "Białoruś"]];
/** Indeks miejsca mistrza Polski (Path B, pozycja 1 — rankingi 12–15; 2026/27 Piast Gliwice). */
export const MIEJSCE_POLSKI_UFCL = 16;

/** Mistrz Polski jest obrońcą tytułu (gra z pozycji 0): jego miejsce mistrza kraju nie przepada na „drugą drużynę Polski”, tylko
 *  przechodzi na kolejną federację rankingu (kolejność `FEDERACJE_FUTSAL`) — pierwszą, która ma jedno zgłoszenie (cztery najwyższe
 *  mają już po dwa). MODEL według zasady UEFA o wolnym miejscu z listy dostępu (rebalancing); dokładny ranking współczynników
 *  nieznany — patrz luki w README. */
export function federacjaZaObronceUFCL(): string {
  const n: Record<string, number> = {}; for (const x of ZGLOSZENIA_UFCL_2026) n[x.kraj] = (n[x.kraj] ?? 0) + 1;
  return FEDERACJE_FUTSAL.find((k) => k !== "Polska" && n[k] === 1) ?? "Chorwacja";
}

/** Zgłoszenia do edycji R/R+1 — jedna funkcja dla wszystkich klubów (AI i klub gracza): mistrz Polski z `mistrzPolskiFutsal`. Los „ufclFormat”. */
export function zgloszeniaUFCL(s: StanGry, R: number): DruzynaT[] {
  const r = losFP(s, "ufclFormat", R, "sila"); const licz: Record<string, number> = {}; const mp = mistrzPolskiFutsal(s, R);
  const prev = odczytSwiata(s)?.[`ufcl|${R - 1}`]; const obronca = prev?.klasyfikacja ? prev.druzyny[prev.klasyfikacja[0]] : undefined;
  return ZGLOSZENIA_UFCL_2026.map((x, i) => {
    const [lo, hi] = PRZEDZIALY[x.poz]; const ranga = lo + (i % (hi - lo + 1)); const sila = Math.round(88 - ranga * 0.7 + (r.f() - 0.5) * 8);
    if (R === 2026) return { nazwa: x.nazwa, kraj: x.kraj, sila, polska: x.kraj === "Polska" || undefined };
    if (i === 0 && obronca) return { nazwa: obronca.nazwa, kraj: obronca.kraj, sila: obronca.sila, polska: obronca.kraj === "Polska" || undefined };
    if (i === MIEJSCE_POLSKI_UFCL) {
      if (obronca?.nazwa !== mp) return { nazwa: mp, kraj: "Polska", sila, polska: true };
      const kraj = federacjaZaObronceUFCL(); return { nazwa: `${kraj} — 2. drużyna`, kraj, sila };
    }
    const n = (licz[x.kraj] = (licz[x.kraj] ?? 0) + 1); return { nazwa: i === 0 ? "obrońca tytułu" : `${x.kraj} — ${n > 1 ? "2. drużyna" : "mistrz"}`, kraj: x.kraj, sila };
  });
}

/** Etapy formatu 2026/27 (56 zgłoszeń). */
function etapyUFCL(R: number): DefEtapu[] {
  const T = UFCL.terminy2026; const L = LOSOWANIE_UFCL_2026; const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
  return [
    { kod: "wst", nazwa: "runda wstępna", data: iso(R, T.wstepna), typ: "grupy", wchodza: N(32, 24), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4], grupyStale: L.wstepna },
    { kod: "A", nazwa: "runda główna — Path A", data: iso(R, T.glowna), typ: "grupy", zEtapu: [], wchodza: N(16, 0), grupa: 4, awans: 3, neutralny: true, dni: [0, 2, 4], grupyStale: L.pathA },
    { kod: "B", nazwa: "runda główna — Path B", data: iso(R, T.glowna), typ: "grupy", zEtapu: ["wst"], wchodza: N(8, 16), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4], grupyStale: L.pathB, zakazane: ZAKAZANE_UFCL },
    { kod: "r16", nazwa: "1/8 finału", data: iso(R, T.r16[0]), typ: "dwumecz", zEtapu: ["A", "B"], pule: { tag: "ufclFormat", rozstawieni: 8 }, zakazane: ZAKAZANE_UFCL, dni: [0, 11] },
    { kod: "cf", nazwa: "ćwierćfinał", data: iso(R + 1, T.cf[0]), typ: "dwumecz", drabinka: true, zakazane: ZAKAZANE_UFCL, dni: [0, 11] },
    { kod: "f4", nazwa: "turniej finałowy", data: iso(R + 1, T.finaly[0]), typ: "final4", neutralny: true, dni: [0, 2] },
  ];
}
/** Format sprzed 2.1.22 (44 zgłoszenia) — tylko dla edycji zapisanych wcześniej (zgodność zapisu). */
function etapyUFCLStare(R: number): DefEtapu[] {
  const T = UFCL.terminy2026; const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
  return [
    { kod: "wst", nazwa: "runda wstępna", data: iso(R, T.wstepna), typ: "grupy", wchodza: N(12, 28), grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 1 }, neutralny: true, dni: [0, 2, 4] },
    { kod: "A", nazwa: "runda główna — Path A", data: iso(R, T.glowna), typ: "grupy", zEtapu: [], wchodza: N(16, 0), grupa: 4, awans: 3, neutralny: true, dni: [0, 2, 4] },
    { kod: "B", nazwa: "runda główna — Path B", data: iso(R, T.glowna), typ: "grupy", zEtapu: ["wst"], wchodza: N(12, 16), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4], grupaStala: R === 2026 ? [16, 17, 18, 19] : undefined },
    { kod: "r16", nazwa: "1/8 finału", data: iso(R, T.r16[0]), typ: "dwumecz", zEtapu: ["A", "B"], pierwszyUSlabszego: true, dni: [0, 11] },
    { kod: "cf", nazwa: "ćwierćfinał", data: iso(R + 1, T.cf[0]), typ: "dwumecz", losuj: true, dni: [0, 11] },
    { kod: "f4", nazwa: "turniej finałowy", data: iso(R + 1, T.finaly[0]), typ: "final4", neutralny: true, dni: [0, 2] },
  ];
}

zarejestruj({
  kod: "ufcl", dysc: "futsal", rodzaj: "klubowe", tag: "europaFP", ikona: "⭐", organ: "UEFA",
  nazwa: (R) => `Liga Mistrzów UEFA w futsalu ${R}/${String(R + 1).slice(2)}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: iso(R, UFCL.terminy2026.losowanie) })); },
  druzyny: (s, R) => zgloszeniaUFCL(s, R),
  etapy: (R, E) => (E.druzyny.length === UFCL.stare ? etapyUFCLStare(R) : etapyUFCL(R)),
  osoba: (_s, _z, o, E) => { const u = o.udzial.futsal ?? o.historia.find((h) => h.dysc === "futsal" && h.sezon === E.sezon); const pl = u ? E.druzyny.findIndex((d) => d.polska && d.nazwa === u.druzyna) : -1; return pl >= 0 ? pl : undefined; },
});

//  • H17 — Euro Winners Cup (BSWW, piłka nożna plażowa, kluby): beachsoccer.com — edycja 2026: 7–14.06.2026, Nazaré (Estádio do Viveiro),
//    faza grupowa w grupach A–I, potem faza pucharowa. Edycja 2026 rozegrana przed startem gry (20.07.2026) — gra zaczyna od 2027.
// 2.1.22 (b) — audyt względem beachsoccer.com „Euro Winners Cup & Challenge Group Stage Draw” (13.05.2026):
//   ✓ termin 7–14.06, Nazaré, grupy A–I; ✗ → poprawione: „Nine groups of four teams” = 36 klubów (było 35, wg en.wikipedia); „the nine group
//   winners and five best runners-up advance automatically to the Round of 16. The remaining four runners-up compete in play-off matches for the
//   final two spots in the knockout stage” (było 7 najlepszych drugich bez baraży); półfinały 13.06 i finał 14.06 (beachsoccer.com — wyniki
//   13.06.2026 i ostatni dzień turnieju; było 12 i 13.06); 1/8 — 11.06 („Euro Winners Cup 2026 quarter-finals defined!”, 11.06.2026).
//   Polska 2026: jeden klub — KP Łódź (beachsoccer.com „Participating Teams”; kraj wynika z nazwy, strona go nie podaje).
// MODEL GRY: kto z Polski jedzie (mistrz Polski z poprzedniego roku — BSWW nie publikuje zasad zgłoszeń), liczba klubów federacji (lista
// modelowa, Portugalia — gospodarz — 4), nazwy klubów zagranicznych (etykiety „<kraj> — mistrz”), baraż (najlepszy z 4 drugich z najsłabszym),
// pary 1/8 (losowanie: 8 zwycięzców grup A–H rozstawionych, reszta — model), dni baraży (10.06) i 1/4 (12.06), mecz o 3. miejsce, termin
// kolejnych lat — tydzień od pierwszej niedzieli czerwca. Edycje zapisane przed 2.1.22 (35 klubów) — stary format (`etapyEWCStare`).
export const FEDERACJE_PLAZA = ["Portugalia", "Hiszpania", "Włochy", "Białoruś", "Ukraina", "Szwajcaria", "Francja", "Polska", "Niemcy", "Turcja", "Azerbejdżan", "Gruzja",
  "Grecja", "Węgry", "Czechy", "Estonia", "Łotwa", "Litwa", "Mołdawia", "Rumunia", "Holandia", "Dania", "Anglia", "Norwegia"];
export const EWC = { druzyn: 36, grup: 9, zDrugich: 5, baraz: 4, stare: 35, wieleKlubow: { Portugalia: 4, Hiszpania: 3, Włochy: 3, Ukraina: 2, Szwajcaria: 2, Białoruś: 2, Francja: 2, Niemcy: 2 } as Record<string, number>, odRoku: 2027 };
/** Mistrz Polski w piłce plażowej roku R (turniej finałowy MP z gry). */
export function mistrzPolskiPlaza(s: StanGry, R: number): string | undefined {
  const F = Object.values(stanFP(s).finaly ?? {}).find((x) => x.typ === "mp" && x.sezon === R && x.klasyfikacja.length); return F ? F.druzyny[F.klasyfikacja[0]].nazwa : undefined;
}
const niedzielaCzerwca = (R: number) => { const x = new Date(R, 5, 1); while (x.getDay() !== 0) x.setDate(x.getDate() + 1); return `${R}-06-${String(x.getDate()).padStart(2, "0")}`; };
/** Uczestnicy Euro Winners Cup roku R — jedna funkcja dla klubów AI i klubu gracza (mistrz Polski z `mistrzPolskiPlaza`). Los „ewcFormat”. */
export function zgloszeniaEWC(s: StanGry, R: number): DruzynaT[] {
  const r = losFP(s, "ewcFormat", R, "sila"); const D: DruzynaT[] = [];
  const sila = (k: string, n: number) => Math.round(86 - Math.max(0, FEDERACJE_PLAZA.indexOf(k)) * 1.3 - n * 4 + (r.f() - 0.5) * 8);
  for (const k of FEDERACJE_PLAZA) for (let n = 0; n < (EWC.wieleKlubow[k] ?? 1); n++) {
    if (k === "Polska") { const mp = mistrzPolskiPlaza(s, R - 1); D.push({ nazwa: mp ?? "Polska — mistrz", kraj: k, sila: sila(k, 0), polska: true }); continue; }
    D.push({ nazwa: `${k} — ${n ? `${n + 1}. drużyna` : "mistrz"}`, kraj: k, sila: sila(k, n) });
  }
  return D.slice(0, EWC.druzyn);
}
function etapyEWC(R: number): DefEtapu[] { const d = niedzielaCzerwca(R); return [
  { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: EWC.grup }, neutralny: true, dni: [0, 1, 2] },
  { kod: "po", nazwa: "baraż o 1/8 finału", data: d, typ: "ko", zEtapu: ["g"], wycinek: { g: [EWC.grup + EWC.zDrugich, 2 * EWC.grup] }, neutralny: true, dni: [3] },
  { kod: "r16", nazwa: "1/8 finału", data: d, typ: "ko", zEtapu: ["g", "po"], wycinek: { g: [0, EWC.grup + EWC.zDrugich] }, pule: { tag: "ewcFormat", rozstawieni: 8 }, neutralny: true, dni: [4] },
  { kod: "cf", nazwa: "ćwierćfinał", data: d, typ: "ko", neutralny: true, dni: [5] },
  { kod: "f4", nazwa: "półfinały i finał", data: d, typ: "final4", neutralny: true, dni: [6, 7] },
]; }
function etapyEWCStare(R: number): DefEtapu[] { const d = niedzielaCzerwca(R); return [
  { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 7 }, neutralny: true, dni: [0, 1, 2] },
  { kod: "r16", nazwa: "1/8 finału", data: d, typ: "ko", neutralny: true, dni: [3] },
  { kod: "cf", nazwa: "ćwierćfinał", data: d, typ: "ko", neutralny: true, dni: [4] },
  { kod: "f4", nazwa: "półfinały i finał", data: d, typ: "final4", neutralny: true, dni: [5, 6] },
]; }
zarejestruj({
  kod: "ewc", dysc: "plaza", rodzaj: "klubowe", tag: "europaFP", ikona: "⭐", organ: "Beach Soccer Worldwide (BSWW)",
  nazwa: (R) => `Euro Winners Cup ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return y >= EWC.odRoku ? [{ sezon: y, od: `${y}-05-01` }] : []; },
  druzyny: (s, R) => zgloszeniaEWC(s, R),
  etapy: (R, E) => (E.druzyny.length === EWC.stare ? etapyEWCStare(R) : etapyEWC(R)),
  osoba: (_s, _z, o, E) => { const pl = E.druzyny.findIndex((d) => d.polska); const h = [...(o.udzial.plaza ? [o.udzial.plaza] : []), ...o.historia].find((x) => x.dysc === "plaza" && x.sezon >= E.sezon - 1); return pl >= 0 && h && h.druzyna === E.druzyny[pl].nazwa ? pl : undefined; },
});
