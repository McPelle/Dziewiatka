// Podpowiedź do przycisku ZWÓD: trzy pierwsze proste użycia pokazują, co daje gałka, przytrzymanie i przesunięcie palca. Licznik jest w pamięci telefonu, więc podpowiedź nie wraca w każdym meczu, a kto sam odkrył przytrzymanie, już jej nie widzi.
const KLUCZ = "dz_zwod_podp", ILE = 3, TEKSTY = ["ZWÓD · GAŁKA W BOK, PRZED SIEBIE ALBO DO TYŁU ZMIENIA TRIK", "PRZYTRZYMAJ ZWÓD · TRUDNIEJSZY TRIK", "PRZESUŃ PALEC PO PRZYCISKU ZWÓD · POPISOWY TRIK W TĘ STRONĘ"];
/** `prosty` — zwykłe dotknięcie. Zwraca tekst na belkę albo null. */
export function podpowiedzZwodu(prosty: boolean): string | null {
  try { const n = Number(localStorage.getItem(KLUCZ) ?? 0); if (n >= ILE) return null; if (!prosty) { localStorage.setItem(KLUCZ, String(ILE)); return null; } localStorage.setItem(KLUCZ, String(n + 1)); return TEKSTY[n] ?? null; } catch { return null; }
}
