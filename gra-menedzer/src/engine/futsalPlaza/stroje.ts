// H49 (sesja 3) — stroje do futsalu i piłki plażowej w kreatorze zawodnika (zakładka Hala i plaża; ten sam kod w 4 karierach).
// Źródła: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 4.4 — „obuwie jest niedozwolone”; dozwolone elastyczne opaski na stopy,
// jeżeli nie zakrywają całkowicie pięt ani palców; dozwolone miękkie ochraniacze, czapka bramkarza, okulary sportowe. Przepisy Gry w Futsal FIFA
// 2025/26, Przepis 4 — obowiązkowy ubiór: koszulka, spodenki, getry, ochraniacze, obuwie.
// MODEL GRY (README): warianty obuwia halowego (kolory, podeszwa „niebrudząca” — wymóg zarządców hal, nie Przepisów), kolory opasek,
// czapka bramkarza na plaży; wybór AI — domyślny wariant.
import type { StanGry } from "../types";
import { osobaFP } from "./stan";
import type { Dyscyplina, OsobaFP } from "./typy";

export const STROJ_FP = {
  futsal: { obowiazkowe: ["koszulka", "spodenki", "getry", "ochraniacze", "obuwie"], obuwie: [{ kod: "halowki", nazwa: "obuwie halowe z płaską podeszwą (niebrudzącą)" }, { kod: "halowkiTurf", nazwa: "obuwie halowe z bieżnikiem" }], niedozwolone: ["korki"] },
  plaza: { obuwie: [{ kod: "boso", nazwa: "boso" }, { kod: "opaski", nazwa: "elastyczne opaski na stopy (palce i pięty odkryte)" }], niedozwolone: ["obuwie", "skarpety zakrywające całą stopę", "opaski zakrywające całe palce lub pięty"], dodatki: ["czapka bramkarza", "okulary sportowe", "miękkie ochraniacze"] },
};
export const KOLORY_FP = ["biały", "czarny", "czerwony", "niebieski", "żółty fluo", "pomarańczowy"];
export interface StrojFP { futsal?: { obuwie: string; kolor: string }; plaza?: { obuwie: string; kolor: string; czapka?: boolean } }
type Os = OsobaFP & { stroj?: StrojFP };

/** Czy element jest dozwolony przez Przepis 4 danej dyscypliny. */
export function dozwolony(d: Dyscyplina, element: string): { ok: boolean; powod: string } {
  if (d === "plaza") {
    if (STROJ_FP.plaza.obuwie.some((x) => x.kod === element)) return { ok: true, powod: "dozwolone (Przepis 4.4)" };
    return { ok: false, powod: "w piłce plażowej obuwie jest niedozwolone — tylko boso albo elastyczne opaski nie zakrywające całkowicie palców i pięt (Przepis 4.4)" };
  }
  if (STROJ_FP.futsal.obuwie.some((x) => x.kod === element)) return { ok: true, powod: "dozwolone — obuwie jest obowiązkowe (Przepis 4)" };
  return { ok: false, powod: element === "boso" ? "w futsalu obuwie jest obowiązkowe (Przepis 4)" : "korki — niedozwolone na parkiecie (model: zasady hali)" };
}
export function ustawStroj(s: StanGry, zid: string, d: Dyscyplina, obuwie: string, kolor: string, czapka?: boolean): string {
  const w = dozwolony(d, obuwie); if (!w.ok) return `Niedozwolone: ${w.powod}.`;
  const o = osobaFP(s, zid) as Os; (o.stroj ??= {})[d] = d === "plaza" ? { obuwie, kolor, czapka } : { obuwie, kolor };
  return `Strój zapisany: ${(d === "futsal" ? STROJ_FP.futsal.obuwie : STROJ_FP.plaza.obuwie).find((x) => x.kod === obuwie)!.nazwa}, ${kolor}.`;
}
export const strojOsoby = (o: OsobaFP | undefined): Required<StrojFP> => {
  const x = (o as Os | undefined)?.stroj; return { futsal: x?.futsal ?? { obuwie: "halowki", kolor: "biały" }, plaza: x?.plaza ?? { obuwie: "boso", kolor: "żółty fluo" } };
};

/** 2.1.26 (H49): kolory z kreatora jako barwy modelu 3D (MODEL — odcienie nazwanych kolorów). */
export const KOLORY_FP_HEX: Record<string, string> = { "biały": "#f4f4f4", "czarny": "#151515", "czerwony": "#c8102e", "niebieski": "#1f4fbf", "żółty fluo": "#d9f425", "pomarańczowy": "#f07a1a" };
/** 2.1.26 (H49): wybrany strój osoby jako opcje postaci 3D (pilkarzModel.OpcjeModelu: `buty` — kolor obuwia, `korki: null` — podeszwa bez
 *  kołków; plaża — `boso`, opaski na stopy jako kolor `buty` przy `opaski`). Czysty odczyt — dla sceny meczu i widoku 360° (hak sesji 4/5:
 *  scena łączy go z `modelPostaci` profilu dyscypliny dla zawodnika z protokołu). Osoba bez wyboru — domyślny strój (strojOsoby). */
export function strojSceny3dFP(s: StanGry, zid: string, d: Dyscyplina): { buty?: string; korki?: null; boso?: true; opaski?: string } {
  const o = (s as StanGry & { futsalPlaza?: { osoby: Record<string, OsobaFP> } }).futsalPlaza?.osoby[zid]; const w = strojOsoby(o)[d];
  const hex = KOLORY_FP_HEX[w.kolor] ?? "#f4f4f4";
  if (d === "futsal") return { buty: hex, korki: null };
  return w.obuwie === "opaski" ? { boso: true, opaski: hex } : { boso: true };
}

/** 2.2.0 (H49): strój WYBRANY przez gracza w zakładce „Hala i plaża” dla sceny meczu, ławki i widoku 360°. Bez wyboru — undefined: zostaje para butów
 *  i nawyk opasek z generatora (inaczej cała hala grałaby w białych butach). Podeszwa: płaska (IC) albo z bieżnikiem (TF), nigdy kołki.
 *  `opaski: null` — wybrane granie całkiem boso. Akcent buta: czerń na jasnym, biel na ciemnym (MODEL). */
export interface StopyFP { buty?: string; butyAkcent?: string; korki?: "IC" | "TF"; boso?: true; opaski?: string | null }
export function wybraneStopyFP(s: StanGry, zid: string, d: Dyscyplina): StopyFP | undefined {
  const w = ((s as StanGry & { futsalPlaza?: { osoby?: Record<string, OsobaFP> } }).futsalPlaza?.osoby?.[zid] as Os | undefined)?.stroj?.[d]; if (!w) return undefined;
  const o = strojSceny3dFP(s, zid, d); if (d === "plaza") return { boso: true, opaski: o.opaski ?? null };
  const jasny = [1, 3, 5].reduce((a, i, n) => a + parseInt(o.buty!.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][n], 0) > 120;
  return { buty: o.buty, butyAkcent: jasny ? "#17191d" : "#f4f4f4", korki: w.obuwie === "halowkiTurf" ? "TF" : "IC" };
}

/** 2.2.0 (UBIÓR): miękkie ochraniacze bramkarza hali i plaży — dozwolone, nieobowiązkowe (Przepis 4.4 obu dyscyplin). Kto je nosi —
 *  stały nawyk osoby (MODEL: hala kolana 70%, łokcie 45%; plaża kolana 15%, bez łokci). Kolor: spodenki, a gdy zlewają się z getrami
 *  albo są jasne — czarny (profil dyscypliny: „kolor spodenek/spodni albo czarne/białe”). Zawodnik z pola — bez ochraniaczy.
 *  Łokcie: kolor rękawa albo czarne/białe (Law 4 „Colours”: ochraniacz kolan jak spodenki, rąk jak rękaw, inaczej czarny lub biały) — czarne. */
export function ochraniaczeBramkarzaFP(zid: string, d: Dyscyplina, spodenki: string): { kolana?: string; lokcie?: string } {
  const los = (k: string) => { let h = 2166136261; for (const ch of `${zid}|${k}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const [pk, pl] = d === "futsal" ? [0.7, 0.45] : [0.15, 0], kol = los("okol") < 0.6 ? "#161616" : spodenki;
  return { ...(los("kolana") < pk ? { kolana: kol } : {}), ...(los("lokcie") < pl ? { lokcie: "#161616" } : {}) };
}
