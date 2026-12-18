// OCHRANIACZE (nagolenniki) — nawyk sprzętowy KAŻDEGO zawodnika w każdym wieku: model, rozmiar wg wzrostu, kolor, nadruk,
// pasek/rękaw, klasa sprzętu (zawodowy / klubowy / tani / stary), wysokość płytki — deterministycznie z id i DNA.
//
// Przepisy (źródła tylko tu i w scripts/komplet-meczowy/README.md — nigdy w UI):
//  • IFAB Prawo 4.2 (FIFA, UEFA, PZPN — Przepisy Gry PZPN to tłumaczenie IFAB): obowiązkowe ochraniacze goleni z odpowiedniego
//    materiału, dające rozsądną ochronę, ZAKRYTE getrami; rozmiaru ani kształtu przepis nie określa. Taśma na getrze w kolorze
//    getra. Sędzia sprawdza wyposażenie przed meczem (4.1), zawodnika bez wymaganego sprzętu odsyła do poprawienia (4.6).
//  • PZPN „Unifikacja” rozgrywek dzieci i młodzieży (Skrzat U-6/U-7 … Junior U-19): wiersz „Ochraniacze — obowiązkowe”
//    we wszystkich kategoriach (tabela unifikacji 2023/24 i 2025, Śląski ZPN, Małopolski ZPN); u Skrzatów/Żaków sędzia
//    (często trener-sędzia) pilnuje ochraniaczy przed meczem.
//  • UEFA Equipment Regulations (art. 42): skarpety/taśmy w kolorze getra — ochraniacz pod getrem nie ma ograniczeń kolorystycznych.
//  • Rozmiary producentów wg wzrostu (tabele adidas/Nike): XS ≈120–140 cm, S ≈140–160, M ≈160–175, L ≈175–185, XL ≥185;
//    dziecięce mniejsze (płytka ~9–11 cm). Zawodowcy często grają w mniejszych niż „z tabeli” (lżejsze, ze zrolowanym getrem).
// Realia: u dzieci i juniorów dominują ochraniacze z osłoną kostki i na rzep (zakładane bez pomocy, tanie komplety z marketu),
// u seniorów — płytki wsuwane w rękaw kompresyjny albo z opaską, w Ekstraklasie karbon i personalizowane nadruki (numer, flaga),
// w niższych ligach stare, porysowane modele „od lat te same”.
import { wyborSprzetu } from "../wygladOsoby"; // P21: wybór gracza „Ochraniacze: małe / duże” (kreator — zakładka „Sprzęt”)
const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u = (id: string, dna: number | undefined, cecha: string) => (h32(`${dna ?? ""}:${id}:${cecha}`) % 10000) / 10000;

export type ModelOchraniacza = "wsuwany" | "zOpaska" | "zRekawem" | "zRzepem" | "zKostka";
export type RozmiarOchraniacza = "XXS" | "XS" | "S" | "M" | "L" | "XL";
export type NadrukOchraniacza = "gladki" | "pasy" | "pasSrodkowy" | "numer" | "flaga" | "wzor";
export type KlasaOchraniacza = "zawodowy" | "klubowy" | "tani" | "stary";
export interface Ochraniacze {
  model: ModelOchraniacza; rozmiar: RozmiarOchraniacza;
  /** wysokość płytki (cm) — w normie dla rozmiaru */ wysokoscCm: number;
  kolor: string; akcent: string; nadruk: NadrukOchraniacza;
  /** kolor paska / rzepu / rękawa kompresyjnego (wsuwany: brak) */ pasek: string | null;
  klasa: KlasaOchraniacza; karbon: boolean;
  /** ile sezonów ma ten sam ochraniacz (stary sprzęt w niższych ligach, u weteranów) */ sezony: number;
  /** wzrost przyjęty do rozmiaru (cm) */ wzrost: number;
  opis: string;
}

/** Normy wysokości płytki dla rozmiarów (cm) — test „rozmiar w normie”. */
export const NORMA_ROZMIARU: Record<RozmiarOchraniacza, [number, number]> = { XXS: [8.5, 11], XS: [10.5, 13], S: [12.5, 15], M: [14.5, 17], L: [16, 18.5], XL: [17.5, 20.5] };
const ROZMIARY: RozmiarOchraniacza[] = ["XXS", "XS", "S", "M", "L", "XL"];
/** Rozmiar z tabeli producenta dla wzrostu (cm). */
export function rozmiarDlaWzrostu(cm: number): RozmiarOchraniacza { return cm < 120 ? "XXS" : cm < 140 ? "XS" : cm < 160 ? "S" : cm < 175 ? "M" : cm < 185 ? "L" : "XL"; }
/** Typowy wzrost dla wieku (gdy brak wzrostu w danych) — siatki centylowe (50. centyl chłopców) ± osobniczo z DNA. */
export function wzrostDlaWieku(wiek: number, x = 0.5): number {
  const t: [number, number][] = [[5, 111], [6, 118], [7, 124], [8, 130], [9, 135], [10, 140], [11, 145], [12, 151], [13, 158], [14, 165], [15, 171], [16, 175], [17, 177], [18, 179]];
  const w = Math.max(5, Math.min(18, wiek)); let b = t[t.length - 1][1];
  for (let i = 0; i < t.length - 1; i++) if (w >= t[i][0] && w <= t[i + 1][0]) { b = t[i][1] + (t[i + 1][1] - t[i][1]) * (w - t[i][0]); break; }
  return Math.round(b + (x - 0.5) * (wiek >= 16 ? 16 : 12));
}

const KOLORY_DOROSLI = ["#111111", "#111111", "#f4f4f4", "#f4f4f4", "#2b2d31", "#d4ff1e", "#1e88e5", "#d81e2a", "#ff5a1f", "#8a8f98"];
const KOLORY_DZIECI = ["#1e88e5", "#d81e2a", "#2e9d4b", "#ff3d8b", "#ffd400", "#111111", "#f4f4f4", "#6a2cd8", "#14c8c0"];
const NAZWA_KOLORU: Record<string, string> = { "#111111": "czarne", "#f4f4f4": "białe", "#2b2d31": "grafitowe", "#d4ff1e": "neonowo-żółte", "#1e88e5": "niebieskie", "#d81e2a": "czerwone", "#ff5a1f": "pomarańczowe", "#8a8f98": "srebrne", "#2e9d4b": "zielone", "#ff3d8b": "różowe", "#ffd400": "żółte", "#6a2cd8": "fioletowe", "#14c8c0": "turkusowe" };
export const NAZWA_MODELU_OCHRANIACZA: Record<ModelOchraniacza, string> = { wsuwany: "płytka wsuwana pod getrę", zOpaska: "płytka z opaską", zRekawem: "płytka w rękawie kompresyjnym", zRzepem: "na rzep", zKostka: "z osłoną kostki" };

/** Ochraniacze osoby (nawyk, stały w sezonie). `poziom` — szczebel klubu (1 Ekstraklasa … 10 klasa C), `wzrost` w cm. */
export function ochraniaczeZawodnika(o: { id: string; dna?: number; wiek?: number; wzrost?: number; poziom?: number; bramkarz?: boolean }): Ochraniacze {
  const wiek = o.wiek ?? 25, p = o.poziom ?? 5, U = (c: string) => u(o.id, o.dna, "och:" + c);
  const dziecko = wiek <= 12, junior = wiek > 12 && wiek <= 18;
  const wzrost = Math.round(o.wzrost ?? (wiek >= 19 ? 172 + U("wz") * 20 : wzrostDlaWieku(wiek, U("wz"))));
  // model wg wieku: dzieci — osłona kostki i rzep (zakładają sami), juniorzy — przejście, seniorzy — wsuwane/rękaw/opaska
  const xm = U("model");
  const model: ModelOchraniacza = dziecko ? (xm < 0.55 ? "zKostka" : xm < 0.85 ? "zRzepem" : "wsuwany")
    : junior ? (xm < 0.26 ? "zKostka" : xm < 0.4 ? "zRzepem" : xm < 0.6 ? "zOpaska" : xm < 0.8 ? "zRekawem" : "wsuwany")
    : (xm < (o.bramkarz ? 0.12 : 0.06) ? "zKostka" : xm < 0.1 ? "zRzepem" : xm < 0.36 ? "zOpaska" : xm < 0.7 ? "zRekawem" : "wsuwany");
  // rozmiar: z tabeli wzrostu; część seniorów gra o rozmiar mniejszym (lżejsze, „moda”), część dzieci — o rozmiar większym („na wyrost”)
  let ri = ROZMIARY.indexOf(rozmiarDlaWzrostu(wzrost));
  const xr = U("rozm");
  if (!dziecko && !junior && xr < 0.3) ri = Math.max(1, ri - 1);
  else if (dziecko && xr < 0.25) ri = Math.min(ROZMIARY.length - 1, ri + 1);
  // P21: wybór gracza — małe (mini-płytka, rozmiar XS/XXS) albo duże (pełna osłona goleni, rozmiar L/XL); bez wyboru — nawyk
  const wyb = wyborSprzetu(o.dna).ochraniacze;
  if (wyb === "male") ri = Math.min(ri, dziecko ? 0 : 1); else if (wyb === "duze") ri = Math.max(ri, dziecko ? 3 : 4);
  const rozmiar = ROZMIARY[ri], [a, b] = NORMA_ROZMIARU[rozmiar];
  const wysokoscCm = Math.round((a + (b - a) * (wyb === "male" ? 0.1 + 0.2 * U("wys") : wyb === "duze" ? 0.7 + 0.25 * U("wys") : 0.15 + 0.7 * U("wys"))) * 10) / 10;
  // klasa sprzętu: Ekstraklasa/1. liga — zawodowe (karbon), niższe ligi i dzieci — tańsze i starsze
  const xk = U("klasa");
  const klasa: KlasaOchraniacza = dziecko ? (xk < 0.7 ? "tani" : xk < 0.9 ? "klubowy" : "stary")
    : p <= 2 ? (xk < 0.75 ? "zawodowy" : "klubowy") : p <= 4 ? (xk < 0.3 ? "zawodowy" : xk < 0.85 ? "klubowy" : "stary")
    : (xk < 0.08 ? "zawodowy" : xk < 0.45 ? "klubowy" : xk < 0.75 ? "tani" : "stary");
  const karbon = klasa === "zawodowy" && U("karbon") < 0.45;
  const sezony = klasa === "stary" ? 3 + Math.floor(U("sez") * (wiek >= 30 ? 9 : 4)) : klasa === "tani" ? 1 : 1 + Math.floor(U("sez") * 2);
  const pula = dziecko ? KOLORY_DZIECI : KOLORY_DOROSLI;
  // wygląd (model, rozmiar, kolor, nadruk, pasek) NIE zależy od szczebla — ten sam ochraniacz w meczu 3D, na zdjęciu i w karcie;
  // szczebel zmienia tylko klasę sprzętu (opis: zawodowy/klubowy/tani/stary)
  const kolor = pula[h32(`${o.dna ?? ""}:${o.id}:och:kol`) % pula.length];
  const jasny = ["#f4f4f4", "#d4ff1e", "#ffd400", "#8a8f98", "#14c8c0"].includes(kolor);
  const akcent = jasny ? (U("ak") < 0.5 ? "#111111" : "#1e88e5") : (U("ak") < 0.5 ? "#f4f4f4" : "#d4ff1e");
  const xn = U("nadruk");
  const nadruk: NadrukOchraniacza = dziecko ? (xn < 0.55 ? "wzor" : xn < 0.8 ? "pasy" : "gladki")
    : (xn < 0.12 ? "numer" : xn < 0.2 ? "flaga" : xn < 0.42 ? "pasy" : xn < 0.62 ? "pasSrodkowy" : "gladki");
  const pasek = model === "wsuwany" ? null : model === "zRekawem" ? (U("rek") < 0.6 ? "#111111" : U("rek") < 0.85 ? "#f4f4f4" : kolor) : U("pas") < 0.7 ? "#111111" : akcent;
  const nk = NAZWA_KOLORU[kolor] ?? "kolorowe";
  const nadrukT = { gladki: "", pasy: ", w paski", pasSrodkowy: ", z pasem przez środek", numer: ", z nadrukiem numeru", flaga: ", z biało-czerwoną flagą", wzor: ", z kolorowym wzorem" }[nadruk];
  const klasaT = { zawodowy: karbon ? "karbonowe, zawodowe" : "zawodowe, lekkie", klubowy: "klubowe", tani: "tanie, z marketu", stary: `stare (${sezony}. sezon), porysowane` }[klasa];
  const opis = `${wyb === "male" ? "małe (mini), " : wyb === "duze" ? "duże, " : ""}${NAZWA_MODELU_OCHRANIACZA[model]}, rozmiar ${rozmiar} (${wysokoscCm.toString().replace(".", ",")} cm), ${nk}${nadrukT} — ${klasaT}`;
  return { model, rozmiar, wysokoscCm, kolor, akcent, nadruk, pasek, klasa, karbon, sezony, wzrost, opis };
}
