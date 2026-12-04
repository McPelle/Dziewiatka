// Audyt 2026 — prawdziwy samorząd klubu (gmina z TERYT, generatorPrzynaleznosci) zamiast „Urząd Miasta <wieś>”.
// Kod TERC (7 cyfr): ostatnia cyfra = rodzaj gminy — 1 miejska, 2 wiejska, 3 miejsko-wiejska (GUS, TERYT — rejestr TERC).
// Dla gminy wiejskiej nie ma „Urzędu Miasta” ani MOSiR-u w każdej wsi; dotację uchwala rada GMINY, w której leży wieś klubu.
import type { Klub } from "../types";
import { przynaleznoscKlubu } from "../generatorPrzynaleznosci";

export interface SamorzadKlubu { gmina: string; rodzaj: "miejska" | "wiejska" | "miejsko-wiejska" }

/** Gmina klubu z przynależności terytorialnej (null, gdy nieznana — np. klub z nowego województwa bez danych TERYT). */
export function samorzadKlubu(k: Pick<Klub, "nazwa" | "miasto"> & Partial<Klub>): SamorzadKlubu | null {
  try {
    const p = przynaleznoscKlubu(k);
    if (!p?.gmina || !p.terc) return null;
    const r = p.terc.slice(-1);
    return { gmina: p.gmina, rodzaj: r === "1" ? "miejska" : r === "2" ? "wiejska" : "miejsko-wiejska" };
  } catch { return null; }
}

/** Nazwy dotacji/„sponsorów” samorządowych klubu amatorskiego zgodne z rodzajem gminy. */
export function dotacjeSamorzadu(k: Pick<Klub, "nazwa" | "miasto"> & Partial<Klub>): string[] | null {
  const g = samorzadKlubu(k); if (!g) return null;
  const n = g.gmina;
  if (g.rodzaj === "miejska") return [`Dotacja — Miasto ${n}`, `Dotacja — Urząd Miasta ${n}`, `MOSiR ${n}`, "Miejski Fundusz Sportu"];
  if (g.rodzaj === "wiejska") return [`Dotacja — Gmina ${n}`, `Budżet Gminy ${n}`, `Urząd Gminy ${n}`, `GOSiR ${n}`, "Gminny Fundusz Sportu"];
  return [`Dotacja — Gmina ${n}`, `Dotacja — Gmina i Miasto ${n}`, `Budżet Gminy ${n}`, `OSiR ${n}`, "Gminny Fundusz Sportu"];
}
