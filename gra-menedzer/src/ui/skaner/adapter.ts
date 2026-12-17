// Skaner twarzy — połączenie silnika (engine/skanerTwarzy) z edytorem wyglądu gry. Czysty TS (bez DOM): używa go ekran skanera
// i tester (scripts/latka1171) — ta sama droga od punktów do suwaków.
//  • przed dopasowaniem kształtu: wagi morfów, których skaner nie ustawia (wiek, pochodzenie z karnacji, tusza, płeć), i przyrosty
//    starzenia liczy wspólna funkcja twarzy (twarzParametry.parametryTwarzy) — dla TEJ osoby, z kolorami ze zdjęcia,
//  • po skanie: wynik scalany z bieżącymi wartościami edytora (reszta pól bez zmian; suwaki dalej do ręcznej korekty).
import { MORFY_SKANU, type OpcjeSkanu } from "../../engine/skanerTwarzy";
import { ustawWygladOsoby, wygladOsoby, type WygladOsoby } from "../../engine/wygladOsoby";
import { parametryTwarzy, zakresMorfu, type RolaOsoby } from "../three/twarzParametry";
import { tylkoZmiany } from "../zawodnik/wygladSchemat";

const kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Parametry twarzy osoby przy podanych wartościach edytora (rejestr wyglądu ustawiany tylko na czas obliczenia). */
export function zWygladem<T>(dna: number, v: Record<string, number>, baza: Record<string, number>, f: () => T): T {
  const stare: WygladOsoby | undefined = wygladOsoby(dna);
  ustawWygladOsoby(dna, tylkoZmiany(v, baza));
  try { return f(); } finally { ustawWygladOsoby(dna, stare ?? null); }
}

export interface OsobaSkanu { dna: number; wiek: number; rola: RolaOsoby }

/** Opcje skanu dla osoby z edytora: zakresy suwaków i wagi stałe liczone po odczycie kolorów (karnacja zmienia rysy pochodzenia). */
export function opcjeSkanu(o: OsobaSkanu, v: Record<string, number>, baza: Record<string, number>): OpcjeSkanu {
  const zakresy: Record<string, [number, number]> = {};
  for (const m of MORFY_SKANU) { const z = zakresMorfu(m) ?? [-0.6, 0.8]; zakresy[m] = [Math.min(z[0], 0), z[1]]; }
  return {
    zakresy,
    przedKsztaltem: (kol) => {
      const v1: Record<string, number> = { ...baza, ...v, ...kol, ksztaltGlowy: 0 };
      // wszystkie pola jako nadpisania (także równe wartościom z DNA) — przyrost = dokładnie to, co gra doda do suwaka
      const p = zWygladem(o.dna, v1, {}, () => parametryTwarzy({ dna: o.dna, seed: `kz${o.dna}`, wiek: o.wiek, rola: o.rola }));
      const stale: Record<string, number> = {}, przesuniecia: Record<string, number> = {};
      for (const [m, w] of Object.entries(p.morfy)) {
        if (m.startsWith("e_")) continue; // mimika portretu — skaner szacuje mimikę zdjęcia osobno
        if (MORFY_SKANU.includes(m)) { const d = w - kl(v1["m_" + m] ?? 0, -1, 1.2); if (Math.abs(d) > 1e-4) przesuniecia[m] = d; }
        else stale[m] = w;
      }
      return { stale, przesuniecia };
    },
  };
}

/** Wynik skanu scalony z wartościami edytora (pola spoza skanu bez zmian). */
export function scalSkan(v: Record<string, number>, skan: Record<string, number>): Record<string, number> {
  const o = { ...v };
  for (const [k, x] of Object.entries(skan)) if (Number.isFinite(x)) o[k] = x;
  return o;
}
