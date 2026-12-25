// Obrazy 3D — budżety pamięci w MB (2.1.25, G24: pamięć przy długim przeglądaniu klubów i zawodników; Safari na iPhonie ubijał kartę).
// Bez three.js (lekki moduł). Pamięci podręczne „per zawodnik / klub” (tekstury morfów renderera obrazów, przekroje i pierścienie
// opasek, …) liczą bajty i trzymają się limitu w MB zamiast liczby wpisów (jeden wpis to od kilku kB do 20 MB). Na słabym telefonie
// (profil „Słaby”, iPhone/iPad, ≤ 4 GB pamięci) limity są mniejsze. Wpis wyrzucony z pamięci liczy się przy następnym użyciu od nowa
// z tych samych danych — deterministycznie, więc obraz jest piksel w piksel ten sam (tylko trochę więcej pracy przy ponownym wejściu).
// Wspólne zwalnianie: zejście karty w tło (visibilitychange → hidden) i ZWLOKA_MS bez żadnego obrazu 3D (portrety, stroje, zdjęcia)
// — wołane są zarejestrowane zwalniacze (zwolnijPamieci3D). Obrazy już gotowe (PamiecObrazow — adresy blob:) zostają: bez migania.
import { profilAktywny } from "../jakosc4k/profil";
import { wstrzymajObrazy3D } from "./wstrzymanie";

let slabe: boolean | null = null;
/** Słabe urządzenie dla pamięci: profil grafiki „Słaby”, iPhone/iPad (limit pamięci WebContent w Safari) albo ≤ 4 GB pamięci. */
export function slabeUrzadzenie(): boolean {
  if (slabe != null) return slabe;
  try {
    const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : null;
    if (!nav) return (slabe = false);
    const ios = /iPhone|iPad|iPod/.test(nav.userAgent ?? "") || (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1);
    slabe = ios || (nav.deviceMemory ?? 8) <= 4 || profilAktywny().profil === "slaby";
  } catch { slabe = false; }
  return slabe;
}
/** Podmiana wyniku (testy parytetu). null — wykrycie od nowa. */
export function ustawSlabeUrzadzenie(v: boolean | null) { slabe = v; }

/** Limity w MB: [pełny, słaby telefon]. */
export const LIMITY_MB = {
  /** tekstury morfów (Float32 na wierzchołek × cel morfu) trzymane przez renderer obrazów 3D między pracami; słaby telefon 32 MB —
   *  komplet jednego stroju (koszulka modelu 20 MB + reszta ~7 MB) mieści się, kolejne stroje nie liczą tekstur od nowa */
  morfy: [64, 32],
  /** przekroje getra (opaski3d) — odcinki z wagami kości */
  przekroje: [12, 4],
  /** geometrie pierścieni opasek/taśmy (opaski3d) */
  opaski: [16, 6],
} as const satisfies Record<string, readonly [number, number]>;
export type RodzajLimitu = keyof typeof LIMITY_MB;
/** Limit w bajtach dla rodzaju pamięci (wg urządzenia). */
export function limitBajtow(r: RodzajLimitu): number { const [p, s] = LIMITY_MB[r]; return (slabeUrzadzenie() ? s : p) * 1048576; }

/** Bajty geometrii (atrybuty, morfy, indeks) — szacunek pamięci JS (ArrayBuffer) jednego wpisu. */
export function bajtyGeometrii(g: { attributes?: Record<string, { array?: { byteLength?: number } }>; morphAttributes?: Record<string, { array?: { byteLength?: number } }[]>; index?: { array?: { byteLength?: number } } | null } | null | undefined): number {
  if (!g) return 0; let b = 0;
  for (const a of Object.values(g.attributes ?? {})) b += a?.array?.byteLength ?? 0;
  for (const l of Object.values(g.morphAttributes ?? {})) for (const a of l ?? []) b += a?.array?.byteLength ?? 0;
  b += g.index?.array?.byteLength ?? 0;
  return b;
}

/** Pamięć podręczna LRU z limitem w bajtach (rozmiar wpisu podaje wywołujący). `poUsunieciu` — sprzątanie wyrzuconego wpisu. */
export class PamiecMB<K, V> {
  private m = new Map<K, { v: V; b: number }>(); bajty = 0; wyrzucone = 0;
  constructor(readonly nazwa: string, private limit: () => number, private poUsunieciu?: (v: V, k: K) => void) { rejestr.add(this as unknown as Pamiec); }
  get rozmiar() { return this.m.size; }
  get(k: K): V | undefined { const w = this.m.get(k); if (!w) return undefined; this.m.delete(k); this.m.set(k, w); return w.v; }
  has(k: K) { return this.m.has(k); }
  set(k: K, v: V, b: number): V {
    const st = this.m.get(k); if (st) { this.m.delete(k); this.bajty -= st.b; if (st.v !== v) this.poUsunieciu?.(st.v, k); }
    this.m.set(k, { v, b }); this.bajty += b; this.przytnij(this.limit()); return v;
  }
  /** Wyrzuca najdawniej używane, aż bajty ≤ do (najnowszy wpis zostaje, gdy do > 0). */
  przytnij(dop: number) {
    while (this.bajty > dop && this.m.size > (dop > 0 ? 1 : 0)) {
      const [k, w] = this.m.entries().next().value as [K, { v: V; b: number }];
      this.m.delete(k); this.bajty -= w.b; this.wyrzucone++; try { this.poUsunieciu?.(w.v, k); } catch { /* */ }
    }
  }
  /** Zwolnienie całej pamięci (karta w tle / bezczynność). */
  wyczysc() { this.przytnij(0); }
}
interface Pamiec { nazwa: string; rozmiar: number; bajty: number; wyrzucone: number; wyczysc(): void }
const rejestr = new Set<Pamiec>();
const zwalniacze = new Map<string, () => void>();
/** Dodatkowe sprzątanie przy zwolnieniu pamięci (np. renderer obrazów 3D: tekstury morfów). */
export function poZwolnieniuPamieci(nazwa: string, f: () => void) { zwalniacze.set(nazwa, f); }

export const diagBudzetu = { zwolnienia: 0, ostatnie: "", ostatnieMB: 0 };
/** Stan pamięci MB (diagnostyka __dzObraz3d.stan().budzet). */
export function stanBudzetu(): Record<string, unknown> {
  const o: Record<string, unknown> = { slabe: slabeUrzadzenie(), ...diagBudzetu };
  for (const p of rejestr) o[p.nazwa] = { wpisy: p.rozmiar, MB: Math.round(p.bajty / 104857.6) / 10, wyrzucone: p.wyrzucone };
  return o;
}
/** Zwalnia pamięci MB i woła zwalniacze. Zwraca zwolnione MB (pamięci MB). */
export function zwolnijPamieci3D(powod: string): number {
  let b = 0; for (const p of rejestr) { b += p.bajty; p.wyczysc(); }
  for (const f of zwalniacze.values()) { try { f(); } catch { /* */ } }
  diagBudzetu.zwolnienia++; diagBudzetu.ostatnie = powod; diagBudzetu.ostatnieMB = Math.round(b / 104857.6) / 10;
  return b / 1048576;
}

// ——— bezczynność: ZWLOKA_MS bez żadnej pracy obrazów 3D → zwolnienie ———
/** Ile ms bez obrazów 3D (portretów, strojów, zdjęć), zanim pamięci zostaną zwolnione: 3 min (słaby telefon: 90 s). */
export const zwlokaMs = () => (slabeUrzadzenie() ? 90_000 : 180_000);
let ostatniaPraca = 0, zwolnionePo = true, zegar: ReturnType<typeof setTimeout> | null = null;
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
/** Renderer obrazów 3D odnotowuje każdą pracę — po zwloce bez prac pamięci zostaną zwolnione. */
export function odnotujPrace3D() {
  ostatniaPraca = teraz(); zwolnionePo = false;
  if (zegar || typeof setTimeout === "undefined") return;
  const sprawdz = () => {
    zegar = null; if (zwolnionePo) return;
    const zostalo = ostatniaPraca + zwlokaMs() - teraz();
    if (zostalo <= 0) { zwolnionePo = true; zwolnijPamieci3D("bezczynność"); return; }
    zegar = setTimeout(sprawdz, Math.max(1000, zostalo));
  };
  zegar = setTimeout(sprawdz, zwlokaMs());
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { zwolnionePo = true; zwolnijPamieci3D("karta w tle"); } });
// pomiary w przeglądarce (scripts/testy-gry/e2e4/pierwszyPortret.js): stan pamięci MB i zwolnienie na żądanie
// wstrzymaj: prace obrazów 3D czekają (jak przy oknie 360°) — pomiar pamięci między pracami (stabilnosc.js DZ_MIEDZY_PRACAMI)
if (typeof window !== "undefined") (window as unknown as { __dzPamiec3d?: unknown }).__dzPamiec3d = { stan: stanBudzetu, zwolnij: (powod = "pomiar") => zwolnijPamieci3D(powod), wstrzymaj: wstrzymajObrazy3D };
