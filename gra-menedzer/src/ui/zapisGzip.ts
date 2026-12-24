// G2-F (sesja 2): kompresja zapisu gry w IndexedDB — gzip przez CompressionStream (standard WHATWG Compression Streams,
// https://compression.spec.whatwg.org/; Chrome 80+, Safari 16.4+, Firefox 113+). Bez nowych zależności.
// Format z wersją: { f: "gz1", b: ArrayBuffer, n: długość tekstu }. Stare zapisy (zwykły napis) czytane bez zmian; gdy
// przeglądarka nie ma CompressionStream albo kompresja się nie uda — zapis zwykłym napisem (jak dotąd). Czysty moduł (test 260).

export const FORMAT_GZIP = "gz1";
/** Mniejsze wartości (indeksy, meta) zostają napisem — kompresja się nie opłaca. */
export const PROG_GZIP = 64 * 1024;
export interface WartoscGzip { f: typeof FORMAT_GZIP; b: ArrayBuffer; n: number }

const maGzip = () => typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined" && typeof Blob !== "undefined" && typeof Response !== "undefined";
export const jestGzip = (v: unknown): v is WartoscGzip => !!v && typeof v === "object" && (v as WartoscGzip).f === FORMAT_GZIP && (v as WartoscGzip).b instanceof ArrayBuffer;

const gzipWWatku = async (tekst: string) => new Response(new Blob([tekst]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();

// Kompresja w Web Workerze: w głównym wątku blokowała klatkę na ~340 ms (zapis 4,3 MB, procesor ×4 — e2e4/gzipAB.js), co przy
// autozapisie widać na słabym telefonie. Worker z kodu w Blob URL (jak silnik głosów); wynik wraca jako przekazany bufor.
// Autozapis w tle (zapisWKawalkach.ts): tekst przychodzi kawałkami ({ id, k }) w trakcie serializacji — bez jednego 60-ms
// kopiowania 9 MB napisu do workera — a worker liczy przy okazji sumę kontrolną znacznika (FNV-1a jak zapisOdporny.sumaKontrolna,
// 54 ms w głównym wątku na 9 MB, CPU ×4). { id, koniec } → { id, b, suma }; { id, porzuc } — kawałki porzucone.
const KOD_WORKERA = `const fnv = (h, s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h; };
const kaw = new Map();
const gz = (czesci) => new Response(new Blob(czesci).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
self.onmessage = async (e) => { const { id, t } = e.data; try {
  if (e.data.k) { let x = kaw.get(id); if (!x) kaw.set(id, (x = { c: [], h: 0x811c9dc5 })); for (const s of e.data.k) { x.c.push(s); x.h = fnv(x.h, s); } return; }
  if (e.data.porzuc) { kaw.delete(id); return; }
  if (e.data.koniec) { const x = kaw.get(id) || { c: [], h: 0x811c9dc5 }; kaw.delete(id); const b = await gz(x.c); self.postMessage({ id, b, suma: (x.h >>> 0).toString(36) }, [b]); return; }
  const b = await gz([t]); self.postMessage({ id, b }, [b]); } catch (er) { kaw.delete(id); self.postMessage({ id, blad: String(er) }); } };`;
/** Kod workera (test 264 uruchamia go w Node z podstawionym `self`). */
export const kodWorkeraGzip = () => KOD_WORKERA;
type OdpWorkera = { id: number; b?: ArrayBuffer; suma?: string; blad?: string };
let worker: Worker | null | undefined; let nr = 0; const czeka = new Map<number, (d: OdpWorkera | null) => void>();
function workerGzip(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) return (worker = null);
    const w = new Worker(URL.createObjectURL(new Blob([KOD_WORKERA], { type: "text/javascript" })));
    w.onmessage = (e: MessageEvent<OdpWorkera>) => { const f = czeka.get(e.data.id); czeka.delete(e.data.id); f?.(e.data); };
    w.onerror = () => { for (const f of czeka.values()) f(null); czeka.clear(); worker = null; };
    return (worker = w);
  } catch { return (worker = null); }
}
const gzipWWorkerze = (w: Worker, tekst: string) => new Promise<ArrayBuffer | null>((ok) => { const id = ++nr; czeka.set(id, (d) => ok(d?.b ?? null)); w.postMessage({ id, t: tekst }); });

/** Tekst zapisu → wartość do IndexedDB (gzip albo ten sam napis). Kompresja w workerze, gdy jest; inaczej w wątku. */
export async function spakuj(tekst: string, prog = PROG_GZIP): Promise<string | WartoscGzip> {
  if (tekst.length < prog || !maGzip()) return tekst;
  try {
    const w = workerGzip();
    const b = (w ? await gzipWWorkerze(w, tekst) : null) ?? (await gzipWWatku(tekst));
    return { f: FORMAT_GZIP, b, n: tekst.length };
  } catch { return tekst; }
}

/** Strumień do workera: kawałki tekstu zapisu w trakcie serializacji, na końcu gotowa wartość gz1 i suma kontrolna znacznika. */
export interface StrumienGzip { dopisz(k: string): void; zakoncz(n: number): Promise<{ w: WartoscGzip; suma: string } | null>; porzuc(): void }
/** null = brak workera albo CompressionStream (zapis jak dotąd: tekst w całości przez `spakuj`). `zakoncz` daje null, gdy
 *  worker zawiódł albo tekst jest krótszy niż próg — wtedy też zwykła ścieżka. */
export function strumienGzip(prog = PROG_GZIP): StrumienGzip | null {
  if (!maGzip()) return null;
  const w = workerGzip(); if (!w) return null;
  const id = ++nr; let zly = false;
  const wyslij = (m: object) => { if (zly) return; try { w.postMessage(m); } catch { zly = true; } };
  return {
    dopisz: (k) => wyslij({ id, k: [k] }),
    porzuc: () => wyslij({ id, porzuc: true }),
    zakoncz: (n) => {
      if (zly || n < prog || worker !== w) { wyslij({ id, porzuc: true }); return Promise.resolve(null); } // worker padł w trakcie
      return new Promise((ok) => {
        // bez odpowiedzi w 30 s (worker zawieszony) — zwykła ścieżka; autozapis nie może czekać w nieskończoność
        const st = setTimeout(() => { if (czeka.delete(id)) ok(null); }, 30000);
        czeka.set(id, (d) => { clearTimeout(st); ok(d?.b && typeof d.suma === "string" ? { w: { f: FORMAT_GZIP, b: d.b, n }, suma: d.suma } : null); });
        try { w.postMessage({ id, koniec: true }); } catch { clearTimeout(st); czeka.delete(id); ok(null); }
      });
    },
  };
}

/** Wartość z IndexedDB → tekst zapisu; null, gdy nieznany format albo przeglądarka nie umie rozpakować. */
export async function rozpakuj(v: unknown): Promise<string | null> {
  if (typeof v === "string") return v;
  if (!jestGzip(v) || !maGzip()) return null;
  try {
    // w wątku: wersja z workerem była wolniejsza (odesłanie 13 MB tekstu do głównego wątku — SE2 0,8 → 0,9–1,25 s)
    const t = await new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    return t.length === v.n ? t : null; // ucięty albo uszkodzony — odczyt odporny weźmie kopię
  } catch { return null; }
}

