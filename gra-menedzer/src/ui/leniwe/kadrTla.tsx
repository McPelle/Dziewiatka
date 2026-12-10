// Zapamiętany kadr sceny 3D tła menu (łatka 1.6.1): stadion 3D włącza się chwilę po pokazaniu menu (osobny kawałek JS,
// budowa sceny), więc menu od razu pokazuje ostatnią klatkę tej sceny z poprzedniego uruchomienia — a żywe 3D płynnie
// przechodzi z niej, bez mignięcia rysunkiem 2D. Pierwsze uruchomienie (brak kadru) — rysunek 2D jak dotąd.
// Ten plik jest w paczce startowej: bez three.js, tylko localStorage i <Image>.
import { Image, View } from "react-native";
import { TloStadion } from "../TloStadion";

export const KLUCZ_KADRU_MENU = "dz_kadr_menu";

export function odczytajKadr(klucz = KLUCZ_KADRU_MENU): string | null {
  try { const v = typeof window !== "undefined" ? window.localStorage?.getItem(klucz) : null; return v && v.startsWith("data:image/") ? v : null; } catch { return null; }
}

/** Zapis klatki z płótna WebGL (wołać zaraz po renderer.render — bez preserveDrawingBuffer bufor jest jeszcze ważny). */
export function zapiszKadr(zrodlo: HTMLCanvasElement, klucz = KLUCZ_KADRU_MENU): void {
  try {
    const w = Math.min(540, zrodlo.width), h = Math.round(zrodlo.height * (w / Math.max(1, zrodlo.width)));
    if (!w || !h) return;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); if (!g) return;
    g.drawImage(zrodlo, 0, 0, w, h);
    const url = cv.toDataURL("image/jpeg", 0.72);
    if (url.length > 20000 && url.length < 400000) window.localStorage?.setItem(klucz, url); // pusta (czarna) klatka jest bardzo mała — nie zapisuj
  } catch { /* brak miejsca lub tryb prywatny — zostaje rysunek 2D */ }
}

/** Zastępcze tło menu: zapamiętany kadr sceny 3D albo (pierwsze uruchomienie) rysunek 2D. */
export function TloMenuZKadru({ klucz = KLUCZ_KADRU_MENU }: { klucz?: string }) {
  const k = odczytajKadr(klucz);
  if (!k) return <TloStadion />;
  return <View style={{ flex: 1, width: "100%", height: "100%", backgroundColor: "#05080e" }}><Image source={{ uri: k }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /></View>;
}
