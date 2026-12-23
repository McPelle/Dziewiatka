// Sygnały sędziów — IFAB, Przepis 5.6 („Refer to graphics for approved referee signals”) i Przepis 6.6 (sygnały asystenta).
// Odwzorowanie grafik IFAB (theifab.com: Law 5 — throw-in, penalty kick, indirect FK, direct FK, advantage (1)/(2), corner kick,
// goal kick, red and yellow card, check: finger to ear + other arm extended, review: „TV signal”, five-second countdown;
// Law 6 — substitution, throw-in for attacking/defending team, corner kick, free kick for attacking/defending team (chorągiewka
// w górę z machnięciem, potem kierunek), goal kick, offside: (1) chorągiewka w górę, (2a) bliższa część boiska — chorągiewka
// skośnie w dół, (2b) środek — poziomo, (2c) dalsza część — skośnie w górę).
// Tekst „Body language, communication and whistle” (IFAB, Wskazówki praktyczne): chorągiewka zawsze rozwinięta, asystent
// zatrzymuje się, staje przodem do boiska, nawiązuje kontakt wzrokowy i podnosi ją „deliberate (not hasty or exaggerated)”;
// spalony — prawą ręką; sygnał trzymany do potwierdzenia przez sędziego; „wait and see”; gwizdek potrzebny do rozpoczęcia gry,
// zatrzymania przy rzucie wolnym/karnym, końca połowy, wznowienia rzutu wolnego z odległością (mur) i karnego, wznowienia po kartce,
// urazie, zmianie; NIEpotrzebny przy oczywistym rzucie od bramki, rożnym, wrzucie, golu ani przy wznowieniu większości wolnych.
import type { KlipSedziego, V2 } from "./typy";

/** Klipy studia ruchu sesji 4, które istnieją (scripts/studio-ruchu/ruch/pozy_sedzia.py, 3.12). */
export const KLIPY_STUDIA = new Set<KlipSedziego>([
  "sedziaWskazanie", "sedziaKarny", "sedziaKartka", "sedziaGwizdek", "sedziaKorzysc", "sedziaPosredni", "sedziaRozny", "sedziaOdBramki",
  "sedziaVarSluchawka", "sedziaVarEkran", "asystentChoragiewka", "asystentSpalony", "asystentWrzut", "asystentRozny", "asystentOdBramki",
  "asystentZmiana", "asystentKarny",
]);
/** Sygnały IFAB bez klipu w studiu (luki zgłoszone sesji 4) → klip zastępczy z najbliższą pozą. */
export const ZASTEPCZE: Partial<Record<KlipSedziego, KlipSedziego>> = {
  sedziaAut: "sedziaWskazanie",          // IFAB „Throw-in”: ręka poziomo w kierunku wrzutu, druga wskazuje w dół
  asystentFaul: "asystentChoragiewka",   // IFAB „Free kick for …”: chorągiewka w górę z machnięciem, potem kierunek
  technicznyTablica: "asystentZmiana",   // tablica zmian / doliczonego czasu (Przepis 6.2)
  sedziaOdliczanie4s: "sedziaWskazanie", // futsal/plaża: ręka wyciągnięta, palce 1–4 (Signalling: „Four-second count”, kroki I–V)
  sedziaPiatyFaul: "sedziaPosredni",     // futsal: ręka w górze, otwarta dłoń („Fifth accumulated foul”)
  sedziaFaulAkumulowany: "sedziaPosredni", // futsal: po korzyści — ręce skrzyżowane przy pasie, potem wskazanie (kroki I–III)
};
export const zastepczy = (k: KlipSedziego): KlipSedziego | undefined => (KLIPY_STUDIA.has(k) ? undefined : ZASTEPCZE[k]);

/** Część boiska przy spalonym liczona od linii asystenta (z = strona·sz/2): tercje szerokości — MODEL podziału (IFAB rozróżnia
 *  bliższą, środkową i dalszą część boiska bez granic liczbowych). */
export function stronaSpalonego(z: number, stronaA: 1 | -1, sz: number): "blizsza" | "srodek" | "dalsza" {
  const u = sz / 2 - stronaA * z; // odległość od linii asystenta
  return u < sz / 3 ? "blizsza" : u < (2 * sz) / 3 ? "srodek" : "dalsza";
}

/** Punkt 10 m w kierunku ataku drużyny (kier) — kierunek ręki/chorągiewki. */
export const wKierunkuAtaku = (p: V2, kier: 1 | -1): V2 => [p[0] + kier * 10, p[1]];
