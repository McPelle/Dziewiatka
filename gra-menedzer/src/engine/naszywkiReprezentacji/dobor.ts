// DOBÓR: mecz reprezentacji (Rozgrywki z generatora naszywek) → wpis katalogu, edycja i komplet naszywek na rękawy. Wołane z
// generatorNaszywek/reprezentacje.ts (hak `uzupelnijNaszywkiReprezentacji`) — jedno miejsce dla wszystkich reprezentacji
// (Polska A → U-15, rywale, świat 3D, wszystkie konfederacje).
//  • każda odznaka rozgrywek dostaje klucz katalogu, rok edycji i gospodarzy (obraz: obrazEdycji);
//  • mecz towarzyski — bez odznaki rozgrywek (#1162 C, regulaminy UEFA/FIFA); FIFA Series — odznaka FIFA Series;
//  • rozgrywki FIFA (MŚ, el. MŚ poza UEFA, MŚ U-20/U-17, MŚ kobiet) — kampania FIFA na lewym rękawie;
//  • rozgrywki spoza listy (nowy turniej w danych) — odznaka organizatora z nazwą (nigdy brak).
import type { Emblemat, Naszywka, Rozgrywki } from "../generatorNaszywek/typy";
import { KATALOG, PO_KLUCZU, katR, type RozgrywkaR } from "./katalog";
import { gospodarzeR, rokEdycji } from "./edycja";
import { zrodlo } from "../generatorNaszywek/zrodla";
import { PO_KODZIE } from "../generatorSwiataReprezentacji/kraje";

type Odznaka = Extract<Emblemat, { typ: "odznaka" }>;
const KONT = KATALOG.filter((r) => r.skrot && !r.dysc && (r.repr === "kontynentalny" || r.repr === "eliminacjeKontynentalne" || r.repr === "towarzyski"));
const KONF_ZAPAS: Record<string, [string, string, string]> = {
  CONMEBOL: ["#0d2240", "#d4af37", "#c8102e"], CAF: ["#00733b", "#f2b705", "#c8102e"], AFC: ["#0a3d91", "#c8a24a", "#e4002b"],
  CONCACAF: ["#111111", "#c99a2e", "#00a3e0"], OFC: ["#0b4f6c", "#00a3ad", "#f5b335"], UEFA: ["#0b1d4f", "#c0c6d0", "#13a3e0"], FIFA: ["#326295", "#d4af37", "#0d1b2a"],
};
/** Wpis zastępczy dla rozgrywek spoza katalogu (nowe w danych) — styl organizatora, nazwa z danych. */
export function wpisZastepczy(skrot: string, konf = "FIFA", el = false): RozgrywkaR {
  const k = Object.keys(KONF_ZAPAS).find((x) => konf.includes(x)) ?? "FIFA";
  return { klucz: `inne:${k}:${el ? "el:" : ""}${skrot}`, nazwa: skrot, etykieta: skrot, org: k as RozgrywkaR["org"], konf: [k], kat: ["A"], typ: el ? "eliminacje" : "turniej", repr: el ? "eliminacjeKontynentalne" : "kontynentalny", skrot, styl: el ? "konfEl" : "konf", napis: el ? [skrot.toUpperCase(), "QUALIFIERS"] : [skrot.toUpperCase()], barwy: KONF_ZAPAS[k], znak: "czara" };
}
const DYN = new Map<string, RozgrywkaR>();
export const wpis = (klucz: string): RozgrywkaR | undefined => PO_KLUCZU[klucz] ?? DYN.get(klucz);

/** Wpis katalogu dla meczu (rodzaj, skrót, konfederacja, kategoria). */
export function wpisDlaRozgrywek(r0: Partial<Pick<Rozgrywki, "repr" | "skrot" | "konf" | "kat" | "nazwa" | "kraj">>, wariant?: string): RozgrywkaR {
  // konfederacja z danych meczu, a gdy jej brak — z federacji drużyny (eliminacje MŚ: strefa drużyny)
  const r = { ...r0, konf: r0.konf ?? (r0.kraj ? PO_KODZIE[r0.kraj === "FRG" ? "GER" : r0.kraj]?.konf : undefined) };
  const repr = r.repr ?? "towarzyski", sk = (r.skrot ?? "").trim(), uefa = !r.konf || /UEFA/.test(r.konf) && !/CONMEBOL/.test(r.konf);
  switch (repr) {
    case "towarzyski": return /FIFA Series/i.test(`${sk} ${r.nazwa ?? ""}`) ? PO_KLUCZU["fifa:seria"] : PO_KLUCZU["fifa:tow"];
    case "ligaNarodow": return PO_KLUCZU[wariant === "obronca" ? "uefa:lnO" : "uefa:ln"];
    case "ligaNarodowFinaly": return PO_KLUCZU["uefa:lnF"]; // obrońca w finałach: złota odznaka z wstęgą FINALS · HOLDER (wariant)
    case "eliminacjeME": return PO_KLUCZU["uefa:eq"];
    case "turniejME": case "turniej": return PO_KLUCZU["uefa:euro"];
    case "eliminacjeMS": return /interkont|międzykont/i.test(`${sk} ${r.nazwa ?? ""}`) ? PO_KLUCZU["fifa:ic"] : uefa ? PO_KLUCZU["uefa:eqMs"] : PO_KLUCZU["fifa:elMs"];
    case "turniejMS": return katR(r.kat) === "K" ? PO_KLUCZU["fifa:msK"] : PO_KLUCZU["fifa:ms"];
    case "eliminacjeU21": return PO_KLUCZU["uefa:elU21"];
    case "turniejU21": return PO_KLUCZU["uefa:u21"];
    case "eliminacjeU19": return PO_KLUCZU["uefa:elU19"];
    case "turniejU19": return PO_KLUCZU["uefa:u19"];
    case "eliminacjeU17": return PO_KLUCZU["uefa:elU17"];
    case "turniejU17": return PO_KLUCZU["uefa:u17"];
    case "msU20": return PO_KLUCZU["fifa:msU20"];
    case "msU17": return PO_KLUCZU["fifa:msU17"];
    case "olimpijski": return PO_KLUCZU["mkol:io"];
    default: {
      const el = repr === "eliminacjeKontynentalne";
      const norm = (x: string) => x.toLowerCase().replace(/^el\.\s*/, "").replace(/\s+\d{4,}$/, "").trim();
      const s = norm(sk);
      const hit = KONT.filter((w) => w.repr === (el ? "eliminacjeKontynentalne" : "kontynentalny")).sort((a, b) => (b.skrot!.length - a.skrot!.length))
        .find((w) => s === norm(w.skrot!) || s.startsWith(norm(w.skrot!)));
      if (hit) return hit;
      if (/kobiet/i.test(sk)) return PO_KLUCZU["fifa:msK"];
      const z = wpisZastepczy(sk || r.nazwa || "Turniej", r.konf, el); DYN.set(z.klucz, z); return z;
    }
  }
}

const WZOR_KLUCZ: Partial<Record<Odznaka["wzor"], string>> = { mistrzSwiata: "fifa:mistrz", zwyciezcaEuro: "uefa:zwyciezcaEuro" };
const ODZNAKI_REPR = new Set<Odznaka["wzor"]>(["ln", "lnFinaly", "elEuro", "euro", "elMs", "ms", "elU21", "u21", "elU19", "u19", "elU17", "u17", "msU20", "msU17", "kontynentalny", "elKontynentalny", "olimpijski", "mistrzSwiata", "zwyciezcaEuro"]);
export const KAMPANIE_TEKST: Record<string, string> = { RESPECT: "kampania:RESPECT", "NO TO RACISM": "kampania:NO TO RACISM", "#EQUALGAME": "kampania:#EQUALGAME", "FOOTBALL UNITES THE WORLD": "kampania:FUTW", "11.11": "kampania:11.11" };
const FIFA_KAMPANIA = new Set(["fifa:ms", "fifa:elMs", "fifa:ic", "fifa:msU20", "fifa:msU17", "fifa:msK"]);

type StanLuzny = object;
/** Hak generatora naszywek: komplet naszywek reprezentacji z kluczami edycji (rok, gospodarze), naszywką meczu towarzyskiego
 *  i kampanią FIFA. Nie usuwa niczego z listy wejściowej. */
export function uzupelnijNaszywkiReprezentacji(s: StanLuzny, r: Rozgrywki, w: { naszywki: Naszywka[]; brak?: string }, data?: Date): { naszywki: Naszywka[]; brak?: string } {
  const out = [...w.naszywki]; let brak = w.brak;
  const dzien = data ?? new Date(r.sezon, 9, 1);
  for (let i = 0; i < out.length; i++) {
    const n = out[i], e = n.emblemat;
    if (e.typ !== "odznaka" || !ODZNAKI_REPR.has(e.wzor) || (e as { klucz?: string }).klucz) continue;
    // odznaka innych rozgrywek niż mecz (np. zwycięzca LN pod odznaką el. MŚ) — wpis z wzoru odznaki, nie z meczu
    const inna = (e.wzor === "ln" || e.wzor === "lnFinaly") && r.repr !== "ligaNarodow" && r.repr !== "ligaNarodowFinaly";
    const wp = WZOR_KLUCZ[e.wzor] ? PO_KLUCZU[WZOR_KLUCZ[e.wzor]!] : inna ? wpisDlaRozgrywek({ repr: "ligaNarodow" }, e.wariant) : wpisDlaRozgrywek(r, e.wariant);
    const rok = e.rok ?? (inna ? undefined : r.rok) ?? rokEdycji(wp.cykl, dzien, wp.typ === "eliminacje");
    const gosp = WZOR_KLUCZ[e.wzor] ? [] : gospodarzeR(wp, rok, s as never);
    out[i] = { ...n, emblemat: { ...e, rok, klucz: wp.klucz, gosp, kat: katR(r.kat) } as Odznaka };
  }
  const prawy = out.some((n) => n.miejsce === "rekawPrawy");
  const wp = wpisDlaRozgrywek(r);
  // mecz towarzyski: BEZ odznaki rozgrywek (#1162 C — UEFA i FIFA wydają odznaki tylko na swoje rozgrywki; regulaminy LN 2026/27
  // art. 38, EURO 2026–28 art. 42, UEFA Equipment Regulations 2026 art. 37.01 „only when provided by the UEFA administration”).
  // Wyjątek: FIFA Series — turniej FIFA z własną odznaką na rękawie.
  if (!prawy && wp.klucz === "fifa:seria") {
    out.unshift({ id: `repr:${wp.klucz}`, nazwa: "Odznaka FIFA Series",
      emblemat: { typ: "odznaka", wzor: "kontynentalny", podpis: wp.skrot ?? wp.etykieta, konf: "FIFA", rok: r.rok, klucz: wp.klucz, gosp: [], kat: katR(r.kat) } as Odznaka,
      miejsce: "rekawPrawy", maxCm2: 50, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: [zrodlo("fifaEq2021")], uwaga: "prawy rękaw; FIFA Series — odznaka turnieju FIFA" });
    brak = undefined;
  }
  // rozgrywki FIFA poza strefą UEFA: kampanie UEFA (RESPECT…) nie obowiązują — na lewym rękawie kampania FIFA
  if (FIFA_KAMPANIA.has(wp.klucz) && wp.klucz !== "fifa:ms") for (let i = out.length - 1; i >= 0; i--) if (out[i].id.startsWith("repr:kampania:") && out[i].id !== "repr:kampania:FUTW") out.splice(i, 1);
  if (FIFA_KAMPANIA.has(wp.klucz) && !out.some((n) => n.miejsce === "rekawLewy"))
    out.push({ id: "repr:kampania:FUTW", nazwa: "Odznaka kampanii FIFA „Football Unites the World”", emblemat: { typ: "tekst", tekst: "FOOTBALL UNITES THE WORLD", tlo: "#1d4fa0", kolor: "#ffffff" }, miejsce: "rekawLewy", maxCm2: 30, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: [zrodlo("fifaEq2021")], uwaga: "lewy rękaw w rozgrywkach FIFA (el. MŚ 2026 poza UEFA, MŚ 2026)" });
  return { naszywki: out, brak };
}
