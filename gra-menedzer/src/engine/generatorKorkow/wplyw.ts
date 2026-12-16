// Wpływ sprzętu na mecz — MAŁY i realistyczny, bez „pay-to-win” (droższe buty nie dają umiejętności):
//  • podeszwa niedopasowana do nawierzchni → wyższe ryzyko urazu (FG na sztucznej: kołki blokują stopę — kolano/kostka;
//    turfy/AG na mokrej trawie: poślizgnięcia), mnożnik wagi w wyborze poszkodowanego (mecz.ts, meczNaZywo.ts);
//  • nowe, nierozchodzone buty → pęcherze (drobny ubytek kondycji, informacja w skrzynce), nie urazy;
//  • „szczęśliwe”/sklejone buty — bez wpływu (tylko klimat).
import type { StanGry, Zawodnik } from "../types";
import { nawierzchniaDomyslna } from "../generatorPogody/boisko";
import { rejestrujKlubSprzetu, sprzetZRejestru, butyNaMecz } from "./index";
import type { NawierzchniaMeczu, Dopasowanie } from "./typy";
import { przyNowejGrze } from "../resetModulow";

const MN: Record<Dopasowanie, number> = { idealne: 1, dobre: 1, slabe: 1.1, zle: 1.22 };
const pamiec = new Map<string, number>();
przyNowejGrze(() => pamiec.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (klucz id zawodnika|gospodarz|sezon|kolejka)

/** Mnożnik wagi ryzyka urazu zawodnika `p` w meczu u gospodarza `gospId` (1 = bez wpływu; najwyżej ×1,22). */
export function ryzykoUrazuSprzetu(s: StanGry, p: Zawodnik, gospId: string): number {
  try {
    const kl = p.klubId ? s.kluby[p.klubId] : undefined, g = s.kluby[gospId];
    if (!kl || !g) return 1;
    const klucz = `${p.id}|${gospId}|${s.sezon}|${s.kolejka}`;
    const z = pamiec.get(klucz); if (z != null) return z;
    if (pamiec.size > 4000) pamiec.clear();
    rejestrujKlubSprzetu(s as never, p.klubId!);
    const naw = ((g.murawa as NawierzchniaMeczu | undefined) ?? nawierzchniaDomyslna(g.poziom)) as NawierzchniaMeczu;
    const b = sprzetZRejestru({ id: p.id, dna: p.dna, wiek: p.wiek, poziom: kl.poziom, umiej: p.umiej, kraj: p.kraj, poz: p.poz });
    const m = butyNaMecz(b, { nawierzchnia: naw });
    const w = MN[m.dopasowanie] * (b.zuzycie.stan === "sklejone" ? 1.03 : 1);
    pamiec.set(klucz, w); return w;
  } catch { return 1; }
}

/** Pęcherze po nowych butach: szansa na drobny ubytek kondycji (punkty) — 0 dla rozchodzonych. */
export function pecherzeNowychButow(s: StanGry, p: Zawodnik): number {
  const kl = p.klubId ? s.kluby[p.klubId] : undefined; if (!kl) return 0;
  const b = sprzetZRejestru({ id: p.id, dna: p.dna, wiek: p.wiek, poziom: kl.poziom, umiej: p.umiej });
  return b.zuzycie.stan === "nowe" && b.zuzycie.dni < 10 ? 2 : 0;
}
