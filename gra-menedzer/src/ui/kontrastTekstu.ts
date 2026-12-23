// 2.1.22 (sesja 2, przegląd ekranów G2-A): wybór czytelnego koloru napisu na tle barw klubu — kontrast WCAG 2.x AA
// (≥ 4,5:1 dla zwykłego tekstu, WCAG 2.2 SC 1.4.3). Czysty moduł — bez react-native, do testów.
import { kontrastKolorow } from "./naszywkiWektorowe";

/** Preferowany kolor, jeśli ma ≥ 4,5:1 na tle, inaczej biały albo ciemny — który czytelniejszy (Muzeum: żółty na czerwieni 3,30:1). */
export const naTle = (pref: string, tlo: string): string =>
  kontrastKolorow(pref, tlo) >= 4.5 ? pref : kontrastKolorow("#ffffff", tlo) >= kontrastKolorow("#0b0f17", tlo) ? "#ffffff" : "#0b0f17";
