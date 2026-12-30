// Rozmiar i wcięcia ekranu meczu. W pionie gra obraca cały obraz meczu o 90°, więc szerokość okna nic nie mówi — mierzymy sam element (offsetWidth nie zna obrotów),
// a wcięcia telefonu (aparat, pasek) przypisujemy do boków obróconego obrazu.
import { useLayoutEffect, useRef, useState } from "react";

export interface Rama { w: number; h: number; /** wcięcia ekranu [px] */ lewo: number; prawo: number; dol: number }
/** Wcięcia okna: góra, prawo, dół, lewo [px]. */
function wciecia(): [number, number, number, number] {
  const d = document.createElement("div"); d.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; document.body.append(d);
  const c = getComputedStyle(d), o = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map((x) => parseFloat(x) || 0) as [number, number, number, number]; d.remove(); return o;
}
export function uzyjRamy() {
  const ref = useRef<HTMLDivElement | null>(null), [r, setR] = useState<Rama>(() => ({ w: Math.max(innerWidth, innerHeight), h: Math.min(innerWidth, innerHeight), lewo: 0, prawo: 0, dol: 0 }));
  useLayoutEffect(() => {
    const e = ref.current; if (!e) return;
    const mierz = () => { const w = e.offsetWidth, h = e.offsetHeight; if (!w || !h) return; const [g, p, d, l] = wciecia(), obrocony = w > h && innerHeight > innerWidth; const n = { w, h, lewo: obrocony ? g : l, prawo: obrocony ? d : p, dol: obrocony ? l : d }; setR((s) => (s.w === n.w && s.h === n.h && s.lewo === n.lewo && s.prawo === n.prawo && s.dol === n.dol ? s : n)); };
    mierz(); const ob = new ResizeObserver(mierz); ob.observe(e); addEventListener("resize", mierz); return () => { ob.disconnect(); removeEventListener("resize", mierz); };
  }, []);
  return [ref, r] as const;
}
