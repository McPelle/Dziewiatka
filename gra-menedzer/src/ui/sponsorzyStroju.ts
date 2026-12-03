// Rozmieszczenie sponsorów na stroju meczowym — fasada UI nad generatorem reklam na strojach
// (src/engine/generatorReklamStroju: miejsca i limity wg regulaminu rozgrywek, TOP sponsorzy na koszulkę wg ważności umowy,
// reszta na stadion i do programu meczowego). Tu: wersja LIGOWA klubu (szczebel klub.poziom) — podglądy, portrety, prezentacja.
// Konkretny mecz (STS PP, UEFA…) — reklamyStroju(s, mecz, klubId) albo ui/naszywkiObraz.ts → strojMeczu.
// Klub gracza — z prawdziwych umów (s.sponsorzy); kluby AI — deterministycznie z nazwy klubu (fikcyjne marki z gry).
import type { Klub, Sponsor, StanGry } from "../engine/types";
import { rozmiescUmowy, umowyKlubu } from "../engine/generatorReklamStroju/rozmieszczenie";
import { zasadyReklam } from "../engine/generatorReklamStroju/zasady";

export type MiejsceSponsora = "piers" | "rekaw" | "plecyGora" | "plecyDol" | "spodenki" | "kark";
export const MIEJSCA_SPONSOROW: MiejsceSponsora[] = ["piers", "rekaw", "plecyGora", "plecyDol", "spodenki", "kark"];
export type SponsorzyStroju = Partial<Record<MiejsceSponsora, string>> & { producent?: string };

const ligowe = (poziom: number, sezon = 2026) => zasadyReklam({ rodzaj: "liga", poziom, nazwa: "", sezon, organizator: poziom === 1 ? "Ekstraklasa S.A." : poziom <= 4 ? "PZPN" : "ZPN" });

/** Rozmieszcza listę umów na miejscach stroju (wersja ligowa; bez poziomu — wszystkie 6 miejsc jak w ligach ZPN). */
export function rozmiescSponsorow(lista: Pick<Sponsor, "nazwa" | "typ" | "wartosc">[], poziom = 9): SponsorzyStroju {
  return rozmiescUmowy(lista, ligowe(poziom)).naKoszulce;
}

/** Sponsorzy na stroju klubu (wersja ligowa wg regulaminu jego ligi). */
export function sponsorzyStroju(s: Pick<StanGry, "mojKlub" | "sezon"> & { sponsorzy?: Sponsor[] } | null | undefined, klub: Pick<Klub, "id" | "nazwa" | "poziom">): SponsorzyStroju {
  const p = klub.poziom ?? 5;
  return rozmiescUmowy(umowyKlubu(s, klub), ligowe(p, s?.sezon), klub as Partial<Klub>).naKoszulce;
}

/** Klucz listy sponsorów (do pamięci podręcznej obrazów strojów: zmiana sponsorów = nowy obraz). */
export function kluczSponsorow(sp: SponsorzyStroju | undefined): string {
  if (!sp) return "";
  return [...MIEJSCA_SPONSOROW, "producent" as const].map((m) => sp[m] ?? "").join("~");
}
