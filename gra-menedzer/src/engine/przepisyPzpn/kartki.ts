// Ostrzeżenie przed pauzą za kartki: kierownik drużyny pilnuje ewidencji napomnień i przed meczem zgłasza trenerowi,
// komu kolejna żółta kartka da przymusową pauzę. Progi z generatora dyscypliny (RD PZPN — 4. i 8. napomnienie: 1 mecz,
// 12. i 16.: 2 mecze; odstępstwa ZPN, gdzie za żółte kartki są tylko kary pieniężne) — tu nic nie liczymy od nowa.
import { PAUZA_ZA_NAPOMNIENIA, bezPauzyZaZolte } from "../generatorDyscypliny/przepisy";
import { zwiazekGracza } from "../generatorDyscypliny/organy";
import { typLigi } from "../regulyZpn";
import type { StanGry, Zawodnik } from "../types";
import { przepisyStan } from "./typy";
import { imieINazwisko } from "../odmiana";

export interface Zagrozony { z: Zawodnik; kartki: number; pauza: number }

/** Zawodnicy klubu gracza, którym następna żółta kartka da pauzę (bez zawieszonych). */
export function zagrozeniPauza(s: StanGry): Zagrozony[] {
  const k = s.kluby[s.mojKlub]; if (!k) return [];
  const typ = typLigi(s.ligi[k.poziom - 1]?.nazwa ?? "");
  if (bezPauzyZaZolte(zwiazekGracza(s).kod, typ)) return [];
  const out: Zagrozony[] = [];
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z || z.zawieszenie > 0) continue;
    const p = PAUZA_ZA_NAPOMNIENIA.pauza((z.kartki ?? 0) + 1);
    if (p > 0) out.push({ z, kartki: z.kartki ?? 0, pauza: p });
  }
  return out.sort((a, b) => b.kartki - a.kartki);
}

/** Po kolejce: jednorazowe ostrzeżenie dla każdego nowo zagrożonego zawodnika (przed następnym meczem). */
export function ostrzezeniaKartkowe(s: StanGry): string[] {
  const st = przepisyStan(s); const juz = (st.ostrzezenia ??= {});
  const lista = zagrozeniPauza(s).filter((x) => juz[x.z.id] !== x.kartki);
  for (const x of lista) juz[x.z.id] = x.kartki;
  // porządek: wpisy zawodników, którzy odeszli
  const kadra = new Set(s.kluby[s.mojKlub]?.zawodnicy ?? []);
  for (const id of Object.keys(juz)) if (!kadra.has(id)) delete juz[id];
  if (!lista.length) return [];
  const opis = lista.map((x) => `${imieINazwisko(x.z)} (${x.kartki} ŻK — kolejna to ${x.pauza === 1 ? "mecz" : `${x.pauza} mecze`} pauzy)`).join(", ");
  return [`🟨 Kierownik drużyny: na krawędzi pauzy za kartki — ${opis}. W meczu warto uważać na dyskusje z sędzią i taktyczne faule.`];
}

/** K8 (komentarz meczu): skutek PIERWSZEJ żółtej kartki zawodnika w meczu LIGOWYM wg ewidencji silnika — `z.kartki` to stan
 *  przed meczem (mecz na żywo rozlicza kartki po końcowym gwizdku: mecz.ts meczZeScenariusza dolicza napomnienie i nakłada pauzę
 *  przy 4./8. — 1 mecz, 12./16.… — 2, te same progi PAUZA_ZA_NAPOMNIENIA). `n` — które to napomnienie w sezonie, `pauza` — mecze
 *  przymusowej pauzy za tę kartkę (0 = bez progu), `nastepna` — pauza za kolejną. null: brak zawodnika albo klasa, w której
 *  wojewódzki ZPN nie stosuje pauz za żółte (bezPauzyZaZolte — wtedy komentator nic o pauzie nie mówi). Tu nic nie liczymy od nowa. */
export function skutekZoltejLigowej(s: StanGry, id: string): { n: number; pauza: number; nastepna: number } | null {
  const z = s.zawodnicy[id]; const k = s.kluby[s.mojKlub]; if (!z || !k) return null;
  if (bezPauzyZaZolte(zwiazekGracza(s).kod, typLigi(s.ligi[k.poziom - 1]?.nazwa ?? ""))) return null;
  const n = (z.kartki ?? 0) + 1;
  return { n, pauza: PAUZA_ZA_NAPOMNIENIA.pauza(n), nastepna: PAUZA_ZA_NAPOMNIENIA.pauza(n + 1) };
}

/** Czy silnik prowadzi ewidencję napomnień dla tego meczu ligowego: obie drużyny w lidze prowadzonego klubu i jedna z nich to ten klub.
 *  Ten sam warunek w każdej karierze (menedżer, zawodnik, własny klub) — widok komentarza pyta silnik i sam nie zna klubu gracza. */
export function ewidencjaZoltychMeczu(s: StanGry, domId: string, goscId: string): boolean {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 0) - 1];
  return !!liga && liga.kluby.includes(domId) && liga.kluby.includes(goscId) && (domId === s.mojKlub || goscId === s.mojKlub);
}
