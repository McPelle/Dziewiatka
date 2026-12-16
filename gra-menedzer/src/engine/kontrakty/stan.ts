// Kontrakty (2.0.2) — stan w StanGry.kontrakty (leniwy), deterministyczna losowość z ziarna stanu, wiadomości dla zawodnika.
import type { StanGry } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import type { StanKontraktow } from "./typy";

export function stanKontraktow(s: StanGry): StanKontraktow {
  const st = (s.kontrakty ??= { wersja: 1, n: 0, oferty: [], spory: [], portfele: {}, prezentacje: [], wiesci: {}, ostatniaGeneracja: {} });
  st.oferty ??= []; st.spory ??= []; st.portfele ??= {}; st.prezentacje ??= []; st.wiesci ??= {}; st.ostatniaGeneracja ??= {};
  return st;
}

/** Licznik dnia gry. */
export const dzienK = (s: StanGry): number => s.licznikDni ?? 0;
/** Los stały dla (sezon, dzień, kontekst) — ten sam stan = ten sam wynik. */
export const losK = (s: StanGry, ...cz: (string | number)[]): Rng => rng(`kontrakty|${s.sezon}|${dzienK(s)}|${cz.join("|")}`);
export const nowyIdK = (s: StanGry, pref: string) => { const st = stanKontraktow(s); st.n = (st.n + 1) >>> 0; return `${pref}${dzienK(s).toString(36)}${st.n.toString(36)}`; };

/** Wiadomość dla zawodnika (tryb gry ją odbiera: kariera zawodnika — dziennik i raport dnia, menedżer — skrzynka). */
export function wiescK(s: StanGry, zid: string, ikona: string, tekst: string) {
  const l = (stanKontraktow(s).wiesci[zid] ??= []);
  l.push({ ikona, tekst }); if (l.length > 30) l.splice(0, l.length - 30);
}
export function odbierzWiesci(s: StanGry, zid: string): { ikona: string; tekst: string }[] {
  const st = s.kontrakty; if (!st?.wiesci[zid]?.length) return [];
  const l = st.wiesci[zid]; delete st.wiesci[zid]; return l;
}
export const r100 = (x: number) => Math.round(x / 100) * 100;
export const r10 = (x: number) => Math.round(x / 10) * 10;
