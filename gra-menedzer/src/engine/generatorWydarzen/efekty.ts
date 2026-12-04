// Skutki wydarzeń: zmiana nastrojów, finansów, dostępności, urazy. Każdy zwraca krótki opis do wiadomości („Skutki: …”).
import { losujUraz, nadajUraz } from "../urazy";
import type { StanGry, Zawodnik } from "../types";
import { zl } from "./teksty";

const ogr = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const znak = (d: number) => (d > 0 ? `+${Math.round(d)}` : `−${Math.abs(Math.round(d))}`); // Audyt 2026: typograficzny minus (spójnie z „kasa −…”)

export function morale(z: Zawodnik | undefined, d: number): string {
  if (!z || !d) return ""; z.morale = ogr(z.morale + d); return `${z.nazwisko}: morale ${znak(d)}`;
}
export function moraleDruzyny(s: StanGry, d: number, poza: string[] = []): string {
  if (!d) return "";
  for (const id of s.kluby[s.mojKlub].zawodnicy) if (!poza.includes(id)) { const z = s.zawodnicy[id]; if (z) z.morale = ogr(z.morale + d); }
  return `morale drużyny ${znak(d)}`;
}
export function relacja(z: Zawodnik | undefined, d: number): string {
  if (!z || !d) return ""; z.relacja = ogr((z.relacja ?? 60) + d); return `${z.nazwisko}: zaufanie do trenera ${znak(d)}`;
}
export function zarzad(s: StanGry, d: number): string { if (!d) return ""; s.zarzad = ogr(s.zarzad + d); return `zaufanie zarządu ${znak(d)}`; }
export function kibice(s: StanGry, d: number): string { if (!d) return ""; s.zaufanieKibicow = ogr((s.zaufanieKibicow ?? 60) + d); return `zaufanie kibiców ${znak(d)}`; }
export function kasa(s: StanGry, d: number): string { if (!d) return ""; s.kluby[s.mojKlub].kasa += d; return `kasa ${d > 0 ? "+" : "−"}${zl(Math.abs(d))}`; }
export function zgranie(z: Zawodnik | undefined, d: number): string { if (!z || !d) return ""; z.zgranie = ogr((z.zgranie ?? 80) + d); return ""; }
/** Odsunięcie / nieobecność do najbliższego meczu (lista jest czyszczona po kolejce). */
export function nieobecny(s: StanGry, z: Zawodnik | undefined, powod: string): string {
  if (!z) return ""; s.niedostepni[z.id] = powod; // silnik sam usuwa niedostępnych ze składu przed meczem
  return `${z.nazwisko} nie zagra w najbliższym meczu`;
}
/** Lekki uraz (realny typ i czas z engine/urazy.ts). */
export function uraz(s: StanGry, z: Zawodnik | undefined, ciezki = false): string {
  if (!z || z.kontuzja > 0) return "";
  const u = losujUraz(s, z, ciezki ? { ciezki: true } : { lekki: true, murawa: s.kluby[s.mojKlub]?.murawa });
  nadajUraz(s, z, u.typ, u.dni, u.ciezki);
  z.urazy = (z.urazy ?? 0) + 1;
  return `${z.nazwisko}: ${u.typ} (ok. ${u.dni} dni przerwy)`;
}
export const skutki = (...t: string[]) => { const x = t.filter(Boolean); return x.length ? ` Skutki: ${x.join(", ")}.` : ""; };
