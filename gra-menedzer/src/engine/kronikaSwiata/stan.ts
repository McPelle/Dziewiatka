// Kronika żywego świata (łatka 1.13) — stan w zapisie i notatki z modułów świata. Moduł-liść: tylko typy, bez importów
// wykonawczych (woła go data/trenerzy.ts i koniecKariery/swiat.ts — bez cyklu z sezon.ts / dzien.ts).
import type { StanGry } from "../types";

/** Zmiana trenera w klubie AI (zwolnienie za wyniki, koniec umowy, emerytura). */
export interface ZmianaTreneraK { s: number; l: number; klub: string; poziom: number; stary: string; nowy: string; powod: "wyniki" | "umowa" | "emerytura" | "zarzad" }
/** Koniec kariery zawodnika świata (wspólny moduł koniecKariery). */
export interface EmeryturaK { s: number; n: string; wiek: number; klub: string; poziom: number; poz: string }
export interface StanKroniki {
  /** liczba wpisów rejestru transferów przy ostatnim przeglądzie tygodnia */ tr: number;
  /** licznik dni (s.licznikDni) ostatniego przeglądu */ dzien: number;
  trenerzy: ZmianaTreneraK[];
  emerytury: EmeryturaK[];
  /** kontuzjowani spośród czołowych zawodników przy ostatnim przeglądzie (żeby donosić tylko o nowych urazach) */ urazy: string[];
  /** umiejętności czołowych młodych na starcie sezonu (rozwój w podsumowaniu sezonu) */ ovr0?: { sezon: number; m: Record<string, number> };
  /** ile przeglądów wysłano (tester, UI) */ wydania: number;
}

export function stanKroniki(s: StanGry): StanKroniki {
  const k = s.zywySwiatAZ ??= { tr: -1, dzien: s.licznikDni ?? 0, trenerzy: [], emerytury: [], urazy: [], wydania: 0 };
  k.trenerzy ??= []; k.emerytury ??= []; k.urazy ??= []; k.wydania ??= 0;
  return k;
}

/** Notatka o zmianie trenera klubu AI (data/trenerzy.ts: zwolnijTreneraAI, trenerzyNowySezon). */
export function notujZmianeTrenera(s: StanGry, klub: { nazwa: string; poziom: number; id: string }, stary: string, nowy: string, powod: ZmianaTreneraK["powod"]) {
  if (!stary || !nowy || stary === nowy || !s.kluby) return;
  const k = stanKroniki(s);
  k.trenerzy.push({ s: s.sezon, l: s.licznikDni ?? 0, klub: klub.nazwa, poziom: klub.poziom, stary, nowy, powod });
  if (k.trenerzy.length > 80) k.trenerzy = k.trenerzy.slice(-80);
}

/** Notatka o końcu kariery zawodnika świata (koniecKariery/swiat.ts: emeryturaSwiata). */
export function notujEmeryture(s: StanGry, z: { imie: string; nazwisko: string; wiek: number; poz: string }, klub: { nazwa: string; poziom: number }) {
  const k = stanKroniki(s);
  k.emerytury.push({ s: s.sezon, n: `${z.imie} ${z.nazwisko}`.trim(), wiek: z.wiek, klub: klub.nazwa, poziom: klub.poziom, poz: z.poz });
  if (k.emerytury.length > 200) k.emerytury = k.emerytury.slice(-200);
}
