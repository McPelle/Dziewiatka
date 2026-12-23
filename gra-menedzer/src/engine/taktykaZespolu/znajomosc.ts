// Taktyka zespołu (sesja 6) — P38: zgranie taktyczne. Formacja: istniejące `znajomoscFormacji` (mecze + trening „Zgranie
// zespołu”, engine/taktyka.ts: zgranieTaktyczne). Instrukcje: nowe `Klub.zgranieInstrukcji` = klucz zestawu instrukcji
// („system” drużyny) i poziom 0–10. Ten sam zestaw → +1 po każdym meczu (+0,5 za trening zgrania); zmiana zestawu → poziom
// spada do 40% (zespół uczy się od nowa). KAŻDY klub (gracz i AI) tą samą regułą: klucz klubu gracza z jego instrukcji,
// klucz klubu AI z tożsamości taktycznej trenera (styl, pressing, linia — zmienia się ze zmianą trenera).
// Model gry: tempo nauki (+1/mecz, 10 = pełne zgranie, 40% po zmianie) — brak danych źródłowych (README).
import type { StanGry, Taktyka } from "../types";
import type { ZgranieInstrukcji } from "./typy";
import { tozsamoscTrenera } from "../karuzelaTrenerska/tozsamosc";
import { decydujeGracz } from "../meczNaZywo"; // kto prowadzi klub: jedna definicja silnika (moduł nie zna trybu kariery)

export const ZGRANIE_MAX = 10;
export const ZGRANIE_START = 6;     // klub bez historii (stary zapis, nowy świat): zna swój system „średnio”
export const SPADEK_PO_ZMIANIE = 0.4;

function h32(t: string): string { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

/** Klucz zestawu instrukcji klubu gracza (instrukcje zespołowe + indywidualne kody; bez celów krycia — zależą od rywala). */
export function kluczTaktyki(t: Taktyka): string {
  const zesp = [t.pressing, t.liniaObrony, t.liniaPressingu, t.rozegranie, t.kanal, t.szerokosc, t.tempo, t.przejscie, t.wznowienie, t.krycie, t.kontry ? "k" : "", t.pulapka ? "p" : ""].map((x) => x ?? "-").join("|");
  const ind = Object.entries(t.instrukcjeZaw ?? {}).filter(([, v]) => v.length).map(([id, v]) => `${id}:${[...v].sort().join(",")}`).sort().join(";");
  return h32(`${zesp}#${ind}`);
}
/** Klucz systemu klubu AI (tożsamość trenera). */
export function kluczAI(s: StanGry, klubId: string): string {
  try { const t = tozsamoscTrenera(s, klubId); return h32(`${t.styl}|${t.pressing}|${t.linia}|${t.ulubiona}`); } catch { return "ai"; }
}
/** G6-75: taktyka gracza tylko dla klubu, o którym decyduje gracz (decydujeGracz silnika); inaczej plan trenera AI. */
export const kluczKlubu = (s: StanGry, klubId: string) => (decydujeGracz(s, klubId) && s.taktyka ? kluczTaktyki(s.taktyka) : kluczAI(s, klubId));

/** Zgranie instrukcji 0–1 przy obecnym kluczu (przed meczem: zmieniony zestaw = poziom już po spadku). */
export function zgranieInstrukcji(s: StanGry, klubId: string, klucz = kluczKlubu(s, klubId)): number {
  const z = s.kluby[klubId]?.zgranieInstrukcji;
  if (!z) return ZGRANIE_START / ZGRANIE_MAX;
  return (z.klucz === klucz ? z.poziom : z.poziom * SPADEK_PO_ZMIANIE) / ZGRANIE_MAX;
}

/** Po meczu (oba silniki, oba kluby): ten sam system → +1, nowy → spadek i nauka od nowa. */
export function zgranieInstrukcjiPoMeczu(s: StanGry, klubId: string, ile = 1): void {
  const k = s.kluby[klubId]; if (!k) return;
  const klucz = kluczKlubu(s, klubId);
  const z: ZgranieInstrukcji = k.zgranieInstrukcji ?? { klucz, poziom: ZGRANIE_START };
  k.zgranieInstrukcji = z.klucz === klucz ? { klucz, poziom: Math.min(ZGRANIE_MAX, z.poziom + ile) } : { klucz, poziom: Math.min(ZGRANIE_MAX, z.poziom * SPADEK_PO_ZMIANIE + ile) };
}

/** Paski zgrania (UI Taktyki): formacja i instrukcje w procentach. */
export function paskiZgrania(s: StanGry, zgranieFormacji: number): { formacja: number; instrukcje: number; zmiana: boolean } {
  const z = s.kluby[s.mojKlub]?.zgranieInstrukcji, klucz = kluczTaktyki(s.taktyka);
  return { formacja: zgranieFormacji, instrukcje: Math.round(zgranieInstrukcji(s, s.mojKlub, klucz) * 100), zmiana: !!z && z.klucz !== klucz };
}
