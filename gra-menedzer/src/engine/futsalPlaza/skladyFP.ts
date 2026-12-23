// 2.1.20 (sesja 3) — kadry drużyn hali i plaży z PRAWDZIWYCH osób świata gry (poziom „podstawowy”): ta sama osoba w 11 × 11 i w hali
// (DNA → twarz, głos, charakter; imię i nazwisko na plecach). Kolejność: osoby świata grające w tej drużynie (udział w dyscyplinie),
// potem pełnoletni zawodnicy klubów z miasta drużyny, potem z województwa (futsal i plaża w Polsce to przede wszystkim zawodnicy
// amatorskich i półzawodowych klubów z regionu — MODEL doboru). Każda osoba gra w lidze tylko w jednej drużynie, numery w drużynie się
// nie powtarzają (Futsal Ekstraklasa art. 32.2: stałe numery 1–99), bramkarz pierwszy. Deterministycznie (hasz), bez losowania świata.
// Juniorzy poniżej 18 lat nie trafiają do kadr (zasada gry: bez twarzy juniorów).
import type { StanGry } from "../types";
import type { Dyscyplina, LigaFP } from "./typy";
import { odczytFP } from "./stan";

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const CACHE = new WeakMap<object, Map<string, string[][]>>();
/** Rozmiar kadry meczowej (protokół: 5 na boisku + rezerwowi — przepisyMeczu.PROTOKOL; tu 5 + 7). */
export const KADRA_FP = 12;

/** Kadry wszystkich drużyn ligi `L` (indeks drużyny → id zawodników, [0] = bramkarz). */
export function kadryLigiFP(s: StanGry, L: LigaFP): string[][] {
  let m = CACHE.get(s.zawodnicy); if (!m) { m = new Map(); CACHE.set(s.zawodnicy, m); }
  const kl = `${L.key}|${L.sezon ?? s.sezon}`; const jest = m.get(kl); if (jest) return jest;
  const d = L.dysc as Dyscyplina; const uzyte = new Set<string>();
  const osoby = Object.entries(odczytFP(s)?.osoby ?? {}) as [string, { udzial?: Partial<Record<Dyscyplina, { druzyna?: string }>> }][];
  const wojMiasta = new Map<string, string | undefined>(); for (const k of Object.values(s.kluby)) if (k.miasto && !wojMiasta.has(k.miasto)) wojMiasta.set(k.miasto, k.woj);
  const doroslyZ = (k: { zawodnicy: string[] }) => k.zawodnicy.filter((id) => { const z = s.zawodnicy[id]; return z && (z.wiek ?? 0) >= 18 && !uzyte.has(id); });
  const out = L.druzyny.map((dr, i) => {
    const kadra: string[] = []; const numery = new Set<number>();
    const dodaj = (id: string) => { const z = s.zawodnicy[id]; if (!z || uzyte.has(id) || kadra.length >= KADRA_FP) return; const nr = z.numer ?? 0; if (nr && numery.has(nr)) return; uzyte.add(id); kadra.push(id); if (nr) numery.add(nr); };
    for (const [id, o] of osoby) if (o.udzial?.[d]?.druzyna === dr.nazwa && (s.zawodnicy[id]?.wiek ?? 0) >= 18) dodaj(id);
    const woj = wojMiasta.get(dr.miasto);
    for (const krok of [(k: { miasto: string }) => k.miasto === dr.miasto, (k: { woj?: string }) => !!woj && k.woj === woj, () => true]) {
      if (kadra.length >= KADRA_FP) break;
      const kand = Object.values(s.kluby).filter((k) => (k.poziom ?? 9) >= 4 && krok(k as never)).flatMap(doroslyZ).sort((a, b) => h32(`${kl}|${i}|${a}`) - h32(`${kl}|${i}|${b}`));
      const br = kand.find((id) => s.zawodnicy[id].poz === "BR"); if (br && !kadra.some((x) => s.zawodnicy[x].poz === "BR")) dodaj(br);
      for (const id of kand) { if (kadra.length >= KADRA_FP) break; if (s.zawodnicy[id].poz !== "BR") dodaj(id); }
    }
    const b = kadra.findIndex((x) => s.zawodnicy[x].poz === "BR"); if (b > 0) kadra.unshift(...kadra.splice(b, 1));
    return kadra;
  });
  m.set(kl, out); return out;
}

/** Piątka meczowa drużyny (bramkarz + 4) i ławka — z kadry ligi. */
export function skladMeczowyFP(s: StanGry, L: LigaFP, i: number): { piatka: string[]; lawka: string[] } {
  const k = kadryLigiFP(s, L)[i] ?? []; return { piatka: k.slice(0, 5), lawka: k.slice(5) };
}
