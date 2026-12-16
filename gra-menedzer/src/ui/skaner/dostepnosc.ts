// Skaner twarzy — czy działa na tej platformie (mały moduł bez detektora, do paczki startowej).
/** Przeglądarka z WebAssembly i rozpakowywaniem gzip. W aplikacji natywnej (React Native bez DOM) — false: przycisk ukryty. */
export function skanerDostepny(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return typeof WebAssembly === "object" && typeof w.DecompressionStream === "function" && typeof w.Blob === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function";
}
