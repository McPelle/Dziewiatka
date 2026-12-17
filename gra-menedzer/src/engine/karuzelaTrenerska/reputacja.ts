// Renoma trenera gracza (0–100) na rynku trenerskim: dorobek (szczebel, tytuły, awanse, spadki, bilans punktowy),
// licencja UEFA, nagrody, rozstania (rezygnacje, zwolnienia), obecność w mediach i czas bez pracy („wypada z obiegu”).
import type { StanGry } from "../types";
import { stanKaruzeli } from "./stan";

const PKT_SZCZEBLA = [40, 32, 25, 18, 13, 9, 6, 4, 2, 1, 1, 1];

/** Szczebel klubu z kariery (po nazwie; klub mógł zmienić ligę — bierzemy obecny, a gdy nie istnieje — 6). */
export function poziomKlubuNazwy(s: StanGry, nazwa: string): number {
  for (const k of Object.values(s.kluby)) if (k.nazwa === nazwa) return k.poziom;
  return 6;
}
export function najwyzszySzczebel(s: StanGry): number {
  let p = 99; for (const w of s.trenerKariera ?? []) p = Math.min(p, poziomKlubuNazwy(s, w.klub));
  return p === 99 ? (s.kluby[s.mojKlub]?.poziom ?? 6) : p;
}

export function renomaTrenera(s: StanGry): number {
  const K = stanKaruzeli(s);
  const kar = s.trenerKariera ?? [];
  let mecze = 0, pkt = 0, tyt = 0, aw = 0, sp = 0;
  for (const w of kar) { mecze += w.mecze; pkt += w.w * 3 + w.r; tyt += w.tytuly; aw += w.awanse; sp += w.spadki; }
  const ppg = mecze ? pkt / mecze : 1.3;
  const naj = najwyzszySzczebel(s);
  const lic = ({ PRO: 8, A: 5, B: 2, C: 0 } as Record<string, number>)[s.trenerLicencja ?? "C"] ?? 0;
  const zwol = K.rozstania.filter((r) => r.typ === "zwolnienie").length;
  let r = 8 + PKT_SZCZEBLA[Math.min(11, naj - 1)] + tyt * 6 + aw * 4 - sp * 3 + (ppg - 1.3) * 15 + Math.min(10, mecze / 30) + lic
    + (s.nagrodyTrenera?.length ?? 0) * 2 + K.renomaMod - zwol * 2;
  const bp = K.bezPracy;
  if (bp) r -= Math.max(0, bp.tygodnie - 16) * 0.3; // po kilku miesiącach bez pracy telefon dzwoni rzadziej
  return Math.round(Math.max(0, Math.min(100, r)));
}

export function opisRenomy(r: number): string {
  return r >= 75 ? "nazwisko z najwyższej półki" : r >= 55 ? "ceniony fachowiec" : r >= 38 ? "solidna marka w środowisku" : r >= 22 ? "trener znany w regionie" : "anonimowy szkoleniowiec";
}
