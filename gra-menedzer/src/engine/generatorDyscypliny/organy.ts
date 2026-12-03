// Organy dyscyplinarne i rozgrywkowe wg szczebla oraz 16 wojewódzkich ZPN (także tych, których jeszcze nie ma w grze —
// nowe województwo z generatora dostaje nazwy z engine/zpn.ts automatycznie, a gdy go tam brak — z tabeli poniżej).
// Składy orzekające to osoby GENEROWANE (żadnych prawdziwych działaczy): trwałe id → DNA (engine/dna.ts) → twarz.
import { haszDna, kluczDna } from "../dna";
import { Los } from "../generatorSwiata/los";
import { nowaOsoba, type OsobaSwiata } from "../generatorSwiata/osoby";
import { podokregSciezki, zpnGracza, zpnZnany } from "../zpn";
import { typLigi, type TypLigi } from "../regulyZpn";
import type { StanGry } from "../types";
import type { KodOrganu, StanDyscypliny } from "./typy";

/** Wszystkie 16 wojewódzkich związków (nazwy oficjalne, skróty potoczne). */
export const ZPN16: { woj: string; mian: string; dop: string; skrot: string }[] = [
  { woj: "dolnośląskie", mian: "Dolnośląski ZPN", dop: "Dolnośląskiego ZPN", skrot: "DZPN" },
  { woj: "kujawsko-pomorskie", mian: "Kujawsko-Pomorski ZPN", dop: "Kujawsko-Pomorskiego ZPN", skrot: "K-PZPN" },
  { woj: "lubelskie", mian: "Lubelski ZPN", dop: "Lubelskiego ZPN", skrot: "LZPN" },
  { woj: "lubuskie", mian: "Lubuski ZPN", dop: "Lubuskiego ZPN", skrot: "LZPN" },
  { woj: "łódzkie", mian: "Łódzki ZPN", dop: "Łódzkiego ZPN", skrot: "ŁZPN" },
  { woj: "małopolskie", mian: "Małopolski ZPN", dop: "Małopolskiego ZPN", skrot: "MZPN" },
  { woj: "mazowieckie", mian: "Mazowiecki ZPN", dop: "Mazowieckiego ZPN", skrot: "MZPN" },
  { woj: "opolskie", mian: "Opolski ZPN", dop: "Opolskiego ZPN", skrot: "OZPN" },
  { woj: "podkarpackie", mian: "Podkarpacki ZPN", dop: "Podkarpackiego ZPN", skrot: "PZPN Rzeszów" },
  { woj: "podlaskie", mian: "Podlaski ZPN", dop: "Podlaskiego ZPN", skrot: "PZPN Białystok" },
  { woj: "pomorskie", mian: "Pomorski ZPN", dop: "Pomorskiego ZPN", skrot: "Pomorski ZPN" },
  { woj: "śląskie", mian: "Śląski ZPN", dop: "Śląskiego ZPN", skrot: "Śl. ZPN" },
  { woj: "świętokrzyskie", mian: "Świętokrzyski ZPN", dop: "Świętokrzyskiego ZPN", skrot: "ŚZPN" },
  { woj: "warmińsko-mazurskie", mian: "Warmińsko-Mazurski ZPN", dop: "Warmińsko-Mazurskiego ZPN", skrot: "WMZPN" },
  { woj: "wielkopolskie", mian: "Wielkopolski ZPN", dop: "Wielkopolskiego ZPN", skrot: "WZPN" },
  { woj: "zachodniopomorskie", mian: "Zachodniopomorski ZPN", dop: "Zachodniopomorskiego ZPN", skrot: "ZZPN" },
];

export interface ZwiazekGry { kod: string; woj: string; mian: string; dop: string; skrot: string; okregi: string[] }
/** Związek wojewódzki gracza: rejestr gry (engine/zpn.ts) → tabela 16 ZPN (po nazwie województwa z klubu). */
export function zwiazekGracza(s: StanGry): ZwiazekGry {
  const z = zpnZnany(s.sciezka) ?? (s.sciezka ? undefined : zpnGracza(s));
  if (z) return { kod: z.kod, woj: z.woj, mian: z.mian, dop: z.dop, skrot: z.skrot, okregi: z.okregi };
  const woj = s.kluby[s.mojKlub]?.woj ?? (s.sciezka ?? "").split(" — ")[0].toLowerCase();
  const t = ZPN16.find((x) => x.woj === woj || woj.startsWith(x.woj)) ?? ZPN16.find((x) => x.woj === "małopolskie")!;
  return { kod: t.skrot, woj: t.woj, mian: t.mian, dop: t.dop, skrot: t.skrot, okregi: [] };
}
/** Związek dla dowolnego województwa (tester / nowe regiony). */
export function zwiazekWojewodztwa(woj: string): ZwiazekGry {
  const t = ZPN16.find((x) => x.woj === woj) ?? ZPN16[0];
  return { kod: t.skrot, woj: t.woj, mian: t.mian, dop: t.dop, skrot: t.skrot, okregi: [] };
}

export interface Organ { kod: KodOrganu; nazwa: string; dop: string; skrot: string; odwolawczy: string; odwolawczyDop: string; wydzialGier: string; wydzialGierDop: string }

/** Organy właściwe dla ligi gracza: Ekstraklasa — Komisja Ligi; I–III liga — Komisja Dyscyplinarna PZPN; IV liga i niżej — ZPN. */
export function organyLigi(s: StanGry, poziom: number, nazwaLigi = ""): Organ {
  if (poziom <= 1) return { kod: "KL", nazwa: "Komisja Ligi Ekstraklasy", dop: "Komisji Ligi Ekstraklasy", skrot: "KL", odwolawczy: "Komisja Odwoławcza PZPN", odwolawczyDop: "Komisji Odwoławczej PZPN", wydzialGier: "Komisja Ligi Ekstraklasy", wydzialGierDop: "Komisji Ligi Ekstraklasy" };
  if (poziom <= 4) return { kod: "KD", nazwa: "Komisja Dyscyplinarna PZPN", dop: "Komisji Dyscyplinarnej PZPN", skrot: "KD", odwolawczy: "Komisja Odwoławcza PZPN", odwolawczyDop: "Komisji Odwoławczej PZPN", wydzialGier: "Departament Rozgrywek Krajowych PZPN", wydzialGierDop: "Departamentu Rozgrywek Krajowych PZPN" };
  const z = zwiazekGracza(s); const typ = typLigi(nazwaLigi);
  // klasy A–C prowadzą zwykle podokręgi (własne wydziały dyscypliny), odwołania — do Komisji Odwoławczej ZPN
  const pod = (typ === "A" || typ === "B" || typ === "C") ? podokregSciezki(s.sciezka).replace(/^podokręg\s+/i, "").trim() : "";
  const przy = pod ? ` ${z.dop} — Podokręg ${pod}` : ` ${z.dop}`;
  return {
    kod: "WD", nazwa: `Wydział Dyscypliny${przy}`, dop: `Wydziału Dyscypliny${przy}`, skrot: "WD",
    odwolawczy: `Komisja Odwoławcza ${z.dop}`, odwolawczyDop: `Komisji Odwoławczej ${z.dop}`,
    wydzialGier: `Wydział Gier${przy}`, wydzialGierDop: `Wydziału Gier${przy}`,
  };
}
export const typMojejLigi = (s: StanGry): TypLigi | null => typLigi(s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.nazwa ?? "");

/** Kadencja organów (4 lata — jak kadencje władz związków); co kadencję nowe składy. */
const kadencja = (sezon: number) => Math.floor((sezon - 2024) / 4);

/** Skład orzekający organu (przewodniczący + 2 członków) — osoby generowane, z DNA z trwałego id. */
export function skladOrganu(s: StanGry, D: StanDyscypliny, organ: string): OsobaSwiata[] {
  const k = kadencja(s.sezon); const woj = zwiazekGracza(s).woj;
  const out: OsobaSwiata[] = [];
  for (let i = 0; i < 3; i++) {
    const id = `dyscyplina:${organ}:${k}:${i}`;
    let o = D.osoby[id];
    if (!o) {
      const los = new Los("dyscyplina-osoba", id, (s as { trenerDna?: number }).trenerDna);
      o = nowaOsoba(los, id, { rokUr: s.sezon - los.int(i === 0 ? 48 : 34, i === 0 ? 72 : 66), plec: los.szansa(i === 0 ? 0.12 : 0.22) ? "K" : "M", woj });
      o.dna = haszDna(kluczDna("inna", id)); // DNA z trwałego id osoby (unikalna twarz/mimika/postura)
      D.osoby[id] = o;
    }
    out.push(o);
  }
  return out;
}
