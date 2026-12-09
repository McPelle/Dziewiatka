// Rejestr drużyn świata dla kołnierzy: szczebel i kraj drużyny po nazwie (leniwie, z danych gry) oraz kanoniczna lista
// WSZYSTKICH drużyn (tester unikalności i budowa rozwiązań kolizji — scripts/kolnierze/).
import { SCIEZKI } from "../../data/sciezki";
import { klubyEuropejskie } from "../../data/kluby-europejskie";
import type { DruzynaKolnierza } from "./typy";

/** Kategorie juniorów klubu (CLJ U-19, U-17, U-15) — własne komplety „juniorskie” z kroju pierwszej drużyny. */
export const KATEGORIE_JUNIOROW = ["U19", "U17", "U15"] as const;

let _pl: Map<string, number> | null = null, _euro: Map<string, { kraj: string; barwy?: string[] }> | null = null;
function pl(): Map<string, number> {
  if (_pl) return _pl;
  const m = new Map<string, number>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby ?? []) { const p = m.get(k.nazwa); if (p === undefined || i + 1 < p) m.set(k.nazwa, i + 1); } });
  return (_pl = m);
}
function euro(): Map<string, { kraj: string; barwy?: string[] }> {
  if (_euro) return _euro;
  const m = new Map<string, { kraj: string; barwy?: string[] }>();
  for (const k of klubyEuropejskie()) m.set(k.nazwa, { kraj: k.kraj, barwy: (k as { barwy?: string[] }).barwy });
  return (_euro = m);
}
/** Drużyna klubowa po nazwie w grze (polska: szczebel z danych; kluby UEFA: poziom 0 + kraj); kategoria juniorów opcjonalnie. */
export function druzynaKlubu(nazwa: string, kategoria?: string): DruzynaKolnierza {
  const id = kategoria ? `${nazwa}|${kategoria}` : nazwa;
  const p = pl().get(nazwa);
  if (p !== undefined) return { id, poziom: p };
  const e = euro().get(nazwa);
  if (e) return { id, poziom: 0, kraj: e.kraj, ...(e.barwy?.length ? { barwy: e.barwy } : {}) };
  return { id, poziom: /\s(II|III|IV)$/.test(nazwa) ? 7 : 6 };
}
/** Czy klub jest w rejestrze kołnierzy (ścieżki gry lub kluby UEFA) — jego kołnierze są stałe (rozwiazania.ts); kluby spoza
 *  rejestru (wylosowane przy nowaGra, własny klub gracza) dostają rozwiązania kolizji w świecie gry (ui/kolnierzeSwiata.ts). */
export function wRejestrze(nazwa: string): boolean { return pl().has(nazwa) || euro().has(nazwa); }
/** Reprezentacja (kraj po polsku, kategoria: A, U21 … U15, także kobiece K-A itd.). */
export function druzynaKadry(kraj: string, kat: string): DruzynaKolnierza { return { id: `repr:${kraj}:${kat}`, poziom: 0, kraj }; }

/** Kanoniczna kolejność drużyn klubowych (dla rozwiązań kolizji): Ekstraklasa → klasa C, w szczeblu alfabetycznie; potem juniorzy; potem UEFA. */
export function klubyKanonicznie(): { nazwa: string; poziom: number; kategoria?: string; euro?: boolean }[] {
  const p = [...pl()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "pl"));
  const out: { nazwa: string; poziom: number; kategoria?: string; euro?: boolean }[] = p.map(([nazwa, poziom]) => ({ nazwa, poziom }));
  for (const kat of KATEGORIE_JUNIOROW) for (const [nazwa, poziom] of p) if (!/\s(II|III|IV)$/.test(nazwa)) out.push({ nazwa, poziom, kategoria: kat });
  for (const n of [...euro().keys()].sort((a, b) => a.localeCompare(b, "pl"))) if (!pl().has(n)) out.push({ nazwa: n, poziom: 0, euro: true });
  return out;
}
