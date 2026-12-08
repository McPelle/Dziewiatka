// Obrazy 3D („wygląd 3D, koszt 2D”) — planowanie renderów w bezczynności (bez three.js: w paczce startowej).
// Render obrazu (strój, strój na zawodniku, zdjęcie drużyny) zajmuje wątek główny na 50–400 ms, więc rusza dopiero, gdy
// przeglądarka nie ma nic pilniejszego (requestIdleCallback). Safari na iOS nie ma requestIdleCallback — zapas: klatka
// animacji + krótka przerwa (gest i przewijanie zdążą się narysować). W tle (karta ukryta) nic się nie renderuje.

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

/** Szeregowa kolejka prac: każda czeka na bezczynność, prace pilne (ktoś patrzy na placeholder) idą przed zaległymi. */
export class KolejkaBezczynnosci {
  private pilne: (() => void)[] = [];
  private zwykle: (() => void)[] = [];
  private trwa = false;
  /** liczba prac w kolejce (diagnostyka) */
  get dlugosc() { return this.pilne.length + this.zwykle.length + (this.trwa ? 1 : 0); }
  dodaj<T>(praca: () => Promise<T>, o: { pilne?: boolean; limitMs?: number } = {}): Promise<T> {
    return new Promise<T>((ok, blad) => {
      const krok = () => { bezczynnosc(o.limitMs ?? (o.pilne ? 300 : 1500)).then(praca).then(ok, blad).finally(() => { this.trwa = false; this.dalej(); }); };
      (o.pilne ? this.pilne : this.zwykle).push(krok);
      this.dalej();
    });
  }
  private dalej() {
    if (this.trwa) return;
    const f = this.pilne.shift() ?? this.zwykle.shift();
    if (!f) return;
    this.trwa = true; f();
  }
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
