// Tożsamość nowych klubów: barwy, herb (projekt proceduralny HerbGen), przydomek — spójne z nazwą i regionem,
// deterministyczne z „DNA klubu” (hasz id + nazwy + sezonu założenia). Stroje (ui/strojeDane.ts) wynikają z barw.
import { BARWY_WLASNE } from "../../data/barwy";
import { PRZYDOMKI } from "../../data/przydomki";
import { haszDna } from "../dna";
import { rejestrujNowyKlub } from "../generatorNowychKlubow/rejestr";
import { Los } from "../generatorSwiata/los";
import { klubyLigiZDanych, rodzenstwo, trafiaDo, wojKlubu, wojLigi } from "../regiony";
import type { Klub, StanGry } from "../types";
import { rdzenZNazwy } from "./nazwy";
import { BARWY_RDZENIA, PALETA_KLUBOW, PRZYDOMEK_RDZENIA } from "./slowniki";

const WZORY = ["pas", "slupy", "skos", "szewron", "polowa", "cwiartki", "solid", "gwiazda", "luk"] as const;
const POMIN = /^(FC|AP|KS|GKS|MKS|LKS|LZS|GLKS|UKS|TS|SKS|Akademia|Piłkarska|Football|Academy|Orlik)$/;

/** DNA klubu (stałe od założenia). */
export const dnaKlubu = (k: Pick<Klub, "id" | "nazwa"> & { zalozony?: number }) => haszDna(`klub:${k.id}:${k.nazwa}:${k.zalozony ?? 0}`);

/** Barwy z rdzenia nazwy, a bez rdzenia — z palety typowych polskich par (DNA). */
export function barwyDlaNazwy(nazwa: string, dna: number): [string, string] {
  const los = new Los(dna, "barwy");
  const r = rdzenZNazwy(nazwa);
  if (r && BARWY_RDZENIA[r]) return los.z(BARWY_RDZENIA[r]);
  if (/Orlik/.test(nazwa)) return los.z([["#0a7d3b", "#ffffff"], ["#c8102e", "#ffffff"], ["#1560bd", "#ffffff"]] as [string, string][]);
  return los.z(PALETA_KLUBOW);
}

/** Monogram herbu: pierwsze litery istotnych słów („LKS Sokół Kamionka” → „SK”, „UKS Orlik Wola” → „W”). */
export function monogramKlubu(nazwa: string): string {
  const sl = nazwa.split(/[\s-]+/).filter((w) => w && !POMIN.test(w));
  return (sl.length >= 2 ? sl[0][0] + sl[sl.length - 1][0] : (sl[0] ?? nazwa).slice(0, 2)).toUpperCase();
}

/** Nadaje nowemu klubowi pełną tożsamość (barwy, herb, przydomek, rok założenia) i rejestruje ją w słownikach UI. */
export function nadajTozsamosc(s: StanGry, k: Klub, sezonZal: number): void {
  k.zalozony ??= sezonZal;
  const dna = dnaKlubu(k);
  const los = new Los(dna, "herb");
  const barwy = barwyDlaNazwy(k.nazwa, dna);
  k.barwyWlasne = barwy;
  const szkolny = /^(UKS|AP|Akademia)|Academy/.test(k.nazwa);
  k.herbProjekt = {
    kolo: szkolny ? los.szansa(0.7) : los.szansa(0.25),
    wzor: los.z(WZORY),
    mono: monogramKlubu(k.nazwa),
    gwiazdy: 0,
    rokNaWstedze: los.szansa(0.6),
  };
  const r = rdzenZNazwy(k.nazwa);
  const przyd = r ? PRZYDOMEK_RDZENIA[r] : undefined;
  if (przyd) k.tozsamosc = { ...(k.tozsamosc ?? {}), przydomek: przyd };
  rejestrujKlub(k);
}

/** Rejestruje barwy i przydomek klubu epoki (po wczytaniu zapisu i po zmianie nazwy). */
export function rejestrujKlub(k: Klub): void {
  if (k.barwyWlasne) BARWY_WLASNE[k.nazwa] = k.barwyWlasne;
  if (k.tozsamosc?.przydomek) PRZYDOMKI[k.nazwa] = k.tozsamosc.przydomek;
  if (k.adresUrzedowy) rejestrujNowyKlub(k); // #1160: prawdziwa miejscowość i boisko z OSM fikcyjnego klubu
}

/** Miejscowości okręgu najniższej ligi (z danych gry: ta grupa, grupy-rodzeństwo, liga nadrzędna) — tylko takie,
 *  z których klub trafia regionalnie do tej ligi (ten sam podokręg). Nowe województwa — automatycznie z danych. */
export function miejscowosciOkregu(s: StanGry, idxLigi: number): string[] {
  const liga = s.ligi[idxLigi]; if (!liga) return [];
  const gorna = s.ligi[idxLigi - 1]?.nazwa ?? liga.nazwa;
  const woj = wojLigi(liga.nazwa)?.[0];
  const zDanych = [...klubyLigiZDanych(liga.nazwa), ...rodzenstwo(gorna, liga.nazwa).flatMap((g) => klubyLigiZDanych(g)), ...klubyLigiZDanych(gorna)].map((d) => d.miasto);
  const wGrze = s.ligi.slice(Math.max(0, idxLigi - 2)).flatMap((l) => l.kluby).map((id) => s.kluby[id]?.miasto).filter(Boolean) as string[];
  const out = new Set<string>();
  for (const m of [...zDanych, ...wGrze]) {
    if (!m || out.has(m)) continue;
    const proba = { nazwa: `__nowy__ ${m}`, miasto: m, woj } as Pick<Klub, "nazwa" | "miasto"> & { woj?: string };
    if (woj && wojKlubu(proba) !== woj) continue;
    if (idxLigi > 0 && !trafiaDo(proba, gorna, liga.nazwa)) continue;
    out.add(m);
  }
  return [...out].sort();
}
