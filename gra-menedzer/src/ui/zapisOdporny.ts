// P117 (2.1.18): odporny zapis gry — wspólny dla 4 karier (menedżer / zawodnik, symulowana / grana: ten sam StanGry,
// różnią się tylko prefiksem kluczy). Bez zmiany formatu zapisu (czysty JSON StanGry) — stare zapisy wczytują się jak dotąd.
//  • zapis „z potwierdzeniem”: tekst najpierw do klucza roboczego (…-nowy), potem do głównego, na końcu znacznik
//    (długość + suma kontrolna). Przerwany zapis na telefonie (zamknięta karta, brak baterii, system ubił aplikację) zostawia
//    poprzedni dobry zapis albo kompletny klucz roboczy — nigdy tylko ucięty tekst bez zapasu;
//  • odczyt: główny (gdy znacznik się zgadza albo go brak — stary zapis) → roboczy → pierścień autozapisów (najnowszy pierwszy)
//    → dawna kopia zapasowa; pierwszy, który się parsuje i ma świat gry, wygrywa;
//  • pierścień autozapisów: co `CO_ILE` autozapisów kopia trafia do kolejnego z `ROZMIAR_PIERSCIENIA` miejsc (rotacja) —
//    gracz może wrócić do jednego z trzech wcześniejszych momentów („Wczytaj grę” › Autozapisy);
//  • indeks slotów: gdy uszkodzony — odbudowa z kluczy magazynu.
// Magazyn jest abstrakcyjny (IndexedDB / AsyncStorage w ui/zapis.ts, pamięć w testerze parytetu 91).

export interface Magazyn {
  pobierz(k: string): Promise<string | null>;
  wstaw(k: string, v: string): Promise<void>;
  usun(k: string): Promise<void>;
  klucze?(): Promise<string[]>;
}
export interface Znacznik { dl: number; suma: string; kiedy: number }
export interface MetaAutozapisu { nr: number; kiedy: number; nazwa: string; liga: string; sezon: number; dzien?: string; rozmiarKB: number }

export const ROZMIAR_PIERSCIENIA = 3;
export const CO_ILE = 10;

/** Suma kontrolna FNV-1a (32 bit) z tekstu — wykrywa ucięty lub podmieniony zapis. Szybka, bez zależności. */
export function sumaKontrolna(t: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
const kRob = (k: string) => `${k}-nowy`;
const kZn = (k: string) => `${k}-znacznik`;
export const kluczPierscienia = (prefiks: string, nr: number) => `${prefiks}-auto-${nr}`;
const kIndeksuPierscienia = (prefiks: string) => `${prefiks}-auto-indeks`;

/** Czy tekst to zapis gry (parsuje się i ma świat). */
export function poprawnyZapis(t: string | null | undefined): boolean {
  if (!t) return false;
  try { const s = JSON.parse(t) as { kluby?: unknown; ligi?: unknown; mojKlub?: unknown }; return !!s && !!s.kluby && !!s.ligi && s.mojKlub != null; } catch { return false; }
}

/** Zapis z potwierdzeniem: roboczy → główny → znacznik → sprzątnięcie roboczego. Rzuca, gdy magazyn odmówi.
 *  `suma` — gotowa suma kontrolna tego tekstu (autozapis w tle: policzona w workerze kompresji, ten sam FNV-1a). */
export async function zapiszBezpiecznie(m: Magazyn, klucz: string, tekst: string, suma?: string): Promise<void> {
  const zn: Znacznik = { dl: tekst.length, suma: suma ?? sumaKontrolna(tekst), kiedy: Date.now() };
  await m.wstaw(kRob(klucz), tekst);
  await m.wstaw(klucz, tekst);
  await m.wstaw(kZn(klucz), JSON.stringify(zn));
  await m.usun(kRob(klucz)).catch(() => {});
}

/** Odczyt głównego klucza z kontrolą: tekst, gdy kompletny (znacznik zgodny albo brak znacznika i JSON poprawny). */
async function odczytKontrolowany(m: Magazyn, klucz: string): Promise<string | null> {
  const t = await m.pobierz(klucz).catch(() => null);
  if (!t) return null;
  const zt = await m.pobierz(kZn(klucz)).catch(() => null);
  if (zt) {
    try { const z = JSON.parse(zt) as Znacznik; if (z.dl === t.length && z.suma === sumaKontrolna(t)) return t; }
    catch { /* uszkodzony znacznik — decyduje poprawność JSON */ }
  }
  return poprawnyZapis(t) ? t : null;
}

/** Odczyt odporny: główny → roboczy → pierścień (najnowszy pierwszy) → zapasowe (np. dawna kopia). Zwraca tekst i źródło. */
export async function odczytajBezpiecznie(m: Magazyn, klucz: string, prefiksPierscienia?: string, zapasowe: string[] = []): Promise<{ tekst: string; zrodlo: string } | null> {
  const glowny = await odczytKontrolowany(m, klucz);
  if (glowny) return { tekst: glowny, zrodlo: "glowny" };
  const rob = await m.pobierz(kRob(klucz)).catch(() => null);
  if (poprawnyZapis(rob)) return { tekst: rob!, zrodlo: "roboczy" };
  if (prefiksPierscienia) for (const a of await listaAutozapisow(m, prefiksPierscienia)) {
    const t = await m.pobierz(kluczPierscienia(prefiksPierscienia, a.nr)).catch(() => null);
    if (poprawnyZapis(t)) return { tekst: t!, zrodlo: `auto-${a.nr}` };
  }
  for (const k of zapasowe) { const t = await m.pobierz(k).catch(() => null); if (poprawnyZapis(t)) return { tekst: t!, zrodlo: k }; }
  return null;
}

/** Lista autozapisów pierścienia (najnowszy pierwszy). */
export async function listaAutozapisow(m: Magazyn, prefiks: string): Promise<MetaAutozapisu[]> {
  try { const t = await m.pobierz(kIndeksuPierscienia(prefiks)); const a = t ? (JSON.parse(t) as MetaAutozapisu[]) : []; return Array.isArray(a) ? a.filter((x) => x && typeof x.nr === "number").sort((x, y) => y.kiedy - x.kiedy) : []; }
  catch { return []; }
}

/** Następne miejsce pierścienia: wolne, a gdy pełny — najstarsze. */
export function nastepneMiejsce(lista: MetaAutozapisu[]): number {
  for (let i = 0; i < ROZMIAR_PIERSCIENIA; i++) if (!lista.some((x) => x.nr === i)) return i;
  return [...lista].sort((a, b) => a.kiedy - b.kiedy)[0].nr;
}

/** Wpis do pierścienia (rotacja): tekst do najstarszego / wolnego miejsca + indeks. */
export async function wpiszDoPierscienia(m: Magazyn, prefiks: string, tekst: string, meta: Omit<MetaAutozapisu, "nr" | "rozmiarKB">): Promise<MetaAutozapisu> {
  const lista = await listaAutozapisow(m, prefiks);
  const nr = nastepneMiejsce(lista);
  const wpis: MetaAutozapisu = { ...meta, nr, rozmiarKB: Math.round(tekst.length / 1024) };
  await m.wstaw(kluczPierscienia(prefiks, nr), tekst);
  await m.wstaw(kIndeksuPierscienia(prefiks), JSON.stringify([wpis, ...lista.filter((x) => x.nr !== nr)]));
  return wpis;
}

/** Usuwa pierścień (nowa kariera w tym trybie). */
export async function usunPierscien(m: Magazyn, prefiks: string): Promise<void> {
  for (let i = 0; i < ROZMIAR_PIERSCIENIA; i++) await m.usun(kluczPierscienia(prefiks, i)).catch(() => {});
  await m.usun(kIndeksuPierscienia(prefiks)).catch(() => {});
}

/** Usuwa główny zapis z kluczem roboczym i znacznikiem. */
export async function usunBezpiecznie(m: Magazyn, klucz: string): Promise<void> {
  await m.usun(klucz); await m.usun(kRob(klucz)).catch(() => {}); await m.usun(kZn(klucz)).catch(() => {});
}

/** Odbudowa indeksu slotów z kluczy magazynu, gdy indeks jest uszkodzony (lista meta z samych zapisów). */
export async function odbudujIndeks<T extends { id: string; kiedy: number }>(m: Magazyn, prefiksSlotu: string, meta: (id: string, tekst: string) => T | null): Promise<T[]> {
  if (!m.klucze) return [];
  const out: T[] = [];
  for (const k of await m.klucze()) {
    if (!k.startsWith(prefiksSlotu) || k.endsWith("-nowy") || k.endsWith("-znacznik")) continue;
    const t = await odczytKontrolowany(m, k) ?? await m.pobierz(kRob(k)).catch(() => null);
    if (!poprawnyZapis(t)) continue;
    const x = meta(k.slice(prefiksSlotu.length), t!); if (x) out.push(x);
  }
  return out.sort((a, b) => b.kiedy - a.kiedy);
}

/** Magazyn w pamięci (testy): `przerwijPo` — po ilu zapisach następny zapisuje tylko połowę tekstu i rzuca (ubita aplikacja). */
export function magazynWPamieci(): Magazyn & { mapa: Map<string, string>; przerwijPo: number | null; zapisow: number } {
  const mapa = new Map<string, string>();
  const m = {
    mapa, przerwijPo: null as number | null, zapisow: 0,
    async pobierz(k: string) { return mapa.get(k) ?? null; },
    async wstaw(k: string, v: string) {
      if (m.przerwijPo != null && m.zapisow >= m.przerwijPo) { mapa.set(k, v.slice(0, Math.floor(v.length / 2))); m.przerwijPo = null; throw new Error("przerwany zapis"); }
      m.zapisow++; mapa.set(k, v);
    },
    async usun(k: string) { mapa.delete(k); },
    async klucze() { return [...mapa.keys()]; },
  };
  return m;
}
