// 2.1.22 (sesja 2): magazyn gry w przeglądarce — trwałość, miejsce, wykrywanie wyczyszczenia pamięci, strumieniowe pobieranie
// zasobów (mecz / stadion) z postępem. Uzupełnia service worker (scripts/paczka/serviceWorker.mjs: rdzeń wersji, trwała pamięć
// „dz-pliki”, paczki, DOCIAGNIJ) — ta sama pamięć, bez drugiego mechanizmu.
// Źródła (KROK 0, README): Storage Standard (WHATWG) — navigator.storage.persist()/persisted()/estimate(); WebKit „Updates to
// Storage Policy” (2023: Safari 17 — quota ok. 60% dysku dla przeglądarki, aplikacje z ekranu początkowego jak przeglądarka,
// persist() wspierane; bez trwałości dane strony mogą zostać usunięte po 7 dniach bez interakcji — ITP); MDN — Cache API.

const ZNACZNIK = "dz_magazyn"; // localStorage: { offline: true } po pełnym pobraniu, wersja zasobów
const PAMIEC = "dz-pliki"; // jak TRWALE w service workerze

export interface StanMagazynu { trwaly: boolean | null; uzyteMB: number | null; limitMB: number | null; wolneMB: number | null; wyczyszczony: boolean }
type Nav = Navigator & { storage?: { persist?: () => Promise<boolean>; persisted?: () => Promise<boolean>; estimate?: () => Promise<{ usage?: number; quota?: number }> } };
const nav = (): Nav | null => (typeof navigator !== "undefined" ? (navigator as Nav) : null);
const MB = (b?: number) => (b == null ? null : Math.round(b / 1048576));

/** Miejsce i trwałość (bez prośby). */
export async function stanMagazynu(): Promise<StanMagazynu> {
  const n = nav(); let trwaly: boolean | null = null, uzyte: number | null = null, limit: number | null = null;
  try { trwaly = (await n?.storage?.persisted?.()) ?? null; } catch { /* */ }
  try { const e = await n?.storage?.estimate?.(); uzyte = MB(e?.usage); limit = MB(e?.quota); } catch { /* */ }
  return { trwaly, uzyteMB: uzyte, limitMB: limit, wolneMB: uzyte != null && limit != null ? Math.max(0, limit - uzyte) : null, wyczyszczony: await czyWyczyszczony() };
}

/** Prośba o trwały magazyn (wołać po geście gracza, np. start kariery / zapis). Odmowa → gra działa dalej (fallback: kopie
 *  zapisów w pierścieniu + podpowiedź instalacji na iPhonie). Zwraca true, gdy przeglądarka przyznała trwałość. */
export async function poprosOTrwalosc(): Promise<boolean> {
  const n = nav(); try { if (await n?.storage?.persisted?.()) return true; return !!(await n?.storage?.persist?.()); } catch { return false; }
}

// Znacznik w SAMEJ pamięci plików: service worker odtwarza „dz-pliki” przy pierwszym zapytaniu strony (zanim gra to sprawdzi),
// ale znacznika nie pobiera z sieci — jego brak przy zapamiętanym „offline” = przeglądarka wyczyściła pamięć.
const adresZnacznika = () => new URL("__dz-znacznik-magazynu", location.href).href;

/** Czy pamięć offline zniknęła (przeglądarka ją wyczyściła), choć wcześniej była. */
export async function czyWyczyszczony(): Promise<boolean> {
  try {
    if (typeof caches === "undefined" || typeof localStorage === "undefined") return false;
    const z = JSON.parse(localStorage.getItem(ZNACZNIK) ?? "{}") as { offline?: boolean };
    if (!z.offline) return false;
    const c = await caches.open(PAMIEC);
    return !(await c.match(adresZnacznika()));
  } catch { return false; }
}
/** Zaznacz, że pamięć offline istnieje (znacznik w pamięci + localStorage). */
export async function oznaczOffline() {
  try { const c = await caches.open(PAMIEC); await c.put(adresZnacznika(), new Response("1")); localStorage.setItem(ZNACZNIK, JSON.stringify({ offline: true, kiedy: Date.now() })); } catch { /* */ }
}

/** Start gry: gdy pamięć wyczyszczona — ciche ponowne pobranie (service worker: DOCIAGNIJ; pliki dociągają się też przy użyciu).
 *  Zapisy są w IndexedDB (osobno) — nie zależą od pamięci plików. Zwraca, czy wykryto wyczyszczenie. */
export async function strazMagazynu(): Promise<boolean> {
  const wycz = await czyWyczyszczony();
  if (wycz) { try { navigator.serviceWorker?.controller?.postMessage("DOCIAGNIJ"); } catch { /* */ } }
  if (typeof caches !== "undefined") { try { if (await caches.has(PAMIEC)) await oznaczOffline(); } catch { /* */ } }
  try { (window as unknown as { __dzMagazyn?: unknown }).__dzMagazyn = { wyczyszczony: wycz, stan: () => stanMagazynu() }; } catch { /* */ } // test regresji (e2e4/magazyn.js)
  return wycz;
}

/** Strumieniowe pobranie zasobów meczu / stadionu do pamięci offline (cache-first, po 3 naraz) z postępem 0–1.
 *  Jedno API dla scen 3D (sesja 4: profile urządzeń decydują CO pobrać, ten moduł — JAK i GDZIE). Pliki już w pamięci
 *  nie są pobierane drugi raz. Zwraca liczbę błędów (brak sieci → reszta dociągnie się przy następnej próbie). */
export async function pobierzZasoby(adresy: string[], onPostep?: (p: number, gotowe: number, razem: number) => void, rownolegle = 3): Promise<number> {
  if (typeof caches === "undefined" || typeof fetch === "undefined") { onPostep?.(1, adresy.length, adresy.length); return 0; }
  const c = await caches.open(PAMIEC); let i = 0, gotowe = 0, bledy = 0;
  const bezw = (p: string) => new URL(p, location.href).href;
  async function watek() {
    while (i < adresy.length) {
      const a = bezw(adresy[i++]);
      try { if (!(await c.match(a, { ignoreSearch: true }))) { const r = await fetch(a); if (r.ok) await c.put(a, r); else bledy++; } } catch { bledy++; }
      gotowe++; onPostep?.(gotowe / Math.max(1, adresy.length), gotowe, adresy.length);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, rownolegle) }, watek));
  return bledy;
}

/** iPhone/iPad w Safari, poza aplikacją z ekranu początkowego — podpowiedź instalacji (Apple: Udostępnij › Do ekranu
 *  początkowego). Tylko gdy gracz jej nie zamknął. */
export function pokazPodpowiedzInstalacji(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia?.("(display-mode: standalone)").matches;
  try { return ios && !standalone && localStorage.getItem("dz_instalacja_ukryj") !== "1"; } catch { return false; }
}
export function ukryjPodpowiedzInstalacji() { try { localStorage.setItem("dz_instalacja_ukryj", "1"); } catch { /* */ } }
