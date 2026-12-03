// Archiwum pucharów: historia finałów Pucharu Polski i Superpucharu (data/encyklopedia.ts — duży plik, więc ten moduł
// ładujemy wyłącznie leniwie z ekranu Puchary), zdobywcy PP ZPN 2021–2025 (data/archiwum) i sezony rozegrane w grze
// (s.pucharyKraju zapisywane dzień po dniu przez generatorPucharow/dzien.ts).
import { ENCYKLOPEDIA } from "../../data/encyklopedia";
import { pucharyWojewodztwa } from "../../data/archiwum/index";
import { rokJesieni } from "../kalendarz";
import { ZPN, type KodZpn } from "../zpn";
import type { StanGry } from "../types";
import { zapisKraju } from "./kraj";

export interface WpisArchiwum { sezon: string; zwyciezca: string; finalista?: string; wynik?: string; opis?: string; zGry?: boolean }
type Enc = { puchar: { zrodla: string[]; finaly: { sezon: string; zwyciezca?: string; finalista?: string; wynik?: string; final?: string; uwagi?: string }[];
  superpuchar: { zrodla: string[]; mecze: { rok: string; zwyciezca?: string; przegrany?: string; wynik?: string; mecz?: string; uwagi?: string }[] } } };
const enc = () => ENCYKLOPEDIA as unknown as Enc;
const sez = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

/** Finały Pucharu Polski: od 1925/26 (encyklopedia) + sezony z gry (od 2026/27). Najnowsze pierwsze. */
export function finalyPP(s: StanGry): WpisArchiwum[] {
  const out: WpisArchiwum[] = enc().puchar.finaly.filter((f) => f.zwyciezca).map((f) => ({ sezon: f.sezon.replace(/^(\d{4})\/\d{2}(\d{2})$/, "$1/$2"), zwyciezca: f.zwyciezca!, finalista: f.finalista, wynik: f.wynik, opis: f.final }));
  const zap = zapisKraju(s);
  for (const r of Object.keys(zap).map(Number).sort((a, b) => a - b)) {
    const z = zap[r].sts; if (!z || r < 2026) continue;
    out.push({ sezon: sez(r), zwyciezca: z.zw, finalista: z.fin, opis: `02.05.${r + 1}, PGE Narodowy, Warszawa`, zGry: true });
  }
  return out.reverse();
}
/** Superpuchar Polski: encyklopedia (od 1983) + mecze z gry. */
export function historiaSuperpucharu(s: StanGry): WpisArchiwum[] {
  const out: WpisArchiwum[] = enc().puchar.superpuchar.mecze.filter((m) => m.zwyciezca).map((m) => ({ sezon: m.rok, zwyciezca: m.zwyciezca!, finalista: m.przegrany, wynik: m.wynik, opis: m.mecz }));
  const zap = zapisKraju(s);
  for (const r of Object.keys(zap).map(Number).sort((a, b) => a - b)) { const z = zap[r].sp; if (z && !out.some((x) => x.sezon === String(r + 1))) out.push({ sezon: String(r + 1), zwyciezca: z.zw, finalista: z.fin, wynik: z.wynik, zGry: true }); }
  return out.reverse();
}
/** Zdobywcy PP ZPN województwa: archiwum 90minut (2021–2025) + sezony z gry. */
export function zdobywcyZpn(s: StanGry, kod: string): WpisArchiwum[] {
  const woj = ZPN[kod as KodZpn]?.woj; if (!woj) return [];
  const out: WpisArchiwum[] = pucharyWojewodztwa(woj).map((p) => ({ sezon: sez(p.rok), zwyciezca: p.zwyciezca, finalista: p.finalista, wynik: p.wynik }));
  const zap = zapisKraju(s);
  for (const [r, z] of Object.entries(zap)) { const w = z.zpn[kod]; if (w && !out.some((x) => x.sezon === sez(+r))) out.push({ sezon: sez(+r), zwyciezca: w.zw, finalista: w.fin, zGry: true }); }
  return out.sort((a, b) => b.sezon.localeCompare(a.sezon));
}
export const zrodlaArchiwum = () => [...enc().puchar.zrodla, ...enc().puchar.superpuchar.zrodla];
/** Rekordy/ciekawostki z encyklopedii (najwięcej trofeów itd.). */
export function liczbaTrofeowPP(s: StanGry): { klub: string; ile: number }[] {
  const m = new Map<string, number>(); for (const f of finalyPP(s)) m.set(f.zwyciezca, (m.get(f.zwyciezca) ?? 0) + 1);
  return [...m].map(([klub, ile]) => ({ klub, ile })).sort((a, b) => b.ile - a.ile || a.klub.localeCompare(b.klub, "pl"));
}
export const sezonTekst = (sezon: number) => sez(rokJesieni(sezon));
