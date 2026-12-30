// Strażnik stabilności epoki: po każdym przejściu sezonu sprawdza spójność piramidy (kluby istnieją, nikt nie gra
// w dwóch ligach, poziom klubu = szczebel ligi, liczebność lig w granicach regulaminowych) i naprawia drobne usterki.
import { terminarz } from "../swiat";
import type { StanGry } from "../types";
import { zapiszZmiane, type StanEpoki } from "./stan";

export interface RaportStrazy { korekty: string[]; ostrzezenia: string[] }

const klasaZmienna = (n: string) => /klasa (a|b|c)\b/i.test(n) && !/okręgow/i.test(n);

export function strazEpoki(s: StanGry, e?: StanEpoki): RaportStrazy {
  const korekty: string[] = [], ostrzezenia: string[] = [];
  const widziane = new Set<string>();
  s.ligi.forEach((l, i) => {
    const przed = l.kluby.length;
    l.kluby = l.kluby.filter((id) => {
      if (!s.kluby[id]) { korekty.push(`${l.nazwa}: usunięto nieistniejący klub ${id}`); return false; }
      if (widziane.has(id)) { korekty.push(`${l.nazwa}: ${s.kluby[id].nazwa} grał w dwóch ligach`); return false; }
      widziane.add(id); return true;
    });
    if (l.kluby.length !== przed) { l.terminarz = terminarz(l.kluby); l.wyniki = []; }
    for (const id of l.kluby) {
      const k = s.kluby[id];
      if (k.poziom !== i + 1) { korekty.push(`${k.nazwa}: poziom ${k.poziom} → ${i + 1}`); k.poziom = i + 1; }
      if (k.pozaPiramida && id !== s.mojKlub) { korekty.push(`${k.nazwa}: oznaczony jako poza piramidą, a gra w ${l.nazwa}`); k.pozaPiramida = false; }
      if (k.wycofany && id !== s.mojKlub) { korekty.push(`${k.nazwa}: oznaczony jako wycofany, a gra w ${l.nazwa}`); k.wycofany = undefined; } // stare zapisy: klub odzyskuje nabór zawodników
    }
    const typ = s.rozmiaryStart?.[i] ?? l.kluby.length;
    const n = l.kluby.length;
    const tol = klasaZmienna(l.nazwa) ? 4 : 1;
    if (n < 8 || Math.abs(n - typ) > tol) ostrzezenia.push(`${l.nazwa}: ${n} drużyn (typowo ${typ})`);
    if (n > 1 && (![1, 2].some((r) => l.terminarz.length === r * (n + (n % 2) - 1)) || l.terminarz[0].length !== Math.floor(n / 2))) ostrzezenia.push(`${l.nazwa}: terminarz niezgodny z liczbą drużyn`);
  });
  if (e) for (const t of korekty) zapiszZmiane(e, { s: s.sezon, r: "korekta", t });
  return { korekty, ostrzezenia };
}
