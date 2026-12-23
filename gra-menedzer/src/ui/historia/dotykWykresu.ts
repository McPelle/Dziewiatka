// G2-E (sesja 2): podpowiedź po dotknięciu na wykresach SVG (przebieg sezonu, ryzyko nawrotu) — bez zależności. Dotknięcie
// albo przeciągnięcie palcem po wykresie wybiera najbliższy punkt; puszczenie zostawia podpowiedź do kolejnego dotknięcia
// poza punktem (drugie dotknięcie tego samego punktu chowa). Czytnik ekranu: etykieta wykresu pozostaje opisem całości.
import { useState } from "react";
import type { GestureResponderEvent } from "react-native";

/** Indeks punktu z położenia palca: `x0` — lewy margines rysunku, `szer` — szerokość rysunku, `n` — liczba punktów. */
export const punktZX = (x: number, x0: number, szer: number, n: number): number =>
  n <= 1 || szer <= 0 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((x - x0) / szer) * (n - 1))));

export function useDotykWykresu(n: number, x0: number, szer: () => number) {
  const [idx, setIdx] = useState<number | null>(null);
  const z = (e: GestureResponderEvent) => setIdx(punktZX(e.nativeEvent.locationX, x0, szer(), n));
  return {
    idx,
    schowaj: () => setIdx(null),
    uchwyt: {
      onStartShouldSetResponder: () => n > 0, onMoveShouldSetResponder: () => n > 0,
      onResponderGrant: (e: GestureResponderEvent) => { const i = punktZX(e.nativeEvent.locationX, x0, szer(), n); setIdx((p) => (p === i ? null : i)); },
      onResponderMove: z,
      onResponderTerminationRequest: () => true,
    },
  };
}

/** Położenie podpowiedzi (lewy górny róg) tak, by nie zasłaniała punktu (x, y): nad nim, gdy brak miejsca — pod nim,
 *  a na niskim wykresie — obok (po stronie, gdzie się mieści). `w`×`h` — wymiary podpowiedzi, `od` — odstęp od środka punktu. */
export function polozeniePodpowiedzi(x: number, y: number, szer: number, H: number, w: number, h = 26, od = 9): { top: number; left: number } {
  const srodek = Math.max(0, Math.min(szer - w, x - w / 2));
  for (const o of [od, 6]) { // 6 — tuż przy kole punktu (r 5,5), gdy pełny odstęp nie mieści się ani nad, ani pod
    if (y - o - h >= 0) return { top: y - o - h, left: srodek };
    if (y + o + h <= H) return { top: y + o, left: srodek };
  }
  const top = Math.max(0, Math.min(H - h, y - h / 2));
  return { top, left: x + od + w <= szer ? x + od : Math.max(0, x - od - w) };
}
