// 2.1.22 (sesja 2): wspólny planer prac w bezczynności — jedno miejsce, w którym gra odkłada ciężką pracę wątku głównego
// (rendery portretów i strojów, pieczenie obrazów 3D, rozgrzewka shaderów, porządki w pamięci) na chwile, gdy przeglądarka
// nie ma nic pilniejszego. Zasady (opis API: README.md w tym folderze):
//   • requestIdleCallback z terminem (deadline.timeRemaining()); Safari na iOS go nie ma — zapas: klatka animacji + przerwa
//     i własny termin 12 ms od początku slotu (gest i przewijanie zdążą się narysować);
//   • kolejka priorytetów: PILNE (ktoś patrzy na zastępnik) → ZWYKLE → ZALEGLE (na zapas); w obrębie priorytetu kolejność dodania;
//   • najwyżej JEDNA ciężka praca na slot bezczynności i nigdy dwie naraz (także asynchroniczne: następna czeka na koniec
//     poprzedniej); lekkie prace dobierane, dopóki w slocie zostało ≥ 2 ms;
//   • tryb słabego profilu (lekka grafika dz_lekka, iPhone/iPad, ≤ 4 rdzenie, ≤ 3 GB pamięci): prace z `naEkranie`, które
//     akurat nie są widoczne, czekają (nie są pieczone na zapas); ZALEGLE czekają, dopóki jest cokolwiek pilniejszego;
//   • karta w tle (document.hidden): nic nie rusza — iOS ubija karty, które zajmują pamięć GPU;
//   • ta sama praca (klucz) dodana drugi raz nie dubluje się — dostaje tę samą obietnicę, a wyższy priorytet ją podbija.
// Diagnostyka: window.__dzPlaner (długość kolejki, wykonane, najdłuższa praca, tryb).

export const PILNE = 0, ZWYKLE = 1, ZALEGLE = 2;
export type Priorytet = typeof PILNE | typeof ZWYKLE | typeof ZALEGLE;

export interface OpcjePracy {
  /** PILNE / ZWYKLE (domyślnie) / ZALEGLE */
  priorytet?: Priorytet;
  /** ciężka praca (render WebGL, pieczenie obrazu: dziesiątki ms) — najwyżej jedna na slot, nigdy dwie naraz; domyślnie true */
  ciezka?: boolean;
  /** czy wynik jest teraz na ekranie — w trybie słabego profilu praca czeka, dopóki nie wróci true */
  naEkranie?: () => boolean;
  /** klucz bez dublowania: druga prośba o to samo dostaje tę samą obietnicę */
  klucz?: string;
  /** najdłużej tyle ms czekania na bezczynność (requestIdleCallback timeout); domyślnie wg priorytetu */
  limitMs?: number;
}

interface Termin { timeRemaining(): number; didTimeout: boolean }
type Idle = (f: (d: Termin) => void, o?: { timeout: number }) => number;
interface Wpis { praca: () => unknown; o: OpcjePracy; pr: Priorytet; nr: number; ok: (v: unknown) => void; blad: (e: unknown) => void; obietnica: Promise<unknown>; anulowana: boolean; dodana: number }

const LIMIT: Record<Priorytet, number> = { [PILNE]: 300, [ZWYKLE]: 1500, [ZALEGLE]: 5000 };
const SLOT_SAFARI_MS = 12, ZAPAS_LEKKIEJ_MS = 2, CZAS_MAKS_MS = 8000;

// ——— środowisko (podmienialne w testach: ustawSrodowiskoPlanera) ———
interface Srodowisko { idle: Idle | null; klatka: (f: () => void) => void; czas: () => number; ukryta: () => boolean; slaby: () => boolean; odlozenie: (f: () => void, ms: number) => void }
const okno = typeof window !== "undefined" ? (window as unknown as Record<string, unknown>) : null;
function slabyDomyslnie(): boolean {
  try {
    if (typeof localStorage !== "undefined" && localStorage.getItem("dz_lekka") === "1") return true;
    if (typeof navigator === "undefined") return false;
    const n = navigator as Navigator & { deviceMemory?: number; maxTouchPoints?: number };
    if (/iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === "MacIntel" && (n.maxTouchPoints ?? 0) > 1)) return true;
    if ((n.hardwareConcurrency ?? 8) <= 4) return true;
    if (n.deviceMemory != null && n.deviceMemory <= 3) return true;
  } catch { /* brak dostępu — profil zwykły */ }
  return false;
}
let env: Srodowisko = {
  idle: okno && typeof okno.requestIdleCallback === "function" ? (okno.requestIdleCallback as Idle).bind(window) : null,
  klatka: (f) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => f()) : setTimeout(f, 16)),
  czas: () => (typeof performance !== "undefined" ? performance.now() : Date.now()),
  ukryta: () => typeof document !== "undefined" && document.visibilityState === "hidden",
  slaby: slabyDomyslnie,
  odlozenie: (f, ms) => { setTimeout(f, ms); },
};
let slabyZapamietany: boolean | null = null;
const slaby = () => (slabyZapamietany ??= env.slaby());

// ——— stan ———
const kolejki: Wpis[][] = [[], [], []];
const poKluczu = new Map<string, Wpis>();
let nr = 0, zaplanowany = false, ciezkaTrwa = false, sluchaczWidocznosci = false;
const diag = { wkolejce: 0, wykonane: 0, najdluzszaMs: 0, ciezkichWSlocie: 0, tryb: "zwykly" as "zwykly" | "slaby", odlozoneNiewidoczne: 0, przeterminowane: 0 };
if (okno) okno.__dzPlaner = diag;

/** Dodaje pracę do planera. Zwraca obietnicę jej wyniku i funkcję anulowania (anulowana praca kończy się wynikiem undefined). */
export function zaplanuj<T>(praca: () => T | Promise<T>, o: OpcjePracy = {}): { wynik: Promise<T>; anuluj: () => void } {
  const pr = (o.priorytet ?? ZWYKLE) as Priorytet;
  const istniejacy = o.klucz ? poKluczu.get(o.klucz) : undefined;
  if (istniejacy && !istniejacy.anulowana) {
    if (pr < istniejacy.pr) { const k = kolejki[istniejacy.pr], i = k.indexOf(istniejacy); if (i >= 0) { k.splice(i, 1); istniejacy.pr = pr; kolejki[pr].push(istniejacy); kolejki[pr].sort((a, b) => a.nr - b.nr); } }
    return { wynik: istniejacy.obietnica as Promise<T>, anuluj: () => anulujWpis(istniejacy) };
  }
  let ok!: (v: unknown) => void, blad!: (e: unknown) => void;
  const obietnica = new Promise<unknown>((a, b) => { ok = a; blad = b; });
  const w: Wpis = { praca, o, pr, nr: nr++, ok, blad, obietnica, anulowana: false, dodana: env.czas() };
  kolejki[pr].push(w); if (o.klucz) poKluczu.set(o.klucz, w);
  odswiezDiag(); planuj();
  return { wynik: obietnica as Promise<T>, anuluj: () => anulujWpis(w) };
}

/** Skrót: obietnica wyniku pracy (bez anulowania). */
export const wBezczynnosci = <T>(praca: () => T | Promise<T>, o?: OpcjePracy) => zaplanuj(praca, o).wynik;

function anulujWpis(w: Wpis) {
  if (w.anulowana) return; w.anulowana = true;
  const k = kolejki[w.pr], i = k.indexOf(w); if (i >= 0) k.splice(i, 1);
  if (w.o.klucz && poKluczu.get(w.o.klucz) === w) poKluczu.delete(w.o.klucz);
  w.ok(undefined); odswiezDiag();
}

function odswiezDiag() { diag.wkolejce = kolejki[0].length + kolejki[1].length + kolejki[2].length + (ciezkaTrwa ? 1 : 0); diag.tryb = slaby() ? "slaby" : "zwykly"; }

/** Następna praca do wykonania w tym slocie (z pominięciem czekających na widoczność w trybie słabego profilu). */
function nastepna(tylkoLekkie: boolean): Wpis | null {
  const sl = slaby();
  for (let p = 0; p < 3; p++) {
    if (sl && p === ZALEGLE && (kolejki[PILNE].length || kolejki[ZWYKLE].length)) break;
    for (const w of kolejki[p]) {
      const ciezka = w.o.ciezka !== false;
      if (ciezka && (tylkoLekkie || ciezkaTrwa)) continue;
      if (sl && w.o.naEkranie && !bezpieczne(w.o.naEkranie)) { diag.odlozoneNiewidoczne++; continue; }
      return w;
    }
  }
  return null;
}
const bezpieczne = (f: () => boolean) => { try { return !!f(); } catch { return true; } };

function planuj() {
  if (zaplanowany) return;
  const czeka = kolejki.some((k) => k.length); if (!czeka) return;
  if (env.ukryta()) { // karta w tle: czekamy na powrót
    if (!sluchaczWidocznosci && typeof document !== "undefined") { sluchaczWidocznosci = true; const f = () => { if (!env.ukryta()) { document.removeEventListener("visibilitychange", f); sluchaczWidocznosci = false; planuj(); } }; document.addEventListener("visibilitychange", f); }
    return;
  }
  zaplanowany = true;
  const najpilniejszy = kolejki[PILNE].length ? PILNE : kolejki[ZWYKLE].length ? ZWYKLE : ZALEGLE;
  const limit = Math.min(...kolejki.flat().map((w) => w.o.limitMs ?? LIMIT[w.pr]), LIMIT[najpilniejszy]);
  if (env.idle) env.idle((d) => { zaplanowany = false; slot(d); }, { timeout: limit });
  else env.klatka(() => env.odlozenie(() => { zaplanowany = false; const t0 = env.czas(); slot({ timeRemaining: () => Math.max(0, SLOT_SAFARI_MS - (env.czas() - t0)), didTimeout: false }); }, 34));
}

/** Jeden slot bezczynności: najwyżej jedna ciężka praca (na początku), potem lekkie, dopóki starcza terminu. */
function slot(d: Termin) {
  let ciezkich = 0, ile = 0;
  for (;;) {
    // termin się kończy: przynajmniej jedna praca na slot (postęp), potem oddajemy wątek
    if (ile > 0 && d.timeRemaining() < ZAPAS_LEKKIEJ_MS && !d.didTimeout) break;
    const w = nastepna(ile > 0); // ciężka tylko na początku slotu — potem już same lekkie
    if (!w) break;
    const ciezka = w.o.ciezka !== false; ile++;
    kolejki[w.pr].splice(kolejki[w.pr].indexOf(w), 1);
    if (w.o.klucz && poKluczu.get(w.o.klucz) === w) poKluczu.delete(w.o.klucz);
    if (ciezka) { ciezkich++; ciezkaTrwa = true; }
    const t0 = env.czas();
    let wynik: unknown;
    try { wynik = w.praca(); } catch (e) { if (ciezka) ciezkaTrwa = false; zakoncz(t0); w.blad(e); continue; }
    if (wynik && typeof (wynik as Promise<unknown>).then === "function") {
      // bezpiecznik: ciężka praca, która nie kończy się w CZAS_MAKS_MS (np. utracony kontekst WebGL), przestaje blokować planer
      let zwolniona = false; const zwolnij = () => { if (zwolniona) return; zwolniona = true; if (ciezka) ciezkaTrwa = false; planuj(); };
      if (ciezka) env.odlozenie(() => { if (!zwolniona) { diag.przeterminowane++; zwolnij(); } }, CZAS_MAKS_MS);
      (wynik as Promise<unknown>).then((v) => { zakoncz(t0); w.ok(v); zwolnij(); }, (e) => { zakoncz(t0); w.blad(e); zwolnij(); });
      if (ciezka) break; // ciężka asynchroniczna: slot oddany, następna ciężka po jej końcu
    } else { if (ciezka) ciezkaTrwa = false; zakoncz(t0); w.ok(wynik); }
    if (ciezka) break; // jedna ciężka na slot
  }
  diag.ciezkichWSlocie = ciezkich; odswiezDiag();
  // prace czekające na widoczność (słaby profil) — sprawdzamy znów za chwilę, bez kręcenia pętli co klatkę
  if (kolejki.some((k) => k.length)) { if (nastepna(false)) planuj(); else env.odlozenie(planuj, 500); }
}
function zakoncz(t0: number) { const ms = env.czas() - t0; diag.wykonane++; if (ms > diag.najdluzszaMs) diag.najdluzszaMs = Math.round(ms); odswiezDiag(); }

/** Stan planera (diagnostyka, testy). */
export const stanPlanera = () => ({ ...diag, ciezkaTrwa, kolejki: kolejki.map((k) => k.length) });

/** Testy: podmiana środowiska (bezczynność, czas, widoczność, profil) i wyczyszczenie kolejki. */
export function ustawSrodowiskoPlanera(z: Partial<Srodowisko>) {
  env = { ...env, ...z }; slabyZapamietany = null; zaplanowany = false; ciezkaTrwa = false;
  for (const k of kolejki) k.length = 0; poKluczu.clear();
  Object.assign(diag, { wkolejce: 0, wykonane: 0, najdluzszaMs: 0, ciezkichWSlocie: 0, odlozoneNiewidoczne: 0, przeterminowane: 0 });
}
