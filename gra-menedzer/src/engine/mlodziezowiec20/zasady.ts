// Młodzieżowiec 2.0 (audyt r9 #12, #30) — zasady programu PZPN (uchwała Zarządu z 19.05.2025), czyste funkcje bez stanu gry:
//  • młodzieżowiec: obywatel polski, który w roku kalendarzowym zakończenia sezonu kończy najwyżej 21 lat (engine/swiat);
//  • punkty = minuty w regulaminowym czasie gry × mnożnik rozgrywek; wejście w doliczonym czasie lub dogrywce = 1 minuta;
//  • liga (Ekstraklasa, 1. i 2. Liga) i Puchar Polski na szczeblu centralnym ×1, wychowanek ×2 (+0,1 za każdy pełny sezon
//    szkolenia ponad 3, maks. +0,5); eliminacje / faza zasadnicza: LM 0,75 / 2, LE 0,5 / 1,5, LK 0,25 / 1;
//    reprezentacja A: turniej finałowy ME/MŚ ×3, eliminacje i Liga Narodów ×2; U-21: igrzyska ×2, turniej finałowy ×1, eliminacje ×0,5;
//  • próg zawodnika (liga + PP + puchary UEFA): Ekstraklasa 270 minut i 5 meczów, 1. i 2. Liga 450 minut i 10 meczów;
//  • osobne pule: Ekstraklasa 10 mln zł (4 PZPN + 6 Ekstraklasa SA), 1. Liga 12 mln, 2. Liga 6 mln — podział proporcjonalny do punktów;
//  • wypożyczenie (E/1L/2L → E/1L/2L, z 2. Ligi także do 3. Ligi): klub wypożyczający dostaje dodatkowo 20% punktów zawodnika;
//  • spadkowicz otrzymuje 50% należnej kwoty (reszta — fundacja PZPN), druga drużyna klubu — 50%;
//  • nie liczą się: baraże (rozstrzygane bez składów), walkowery, mecze drużyny wycofanej.
// Nieweryfikowane szczegóły (wariant ostrożny): igrzyska olimpijskie U-21 nie występują w grze; mecze towarzyskie kadr = 0.

export type KodM20 = "L" | "PP" | "LM" | "LE" | "LK";
export const PULE_M20: Record<number, number> = { 1: 10_000_000, 2: 12_000_000, 3: 6_000_000 };
export const PROGI_M20: Record<number, { min: number; mecze: number }> = { 1: { min: 270, mecze: 5 }, 2: { min: 450, mecze: 10 }, 3: { min: 450, mecze: 10 } };
export const BONUS_WYPOZYCZENIA = 0.2;
export const UEFA_M20: Record<"LM" | "LE" | "LK", [number, number]> = { LM: [0.75, 2], LE: [0.5, 1.5], LK: [0.25, 1] };

/** Mnożnik wychowanka: ×2 + 0,1 za każdy pełny sezon szkolenia ponad 3 (maks. ×2,5). */
export function mnoznikWychowanka(sezonySzkolenia: number): number {
  return Math.min(2.5, 2 + 0.1 * Math.max(0, Math.floor(sezonySzkolenia) - 3));
}

/** Mnożnik rozgrywek klubowych. `elim` — eliminacje UEFA (do rundy play-off włącznie). */
export function mnoznikKlubowy(kod: KodM20, elim = false, wychowanek = 1): number {
  if (kod === "L" || kod === "PP") return wychowanek;
  const [e, f] = UEFA_M20[kod];
  return elim ? e : f;
}

/** Mnożnik meczu reprezentacji (kategoria + rodzaj rozgrywek z generatora reprezentacji). */
export function mnoznikKadry(kat: string, rodzaj: string): number {
  if (kat === "A") {
    if (rodzaj === "EURO" || rodzaj === "MS") return 3;
    if (["EL_EURO", "EL_MS", "BARAZ", "LN", "LN_BARAZ", "LN_KO"].includes(rodzaj)) return 2;
    return 0; // towarzyskie
  }
  if (kat === "U21") {
    if (rodzaj === "IO") return 2;
    if (rodzaj === "ME_U21") return 1;
    if (rodzaj === "EL_U21" || rodzaj === "BARAZ_U21") return 0.5;
  }
  return 0;
}

/** Minuty do programu: tylko czas regulaminowy; wejście w doliczonym czasie lub dogrywce liczy się jako 1 minuta. */
export function minutyRegulaminowe(wejscie: number, zejscie: number): number {
  if (wejscie >= 90) return 1;
  return Math.max(1, Math.min(90, zejscie) - Math.max(0, wejscie));
}

/** Czy zawodnik spełnia próg programu na danym szczeblu. */
export function spelniaProg(poziom: number, min: number, mecze: number): boolean {
  const p = PROGI_M20[poziom]; return !!p && min >= p.min && mecze >= p.mecze;
}

/** Czy wypożyczenie daje premię klubowi wypożyczającemu (E/1L/2L → E/1L/2L; z 2. Ligi także do 3. Ligi). */
export function wypozyczenieZPremia(poziomMacierzysty: number, poziomWypozyczajacy: number): boolean {
  if (poziomMacierzysty < 1 || poziomMacierzysty > 3) return false;
  return poziomWypozyczajacy <= 3 || (poziomMacierzysty === 3 && poziomWypozyczajacy === 4);
}

/** Kwota dla klubu z puli: proporcja punktów, spadkowicz i druga drużyna — po 50%. */
export function kwotaZPuli(pula: number, pkt: number, suma: number, spadl: boolean, druga = false): number {
  if (!suma || pkt <= 0) return 0;
  return Math.round(pula * (pkt / suma) * (spadl ? 0.5 : 1) * (druga ? 0.5 : 1) / 100) * 100;
}

// ——— Łatka 1.17: Pro Junior System 2026/27 (uchwała PZPN V/66) — 3. Liga ———
//  • młodzieżowiec PJS: obywatel polski, który w roku zakończenia sezonu kończy najwyżej 19 lat (2026/27: rocznik 2008 i młodsi);
//  • 1 pkt za minutę, wychowanek 2 pkt; próg zawodnika 270 minut i 5 meczów (liga);
//  • pula 4 800 000 zł: w każdej z 4 grup 400 / 300 / 200 / 100 tys. zł za miejsca 1–4 i 200 tys. zł puli proporcjonalnej;
//  • klub mający drużynę w Ekstraklasie, 1. lub 2. Lidze — tylko pula proporcjonalna; klub ze strefy spadkowej — 50%.
export const PJS = { poziom: 4, wiekMax: 19, prog: { min: 270, mecze: 5 }, nagrody: [400_000, 300_000, 200_000, 100_000], pulaProporcjonalna: 200_000, grupy: 4, pula: 4_800_000 } as const;
/** Najstarszy rocznik PJS w sezonie (rok startu sezonu): 2026 → 2008. */
export const rocznikPJS = (sezon: number) => sezon + 1 - PJS.wiekMax;
export const mnoznikPJS = (wychowanek: boolean) => (wychowanek ? 2 : 1);
export const spelniaProgPJS = (min: number, mecze: number) => min >= PJS.prog.min && mecze >= PJS.prog.mecze;
export interface KlubPJS { klubId: string; pkt: number; tylkoProporcjonalna: boolean; spadl: boolean }
/** Nagrody PJS w jednej grupie: miejsca 1–4 (bez klubów z drużyną w E/1L/2L) + pula proporcjonalna; spadkowicz — 50%. */
export function nagrodyPJS(kl: KlubPJS[]): Record<string, number> {
  const out: Record<string, number> = {};
  const suma = kl.reduce((a, x) => a + Math.max(0, x.pkt), 0);
  const ranking = kl.filter((x) => !x.tylkoProporcjonalna && x.pkt > 0).sort((a, b) => b.pkt - a.pkt);
  ranking.slice(0, PJS.nagrody.length).forEach((x, i) => { out[x.klubId] = (out[x.klubId] ?? 0) + PJS.nagrody[i]; });
  for (const x of kl) if (suma && x.pkt > 0) out[x.klubId] = (out[x.klubId] ?? 0) + PJS.pulaProporcjonalna * x.pkt / suma;
  for (const x of kl) if (out[x.klubId] != null) out[x.klubId] = Math.round(out[x.klubId] * (x.spadl ? 0.5 : 1) / 100) * 100;
  return out;
}

// ——— stan (w przepisyPzpn: `m20`) ———
/** Wiersz zawodnika w klubie: punkty, minuty i mecze (liga + PP + UEFA), `w` — premia za wypożyczenie (klub, w którym grał). */
export interface WierszM20 { p: number; m: number; n: number; w?: string; kad?: number }
export interface KlubM20 { lv: number; z: Record<string, WierszM20> }
export interface StanM20 { sezon: number; k: Record<string, KlubM20>; rozl?: boolean; info?: number[]; /** łatka 1.17: Pro Junior System (3. Liga) */ pjs?: Record<string, KlubM20> }
