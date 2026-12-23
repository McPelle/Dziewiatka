// Most aplikacji Android (APK z Capacitora — scripts/apk/) — sesja 3, obszar APK.
// Bez zależności npm: Capacitor wstrzykuje do WebView obiekt window.Capacitor z wtyczkami zainstalowanymi w powłoce APK
// (tu: @capacitor/screen-orientation). W przeglądarce / PWA — Screen Orientation API (działa w trybie pełnoekranowym zainstalowanej PWA),
// a gdy nic nie jest dostępne — po cichu nic (gra działa jak dziś).
// Użycie (mecz — właściciel Mecz3D podpina przy scaleniu): na starcie meczu `await orientacjaMeczu()`, po meczu `await orientacjaMenu()`.
type Wtyczka = { lock(o: { orientation: string }): Promise<void>; unlock?(): Promise<void> };
type Cap = { isNativePlatform?: () => boolean; Plugins?: { ScreenOrientation?: Wtyczka } };
const cap = (): Cap | undefined => (typeof window !== "undefined" ? (window as unknown as { Capacitor?: Cap }).Capacitor : undefined);

/** Czy gra działa w aplikacji Android (APK), a nie w przeglądarce. */
export function wAplikacji(): boolean { try { return !!cap()?.isNativePlatform?.(); } catch { return false; } }

async function zablokuj(o: "landscape" | "portrait"): Promise<boolean> {
  const w = cap()?.Plugins?.ScreenOrientation;
  if (wAplikacji() && w) { try { await w.lock({ orientation: o }); return true; } catch { /* dalej — API przeglądarki */ } }
  try { const so = (typeof screen !== "undefined" ? (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }) : undefined); if (so?.lock) { await so.lock(o); return true; } } catch { /* brak pełnego ekranu / brak wsparcia */ }
  return false;
}
/** Mecz: obrót do poziomu (APK — wtyczka natywna; PWA — Screen Orientation API, jeśli dostępne). */
export const orientacjaMeczu = () => zablokuj("landscape");
/** Poza meczem: z powrotem pion (app.json: "orientation": "portrait"). */
export const orientacjaMenu = () => zablokuj("portrait");
