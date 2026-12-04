// Web Worker syntezy głosów: onnxruntime-web (WASM, 1 wątek) + fonetyzacja + generator głosów (DSP) poza głównym
// wątkiem — mecz 3D i interfejs nie tracą klatek. Pliki (runtime, modele) czytane z Cache Storage gry
// (pobrane wcześniej z naszej strony), rozpakowywane DecompressionStream. Kolejka z priorytetem, anulowanie (przerwij),
// wynik frazami (strumieniowo) z przekazaniem bufora bez kopiowania.
// Pakowany esbuildem do workerKod.ts:  node scripts/glosy/buduj_worker.mjs
import { syntezuj, type OrtModul, type OrtSesja } from "./synteza";
import type { ModelGlosu, Wypowiedz } from "./generator";

export type DoWorkeraGlosu =
  | { typ: "start"; baza: string; cache: string; pliki: Record<string, string>; sr?: number }
  | { typ: "mow"; id: number; tekst: string; w: Wypowiedz; prio: number }
  | { typ: "anuluj"; ids?: number[] }
  | { typ: "rozgrzej"; modele: ModelGlosu[] };
export type ZWorkeraGlosu =
  | { typ: "gotowy"; ms: number }
  | { typ: "fraza"; id: number; pcm: Float32Array; sucha: number; sr: number; pauza: number; nr: number; ms: number }
  | { typ: "koniec"; id: number }
  | { typ: "blad"; id?: number; blad: string };

const ctx = self as unknown as { postMessage: (m: ZWorkeraGlosu, t?: Transferable[]) => void; onmessage: ((e: MessageEvent) => void) | null };
let konf: { baza: string; cache: string; pliki: Record<string, string>; sr?: number } | null = null;
let ort: (OrtModul & { env: { wasm: Record<string, unknown> }; InferenceSession: { create(b: Uint8Array, o?: object): Promise<OrtSesja> } }) | null = null;
const sesje: Partial<Record<ModelGlosu, OrtSesja>> = {};
const ladowanie: Partial<Record<ModelGlosu, Promise<OrtSesja>>> = {};
let ortLad: Promise<void> | null = null;
let kolejka: { id: number; tekst: string; w: Wypowiedz; prio: number }[] = [];
const anulowane = new Set<number>();
let pracuje = false, biezace = -1;

async function plik(nazwa: string): Promise<ArrayBuffer> {
  const url = konf!.baza + nazwa;
  let r: Response | undefined;
  try { r = await (await caches.open(konf!.cache)).match(url); } catch { /* brak Cache Storage */ }
  if (!r) r = await fetch(url);
  if (!r.ok) throw new Error(`nie można wczytać ${nazwa}`);
  if (!nazwa.endsWith(".gz")) return r.arrayBuffer();
  const DS = (globalThis as unknown as { DecompressionStream?: new (f: string) => TransformStream }).DecompressionStream;
  if (!DS) throw new Error("brak DecompressionStream");
  return new Response((await r.blob()).stream().pipeThrough(new DS("gzip"))).arrayBuffer();
}

function zaladujOrt(): Promise<void> {
  ortLad ??= (async () => {
    const t = performance.now();
    const kod = await plik(konf!.pliki.ort);
    const url = URL.createObjectURL(new Blob([kod], { type: "text/javascript" }));
    ort = await import(/* webpackIgnore: true */ url);
    URL.revokeObjectURL(url);
    ort!.env.wasm.numThreads = 1; // GitHub Pages bez izolacji COOP/COEP — WASM jednowątkowy (SIMD)
    ort!.env.wasm.wasmBinary = new Uint8Array(await plik(konf!.pliki.wasm));
    ctx.postMessage({ typ: "gotowy", ms: performance.now() - t });
  })();
  return ortLad;
}
function model(m: ModelGlosu): Promise<OrtSesja> {
  if (sesje[m]) return Promise.resolve(sesje[m]!);
  ladowanie[m] ??= (async () => {
    await zaladujOrt();
    const s = await ort!.InferenceSession.create(new Uint8Array(await plik(konf!.pliki[m])), { graphOptimizationLevel: "all", executionMode: "sequential" });
    sesje[m] = s; return s;
  })();
  return ladowanie[m]!;
}

async function praca() {
  if (pracuje) return;
  pracuje = true;
  try {
    while (kolejka.length) {
      const z = kolejka.shift()!; biezace = z.id;
      if (anulowane.has(z.id)) { anulowane.delete(z.id); continue; }
      try {
        const s = await model(z.w.model);
        let nr = 0; const t0 = performance.now();
        for await (const f of syntezuj(ort!, { [z.w.model]: s }, z.tekst, z.w, konf!.sr || undefined)) {
          if (anulowane.has(z.id)) break;
          ctx.postMessage({ typ: "fraza", id: z.id, pcm: f.pcm, sucha: f.sucha, sr: f.sr, pauza: f.pauza, nr: nr++, ms: performance.now() - t0 }, [f.pcm.buffer]);
          await new Promise((r) => setTimeout(r, 0)); // odbierz ewentualne „anuluj” między frazami
        }
        anulowane.delete(z.id);
        ctx.postMessage({ typ: "koniec", id: z.id });
      } catch (e) { ctx.postMessage({ typ: "blad", id: z.id, blad: String(e) }); }
    }
  } finally { pracuje = false; }
}

ctx.onmessage = (e: MessageEvent) => {
  const d = e.data as DoWorkeraGlosu;
  switch (d.typ) {
    case "start": konf = { baza: d.baza, cache: d.cache, pliki: d.pliki, sr: d.sr }; zaladujOrt().catch((x) => ctx.postMessage({ typ: "blad", blad: String(x) })); break;
    case "rozgrzej": for (const m of d.modele) model(m).catch((x) => ctx.postMessage({ typ: "blad", blad: String(x) })); break;
    case "mow": { const i = kolejka.findIndex((x) => x.prio < d.prio); if (i < 0) kolejka.push(d); else kolejka.splice(i, 0, d); void praca(); break; }
    case "anuluj":
      if (d.ids) for (const i of d.ids) anulowane.add(i);
      else { for (const x of kolejka) anulowane.add(x.id); if (pracuje) anulowane.add(biezace); kolejka = []; }
      kolejka = kolejka.filter((x) => !anulowane.has(x.id));
      break;
  }
};
