// Bilans BIEŻĄCEGO sezonu zawodnika = seniorzy (z.mecze/gole/asysty — liga, puchary, rezerwy liczone przez silnik)
// + liga juniorów (z.jun dla bieżącego sezonu i ewentualne kawałki z.junKariera z tego sezonu — zmiana kategorii U-17 ↔ U-19).
// Łatka 2.1.9: profil pokazywał „Mecze 0” zawodnikowi z 12 meczami w lidze juniorów U-17. Te same źródła co
// kalendarz kariery zawodnika (engine/karieraZawodnika/statystyki.ts wierszeSezonu → wierszeJuniora) — jedna logika.
import type { StanGry, Zawodnik } from "./types";

export interface BilansSezonu { mecze: number; gole: number; asysty: number; jun: { mecze: number; gole: number; asysty: number; kat: string | null } }

export function juniorzyWSezonie(z: Zawodnik, sezon: number): BilansSezonu["jun"] {
  let m = 0, g = 0, a = 0; let kat: string | null = null;
  for (const x of z.junKariera ?? []) if (x.sezon === sezon && x.m > 0) { m += x.m; g += x.g; a += x.a; kat = x.kat; }
  const j = z.jun; if (j && j.sezon === sezon && j.m > 0) { m += j.m; g += j.g; a += j.a; kat = j.kat; }
  return { mecze: m, gole: g, asysty: a, kat };
}

export function bilansSezonu(s: StanGry, z: Zawodnik): BilansSezonu {
  const jun = juniorzyWSezonie(z, s.sezon);
  return { mecze: (z.mecze ?? 0) + jun.mecze, gole: (z.gole ?? 0) + jun.gole, asysty: (z.asysty ?? 0) + jun.asysty, jun };
}
