// Scenariusze karier dla testów gry: województwo × szczebel × (klub istniejący | własny) × tryb, wszystko z ziarna.
// Województwa brane są z SCIEZKI (prefiks nazwy przed „ — ”), więc nowe województwa z generatora wchodzą automatycznie.
import { SCIEZKI } from "../../src/data/sciezki";
import type { TrybGry } from "../../src/engine/tryby";
import { hash, prng } from "./srodowisko";

export type TypKlubu = "istniejacy" | "wlasny";
export interface Scenariusz {
  nr: number;            // numer kariery w przebiegu
  ziarno: number;        // ziarno Math.random/Date.now i bota (odtworzenie)
  woj: string;           // prefiks województwa (jak w SCIEZKI)
  sciezkaId: string;     // ścieżka (podokręg) — id z SCIEZKI
  poziom: number;        // szczebel startowy (1 = Ekstraklasa … najniższa klasa ścieżki)
  typ: TypKlubu;
  tryb: TrybGry;
  klubIdx: number;       // który klub ligi (indeks po sortowaniu nazw) — dla klubu istniejącego / zastępowanego
}

const PREF = (n: string) => n.split(" — ")[0].trim();

/** Województwa (prefiksy) i ich ścieżki — w kolejności z SCIEZKI. */
export function wojewodztwa(): { woj: string; sciezki: typeof SCIEZKI }[] {
  const m = new Map<string, typeof SCIEZKI>();
  for (const s of SCIEZKI) { const p = PREF(s.nazwa); if (!m.has(p)) m.set(p, []); m.get(p)!.push(s); }
  return [...m.entries()].map(([woj, sciezki]) => ({ woj, sciezki }));
}

/** Kodowanie scenariusza w jednym napisie (do odtworzenia: --scenariusz "<kod>"). */
export const kodScenariusza = (s: Scenariusz) => [s.ziarno, s.sciezkaId, s.poziom, s.typ, s.tryb, s.klubIdx].join(":");
export function zKodu(kod: string, nr = 0): Scenariusz {
  const [z, sciezkaId, poziom, typ, tryb, klubIdx] = kod.split(":");
  const sc = SCIEZKI.find((x) => x.id === sciezkaId);
  if (!sc) throw new Error(`Nieznana ścieżka w scenariuszu: ${sciezkaId}`);
  return { nr, ziarno: Number(z) >>> 0, woj: PREF(sc.nazwa), sciezkaId, poziom: Number(poziom), typ: typ as TypKlubu, tryb: (tryb || "kariera") as TrybGry, klubIdx: Number(klubIdx) || 0 };
}

/** K scenariuszy z ziarna bazowego. Województwa po kolei (każde przynajmniej raz, gdy K ≥ liczba województw),
 *  szczeble rozłożone od Ekstraklasy do najniższej klasy (pierwsza i ostatnia kariera: skrajne szczeble),
 *  co trzecia kariera — własny klub (w najniższej klasie: dołącza do grupy jak w kreatorze), co siódma — inny tryb. */
export function scenariusze(ile: number, ziarnoBazowe: number): Scenariusz[] {
  const W = wojewodztwa();
  const los = prng(ziarnoBazowe ^ 0x9e3779b9);
  const out: Scenariusz[] = [];
  for (let i = 0; i < ile; i++) {
    const w = W[i % W.length];
    const ziarno = hash(`${ziarnoBazowe}:${i}`);
    // szczeble dostępne w tym województwie: 1–4 (centralne) + regionalne ścieżek
    const maxPoz = Math.max(...w.sciezki.map((s) => s.ligi.length));
    const runda = Math.floor(i / W.length);
    // rozkład szczebli: pierwsza runda województw — od góry do dołu na zmianę, kolejne — losowo
    let poziom = runda === 0 ? 1 + Math.round(((i % W.length) / Math.max(1, W.length - 1)) * (maxPoz - 1)) : 1 + Math.floor(los() * maxPoz);
    if (i === 0) poziom = 1;
    if (i === ile - 1 && ile > 1) poziom = maxPoz; // ostatnia kariera zawsze w najniższej klasie
    const pasujace = w.sciezki.filter((s) => s.ligi.length >= poziom);
    const sc = pasujace[Math.floor(los() * pasujace.length)] ?? w.sciezki[0];
    poziom = Math.min(poziom, sc.ligi.length);
    const typ: TypKlubu = i % 3 === 2 ? "wlasny" : "istniejacy";
    const tryb: TrybGry = i % 7 === 5 ? "runda" : i % 7 === 6 ? "ratuj" : "kariera";
    out.push({ nr: i, ziarno, woj: w.woj, sciezkaId: sc.id, poziom, typ, tryb, klubIdx: Math.floor(los() * 1000) });
  }
  return out;
}
