// Migracja starych zapisów do modelu finansów generatorFinansow (wersja 1).
// Stary zapis rozpoznajemy po braku StanGry.ekonomia ORAZ po pensjach wyraźnie poniżej nowych stawek (mediana stosunku
// pensja / pensjaDla w ligach II–C < 0,6) — nowa gra bez pola `ekonomia` nie zostanie przeskalowana dwa razy.
// Skalowanie wg szczebla klubu: pensje (i pensje pełne wypożyczonych, dopłaty macierzystych) × PENSJA_BAZA/PENSJA_BAZA_STARA,
// kasa klubów × KASA_START/KASA_START_STARA, umowy sponsorskie gracza × SPONSOR_SEZON/SPONSOR_SEZON_STARY, limit płac
// budżetu zarządu jak pensje.
import type { StanGry } from "../types";
import { pensjaDla } from "../swiat";
import { KASA_START, KASA_START_STARA, PENSJA_BAZA, PENSJA_BAZA_STARA, SPONSOR_SEZON, SPONSOR_SEZON_STARY, zPoziomu } from "./stawki";
import { odswiezBudzety } from "./budzet";

const ratio = (nowe: readonly number[], stare: readonly number[], poziom: number) => zPoziomu(nowe, poziom) / Math.max(1, zPoziomu(stare, poziom));

/** Czy zapis ma jeszcze pensje sprzed reformy (mediana pensja/pensjaDla w ligach 3+ wyraźnie poniżej 1). */
export function starePensje(s: StanGry): boolean {
  const r: number[] = [];
  for (const k of Object.values(s.kluby ?? {})) {
    if (!k || k.poziom < 3 || k.poziom > 9) continue;
    for (const id of k.zawodnicy ?? []) { const z = s.zawodnicy?.[id]; if (z && z.pensja > 0 && z.umiej > 0) r.push(z.pensja / Math.max(1, pensjaDla(z.umiej, k.poziom))); }
    if (r.length > 400) break;
  }
  if (r.length < 20) return false;
  r.sort((a, b) => a - b);
  return r[Math.floor(r.length / 2)] < 0.6;
}

/** Zwraca true, gdy zapis przeliczono. Idempotentna (znacznik s.ekonomia.wersja). */
export function migrujEkonomie(s: StanGry): boolean {
  if ((s.ekonomia?.wersja ?? 0) >= 1) return false;
  const stary = starePensje(s);
  s.ekonomia = { ...(s.ekonomia ?? {}), wersja: 1 };
  if (!stary) return false;
  for (const k of Object.values(s.kluby)) {
    const fP = ratio(PENSJA_BAZA, PENSJA_BAZA_STARA, k.poziom);
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; if (!z) continue;
      z.pensja = Math.round(z.pensja * fP);
      if (z.pensjaPelna) z.pensjaPelna = Math.round(z.pensjaPelna * fP);
      if (z.doplataMacierzystego) z.doplataMacierzystego = Math.round(z.doplataMacierzystego * fP);
    }
    k.kasa = Math.round(k.kasa * ratio(KASA_START, KASA_START_STARA, k.poziom));
    if (k.raty?.length) for (const r of k.raty) r.kwota = Math.round(r.kwota * ratio(KASA_START, KASA_START_STARA, k.poziom));
  }
  const moj = s.kluby[s.mojKlub];
  if (moj) {
    const fS = ratio(SPONSOR_SEZON, SPONSOR_SEZON_STARY, moj.poziom);
    for (const sp of s.sponsorzy ?? []) { sp.wartosc = Math.round(sp.wartosc * fS); if (sp.premia) sp.premia.kwota = Math.round(sp.premia.kwota * fS); }
    if (s.budzetSezonu) { s.budzetSezonu.limitPlac = Math.round(s.budzetSezonu.limitPlac * ratio(PENSJA_BAZA, PENSJA_BAZA_STARA, moj.poziom)); s.budzetSezonu.transfery = Math.round(s.budzetSezonu.transfery * ratio(KASA_START, KASA_START_STARA, moj.poziom)); s.budzetSezonu.kasaStart = moj.kasa; }
    s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: "📒 Reforma finansów klubów: pensje w niższych ligach podniesiono do realnych stawek, a budżety klubów mają teraz pełną strukturę — dotacja gminy, sponsorzy, właściciel, bilety, bufet, sklepik, koszty sztabu, obiektu, sędziów i wyjazdów (Finanse → Struktura budżetu). Kasę i umowy przeliczono." } as StanGry["wiadomosci"][number]);
  }
  odswiezBudzety(s);
  return true;
}
