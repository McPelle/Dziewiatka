// Magazyn zapisu kariery (IndexedDB na webie, AsyncStorage natywnie) — wydzielony z ui/zapis.ts w 2.1.23 (sesja 2) bez zmian
// działania, żeby menu mogło zacząć ODCZYT i rozpakowanie autozapisu równolegle z wczytywaniem silnika gry (ui/zapisMenu.ts:
// odczytAutozapisuWTle). Lekki: bez silnika gry (tylko react-native, AsyncStorage, zapisGzip, zapisOdporny).
// Na webie localStorage ma tylko ~5 MB, a zapis kariery waży ok. 2–3 MB → drugi zapis się nie mieścił (błąd „Zapisz grę”).
// Dlatego na webie używamy IndexedDB (setki MB). Na telefonach (natywnie) zostaje AsyncStorage.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { rozpakuj, spakuj, type WartoscGzip } from "./zapisGzip"; // G2-F: kompresja zapisu
import { odczytajBezpiecznie, type Magazyn } from "./zapisOdporny"; // P117

export const WEB = Platform.OS === "web" && typeof indexedDB !== "undefined";
let _db: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!_db) _db = new Promise((ok, zle) => {
    const r = indexedDB.open("dziewiatka", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => {
      const d = r.result;
      // iOS zamyka połączenie z bazą po dłuższym pobycie aplikacji w tle („Connection to Indexed Database server lost”):
      // zamknięte połączenie odrzucamy, następna operacja otworzy nowe (inaczej każdy autozapis cicho by się nie udawał)
      const porzuc = () => { if (_dbGotowa === d) { _db = null; _dbGotowa = null; } };
      d.onclose = porzuc; d.onversionchange = () => { porzuc(); try { d.close(); } catch { /* */ } };
      _dbGotowa = d; ok(d);
    };
    r.onerror = () => zle(r.error);
  });
  _db.catch(() => { _db = null; }); // SIL-026: chwilowy błąd otwarcia bazy — następna próba otworzy ją od nowa
  return _db;
}
let _dbGotowa: IDBDatabase | null = null;
function idbRaz<T>(d: IDBDatabase, tryb: IDBTransactionMode, f: (st: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, zle) => {
    const tx = d.transaction("kv", tryb);
    const req = f(tx.objectStore("kv"));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = () => zle(tx.error);
    tx.onabort = () => zle(tx.error);
  });
}
async function idb<T>(tryb: IDBTransactionMode, f: (st: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  try { return await idbRaz(await db(), tryb, f); }
  catch (e) {
    // zerwane połączenie (iOS w tle, InvalidStateError, UnknownError) — jedno ponowienie na świeżym połączeniu
    if ((e as DOMException | null)?.name === "QuotaExceededError") throw e;
    try { _dbGotowa?.close(); } catch { /* */ }
    _db = null; _dbGotowa = null;
    return idbRaz(await db(), tryb, f);
  }
}
let _migracja: Promise<void> | null = null;
/** Jednorazowo przenosi stare zapisy z localStorage do IndexedDB (i zwalnia localStorage). */
function migrujZLocalStorage(): Promise<void> {
  if (!_migracja) _migracja = (async () => {
    try {
      const klucze: string[] = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("menedzer-")) klucze.push(k); }
      for (const k of klucze) {
        const v = localStorage.getItem(k);
        if (v != null) await idb("readwrite", (st) => st.put(v, k));
        localStorage.removeItem(k);
      }
    } catch { /* brak localStorage — pomijamy */ }
  })();
  _migracja.catch(() => { _migracja = null; }); // SIL-026
  return _migracja;
}
export async function pobierz(k: string): Promise<string | null> {
  if (!WEB) return AsyncStorage.getItem(k);
  await migrujZLocalStorage();
  const v = await idb<unknown>("readonly", (st) => st.get(k));
  return rozpakuj(v); // G2-F: gzip (gz1) albo zwykły napis (stare zapisy)
}
/** Autozapis: tekst spakowany RAZ (w workerze) — klucz roboczy, główny, kopia i pierścień dostają tę samą wartość gz1
 *  (wcześniej każdy wstaw kompresował od nowa: 2–4 kopiowania 9 MB napisu do workera i 2–4 kompresje na jeden zapis). */
export let _spakowany: { tekst: string; w: string | WartoscGzip } | null = null;
export async function wstaw(k: string, v: string): Promise<void> {
  _wstepny = null; // zapis po odczycie w tle — odczyt nieaktualny
  if (!WEB) return AsyncStorage.setItem(k, v);
  await migrujZLocalStorage();
  const gotowy = _spakowany && _spakowany.tekst === v ? _spakowany.w : null; // ten sam napis: porównanie wskaźników, bez przejścia tekstu
  if (gotowy !== null) { await idb("readwrite", (st) => st.put(gotowy, k)); return; }
  const w = await spakuj(v); // G2-F: duże wartości jako gzip; bez CompressionStream — napis jak dotąd
  await idb("readwrite", (st) => st.put(w, k));
}
export async function usun(k: string): Promise<void> {
  _wstepny = null;
  if (!WEB) return AsyncStorage.removeItem(k);
  await migrujZLocalStorage();
  await idb("readwrite", (st) => st.delete(k));
}

export async function klucze(): Promise<string[]> {
  if (!WEB) return [...(await AsyncStorage.getAllKeys())];
  await migrujZLocalStorage();
  return ((await idb<IDBValidKey[]>("readonly", (st) => st.getAllKeys())) ?? []).map(String);
}
/** P117: magazyn dla odpornego zapisu (zapisOdporny.ts) — ten sam dla kariery menedżera i zawodnika. */
export const MAG: Magazyn = { pobierz, wstaw, usun, klucze };
/** Autozapis spakowany raz na zapis (ui/zapis.ts → zapisz): ustawia i czyści zapis. */
export function ustawSpakowany(x: { tekst: string; w: string | WartoscGzip } | null): void { _spakowany = x; }

// ——— 2.1.23: odczyt autozapisu w tle, równolegle z wczytywaniem silnika (menu → „Kontynuuj karierę”) ———
// Ten sam odczyt co ui/zapis.ts → wczytaj (odczytajBezpiecznie: główny → roboczy → pierścień → kopia), tylko wcześniej. Wynik
// bierze wczytaj() raz; każdy zapis lub usunięcie w magazynie unieważnia odczyt (wtedy wczytaj czyta od nowa) — wynik ten sam.
/** Autozapis kariery menedżera — klucze jak w ui/zapis.ts (KLUCZ, PIERSCIEN(false), KLUCZ_KOPII; tester sekcja 281). */
export const AUTOZAPIS_MENEDZERA = { klucz: "menedzer-zapis-1", pierscien: "menedzer", zapasowe: ["menedzer-zapis-1-kopia"] } as const;
type Odczyt = Promise<{ tekst: string; zrodlo: string } | null>;
let _wstepny: { klucz: string; p: Odczyt } | null = null;
export function odczytajWTle(klucz: string, pierscien: string, zapasowe: string[]): void {
  if (_wstepny?.klucz === klucz) return;
  const p = odczytajBezpiecznie(MAG, klucz, pierscien, zapasowe); p.catch(() => { /* błąd odbierze wczytaj() */ });
  _wstepny = { klucz, p };
}
/** Odczyt w tle dla klucza (raz) albo null — wtedy wczytaj() czyta sam. */
export function wezOdczytWTle(klucz: string): Odczyt | null { const w = _wstepny; _wstepny = null; return w && w.klucz === klucz ? w.p : null; }
