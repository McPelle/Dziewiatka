// Budowa świata i start kariery kawałkami (paczka P17): wykonuje generator etapów silnika (engine/swiat.ts → nowaGraEtapami,
// engine/sezon.ts → rozpocznijKariereEtapami, kariera zawodnika → stworzKariereZawodnikaEtapami) w krótkich porcjach czasu
// i między porcjami oddaje wątek (rysowanie paska „Tworzę świat…”, dotyk). Ta sama kolejność obliczeń i losowań co wariant
// synchroniczny (nowaGra / rozpocznijKariere = ten sam generator wykonany od razu) — świat identyczny, tylko zamiast jednego
// zadania 1–3 s jest wiele zadań po kilkadziesiąt ms. Prace idą jedna po drugiej (kolejka): moduły silnika mają pamięć wspólną
// dla jednego świata naraz (resetModulow), więc dwie budowy nie mogą się przeplatać.
import { nowaGraEtapami, type EtapSwiata } from "./swiat";
import type { StanGry } from "./types";
import type { Sciezka } from "../data/kluby";

const teraz = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

/** Oddanie sterowania pętli zdarzeń: scheduler.yield (Chrome), MessageChannel (bez 4 ms opóźnienia setTimeout), setTimeout. */
export function oddajWatek(): Promise<void> {
  const sch = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sch?.yield) return sch.yield.call(sch);
  if (typeof MessageChannel !== "undefined") return new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  return new Promise((r) => setTimeout(r, 0));
}

/** Oddanie wątku Z KLATKĄ: czeka na rysowanie (requestAnimationFrame), żeby pasek postępu naprawdę się przesunął — same szybkie
 *  oddania (MessageChannel) potrafią zagłodzić rysowanie i ekran stoi do końca pracy. Karta w tle (bez klatek) — limit 100 ms. */
export function oddajKlatke(): Promise<void> {
  const d = (globalThis as { document?: { visibilityState?: string } }).document;
  if (typeof requestAnimationFrame === "undefined" || (d && d.visibilityState === "hidden")) return oddajWatek();
  return new Promise((r) => { let ok = false; const k = () => { if (!ok) { ok = true; r(); } }; requestAnimationFrame(() => setTimeout(k, 0)); setTimeout(k, 100); });
}

/** Postęp bieżącej pracy (pasek „Tworzę świat…”): etykieta pracy + etap silnika. */
export interface PostepPracy extends EtapSwiata { etykieta: string }
const sluchacze = new Set<(p: PostepPracy) => void>();
let ostatni: PostepPracy | null = null;
/** Subskrypcja postępu (zwraca odsubskrybowanie); od razu dostaje ostatni znany stan. */
export function sluchajPostepu(f: (p: PostepPracy) => void): () => void {
  sluchacze.add(f); if (ostatni) f(ostatni);
  return () => { sluchacze.delete(f); };
}
const oglos = (p: PostepPracy) => { ostatni = p; for (const f of sluchacze) f(p); };

export interface OpcjeEtapow { /** porcja czasu na jedno zadanie (ms) */ porcjaMs?: number; etykieta?: string }

/** Wykonuje generator etapów kawałkami (bez kolejki); zwraca jego wynik. */
export async function wykonajEtapami<T>(g: Generator<EtapSwiata, T, undefined>, o: OpcjeEtapow = {}): Promise<T> {
  const porcja = o.porcjaMs ?? 24, etykieta = o.etykieta ?? "Tworzę świat…";
  let ost: EtapSwiata = { krok: 0, razem: 1, opis: "" };
  oglos({ ...ost, etykieta });
  let klatka = teraz();
  for (;;) {
    const t0 = teraz();
    for (;;) {
      const r = g.next();
      if (r.done) { oglos({ krok: ost.razem, razem: ost.razem, opis: "Gotowe", etykieta }); return r.value; }
      ost = r.value;
      if (teraz() - t0 >= porcja) break;
    }
    oglos({ ...ost, etykieta });
    // co ~50 ms pracy — pełna klatka (rysowanie paska), pomiędzy — szybkie oddanie wątku (dotyk, zdarzenia)
    if (teraz() - klatka >= 50) { await oddajKlatke(); klatka = teraz(); } else await oddajWatek();
  }
}

let kolejka: Promise<unknown> = Promise.resolve();
/** Praca silnika w kolejce (jedna naraz), wykonywana kawałkami. Generator rusza dopiero, gdy przyjdzie jego kolej. */
export function wykonajWKolejce<T>(utworz: () => Generator<EtapSwiata, T, undefined>, o: OpcjeEtapow = {}): Promise<T> {
  const p = kolejka.then(() => wykonajEtapami(utworz(), o));
  kolejka = p.catch(() => undefined);
  return p;
}

/** Nowy świat gry kawałkami — ten sam silnik co nowaGra (jedna ścieżka dla kariery menedżera, zawodnika i własnego klubu). */
export function zbudujSwiatAsync(trener: string, sciezka: Sciezka, o: OpcjeEtapow = {}): Promise<StanGry> {
  return wykonajWKolejce(() => nowaGraEtapami(trener, sciezka), o);
}
