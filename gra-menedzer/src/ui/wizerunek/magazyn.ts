// Generator wizerunku — magazyn zdjęć na urządzeniu. Web: osobna baza IndexedDB „dziewiatka-wizerunki” (nie zależy od wersji
// bazy zapisów, przetrwa odświeżenie i aktualizację PWA — service worker czyści tylko cache plików, nie IndexedDB).
// Natywnie: AsyncStorage. Zapis gry trzyma wyłącznie klucz „wiz:…”, więc zapis i autozapis nie puchną.
// PRYWATNOŚĆ: ten moduł nie wykonuje żadnych zapytań sieciowych — zdjęcie nigdy nie opuszcza urządzenia.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

/** Rekord wizerunku: duża wersja (512 px, do 3D i dużych portretów), miniatura (128 px, listy), kolory i kadr. */
export interface RekordWizerunku {
  klucz: string;
  /** data URI JPEG 512×512 (kadr na twarz) */ duze: string;
  /** data URI JPEG 128×128 */ mini: string;
  /** średnia karnacja i kolor włosów (#rrggbb) oraz indeksy palet modelu 3D */
  skora: string; wlosy: string; skoraIdx: number; wlosyIdx: number;
  /** kadr wybrany w edytorze (do ponownej edycji) */ kadr?: { x: number; y: number; zoom: number; obrot: number; auto?: boolean };
  utworzono: number;
}

const WEB = Platform.OS === "web" && typeof indexedDB !== "undefined";
const BAZA = "dziewiatka-wizerunki", MAGAZYN = "wiz", PREFIKS_NATYWNY = "dz-wiz:";
let _db: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!_db) _db = new Promise((ok, zle) => {
    const r = indexedDB.open(BAZA, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(MAGAZYN)) r.result.createObjectStore(MAGAZYN); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => zle(r.error);
  });
  _db.catch(() => { _db = null; });
  return _db;
}
async function tx<T>(tryb: IDBTransactionMode, f: (st: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((ok, zle) => {
    const t = d.transaction(MAGAZYN, tryb); const req = f(t.objectStore(MAGAZYN));
    t.oncomplete = () => ok(req.result); t.onerror = () => zle(t.error); t.onabort = () => zle(t.error);
  });
}

export async function zapiszRekord(r: RekordWizerunku): Promise<void> {
  try {
    if (WEB) await tx("readwrite", (st) => st.put(r, r.klucz));
    else await AsyncStorage.setItem(PREFIKS_NATYWNY + r.klucz, JSON.stringify(r));
  } catch (e) { console.warn("Wizerunek: nie udało się zapisać zdjęcia w pamięci urządzenia.", e); }
}
export async function wczytajRekord(klucz: string): Promise<RekordWizerunku | null> {
  try {
    if (WEB) return ((await tx("readonly", (st) => st.get(klucz))) as RekordWizerunku | undefined) ?? null;
    const t = await AsyncStorage.getItem(PREFIKS_NATYWNY + klucz); return t ? (JSON.parse(t) as RekordWizerunku) : null;
  } catch { return null; }
}
export async function usunRekord(klucz: string): Promise<void> {
  try { if (WEB) await tx("readwrite", (st) => st.delete(klucz)); else await AsyncStorage.removeItem(PREFIKS_NATYWNY + klucz); } catch { /* nic */ }
}
/** Wszystkie klucze w magazynie (np. do sprzątania osieroconych zdjęć). */
export async function kluczeRekordow(): Promise<string[]> {
  try {
    if (WEB) return ((await tx("readonly", (st) => st.getAllKeys())) as IDBValidKey[]).map(String);
    return (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIKS_NATYWNY)).map((k) => k.slice(PREFIKS_NATYWNY.length));
  } catch { return []; }
}
