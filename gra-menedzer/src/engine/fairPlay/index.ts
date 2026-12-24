// Klasyfikacja fair play ligi (audyt r9, pkt 20) — liczona z wyników (pełne zdarzenia meczu gracza albo krótki zapis `zt`
// meczów tła), bez nowych danych w zapisie.
//
// Punkty karne jak w Ekstraklasie i UEFA: żółta kartka 1 pkt, czerwona za dwie żółte w meczu 3 pkt (bez doliczania tych żółtych),
// czerwona bezpośrednia 3 pkt. Mniej punktów = wyżej.
//
// Gdzie fair play rozstrzyga w tabeli? Sprawdzone regulaminy (stan 12.2026):
//  • Ekstraklasa — po zwycięstwach na wyjeździe: mniej punktów karnych za kartki, potem klasyfikacja Fair Play, na końcu losowanie
//    (tak samo opisuje to generatorAwansowSpadkow, KRYT_ESA);
//  • 1., 2. i 3. Liga (Regulamin PZPN) — nie, kryteria kończą się na zwycięstwach na wyjeździe;
//  • ZPN-y (sprawdzone: regulamin podokręgu ŚlZPN 2025/26, regulamin seniorów PZPN dla lig ZPN) — nie; część podokręgów prowadzi
//    klasyfikację fair play osobno (wyróżnienie na koniec sezonu), np. podokręg Częstochowa ŚlZPN.
// Dlatego kryterium działa tylko na szczeblu 1, a dla pozostałych lig zakładka „Fair play” jest klasyfikacją informacyjną.
// Gdy któryś ZPN wprowadzi kryterium — dopisz nazwę ligi (fragment) do FAIR_PLAY_KRYTERIUM_ZPN.
import type { Liga, StanGry, Wynik } from "../types";
import { rozkodujZdarzenia } from "../zdarzeniaKompakt";
import { podpisWynikow } from "../podpisKlubow";

export interface WierszFairPlay { klubId: string; m: number; zolte: number; zoltoCzerwone: number; czerwone: number; pkt: number; naMecz: number }

/** Fragmenty nazw lig ZPN, których regulamin ma kryterium fair play przy równej liczbie punktów (na dziś — żaden potwierdzony). */
export const FAIR_PLAY_KRYTERIUM_ZPN: string[] = [];
export const PKT_ZOLTA = 1, PKT_ZOLTO_CZERWONA = 3, PKT_CZERWONA = 3;

/** Czy w tej lidze punkty fair play rozstrzygają o miejscu przy równej liczbie punktów. */
export function fairPlayWTabeli(liga: Pick<Liga, "poziom" | "nazwa">): boolean {
  if (liga.poziom === 1) return true;
  return FAIR_PLAY_KRYTERIUM_ZPN.some((f) => (liga.nazwa ?? "").includes(f));
}

/** Kartki jednego meczu wg drużyn: [klubId, żółte, żółto-czerwone, czerwone]. */
export function kartkiMeczu(w: Wynik): Record<string, { z: number; zc: number; c: number }> {
  const zd = w.zdarzenia ?? (w.zt ? rozkodujZdarzenia(w.zt, w.dom, w.gosc) : []);
  const out: Record<string, { z: number; zc: number; c: number }> = { [w.dom]: { z: 0, zc: 0, c: 0 }, [w.gosc]: { z: 0, zc: 0, c: 0 } };
  const zawodnicy = new Map<string, { klub: string; z: number; c: number }>();
  for (const e of zd) {
    if (e.typ !== "zolta" && e.typ !== "czerwona") continue;
    const k = `${e.klubId}|${e.zawodnikId}`; const x = zawodnicy.get(k) ?? { klub: e.klubId, z: 0, c: 0 };
    if (e.typ === "zolta") x.z++; else x.c++;
    zawodnicy.set(k, x);
  }
  for (const x of zawodnicy.values()) {
    const o = out[x.klub]; if (!o) continue;
    if (x.c > 0 && x.z > 0) { o.zc++; o.z += Math.max(0, x.z - 1); } // druga żółta → żółto-czerwona; pierwsza wchodzi w nią
    else if (x.c > 0) o.c++;
    else o.z += Math.min(2, x.z);
  }
  return out;
}

const cache = new WeakMap<Wynik[][], { n: string; t: Map<string, WierszFairPlay> }>(); // n: podpis wyników (sesja 2: walkower zmienia zapisany wynik)
/** Klasyfikacja fair play ligi (posortowana: mniej punktów karnych wyżej; przy równych — mniej na mecz, więcej meczów). */
export function klasyfikacjaFairPlay(s: StanGry, liga: Liga): WierszFairPlay[] {
  const n = podpisWynikow(liga.wyniki);
  let c = cache.get(liga.wyniki);
  if (!c || c.n !== n) {
    const t = new Map<string, WierszFairPlay>();
    for (const id of liga.kluby) t.set(id, { klubId: id, m: 0, zolte: 0, zoltoCzerwone: 0, czerwone: 0, pkt: 0, naMecz: 0 });
    for (const k of liga.wyniki) for (const w of k ?? []) {
      if (w.anulowany || w.walkower) continue;
      const km = kartkiMeczu(w);
      for (const id of [w.dom, w.gosc]) {
        const r = t.get(id); if (!r) continue;
        r.m++; r.zolte += km[id].z; r.zoltoCzerwone += km[id].zc; r.czerwone += km[id].c;
      }
    }
    for (const r of t.values()) { r.pkt = r.zolte * PKT_ZOLTA + r.zoltoCzerwone * PKT_ZOLTO_CZERWONA + r.czerwone * PKT_CZERWONA; r.naMecz = r.m ? r.pkt / r.m : 0; }
    c = { n, t }; cache.set(liga.wyniki, c);
  }
  return [...c.t.values()].filter((r) => liga.kluby.includes(r.klubId))
    .sort((a, b) => a.pkt - b.pkt || a.naMecz - b.naMecz || b.m - a.m || (s.kluby[a.klubId]?.nazwa ?? "").localeCompare(s.kluby[b.klubId]?.nazwa ?? "", "pl"));
}

/** Punkty karne klubów ligi (do kryterium w tabelaLigi). */
export function punktyFairPlay(s: StanGry, liga: Liga): Record<string, number> {
  const o: Record<string, number> = {};
  for (const r of klasyfikacjaFairPlay(s, liga)) o[r.klubId] = r.pkt;
  return o;
}

/** Wiadomość na koniec sezonu: zwycięzca klasyfikacji fair play ligi gracza (raz na sezon). */
export function ogloszenieFairPlay(s: StanGry): string | null {
  const ss = s;
  if (ss.fairPlayOgl === s.sezon) return null;
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub)) ?? s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; if (!liga) return null;
  const rozegrane = liga.wyniki.filter((k) => k && k.length).length;
  if (!s.koniecSezonu && rozegrane < liga.terminarz.length) return null; // po ostatniej kolejce
  const t = klasyfikacjaFairPlay(s, liga); if (!t.length || !t[0].m) return null;
  ss.fairPlayOgl = s.sezon;
  const pierwszy = t[0], moj = t.findIndex((r) => r.klubId === s.mojKlub) + 1, ost = t[t.length - 1];
  const naz = (id: string) => s.kluby[id]?.nazwa ?? "?";
  const mojeSlowo = moj === 1 ? " To Wy — dyplom i wyróżnienie od związku, zarząd zadowolony." : moj > 0 ? ` Wy: ${moj}. miejsce (${t[moj - 1].pkt} pkt karnych).` : "";
  return `🤝 Klasyfikacja fair play — ${liga.nazwa}: wygrywa ${naz(pierwszy.klubId)} (${pierwszy.pkt} pkt karnych w ${pierwszy.m} meczach: ${pierwszy.zolte} żółtych, ${pierwszy.zoltoCzerwone + pierwszy.czerwone} czerwonych).${mojeSlowo} Najwięcej kartek: ${naz(ost.klubId)} (${ost.pkt} pkt).`;
}
