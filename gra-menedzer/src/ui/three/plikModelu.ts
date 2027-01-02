// Model postaci z pliku obok gry (public3d/ → na stronie 3d/, jak koń i klipy ruchu), a nie z tekstu w kodzie (2.4.0, JL1). Tekst modelu piłkarza i cywila leżał w pamięci strony dwa razy — jako kod i jako napis,
// razem 21 MB przez całą sesję — i trzeba go było zamieniać na bajty. Plik wczytuje się raz, a po zbudowaniu modelu znika z pamięci. Bez internetu działa jak dotąd: service worker pobiera pliki 3d/ przy instalacji.
import { PLIKI_MODELI } from "./zasoby/plikiModeli";

const zTekstu = (t: string): ArrayBuffer => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const czekaj = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));
/** Bajty modelu. Gdy pliku nie ma (gra z jednego pliku html, testy w Node), bierze ten sam model zapisany w kodzie. */
export async function bajtyModelu(ktory: keyof typeof PLIKI_MODELI): Promise<ArrayBuffer> {
  const { plik, bajty } = PLIKI_MODELI[ktory];
  if (typeof document !== "undefined" && typeof fetch === "function" && /^https?:/.test(document.baseURI)) for (let proba = 1; proba <= 3; proba++) {
    try { const r = await fetch(new URL(plik, document.baseURI).href); if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength === bajty) return b; } else if (r.status === 404) break; } catch { /* sieć na chwilę zniknęła */ }
    await czekaj(300 * proba);
  }
  return zTekstu(ktory === "pilkarz" ? (await import("./modelPilkarza")).PILKARZ_GLB : (await import("./zasoby/cywil")).CYWIL_GLB);
}
