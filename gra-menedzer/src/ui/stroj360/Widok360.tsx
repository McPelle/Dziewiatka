// Strój 360° — warstwa React nad sceną three.js (kawałek leniwy: importowany WYŁĄCZNIE przez import() z Stroj360.tsx).
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { Widok360, webgl360, type Komplet3D } from "./scena360";
import type { Api360 } from "./typy";

export interface PropsWidoku360 {
  komplet: Komplet3D; pelny: boolean;
  /** uchwyt sterowania (reset, kadry) — null przy odmontowaniu */ api?: (a: Api360 | null) => void;
  onStan?: (s: "gotowy" | "blad") => void; onDotyk?: () => void; /** opis ubioru z generatora (podpis pod chipami) */ onUbior?: (opis: string) => void;
  /** pojedyncze stuknięcie bez przeciągania (karta w profilu: otwiera okno 360°) */ onStukniecie?: () => void;
}

export function Widok360Scena({ komplet, pelny, api, onStan, onDotyk, onStukniecie, onUbior }: PropsWidoku360) {
  const host = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any -- na web: element DOM
  const widok = useRef<Widok360 | null>(null);
  const cb = useRef({ onStan, onDotyk, api, onStukniecie, onUbior }); cb.current = { onStan, onDotyk, api, onStukniecie, onUbior };
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (!el || typeof document === "undefined" || !webgl360()) { cb.current.onStan?.("blad"); return; }
    const w = new Widok360(el, { pelny });
    w.onDotyk = () => cb.current.onDotyk?.(); w.onUbior = (t) => cb.current.onUbior?.(t);
    w.onStukniecie = () => { const f = cb.current.onStukniecie; if (!f) return false; f(); return true; };
    w.onGotowy = (ok) => cb.current.onStan?.(ok ? "gotowy" : "blad");
    widok.current = w;
    cb.current.api?.({ reset: () => w.reset(), pokaz: (c) => w.pokaz(c), ustaw: (k, z) => w.ustaw(k, z), obroc: (d) => w.obroc(d), przybliz: (f) => w.przybliz(f), auto: (wl) => w.autoObrot(wl) });
    return () => { cb.current.api?.(null); widok.current = null; w.zniszcz(); };
  }, [pelny]);
  const klucz = JSON.stringify([komplet.stroj, komplet.tryb, komplet.pogoda, komplet.zawodnik?.id, komplet.osoba, komplet.poziom, komplet.rekaw, komplet.getry, komplet.odswiez, komplet.cywil]);
  useEffect(() => {
    const w = widok.current; if (!w) return;
    let zyje = true;
    void w.ustawKomplet(komplet).then((ok) => { if (zyje && !ok && widok.current === w) { /* nowszy komplet w drodze albo brak modelu */ } }, () => zyje && cb.current.onStan?.("blad"));
    return () => { zyje = false; };
  }, [klucz]); // eslint-disable-line react-hooks/exhaustive-deps
  return <View ref={host} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} />;
}
