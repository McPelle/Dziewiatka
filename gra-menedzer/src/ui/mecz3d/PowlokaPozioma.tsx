// Powłoka meczu — ZAWSZE POZIOMO (WSPOLNE_ZASADY §7 / D10, decyzja gracza 22.12):
//  • ekran poziomy → zwykły układ poziomy na całym ekranie,
//  • ekran pionowy (iPhone: Safari/PWA nie blokuje orientacji ze strony; Android przed blokadą) → cała scena i HUD w układzie
//    poziomym obróconym o 90° (gracz obraca telefon; działa także przy włączonej blokadzie obrotu); dotyk gałki przeliczany
//    do obróconego układu (`mapuj`), przyciski trafiane przez przeglądarkę poprawnie (test trafienia uwzględnia transformację),
//  • Android: pełny ekran + screen.orientation.lock('landscape') przy pierwszym dotknięciu (wymóg gestu), odblokowanie po meczu,
//  • bezpieczne marginesy: wycięcie ekranu / Dynamic Island po bokach, pasek home u dołu (strefy przekazywane HUD-owi),
//  • podpowiedź „Obróć telefon” tylko przy pierwszym meczu w pionie.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { orientacjaMenu, orientacjaMeczu } from "../apk/orientacja"; // wspólny moduł orientacji (sesja 3: APK + PWA)

export interface Strefy { l: number; r: number; t: number; b: number }
export interface UkladPoziomy {
  /** czy układ jest obrócony (ekran fizycznie pionowy) */ obrot: boolean;
  /** rozmiar układu poziomego [pt] */ W: number; H: number;
  /** współrzędne strony (pageX/pageY) → współrzędne układu poziomego */ mapuj: (px: number, py: number) => [number, number];
  /** bezpieczne marginesy w układzie poziomym [pt] */ strefy: Strefy;
}
const Kontekst = createContext<UkladPoziomy>({ obrot: false, W: 0, H: 0, mapuj: (x, y) => [x, y], strefy: { l: 0, r: 0, t: 0, b: 0 } });
export const useUkladPoziomy = () => useContext(Kontekst);

/** Marginesy iPhone'a w poziomie (pt): wycięcie/Dynamic Island po bokach, pasek home u dołu. Wartości Apple HIG dla modeli
 *  z Dynamic Island (safe area landscape: 59–62 pt po bokach, 21 pt u dołu). Na webie w poziomie bierzemy env(safe-area-inset-*). */
const STREFY_IPHONE_POZIOMO: Strefy = { l: 62, r: 62, t: 0, b: 21 };

function strefyCss(): Strefy {
  if (Platform.OS !== "web" || typeof document === "undefined") return { l: 0, r: 0, t: 0, b: 0 };
  const d = document.createElement("div"); d.style.cssText = "position:fixed;left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);top:env(safe-area-inset-top,0px);bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none";
  document.body.appendChild(d); const r = d.getBoundingClientRect(); const s = { l: r.left, r: innerWidth - r.right, t: r.top, b: innerHeight - r.bottom }; d.remove(); return s;
}
const jestIphone = () => typeof navigator !== "undefined" && /iPhone|iPad/.test(navigator.userAgent);

export function PowlokaPozioma({ children }: { children: ReactNode }) {
  const { width: sw, height: sh } = useWindowDimensions();
  const obrot = sh > sw; // pionowy ekran → układ poziomy obrócony o 90° zgodnie z ruchem wskazówek zegara
  const W = obrot ? sh : sw, H = obrot ? sw : sh;
  const [podpowiedz, setPodpowiedz] = useState(false);
  const [, obrocono] = useState(0); useEffect(() => { if (Platform.OS !== "web" || typeof window === "undefined") return; const f = () => { for (const t of [0, 300]) setTimeout(() => obrocono((x) => x + 1), t); }; window.addEventListener("orientationchange", f); return () => window.removeEventListener("orientationchange", f); }, []);
  const css = strefyCss();
  // obrót 90° CW: lewa krawędź układu = góra ekranu w pionie (wycięcie / Dynamic Island), prawa = dół (pasek home),
  // góra układu = prawy bok ekranu, dół układu = lewy bok ekranu
  const strefy: Strefy = obrot ? (jestIphone() ? { l: STREFY_IPHONE_POZIOMO.l, r: STREFY_IPHONE_POZIOMO.b + 12, t: 0, b: 12 } : { l: css.t, r: css.b, t: css.r, b: css.l })
    : { l: Math.max(css.l, jestIphone() ? 0 : 0), r: css.r, t: css.t, b: Math.max(css.b, 8) };
  // obrót 90° CW: punkt układu (lx, ly) → ekran (sw − ly, lx); odwrotnie: lx = py, ly = sw − px
  const mapuj = (px: number, py: number): [number, number] => (obrot ? [py, sw - px] : [px, py]);

  // APK (Capacitor) i zainstalowana PWA: blokada poziomu od razu (natywna wtyczka nie wymaga gestu); po meczu — z powrotem pion
  useEffect(() => { void orientacjaMeczu(); return () => { void orientacjaMenu(); }; }, []);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    // Android/Chrome: pełny ekran i blokada poziomu (wymaga gestu — pierwszy dotyk); iPhone: brak API — zostaje obrót układu
    const zablokuj = () => {
      const el = document.documentElement as HTMLElement & { requestFullscreen?: () => Promise<void> };
      const o = (screen as Screen & { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
      if (!jestIphone() && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().then(() => o?.lock?.("landscape")).catch(() => { /* przeglądarka odmówiła — zostaje obrót układu */ });
      else o?.lock?.("landscape")?.catch?.(() => undefined);
    };
    window.addEventListener("pointerdown", zablokuj, { once: true });
    try { if (obrot && !localStorage.getItem("dz_obroc_pokazane")) { setPodpowiedz(true); localStorage.setItem("dz_obroc_pokazane", "1"); setTimeout(() => setPodpowiedz(false), 3500); } } catch { /* bez localStorage */ }
    return () => {
      window.removeEventListener("pointerdown", zablokuj);
      const o = (screen as Screen & { orientation?: { unlock?: () => void } }).orientation; try { o?.unlock?.(); } catch { /* brak */ }
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  const styl = obrot
    ? { position: "absolute" as const, width: W, height: H, left: (sw - W) / 2, top: (sh - H) / 2, transform: [{ rotate: "90deg" }] }
    : { position: "absolute" as const, left: 0, top: 0, width: W, height: H };
  return (
    <Kontekst.Provider value={{ obrot, W, H, mapuj, strefy }}>
      <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, backgroundColor: "#000", overflow: "hidden" }}>
        <View style={styl} testID={obrot ? "mecz-obrocony" : "mecz-poziomo"}>
          {children}
          {podpowiedz ? (
            <View pointerEvents="none" style={{ position: "absolute", alignSelf: "center", top: H * 0.4, backgroundColor: "rgba(6,10,18,0.82)", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, letterSpacing: 0.5 }}>↻  Obróć telefon</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Kontekst.Provider>
  );
}
