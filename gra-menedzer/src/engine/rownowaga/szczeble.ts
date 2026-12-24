// RÓWNOWAGA SZCZEBLI — stabilny rozkład siły lig przez wiele sezonów (dryf OVR niższych lig).
//
// Pomiar (scripts/rownowaga-szczebli/tester.ts, rozkład przepływów zawodników między szczeblami): Ekstraklasa trzymała
// poziom, a 2. Liga, III liga i klasa B rosły o +2…+4 OVR (średnia top 14) w 5 sezonów. Rozwój treningowy jest już
// wyrównany (rownowaga/rozwoj.ts) i działa tak samo na każdym szczeblu (+0,7…+1 OVR na sezon u tych samych zawodników);
// szczebel trzyma poziom tylko wtedy, gdy ten przyrost zjada wymiana kadr (starzenie, emerytury, nabór słabszych).
// Bilans psuły:
//  1) wolni zawodnicy: kluby AI brały NAJLEPSZEGO wolnego, jakiego dopuszczał próg (górna granica ligi + 6 OVR) — pula
//     wolnych powstaje przy szczeblu gracza i z kadr wyższych lig, więc III liga co sezon dostawała zawodników z poziomu
//     1.–2. Ligi (wkład +3…+4 OVR w 5 sezonów);
//  2) dół piramidy (klasa B) i ligi tuż pod szczeblami centralnymi nie mają dość „odpływu” — weterani i wypożyczeni
//     schodzą z góry, a nabór (rekrutAI) był stałą głębokością szczebla, bez względu na to, jak liga stoi.
// Naprawa: (1) wolny dobierany do POZIOMU klubu (najbliżej przeciętnego zawodnika ligi, nie najmocniejszy);
// (2) nabór AI „pamięta” siłę szczebla z początku kariery (kotwica per liga): gdy liga na starcie sezonu stoi wyżej,
// nowi zawodnicy przychodzą z nieco głębszych lig (realnie: kluby biorą tańszych z okolicy), gdy niżej — z płytszych
// (człon proporcjonalny + całkujący, w ułamkach szczebla; pod klasą C — przesunięcie OVR rekruta);
// (3) spadkowicz do ligi, która odpłynęła w górę, traci więcej zawodników ponad poziom (niższy próg exodusu).
// Zmiany są łagodne, więc różnice między klubami i sezonami zostają; mierzy scripts/rownowaga-szczebli/tester.ts.
import { premiaPolakaAI } from "../mecz";
import type { Klub, StanGry, Zawodnik } from "../types";
import { zakresUmiej } from "../zakresUmiej";

const aktywny = (k?: Klub) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
const top14 = (s: StanGry, k: Klub) => {
  const u = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 14);
  return u.length ? u.reduce((a, x) => a + x, 0) / u.length : NaN;
};

/** Siła szczebla: średnia (top 14 kadry) klubów AI grających na poziomie (bez rezerw i klubu gracza). */
export function silaSzczebla(s: StanGry, poziom: number): number {
  let suma = 0, n = 0;
  for (const k of Object.values(s.kluby)) {
    if (k.poziom !== poziom || k.id === s.mojKlub || !aktywny(k) || k.zawodnicy.length < 11) continue;
    const v = top14(s, k); if (!Number.isFinite(v)) continue;
    suma += v; n++;
  }
  return n ? suma / n : NaN;
}

const kluczLigi = (s: StanGry, poziom: number) => `${poziom}|${s.ligi[poziom - 1]?.nazwa ?? ""}`;

/** Zapamiętuje siłę każdego szczebla (kotwica) — przy starcie kariery; ligi nowe (reorganizacja) dopisywane przy pierwszym użyciu. */
export function zapiszKotwiceSzczebli(s: StanGry) {
  s.kotwiceSzczebli ??= {};
  for (let p = 1; p <= s.ligi.length; p++) {
    const kl = kluczLigi(s, p);
    if (s.kotwiceSzczebli[kl] == null) { const v = silaSzczebla(s, p); if (Number.isFinite(v)) s.kotwiceSzczebli[kl] = Math.round(v * 100) / 100; }
  }
}

/** Dryf szczebla względem kotwicy (OVR; + = liga mocniejsza niż na starcie kariery). Porównanie „start sezonu ze startem”:
 *  siła mierzona na koniec przełomu sezonu (`pomiarSzczebli`), bo w trakcie sezonu liga rośnie treningiem (+0,5…1 OVR),
 *  a starzenie przychodzi dopiero latem — pomiar „na żywo” w czasie przełomu zawyżał dryf i spychał ligi pod kotwicę. */
export function dryfSzczebla(s: StanGry, poziom: number): number {
  const kl = kluczLigi(s, poziom);
  const kotwica = s.kotwiceSzczebli?.[kl], sila = s.silaSzczebli?.[kl];
  return kotwica == null || sila == null ? 0 : sila - kotwica;
}

/** Wzmocnienie korekty naboru: ile szczebli głębiej na 1 OVR dryfu (nabór to ~4–6 zawodników na klub i sezon, a szczebel
 *  niżej to ~6 OVR) + człon całkujący (narasta, dopóki liga stoi obok kotwicy — sam człon proporcjonalny zostawiał
 *  w 2. Lidze stałe +1,5…2 OVR, bo tam nowi zawodnicy rzadko wchodzą do „czternastki”). */
export const KOREKTA_NABORU = { naOvr: 0.8, calka: 0.35, calkaMin: -1.5, calkaMax: 2.5, min: -1.5, max: 3 };

/** Koniec przełomu sezonu (i start kariery): zapis siły szczebli i aktualizacja członu całkującego korekty naboru. */
export function pomiarSzczebli(s: StanGry) {
  zapiszKotwiceSzczebli(s);
  s.silaSzczebli ??= {}; s.korektaSzczebli ??= {};
  for (let p = 1; p <= s.ligi.length; p++) {
    const kl = kluczLigi(s, p), v = silaSzczebla(s, p);
    if (!Number.isFinite(v)) continue;
    const pierwszy = s.silaSzczebli[kl] == null;
    s.silaSzczebli[kl] = Math.round(v * 100) / 100;
    if (!pierwszy) {
      const d = dryfSzczebla(s, p), K = KOREKTA_NABORU;
      s.korektaSzczebli[kl] = Math.round(Math.max(K.calkaMin, Math.min(K.calkaMax, (s.korektaSzczebli[kl] ?? 0) + d * K.calka)) * 1000) / 1000;
    }
  }
}

/** Głębokość naboru AI (szczebli poniżej klubu; część ułamkowa = szansa na szczebel głębiej) z korektą dryfu szczebla. */
export function glebokoscNaboru(s: StanGry, poziom: number, bazowa: number): number {
  const K = KOREKTA_NABORU;
  const kor = dryfSzczebla(s, poziom) * K.naOvr + (s.korektaSzczebli?.[kluczLigi(s, poziom)] ?? 0);
  return Math.max(0, bazowa + Math.max(K.min, Math.min(K.max, kor)));
}

/** Najgłębszy szczebel z własnym zakresem OVR (zakresUmiej) — nabór „głębiej” niż on to już tylko przesunięcie OVR. */
export const NAJGLEBSZY_SZCZEBEL = 12;
/** Przesunięcie OVR rekruta (ujemne), gdy korekta naboru sięga poniżej najgłębszego szczebla (dół piramidy: klasa B/C). */
export const OVR_NA_SZCZEBEL = 3;
export function przesuniecieRekruta(poziomRekruta: number): number {
  return poziomRekruta > NAJGLEBSZY_SZCZEBEL ? -(poziomRekruta - NAJGLEBSZY_SZCZEBEL) * OVR_NA_SZCZEBEL : 0;
}

/** Próg exodusu spadkowicza (OVR) obniżony, gdy szczebel jest mocniejszy niż na starcie: zawodnik wyraźnie ponad ligę
 *  odchodzi (klauzula spadkowa, oferty) — bez tego spadkowicze z Ekstraklasy kumulowali się w 1. Lidze z pełnymi kadrami. */
export function korektaProguExodusu(s: StanGry, poziom: number): number {
  return -Math.max(0, Math.min(8, dryfSzczebla(s, poziom) * 3));
}

/** Wolny zawodnik dla klubu AI: spośród spełniających warunki (`pasuje`) ten, który PASUJE do poziomu ligi — najbliżej
 *  przeciętnego zawodnika kadry (45% zakresu OVR szczebla; niżej, gdy liga odpłynęła w górę), z odrobiną losu; nie
 *  automatycznie najmocniejszy z puli (dawniej: pierwszy z listy posortowanej malejąco). Zwraca indeks w s.wolni albo −1. */
export function indeksWolnegoAI(s: StanGry, k: Klub, pasuje: (z: Zawodnik) => boolean, los: () => number = Math.random, premia?: (z: Zawodnik) => number): number {
  const [lo, hi] = zakresUmiej(k.poziom);
  const cel = lo + (hi - lo) * 0.45 - Math.max(0, Math.min(4, dryfSzczebla(s, k.poziom) * 1.5));
  let best = -1, bestV = Infinity;
  const pp = premiaPolakaAI(s, k.id); // B3 (MODEL): klub z < 8 (+ zapas) Polakami woli wolnego Polaka (VIII/124 § 35 ust. 8)
  for (let i = 0; i < s.wolni.length; i++) {
    const z = s.zawodnicy[s.wolni[i]];
    // postać gracza w karierze zawodnika (wolny po wygaśnięciu umowy na przełomie sezonu) wybiera klub sama —
    // karieraZawodnika/rynek.ts; klub AI nie podpisuje jej z puli wolnych (dotąd cofał to dopiero strażnik)
    if (!z || z.id === s.karieraZawodnika?.zawodnikId || !pasuje(z)) continue;
    const v = Math.abs(z.umiej - cel) + los() * 4 - (premia ? premia(z) : 0) - pp(z); // 2.1.22 P41: premia za brakującą rolę (aiKlubu/potrzeby)
    if (v < bestV) { bestV = v; best = i; }
  }
  return best;
}
