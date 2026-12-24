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
import { HALE_FUTSAL_EKSTRAKLASY_2026 } from "../../data/haleFutsalu";
const HALA_FE = new Map(HALE_FUTSAL_EKSTRAKLASY_2026.map((h) => [h.klub, h]));

export const PRZEPIS_1 = {
  futsal: { miedzynarodowe: { dl: [38, 42], szer: [20, 25] }, krajowe: { dl: [25, 42], szer: [16, 25] }, bramka: [3, 2], linie: 0.08, licencja: { dl: 38, szer: 18 }, koloSrodkowe: 3, poleKarneR: 6, punktyKarne: [6, 10],
    /** Przepis 1 (2025/26): słupki 8 cm; punkty r 6 cm, znaczniki 5 m obok punktu 10 m r 4 cm; kreski 8 × 40 cm (5 m od łuku rożnego, 5 cm od linii końcowej; dla bramkarza 5 m przed punktem 10 m); łuk rożny r 25 cm; strefa zmian 5 m od linii środkowej, 5 m długości, kreski 80 cm (40 na boisku) */
    slupek: 0.08, znaki: { punktR: 0.06, boczneR: 0.04, kreska: 0.4, przerwa: 0.05, rozny: 5, naroznikR: 0.25, zmianaOd: 5, zmianaDl: 5, zmianaKreska: 0.8 },
    /** siatka (Przepis 1 futsalu: głębokość bramki co najmniej 0,8 m u góry i 1 m przy ziemi) — parametry wspólnego modułu siatek */ siatka: { wzor: "kwadrat" as const, kolor: "250,250,248", grubosc: 2, napiecie: "box" as const, glebGora: 0.8, glebDol: 1, oczko: 10 },
    /** bramka: kolor inny niż boisko (Przepis 1); pasy 200 mm czerwono-białe — wzór producentów (README) */ kolory: { bramka: 0xd62828, bramka2: 0xf4f4f2 } },
  plaza: { dl: [35, 37], szer: [26, 28], bramka: [5.5, 2.2], piasekCm: 40, poleKarne: 9, linie: 0.1,
    /** Przepis 1 plaży (2024/25): linia środkowa i linia pola karnego WYOBRAŻONE (bez taśmy); taśmy niebieskie; znaczniki 1 m od narożników, +5 m (rzut rożny), 2,5 m od środka (strefa zmian, strona ławek), 5 m od środka (rozpoczęcie, druga strona), na wysokości linii pola karnego; 10 chorągiewek ≥ 1,5 m: czerwone w narożnikach i przy linii środkowej, żółte przy liniach pola karnego, 1–1,5 m za liniami bocznymi; słupki 10 cm, najlepiej żółte. Długość znacznika — nie podana (model 0,5 m) */
    slupek: 0.1, znaki: { naroznik: 1, rozny: 5, zmiana: 2.5, rozpoczecie: 5, dl: 0.5 }, flagi: { wys: 1.5, odLinii: 1.25 }, kolory: { tasma: 0x1f5fbf, bramka: 0xffd23f, flagaCzerwona: 0xd62828, flagaZolta: 0xffd23f },
    /** siatka — Przepisy plaży głębokości nie podają; producent (Artec): żółta, 4 mm, oczko 120 mm, głębokość 0,8 m u góry / 1 m przy ziemi */ siatka: { wzor: "kwadrat" as const, kolor: "245,205,60", grubosc: 2, napiecie: "box" as const, glebGora: 0.8, glebDol: 1, oczko: 12 } },
};
const POJEMNOSC: Record<number, [number, number]> = { 1: [500, 3000], 2: [200, 1000], 3: [100, 500], 4: [50, 300], 5: [30, 200] };
const WYNAJEM: Record<number, [number, number]> = { 1: [2500, 6000], 2: [1200, 3000], 3: [500, 1500], 4: [300, 900], 5: [150, 500] };
export interface ObiektFP { /** 2.1.20: adres prawdziwej hali (data/haleFutsalu) */ adres?: string; nazwa: string; dysc: Dyscyplina; dl: number; szer: number; pojemnosc: number; sektorGosci: number; koszt: number; kosztOpis: string; sezonowy?: { od: string; do: string }; piasekCm?: number; licencjaOK?: boolean; /** ziarno wyglądu 3D (drużyna + miasto + dyscyplina) i poziom rozgrywek — generator obiektów 3D */ ziarno?: string; poziom?: number }

export function obiektDruzyny(s: StanGry, druzyna: string, miasto: string, dysc: Dyscyplina, poziom: number): ObiektFP {
  const r = losFP(s, "obiektyFP", dysc, druzyna); const p = Math.max(1, Math.min(5, poziom));
  const [pMin, pMax] = POJEMNOSC[p]; const pojemnosc = Math.round((pMin + r.f() * (pMax - pMin)) / 10) * 10;
  if (dysc === "futsal") {
    const P = PRZEPIS_1.futsal; const wysoko = p <= 2;
    const dl = wysoko ? r.int(P.licencja.dl, P.krajowe.dl[1]) : r.int(P.krajowe.dl[0] + 7, P.krajowe.dl[1]); const szer = wysoko ? r.int(Math.max(P.licencja.szer, 20), P.krajowe.szer[1]) : r.int(P.krajowe.szer[0], 22);
    const [wMin, wMax] = WYNAJEM[p];
    // 2.1.20: prawdziwa hala klubu Futsal Ekstraklasy 2026/27 (data/haleFutsalu — sesja 7, źródła przy wpisach): nazwa i pojemność, gdy źródło
    // ją podaje; wymiary, wynajem — model (losowania jak dotąd)
    const real = HALA_FE.get(druzyna); const poj = real?.pojemnosc ?? pojemnosc;
    return { nazwa: real?.hala ?? `Hala sportowa w ${miasto}`, ziarno: `${druzyna}|${miasto}|${dysc}`, poziom: p, dysc, dl, szer, pojemnosc: poj, sektorGosci: Math.max(15, Math.ceil(poj * 0.05)), koszt: Math.round((wMin + r.f() * (wMax - wMin)) / 50) * 50, kosztOpis: "wynajem hali za mecz", ...(real?.adres ? { adres: real.adres } : {}),
      licencjaOK: dl >= P.licencja.dl && szer >= P.licencja.szer };
  }
  const P = PRZEPIS_1.plaza; const [wMin, wMax] = WYNAJEM[Math.min(5, p + 1)];
  return { nazwa: `Arena plażowa w ${miasto}`, ziarno: `${druzyna}|${miasto}|${dysc}`, poziom: p, dysc, dl: r.int(P.dl[0], P.dl[1]), szer: r.int(P.szer[0], P.szer[1]), pojemnosc: Math.round(pojemnosc * 0.6 / 10) * 10, sektorGosci: 0,
    koszt: Math.round((wMin + r.f() * (wMax - wMin)) * 6 / 100) * 100, kosztOpis: "rozstawienie areny na sezon (trybuny, piasek, taśmy)", sezonowy: { od: "06-01", do: "08-31" }, piasekCm: P.piasekCm + r.int(0, 15) };
}
/** Czy obiekt spełnia Przepis 1 (krajowe / międzynarodowe) — kontrola. */
export function zgodnyZPrzepisem1(o: ObiektFP, miedzynarodowy = false): boolean {
  if (o.dysc === "plaza") { const P = PRZEPIS_1.plaza; return o.dl >= P.dl[0] && o.dl <= P.dl[1] && o.szer >= P.szer[0] && o.szer <= P.szer[1] && (o.piasekCm ?? 0) >= P.piasekCm; }
  const P = miedzynarodowy ? PRZEPIS_1.futsal.miedzynarodowe : PRZEPIS_1.futsal.krajowe; return o.dl >= P.dl[0] && o.dl <= P.dl[1] && o.szer >= P.szer[0] && o.szer <= P.szer[1];
}
/** Arena plażowa stoi w dniu `dzis` (sezon czerwiec–sierpień). */
export const arenaStoi = (o: ObiektFP, dzis: string) => !o.sezonowy || (dzis.slice(5) >= o.sezonowy.od && dzis.slice(5) <= o.sezonowy.do);
