// Migawka świata w chwili zakończenia sezonu (po dograniu wszystkich kolejek, przed awansami/spadkami, starzeniem
// i emeryturami) — porównywana ze stanem po przejściu sezonu. Tylko w pamięci (nie trafia do zapisu).
import type { StanGry } from "../types";
import { imieINazwisko } from "../odmiana";

export interface KandydatLegendy { imie: string; nazwisko: string; poz: string; klub: string; klubId: string; mecze: number; gole: number; meczeKlub: number; goleKlub: number; od: number; wychowanek: boolean; wiek: number }

export interface Migawka {
  sezon: number;
  tabele: string[][];
  ligi: string[];
  wymiana: number[];
  wPiramidzie: Set<string>;
  znaneWszystkie: Set<string>;
  wycofane: Set<string>;
  wycofaneOd: Record<string, number>;
  nazwy: Record<string, string>;
  ligaKlubu: Record<string, string>;
  poziomy: Record<string, number>;
  trenerzy: Record<string, string>;
  trenerWiek: Record<string, number>;
  zawodnicy: Set<string>;
  zawKlub: Map<string, string>;
  kandydaci: Map<string, KandydatLegendy>;
  krolowie: ({ kto: string; klub: string; gole: number } | undefined)[];
  wiek: { suma: number; n: number; u21: number; wych: number };
}

const imieNazwisko = (a?: string, b?: string) => `${a ?? ""} ${b ?? ""}`.trim();

export function zrobMigawke(s: StanGry, tabele: string[][]): Migawka {
  const wPiramidzie = new Set<string>(), nazwy: Record<string, string> = {}, ligaKlubu: Record<string, string> = {}, poziomy: Record<string, number> = {}, trenerzy: Record<string, string> = {}, trenerWiek: Record<string, number> = {};
  const kandydaci = new Map<string, KandydatLegendy>();
  const krolowie: Migawka["krolowie"] = [];
  const wiek = { suma: 0, n: 0, u21: 0, wych: 0 };
  const zawKlub = new Map<string, string>();
  s.ligi.forEach((l, i) => {
    let krol: Migawka["krolowie"][number];
    for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      wPiramidzie.add(id); nazwy[id] = k.nazwa; ligaKlubu[id] = l.nazwa; poziomy[id] = i + 1;
      const t = imieNazwisko(k.trenerImie, k.trenerNazwisko); if (t && id !== s.mojKlub) { trenerzy[id] = t; trenerWiek[id] = k.trenerWiek ?? 50; }
      for (const zid of k.zawodnicy) {
        const z = s.zawodnicy[zid]; if (!z) continue;
        zawKlub.set(zid, id);
        wiek.suma += z.wiek; wiek.n++; if (z.wiek <= 21) wiek.u21++; if (z.wychowanek === k.nazwa) wiek.wych++;
        if ((z.gole ?? 0) > (krol?.gole ?? 0)) krol = { kto: `${imieINazwisko(z)}`, klub: k.nazwa, gole: z.gole };
        if (z.wiek < 30) continue;
        const kar = z.kariera ?? [];
        const mecze = kar.reduce((a, w) => a + (w.mecze || 0), 0) + (z.mecze ?? 0);
        const gole = kar.reduce((a, w) => a + (w.gole || 0), 0) + (z.gole ?? 0);
        const wKlubie = kar.filter((w) => w.klub === k.nazwa);
        const meczeKlub = wKlubie.reduce((a, w) => a + (w.mecze || 0), 0) + (z.mecze ?? 0);
        const goleKlub = wKlubie.reduce((a, w) => a + (w.gole || 0), 0) + (z.gole ?? 0);
        if (mecze >= 200 || gole >= 70 || meczeKlub >= 150) kandydaci.set(zid, { imie: z.imie, nazwisko: z.nazwisko, poz: z.poz, klub: k.nazwa, klubId: id, mecze, gole, meczeKlub, goleKlub, od: Math.min(...wKlubie.map((w) => w.od), s.sezon), wychowanek: z.wychowanek === k.nazwa, wiek: z.wiek });
      }
    }
    krolowie.push(krol);
  });
  const wycofane = new Set(Object.values(s.kluby).filter((k) => k.wycofany || k.pozaPiramida).map((k) => k.id));
  return {
    sezon: s.sezon, tabele: tabele.map((t) => [...t]), ligi: s.ligi.map((l) => l.nazwa), wymiana: [...s.wymiana], wPiramidzie,
    znaneWszystkie: new Set(Object.keys(s.kluby)), wycofane: new Set([...wycofane].filter((id) => s.kluby[id]?.wycofany)), wycofaneOd: Object.fromEntries(Object.values(s.kluby).filter((k) => k.wycofany).map((k) => [k.id, k.wycofany!.sezon])), nazwy, ligaKlubu, poziomy, trenerzy, trenerWiek,
    zawodnicy: new Set(Object.keys(s.zawodnicy)), zawKlub, kandydaci, krolowie, wiek,
  };
}
