// PIŁKA W TLE (2.2.0, PL8) — kod Web Workera: wzór piłki 4K liczy się poza wątkiem gry, start meczu na niego nie czeka.
// Budowany do tekstu przez scripts/pilki-rozgrywek/buduj_worker.mjs (ui/three/pilkaWorkerKod.ts); ten sam malarz co w wątku głównym.
import type { DnaPilki } from "./dna";
import type { BarwyPilki, WzorPilki } from "./katalog";
import { maMalarza, malujPilke, mapaSzwow } from "./malowanie";
import { indeksyTekstury } from "./wzory";

export type ZleceniePilki = { id: number; wzor: WzorPilki; b: BarwyPilki; w: number; h: number; dna?: DnaPilki; /** szerokość mapy szwów (0 — bez niej) */ szwy: number };
export type WynikPilki = { id: number; obraz: Uint8ClampedArray<ArrayBuffer>; szwy?: Uint8ClampedArray<ArrayBuffer> };
export function policzPilke(z: ZleceniePilki): WynikPilki {
  const obraz = new Uint8ClampedArray(z.w * z.h * 4), sz = z.szwy ? new Uint8Array(z.w * z.h) : undefined;
  malujPilke(z.wzor, z.b, z.w, z.h, obraz, maMalarza(z.wzor) ? null : indeksyTekstury(z.wzor, z.w, z.h), sz, z.dna);
  return { id: z.id, obraz, szwy: sz ? mapaSzwow(sz, z.w, z.h, z.szwy) : undefined };
}
const g = globalThis as unknown as { document?: unknown; window?: unknown; onmessage: unknown; postMessage: (m: WynikPilki, t: Transferable[]) => void; DZ_WATEK_PILKI?: boolean };
if (g.DZ_WATEK_PILKI) g.onmessage = (e: MessageEvent<ZleceniePilki>) => { const o = policzPilke(e.data); g.postMessage(o, o.szwy ? [o.obraz.buffer, o.szwy.buffer] : [o.obraz.buffer]); };
