// Stan głosów gry (mały moduł w paczce startowej): czy modele są pobrane, czy włączone, własne głosy osób
// (trener gracza z ekranu generatora), odblokowanie dźwięku na iPhonie. Ciężki silnik (worker, WASM, odtwarzanie)
// ładowany leniwie: silnikGlosow().
import type { WlasnyGlos } from "./generator";

export const CACHE_GLOSOW = "dziewiatka-glosy-v1";
const LS = () => (typeof window !== "undefined" ? window.localStorage : undefined);
const czytaj = (k: string) => { try { return LS()?.getItem(k) ?? null; } catch { return null; } };
const pisz = (k: string, v: string | null) => { try { if (v === null) LS()?.removeItem(k); else LS()?.setItem(k, v); } catch { /* tryb prywatny */ } };

export interface ZapisanyManifest { wersja: number; rozmiar: number; pliki: Record<string, string>; data: string }
/** Adres folderu z głosami na stronie gry (obok index.html; działa też w podkatalogu GitHub Pages). */
export function bazaGlosow(): string {
  if (typeof document === "undefined") return "./glosy/";
  return new URL("glosy/", document.baseURI).href;
}
export function manifestPobranych(): ZapisanyManifest | null { try { return JSON.parse(czytaj("dz_glosy_manifest") ?? "null"); } catch { return null; } }
export function zapiszManifest(m: ZapisanyManifest | null) { pisz("dz_glosy_manifest", m ? JSON.stringify(m) : null); powiadom(); }
export const glosyPobrane = () => !!manifestPobranych();
/** Czy przeglądarka udźwignie głosy neuronowe (WASM, Web Worker, Cache Storage, rozpakowywanie gzip, Web Audio). */
export function glosyObslugiwane(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return typeof WebAssembly === "object" && typeof Worker === "function" && "caches" in w && typeof w.DecompressionStream === "function" && !!(w.AudioContext || w.webkitAudioContext);
}
export const glosyWlaczone = () => czytaj("dz_glosy_neuronowe") !== "0";
export function ustawGlosyWlaczone(w: boolean) { pisz("dz_glosy_neuronowe", w ? "1" : "0"); powiadom(); }
/** Głosy neuronowe w użyciu: pobrane, włączone i obsługiwane (inaczej gra mówi głosem systemowym). */
export const glosyAktywne = () => glosyPobrane() && glosyWlaczone() && glosyObslugiwane() && !awariaSilnika;
let awariaSilnika = false;
export function zglosAwarie() { awariaSilnika = true; powiadom(); }

// własne głosy osób (trener gracza) — trzymane w stanie gry; tu kopia robocza dla mow()
const WLASNE = new Map<string, WlasnyGlos>();
export function ustawWlasnyGlos(kto: string, g: WlasnyGlos | undefined) { if (g) WLASNE.set(kto, g); else WLASNE.delete(kto); powiadom(); }
export const wlasnyGlos = (kto: string | undefined) => (kto ? WLASNE.get(kto) : undefined);
/** Wołane po wczytaniu gry / zmianie trenera: przenosi głos trenera ze stanu gry. */
export function zarejestrujGlosyZeStanu(s: { trener?: string; glosTrenera?: WlasnyGlos }) { if (s.trener) ustawWlasnyGlos(s.trener, s.glosTrenera); }

const SLUCH = new Set<() => void>();
export function subskrybujGlosy(f: () => void) { SLUCH.add(f); return () => { SLUCH.delete(f); }; }
export function powiadom() { for (const f of SLUCH) { try { f(); } catch { /* */ } } }

let silnik: Promise<typeof import("./silnik")> | null = null;
/** Leniwe wczytanie silnika (osobny kawałek JS: worker, odtwarzanie, pobieranie). */
export function silnikGlosow() { silnik ??= import("./silnik"); return silnik; }

// Web Audio głosów: wspólny kontekst tworzony synchronicznie (iPhone pozwala go uruchomić tylko w geście użytkownika)
let ctxAudio: AudioContext | null = null;
export function kontekstAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctxAudio) { const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; ctxAudio = new AC({ latencyHint: "interactive" }); }
    if (ctxAudio.state === "suspended") void ctxAudio.resume();
  } catch { return null; }
  return ctxAudio;
}
// przy pierwszych dotknięciach: odblokuj dźwięk i rozgrzej silnik w tle (wczytanie modeli trwa kilka sekund)
if (typeof window !== "undefined" && glosyAktywne()) {
  const odblokuj = () => { kontekstAudio(); void silnikGlosow().then((m) => m.rozgrzej()).catch(() => undefined); };
  for (const ev of ["touchend", "click", "keydown"]) window.addEventListener(ev, odblokuj, { once: true, passive: true });
}
