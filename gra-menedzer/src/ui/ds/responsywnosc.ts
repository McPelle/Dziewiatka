// System responsywności „Dziewiątki” — JEDEN zestaw progów i skali dla całej gry (telefon / tablet / komputer).
// Gra powstała jako aplikacja na telefon (390–430 px). Na laptopie i monitorze ten sam układ wyglądał jak mały telefon
// rozciągnięty na szerokość ekranu: drobne litery, mały nagłówek klubu, dolne zakładki jak w telefonie.
//
// Zasada: na komputerze CAŁY interfejs (korzeń #root i okna Modal, które react-native-web wstawia do <body>) jest powiększany
// jedną skalą CSS `zoom` (1,1 na 1280×800, 1,2 na 1440×900, 1,5 na 1920×1080). Układ liczy się wtedy w „pikselach efektywnych”
// (rzeczywisty rozmiar okna ÷ skala) — wszystko, co pyta o rozmiar okna (Dimensions/useWindowDimensions, useUklad), dostaje
// wymiary efektywne, więc ekrany nie wymagają osobnych poprawek. Ostrość: devicePixelRatio jest mnożony przez skalę, więc płótna
// 2D i sceny 3D renderują się w rozdzielczości dopasowanej do powiększenia (sceny 3D na komputerze w wyższej rozdzielczości).
// Telefon: skala 1, nic się nie zmienia (żadnego zoomu, żadnych reguł CSS) — zachowanie jak dotąd.
//
// Ekrany i komponenty biorą układ z `useUklad()` (typ, skala, boczne menu, liczba kolumn, maks. szerokość treści, mysz/dotyk)
// zamiast liczyć własne progi. Przeglądarki bez `zoom` (stary Firefox) — @supports: bez powiększenia, ale układ i tak działa.
import { useSyncExternalStore } from "react";
import { Dimensions, Platform } from "react-native";

export type TypUkladu = "telefon" | "tablet" | "desktop";
export interface Uklad {
  typ: TypUkladu;
  /** powiększenie całego interfejsu (CSS zoom); telefon i tablet 1 */
  skala: number;
  /** szerokość / wysokość w pikselach efektywnych (po skali) — w tych jednostkach liczy się cały układ */
  szer: number;
  wys: number;
  /** stały boczny pasek nawigacji zamiast dolnych zakładek (komputer, tablet poziomo) */
  boczneMenu: boolean;
  /** ile kolumn treści ma sens (1 telefon, 2 szeroki tablet/komputer, 3 bardzo szeroki) */
  kolumny: 1 | 2 | 3;
  /** maksymalna szerokość obszaru treści (px efektywne) — treść wyśrodkowana, linie tekstu nie rozjeżdżają się na 1920 px */
  maxTresc: number;
  /** szerokość bocznego paska (0 bez paska) */
  szerMenu: number;
  /** urządzenie z myszą (hover, kursor, kółko) */
  mysz: boolean;
  dotyk: boolean;
  poziomo: boolean;
}

const WEB = Platform.OS === "web" && typeof window !== "undefined" && typeof document !== "undefined";
const zaokr = (v: number, k = 0.05) => Math.round(v / k) * k;

/** Czysta funkcja progów (testowalna bez przeglądarki). Wejście: RZECZYWISTY rozmiar okna w px CSS. */
export function obliczUklad(szerR: number, wysR: number, mysz: boolean, dotyk: boolean): Uklad {
  const krotszy = Math.min(szerR, wysR);
  const typ: TypUkladu = krotszy < 560 ? "telefon" : mysz && szerR >= 1024 ? "desktop" : "tablet";
  // skala tylko na komputerze: szerokość odniesienia 1180 px i wysokość 720 px efektywnych (cały pulpit klubu mieści się bez
  // przewijania nagłówka), granice 1–1,6; zaokrąglenie do 0,05 (stabilna skala przy drobnych zmianach okna)
  const skala = typ === "desktop" ? Math.max(1, Math.min(1.6, zaokr(Math.min(szerR / 1180, wysR / 720)))) : 1;
  const szer = Math.round(szerR / skala), wys = Math.round(wysR / skala);
  const boczneMenu = typ === "desktop" || (typ === "tablet" && szer >= 1000);
  const szerMenu = boczneMenu ? (typ === "desktop" ? 236 : 208) : 0;
  const tresc = szer - szerMenu;
  const kolumny: 1 | 2 | 3 = typ === "telefon" ? 1 : tresc >= 1500 ? 3 : tresc >= 880 ? 2 : 1;
  const maxTresc = typ === "telefon" ? szer : typ === "tablet" ? Math.min(tresc, 1080) : 1240;
  return { typ, skala: +skala.toFixed(2), szer, wys, boczneMenu, kolumny, maxTresc, szerMenu, mysz, dotyk, poziomo: szerR > wysR };
}

/** Wybór wartości wg typu układu: wg(u, { telefon: 14, tablet: 16, desktop: 18 }) (brak klucza → wartość telefonu). */
export function wg<T>(u: Uklad, w: { telefon: T; tablet?: T; desktop?: T }): T {
  return u.typ === "desktop" ? (w.desktop ?? w.tablet ?? w.telefon) : u.typ === "tablet" ? (w.tablet ?? w.telefon) : w.telefon;
}

// ——— stan układu (jeden dla całej aplikacji) ———
const mq = (q: string) => (WEB && window.matchMedia ? window.matchMedia(q).matches : false);
function zmierz(): Uklad {
  if (!WEB) { const d = Dimensions.get("window"); return obliczUklad(d.width, d.height, false, true); }
  const mysz = mq("(hover: hover) and (pointer: fine)");
  const dotyk = mq("(pointer: coarse)") || (navigator as { maxTouchPoints?: number }).maxTouchPoints! > 0 && !mysz;
  return obliczUklad(window.innerWidth, window.innerHeight, mysz, dotyk);
}
let biezacy: Uklad = WEB ? zmierz() : obliczUklad(390, 844, false, true);
const sluchacze = new Set<() => void>();
const subskrybuj = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };

/** Aktualny układ poza Reactem (np. w funkcjach rysujących). */
export const uklad = () => biezacy;
/** Hook: układ ekranu, przeliczany przy zmianie rozmiaru okna / obrocie / przeniesieniu okna na inny monitor. */
export function useUklad(): Uklad { return useSyncExternalStore(subskrybuj, uklad, uklad); }

// ——— instalacja (web): CSS zoom korzenia i okien, wymiary efektywne, devicePixelRatio × skala, mysz ———
let zainstalowano = false;
const opisDpr = WEB ? (Object.getOwnPropertyDescriptor(window, "devicePixelRatio") ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), "devicePixelRatio")) : undefined;
const dprRzeczywisty = (): number => { try { const v = opisDpr?.get ? opisDpr.get.call(window) : opisDpr?.value; return typeof v === "number" && v > 0 ? v : 1; } catch { return 1; } };
/** Rzeczywista gęstość ekranu (bez mnożnika skali) — dla kodu, który sam przelicza piksele urządzenia. */
export const gestoscEkranu = () => (WEB ? dprRzeczywisty() : 1);

const CSS = `
@supports (zoom: 1) {
  /* procenty (#root: 100% × 100%) nie są mnożone przez zoom — korzeń dalej wypełnia okno, a wnętrze liczy się w px efektywnych */
  html.dz-skala #root { zoom: var(--dz-skala); }
  html.dz-skala body > div:not(#root):not([data-dz-bez-skali]) { zoom: var(--dz-skala); }
}
/* mysz: kursor, podświetlenie przy najechaniu, widoczny fokus z klawiatury, cienkie paski przewijania */
@media (hover: hover) and (pointer: fine) {
  [role="button"], [tabindex="0"] { cursor: pointer; }
  /* podświetlenie bez animacji i nie w trakcie przewijania (html.dz-przewija) — wiersze przesuwające się pod kursorem nie wymuszają
     przemalowań w każdej klatce przewijania */
  html:not(.dz-przewija) [role="button"]:hover, html:not(.dz-przewija) [tabindex="0"]:hover { filter: brightness(1.13) saturate(1.05); }
  [role="button"]:active, [tabindex="0"]:active { transform: translateY(1px); }
  [aria-disabled="true"]:hover { filter: none; cursor: default; }
  * { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.22) transparent; }
  ::-webkit-scrollbar { width: 10px; height: 10px; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 6px; border: 2px solid transparent; background-clip: padding-box; }
  ::-webkit-scrollbar-thumb:hover { background-color: rgba(255,255,255,0.32); }
  ::-webkit-scrollbar-track { background: transparent; }
}
:focus-visible { outline: 2px solid #ffce47; outline-offset: 2px; }
[role="button"]:focus:not(:focus-visible), [tabindex="0"]:focus:not(:focus-visible) { outline: none; }
/* kolumny treści (KolumnyUkladu): karty układają się jak w gazecie, żadna nie jest rozcinana między kolumnami */
[data-dz-kolumny="2"], [data-dz-kolumny="3"] { display: block !important; column-gap: 0; }
[data-dz-kolumny="2"] { column-count: 2; }
[data-dz-kolumny="3"] { column-count: 3; }
[data-dz-kolumny="2"] > *, [data-dz-kolumny="3"] > * { break-inside: avoid; -webkit-column-break-inside: avoid; display: flex; }
/* telefon: bez gumowego „odbicia” całej strony i bez przypadkowego zaznaczania przy przytrzymaniu (PWA jak aplikacja) */
html, body { overscroll-behavior: none; }
`;

function zastosuj(u: Uklad) {
  const r = document.documentElement;
  r.style.setProperty("--dz-skala", String(u.skala));
  r.style.setProperty("--dz-uklad", u.typ);
  r.style.setProperty("--dz-arkusz-max", u.typ === "telefon" ? "100%" : `${Math.min(760, u.szer - 32)}px`);
  r.classList.toggle("dz-skala", u.skala !== 1);
  r.classList.toggle("dz-mysz", u.mysz);
  r.dataset.dzUklad = u.typ;
}

/** Wywołać raz na starcie (App.tsx, przed pierwszym renderem). Idempotentne; na natywnych nic nie robi. */
export function zainstalujResponsywnosc() {
  if (!WEB || zainstalowano) return; zainstalowano = true;
  if (!document.getElementById("dz-uklad")) { const el = document.createElement("style"); el.id = "dz-uklad"; el.textContent = CSS; document.head.appendChild(el); }
  zastosuj(biezacy);
  // devicePixelRatio × skala: płótna 2D i sceny 3D (renderer.setPixelRatio(devicePixelRatio)) dostają tyle pikseli, ile naprawdę
  // zajmują po powiększeniu — bez tego obraz 3D na komputerze byłby rozmyty o współczynnik skali
  try { Object.defineProperty(window, "devicePixelRatio", { configurable: true, get: () => dprRzeczywisty() * (biezacy.skala || 1) }); } catch { /* przeglądarka nie pozwala — obraz po prostu mniej ostry */ }
  // Dimensions / useWindowDimensions w pikselach efektywnych (react-native-web mierzy rzeczywiste okno)
  const D = Dimensions as unknown as { get: (k: string) => { width: number; height: number; scale: number; fontScale: number }; addEventListener: (t: string, h: (d: unknown) => void) => { remove: () => void }; removeEventListener: (t: string, h: (d: unknown) => void) => void };
  const getOryg = D.get.bind(D), addOryg = D.addEventListener.bind(D), remOryg = D.removeEventListener.bind(D);
  const przelicz = <T extends { width: number; height: number }>(w: T): T => { const k = biezacy.skala || 1; return k === 1 ? w : { ...w, width: Math.round(w.width / k), height: Math.round(w.height / k) }; };
  D.get = (k: string) => (k === "window" ? przelicz(getOryg(k)) : getOryg(k));
  const mapa = new WeakMap<(d: unknown) => void, (d: unknown) => void>();
  D.addEventListener = (t, h) => { const h2 = (d: unknown) => { const x = d as { window?: { width: number; height: number } }; h(x?.window ? { ...x, window: przelicz(x.window) } : d); }; mapa.set(h, h2); return addOryg(t, h2); };
  D.removeEventListener = (t, h) => remOryg(t, mapa.get(h) ?? h);
  // zmiana rozmiaru: przeliczenie przed słuchaczami react-native-web (nasłuch w fazie przechwytywania na window)
  let ostatniaSzer = window.innerWidth;
  const odswiez = () => { let n = zmierz();
    // klawiatura ekranowa (Android: interactive-widget=resizes-content, iPad) zmniejsza tylko wysokość — nie zmieniamy wtedy typu
    // układu (np. tablet poziomo z klawiaturą nie może nagle stać się „telefonem” i przebudować całego ekranu w trakcie pisania)
    const pole = document.activeElement as HTMLElement | null;
    if (pole && (pole.tagName === "INPUT" || pole.tagName === "TEXTAREA" || pole.isContentEditable) && window.innerWidth === ostatniaSzer && n.typ !== biezacy.typ) n = { ...biezacy, wys: n.wys };
    ostatniaSzer = window.innerWidth;
    const zm = n.typ !== biezacy.typ || n.skala !== biezacy.skala || n.szer !== biezacy.szer || n.wys !== biezacy.wys || n.mysz !== biezacy.mysz;
    if (!zm) return; biezacy = n; zastosuj(n); sluchacze.forEach((f) => f()); };
  window.addEventListener("resize", odswiez, true);
  window.visualViewport?.addEventListener("resize", odswiez);
  window.addEventListener("orientationchange", odswiez);
  try { window.matchMedia("(hover: hover) and (pointer: fine)").addEventListener("change", odswiez); } catch { /* stary Safari */ }
  zainstalujKolko();
}

// ——— kółko myszy nad poziomymi listami (chipy, zakładki, karuzele): przewija w bok bez Shift ———
// Globalny nasłuch kółka zostaje pasywny (przewijanie strony nie czeka na JS); aktywny nasłuch dostaje tylko poziomy pasek,
// nad którym właśnie jest kursor.
function zainstalujKolko() {
  const OZN = "__dzKolko";
  let zwykle = new WeakSet<Element>(); // elementy sprawdzone (bez poziomego przewijania) — czyszczone co kilka sekund
  setInterval(() => { zwykle = new WeakSet(); }, 4000);
  // w trakcie przewijania kółkiem: bez podświetlenia hover (klasa html.dz-przewija na 160 ms po ostatnim ruchu kółka)
  let tPrz: ReturnType<typeof setTimeout> | undefined; const korzen = document.documentElement;
  document.addEventListener("wheel", () => { if (!biezacy.mysz) return; if (!tPrz) korzen.classList.add("dz-przewija"); else clearTimeout(tPrz); tPrz = setTimeout(() => { tPrz = undefined; korzen.classList.remove("dz-przewija"); }, 160); }, { passive: true });
  document.addEventListener("mouseover", (e) => {
    if (!biezacy.mysz) return;
    for (let el = e.target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
      if ((el as unknown as Record<string, boolean>)[OZN] || zwykle.has(el)) return;
      const cs = getComputedStyle(el);
      if (cs.overflowY === "auto" || cs.overflowY === "scroll") { zwykle.add(el); return; } // pionowa lista — dalej w górę nie szukamy
      if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 2 && !(cs.overflowY === "auto" || cs.overflowY === "scroll")) {
        (el as unknown as Record<string, boolean>)[OZN] = true;
        const pasek = el;
        pasek.addEventListener("wheel", (w) => {
          if (w.shiftKey || Math.abs(w.deltaX) > Math.abs(w.deltaY)) return;
          const maks = pasek.scrollWidth - pasek.clientWidth;
          if ((w.deltaY > 0 && pasek.scrollLeft >= maks - 1) || (w.deltaY < 0 && pasek.scrollLeft <= 0)) return; // koniec paska → strona przewija się dalej
          pasek.scrollLeft += w.deltaY; w.preventDefault();
        }, { passive: false });
        return;
      }
      zwykle.add(el);
    }
  }, { passive: true });
}
