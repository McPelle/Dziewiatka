// Rdzeń strażnika „III liga i niżej = tylko osoby generowane”. Bez importów z swiat/sezon (woła go też nowaGra).
// Pełna wymiana prawdziwej osoby (biografia, nowy trener z rynku) — przez haki podawane z osobyGenerowane/index.ts.
import { haszDna } from "../dna";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czyRealnaOsoba, kluczOsoby } from "./realne";
import { klubGenerowany, nowaTozsamosc } from "./osoby";

export type TrybOdrealnienia = "start" | "sezon" | "migracja";
export interface RaportOdrealnienia { zawodnicy: number; zbiezne: number; zHistoria: number; trenerzy: number; sztab: number }
export interface HakiOdrealnienia {
  /** Prawdziwy zawodnik w klubie III ligi i niżej — tożsamość już zmieniona; zwraca, czy gracz ma z nim historię. */
  realnyZawodnik?: (z: Zawodnik, k: Klub) => boolean;
  /** Prawdziwy trener AI w klubie III ligi i niżej — pełna wymiana (nowy szkoleniowiec). */
  realnyTrener?: (k: Klub) => void;
}

/** Nowa tożsamość zawodnika (imię, nazwisko; przy pełnej wymianie także DNA i dane prawdziwej osoby). */
export function nowaTozsamoscZawodnika(s: StanGry, z: Zawodnik, klub: Klub, zajete: Set<string>, pelna: boolean): void {
  const t = nowaTozsamosc(s, klub, `anon:${z.id}`, { wiek: z.wiek, kraj: z.kraj, rola: "zawodnik", zajete, nazwisko: pelna ? undefined : z.nazwisko });
  const stare = `${z.imie} ${z.nazwisko}`;
  z.imie = t.imie; z.nazwisko = t.nazwisko;
  if (pelna) { z.dna = t.dna; delete z.realny; delete z.dataUr; delete z.wartoscReal; delete z.kadry; } // nowa osoba = nowa twarz (unikalność: zapewnijDna)
  for (const w of s.rejTr?.w ?? []) if (w[3] === z.id && w[4] === stare) w[4] = `${t.imie} ${t.nazwisko}`; // rejestr transferów
}

/**
 * Pilnuje, by w klubach III ligi i niżej nie było prawdziwych osób ani osób o imieniu i nazwisku prawdziwej osoby
 * (zawodnicy, juniorzy akademii, trener AI, sztab). Nowe tożsamości deterministyczne z kluczy osób (bez Math.random).
 */
export function odrealnijKluby(s: StanGry, tryb: TrybOdrealnienia, haki: HakiOdrealnienia = {}): RaportOdrealnienia {
  const rap: RaportOdrealnienia = { zawodnicy: 0, zbiezne: 0, zHistoria: 0, trenerzy: 0, sztab: 0 };
  for (const k of Object.values(s.kluby)) {
    if (!klubGenerowany(k)) continue;
    const ids = [...(k.zawodnicy ?? []), ...(k.juniorzy ?? [])];
    const zajete = new Set<string>();
    for (const id of ids) { const z = s.zawodnicy[id]; if (z && !z.realny) zajete.add(kluczOsoby(z.imie, z.nazwisko)); }
    for (const id of ids) {
      const z = s.zawodnicy[id];
      if (!z) continue;
      if (z.realny) {
        nowaTozsamoscZawodnika(s, z, k, zajete, true);
        rap.zawodnicy++;
        if (haki.realnyZawodnik?.(z, k)) rap.zHistoria++;
      } else if (czyRealnaOsoba(z.imie, z.nazwisko)) {
        zajete.delete(kluczOsoby(z.imie, z.nazwisko));
        nowaTozsamoscZawodnika(s, z, k, zajete, false); // generowany, ale przypadkiem imię i nazwisko prawdziwej osoby
        rap.zbiezne++;
      }
    }
    // trener AI (klub gracza prowadzi gracz — tych pól nie ruszamy)
    if (k.id !== s.mojKlub && k.trenerNazwisko) {
      let zmiana = false;
      if (k.trenerReal && tryb !== "start" && haki.realnyTrener) { haki.realnyTrener(k); zmiana = true; }
      if (k.trenerReal || czyRealnaOsoba(k.trenerImie, k.trenerNazwisko)) {
        zmiana = true;
        const t = nowaTozsamosc(s, k, `trener:${k.id}:${s.sezon}`, { wiek: k.trenerWiek ?? 48, kraj: k.trenerKraj, rola: "trener", nazwisko: k.trenerReal ? undefined : k.trenerNazwisko });
        k.trenerImie = t.imie; k.trenerNazwisko = t.nazwisko; // DNA trenera wynika z osoby (zapewnijDna: trenerId)
        if (k.trenerReal) { k.trenerReal = false; k.trenerHistoria = []; }
      }
      if (zmiana) rap.trenerzy++;
    }
    for (const [rola, p] of Object.entries(k.sztab ?? {})) {
      if (!p || !czyRealnaOsoba(p.imie, p.nazwisko)) continue;
      const t = nowaTozsamosc(s, k, `sztab:${k.id}:${rola}:${p.id ?? ""}`, { wiek: p.wiek ?? 45, kraj: p.kraj, rola: "sztab", nazwisko: p.nazwisko });
      p.imie = t.imie; p.nazwisko = t.nazwisko; p.dna = haszDna(`sztab:gen:${k.id}:${rola}:${t.imie} ${t.nazwisko}`); rap.sztab++;
    }
  }
  return rap;
}
