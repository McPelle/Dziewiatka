// Naszywki rozgrywek KONFEDERACJI SPOZA UEFA (#1162 D): CONMEBOL, CONCACAF, CAF, AFC, OFC — prawdziwe znaki z oficjalnych stron
// konfederacji (assets/naszywki/konf_*.png; przygotowanie: scripts/naszywki/konfederacje_przygotuj.py; źródła, licencje i zasady
// noszenia: scripts/naszywki/ZRODLA_KONFEDERACJE.md — NIE w UI). Wzór API jak odznakiOficjalne.ts (#1161/1.2): obraz { uri, prop }
// albo null — null znaczy „brak pewnego oryginału”, wtedy obraz daje dotychczasowa ścieżka (engine/naszywkiReprezentacji: odznaka
// w stylu organizatora), nigdy wymyślony znak udający oryginał.
//
// Co nosi się na rękawie (regulaminy konfederacji, szczegóły i cytaty w ZRODLA_KONFEDERACJE.md):
//  • CONMEBOL Libertadores (Manual de Clubes 2026, 5.8.4): parche del torneo na ŚRODKU PRAWEGO rękawa, pole wolne 7×7 cm, łata
//    dostarcza CONMEBOL; mistrz — „parche de Campeón vigente” na piersi (tylko w Libertadores/Sudamericanie, poza nimi za zgodą);
//    klub z tytułami — „parche de cantidad de títulos” na środku LEWEGO rękawa; kary od 5 000 USD (faza grupowa) do 15 000 USD
//    (finał). Recopa: mistrzowie obu pucharów — łata mistrza na piersi. Sudamericana — ten sam układ (wspólny rozdział o łatach).
//  • CONCACAF Champions Cup 2026 (art. 16.7; Women's CC 2025/26 art. 16.2.2): łata rozgrywek na prawym rękawie (pole wolne
//    9×9 cm), na lewym wolno kampanię Concacaf; obrońca tytułu — złota łata „Champions” na środku przodu koszulki.
//  • AFC (Equipment Regulations 2025 art. 8 i 12.7.2): prawy rękaw — „AFC Event Badge” rozgrywek, lewy — inna oficjalna odznaka
//    (kampania); obrońca tytułu — „AFC Champions Badge” na piersi; drużyny narodowe w eliminacjach MŚ/Pucharu Azji — marka
//    „AFC Asian Qualifiers”.
//  • CAF (CAF CL Regulations, CAF Kit Regulations): łata rozgrywek w „Sleeve Patch Areas”; w Superpucharze CAF rękawy należą do
//    partnerów CAF.
//  • OFC (Men's Champions League Regulations 2024 art. 25.13): logo OFC/FIFA na prawym rękawie między szwem barku a łokciem,
//    łaty tymczasowe dostarcza OFC.
// Znaki edycji (Copa América 2024, PNA 2027, Puchar Azji 2027, Concacaf Qualifiers „Road to 2026”) pasują tylko do SWOJEJ edycji;
// inne lata → null (edycje przyszłe rysuje generator naszywek reprezentacji — część E #1162).
//
// PUNKT PODPIĘCIA: src/ui/naszywkiObraz.ts → obrazEmblematu(): `obrazNaszywkiKonfederacji(e)` sprawdzane PRZED
// obrazNaszywkiReprezentacji(e) (klucz katalogu rozgrywek z engine/naszywkiReprezentacji + rok edycji + konfederacja odznaki).
// Rozgrywki klubowe konfederacji (Libertadores, Sudamericana, Champions Cup, Liga Mistrzów CAF, Puchar Konfederacji CAF, ACL Elite,
// Liga Mistrzów OFC) gra dziś NIE rozgrywa — dane gotowe: `naszywkaKlubowaKonfederacji(klucz)` / `NASZYWKI_KONFEDERACJI`.
import type { Emblemat } from "../engine/generatorNaszywek";
import { uriZasobu } from "./uriZasobu";

type Obraz = { uri: string; prop: number };
export type OrgKonfederacji = "CONMEBOL" | "CONCACAF" | "CAF" | "AFC" | "OFC";
/** Pewność: V — regulamin konfederacji (tekst) + oficjalny plik; V2 — oficjalny plik + praktyka/regulamin pokrewny (opis w ZRODLA). */
export type PewnoscKonf = "V" | "V2";

export interface NaszywkaKonfederacji {
  /** klucz naszywki (stały; klubowe: „klub:…”) */ klucz: string;
  /** nazwa rozgrywek po polsku (UI podglądu strojów) */ nazwa: string;
  org: OrgKonfederacji;
  rodzaj: "klub" | "reprezentacja";
  /** klucze katalogu rozgrywek reprezentacji (engine/naszywkiReprezentacji/katalog.ts), które ta naszywka obsługuje */ katalog: string[];
  /** rok edycji, gdy znak jest znakiem jednej edycji (inne lata → brak pliku) */ rokEdycji?: number;
  /** cykl eliminacji (rok MŚ), gdy znak jest znakiem jednego cyklu */ cyklMs?: number;
  miejsce: "rekawPrawy";
  /** pole wolne na rękawie wg regulaminu (cm) */ poleCm?: [number, number];
  /** odznaka mistrza (obrońcy tytułu) — miejsce wg regulaminu */ mistrz?: "piers";
  /** łata liczby tytułów — lewy rękaw (CONMEBOL) */ tytulyLewyRekaw?: boolean;
  /** lewy rękaw: kampania konfederacji dozwolona */ kampaniaLewy?: boolean;
  pewnosc: PewnoscKonf;
  /** identyfikatory źródeł z scripts/naszywki/ZRODLA_KONFEDERACJE.md */ zrodla: string[];
  /** czy gra ma te rozgrywki (mecze) — false: dane gotowe do użycia */ wGrze: boolean;
}

/** Pliki naszywek (PNG z paletą i alfą, dłuższy bok 512 px) z proporcją szer./wys. */
const PLIKI = {
  libertadores: [require("../../assets/naszywki/konf_libertadores.png"), 1],
  sudamericana: [require("../../assets/naszywki/konf_sudamericana.png"), 1],
  copa2024: [require("../../assets/naszywki/konf_copa_america_2024.png"), 493 / 512],
  ccc: [require("../../assets/naszywki/konf_concacaf_champions_cup.png"), 344 / 512],
  goldCup: [require("../../assets/naszywki/konf_gold_cup.png"), 370 / 512],
  cnl: [require("../../assets/naszywki/konf_concacaf_nations_league.png"), 512 / 504],
  ccQual2026: [require("../../assets/naszywki/konf_concacaf_qualifiers_2026.png"), 491 / 512],
  cafCl: [require("../../assets/naszywki/konf_caf_champions_league.png"), 1],
  cafCc: [require("../../assets/naszywki/konf_caf_confederation_cup.png"), 1],
  afcon2027: [require("../../assets/naszywki/konf_afcon_2027.png"), 270 / 512],
  acle: [require("../../assets/naszywki/konf_afc_champions_league_elite.png"), 512 / 224],
  pa2027: [require("../../assets/naszywki/konf_afc_asian_cup_2027.png"), 512 / 217],
  aq: [require("../../assets/naszywki/konf_afc_asian_qualifiers.png"), 512 / 211],
  ofcCl: [require("../../assets/naszywki/konf_ofc_champions_league.png"), 512 / 243],
} as const;
export type PlikKonfederacji = keyof typeof PLIKI;

type Wpis = NaszywkaKonfederacji & { plik: PlikKonfederacji };
const W = (o: Wpis) => o;
/** Rejestr naszywek (kolejność: konfederacja, kluby, reprezentacje). */
const REJESTR: Wpis[] = [
  // ——— CONMEBOL ———
  W({ klucz: "klub:conmebol:libertadores", nazwa: "CONMEBOL Libertadores", org: "CONMEBOL", rodzaj: "klub", katalog: [], plik: "libertadores", miejsce: "rekawPrawy", poleCm: [7, 7], mistrz: "piers", tytulyLewyRekaw: true, pewnosc: "V", zrodla: ["CM1", "CM2", "CM3"], wGrze: false }),
  W({ klucz: "klub:conmebol:sudamericana", nazwa: "CONMEBOL Sudamericana", org: "CONMEBOL", rodzaj: "klub", katalog: [], plik: "sudamericana", miejsce: "rekawPrawy", poleCm: [7, 7], mistrz: "piers", tytulyLewyRekaw: true, pewnosc: "V2", zrodla: ["CM1", "CM4"], wGrze: false }),
  W({ klucz: "conmebol:copa:2024", nazwa: "Copa América 2024", org: "CONMEBOL", rodzaj: "reprezentacja", katalog: ["conmebol:copa"], rokEdycji: 2024, plik: "copa2024", miejsce: "rekawPrawy", mistrz: "piers", pewnosc: "V2", zrodla: ["CM4", "CM5"], wGrze: true }),
  // ——— CONCACAF ———
  W({ klucz: "klub:concacaf:championsCup", nazwa: "Concacaf Champions Cup", org: "CONCACAF", rodzaj: "klub", katalog: [], plik: "ccc", miejsce: "rekawPrawy", poleCm: [9, 9], mistrz: "piers", kampaniaLewy: true, pewnosc: "V", zrodla: ["CC1", "CC2", "CC3"], wGrze: false }),
  W({ klucz: "concacaf:goldCup", nazwa: "Złoty Puchar CONCACAF", org: "CONCACAF", rodzaj: "reprezentacja", katalog: ["concacaf:gc"], plik: "goldCup", miejsce: "rekawPrawy", kampaniaLewy: true, pewnosc: "V2", zrodla: ["CC1", "CC2"], wGrze: true }),
  W({ klucz: "concacaf:ligaNarodow", nazwa: "Liga Narodów CONCACAF", org: "CONCACAF", rodzaj: "reprezentacja", katalog: ["concacaf:cnl"], plik: "cnl", miejsce: "rekawPrawy", kampaniaLewy: true, pewnosc: "V2", zrodla: ["CC1", "CC2"], wGrze: true }),
  W({ klucz: "concacaf:eliminacje:2026", nazwa: "Eliminacje MŚ 2026 (Concacaf Qualifiers)", org: "CONCACAF", rodzaj: "reprezentacja", katalog: ["fifa:elMs"], cyklMs: 2026, plik: "ccQual2026", miejsce: "rekawPrawy", pewnosc: "V2", zrodla: ["CC1", "CC2"], wGrze: true }),
  // ——— CAF ———
  W({ klucz: "klub:caf:ligaMistrzow", nazwa: "Liga Mistrzów CAF", org: "CAF", rodzaj: "klub", katalog: [], plik: "cafCl", miejsce: "rekawPrawy", pewnosc: "V2", zrodla: ["CF1", "CF2", "CF3"], wGrze: false }),
  W({ klucz: "klub:caf:pucharKonfederacji", nazwa: "Puchar Konfederacji CAF", org: "CAF", rodzaj: "klub", katalog: [], plik: "cafCc", miejsce: "rekawPrawy", pewnosc: "V2", zrodla: ["CF1", "CF2", "CF3"], wGrze: false }),
  W({ klucz: "caf:pna:2027", nazwa: "Puchar Narodów Afryki 2027 (Kenia, Tanzania, Uganda)", org: "CAF", rodzaj: "reprezentacja", katalog: ["caf:pna"], rokEdycji: 2027, plik: "afcon2027", miejsce: "rekawPrawy", pewnosc: "V2", zrodla: ["CF1", "CF2"], wGrze: true }),
  // ——— AFC ———
  W({ klucz: "klub:afc:ligaMistrzowElite", nazwa: "AFC Champions League Elite", org: "AFC", rodzaj: "klub", katalog: [], plik: "acle", miejsce: "rekawPrawy", mistrz: "piers", kampaniaLewy: true, pewnosc: "V", zrodla: ["AF1", "AF2", "AF3"], wGrze: false }),
  W({ klucz: "afc:pa:2027", nazwa: "Puchar Azji 2027 (Arabia Saudyjska)", org: "AFC", rodzaj: "reprezentacja", katalog: ["afc:pa"], rokEdycji: 2027, plik: "pa2027", miejsce: "rekawPrawy", mistrz: "piers", kampaniaLewy: true, pewnosc: "V", zrodla: ["AF1", "AF2"], wGrze: true }),
  W({ klucz: "afc:eliminacje", nazwa: "AFC Asian Qualifiers (eliminacje MŚ i Pucharu Azji)", org: "AFC", rodzaj: "reprezentacja", katalog: ["afc:elPa", "fifa:elMs"], plik: "aq", miejsce: "rekawPrawy", kampaniaLewy: true, pewnosc: "V", zrodla: ["AF1", "AF2"], wGrze: true }),
  // ——— OFC ———
  W({ klucz: "klub:ofc:ligaMistrzow", nazwa: "Liga Mistrzów OFC", org: "OFC", rodzaj: "klub", katalog: [], plik: "ofcCl", miejsce: "rekawPrawy", pewnosc: "V", zrodla: ["OF1", "OF2"], wGrze: false }),
];

/** Wszystkie naszywki konfederacji (bez wewnętrznego pola pliku). */
export const NASZYWKI_KONFEDERACJI: readonly NaszywkaKonfederacji[] = REJESTR.map(({ plik: _p, ...r }) => r);
/** Rozgrywki z listy #1162 D, dla których nie ma pewnego oryginału do pobrania (obraz: generator naszywek reprezentacji).
 *  Powody i sprawdzone źródła — ZRODLA_KONFEDERACJE.md, sekcja „Brak”. */
export const BRAK_ORYGINALU: readonly { katalog: string; org: OrgKonfederacji; nazwa: string }[] = [
  { katalog: "fifa:elMs", org: "CONMEBOL", nazwa: "Eliminacje MŚ — strefa CONMEBOL" },
  { katalog: "caf:elPna", org: "CAF", nazwa: "Eliminacje Pucharu Narodów Afryki" },
  { katalog: "fifa:elMs", org: "CAF", nazwa: "Eliminacje MŚ — strefa CAF" },
  { katalog: "concacaf:elGc", org: "CONCACAF", nazwa: "Eliminacje Złotego Pucharu" },
  { katalog: "ofc:nc", org: "OFC", nazwa: "Puchar Narodów Oceanii" },
  { katalog: "fifa:elMs", org: "OFC", nazwa: "Eliminacje MŚ — strefa OFC" },
];

const PAMIEC = new Map<PlikKonfederacji, Obraz | null>();
function obrazPliku(p: PlikKonfederacji): Obraz | null {
  if (!PAMIEC.has(p)) { const [src, prop] = PLIKI[p]; const u = uriZasobu(src); PAMIEC.set(p, u ? { uri: u, prop } : null); }
  return PAMIEC.get(p) ?? null;
}
const orgZ = (konf?: string): OrgKonfederacji | undefined => (["CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"] as const).find((k) => new RegExp(`(^|[^A-Z])${k}([^A-Z]|$)`).test(konf ?? ""));

/** Wpis naszywki dla rozgrywek z katalogu reprezentacji (klucz), roku edycji i konfederacji drużyny — albo null. */
export function naszywkaKonfederacji(kluczKatalogu: string, rok?: number, konf?: string): NaszywkaKonfederacji | null {
  const org = orgZ(konf);
  const w = REJESTR.find((x) => x.katalog.includes(kluczKatalogu)
    && (kluczKatalogu.startsWith("fifa:") ? x.org === org : true) // eliminacje MŚ: marka konfederacji drużyny (AFC, CONCACAF)
    && (x.rokEdycji == null || x.rokEdycji === rok)
    && (x.cyklMs == null || x.cyklMs === rok));
  return w ?? null;
}
/** Obraz naszywki rozgrywek konfederacji (klucz katalogu, rok edycji, konfederacja) albo null. */
export function obrazKonfederacji(kluczKatalogu: string, rok?: number, konf?: string): Obraz | null {
  const w = naszywkaKonfederacji(kluczKatalogu, rok, konf);
  return w ? obrazPliku((w as Wpis).plik) : null;
}
/** Naszywka rozgrywek klubowych konfederacji („klub:conmebol:libertadores”…) — dane i obraz (gra jeszcze nie rozgrywa). */
export function naszywkaKlubowaKonfederacji(klucz: string): (NaszywkaKonfederacji & { obraz: Obraz | null }) | null {
  const w = REJESTR.find((x) => x.klucz === klucz && x.rodzaj === "klub");
  if (!w) return null;
  const { plik, ...r } = w; return { ...r, obraz: obrazPliku(plik) };
}

/** Hak obrazEmblematu (naszywkiObraz.ts): odznaka reprezentacji z kluczem katalogu → prawdziwy znak konfederacji albo null. */
export function obrazNaszywkiKonfederacji(e: Emblemat): (Obraz & { pole: true }) | null {
  if (e.typ !== "odznaka" || e.wariant) return null; // obrońca tytułu / wariant honorowy — rysunek generatora (łaty mistrza nie pobrano)
  const k = e.klucz; if (!k) return null;
  const o = obrazKonfederacji(k, e.rok, e.konf);
  return o ? { ...o, pole: true } : null;
}
