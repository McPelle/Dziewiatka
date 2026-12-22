// H38 (sesja 3) — licencje trenerskie w futsalu: UEFA Futsal C → Futsal B → Futsal A (ten sam kod w 4 karierach: menedżer i zawodnik).
// Źródła: UEFA Coaching Convention 2025 — dyplomy podstawowe Futsal C, Futsal B, Futsal A; minimalna liczba godzin kontaktowych 60 / 120 / 180
// (połowa w sali, połowa w praktyce); przyjęcie na Futsal A: ważna licencja Futsal B i co najmniej rok pracy jako pierwszy trener albo asystent
// w futsalu po uzyskaniu Futsal B (art. 23); licencje wydane wg Konwencji 2020 zachowują ważność; w piłce plażowej UEFA nie prowadzi dyplomów.
// uefa.com „UEFA coaching licences: every course for which UEFA sets minimum” — Futsal B 120 h, warunek: UEFA C lub krajowy certyfikat futsalu.
// Przepisy Licencyjne futsalu (PZPN V/85) P.04 — trener pierwszej drużyny z ważną licencją trenerską (poziomu przepisy nie określają).
// MODEL GRY (README): tempo kursu (12 godzin kontaktowych tygodniowo), opłata za kurs (zł), co liczy się jako rok pracy w futsalu (sezon,
// w którym osoba prowadziła drużynę futsalu albo była trenerem klubu z sekcją futsalu), warunek UEFA C dla Futsal B spełnia też licencja
// piłkarska UEFA C lub wyższa (gdy gra jej nie śledzi — kurs Futsal C). Kurs organizuje Szkoła Trenerów PZPN (godziny PZPN — niezweryfikowane).
import type { StanGry } from "../types";
import { dataB, dzienB } from "../smaczkiB/stan";
import { stanFP } from "./stan";
import { sezonDaty } from "./zgoda";

export type LicencjaTr = "UEFA Futsal C" | "UEFA Futsal B" | "UEFA Futsal A";
export const KURSY_FUTSAL: Record<LicencjaTr, { godziny: number; wymaga?: LicencjaTr; lataPracy?: number; oplata: number }> = {
  "UEFA Futsal C": { godziny: 60, oplata: 1500 }, "UEFA Futsal B": { godziny: 120, wymaga: "UEFA Futsal C", oplata: 4000 }, "UEFA Futsal A": { godziny: 180, wymaga: "UEFA Futsal B", lataPracy: 1, oplata: 8000 },
};
export const GODZIN_TYGODNIOWO = 12;
export interface TrenerFP { licencje: { kod: LicencjaTr; dzien: number; sezon: number }[]; kurs?: { kod: LicencjaTr; odDnia: number; godziny: number }; sezonyPracy: number[] }
const stT = (s: StanGry): Record<string, TrenerFP> => ((stanFP(s) as { trenerzy?: Record<string, TrenerFP> }).trenerzy ??= {});
export const trenerFP = (s: StanGry, kto: string): TrenerFP => (stT(s)[kto] ??= { licencje: [], sezonyPracy: [] });
const ma = (t: TrenerFP, k: LicencjaTr) => t.licencje.some((x) => x.kod === k);

/** Warunki przyjęcia na kurs (Konwencja UEFA 2025, art. 23 dla Futsal A). */
export function warunkiKursu(s: StanGry, kto: string, kod: LicencjaTr): { moze: boolean; powod: string } { return warunkiDla(odczytTrenera(s, kto), kod); }
const odczytTrenera = (s: StanGry, kto: string): TrenerFP => (stanFP(s) as { trenerzy?: Record<string, TrenerFP> }).trenerzy?.[kto] ?? { licencje: [], sezonyPracy: [] };
function warunkiDla(t: TrenerFP, kod: LicencjaTr): { moze: boolean; powod: string } {
  const K = KURSY_FUTSAL[kod];
  if (ma(t, kod)) return { moze: false, powod: "masz już tę licencję" };
  if (t.kurs) return { moze: false, powod: `trwa kurs ${t.kurs.kod}` };
  if (K.wymaga && !ma(t, K.wymaga)) return { moze: false, powod: `wymagana licencja ${K.wymaga}` };
  if (K.lataPracy) { const B = t.licencje.find((x) => x.kod === K.wymaga)!; const lata = t.sezonyPracy.filter((r) => r > B.sezon).length;
    if (lata < K.lataPracy) return { moze: false, powod: `wymagany co najmniej rok pracy w futsalu po licencji ${K.wymaga} (jest ${lata})` }; }
  return { moze: true, powod: `${K.godziny} godzin kontaktowych, opłata ${K.oplata} zł` };
}
export function zapiszNaKurs(s: StanGry, kto: string, kod: LicencjaTr): string {
  const w = warunkiKursu(s, kto, kod); if (!w.moze) return `Nie można: ${w.powod}.`;
  trenerFP(s, kto).kurs = { kod, odDnia: dzienB(s), godziny: 0 }; return `Zapisano na kurs ${kod} (${w.powod}).`;
}
/** Dzień: postęp kursu (12 h tygodniowo), zaliczenie → licencja; `pracaWFutsalu` — sezon liczony jako praca trenera futsalu. */
export function trenerDnia(s: StanGry, kto: string, pracaWFutsalu: boolean): string | undefined {
  const t = (stanFP(s) as { trenerzy?: Record<string, TrenerFP> }).trenerzy?.[kto]; if (!t) return undefined;
  const R = sezonDaty(dataB(s)); if (pracaWFutsalu && !t.sezonyPracy.includes(R)) t.sezonyPracy.push(R);
  if (!t.kurs) return undefined;
  t.kurs.godziny = Math.min(KURSY_FUTSAL[t.kurs.kod].godziny, Math.floor((dzienB(s) - t.kurs.odDnia) / 7 * GODZIN_TYGODNIOWO));
  if (t.kurs.godziny < KURSY_FUTSAL[t.kurs.kod].godziny) return undefined;
  const kod = t.kurs.kod; t.licencje.push({ kod, dzien: dzienB(s), sezon: R }); delete t.kurs; return `Kurs zaliczony — licencja ${kod}.`;
}
export function widokTrenera(s: StanGry, kto: string) {
  const t = (stanFP(s) as { trenerzy?: Record<string, TrenerFP> }).trenerzy?.[kto];
  return { licencje: t?.licencje.map((x) => x.kod) ?? [], kurs: t?.kurs ? { ...t.kurs, z: KURSY_FUTSAL[t.kurs.kod].godziny } : undefined, sezonyPracy: t?.sezonyPracy.length ?? 0,
    kursy: (Object.keys(KURSY_FUTSAL) as LicencjaTr[]).map((k) => ({ kod: k, ...warunkiDla(odczytTrenera(s, kto), k) })) };
}
