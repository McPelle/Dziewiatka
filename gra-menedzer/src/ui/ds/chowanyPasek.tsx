// Chowany dolny pasek zakładek (prośby gracza #952, #960–966; paczka 6 „Interfejs”) — jak w aplikacjach iOS/Android:
// przewijanie treści w dół chowa pasek (więcej miejsca na listę), lekkie przewinięcie w górę albo dojście do góry — pokazuje.
//
// Płynność (zasady ds/ruch): animowany jest WYŁĄCZNIE transform paska (kompozytor GPU), bez animowania układu. Układ zmienia się
// najwyżej raz na przełączenie i zawsze w miejscu zasłoniętym przez pasek:
//   • chowanie: treść od razu sięga do dołu (pod paskiem), potem pasek zjeżdża i ją odsłania;
//   • pokazywanie: pasek wjeżdża NA treść, a rezerwa miejsca pod nim wraca dopiero po zakończeniu ruchu.
// Bezpieczne obszary: schowany pasek wyjeżdża także poza strefę paska „home” iPhone’a / gestów Androida
// (translateY o 100% + env(safe-area-inset-bottom)). „Ogranicz ruch” w systemie → przełączenie bez animacji.
// Zabezpieczenia przed migotaniem: histereza (28 px w dół / 18 px w górę), pasek chowa się tylko, gdy lista ma zapas przewijania
// większy niż sam pasek (inaczej po schowaniu zniknęłoby przewijanie i pasek wracałby w pętli), blokada 320 ms po przełączeniu
// (zdarzenia przewijania od zmiany wysokości okna nie liczą się jako gest), odbicie gumki iOS na końcu listy jest ignorowane.
// Słucha przewijania KAŻDEGO elementu w obszarze treści (capture na dokumencie — zakładki, podstrony „Więcej”, listy w kartach);
// okna (Modal — portal poza obszarem) i przewijanie poziome (rzędy chipów, karuzele) pasek ignoruje.
// Liczy się TYLKO przewijanie od gracza (palec przesuwający listę, kółko myszy, klawisze, inercja do 1,5 s po geście) —
// przewijanie programowe (lista meczów sama przewija do „TERAZ”, scrollIntoView, przywracanie pozycji) nie chowa paska.
// Po zmianie zakładki 700 ms spokoju (nowy ekran często sam się ustawia).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { RUCH, WEB } from "./tokeny";
import { ograniczRuch } from "./ruch";
import { web } from "../styl";

/** Zdarzenie okna, które pokazuje schowany pasek. */
export const ZDARZENIE_POKAZ_PASEK = "dz-pokaz-pasek";
/** Pokazuje schowany dolny pasek (np. przed wskazaniem zakładki w samouczku). */
export function pokazPasekDolny(): void { if (WEB && typeof window !== "undefined") window.dispatchEvent(new Event(ZDARZENIE_POKAZ_PASEK)); }

/** Progi gestu (px) — wspólne dla testów (scripts/przewijanie) i komponentu. */
export const PROGI_PASKA = { ukryj: 28, pokaz: 18, gora: 24, blokadaMs: 320, zapasNadPasek: 96, gestMs: 1500, nowaZakladkaMs: 700 } as const;

interface KontekstPaska { schowany: boolean; pokaz: () => void; ukryj: () => void; }
const Kontekst = createContext<KontekstPaska>({ schowany: false, pokaz: () => {}, ukryj: () => {} });
/** Stan chowanego paska dla ekranów (np. przycisk „do góry” albo pływająca akcja, która ma podjechać, gdy pasek znika). */
export const useChowanyPasek = (): KontekstPaska => useContext(Kontekst);

/** Czysta logika gestu — osobno, żeby dało się ją testować bez przeglądarki. */
export interface StanGestu { suma: number; blokadaDo: number }
export function decyzjaGestu(g: StanGestu, o: { y: number; dy: number; zapas: number; wysPaska: number; schowany: boolean; teraz: number }): "ukryj" | "pokaz" | null {
  if (o.teraz < g.blokadaDo || !o.dy) return null;
  if (o.y <= PROGI_PASKA.gora) { g.suma = 0; return o.schowany ? "pokaz" : null; }
  if (o.y >= o.zapas - 4) { g.suma = 0; return null; } // koniec listy i odbicie gumki iOS — bez zmian
  if ((o.dy > 0 && g.suma < 0) || (o.dy < 0 && g.suma > 0)) g.suma = 0; // zmiana kierunku zeruje histerezę
  g.suma += o.dy;
  if (!o.schowany && g.suma > PROGI_PASKA.ukryj && o.zapas > o.wysPaska + PROGI_PASKA.zapasNadPasek) { g.suma = 0; return "ukryj"; }
  if (o.schowany && g.suma < -PROGI_PASKA.pokaz) { g.suma = 0; return "pokaz"; }
  return null;
}

/** Obszar treści + dolny pasek, który chowa się przy przewijaniu w dół. `klucz` (np. zakładka) — zmiana pokazuje pasek. */
export function ObszarZChowanymPaskiem({ children, pasek, klucz, wlaczony = true }: { children: ReactNode; pasek: ReactNode; klucz?: string; wlaczony?: boolean }) {
  const [schowany, setSchowany] = useState(false);
  const [rezerwa, setRezerwa] = useState(true); // miejsce pod paskiem w układzie (false: treść sięga do dołu ekranu)
  const [wys, setWys] = useState(64);
  const obszar = useRef<ComponentRef<typeof View> | null>(null);
  const stan = useRef({ schowany: false, wys: 64, gest: { suma: 0, blokadaDo: 0 } as StanGestu, czas: 0 as ReturnType<typeof setTimeout> | 0 });
  const aktywny = WEB && wlaczony;

  const ustaw = useCallback((s: boolean) => {
    const r = stan.current;
    if (r.schowany === s) return;
    r.schowany = s; r.gest.suma = 0; r.gest.blokadaDo = (typeof performance !== "undefined" ? performance.now() : Date.now()) + PROGI_PASKA.blokadaMs;
    if (r.czas) { clearTimeout(r.czas); r.czas = 0; }
    setSchowany(s);
    if (s) setRezerwa(false); // treść od razu pod paskiem — pasek zjeżdża i ją odsłania
    else if (ograniczRuch()) setRezerwa(true);
    else r.czas = setTimeout(() => { r.czas = 0; setRezerwa(true); }, RUCH.sredni + 20); // rezerwa po wjeździe paska
  }, []);
  const pokaz = useCallback(() => ustaw(false), [ustaw]);
  const ukryj = useCallback(() => ustaw(true), [ustaw]);

  useEffect(() => { pokaz(); stan.current.gest.suma = 0; stan.current.gest.blokadaDo = Math.max(stan.current.gest.blokadaDo, (typeof performance !== "undefined" ? performance.now() : Date.now()) + PROGI_PASKA.nowaZakladkaMs); }, [klucz, pokaz]);
  useEffect(() => { if (!aktywny) pokaz(); }, [aktywny, pokaz]);
  // „pokaż pasek” z zewnątrz (samouczek wskazujący zakładki, testy i studio grafiki): window.dispatchEvent(new Event(ZDARZENIE_POKAZ_PASEK))
  useEffect(() => {
    if (!WEB || typeof window === "undefined") return;
    window.addEventListener(ZDARZENIE_POKAZ_PASEK, pokaz);
    return () => window.removeEventListener(ZDARZENIE_POKAZ_PASEK, pokaz);
  }, [pokaz]);
  useEffect(() => () => { if (stan.current.czas) clearTimeout(stan.current.czas); }, []);

  useEffect(() => {
    if (!aktywny || typeof document === "undefined") return;
    const ostatnie = new WeakMap<object, number>();
    // gest gracza: palec w ruchu (touchmove, nie samo stuknięcie), kółko, klawisze przewijania, przeciąganie wciśniętą myszą
    let palec = false, gestDo = 0;
    const gest = () => { gestDo = performance.now() + PROGI_PASKA.gestMs; };
    const dotyk = (e: Event) => { palec = e.type === "touchmove" ? true : e.type === "touchstart" ? palec : false; if (e.type !== "touchstart") gest(); };
    const klawisz = (e: KeyboardEvent) => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) gest(); };
    const mysz = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.buttons) gest(); };
    const wejscia: [string, EventListener][] = [["touchstart", dotyk], ["touchmove", dotyk], ["touchend", dotyk], ["touchcancel", dotyk], ["wheel", gest], ["keydown", klawisz as EventListener], ["pointermove", mysz as EventListener]];
    for (const [n, f] of wejscia) document.addEventListener(n, f, { capture: true, passive: true });
    const naPrzewiniecie = (e: Event) => {
      if (!palec && performance.now() > gestDo) { const c = (e.target === document ? document.scrollingElement : e.target) as HTMLElement | null; if (c && typeof c.scrollTop === "number") ostatnie.set(c, c.scrollTop); return; } // przewijanie programowe — tylko nowy punkt odniesienia
      const kor = obszar.current as unknown as HTMLElement | null;
      const cel = (e.target === document ? document.scrollingElement : e.target) as HTMLElement | null;
      if (!kor || !cel || typeof cel.scrollTop !== "number" || !kor.contains(cel)) return;
      const y = cel.scrollTop, pop = ostatnie.get(cel);
      ostatnie.set(cel, y);
      if (pop === undefined) return; // pierwsze zdarzenie elementu — tylko punkt odniesienia
      const r = stan.current;
      const d = decyzjaGestu(r.gest, { y, dy: y - pop, zapas: cel.scrollHeight - cel.clientHeight, wysPaska: r.wys, schowany: r.schowany, teraz: performance.now() });
      if (d) ustaw(d === "ukryj");
    };
    document.addEventListener("scroll", naPrzewiniecie, { capture: true, passive: true });
    return () => { document.removeEventListener("scroll", naPrzewiniecie, { capture: true }); for (const [n, f] of wejscia) document.removeEventListener(n, f, { capture: true }); };
  }, [aktywny, ustaw]);

  const kontekst = useMemo(() => ({ schowany, pokaz, ukryj }), [schowany, pokaz, ukryj]);
  const naUklad = (e: LayoutChangeEvent) => { const h = Math.round(e.nativeEvent.layout.height); if (h > 0 && Math.abs(h - stan.current.wys) > 1) { stan.current.wys = h; setWys(h); } };

  if (!aktywny) {
    return <Kontekst.Provider value={kontekst}><View style={{ flex: 1 }}>{children}</View>{pasek}</Kontekst.Provider>;
  }
  const ruch = ograniczRuch() ? "none" : `transform ${schowany ? RUCH.szybki + 40 : RUCH.sredni}ms ${schowany ? RUCH.wyjscie : RUCH.wejscie}`;
  return (
    <Kontekst.Provider value={kontekst}>
      <View style={{ flex: 1, minHeight: 0 }}>
        <View ref={obszar} style={{ flex: 1, minHeight: 0, marginBottom: rezerwa ? wys : 0 }}>{children}</View>
        <View onLayout={naUklad} pointerEvents={schowany ? "none" : "auto"} accessibilityElementsHidden={schowany} importantForAccessibility={schowany ? "no-hide-descendants" : "auto"}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20,
            // tylko web: transform z calc/env (pasek wyjeżdża też poza strefę „home”), przejście na kompozytorze
            ...web({ transform: schowany ? "translateY(calc(100% + env(safe-area-inset-bottom, 0px) + 4px))" : "translateY(0)", transition: ruch, willChange: "transform" }) }}>
          {pasek}
        </View>
      </View>
    </Kontekst.Provider>
  );
}
