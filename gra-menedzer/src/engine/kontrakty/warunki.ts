// Warunki kontraktu (2.0.2) — jedna ocena i jedna wycena dla obu trybów:
//  • ocenaWarunkow — jak strona ocenia propozycję wobec oczekiwań (≥ 0,98 = zgoda). Menedżer: zawodnik/agent ocenia ofertę
//    gracza (transfery.ts: przetworzNegocjacje). Kariera zawodnika: klub ocenia żądania gracza wobec swojego limitu.
//  • warunkiKlubu — co klub proponuje zawodnikowi (start) i do czego może dojść (limit): oczekiwania z transfery.ts
//    (zadaniaKontraktowe wobec dowolnego klubu) × potrzeba klubu × agent × młodzieżowiec.
import type { StanGry, Zawodnik } from "../types";
import type { WarunkiKontraktu } from "../transfery";
import { zadaniaKontraktowe } from "../transfery";
import { UDZIAL_ROLI } from "../lista2Reszta/zaMecz";
import { koniecUmowy } from "../swiat";
import type { Rng } from "../generatorWydarzen/los";
import type { TypKontraktu, WarunkiOferty } from "./typy";
import { maksLat, mlodziezowiecWKlubie } from "./przepisy";
import { wplywAgenta } from "./agent";
import { r10, r100 } from "./stan";
import { ocenaZapisow, zapisyKlubu } from "./zapisy";
import { klauzulaKwota } from "../rynekTransferowy/wycena";

/** Pola zapisów wyzerowane (start oferty nie dziedziczy limitu klubu). */
const BEZ_ZAPISOW = { premiaAwans: undefined, premiaUtrzymanie: undefined, wystepyProg: undefined, wystepyKwota: undefined, premiaLojalnosc: undefined, obnizkaPoSpadku: undefined, odejsciePoSpadku: undefined, swiadczenia: undefined, szkola: undefined } as const;
const ROLA_PKT = { kluczowy: 3, rotacja: 2, perspektywa: 2, rezerwowy: 0 } as const;

/** Ocena propozycji `p` wobec oczekiwań `w`: pensja najważniejsza, potem rola, premia, bonusy, długość, odstępne, udział. */
export function ocenaWarunkow(p: WarunkiKontraktu & { udzial?: number }, w: WarunkiKontraktu & { udzial?: number }): number {
  const rolaPkt = ROLA_PKT[p.rola] - ROLA_PKT[w.rola];
  // #127 umowa „za mecz”: równoważnik pensji = stawka × spodziewany udział w meczach (wg roli); niepewność dochodu — 8% dyskonta
  const pensjaEkw = p.zaMecz ? p.zaMecz * (UDZIAL_ROLI[p.rola] ?? 0.5) * 0.92 : p.pensja;
  const baza = Math.max(1, w.pensja);
  return pensjaEkw / baza + rolaPkt * 0.04 + (p.premia - w.premia) / Math.max(1, w.pensja * 20) + (p.bonusGol + p.bonusMecz * 2 - w.bonusGol - w.bonusMecz * 2) / Math.max(1, w.pensja * 4)
    - Math.abs(p.lata - w.lata) * 0.03 + (p.klauzula > 0 && w.klauzula === 0 ? -0.03 : 0) + ((p.udzial ?? 0) - (w.udzial ?? 0)) * 0.006
    + ocenaZapisow(p, w); // 2.1.9: zapisy umowy (hala i plaża, premie, spadek, świadczenia, szkoła) — kontrakty/zapisy.ts
}

/** Ocena żądań zawodnika `d` przez klub z limitem `max` (to samo równanie, strony zamienione: limit klubu = „propozycja”). */
export const ocenaZadanKlubu = (max: WarunkiOferty, d: WarunkiOferty) => (w0(d) ? 1 : ocenaWarunkow(max, d)) - (d.klauzula > 0 && max.klauzula > 0 && d.klauzula < max.klauzula ? Math.min(0.15, (max.klauzula - d.klauzula) / Math.max(1, max.klauzula)) : 0);
const w0 = (d: WarunkiOferty) => d.pensja === 0 && d.premia === 0 && d.bonusGol === 0 && d.bonusMecz === 0;

/** Warunki oferty klubu `klubId` dla zawodnika: start (pierwsza propozycja) i limit (dokąd klub może dojść). */
export function warunkiKlubu(s: StanGry, z: Zawodnik, klubId: string, typ: TypKontraktu, r: Rng, potrzeba = 1): { start: WarunkiOferty; max: WarunkiOferty } {
  const k = s.kluby[klubId];
  const oczek = zadaniaKontraktowe(s, z, klubId);
  const lata = Math.max(1, Math.min(maksLat(z.wiek), oczek.lata));
  if (typ === "amator") {
    const zp = zapisyKlubu(s, z, klubId, 0, true, oczek.rola === "kluczowy");
    const w: WarunkiOferty = { pensja: 0, lata: 1, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: oczek.rola, ...zp.start };
    return { start: w, max: { ...w, ...zp.max, lata: Math.min(2, maksLat(z.wiek)) } };
  }
  const ag = wplywAgenta(s, z);
  const mlodz = mlodziezowiecWKlubie(s, z, klubId).liczySie ? 1.08 : 1;
  const mnMax = Math.max(0.85, Math.min(1.45, (0.98 + r.f() * 0.18) * potrzeba * mlodz * (ag.pensja > 1 ? 1.03 : 1)));
  const pensjaMax = Math.max(typ === "kontraktowy" ? 50 : 300, r10(oczek.pensja * mnMax));
  // odstępne: ta sama kwota co w umowach gracza i AI (rynekTransferowy/wycena → klauzulaKwota: 1,6–2,8× wyceny, minimum szczebla — MODEL);
  // wcześniej osobny wzór (400 × pensja, min. 50 tys. zł) niezależny od wyceny szczebla
  const klauzula = typ === "zawodowy" && k.poziom <= 3 ? oczek.klauzula || (z.umiej >= 45 ? klauzulaKwota(s, z, k.poziom) : 0) : 0;
  const max: WarunkiOferty = { pensja: pensjaMax, lata, premia: r100(oczek.premia * mnMax), bonusGol: oczek.bonusGol, bonusMecz: oczek.bonusMecz, klauzula, rola: oczek.rola, udzial: typ === "zawodowy" && z.wiek <= 25 ? 10 : 0 };
  const zp = zapisyKlubu(s, z, klubId, pensjaMax, false, oczek.rola === "kluczowy"); // 2.1.9: zapisy umowy (start i limit klubu)
  Object.assign(max, zp.max);
  const f = 0.8 + r.f() * 0.12;
  const start: WarunkiOferty = { ...max, ...BEZ_ZAPISOW, ...zp.start, pensja: r10(pensjaMax * f), premia: r100(max.premia * f), bonusGol: r10(max.bonusGol * 0.8), bonusMecz: r10(max.bonusMecz * 0.8), klauzula: klauzula ? r100(klauzula * 0.75) : 0, udzial: 0 };
  return { start, max };
}

/** Koniec umowy (sezon) dla długości w latach — ten sam zapis co silnik (swiat.ts: koniecUmowy; U-18 maks. 3, inaczej 5). */
export const koniecKontraktu = (s: StanGry, lata: number, wiek: number) => koniecUmowy(s, lata, wiek);
