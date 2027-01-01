// Zdjęcie drużyny 3D — pamięć podręczna (RAM + IndexedDB, klucz: wersja sceny + wymiary + skład z wyglądem) i leniwe ładowanie
// sceny (scena3d.ts: three.js + modele). Pierwsze otwarcie renderuje jedno zdjęcie w jednej scenie; każde następne (także po
// ponownym uruchomieniu gry) bierze gotowy obraz. Ekran klubu może je przygotować w tle (przygotujZdjecie3D).
import type * as Scena from "./scena3d";
import { kluczZdjecia3D as kluczOpisu } from "./opis";
import { odciskZnany, ustalOdcisk } from "../obraz3d/wersja";
import { Czekajacy } from "../obraz3d/kolejka";
// klucz obrazu: opis zdjęcia + odcisk kodu nadruków strojów (agent strojów zmienia nadruki → zdjęcie odświeża się samo)
const kluczZdjecia3D = (we: WejscieZdjecia3D) => `${odciskZnany()}-${kluczOpisu(we)}`;
import type { WejscieZdjecia3D } from "./typy";

let modul: Promise<typeof Scena> | null = null;
const zaladuj = () => (modul ??= import("./scena3d").catch((e) => { modul = null; throw e; }));

const pamiec = new Map<string, string>(); // klucz → URL obrazu (blob:)
const wToku = new Map<string, Promise<string | null>>(), czekajacy = new Czekajacy();
const podglady = new Map<string, string>(); // klucz → podgląd w niskiej rozdzielczości (tylko na czas renderu)
const sluchacze = new Map<string, Set<(uri: string) => void>>();
const PAMIEC_MAX = 12, IDB_MAX = 40;
/** Ostatnie czasy etapów (do pomiarów: scripts/zdjecie-druzyny). */
export const ostatnieCzasy: { wartosc: Record<string, number> | null } = { wartosc: null };

function zapamietaj(k: string, uri: string) {
  if (pamiec.has(k)) pamiec.delete(k);
  pamiec.set(k, uri);
  while (pamiec.size > PAMIEC_MAX) { const [s, u] = pamiec.entries().next().value as [string, string]; pamiec.delete(s); try { URL.revokeObjectURL(u); } catch { /* */ } }
}

let baza: Promise<IDBDatabase | null> | null = null;
function idb(): Promise<IDBDatabase | null> {
  return (baza ??= new Promise((ok) => {
    try {
      if (typeof indexedDB === "undefined") return ok(null);
      const r = indexedDB.open("dziewiatka-zdjecia3d", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("z").createIndex("t", "t"); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch { ok(null); }
  }));
}
function idbCzytaj(k: string): Promise<Blob | null> {
  return idb().then((db) => new Promise((ok) => {
    if (!db) return ok(null);
    try { const r = db.transaction("z", "readonly").objectStore("z").get(k); r.onsuccess = () => { const b = (r.result as { b?: Blob } | undefined)?.b; ok(b instanceof Blob ? b : null); }; r.onerror = () => ok(null); } catch { ok(null); }
  }));
}
function idbZapisz(k: string, b: Blob) {
  void idb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction("z", "readwrite"), st = tx.objectStore("z"); st.put({ b, t: Date.now() }, k);
      const c = st.count(); c.onsuccess = () => { let nadmiar = c.result - IDB_MAX; if (nadmiar <= 0) return; const kur = st.index("t").openCursor(); kur.onsuccess = () => { const x = kur.result; if (!x || nadmiar-- <= 0) return; x.delete(); x.continue(); }; };
    } catch { /* pełna pamięć — trudno */ }
  });
}

/** Gotowy obraz z RAM (synchronicznie — bez migania przy ponownym otwarciu). */
export function zdjecie3DZPamieci(we: WejscieZdjecia3D): string | null { return pamiec.get(kluczZdjecia3D(we)) ?? null; }

/** Obraz zdjęcia (URL blob:) — z pamięci, IndexedDB albo nowy render sceny. null: brak WebGL / błąd / zamknięte okno (UI zostaje przy 2D).
 *  `czeka` — czy okno jest jeszcze otwarte (2.3.0: bez tego 25 osób ustawiało się dalej po zamknięciu); bez niego zdjęcie powstaje zawsze (przygotowanie w tle na komputerze). */
export function zdjecie3D(we: WejscieZdjecia3D, czeka?: () => boolean): Promise<string | null> {
  const k = kluczZdjecia3D(we);
  const m = pamiec.get(k); if (m) return Promise.resolve(m);
  czekajacy.dodaj(k, czeka);
  const w = wToku.get(k); if (w) return w;
  const pr = (async () => {
    const zap = await idbCzytaj(k);
    if (zap) { const u = URL.createObjectURL(zap); zapamietaj(k, u); return u; }
    const sc = await zaladuj();
    ustalOdcisk(sc.odciskProjektu());
    if (!czekajacy.potrzebny(k)) return null;
    if (kluczZdjecia3D(we) !== k) return zdjecie3D(we, () => czekajacy.potrzebny(k)); // nowe nadruki od ostatniego uruchomienia — nowy klucz
    const wynik = await sc.renderujZdjecie3D(we, {
      chce: () => (sluchacze.get(k)?.size ?? 0) > 0, potrzebne: () => czekajacy.potrzebny(k),
      daj: (u) => { podglady.set(k, u); sluchacze.get(k)?.forEach((f) => f(u)); },
    }).finally(() => { const u = podglady.get(k); podglady.delete(k); if (u) setTimeout(() => { try { URL.revokeObjectURL(u); } catch { /* */ } }, 5000); });
    if (!wynik) return null;
    ostatnieCzasy.wartosc = wynik.czasy;
    zapamietaj(k, wynik.uri);
    if (wynik.blob) idbZapisz(k, wynik.blob);
    return wynik.uri;
  })().catch(() => null).finally(() => { wToku.delete(k); czekajacy.koniec(k); });
  wToku.set(k, pr);
  return pr;
}

/** Podgląd w niskiej rozdzielczości (render progresywny), gdy okno czeka na zdjęcie. Zwraca funkcję odpinającą. */
export function sluchajPodgladu(we: WejscieZdjecia3D, f: (uri: string) => void): () => void {
  const k = kluczZdjecia3D(we);
  let zb = sluchacze.get(k); if (!zb) sluchacze.set(k, (zb = new Set()));
  zb.add(f);
  const jest = podglady.get(k); if (jest) f(jest);
  return () => { const z = sluchacze.get(k); if (!z) return; z.delete(f); if (!z.size) sluchacze.delete(k); };
}

/** Telefon i tablet: dotyk jako główne wejście. */
const dotykowe = () => { try { return window.matchMedia("(pointer: coarse)").matches; } catch { return false; } };

/** Wstępne ładowanie (ekran klubu): kod sceny i modele postaci — w tle, po chwili bezczynności. Opcjonalnie od razu render zdjęcia.
 *  2.2.0 (WY2): na telefonie i tablecie sam render dopiero po otwarciu okna (szkic od razu, potem podgląd i pełny obraz) — ponad
 *  20 postaci 4K budowanych w tle zacinało Klub po 7 s od wejścia, zadaniami po 1–3 s. Gotowe zdjęcie i tak zostaje w pamięci. */
export function przygotujZdjecie3D(we?: () => WejscieZdjecia3D | null, opoznienie = 2500): () => void {
  let anuluj = false;
  const t = setTimeout(() => {
    const idle = (f: () => void) => { const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout: 3000 }); else setTimeout(f, 50); };
    idle(() => {
      if (anuluj) return;
      void zaladuj().then((sc) => sc.rozgrzej()).then(() => { if (anuluj || !we || dotykowe()) return; const x = we(); if (x) idle(() => { if (!anuluj) void zdjecie3D(x); }); }).catch(() => undefined);
    });
  }, opoznienie);
  return () => { anuluj = true; clearTimeout(t); };
}
