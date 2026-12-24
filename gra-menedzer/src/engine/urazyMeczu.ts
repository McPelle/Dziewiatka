// 2.1.22 (sesja 2): JEDNA ścieżka urazów meczowych dla meczu symulowanego (mecz.ts: zagrajMecz) i meczu na żywo
// (meczNaZywo.ts: krokMinuty). Dotąd dwie różne: symulacja — szansa na drużynę na mecz KALIBRACJA.urazy.meczBaza × aura
// i boisko (murawa, stan płyty, szczebel) × sztab medyczny; na żywo — stałe 0,0016 na minutę bez boiska i sztabu, inny wybór
// poszkodowanego (bez „profesjonalisty”) i inna szansa ciężkiego urazu. Pomiar agenta IFAB (P52, 300 par na szczebel):
// symulacja o 0,05–0,21 urazu na mecz więcej na wszystkich 9 szczeblach. Wzorem jest symulacja (to ją kalibrowano: meczBaza);
// na żywo ta sama szansa na mecz rozłożona na 90 minut regulaminowych (Przepis 7 IFAB: 2 × 45 min).
import type { StanGry, Zawodnik } from "./types";
import { KALIBRACJA } from "./kalibracja";
import { modKontuzja } from "./sztab";
import { mnoznikUrazowSztabuAI } from "./rownowaga";
import { hakMurawyMeczu } from "./murawa/hak";
import { ryzykoNawrotu, mnoznikUrazuWarunkow, losujUraz, nadajUraz, TYPY_URAZOW, URAZ_PRZECIAZENIOWY } from "./urazy";
import { ochronaMiesniowa, ochronaMiesniowaKlubu } from "./generatorOkresuPrzygotowawczego/przygotowanie";
import { szansa, losInt, zLosem } from "./losuj";
import { ryzykoUrazuBudowy } from "./budowaGra";
import { ryzykoUrazuSprzetu } from "./generatorKorkow/wplyw";
import { detale, IDX } from "./umiejetnosci";

/** Minut regulaminowych (Przepis 7: dwie połowy po 45 min). */
export const MINUT_REGULAMINOWYCH = 90;

/** Mnożnik urazów meczu: aura (pogoda < 1) × boisko — murawa gospodarza, stan płyty (hak murawy), szczebel obsady, stan
 *  boiska w dniu meczu. Ta sama wartość co dotychczasowe `kontuzjaMn` w zagrajMecz. */
export function mnoznikUrazowMeczu(s: StanGry, domId: string, goscId: string, pogoda = 1, boisko = 1): number {
  const domMurawa = s.kluby[domId]?.murawa;
  const pObsady = Math.min(s.kluby[domId]?.poziom ?? 9, s.kluby[goscId]?.poziom ?? 9);
  const murH = hakMurawyMeczu(s, domId, goscId);
  const szczebel = domMurawa === "podgrzewana" ? 0.9 : domMurawa === "sztuczna" ? 1.12 : pObsady >= 7 ? 1.2 : pObsady >= 6 ? 1.1 : 1;
  return murH.urazy * szczebel * mnoznikUrazuWarunkow(pogoda, boisko);
}

// 2.1.20 (sesja 4): rozkład długości przerw wg badań — udział urazów drobnych (1–3 dni) i ciężkich wg szczebla. Przegląd
// systematyczny (J Clin Med 2023;12(19):6293, „Epidemiology of Injuries in Men's Professional and Amateur Football”, cz. II):
// zawodowcy 1–3 dni 27,9%, 4–7 24,5%, 8–28 33,6%, >28 13,3%; amatorzy 10,2% / 25,2% / 41,4% / 22,9%. Dotąd w grze 1–3 dni
// 1–4%, >28 dni 30–35%. Drobne urazy dochodzą do puli (szansa na mecz rośnie o ich udział), ciężkie rzadsze — dni absencji
// na mecz bez wzrostu. Częstość ok. 14–15 / 1000 h meczu (norma 27,5 — UEFA ECIS; pełna norma podwoiłaby urazy z absencją).
export const UDZIAL_LEKKICH = (poziom: number) => (poziom <= 3 ? 0.28 : 0.1);
const CIEZKI_BAZA = (poziom: number) => (poziom <= 3 ? 0.06 : 0.1);

// Sesja 5 (L2, MODEL GRY): przygotowanie do rundy chroni przed urazami MIĘŚNIOWYMI (tkanki miękkie bez kontaktu —
// urazy.ts: URAZ_PRZECIAZENIOWY), nie przed stłuczeniami i skręceniami. Ochrona f (0–0,18, przygotowanie.ts: ochronaMiesniowa)
// zmniejsza szansę drużyny o f̄ × m (f̄ — średnia kadry, m — udział urazów mięśniowych w puli), a w urazMeczowy uraz mięśniowy
// zostaje z prawdopodobieństwem (1 − f) / (1 − f × m), inaczej losowany jest uraz niemięśniowy: urazy mięśniowe × (1 − f),
// pozostałe bez zmian. Bez przygotowania (stare zapisy, rundy po 12. kolejce) f = 0 — losowania jak przed zmianą.
const wagaPuli = (re?: RegExp) => TYPY_URAZOW.filter((t) => !t.tylkoSztuczna && (!re || re.test(t.typ))).reduce((a, t) => a + t.waga, 0);
/** Udział urazów mięśniowych wśród urazów meczowych (drobne: połowa „przeciążenie mięśnia”, reszta wg wag puli). */
export const udzialUrazowMiesniowych = (poziom: number) => UDZIAL_LEKKICH(poziom) * 0.5 + (1 - UDZIAL_LEKKICH(poziom)) * wagaPuli(URAZ_PRZECIAZENIOWY) / wagaPuli();

/** Szansa urazu drużyny w meczu (symulacja: jedno losowanie; na żywo: rozłożona na minuty). */
export function szansaUrazuDruzyny(s: StanGry, klubId: string, mnMeczu: number): number {
  const poziom = s.kluby[klubId]?.poziom ?? 9;
  const ochrona = 1 - ochronaMiesniowaKlubu(s, klubId) * udzialUrazowMiesniowych(poziom); // L2: przygotowanie do rundy
  return KALIBRACJA.urazy.meczBaza * mnMeczu * (klubId === s.mojKlub ? modKontuzja(s) : mnoznikUrazowSztabuAI(s, klubId)) * ochrona / (1 - UDZIAL_LEKKICH(poziom));
}

/** Zderzenie głowami na żywo (lista2Reszta/naZywo.ts: urazyGlowy) — szansa na minutę i odsetek kończący się wstrząśnieniem
 *  mózgu (zejście, uraz). W symulacji wstrząśnienie jest jednym z typów urazu w tej samej puli (urazy.ts: MECHANIZMY), więc
 *  na żywo jego oczekiwany udział odejmujemy od szansy ogólnej — liczba urazów na mecz bez podwójnego liczenia. */
export const ZDERZENIE_GLOW = { naMinute: 0.0009, wstrzasnienie: 0.32, odMinuty: 3 } as const;
export const urazyGlowyNaDruzyne = () => ZDERZENIE_GLOW.naMinute * 0.5 * ZDERZENIE_GLOW.wstrzasnienie * (MINUT_REGULAMINOWYCH - ZDERZENIE_GLOW.odMinuty + 1);

/** Szansa urazu drużyny w jednej REGULAMINOWEJ minucie meczu na żywo (w doliczonym czasie — 0): suma po 90 minutach =
 *  szansa na mecz z symulacji (bez wstrząśnień ze zderzeń głowami, liczonych osobno). */
export const szansaUrazuNaMinute = (pMecz: number) => Math.max(0, pMecz - urazyGlowyNaDruzyne()) / MINUT_REGULAMINOWYCH;
/** Czy minuta meczu na żywo jest regulaminowa (nie doliczona): 1–45, 46–90, dogrywka 91–105, 106–120. */
export const minutaRegulaminowa = (polowa: number, min: number) => min <= (polowa === 1 ? 45 : polowa === 2 ? 90 : polowa === 3 ? 105 : 120);

/** Waga zawodnika przy wyborze poszkodowanego: podatność, cechy, nawrót, sprawność, budowa ciała, korki. */
export function wagaPoszkodowanego(s: StanGry, p: Zawodnik, domId: string): number {
  return (p.podatnosc ?? 1) * (p.cechy?.includes("kontuzjogenny") ? 1.9 : 1) * (p.cechy?.includes("profesjonalista") ? 0.7 : 1)
    * ryzykoNawrotu(s, p) * (1.15 - detale(p)[IDX.spraw] / 330) * ryzykoUrazuBudowy(p) * ryzykoUrazuSprzetu(s, p, domId);
}

/** Szansa, że uraz jest ciężki (podatni częściej); zawodowcy (szczeble 1–3) rzadziej — 2.1.20. */
export const szansaCiezkiegoUrazu = (p: Zawodnik, poziom = 9) => CIEZKI_BAZA(poziom) * Math.min(1.6, p.podatnosc ?? 1);

/** 2.1.20: uraz meczowy — jedna funkcja dla meczu symulowanego i na żywo: drobny uraz 1–3 dni (udział wg szczebla) albo
 *  uraz z puli (losujUraz) z ciężkością wg szczebla. */
export function urazMeczowy(s: StanGry, z: Zawodnik, klubId: string, murawa?: "podgrzewana" | "naturalna" | "sztuczna"): { typ: string; dni: number; ciezki: boolean } {
  const poziom = s.kluby[klubId]?.poziom ?? 9;
  const f = ochronaMiesniowa(s, z); // L2 (sesja 5): 0 bez przygotowania — wtedy bez dodatkowych losowań
  const zostaje = () => f <= 0 || szansa((1 - f) / (1 - f * udzialUrazowMiesniowych(poziom)));
  // losowanie silnika (losuj.ts: rnd) — w meczu na żywo strumień meczu z ziarnem (zLosem), nie Math.random
  if (szansa(UDZIAL_LEKKICH(poziom))) { const typ = szansa(0.5) ? "stłuczenie" : "przeciążenie mięśnia"; return { typ: typ !== "stłuczenie" && !zostaje() ? "stłuczenie" : typ, dni: losInt(1, 3), ciezki: false }; }
  const ciezki = szansa(szansaCiezkiegoUrazu(z, poziom));
  let u = losujUraz(s, z, { ciezki, murawa });
  if (URAZ_PRZECIAZENIOWY.test(u.typ) && !zostaje()) for (let i = 0; i < 12 && URAZ_PRZECIAZENIOWY.test(u.typ); i++) u = losujUraz(s, z, { ciezki, murawa }); // uraz niemięśniowy z tej samej puli
  return { ...u, ciezki };
}

// 2.1.20 (sesja 3, hala i plaża): uraz meczowy JEDNEJ osoby, która gra mecz poza silnikiem 11 × 11 (futsal, piłka plażowa —
// futsalPlaza/rozwoj.ts). Ten sam model co zagrajMecz / meczNaZywo: szansa drużyny na mecz (szansaUrazuDruzyny — KALIBRACJA,
// sztab medyczny klubu zawodnika), waga poszkodowanego (podatność, cechy, nawrót po urazie, sprawność, budowa; bez korków —
// gospodarz "" = parkiet / piasek poza modelem obuwia), szansa ciężkiego urazu, typ i długość (losujUraz) i nadanie (nadajUraz —
// wspólne z.uraz / z.kontuzja, więc ta sama osoba pauzuje też w 11 × 11). Drobne urazy 1–3 dni i ciężkość wg szczebla — z urazMeczowy
// (sesja 4), bez kopii tabeli.
// MODEL GRY (bez źródła na mnożnik dyscypliny): ryzyko na MINUTĘ gry takie jak w 11 × 11 — szansa drużyny / 11 zawodników
// × waga osoby × minuty / 90 (Przepis 7 IFAB). Przy pełnym meczu futsalu (40 min) ≈ 0,0073, plaży (36 min) ≈ 0,0065 — tyle,
// ile dotychczasowy model hali i plaży (0,007 / 0,006). `mnMeczu` — mnożniki dnia meczu (zmęczenie, mecz 11 × 11 nazajutrz).
/** Szansa urazu jednej osoby w meczu (minuty gry, mnożnik dnia meczu). */
export function szansaUrazuOsoby(s: StanGry, z: Zawodnik, minuty: number, mnMeczu = 1): number {
  return szansaUrazuDruzyny(s, z.klubId ?? "", mnMeczu) / 11 * wagaPoszkodowanego(s, z, "") * Math.max(0, minuty) / MINUT_REGULAMINOWYCH;
}
/** Uraz meczowy jednej osoby: losowanie z podanego ziarna (osobny strumień wołającego — bez zużycia losu meczu 11 × 11),
 *  nadaje uraz (nadajUraz) i zwraca go; `opis` może zmienić nazwę urazu (np. wg nawierzchni) — długość i ciężkość bez zmian. */
export function urazMeczowyOsoby(s: StanGry, z: Zawodnik, o: { minuty: number; mnMeczu?: number; ziarno: number; opis?: (typ: string) => string }): { typ: string; dni: number; ciezki: boolean } | null {
  if (z.uraz || (z.kontuzja ?? 0) > 0) return null;
  const ur = zLosem({ ziarno: o.ziarno >>> 0 }, () => {
    if (!szansa(szansaUrazuOsoby(s, z, o.minuty, o.mnMeczu ?? 1))) return null;
    return urazMeczowy(s, z, z.klubId ?? ""); // ten sam uraz co w 11 × 11 (sesja 4: drobne 1–3 dni, ciężkość wg szczebla)
  });
  if (!ur) return null;
  const typ = o.opis ? o.opis(ur.typ) : ur.typ;
  nadajUraz(s, z, typ, ur.dni, ur.ciezki);
  z.urazy = (z.urazy ?? 0) + 1; // historia urazów (jak w zagrajMecz)
  return { typ, dni: ur.dni, ciezki: ur.ciezki };
}
