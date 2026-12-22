// P70 — rekompensata za wyszkolenie i mechanizm solidarności (2.1.19), jedna reguła dla wszystkich klubów:
//  • transfer międzynarodowy (wyjazd z Polski): FIFA RSTP art. 20 + załącznik 4 (rekompensata za wyszkolenie, zawodnik do
//    23 lat, szkolony w wieku 12–21) i art. 21 + załącznik 5 (wkład solidarnościowy 5% kwoty: 0,25%/sezon w wieku 12–15,
//    0,5%/sezon 16–23). Kwoty liczy kontrakty/przepisy.ts → rozliczenieSzkoleniowe (bez zmian). Rozliczenie przechodzi przez
//    FIFA Clearing House (Clearing House Regulations — numer artykułu do weryfikacji): tu rejestr wpisów `s.przepisyTr.ch`.
//  • transfer krajowy: ekwiwalent za wyszkolenie PZPN (uchwała Zarządu PZPN V/88, E = L × W × M — sezon.ts: ekwiwalentPZPN),
//    płaci klub pozyskujący przy przejściu bez kwoty transferowej zawodnika do 23 lat (ta sama reguła co u menedżera).
import type { Klub, StanGry, Zawodnik } from "../types";
import { rozliczenieSzkoleniowe } from "../kontrakty/przepisy";
import { ekwiwalentPZPN, ligaKlubuZawodnika } from "../sezon";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { stanPT } from "./typy";

/** Kategoria klubu nabywcy (FIFA) — szacunek gry po skali kwoty (jak dotąd u menedżera). */
export const kategoriaNabywcy = (kwota: number) => (kwota >= 4_000_000 ? 1 : kwota >= 1_000_000 ? 2 : 3);

/** Wyjazd za granicę z klubu `sprz`: rekompensata dla sprzedającego (płaci klub zagraniczny) i wkład solidarnościowy
 *  dla klubów szkolących z gry (potrącany z kwoty sprzedającego). Wpis do rejestru Clearing House. */
export function rozliczMiedzynarodowy(s: StanGry, z: Zawodnik, sprz: Klub, kwota: number): { rek: number; solid: number; dla: { klubId: string; kwota: number }[] } {
  const r = rozliczenieSzkoleniowe(s, z, kwota, kategoriaNabywcy(kwota), sprz.nazwa);
  const dla: { klubId: string; kwota: number }[] = [];
  if (r.razemRek > 0) { sprz.kasa += r.razemRek; ksieguj(s, sprz.id, r.razemRek, "transfery"); }
  let solid = 0;
  for (const u of r.solidarnosc) {
    const k = u.klubId ? s.kluby[u.klubId] : undefined; if (!k || k.id === sprz.id || u.kwota <= 0) continue;
    k.kasa += u.kwota; ksieguj(s, k.id, u.kwota, "transfery"); solid += u.kwota; dla.push({ klubId: k.id, kwota: u.kwota });
  }
  if (solid > 0) { sprz.kasa -= solid; ksieguj(s, sprz.id, -solid, "transfery"); }
  if (r.razemRek > 0 || solid > 0) {
    const ch = (stanPT(s).ch ??= []); ch.push({ z: z.id, od: sprz.id, kw: kwota, rek: r.razemRek, sol: solid, s: s.sezon });
    if (ch.length > 200) ch.splice(0, ch.length - 200);
  }
  return { rek: r.razemRek, solid, dla };
}

/** Ekwiwalent PZPN dla klubu `nabywcaId` (zawodnik do 23 lat, przejście bez kwoty transferowej): kwota i klub, który go dostaje. */
export function ekwiwalentKrajowy(s: StanGry, z: Zawodnik, nabywcaId: string): { kwota: number; klub?: string } {
  const nab = s.kluby[nabywcaId]; if (!nab || z.wiek > 23) return { kwota: 0 };
  const ostatni = [...(z.kariera ?? [])].reverse().find((w) => w.klub && w.klub !== nab.nazwa);
  if (!ostatni) return { kwota: 0 };
  // V/88 art. 2 ust. 2 lit. d (2.1.20): po upływie 12 miesięcy od wygaśnięcia umowy ekwiwalent nie przysługuje
  // (kalendarz gry liczy sezonami: umowa wygasła co najmniej dwa sezony temu)
  if (!z.klubId && ostatni.do != null && ostatni.do <= s.sezon - 2) return { kwota: 0 };
  const kwota = ekwiwalentPZPN(z.wiek, nab.poziom, s.ligi[nab.poziom - 1]?.nazwa ?? "", ligaKlubuZawodnika(s, z));
  return kwota > 0 ? { kwota, klub: ostatni.klub } : { kwota: 0 };
}
/** Zapłata ekwiwalentu (nabywca → klub szkolący), z księgowaniem. Zwraca zapłaconą kwotę. */
export function zaplacEkwiwalent(s: StanGry, z: Zawodnik, nabywcaId: string): { kwota: number; klub?: string } {
  const e = ekwiwalentKrajowy(s, z, nabywcaId); if (e.kwota <= 0) return e;
  const nab = s.kluby[nabywcaId]; const k = Object.values(s.kluby).find((x) => x.nazwa === e.klub);
  nab.kasa -= e.kwota; ksieguj(s, nab.id, -e.kwota, "transfery");
  if (k) { k.kasa += e.kwota; ksieguj(s, k.id, e.kwota, "transfery"); }
  return e;
}
