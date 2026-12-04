// Stan generatora sponsorów (s.sponsoring) — leniwy, odporny na stare zapisy; pomocnicze: losowanie z ziarna, wiadomości,
// osoby sponsorów (prezesi / właściciele firm) z trwałym id i DNA (nowaTozsamosc → dna.ts pilnuje unikalności).
import { Los } from "../generatorSwiata/los";
import { nowaTozsamosc } from "../osobyGenerowane/osoby";
import type { Klub, StanGry } from "../types";
import { szczebelSponsorski } from "./szczebel";
import type { OsobaSponsora, StanSponsoringu, SzczebelSponsorski } from "./typy";
import { imieINazwisko } from "../odmiana";

export function stanSponsoringu(s: StanGry): StanSponsoringu {
  const st = s.sponsoring;
  if (st && st.wersja === 1) {
    st.oferty ??= []; st.sprawy ??= []; st.historia ??= []; st.raporty ??= []; st.osoby ??= []; st.realizacja ??= {}; st.flagi ??= {};
    st.wierzytelnosci ??= []; st.dziennik ??= []; st.szukano ??= {}; st.frekwencja ??= { sezon: s.sezon, suma: 0, mecze: 0, tv: 0 }; st.obsluga ??= "standard"; st.licznik ??= 0;
    return st;
  }
  s.sponsoring = {
    wersja: 1, dzien: 0, oferty: [], sprawy: [], historia: [], raporty: [], osoby: [], realizacja: {}, obsluga: "standard",
    frekwencja: { sezon: s.sezon, suma: 0, mecze: 0, tv: 0 }, flagi: {}, wierzytelnosci: [], dziennik: [], szukano: {}, licznik: 0,
  };
  return s.sponsoring;
}

export const dzienGry = (s: StanGry) => s.licznikDni ?? 0;
export const mojKlub = (s: StanGry): Klub | undefined => s.kluby?.[s.mojKlub];
export function szczebelKlubu(s: StanGry): SzczebelSponsorski {
  const k = mojKlub(s); if (!k) return "klasaB";
  return szczebelSponsorski(k.poziom, s.ligi?.[k.poziom - 1]?.nazwa ?? "");
}
export const losS = (s: StanGry, ...klucz: (string | number | undefined)[]) => new Los("sponsorzy", s.mojKlub, s.sezon, ...klucz);

export const zlS = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
/** Zaokrąglenie kwoty umowy do „ludzkiej” wartości. */
export const zaokr = (x: number) => x >= 1_000_000 ? Math.round(x / 50_000) * 50_000 : x >= 100_000 ? Math.round(x / 5_000) * 5_000 : x >= 20_000 ? Math.round(x / 1_000) * 1_000 : x >= 5_000 ? Math.round(x / 500) * 500 : Math.max(0, Math.round(x / 100) * 100);

export function wiad(s: StanGry, tekst: string): void {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  if (s.wiadomosci.length > 60) s.wiadomosci = s.wiadomosci.slice(0, 60);
  const st = stanSponsoringu(s);
  st.dziennik.unshift({ dzien: dzienGry(s), sezon: s.sezon, tekst });
  if (st.dziennik.length > 150) st.dziennik.length = 150;
}

/** Osoba sponsora (prezes, właściciel) — wygenerowana, z DNA; `bylyZawodnik` — wychowanek / dawny piłkarz klubu. */
export function osobaSponsora(s: StanGry, klucz: string, firma: string, rola: string, o: { bylyZawodnik?: boolean; nazwisko?: string } = {}): OsobaSponsora {
  const st = stanSponsoringu(s);
  const id = `spon:${s.mojKlub}:${klucz}`;
  const jest = st.osoby.find((x) => x.id === id); if (jest) return jest;
  const los = new Los("osoba-sponsora", id);
  const wiek = o.bylyZawodnik ? los.int(38, 66) : los.int(34, 68);
  const zajete = new Set(st.osoby.map((x) => `${imieINazwisko(x)}`.toLowerCase()));
  const t = nowaTozsamosc(s, mojKlub(s), id, { wiek, rola: "sztab", zajete, nazwisko: o.nazwisko });
  const os: OsobaSponsora = { id, imie: t.imie, nazwisko: t.nazwisko, dna: t.dna, rola, firma, bylyZawodnik: o.bylyZawodnik, wiek };
  st.osoby.push(os);
  if (st.osoby.length > 80) st.osoby = st.osoby.slice(-80);
  return os;
}
export const osobaPoId = (s: StanGry, id?: string) => (id ? stanSponsoringu(s).osoby.find((x) => x.id === id) : undefined);
