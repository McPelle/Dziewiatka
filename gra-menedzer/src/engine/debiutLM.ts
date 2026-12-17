// Naszywka „DEBIUT” w Lidze Mistrzów (paczka P3, punkt 52) — JEDEN moduł dla kariery menedżera i kariery zawodnika.
// Realia (uefa.com, „UEFA Champions League debut patch to be introduced for 2026/27 season”): od 1. kolejki fazy ligowej
// 2026/27 zawodnik, który PIERWSZY raz w karierze wychodzi na boisko w Lidze Mistrzów (także z ławki), ma w odznace LM na
// rękawie niebieski element „debiut”; po meczu element jest odpinany (kolekcjonerska karta), a zawodnik nie nosi go już nigdy —
// także po transferze do innego klubu grającego w pucharach UEFA. Rezerwowy, który nie wszedł na boisko, nie debiutuje.
// Gra zna występy w LM tylko ze świata gry (od 2026/27): zawodnicy prawdziwych klubów zagranicznych mają nieznaną historię
// sprzed gry — u nich naszywki nie rysujemy (docs/LUKI_P3.txt).
import type { StanGry } from "./types";

/** Od kiedy obowiązuje naszywka (sezon UEFA = rok jesieni). */
export const DEBIUT_LM_OD = 2026;

/** Faza LM, w której nosi się element debiutu: faza ligowa i dalej (od 1. kolejki fazy ligowej). */
export function fazaZDebiutem(faza: string | undefined): boolean { return faza === "ligowa" || faza === "pucharowa" || faza === "final"; }

/** Czy zawodnik `id` debiutuje w LM w meczu dnia `data` (RRRR-MM-DD): nie ma wcześniejszego występu w LM w świecie gry,
 *  a jego historia sprzed gry jest znana (gracz świata gry, klub polski). */
export function debiutantLM(s: Pick<StanGry, "zawodnicy" | "kluby"> & { wystepyLM?: StanGry["wystepyLM"] }, id: string, data: string): boolean {
  const z = s.zawodnicy[id]; if (!z) return false;
  const pierwszy = s.wystepyLM?.[id]; if (pierwszy && pierwszy < data) return false;
  const kl = z.klubId ? s.kluby[z.klubId] as { goscUefa?: number; pozaPiramida?: boolean } | undefined : undefined;
  if (kl?.goscUefa) return false; // prawdziwy klub zagraniczny: historia występów w LM sprzed gry nieznana
  return true;
}

/** Zapis występów w LM (wołane po meczu LM klubu gracza od fazy ligowej, na żywo i w symulacji). Pierwszy występ zostaje na zawsze. */
export function zapiszWystepyLM(s: StanGry, ids: Iterable<string>, data: string): void {
  const w = (s.wystepyLM ??= {});
  for (const id of ids) if (!w[id]) w[id] = data;
}

/** Zawodnicy, którzy wyszli na boisko: wyjściowa jedenastka + wchodzący z ławki (zdarzenia „zmiana”). */
export function wystapili(sklad: readonly string[], zdarzenia: readonly { typ: string; zawodnikId: string; klubId: string }[] | undefined, klubId: string): string[] {
  const out = new Set(sklad);
  for (const e of zdarzenia ?? []) if (e.typ === "zmiana" && e.klubId === klubId && e.zawodnikId) out.add(e.zawodnikId);
  return [...out];
}
