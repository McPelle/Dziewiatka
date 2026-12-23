// Czarna skrzynka gry (web: iPhone/Android/komputer) — po nieoczekiwanym restarcie strony wiadomo, CO się stało.
// Zgłoszenie gracza: „w trakcie konferencji gra wyrzuciła mnie na ekran z ikoną 9, potem sama wróciła do konferencji”.
// Ekran „9 / Ładowanie gry…” to zawsze nowe wczytanie strony: przycisk „Uruchom ponownie” z paska nowej wersji
// (scripts/paczka/pasekAktualizacji.js), ubicie karty przez iOS (pamięć, WebGL) albo zamknięcie aplikacji. Ten moduł co kilka
// sekund (i przy każdej zmianie ekranu) zapisuje w localStorage krótką próbkę: ekran, zakładka, otwarte okno, sterta JS (tam,
// gdzie przeglądarka ją podaje), konteksty WebGL ze strażnika (strazWebgl), węzły DOM, płótna, wersja gry. Gdy strona kończy
// się planowo, próbka dostaje znacznik końca:
//   „aktualizacja” — gracz nacisnął „Uruchom ponownie” (index.html woła window.__dzSkrzynka.przeladowanie),
//   „tlo”          — aplikacja zeszła w tło (iOS mógł ją potem ubić — to nie jest awaria gry),
//   „zamkniecie”   — pagehide (zamknięcie karty, przeładowanie).
// Przy następnym starcie próbka bez znacznika końca = strona zginęła NA EKRANIE (brak pamięci / awaria procesu WebGL / błąd
// silnika przeglądarki) → `dz_ostatni_restart` (+ historia `dz_restarty`, 6 ostatnich) z przyczyną i ostatnią próbką.
// Odczyt: window.__dzSkrzynka.ostatniRestart() (scripts/test-wydania/e2e.mjs, scripts/konferencja-restart/).
// Bez react-native — testowalne w Node.

const KLUCZ = "dz_skrzynka", KLUCZ_RESTART = "dz_ostatni_restart", KLUCZ_HIST = "dz_restarty";
const CO_MS = 4000;

export type KoniecSesji = "aktualizacja" | "tlo" | "zamkniecie" | "naprawa";
export type Probka = {
  t: number; start: number; wersja?: string;
  /** ekran oznaczony przez grę (konferencja, rozmowa, mecz…) — ostatni z otwartych */ ekran: string | null;
  zakladka?: string; okno: number; heapMB?: number; limitMB?: number; wezly?: number; plotna?: number;
  webgl?: { zywe: number; utworzone: number; zwolnione: number; limit: number };
  /** ile scen 3D (konferencji/rozmów) otwarto w tej sesji */ sceny?: number;
  koniec?: KoniecSesji; koniecT?: number;
  /** 2.1.22: ostatni błąd JS (window.onerror / odrzucona obietnica / granica błędu ekranu) */ blad?: { t: number; zrodlo: string; tekst: string };
  /** 2.1.22: utracone konteksty WebGL (webglcontextlost) i kroki „wstecz” z Pulpitu (pytanie o wyjście do menu) */ utraconeWebgl?: number; wsteczDoMenu?: number;
};
export type Restart = { kiedy: number; przyczyna: "awaria" | "tlo" | "aktualizacja" | "zamkniecie" | "naprawa"; opis: string; nieoczekiwany: boolean; poprzednia: Probka; poSekundach: number };

function ls(): Storage | null { try { return typeof window !== "undefined" && window.localStorage ? window.localStorage : null; } catch { return null; } }
function czytaj<T>(k: string): T | null { try { return JSON.parse(ls()?.getItem(k) ?? "null") as T | null; } catch { return null; } }
function pisz(k: string, v: unknown) { try { ls()?.setItem(k, JSON.stringify(v)); } catch { /* pełna pamięć — bez diagnostyki */ } }

const ekrany: string[] = [];
let zakladka: string | undefined, start = 0, sceny = 0, koniec: KoniecSesji | undefined, koniecT = 0, zainstalowano = false;

/** Ocena poprzedniej sesji (czysta funkcja — testowana w Node). */
export function ocenPoprzednia(p: Probka | null, teraz = Date.now()): Restart | null {
  if (!p || typeof p.t !== "number") return null;
  const gdzie = [p.ekran ? `ekran: ${p.ekran}` : null, p.zakladka ? `zakładka: ${p.zakladka}` : null].filter(Boolean).join(", ");
  const pam = [p.heapMB != null ? `sterta ${p.heapMB} MB` : null, p.webgl ? `WebGL ${p.webgl.zywe} żywych / ${p.webgl.utworzone} utworzonych` : null].filter(Boolean).join(", ");
  const baza = { kiedy: teraz, poprzednia: p, poSekundach: Math.round((teraz - p.t) / 1000) };
  if (p.koniec === "aktualizacja") return { ...baza, przyczyna: "aktualizacja", nieoczekiwany: false, opis: `gracz uruchomił nową wersję (${gdzie || "—"})` };
  if (p.koniec === "naprawa") return { ...baza, przyczyna: "naprawa", nieoczekiwany: false, opis: "naprawa gry z ekranu ładowania" };
  if (p.koniec === "tlo") return { ...baza, przyczyna: "tlo", nieoczekiwany: false, opis: `start po zejściu w tło (system mógł ubić kartę w tle; ${gdzie || "—"})` };
  if (p.koniec === "zamkniecie") return { ...baza, przyczyna: "zamkniecie", nieoczekiwany: false, opis: `strona zamknięta lub przeładowana (${gdzie || "—"})` };
  return { ...baza, przyczyna: "awaria", nieoczekiwany: true, opis: `strona zginęła na ekranie — brak pamięci albo awaria procesu WebGL (${gdzie || "—"}; ${pam || "brak danych o pamięci"})` };
}

/** Bieżąca próbka stanu (wołana co kilka sekund i przy zmianie ekranu). */
export function probka(): Probka {
  const w = typeof window !== "undefined" ? (window as unknown as { __WERSJA?: string; __dzWebgl?: { diag?: { zywe: number; utworzone: number; zwolnionePorzucone: number; zwolnionePonadLimit: number; zwolnioneWTle: number; limit: number } } }) : undefined;
  const pm = (typeof performance !== "undefined" ? (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory : undefined);
  const d = w?.__dzWebgl?.diag;
  let okno = 0, wezly: number | undefined, plotna: number | undefined;
  try { if (typeof document !== "undefined") { okno = document.querySelectorAll('[aria-modal="true"]').length; wezly = document.getElementsByTagName("*").length; plotna = document.getElementsByTagName("canvas").length; } } catch { /* */ }
  return {
    t: Date.now(), start, wersja: w?.__WERSJA, ekran: ekrany.length ? ekrany[ekrany.length - 1] : null, zakladka, okno, wezly, plotna, sceny,
    ...(pm ? { heapMB: Math.round(pm.usedJSHeapSize / 1048576), limitMB: Math.round(pm.jsHeapSizeLimit / 1048576) } : {}),
    ...(d ? { webgl: { zywe: d.zywe, utworzone: d.utworzone, zwolnione: d.zwolnionePorzucone + d.zwolnionePonadLimit + d.zwolnioneWTle, limit: d.limit } } : {}),
    ...(koniec ? { koniec, koniecT } : {}),
    ...(ostatniBlad ? { blad: ostatniBlad } : {}), ...(utraconeWebgl ? { utraconeWebgl } : {}), ...(wsteczDoMenu ? { wsteczDoMenu } : {}),
  };
}
let ostatniBlad: Probka["blad"] | undefined, utraconeWebgl = 0, wsteczDoMenu = 0;
/** 2.1.22: błąd JS do próbki (zostaje na urządzeniu — nic nie jest wysyłane). */
export function zapiszBlad(zrodlo: string, e: unknown) { ostatniBlad = { t: Date.now(), zrodlo, tekst: String((e as Error)?.stack ?? (e as Error)?.message ?? e).slice(0, 400) }; zapiszProbke(); }
/** 2.1.22: „wstecz” na Pulpicie (gest Safari, Android) — liczymy, żeby odróżnić wyjście od awarii. */
export function zapiszWstecz() { wsteczDoMenu++; zapiszProbke(); }
const zapiszProbke = () => { if (zainstalowano) pisz(KLUCZ, probka()); };

/** Gra wchodzi na ekran (konferencja, rozmowa, mecz…) — `null` zamyka ostatni. Zwraca funkcję zamykającą ten ekran. */
export function oznaczEkran(nazwa: string | null): () => void {
  if (nazwa == null) { ekrany.pop(); zapiszProbke(); return () => {}; }
  ekrany.push(nazwa); if (/konferencja|rozmowa|mecz/.test(nazwa)) sceny++;
  zapiszProbke();
  let zamkniety = false;
  return () => { if (zamkniety) return; zamkniety = true; const i = ekrany.lastIndexOf(nazwa); if (i >= 0) ekrany.splice(i, 1); zapiszProbke(); };
}
/** Zakładka kariery (wznowienie.ts → zapamietajKariere). */
export function oznaczZakladke(z: string | undefined) { zakladka = z; zapiszProbke(); }
/** Planowe przeładowanie (pasek nowej wersji, naprawa) — następny start nie jest awarią. */
export function oznaczPrzeladowanie(powod: KoniecSesji = "aktualizacja") { koniec = powod; koniecT = Date.now(); if (zainstalowano) pisz(KLUCZ, probka()); }
/** Ostatni restart (po starcie tej sesji) — null, gdy poprzednia sesja nie zostawiła próbki. */
export const ostatniRestart = (): Restart | null => czytaj<Restart>(KLUCZ_RESTART);
export const historiaRestartow = (): Restart[] => czytaj<Restart[]>(KLUCZ_HIST) ?? [];

/** Raz na start strony (App.tsx): ocenia poprzednią sesję i zaczyna próbkowanie. */
export function zainstalujCzarnaSkrzynke() {
  if (zainstalowano || typeof window === "undefined" || typeof document === "undefined") return;
  zainstalowano = true; start = Date.now();
  const r = ocenPoprzednia(czytaj<Probka>(KLUCZ));
  if (r) { pisz(KLUCZ_RESTART, r); pisz(KLUCZ_HIST, [r, ...historiaRestartow()].slice(0, 6)); if (r.nieoczekiwany) console.warn("Poprzednia sesja gry zakończyła się nieoczekiwanie:", r.opis); }
  zapiszProbke();
  setInterval(() => { if (document.visibilityState !== "hidden") zapiszProbke(); }, CO_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { if (!koniec || koniec === "tlo") { koniec = "tlo"; koniecT = Date.now(); } }
    else if (koniec === "tlo" || koniec === "zamkniecie") koniec = undefined; // wrócił — strona żyje dalej
    zapiszProbke();
  });
  window.addEventListener("pagehide", () => { if (!koniec || koniec === "tlo") { koniec = "zamkniecie"; koniecT = Date.now(); } zapiszProbke(); });
  // 2.1.22: błędy i utrata kontekstów WebGL do próbki (diagnostyka restartów — dane zostają w localStorage urządzenia)
  window.addEventListener("error", (e) => zapiszBlad("onerror", (e as ErrorEvent).error ?? (e as ErrorEvent).message));
  window.addEventListener("unhandledrejection", (e) => zapiszBlad("obietnica", (e as PromiseRejectionEvent).reason));
  document.addEventListener("webglcontextlost", () => { utraconeWebgl++; zapiszProbke(); }, true);
  window.addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted && koniec === "zamkniecie") { koniec = undefined; zapiszProbke(); } });
  (window as unknown as { __dzSkrzynka?: unknown }).__dzSkrzynka = { ostatniRestart, historiaRestartow, probka, przeladowanie: oznaczPrzeladowanie, oznaczEkran, zajety: () => ekrany.length > 0 };
}
