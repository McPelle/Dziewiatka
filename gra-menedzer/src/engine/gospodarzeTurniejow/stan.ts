// Stan gospodarzy w zapisie gry (s.gospodarzeTurniejow) i publiczne API: gospodarze edycji, nazwa turnieju z gospodarzem,
// stadiony, zasada awansu gospodarza, gospodarz turnieju finałowego Ligi Narodów. Stare zapisy: stan tworzony leniwie,
// decyzje odtwarzane deterministycznie z ziarna kariery (te same, co dostałby nowy zapis z tym ziarnem).
import { ziarno } from "../generatorReprezentacji/rozgrywki";
import { PO_KODZIE, kodKraju, nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import { rng, type Rng } from "../generatorWydarzen/los";
import { BEZ_GOSPODARZA } from "./dane/regiony";
import type { StanGry } from "../types";
import { dataPelna, decyzja, listaKrajow, nowyCtx, stadionyKraju } from "./generator";
import { ZNANI } from "./dane/znani";
import { CYKL, kluczZId } from "./turnieje";
import type { Decyzja, KluczT, StanGospodarzy } from "./typy";

type SG = StanGry & { gospodarzeTurniejow?: StanGospodarzy };

export function stanGospodarzy(s: StanGry): StanGospodarzy {
  const x = s as SG;
  if (x.gospodarzeTurniejow?.wersja !== 1) x.gospodarzeTurniejow = { wersja: 1, d: {}, ogl: {} };
  x.gospodarzeTurniejow.d ??= {}; x.gospodarzeTurniejow.ogl ??= {};
  return x.gospodarzeTurniejow;
}
const ctxS = (s: StanGry) => nowyCtx(ziarno(s), stanGospodarzy(s).d);

/** Gospodarze edycji (prawdziwi albo wygenerowani; null — brak edycji / poza zakresem). */
export function gospodarze(s: StanGry, k: KluczT, rok: number): Decyzja | null {
  if (k === "lnf") return stanGospodarzy(s).d[`lnf|${rok}`] ?? null;
  return decyzja(ctxS(s), k, rok);
}
/** Gospodarze z id edycji świata reprezentacji / generatora PZPN (np. „euro2036”, „msu20-2031”). */
export function gospodarzeEdycji(s: StanGry, id: string): Decyzja | null {
  const x = kluczZId(id); return x ? gospodarze(s, x.k, x.rok) : null;
}
/** Czy decyzja jest już ogłoszona w dniu gry `dzis` (RRRR-MM-DD). */
export const ogloszona = (d: Decyzja, dzis: string) => d.data <= dzis;

/** „Hiszpania, Portugalia i Maroko” (z meczami otwarcia: „… oraz Urugwaj, Argentyna i Paragwaj”). */
export function opisGospodarzy(d: Decyzja): string {
  return d.miasto && CYKL[d.k]?.jeden ? `${d.miasto}, ${nazwaKraju(d.kraje[0])}` : `${listaKrajow(d.kraje)}${d.otw?.length ? ` (mecze otwarcia: ${listaKrajow(d.otw)})` : ""}`;
}
/** Nazwa edycji z gospodarzem: „Mistrzostwa Świata 2038 (Stany Zjednoczone i Meksyk)”. Przed ogłoszeniem — bez gospodarza. */
export function nazwaZGospodarzem(nazwa: string, d: Decyzja | null, dzis?: string): string {
  const baza = nazwa.replace(/\s*\([^)]*\)\s*$/, "");
  if (!d || !d.kraje.length || (dzis && !ogloszona(d, dzis))) return baza;
  return `${baza} (${d.miasto && (CYKL[d.k]?.jeden || d.k === "io") ? d.miasto : listaKrajow(d.kraje)})`;
}

/** Gospodarz turnieju finałowego Ligi Narodów: UEFA wybiera spośród uczestników z obiektami (≥ 40 000 miejsc). Zapisane w stanie. */
export function gospodarzLNF(s: StanGry, rok: number, kandydaci: string[], data: string): Decyzja {
  const st = stanGospodarzy(s); const kl = `lnf|${rok}`;
  if (st.d[kl]) return st.d[kl];
  const z = ZNANI.lnf?.[rok];
  const r = rng(`lnf|${ziarno(s)}|${rok}`);
  const host = r.wazone(kandydaci, (k) => 0.3 + stadionyKraju(k).filter((x) => x[2] >= 40000).length) ?? kandydaci[0];
  const obiekty = stadionyKraju(host).filter((x) => x[2] >= 30000).slice(0, 2);
  st.d[kl] = { k: "lnf", rok, kraje: [host], data: z ? dataPelna(z.decyzja) : data, real: z ? 1 : 0, st: obiekty, auto: "brak", uw: z?.uwaga };
  return st.d[kl];
}

/** Kraje z awansem z urzędu (wg zasady edycji) spośród gospodarzy; `uczestnicy` — kto awansował z eliminacji (max2). */
export function awansGospodarzy(d: Decyzja | null, wEliminacjach?: (kod: string) => number): string[] {
  if (!d || !d.kraje.length) return [];
  const k = d.kraje.filter((x) => PO_KODZIE[x]);
  if (d.auto === "wszyscy") return [...k, ...(d.otw ?? [])];
  if (d.auto === "max2") return [...k].sort((a, b) => (wEliminacjach?.(b) ?? PO_KODZIE[b].pkt0) - (wEliminacjach?.(a) ?? PO_KODZIE[a].pkt0)).slice(0, 2);
  return [];
}

/** Rozmiar zapisu w nieskończonej karierze: decyzje starsze niż 65 lat (generator patrzy najwyżej 60 lat wstecz, więc nowe decyzje
 *  się nie zmieniają; usunięte i tak odtwarza się deterministycznie z ziarna) i znaczniki ogłoszeń minionych lat. */
export function przytnijGospodarzy(s: StanGry, rok: number): void {
  const st = stanGospodarzy(s);
  for (const k of Object.keys(st.d)) if (st.d[k].rok < rok - 65) delete st.d[k];
  for (const k of Object.keys(st.ogl)) if (Number(k.split("|")[1]) < rok - 1) delete st.ogl[k];
}

/** Wszystkie edycje (prawdziwe i wygenerowane) w latach — dla UI, testera i kroniki. */
export function edycjeGospodarzy(s: StanGry, od: number, doR: number, klucze?: KluczT[]): Decyzja[] {
  const out: Decyzja[] = [];
  for (const def of Object.values(CYKL)) {
    if (klucze && !klucze.includes(def.k)) continue;
    for (let r = od; r <= doR; r++) { const d = gospodarze(s, def.k, r); if (d) out.push(d); }
  }
  for (const d of Object.values(stanGospodarzy(s).d)) if (d.k === "lnf" && d.rok >= od && d.rok <= doR && (!klucze || klucze.includes("lnf"))) out.push(d);
  return out.sort((a, b) => a.rok - b.rok || a.k.localeCompare(b.k));
}
/** Gospodarz mini-turnieju eliminacji młodzieżowych UEFA (grupa czterech drużyn grająca w jednym kraju; nazwy polskie).
 *  UEFA powierza turniej federacji z zapleczem — waga wg liczby obiektów kraju z danych, bez krajów objętych zakazem
 *  meczów u siebie (`wyklucz`) i rzadziej dla gospodarza poprzedniej rundy (`poprzedni`). */
export function gospodarzMiniTurnieju(kandydaci: string[], r: Rng, wyklucz: (n: string) => boolean = () => false, poprzedni: string[] = []): string {
  const pula = kandydaci.filter((n) => !wyklucz(n) && !BEZ_GOSPODARZA.has(kodKraju(n) ?? ""));
  const waga = (n: string) => (0.6 + 0.3 * Math.min(5, stadionyKraju(kodKraju(n) ?? "").length)) * (poprzedni.includes(n) ? 0.35 : 1);
  return r.wazone(pula, waga) ?? pula[0] ?? kandydaci[0];
}
export { CYKL };
