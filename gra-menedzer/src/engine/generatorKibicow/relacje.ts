// Zgody, układy i kosy na konkretnym meczu — z danych (relacjeKibicow.ts, derby.ts) i z relacji zmienionych w grze
// (s.relacjeDyn). Wpływ: napięcie (ryzyko, eskorta, głośność), wspólny doping (zgody), liczba wyjazdowiczów.
// Incydenty NIGDY nie są przypisywane realnym grupom — generator mówi zawsze o „kibicach klubu”.
import { RELACJE_KIBICOW } from "../../data/relacjeKibicow";
import { jestDerby, jestPrzyjazn } from "../derby";
import type { Klub, StanGry } from "../types";
import type { RelacjaMeczu } from "./typy";

export function relacjaMeczu(s: StanGry, kd: Klub, kg: Klub): RelacjaMeczu {
  const dyn = (s.relacjeDyn ?? []).filter((r) => (r.a === kd.nazwa && r.b === kg.nazwa) || (r.a === kg.nazwa && r.b === kd.nazwa)).slice(-1)[0];
  const przyjazn = jestPrzyjazn(s, kd.id, kg.id);
  if (przyjazn) {
    const uklad = /układ/i.test(przyjazn) || RELACJE_KIBICOW.some((r) => r.typ === "uklad" && ((r.a === kd.nazwa && r.b === kg.nazwa) || (r.a === kg.nazwa && r.b === kd.nazwa)));
    return { typ: uklad ? "uklad" : "zgoda", nazwa: przyjazn, napiecie: uklad ? 0.08 : 0.03, wspolnyDoping: !uklad, dynamiczna: !!dyn };
  }
  const derby = jestDerby(s, kd.id, kg.id);
  if (derby) {
    const kosa = !!dyn || /kosa|ryzyka|zerwana/i.test(derby);
    const sila = Math.max(kd.poziom <= 2 ? 1 : 0.7, kg.poziom <= 2 ? 1 : 0.7);
    return { typ: kosa ? "kosa" : "derby", nazwa: derby, napiecie: Math.min(1, (kosa ? 0.85 : 0.7) * sila + (dyn ? 0.1 : 0)), wspolnyDoping: false, dynamiczna: !!dyn };
  }
  return { typ: "neutralna", napiecie: kd.poziom >= 6 ? 0.05 : 0.15, wspolnyDoping: false };
}

/** Kluby w zgodzie/układzie z danym klubem (dane + relacje z gry). */
export function zgodyKlubu(s: StanGry, k: Klub): string[] {
  const out = new Set<string>();
  for (const r of RELACJE_KIBICOW) if (r.typ !== "kosa" && (r.a === k.nazwa || r.b === k.nazwa)) out.add(r.a === k.nazwa ? r.b : r.a);
  for (const r of s.relacjeDyn ?? []) if (r.a === k.nazwa || r.b === k.nazwa) { const inny = r.a === k.nazwa ? r.b : r.a; if (r.typ === "kosa") out.delete(inny); else out.add(inny); }
  return [...out];
}
export function kosyKlubu(s: StanGry, k: Klub): string[] {
  const out = new Set<string>();
  for (const r of RELACJE_KIBICOW) if (r.typ === "kosa" && (r.a === k.nazwa || r.b === k.nazwa)) out.add(r.a === k.nazwa ? r.b : r.a);
  for (const r of s.relacjeDyn ?? []) if (r.typ === "kosa" && (r.a === k.nazwa || r.b === k.nazwa)) out.add(r.a === k.nazwa ? r.b : r.a);
  return [...out];
}
