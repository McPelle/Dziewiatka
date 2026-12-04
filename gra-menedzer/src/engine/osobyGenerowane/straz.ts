// Rdzeń strażnika „DANE: od III ligi w dół nie wczytujemy prawdziwych ludzi”. Bez importów z swiat/sezon (woła go nowaGra).
// Zasada dotyczy danych, nie przebiegu gry: prawdziwy zawodnik lub trener, który w trakcie gry trafi do III ligi i niżej
// (spadek klubu, transfer, zatrudnienie), pozostaje prawdziwą osobą — tak jak w rzeczywistości.
//  • „start” (nowa gra, start kariery): osoby GENEROWANE w klubach III ligi i niżej nie mogą nosić imienia i nazwiska
//    prawdziwej osoby z danych gry — dostają inne imię (nazwisko regionalne zostaje);
//  • „migracja” (stare zapisy): osoby wczytane kiedyś z danych klubów niższych lig (dawne rostery III ligi–klasy B,
//    dawni prawdziwi trenerzy niższych lig) dostają tożsamość generowaną. Osób z danych Ekstraklasy–2. Ligi nie ruszamy.
import { haszDna } from "../dna";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czyOsobaDanychNizszych, czyRealnaOsoba, kluczOsoby, realneWyzsze } from "./realne";
import { klubGenerowany, nowaTozsamosc } from "./osoby";
import { imieINazwisko } from "../odmiana";

export type TrybOdrealnienia = "start" | "migracja";
export interface RaportOdrealnienia { zawodnicy: number; trenerzy: number; sztab: number }
export interface HakiOdrealnienia {
  /** Trener AI z danych niższych lig (stary zapis) — pełna wymiana (nowy szkoleniowiec z generowaną historią). */
  trenerDanychNizszych?: (k: Klub) => void;
}

/** Nowe imię i nazwisko zawodnika (DNA, statystyki, kariera z gry zostają). */
export function nowaTozsamoscZawodnika(s: StanGry, z: Zawodnik, klub: Klub, zajete: Set<string>, zachowajNazwisko: boolean): void {
  const t = nowaTozsamosc(s, klub, `anon:${z.id}`, { wiek: z.wiek, kraj: z.kraj, rola: "zawodnik", zajete, nazwisko: zachowajNazwisko ? z.nazwisko : undefined });
  const stare = `${z.imie} ${z.nazwisko}`;
  z.imie = t.imie; z.nazwisko = t.nazwisko;
  for (const w of s.rejTr?.w ?? []) if (w[3] === z.id && w[4] === stare) w[4] = `${t.imie} ${t.nazwisko}`; // rejestr transferów
}

export function odrealnijKluby(s: StanGry, tryb: TrybOdrealnienia, haki: HakiOdrealnienia = {}): RaportOdrealnienia {
  const rap: RaportOdrealnienia = { zawodnicy: 0, trenerzy: 0, sztab: 0 };
  // start: każda zbieżność z prawdziwą osobą (wszyscy tu są generowani); migracja: tylko osoby z danych niższych lig
  const doZmiany = (imie?: string, nazwisko?: string, realny?: boolean) =>
    tryb === "start" ? !realny && czyRealnaOsoba(imie, nazwisko) : !realny && czyOsobaDanychNizszych(imie, nazwisko);
  for (const k of Object.values(s.kluby)) {
    if (!klubGenerowany(k)) continue;
    const ids = [...(k.zawodnicy ?? []), ...(k.juniorzy ?? [])];
    const zajete = new Set<string>();
    for (const id of ids) { const z = s.zawodnicy[id]; if (z) zajete.add(kluczOsoby(z.imie, z.nazwisko)); }
    for (const id of ids) {
      const z = s.zawodnicy[id];
      if (!z || !doZmiany(z.imie, z.nazwisko, z.realny)) continue;
      zajete.delete(kluczOsoby(z.imie, z.nazwisko));
      nowaTozsamoscZawodnika(s, z, k, zajete, tryb === "start"); // start: przypadkowa zbieżność — tylko inne imię
      rap.zawodnicy++;
    }
    // trener AI (klub gracza prowadzi gracz — tych pól nie ruszamy)
    if (k.id !== s.mojKlub && k.trenerNazwisko) {
      const zDanychNizszych = tryb === "migracja" && !!k.trenerReal && !realneWyzsze().has(kluczOsoby(k.trenerImie, k.trenerNazwisko));
      if (zDanychNizszych && haki.trenerDanychNizszych) haki.trenerDanychNizszych(k);
      if (zDanychNizszych || doZmiany(k.trenerImie, k.trenerNazwisko, k.trenerReal)) {
        const t = nowaTozsamosc(s, k, `trener:${k.id}:${s.sezon}`, { wiek: k.trenerWiek ?? 48, kraj: k.trenerKraj, rola: "trener", nazwisko: zDanychNizszych ? undefined : k.trenerNazwisko });
        k.trenerImie = t.imie; k.trenerNazwisko = t.nazwisko; k.trenerReal = false; // DNA trenera wynika z osoby (zapewnijDna: trenerId)
        rap.trenerzy++;
      }
    }
    for (const [rola, p] of Object.entries(k.sztab ?? {})) {
      if (!p || !doZmiany(p.imie, p.nazwisko)) continue;
      const t = nowaTozsamosc(s, k, `sztab:${k.id}:${rola}:${p.id ?? ""}`, { wiek: p.wiek ?? 45, kraj: p.kraj, rola: "sztab", nazwisko: tryb === "start" ? p.nazwisko : undefined });
      p.imie = t.imie; p.nazwisko = t.nazwisko; p.dna = haszDna(`sztab:gen:${k.id}:${rola}:${t.imie} ${t.nazwisko}`); rap.sztab++;
    }
  }
  return rap;
}
