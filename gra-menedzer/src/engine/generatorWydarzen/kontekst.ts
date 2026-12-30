// Kontekst żywego stanu kariery (raz na dzień): tabela vs oczekiwania, forma, finanse, nastroje, kadra.
import { dataGry } from "../extranet";
import { dzienMeczuTygodnia as dzienMeczu } from "../kalendarz"; // nie z ../dzien — cykl dzien → generatorWydarzen → kontekst → dzien
import { tabelaLigi } from "../swiat";
import { placeTygodnia } from "../budzetZarzadu";
import type { StanGry, Zawodnik } from "../types";
import type { Kontekst, Szczebel } from "./typy";
import { imieINazwisko } from "../odmiana";

export const szczebelPoziomu = (p: number): Szczebel => (p <= 2 ? "zawodowy" : p <= 4 ? "polzawodowy" : "amatorski");

export function kontekst(s: StanGry): Kontekst | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const liga = s.ligi.find((l) => l.kluby.includes(k.id)) ?? s.ligi[k.poziom - 1];
  const tab = liga ? tabelaLigi(s, liga) : [];
  const idx = tab.findIndex((w) => w.klubId === k.id);
  const wgRenomy = liga ? [...liga.kluby].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0)) : [];
  const oczek = Math.max(1, wgRenomy.indexOf(k.id) + 1);
  const forma = idx >= 0 ? tab[idx].forma.slice(-5) : [];
  const n = Math.max(1, liga?.terminarz.length ?? 30);
  const para = !s.okres ? liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id) : undefined;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const liderzy = [...kadra].filter((z) => z.wiek >= 23).sort((a, b) => wagaLidera(s, b) - wagaLidera(s, a)).slice(0, 4);
  const data = dataGry(s);
  const dzienTyg = s.okres ? (data.getDay() + 6) % 7 : (s.dzien ?? 0);
  return {
    s, k, poziom: k.poziom, szczebel: szczebelPoziomu(k.poziom),
    dzien: s.licznikDni ?? 0, data, miesiac: data.getMonth() + 1, okres: !!s.okres, dzienTyg,
    dniDoMeczu: s.okres || s.koniecSezonu ? null : s.niedzielaPo ? dzienMeczu(s) + 1 : Math.max(0, dzienMeczu(s) - (s.dzien ?? 0)),
    rywalId: para ? (para[0] === k.id ? para[1] : para[0]) : null, uSiebie: !!para && para[0] === k.id,
    miejsce: idx + 1, druzyn: tab.length || 16, oczekiwane: oczek, rozczarowanie: idx >= 0 ? idx + 1 - oczek : 0,
    forma, punktyOst5: forma.reduce((a, f) => a + (f === "Z" ? 3 : f === "R" ? 1 : 0), 0), seria: k.seria ?? 0,
    frac: s.okres ? (s.kolejka === 0 ? 0 : 0.5) : Math.min(1, s.kolejka / n),
    kasa: k.kasa, placeTyg: placeTygodnia(s), zarzad: s.zarzad, kibice: s.zaufanieKibicow ?? 60,
    moraleSr: kadra.length ? kadra.reduce((a, z) => a + z.morale, 0) / kadra.length : 60,
    kadra, liderzy,
  };
}

/** Jak bardzo zawodnik „trzęsie szatnią”: kapitan, cecha lider, przywództwo, staż, wiek, gra. */
export function wagaLidera(s: StanGry, z: Zawodnik): number {
  return (s.kapitan === z.id ? 30 : 0) + (z.cechy?.includes("lider") ? 20 : 0) + (z.atrybuty?.prz ?? 40) * 0.4 + Math.min(10, z.wiek - 20) + z.umiej * 0.3 + Math.min(15, z.mecze);
}
export const nazwa = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji
