// Autozapis w tle bez zacięć (Android, słaby telefon): JSON.stringify całego stanu gry (5–12 MB) blokował główny wątek
// jednym kawałkiem — na profilu Android (CPU ×4) najdłuższa klatka 0,23 s (świeża kariera) do 0,42 s (po sezonie), zob.
// scripts/testy-gry/e2e4/zapisWTle.js. Tu ten sam tekst powstaje po kawałku (~8 ms pracy), z oddaniem wątku między kawałkami.
//  • WYNIK IDENTYCZNY z JSON.stringify(wartosc) — ten sam format zapisu (test 264 porównuje na prawdziwym świecie gry):
//    zwykłe obiekty i tablice do głębokości 2 rozbieramy sami (kolejność kluczy jak Object.keys = jak JSON.stringify,
//    pominięte undefined/funkcje, w tablicy null), wszystko głębiej i każda wartość z toJSON (Date) — natywnym JSON.stringify
//    z tym samym kluczem, co w całości;
//  • SPÓJNY STAN: między kawałkami gra mogłaby zmienić stan (klik, zegar meczu). Każda zmiana stanu przechodzi przez
//    `odswiez` → planujAutozapis → `zglosZmianeStanu()`, a do tego liczymy kliknięcia i klawisze. Zmiana w trakcie = kawałki
//    porzucone (zapis zaczyna się od nowa albo — po kolejnych zmianach — robi się jednym kawałkiem, jak dotąd).
// Czysty moduł (bez react-native) — test 264 w Node.

/** Licznik zmian stanu gry (planujAutozapis, kliknięcia). Zapis po kawałku sprawdza go po każdym oddaniu wątku. */
export const zmianyStanu = { n: 0 };
export function zglosZmianeStanu(): void { zmianyStanu.n++; }

/** Oddanie wątku: MessageChannel (bez 4-ms zaokrąglenia setTimeout), inaczej setTimeout. */
export function oddajWatek(): Promise<void> {
  if (typeof MessageChannel !== "undefined") {
    return new Promise((ok) => { const k = new MessageChannel(); k.port1.onmessage = () => { k.port1.close(); ok(); }; k.port2.postMessage(0); });
  }
  return new Promise((ok) => setTimeout(ok, 0));
}

const GLEBOKOSC = 1; // stan → mapa (np. zawodnicy): każdy jej element (zawodnik, 1–3 kB tekstu) to jeden element pracy
const ma = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object";
const zToJSON = (v: object) => typeof (v as { toJSON?: unknown }).toJSON === "function";
/** Czy rozbierać samemu (zwykły obiekt albo tablica, bez toJSON) — wszystko inne idzie natywnym JSON.stringify w całości. */
function rozbieralny(v: unknown): v is Record<string, unknown> | unknown[] {
  if (!ma(v) || zToJSON(v)) return false;
  if (Array.isArray(v)) return true;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}
/** Wartość właściwości `k` jak w JSON.stringify całości (toJSON dostaje ten sam klucz); undefined = pominięta. */
function lisc(k: string, v: unknown): string | undefined {
  if (ma(v) && zToJSON(v)) { const t = JSON.stringify({ [k]: v }); return t === "{}" ? undefined : t.slice(JSON.stringify(k).length + 2, -1); }
  return JSON.stringify(v);
}

interface Ramka { o: Record<string, unknown> | unknown[]; tab: boolean; klucze: string[]; i: number; byl: boolean }
const ramka = (o: Record<string, unknown> | unknown[]): Ramka => {
  const tab = Array.isArray(o);
  return { o, tab, klucze: tab ? [] : Object.keys(o), i: 0, byl: false };
};

export interface OpcjeKawalkow {
  /** Ile ms pracy na jeden kawałek (potem oddanie wątku). */
  budzetMs?: number;
  /** Wołane po każdym kawałku (np. wysłanie do workera kompresji). */
  naKawalek?: (k: string) => void;
  /** true = przerwij (stan się zmienił w trakcie) — sprawdzane po każdym oddaniu wątku. */
  przerwij?: () => boolean;
  oddaj?: () => Promise<void>;
  /** Wołane po pierwszym oddaniu wątku, tuż przed serializacją (np. dopisanie zegara sprzętu do stanu). */
  przed?: () => void;
  /** Zegar (testy). */
  teraz?: () => number;
}

/**
 * Tekst JSON wartości w kawałkach, z oddaniem wątku przed pierwszym i między kolejnymi kawałkami. Zwraca listę kawałków
 * (ich złączenie === JSON.stringify(wartosc)) albo null, gdy `przerwij()` zgłosił zmianę stanu.
 */
export async function tekstWKawalkach(wartosc: unknown, o: OpcjeKawalkow = {}): Promise<string[] | null> {
  const budzet = o.budzetMs ?? 8, oddaj = o.oddaj ?? oddajWatek, przerwij = o.przerwij ?? (() => false);
  const teraz = o.teraz ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
  const wynik: string[] = [];
  await oddaj(); if (przerwij()) return null; // start dopiero w następnym zadaniu: zmiany z tego samego zadania już są w stanie
  o.przed?.();
  if (!rozbieralny(wartosc)) { const t = JSON.stringify(wartosc); if (t !== undefined) wynik.push(t); o.naKawalek?.(t ?? ""); return wynik; }
  const stos: Ramka[] = [ramka(wartosc)];
  let buf = Array.isArray(wartosc) ? "[" : "{", t0 = teraz();
  while (stos.length) {
    const r = stos[stos.length - 1];
    const dl = r.tab ? (r.o as unknown[]).length : r.klucze.length;
    if (r.i >= dl) { buf += r.tab ? "]" : "}"; stos.pop(); continue; }
    const idx = r.i++;
    const k = r.tab ? String(idx) : r.klucze[idx];
    const v = (r.o as Record<string, unknown>)[k];
    if (stos.length <= GLEBOKOSC && rozbieralny(v)) {
      buf += (r.byl ? "," : "") + (r.tab ? "" : JSON.stringify(k) + ":") + (Array.isArray(v) ? "[" : "{");
      r.byl = true; stos.push(ramka(v));
    } else {
      const t = lisc(k, v);
      if (r.tab) { buf += (r.byl ? "," : "") + (t === undefined ? "null" : t); r.byl = true; }
      else if (t !== undefined) { buf += (r.byl ? "," : "") + JSON.stringify(k) + ":" + t; r.byl = true; }
    }
    if (teraz() - t0 >= budzet && stos.length) {
      wynik.push(buf); o.naKawalek?.(buf); buf = "";
      await oddaj(); if (przerwij()) return null;
      t0 = teraz();
    }
  }
  wynik.push(buf); o.naKawalek?.(buf);
  return wynik;
}
