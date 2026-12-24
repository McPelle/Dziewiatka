// P19 + P20 — protokół VAR (IFAB, Przepisy Gry: „Video Assistant Referee (VAR) protocol”) i to, GDZIE VAR jest.
// JEDEN moduł dla meczu symulowanego (engine/mecz.ts) i meczu na żywo / oglądanego / tła (engine/meczNaZywo.ts) — wszystkie
// 4 kariery. Czyste funkcje: losowanie tylko haszem z klucza meczu (bez strumienia RNG), bez rozróżniania trybów.
//
// Protokół (IFAB): VAR pomaga sędziemu WYŁĄCZNIE przy „oczywistym i ewidentnym błędzie” (clear and obvious error) albo
// „poważnym niezauważonym zdarzeniu” (serious missed incident), w czterech kategoriach: gol / brak gola, rzut karny / brak
// karnego, bezpośrednia czerwona kartka (także ewidentnie błędna druga żółta — zmiana 2026/27), pomyłka co do tożsamości.
// VAR SPRAWDZA każdą taką sytuację automatycznie („ciche sprawdzenie”, bez przerwy w grze); PRZEGLĄD zarządza tylko sędzia —
// przy monitorze (on-field review, OFR) przy decyzjach subiektywnych (intensywność starcia, ingerencja przy spalonym, ręka),
// albo na podstawie informacji z wozu (VAR-only review) przy decyzjach faktycznych (pozycja spalonego, miejsce przewinienia,
// piłka poza grą, tożsamość). Decyzja boiskowa zostaje, jeśli przegląd nie wykaże oczywistego i ewidentnego błędu.
// Przepis 7.3: czas sprawdzeń i przeglądów VAR doliczany jest do czasu gry („dokładność ważniejsza niż szybkość” — IFAB
// nie podaje limitu; długości niżej to MODEL GRY).
import { h32 } from "../generatorKorkow/kolory";
import { rozgrywkiMeczu } from "../generatorNaszywek/rozgrywki";
import { skladObsady, rundaPP } from "../generatorSedziow/zasady";
import { varWMeczuUefa, type FazaUefa as FazaObsady } from "../generatorSedziow/uefa";
import { szczebelLigi } from "../obsadaSedziowska";
import type { StanGry } from "../types";

export const ZASADA_VAR = "oczywisty i ewidentny błąd" as const; // IFAB: „clear and obvious error”
export type KategoriaVar = "gol" | "karny" | "czerwona" | "tozsamosc";
export const KATEGORIE_VAR: Record<KategoriaVar, string> = {
  gol: "gol / brak gola", karny: "rzut karny / brak karnego", czerwona: "bezpośrednia czerwona kartka", tozsamosc: "pomyłka co do tożsamości",
};
/** Powód interwencji (IFAB: lista sytuacji w każdej kategorii). */
export type PowodVar =
  | "spalonyPozycja" | "spalonyIngerencja" | "reka" | "faulWAtaku" | "pilkaPozaGra" // gol
  | "faulWPolu" | "rekaWPolu" | "miejscePrzewinienia" | "karnyOdwolany"            // karny
  | "dogso" | "brutalnyFaul" | "gwaltowneZachowanie" | "drugaZolta"                // czerwona
  | "tozsamosc";                                                                    // tożsamość
/** Decyzje faktyczne — przegląd na podstawie informacji z wozu (VAR-only); reszta: przegląd przy monitorze (OFR). */
const FAKTYCZNE: ReadonlySet<PowodVar> = new Set<PowodVar>(["spalonyPozycja", "pilkaPozaGra", "miejscePrzewinienia", "tozsamosc"]);
export type Przeglad = "OFR" | "tylkoVAR";
export function rodzajPrzegladu(p: PowodVar): Przeglad { return FAKTYCZNE.has(p) ? "tylkoVAR" : "OFR"; }

/** Czy VAR w ogóle może interweniować: tylko 4 kategorie i tylko przy oczywistym i ewidentnym błędzie (albo poważnym
 *  niezauważonym zdarzeniu). Pojedyncza żółta, rzut rożny, wrzut, rzut wolny poza polem karnym — nie. */
export function varInterweniuje(o: { kategoria: KategoriaVar | "zolta" | "wznowienie"; oczywistyBlad: boolean }): boolean {
  return o.kategoria !== "zolta" && o.kategoria !== "wznowienie" && o.oczywistyBlad;
}

/** MODEL GRY (IFAB nie podaje czasu): minuty doliczone za sprawdzenie / przegląd. */
export const CZAS_VAR = { sprawdzenie: 0.5, tylkoVAR: 1.2, OFR: 2 } as const; // tylkoVAR 1,2 min = przebieg VAR przy golu ze spalonego w 3D (aiSedziow3d CZASY_VAR.spalonyGol 72 s, sesja 6) — jeden organizm

export interface DecyzjaVar {
  kategoria: KategoriaVar; powod: PowodVar;
  /** sprawdzenie bez zmiany (brak oczywistego błędu) albo przegląd, który zmienił decyzję */
  etap: "sprawdzenie" | "przeglad";
  przeglad?: Przeglad; zmiana: boolean; doliczone: number;
  /** wpis do relacji / protokołu meczu (Zdarzenie typu „var”) */
  opis: string;
}
const OPIS_POWODU: Record<PowodVar, string> = {
  spalonyPozycja: "spalony (pozycja)", spalonyIngerencja: "spalony — ingerencja w grę", reka: "zagranie ręką", faulWAtaku: "faul w ataku",
  pilkaPozaGra: "piłka wcześniej poza grą", faulWPolu: "faul w polu karnym", rekaWPolu: "ręka w polu karnym", miejscePrzewinienia: "miejsce przewinienia",
  karnyOdwolany: "karny odwołany", dogso: "pozbawienie realnej szansy na bramkę", brutalnyFaul: "rażąco niebezpieczna gra", gwaltowneZachowanie: "gwałtowne zachowanie",
  drugaZolta: "ewidentnie błędna druga żółta", tozsamosc: "kartka dla niewłaściwego zawodnika",
};
const SKUTEK: Record<KategoriaVar, [string, string]> = { // [zmiana, bez zmiany]
  gol: ["gol anulowany", "gol uznany"], karny: ["decyzja w sprawie karnego zmieniona", "decyzja boiskowa utrzymana"],
  czerwona: ["kartka zmieniona", "decyzja boiskowa utrzymana"], tozsamosc: ["kartka przeniesiona na właściwego zawodnika", "bez zmian"],
};

/** Przebieg protokołu dla jednej sytuacji (wynik silnika: czy decyzja się zmieniła). Tekst zawiera zasadę protokołu. */
export function decyzjaVar(o: { kategoria: KategoriaVar; powod: PowodVar; zmiana: boolean; skutek?: string }): DecyzjaVar {
  const k = KATEGORIE_VAR[o.kategoria], pw = OPIS_POWODU[o.powod];
  if (!o.zmiana) return { kategoria: o.kategoria, powod: o.powod, etap: "sprawdzenie", zmiana: false, doliczone: CZAS_VAR.sprawdzenie,
    opis: `VAR · ${k}: sprawdzenie (${pw}) — brak oczywistego i ewidentnego błędu, ${o.skutek ?? SKUTEK[o.kategoria][1]}` };
  const p = rodzajPrzegladu(o.powod);
  return { kategoria: o.kategoria, powod: o.powod, etap: "przeglad", przeglad: p, zmiana: true, doliczone: CZAS_VAR[p],
    opis: `VAR · ${k}: ${p === "OFR" ? "przegląd przy monitorze (OFR)" : "przegląd na podstawie informacji z wozu VAR (decyzja faktyczna)"} — ${pw}; oczywisty i ewidentny błąd, ${o.skutek ?? SKUTEK[o.kategoria][0]}` };
}
/** Dopisek do komentarza na żywo (ta sama decyzja co wpis w protokole). */
export function dopisekVar(d: DecyzjaVar): string {
  if (!d.zmiana) return " Sprawdzenie VAR: nie było oczywistego i ewidentnego błędu — decyzja boiskowa zostaje.";
  return d.przeglad === "OFR" ? " Sędzia przy monitorze (OFR): oczywisty i ewidentny błąd — decyzja zmieniona." : " Przegląd tylko z wozu VAR (fakt): oczywisty i ewidentny błąd — decyzja zmieniona.";
}

// ——— rozkład powodów (ten sam w obu silnikach) ———
/** Gol anulowany — powody z generatorAkcji/sporne (golNieuznany przy VAR: wagi 6 / 1,6 / 1,6 / 1 / 0,5). */
export function powodZNieuznania(p: "spalony" | "reka" | "faulWAtaku" | "spalonyZaslona" | "autPrzedAkcja"): PowodVar {
  return p === "spalony" ? "spalonyPozycja" : p === "spalonyZaslona" ? "spalonyIngerencja" : p === "autPrzedAkcja" ? "pilkaPozaGra" : p;
}
const WAGI_NIEUZNANIA: [PowodVar, number][] = [["spalonyPozycja", 6], ["reka", 1.6], ["faulWAtaku", 1.6], ["spalonyIngerencja", 1], ["pilkaPozaGra", 0.5]];
const u = (k: string) => h32(k) / 4294967296;
function wazony<T>(k: string, t: [T, number][]): T { const s = t.reduce((a, [, w]) => a + w, 0); let r = u(k) * s; for (const [x, w] of t) { r -= w; if (r < 0) return x; } return t[t.length - 1][0]; }
export function powodNieuznania(klucz: string): PowodVar { return wazony(`${klucz}|pn`, WAGI_NIEUZNANIA); }
/** Karny po interwencji VAR (sędzia początkowo każe grać) — rodzaj z generatorAkcji/sporne: ręka → OFR „ręka w polu”. */
export function powodKarnego(rodzaj: string): PowodVar { return rodzaj === "reka" ? "rekaWPolu" : "faulWPolu"; }
const WAGI_CZERWONEJ: [PowodVar, number][] = [["dogso", 3], ["brutalnyFaul", 4], ["gwaltowneZachowanie", 2]];
export function powodCzerwonejVar(klucz: string): PowodVar { return wazony(`${klucz}|pc`, WAGI_CZERWONEJ); }

/** Częstości interwencji (te same w obu silnikach; meczNaZywo ma je od łatki 1.17 — tu jedno źródło). Gol anulowany
 *  (0,07 bramek z VAR), sprawdzenie uznanego gola (0,25), karny po interwencji VAR (0,28), druga żółta anulowana (0,06),
 *  pomyłka tożsamości (0,02 żółtych) — MODEL GRY. Bezpośrednia czerwona po przeglądzie przy monitorze (0,25) — MODEL GRY. */
export const CZESTOSC_VAR = { golAnulowany: 0.07, golSprawdzony: 0.25, karnyZVar: 0.28, drugaZoltaAnulowana: 0.06, tozsamosc: 0.02, czerwonaPoOfr: 0.25,
  /** sytuacje sporne w polu karnym bez gwizdka (na mecz; kalibracja z meczu na żywo: generatorAkcji/sporne) — sprawdzenie / karny odwołany po OFR */
  sporneSprawdzenie: 0.37, sporneOdwolany: 0.07 } as const;
/** Mecz symulowany: anulowane gole dopisywane na każdy uznany (0,07 / 0,93 — ten sam udział co na żywo). */
export const ANULOWANE_NA_GOL = CZESTOSC_VAR.golAnulowany / (1 - CZESTOSC_VAR.golAnulowany);
export function losVar(klucz: string, p: number): boolean { return u(klucz) < p; }

// ——— P20: gdzie jest VAR ———
/** Jedna tabela dla wszystkich 4 karier. Źródła (tylko w kodzie / README):
 *  • liga: Konwencja Sędziowska PZPN, zał. 6 (VAR i AVAR w Ekstraklasie i I lidze; od II ligi w dół — bez VAR);
 *    Regulamin 1., 2. i 3. Ligi 2025/26: VAR (lub VAR Light) „może być wykorzystywany”, mecze wyznacza DRK PZPN;
 *    Podręcznik Licencyjny ESA 2026/27 I.66 bis — infrastruktura VAR na meczach Ekstraklasy;
 *  • STS Puchar Polski: Regulamin PP 2025/26 pkt 15.4 (DRK PZPN wyznacza mecze z VAR); Konwencja zał. 6 — VAR i AVAR
 *    od 1/32 finału (runda wstępna bez VAR) i w Superpucharze; puchary ZPN — bez VAR;
 *  • UEFA (uefa.com, 2023 — cykl 2024–27): LM wszystkie rundy, LE od I rundy eliminacji, LK od rundy play-off;
 *  • reprezentacje: mecze o punkty kadry A i turnieje finałowe U-21/U-20 (UEFA/FIFA); towarzyskie — bez VAR;
 *  • sparingi — bez VAR (szybki mecz z menu gra jak mecz ligowy gospodarza). */
export function varWMeczu(s: Pick<StanGry, "ligi" | "kluby" | "sezon">, domId: string, nazwa?: string): boolean {
  const r = rozgrywkiMeczu(s, nazwa ? { nazwa } : undefined, domId);
  switch (r.rodzaj) {
    case "uefa": {
      const f = r.fazaUefa; const fz: FazaObsady = f === "eliminacje" ? "kwal" : f === "playoff" ? "playoff" : f === "ligowa" ? "liga" : f === "pucharowa" ? "ko" : "final";
      return varWMeczuUefa(r.uefa ?? "LM", fz);
    }
    case "reprezentacja": return r.repr !== "towarzyski" && (r.kat === "A" || /^(turniejU21|msU20)$/.test(String(r.repr)));
    case "pucharPolski": return skladObsady(szczebelLigi(r.nazwaLigi ?? "", r.poziom), "polski", rundaPP(nazwa)).var;
    case "superpuchar": return skladObsady(szczebelLigi(r.nazwaLigi ?? "", r.poziom), "polski", "superpuchar").var;
    case "sparing": if (!/szybki mecz/i.test(nazwa ?? "")) return false; return varWMeczu(s, domId);
    case "liga": case "baraz": return !r.krajKlubu && skladObsady(szczebelLigi(r.nazwaLigi ?? "", r.poziom)).var;
    default: return false; // puchary i superpuchary ZPN, rozgrywki okręgowe
  }
}
