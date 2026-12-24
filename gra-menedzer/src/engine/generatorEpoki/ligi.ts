// Ligi w epoce: sponsorzy tytularni rozgrywek (wygasają, przychodzą nowi — wymyśleni), nazwy handlowe (NAZWY_EPOKI →
// nazwaLigi() w całym UI), decyzje ZPN o liczebności grup klas A/B/C (wg zasad: grupy 12–16 drużyn) i rejestr reorganizacji.
// Struktura piramidy (liczba szczebli, nazwy wewnętrzne lig) NIE zmienia się — silnik rozpoznaje szczeble po nazwach.
import { NAZWY_EPOKI, NAZWY_OFICJALNE } from "../../data/nazwyLigOficjalne";
import { Los } from "../generatorSwiata/los";
import { wojLigi } from "../regiony";
import { LICZEBNOSC_STALA } from "../generatorAwansowSpadkow/liczebnosc";
import { ograniczWzrostGrupy } from "../liczebnoscGrupZpn";
import type { StanGry } from "../types";
import { bezSponsora, nazwaZeSponsorem, sponsorKrajowy, sponsorLigiRegionalnej } from "./nazwy";
import { zapiszZmiane, type StanEpoki } from "./stan";

const DANE = "__dane__"; // sponsor z danych gry (2026/27) — nazwa oficjalna bez zmian

/** Rodzina sponsorska ligi: Ekstraklasa / ligi PZPN (1.–3. Liga) / IV liga województwa / pozostałe ligi ZPN województwa. */
export function rodzinaSponsorska(s: StanGry, i: number): string {
  const n = s.ligi[i]?.nazwa ?? "";
  if (i === 0) return "E";
  const w = wojLigi(n);
  if (i <= 3 || !w || w.length !== 1) return "L";
  return i === 4 ? `IV|${w[0]}` : `ZPN|${w[0]}`;
}

const oficjalna = (n: string) => NAZWY_OFICJALNE[n] ?? n;
const maSponsoraWDanych = (n: string) => bezSponsora(oficjalna(n)) !== oficjalna(n);

/** Długość umowy sponsora tytularnego (sezony) wg rangi. */
function dlugoscUmowy(los: Los, rodzina: string): number { return rodzina === "E" || rodzina === "L" ? los.int(3, 6) : los.int(2, 5); }

/** Raz na sezon: wygasanie umów sponsorów tytularnych i nowe umowy. Zwraca opisy zmian (do kroniki/wiadomości). */
export function sponsorzyLig(s: StanGry, e: StanEpoki, ziarno: number): { rodzina: string; liga: string; z: string; na: string }[] {
  const out: { rodzina: string; liga: string; z: string; na: string }[] = [];
  const widziane = new Set<string>();
  for (let i = 0; i < s.ligi.length; i++) {
    const rodz = rodzinaSponsorska(s, i);
    if (widziane.has(rodz)) continue; widziane.add(rodz);
    const n = s.ligi[i].nazwa;
    let u = e.ligi[rodz];
    if (!u) { // pierwsze zobaczenie: umowa z danych (jeśli liga ma sponsora) trwa jeszcze 1–4 sezony
      const los = new Los(ziarno, "sponsorLigiStart", rodz);
      u = e.ligi[rodz] = { sponsor: maSponsoraWDanych(n) ? DANE : null, od: e.startSezon, do: e.startSezon + los.int(1, 4) };
    }
    if (s.sezon <= u.do) continue;
    const los = new Los(ziarno, "sponsorLigi", rodz, s.sezon);
    const szansa = rodz === "E" ? 0.95 : rodz === "L" ? 0.85 : rodz.startsWith("IV") ? 0.7 : 0.55;
    const przed = nazwaLigiEpoki(s, e, i);
    const miasto = s.kluby[s.ligi[i].kluby[0]]?.miasto;
    const nowy = los.szansa(szansa) ? (rodz === "E" || rodz === "L" ? sponsorKrajowy(los) : sponsorLigiRegionalnej(los, rodz.startsWith("IV") ? undefined : miasto)) : null;
    // przedłużenie z obecnym sponsorem (bywa) — tylko gdy był wymyślony
    const przedluz = u.sponsor && u.sponsor !== DANE && los.szansa(0.3);
    e.ligi[rodz] = { sponsor: przedluz ? u.sponsor : nowy, od: s.sezon, do: s.sezon + (nowy || przedluz ? dlugoscUmowy(los, rodz) : los.int(1, 2)) - 1 };
    odtworzNazwyLig(s);
    const po = nazwaLigiEpoki(s, e, i);
    if (przed !== po) {
      out.push({ rodzina: rodz, liga: n, z: przed, na: po });
      zapiszZmiane(e, { s: s.sezon, r: "sponsorLigi", t: `${przed} → ${po}` });
    }
  }
  return out;
}

/** Czy umowa rodziny zmienia nazwy handlowe jej lig. Nie zmienia: brak umowy, sponsor z danych (DANE) i umowa „pierwszego
 *  zobaczenia” bez sponsora (od = start epoki) — ta tylko odnotowuje, że przedstawiciel rodziny nie miał sponsora w danych,
 *  a pozostałe ligi rodziny (np. „Klasa A „Keeza Grupa 1””) zachowują nazwy z danych aż do pierwszej prawdziwej zmiany umowy.
 *  Dawniej rejestr nazw odtwarzany przy wczytaniu zdejmował im sponsora, a gra bez przerwy nie (rejestr przebudowywany tylko
 *  przy zmianie umowy) — nazwa zależała od chwili przebudowy rejestru. */
function nadpisujeNazwe(e: StanEpoki, u: StanEpoki["ligi"][string] | undefined): boolean {
  if (!u || u.sponsor === DANE) return false;
  return !(u.sponsor === null && u.od === e.startSezon);
}

/** Wyświetlana nazwa ligi `i` w bieżącym sezonie epoki. */
export function nazwaLigiEpoki(s: StanGry, e: StanEpoki, i: number): string {
  const n = s.ligi[i]?.nazwa ?? "";
  const u = e.ligi[rodzinaSponsorska(s, i)];
  if (!nadpisujeNazwe(e, u)) return oficjalna(n);
  return nazwaZeSponsorem(bezSponsora(oficjalna(n)), u.sponsor);
}

/** Odtwarza rejestr nazw handlowych (po wczytaniu zapisu i po każdej zmianie) — nazwaLigi() w UI pokazuje nazwę epoki. */
export function odtworzNazwyLig(s: StanGry): void {
  for (const k of Object.keys(NAZWY_EPOKI)) delete NAZWY_EPOKI[k];
  const e = (s as { epoka?: StanEpoki }).epoka; if (!e) return;
  for (let i = 0; i < s.ligi.length; i++) {
    const u = e.ligi[rodzinaSponsorska(s, i)];
    if (!nadpisujeNazwe(e, u)) continue;
    NAZWY_EPOKI[s.ligi[i].nazwa] = nazwaZeSponsorem(bezSponsora(oficjalna(s.ligi[i].nazwa)), u.sponsor);
  }
}

const klasaZmienna = (n: string) => /klasa (a|b|c)\b/i.test(n) && !/okręgow/i.test(n);

/** Decyzje ZPN o liczebności grup klas A/B/C (komunikaty wydziałów gier: grupy 12–16 drużyn). Zmienia typową liczebność
 *  grupy (s.rozmiaryStart) — silnik dopełnia/zmniejsza grupę przy najbliższych awansach i spadkach.
 *  Zmiana w jednym sezonie najwyżej o 2 drużyny: ZPN dobiera drużyny z nowych zgłoszeń, reaktywacji i spadkowiczów
 *  (regulaminy rozgrywek: „liczbę drużyn w grupach ustala wydział gier” po zakończeniu zgłoszeń) — nie skacze z 10 do 14
 *  w jedno lato; mała grupa rośnie stopniowo przez kolejne sezony (np. 10 → 12 → 14). */
const KROK_GRUPY = 2;
export function liczebnoscGrup(s: StanGry, e: StanEpoki, ziarno: number): { liga: string; z: number; na: number }[] {
  const out: { liga: string; z: number; na: number }[] = [];
  if (!s.rozmiaryStart || LICZEBNOSC_STALA) return out; // generatorAwansowSpadkow: liczebność grup stała wg regulaminu 2026/27
  const ost = s.ligi.length - 1;
  for (let i = 5; i < s.ligi.length; i++) {
    const n = s.ligi[i].nazwa; if (!klasaZmienna(n)) continue;
    const ile = s.ligi[i].kluby.length, typ = s.rozmiaryStart[i] ?? ile;
    const los = new Los(ziarno, "grupy", n, s.sezon);
    let na = typ;
    if (ile <= 10 && typ < 14 && los.szansa(0.5)) na = Math.min(14, typ + KROK_GRUPY);        // za mała grupa — ZPN uzupełnia stopniowo (cel 12–14)
    else if (i === ost && ile >= 16 && typ > 14 && los.szansa(0.35)) na = Math.max(14, typ - KROK_GRUPY); // przerośnięta najniższa grupa — mniej drużyn
    else if (i === ost && ile <= 12 && typ <= 12 && los.szansa(0.08)) na = typ + (los.szansa(0.5) ? 1 : KROK_GRUPY); // napływ nowych zgłoszeń
    na = ograniczWzrostGrupy(n, na, typ); // limit liczebności grup klasy B z regulaminu ZPN (np. LZPN: do 12)
    if (na !== typ) {
      s.rozmiaryStart[i] = na;
      out.push({ liga: n, z: typ, na });
      zapiszZmiane(e, { s: s.sezon, r: "rozmiarGrup", t: `${oficjalna(n)}: typowa liczebność ${typ} → ${na}` });
    }
  }
  return out;
}
