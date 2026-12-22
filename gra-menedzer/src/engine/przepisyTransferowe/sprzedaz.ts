// P78 (2.1.20) — klub sprzedaje, gdy musi: płynność, nadzór finansowy / postępowanie (nadzorFinansowy, tylko odczyt stanu
// s.nadzorFin), presja zawodnika (prośba o transfer). Jedna reguła dla klubów AI (cena wywoławcza, licytacje, oferty dla
// zawodnika kariery) i dla klubu menedżera (zarząd naciska na sprzedaż — decyzję podejmuje gracz).
// Przepisy (FIFA RSTP art. 12bis, 24; Podręcznik Licencyjny PZPN pkt 12.20, 6.2.4) opisuje nadzorFinansowy/README.md — tutaj
// tylko skutek rynkowy. Progi i mnożniki to model gry (bez źródła), nie przepis.
import type { Klub, StanGry, Zawodnik } from "../types";
import { dataGry } from "../extranet";
import { wiadomosc } from "../sezon";
import { oknoSzczebla } from "../generatorRynku/okna";
import { stanPT } from "./typy";

interface StanNFOdczyt { kluby?: Record<string, { nadzor?: number; zakazLic?: number; zakaz?: { trwa?: boolean }; upad?: { etap?: string } }> }
const nf = (s: StanGry) => (s as unknown as { nadzorFin?: StanNFOdczyt }).nadzorFin?.kluby ?? {};
/** Sezon licencyjny (1 lipca – 30 czerwca) — rok jesieni, jak w nadzorFinansowy. */
function rokLic(s: StanGry): number { try { const d = dataGry(s); return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; } catch { return s.sezon; } }
export const placeKlubu = (s: StanGry, k: Klub) => k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);

export interface PotrzebaSprzedazy { st: number; powody: string[] }
/** Jak bardzo klub musi sprzedawać (0 — wcale, 1 — przymus). */
export function potrzebaSprzedazy(s: StanGry, k?: Klub): PotrzebaSprzedazy {
  if (!k) return { st: 0, powody: [] };
  const powody: string[] = []; let st = 0;
  const tol = Math.max(3000, placeKlubu(s, k) * 2); // ~2 tygodnie płac — ten sam próg płynności co nadzorFinansowy
  if (k.kasa < -tol) { st += 0.5; powody.push("zaległości wobec zawodników"); }
  else if (k.kasa < 0) { st += 0.3; powody.push("ujemne saldo"); }
  else if (k.kasa < tol) { st += 0.1; powody.push("napięta płynność"); }
  const n = nf(s)[k.id];
  if (n) {
    const rl = rokLic(s);
    if (n.upad?.etap) { st += 0.4; powody.push(n.upad.etap === "upadlosc" ? "upadłość" : "postępowanie restrukturyzacyjne"); }
    else if (n.nadzor != null && n.nadzor >= rl) { st += 0.25; powody.push("nadzór finansowy (licencja)"); }
    if (n.zakaz?.trwa || n.zakazLic === rl) { st += 0.1; powody.push("zakaz rejestracji"); }
  }
  return { st: Math.min(1, Math.round(st * 100) / 100), powody };
}
/** Czy o sprzedaży decyduje klub AI (w karierze zawodnika — także klub postaci). */
export const sprzedajeAI = (s: StanGry, k?: Klub) => !!k && (k.id !== s.mojKlub || !!s.karieraZawodnika);
/** Mnożnik ceny, jaką klub AI akceptuje: potrzeba finansowa i prośba zawodnika o transfer obniżają oczekiwania. */
export function mnoznikSprzedazy(s: StanGry, k: Klub | undefined, z?: Zawodnik): number {
  if (!sprzedajeAI(s, k)) return 1;
  const st = potrzebaSprzedazy(s, k).st;
  return Math.max(0.55, Math.round((1 - 0.3 * st - (z?.prosiOTransfer ? 0.22 : 0)) * 1000) / 1000);
}
/** Waga wystawienia zawodnika na rynek przez klub w potrzebie (najdroższe pensje najpierw). */
export function wagaSprzedazyZPotrzeby(s: StanGry, k: Klub, z: Zawodnik): number {
  const st = potrzebaSprzedazy(s, k).st; if (st <= 0) return 0;
  const max = Math.max(1, ...k.zawodnicy.map((id) => s.zawodnicy[id]?.pensja ?? 0));
  return st * 3 * (z.pensja / max);
}
/** Próg „zarząd naciska na sprzedaż” w klubie menedżera. */
export const PROG_PRESJI_ZARZADU = 0.3;
/** Raz na okno: zarząd klubu menedżera w potrzebie żąda sprzedaży (kariera menedżera). */
export function presjaZarzaduNaSprzedaz(s: StanGry): void {
  if (s.karieraZawodnika || !s.mojKlub) return;
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const okno = oknoSzczebla(s, k.poziom); if (!okno) return;
  const p = potrzebaSprzedazy(s, k); if (p.st < PROG_PRESJI_ZARZADU) return;
  const st = stanPT(s); const klucz = `${s.sezon}|${okno}`;
  if (st.presja === klucz) return; st.presja = klucz;
  wiadomosc(s, `🏛 Zarząd: sytuacja finansowa (${p.powody.join(", ")}) wymaga sprzedaży — oczekujemy, że przyjmiesz rozsądną ofertę za zawodnika. Odrzucanie dobrych ofert obniży zaufanie zarządu.`);
}
/** Odrzucenie oferty kupna przez menedżera, gdy klub musi sprzedawać i oferta jest rozsądna — zaufanie zarządu spada. */
export function odrzuconaWPotrzebie(s: StanGry, kwota: number, wycena: number): string {
  if (s.karieraZawodnika || !s.mojKlub) return "";
  const p = potrzebaSprzedazy(s, s.kluby[s.mojKlub]); if (p.st < PROG_PRESJI_ZARZADU || kwota < wycena * 0.8 || kwota <= 0) return "";
  s.zarzad = Math.max(0, s.zarzad - 2);
  return " Zarząd niezadowolony — klub potrzebował tej sprzedaży.";
}
