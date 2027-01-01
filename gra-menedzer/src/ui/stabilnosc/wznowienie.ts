// Stabilność kariery na telefonie (iPhone/Android, PWA z ekranu początkowego).
// iOS potrafi w każdej chwili ubić kartę gry (brak pamięci, długi pobyt w tle, aktualizacja) — wtedy strona startuje od zera
// („9 / Ładowanie gry…”), a gracz lądował w menu i tracił ostatnie dni. Ten moduł:
//  • zapamiętuje, że gracz jest W KARIERZE i na której zakładce (localStorage „dz_wznow”) → po ponownym starcie gra
//    wczytuje karierę sama i wraca na tę samą zakładkę (App.tsx);
//  • pilnuje pętli awarii: jeśli dwa wznowienia z rzędu skończą się ponownym ubiciem w ciągu kilkunastu sekund, kolejne dwa wracają
//    do tej samej kariery na lekki pulpit, bez otwierania ostatniego okna (2.3.0, BL1 — gracz nie szuka zapisu po menu);
//    dopiero piąty start z rzędu pokazuje menu (z „Kontynuuj”), zamiast wznawiać w nieskończoność;
//  • daje autozapis z limitem czekania (`planujAutozapis`): zapis po 1,5 s spokoju, ale nie rzadziej niż co 8 s przy ciągłym
//    klikaniu „Dalej”, oraz natychmiastowy zapis, gdy aplikacja idzie w tło / strona jest zamykana (iOS ubija karty w tle).
// Bez react-native — testowalne w Node (scripts/stabilnosc).

import { oznaczZakladke } from "./czarnaSkrzynka";
import { zglosZmianeStanu } from "../zapisWKawalkach";

const KLUCZ = "dz_wznow";
const STABILNIE_MS = 15000; // tyle gry bez awarii = wznowienie udane (licznik prób zerowany)
const MAX_PROB = 2, MAX_PROB_PULPIT = 4; // próby: na tę samą zakładkę / na sam pulpit

export type Wznowienie = { ekran: "gra"; zakladka: string; t: number; proby?: number; lekko?: boolean }; // lekko: pulpit bez ostatniego okna

function ls(): Storage | null { try { return typeof window !== "undefined" && window.localStorage ? window.localStorage : null; } catch { return null; } }
function czytaj(): Wznowienie | null { try { const v = JSON.parse(ls()?.getItem(KLUCZ) ?? "null"); return v && v.ekran === "gra" && typeof v.zakladka === "string" ? v : null; } catch { return null; } }
function pisz(w: Wznowienie | null) { try { const l = ls(); if (!l) return; if (w) l.setItem(KLUCZ, JSON.stringify(w)); else l.removeItem(KLUCZ); } catch { /* pełna pamięć — bez wznowienia */ } }

/** Przy starcie aplikacji: czy wrócić od razu do kariery (i na którą zakładkę). Liczy próbę (zerowaną po 15 s stabilnej gry w `zapamietajKariere`). */
export function wznowienieNaStarcie(): Wznowienie | null {
  const w = czytaj(); if (!w) return null;
  const proby = (w.proby ?? 0) + 1;
  if (proby > MAX_PROB_PULPIT) { pisz(null); return null; } // pętla awarii — tym razem menu
  pisz({ ...w, proby });
  return proby > MAX_PROB ? { ...w, zakladka: w.zakladka.startsWith("kz") ? w.zakladka : "pulpit", lekko: true } : w;
}

let stabilnyT: ReturnType<typeof setTimeout> | null = null;
/** Gracz jest w karierze na zakładce `zakladka` (wołać przy wejściu do gry i każdej zmianie zakładki). */
export function zapamietajKariere(zakladka: string) {
  const w = czytaj();
  pisz({ ekran: "gra", zakladka, t: Date.now(), proby: w?.proby ?? 0 });
  oznaczZakladke(zakladka); // czarna skrzynka: gdzie był gracz, gdy strona zginęła
  if (w?.proby && !stabilnyT) stabilnyT = setTimeout(() => { stabilnyT = null; const x = czytaj(); if (x) pisz({ ...x, proby: 0 }); }, STABILNIE_MS);
}
/** Gracz świadomie wyszedł z kariery (menu, nowa gra) — następny start pokaże menu. */
export function zapomnijKariere() { if (stabilnyT) { clearTimeout(stabilnyT); stabilnyT = null; } pisz(null); oznaczZakladke(undefined); }

// ——— autozapis ———
type Zapis = () => unknown;
let biezacy: Zapis | null = null, czekaT: ReturnType<typeof setTimeout> | null = null, pierwszaZmiana = 0;
const SPOKOJ_MS = 1500, MAX_CZEKANIA_MS = 8000;
/** Zmiana stanu gry → autozapis po 1,5 s spokoju, ale najpóźniej 8 s od pierwszej niezapisanej zmiany. */
export function planujAutozapis(zapis: Zapis) {
  zglosZmianeStanu(); // stan gry się zmienił — trwający autozapis po kawałku (ui/zapisWKawalkach.ts) zaczyna od nowa
  biezacy = zapis;
  const t = Date.now(); if (!pierwszaZmiana) pierwszaZmiana = t;
  if (czekaT) clearTimeout(czekaT);
  const za = Math.max(0, Math.min(SPOKOJ_MS, pierwszaZmiana + MAX_CZEKANIA_MS - t));
  czekaT = setTimeout(zapiszTeraz, za);
}
/** Natychmiastowy zapis oczekującej zmiany (tło, zamknięcie, aktualizacja gry). */
export function zapiszTeraz(): unknown {
  if (czekaT) { clearTimeout(czekaT); czekaT = null; }
  const z = biezacy; biezacy = null; pierwszaZmiana = 0;
  if (!z) return undefined;
  try { return z(); } catch { return undefined; }
}
/** Porzuca oczekujący autozapis (np. przed usunięciem kariery — stary stan nie może wrócić po „Nowa kariera”). */
export function anulujAutozapis() { if (czekaT) { clearTimeout(czekaT); czekaT = null; } biezacy = null; pierwszaZmiana = 0; }
/** Czy jest niezapisana zmiana (np. przed przeładowaniem po aktualizacji). */
export const czekaZapis = () => !!biezacy;

let podpieto = false;
/** Raz na start: zapis przy przejściu w tło / zamykaniu strony + hak dla index.html (przycisk „Uruchom ponownie” po aktualizacji
 *  najpierw czeka na zapis — scripts/build-strona.mjs woła window.__dzPrzedPrzeladowaniem). */
// 2.1.25: hak przed zapisem w tle — ui/dzienEtapami.ts rejestruje tu dokończenie dnia liczonego etapami (gotowy dzień planuje
// autozapis, więc gra schowana w połowie dnia zapisuje pełny dzień; bez tego kliknięty dzień przepadłby, gdy system zamknie kartę).
// Rejestracja od strony dnia: App i paczka startowa nie importują silnika (sekcja 265).
let przedZapisem: (() => void) | null = null;
export function ustawPrzedZapisemWTle(f: (() => void) | null) { przedZapisem = f; }
export function podepnijZapisPrzyWyjsciu(zapisPelny: () => Promise<unknown> | unknown) {
  if (podpieto || typeof window === "undefined" || typeof document === "undefined") return;
  podpieto = true;
  const teraz = () => { try { przedZapisem?.(); } catch { /* zapis i tak */ } if (czekaZapis()) zapiszTeraz(); };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") teraz(); });
  window.addEventListener("pagehide", teraz);
  (window as unknown as { __dzPrzedPrzeladowaniem?: () => Promise<unknown> }).__dzPrzedPrzeladowaniem = () => {
    try { przedZapisem?.(); } catch { /* zapis i tak */ }
    const p = czekaZapis() ? zapiszTeraz() : zapisPelny();
    return Promise.race([Promise.resolve(p).catch(() => undefined), new Promise((ok) => setTimeout(ok, 4000))]);
  };
}
