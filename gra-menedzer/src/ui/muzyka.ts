// Soundtrack „Dziewiątki” — własne, oryginalne utwory generowane na żywo przez Web Audio (bez plików, zero MB):
// kilkanaście pełnych kawałków w różnych gatunkach (house, synthwave, indie rock, drum'n'bass, funk, lo-fi, trance, chill…),
// każdy z własnym tytułem, wykonawcą, tempem, tonacją i budową (intro → zwrotka → refren → mostek → refren → outro).
// Odtwarzacz jak w grach sportowych: playlista, następny/poprzedni, losowo, głośność, „Teraz gra”. W meczu na żywo
// muzyka cichnie (wyciszenie), po meczu wraca. Plus krótkie dźwięki interfejsu (kartka, gwizdek, kasa, klik).

import { UTWORY_PLIKI } from "./muzykaLista";

type Gatunek = "house" | "synthwave" | "indie" | "dnb" | "funk" | "lofi" | "trance" | "chill" | "rock" | "electro" | "hymn" | "ambient";
export interface Utwor { tytul: string; wykonawca: string; gatunek: Gatunek; bpm: number; tonika: number; moll: boolean; progresja: number[]; ziarno: number; id?: string; styl?: string; przeznaczenie?: string; plik?: string; metrum?: number }

/** Playlista — 50 własnych utworów (sesja 7: FluidSynth + FluidR3_GM, pliki MP3 64 kb/s w muzyka/, wczytywane leniwie —
 *  tylko utwór, który gra). Każdy z przeznaczeniem (menu, przed meczem, przerwa, wygrana, porażka, awans, spadek, puchar,
 *  transfery, sezon, święta, hala, plaża…). Gdy pliku nie ma (dev bez paczki, brak sieci), ten sam utwór gra synteza na żywo
 *  w jego tonacji i tempie. Lista: src/ui/muzykaLista.ts (generowana), kompozytor: scripts/generatory/muzyka/. */
export const UTWORY: Utwor[] = UTWORY_PLIKI as Utwor[];

// ——— Ustawienia (localStorage) ———
const LS = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const zapisz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
export const muzykaWlaczona = () => LS("muzyka", "1") === "1";
export const dzwiekiWlaczone = () => LS("dzwiekiUI", "1") === "1";
export const glosnosc = () => Math.max(0, Math.min(1, Number(LS("muzykaGlosnosc", "0.6"))));
export const losowo = () => LS("muzykaLosowo", "1") === "1";

let ctx: AudioContext | null = null;
let master: GainNode | null = null, duck: GainNode | null = null, pogl: GainNode | null = null;
let echoIn: GainNode | null = null, pogIn: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
// Astra (test-7): numer utworu zawsze w zakresie listy (zapisany numer spoza listy albo NaN → 0; ujemne zawijane)
const numer = (i: number) => Number.isSafeInteger(i) ? ((i % UTWORY.length) + UTWORY.length) % UTWORY.length : 0;
let idx = numer(Number(LS("muzykaUtwor", "0")));
let krok = 0, nastepnyCzas = 0, plan: Plan | null = null, startCzas = 0;
const sluchacze = new Set<() => void>();
const powiadom = () => sluchacze.forEach((f) => { try { f(); } catch { /* */ } });
/** Subskrypcja zmian (utwór, start/stop) — dla odtwarzacza i „Teraz gra”. */
export function subskrybuj(f: () => void) { sluchacze.add(f); return () => { sluchacze.delete(f); }; }

const ac = () => {
  if (typeof window === "undefined" || !(window as any).AudioContext) return null;
  ctx ??= new (window as any).AudioContext();
  if (ctx!.state === "suspended") ctx!.resume();
  return ctx;
};

// ——— Deterministyczny generator (ten sam utwór brzmi zawsze tak samo) ———
function rng(z: number) { let a = z >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DUR = [0, 2, 4, 5, 7, 9, 11], MOL = [0, 2, 3, 5, 7, 8, 10];
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Sekcja { nazwa: "intro" | "zwrotka" | "refren" | "mostek" | "outro"; takty: number; energia: number }
interface Plan { u: Utwor; sekcje: Sekcja[]; taktyRazem: number; motywA: number[]; motywB: number[]; bas: number[]; perk: { k: number[]; s: number[]; h: number[] } }

function zbudujPlan(u: Utwor): Plan {
  const r = rng(u.ziarno);
  const sekcje: Sekcja[] = [
    { nazwa: "intro", takty: 8, energia: 0.35 }, { nazwa: "zwrotka", takty: 16, energia: 0.6 }, { nazwa: "refren", takty: 16, energia: 1 },
    { nazwa: "mostek", takty: 8, energia: 0.5 }, { nazwa: "zwrotka", takty: 8, energia: 0.7 }, { nazwa: "refren", takty: 16, energia: 1 }, { nazwa: "outro", takty: 8, energia: 0.3 },
  ];
  // motywy melodii: 16 kroków (szesnastki taktu), -1 = pauza, inaczej stopień skali (0–9)
  const motyw = (gest: number) => Array.from({ length: 16 }, (_, i) => (r() < gest * (i % 4 === 0 ? 1.4 : i % 2 === 0 ? 0.9 : 0.55) ? Math.floor(r() * 8) : -1));
  const gest = u.gatunek === "lofi" || u.gatunek === "ambient" || u.gatunek === "chill" ? 0.32 : u.gatunek === "dnb" || u.gatunek === "trance" ? 0.55 : 0.45;
  const bas = Array.from({ length: 16 }, (_, i) => {
    switch (u.gatunek) {
      case "house": case "electro": return i % 4 === 2 ? 0 : i % 8 === 7 && r() < 0.5 ? 7 : -1;          // offbeat
      case "synthwave": case "trance": return i % 2 === 0 ? (i % 8 === 6 ? 7 : 0) : -1;                    // ósemki
      case "funk": return [0, -1, -1, 0, -1, 7, -1, 10, -1, 0, -1, -1, 5, -1, 7, -1][i];                     // synkopy
      case "dnb": return [0, -1, -1, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1, -1, -1][i];
      case "rock": case "indie": return i % 2 === 0 ? 0 : -1;
      case "hymn": return i % 4 === 0 ? 0 : -1;
      default: return i % 8 === 0 ? 0 : i === 10 && r() < 0.5 ? 7 : -1;                                     // lofi/chill/ambient
    }
  });
  const P = (k: number[], s: number[], h: number[]) => ({ k, s, h });
  const sz = (str: string) => str.split("").map((c) => (c === "x" ? 1 : c === "o" ? 0.5 : 0));
  const perk = {
    house: P(sz("x...x...x...x..."), sz("....x.......x..."), sz("..x...x...x...xo")),
    electro: P(sz("x...x...x...x..."), sz("....x.......x..x"), sz("xoxoxoxoxoxoxoxo")),
    synthwave: P(sz("x.......x......."), sz("....x.......x..."), sz("x.x.x.x.x.x.x.x.")),
    trance: P(sz("x...x...x...x..."), sz("....x.......x..."), sz("..x...x...x...x.")),
    funk: P(sz("x..x..x...x....."), sz("....x..o....x.o."), sz("xoxoxoxoxoxoxoxo")),
    dnb: P(sz("x.........x....."), sz("....x.......x..."), sz("x.x.x.x.x.x.x.x.")),
    rock: P(sz("x.....x.x......."), sz("....x.......x..."), sz("x.x.x.x.x.x.x.x.")),
    indie: P(sz("x.....x...x....."), sz("....x.......x..."), sz("x.x.x.x.x.x.x.x.")),
    hymn: P(sz("x.......x......."), sz("....x.......x..."), sz("x...x...x...x...")),
    lofi: P(sz("x......x..x....."), sz("....x.......x..."), sz("x.xox.x.x.xox.x.")),
    chill: P(sz("x.......x..x...."), sz("....o.......x..."), sz("..x...x...x...x.")),
    ambient: P(sz("................"), sz("................"), sz("................")),
  }[u.gatunek];
  return { u, sekcje, taktyRazem: sekcje.reduce((a, x) => a + x.takty, 0), motywA: motyw(gest), motywB: motyw(gest * 1.15), bas, perk };
}

// ——— Instrumenty ———
function szum(c: AudioContext, sek: number) { const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * sek)), c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
let _szum: AudioBuffer | null = null;
function stopa(c: AudioContext, t: number, g: number) {
  const o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.32); o.connect(v); v.connect(master!); o.start(t); o.stop(t + 0.35);
}
function werbel(c: AudioContext, t: number, g: number, klask = false) {
  _szum ??= szum(c, 0.5);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = _szum; f.type = "bandpass"; f.frequency.value = klask ? 1500 : 1900; f.Q.value = klask ? 1.4 : 0.8;
  v.gain.setValueAtTime(g * 0.8, t); v.gain.exponentialRampToValueAtTime(0.001, t + (klask ? 0.14 : 0.2)); s.connect(f); f.connect(v); v.connect(master!); if (pogIn) v.connect(pogIn); s.start(t); s.stop(t + 0.25);
  if (!klask) { const o = c.createOscillator(), w = c.createGain(); o.frequency.value = 190; w.gain.setValueAtTime(g * 0.4, t); w.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(w); w.connect(master!); o.start(t); o.stop(t + 0.12); }
}
function talerz(c: AudioContext, t: number, g: number, otwarty: boolean) {
  _szum ??= szum(c, 0.5);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = _szum; f.type = "highpass"; f.frequency.value = 7500;
  const d = otwarty ? 0.22 : 0.05; v.gain.setValueAtTime(g * 0.35, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(f); f.connect(v); v.connect(master!); s.start(t, Math.random() * 0.2); s.stop(t + d + 0.02);
}
function ton(c: AudioContext, m: number, t: number, dl: number, g: number, typ: OscillatorType, filtr: number, wyjscie: { echo?: number; pogl?: number } = {}, detune = 0) {
  const o = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(); o.type = typ; o.frequency.value = hz(m); o.detune.value = detune;
  f.type = "lowpass"; f.frequency.setValueAtTime(filtr, t); f.Q.value = 2;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + Math.min(0.02, dl * 0.2)); v.gain.setTargetAtTime(g * 0.6, t + 0.03, dl * 0.4); v.gain.linearRampToValueAtTime(0, t + dl);
  o.connect(f); f.connect(v); v.connect(master!);
  if (wyjscie.echo && echoIn) { const e = c.createGain(); e.gain.value = wyjscie.echo; v.connect(e); e.connect(echoIn); }
  if (wyjscie.pogl && pogIn) { const p = c.createGain(); p.gain.value = wyjscie.pogl; v.connect(p); p.connect(pogIn); }
  o.start(t); o.stop(t + dl + 0.05);
}
function akord(c: AudioContext, nuty: number[], t: number, dl: number, g: number, gat: Gatunek) {
  const typ: OscillatorType = gat === "lofi" || gat === "chill" || gat === "ambient" ? "triangle" : gat === "rock" || gat === "indie" ? "sawtooth" : "sawtooth";
  const filtr = gat === "synthwave" || gat === "trance" ? 2400 : gat === "lofi" ? 900 : gat === "rock" ? 2800 : 1600;
  for (const n of nuty) { ton(c, n, t, dl, g, typ, filtr, { pogl: 0.5 }, -7); ton(c, n, t, dl, g * 0.7, typ, filtr, { pogl: 0.4 }, 7); }
}

// ——— Sekwencer ———
function stopien(u: Utwor, st: number, okt = 0) { const sk = u.moll ? MOL : DUR; const o = Math.floor(st / 7); return u.tonika + sk[((st % 7) + 7) % 7] + 12 * (o + okt); }
function akordNuty(u: Utwor, st: number) { return [stopien(u, st), stopien(u, st + 2), stopien(u, st + 4)]; }

function zagrajKrok(c: AudioContext, t: number) {
  if (!plan) return;
  const u = plan.u, takt = Math.floor(krok / 16), s = krok % 16;
  if (takt >= plan.taktyRazem) { nastepny(true); return; }
  let acc = 0, sek = plan.sekcje[0]; for (const x of plan.sekcje) { if (takt < acc + x.takty) { sek = x; break; } acc += x.takty; }
  const wSek = takt - acc, E = sek.energia;
  const st16 = 60 / u.bpm / 4;
  const chordSt = u.progresja[Math.floor(takt / (u.bpm > 150 ? 2 : 1)) % u.progresja.length];
  const dnbHalf = u.gatunek === "dnb";
  // perkusja (wejście stopniowe; mostek i intro lżej; przejście na ostatnim takcie sekcji)
  const p = plan.perk; const fill = wSek === sek.takty - 1 && s >= 12;
  if (sek.nazwa !== "intro" || wSek >= 4) {
    if (p.k[s] && E >= 0.45) stopa(c, t, 0.9 * (p.k[s]));
    if ((p.s[s] || (fill && s % 2 === 0)) && E >= 0.55) werbel(c, t, (fill ? 0.5 + (s - 12) * 0.08 : 0.55) * (p.s[s] || 1), u.gatunek === "house" || u.gatunek === "electro" || u.gatunek === "funk");
  }
  if (p.h[s] && E >= 0.3) talerz(c, t, 0.4 * p.h[s] * (sek.nazwa === "refren" ? 1.2 : 0.9), u.gatunek === "house" && s % 4 === 2);
  // akordy: na „1” każdego taktu (lofi/chill/ambient/hymn — dłuższe, synthwave/trance — rytmiczne ósemki w refrenie)
  const nuty = akordNuty(u, chordSt).map((n) => n + 12);
  if (s === 0 && !(u.gatunek === "trance" && sek.nazwa === "refren")) akord(c, nuty, t, st16 * 16 * 0.98, (u.gatunek === "rock" ? 0.05 : 0.045) * (0.6 + E * 0.5), u.gatunek);
  if (u.gatunek === "trance" && sek.nazwa === "refren" && s % 2 === 0) akord(c, nuty, t, st16 * 1.6, 0.04, u.gatunek);
  if ((u.gatunek === "funk" || u.gatunek === "indie") && (s === 6 || s === 10) && E > 0.5) akord(c, nuty, t, st16 * 1.5, 0.035, u.gatunek);
  // bas
  const b = plan.bas[dnbHalf ? s : s];
  if (b >= 0 && sek.nazwa !== "intro" && E >= 0.45) ton(c, stopien(u, chordSt, -1) + (b === 7 ? 7 : b === 10 ? 10 : b === 5 ? 5 : 0), t, st16 * (u.gatunek === "synthwave" || u.gatunek === "trance" ? 1.8 : 2.6), 0.16, u.gatunek === "funk" ? "square" : "sawtooth", u.gatunek === "funk" ? 1100 : 600);
  // melodia (refren — motyw A wyżej i z echem; zwrotka — motyw B; mostek — oszczędnie)
  if (sek.nazwa === "refren" || sek.nazwa === "zwrotka" || (sek.nazwa === "mostek" && wSek % 2 === 1)) {
    const mot = sek.nazwa === "refren" ? plan.motywA : plan.motywB;
    const m = mot[s];
    if (m >= 0) {
      const typ: OscillatorType = u.gatunek === "lofi" || u.gatunek === "chill" ? "triangle" : u.gatunek === "rock" || u.gatunek === "indie" ? "sawtooth" : u.gatunek === "hymn" ? "triangle" : "square";
      const okt = sek.nazwa === "refren" ? 2 : 1;
      ton(c, stopien(u, chordSt + m, okt) - (u.tonika > 52 ? 12 : 0), t, st16 * (u.gatunek === "ambient" || u.gatunek === "hymn" ? 4 : 1.7), (sek.nazwa === "refren" ? 0.07 : 0.055) * (typ === "square" ? 0.6 : 1), typ, typ === "square" ? 2600 : 3200, { echo: 0.45, pogl: 0.35 });
    }
  }
  // arpeggio w synthwave/trance/electro (zwrotka i refren)
  if ((u.gatunek === "synthwave" || u.gatunek === "trance" || u.gatunek === "electro") && E >= 0.6) {
    const n = nuty[s % 3] + 12; ton(c, n, t, st16 * 0.9, 0.028, "square", 3000, { echo: 0.5 });
  }
  // ambient — długie plamy dźwięku
  if (u.gatunek === "ambient" && s === 0) for (const n of nuty) ton(c, n + 12, t, st16 * 16, 0.03, "sine", 2000, { pogl: 0.8 });
  // lo-fi — trzaski płyty
  if (u.gatunek === "lofi" && Math.random() < 0.12) talerz(c, t + Math.random() * st16, 0.08, false);
}

function zbudujLancuch(c: AudioContext) {
  master = c.createGain(); master.gain.value = 1;
  duck = c.createGain(); duck.gain.value = 1;
  const gl = c.createGain(); gl.gain.value = 0.32 * glosnosc(); (zbudujLancuch as any).gl = gl;
  const komp = c.createDynamicsCompressor(); komp.threshold.value = -18; komp.ratio.value = 4;
  master.connect(komp); komp.connect(duck); duck.connect(gl); gl.connect(c.destination);
  // echo (delay z feedbackiem)
  echoIn = c.createGain(); const del = c.createDelay(1); del.delayTime.value = 0.36; const fb = c.createGain(); fb.gain.value = 0.32; const ef = c.createBiquadFilter(); ef.type = "lowpass"; ef.frequency.value = 2500;
  echoIn.connect(del); del.connect(ef); ef.connect(fb); fb.connect(del); ef.connect(master);
  // pogłos (splot z syntetyczną odpowiedzią impulsową)
  pogIn = c.createGain(); const conv = c.createConvolver(); const dl = 2.4, b = c.createBuffer(2, c.sampleRate * dl, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6); }
  conv.buffer = b; pogl = c.createGain(); pogl.gain.value = 0.35; pogIn.connect(conv); conv.connect(pogl); pogl.connect(komp);
}

// ——— sesja 7: odtwarzanie z pliku (MP3 przez <audio> → ten sam łańcuch: wyciszenie w meczu, głośność) ———
let plikEl: HTMLAudioElement | null = null, plikZrodlo: MediaElementAudioSourceNode | null = null, plikGain: GainNode | null = null;
const bazaMuzyki = () => (typeof document === "undefined" ? "./muzyka/" : new URL("muzyka/", document.baseURI).href);
function zatrzymajPlik() { if (plikEl) { try { plikEl.onended = null; plikEl.onerror = null; plikEl.pause(); plikEl.removeAttribute("src"); plikEl.load(); } catch { /* */ } } }
function grajPlik(u: Utwor, gen: number): boolean {
  const c = ctx; if (!c || !u.plik || typeof Audio === "undefined" || !duck) return false;
  try {
    if (!plikEl) { plikEl = new Audio(); plikEl.preload = "auto"; plikEl.crossOrigin = "anonymous"; plikZrodlo = c.createMediaElementSource(plikEl); plikGain = c.createGain(); plikGain.gain.value = 1.5; plikZrodlo.connect(plikGain); }
    if (plikGain && duck) { try { plikGain.disconnect(); } catch { /* */ } plikGain.connect(duck); }
    zatrzymajPlik();
    plikEl.onended = () => { if (gen === generacja) nastepny(true); };
    plikEl.onerror = () => { if (gen === generacja && !plan) { plan = zbudujPlan(u); krok = 0; nastepnyCzas = c.currentTime + 0.12; startCzas = nastepnyCzas; powiadom(); } }; // brak pliku → synteza
    // G22 (2.1.26): start bez gestu (pageshow/focus) — przeglądarka odrzuca play() (NotAllowedError). Dotąd traktowane jak brak
    // pliku → do końca utworu grała synteza zamiast MP3. Teraz czekamy na gest: wznowMuzyke() ponawia play() tego samego pliku.
    czekaNaGest = false; plikEl.src = bazaMuzyki() + u.plik;
    void plikEl.play().catch((e: unknown) => { if ((e as { name?: string })?.name === "NotAllowedError" && gen === generacja) czekaNaGest = true; else plikEl?.onerror?.(new Event("error")); });
    return true;
  } catch { return false; }
}
let generacja = 0, czekaNaGest = false;
function uruchomUtwor(i: number) {
  idx = numer(i); zapisz("muzykaUtwor", String(idx));
  const gen = ++generacja; plan = null; krok = 0;
  const c = ctx!; nastepnyCzas = c.currentTime + 0.12; startCzas = nastepnyCzas;
  if (!grajPlik(UTWORY[idx], gen)) { zatrzymajPlik(); plan = zbudujPlan(UTWORY[idx]); }
  powiadom();
}
/** 2.1.22: ile sekund naprzód planujemy dźwięki — długie zadania na stronie (symulacja dnia, ciężki ekran) i dławienie
 *  timerów w tle nie urywają muzyki. */
const WYPRZEDZENIE = 1.2;
function petla() {
  const c = ctx; if (!c || !plan) return;
  const st16 = 60 / plan.u.bpm / 4;
  // przestój (karta w tle, zawieszony kontekst): pomijamy zaległe kroki bez grania (utwór idzie dalej, bez „serii” dźwięków)
  while (nastepnyCzas < c.currentTime - 0.02) { krok++; nastepnyCzas += st16; if (Math.floor(krok / 16) >= plan.taktyRazem) { nastepny(true); return; } }
  while (nastepnyCzas < c.currentTime + WYPRZEDZENIE) { zagrajKrok(c, nastepnyCzas); if (!plan) return; krok++; nastepnyCzas += st16 * (plan.u.gatunek === "lofi" && krok % 2 === 1 ? 1.12 : plan.u.gatunek === "lofi" ? 0.88 : 1); }
}

let pierwszyStart = true;
export function startMuzyki() {
  if (!muzykaWlaczona() || timer) return;
  const c = ac(); if (!c) return;
  if (!master) zbudujLancuch(c);
  if (duck) duck.gain.value = licznikWyciszen > 0 ? 0 : 1;
  // na start gry motyw menu (jeden plik); potem playlista od zapisanego miejsca
  if (pierwszyStart) { pierwszyStart = false; const m = UTWORY.findIndex((u) => u.id === "menu-glowne"); if (m >= 0) idx = m; }
  uruchomUtwor(idx);
  timer = setInterval(petla, 50);
  powiadom();
}

// ——— 2.1.22: globalny menedżer muzyki (jeden na aplikację, niezależny od ekranów) ———
// Przeglądarki (Safari na iOS, Chrome na Androidzie) nie pozwalają grać dźwięku przed gestem użytkownika, a kontekst audio
// potrafi zostać „zawieszony” (tło, połączenie, blokada ekranu — stan suspended/interrupted). Dotąd start wisiał na jednym
// „pointerdown” w ekranie (once) — gdy kontekst nie ruszył albo został zawieszony, muzyka milkła do restartu. Teraz każdy
// gest w dowolnym miejscu gry i powrót karty na pierwszy plan wznawia kontekst i odtwarzanie, dopóki gracz nie wyłączy
// muzyki w ustawieniach (localStorage „muzyka”).
let zainstalowany = false;
/** Wznawia muzykę, jeśli jest włączona (wołane przy geście i powrocie na pierwszy plan). */
export function wznowMuzyke() {
  if (!muzykaWlaczona()) return;
  const c = ac(); if (!c) return;
  if (c.state !== "running") { try { void c.resume(); } catch { /* */ } }
  if (!timer) startMuzyki();
  else if (plan && nastepnyCzas < c.currentTime) nastepnyCzas = c.currentTime + 0.05;
  else if (czekaNaGest && plikEl && plikEl.paused) { const gen = generacja; czekaNaGest = false; void plikEl.play().catch((e: unknown) => { if (gen !== generacja) return; if ((e as { name?: string })?.name === "NotAllowedError") czekaNaGest = true; else plikEl?.onerror?.(new Event("error")); }); }
}
/** Instaluje menedżer raz, w korzeniu aplikacji (App.tsx). Bez wywołań start/stop w ekranach. */
export function zainstalujMuzyke() {
  if (zainstalowany || typeof window === "undefined" || typeof document === "undefined") return;
  zainstalowany = true;
  const gest = () => wznowMuzyke();
  for (const ev of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) window.addEventListener(ev, gest, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") wznowMuzyke();
    else if (ctx && ctx.state === "running") { try { void ctx.suspend(); } catch { /* */ } } // w tle cisza (iOS i tak wstrzymuje); po powrocie — wznowienie
  });
  // 2.1.22 (c): „pageshow”/„focus” przychodzą zaraz po starcie strony, BEZ gestu — wtedy kontekst audio i tak nie zagra (iOS,
  // Android), a budowa łańcucha (m.in. 2,4 s odpowiedzi impulsowej pogłosu liczonej w JS) zajmowała wątek akurat, gdy pokazuje się
  // menu z „Kontynuuj karierę” (ok. 0,2 s na iPhonie SE). W pierwszych sekundach po instalacji — dopiero, gdy wątek jest wolny;
  // gest (dotyk, klawisz) wznawia od razu, jak dotąd.
  const t0 = Date.now();
  const bezGestu = () => {
    if (Date.now() - t0 > 3000) { wznowMuzyke(); return; }
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(() => wznowMuzyke(), { timeout: 2500 }); else setTimeout(wznowMuzyke, 1500);
  };
  window.addEventListener("pageshow", bezGestu); window.addEventListener("focus", bezGestu);
  (window as unknown as { __dzMuzyka?: typeof stanMuzyki }).__dzMuzyka = stanMuzyki; // odczyt stanu dla testu regresji (scripts/testy-gry/e2e4/muzyka.js)
}
/** Stan menedżera (testy, odtwarzacz). */
export function stanMuzyki(): { wlaczona: boolean; gra: boolean; kontekst: string; wyciszenia: number } {
  return { wlaczona: muzykaWlaczona(), gra: !!timer, kontekst: ctx?.state ?? "brak", wyciszenia: licznikWyciszen };
}
export function stopMuzyki() {
  if (timer) clearInterval(timer); timer = null; plan = null; generacja++; czekaNaGest = false; zatrzymajPlik();
  try { master?.disconnect(); } catch { /* */ } master = null; duck = null; echoIn = null; pogIn = null;
  powiadom();
}
export const gra = () => !!timer;
export function ustawMuzyke(v: boolean) { zapisz("muzyka", v ? "1" : "0"); if (v) startMuzyki(); else stopMuzyki(); }
export function ustawDzwieki(v: boolean) { zapisz("dzwiekiUI", v ? "1" : "0"); }
export function ustawGlosnosc(v: number) { zapisz("muzykaGlosnosc", String(Math.max(0, Math.min(1, v)))); const gl = (zbudujLancuch as any).gl as GainNode | undefined; if (gl && ctx) gl.gain.setTargetAtTime(0.32 * glosnosc(), ctx.currentTime, 0.05); powiadom(); }
export function ustawLosowo(v: boolean) { zapisz("muzykaLosowo", v ? "1" : "0"); powiadom(); }
/** Następny utwór (losowo albo po kolei). */
export function nastepny(auto = false) {
  if (!ctx || !timer) { idx = (idx + 1) % UTWORY.length; zapisz("muzykaUtwor", String(idx)); powiadom(); return; }
  let n = idx + 1;
  if (losowo()) {
    // pkt 49: przy losowym odtwarzaniu wybór ważony nastrojem kariery (seria wyników) — dobra seria: energiczniej,
    // zła: spokojniej; neutralnie — jak dotąd równo. Gracz wybierający utwór ręcznie (grajUtwor) dostaje zawsze swój.
    // bez powtórek w krótkim czasie: ostatnie ~40% playlisty (8 z 21) nie wraca, zanim zagra reszta
    const blok = new Set(ostatnieUtwory.slice(-Math.max(1, Math.floor(UTWORY.length * 0.4))));
    const swieta = (() => { const m = new Date().getMonth(); return m === 11 || m === 0; })();
    const wagi = UTWORY.map((u, i) => (i === idx || blok.has(i) || (u.przeznaczenie === "święta" && !swieta) ? 0 : Math.max(0.05, 1 + nastroj * energiaGatunku(u)))), suma = wagi.reduce((a, b) => a + b, 0) || 1;
    let r = Math.random() * suma; n = 0; for (let i = 0; i < wagi.length; i++) { r -= wagi[i]; if (r <= 0) { n = i; break; } }
    ostatnieUtwory.push(n); if (ostatnieUtwory.length > 40) ostatnieUtwory.shift();
  }
  void auto; uruchomUtwor(n);
}
export function poprzedni() { if (!ctx || !timer) { idx = (idx - 1 + UTWORY.length) % UTWORY.length; powiadom(); return; } uruchomUtwor(idx - 1); }
export function grajUtwor(i: number) { if (!timer) { idx = numer(i); zapisz("muzykaUtwor", String(idx)); zapisz("muzyka", "1"); startMuzyki(); } else uruchomUtwor(i); }
/** Aktualny utwór + postęp 0–1. */
export function aktualny(): { i: number; u: Utwor; postep: number } {
  const u = UTWORY[idx]; const p = plan && ctx ? Math.min(1, Math.max(0, ctx.currentTime - startCzas) / ((plan.taktyRazem * 16 * 60) / u.bpm / 4))
    : plikEl && timer && plikEl.duration > 0 ? Math.min(1, plikEl.currentTime / plikEl.duration) : 0;
  return { i: idx, u, postep: p };
}
/** Wyciszenie na czas meczu na żywo / treningu (muzyka cichnie, po meczu wraca). 2.1.22: licznik — kilka źródeł naraz
 *  (mecz + trening na żywo) nie odciszy muzyki za wcześnie; każde wycisz(true) zwalnia swoje wycisz(false). */
let licznikWyciszen = 0;
export function wycisz(v: boolean) {
  licznikWyciszen = Math.max(0, licznikWyciszen + (v ? 1 : -1));
  if (duck && ctx) duck.gain.setTargetAtTime(licznikWyciszen > 0 ? 0.0 : 1, ctx.currentTime, 0.4);
}
export const NAZWA_GATUNKU: Record<Gatunek, string> = { house: "house", synthwave: "synthwave", indie: "indie rock", dnb: "drum'n'bass", funk: "funk", lofi: "lo-fi", trance: "trance", chill: "chillout", rock: "rock", electro: "electro", hymn: "hymn stadionowy", ambient: "ambient" };

/** Krótkie dźwięki interfejsu. */
export function dzwiekUI(typ: "kartka" | "gwizdek" | "kasa" | "klik") {
  if (!dzwiekiWlaczone()) return; const c = ac(); if (!c) return;
  const t = c.currentTime, out = c.createGain(); out.gain.value = 0.25; out.connect(c.destination);
  if (typ === "kartka") {
    const b = c.createBuffer(1, c.sampleRate * 0.35, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / d.length) * Math.PI) * 0.6;
    const s = c.createBufferSource(), f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3500; f.Q.value = 0.7; s.buffer = b; s.connect(f); f.connect(out); s.start(t);
  } else if (typ === "gwizdek") {
    const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), v = c.createGain(); o.frequency.value = 2900; l.frequency.value = 38; lg.gain.value = 120; l.connect(lg); lg.connect(o.frequency);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.5, t + 0.03); v.gain.setValueAtTime(0.5, t + 0.32); v.gain.linearRampToValueAtTime(0, t + 0.4);
    o.connect(v); v.connect(out); o.start(t); l.start(t); o.stop(t + 0.42); l.stop(t + 0.42);
  } else if (typ === "kasa") {
    for (const [fr, dt] of [[1318.5, 0], [1975.5, 0.09]] as const) { const o = c.createOscillator(), v = c.createGain(); o.type = "triangle"; o.frequency.value = fr; v.gain.setValueAtTime(0.5, t + dt); v.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.5); o.connect(v); v.connect(out); o.start(t + dt); o.stop(t + dt + 0.55); }
  } else { const o = c.createOscillator(), v = c.createGain(); o.frequency.value = 900; v.gain.setValueAtTime(0.2, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.06); o.connect(v); v.connect(out); o.start(t); o.stop(t + 0.07); }
}

// ——— pkt 49 (sesja 7): muzyka przy wydarzeniach kariery ———
// Krótkie, własne motywy (synteza Web Audio, 0 MB): na czas motywu playlista się przycisza (0,2) i wraca po nim.
//  • trofeum / mistrzostwo: fanfara w dur (akordy dęte z piłą przez filtr, kotły, talerz) ~6 s;
//  • podium / awans: krótsza fanfara ~3,5 s;
//  • spadek / zwolnienie: wolny, opadający motyw w moll (miękka barwa) ~5 s.
// Zgodnie z ustawieniami: tylko przy włączonej muzyce, głośność = suwak „Muzyka”. Deterministyczne (bez Math.random).
export type MotywWydarzenia = "trofeum" | "awans" | "spadek";
let motywDo = 0;
export function motywWydarzenia(rodzaj: MotywWydarzenia): void {
  if (!muzykaWlaczona()) return; const c = ac(); if (!c) return;
  // sesja 7: gdy gra playlista z plików — utwór wydarzenia (ceremonia, awans, spadek) zamiast krótkiej syntezowanej fanfary
  if (timer && muzykaKontekstu(rodzaj === "trofeum" ? "puchar" : rodzaj, rodzaj === "trofeum" ? "puchar-ceremonia" : undefined)) return;
  const t0 = c.currentTime + 0.05; if (t0 < motywDo) return; // jeden motyw naraz
  const out = c.createGain(); out.gain.value = 0.32 * glosnosc(); out.connect(c.destination);
  const dur = rodzaj === "trofeum" ? 6 : rodzaj === "awans" ? 3.6 : 5.2; motywDo = t0 + dur;
  if (duck) { duck.gain.setTargetAtTime(0.2, t0, 0.15); duck.gain.setTargetAtTime(1, t0 + dur - 0.4, 0.6); }
  const ton = (m: number, t: number, d: number, g: number, typ: OscillatorType = "sawtooth", jasno = 2400) => {
    for (const odstr of typ === "sawtooth" ? [-6, 6] : [0]) {
      const o = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain();
      o.type = typ; o.frequency.value = hz(m); o.detune.value = odstr; f.type = "lowpass"; f.frequency.setValueAtTime(jasno * 0.4, t); f.frequency.linearRampToValueAtTime(jasno, t + 0.08);
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.05); v.gain.setValueAtTime(g * 0.85, t + Math.max(0.06, d - 0.15)); v.gain.linearRampToValueAtTime(0, t + d);
      o.connect(f); f.connect(v); v.connect(out); o.start(t); o.stop(t + d + 0.05);
    }
  };
  const kociol = (t: number, m = 41, g = 0.55) => { const o = c.createOscillator(), v = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(hz(m) * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.12);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + 1.1); o.connect(v); v.connect(out); o.start(t); o.stop(t + 1.2); };
  const talerz = (t: number, g = 0.18) => { const n = Math.floor(c.sampleRate * 2.2), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let x = 0x9e3779b9;
    for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 4294967296 * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.7)); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); f.type = "highpass"; f.frequency.value = 5000; v.gain.value = g; s.buffer = b; s.connect(f); f.connect(v); v.connect(out); s.start(t); };
  if (rodzaj === "spadek") {
    // d-moll, opadająca linia nad wolnymi akordami (barwa trójkątna — miękko)
    [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]].forEach((ak, i) => ak.forEach((m) => ton(m - 12, t0 + i * 1.2, 1.3, 0.12, "triangle")));
    [74, 72, 70, 69, 67, 65, 64, 62].forEach((m, i) => ton(m, t0 + i * 0.6, 0.7, 0.14, "triangle"));
    return;
  }
  // fanfara C-dur: G–C–E–G, akord C, (trofeum) F–G–C z kotłami i talerzem
  const kroki: [number[], number, number][] = rodzaj === "trofeum"
    ? [[[55, 67], 0, 0.28], [[60, 72], 0.3, 0.28], [[64, 76], 0.6, 0.28], [[60, 67, 72, 76], 0.9, 1.1], [[65, 69, 72, 77], 2.1, 0.9], [[67, 71, 74, 79], 3.0, 0.7], [[60, 64, 67, 72, 79], 3.8, 2.0]]
    : [[[55, 67], 0, 0.22], [[60, 72], 0.24, 0.22], [[64, 76], 0.48, 0.22], [[60, 64, 67, 72], 0.75, 2.4]];
  for (const [ak, dt, d] of kroki) for (const m of ak) ton(m, t0 + dt, d, 0.11);
  kociol(t0 + 0.9); if (rodzaj === "trofeum") { kociol(t0 + 3.8, 36, 0.7); talerz(t0 + 3.8); kociol(t0 + 2.1, 41, 0.4); } else talerz(t0 + 0.75, 0.12);
}

/** Sesja 7: utwór dla chwili gry (przeznaczenie z listy: „menu”, „przed meczem”, „przerwa”, „wygrana”, „porażka”, „awans”,
 *  „spadek”, „puchar”, „transfery”, „sezon”, „święta”, „hala”, „plaża”, „derby”, „kadra”, …). Gra tylko, gdy muzyka już gra;
 *  bez powtórki utworu, który właśnie leci albo niedawno leciał. Zwraca, czy przełączył. */
export function muzykaKontekstu(przeznaczenie: string, id?: string): boolean {
  if (!timer || !ctx) return false;
  const kand = UTWORY.map((u, i) => ({ u, i })).filter(({ u }) => (id ? u.id === id : u.przeznaczenie === przeznaczenie));
  if (!kand.length) return false;
  if (kand.some(({ i }) => i === idx)) return true;
  const swieze = kand.filter(({ i }) => !ostatnieUtwory.slice(-6).includes(i)), w = (swieze.length ? swieze : kand)[Math.floor(Math.random() * (swieze.length || kand.length))];
  ostatnieUtwory.push(w.i); if (ostatnieUtwory.length > 40) ostatnieUtwory.shift();
  uruchomUtwor(w.i); return true;
}
/** Sesja 7: przerwa w meczu hali / plaży (przerwa między połowami futsalu, między tercjami piłki plażowej) — jak na arenie:
 *  z nagłośnienia leci muzyka (utwór „plaża” / „hala”), po wznowieniu gry znów cisza. `trwa=false` — koniec przerwy. */
export function przerwaMeczuFP(dysc: "futsal" | "plaza", trwa: boolean): void {
  if (!trwa) { wycisz(true); return; }
  if (!muzykaWlaczona()) return;
  if (!timer) startMuzyki();
  muzykaKontekstu(dysc === "plaza" ? "plaża" : "hala"); wycisz(false);
}
/** Nazwa stylu utworu do odtwarzacza. */
export const nazwaStylu = (u: Utwor) => u.styl ?? NAZWA_GATUNKU[u.gatunek];

// ——— pkt 49: nastrój kariery → dobór utworów (tylko przy odtwarzaniu losowym) ———
let nastroj = 0; const ostatnieUtwory: number[] = [];
/** −1 (seria porażek) … 0 … 1 (seria zwycięstw); wartość spoza zakresu przycinana. */
export function ustawNastroj(n: number): void { nastroj = Math.max(-1, Math.min(1, Number.isFinite(n) ? n : 0)); }
/** Energia gatunku −1 (spokojny) … 1 (energiczny): dodatni nastrój wzmacnia energiczne, ujemny — spokojne. */
function energiaGatunku(u: Utwor): number {
  const e: Record<Gatunek, number> = { house: 0.6, synthwave: 0.3, indie: 0.1, dnb: 0.8, funk: 0.5, lofi: -0.8, trance: 0.7, chill: -0.7, rock: 0.6, electro: 0.6, hymn: 0.4, ambient: -0.9 };
  return (e[u.gatunek] ?? 0) * 0.75 + (u.moll ? -0.25 : 0.25) * 0.25 + Math.max(-0.25, Math.min(0.25, (u.bpm - 115) / 100));
}
