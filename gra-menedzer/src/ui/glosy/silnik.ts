// Silnik głosów neuronowych (kawałek ładowany leniwie): pobieranie modeli z naszej strony do Cache Storage (pasek
// postępu, sumy SHA-256), Web Worker syntezy, kolejka wypowiedzi (jak speechSynthesis), przerywanie, odtwarzanie
// strumieniowe przez Web Audio (fraza gra, gdy kolejna się liczy), pamięć podręczna gotowych kwestii (powtarzalne
// zapowiedzi spikera, okrzyki, nazwiska), przyciszanie trybun na czas mówienia, odrzucanie przeterminowanych
// kwestii komentatora (mecz nie czeka na głos).
import { glosnoscGlosow, sluchajGlosnosciGlosow, sluchajPoglosuObiektu } from "./stan";
import { KOD_WORKERA_GLOSOW } from "./workerKod";
import type { DoWorkeraGlosu, ZWorkeraGlosu } from "./worker";
import { CACHE_GLOSOW, bazaGlosow, glosyAktywne, kontekstAudio, manifestPobranych, powiadom, zapiszManifest, zglosAwarie, type ZapisanyManifest } from "./stan";
import { parametryWypowiedzi, type Emocje, type ModelGlosu, type ProfilGlosu, type RolaGlosu, type Wypowiedz } from "./generator";
import { mowienieKomentatora } from "../leniwe/dzwiekPrzestrzenny";
import { tekstZAliasami } from "../../data/aliasyNazwKlubow";

// ———————————————————————— pobieranie ————————————————————————
export interface PlikManifestu { nazwa: string; rozmiar: number; sha256: string }
export interface Manifest { wersja: number; rozmiar: number; pliki: PlikManifestu[]; modele: Record<string, { plik: string }> }

export async function manifestStrony(): Promise<Manifest> {
  const r = await fetch(bazaGlosow() + "manifest.json", { cache: "no-store" });
  if (!r.ok) throw new Error("Głosy nie są dostępne na stronie gry.");
  return r.json();
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

let pobieranie: Promise<void> | null = null;
/** Pobiera głosy (raz; potem działają offline). postep(bajty, razem). */
export function pobierzGlosy(postep: (zrobione: number, razem: number) => void): Promise<void> {
  pobieranie ??= (async () => {
    const m = await manifestStrony();
    const c = await caches.open(CACHE_GLOSOW);
    let zrobione = 0;
    for (const p of m.pliki) {
      const url = bazaGlosow() + p.nazwa;
      const juz = await c.match(url);
      if (juz && juz.headers.get("x-sha256-ok") === p.sha256) { zrobione += p.rozmiar; postep(zrobione, m.rozmiar); continue; }
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok || !r.body) throw new Error(`Nie udało się pobrać: ${p.nazwa}`);
      const czytnik = r.body.getReader(); const kawalki: Uint8Array[] = []; let n = 0;
      for (;;) { const { done, value } = await czytnik.read(); if (done) break; kawalki.push(value); n += value.length; postep(zrobione + n, m.rozmiar); }
      const b = new Uint8Array(n); let o = 0; for (const k of kawalki) { b.set(k, o); o += k.length; }
      const sum = hex(await crypto.subtle.digest("SHA-256", b));
      if (sum !== p.sha256) throw new Error(`Uszkodzony plik ${p.nazwa} — spróbuj ponownie.`);
      await c.put(url, new Response(b, { headers: { "content-type": p.nazwa.endsWith(".mjs") ? "text/javascript" : "application/octet-stream", "x-sha256-ok": p.sha256 } }));
      zrobione += p.rozmiar; postep(zrobione, m.rozmiar);
    }
    try { await (navigator.storage as unknown as { persist?: () => Promise<boolean> })?.persist?.(); } catch { /* */ }
    const pliki: Record<string, string> = { ort: "ort/ort.wasm.bundle.min.mjs", wasm: "ort/ort-wasm-simd-threaded.wasm.gz" };
    for (const [k, v] of Object.entries(m.modele)) pliki[k] = v.plik;
    zapiszManifest({ wersja: m.wersja, rozmiar: m.rozmiar, pliki, data: new Date().toISOString() });
  })().finally(() => { pobieranie = null; });
  return pobieranie;
}
export async function usunGlosy() {
  zatrzymaj(); worker?.terminate(); worker = null; gotowy = false;
  try { await caches.delete(CACHE_GLOSOW); } catch { /* */ }
  zapiszManifest(null);
}
export const zajetoMB = () => (manifestPobranych()?.rozmiar ?? 0) / 1048576;

// ———————————————————————— worker ————————————————————————
let worker: Worker | null = null, gotowy = false, nastId = 1;
const oczekujace = new Map<number, Zadanie>();
interface Fraza { buf: AudioBuffer; sucha: number; pauza: number }
interface Zadanie { id: number; klucz: string; rola: RolaGlosu; /** sesja 7: megafon — bez pogłosu trybun */ megafon?: boolean; frazy: Fraza[]; koniec: boolean; anulowane: boolean; cichy?: boolean; start?: number; zakonczone?: () => void; t0: number; msPierwszej?: number }
export const pomiary: { pierwszaFrazaMs: number[]; trafieniaCache: number; pominiete: number; bledy: string[] } = { pierwszaFrazaMs: [], trafieniaCache: 0, pominiete: 0, bledy: [] };

function zapewnijWorker(m: ZapisanyManifest): Worker {
  if (worker) return worker;
  const url = URL.createObjectURL(new Blob([KOD_WORKERA_GLOSOW], { type: "text/javascript" }));
  worker = new Worker(url);
  worker.onmessage = (e: MessageEvent) => odbierz(e.data as ZWorkeraGlosu);
  worker.onerror = () => { zglosAwarie(); };
  // worker oddaje dźwięk od razu w częstotliwości AudioContext (własne przepróbkowanie sinc; Safari robi to liniowo → syk)
  wyslij({ typ: "start", baza: bazaGlosow(), cache: CACHE_GLOSOW, pliki: m.pliki, sr: kontekstAudio()?.sampleRate });
  return worker;
}
const wyslij = (m: DoWorkeraGlosu) => { worker?.postMessage(m); planujUspienie(); };
// Pamięć telefonu (src/ui/stabilnosc): worker z dwoma modelami i runtime WASM zajmuje setki MB — iOS ubija za to kartę gry.
// Po 2 min bez mówienia i od razu po zejściu aplikacji w tło worker jest zamykany (następna kwestia uruchomi go ponownie).
let uspienie: ReturnType<typeof setTimeout> | null = null;
function uspij() {
  if (uspienie) { clearTimeout(uspienie); uspienie = null; }
  if (!worker) return;
  if (oczekujace.size) { planujUspienie(); return; }
  try { worker.terminate(); } catch { /* */ }
  worker = null; gotowy = false;
}
function planujUspienie() { if (uspienie) clearTimeout(uspienie); uspienie = setTimeout(uspij, 120000); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return;
  for (const z of oczekujace.values()) { z.anulowane = true; z.koniec = true; z.zakonczone?.(); }
  oczekujace.clear(); PAMIEC.clear(); pamiecSek = 0; uspij();
});

function odbierz(d: ZWorkeraGlosu) {
  if (d.typ === "gotowy") { gotowy = true; powiadom(); return; }
  if (d.typ === "blad") {
    pomiary.bledy.push(d.blad);
    if (/WebAssembly|wasm|DecompressionStream|nie można wczytać/i.test(d.blad)) zglosAwarie();
    if (d.id !== undefined) { const z = oczekujace.get(d.id); if (z) { z.koniec = true; oczekujace.delete(d.id); z.zakonczone?.(); } }
    return;
  }
  const z = oczekujace.get(d.id); if (!z) return;
  if (d.typ === "fraza") {
    if (z.anulowane) return;
    const ctx = kontekstAudio(); if (!ctx) return;
    const buf = ctx.createBuffer(1, d.pcm.length, d.sr); buf.getChannelData(0).set(d.pcm);
    z.msPierwszej ??= performance.now() - z.t0;
    const f = { buf, sucha: d.sucha / d.sr, pauza: d.pauza };
    z.frazy.push(f); if (!z.cichy) zagraj(z, f);
  } else if (d.typ === "koniec") {
    z.koniec = true; oczekujace.delete(z.id);
    if (!z.anulowane && z.frazy.length) zapamietaj(z.klucz, z.frazy);
    if (z.msPierwszej) { pomiary.pierwszaFrazaMs.push(Math.round(z.msPierwszej)); if (pomiary.pierwszaFrazaMs.length > 50) pomiary.pierwszaFrazaMs.shift(); }
    z.zakonczone?.();
  }
}

// ———————————————————————— odtwarzanie ————————————————————————
let kursor = 0; // czas (AudioContext) końca ostatniej zaplanowanej frazy
const zrodla = new Set<AudioBufferSourceNode>();
let wyjscie: GainNode | null = null, koniecMowienia: ReturnType<typeof setTimeout> | null = null, mowi = false;
function zagraj(z: Zadanie, f: Fraza) {
  const ctx = kontekstAudio(); if (!ctx) return;
  wyjscie ??= (() => { const g = ctx.createGain(); g.gain.value = glosnoscGlosow(); g.connect(ctx.destination); sluchajGlosnosciGlosow((v) => { g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }); return g; })(); // pkt 50: suwak „Głosy”
  const t = Math.max(ctx.currentTime + 0.03, kursor);
  z.start ??= t;
  const s = ctx.createBufferSource(); s.buffer = f.buf; s.connect(wyjscie); s.start(t);
  if (z.rola === "spiker") { const w = wysylkaSpikera(ctx, wyjscie); if (w && !z.megafon) s.connect(w); } // megafon: jedna tuba przy linii, nie głośniki trybun
  // sesja 7: komentator przy boisku (hala, plaża — stolik przy linii, nie kabina) — mikrofon łapie trochę akustyki obiektu
  else if (z.rola === "komentator") { const w = wysylkaKomentatora(ctx, wyjscie); if (w) s.connect(w); }
  zrodla.add(s); s.onended = () => { zrodla.delete(s); };
  kursor = t + f.sucha + f.pauza;
  if (!mowi) { mowi = true; try { mowienieKomentatora(true); } catch { /* */ } }
  if (koniecMowienia) clearTimeout(koniecMowienia);
  koniecMowienia = setTimeout(() => { mowi = false; try { mowienieKomentatora(false); } catch { /* */ } }, Math.max(0, (kursor - ctx.currentTime) * 1000 + 250));
}
// pkt 42: spiker mówi przez nagłośnienie obiektu — jego głos wraca pogłosem stadionu albo hali (IR z dźwięku meczu).
// Poziom wysyłki rośnie z RT60 (w hali z gołym sufitem ~3 s spiker „pływa”, na otwartym boisku prawie sucho).
/** Sesja 7: spiker na meczu dostaje geometrię obiektu (rt60, odległość trybun, pojemność) — DSP liczy z niej barwę i echo głośników. */
function zObiektem<T extends Emocje>(rola: RolaGlosu, o: T): T {
  if (rola !== "spiker") return o;
  if (!sluchaPoglosu) { sluchaPoglosu = true; sluchajPoglosuObiektu((p) => { irSpikera = p; if (splotSpikera) ustawIrSpikera(); }); }
  const p = irSpikera; if (!p || o.obiekt) return o;
  return { ...o, obiekt: { rt60: Math.round(p.rt60 * 10) / 10, odleglosc: p.odleglosc != null ? Math.round(p.odleglosc) : undefined, pojemnosc: p.pojemnosc, hala: p.hala, otwarte: p.otwarte } };
}
let splotSpikera: { ctx: BaseAudioContext; wej: GainNode; spl: ConvolverNode } | null = null, irSpikera: Parameters<Parameters<typeof sluchajPoglosuObiektu>[0]>[0] = null, sluchaPoglosu = false;
function wysylkaSpikera(ctx: AudioContext, wyj: AudioNode): GainNode | null {
  if (!sluchaPoglosu) { sluchaPoglosu = true; sluchajPoglosuObiektu((p) => { irSpikera = p; if (splotSpikera) ustawIrSpikera(); }); }
  if (!splotSpikera || splotSpikera.ctx !== ctx) {
    const wej = ctx.createGain(), hp = ctx.createBiquadFilter(), spl = ctx.createConvolver(); spl.normalize = false;
    hp.type = "highpass"; hp.frequency.value = 160; wej.connect(hp); hp.connect(spl); spl.connect(wyj);
    splotSpikera = { ctx, wej, spl }; ustawIrSpikera();
  }
  return irSpikera ? splotSpikera.wej : null;
}
let wejKom: { ctx: BaseAudioContext; g: GainNode } | null = null;
function wysylkaKomentatora(ctx: AudioContext, wyj: AudioNode): GainNode | null {
  const w = wysylkaSpikera(ctx, wyj); if (!w || !splotSpikera || !irSpikera?.otwarte) return null;
  if (!wejKom || wejKom.ctx !== ctx) { const g = ctx.createGain(); g.connect(splotSpikera.wej); wejKom = { ctx, g }; }
  // mikrofon kierunkowy przy ustach: wysyłka ~1/3 spikera (hala ~3 s → ~0,18 · 0,35 względem wysyłki spikera)
  wejKom.g.gain.value = Math.min(0.5, 0.2 + irSpikera.rt60 * 0.05);
  return wejKom.g;
}
function ustawIrSpikera() {
  if (!splotSpikera) return; const { ctx, spl, wej } = splotSpikera;
  if (!irSpikera) { wej.gain.value = 0; return; }
  try { const b = ctx.createBuffer(2, irSpikera.l.length, irSpikera.sr); b.copyToChannel(irSpikera.l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(irSpikera.r as Float32Array<ArrayBuffer>, 1); spl.buffer = b; } catch { wej.gain.value = 0; return; }
  wej.gain.value = Math.min(0.55, 0.12 + irSpikera.rt60 * 0.14);
}
/** Przerwanie: cisza od razu, kolejka wyczyszczona (także w workerze). */
export function zatrzymaj() {
  for (const s of zrodla) { try { s.stop(); } catch { /* */ } }
  zrodla.clear();
  const ids: number[] = [];
  for (const z of oczekujace.values()) if (!z.cichy) { z.anulowane = true; ids.push(z.id); oczekujace.delete(z.id); }
  if (ids.length) wyslij({ typ: "anuluj", ids }); // przygotowywane w tle (ciche) liczą się dalej
  const ctx = kontekstAudio(); kursor = ctx ? ctx.currentTime : 0;
  if (mowi) { mowi = false; try { mowienieKomentatora(false); } catch { /* */ } }
}

// ———————————————————————— pamięć gotowych kwestii ————————————————————————
const PAMIEC = new Map<string, Fraza[]>();
let pamiecSek = 0;
function zapamietaj(k: string, f: Fraza[]) {
  const sek = f.reduce((s, x) => s + x.buf.duration, 0);
  if (sek > 20) return; // długie wypowiedzi (konferencje) rzadko się powtarzają
  PAMIEC.delete(k); PAMIEC.set(k, f); pamiecSek += sek;
  while (pamiecSek > 150 && PAMIEC.size) { const [k0, f0] = PAMIEC.entries().next().value as [string, Fraza[]]; PAMIEC.delete(k0); pamiecSek -= f0.reduce((s, x) => s + x.buf.duration, 0); } // ~150 s ≈ 29 MB przy 48 kHz
}
const kluczWypowiedzi = (tekst: string, w: Wypowiedz) => `${w.model}|${w.skale.map((x) => x.toFixed(3)).join(",")}|${JSON.stringify(w.dsp)}|${JSON.stringify(w.wymowa)}|${tekst}`;

/** Rozgrzanie: worker, runtime i oba modele w tle (kilka sekund), żeby pierwsza kwestia nie czekała. */
export function rozgrzej(modele: ModelGlosu[] = ["darkman", "gosia", ...(manifestPobranych()?.pliki?.mc ? ["mc" as ModelGlosu] : [])]) {
  const m = manifestPobranych(); if (!m || !glosyAktywne()) return;
  zapewnijWorker(m); wyslij({ typ: "rozgrzej", modele });
}
export const silnikGotowy = () => gotowy;
export function odblokujDzwiek() { kontekstAudio(); }

/**
 * Wypowiedź głosem neuronowym. Zwraca false, gdy nie da się (brak modeli / awaria) — wtedy mówi głos systemowy.
 * Kolejkowanie jak speechSynthesis: kolejne kwestie po sobie; `przerwij` ucisza bieżące.
 */
export function mowNeuronowo(tekst: string, rola: RolaGlosu, profil: ProfilGlosu, o: Emocje & { przerwij?: boolean; prio?: number } = {}): boolean {
  const m = manifestPobranych();
  if (!m || !glosyAktywne()) return false;
  tekst = tekstZAliasami(tekst); // aliasy nazw klubów — ta sama kwestia co w mow() (klucz pamięci zgodny z przygotuj)
  const ctx = kontekstAudio(); if (!ctx) return false;
  if (o.przerwij) zatrzymaj();
  // komentarz nie może się wlec za meczem: kwestia, która zabrzmiałaby za > 4 s, jest pomijana (chyba że ważna)
  const zaleglosc = kursor - ctx.currentTime;
  if (rola === "komentator" && !o.przerwij && (o.emocje ?? 0) < 0.8 && zaleglosc > 4) { pomiary.pominiete++; return true; }
  const w = parametryWypowiedzi(profil, rola, zObiektem(rola, o));
  const klucz = kluczWypowiedzi(tekst, w), megafon = w.dsp.pa?.rodzaj === "megafon";
  const zap = PAMIEC.get(klucz);
  if (zap) {
    pomiary.trafieniaCache++;
    PAMIEC.delete(klucz); PAMIEC.set(klucz, zap);
    const z: Zadanie = { id: -1, klucz, rola, megafon, frazy: zap, koniec: true, anulowane: false, t0: performance.now() };
    for (const f of zap) zagraj(z, f);
    return true;
  }
  zapewnijWorker(m);
  const id = nastId++;
  const z: Zadanie = { id, klucz, rola, megafon, frazy: [], koniec: false, anulowane: false, t0: performance.now() };
  oczekujace.set(id, z);
  wyslij({ typ: "mow", id, tekst, w, prio: o.prio ?? (o.przerwij ? 2 : rola === "komentator" || rola === "spiker" ? 1 : 1) });
  return true;
}

/** Przygotowanie w tle kwestii, które zaraz padną (np. zapowiedzi spikera dla strzelców) — trafią do pamięci. */
export function przygotuj(teksty: { tekst: string; rola: RolaGlosu; profil: ProfilGlosu; e?: Emocje }[]) {
  const m = manifestPobranych(); if (!m || !glosyAktywne()) return;
  zapewnijWorker(m);
  for (const t of teksty) {
    const w = parametryWypowiedzi(t.profil, t.rola, zObiektem(t.rola, t.e ?? {}));
    const tekst = tekstZAliasami(t.tekst); // aliasy nazw klubów (jak mowNeuronowo)
    const klucz = kluczWypowiedzi(tekst, w);
    if (PAMIEC.has(klucz)) continue;
    const id = nastId++;
    const z: Zadanie = { id, klucz, rola: t.rola, frazy: [], koniec: false, anulowane: false, cichy: true, t0: performance.now() };
    oczekujace.set(id, z);
    wyslij({ typ: "mow", id, tekst, w, prio: 0 });
  }
}
