// Stan głosów gry (mały moduł w paczce startowej): czy modele są pobrane, czy włączone, własne głosy osób
// (trener gracza z ekranu generatora), odblokowanie dźwięku na iPhonie. Ciężki silnik (worker, WASM, odtwarzanie)
// ładowany leniwie: silnikGlosow().
import type { WlasnyGlos } from "./generator";
import { imieINazwisko } from "../../engine/odmiana";
import { dnaTreneraGracza, wiekTreneraGracza } from "../wiekOsoby";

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
// osoby znane ze stanu gry (kto → DNA, wiek, region): głos spójny z wyglądem 3D i z pochodzeniem
export interface OsobaGlosu { dna?: number; wiek?: number; region?: string }
const OSOBY = new Map<string, OsobaGlosu>();
export const osobaGlosu = (kto: string | undefined) => (kto ? OSOBY.get(kto) : undefined);
type StanLuzny = { trener?: string; trenerDna?: number; trenerMiasto?: string; glosTrenera?: unknown; mojKlub?: string; kluby?: Record<string, { zawodnicy?: string[]; przynaleznosc?: { woj?: string }; miasto?: string } | undefined>; zawodnicy?: Record<string, { imie?: string; nazwisko?: string; wiek?: number; dna?: number } | undefined> };
/** Wołane po wczytaniu gry (zapis.ts) i z ekranu generatora: głos trenera gracza (własny lub z jego DNA) i DNA zawodników
 *  własnej kadry (mow() dostaje zwykle tylko imię i nazwisko). */
export function zarejestrujGlosyZeStanu(s: StanLuzny) {
  if (!s) return;
  const k = s.mojKlub ? s.kluby?.[s.mojKlub] : undefined;
  const region = k?.przynaleznosc?.woj ?? k?.miasto;
  if (s.trener) { ustawWlasnyGlos(s.trener, s.glosTrenera as WlasnyGlos | undefined); // G21 (2.1.26): także wiek — szatnia, mecz i trening (mow bez wieku) mówiły innym głosem niż konferencja i rozmowy (z wiekiem)
    let wiek: number | undefined; try { wiek = typeof (s as { sezon?: unknown }).sezon === "number" ? wiekTreneraGracza(s as never) : undefined; } catch { /* stan niepełny */ }
    OSOBY.set(s.trener, { dna: dnaTreneraGracza(s), wiek, region: s.trenerMiasto ?? region }); }
  for (const id of k?.zawodnicy ?? []) {
    const z = s.zawodnicy?.[id]; if (!z?.imie || !z.nazwisko) continue;
    const o: OsobaGlosu = { dna: z.dna, wiek: z.wiek, region };
    OSOBY.set(id, o); OSOBY.set(`${z.imie} ${z.nazwisko}`, o); OSOBY.set(z.imie + z.nazwisko, o);
  }
}

const SLUCH = new Set<() => void>();
export function subskrybujGlosy(f: () => void) { SLUCH.add(f); return () => { SLUCH.delete(f); }; }
export function powiadom() { for (const f of SLUCH) { try { f(); } catch { /* */ } } }

let silnik: Promise<typeof import("./silnik")> | null = null;
/** Leniwe wczytanie silnika (osobny kawałek JS: worker, odtwarzanie, pobieranie). */
export function silnikGlosow() { silnik ??= import("./silnik"); return silnik; }

// pkt 42 (sesja 7): odpowiedź impulsowa obiektu meczu (stadion / hala) dla spikera — dźwięk meczu ma własny AudioContext,
// więc oddaje surowe próbki IR, a silnik głosów składa z nich własny ConvolverNode. null = brak meczu (spiker na sucho).
export interface PoglosObiektu { l: Float32Array; r: Float32Array; sr: number; rt60: number; /** komentator przy boisku (hala, plaża), nie w kabinie */ otwarte?: boolean;
  /** sesja 7: geometria dla nagłośnienia spikera — średnia odległość widza od środka [m], pojemność, hala */ odleglosc?: number; pojemnosc?: number; hala?: boolean }
let poglosObiektu: PoglosObiektu | null = null; const sluchaczePoglosu = new Set<(p: PoglosObiektu | null) => void>();
export function ustawPoglosObiektu(p: PoglosObiektu | null) { poglosObiektu = p; for (const f of sluchaczePoglosu) f(p); }
export function sluchajPoglosuObiektu(f: (p: PoglosObiektu | null) => void) { sluchaczePoglosu.add(f); f(poglosObiektu); return () => sluchaczePoglosu.delete(f); }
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

// ——— pkt 50 (sesja 7): głośność głosów (komentarz, spiker, rozmowy) — osobno od muzyki, trybun i efektów ———
const sluchGl = new Set<(v: number) => void>();
/** Głośność głosów 0..1 (domyślnie 1). */
export function glosnoscGlosow(): number { const v = Number(czytaj("dz_glosnoscGlosow") ?? "1"); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; }
export function ustawGlosnoscGlosow(v: number): void { const x = Math.max(0, Math.min(1, v)); pisz("dz_glosnoscGlosow", String(x)); sluchGl.forEach((f) => { try { f(x); } catch { /* */ } }); }
export const sluchajGlosnosciGlosow = (f: (v: number) => void) => { sluchGl.add(f); return () => { sluchGl.delete(f); }; };
