// #1160 — próba silnika: gra w pamięci zakłada nowe kluby z puli DOKŁADNIE tą ścieżką, co przejście sezonu
// (sezon.ts: zalozNowyKlub → generatorNowychKlubow → wprowadzKlub i istniejące generatory). Wspólne dla `nowe-kluby podglad`
// i testera programu nowego sezonu. Nic nie zapisuje w danych gry (herby SVG i zapis próbny — do katalogu wyników).
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { SCIEZKI } from "../../../src/data/sciezki";
import { OTOCZENIE_NOWYCH, PULA_MIEJSCOWOSCI } from "../../../src/data/noweKluby";
import { nowaGra } from "../../../src/engine/swiat";
import { rozpocznijKariere, zalozNowyKlub } from "../../../src/engine/sezon";
import { wojLigi } from "../../../src/engine/regiony";
import type { Klub, StanGry } from "../../../src/engine/types";
import { ustawZiarno, przywrocLosowosc } from "../../testy-gry/srodowisko";

export interface NowyKlubProby { id: string; nazwa: string; adres: string; gmina: string; powiat: string; stadion: string; pojemnosc: number; murawa: string; zalozony: number; kadra: number; trener: string; herbPlik: string; osm3d: boolean }
export interface WynikProby { woj: string; sciezka: string; liga: string; kluby: NowyKlubProby[]; powod?: string; s?: StanGry; ost?: number }

/** Ścieżka (zestaw lig) województwa, w której najniższa liga ma najwięcej miejscowości-sąsiadów z puli. */
export function sciezkaWoj(woj: string) {
  const pula = PULA_MIEJSCOWOSCI[woj] ?? [];
  const sas = new Set(pula.map((e) => e.sasiad));
  return SCIEZKI.filter((sc) => { const l = sc.ligi[sc.ligi.length - 1]; return l && wojLigi(l.nazwa)?.[0] === woj; })
    .map((sc) => ({ sc, ile: sc.ligi[sc.ligi.length - 1].kluby.filter((k) => sas.has(k.miasto)).length }))
    .sort((a, b) => b.ile - a.ile)[0]?.sc;
}

/** Zakłada `ile` nowych klubów w najniższej lidze każdego województwa z puli. `zachowajStan` — zwraca stan gry (tester). */
export function probaNowychKlubow(woje: string[], ile: number, katalog: string, ziarno = 1160, zachowajStan = false): WynikProby[] {
  mkdirSync(katalog, { recursive: true });
  const out: WynikProby[] = [];
  for (const woj of woje) {
    const sc = sciezkaWoj(woj);
    if (!sc) { out.push({ woj, sciezka: "—", liga: "—", kluby: [], powod: "brak ścieżki lig dla województwa" }); continue; }
    ustawZiarno(ziarno);
    try {
      const s = nowaGra("Próba nowych klubów", sc);
      const ost = s.ligi.length - 1;
      rozpocznijKariere(s, s.ligi[ost].kluby[0]);
      const kluby: NowyKlubProby[] = [];
      for (let i = 0; i < ile; i++) {
        const id = zalozNowyKlub(s, ost, i);
        if (!id) break;
        const k = s.kluby[id] as Klub;
        const herbPlik = join(katalog, `${id}_${k.nazwa.replace(/[^\p{L}\d]+/gu, "_")}.svg`);
        if (k.herbWlasny?.startsWith("data:image/svg+xml;base64,")) writeFileSync(herbPlik, Buffer.from(k.herbWlasny.split(",")[1], "base64"));
        const a = k.adresUrzedowy;
        kluby.push({ id, nazwa: k.nazwa, adres: k.adres, gmina: a?.gmina ?? "?", powiat: a?.powiat ?? "?", stadion: k.stadion, pojemnosc: k.pojemnosc, murawa: k.murawa ?? "?", zalozony: k.zalozony ?? 0,
          kadra: k.zawodnicy.length, trener: `${k.trenerImie ?? "?"} ${k.trenerNazwisko ?? ""}`.trim(), herbPlik, osm3d: !!OTOCZENIE_NOWYCH[k.nazwa] });
      }
      out.push({ woj, sciezka: sc.id, liga: s.ligi[ost].nazwa, kluby, ...(kluby.length ? {} : { powod: "pula okręgu wyczerpana albo pusta" }), ...(zachowajStan ? { s, ost } : {}) });
    } finally { przywrocLosowosc(); }
  }
  return out;
}
