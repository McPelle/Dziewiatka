// Zapis statystyk meczu po końcowym gwizdku (hak w statystykiLigowe/rejestr.ts — adaptery meczu szybkiego i na żywo,
// wołane z engine/mecz.ts dla każdego meczu gry). Lista lekka: mecze śledzonych klubów (liga gracza + jego zespoły),
// maks. MAKS najnowszych. P45: mecz klubu gracza liczony modelem na żywo dostaje analizę (mapa strzałów, mapy ciepła)
// także wtedy, gdy nie był oglądany — relacja po meczu wygląda tak samo w każdej karierze.
import type { StanGry } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { analizaDlaWyniku, zapiszAnalize } from "../realizmMeczu/analiza";
import type { ZapisStatMeczu } from "./typy";
import { zapiszProtokol } from "../relacjaMeczu/protokol";
import { zapiszPowtorke } from "../relacjaMeczu/powtorka";
import "../relacjaMeczu/inneBoiska"; // 2.1.22 (P51): rejestruje hak „wyniki z innych boisk” (sezon.ts)

export const MAKS_ZAPISOW = 80;
type ZeStatami = StanGry & { statyMeczow?: ZapisStatMeczu[] };

export const zapisaneStaty = (s: StanGry): ZapisStatMeczu[] => (s as ZeStatami).statyMeczow ?? [];

function dopisz(s: StanGry, z: ZapisStatMeczu) {
  const x = s as ZeStatami;
  const l = (x.statyMeczow ?? []).filter((a) => !(a.sezon === z.sezon && a.kolejka === z.kolejka && a.dom === z.dom && a.gosc === z.gosc));
  l.unshift(z); x.statyMeczow = l.slice(0, MAKS_ZAPISOW);
}

/** Mecz modelem na żywo (oglądany, z oczu zawodnika, tło). */
export function zapiszMeczNaZywo(s: StanGry, m: MeczLive, sledzony: boolean) {
  if (!sledzony) return;
  const st = m.staty; const pos = Math.round((st.posD / Math.max(1, st.posD + st.posN)) * 100);
  dopisz(s, {
    sezon: s.sezon, kolejka: s.kolejka, dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg, model: "naZywo",
    pos, strz: [...st.strz], celne: [...st.celne], xg: [Math.round(st.xg[0] * 100) / 100, Math.round(st.xg[1] * 100) / 100],
    faule: [...st.faule], spalone: [...st.spalone], rozne: [...st.rozne], obrony: [...st.obrony],
    ...(m.stP ? { d: JSON.parse(JSON.stringify(m.stP.d)) } : {}),
  });
  const moj = m.dom.klubId === s.mojKlub || m.gosc.klubId === s.mojKlub;
  if (moj) { try { zapiszProtokol(s, m); zapiszPowtorke(s, m); } catch { /* dodatek */ } } // 2.1.22 (P47, P50): protokół i powtórka
  if (moj && !analizaDlaWyniku(s, { dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg })) zapiszAnalize(s, m);
}

/** Mecz modelem szybkim (Poisson z siły składów) — tylko wynik i xG; pełnych statystyk ten model nie liczy (P52). */
export function zapiszMeczSzybki(s: StanGry, a: { dom: string; gosc: string; gd: number; gg: number; xg?: [number, number] }, sledzony: boolean) {
  if (!sledzony) return;
  dopisz(s, { sezon: s.sezon, kolejka: s.kolejka, dom: a.dom, gosc: a.gosc, gd: a.gd, gg: a.gg, model: "szybki", ...(a.xg ? { xg: [Math.round(a.xg[0] * 100) / 100, Math.round(a.xg[1] * 100) / 100] as [number, number] } : {}) });
}

/** Zapis statystyk dla wyniku (relacja po meczu): para, wynik i sezon. */
export function statyDlaWyniku(s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }): ZapisStatMeczu | undefined {
  return zapisaneStaty(s).find((a) => a.dom === w.dom && a.gosc === w.gosc && a.gd === w.gd && a.gg === w.gg && a.sezon === s.sezon);
}
