// Karuzela trenerska — stan w zapisie (s.karuzela, tworzony leniwie) i pomocnicze: wiadomość, teksty bez powtórek.
import type { StanGry } from "../types";
import type { StanKaruzeli } from "./typy";

export function stanKaruzeli(s: StanGry): StanKaruzeli {
  const k = (s.karuzela ??= { tymczasowi: {}, zmiany: [], ustawienia: {}, rozstania: [], renomaMod: 0, pamiec: [] });
  k.tymczasowi ??= {}; k.zmiany ??= []; k.ustawienia ??= {}; k.rozstania ??= []; k.pamiec ??= []; k.renomaMod ??= 0;
  return k;
}

/** Wiadomość do skrzynki (bez importu sezon.ts — moduł jest wołany z sezonu; cykl importów). */
export function wiad(s: StanGry, tekst: string) {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
}

/** Wybór wariantu z puli z pamięcią ostatnio użytych (żeby te same zdania nie wracały co tydzień). */
export function wariant(s: StanGry, klucz: string, pula: readonly string[], los: () => number = Math.random): string {
  if (!pula.length) return "";
  const k = stanKaruzeli(s);
  const wolne = pula.map((t, i) => i).filter((i) => !k.pamiec.includes(`${klucz}#${i}`));
  const z = wolne.length ? wolne : pula.map((_, i) => i);
  const i = z[Math.floor(los() * z.length)];
  k.pamiec.unshift(`${klucz}#${i}`);
  if (k.pamiec.length > 160) k.pamiec.length = 160;
  return pula[i];
}

/** Złożenie zdania z kilku pul (kompozycyjnie — liczba kombinacji rośnie mnożnikowo). */
export function zloz(s: StanGry, klucz: string, ...pule: (readonly string[])[]): string {
  return pule.map((p, i) => wariant(s, `${klucz}.${i}`, p)).filter(Boolean).join(" ");
}

export const RANGA_LIC = { C: 0, B: 1, A: 2, PRO: 3 } as const;
