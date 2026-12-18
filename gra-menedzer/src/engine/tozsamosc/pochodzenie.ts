// Tożsamość zawodnika — pochodzenie: miasto i województwo z danych świata gry (miasta klubów), klub młodzieżowy (klub
// istniejący w świecie gry, niższe ligi: III liga i niżej) i sympatia kibiców regionu (popularność, zaufanie, „powrót do domu”).
import type { Klub, StanGry, Zawodnik } from "../types";
import { wojKlubu } from "../regiony";

const aktywny = (k: Klub | undefined): k is Klub => !!k && !k.rezerwaDla && !k.wycofany;
/** Najwyższy szczebel klubu młodzieżowego (III liga = 4; ekstraklasa–II liga to kluby zawodowe). */
export const POZIOM_MLODZIEZOWY_MIN = 4;

/** Województwa obecne w świecie gry (z klubów). */
export function wojewodztwaSwiata(s: StanGry): string[] {
  const w = new Set<string>();
  for (const k of Object.values(s.kluby)) { if (!aktywny(k)) continue; const x = wojKlubu(k); if (x) w.add(x); }
  return [...w].sort((a, b) => a.localeCompare(b, "pl"));
}
/** Miasta województwa (z klubów świata gry), od miast z największą liczbą klubów. */
export function miastaWojewodztwa(s: StanGry, woj: string): string[] {
  const n = new Map<string, number>();
  for (const k of Object.values(s.kluby)) if (aktywny(k) && k.miasto && wojKlubu(k) === woj) n.set(k.miasto, (n.get(k.miasto) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pl")).map(([m]) => m);
}
export interface KlubMlodziezowy { klubId: string; nazwa: string; miasto: string; poziom: number }
/** Kluby młodzieżowe do wyboru: istniejące kluby niższych lig (III liga i niżej) z województwa; z miasta pochodzenia pierwsze. */
export function klubyMlodziezowe(s: StanGry, woj: string, miasto?: string): KlubMlodziezowy[] {
  const out: KlubMlodziezowy[] = [];
  for (const k of Object.values(s.kluby)) {
    if (!aktywny(k) || k.poziom < POZIOM_MLODZIEZOWY_MIN || wojKlubu(k) !== woj) continue;
    out.push({ klubId: k.id, nazwa: k.nazwa, miasto: k.miasto, poziom: k.poziom });
  }
  return out.sort((a, b) => (+(b.miasto === miasto) - +(a.miasto === miasto)) || a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa, "pl"));
}

export interface Pochodzenie { miasto?: string; woj?: string; klubMlodziezowyId?: string; klubMlodziezowy?: string }
/** Pochodzenie zawodnika: zapis (Zawodnik.pochodzenie + tożsamość), inaczej z danych: wychowanek → klub i jego miasto. */
export function pochodzenieZawodnika(s: StanGry, z: Zawodnik): Pochodzenie {
  const t = z.tozsamosc;
  let miasto = z.pochodzenie, woj = t?.woj;
  let kmId = t?.klubMlodziezowyId, km = t?.klubMlodziezowy;
  if (!km && z.wychowanek) {
    const k = z.klubId && s.kluby[z.klubId]?.nazwa === z.wychowanek ? s.kluby[z.klubId] : undefined;
    km = z.wychowanek; kmId = k?.id;
    if (!miasto && k) miasto = k.miasto;
    if (!woj && k) woj = wojKlubu(k);
  }
  if (!woj && miasto && (!z.kraj || z.kraj === "Polska")) woj = wojKlubu({ nazwa: "", miasto });
  return { miasto, woj, klubMlodziezowyId: kmId, klubMlodziezowy: km };
}

/** Sympatia kibiców klubu do zawodnika „stąd” (punkty popularności): klub młodzieżowy / wychowanek, miasto, województwo. */
export function sympatiaRegionu(s: StanGry, z: Zawodnik, k: Klub | undefined): { pkt: number; powod: string | null } {
  if (!k) return { pkt: 0, powod: null };
  const p = pochodzenieZawodnika(s, z);
  if ((p.klubMlodziezowyId && p.klubMlodziezowyId === k.id) || (p.klubMlodziezowy && p.klubMlodziezowy === k.nazwa)) return { pkt: 7, powod: `wychował się w ${k.nazwa}` };
  if (p.miasto && p.miasto === k.miasto) return { pkt: 5, powod: `chłopak z ${p.miasto}` };
  if (p.woj && p.woj === wojKlubu(k)) return { pkt: 3, powod: `swój z województwa ${p.woj}` };
  return { pkt: 0, powod: null };
}
/** „Swój” dla zaufania kibiców klubu (wychowankowie w składzie): tylko pochodzenie zapisane w tożsamości. */
export function swojDlaKlubu(z: Zawodnik, k: Klub): boolean {
  const t = z.tozsamosc; if (!t) return false;
  return t.klubMlodziezowyId === k.id || (!!z.pochodzenie && z.pochodzenie === k.miasto);
}
