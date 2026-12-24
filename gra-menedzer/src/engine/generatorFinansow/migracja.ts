// Migracja starych zapisów do modelu finansów generatorFinansow (wersja 1).
// Stary zapis rozpoznajemy po braku StanGry.ekonomia ORAZ po pensjach wyraźnie poniżej nowych stawek (mediana stosunku
// pensja / pensjaDla w ligach II–C < 0,6) — nowa gra bez pola `ekonomia` nie zostanie przeskalowana dwa razy.
// Skalowanie wg szczebla klubu: pensje (i pensje pełne wypożyczonych, dopłaty macierzystych) × PENSJA_BAZA/PENSJA_BAZA_STARA,
// kasa klubów × KASA_START/KASA_START_STARA, umowy sponsorskie gracza × SPONSOR_SEZON/SPONSOR_SEZON_STARY, limit płac
// budżetu zarządu jak pensje.
import type { StanGry } from "../types";
import { pensjaDla } from "../swiat";
import { KASA_START, KASA_START_STARA, PENSJA_BAZA, PENSJA_BAZA_STARA, SPONSOR_SEZON, SPONSOR_SEZON_STARY, skalaGT, zPoziomu } from "./stawki";
import type { FinanseKlubuR } from "../finanseRealia/finansowanie";
import { odswiezBudzety } from "./budzet";

const ratio = (nowe: readonly number[], stare: readonly number[], poziom: number) => zPoziomu(nowe, poziom) / Math.max(1, zPoziomu(stare, poziom));

/** Czy zapis ma jeszcze pensje sprzed reformy (mediana pensja/pensjaDla w ligach 3+ wyraźnie poniżej 1). */
export function starePensje(s: StanGry): boolean {
  const r: number[] = [];
  for (const k of Object.values(s.kluby ?? {})) {
    if (!k || k.poziom < 3 || k.poziom > 9) continue;
    for (const id of k.zawodnicy ?? []) { const z = s.zawodnicy?.[id]; if (z && z.pensja > 0 && z.umiej > 0) r.push(z.pensja / Math.max(1, pensjaDla(z.umiej, k.poziom, s))); }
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

/** 2.1.21 — stary zapis przechodzi na skalę ekonomii GT 2025/26 (stawki.skalaGT) na przełomie sezonu (nowySezon, przed
 *  awansami i spadkami). Jednorazowo, wg szczebla klubu w kończącym się sezonie: pensje (i pensje pełne wypożyczonych,
 *  dopłaty macierzystych) × mnożnik pensji szczebla; kasa, kredyt, pożyczka właściciela i kapitał własny netto × mnożnik
 *  kosztów — dług i poduszka zostają w tej samej proporcji do budżetu (gracz nie dostaje nagle ×2 kasy ani ×2 długu).
 *  Raty transferowe bez zmian (krajowy cennik transferów się nie zmienia). Limit płac zarządu gracza jak pensje.
 *  Zwraca true, gdy przeliczono (potem flaga s.skalaGT = 1 — idempotentna). */
export function migrujSkaleGT(s: StanGry): boolean {
  if (s.skalaGT) return false;
  const nowe = { skalaGT: 1 };
  for (const k of Object.values(s.kluby)) {
    const fP = skalaGT(nowe, k.poziom, "pensje"), fK = skalaGT(nowe, k.poziom, "koszty");
    if (fP !== 1) for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; if (!z) continue;
      z.pensja = Math.round(z.pensja * fP / 10) * 10;
      if (z.pensjaPelna) z.pensjaPelna = Math.round(z.pensjaPelna * fP / 10) * 10;
      if (z.doplataMacierzystego) z.doplataMacierzystego = Math.round(z.doplataMacierzystego * fP / 10) * 10;
    }
    if (fK !== 1) {
      k.kasa = Math.round(k.kasa * fK);
      const f = (k as typeof k & { finR?: FinanseKlubuR }).finR;
      if (f?.kredyt) { f.kredyt.saldo = Math.round(f.kredyt.saldo * fK); f.kredyt.rata = Math.round(f.kredyt.rata * fK); }
      if (f?.pozyczka) { f.pozyczka.saldo = Math.round(f.pozyczka.saldo * fK); f.pozyczka.rata = Math.round(f.pozyczka.rata * fK); }
      if (f?.kwnPoprz != null) f.kwnPoprz = Math.round(f.kwnPoprz * fK);
    }
  }
  const moj = s.kluby[s.mojKlub];
  if (moj && s.budzetSezonu) {
    s.budzetSezonu.limitPlac = Math.round(s.budzetSezonu.limitPlac * skalaGT(nowe, moj.poziom, "pensje"));
    s.budzetSezonu.transfery = Math.round(s.budzetSezonu.transfery * skalaGT(nowe, moj.poziom, "koszty"));
    s.budzetSezonu.kasaStart = moj.kasa;
  }
  s.skalaGT = 1;
  odswiezBudzety(s);
  return true;
}
/** Komunikat dla gracza po migrujSkaleGT (na końcu przełomu sezonu — po przycięciu skrzynki). */
export function komunikatSkaliGT(s: StanGry): void {
  s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: "📒 Nowa skala finansów Ekstraklasy i I ligi (raporty Grant Thornton 2025/26): budżety, pensje i koszty klubów tych lig rosną od nowego sezonu. Pensje kontraktów i stan kasy przeliczono w tej samej proporcji (Finanse → Struktura budżetu)." } as StanGry["wiadomosci"][number]);
}
