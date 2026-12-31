// Obrazy 3D — przedmioty (trofea, medale, herby-odznaki) jako zwykła grafika (bez three.js w tym pliku: scena w leniwym
// kawałku przedmiot.ts). Pierwsze wejście: placeholder (emoji / herb 2D), w bezczynności jeden render na wspólnym rendererze
// offscreen, obraz do RAM i IndexedDB „dziewiatka-obrazy3d-przedmioty”. Każde następne (także po restarcie gry) — gotowy obraz.
// Auto-jakość: wyłączone bez WebGL, przy „3D: wyłączone” (dz_3d=0) i przy lekkiej grafice wybranej przez gracza albo przez
// auto-jakość na słabym urządzeniu (dz_lekka=1). iPhone bez wyboru gracza (lekka tylko domyślnie) — włączone: koszt to jeden
// krótki render na przedmiot, potem obraz z pamięci.
import { Platform } from "react-native";
import type * as Przedmiot from "./przedmiot";
import { Czekajacy, KolejkaBezczynnosci, dprObrazu, haszKlucza } from "./kolejka";
import { PamiecObrazow, obrazWidoczny } from "./pamiec";
import type { OpcjePrzedmiotu } from "./typyPrzedmiotu";
import { zarejestrujDiag } from "./diag";
import { webglDostepny } from "../leniwe/stroj3d";
export type { OpcjePrzedmiotu } from "./typyPrzedmiotu";

export const WERSJA_OBRAZU_PRZEDMIOTU = 2; // 2.1.17: nowy klucz — puste klatki zapisane przez wersję 1 nie wracają z pamięci
const pamiec = new PamiecObrazow("przedmioty", { ramKB: 6 * 1024, idbWpisy: 400 });
const kolejka = new KolejkaBezczynnosci("przedmiot");
let modul: Promise<typeof Przedmiot> | null = null;
const zaladuj = () => (modul ??= import("./przedmiot").catch((e) => { modul = null; throw e; }));
const wToku = new Map<string, Promise<string | null>>(), czekajacy = new Czekajacy();
const czasy: number[] = []; let porazki = 0;
zarejestrujDiag("przedmioty", () => ({ kolejka: kolejka.dlugosc, czasyMs: czasy.slice(-12), porazki }));

/** Czy pokazywać przedmioty jako obrazy 3D (auto-jakość, WebGL). */
export function przedmioty3dWlaczone(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  try {
    const l = window.localStorage;
    if (l?.getItem("dz_3d") === "0" || l?.getItem("dz_lekka") === "1") return false;
  } catch { /* */ }
  return porazki < 6 && webglDostepny();
}

/** Rozmiar obrazu w pikselach urządzenia: progi co 16 px (mniej wariantów w pamięci). */
export const pxPrzedmiotu = (css: number) => Math.max(48, Math.ceil((css * dprObrazu(3)) / 16) * 16);

export const kluczPrzedmiotu = (o: OpcjePrzedmiotu) => `q${WERSJA_OBRAZU_PRZEDMIOTU}-` + haszKlucza(JSON.stringify(o));

/** Gotowy obraz z RAM (synchronicznie — bez migania przy powrocie na ekran). */
export function obrazPrzedmiotuZPamieci(o: OpcjePrzedmiotu): string | null { return pamiec.zRam(kluczPrzedmiotu(o)); }

/** Obraz przedmiotu (adres blob:) albo null (brak WebGL / modelu / błąd — UI zostaje przy grafice 2D). */
export function obrazPrzedmiotu(o: OpcjePrzedmiotu, opc: { pilne?: boolean; /** czy ekran jeszcze czeka (2.3.0: po zamknięciu praca nie rusza) */ czeka?: () => boolean } = {}): Promise<string | null> {
  const k = kluczPrzedmiotu(o); czekajacy.dodaj(k, opc.czeka);
  const w = wToku.get(k); if (w) return w;
  const pr = (async () => {
    const z = await pamiec.czytaj(k); if (z && (await obrazWidoczny(z))) return z; // pusta klatka z pamięci → render od nowa
    return kolejka.dodaj(async () => {
      if (!czekajacy.potrzebny(k)) return null;
      const z2 = await pamiec.czytaj(k); if (z2 && (await obrazWidoczny(z2))) return z2;
      const m = await zaladuj();
      const wynik = await m.renderujPrzedmiot(o);
      if (!wynik) { porazki++; return null; }
      czasy.push(wynik.ms); if (czasy.length > 30) czasy.shift();
      return pamiec.zapisz(k, wynik.blob);
    }, { pilne: opc.pilne });
  })().catch(() => null).finally(() => { wToku.delete(k); czekajacy.koniec(k); });
  wToku.set(k, pr);
  return pr;
}
