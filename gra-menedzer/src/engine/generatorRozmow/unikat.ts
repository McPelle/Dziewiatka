// Strażnik unikalności PEŁNYCH tekstów rozmów (łatka 2.0.1) — wspólny dla każdego systemu rozmów w obu trybach.
// Każdy wygenerowany tekst (rozmowa z trenerem, prośba do menedżera, gest w szatni, głosowanie, konferencja, zarząd,
// negocjacje, sztab, odprawa, kibice…) przechodzi przez `unikalnie`: hasz pełnego tekstu (52 bity) trafia do zapisu gry
// (StanRozmow.uh — zwięźle, z limitem), a przy kolizji generator losuje wariant od nowa — deterministycznie (to samo
// ziarno + numer próby), więc ten sam zapis daje te same teksty, a zapis/wczytanie zachowuje strażnika.
import type { StanGry } from "../types";
import { haszDna } from "../dna";
import { zapewnijPamiecRozmow, type StanRozmow } from "./pamiec";

/**
 * Ile haszy pamięta zapis (FIFO). Hasze 32-bitowe w zwartym formacie: trójki haszy = 12 bajtów = 16 znaków base64
 * w `StanRozmow.uhB` (+ 0–2 hasze czekające na pełną trójkę w `uhR`). 100 000 tekstów ≈ 530 kB w najgorszym
 * przypadku — przy realnym tempie gry (~10–25 rozmów tygodniowo) to wiele dziesiątek sezonów bez żadnej powtórki.
 * Fałszywy alarm (dwa różne teksty o tym samym haszu, ~n/2³² na tekst) kosztuje tylko ponowne losowanie, nigdy powtórkę.
 */
export const LIMIT_HASZY = 100000;
/** Ile trójek usuwamy naraz po przekroczeniu limitu (amortyzacja przycinania napisu). */
const PORCJA_TROJEK = 1000;

/** Hasz pełnego tekstu: 32 bity z dwóch niezależnych haszy. */
export function haszTekstu(t: string): number {
  const a = haszDna(t) >>> 0, b = haszDna("§" + t + t.length) >>> 0;
  return (a ^ Math.imul(b, 0x9e3779b1)) >>> 0;
}

// ——— base64 trójek haszy (bez zależności od btoa/Buffer — działa w RN, na webie i w Node) ———
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const IDX: Record<string, number> = {}; for (let i = 0; i < ABC.length; i++) IDX[ABC[i]] = i;
/** 3 hasze (12 bajtów) → 16 znaków base64. */
function kodujTrojke(h: number[]): string {
  const b: number[] = [];
  for (const x of h) b.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
  let o = "";
  for (let i = 0; i < 12; i += 3) { const n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2]; o += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63] + ABC[(n >> 6) & 63] + ABC[n & 63]; }
  return o;
}
/** Napis base64 (wielokrotność 16 znaków) → hasze. */
export function dekodujHasze(t: string): number[] {
  const out: number[] = [];
  for (let k = 0; k + 16 <= t.length; k += 16) {
    const b: number[] = [];
    for (let i = k; i < k + 16; i += 4) { const n = (IDX[t[i]] << 18) | (IDX[t[i + 1]] << 12) | (IDX[t[i + 2]] << 6) | IDX[t[i + 3]]; b.push((n >> 16) & 255, (n >> 8) & 255, n & 255); }
    for (let i = 0; i < 12; i += 4) out.push(((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0);
  }
  return out;
}

const zbiory = new WeakMap<object, Set<number>>();
/** Pamięć rozmów bez pełnej migracji przy każdym tekście (zapewnijPamiecRozmow tylko, gdy jej brak). */
const pamiec = (s: StanGry): StanRozmow => (s as StanGry & { pamiecRozmow?: StanRozmow }).pamiecRozmow ?? zapewnijPamiecRozmow(s);
/** Liczba haszy w zapisie. */
export function ileHaszy(s: StanGry): number { const p = pamiec(s); return ((p.uhB?.length ?? 0) / 16) * 3 + (p.uhR?.length ?? 0); }
/** Wszystkie hasze zapisu (do testów). */
export function hasze(s: StanGry): number[] { const p = pamiec(s); zbior(s); return [...dekodujHasze(p.uhB ?? ""), ...(p.uhR ?? [])]; }

function dopisz(p: StanRozmow, zb: Set<number>, h: number) {
  zb.add(h);
  const r = (p.uhR ??= []); r.push(h);
  if (r.length === 3) { p.uhB = (p.uhB ?? "") + kodujTrojke(r); p.uhR = []; }
  const trojek = (p.uhB?.length ?? 0) / 16;
  if (trojek * 3 > LIMIT_HASZY + PORCJA_TROJEK * 3) {
    const ciecie = PORCJA_TROJEK * 16;
    for (const x of dekodujHasze(p.uhB!.slice(0, ciecie))) zb.delete(x);
    p.uhB = p.uhB!.slice(ciecie);
  }
}
function zbior(s: StanGry): Set<number> {
  const p = pamiec(s);
  let zb = zbiory.get(p);
  if (!zb) {
    zb = new Set([...dekodujHasze(p.uhB ?? ""), ...(p.uhR ?? [])]);
    zbiory.set(p, zb);
  }
  // migracja: stary format (2.0.1 przed wydaniem) — tablica liczb `uh` → zwarte trójki base64
  if (p.uh) { for (const h of Array.isArray(p.uh) ? p.uh : []) { const x = h >>> 0; if (!zb.has(x)) dopisz(p, zb, x); } delete p.uh; }
  return zb;
}

/** Czy taki pełny tekst już padł w tym zapisie gry (w oknie LIMIT_HASZY)? */
export function tekstZnany(s: StanGry, tekst: string): boolean { return zbior(s).has(haszTekstu(normalizuj(tekst))); }

/** Zapamiętaj tekst (FIFO z limitem). */
export function zapamietajTekst(s: StanGry, tekst: string): number {
  const zb = zbior(s); const h = haszTekstu(normalizuj(tekst));
  if (zb.has(h)) return h;
  const p = pamiec(s); dopisz(p, zb, h); p.uhN = (p.uhN ?? 0) + 1;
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
