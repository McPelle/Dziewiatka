// Typy generatora Wydziału Gier i Dyscypliny. Stan w StanGry.dyscyplina (pole opcjonalne — stare zapisy dostają
// pusty stan przy pierwszym użyciu / w migracji zapisu).
import type { OsobaSwiata } from "../generatorSwiata/osoby";

/** KL — Komisja Ligi Ekstraklasy, KD — Komisja Dyscyplinarna PZPN, WD — Wydział Dyscypliny ZPN/podokręgu,
 *  WG — Wydział Gier (weryfikacja zawodów, protesty), KO — Komisja Odwoławcza. */
export type KodOrganu = "KL" | "KD" | "WD" | "WG" | "KO";

export type StatusOdwolania = "mozliwe" | "zlozone" | "utrzymane" | "zlagodzone" | "uchylone" | "prawomocne";

export interface Orzeczenie {
  id: string;
  sezon: number;
  kolejka: number;          // kolejka (0-indeks), po której zapadło
  organ: KodOrganu;
  nrUchwaly: string;        // „Uchwała nr 145/WD/2026”
  podmiot: "zawodnik" | "trener" | "klub" | "kibice";
  klubId: string;
  osobaId?: string;         // id zawodnika (podmiot zawodnik)
  osoba?: string;           // imię i nazwisko (mianownik)
  tresc: string;            // sentencja: „dyskwalifikacja 2 meczów — poważny rażąco nieczysty faul”
  podstawa: string;         // podstawa (bez nieweryfikowanych numerów artykułów)
  pewne: boolean;           // czy wymiar/podstawa potwierdzone w źródle (przepisy.ts)
  wymiar?: number;          // mecze dyskwalifikacji / zakazu
  kwota?: number;           // kara pieniężna (zł)
  pkt?: number;             // odjęte punkty
  moje: boolean;            // dotyczy klubu gracza
  odwolanie?: { status: StatusOdwolania; termin: number; oplata: number; decyzja?: number; uzasadnienie?: string;
    /** 2.1.21 (P26): rygor natychmiastowej wykonalności (RD art. 141), wstrzymana część kary (art. 144 § 6), skład II instancji, kto zdecydował */
    rygor?: boolean; wstrzymane?: number; sklad?: string; decydent?: "gracz" | "klub" };
  korupcja?: boolean;       // łatka 1.17: kara za korupcję — nie ulega zatarciu (RD art. 167 § 1)
  zatarte?: boolean;        // łatka 1.17: zatarta po 3 latach — wykreślona z ewidencji (RD art. 167)
}

export interface Komunikat {
  id: string;
  sezon: number;
  kolejka: number;
  organ: KodOrganu;
  nazwaOrganu: string;
  dopOrganu?: string;        // dopełniacz: „Komunikat nr 7/… Wydziału Dyscypliny …”
  nr: string;               // „Komunikat nr 7/2026/2027”
  data: string;             // „23.09.2026”
  sklad: string[];          // „przewodniczący: Jan Kowalski”, „członek: …”
  orzeczenia: string[];     // id orzeczeń
  pouczenie?: string;
}

export interface ProtestAI {
  id: string; sezon: number; kolejka: number; liga: number;
  skarzacy: string; obwiniony: string; powod: string; zasadny: boolean; decyzja: number;
  etap: "WG" | "KO"; status: "rozpatrywany" | "uwzgledniony" | "oddalony";
}

export interface StanDyscypliny {
  wersja: 1;
  sezon: number;
  ostatnio?: number;                        // sezon*1000 + kolejka ostatniego przebiegu (ochrona przed dublem)
  nrUchwal: Record<string, number>;         // licznik uchwał w roku (klucz: organ|rok)
  nrKomunikatow: Record<string, number>;    // licznik komunikatów w sezonie (klucz: organ)
  orzeczenia: Orzeczenie[];                 // najnowsze na początku (limit)
  komunikaty: Komunikat[];
  migawka: Record<string, [number, number]>; // zawodnik → [żółte, pauza] na początku kolejki (przed meczami)
  migawkaKolejka?: number;                  // sezon*1000 + kolejka, z której pochodzi migawka
  trener: { zolte: number; zakaz: number; odKolejki: number };
  niestawienia: Record<string, number>;     // klub → liczba niestawień w sezonie
  incydentyKolejek: number;                 // mecze klubu gracza z incydentami kibiców w sezonie
  protesty: ProtestAI[];
  osoby: Record<string, OsobaSwiata>;        // składy orzekające (DNA)
}
