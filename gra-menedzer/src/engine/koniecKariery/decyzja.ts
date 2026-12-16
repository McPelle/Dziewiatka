// Koniec kariery (2.0.5) — JEDNA reguła decyzji dla wszystkich zawodników świata: zawodnicy klubów AI, kadra menedżera,
// wolni i postać gracza w karierze zawodnika (u niej wynik to sugestia i propozycja klubu — decyzję podejmuje gracz).
// Czynniki: wiek (próg wg szczebla i pozycji), kontuzje, forma względem ligi, brak ofert, rodzina/praca (stała cecha z DNA).
// Rzut jest deterministyczny (hasz osoby i sezonu) — ten sam zapis i ziarno dają te same decyzje, niezależnie od
// kolejności innych losowań w świecie.
import type { Zawodnik } from "../types";
import { haszDna } from "../dna";
import { zakresUmiej } from "../zakresUmiej";
import type { CzynnikiKonca, OcenaKonca } from "./typy";

const kl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Deterministyczny rzut 0..1 z klucza (bez Math.random). */
export const rzut = (klucz: string) => haszDna(klucz) / 4294967296;

/** Wiek, od którego zaczyna rosnąć szansa końca kariery: zawodowcy (Ekstraklasa, I liga) najwcześniej, amatorzy najpóźniej;
 *  bramkarze najdłużej, obrońcy i napastnicy nieco dłużej niż pomocnicy. */
export function progKonca(poziom: number, poz: string): number {
  const baza = poziom <= 2 ? 32 : poziom <= 4 ? 34 : poziom <= 6 ? 36 : 38;
  return baza + (poz === "BR" ? 3 : poz === "OBR" || poz === "NAP" ? 1 : 0);
}
/** Wiek, w którym prawie każdy na tym szczeblu już nie gra (klasy A–C: nawet 50+, bramkarze dłużej). */
export function maksKonca(poziom: number, poz: string): number {
  const baza = poziom <= 2 ? 40 : poziom <= 4 ? 42 : poziom <= 6 ? 45 : 50;
  return baza + (poz === "BR" ? 2 : 0);
}

/** Stała skłonność osoby do zejścia z boiska dla rodziny i pracy (0..1) — z DNA/id, nie zmienia się w trakcie gry. */
export function sklonnoscRodzinna(z: Pick<Zawodnik, "id" | "dna">): number { return rzut(`rodzina|${z.dna ?? z.id}`); }

/** Wejście oceny: `rynek` — „brak ofert” z prawdziwego rynku (kontrakty/oferty.ts: brakOfert, 0..1), liczony przez wołającego
 *  w obu trybach tą samą funkcją; bez niego (modele i testy rozkładu) — przybliżenie z poziomu względem ligi. */
export interface OpcjeOceny { najnizszy?: boolean; meczeSezonu?: number; kolejek?: number; rynek?: number }

/** Czynniki końca kariery dla zawodnika na szczeblu `poziom` (1 = Ekstraklasa). `najnizszy` — czy to najniższa liga ścieżki. */
export function czynnikiKonca(z: Zawodnik, poziom: number, o: OpcjeOceny = {}): CzynnikiKonca {
  const prog = progKonca(poziom, z.poz), maks = maksKonca(poziom, z.poz);
  const wiek = kl((z.wiek - prog + 1) / Math.max(1, maks - prog));
  const urazTeraz = kl((z.kontuzja ?? 0) / 16);
  const kontuzje = kl(urazTeraz * 0.7 + Math.min(0.5, (z.urazy ?? 0) * 0.04) * (z.wiek >= prog - 2 ? 1 : 0.3));
  const min = zakresUmiej(poziom)[0];
  const deficyt = kl((min - z.umiej) / 10);
  const minuty = o.kolejek ? kl(1 - (o.meczeSezonu ?? z.mecze ?? 0) / Math.max(1, o.kolejek * 0.4)) : 0;
  const forma = kl(deficyt * 0.75 + minuty * 0.25 * (z.wiek >= prog ? 1 : 0.2));
  // brak ofert: zawodowiec wypadający z poziomu rzadko schodzi do amatorów; amator z najniższej klasy nie ma już gdzie zejść
  const wypadl = z.umiej < min - 6;
  const oferty = o.rynek != null ? kl(o.rynek) : wypadl ? (poziom <= 4 ? 0.8 : o.najnizszy ? 1 : 0.25) : 0;
  const rodzina = sklonnoscRodzinna(z) * kl((z.wiek - 27) / 14);
  return { wiek, kontuzje, forma, oferty, rodzina };
}

/** Ocena końca kariery po sezonie (wspólna funkcja: sezon.ts dla świata i karieraZawodnika dla postaci gracza). */
export function ocenaKonca(z: Zawodnik, poziom: number, sezon: number, o: OpcjeOceny = {}): OcenaKonca {
  const prog = progKonca(poziom, z.poz), maks = maksKonca(poziom, z.poz);
  const c = czynnikiKonca(z, poziom, o);
  const r = rzut(`koniec|${z.id}|${z.dna ?? 0}|${sezon}`);
  const glowny = (Object.keys(c) as (keyof CzynnikiKonca)[]).reduce((a, b) => (c[b] * WAGI[b] > c[a] * WAGI[a] ? b : a), "wiek");
  if ((z as { koniecKariery?: boolean }).koniecKariery) return { szansa: 1, rzut: r, konczy: true, twardy: "orzeczenie", czynniki: c, glowny: "kontuzje", prog, maks };
  if (z.wiek >= maks + 4) return { szansa: 1, rzut: r, konczy: true, twardy: "wiek", czynniki: c, glowny: "wiek", prog, maks };
  let p = 0;
  if (z.wiek >= prog) {
    p = c.wiek * WAGI.wiek + c.kontuzje * WAGI.kontuzje + c.forma * WAGI.forma + c.oferty * WAGI.oferty + c.rodzina * WAGI.rodzina;
    if (z.wiek >= maks) p += 0.35; // po „wieku szczebla” zostają nieliczni
  } else if (z.wiek >= 30) {
    p = c.kontuzje * 0.12 + c.oferty * (poziom <= 4 ? 0.08 : 0.02) + c.rodzina * 0.03; // wcześniejsze zakończenie: urazy, brak klubu, rodzina
  }
  if (z.cechy?.includes("profesjonalista")) p *= 0.65; // dba o siebie — gra dłużej
  if (z.cechy?.includes("weteran")) p *= 0.9;
  const szansa = kl(p, 0, 0.95);
  return { szansa, rzut: r, konczy: r < szansa, czynniki: c, glowny, prog, maks };
}
const WAGI: Record<keyof CzynnikiKonca, number> = { wiek: 0.42, kontuzje: 0.22, forma: 0.14, oferty: 0.22, rodzina: 0.1 };

/** Opis czynnika (dla gracza). */
export const OPIS_CZYNNIKA: Record<keyof CzynnikiKonca, string> = {
  wiek: "wiek — organizm coraz wolniej się regeneruje",
  kontuzje: "kontuzje — każdy uraz leczy się dłużej",
  forma: "forma — liga zrobiła się za szybka",
  oferty: "brak ofert — kluby szukają młodszych",
  rodzina: "rodzina i praca — dom woła coraz częściej",
};
