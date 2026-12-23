// P56 (2.1.20): rehabilitacja z decyzjami — operacja albo leczenie zachowawcze (urazy ciężkie), pełna rehabilitacja albo
// szybszy powrót (pozostałe), konsultacja u specjalisty. Decyduje menedżer (własny zawodnik) albo zawodnik-gracz z lekarzem
// klubu (kariera zawodnika); kluby AI — pełna rehabilitacja (jak dotąd). MODEL GRY bez nowych liczb:
//  • szybszy powrót / zachowawczo: powrót w dniu „pełnego treningu z drużyną” (istniejący etap urazu: urazy.ts — 85% czasu
//    przerwy); ryzyko nawrotu w tym samym 21-dniowym oknie po powrocie (urazy.ts: ryzykoNawrotu) rośnie proporcjonalnie do
//    skróconych dni (1 + dni/21);
//  • konsultacja u specjalisty: jak jeden poziom fizjoterapeuty więcej (losujUraz: −4,5% czasu przerwy na poziom); koszt =
//    koszt wyjazdu jak wyjazd skauta na mecz rywala (skauting.ts: analizaRywala — kosztMisji „Moje województwo” / 4).
import type { StanGry, Zawodnik } from "./types";
import { dzisiaj } from "./urazy";
import { kosztMisji } from "./skauting";
import { ksieguj } from "./ksiegaFinansow/ksiega";
import { imieINazwisko } from "./odmiana";

export const SKROT_SPECJALISTY = 0.045; // = efekt jednego poziomu fizjoterapeuty w losujUraz
export const OKNO_NAWROTU = 21;

export interface OpcjeRehab { ciezki: boolean; pozostalo: number; skrotDni: number; kosztSpecjalisty: number; decyzja: string; spec: boolean; decyduje: boolean }
export function decydujeORehab(s: StanGry, z: Zawodnik): boolean {
  if (s.karieraZawodnika) return s.karieraZawodnika.zawodnikId === z.id;
  return z.klubId === s.mojKlub;
}
export const kosztSpecjalisty = (s: StanGry) => Math.max(150, Math.round(kosztMisji(s, "Moje województwo") / 4 / 50) * 50);

export function opcjeRehabilitacji(s: StanGry, z: Zawodnik): OpcjeRehab | null {
  const u = z.uraz; if (!u) return null;
  const dz = dzisiaj(s); const pozostalo = Math.max(0, u.do - dz);
  const skrot = u.pelny != null && !u.decyzja ? Math.max(0, u.do - Math.max(dz, u.pelny)) : 0;
  return { ciezki: !!u.ciezki, pozostalo, skrotDni: skrot, kosztSpecjalisty: kosztSpecjalisty(s), decyzja: u.decyzja ?? (u.ciezki ? "operacja" : "pelna"), spec: !!u.spec, decyduje: decydujeORehab(s, z) };
}

/** Decyzja o rehabilitacji. „szybka” / „zachowawcza” skraca do etapu pełnego treningu (raz), „pelna” / „operacja” — jak dotąd. */
export function wybierzRehabilitacje(s: StanGry, zid: string, d: "pelna" | "szybka" | "operacja" | "zachowawcza"): string | null {
  const z = s.zawodnicy[zid]; const u = z?.uraz; if (!z || !u) return "Zawodnik nie leczy urazu.";
  if (!decydujeORehab(s, z)) return "O leczeniu decyduje klub zawodnika.";
  if (u.decyzja) return "Decyzja o leczeniu już zapadła.";
  if ((d === "operacja" || d === "zachowawcza") !== !!u.ciezki) return u.ciezki ? "Przy tym urazie lekarz proponuje operację albo leczenie zachowawcze." : "Ten uraz leczy się rehabilitacją — pełną albo przyspieszoną.";
  u.decyzja = d;
  if (d === "szybka" || d === "zachowawcza") {
    const skrot = Math.max(0, u.do - Math.max(dzisiaj(s), u.pelny ?? u.do));
    if (skrot > 0) { u.do -= skrot; z.skrotRehab = skrot; z.kontuzja = Math.max(1, Math.ceil((u.do - dzisiaj(s)) / 7)); u.kol = z.kontuzja; }
  }
  return null;
}

/** Konsultacja u specjalisty (raz na uraz): krótsza przerwa jak przy lepszym fizjoterapeucie; wyjazd organizuje i opłaca klub
 *  (obie kariery). */
export function konsultacjaSpecjalisty(s: StanGry, zid: string): string | null {
  const z = s.zawodnicy[zid]; const u = z?.uraz; if (!z || !u) return "Zawodnik nie leczy urazu.";
  if (!decydujeORehab(s, z)) return "O leczeniu decyduje klub zawodnika.";
  if (u.spec) return "Konsultacja już była.";
  const k = z.klubId ? s.kluby[z.klubId] : undefined; const c = kosztSpecjalisty(s);
  if (!k || k.kasa < c) return "Klub nie ma środków na wyjazd do specjalisty.";
  k.kasa -= c; ksieguj(s, k.id, -c, "sztab");
  const dz = dzisiaj(s); const zost = Math.max(0, u.do - dz); const minus = Math.round(zost * SKROT_SPECJALISTY);
  u.spec = true; if (minus > 0) { u.do -= minus; if (u.pelny != null) u.pelny = Math.min(u.pelny, u.do); if (u.indyw != null) u.indyw = Math.min(u.indyw, u.do); }
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🩺 ${imieINazwisko(z)} na konsultacji u specjalisty (${c.toLocaleString("pl")} zł) — plan leczenia dopracowany${minus > 0 ? `, powrót o ${minus} ${minus === 1 ? "dzień" : "dni"} wcześniej` : ""}.` });
  return null;
}
