// Wątek roboczy piłki 4K (2.2.0, PL8): zlecenia wzoru, wynik wraca bez kopiowania; po 20 s bez zleceń wątek się zamyka.
import type { WynikPilki, ZleceniePilki } from "../../engine/pilkaRozgrywek/pracaWTle";
import { KOD_WORKERA_PILKI } from "./pilkaWorkerKod";

let watek: Worker | null | undefined, nr = 0, koniec: ReturnType<typeof setTimeout> | undefined;
const czeka = new Map<number, (w: WynikPilki | null) => void>();
const oddajWszystkim = () => { const f = [...czeka.values()]; czeka.clear(); f.forEach((x) => x(null)); };
function uruchom(): Worker | null {
  if (watek !== undefined) return watek;
  try {
    if (typeof Worker === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) return (watek = null);
    const u = URL.createObjectURL(new Blob([KOD_WORKERA_PILKI], { type: "text/javascript" })), w = new Worker(u);
    w.onmessage = (e: MessageEvent<WynikPilki>) => { const f = czeka.get(e.data.id); czeka.delete(e.data.id); f?.(e.data); if (!czeka.size) koniec = setTimeout(() => { w.terminate(); URL.revokeObjectURL(u); watek = undefined; }, 20000); };
    w.onerror = () => { w.terminate(); URL.revokeObjectURL(u); watek = null; oddajWszystkim(); };
    return (watek = w);
  } catch { return (watek = null); }
}
/** Wzór piłki policzony w tle; null — przeglądarka bez wątków roboczych (rysuje wątek główny). */
export function pilkaWTle(z: Omit<ZleceniePilki, "id">): Promise<WynikPilki | null> {
  const w = uruchom(); if (!w) return Promise.resolve(null);
  clearTimeout(koniec); const id = ++nr; return new Promise((ok) => { czeka.set(id, ok); try { w.postMessage({ ...z, id }); } catch { czeka.delete(id); ok(null); } });
}
