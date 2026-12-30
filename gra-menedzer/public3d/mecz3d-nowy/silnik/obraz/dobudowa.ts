// Reszta ludzi przy boisku (stewardzi, ławki, media, widzowie z bliska, pirotechnicy) powstaje po pierwszej klatce, a nie przed nią: „Graj” jest czynne,
// gdy stoi stadion i obie drużyny. Dopóki na ekranie są składy — osoba za osobą, w krótkich krokach z oddechem na dotyk. Gdy obraz już się rusza — te same kroki,
// ale krótsze i z przerwą 12 razy dłuższą niż praca (ubywa najwyżej ok. 8% czasu klatki). Narzędzia na stałym kroku czasu dostają od razu komplet.
import { poKolei, tempo, wKrokach } from "./szybkieWczytanie";

let skladyStoja: () => boolean = () => false;
/** Ekran składów zgłasza, czy zasłania scenę (EkranSkladow.tsx). */
export const zaslonaSkladow = (f: () => boolean) => { skladyStoja = f; };

/** Po ludziach: pierwsze rysowanie zawodników z bliska (rozgrzewka.ts). Nowa scena zaczyna od pustej listy. */
export const poLudziach: (() => unknown)[] = [];

/** Kolejka jeszcze pracuje: kto nie jest teraz potrzebny w kadrze, niech poczeka na swoją kolej zamiast budować się w trakcie akcji. */
let pracuje = false; export const tloTrwa = () => pracuje;

/** Narzędzia na stałym kroku czasu chcą mieć osobę od razu; w grze nikt nie powstaje jednym ciągiem w trakcie akcji. */
export const odRazu = (): boolean => { const W = typeof window !== "undefined" ? (window as unknown as { __czasNaKlatke?: unknown; __dobudowa?: unknown }) : null; return !W || (W.__czasNaKlatke !== undefined && W.__dobudowa !== "tlo"); };

export interface Dobudowa { /** z pętli sceny, co klatkę */ klatka(): void; zostalo(): number; /** wszystko naraz */ dokoncz(): void; stop(): void }
const ODSTEP = 12, NAJMNIEJ_MS = 250;
/** `krok` — następna osoba (false: nie ma już nikogo); może mieć wersję w krokach (zKrokami). */
export function dobudowa(krok: () => boolean, zostalo: () => number): Dobudowa {
  pracuje = true; let stoi = false, koniec = false, zamknieta = false, klatka = -1e9, ost = -1e9, koszt = 20, najdluzszy = 0, osob = 0, przerwa = NAJMNIEJ_MS; const teraz = () => performance.now(), t0 = teraz();
  const W = typeof window !== "undefined" ? (window as unknown as { __dobudowa?: unknown }) : null;
  const spokojnie = (tak: boolean) => { tempo.krok = tak ? 6 : 24; tempo.odstep = tak ? ODSTEP : 0; };
  const skonczone = () => { koniec = true; pracuje = false; spokojnie(false); if (W) W.__dobudowa = { osob, najdluzszyMs: Math.round(najdluzszy), poMs: Math.round(teraz() - t0) }; };
  const policz = (t: number) => { osob++; ost = teraz(); koszt = Math.max(ost - t, koszt * 0.7); najdluzszy = Math.max(najdluzszy, ost - t); };
  const jeden = () => { const t = teraz(); if (!krok() && !(poLudziach.length && (poLudziach.shift()!(), true))) { skonczone(); return; } policz(t); };
  const maKroki = (f: unknown) => !!(f as { kroki?: unknown }).kroki;
  const jedenKroki = async () => { const t = teraz(); let f: (() => unknown) | undefined = krok; if (!(await wKrokach(krok))) { f = zamknieta ? undefined : poLudziach.shift(); if (!f) { skonczone(); return; } await wKrokach(f); } policz(t); if (!maKroki(f)) (globalThis as { __krokiBudowy?: unknown[] }).__krokiBudowy?.push([ost - t, "jednym ciągiem", f === krok ? "kolejka" : f.name || String(f).slice(0, 60)]); przerwa = maKroki(f) ? NAJMNIEJ_MS : Math.max(NAJMNIEJ_MS, ODSTEP * koszt); };
  const widac = () => teraz() - klatka < 400 && !skladyStoja();
  // tempo zmienia się także w połowie osoby (gracz właśnie nacisnął „Graj”); po budowie w krokach wystarczy zwykła przerwa, bo praca była już rozłożona
  const petla = () => { if (koniec) return; const w = widac(); spokojnie(w); if (w && teraz() - ost < przerwa) { setTimeout(petla, 50); return; } const pilnuj = setInterval(() => spokojnie(widac()), 100); void poKolei(() => (koniec ? undefined : jedenKroki())).catch((e) => { console.warn("[dobudowa]", e); policz(teraz()); }).finally(() => { clearInterval(pilnuj); if (!koniec) setTimeout(petla, w ? 50 : 0); }); };
  return {
    klatka() { klatka = teraz(); if (koniec && poLudziach.length && !zamknieta) { koniec = false; stoi = false; pracuje = true; } if (koniec || stoi) return; stoi = true; if (odRazu()) { while (!koniec) jeden(); return; } setTimeout(petla, 60); },
    zostalo: () => (koniec ? 0 : zostalo()), dokoncz() { while (!koniec) jeden(); }, stop() { koniec = zamknieta = true; pracuje = false; poLudziach.length = 0; spokojnie(false); },
  };
}
