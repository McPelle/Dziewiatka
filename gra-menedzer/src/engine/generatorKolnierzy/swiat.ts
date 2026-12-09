// Kołnierze klubów spoza rejestru (wylosowanych przy nowaGra — np. „Losowy region”, własny klub gracza, rywale pucharowi
// spoza ścieżek): numery rozwiązań kolizji nadawane w ŚWIECIE GRY (rozstrzyganie: ui/kolnierzeSwiata.ts), zapisywane w
// `Klub.kolnierzSol`. Tu — aktywny świat (ostatnio rozstrzygnięty) dla wywołań po samej nazwie klubu oraz ponowne
// rozstrzygnięcie, gdy w świecie przybyło/ubyło klubów (reorganizacja lig, własny klub, puchary). Bez importów silnika.
import type { SolKolnierza } from "./generator";

type KlubyK = Record<string, { nazwa: string } | undefined>;
const aktywne = new Map<string, SolKolnierza>();
let swiat: { kluby: KlubyK; n: number } | null = null;
let przelicz: ((kluby: KlubyK) => void) | null = null;
let trwa = false;

/** Rejestracja funkcji rozstrzygającej (ui/kolnierzeSwiata.ts — liczy komplety, więc żyje po stronie UI). */
export function ustawRozstrzyganie(f: (kluby: KlubyK) => void) { przelicz = f; }
/** Wynik rozstrzygnięcia świata (wywołuje funkcja rozstrzygająca): aktywny świat + numery klubów spoza rejestru. */
export function ustawAktywnySwiat(kluby: KlubyK, sol: Map<string, SolKolnierza>) {
  swiat = { kluby, n: Object.keys(kluby).length };
  aktywne.clear();
  for (const [k, v] of sol) aktywne.set(k, v);
}
/** Czy trwa rozstrzyganie (wtedy komplety liczone są z numerami podanymi wprost, bez ponownego rozstrzygania). */
export function rozstrzyganieTrwa() { return trwa; }
export function zRozstrzyganiem<T>(f: () => T): T { const p = trwa; trwa = true; try { return f(); } finally { trwa = p; } }
/** Numery rozwiązań klubu spoza rejestru w aktywnym świecie (świat zmienił skład klubów → rozstrzygnij ponownie). */
export function solKlubuWSwiecie(nazwa: string): SolKolnierza | undefined {
  if (swiat && przelicz && !trwa && Object.keys(swiat.kluby).length !== swiat.n) przelicz(swiat.kluby);
  return aktywne.get(nazwa);
}
