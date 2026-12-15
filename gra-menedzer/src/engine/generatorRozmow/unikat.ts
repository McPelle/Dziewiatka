// Strażnik unikalności PEŁNYCH tekstów rozmów (łatka 2.0.1) — wspólny dla każdego systemu rozmów w obu trybach.
// Każdy wygenerowany tekst (rozmowa z trenerem, prośba do menedżera, gest w szatni, głosowanie, konferencja, zarząd,
// negocjacje, sztab, odprawa, kibice…) przechodzi przez `unikalnie`: hasz pełnego tekstu (52 bity) trafia do zapisu gry
// (StanRozmow.uh — zwięźle, z limitem), a przy kolizji generator losuje wariant od nowa — deterministycznie (to samo
// ziarno + numer próby), więc ten sam zapis daje te same teksty, a zapis/wczytanie zachowuje strażnika.
import type { StanGry } from "../types";
import { haszDna } from "../dna";
import { zapewnijPamiecRozmow, type StanRozmow } from "./pamiec";

/** Ile haszy pamięta zapis (FIFO). 6000 × ~15 znaków JSON ≈ 90 kB. */
export const LIMIT_HASZY = 6000;

/** Hasz pełnego tekstu: dwa niezależne 32-bitowe hasze złożone w 52 bity (bezpieczna liczba JS). */
export function haszTekstu(t: string): number {
  const a = haszDna(t) >>> 0, b = haszDna("§" + t + t.length) >>> 0;
  return a * 2 ** 20 + (b & 0xfffff);
}

const zbiory = new WeakMap<object, { tab: number[]; zb: Set<number> }>();
/** Pamięć rozmów bez pełnej migracji przy każdym tekście (zapewnijPamiecRozmow tylko, gdy jej brak). */
const pamiec = (s: StanGry): StanRozmow => (s as StanGry & { pamiecRozmow?: StanRozmow }).pamiecRozmow ?? zapewnijPamiecRozmow(s);
function zbior(s: StanGry): { tab: number[]; zb: Set<number> } {
  const p = pamiec(s); p.uh ??= [];
  let c = zbiory.get(p.uh);
  if (!c || c.tab !== p.uh) { c = { tab: p.uh, zb: new Set(p.uh) }; zbiory.set(p.uh, c); }
  return c;
}

/** Czy taki pełny tekst już padł w tym zapisie gry (w oknie LIMIT_HASZY)? */
export function tekstZnany(s: StanGry, tekst: string): boolean { return zbior(s).zb.has(haszTekstu(normalizuj(tekst))); }

/** Zapamiętaj tekst (FIFO z limitem). */
export function zapamietajTekst(s: StanGry, tekst: string): number {
  const c = zbior(s); const h = haszTekstu(normalizuj(tekst));
  if (c.zb.has(h)) return h;
  c.tab.push(h); c.zb.add(h);
  while (c.tab.length > LIMIT_HASZY) c.zb.delete(c.tab.shift()!);
  const p = pamiec(s); p.uhN = (p.uhN ?? 0) + 1;
  return h;
}

const normalizuj = (t: string) => t.replace(/\s+/g, " ").trim();

/** Zdania tekstu (do kontroli „bez powtórzonego zdania w jednej rozmowie”). */
export function zdania(t: string): string[] {
  return t.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim().toLowerCase().replace(/[„”"()]/g, "")).filter((x) => x.length > 12);
}
export function maPowtorzoneZdanie(t: string): boolean { const z = zdania(t); return new Set(z).size !== z.length; }

export interface WynikUnikalny<T> { wynik: T; tekst: string; proby: number; hasz: number }

/**
 * Wygeneruj unikalnie: `gen(proba)` tworzy wariant dla danej próby (0, 1, 2… — ziarno + numer próby), `tekstZ` daje pełny
 * tekst. Odrzuca warianty znane w zapisie i takie, w których to samo zdanie pada dwa razy. Gdy `zapisz` = false — tylko
 * podgląd (nie rejestruje tekstu). Po `max` próbach (praktycznie niespotykane) dokleja deterministyczny wyróżnik.
 */
export function unikalnie<T>(s: StanGry, gen: (proba: number) => T, tekstZ: (w: T) => string, opcje: { zapisz?: boolean; max?: number } = {}): WynikUnikalny<T> {
  const max = opcje.max ?? 24;
  let ost: T | null = null; let ostT = "";
  for (let i = 0; i < max; i++) {
    const w = gen(i); const t = tekstZ(w);
    ost = w; ostT = t;
    if (!t || maPowtorzoneZdanie(t) || tekstZnany(s, t)) continue;
    const h = opcje.zapisz === false ? haszTekstu(normalizuj(t)) : zapamietajTekst(s, t);
    return { wynik: w, tekst: t, proby: i + 1, hasz: h };
  }
  const t = `${ostT} (${(pamiec(s).uhN ?? 0) + 1}.)`;
  const h = opcje.zapisz === false ? haszTekstu(t) : zapamietajTekst(s, t);
  return { wynik: ost as T, tekst: t, proby: max, hasz: h };
}
