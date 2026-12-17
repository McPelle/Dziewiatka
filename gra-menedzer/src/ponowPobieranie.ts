// Ponawianie pobierania części gry (2.1.7). Gra ładuje ~180 części JS leniwie (import()); gdy hosting chwilowo odpowie
// błędem (np. HTTP 503 GitHub Pages) albo zerwie się połączenie, import() kończył się błędem i ekran zostawał pusty
// („AsyncRequireError: Loading module … failed”). Teraz ładowarka części (Metro/Expo: global __loadBundleAsync)
// próbuje jeszcze 4 razy z rosnącą przerwą (0,5 → 1 → 2 → 4 s), zanim zgłosi błąd. Działa też, gdy Expo ustawi
// ładowarkę dopiero po tym module (przechwycenie przypisania).
type Ladowarka = ((sciezka: string | readonly string[]) => Promise<void>) & { isReady?: (s: readonly string[]) => boolean; __dzPonow?: true };

const PRZERWY_MS = [500, 1000, 2000, 4000];
const czekaj = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function zPonowieniem(f: Ladowarka): Ladowarka {
  if (f.__dzPonow) return f;
  const w = (async (sciezka: string | readonly string[]) => {
    for (let i = 0; ; i++) {
      try { return await f(sciezka); } catch (e) {
        if (i >= PRZERWY_MS.length) throw e;
        await czekaj(PRZERWY_MS[i]);
      }
    }
  }) as Ladowarka;
  if (f.isReady) w.isReady = f.isReady.bind(f);
  w.__dzPonow = true;
  return w;
}

function zainstaluj() {
  const g = globalThis as unknown as Record<string, unknown> & { __METRO_GLOBAL_PREFIX__?: string };
  const klucz = `${g.__METRO_GLOBAL_PREFIX__ ?? ""}__loadBundleAsync`;
  let biezaca = typeof g[klucz] === "function" ? zPonowieniem(g[klucz] as Ladowarka) : (g[klucz] as Ladowarka | undefined);
  try {
    Object.defineProperty(g, klucz, {
      configurable: true, enumerable: true,
      get: () => biezaca,
      set: (v: unknown) => { biezaca = typeof v === "function" ? zPonowieniem(v as Ladowarka) : (v as Ladowarka | undefined); },
    });
  } catch { if (biezaca) g[klucz] = biezaca; }
}
zainstaluj();
