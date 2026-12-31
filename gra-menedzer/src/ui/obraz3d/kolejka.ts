// Obrazy 3D („wygląd 3D, koszt 2D”) — planowanie renderów w bezczynności (bez three.js: w paczce startowej).
// Render obrazu (strój, strój na zawodniku, zdjęcie drużyny) zajmuje wątek główny na 50–400 ms, więc rusza dopiero, gdy
// przeglądarka nie ma nic pilniejszego (requestIdleCallback). Safari na iOS nie ma requestIdleCallback — zapas: klatka
// animacji + krótka przerwa (gest i przewijanie zdążą się narysować). W tle (karta ukryta) nic się nie renderuje.

import { PILNE, ZWYKLE, zaplanuj } from "../magazyn/planer";

type Idle = (f: (d: { timeRemaining(): number; didTimeout: boolean }) => void, o?: { timeout: number }) => number;

/** Promise spełniony w najbliższej chwili bezczynności (najpóźniej po `limitMs`). */
export function bezczynnosc(limitMs = 1200): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const ric = (window as unknown as { requestIdleCallback?: Idle }).requestIdleCallback;
  const widoczna = () => typeof document === "undefined" || document.visibilityState !== "hidden";
  return new Promise<void>((ok) => {
    const start = Date.now();
    const sprobuj = () => {
      // karta w tle: czekamy na powrót (iOS ubija karty w tle, które zajmują pamięć GPU)
      if (!widoczna()) { const f = () => { if (widoczna()) { document.removeEventListener("visibilitychange", f); setTimeout(sprobuj, 250); } }; document.addEventListener("visibilitychange", f); return; }
      if (ric) ric(() => ok(), { timeout: Math.max(50, limitMs - (Date.now() - start)) });
      else if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(() => setTimeout(ok, 34));
      else setTimeout(ok, 50);
    };
    sprobuj();
  });
}

/** Szeregowa kolejka prac: każda czeka na bezczynność, prace pilne (ktoś patrzy na placeholder) idą przed zaległymi.
 *  2.1.22 (sesja 2): wszystkie kolejki (stroje, obrazy przedmiotów i postaci) idą przez wspólny planer (ui/magazyn/planer) —
 *  najwyżej jeden ciężki render na slot bezczynności w całej grze, nie po jednym na kolejkę. */
export class KolejkaBezczynnosci {
  private ile = 0;
  /** 2.1.25: nazwa prac w diagnostyce planera (stanPlanera().prace) */
  constructor(private readonly nazwa = "obraz") {}
  /** liczba prac w kolejce (diagnostyka) */
  get dlugosc() { return this.ile; }
  dodaj<T>(praca: () => Promise<T>, o: { pilne?: boolean; limitMs?: number } = {}): Promise<T> {
    this.ile++;
    return zaplanuj(praca, { priorytet: o.pilne ? PILNE : ZWYKLE, ciezka: true, limitMs: o.limitMs ?? (o.pilne ? 300 : 1500), nazwa: this.nazwa }).wynik.finally(() => { this.ile--; });
  }
}

/** 2.3.0 (pamięć telefonu): obraz dla ekranu, który gracz już zamknął, nie powstaje. Zlecający podaje `czeka` (czy jeszcze patrzy); praca z kolejki sprawdza tu, czy ktokolwiek został.
 *  Bez tego po wyjściu z karty klubu do tabeli gra robiła dalej zdjęcia jego strojów i trzymała na karcie 150 MB. Zlecenie bez `czeka` (na zapas) jest zawsze potrzebne. */
export class Czekajacy {
  private m = new Map<string, Set<(() => boolean) | undefined>>();
  dodaj(k: string, czeka?: () => boolean): void { let s = this.m.get(k); if (!s) this.m.set(k, (s = new Set())); s.add(czeka); }
  potrzebny(k: string): boolean { const s = this.m.get(k); if (!s) return true; for (const f of s) { try { if (!f || f()) return true; } catch { return true; } } return false; }
  koniec(k: string): void { this.m.delete(k); }
}

/** Gęstość pikseli urządzenia (rozdzielczość obrazu wg DPR) — ograniczona, żeby obraz nie zjadał pamięci (iPhone DPR 3). */
export function dprObrazu(maks = 3): number {
  const d = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return Math.max(1, Math.min(maks, d));
}

/** Krótki, stabilny skrót tekstu (klucz pamięci obrazów): dwa niezależne hasze 32-bit + długość. */
export function haszKlucza(t: string): string {
  let h1 = 2166136261, h2 = 5381;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}${t.length.toString(36)}`;
}
