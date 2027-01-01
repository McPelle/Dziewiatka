// Części gry ładowane przy pierwszym użyciu (podział kodu, scripts/paczka/README.md).
// `leniwy(() => import("…").then((m) => m.Komponent))` zwraca komponent, który pobiera swój kawałek JS dopiero, gdy pierwszy raz
// ma się pokazać. Do tego czasu (i gdy pobranie się nie uda, np. bez internetu i bez pamięci podręcznej) rysuje `zastepczy`.
// Ważne: plik docelowy importuj WYŁĄCZNIE przez import() — jeden import statyczny gdziekolwiek wciąga go z powrotem do paczki startowej
// (sprawdza to: node scripts/paczka/graf.mjs).
import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

/** Błąd pobrania kawałka JS (np. po wydaniu nowej wersji stare pliki zniknęły z serwera, a otwarta karta ma jeszcze starą paczkę startową). */
export function bladKawalka(e: unknown): boolean {
  const t = String((e as { message?: unknown })?.message ?? e ?? "");
  return /dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|Failed to fetch|Load failed|error loading/i.test(t);
}

/** Po wydaniu nowej wersji: raz na sesję przeładuj stronę, żeby pobrać nową paczkę (zamiast wiecznego kółka).
 *  2.2.1: tylko gdy serwer naprawdę ma inną wersję — chwilowy brak zasięgu nie wyrzuca już gracza na ekran ładowania. */
async function przeladujRazDlaNowejWersji(): Promise<boolean> {
  try {
    if (typeof window === "undefined" || typeof navigator === "undefined" || navigator.onLine === false) return false;
    const k = "dziewiatka:przeladowanoPoBledzieKawalka";
    if (window.sessionStorage?.getItem(k)) return false;
    const wlasna = (window as unknown as { __WERSJA_SW?: string }).__WERSJA_SW;
    const j = await fetch("./wersja-gry.json?t=" + Date.now(), { cache: "no-store" }).then((o) => (o.ok ? o.json() : null), () => null) as { wersja?: string } | null;
    if (!wlasna || !j?.wersja || j.wersja === wlasna) return false;
    window.sessionStorage?.setItem(k, String(Date.now()));
    window.location.reload();
    return true;
  } catch { return false; }
}

function Ponow({ ponow, opis }: { ponow: () => void; opis?: string }) {
  return (
    <View style={{ padding: 24, alignItems: "center", gap: 12 }}>
      <Text style={{ color: "#e8eef5", fontSize: 16, fontWeight: "700", textAlign: "center" }}>Nie udało się wczytać tego ekranu</Text>
      <Text style={{ color: "#9fb0c2", fontSize: 13, textAlign: "center" }}>Sprawdź połączenie z internetem i spróbuj ponownie.</Text>
      <Pressable accessibilityRole="button" onPress={ponow} style={{ paddingVertical: 10, paddingHorizontal: 22, borderRadius: 12, backgroundColor: "#f5c542" }}>
        <Text style={{ color: "#111", fontWeight: "800" }}>Spróbuj ponownie</Text>
      </Pressable>
      {opis ? <Text style={{ color: "#5d6b7a", fontSize: 11, textAlign: "center" }} selectable>{opis.slice(0, 160)}</Text> : null}
    </View>
  );
}

type Opcje<P> = {
  /** co pokazać, zanim kawałek się wczyta (domyślnie nic) */
  zastepczy?: (p: P) => ReactNode;
  /** ładuj dopiero, gdy warunek pierwszy raz będzie prawdziwy (np. okno `widoczny`); potem komponent zostaje */
  ladujGdy?: (p: P) => boolean;
  /** opóźnienie startu pobierania w ms (tło menu: najpierw klikalne menu, potem 3D) */
  opoznij?: number;
  /** punkt 35: po `opoznij` czekaj jeszcze na tę obietnicę (np. dane gry wczytane + bezczynny wątek — tło 3D menu, leniwe/spokoj.ts) */
  czekaj?: () => Promise<unknown>;
  /** wywoływane, gdy kawałka nie da się pobrać/uruchomić (np. Mecz3D → tryb 2D) */
  naBlad?: (p: P) => void;
};

class Granica extends Component<{ zapas: ReactNode; naBlad: () => void; zPonowieniem: boolean; children: ReactNode }, { blad: boolean; opis?: string }> {
  state: { blad: boolean; opis?: string } = { blad: false };
  static getDerivedStateFromError(e: unknown) { return { blad: true, opis: String((e as { message?: unknown })?.message ?? e ?? "") }; }
  componentDidCatch(e: unknown) {
    this.props.naBlad();
    // stara karta po wydaniu nowej wersji: brakujący kawałek → jedno przeładowanie strony pobiera nową wersję
    if (bladKawalka(e)) void przeladujRazDlaNowejWersji();
  }
  render() {
    if (!this.state.blad) return this.props.children;
    // ekrany bez własnej obsługi błędu: zamiast wiecznego kółka — komunikat i ponowienie
    return this.props.zPonowieniem ? <Ponow opis={this.state.opis} ponow={() => this.setState({ blad: false, opis: undefined })} /> : this.props.zapas;
  }
}

export function leniwy<P extends object>(laduj: () => Promise<ComponentType<P>>, o: Opcje<P> = {}): ComponentType<P> & { wczytaj: () => Promise<unknown> } {
  let obietnica: Promise<{ default: ComponentType<P> }> | null = null;
  const wczytaj = () => (obietnica ??= laduj().then((C) => ({ default: C }), (e) => { obietnica = null; throw e; }));
  let L = lazy(wczytaj);
  function Leniwy(p: P) {
    const chce = !o.ladujGdy || o.ladujGdy(p);
    const [bylo, setBylo] = useState(chce && !o.opoznij && !o.czekaj);
    useEffect(() => {
      if (bylo || !chce) return;
      let zyje = true;
      const dalej = () => { if (!zyje) return; if (!o.czekaj) { setBylo(true); return; } o.czekaj().catch(() => undefined).then(() => { if (zyje) setBylo(true); }); };
      if (!o.opoznij) { dalej(); return () => { zyje = false; }; }
      const t = setTimeout(dalej, o.opoznij); return () => { zyje = false; clearTimeout(t); };
    }, [bylo, chce]);
    const zapas = o.zastepczy ? o.zastepczy(p) : null;
    if (!bylo) return <>{zapas}</>;
    // po błędzie (np. brak sieci) następne zamontowanie spróbuje pobrać kawałek jeszcze raz
    return <Granica zapas={zapas} zPonowieniem={!o.naBlad && !!o.zastepczy} naBlad={() => { L = lazy(wczytaj); o.naBlad?.(p); }}><Suspense fallback={zapas}><L {...p} /></Suspense></Granica>;
  }
  return Object.assign(Leniwy, { wczytaj });
}
