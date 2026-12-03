// Generator naszywek rozgrywek: dla KAŻDEGO meczu i KAŻDEGO zawodnika (także bramkarza) — zestaw naszywek na koszulce
// zależny od rozgrywek TEGO meczu (liga klubu w bieżącym sezonie, STS PP, PP ZPN, Superpuchar, LM/LE/LK od eliminacji,
// reprezentacja, sparing). Kolejność i miejsca wg regulaminów (README: tabela rozgrywka → naszywka → źródło).
// Integracja z brandingiem lig (sponsor tytularny: śliniak, pole pod naszywką w 1. Lidze) i smaczkami (mistrz, jubileusz).
import type { StanGry } from "../types";
import { naszywkiSponsoraLigi } from "../generatorBrandinguLig/sponsorLigi";
import { naszywkiOkolicznosciowe } from "../generatorBrandinguLig/smaczki";
import { rozgrywkiMeczu } from "./rozgrywki";
import type { MeczOpis, Naszywka, NaszywkiMeczu, Rozgrywki, WersjaStroju } from "./typy";
import { zrodlo } from "./zrodla";

export type StanNaszywek = Pick<StanGry, "ligi" | "kluby" | "sezon"> & { trofeaKlubow?: StanGry["trofeaKlubow"] };
export interface OpcjeNaszywek { /** zawodnik niepełnoletni (bez logotypu sponsora tytularnego-bukmachera) */ niepelnoletni?: boolean; /** data meczu (okolicznościowe) */ data?: Date; /** obrońca tytułu UEFA (odznaka titleholder) */ obroncaUefa?: boolean }

const BETCLIC = { obwodka: "#9d0f1b", promien: 0.5 };

/** Naszywka ligi na prawym rękawie dla szczebla (1–4: centralne; 5+: emblemat ZPN/podokręgu). */
function naszywkaLigowa(r: Rozgrywki): Naszywka | null {
  const p = r.poziom;
  if (p === 1) return { id: "ekstraklasa", nazwa: "Naszywka PKO BP Ekstraklasy", emblemat: { typ: "zasob", klucz: "ekstraklasaZnak" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#0e1d45", obwodka: "#c3c8d0", promien: 1.6 }, pewnosc: "V2", zrodla: [zrodlo("wikiEkstra"), zrodlo("regEkstra2627")], uwaga: "Regulamin Strojów Meczowych Ekstraklasy S.A. (zał. 2) niepubliczny — miejsce i wymiar jak w ligach PZPN (81 cm²)" };
  if (p >= 2 && p <= 4) { const k = p === 2 ? "l1" : p === 3 ? "l2" : "l3"; return { id: k, nazwa: `Naszywka Betclic ${p - 1}. Ligi`, emblemat: { typ: "zasob", klucz: k }, miejsce: "rekawPrawy", maxCm2: 81, styl: BETCLIC, pewnosc: "V", zrodla: [zrodlo("pmBetclic2526")], uwaga: "zewnętrzna część prawego rękawka, ≤81 cm² (np. 90×90 mm); termotransfer dostarcza PZPN/PLP" }; }
  if (!r.nazwaLigi) return null;
  return { id: `zpn:${r.nazwaLigi}`, nazwa: `Emblemat rozgrywek ZPN — ${r.nazwa}`, emblemat: { typ: "liga", nazwaLigi: r.nazwaLigi, poziom: p }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#ffffff", obwodka: "#1d3d8f", promien: 1.2 }, pewnosc: "gra", zrodla: [zrodlo("ix140")], uwaga: "W realu ligi ZPN (IV liga → klasa C) nie mają obowiązkowej naszywki (IX/140 nie reguluje) — gra naszywa oryginalny emblemat ligi/podokręgu albo herb ZPN województwa (konwencja gry)" };
}

/** Pełny zestaw naszywek meczu dla klubu. */
export function naszywkiDlaRozgrywek(s: StanNaszywek, r: Rozgrywki, klubId: string, o: OpcjeNaszywek = {}): NaszywkiMeczu {
  const out: Naszywka[] = []; let brak: string | undefined; let wersja: WersjaStroju = "ligowa";
  switch (r.rodzaj) {
    case "liga": case "baraz": {
      const n = naszywkaLigowa(r); if (n) out.push(n);
      out.push(...naszywkiSponsoraLigi(r, o).naszywki);
      break;
    }
    case "pucharPolski": {
      wersja = "pucharowa";
      const z = [zrodlo("pp1213"), zrodlo("regPP2627")];
      out.push({ id: "pp:P", nazwa: "STS Puchar Polski (prawy rękaw)", emblemat: { typ: "zasob", klucz: "pucharpolski" }, miejsce: "rekawPrawy", maxCm2: 49, styl: { tlo: "#ffffff", obwodka: "#b01c2e", promien: 1 }, pewnosc: "V2", zrodla: z, uwaga: "logotyp PP na OBU rękawkach, 7×7 cm, w połowie wysokości rękawa (dokument 2012/13; podręcznik 2026/27 niepubliczny)" });
      out.push({ id: "pp:L", nazwa: "STS Puchar Polski (lewy rękaw)", emblemat: { typ: "zasob", klucz: "pucharpolski" }, miejsce: "rekawLewy", maxCm2: 49, styl: { tlo: "#ffffff", obwodka: "#b01c2e", promien: 1 }, pewnosc: "V2", zrodla: z });
      break;
    }
    case "pucharZPN": {
      wersja = "pucharowa";
      if (r.nazwaLigi) out.push({ id: `ppzpn:${r.nazwaLigi}`, nazwa: `Emblemat PP ZPN — ${r.nazwa}`, emblemat: { typ: "liga", nazwaLigi: /warmi|WMZPN/i.test(r.nazwaLigi) ? "Puchar Polski WMZPN" : r.nazwaLigi, poziom: r.poziom, zpn: true }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#ffffff", obwodka: "#1d3d8f", promien: 1.2 }, pewnosc: "gra", zrodla: [zrodlo("ix140")], uwaga: "PP na szczeblu ZPN/podokręgu: brak obowiązku naszywki — gra naszywa znak związku (WMZPN: logo WPP)" });
      break;
    }
    case "superpuchar": {
      wersja = "pucharowa";
      out.push({ id: "superpuchar", nazwa: "Superpuchar Polski", emblemat: { typ: "zasob", klucz: "superpuchar" }, miejsce: "rekawPrawy", maxCm2: 81, styl: { tlo: "#ffffff", obwodka: "#b01c2e", promien: 1 }, pewnosc: "NV", zrodla: [zrodlo("regPP2627")], uwaga: "mecz PZPN (mistrz vs zdobywca PP) — regulamin marketingowy niepubliczny; gra naszywa logo Superpucharu" });
      break;
    }
    case "superpucharZPN": wersja = "pucharowa"; brak = "Regionalne superpuchary ZPN — bez naszywek (brak przepisów)."; break;
    case "uefa": {
      wersja = "uefa";
      const k = r.uefa === "LE" ? "le" : r.uefa === "LK" ? "lk" : "lm";
      const nazwa = { LM: "Liga Mistrzów (starball)", LE: "Liga Europy", LK: "Liga Konferencji" }[r.uefa ?? "LM"];
      out.push({ id: `uefa:${k}${o.obroncaUefa ? ":obronca" : ""}`, nazwa: `Odznaka ${o.obroncaUefa ? "obrońcy trofeum — " : ""}${nazwa}`, emblemat: { typ: "zasob", klucz: k }, miejsce: "rekawPrawy", maxCm2: 50, styl: { tlo: k === "lm" ? "#0b1d4f" : k === "le" ? "#2a2a2a" : "#ffffff", obwodka: k === "lk" ? "#2bb24c" : "#c0c6d0", promien: 4 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026"), zrodlo("uefaArt37")], uwaga: `wyśrodkowana w strefie wolnej prawego rękawa, ≤50 cm² (art. 37.01)${r.fazaUefa === "eliminacje" || r.fazaUefa === "playoff" ? "; od eliminacji (gdy UEFA dostarczy)" : ""}` });
      if (r.fazaUefa !== "eliminacje" && r.fazaUefa !== "playoff")
        out.push({ id: "uefa:kampania", nazwa: "Odznaka kampanii UEFA (RESPECT)", emblemat: { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" }, miejsce: "rekawPrawyPod", maxCm2: 30, styl: { obwodka: "#0b1d4f", promien: 2 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026")], uwaga: "pod odznaką rozgrywek na prawym rękawie, gdy UEFA dostarczy (art. 36.01b)" });
      break;
    }
    case "reprezentacja": {
      wersja = "reprezentacja";
      if (r.repr === "towarzyski") { brak = "Mecz towarzyski reprezentacji — bez odznak rozgrywek; reklamy na stroju zakazane (UEFA art. 26.02)."; break; }
      const t = r.repr === "ligaNarodow" ? "LIGA NARODÓW" : r.repr === "eliminacjeMS" ? "EL. MŚ" : r.repr === "eliminacjeME" ? "EL. ME" : "TURNIEJ";
      out.push({ id: `repr:${r.repr}`, nazwa: `Odznaka rozgrywek reprezentacji (${t})`, emblemat: { typ: "tekst", tekst: t, tlo: "#0b1d4f", kolor: "#ffffff" }, miejsce: "rekawPrawy", maxCm2: 50, styl: { obwodka: "#c0c6d0", promien: 4 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026")], uwaga: "reprezentacje: oba rękawy tylko odznaki UEFA (art. 8.04c-i); logo rozgrywek chronione — naszywka tekstowa" });
      out.push({ id: "repr:kampania", nazwa: "Odznaka kampanii UEFA (lewy rękaw)", emblemat: { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" }, miejsce: "rekawLewy", maxCm2: 30, styl: { obwodka: "#0b1d4f", promien: 2 }, pewnosc: "V", zrodla: [zrodlo("uefaEq2026")], uwaga: "art. 36.01a" });
      break;
    }
    case "sparing": wersja = "sparingowa"; brak = "Sparing: naszywki rozgrywek obowiązują tylko w meczach danych rozgrywek (Podręcznik PZPN art. 3 ust. 2) — strój bez naszywki."; break;
  }
  // smaczki: mistrz Polski (złota naszywka ZAMIAST zwykłej), jubileusz, 11 listopada
  for (const n of naszywkiOkolicznosciowe(s, r, klubId, o.data)) {
    if (n.id === "mistrz") { const i = out.findIndex((x) => x.id === "ekstraklasa"); if (i >= 0) out[i] = n; else out.unshift(n); }
    else out.push(n);
  }
  const jedno = deduplikujNaszywki(out);
  if (!jedno.length && !brak) brak = r.poziom >= 5 ? "Brak emblematu rozgrywek w zasobach gry." : "Brak naszywki.";
  return { rozgrywki: r, wersja, naszywki: jedno, brak, klucz: [r.rodzaj, ...jedno.map((n) => n.id)].join("|") };
}

/** Pojemność miejsc na koszulce: każde miejsce przyjmuje najwyżej tyle elementów (rękawy, śliniak, plecy — jeden; nad herbem
 *  — dwa różne znaki, np. jubileusz i 11.11). */
export const POJEMNOSC_MIEJSC: Record<Naszywka["miejsce"], number> = { rekawPrawy: 1, rekawPrawyPod: 1, rekawLewy: 1, sliniak: 1, plecyNadNazwiskiem: 1, piersNadHerbem: 2 };
/** Klucz obrazu naszywki (ten sam znak = duplikat, nawet pod innym id). */
export function kluczObrazuNaszywki(n: Pick<Naszywka, "emblemat">): string {
  const e = n.emblemat; return e.typ === "zasob" ? `z:${e.klucz}` : e.typ === "liga" ? `l:${e.nazwaLigi}` : e.typ === "sponsor" ? `s:${e.nazwa}` : `t:${e.tekst}`;
}
/** JEDNO miejsce deduplikacji naszywek w całej grze: pierwszy element wygrywa; to samo id nigdy dwa razy; w każdym miejscu
 *  najwyżej POJEMNOSC_MIEJSC; ten sam znak nie może się powtórzyć na tym samym rękawie (prawy + pod nim) ani na piersi.
 *  Jedyny wyjątek regulaminowy: logo STS Pucharu Polski na OBU rękawach (prawy i lewy to dwa różne miejsca). */
export function deduplikujNaszywki(lista: Naszywka[]): Naszywka[] {
  const ids = new Set<string>(), ile = new Map<string, number>(), znakiStrefy = new Map<string, Set<string>>();
  const strefa = (m: Naszywka["miejsce"]) => (m === "rekawPrawy" || m === "rekawPrawyPod" ? "rekawPrawy" : m);
  const out: Naszywka[] = [];
  for (const n of lista) {
    if (ids.has(n.id)) continue;
    const zajete = ile.get(n.miejsce) ?? 0; if (zajete >= (POJEMNOSC_MIEJSC[n.miejsce] ?? 1)) continue;
    const st = strefa(n.miejsce), zn = kluczObrazuNaszywki(n), zbior = znakiStrefy.get(st) ?? new Set<string>();
    if (zbior.has(zn)) continue;
    ids.add(n.id); ile.set(n.miejsce, zajete + 1); zbior.add(zn); znakiStrefy.set(st, zbior); out.push(n);
  }
  return out;
}

/** API dla meczu (MeczLive, nazwa rozgrywek albo opis jawny) — naszywki klubu `klubId` w TYM meczu. */
export function naszywkaMeczu(s: StanNaszywek, mecz: MeczOpis, klubId: string, o: OpcjeNaszywek = {}): NaszywkiMeczu {
  return naszywkiDlaRozgrywek(s, rozgrywkiMeczu(s, mecz, klubId), klubId, o);
}

/** Naszywka główna (prawy rękaw) — skrót dla list i podglądów. */
export function naszywkaRekawa(nm: NaszywkiMeczu): Naszywka | undefined { return nm.naszywki.find((n) => n.miejsce === "rekawPrawy"); }
