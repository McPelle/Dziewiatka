// 2.1.19 (sesja 3) — oprawa transmisji meczów hali i plaży: tożsamość rozgrywek, realizacja i profil grafik TV na typach wspólnej oprawy
// (engine/realizmMeczu/oprawaRozgrywek i oprawaTV, sesja 7), plus to, czego 11-osobowa oprawa nie ma: okresy dyscypliny, czas czystej gry,
// faule akumulowane i time-out (futsal), gesty sędziego futsalu (klipy sesji 4).
//
// Realia transmisji (źródła — README „Oprawa TV hali i plaży”):
// • FOGO Futsal Ekstraklasa 2025/26: wszystkie mecze bezpłatnie na kanale YouTube ligi; realizacja — telewizje internetowe Sfera TV
//   i KP Sport (komunikat spółki, futsalekstraklasa.pl); TVP Sport — wybrane mecze fazy zasadniczej, najciekawsze mecze play-off
//   i finał (umowa do końca sezonu 2025/26, sport.tvp.pl).
// • I liga futsalu i niżej, piłka plażowa: brak zweryfikowanych danych o transmisjach — MODEL (streamy klubów, turniej finałowy MP
//   w piłce plażowej — stream organizatora; niższe szczeble — bez grafiki).
// Przepisy na grafice: futsal — 2 × 20 min czystej gry, faule akumulowane drużyny w połowie (od 6. — rzut z 10 m), 1 time-out na połowę,
// zmiany hokejowe bez limitu (Przepisy Gry w Futsal FIFA 2025/26: 3, 7, 13); plaża — 3 × 12 min, bez remisu: dogrywka 3 min i rzuty
// karne, zmiany bez limitu (Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25: 3, 7, 10).
// Bez prawdziwych logo (logo: null) — marki i barwy oprawy własne (MODEL).
import type { ElementyOprawy, OprawaRozgrywek, PaletaOprawy, Realizacja, RodzajOprawy, StylBelki, ZasadyOprawy } from "../realizmMeczu/oprawaRozgrywek/typy";
import { STYLE } from "../realizmMeczu/oprawaRozgrywek/tozsamosc";
import { stylRealizacji } from "../realizmMeczu/oprawaRozgrywek";
import { profilOprawyTV } from "../realizmMeczu/oprawaTV/profil";
import type { ProfilOprawyTV } from "../realizmMeczu/oprawaTV/typy";
import type { Dyscyplina } from "./typy";
import { ROZSTRZYGNIECIE } from "./przepisyMeczu";

/** Etap rozgrywek meczu hali / plaży. */
export type FazaFP = "liga" | "playoff" | "final" | "superpuchar" | "puchar" | "pucharFinal" | "turniejMP";
export interface MeczOprawyFP { dysc: Dyscyplina; /** szczebel ligi (1 = Ekstraklasa) */ poziom: number; nazwa: string; faza: FazaFP; /** np. „15. KOLEJKA”, „PÓŁFINAŁ” */ etap?: string; sezon?: number }

/** Barwy oprawy (MODEL, własne): futsal — granat hali i pomarańcz parkietu; plaża — błękit morza i piasek. */
const PALETA: Record<Dyscyplina, PaletaOprawy> = {
  futsal: { tlo: "#14213d", tlo2: "#1f3a68", akcent: "#f77f00", akcent2: "#fcbf49", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#14213d", zegarTlo: "#0b1426", zegarTekst: "#ffffff", linia: "#f77f00" },
  plaza: { tlo: "#0b4f8a", tlo2: "#1b7fc4", akcent: "#f2c230", akcent2: "#e9d8a6", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#0b4f8a", zegarTlo: "#06345c", zegarTekst: "#ffffff", linia: "#f2c230" },
};

/** Realizacja wg rozgrywek i etapu (realia futsalu — źródła wyżej; reszta MODEL). */
export function realizacjaFP(m: MeczOprawyFP): { realizacja: Realizacja; realizator: string; pewnosc: "zrodlo" | "model" } {
  if (m.dysc === "futsal" && m.poziom === 1) {
    if (m.faza === "playoff" || m.faza === "final") return { realizacja: "tv", realizator: "telewizja publiczna (wybrane mecze play-off i finał)", pewnosc: "zrodlo" };
    return { realizacja: "tv_lekka", realizator: "kanał ligi w internecie (telewizja internetowa)", pewnosc: "zrodlo" };
  }
  if (m.dysc === "futsal" && (m.faza === "superpuchar" || m.faza === "pucharFinal")) return { realizacja: "tv_lekka", realizator: "kanał rozgrywek w internecie", pewnosc: "model" };
  if (m.dysc === "futsal" && m.poziom === 2) return { realizacja: "stream_klub", realizator: "stream klubu", pewnosc: "model" };
  if (m.dysc === "plaza" && (m.poziom === 1 || m.faza === "turniejMP")) return { realizacja: "stream_zpn", realizator: "stream organizatora turnieju", pewnosc: "model" };
  return { realizacja: "telefon", realizator: "nagranie z trybuny", pewnosc: "model" };
}

/** Zasady na grafice (przepisy dyscypliny i etap). */
export function zasadyFP(m: MeczOprawyFP): ZasadyOprawy {
  const fut = m.dysc === "futsal"; const R = ROZSTRZYGNIECIE;
  const pucharowy = m.faza !== "liga" && m.faza !== "turniejMP";
  // plaża: nigdy remis (Przepis 10) — dogrywka i karne także w lidze; futsal: remis w lidze, w meczu pucharowym dogrywka 2 × 5 min i karne
  const dogrywka = fut ? pucharowy : true;
  return {
    var: false, techniczny: true, // futsal: trzeci sędzia i sędzia mierzący czas (Przepis 6); plaża: trzeci sędzia i sędzia mierzący czas
    tablicaZmian: "brak", zmiany: "zmiany hokejowe bez limitu (Przepis 3)", mlodziezowcy: 0,
    remis: fut ? (pucharowy ? `dogrywka ${R.futsal.dogrywka.join(" × ").replace(/^(\d+) × \1$/, "2 × $1")} min i rzuty karne` : "remis") : `dogrywka ${R.plaza.dogrywka[0]} min i rzuty karne`,
    dogrywka, karne: dogrywka, dwumecz: false,
  };
}

const ELEMENTY = (r: Realizacja): ElementyOprawy => {
  const tv = r === "tv" || r === "tv_lekka", st = r === "stream_zpn" || r === "stream_klub";
  return { belka: r !== "telefon", herby: tv, zegar: r !== "telefon", doliczony: false, kartki: tv || st, varSygnal: false, planszaOtwarcia: tv || r === "stream_zpn",
    skladyGraficzne: tv, tabelaNaZywo: r === "tv", pasekKolejki: tv, przerywnikPowtorki: tv, statystykiXg: false, planszaWyniku: tv || st };
};

/** Pełna oprawa meczu hali / plaży w kształcie wspólnej oprawy rozgrywek (oprawaRozgrywek). */
export function oprawaRozgrywekFP(m: MeczOprawyFP): OprawaRozgrywek {
  const { realizacja, realizator } = realizacjaFP(m);
  const rodzaj: RodzajOprawy = m.faza === "superpuchar" ? "superpuchar" : m.faza === "puchar" || m.faza === "pucharFinal" ? "pucharPolski" : "liga";
  const fin = m.faza === "final" || m.faza === "pucharFinal" || m.faza === "superpuchar";
  const styl: StylBelki = m.poziom === 1 ? (fin ? STYLE.ppFinal : STYLE.l1) : m.poziom === 2 ? STYLE.l3 : STYLE.okr;
  const krotka = m.nazwa.replace(/^FOGO /, "").toUpperCase();
  return {
    klucz: `${m.dysc}:${m.poziom}:${m.faza}`, rodzaj, nazwa: m.nazwa, krotka, znak: m.etap, organizator: m.dysc === "futsal" && m.poziom === 1 ? "Futsal Ekstraklasa" : "PZPN",
    logo: null, paleta: PALETA[m.dysc], zrodloBarw: "identyfikacja", styl, uroczystosc: fin ? 2 : m.faza === "playoff" ? 1 : 0, poziom: m.poziom,
    barwyZrodla: [PALETA[m.dysc].tlo, PALETA[m.dysc].akcent], zrodloDanych: `model:oprawaFP:${m.dysc}`, nazwaStadion: m.nazwa.toUpperCase(),
    realizacja, realizator, zasady: zasadyFP(m), elementy: ELEMENTY(realizacja), faza: m.etap ?? (m.faza === "liga" ? "" : m.faza.toUpperCase()), stylBelki: stylRealizacji(styl, realizacja),
  };
}

/** Profil grafiki TV hali / plaży: wspólny profil (profilOprawyTV) + zegar i liczniki dyscypliny. */
export interface ProfilOprawyFP extends ProfilOprawyTV {
  dysc: Dyscyplina;
  /** okresy gry i ich długość (Przepis 7): futsal 2 × 20, plaża 3 × 12 */ okresy: number; dlOkresu: number; nazwaOkresu: "POŁOWA" | "TERCJA";
  /** czas czystej gry (zegar zatrzymywany) — zegar belki liczy w dół od pełnego okresu jak tablica hali (MODEL kierunku na belce) */ czystyCzas: true;
  /** futsal: licznik fauli akumulowanych drużyn w połowie (0–5, od 6. rzut z 10 m) */ faule: boolean;
  /** futsal: znacznik time-outu drużyny w połowie */ timeout: boolean;
}
export function profilOprawyFP(m: MeczOprawyFP): ProfilOprawyFP {
  const o = oprawaRozgrywekFP(m); const p = profilOprawyTV(o, m.sezon); const fut = m.dysc === "futsal"; const zegar = p.zegar !== "brak";
  return { ...p, jubileusz: undefined /* 100. sezon dotyczy Ekstraklasy 11-os. */, var: false, doliczony: "brak", tablicaSedziego: "brak", dysc: m.dysc, okresy: fut ? 2 : 3, dlOkresu: fut ? 20 : 12, nazwaOkresu: fut ? "POŁOWA" : "TERCJA", czystyCzas: true,
    faule: fut && zegar && p.pakiet !== "klub", timeout: fut && zegar };
}

/** Gesty sędziego futsalu (klipy sesji 4, gestStudia): odliczanie 4 sekund na widoku przy każdym wznowieniu (Przepis 13 — sędzia
 *  odlicza ręką) i time-out (znak „T”, Przepis 7). Tylko futsal — dla plaży klipów nie ma. */
export type ZdarzenieSedziegoFP = "wznowienie" | "timeout";
export const GESTY_SEDZIEGO_FP: Record<ZdarzenieSedziegoFP, "futsalOdliczanie" | "futsalCzas"> = { wznowienie: "futsalOdliczanie", timeout: "futsalCzas" };
/** Zdarzenie sędziego z wpisu relacji meczu hali (relacja.ts) — dla sceny meczu: wpis → klip gestu. */
export function zdarzenieSedziegoFP(tekst: string): ZdarzenieSedziegoFP | undefined {
  if (/^(?:Przerwa na żądanie|Time-out): /.test(tekst)) return "timeout"; // 2.1.24: wpis po polsku (dawny „Time-out:” ze starych relacji)
  if (/rzut (wolny|z autu|z rogu|od bramki)|wrzut|wybicie od bramki|wznowienie/i.test(tekst)) return "wznowienie";
  return undefined;
}
