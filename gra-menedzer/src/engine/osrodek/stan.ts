// Stan ośrodka klubu gracza (s.osrodek — pole opcjonalne, tworzone leniwie; stare zapisy działają bez migracji):
// wybrany komplet siatek bramkowych i historia zakupów. Koszt zakupu schodzi z kasy klubu.
import type { StanGry } from "../types";
import { dostepneSiatki, kosztSiatki, siatkaKlubu, type SiatkaSpec, type WyborSiatki } from "./siatki";
import { barwyKlubu } from "../../data/barwy";

export interface StanOsrodka { wersja: 1; siatka?: WyborSiatki; zakupy?: { sezon: number; opis: string; koszt: number }[] }

export function stanOsrodka(s: StanGry): StanOsrodka { return (s.osrodek ??= { wersja: 1 }); }
const barwy = (s: StanGry, id: string): [string, string] => s.kluby[id]?.barwyWlasne ?? barwyKlubu(s.kluby[id]?.nazwa ?? "");

/** Siatka na stadionie klubu (gracza: wybór, inni: DNA). */
export function siatkaNaStadionie(s: StanGry | null, klubId: string, klub?: { nazwa: string; poziom: number; barwyWlasne?: [string, string] }): SiatkaSpec {
  const k = klub ?? s?.kluby[klubId];
  if (!k) return siatkaKlubu({ nazwa: klubId, poziom: 5 }, ["#c8102e", "#ffffff"]);
  const b: [string, string] = k.barwyWlasne ?? (s?.kluby[klubId] ? barwy(s, klubId) : barwyKlubu(k.nazwa));
  return siatkaKlubu(k, b, s && s.mojKlub === klubId ? s.osrodek?.siatka : null);
}

/** Zakup nowego kompletu siatek (klub gracza). Zwraca komunikat. */
export function kupSiatki(s: StanGry, w: WyborSiatki): { ok: boolean; tekst: string } {
  const k = s.kluby[s.mojKlub]; if (!k) return { ok: false, tekst: "Brak klubu." };
  const d = dostepneSiatki(k.poziom);
  if (!d.wzory.includes(w.wzor) || !d.kolory.includes(w.kolor) || !d.napiecia.includes(w.napiecie)) return { ok: false, tekst: "Na tym szczeblu takiego kompletu nikt nie zamontuje." };
  const koszt = kosztSiatki(w, k.poziom);
  if (k.kasa < koszt) return { ok: false, tekst: "Za mało pieniędzy w kasie klubu." };
  k.kasa -= koszt;
  const st = stanOsrodka(s);
  st.siatka = { ...w, kupiono: { sezon: s.sezon, koszt } };
  (st.zakupy ??= []).push({ sezon: s.sezon, opis: `siatki: ${w.wzor}, ${w.kolor}, ${w.napiecie}`, koszt });
  if (st.zakupy.length > 12) st.zakupy.splice(0, st.zakupy.length - 12);
  return { ok: true, tekst: `Nowe siatki zamówione i zawieszone przed najbliższym meczem u siebie (${koszt.toLocaleString("pl-PL")} zł).` };
}
