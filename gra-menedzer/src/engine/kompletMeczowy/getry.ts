// Komplet meczowy — nogi zawodnika: getry (zrolowane / do kolana / nad kolano), taśma, nagolenniki i buty. Deterministycznie
// z DNA osoby (ten sam zwyczaj w każdej scenie i w każdym meczu) + warunki meczu (mróz, deszcz, nawierzchnia).
//
// Realia (źródła w zrodla.ts): nagolenniki OBOWIĄZKOWE i zakryte getrem (IFAB 4.2); taśma na getrze w kolorze getra albo
// przezroczysta (IFAB 4.2, UEFA 42.01d); getry bez stopy + skarpeta antypoślizgowa (generatorUbioru); zawodnik z getrem
// zrolowanym nosi małe nagolenniki („mini”), których krawędź bywa widoczna — gra je pokazuje; getry naciągnięte nad kolano
// to zwyczaj części zawodników (i wielu bramkarzy). Korki: FG na suchej trawie, SG (wkręty) w deszczu i na błocie, AG/TF na
// sztucznej murawie (orliki, boiska ze sztuczną trawą w niższych ligach). Kolory butów z kolekcji producentów (neon, biel,
// czerń…); w niższych ligach częściej czarne/klasyczne.
import { profilWygladu } from "../dna";
import { butyKompletu } from "../generatorKorkow";

export type WariantGetrow = "zrolowane" | "doKolana" | "nadKolano";
export type Korki = "FG" | "SG" | "AG" | "TF";
export interface NogiZawodnika {
  getry: { wariant: WariantGetrow; /** wysokość górnej krawędzi getra w metrach modelu 3D (kolano ≈ 0,50) */ gora: number };
  /** taśma na getrach (IFAB 4.2: kolor części getra, którą zakrywa) — miejsce i kolor */ tasma: { kolor: string; miejsce: "podKolanem" | "kostka" } | null;
  nagolenniki: { rodzaj: "mini" | "standard" | "zKostka"; kolor: string; /** krawędź widoczna nad zrolowanym getrem */ widoczne: boolean };
  buty: { kolor: string; akcent: string; korki: Korki; opis: string;
    /** generatorKorkow (#1156): marka, model, podeszwa FG/SG/AG/TF/MG/IC, wygląd 3D (znak marki, wzór, krój), dopasowanie do boiska */
    marka?: string; model?: string; podeszwa?: import("../generatorKorkow").Podeszwa; wzor?: import("../generatorKorkow").WzorButa3d; dopasowanie?: import("../generatorKorkow").Dopasowanie; drugaPara?: import("../generatorKorkow").Podeszwa | null };
}
export interface WarunkiNog { temp: number; opad?: "deszcz" | "snieg" | null; /** nawierzchnia boiska meczu */ nawierzchnia?: "naturalna" | "sztuczna"; /** szczebel (1 = Ekstraklasa … 10 = klasa C) */ poziom?: number }

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u = (id: string, dna: number | undefined, cecha: string) => (h32(`${dna ?? ""}:${id}:${cecha}`) % 10000) / 10000;

/** Kolekcje butów (kolor główny, akcent) — realne trendy kolorystyczne, bez marek. */
const BUTY_KOLEKCJE: [string, string, string][] = [
  ["#111111", "#f4f4f4", "czarne"], ["#f4f4f4", "#111111", "białe"], ["#d4ff1e", "#111111", "neonowo-żółte"], ["#ff5a1f", "#111111", "pomarańczowe"],
  ["#ff3d8b", "#1b1b1b", "różowe"], ["#1e88e5", "#f4f4f4", "niebieskie"], ["#d81e2a", "#f4f4f4", "czerwone"], ["#c9a227", "#111111", "złote"],
  ["#b9bec4", "#1e88e5", "srebrne"], ["#14c8c0", "#111111", "turkusowe"], ["#6a2cd8", "#d4ff1e", "fioletowe"], ["#ffe600", "#111111", "żółte"],
];
const NAGOLENNIKI = ["#111111", "#f4f4f4", "#1e88e5", "#d81e2a", "#d4ff1e"];

/** Wariant getrów osoby: zrolowane — ten sam zwyczaj z DNA co w modelu 3D (dna.ts zwyczaje.getry, pilkarzModel), nad kolano —
 *  osobny zwyczaj (≈6% z pola, ≈18% bramkarzy, w mrozie częściej). Wysokość krawędzi spójna z siatką 3D. */
export function wariantGetrow(id: string, dna: number | undefined, w: Pick<WarunkiNog, "temp">, bramkarz = false): { wariant: WariantGetrow; gora: number } {
  const zw = dna != null ? profilWygladu(dna >>> 0, "zawodnik").zwyczaje.getry : u(id, dna, "getryZw") < 0.25 ? 1 : 0;
  if (zw) return { wariant: "zrolowane", gora: 0.36 + u(id, dna, "getryWys") * 0.11 };
  const pNad = (bramkarz ? 0.18 : 0.06) + (w.temp < 3 ? 0.08 : 0);
  if (u(id, dna, "nadKolano") < pNad) return { wariant: "nadKolano", gora: 0.565 + u(id, dna, "nadKolanoWys") * 0.025 };
  return { wariant: "doKolana", gora: 0.506 };
}

/** Komplet „nóg” zawodnika na mecz. `getry` — kolor getrów kompletu (taśma w tym samym kolorze). */
export function nogiZawodnika(o: { id: string; dna?: number; wiek?: number }, w: WarunkiNog, getry: string, bramkarz = false): NogiZawodnika {
  const g = wariantGetrow(o.id, o.dna, w, bramkarz);
  // taśma: część zawodników podtrzymuje getr pod kolanem (częściej przy getrze do kolana) albo przy kostce (nagolennik z osłoną)
  const xt = u(o.id, o.dna, "tasma");
  // zrolowany getr: najczęściej owinięty taśmą tuż pod wałkiem (trzyma nagolennik mini — moda ostatnich sezonów)
  const tasma = g.wariant === "zrolowane" ? (xt < 0.7 ? { kolor: getry, miejsce: "podKolanem" as const } : null) : xt < 0.18 ? { kolor: getry, miejsce: "podKolanem" as const } : xt < 0.24 ? { kolor: getry, miejsce: "kostka" as const } : null;
  // nagolenniki: mini przy zrolowanym getrze, z osłoną kostki u juniorów i części obrońców, reszta standard
  const wiek = o.wiek ?? 25, xn = u(o.id, o.dna, "nagolenniki");
  const rodzaj: NogiZawodnika["nagolenniki"]["rodzaj"] = g.wariant === "zrolowane" ? "mini" : wiek <= 18 ? (xn < 0.6 ? "zKostka" : "standard") : xn < 0.12 ? "zKostka" : "standard";
  const nag = { rodzaj, kolor: NAGOLENNIKI[h32(`${o.dna ?? ""}:${o.id}:nagKol`) % NAGOLENNIKI.length], widoczne: g.wariant === "zrolowane" };
  // buty: generatorKorkow (#1156) — marka, model, kolorystyka unikalna w drużynie (rejestr), podeszwa wg nawierzchni i pogody
  const bk = butyKompletu({ id: o.id, dna: o.dna, wiek: o.wiek, bramkarz }, { nawierzchnia: w.nawierzchnia ?? (w.poziom != null && w.poziom >= 5 ? "sztuczna" : "naturalna"), opad: w.opad ?? null, temp: w.temp, twardo: w.temp < -1, poziom: w.poziom });
  return { getry: g, tasma, nagolenniki: nag, buty: bk };
}

export const NAZWA_WARIANTU_GETROW: Record<WariantGetrow, string> = { zrolowane: "getry zrolowane w dół", doKolana: "getry do kolana", nadKolano: "getry naciągnięte nad kolano" };
