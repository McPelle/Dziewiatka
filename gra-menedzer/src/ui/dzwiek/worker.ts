// Web Worker syntezy dźwięku meczu — cała ciężka synteza poza głównym wątkiem (gra i 3D nie gubią klatek).
// Kolejka z priorytetem, jedno zlecenie naraz (między zleceniami worker odbiera nowe wiadomości), wynik przekazywany
// bez kopiowania (transfer ArrayBuffer). Zlecenia starej „epoki” (po stop/start meczu) są pomijane.
// Ten plik jest pakowany esbuildem do src/ui/dzwiek/workerKod.ts:  node scripts/dzwiek/buduj_worker.mjs
import { wykonaj } from "./dsp";
import { wykonajZlecenie, type DoWorkera, type ZWorkera } from "./zlecenia";

const ctx = self as unknown as { postMessage: (m: ZWorkera, t?: Transferable[]) => void; onmessage: ((e: MessageEvent) => void) | null };
let kolejka: DoWorkera[] = [], epoka = 0, zaplanowane = false;
const dalej = () => { if (!zaplanowane && kolejka.length) { zaplanowane = true; setTimeout(krok, 0); } };
function krok() {
  zaplanowane = false;
  const m = kolejka.shift(); if (!m) return;
  if (m.epoka >= epoka) {
    try { const w = wykonaj(wykonajZlecenie(m.z)); ctx.postMessage({ id: m.id, epoka: m.epoka, w }, [w.l.buffer, w.r.buffer]); }
    catch (e) { ctx.postMessage({ id: m.id, epoka: m.epoka, blad: String(e) }); }
  }
  dalej();
}
ctx.onmessage = (e: MessageEvent) => {
  const d = e.data as DoWorkera | { epoka: number; anuluj: true };
  if ("anuluj" in d) { epoka = d.epoka; kolejka = kolejka.filter((x) => x.epoka >= epoka); return; }
  if (d.epoka > epoka) epoka = d.epoka;
  const i = kolejka.findIndex((x) => x.prio > d.prio); if (i < 0) kolejka.push(d); else kolejka.splice(i, 0, d);
  dalej();
};
