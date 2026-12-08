// Nawigacja WSTECZ w całej grze — jedna kolejka dla: klawisza Esc (komputer), systemowego przycisku/gestu „wstecz” Androida
// (Chrome i PWA z ekranu głównego), gestu przesunięcia od krawędzi w Safari na iPhonie oraz przycisku „wstecz” przeglądarki.
//
// Kolejność obsługi (od góry):
//   1. otwarte okno Modal (react-native-web: [aria-modal][role=dialog]) — zamyka je jego własne onRequestClose (jak Esc);
//   2. ostatnio zamontowany „wstecz” ekranu: PrzyciskWstecz, BelkaEkranu, NaglowekEkranu (useWstecz) — podstrona wraca do listy;
//   3. podstawa aplikacji (App.tsx): zakładka kariery → „Klub” → menu główne; ekran spoza kariery → menu główne.
// Gdy nic nie obsłużyło (menu główne) — przeglądarka/Android robią swoje (zamknięcie aplikacji), nie blokujemy wyjścia.
//
// Android/przeglądarka: historia dostaje jeden wpis-„strażnika”; naciśnięcie wstecz zdejmuje go (popstate) → obsługujemy powrót
// w grze i odkładamy strażnika z powrotem. Na telefonie bez zmian URL (state tylko w history.state).
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

type Obsluga = () => boolean | void;
const WEB = Platform.OS === "web" && typeof window !== "undefined" && typeof document !== "undefined";
const stos: { id: number; f: () => Obsluga | null }[] = [];
let licznik = 0;
let podstawa: Obsluga | null = null, podstawaAktywna = false;

/** Rejestruje obsługę „wstecz” (na szczycie kolejki); zwraca funkcję wyrejestrowania. Obsługa zwraca false = „nie moja, dalej”. */
export function zarejestrujWstecz(f: () => Obsluga | null): () => void {
  const id = ++licznik; stos.push({ id, f }); pilnujStraznika();
  return () => { const i = stos.findIndex((x) => x.id === id); if (i >= 0) stos.splice(i, 1); };
}
/** Hook: dopóki komponent jest zamontowany (i `aktywny`), „wstecz”/Esc wywołuje `obsluga`. */
export function useWstecz(obsluga: (() => void) | null | undefined, aktywny = true) {
  const ref = useRef(obsluga); ref.current = obsluga;
  useEffect(() => (WEB && aktywny ? zarejestrujWstecz(() => ref.current ?? null) : undefined), [aktywny]);
}
/** Najniższy poziom (App.tsx): powrót między ekranami gry. `aktywna` = jest dokąd wracać (poza menu głównym); na menu głównym
 *  „wstecz” systemu zamyka aplikację jak zwykle. */
export function ustawPodstaweWstecz(f: Obsluga | null, aktywna = !!f) { podstawa = f; podstawaAktywna = aktywna; pilnujStraznika(); }

const otwarteOkno = () => WEB && !!document.querySelector('[aria-modal="true"][role="dialog"]');
/** Wykonuje jeden krok wstecz. true = gra obsłużyła (zostajemy w aplikacji). */
export function wstecz(): boolean {
  if (otwarteOkno()) { // okno react-native-web zamyka się na keyup Escape (onRequestClose aktywnego okna)
    document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true }));
    return true;
  }
  for (let i = stos.length - 1; i >= 0; i--) { const f = stos[i].f(); if (f && f() !== false) return true; }
  return podstawa && podstawaAktywna ? podstawa() !== false : false;
}

// ——— strażnik historii (Android „wstecz”, gest Safari, przycisk przeglądarki) ———
let zainstalowano = false, straznik = false;
function pilnujStraznika() {
  if (!WEB || !zainstalowano || straznik || !(stos.length > 0 || podstawaAktywna)) return;
  try { history.pushState({ ...(history.state ?? {}), dzStraznik: 1 }, ""); straznik = true; } catch { /* sandbox bez historii */ }
}
/** Wywołać raz (App.tsx). Esc i „wstecz” systemu → wstecz(). */
export function zainstalujWstecz() {
  if (!WEB || zainstalowano) return; zainstalowano = true;
  window.addEventListener("popstate", () => {
    straznik = false;
    if (wstecz()) pilnujStraznika(); // obsłużone w grze — strażnik wraca, następne „wstecz” też trafi do gry
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (otwarteOkno()) return; // okna Modal zamyka react-native-web (keyup Escape) — nie dublujemy
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA") && (t as HTMLInputElement).value) return; // Esc w polu tekstowym — najpierw czyści pole (przeglądarka)
    if (wstecz()) e.preventDefault();
  });
  pilnujStraznika();
}
