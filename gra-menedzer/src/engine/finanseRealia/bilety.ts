// P86 — ceny biletów i karnetów: elastyczność popytu i strefy cenowe (model gry — brak przepisu o cenach; limity
// pojemności i sektora gości z ustawy o bezpieczeństwie imprez masowych liczy reszta gry). Jedna funkcja dla wszystkich
// klubów: kluby AI sprzedają po cenie bazowej szczebla (mnożnik 1 → bez zmian), klub gracza ustala mnożnik ceny.
// Elastyczność bazowa 0,4 (jak dotychczasowy model gry przy cenie bazowej), mniejsza na derbach i przy dobrej formie,
// większa przy złej pogodzie, słabej formie i w niedogodnej porze. Posiadacze karnetów zapłacili z góry — poza elastycznością.

export interface KontekstPopytu { derby?: boolean; forma?: number; /** mnożnik pogody z generatora (1 = dobra) */ pogoda?: number; /** godzina „HH:MM” */ godz?: string; mlodziez?: boolean }
export const ELASTYCZNOSC_BAZA = 0.4;

/** Elastyczność cenowa popytu na bilety w danym meczu (model). */
export function elastycznosc(k: KontekstPopytu = {}): number {
  let e = ELASTYCZNOSC_BAZA;
  if (k.derby) e *= 0.5;                                       // derby — kibic kupi bilet prawie za każdą cenę
  if (k.forma != null) e *= 1.2 - 0.4 * Math.max(0, Math.min(1, k.forma)); // forma 0..1 (punkty / możliwe)
  if (k.pogoda != null && k.pogoda < 0.9) e *= 1.25;           // deszcz, mróz — łatwiej zostać w domu
  if (k.godz) { const h = Number(k.godz.slice(0, 2)); if (h < 13 || h >= 21) e *= 1.1; } // wczesna albo późna pora
  return Math.round(e * 1000) / 1000;
}
/** Mnożnik popytu przy mnożniku ceny `cena` (1 = cena bazowa): cena^(−e), w granicach 0,55–1,25. */
export const mnoznikPopytu = (cena: number, e: number) => Math.max(0.55, Math.min(1.25, Math.pow(Math.max(0.3, cena), -e)));

/** Strefy cenowe stadionu: udział miejsc i mnożnik ceny (średnia ważona = 1, więc przychód przy cenie bazowej się nie zmienia);
 *  każda strefa ma własną wrażliwość na cenę (rodzinna najbardziej, główna najmniej). */
export interface Strefa { kod: "glowna" | "naprzeciw" | "zaBramka" | "rodzinna"; nazwa: string; udzial: number; cena: number; wrazliwosc: number }
export const STREFY: Strefa[] = [
  { kod: "glowna", nazwa: "Trybuna główna", udzial: 0.3, cena: 1.35, wrazliwosc: 0.7 },
  { kod: "naprzeciw", nazwa: "Trybuna naprzeciw", udzial: 0.3, cena: 1.0, wrazliwosc: 1.0 },
  { kod: "zaBramka", nazwa: "Za bramką (doping)", udzial: 0.25, cena: 0.7, wrazliwosc: 1.1 },
  { kod: "rodzinna", nazwa: "Sektor rodzinny", udzial: 0.15, cena: 0.6, wrazliwosc: 1.5 },
];
const SREDNIA = STREFY.reduce((a, z) => a + z.udzial * z.cena, 0);

export interface SprzedazBiletow { widzowie: number; mnoznikPrzychodu: number; strefy: { kod: Strefa["kod"]; nazwa: string; cena: number; sprzedane: number }[]; e: number }
/** Sprzedaż z bramki: `widzowie` — popyt przy cenie bazowej; zwraca widzów po cenie i średni mnożnik ceny sprzedanych
 *  biletów (przychód = sprzedane × cena bazowa szczebla × mnożnik ceny × mnożnik przychodu). */
export function sprzedazBiletow(widzowie: number, cena: number, k: KontekstPopytu = {}): SprzedazBiletow {
  const e = elastycznosc(k);
  const strefy = STREFY.map((z) => ({ kod: z.kod, nazwa: z.nazwa, cena: z.cena / SREDNIA, sprzedane: widzowie * z.udzial * mnoznikPopytu(cena, e * z.wrazliwosc) }));
  const razem = strefy.reduce((a, z) => a + z.sprzedane, 0);
  const przych = strefy.reduce((a, z) => a + z.sprzedane * z.cena, 0);
  return { widzowie: Math.round(razem), mnoznikPrzychodu: razem > 0 ? przych / razem : 1, strefy: strefy.map((z) => ({ ...z, sprzedane: Math.round(z.sprzedane) })), e };
}
