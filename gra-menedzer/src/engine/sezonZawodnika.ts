// Bilans BIEŻĄCEGO sezonu zawodnika = seniorzy (z.mecze/gole/asysty — liga, puchary, rezerwy liczone przez silnik)
// + liga juniorów (z.jun dla bieżącego sezonu i ewentualne kawałki z.junKariera z tego sezonu — zmiana kategorii U-17 ↔ U-19).
// Łatka 2.1.9: profil pokazywał „Mecze 0” zawodnikowi z 12 meczami w lidze juniorów U-17. Te same źródła co
// kalendarz kariery zawodnika (engine/karieraZawodnika/statystyki.ts wierszeSezonu → wierszeJuniora) — jedna logika.
import type { StanGry, Zawodnik } from "./types";
import { statySezonu } from "./statystykiLigowe/odczyt";
import { LZ } from "./statystykiLigowe/typy";

export interface BilansSezonu { mecze: number; gole: number; asysty: number; jun: { mecze: number; gole: number; asysty: number; kat: string | null }; rez: { mecze: number; gole: number; asysty: number } }

export function juniorzyWSezonie(z: Zawodnik, sezon: number): BilansSezonu["jun"] {
  let m = 0, g = 0, a = 0; const katy = new Set<string>();
  for (const x of z.junKariera ?? []) if (x.sezon === sezon && x.m > 0) { m += x.m; g += x.g; a += x.a; katy.add(x.kat); }
  const j = z.jun; if (j && j.sezon === sezon && j.m > 0) { m += j.m; g += j.g; a += j.a; katy.add(j.kat); }
  // 2.1.25 (G23): sezon w U-17 i U-19 (zmiana kategorii w trakcie sezonu) — etykieta nazywa obie kategorie, nie tylko ostatnią
  // (historia kariery: „bieżący sezon · liga juniorów U17 i U19” — suma obu liczników, jak w kalendarzu)
  const kat = katy.size ? [...katy].sort().join(" i ") : null;
  return { mecze: m, gole: g, asysty: a, kat };
}

/** 2.1.25 (G23): zakończone sezony juniorskie (historia) — z.junKariera i licznik z.jun z poprzedniego sezonu, którego silnik
 *  ligi juniorów jeszcze nie przeniósł do archiwum (przenosi go dopiero przy pierwszym meczu juniorów nowego sezonu — przez
 *  przerwę letnią poprzedni sezon był w kalendarzu, a w profilu nie). Ten sam zestaw co kalendarz (karieraZawodnika/statystyki). */
export function sezonyJuniorskie(z: Zawodnik, sezonGry: number): { sezon: number; kat: string; m: number; g: number; a: number; sr: number }[] {
  const out = (z.junKariera ?? []).filter((x) => x.m > 0).map((x) => ({ sezon: x.sezon, kat: x.kat, m: x.m, g: x.g, a: x.a, sr: x.sr }));
  const j = z.jun; if (j && j.sezon !== sezonGry && j.m > 0) out.push({ sezon: j.sezon, kat: j.kat, m: j.m, g: j.g, a: j.a, sr: Math.round((j.oc / j.m) * 10) / 10 });
  return out.sort((x, y) => x.sezon - y.sezon);
}

/** 2.1.25 (G23): mecze w INNYM zespole klubu w sezonie (powołanie I↔II, PZPN IX/140) — silnik liczy je poza z.mecze / z.gole
 *  (z.meczeRezerwy, kod REZ statystyk ligowych). Kalendarz kariery i „Statystyki sezonu” liczą je do sezonu zawodnika,
 *  więc profil też — z jawnym „w tym … w innym zespole klubu”. */
export function rezerwyWSezonie(s: StanGry, z: Zawodnik): BilansSezonu["rez"] {
  const r = statySezonu(s, z).wg.REZ;
  return r ? { mecze: r[LZ.mecze], gole: r[LZ.gole], asysty: r[LZ.asysty] } : { mecze: 0, gole: 0, asysty: 0 };
}

export function bilansSezonu(s: StanGry, z: Zawodnik): BilansSezonu {
  const jun = juniorzyWSezonie(z, s.sezon), rez = rezerwyWSezonie(s, z);
  return { mecze: (z.mecze ?? 0) + rez.mecze + jun.mecze, gole: (z.gole ?? 0) + rez.gole + jun.gole, asysty: (z.asysty ?? 0) + rez.asysty + jun.asysty, jun, rez };
}
