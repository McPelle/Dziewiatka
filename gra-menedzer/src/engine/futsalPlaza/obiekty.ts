// H30/H31 (sesja 3) — obiekty: hale futsalu i sezonowe areny plażowe (wersja streszczona, deterministycznie z nazwy drużyny). Los: losFP "obiektyFP".
// H30 — hala: Przepisy Gry w Futsal FIFA 2025/26, Przepis 1: boisko w meczach międzynarodowych 38–42 × 20–25 m, w pozostałych 25–42 × 16–25 m,
//   linie 8 cm, bramka 3 × 2 m; Przepisy Licencyjne dla klubów futsalu (PZPN V/85 z 25.05.2021) I.04 — boisko co najmniej 38 × 18 m (Futsal
//   Ekstraklasa i I liga), I.03 — sektor gości ≥ 5% miejsc, min. 15; Regulamin Futsal Ekstraklasy art. 23 — protokół weryfikacji hali.
// H31 — arena plażowa: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 1: boisko 35–37 × 26–28 m, linie z taśmy 10 cm, piasek drobny,
//   w zawodach międzynarodowych co najmniej 40 cm, bramka 5,5 × 2,2 m, pole karne 9 m od linii bramkowej; obiekt sezonowy (rozgrywki plażowe
//   PZPN — czerwiec–sierpień, regulamin 2026).
// MODEL GRY (README): pojemność, wymiary w dozwolonych przedziałach wg szczebla, wynajem hali i budowa areny (zł) — brak źródeł z cenami, wartości
// modelowe; arena rozstawiana i rozbierana w sezonie (od 1 czerwca do 31 sierpnia).
import type { StanGry } from "../types";
import { losFP } from "./stan";
import type { Dyscyplina } from "./typy";

export const PRZEPIS_1 = {
  futsal: { miedzynarodowe: { dl: [38, 42], szer: [20, 25] }, krajowe: { dl: [25, 42], szer: [16, 25] }, bramka: [3, 2], linie: 0.08, licencja: { dl: 38, szer: 18 }, koloSrodkowe: 3, poleKarneR: 6, punktyKarne: [6, 10],
    /** siatka (Przepis 1 futsalu: głębokość bramki co najmniej 0,8 m u góry i 1 m przy ziemi) — parametry wspólnego modułu siatek */ siatka: { wzor: "kwadrat" as const, kolor: "250,250,248", grubosc: 2, napiecie: "box" as const, glebGora: 0.8, glebDol: 1 } },
  plaza: { dl: [35, 37], szer: [26, 28], bramka: [5.5, 2.2], piasekCm: 40, poleKarne: 9, linie: 0.1,
    /** siatka — głębokości Przepisy plaży nie podają: domyślne wspólnego modułu (box 2 m) — model */ siatka: { wzor: "kwadrat" as const, kolor: "250,250,248", grubosc: 2, napiecie: "box" as const } },
};
const POJEMNOSC: Record<number, [number, number]> = { 1: [500, 3000], 2: [200, 1000], 3: [100, 500], 4: [50, 300], 5: [30, 200] };
const WYNAJEM: Record<number, [number, number]> = { 1: [2500, 6000], 2: [1200, 3000], 3: [500, 1500], 4: [300, 900], 5: [150, 500] };
export interface ObiektFP { nazwa: string; dysc: Dyscyplina; dl: number; szer: number; pojemnosc: number; sektorGosci: number; koszt: number; kosztOpis: string; sezonowy?: { od: string; do: string }; piasekCm?: number; licencjaOK?: boolean }

export function obiektDruzyny(s: StanGry, druzyna: string, miasto: string, dysc: Dyscyplina, poziom: number): ObiektFP {
  const r = losFP(s, "obiektyFP", dysc, druzyna); const p = Math.max(1, Math.min(5, poziom));
  const [pMin, pMax] = POJEMNOSC[p]; const pojemnosc = Math.round((pMin + r.f() * (pMax - pMin)) / 10) * 10;
  if (dysc === "futsal") {
    const P = PRZEPIS_1.futsal; const wysoko = p <= 2;
    const dl = wysoko ? r.int(P.licencja.dl, P.krajowe.dl[1]) : r.int(P.krajowe.dl[0] + 7, P.krajowe.dl[1]); const szer = wysoko ? r.int(Math.max(P.licencja.szer, 20), P.krajowe.szer[1]) : r.int(P.krajowe.szer[0], 22);
    const [wMin, wMax] = WYNAJEM[p];
    return { nazwa: `Hala sportowa w ${miasto}`, dysc, dl, szer, pojemnosc, sektorGosci: Math.max(15, Math.ceil(pojemnosc * 0.05)), koszt: Math.round((wMin + r.f() * (wMax - wMin)) / 50) * 50, kosztOpis: "wynajem hali za mecz",
      licencjaOK: dl >= P.licencja.dl && szer >= P.licencja.szer };
  }
  const P = PRZEPIS_1.plaza; const [wMin, wMax] = WYNAJEM[Math.min(5, p + 1)];
  return { nazwa: `Arena plażowa w ${miasto}`, dysc, dl: r.int(P.dl[0], P.dl[1]), szer: r.int(P.szer[0], P.szer[1]), pojemnosc: Math.round(pojemnosc * 0.6 / 10) * 10, sektorGosci: 0,
    koszt: Math.round((wMin + r.f() * (wMax - wMin)) * 6 / 100) * 100, kosztOpis: "rozstawienie areny na sezon (trybuny, piasek, taśmy)", sezonowy: { od: "06-01", do: "08-31" }, piasekCm: P.piasekCm + r.int(0, 15) };
}
/** Czy obiekt spełnia Przepis 1 (krajowe / międzynarodowe) — kontrola. */
export function zgodnyZPrzepisem1(o: ObiektFP, miedzynarodowy = false): boolean {
  if (o.dysc === "plaza") { const P = PRZEPIS_1.plaza; return o.dl >= P.dl[0] && o.dl <= P.dl[1] && o.szer >= P.szer[0] && o.szer <= P.szer[1] && (o.piasekCm ?? 0) >= P.piasekCm; }
  const P = miedzynarodowy ? PRZEPIS_1.futsal.miedzynarodowe : PRZEPIS_1.futsal.krajowe; return o.dl >= P.dl[0] && o.dl <= P.dl[1] && o.szer >= P.szer[0] && o.szer <= P.szer[1];
}
/** Arena plażowa stoi w dniu `dzis` (sezon czerwiec–sierpień). */
export const arenaStoi = (o: ObiektFP, dzis: string) => !o.sezonowy || (dzis.slice(5) >= o.sezonowy.od && dzis.slice(5) <= o.sezonowy.do);
