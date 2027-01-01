// Reszta ludzi przy boisku (stewardzi, ławki, media, widzowie z bliska, pirotechnicy) powstaje przed meczem, pod ekranem składów: osoba za osobą, w krótkich krokach
// z oddechem na dotyk i z postępem na pasku (`wszyscyLudzie`); „Graj” zapala się, gdy stoją wszyscy, więc w grze nikt już się nie buduje. Kto pojawia się dopiero w akcji
// (kibice na dachu, zmiennik) — w krokach po parę milisekund na klatkę (`osobaWTle`). Powtórka akcji z analizy meczu nie czeka: jej ludzie dochodzą w tle, z przerwą 12 razy
// dłuższą niż praca. Narzędzia na stałym kroku czasu dostają od razu komplet.
import { oddech, poKolei, tempo, wKrokach } from "./szybkieWczytanie";

let skladyStoja: () => boolean = () => false;
/** Ekran składów zgłasza, czy zasłania scenę (EkranSkladow.tsx). */
export const zaslonaSkladow = (f: () => boolean) => { skladyStoja = f; };

/** Po ludziach: pierwsze rysowanie zawodników z bliska (rozgrzewka.ts). Nowa scena zaczyna od pustej listy. */
export const poLudziach: (() => unknown)[] = [];

/** Ludzie, których stawia sam obiekt (ławki hali i plaży): czekają tu na swoją kolej pod kurtyną. Nowa scena zaczyna od pustej listy. */
export const zObiektu: (() => unknown)[] = [];
export const krokObiektu = (f: () => void): void => { if (odRazu()) f(); else zObiektu.push(f); };

/** Kolejka jeszcze pracuje: kto nie jest teraz potrzebny w kadrze, niech poczeka na swoją kolej zamiast budować się w trakcie akcji. */
let pracuje = false; export const tloTrwa = () => pracuje;

/** Narzędzia na stałym kroku czasu chcą mieć osobę od razu; w grze nikt nie powstaje jednym ciągiem w trakcie akcji. */
export const odRazu = (): boolean => { const W = typeof window !== "undefined" ? (window as unknown as { __czasNaKlatke?: unknown; __dobudowa?: unknown }) : null; return !W || (W.__czasNaKlatke !== undefined && W.__dobudowa !== "tlo" && !(W.__dobudowa as { tlo?: boolean } | undefined)?.tlo); };

/** Kolejka bieżącej sceny — dla `wszyscyLudzie`. */
let biezaca: { wszyscy(postep: (n: number, ile: number) => void, anul: () => boolean): Promise<void> } | null = null;
/** Trwa mecz z prawdziwym zegarem: czego brakuje w kadrze, powstaje w krokach poza klatką (poza meczem i w narzędziach — od razu, jak w grze). */
export const wTleMeczu = (): boolean => !!biezaca && !odRazu();
/** Buduje do końca wszystkich, którzy jeszcze czekają w kolejce (pod ekranem składów albo kurtyną), i podaje postęp. */
export const wszyscyLudzie = async (postep: (n: number, ile: number) => void, anul: () => boolean): Promise<void> => { await biezaca?.wszyscy(postep, anul); };
/** Ktoś potrzebny dopiero w akcji: powstaje w krokach, a `gotowa` dostaje go, gdy stoi — chyba że `nadal` mówi, że już niepotrzebny. */
export const osobaWTle = <T,>(przepis: () => T, gotowa: (t: Awaited<T>) => void, nadal: () => boolean): void => { if (odRazu()) { gotowa(przepis() as Awaited<T>); return; } void poKolei(async () => { if (!nadal()) return; const t = await wKrokach(przepis); if (nadal()) gotowa(t); }, true).catch((e) => console.warn("[mecz3d] osoba w tle", e)); };

export interface Dobudowa { /** z pętli sceny, co klatkę */ klatka(): void; zostalo(): number; /** wszystko naraz */ dokoncz(): void; stop(): void }
const ODSTEP = 12, NAJMNIEJ_MS = 250;
/** `krok` — następna osoba (false: nie ma już nikogo); może mieć wersję w krokach (zKrokami). */
export function dobudowa(krok: () => boolean, zostalo: () => number): Dobudowa {
  pracuje = true; let stoi = false, koniec = false, zamknieta = false, klatka = -1e9, ost = -1e9, koszt = 20, najdluzszy = 0, osob = 0, przerwa = NAJMNIEJ_MS; const teraz = () => performance.now(), t0 = teraz();
  const W = typeof window !== "undefined" ? (window as unknown as { __dobudowa?: unknown }) : null;
  const spokojnie = (tak: boolean) => { tempo.krok = tak ? 6 : 32; tempo.odstep = tak ? ODSTEP : 0; };
  const skonczone = () => { koniec = true; pracuje = false; spokojnie(false); if (W) W.__dobudowa = { osob, najdluzszyMs: Math.round(najdluzszy), poMs: Math.round(teraz() - t0), ...(W.__dobudowa === "tlo" || (W.__dobudowa as { tlo?: boolean } | undefined)?.tlo ? { tlo: true } : {}) }; };
  const policz = (t: number) => { osob++; ost = teraz(); koszt = Math.max(ost - t, koszt * 0.7); najdluzszy = Math.max(najdluzszy, ost - t); };
  const jeden = () => { const t = teraz(); if (!krok() && !(poLudziach.length && (poLudziach.shift()!(), true))) { skonczone(); return; } policz(t); };
  const maKroki = (f: unknown) => !!(f as { kroki?: unknown }).kroki;
  const jedenKroki = async () => { const t = teraz(); let f: (() => unknown) | undefined = krok; if (!(await wKrokach(krok))) { f = zamknieta ? undefined : poLudziach.shift(); if (!f) { skonczone(); return; } await wKrokach(f); } policz(t); if (!maKroki(f)) (globalThis as { __krokiBudowy?: unknown[] }).__krokiBudowy?.push([ost - t, "jednym ciągiem", f === krok ? "kolejka" : f.name || String(f).slice(0, 60)]); przerwa = maKroki(f) ? NAJMNIEJ_MS : Math.max(NAJMNIEJ_MS, ODSTEP * koszt); };
  const widac = () => teraz() - klatka < 400 && !skladyStoja();
  // tempo zmienia się także w połowie osoby (gracz właśnie nacisnął „Graj”); po budowie w krokach wystarczy zwykła przerwa, bo praca była już rozłożona
  const petla = () => { if (koniec) return; const w = widac(); spokojnie(w); if (w && teraz() - ost < przerwa) { setTimeout(petla, 50); return; } const pilnuj = setInterval(() => spokojnie(widac()), 100); void poKolei(() => (koniec ? undefined : jedenKroki())).catch((e) => { console.warn("[dobudowa]", e); policz(teraz()); }).finally(() => { clearInterval(pilnuj); if (!koniec) setTimeout(petla, w ? 50 : 0); }); };
  const moja = biezaca = { async wszyscy(postep, anul) { if (zamknieta || (stoi && !koniec)) return; if (koniec && poLudziach.length) { koniec = false; pracuje = true; } stoi = true; if (odRazu()) { while (!koniec) jeden(); return; }
    spokojnie(false); const razem = () => zostalo() + poLudziach.length, ile = razem(); while (!koniec && !anul()) { const t = teraz(); await poKolei(() => (koniec ? undefined : jedenKroki())).catch((e) => { console.warn("[dobudowa]", e); policz(t); }); postep(ile - razem(), ile); await oddech(); /* krótkie prace bez własnych oddechów nie sklejają się w jedno długie zadanie */ } } };
  return {
    klatka() { klatka = teraz(); if (koniec && poLudziach.length && !zamknieta) { koniec = false; stoi = false; pracuje = true; } if (koniec || stoi) return; stoi = true; if (odRazu()) { while (!koniec) jeden(); return; } setTimeout(petla, 60); },
    zostalo: () => (koniec ? 0 : zostalo()), dokoncz() { while (!koniec) jeden(); }, stop() { if (biezaca === moja) biezaca = null; koniec = zamknieta = true; pracuje = false; poLudziach.length = 0; spokojnie(false); },
  };
}
/** Mecz rusza dopiero z gotowym modelem zawodnika i osoby w zwykłym ubraniu. Gra czekała na nie najwyżej 6 s, a przygotowanie w krokach na wolnym telefonie trwa dłużej (po każdym meczu model znika z pamięci i wczytuje się
 *  od nowa): pierwsi zawodnicy powstawali wtedy z prostych brył, bez twarzy i szkieletu. Teraz czeka pod ekranem wczytywania i poddaje się tylko wtedy, gdy model naprawdę nie daje się wczytać. */
export async function modeleDoSkutku(laduj: () => Promise<boolean>, gotowe: () => boolean, anul: () => boolean): Promise<void> {
  let nieudane = 0; for (const t0 = performance.now(); !gotowe() && !anul() && performance.now() - t0 < 180000; ) { if (!(await laduj().catch(() => false)) && !gotowe() && ++nieudane > 40) return; if (!gotowe()) await new Promise((r) => setTimeout(r, 250)); }
}
