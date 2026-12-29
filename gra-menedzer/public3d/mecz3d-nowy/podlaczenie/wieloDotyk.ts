// Wielodotyk dla gałki i przycisków meczu: każdy palec ma swój element (zdarzenia wskaźnika z przechwyceniem), więc można biec gałką
// i jednocześnie podawać, strzelać, trzymać pressing. System „responder” React Native obsługuje tylko jeden element naraz.
import { useCallback, useEffect, useRef } from "react";

type Zd = { nativeEvent: { pageX: number; pageY: number } };
type Obsluga = { start: (e: Zd) => void; ruch?: (e: Zd) => void; koniec: (e: Zd) => void; czynny?: boolean };
/** Zwraca `ref` elementu; obsługa zawsze z ostatniego rysowania. */
export function useWieloDotyk(o: Obsluga): (el: unknown) => void {
  const h = useRef(o), id = useRef<number | null>(null), odepnij = useRef<(() => void) | null>(null); h.current = o;
  // element znika z ekranu (powtórka, zmiana zestawu przycisków) z palcem na nim: puść, żeby zawodnik nie biegł sam dalej
  useEffect(() => () => { if (id.current !== null) { id.current = null; h.current.koniec({ nativeEvent: { pageX: 0, pageY: 0 } }); } }, []);
  return useCallback((w: unknown) => {
    odepnij.current?.(); odepnij.current = null; const el = w as HTMLElement | null; if (!el || typeof el.addEventListener !== "function") return;
    const z = (e: PointerEvent): Zd => ({ nativeEvent: { pageX: e.pageX, pageY: e.pageY } });
    const dol = (e: PointerEvent) => { if (id.current !== null || h.current.czynny === false || (e.pointerType === "mouse" && e.button !== 0)) return; id.current = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* palec już puszczony */ } e.preventDefault(); h.current.start(z(e)); };
    const ruch = (e: PointerEvent) => { if (e.pointerId !== id.current) return; e.preventDefault(); h.current.ruch?.(z(e)); };
    const gora = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = null; h.current.koniec(z(e)); };
    el.style.touchAction = "none"; el.style.userSelect = "none"; el.style.setProperty("-webkit-user-select", "none"); el.style.setProperty("-webkit-touch-callout", "none");
    const L: [string, (e: PointerEvent) => void][] = [["pointerdown", dol], ["pointermove", ruch], ["pointerup", gora], ["pointercancel", gora], ["lostpointercapture", gora]]; for (const [n, f] of L) el.addEventListener(n, f as EventListener, { passive: false });
    odepnij.current = () => { for (const [n, f] of L) el.removeEventListener(n, f as EventListener); }; // numer palca zostaje: Animated.View podpina ref po każdym odświeżeniu
  }, []);
}
