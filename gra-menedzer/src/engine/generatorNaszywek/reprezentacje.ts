// Naszywki REPREZENTACJI (Polska i rywale, wszystkie kategorie wiekowe): odznaka rozgrywek na prawym rękawie (każde rozgrywki
// — własny, oryginalny wzór gry: src/ui/odznakaRekawa.ts), kampania UEFA na lewym (RESPECT; w październikowych tygodniach akcji
// przeciw rasizmowi — NO TO RACISM; do 2020 — #EQUALGAME; Liga Narodów 2026/27 art. 38.02), odznaka obrońcy tytułu Ligi Narodów
// (zamiast zwykłej), odznaki zwycięzców EURO i LN w kolejnych rozgrywkach (UEFA Equipment Regulations 2026 art. 39), złota odznaka
// mistrza świata (od finału do finału następnych MŚ) i gwiazdki mistrza świata nad herbem — tylko tam, gdzie to prawdziwe.
// Towarzyskie — bez odznaki rozgrywek (ewentualnie okolicznościowa 11.11). Mistrzowie z ŻYWEGO stanu (archiwum świata reprezentacji).
// Kontekst meczu „Obejrzyj” (świat 3D z klubami podmienionymi na reprezentacje) — WeakMap stanu, bez zmian w Mecz3D.
import type { Naszywka, ReprRodzaj, Rozgrywki } from "./typy";
import { zrodlo } from "./zrodla";
import { uzupelnijNaszywkiReprezentacji } from "../naszywkiReprezentacji/dobor";
import { rozgrywkiDla } from "../naszywkiReprezentacji/katalog";

/** Archiwum finałów (StanGry.swiatReprezentacji.archiwum) — tylko potrzebne pola. */
type Archiwum = { rok: number; nazwa: string; mistrz: string }[];
export type StanRepr = { swiatReprezentacji?: { archiwum?: Archiwum } };

// ——— mistrzowie świata (gwiazdki, złota odznaka) ———
/** Gwiazdki nad herbem tak, jak noszą je federacje (stan po MŚ 2026 w danych gry: Hiszpania mistrzem). Urugwaj — 4 (2 MŚ + 2 IO,
 *  zwyczaj federacji uznany przez FIFA). RFN (FRG) liczy się jako Niemcy. Kolejne tytuły — z archiwum świata gry. */
const GWIAZDKI_BAZA: Record<string, number> = { BRA: 5, GER: 4, ITA: 4, URU: 4, ARG: 3, FRA: 2, ESP: 2, ENG: 1 };
const ROK_BAZY_MS = 2026, MISTRZ_MS_BAZA = "ESP";
const ROK_BAZY_LN = 2025, MISTRZ_LN_BAZA = "POR";
const ROK_BAZY_EURO = 2024, MISTRZ_EURO_BAZA = "ESP";
const archiwum = (s?: StanRepr): Archiwum => s?.swiatReprezentacji?.archiwum ?? [];
const kodN = (k: string) => (k === "FRG" ? "GER" : k);

export function gwiazdkiMistrza(kod: string | undefined, s?: StanRepr): number {
  if (!kod) return 0; const k = kodN(kod);
  const nowe = archiwum(s).filter((a) => /^Mistrzostwa Świata$/.test(a.nazwa) && a.rok > ROK_BAZY_MS && kodN(a.mistrz) === k).length;
  return (GWIAZDKI_BAZA[k] ?? 0) + nowe;
}
/** Aktualny mistrz świata (nosi złotą odznakę do finału następnych MŚ): ostatni finał z archiwum świata gry. */
export function mistrzSwiata(s?: StanRepr): { kod: string; rok: number } {
  let naj = { kod: MISTRZ_MS_BAZA, rok: ROK_BAZY_MS };
  for (const a of archiwum(s)) if (/^Mistrzostwa Świata$/.test(a.nazwa) && a.rok > naj.rok) naj = { kod: kodN(a.mistrz), rok: a.rok };
  return naj;
}
/** Obrońca tytułu Ligi Narodów UEFA (odznaka obrońcy zamiast zwykłej odznaki LN). */
export function obroncaLigiNarodow(s?: StanRepr): { kod: string; rok: number } {
  let naj = { kod: MISTRZ_LN_BAZA, rok: ROK_BAZY_LN };
  for (const a of archiwum(s)) if (/^Liga Narodów UEFA/.test(a.nazwa) && a.rok > naj.rok) naj = { kod: kodN(a.mistrz), rok: a.rok };
  return naj;
}

/** Aktualny mistrz Europy (odznaka zwycięzcy EURO — UEFA Equipment Regulations 2026 art. 39.01): ostatni finał EURO z archiwum. */
export function mistrzEuropy(s?: StanRepr): { kod: string; rok: number } {
  let naj = { kod: MISTRZ_EURO_BAZA, rok: ROK_BAZY_EURO };
  for (const a of archiwum(s)) if (/^(Mistrzostwa Europy|EURO)\b/i.test(a.nazwa) && !/U-?\d|kobiet/i.test(a.nazwa) && a.rok > naj.rok) naj = { kod: kodN(a.mistrz), rok: a.rok };
  return naj;
}

// ——— rok turnieju ———
/** Rok turnieju na odznace: EURO co 4 lata (2028, 2032…), MŚ (2030, 2034…), ME U-21 w latach nieparzystych, U-19/U-17 co roku.
 *  Eliminacje — najbliższy turniej po meczu (baraże wiosną roku turnieju). */
export function rokTurnieju(repr: ReprRodzaj, data: Date): number | undefined {
  const y = data.getFullYear(), m = data.getMonth(), d = data.getDate();
  // eliminacje kończą się w marcu/czerwcu roku turnieju, turnieje finałowe (MŚ, EURO, IO) — finał do ~20 lipca
  const poFinale = m > 6 || (m === 6 && d > 20);
  const nast = (mod: number, r: number, elim: boolean) => { let x = y; while (((x % mod) + mod) % mod !== r) x++; if (x === y && (elim ? m >= 6 : poFinale)) x += mod; return x; };
  switch (repr) {
    case "eliminacjeME": return nast(4, 0, true);
    case "turniejME": case "turniej": return nast(4, 0, false);
    case "eliminacjeMS": return nast(4, 2, true);
    case "turniejMS": return nast(4, 2, false);
    case "eliminacjeU21": return nast(2, 1, true);
    case "turniejU21": return nast(2, 1, false);
    case "turniejU19": case "turniejU17": return m >= 8 ? y + 1 : y; // ME U-19/U-17: maj–lipiec
    // MŚ U-20: lata nieparzyste, wrzesień–październik (finał ~połowa października); MŚ U-17: co roku, listopad–grudzień
    case "msU20": { let x = y; if (x % 2 === 0 || m > 9) x += x % 2 === 0 ? 1 : 2; return x; }
    case "msU17": return m === 11 && d > 20 ? y + 1 : y;
    case "olimpijski": return nast(4, 0, false);
    default: return undefined;
  }
}

// ——— rozpoznanie ———
/** Rodzaj meczu kadry z kodu generatora reprezentacji (RodzajR) i opisu fazy. */
export function reprZRodzajuR(r: string, faza = "", kat = "A"): ReprRodzaj {
  switch (r) {
    case "LN": return "ligaNarodow";
    case "LN_BARAZ": case "LN_KO": return "ligaNarodowFinaly";
    case "EL_EURO": return "eliminacjeME";
    case "BARAZ": return /MŚ|Świata/i.test(faza) ? "eliminacjeMS" : "eliminacjeME";
    case "EURO": return "turniejME";
    case "EL_MS": return "eliminacjeMS";
    case "MS": return "turniejMS";
    case "EL_U21": case "BARAZ_U21": return "eliminacjeU21";
    case "ME_U21": return "turniejU21";
    case "U19_R2": case "U19_R3": return "eliminacjeU19";
    case "ME_U19": return "turniejU19";
    case "U17_R1": case "U17_R2": return "eliminacjeU17";
    case "ME_U17": return "turniejU17";
    case "MS_U20": return "msU20";
    case "MS_U17": return "msU17";
    default: return kat === "A" && /Narodów/i.test(faza) ? "ligaNarodow" : "towarzyski"; // TOW, SYRENKA, EL_U20 (Elite League — mecze towarzyskie)
  }
}

/** Rodzaj meczu z edycji świata reprezentacji (generatorSwiataReprezentacji: id, def, skrót, konfederacja, kategoria) i fazy meczu. */
export function reprZEdycji(e: { id: string; def?: string; skrot?: string; konf?: string; kat?: string; nazwa?: string }, faza = ""): { repr: ReprRodzaj; skrot?: string; konf?: string } {
  const id = e.id, sk = e.skrot ?? "", uefa = /UEFA/.test(e.konf ?? ""), nazwa = `${e.nazwa ?? ""} ${sk}`;
  if (e.def === "tow" || e.def === "seria" || /towarzysk|FIFA Series|Elite League/i.test(nazwa)) return { repr: "towarzyski" };
  if (/^ln\d/.test(id) && uefa) return { repr: /fina|półfina|ćwierćfina|baraż/i.test(faza) ? "ligaNarodowFinaly" : "ligaNarodow" };
  if (/^eleuro/.test(id)) return { repr: "eliminacjeME" };
  if (/^euro\d/.test(id)) return { repr: "turniejME" };
  // konfederacja strefy → znak eliminacji konfederacji (ui/naszywkiKonfederacji: AFC Asian Qualifiers, Concacaf Qualifiers)
  if (/^(elms|ic)\d/.test(id)) return { repr: "eliminacjeMS", konf: e.konf };
  if (/^ms\d/.test(id) && !/kobiet/i.test(nazwa)) return { repr: "turniejMS" };
  if (/MŚ U-20/.test(sk)) return { repr: "msU20" };
  if (/MŚ U-17/.test(sk)) return { repr: "msU17" };
  if (/el\. ME U-21/i.test(sk)) return { repr: "eliminacjeU21" };
  if (/ME U-21/.test(sk)) return { repr: "turniejU21" };
  if (/el\. ME U-19/i.test(sk)) return { repr: "eliminacjeU19" };
  if (/ME U-19/.test(sk)) return { repr: "turniejU19" };
  if (/el\. ME U-17/i.test(sk)) return { repr: "eliminacjeU17" };
  if (/ME U-17/.test(sk)) return { repr: "turniejU17" };
  if (/^IO|olimp/i.test(sk) || /^io\d/.test(id)) return { repr: "olimpijski" };
  const skrot = sk.replace(/^el\.\s*/i, "").replace(/\s+\d{4,}$/, "").trim() || e.nazwa || "Turniej";
  return { repr: /^el\./i.test(sk) || /^el/.test(id) ? "eliminacjeKontynentalne" : "kontynentalny", skrot, konf: e.konf };
}

/** Rozpoznanie rodzaju z NAZWY meczu (terminarz, puchar.nazwa MeczLive). */
export function reprZNazwy(t: string): ReprRodzaj | null {
  if (/towarzysk|sparing/i.test(t)) return "towarzyski";
  if (/Liga Narodów/i.test(t)) return /ćwierćfina|półfina|fina[łl]|baraż|Final Four/i.test(t) ? "ligaNarodowFinaly" : "ligaNarodow";
  if (/U-?21/i.test(t)) return /elimin|el\.|baraż/i.test(t) ? "eliminacjeU21" : "turniejU21";
  if (/U-?19/i.test(t)) return /elimin|el\.|runda/i.test(t) ? "eliminacjeU19" : "turniejU19";
  if (/U-?17/i.test(t)) return /MŚ|Świata/i.test(t) ? "msU17" : /elimin|el\.|runda/i.test(t) ? "eliminacjeU17" : "turniejU17";
  if (/U-?20/i.test(t)) return /MŚ|Świata/i.test(t) ? "msU20" : "towarzyski";
  if (/elimin|el\.|baraż/i.test(t)) return /MŚ|Świata|Mundial/i.test(t) ? "eliminacjeMS" : "eliminacjeME";
  if (/Mistrzostw(a|ach) Świata|\bMŚ\b|Mundial/i.test(t)) return "turniejMS";
  if (/Mistrzostw(a|ach) Europy|\bEURO\b|\bME\b/i.test(t)) return "turniejME";
  if (/reprezentac/i.test(t)) return "towarzyski";
  return null;
}

// ——— lista rozgrywek kategorii (chipy podglądu strojów) ———
export interface RozgrywkiKadry { klucz: ReprRodzaj; etykieta: string; nazwa: string; skrot?: string; konf?: string }
const R = (klucz: ReprRodzaj, etykieta: string, nazwa: string, skrot?: string, konf?: string): RozgrywkiKadry => ({ klucz, etykieta, nazwa, skrot, konf });
/** Rozgrywki kontynentalne konfederacji spoza UEFA (kadra A, U-20, U-17) — nazwy jak w świecie reprezentacji gry. */
const KONTYNENT: Record<string, { A: [string, string, boolean][]; U20?: string; U17?: string }> = {
  CONMEBOL: { A: [["Copa América", "Copa América", false]], U20: "Sudamericano U-20", U17: "Sudamericano U-17" },
  CAF: { A: [["PNA", "Puchar Narodów Afryki", false], ["PNA", "Eliminacje Pucharu Narodów Afryki", true]], U20: "PNA U-20", U17: "PNA U-17" },
  AFC: { A: [["Puchar Azji", "Puchar Azji", false], ["Puchar Azji", "Eliminacje Pucharu Azji", true]], U20: "PA U-20", U17: "PA U-17" },
  CONCACAF: { A: [["Złoty Puchar", "Złoty Puchar CONCACAF", false], ["LN CONCACAF", "Liga Narodów CONCACAF", false]], U20: "CONCACAF U-20", U17: "CONCACAF U-17" },
  OFC: { A: [["Puchar OFC", "Puchar Narodów OFC", false]] },
};
/** Rozgrywki, w których gra kadra danej kategorii (Polska — generatorReprezentacji/regulaminy.ts; rywale z UEFA — te same formaty;
 *  spoza UEFA — eliminacje MŚ i MŚ swojej konfederacji oraz jej turnieje kontynentalne). */
export function rozgrywkiKadry(kat: string, konf = "UEFA"): RozgrywkiKadry[] {
  // wszystkie rozgrywki świata dla kategorii i konfederacji (wspólny katalog: engine/naszywkiReprezentacji)
  const pelne = rozgrywkiDla(kat, konf).map((x) => R(x.repr, x.etykieta, x.nazwa, x.skrot, x.konf.includes("*") ? undefined : x.konf.find((k) => konf.includes(k)) ?? x.konf[0]));
  if (pelne.length) return pelne;
  const tow = R("towarzyski", "Towarzyski", "Mecz towarzyski");
  const kk = Object.keys(KONTYNENT).find((k) => new RegExp(`(^|[^A-Z])${k}([^A-Z]|$)`).test(konf));
  if (kk && !/UEFA/.test(konf)) {
    const d = KONTYNENT[kk];
    if (kat === "A") return [tow, ...d.A.map(([sk, n, el]) => R(el ? "eliminacjeKontynentalne" : "kontynentalny", el ? `El. ${sk}` : sk, n, sk, kk)),
      R("eliminacjeMS", "El. MŚ", `Eliminacje MŚ (${kk})`, undefined, kk), R("turniejMS", "MŚ", "Mistrzostwa Świata — turniej finałowy", undefined, kk)];
    if (kat === "U20" || kat === "U21") return [tow, ...(d.U20 ? [R("kontynentalny", d.U20, `Mistrzostwa ${kk} U-20`, d.U20, kk)] : []), R("msU20", "MŚ U-20", "Mistrzostwa Świata U-20", undefined, kk)];
    if (kat === "U17") return [tow, ...(d.U17 ? [R("kontynentalny", d.U17, `Mistrzostwa ${kk} U-17`, d.U17, kk)] : []), R("msU17", "MŚ U-17", "Mistrzostwa Świata U-17", undefined, kk)];
    return [R("towarzyski", "Towarzyski", "Mecz lub turniej towarzyski")];
  }
  switch (kat) {
    case "A": return [tow, R("ligaNarodow", "Liga Narodów", "Liga Narodów UEFA — faza ligowa"), R("ligaNarodowFinaly", "LN — finały", "Liga Narodów UEFA — ćwierćfinał / Final Four"),
      R("eliminacjeME", "El. EURO", "Eliminacje Mistrzostw Europy"), R("turniejME", "EURO", "Mistrzostwa Europy — turniej finałowy"),
      R("eliminacjeMS", "El. MŚ", "Eliminacje Mistrzostw Świata"), R("turniejMS", "MŚ", "Mistrzostwa Świata — turniej finałowy")];
    case "U21": case "U23": return [tow, R("eliminacjeU21", "El. ME U-21", "Eliminacje ME U-21"), R("turniejU21", "ME U-21", "ME U-21 — turniej finałowy")];
    case "U20": return [R("towarzyski", "Elite League / tow.", "Elite League U-20 (mecz towarzyski)"), R("msU20", "MŚ U-20", "Mistrzostwa Świata U-20")];
    case "U19": return [tow, R("eliminacjeU19", "El. ME U-19", "Eliminacje ME U-19"), R("turniejU19", "ME U-19", "ME U-19 — turniej finałowy")];
    case "U17": return [tow, R("eliminacjeU17", "El. ME U-17", "Eliminacje ME U-17"), R("turniejU17", "ME U-17", "ME U-17 — turniej finałowy"), R("msU17", "MŚ U-17", "Mistrzostwa Świata U-17")];
    default: return [R("towarzyski", "Towarzyski", "Mecz lub turniej towarzyski")];
  }
}

// ——— kontekst meczu „Obejrzyj” (świat 3D) ———
export interface KontekstReprezentacji {
  repr: ReprRodzaj; kat?: string; rok?: number; skrot?: string; konf?: string; nazwa?: string; kraje: Record<string, string>;
  /** edycja świata reprezentacji (logo edycji na belce transmisji — engine/realizmMeczu/oprawaRozgrywek/reprezentacje.ts) */
  edycja?: { id: string; def?: string; skrot?: string; konf?: string; kat?: string; rok: number; nazwa?: string; gosp?: string[] };
  /** gotowe logo edycji (liczone ze stanu GŁÓWNEJ gry — gospodarze turniejów), gdy świat meczu jest osobny */
  logo?: { uri: string; prop: number };
  /** numer meczu Polski w tej karierze — oprawy kibiców kadry nie powtarzają się (trybunyKibicow/wzoryKadry) */
  nrOpraw?: number;
}
const KONTEKST = new WeakMap<object, KontekstReprezentacji>();
/** Świat meczu 3D, w którym kluby zastąpiono reprezentacjami: kraje = { klubId: kod FIFA }. */
export function ustawKontekstReprezentacji(s: object, k: KontekstReprezentacji): void { KONTEKST.set(s, k); }
export function kontekstReprezentacji(s: object): KontekstReprezentacji | undefined { return KONTEKST.get(s); }

// ——— zestaw naszywek ———
const NAZWY: Record<ReprRodzaj, string> = {
  towarzyski: "Mecz towarzyski", ligaNarodow: "Liga Narodów UEFA", ligaNarodowFinaly: "Liga Narodów UEFA — finały", eliminacjeME: "Eliminacje EURO", turniejME: "EURO — turniej finałowy", turniej: "EURO — turniej finałowy",
  eliminacjeMS: "Eliminacje MŚ", turniejMS: "Mistrzostwa Świata", eliminacjeU21: "Eliminacje ME U-21", turniejU21: "ME U-21", eliminacjeU19: "Eliminacje ME U-19", turniejU19: "ME U-19",
  eliminacjeU17: "Eliminacje ME U-17", turniejU17: "ME U-17", msU20: "MŚ U-20", msU17: "MŚ U-17", kontynentalny: "Turniej kontynentalny", eliminacjeKontynentalne: "Eliminacje turnieju kontynentalnego", olimpijski: "Turniej olimpijski",
};
export const nazwaReprRodzaju = (r: ReprRodzaj) => NAZWY[r];
const WZOR: Partial<Record<ReprRodzaj, import("./typy").WzorOdznaki>> = {
  ligaNarodow: "ln", ligaNarodowFinaly: "lnFinaly", eliminacjeME: "elEuro", turniejME: "euro", turniej: "euro", eliminacjeMS: "elMs", turniejMS: "ms",
  // młodzieżowe UEFA: odznaka TYLKO w turnieju finałowym (ME U-21 2025–27 art. 37 „Badges in the final tournament”, ME U-19 2026/27
  // art. 39.01/39.03: „none of the badges may be used in the qualifying competition”) — eliminacje bez odznaki rozgrywek
  turniejU21: "u21", turniejU19: "u19", turniejU17: "u17", msU20: "msU20", msU17: "msU17",
  kontynentalny: "kontynentalny", eliminacjeKontynentalne: "elKontynentalny", olimpijski: "olimpijski",
};
const UEFA_REPR = new Set<ReprRodzaj>(["ligaNarodow", "ligaNarodowFinaly", "eliminacjeME", "turniejME", "turniej", "eliminacjeMS", "turniejU21"]);
/** Eliminacje młodzieżowe UEFA — bez odznak (regulaminy ME U-21/U-19/U-17: odznaki tylko w turnieju finałowym). */
const ELIM_MLODZIEZOWE = new Set<ReprRodzaj>(["eliminacjeU21", "eliminacjeU19", "eliminacjeU17"]);

/** Kampania UEFA na lewym rękawie: RESPECT; październikowe tygodnie akcji przeciw rasizmowi (sieć FARE) — NO TO RACISM;
 *  sezony do 2020 — #EQUALGAME (kampania UEFA 2017–2021). */
export function kampaniaUefa(data: Date | undefined, sezon: number): string {
  if (sezon < 2021) return "#EQUALGAME";
  if (data && data.getMonth() === 9 && data.getDate() >= 8 && data.getDate() <= 31) return "NO TO RACISM";
  return "RESPECT";
}

export function naszywkiReprezentacji(s: StanRepr, r: Rozgrywki, o: { data?: Date } = {}): { naszywki: Naszywka[]; brak?: string } {
  const out: Naszywka[] = [];
  const repr: ReprRodzaj = r.repr ?? "towarzyski";
  const kat = r.kat ?? "A", kraj = r.kraj ? kodN(r.kraj) : undefined;
  const data = o.data ?? new Date(r.sezon, 9, 1);
  const wzor = WZOR[repr];
  let brak: string | undefined;
  if (!wzor) brak = ELIM_MLODZIEZOWE.has(repr)
    ? "Eliminacje młodzieżowych ME — bez odznaki rozgrywek i kampanii (UEFA wydaje odznaki tylko na turniej finałowy); reklam na strojach reprezentacji nie ma."
    : "Mecz towarzyski — bez odznaki rozgrywek (UEFA/FIFA dostarczają odznaki tylko na swoje rozgrywki); reklam na strojach reprezentacji nie ma.";
  else {
    const rok = r.rok ?? rokTurnieju(repr, data);
    const ln = repr === "ligaNarodow" || repr === "ligaNarodowFinaly";
    const obr = ln && kat === "A" && kraj && obroncaLigiNarodow(s).kod === kraj ? obroncaLigiNarodow(s) : null;
    out.push({
      id: `repr:${wzor}${r.skrot ? `:${r.skrot}` : ""}${obr ? ":obronca" : ""}`, nazwa: obr ? `Odznaka obrońcy tytułu — ${NAZWY[repr]} (zwycięzca ${obr.rok})` : `Odznaka rozgrywek — ${r.skrot ? `${repr === "eliminacjeKontynentalne" ? "eliminacje " : ""}${r.skrot}` : NAZWY[repr]}${rok ? ` ${rok}` : ""}`,
      emblemat: { typ: "odznaka", wzor, rok: obr ? obr.rok : rok, wariant: obr ? "obronca" : undefined, podpis: r.skrot, konf: r.konf },
      miejsce: "rekawPrawy", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: obr ? "V" : UEFA_REPR.has(repr) && (!r.konf || /UEFA/.test(r.konf)) ? "V" : "gra",
      zrodla: obr ? [zrodlo("unlArt55")] : UEFA_REPR.has(repr) ? [zrodlo("uefaEq2026"), zrodlo("uefaArt37")] : repr.startsWith("turniejU") || repr.startsWith("eliminacjeU") ? [zrodlo("uefaU19Art39")] : [zrodlo("fifaEq2021")],
      uwaga: "prawy rękaw, środek strefy wolnej, ≤50 cm²; wzór odznaki — własny gry (logotypy rozgrywek chronione)",
    });
    // odznaki zwycięzców (UEFA Equipment Regulations 2026 art. 39, kadra A): mistrz Europy — w el. MŚ, el. i turnieju EURO oraz
    // w Lidze Narodów; zwycięzca Ligi Narodów — w el. MŚ i el./turnieju EURO (w samej LN nosi odznakę obrońcy zamiast zwykłej).
    // Miejsce — pod odznaką rozgrywek na prawym rękawie (artykuł nie wskazuje miejsca; konwencja gry).
    if (kat === "A" && kraj && (!r.konf || /UEFA/.test(r.konf))) {
      const me = mistrzEuropy(s), lnm = obroncaLigiNarodow(s);
      const euroOk = ["eliminacjeMS", "eliminacjeME", "turniejME", "turniej", "ligaNarodow", "ligaNarodowFinaly"].includes(repr);
      if (euroOk && me.kod === kraj) out.push({ id: "repr:zwyciezcaEuro", nazwa: `Odznaka zwycięzcy EURO ${me.rok}`, emblemat: { typ: "odznaka", wzor: "zwyciezcaEuro", rok: me.rok }, miejsce: "rekawPrawyPod", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026")], uwaga: "art. 39.01 — obowiązkowa do kolejnego turnieju; miejsce: pod odznaką rozgrywek (konwencja gry)" });
      if (["eliminacjeMS", "eliminacjeME", "turniejME", "turniej"].includes(repr) && lnm.kod === kraj) out.push({ id: "repr:zwyciezcaLn", nazwa: `Odznaka zwycięzcy Ligi Narodów ${lnm.rok}`, emblemat: { typ: "odznaka", wzor: "ln", wariant: "obronca", rok: lnm.rok }, miejsce: "rekawPrawyPod", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026")], uwaga: "art. 39.03 — w el. MŚ i el./turnieju EURO po zwycięstwie w LN" });
    }
    // kampania na lewym rękawie: rozgrywki UEFA kadry A i U-21 (EURO — art. 59); FIFA — kampanie na opaskach i banerach, nie na rękawie
    if (UEFA_REPR.has(repr) && (!r.konf || /UEFA/.test(r.konf))) {
      const t = kampaniaUefa(o.data, r.sezon);
      out.push({ id: `repr:kampania:${t}`, nazwa: `Odznaka kampanii UEFA (${t})`, emblemat: { typ: "tekst", tekst: t, tlo: "#ffffff", kolor: "#0b1d4f" }, miejsce: "rekawLewy", maxCm2: 30, styl: { obwodka: "#0b1d4f", promien: 2 }, pewnosc: t === "RESPECT" ? "V" : "V2", zrodla: [zrodlo("euroArt59"), zrodlo("uefaEq2026")], uwaga: "lewy rękaw, strefa wolna" });
    }
  }
  // gwiazdki mistrza świata nad herbem (wszystkie kategorie męskie — herb federacji)
  const gw = gwiazdkiMistrza(kraj, s);
  if (gw > 0) out.push({ id: `repr:gwiazdki:${gw}`, nazwa: `Gwiazdki mistrza świata nad herbem (${gw})`, emblemat: { typ: "odznaka", wzor: "gwiazdki", liczba: gw }, miejsce: "piersNadHerbem", styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V", zrodla: [zrodlo("fifaEq2021"), zrodlo("uefaDomestic33")], uwaga: "gwiazdki za tytuły MŚ nad emblematem federacji" });
  // złota odznaka mistrza świata — tylko pierwsza drużyna (kadra A), we wszystkich meczach do finału następnych MŚ
  const ms = mistrzSwiata(s);
  if (kraj && kat === "A" && ms.kod === kraj) out.push({ id: "repr:mistrzSwiata", nazwa: `Złota odznaka mistrza świata ${ms.rok}`, emblemat: { typ: "odznaka", wzor: "mistrzSwiata", rok: ms.rok }, miejsce: "piersNadHerbem", maxCm2: 40, styl: { obwodka: "transparent", promien: 0, zlota: true }, pewnosc: "V2", zrodla: [zrodlo("fifaChampionsBadge")], uwaga: "od dnia tytułu do finału kolejnych MŚ; tylko pierwsza drużyna" });
  // okolicznościowa: mecz towarzyski w tygodniu 11 listopada — biało-czerwona naszywka (tylko Polska; zwyczaj, za zgodą)
  if (repr === "towarzyski" && kraj === "POL" && o.data && o.data.getMonth() === 10 && o.data.getDate() >= 7 && o.data.getDate() <= 18)
    out.push({ id: "repr:11listopada", nazwa: "Narodowe Święto Niepodległości (mecz towarzyski)", emblemat: { typ: "tekst", tekst: "11.11", tlo: "#ffffff", kolor: "#d4213d" }, miejsce: "piersNadHerbem", maxCm2: 12, styl: { obwodka: "#d4213d", promien: 2 }, pewnosc: "gra", zrodla: [zrodlo("fifaEq2021")], uwaga: "okolicznościowa naszywka w meczu towarzyskim — konwencja gry" });
  // klucze edycji (rok, gospodarze), naszywka meczu towarzyskiego, kampania FIFA — engine/naszywkiReprezentacji
  return uzupelnijNaszywkiReprezentacji(s, r, { naszywki: out, brak }, o.data);
}
