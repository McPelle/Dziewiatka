// Obrazy 3D — pamięć podręczna gotowych obrazów (bez three.js). RAM: adresy blob: (dane obrazu trzyma przeglądarka jako Blob —
// bez kopii base64 w stercie JS, ~4× mniej niż dawne dataURL), ograniczenie bajtami (LRU). Dysk: IndexedDB (Blob, czas użycia;
// najstarsze usuwane ponad limit). Klucz: skrót z wersji renderera + wszystkiego, co widać na obrazie (strój, naszywki, rozgrywki…).

import { poGpu } from "./gpu";

interface Wpis { u: string; b: number }
const zywe = new Set<PamiecObrazow>();
/** Diagnostyka (window.__dzObraz3d.pamiec): wpisy i bajty w RAM każdej pamięci. */
export function stanPamieci(): Record<string, { wpisy: number; kB: number; trafienia: number; chybienia: number }> {
  const w: Record<string, { wpisy: number; kB: number; trafienia: number; chybienia: number }> = {};
  for (const p of zywe) w[p.nazwa] = { wpisy: p.ram.size, kB: Math.round(p.bajty / 1024), trafienia: p.trafienia, chybienia: p.chybienia };
  return w;
}

export class PamiecObrazow {
  ram = new Map<string, Wpis>(); bajty = 0; trafienia = 0; chybienia = 0;
  private baza: Promise<IDBDatabase | null> | null = null;
  private zapisy = 0;
  constructor(readonly nazwa: string, private o: { ramKB: number; idbWpisy: number }) { zywe.add(this); }

  private idb(): Promise<IDBDatabase | null> {
    return (this.baza ??= new Promise((ok) => {
      try {
        if (typeof indexedDB === "undefined") return ok(null);
        const r = indexedDB.open("dziewiatka-obrazy3d-" + this.nazwa, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore("o").createIndex("t", "t"); };
        r.onsuccess = () => { const db = r.result; db.onversionchange = () => { try { db.close(); } catch { /* */ } this.baza = null; }; ok(db); };
        r.onerror = () => ok(null); r.onblocked = () => ok(null);
      } catch { ok(null); }
    }));
  }
  private wstaw(k: string, u: string, b: number) {
    const st = this.ram.get(k); if (st) { this.ram.delete(k); this.bajty -= st.b; if (st.u !== u) zwolnijPozniej(st.u); }
    this.ram.set(k, { u, b }); this.bajty += b;
    while (this.bajty > this.o.ramKB * 1024 && this.ram.size > 1) {
      const [s, w] = this.ram.entries().next().value as [string, Wpis];
      this.ram.delete(s); this.bajty -= w.b; zwolnijPozniej(w.u);
    }
  }
  /** Obraz z RAM (synchronicznie — bez migania przy ponownym wejściu na ekran). */
  zRam(k: string): string | null {
    const w = this.ram.get(k); if (!w) return null;
    this.ram.delete(k); this.ram.set(k, w); // świeżo użyty
    return w.u;
  }
  /** RAM → IndexedDB. null: trzeba wyrenderować. */
  async czytaj(k: string): Promise<string | null> {
    const m = this.zRam(k); if (m) { this.trafienia++; return m; }
    const db = await this.idb();
    const b = await new Promise<Blob | null>((ok) => {
      if (!db) return ok(null);
      try {
        const tx = db.transaction("o", "readwrite"), st = tx.objectStore("o"), r = st.get(k);
        r.onsuccess = () => { const v = r.result as { b?: Blob } | undefined; if (v?.b instanceof Blob) { st.put({ b: v.b, t: Date.now() }, k); ok(v.b); } else ok(null); };
        r.onerror = () => ok(null);
      } catch { ok(null); }
    });
    if (!b) { this.chybienia++; return null; }
    this.trafienia++;
    const u = URL.createObjectURL(b); this.wstaw(k, u, b.size); return u;
  }
  /** Usunięcie wpisu (RAM + IndexedDB) — obraz okazał się pusty albo nie do odczytania (np. render na utraconym kontekście). */
  usun(k: string) {
    const w = this.ram.get(k); if (w) { this.ram.delete(k); this.bajty -= w.b; zwolnijPozniej(w.u); }
    void this.idb().then((db) => { if (!db) return; try { db.transaction("o", "readwrite").objectStore("o").delete(k); } catch { /* */ } });
  }
  /** Zapis nowego obrazu: RAM + IndexedDB. Zwraca adres blob:. */
  zapisz(k: string, b: Blob): string {
    const u = URL.createObjectURL(b); this.wstaw(k, u, b.size);
    void this.idb().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction("o", "readwrite"), st = tx.objectStore("o"); st.put({ b, t: Date.now() }, k);
        if (++this.zapisy % 20 === 1) {
          const c = st.count();
          c.onsuccess = () => { let n = c.result - this.o.idbWpisy; if (n <= 0) return; n += Math.ceil(this.o.idbWpisy * 0.1); const kur = st.index("t").openCursor(); kur.onsuccess = () => { const x = kur.result; if (!x || n-- <= 0) return; x.delete(); x.continue(); }; };
        }
      } catch { /* pełny dysk — obraz zostaje tylko w RAM */ }
    });
    return u;
  }
}

// adres usuniętego z RAM obrazu zwalniany z opóźnieniem: ekran, który go właśnie pokazuje, zdąży go narysować
function zwolnijPozniej(u: string) { setTimeout(() => { try { URL.revokeObjectURL(u); } catch { /* */ } }, 30000); }

/** Kodowanie płótna do obrazu: WebP (Chrome/Android), gdy przeglądarka nie umie (Safari) — PNG z przezroczystością albo JPEG. */
export function plotnoDoBloba(c: HTMLCanvasElement, przezroczyste: boolean, jakosc = 0.9): Promise<Blob | null> {
  return new Promise((ok) => {
    try {
      c.toBlob((b) => {
        if (b && b.type === "image/webp") return ok(b);
        if (!przezroczyste) { try { c.toBlob((j) => ok(j), "image/jpeg", jakosc); } catch { ok(b); } return; }
        ok(b);
      }, "image/webp", jakosc);
    } catch { ok(null); }
  });
}

/** Udział pikseli kryjących (alfa > 8%) w obrazie, 0–1 — na pomniejszonej kopii 48×64 (≈0,1 ms). Pusty obraz (render na
 *  utraconym kontekście WebGL, kamera w NaN, brak postaci) ma ~0; postać w stroju na przezroczystym tle — kilkanaście procent.
 *  -1: nie da się zmierzyć (brak płótna 2D, obraz z innego źródła) — traktować jak „nie wiadomo”, nie jak pusty. */
export function pokrycie(zrodlo: CanvasImageSource): number {
  try {
    const c = document.createElement("canvas"); c.width = 48; c.height = 64;
    const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return -1;
    g.drawImage(zrodlo, 0, 0, 48, 64);
    const d = g.getImageData(0, 0, 48, 64).data; let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++;
    c.width = c.height = 1;
    return n / (48 * 64);
  } catch { return -1; }
}
/** Próg pustego obrazu postaci (udział pikseli kryjących). */
export const PROG_PUSTEGO = 0.01;

// obrazy sprawdzone (dekodują się i mają treść) — UI pokazuje od razu tylko takie, resztę przepuszcza przez obrazWidoczny
const sprawdzone = new Set<string>();
export const obrazSprawdzony = (u: string) => sprawdzone.has(u);
export const zapomnijSprawdzenie = (u: string) => { sprawdzone.delete(u); };
/** Czy obraz pod adresem się dekoduje i ma treść (nie jest pustą klatką — np. zapisaną w IndexedDB przez wersję 1.4, gdy iOS
 *  zabrał kontekst WebGL w trakcie renderu, albo adres blob: już zwolniony). Wynik pozytywny zapamiętany dla adresu. */
export function obrazWidoczny(u: string): Promise<boolean> {
  if (sprawdzone.has(u)) return Promise.resolve(true);
  if (typeof Image === "undefined" || typeof document === "undefined") return Promise.resolve(true);
  return new Promise<boolean>((ok) => {
    const img = new Image();
    const gotowe = () => { const pk = pokrycie(img); const dobry = pk < 0 || pk >= PROG_PUSTEGO; if (dobry) { if (sprawdzone.size > 400) sprawdzone.clear(); sprawdzone.add(u); } img.src = ""; ok(dobry); };
    img.onload = () => { if (img.decode) img.decode().then(gotowe, gotowe); else gotowe(); };
    img.onerror = () => ok(false);
    img.src = u;
  });
}

/** Kopia klatki z płótna WebGL do płótna 2D (szybki odczyt) — kodowanie obrazu idzie już POZA pracą renderera (kontekst wolny
 *  dla następnych obrazów i zwalniany wcześniej). P19: render i odczyt w osobnych zadaniach — najpierw płot GPU (obraz3d/gpu.ts),
 *  wątek gry wolny, gdy GPU rysuje; drawImage kopiuje już gotowe piksele (wcześniej czekał w nim synchronicznie 0,3–1,5 s). */
export async function kopiaKlatki(c: HTMLCanvasElement, gl?: WebGLRenderingContext | WebGL2RenderingContext): Promise<HTMLCanvasElement> {
  if (gl) await poGpu(gl);
  const k = document.createElement("canvas"); k.width = c.width; k.height = c.height;
  k.getContext("2d")!.drawImage(c, 0, 0); return k;
}
