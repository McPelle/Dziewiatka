// 2.1.25: „Dalej” bez długiej blokady wątku — dzień gry liczony etapami (engine/dzien.ts: dalejDzienEtapami, generator),
// po kilka etapów w jednym zadaniu (budżet ~12 ms), z oddaniem wątku między zadaniami. Ten sam kod co dalejDzien, w tej samej
// kolejności: stan po dniu i kolejność losowań bit w bit te same (test 296 w scripts/parytet-trybow/tester.ts).
// Zasada zapisu: zapis możliwy tylko po zakończonym dniu. Dopóki dzień trwa, każdy zapis (ui/zapis.ts: doZapisu — autozapis,
// zapis przy wyjściu / przejściu w tło, ręczny zapis, eksport) najpierw KOŃCZY dzień (`dokonczDzien`, reszta etapów od razu) —
// w zapisie nigdy nie ma pół dnia. Każdy etap zgłasza zmianę stanu, więc trwający zapis po kawałku zaczyna od nowa.
// Czysty moduł (bez react-native) — test w Node.
import { dalejDzienEtapami } from "../engine/dzien";
import { ustawStrazDnia } from "../engine/przedDniem";
import type { StanGry } from "../engine/types";
import { oddajWatek, zglosZmianeStanu } from "./zapisWKawalkach";
import { ustawPrzedZapisemWTle } from "./stabilnosc/wznowienie";

interface Trwajacy { s: StanGry; g: Generator<string, boolean, undefined>; gotowe: (mecz: boolean) => void; blad: (e: unknown) => void; etapy: number; wKroku: boolean }
let trwa: Trwajacy | null = null;
// każdy nowy dzień (dalejDzien z innego miejsca: „Do meczu”, przewijanie, kariera zawodnika) najpierw kończy zawieszony dzień;
// pomija dzień, który właśnie wykonuje swój etap (to on woła strażnika na starcie)
ustawStrazDnia(() => { if (trwa && !trwa.wKroku) dokonczDzien(); });
// gra schowana w tło / zamykana w połowie dnia: najpierw pełny dzień, potem zapis (stabilnosc/wznowienie)
ustawPrzedZapisemWTle(() => dokonczDzien());

/** Czy dzień jest w trakcie liczenia (między etapami). */
export const dzienWToku = (): boolean => !!trwa;

/** Jeden etap; true = dzień skończony (wynik albo błąd przekazany dalej). */
function krok(t: Trwajacy): boolean {
  let r: IteratorResult<string, boolean>;
  t.wKroku = true;
  try { r = t.g.next(); } catch (e) { t.wKroku = false; if (trwa === t) trwa = null; zglosZmianeStanu(); t.blad(e); return true; }
  t.wKroku = false;
  zglosZmianeStanu();
  if (r.done) { if (trwa === t) trwa = null; t.gotowe(r.value); return true; }
  t.etapy++;
  return false;
}

/** Kończy trwający dzień od razu (zapis, wyjście z gry, pominięcie animacji) — pozostałe etapy bez przerw; wynik ten sam. */
export function dokonczDzien(): void {
  const t = trwa; if (!t) return;
  while (trwa === t && !krok(t)) { /* kolejny etap */ }
}

export interface OpcjeEtapow {
  /** Dzień policzony: `mecz` — wynik dalejDzien (relacja do pokazania). */
  gotowe: (mecz: boolean) => void;
  /** Wyjątek w trakcie dnia (jak wyjątek z dalejDzien). */
  blad: (e: unknown) => void;
  /** Ile ms pracy w jednym zadaniu przed oddaniem wątku (domyślnie 12). */
  budzetMs?: number;
  /** Oddanie wątku między zadaniami (domyślnie MessageChannel / setTimeout 0; test podaje własne). */
  oddaj?: () => Promise<void>;
}

/** „Dalej” etapami: zaczyna dzień i liczy go w kolejnych zadaniach; `gotowe` dostaje to samo, co zwróciłby dalejDzien(s). */
export function dalejDzienWEtapach(s: StanGry, o: OpcjeEtapow): void {
  dokonczDzien(); // poprzedni dzień (gdyby jeszcze trwał) najpierw do końca — dni nigdy się nie przeplatają
  const t: Trwajacy = { s, g: dalejDzienEtapami(s), gotowe: o.gotowe, blad: o.blad, etapy: 0, wKroku: false };
  trwa = t; zglosZmianeStanu();
  const budzet = o.budzetMs ?? 12, oddaj = o.oddaj ?? oddajWatek;
  const zegar = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const petla = () => {
    if (trwa !== t) return; // dokończony w międzyczasie (zapis / pominięcie)
    const t0 = zegar();
    while (trwa === t) { if (krok(t)) return; if (zegar() - t0 >= budzet) break; }
    if (trwa === t) void oddaj().then(petla);
  };
  petla();
}
