// Kontekst przetwarzania świata (stan gry + stan świata + los + siła). Osobny plik — bez cykli importów.
import type { StanGry } from "../types";
import type { StanReprezentacji } from "../generatorReprezentacji/typy";
import { PO_KODZIE, silaKat, silaZPunktow } from "./kraje";
import { losS, type Rng } from "./silnik";
import type { Edycja, KatS, MeczS, StanSwiata } from "./typy";
import { przydzielStadion } from "../gospodarzeTurniejow/swiat";

export interface Ctx { s: StanGry; sw: StanSwiata; dzis: string; cichy: boolean; los: (k: string) => Rng; pzpn: StanReprezentacji | null }
export const nowyCtx = (s: StanGry, sw: StanSwiata, dzis: string, cichy: boolean): Ctx => ({ s, sw, dzis, cichy, los: (k) => losS(s, k), pzpn: (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN ?? null });

/** Punkty rankingu (bieżące) — kraje spoza FIFA: stała wartość z danych. */
export const pkt = (c: Ctx, kod: string) => c.sw.pkt[kod] ?? PO_KODZIE[kod]?.pkt0 ?? 900;
/** Siła do symulacji w skali punktów Elo: bieżący ranking „zakotwiczony” w realnej sile wyjściowej (forma vs klasa). */
export function silaElo(c: Ctx, kod: string, kat: KatS): number {
  const k = PO_KODZIE[kod]; const p0 = k?.pkt0 ?? 900;
  if (kat === "K") return c.sw.pktK[kod] ?? 1200;
  const teraz = 0.55 * pkt(c, kod) + 0.45 * p0;
  if (kat === "A") return teraz;
  return 1506.49 + (silaKat(teraz, kat) - 79) * 40;
}
export const silaOvr = (c: Ctx, kod: string) => silaZPunktow(pkt(c, kod));
/** Nowy mecz w edycji (zwraca obiekt). Stadion meczu turnieju — z gospodarzy (engine/gospodarzeTurniejow). */
export function mecz(e: Edycja, m: MeczS): MeczS { e.mecze.push(m); if (e.stadiony) przydzielStadion(e, m); return m; }
export const meczeFazy = (e: Edycja, f: string) => e.mecze.filter((m) => m.f.startsWith(f));
