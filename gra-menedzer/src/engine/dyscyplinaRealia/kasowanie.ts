// P25 — przedawnienie i kasowanie kartek, osobne liczniki rozgrywek.
//  • Liga (RD art. 20 § 3–4): żółte zerują się po sezonie; niewykonana pauza za napomnienia NIE przechodzi (opłata jak za
//    kolejną żółtą wg taryfy szczebla), pauza za czerwoną przechodzi. Ewidencja pochodzenia pauz: s.pauzyZaZolte
//    (dopisuje generatorDyscypliny przy orzeczeniu za napomnienia, zdejmuje przy odbyciu — najpierw pauza za kartki).
//  • Puchar Polski (RD art. 21 § 2–3): to samo między edycjami — kartki.pauzaCz (pauzy za czerwone) przechodzą do nowej edycji,
//    żółte i pauzy za żółte nie; zerowanie żółtych po ćwierćfinale i anulowanie żółtych z etapu ZPN — engine/puchar.ts.
//  • UEFA (regulaminy rozgrywek art. 63): zerowanie po play-off i po ćwierćfinałach — generatorPucharowEuropejskich/gra.ts.
import type { StanGry, Zawodnik } from "../types";
import { karaZaNapomnieniePzpn } from "../generatorDyscypliny/przepisy";
import { KARY_NIEWYKONANE } from "./zrodla";

type ZPauzami = StanGry & { pauzyZaZolte?: Record<string, number> };
const mapa = (s: StanGry) => ((s as ZPauzami).pauzyZaZolte ??= {});
export const pauzaZaZolte = (s: StanGry, id: string) => (s as ZPauzami).pauzyZaZolte?.[id] ?? 0;

/** Kolejka ligi: zawodnik odbył `odbyte` meczów pauzy (najpierw za kartki), dostał `nowe` za napomnienia. */
export function ewidencjaPauzZaZolte(s: StanGry, id: string, odbyte: number, nowe: number) {
  const m = mapa(s); const v = Math.max(0, (m[id] ?? 0) - odbyte) + nowe;
  const z = s.zawodnicy[id];
  const w = Math.min(v, z?.zawieszenie ?? v);
  if (w > 0) m[id] = w; else delete m[id];
}

/** Koniec sezonu (sezon.ts, przed zerowaniem kartek): pauzy za napomnienia przepadają, w zamian opłata (art. 20 § 4). */
export function przedawnieniePauzZaZolte(s: StanGry): string[] {
  const m = (s as ZPauzami).pauzyZaZolte; if (!m) return [];
  const out: string[] = [];
  for (const [id, p] of Object.entries(m)) {
    const z = s.zawodnicy[id]; if (!z || p <= 0) continue;
    const zdejm = Math.min(p, z.zawieszenie); if (!zdejm) continue;
    z.zawieszenie -= zdejm;
    const k = z.klubId ? s.kluby[z.klubId] : undefined;
    const nast = Math.ceil((z.kartki + 1) / 3) * 3; // kolejna opłata za żółte (progi co 3 napomnienia)
    const oplata = k ? karaZaNapomnieniePzpn(k.poziom, Math.min(9, nast)) : 0;
    if (k && oplata) k.kasa -= oplata;
    if (k && k.id === s.mojKlub) out.push(`🟨 Nowy sezon: ${z.imie} ${z.nazwisko} nie odbył pauzy za napomnienia (${zdejm} ${zdejm === 1 ? "mecz" : "mecze"}) — kara nie przechodzi na kolejny sezon${oplata ? `, klub wnosi opłatę ${oplata} zł jak za kolejną żółtą kartkę` : " (w tej lidze bez opłaty w taryfie)"}. Pauza za czerwoną kartkę przeszłaby dalej.`);
  }
  (s as ZPauzami).pauzyZaZolte = {};
  return out;
}

export interface KartkiPP { zolte: Record<string, number>; pauza: Record<string, number>; pauzaCz?: Record<string, number> }
/** Nowa edycja Pucharu Polski: przechodzą tylko pauzy za czerwone kartki (art. 21 § 2–3). */
export function kartkiNowejEdycjiPP(stare?: KartkiPP): KartkiPP {
  const n: KartkiPP = { zolte: {}, pauza: {}, pauzaCz: {} };
  for (const [id, v] of Object.entries(stare?.pauzaCz ?? {})) { const x = Math.min(v, stare?.pauza[id] ?? 0); if (x > 0) { n.pauza[id] = x; n.pauzaCz![id] = x; } }
  return n;
}

export interface LicznikRozgrywek { rozgrywki: string; zolte: number; pauza: number; zasada: string }
/** Osobne liczniki kartek zawodnika (profil — ta sama karta w karierze menedżera i zawodnika). */
export function licznikiKartek(s: StanGry, z: Zawodnik): LicznikRozgrywek[] {
  const out: LicznikRozgrywek[] = [];
  const zz = pauzaZaZolte(s, z.id);
  out.push({ rozgrywki: "Liga", zolte: z.kartki ?? 0, pauza: z.zawieszenie ?? 0,
    zasada: `żółte zerują się po sezonie; pauza za napomnienia przepada po sezonie (opłata), za czerwoną przechodzi${zz ? ` — teraz za żółte: ${zz}` : ""}` });
  const pk = (s.puchar as unknown as { kartki?: KartkiPP } | undefined)?.kartki;
  if (pk && z.klubId === s.mojKlub && ((pk.zolte[z.id] ?? 0) || (pk.pauza[z.id] ?? 0)))
    out.push({ rozgrywki: "Puchar Polski", zolte: pk.zolte[z.id] ?? 0, pauza: pk.pauza[z.id] ?? 0, zasada: "osobna ewidencja; żółte zerowane po ćwierćfinale; do nowej edycji przechodzi tylko pauza za czerwoną" });
  const u = (s as unknown as { uefa?: { kartki?: { zolte: Record<string, number>; pauza: Record<string, number> } } }).uefa?.kartki;
  if (u && ((u.zolte[z.id] ?? 0) || (u.pauza[z.id] ?? 0)))
    out.push({ rozgrywki: "Puchary UEFA", zolte: u.zolte[z.id] ?? 0, pauza: u.pauza[z.id] ?? 0, zasada: "osobna ewidencja; żółte zerowane po play-off i po ćwierćfinałach" });
  return out;
}
export const ZASADA_KASOWANIA = KARY_NIEWYKONANE;
