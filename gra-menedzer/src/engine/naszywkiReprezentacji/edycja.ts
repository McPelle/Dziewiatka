// EDYCJE: (rozgrywka, edycja/rok, gospodarze, kategoria) → naszywka i logo edycji. Gospodarze z generatora gospodarzy turniejów
// (engine/gospodarzeTurniejow: prawdziwi tam, gdzie ogłoszeni; dalej rotacja kontynentów FIFA, współgospodarze, kandydatury —
// deterministycznie z ziarna kariery). Prawdziwa bieżąca edycja (MŚ 2026) — odtworzony prawdziwy wygląd; każda kolejna —
// wygenerowana w stylu organizatora z barwami i motywem gospodarza. Ta sama edycja → zawsze ten sam rysunek (pamięć + hasz).
import { CYKL } from "../gospodarzeTurniejow/turnieje";
import { decyzja, nowyCtx } from "../gospodarzeTurniejow/generator";
import { gospodarze } from "../gospodarzeTurniejow/stan";
import { gospodarzCyklu, gospodarzRegionalny } from "../gospodarzeTurniejow/regionalne";
import type { KluczT } from "../gospodarzeTurniejow/typy";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../types";
import { PO_KLUCZU, type RozgrywkaR } from "./katalog";
import { rysuj, type EdycjaRys, type Tryb } from "./rysunek";
import { logoOficjalne } from "./oficjalne";
import { tozWizualna } from "./tozsamosc";

/** Rok najbliższej edycji turnieju cyklu `cykl` w dniu meczu (eliminacje i turniej — ten sam rok turnieju). */
export function rokEdycji(cykl: string | undefined, data: Date, eliminacje = false): number | undefined {
  const def = cykl ? CYKL[cykl as KluczT] : undefined; if (!def) return undefined;
  const y = data.getFullYear(), m = data.getMonth();
  // turniej: edycja tego roku, chyba że już po lecie (wtedy kolejna); eliminacje — zawsze turniej po meczu
  const od = eliminacje ? (m >= 6 ? y + 1 : y) : m >= 8 ? y + 1 : y;
  for (let r = od; r < od + 12; r++) if (def.rok(r)) return r;
  return undefined;
}

type StanG = Partial<StanGry> | undefined;
const CTX_ZAPAS = nowyCtx("swiat-reprezentacji");
/** Gospodarze edycji (kody FIFA): ze stanu gry (decyzje kariery), bez stanu — z generatora z ziarnem stałym. */
export function gospodarzeR(r: RozgrywkaR, rok: number | undefined, s?: StanG): string[] {
  if (!rok) return []; if (r.cyklD) return gospodarzCyklu(s, r.klucz, r.cyklD, rok); if (!r.cykl) return gospodarzRegionalny(s, r.klucz, rok);
  try {
    const d = s && (s as StanGry).kluby ? gospodarze(s as StanGry, r.cykl as KluczT, rok) : r.cykl === "lnf" ? null : decyzja(CTX_ZAPAS, r.cykl as KluczT, rok);
    return d?.kraje ?? [];
  } catch { return []; }
}

const REAL = new Set(["fifa:ms|2026", "fifa:elMs|2026", "fifa:ic|2026", "fifa:mistrz|2026"]);
export interface OpisEdycji { klucz: string; rok?: number; gosp?: string[]; kat?: string; wariant?: EdycjaRys["wariant"] }
export interface ObrazR { uri: string; prop: number; svg: string; w: number; h: number; /** prawdziwy wygląd (nie generowany) */ real: boolean }

const PAMIEC = new Map<string, ObrazR>();
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export const kluczObrazu = (o: OpisEdycji, tryb: Tryb) => `${tryb}|${o.klucz}|${o.rok ?? ""}|${(o.gosp ?? []).join(",")}|${o.kat ?? ""}|${o.wariant ?? ""}`;

/** Obraz (naszywka albo logo) edycji. Nieznany klucz — null. */
export function obrazEdycji(o: OpisEdycji, tryb: Tryb = "naszywka", r0?: RozgrywkaR): ObrazR | null {
  const r = r0 ?? PO_KLUCZU[o.klucz]; if (!r) return null;
  // prawdziwy plik logo (assets/naszywki, rejestr oficjalne.ts — wypełnia go warstwa UI) ma pierwszeństwo przed rysunkiem
  const of = logoOficjalne(r.klucz, o.rok, o.wariant, tryb);
  if (of) {
    const ko = `of|${of.id}|${tryb}`; const po = PAMIEC.get(ko); if (po) return po;
    const h = 100, w = Math.round(h * of.prop * 100) / 100;
    const out: ObrazR = { uri: of.uri, prop: of.prop, w, h, real: true, svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="${of.uri}" xlink:href="${of.uri}"/></svg>` };
    PAMIEC.set(ko, out); return out;
  }
  const k = kluczObrazu(o, tryb); const p = PAMIEC.get(k); if (p) return p;
  const real = REAL.has(`${r.klucz}|${o.rok}`);
  const cel = r.typ === "eliminacje" && o.rok ? (r.cykl === "ms" ? `WORLD CUP ${o.rok}` : r.cykl === "euro" ? `EURO ${o.rok}` : String(o.rok)) : undefined;
  // edycja wygenerowana (bez prawdziwego logo): tożsamość wizualna gospodarza — wariant układu, wzór, paleta, motyw
  const toz = !real && o.gosp?.length && r.typ !== "eliminacje" && r.typ !== "kampania" && r.typ !== "wyroznienie" ? tozWizualna(r, o.rok, o.gosp) : undefined;
  const rys = rysuj(r, { toz, rok: o.rok, gosp: o.gosp, nazwyGosp: (o.gosp ?? []).length > 3 ? [...(o.gosp ?? []).slice(0, 3).map((g) => nazwaKraju(g)), "…"] : (o.gosp ?? []).map((g) => nazwaKraju(g)), kat: o.kat, wariant: o.wariant, real, cel }, tryb);
  // znacznik treści na końcu (pamięć tekstur 3D bierze końcówkę uri)
  const uri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`${rys.svg}<!--nr${hasz(rys.svg)}-->`);
  const out: ObrazR = { uri, prop: rys.w / rys.h, svg: rys.svg, w: rys.w, h: rys.h, real };
  if (PAMIEC.size > 600) PAMIEC.clear();
  PAMIEC.set(k, out); return out;
}

/** Logo edycji dla ekranów (turniej, karta meczu, belka): rozgrywka + rok, gospodarze z żywego stanu. */
export function logoEdycji(s: StanG, klucz: string, rok?: number, kat?: string): ObrazR | null {
  const r = PO_KLUCZU[klucz]; if (!r) return null;
  return obrazEdycji({ klucz, rok, gosp: gospodarzeR(r, rok, s), kat }, "logo", r);
}
