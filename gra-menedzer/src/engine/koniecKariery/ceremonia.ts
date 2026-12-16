// Koniec kariery (2.0.5) — pożegnanie i ceremonia: wspólne kryteria „zasłużonego” dla zawodników klubu menedżera
// (sezon.ts) i postaci gracza (karieraZawodnika). Legenda: 300+ meczów w karierze albo wychowanek ze 150+ meczami
// (kryterium gry od 1.x); zasłużony dla klubu: 150+ meczów w klubie albo wychowanek ze 100+ — mecz pożegnalny;
// numer zastrzega się tylko legendzie, która grała w tym klubie (100+ meczów w jego barwach).
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Ceremonia } from "./typy";
import { opisCeremonii, pozegnanieKibicow } from "./rozmowy";

/** Dorobek w klubie (mecze, gole, lata) — z historii kariery (+ bieżący sezon, gdy jeszcze nie doliczony). */
export function dorobekWKlubie(z: Zawodnik, k: Klub, biezacy = false): { mecze: number; gole: number; lat: number; od: number } {
  const w = (z.kariera ?? []).filter((x) => x.klub === k.nazwa);
  const mecze = w.reduce((a, x) => a + (x.mecze || 0), 0) + (biezacy ? z.mecze ?? 0 : 0);
  const gole = w.reduce((a, x) => a + (x.gole || 0), 0) + (biezacy ? z.gole ?? 0 : 0);
  const od = w.length ? Math.min(...w.map((x) => x.od)) : 0;
  const lat = w.reduce((a, x) => a + Math.max(1, (x.do ?? x.od) - x.od + 1), 0);
  return { mecze, gole, lat: Math.max(1, lat), od };
}
/** Dorobek całej kariery (mecze, gole). */
export function dorobekKariery(z: Zawodnik, biezacy = false): { mecze: number; gole: number; klubow: number } {
  const k = z.kariera ?? [];
  return { mecze: k.reduce((a, x) => a + (x.mecze || 0), 0) + (biezacy ? z.mecze ?? 0 : 0), gole: k.reduce((a, x) => a + (x.gole || 0), 0) + (biezacy ? z.gole ?? 0 : 0), klubow: new Set(k.map((x) => x.klub)).size || 1 };
}

/** Czy zawodnik jest legendą (kariera) i czy zasłużył na pożegnanie w klubie `k`. */
export function statusZasluzonego(z: Zawodnik, k: Klub, biezacy = false): { legenda: boolean; zasluzony: boolean; numer: boolean } {
  const c = dorobekKariery(z, biezacy), w = dorobekWKlubie(z, k, biezacy);
  const wychow = z.wychowanek === k.nazwa;
  const legenda = c.mecze >= 300 || (wychow && c.mecze >= 150);
  const zasluzony = legenda || w.mecze >= 150 || (wychow && w.mecze >= 100);
  return { legenda, zasluzony, numer: legenda && w.mecze >= 100 && (z.numer ?? 0) > 0 };
}

/** Ceremonia pożegnania w klubie `k` (mutuje klub: zastrzeżony numer, trybuna imienia). Teksty z generatora rozmów. */
export function ceremoniaPozegnania(s: StanGry, z: Zawodnik, k: Klub, o: { biezacy?: boolean; teksty?: boolean } = {}): Ceremonia {
  const st = statusZasluzonego(z, k, o.biezacy);
  const w = dorobekWKlubie(z, k, o.biezacy);
  const numer = st.numer ? z.numer : null;
  if (numer) k.numeryZastrzezone = [...(k.numeryZastrzezone ?? []), numer].filter((n, i, a) => a.indexOf(n) === i);
  let trybuna: string | undefined;
  if (st.legenda && w.mecze >= 150 && !k.trybunaImienia) { trybuna = `${z.imie} ${z.nazwisko}`; k.trybunaImienia = trybuna; }
  const c: Ceremonia = { zasluzony: st.zasluzony, meczPozegnalny: st.zasluzony, zastrzezonyNumer: numer, ...(trybuna ? { trybuna } : {}), szpaler: true, opisy: [] };
  if (o.teksty !== false) {
    try {
      if (st.zasluzony) c.opisy.push(pozegnanieKibicow(s, z, k, { lat: w.lat, mecze: w.mecze }));
      c.opisy.push(...opisCeremonii(s, z, k, c, { lat: w.lat, mecze: w.mecze }));
      if (trybuna) c.opisy.push(`🏟 Kibice nazwali trybunę imieniem ${trybuna} — duma i wdzięczność na pokolenia.`);
    } catch { /* bez tekstów (np. stan bez pamięci rozmów) */ }
  }
  return c;
}
