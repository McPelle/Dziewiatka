// P67 — płatności warunkowe w umowie transferowej (klub kupujący → klub sprzedający), wypłacane automatycznie po spełnieniu
// warunku i księgowane w księdze finansów obu klubów (kategoria „transfery”). Te same zasady dla transferów AI–AI, sprzedaży
// zawodnika klubu gracza (oferta z bonusem) i transferów zawodnika kariery.
// Źródło: RSTP FIFA nie reguluje treści umów transferowych między klubami — warunkowe raty (awans, występy, gole, powołanie)
// to praktyka rynku; przepisy wymagają tylko, by całość rozliczeń przeszła przez FIFA TMS / Clearing House przy transferach
// międzynarodowych (do weryfikacji w KROKU 0). Progi i kwoty — model gry.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Rng } from "../generatorWydarzen/los";
import type { BonusTransferu } from "../generatorRynku/typy";
import { stanRynku } from "../generatorRynku/stan";
import { ksieguj } from "../ksiegaFinansow/ksiega";

export type WarunekBonusu = BonusTransferu["war"];
export interface PlatnoscWarunkowa { kwota: number; war: WarunekBonusu; prog?: number }
export const NAZWA_WARUNKU: Record<WarunekBonusu, string> = { mecze: "występy", awans: "awans kupującego", gole: "gole", kadra: "powołanie do reprezentacji" };

/** Opis warunku do wiadomości i UI. */
export const opisWarunku = (b: { war: WarunekBonusu; prog?: number }) =>
  b.war === "awans" ? "za awans kupującego" : b.war === "gole" ? `po ${b.prog ?? 8} golach w sezonie` : b.war === "kadra" ? "za powołanie do reprezentacji" : `po ${b.prog ?? 15} występach`;

/** Czy (i jaki) bonus warunkowy wpisują kluby do umowy — jedna reguła dla wszystkich transferów z kwotą. */
export function losujPlatnoscWarunkowa(z: Zawodnik, kwota: number, kupiec: Klub, r: Rng): PlatnoscWarunkowa | undefined {
  if (kwota < 15_000 || !r.szansa(0.3)) return undefined;
  const kw = Math.round(kwota * (0.1 + r.f() * 0.25) / 100) * 100;
  const x = r.f();
  if (kupiec.poziom > 1 && x < 0.35) return { kwota: kw, war: "awans" };
  if (z.poz === "NAP" && x < 0.6) return { kwota: kw, war: "gole", prog: r.int(6, 14) };
  if (z.wiek <= 23 && z.umiej >= 62 && x < 0.7) return { kwota: kw, war: "kadra" };
  return { kwota: kw, war: "mecze", prog: r.int(12, 22) };
}

/** Wpis bonusu do rejestru umów transferowych (rozliczenie: rozliczPlatnosciWarunkowe). */
export function zarejestrujPlatnosc(s: StanGry, z: Zawodnik, dla: Klub, pl: Klub, b: PlatnoscWarunkowa): void {
  const sez = s.koniecSezonu ? s.sezon + 1 : s.sezon;
  stanRynku(s).bon.push({ z: z.id, dla: dla.id, pl: pl.id, kw: b.kwota, war: b.war, prog: b.prog, pz: pl.poziom, do: sez + (b.war === "awans" || b.war === "kadra" ? 1 : 0), ...(b.war === "kadra" ? { k0: z.kadraStat?.mecze ?? 0 } : {}) });
}

/** Czy warunek bonusu jest spełniony dziś (`poSezonie` — rozliczenie po ostatniej kolejce, przed wyzerowaniem statystyk). */
export function warunekSpelniony(s: StanGry, b: BonusTransferu, poSezonie: boolean): boolean {
  const z = s.zawodnicy[b.z], pl = s.kluby[b.pl];
  if (!pl) return false;
  if (b.war === "awans") return pl.poziom < b.pz;
  if (!z || z.klubId !== pl.id) return false;
  if (b.war === "kadra") return (z.kadraStat?.mecze ?? 0) > (b.k0 ?? 0);
  if (!poSezonie || s.sezon !== b.do) return false;
  return b.war === "gole" ? (z.gole ?? 0) >= (b.prog ?? 8) : (z.mecze ?? 0) >= (b.prog ?? 15);
}

/** Wypłata z kasy płacącego, księgowanie po obu stronach. */
export function wyplacBonus(s: StanGry, b: BonusTransferu): void {
  const pl = s.kluby[b.pl], dla = s.kluby[b.dla]; if (!pl || !dla) return;
  pl.kasa -= b.kw; dla.kasa += b.kw;
  ksieguj(s, pl.id, -b.kw, "transfery"); ksieguj(s, dla.id, b.kw, "transfery");
}
/** Czy bonus jeszcze może wpaść (po terminie — wygasa). */
export const bonusAktywny = (s: StanGry, b: BonusTransferu, poSezonie: boolean) =>
  b.war === "mecze" || b.war === "gole" ? !(poSezonie && s.sezon >= b.do) : s.sezon <= b.do;
