// Stan modułu przepisów transferowych (zapis gry: s.przepisyTr).
export interface WpisPlatformy { a: string; z: string; kw: number; st: "zawodnik" | "pozyskujacy" | "zwalniajacy"; s: number }
export interface StanPrzepisowTr {
  kw?: string;                      // ostatnia przetworzona kolejka (sezon|kolejka)
  zal: Record<string, number>;      // kluby AI: kolejki z rzędu bez wypłat (art. 14bis)
  plat: WpisPlatformy[];            // FIFA Agent Platform: wpisy wynagrodzeń agentów (ostatnie 200)
  presja?: string;                  // 2.1.20 (P78): okno, w którym zarząd klubu menedżera zażądał sprzedaży (sezon|okno)
  ch?: { z: string; od: string; kw: number; rek: number; sol: number; s: number }[]; // 2.1.19 (P70): FIFA Clearing House — rozliczenia szkoleniowe
}
export const stanPT = (s: { przepisyTr?: StanPrzepisowTr }): StanPrzepisowTr => (s.przepisyTr ??= { zal: {}, plat: [] });
