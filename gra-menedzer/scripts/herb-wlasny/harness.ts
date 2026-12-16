// Strona testowa (Playwright): PRAWDZIWA ścieżka przeglądarki — Blob pliku → wczytajPlik (dekoder przeglądarki) →
// Web Worker z silnikiem → wynik → zapis WebP/PNG. Zwraca czasy i alfę wyniku (porównanie z Node w przegladarka.mjs).
import { herbDoZapisu, obrazDoUri, uruchomObrobke, wczytajPlik } from "../../src/engine/herbWlasny/praca";

declare global { interface Window { herbTest: (url: string) => Promise<unknown> } }
window.herbTest = async (url: string) => {
  const blob = await (await fetch(url)).blob(); // pliki zestawu podaje trasa Playwright (bez sieci)
  const t0 = performance.now();
  const { obraz, wymiary } = await wczytajPlik(blob);
  const t1 = performance.now();
  const ob = await uruchomObrobke(obraz);
  const t2 = performance.now();
  const etapy: string[] = [];
  const w = await ob.przetworz({}, (e) => { if (etapy[etapy.length - 1] !== e) etapy.push(e); });
  const t3 = performance.now();
  const zapis = herbDoZapisu(w.obraz);
  const t4 = performance.now();
  // poprawka ręczna (pędzel) — worker pamięta tło, liczy tylko krawędź i kadr
  const w2 = await ob.przetworz({ pedzel: [{ x: 0.02, y: 0.02, r: 0.03, usun: true }] });
  const t5 = performance.now();
  ob.zakoncz();
  return {
    worker: ob.worker, wymiary, roboczy: [ob.w, ob.h], metoda: w.metoda, etapy,
    ms: { dekodowanie: t1 - t0, start: t2 - t1, obrobka: t3 - t2, zapis: t4 - t3, razem: t4 - t0, poprawka: t5 - t4 },
    czasySilnika: w.czasy, zapisKB: Math.round(zapis.length * 0.75 / 1024), format: zapis.slice(5, zapis.indexOf(";")),
    wynik: obrazDoUri(w.obraz), dodatkowo: w2.obraz.w,
  };
};
