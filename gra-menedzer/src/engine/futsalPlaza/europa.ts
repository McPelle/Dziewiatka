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
// MODEL GRY (README): liczba zgłoszeń (44: 16 Path A, 12 Path B, 12 w rundzie wstępnej), przydział federacji do ścieżek i siła klubów
// (kolejność federacji — model), nazwy klubów spoza Polski (etykieta „<kraj> — mistrz” — nie wymyślamy nazw; poza grupą Piasta 2026/27),
// mecze mini-turniejów na obiekcie neutralnym, losowanie 1/4, pary Final Four, terminy sezonów od 2027/28 (te same dni i miesiące).
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { odczytSwiata, type DruzynaT } from "./turniej";
import { zarejestruj } from "./swiat";

/** Kolejność federacji (model siły i przydziału do ścieżek; Rosja wykluczona przez UEFA). */
export const FEDERACJE_FUTSAL = ["Hiszpania", "Portugalia", "Kazachstan", "Ukraina", "Chorwacja", "Francja", "Włochy", "Słowenia", "Czechy", "Serbia", "Gruzja",
  "Polska", "Bośnia i Hercegowina", "Azerbejdżan", "Węgry", "Rumunia", "Belgia", "Holandia", "Finlandia", "Słowacja", "Armenia", "Łotwa", "Litwa",
  "Bułgaria", "Macedonia Północna", "Czarnogóra", "Albania", "Mołdawia", "Szwecja", "Dania", "Norwegia", "Niemcy", "Anglia", "Szwajcaria", "Austria"];
export const DWA_KLUBY_2026 = ["Portugalia", "Hiszpania", "Kazachstan", "Ukraina"];
/** 2026/27 — prawdziwa grupa 5 Path B (uefa.com). */
export const GRUPA_PIASTA_2026 = [{ nazwa: "Piast Gliwice", kraj: "Polska" }, { nazwa: "Buba Mara", kraj: "Bośnia i Hercegowina" }, { nazwa: "Araz-Naxçivan", kraj: "Azerbejdżan" }, { nazwa: "Újpest", kraj: "Węgry" }];
export const UFCL = { pathA: 16, pathB: 12, wstepna: 12, terminy2026: { losowanie: "07-08", wstepna: "08-25", glowna: "10-27", r16: ["11-23", "12-04"], cf: ["02-08", "02-19"], finaly: ["05-07", "05-09"] } };

const silaFed = (kraj: string, f: number, druga = false) => { const i = Math.max(0, FEDERACJE_FUTSAL.indexOf(kraj)); return Math.round(88 - i * 1.1 - (druga ? 5 : 0) + (f - 0.5) * 8); };
/** Mistrz Polski w futsalu sezonu R−1/R (zwycięzca play-off z gry; 2025/26 — Piast Gliwice). */
export function mistrzPolskiFutsal(s: StanGry, R: number): string {
  const F = stanFP(s).finaly?.[`po|fEkstra|${R - 1}|PL`]; if (F?.rozliczone || F?.klasyfikacja?.length) return F!.druzyny[F!.klasyfikacja[0]].nazwa;
  return "Piast Gliwice"; // 2025/26 — mistrz Polski (uefa.com: Piast w rundzie głównej 2026/27); kolejne sezony bez play-off w grze — model: ostatni znany
}
const iso = (R: number, md: string) => `${R}-${md}`;

zarejestruj({
  kod: "ufcl", dysc: "futsal", rodzaj: "klubowe", tag: "europaFP", ikona: "⭐", organ: "UEFA",
  nazwa: (R) => `Liga Mistrzów UEFA w futsalu ${R}/${String(R + 1).slice(2)}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: iso(R, UFCL.terminy2026.losowanie) })); },
  druzyny: (s, R) => {
    const r = losFP(s, "europaFP", "ufcl", R, "druzyny"); const D: DruzynaT[] = [];
    const prev = odczytSwiata(s)?.[`ufcl|${R - 1}`]; const obronca = prev?.klasyfikacja ? prev.druzyny[prev.klasyfikacja[0]] : undefined;
    const etyk = (k: string, druga = false) => ({ nazwa: `${k} — ${druga ? "2. drużyna" : "mistrz"}`, kraj: k, sila: silaFed(k, r.f(), druga) });
    // Path A (0–15): obrońca tytułu + mistrzowie i drugie kluby federacji z czołówki rankingu (model przydziału)
    D.push(obronca ? { ...obronca, polska: obronca.kraj === "Polska" || undefined } : { nazwa: "obrońca tytułu", kraj: "—", sila: 88 });
    for (const k of DWA_KLUBY_2026) D.push(etyk(k)); for (const k of DWA_KLUBY_2026) D.push(etyk(k, true));
    for (const k of ["Chorwacja", "Francja", "Włochy", "Słowenia", "Czechy", "Serbia", "Gruzja"]) D.push(etyk(k));
    // Path B (16–27): mistrz Polski (16) — 2026/27 z prawdziwą grupą 5; pozostali — model
    const mp = mistrzPolskiFutsal(s, R);
    if (R === 2026) for (const g of GRUPA_PIASTA_2026) D.push({ nazwa: g.nazwa, kraj: g.kraj, sila: silaFed(g.kraj, r.f()), polska: g.kraj === "Polska" || undefined });
    else { D.push({ nazwa: mp, kraj: "Polska", sila: silaFed("Polska", r.f()), polska: true }); for (const k of ["Bośnia i Hercegowina", "Azerbejdżan", "Węgry"]) D.push(etyk(k)); }
    for (const k of ["Rumunia", "Belgia", "Holandia", "Finlandia", "Słowacja", "Armenia", "Łotwa", "Litwa"]) D.push(etyk(k));
    // runda wstępna (28–39)
    for (const k of ["Bułgaria", "Macedonia Północna", "Czarnogóra", "Albania", "Mołdawia", "Szwecja", "Dania", "Norwegia", "Niemcy", "Anglia", "Szwajcaria", "Austria"]) D.push(etyk(k));
    return D;
  },
  etapy: (R) => { const T = UFCL.terminy2026; const N = (n: number, od: number) => Array.from({ length: n }, (_, i) => od + i);
    return [
      { kod: "wst", nazwa: "runda wstępna", data: iso(R, T.wstepna), typ: "grupy", wchodza: N(12, 28), grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: 1 }, neutralny: true, dni: [0, 2, 4] },
      { kod: "A", nazwa: "runda główna — Path A", data: iso(R, T.glowna), typ: "grupy", zEtapu: [], wchodza: N(16, 0), grupa: 4, awans: 3, neutralny: true, dni: [0, 2, 4] },
      { kod: "B", nazwa: "runda główna — Path B", data: iso(R, T.glowna), typ: "grupy", zEtapu: ["wst"], wchodza: N(12, 16), grupa: 4, awans: 1, neutralny: true, dni: [0, 2, 4], grupaStala: R === 2026 ? [16, 17, 18, 19] : undefined },
      { kod: "r16", nazwa: "1/8 finału", data: iso(R, T.r16[0]), typ: "dwumecz", zEtapu: ["A", "B"], pierwszyUSlabszego: true, dni: [0, 11] },
      { kod: "cf", nazwa: "ćwierćfinał", data: iso(R + 1, T.cf[0]), typ: "dwumecz", losuj: true, dni: [0, 11] },
      { kod: "f4", nazwa: "turniej finałowy", data: iso(R + 1, T.finaly[0]), typ: "final4", neutralny: true, dni: [0, 2] },
    ];
  },
  osoba: (_s, _z, o, E) => { const pl = E.druzyny.findIndex((d) => d.polska); const u = o.udzial.futsal ?? o.historia.find((h) => h.dysc === "futsal" && h.sezon === E.sezon); return pl >= 0 && u && u.druzyna === E.druzyny[pl].nazwa ? pl : undefined; },
});

//  • H17 — Euro Winners Cup (BSWW, piłka nożna plażowa, kluby): beachsoccer.com — edycja 2026: 7–14.06.2026, Nazaré (Estádio do Viveiro),
//    faza grupowa w grupach A–I, potem faza pucharowa; uczestnicy — kluby z lig krajowych (wg en.wikipedia „2026 Euro Winners Cup”, źródło
//    wtórne: 35 klubów z 23 krajów, grupy po 4, od 1/8 finału). Edycja 2026 rozegrana przed startem gry (20.07.2026) — gra zaczyna od 2027.
// MODEL GRY: 35 klubów (kraje z kilkoma klubami — model), 9 grup, do 1/8 zwycięzcy grup i 7 najlepszych drugich drużyn (regulamin BSWW
// niepublikowany: „play-off dla słabszych drugich” uproszczony), 1/8, 1/4, półfinały, o 3. miejsce i finał; termin — tydzień od pierwszej
// niedzieli czerwca; Polskę reprezentuje mistrz Polski w piłce plażowej z poprzedniego roku (turniej finałowy MP z gry).
export const FEDERACJE_PLAZA = ["Portugalia", "Hiszpania", "Włochy", "Białoruś", "Ukraina", "Szwajcaria", "Francja", "Polska", "Niemcy", "Turcja", "Azerbejdżan", "Gruzja",
  "Grecja", "Węgry", "Czechy", "Estonia", "Łotwa", "Litwa", "Mołdawia", "Rumunia", "Holandia", "Dania", "Anglia", "Norwegia"];
export const EWC = { druzyn: 35, grup: 9, zDrugich: 7, wieleKlubow: { Portugalia: 3, Hiszpania: 3, Włochy: 3, Ukraina: 2, Szwajcaria: 2, Białoruś: 2, Francja: 2, Niemcy: 2 } as Record<string, number>, odRoku: 2027 };
/** Mistrz Polski w piłce plażowej roku R (turniej finałowy MP z gry). */
export function mistrzPolskiPlaza(s: StanGry, R: number): string | undefined {
  const F = Object.values(stanFP(s).finaly ?? {}).find((x) => x.typ === "mp" && x.sezon === R && x.klasyfikacja.length); return F ? F.druzyny[F.klasyfikacja[0]].nazwa : undefined;
}
const niedzielaCzerwca = (R: number) => { const x = new Date(R, 5, 1); while (x.getDay() !== 0) x.setDate(x.getDate() + 1); return `${R}-06-${String(x.getDate()).padStart(2, "0")}`; };
zarejestruj({
  kod: "ewc", dysc: "plaza", rodzaj: "klubowe", tag: "europaFP", ikona: "⭐", organ: "Beach Soccer Worldwide (BSWW)",
  nazwa: (R) => `Euro Winners Cup ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return y >= EWC.odRoku ? [{ sezon: y, od: `${y}-05-01` }] : []; },
  druzyny: (s, R) => {
    const r = losFP(s, "europaFP", "ewc", R, "druzyny"); const D: DruzynaT[] = [];
    const sila = (k: string, n: number) => Math.round(86 - Math.max(0, FEDERACJE_PLAZA.indexOf(k)) * 1.3 - n * 4 + (r.f() - 0.5) * 8);
    for (const k of FEDERACJE_PLAZA) for (let n = 0; n < (EWC.wieleKlubow[k] ?? 1); n++) {
      if (k === "Polska") { const mp = mistrzPolskiPlaza(s, R - 1); D.push({ nazwa: mp ?? "Polska — mistrz", kraj: k, sila: sila(k, 0), polska: true }); continue; }
      D.push({ nazwa: `${k} — ${n ? `${n + 1}. drużyna` : "mistrz"}`, kraj: k, sila: sila(k, n) });
    }
    return D.slice(0, EWC.druzyn);
  },
  etapy: (R) => { const d = niedzielaCzerwca(R); return [
    { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupa: 4, awans: 1, najlepsze: { miejsce: 2, ile: EWC.zDrugich }, neutralny: true, dni: [0, 1, 2] },
    { kod: "r16", nazwa: "1/8 finału", data: d, typ: "ko", neutralny: true, dni: [3] },
    { kod: "cf", nazwa: "ćwierćfinał", data: d, typ: "ko", neutralny: true, dni: [4] },
    { kod: "f4", nazwa: "półfinały i finał", data: d, typ: "final4", neutralny: true, dni: [5, 6] },
  ]; },
  osoba: (_s, _z, o, E) => { const pl = E.druzyny.findIndex((d) => d.polska); const h = [...(o.udzial.plaza ? [o.udzial.plaza] : []), ...o.historia].find((x) => x.dysc === "plaza" && x.sezon >= E.sezon - 1); return pl >= 0 && h && h.druzyna === E.druzyny[pl].nazwa ? pl : undefined; },
});
