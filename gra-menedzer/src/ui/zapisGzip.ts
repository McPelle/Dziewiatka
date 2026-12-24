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
const KOD_WORKERA = `self.onmessage = async (e) => { const { id, t } = e.data; try {
  const b = await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(); self.postMessage({ id, b }, [b]); } catch (er) { self.postMessage({ id, blad: String(er) }); } };`;
let worker: Worker | null | undefined; let nr = 0; const czeka = new Map<number, (b: ArrayBuffer | null) => void>();
function workerGzip(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) return (worker = null);
    const w = new Worker(URL.createObjectURL(new Blob([KOD_WORKERA], { type: "text/javascript" })));
    w.onmessage = (e: MessageEvent<{ id: number; b?: ArrayBuffer; blad?: string }>) => { const f = czeka.get(e.data.id); czeka.delete(e.data.id); f?.(e.data.b ?? null); };
    w.onerror = () => { for (const f of czeka.values()) f(null); czeka.clear(); worker = null; };
    return (worker = w);
  } catch { return (worker = null); }
}
const gzipWWorkerze = (w: Worker, tekst: string) => new Promise<ArrayBuffer | null>((ok) => { const id = ++nr; czeka.set(id, ok); w.postMessage({ id, t: tekst }); });

/** Tekst zapisu → wartość do IndexedDB (gzip albo ten sam napis). Kompresja w workerze, gdy jest; inaczej w wątku. */
export async function spakuj(tekst: string, prog = PROG_GZIP): Promise<string | WartoscGzip> {
  if (tekst.length < prog || !maGzip()) return tekst;
  try {
    const w = workerGzip();
    const b = (w ? await gzipWWorkerze(w, tekst) : null) ?? (await gzipWWatku(tekst));
    return { f: FORMAT_GZIP, b, n: tekst.length };
  } catch { return tekst; }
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

