// P99 (2.1.21) — FIFA Club Protection Programme: odszkodowanie dla klubu za uraz zawodnika na zgrupowaniu kadry A.
// RSTP FIFA zał. 1 art. 2 ust. 1 (klub nie dostaje rekompensaty za samo zwolnienie), ust. 3 (ubezpieczenie — klub),
// ust. 4 (uraz w okresie zwolnienia na mecz kadry A → czasowa całkowita niezdolność → odszkodowanie FIFA wg biuletynu).
// Biuletyn techniczny FIFA Club Protection Programme 2023–2026 (okólnik 1852): niezdolność > 28 kolejnych dni, pierwsze
// 28 dni bez świadczenia, dziennie pro rata stałej pensji, najwyżej 20 548 EUR dziennie przez najwyżej 365 dni (do 7,5 mln EUR);
// zawodnicy amatorzy nie są objęci. Jedna funkcja dla każdego klubu (gracza i AI), kadry Polski i obcych federacji.
import type { StanGry, Zawodnik } from "../types";
import { naMiesiac } from "../przepisyKadrowe/pensje";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { KURS_EURO } from "../trybunyKibicow/uefa";
import { wiescK } from "../kontrakty/stan";
import { imieINazwisko } from "../odmiana";
import { zl } from "../losuj";

export const CPP = { karencjaDni: 28, maksDni: 365, dziennieEur: 20_548, maksEur: 7_500_000 } as const;

/** Kwota odszkodowania (zł) za uraz na `dni` dni odniesiony na zgrupowaniu kadry `kat` (0 — poza programem). */
export function odszkodowanieCPP(s: StanGry, z: Zawodnik, dni: number, kat: string): number {
  if (kat !== "A" || z.kontraktTyp !== "zawodowy" || !z.klubId || dni <= CPP.karencjaDni) return 0;
  const k = s.kluby[z.klubId]; if (!k) return 0;
  const dzienna = Math.min((naMiesiac(s, z.pensja, k.poziom) * 12) / 365, CPP.dziennieEur * KURS_EURO);
  const dniPlatne = Math.min(CPP.maksDni, dni - CPP.karencjaDni);
  return Math.round(Math.min(dzienna * dniPlatne, CPP.maksEur * KURS_EURO) / 100) * 100;
}
/** Wypłata dla klubu, w którym zawodnik jest zarejestrowany (z księgowaniem); zwraca kwotę. */
export function wyplacCPP(s: StanGry, z: Zawodnik, dni: number, kat: string): number {
  const kw = odszkodowanieCPP(s, z, dni, kat); if (kw <= 0) return 0;
  const k = s.kluby[z.klubId!]; k.kasa += kw; ksieguj(s, k.id, kw, "inne");
  const tresc = `Program ochrony klubów FIFA: ${imieINazwisko(z)} doznał urazu na zgrupowaniu reprezentacji (przerwa ponad 28 dni) — ${k.nazwa} dostaje odszkodowanie ${zl(kw)} (pensja za okres niezdolności po 28 dniach).`;
  if (s.karieraZawodnika?.zawodnikId === z.id) wiescK(s, z.id, "🛡", tresc);
  else if (k.id === s.mojKlub && !s.karieraZawodnika) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🛡 ${tresc}` });
  return kw;
}
