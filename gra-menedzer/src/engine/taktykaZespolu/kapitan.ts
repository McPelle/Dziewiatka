// Taktyka zespołu (sesja 6) — P42: kapitan i lider na boisku. Odporność drużyny r ∈ [−1, 1] (opaska z engine/kapitanowie,
// przywództwo/opanowanie/determinacja kapitana na tle drużyny na boisku, liderzy z cechą „lider” na boisku):
//  • po straconym golu (mecz na żywo, każdy zespół): przez 8 minut atak ×(1 + 0,05·r) — zespół z liderem odpowiada,
//    bez lidera „siada”; kartki ×(1 − 0,3·r) — frustracja bez lidera, spokój z liderem; pewność siebie zawodników −;
//  • mecz symulowany: drużyna, która straciła gola w 1–60', gra 61–90' z tym samym mnożnikiem (×liczba straconych, max 2);
//  • skłonność do kartek przez cały mecz (oba silniki): kapitan opanowany tonuje dyskusje (rola rozmówcy z sędzią),
//    porywczy dolewa oliwy — mnożnik 1 − 0,08·rk, rk = opanowanie kapitana NA TLE drużyny (średnio ≈ 1 na każdym szczeblu).
// Model gry (wielkości efektów) — brak danych źródłowych o wpływie kapitana; README.
import { opaskaNaBoisku } from "../kapitanowie";
import { rel } from "./instrukcje";
import type { StanGry } from "../types";

const PAM = new WeakMap<StanGry, Map<string, { kap: string | null; r: number; rk: number }>>();

/** Odporność r i „kartkowy” wpływ kapitana rk dla składu na boisku (pamięć na skład w danym stanie). */
export function odpornosc(s: StanGry, klubId: string, naBoisku: string[]): { kapitan: string | null; r: number; rk: number } {
  let m = PAM.get(s); if (!m) { m = new Map(); PAM.set(s, m); }
  const klucz = `${s.sezon}|${s.kolejka}|${klubId}|${naBoisku.join(",")}`;
  const c = m.get(klucz); if (c) return { kapitan: c.kap, r: c.r, rk: c.rk };
  let kap: string | null = null;
  try { kap = opaskaNaBoisku(s, klubId, naBoisku); } catch { kap = null; }
  const zk = kap ? s.zawodnicy[kap] : undefined;
  const liderzy = naBoisku.filter((id) => id !== kap && s.zawodnicy[id]?.cechy?.includes("lider")).length;
  const nerwowi = naBoisku.filter((id) => s.zawodnicy[id]?.cechy?.includes("nerwowy")).length;
  // kapitan NA TLE własnej drużyny (średnia tych samych cech na boisku) — efekt średnio ≈ 0 na każdym szczeblu
  const zs = naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean);
  const naTle = (ks: Parameters<typeof rel>[1]) => (zk ? rel(zk, ks) - zs.reduce((a, z) => a + rel(z, ks), 0) / Math.max(1, zs.length) : 0);
  const r = Math.max(-1, Math.min(1, (zk ? 0.7 * naTle(["przyw", "opan", "det"]) + (zk.cechy?.includes("lider") ? 0.15 : 0) : -0.3) + 0.1 * Math.min(2, liderzy) - 0.08 * Math.min(3, nerwowi) - 0.05));
  const rk = zk ? Math.max(-1, Math.min(1, naTle(["opan", "temper", "przyw"]))) : 0;
  if (m.size > 4000) m.clear();
  m.set(klucz, { kap, r, rk });
  return { kapitan: kap, r, rk };
}

export const OKNO_PO_STRACIE = 8;
export const atakPoStracie = (r: number) => 1 + 0.05 * r;
export const kartkiPoStracie = (r: number) => Math.max(0.75, Math.min(1.35, 1 - 0.3 * r));
/** Mnożnik kartek zawodnika (nie dotyczy samego kapitana — jego własne kartki liczą jego cechy). */
export const kartkiKapitana = (rk: number) => 1 - 0.08 * rk;
