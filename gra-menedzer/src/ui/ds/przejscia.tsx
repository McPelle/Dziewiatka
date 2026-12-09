// System przejść między ekranami „Dziewiątka” — jeden język ruchu dla całej gry:
//  • KURTYNA (przejście ekranów: menu → nowa kariera / wczytaj / szybki mecz, wejście do kariery, powrót do menu): ukośny
//    panel w barwach klubu (albo granat i złoto gry poza karierą) z paskami na krawędzi natarcia przeciera ekran, na środku herb
//    klubu (albo tarcza gry) z podpisem; nowy ekran montuje się POD zasłoną, potem panel zjeżdża dalej i odsłania go;
//  • BELKA ZAKŁADEK (zmiana zakładki w karierze): ta sama ukośna belka z paskami barw, treść wjeżdża z kierunku zakładki.
// Wydajność (iPhone bez zacięć): tylko transform/opacity przez Web Animations API (kompozytor GPU — ruch trwa, nawet gdy
// wątek JS montuje ciężki ekran), warstwy statyczne malowane raz, zero animowania układu, brak pętli w JS.
// Dostępność: „ogranicz ruch” (prefers-reduced-motion) → zamiast przecierania krótkie przenikanie bez przesunięć, a zakładki
// bez animacji. Bez Web Animations (stare przeglądarki) albo poza webem akcja wykonuje się od razu.
// Studio: scripts/studio-grafiki/generatory/przejscia.mjs (taśmy klatek + pomiar płynności na profilach iPhone/Pixel 7).
import { createElement, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { PanResponder, View } from "react-native";
import { ograniczRuch } from "./ruch";
import { WEB } from "./tokeny";

/** Wygląd kurtyny: barwy (tło panelu, akcent paska, drugi akcent), znak na środku i podpis pod nim. */
export interface MotywPrzejscia {
  tlo: string;
  akcent: string;
  akcent2?: string;
  /** surowe barwy klubu — pasy na panelu jak na szaliku */
  barwy?: [string, string];
  /** herb klubu / tarcza gry (element React) */
  znak?: ReactNode;
  /** podpis pod znakiem (nazwa klubu, „Nowa kariera”…) */
  podpis?: string;
  /** 1 — przecieranie w prawo (dalej), -1 — w lewo (wstecz) */
  kierunek?: 1 | -1;
  /** adres obrazu znaku (herbu) — wczytywany i dekodowany PRZED startem kurtyny (maks. CZAS_KURTYNY.wczytanieZnaku ms),
   *  żeby herb był widoczny już na pierwszej kurtynie, a nie dochodził na końcu */
  obraz?: string | null;
}

/** Barwy gry poza karierą (granat + złoto). */
export const MOTYW_GRY: MotywPrzejscia = { tlo: "#0d1a2b", akcent: "#ffce47", akcent2: "#f4f7fb", barwy: ["#17324d", "#070c14"] };

/** Czasy (ms) i krzywe kurtyny — wspólne dla gry i studia. */
export const CZAS_KURTYNY = { zakryj: 300, przytrzymaj: 160, odkryj: 380, przenikanie: 140, zakladka: 360, wczytanieZnaku: 350 } as const;

/** Wczytanie i zdekodowanie obrazu (pamięć podręczna przeglądarki) z limitem czasu — nigdy nie blokuje dłużej niż `maks`. */
const gotoweObrazy = new Set<string>();
export function wczytajObraz(uri: string | null | undefined, maks: number = CZAS_KURTYNY.wczytanieZnaku): Promise<void> {
  if (!uri || !WEB || typeof Image === "undefined" || gotoweObrazy.has(uri)) return Promise.resolve();
  const img = new Image(); img.decoding = "async"; img.src = uri;
  const gotowy = (img.decode ? img.decode() : new Promise<void>((r, e) => { img.onload = () => r(); img.onerror = e; })).then(() => { gotoweObrazy.add(uri); }, () => undefined);
  return Promise.race([gotowy, new Promise<void>((r) => setTimeout(r, maks))]);
}
const KRZ_ZAKRYJ = "cubic-bezier(0.65, 0, 0.35, 1)";
const KRZ_ODKRYJ = "cubic-bezier(0.22, 0.8, 0.2, 1)";
const SKOS = "skewX(-12deg)";

interface Zlecenie { id: number; akcja: () => void; m: MotywPrzejscia }
let sluchacz: ((z: Zlecenie) => void) | null = null;
let trwa = false;
let licznik = 0;

const mozeAnimowac = (): boolean =>
  WEB && typeof document !== "undefined" && !document.hidden && typeof (HTMLElement.prototype as { animate?: unknown }).animate === "function";

/** Zmiana ekranu za kurtyną. `akcja` (np. setEkran) wykonuje się, gdy ekran jest zakryty; bez kurtyny — od razu.
 *  Podczas trwającego przejścia kolejna akcja wykonuje się natychmiast (pod zasłoną), bez drugiej kurtyny. */
export function przejdz(akcja: () => void, motyw?: Partial<MotywPrzejscia>): void {
  if (!sluchacz || trwa || !mozeAnimowac()) { akcja(); return; }
  trwa = true;
  sluchacz({ id: ++licznik, akcja, m: { ...MOTYW_GRY, ...motyw } });
}

const dwieKlatki = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const czekaj = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Koniec animacji z zabezpieczeniem (karta w tle, przerwana animacja) — nigdy nie zostawia zasłoniętego ekranu. */
const koniec = (a: Animation | undefined, zapas: number) => Promise.race([a?.finished.then(() => undefined, () => undefined) ?? Promise.resolve(), czekaj(zapas)]);

/** Warstwa kurtyny — montowana RAZ na szczycie aplikacji (App.tsx), nad wszystkimi ekranami. */
export function KurtynaPrzejsc() {
  const [z, setZ] = useState<Zlecenie | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const znak = useRef<HTMLDivElement | null>(null);
  const cala = useRef<HTMLDivElement | null>(null);
  useEffect(() => { sluchacz = setZ; return () => { sluchacz = null; trwa = false; }; }, []);
  useEffect(() => {
    if (!z) return;
    let zyje = true;
    (async () => {
      const k = z.m.kierunek ?? 1;
      const p = panel.current, zn = znak.current, c = cala.current;
      try {
        await wczytajObraz(z.m.obraz); // herb gotowy, zanim panel wjedzie (warstwa jest już zamontowana i przezroczysta)
        if (ograniczRuch()) { // przenikanie bez ruchu
          const a = c?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CZAS_KURTYNY.przenikanie, easing: "ease-out", fill: "forwards" });
          await koniec(a, 1500);
          z.akcja(); await dwieKlatki();
          const b = c?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CZAS_KURTYNY.przenikanie + 40, easing: "ease-in", fill: "forwards" });
          await koniec(b, 1500);
        } else {
          const a = p?.animate([{ transform: `translateX(${-k * 112}%) ${SKOS}` }, { transform: `translateX(0) ${SKOS}` }], { duration: CZAS_KURTYNY.zakryj, easing: KRZ_ZAKRYJ, fill: "forwards" });
          // znak pojawia się dopiero, gdy panel zakrył środek ekranu (nigdy nie „wisi” nad starym ekranem)
          zn?.animate([{ opacity: 0, transform: `translateX(${-k * 36}px) scale(0.78)` }, { opacity: 0, offset: 0.62, transform: `translateX(${-k * 22}px) scale(0.84)` }, { opacity: 1, transform: "translateX(0) scale(1)" }], { duration: CZAS_KURTYNY.zakryj + 140, easing: "ease-out", fill: "forwards" });
          await koniec(a, 2500);
          const t0 = performance.now();
          z.akcja(); // nowy ekran montuje się pod zasłoną
          await dwieKlatki();
          const reszta = CZAS_KURTYNY.przytrzymaj - (performance.now() - t0);
          if (reszta > 0) await czekaj(reszta);
          const b = p?.animate([{ transform: `translateX(0) ${SKOS}` }, { transform: `translateX(${k * 112}%) ${SKOS}` }], { duration: CZAS_KURTYNY.odkryj, easing: KRZ_ZAKRYJ, fill: "forwards" });
          zn?.animate([{ opacity: 1, transform: "translateX(0) scale(1)" }, { opacity: 0, transform: `translateX(${k * 70}px) scale(1.04)` }], { duration: CZAS_KURTYNY.odkryj * 0.4, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
          await koniec(b, 2500);
        }
      } catch { /* przejście to ozdoba — akcja niżej i tak się wykona */ }
      if (!zyje) return;
      trwa = false; setZ((x) => (x?.id === z.id ? null : x));
    })();
    return () => { zyje = false; trwa = false; };
  }, [z]);
  if (!z || !WEB) return null;
  const m = z.m, k = m.kierunek ?? 1, ogr = ograniczRuch();
  const [b1, b2] = m.barwy ?? [m.tlo, m.tlo];
  const a2 = m.akcent2 ?? "#ffffff";
  // krawędź natarcia: paski akcentu i drugiej barwy po stronie, w którą jedzie panel
  const krawedz = (strona: "przod" | "tyl") => {
    const zPrawej = (strona === "przod") === (k === 1);
    const s = (w: number, przes: number, kol: string, op = 1) => createElement("div", { style: { position: "absolute", top: 0, bottom: 0, width: w, [zPrawej ? "right" : "left"]: -przes, background: kol, opacity: op } });
    return [s(16, 16, m.akcent), s(5, 26, a2, 0.9), s(3, 34, m.akcent, 0.7)];
  };
  return createElement("div", {
    ref: cala, "aria-hidden": true,
    style: { position: "fixed", inset: 0, zIndex: 2147483000, overflow: "hidden", pointerEvents: "auto", opacity: ogr ? 0 : 1, background: ogr ? m.tlo : "transparent", contain: "strict" },
  },
    ogr ? null : createElement("div", {
      ref: panel,
      style: {
        position: "absolute", top: "-12%", bottom: "-12%", left: "-40%", width: "180%", willChange: "transform", backfaceVisibility: "hidden",
        transform: `translateX(${-k * 112}%) ${SKOS}`,
        background: `repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 46px, rgba(0,0,0,0.05) 46px 92px), radial-gradient(60% 45% at 50% 50%, ${m.akcent}33 0%, transparent 70%), linear-gradient(100deg, ${b1} 0%, ${m.tlo} 38%, ${m.tlo} 62%, ${b2} 100%)`,
        boxShadow: "0 0 60px rgba(0,0,0,0.6)",
      },
    }, ...krawedz("przod"), ...krawedz("tyl")),
    createElement("div", {
      ref: znak,
      style: { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: ogr ? 1 : 0, willChange: "transform, opacity", pointerEvents: "none" },
    },
      createElement("div", { style: { filter: `drop-shadow(0 8px 22px rgba(0,0,0,0.55)) drop-shadow(0 0 18px ${m.akcent}55)` } }, m.znak ?? null),
      m.podpis ? createElement("div", {
        style: { marginTop: 14, color: "#fff", font: "900 13px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", letterSpacing: "0.28em", textTransform: "uppercase", textShadow: "0 2px 10px rgba(0,0,0,0.7)", maxWidth: "80vw", textAlign: "center" },
      }, m.podpis) : null,
      m.podpis ? createElement("div", { style: { marginTop: 8, width: 54, height: 3, borderRadius: 2, background: m.akcent } }) : null,
    ),
  );
}

/** Kontener zakładek kariery: przy zmianie `klucz` ukośna belka w barwach klubu przeciera treść, a nowa zakładka wjeżdża
 *  z kierunku przejścia (`kierunek`); zdecydowany ruch palcem w bok = następna / poprzednia zakładka. */
export function PrzejscieZakladki({ klucz, kierunek = 1, akcent, akcent2, children, onSwipe }: {
  klucz: string; kierunek?: 1 | -1; akcent: string; akcent2?: string; children: ReactNode; onSwipe?: (kier: 1 | -1) => void;
}) {
  const tresc = useRef<ComponentRef<typeof View> | null>(null);
  const belka = useRef<HTMLDivElement | null>(null);
  const pierwszy = useRef(true);
  useEffect(() => {
    if (pierwszy.current) { pierwszy.current = false; return; }
    if (!mozeAnimowac() || ograniczRuch()) return;
    const t = tresc.current as unknown as HTMLElement | null, b = belka.current, k = kierunek;
    try {
      t?.animate?.([{ opacity: 0.15, transform: `translateX(${k * 26}px)` }, { opacity: 1, transform: "translateX(0)" }], { duration: CZAS_KURTYNY.zakladka, easing: KRZ_ODKRYJ });
      b?.animate([{ transform: `translateX(${k === 1 ? -140 : 140}px) ${SKOS}`, opacity: 0.95 }, { opacity: 0.8, offset: 0.7 }, { transform: `translateX(${k === 1 ? "calc(100vw + 40px)" : "calc(-100vw - 140px)"}) ${SKOS}`, opacity: 0 }], { duration: CZAS_KURTYNY.zakladka + 40, easing: KRZ_ZAKRYJ });
    } catch { /* ozdoba */ }
  }, [klucz]);
  const sw = useRef(onSwipe); sw.current = onSwipe;
  // gest zmiany zakładki NIE przechwytuje palca, który zaczął na elemencie przewijanym w poziomie (rzędy chipów, karuzele),
  // na suwaku/polu albo na płótnie (sceny 3D, boisko) — tam ruch w bok należy do treści (iOS: inaczej rząd chipów „stoi”)
  const zewn = useRef<ComponentRef<typeof View> | null>(null);
  const tresciBok = useRef(false);
  useEffect(() => {
    const el = zewn.current as unknown as HTMLElement | null;
    if (!WEB || !el?.addEventListener) return;
    const start = (e: Event) => {
      let x = e.target as HTMLElement | null, wynik = false;
      for (; x && x !== el; x = x.parentElement) {
        const t = x.tagName;
        if (t === "INPUT" || t === "TEXTAREA" || t === "CANVAS" || t === "SELECT") { wynik = true; break; }
        if (x.scrollWidth > x.clientWidth + 1) { const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll") { wynik = true; break; } }
      }
      tresciBok.current = wynik;
    };
    el.addEventListener("touchstart", start, { capture: true, passive: true });
    el.addEventListener("pointerdown", start, { capture: true, passive: true });
    return () => { el.removeEventListener("touchstart", start, { capture: true }); el.removeEventListener("pointerdown", start, { capture: true }); };
  }, []);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !tresciBok.current && Math.abs(g.dx) > 30 && Math.abs(g.dx) > Math.abs(g.dy) * 2.5,
    onPanResponderTerminationRequest: () => true,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 90 && Math.abs(g.vx) > 0.25) sw.current?.(g.dx < 0 ? 1 : -1); },
  })).current;
  return (
    <View ref={zewn} style={{ flex: 1, overflow: "hidden" }} {...pan.panHandlers}>
      <View ref={tresc} style={{ flex: 1 }}>{children}</View>
      {WEB ? createElement("div", {
        ref: belka, "aria-hidden": true,
        style: { position: "absolute", top: 0, bottom: 0, left: 0, width: 72, pointerEvents: "none", opacity: 0, willChange: "transform, opacity", transform: `translateX(-140px) ${SKOS}`,
          background: `linear-gradient(90deg, transparent 0 8px, ${akcent2 ?? "#ffffff"} 8px 13px, transparent 13px 19px, ${akcent} 19px 100%)` },
      }) : null}
    </View>
  );
}

/** Wejście podstrony (#1013: „przejścia w menu na wszystkich ekranach”) — strony „Więcej” otwierane w miejscu zakładki
 *  (Sponsorzy, Stroje, Puchar, Reprezentacje…) i powrót do kafli: ta sama ukośna belka w barwach klubu co przy zakładkach,
 *  treść wjeżdża z kierunku przejścia. Bez gestów (to robi PrzejscieZakladki), tylko transform/opacity na kompozytorze;
 *  „ogranicz ruch” i słabe urządzenia (mozeAnimowac) — bez animacji. `animuj=false` — pierwsze pokazanie bez ruchu
 *  (np. kafle Więcej przy wejściu w zakładkę: tam przeciera już przejście zakładek). */
export function WejscieStrony({ klucz, kierunek = 1, akcent, akcent2, animuj = true, children }: {
  klucz: string; kierunek?: 1 | -1; akcent: string; akcent2?: string; animuj?: boolean; children: ReactNode;
}) {
  const tresc = useRef<ComponentRef<typeof View> | null>(null);
  const belka = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!animuj || !mozeAnimowac() || ograniczRuch()) return;
    const t = tresc.current as unknown as HTMLElement | null, b = belka.current, k = kierunek;
    try {
      t?.animate?.([{ opacity: 0.1, transform: `translateX(${k * 34}px)` }, { opacity: 1, transform: "translateX(0)" }], { duration: CZAS_KURTYNY.zakladka, easing: KRZ_ODKRYJ });
      b?.animate([{ transform: `translateX(${k === 1 ? -140 : 140}px) ${SKOS}`, opacity: 0.95 }, { opacity: 0.8, offset: 0.7 }, { transform: `translateX(${k === 1 ? "calc(100vw + 40px)" : "calc(-100vw - 140px)"}) ${SKOS}`, opacity: 0 }], { duration: CZAS_KURTYNY.zakladka + 40, easing: KRZ_ZAKRYJ });
    } catch { /* ozdoba */ }
  }, [klucz]); // eslint-disable-line react-hooks/exhaustive-deps -- animacja tylko przy zmianie strony
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <View ref={tresc} style={{ flex: 1 }}>{children}</View>
      {WEB ? createElement("div", {
        ref: belka, "aria-hidden": true,
        style: { position: "absolute", top: 0, bottom: 0, left: 0, width: 72, pointerEvents: "none", opacity: 0, willChange: "transform, opacity", transform: `translateX(-140px) ${SKOS}`,
          background: `linear-gradient(90deg, transparent 0 8px, ${akcent2 ?? "#ffffff"} 8px 13px, transparent 13px 19px, ${akcent} 19px 100%)` },
      }) : null}
    </View>
  );
}
