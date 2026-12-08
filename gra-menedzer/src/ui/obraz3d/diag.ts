// Obrazy 3D — diagnostyka w przeglądarce: window.__dzObraz3d.stan() (renderer, pamięci obrazów, kolejki, czasy renderów).
// Używane przez scripts/obraz3d/pomiar.mjs (studio grafiki: czas renderu i pamięć na profilach iPhone / Pixel 7).
import { stanPamieci } from "./pamiec";

const zrodla = new Map<string, () => unknown>();
export function zarejestrujDiag(nazwa: string, f: () => unknown) {
  zrodla.set(nazwa, f);
  if (typeof window === "undefined") return;
  const w = window as unknown as { __dzObraz3d?: { stan: () => Record<string, unknown> } };
  w.__dzObraz3d ??= { stan: () => { const o: Record<string, unknown> = { pamiec: stanPamieci() }; for (const [n, g] of zrodla) { try { o[n] = g(); } catch { /* */ } } return o; } };
}
