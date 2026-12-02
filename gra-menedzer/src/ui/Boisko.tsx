// Boisko jako grafika (render z Blendera, lekka perspektywa) + przeliczanie pozycji na boisku na punkt obrazu (homografia).
import type { ReactNode } from "react";
import { Image, View } from "react-native";
import { BOISKO_OBRAZ, BOISKO_PROPORCJA, BOISKO_ROGI } from "./zasoby/boisko";
import { web } from "./styl";

// Homografia kwadrat jednostkowy → czworokąt (Heckbert): (0,0)=lewy-górny róg pola, (1,1)=prawy-dolny.
const [LD, PD, PG, LG] = BOISKO_ROGI;
const H = (() => {
  const [x0, y0] = LG, [x1, y1] = PG, [x2, y2] = PD, [x3, y3] = LD;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
  return { a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0, d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0, g, h };
})();
/** Pozycja na polu gry (x, y w % — y=0 bramka rywala u góry) → ułamki obrazu boiska (0..1). */
export function naObraz(x: number, y: number): { x: number; y: number } {
  const u = x / 100, v = y / 100, w = H.g * u + H.h * v + 1;
  return { x: (H.a * u + H.b * v + H.c) / w, y: (H.d * u + H.e * v + H.f) / w };
}
/** Skala perspektywy (dalej = mniejsze karty). */
export const skalaPerspektywy = (y: number) => 0.84 + 0.16 * (y / 100);
export { BOISKO_PROPORCJA };

/** Prostokąt boiska z grafiką; dzieci pozycjonowane absolutnie (użyj naObraz). */
export function BoiskoGrafika({ szer, children, zaokr = 14 }: { szer: number; children?: ReactNode; zaokr?: number }) {
  const wys = szer / BOISKO_PROPORCJA;
  return (
    <View style={{ width: szer, height: wys, borderRadius: zaokr, overflow: "hidden", backgroundColor: "#0b2a14", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", ...web({ boxShadow: "0 18px 40px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(0,0,0,0.4)" }) }}>
      <Image source={{ uri: BOISKO_OBRAZ }} style={{ position: "absolute", left: 0, top: 0, width: szer, height: wys }} resizeMode="stretch" />
      {children}
    </View>
  );
}
