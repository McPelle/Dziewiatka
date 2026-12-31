// Kluby, które w sezonie 2026/27 grają u siebie na cudzym, dużo większym obiekcie. Pojemność klubu (`Klub.pojemnosc`) to liczba miejsc
// używana w meczach ligowych — z niej liczą się karnety, derby, sektor gości, cele sponsorów, atut boiska i kary. Pełna wielkość obiektu
// jest osobno (`Klub.pojemnoscObiektu`) i służy tylko do wyglądu i opisu. Stare kariery nie mają tego pola: zostaje własny stadion i dawne liczby.
import type { Klub } from "../engine/types";

export interface ObiektDomowy {
  stadion: string; adres: string;
  /** pełna pojemność obiektu */ pojemnoscObiektu: number;
  /** miejsca używane w meczach ligowych */ pojemnosc: number;
  /** klucz otoczenia z mapy */ otoczenie: string;
  /** własny stadion klubu i dlaczego na nim nie gra */ wlasny: string;
}

export const OBIEKTY_DOMOWE: Record<string, ObiektDomowy> = {
  // Ruch: twojslask.pl (19.10.2026: w sezonie 2026/27 mecze na Stadionie Śląskim, Cicha zamknięta od zimy 2022/23 przez stan masztu; 10 458 widzów z Odrą 16.10.2026)
  // i radarmeczy.pl (obiekt domowy: ul. Katowicka 10). Pojemność obiektu 54 378 — jak w spisie turniejów (gospodarzeTurniejow/dane/znani.ts).
  // MODEL: 12 000 miejsc — zwykłe mecze ligowe na tym stadionie nie przekraczały 11 tys. (goal.pl, sezon 2025/26, z wyniku wyszukiwania);
  // pojedynczy mecz z Wisłą w kwietniu 2026 (53 314) to wyjątek i nie wyznacza wpływów z sezonu.
  "Ruch Chorzów": { stadion: "Stadion Śląski", adres: "ul. Katowicka 10, 41-500 Chorzów", pojemnoscObiektu: 54378, pojemnosc: 12000, otoczenie: "obiekt:Stadion Śląski", wlasny: "Stadion przy ul. Cichej 6 — zamknięty" },
};

type KlubObiektu = Pick<Klub, "nazwa" | "pojemnosc"> & { pojemnoscObiektu?: number };
/** Pełna pojemność obiektu, na którym klub gra (do brył, tłumu i opisów). */
export const pojemnoscObiektu = (k: KlubObiektu): number => k.pojemnoscObiektu ?? k.pojemnosc;
/** Klucz otoczenia i bryły: obiekt domowy, gdy kariera ma go wpisany, inaczej nazwa klubu. */
export const kluczObiektu = (k: { nazwa: string; pojemnoscObiektu?: number }): string => (k.pojemnoscObiektu && OBIEKTY_DOMOWE[k.nazwa]?.otoczenie) || k.nazwa;

/** Nowa kariera: klub dostaje obiekt domowy sezonu 2026/27. */
export function nalozObiektDomowy(k: Klub): void {
  const o = OBIEKTY_DOMOWE[k.nazwa]; if (!o) return;
  k.stadion = o.stadion; k.adres = o.adres; k.pojemnosc = o.pojemnosc; k.pojemnoscObiektu = o.pojemnoscObiektu;
}

/** Otoczenie obiektów domowych z mapy (OpenStreetMap, ODbL, © autorzy OpenStreetMap; pobrane 31.12.2026) — kodowanie jak data/otoczenieOsm.ts. */
export const OTOCZENIE_OBIEKTOW: Record<string, string> = {
  "obiekt:Stadion Śląski": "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",
};
