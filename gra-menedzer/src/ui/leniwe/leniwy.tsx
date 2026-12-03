// Części gry ładowane przy pierwszym użyciu (podział kodu, scripts/paczka/README.md).
// `leniwy(() => import("…").then((m) => m.Komponent))` zwraca komponent, który pobiera swój kawałek JS dopiero, gdy pierwszy raz
// ma się pokazać. Do tego czasu (i gdy pobranie się nie uda, np. bez internetu i bez pamięci podręcznej) rysuje `zastepczy`.
// Ważne: plik docelowy importuj WYŁĄCZNIE przez import() — jeden import statyczny gdziekolwiek wciąga go z powrotem do paczki startowej
// (sprawdza to: node scripts/paczka/graf.mjs).
import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react";

type Opcje<P> = {
  /** co pokazać, zanim kawałek się wczyta (domyślnie nic) */
  zastepczy?: (p: P) => ReactNode;
  /** ładuj dopiero, gdy warunek pierwszy raz będzie prawdziwy (np. okno `widoczny`); potem komponent zostaje */
  ladujGdy?: (p: P) => boolean;
  /** opóźnienie startu pobierania w ms (tło menu: najpierw klikalne menu, potem 3D) */
  opoznij?: number;
  /** wywoływane, gdy kawałka nie da się pobrać/uruchomić (np. Mecz3D → tryb 2D) */
  naBlad?: (p: P) => void;
};

class Granica extends Component<{ zapas: ReactNode; naBlad: () => void; children: ReactNode }, { blad: boolean }> {
  state = { blad: false };
  static getDerivedStateFromError() { return { blad: true }; }
  componentDidCatch() { this.props.naBlad(); }
  render() { return this.state.blad ? this.props.zapas : this.props.children; }
}

export function leniwy<P extends object>(laduj: () => Promise<ComponentType<P>>, o: Opcje<P> = {}): ComponentType<P> & { wczytaj: () => Promise<unknown> } {
  let obietnica: Promise<{ default: ComponentType<P> }> | null = null;
  const wczytaj = () => (obietnica ??= laduj().then((C) => ({ default: C }), (e) => { obietnica = null; throw e; }));
  let L = lazy(wczytaj);
  function Leniwy(p: P) {
    const chce = !o.ladujGdy || o.ladujGdy(p);
    const [bylo, setBylo] = useState(chce && !o.opoznij);
    useEffect(() => {
      if (bylo || !chce) return;
      if (!o.opoznij) { setBylo(true); return; }
      const t = setTimeout(() => setBylo(true), o.opoznij); return () => clearTimeout(t);
    }, [bylo, chce]);
    const zapas = o.zastepczy ? o.zastepczy(p) : null;
    if (!bylo) return <>{zapas}</>;
    // po błędzie (np. brak sieci) następne zamontowanie spróbuje pobrać kawałek jeszcze raz
    return <Granica zapas={zapas} naBlad={() => { L = lazy(wczytaj); o.naBlad?.(p); }}><Suspense fallback={zapas}><L {...p} /></Suspense></Granica>;
  }
  return Object.assign(Leniwy, { wczytaj });
}
