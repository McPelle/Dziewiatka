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
