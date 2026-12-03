// Graf Web Audio dźwięku przestrzennego: PannerNode (HRTF na komputerze, „equalpower” na słabszym telefonie)
// względem kamery 3D, stałe „kotwice” dla sektorów trybun (źródła powierzchniowe: gwar dekorelowany opóźnieniami),
// pula źródeł punktowych z limitem węzłów (po przekroczeniu — najbliższa kotwica), pochłanianie powietrza,
// warstwy z głośnością z opcji, przyciszanie pod komentarz/głos (ducking), limiter + miękkie obcięcie, tryb mono,
// strażnik budżetu CPU (opóźnianie zegara audio → tańszy tryb). Działa na AudioContext i OfflineAudioContext (tester).
import { zakres } from "../dsp";
import { osieSluchacza, wzgledem } from "./geometria";
import type { Sluchacz, Warstwa, Wektor } from "./typy";

export type TrybPrzestrzeni = "hrtf" | "stereo" | "mono";
export interface BudzetUrzadzenia { lekki: boolean; maxZrodel: number; hrtf: boolean; powietrze: boolean; powod: string }

/** Budżet urządzenia: telefon / mało rdzeni / mało pamięci → tańsze panoramowanie i mniej węzłów. */
export function budzetUrzadzenia(nav: { hardwareConcurrency?: number; deviceMemory?: number; userAgent?: string } | undefined = typeof navigator !== "undefined" ? (navigator as any) : undefined): BudzetUrzadzenia {
  const rdzenie = nav?.hardwareConcurrency ?? 4, pamiec = nav?.deviceMemory ?? 4, ua = nav?.userAgent ?? "";
  const telefon = /Android|iPhone|iPad|Mobile/i.test(ua);
  const slaby = rdzenie <= 4 || pamiec <= 3;
  if (telefon && slaby) return { lekki: true, maxZrodel: 8, hrtf: false, powietrze: false, powod: `telefon, ${rdzenie} rdzenie, ${pamiec} GB` };
  if (telefon) return { lekki: true, maxZrodel: 14, hrtf: false, powietrze: true, powod: `telefon, ${rdzenie} rdzeni` };
  if (slaby) return { lekki: false, maxZrodel: 16, hrtf: true, powietrze: false, powod: `słabszy komputer (${rdzenie} rdzenie)` };
  return { lekki: false, maxZrodel: 28, hrtf: true, powietrze: true, powod: `komputer, ${rdzenie} rdzeni` };
}

export interface OpcjeGrafu { tryb: TrybPrzestrzeni; maxZrodel: number; powietrze: boolean; wspPowietrza?: number; warstwy?: Partial<Record<Warstwa, number>> }
export interface Cele { trybuny: AudioNode; boisko: AudioNode; wyjscie: AudioNode }
interface Kotwica { id: string; poz: Wektor; p: PannerNode | StereoPannerNode; lp: BiquadFilterNode | null; wej: AudioNode; ref: number }
export interface Zrodlo { wezel: AudioNode; przesun: (poz: Wektor, czas?: number) => void; tor: (a: Wektor, b: Wektor, od: number, sek: number) => void; zwolnij: () => void }

export const WYROWNANIE_HRTF = 4;
const CEL_WARSTWY: Record<Warstwa, "trybuny" | "boisko"> = { trybuny: "trybuny", doping: "trybuny", boisko: "boisko", otoczenie: "boisko", pogoda: "boisko" };

export class GrafPrzestrzenny {
  readonly ctx: BaseAudioContext;
  readonly wejscie: GainNode; // wejście mastera (tu wpina się wyjście dzwiekMeczu)
  private duck: GainNode; private cisza: GainNode; private limiter: DynamicsCompressorNode; private obciecie: WaveShaperNode; private mono: GainNode; private wyj: GainNode;
  readonly warstwy: Record<Warstwa, GainNode>;
  /** Wyrównanie poziomu panerów: HRTF w przeglądarkach gra ok. 12 dB ciszej niż „equalpower” (pomiar testera). */
  private wyrownanie = {} as Record<Warstwa, GainNode>;
  private kotwice = new Map<string, Kotwica>();
  private sl: Sluchacz = { poz: [0, 15, 60], cel: [0, 0, 0] };
  private aktywne = 0;
  readonly stat = { panerow: 0, maksAktywnych: 0, doKotwicy: 0, degradacji: 0 };
  private o: OpcjeGrafu;

  constructor(ctx: BaseAudioContext, cele: Cele, o: OpcjeGrafu) {
    this.ctx = ctx; this.o = { ...o };
    const g = () => ctx.createGain();
    this.wejscie = g(); this.duck = g(); this.cisza = g(); this.wyj = g();
    // limiter (twardy, szybki) + miękkie obcięcie powyżej −1,5 dBFS — bez przesterów cyfrowych
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -4; this.limiter.knee.value = 0; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.002; this.limiter.release.value = 0.12;
    this.obciecie = ctx.createWaveShaper(); this.obciecie.curve = krzywaObciecia(); this.obciecie.oversample = "2x";
    this.mono = g(); this.mono.channelCount = 1; this.mono.channelCountMode = "explicit"; this.mono.channelInterpretation = "speakers";
    this.wejscie.connect(this.duck); this.duck.connect(this.limiter); this.limiter.connect(this.obciecie); this.obciecie.connect(this.wyj);
    this.ustawTryb(o.tryb, cele.wyjscie);
    // warstwy → szyny dzwiekMeczu (tam pogłos, pogoda, kompresor); „cisza” (np. przed karnym) dotyczy trybun i dopingu
    this.cisza.connect(cele.trybuny);
    this.warstwy = {} as Record<Warstwa, GainNode>;
    for (const w of Object.keys(CEL_WARSTWY) as Warstwa[]) {
      const n = g(); n.gain.value = o.warstwy?.[w] ?? 1;
      n.connect(CEL_WARSTWY[w] === "trybuny" ? this.cisza : cele.boisko); this.warstwy[w] = n;
      const wr = g(); wr.gain.value = o.tryb === "hrtf" ? WYROWNANIE_HRTF : 1; wr.connect(n); this.wyrownanie[w] = wr;
    }
  }

  get tryb() { return this.o.tryb; }
  /** HRTF/stereo/mono — mono: downmix L+P do jednego kanału (głośnik telefonu, jedna słuchawka). */
  ustawTryb(t: TrybPrzestrzeni, cel?: AudioNode) {
    const dest = cel ?? this.ctx.destination;
    try { this.wyj.disconnect(); this.mono.disconnect(); } catch { /* */ }
    if (t === "mono") { this.wyj.connect(this.mono); this.mono.connect(dest); } else this.wyj.connect(dest);
    this.o.tryb = t;
    for (const k of this.kotwice.values()) if ("panningModel" in k.p) k.p.panningModel = this.model();
    if (this.wyrownanie) for (const w of Object.values(this.wyrownanie)) w.gain.setTargetAtTime(t === "hrtf" ? WYROWNANIE_HRTF : 1, this.ctx.currentTime, 0.05);
  }
  private model(): PanningModelType { return this.o.tryb === "hrtf" ? "HRTF" : "equalpower"; }
  ustawWarstwe(w: Warstwa, g: number) { this.warstwy[w].gain.setTargetAtTime(zakres(g, 0, 1.5), this.ctx.currentTime, 0.08); }

  /** Słuchacz = kamera. Płynnie (bez trzasków) — setTargetAtTime. */
  ustawSluchacza(s: Sluchacz, plynnie = true) {
    this.sl = s;
    const L = this.ctx.listener as AudioListener & { positionX?: AudioParam }, t = this.ctx.currentTime, tc = plynnie ? 0.06 : 0.001;
    const { przod, gora } = osieSluchacza(s);
    if (L.positionX) {
      L.positionX.setTargetAtTime(s.poz[0], t, tc); L.positionY!.setTargetAtTime(s.poz[1], t, tc); L.positionZ!.setTargetAtTime(s.poz[2], t, tc);
      L.forwardX.setTargetAtTime(przod[0], t, tc); L.forwardY.setTargetAtTime(przod[1], t, tc); L.forwardZ.setTargetAtTime(przod[2], t, tc);
      L.upX.setTargetAtTime(gora[0], t, tc); L.upY.setTargetAtTime(gora[1], t, tc); L.upZ.setTargetAtTime(gora[2], t, tc);
    } else { (L as any).setPosition?.(...s.poz); (L as any).setOrientation?.(...przod, ...gora); }
    if (this.o.powietrze) for (const k of this.kotwice.values()) this.powietrze(k.lp, k.poz);
  }
  get sluchacz() { return this.sl; }

  private powietrze(lp: BiquadFilterNode | null, poz: Wektor) { if (lp) lp.frequency.setTargetAtTime(wzgledem(poz, this.sl, { powietrze: this.o.wspPowietrza }).odciecie, this.ctx.currentTime, 0.15); }
  private panner(poz: Wektor, ref: number): PannerNode {
    const p = this.ctx.createPanner();
    p.panningModel = this.model(); p.distanceModel = "inverse"; p.refDistance = ref; p.rolloffFactor = 1; p.maxDistance = 10000;
    ustawPoz(p, poz, this.ctx.currentTime, 0.001); this.stat.panerow++;
    return p;
  }
  /** Stała kotwica (sektor, ławka, bramka, młyn, klatka gości) — współdzielona przez wiele dźwięków. */
  kotwica(id: string, poz: Wektor, warstwa: Warstwa, ref = 12): AudioNode {
    const k = this.kotwice.get(`${id}|${warstwa}`); if (k) return k.wej;
    const p = this.panner(poz, ref), lp = this.o.powietrze ? this.ctx.createBiquadFilter() : null;
    if (lp) { lp.type = "lowpass"; lp.Q.value = 0.5; lp.connect(p); this.powietrze(lp, poz); }
    p.connect(this.wyrownanie[warstwa]);
    const kk: Kotwica = { id, poz, p, lp, wej: lp ?? p, ref };
    this.kotwice.set(`${id}|${warstwa}`, kk); return kk.wej;
  }
  /** Przesunięcie kotwicy (wiatr kołysze, sędzia biega) — płynnie. */
  przesunKotwice(id: string, warstwa: Warstwa, poz: Wektor, tc = 0.3) {
    const k = this.kotwice.get(`${id}|${warstwa}`); if (!k) return;
    k.poz = poz; if ("positionX" in k.p) ustawPoz(k.p, poz, this.ctx.currentTime, tc); this.powietrze(k.lp, poz);
  }
  /** Źródło powierzchniowe: jedno wejście rozdzielone na kilka kotwic z różnymi opóźnieniami (dekorelacja pętli gwaru). */
  powierzchnia(punkty: { id: string; poz: Wektor; w: number; ref?: number }[], warstwa: Warstwa, opoznienia = true): AudioNode {
    const wej = this.ctx.createGain();
    const suma = punkty.reduce((a, b) => a + b.w, 0) || 1;
    punkty.forEach((pk, i) => {
      const g = this.ctx.createGain(); g.gain.value = Math.sqrt(pk.w / suma); // suma mocy = 1
      if (opoznienia && i > 0) { const d = this.ctx.createDelay(8); d.delayTime.value = 1.37 * i + 0.11 * i * i; wej.connect(d); d.connect(g); } else wej.connect(g);
      g.connect(this.kotwica(pk.id, pk.poz, warstwa, pk.ref));
    });
    return wej;
  }
  /** Źródło punktowe z puli (z limitem węzłów); po przekroczeniu — najbliższa kotwica tej warstwy. */
  zrodlo(poz: Wektor, warstwa: Warstwa, ref = 12): Zrodlo {
    if (this.aktywne >= this.o.maxZrodel) {
      this.stat.doKotwicy++;
      let best: Kotwica | null = null, bd = Infinity;
      for (const k of this.kotwice.values()) { const d = Math.hypot(k.poz[0] - poz[0], k.poz[2] - poz[2]); if (d < bd) { bd = d; best = k; } }
      const wej = best?.wej ?? this.warstwy[warstwa];
      const g = this.ctx.createGain(); g.connect(wej);
      return { wezel: g, przesun: () => undefined, tor: () => undefined, zwolnij: () => { try { g.disconnect(); } catch { /* */ } } };
    }
    this.aktywne++; this.stat.maksAktywnych = Math.max(this.stat.maksAktywnych, this.aktywne);
    const p = this.panner(poz, ref);
    let lp: BiquadFilterNode | null = null;
    if (this.o.powietrze) { lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.5; lp.frequency.value = wzgledem(poz, this.sl, { powietrze: this.o.wspPowietrza }).odciecie; lp.connect(p); }
    p.connect(this.wyrownanie[warstwa]);
    let wolne = false;
    return {
      wezel: lp ?? p,
      przesun: (q, czas = 0.05) => { ustawPoz(p, q, this.ctx.currentTime, czas); if (lp) lp.frequency.setTargetAtTime(wzgledem(q, this.sl, { powietrze: this.o.wspPowietrza }).odciecie, this.ctx.currentTime, czas); },
      // tor przejazdu zaplanowany automatyką parametrów (dokładnie w czasie audio — także offline)
      tor: (a, b, od, sek) => {
        const t = this.ctx.currentTime + od;
        if (p.positionX) { for (const [prm, i] of [[p.positionX, 0], [p.positionY, 1], [p.positionZ, 2]] as const) { prm.cancelScheduledValues(t); prm.setValueAtTime(a[i], t); prm.linearRampToValueAtTime(b[i], t + sek); } }
        if (lp) { const m: Wektor = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]; lp.frequency.setValueAtTime(wzgledem(a, this.sl).odciecie, t); lp.frequency.linearRampToValueAtTime(wzgledem(m, this.sl).odciecie, t + sek / 2); lp.frequency.linearRampToValueAtTime(wzgledem(b, this.sl).odciecie, t + sek); }
      },
      zwolnij: () => { if (wolne) return; wolne = true; this.aktywne--; try { lp?.disconnect(); p.disconnect(); } catch { /* */ } },
    };
  }
  /** Ruch po torze (auto po drodze z OSM): liniowo od a do b przez `sek`. */
  przejazd(z: Zrodlo, a: Wektor, b: Wektor, sek: number, od = 0) { z.tor(a, b, od, sek); }

  /** Przyciszenie pod komentarz/głos (ducking): atak ~80 ms, powrót ~0,6 s. */
  przycisz(wl: boolean, db = -9, za = 0) {
    if (wl === this.przyciszony && za === 0) return; this.przyciszony = wl;
    this.duck.gain.setTargetAtTime(wl ? Math.pow(10, db / 20) : 1, this.ctx.currentTime + za, wl ? 0.03 : 0.25);
  }
  private przyciszony = false;
  /** Cisza trybun (np. przed strzałem z karnego) — tylko trybuny i doping. */
  ciszaTrybun(db: number, sek: number, od = 0) {
    const t = this.ctx.currentTime + od, g = this.cisza.gain;
    g.setTargetAtTime(Math.pow(10, db / 20), t, 0.18); g.setTargetAtTime(1, t + sek, 0.12);
  }
  /** Wyciszenie całości (karta w tle) — rampa, bez trzasku. */
  wycisz(wl: boolean) { this.wyj.gain.setTargetAtTime(wl ? 0 : 1, this.ctx.currentTime, wl ? 0.05 : 0.15); }
  /** Strażnik budżetu: gdy zegar audio się spóźnia — tańsze panoramowanie i mniej węzłów. */
  degraduj() {
    this.stat.degradacji++;
    this.o.maxZrodel = Math.max(4, Math.floor(this.o.maxZrodel / 2));
    if (this.o.tryb === "hrtf") this.ustawTryb("stereo");
    this.o.powietrze = false;
  }
  zwolnijWszystko() {
    for (const k of this.kotwice.values()) { try { k.lp?.disconnect(); k.p.disconnect(); } catch { /* */ } }
    this.kotwice.clear();
    for (const n of [this.wejscie, this.duck, this.cisza, this.limiter, this.obciecie, this.mono, this.wyj, ...Object.values(this.warstwy), ...Object.values(this.wyrownanie)]) { try { n.disconnect(); } catch { /* */ } }
  }
  get liczbaKotwic() { return this.kotwice.size; }
}

function ustawPoz(p: PannerNode | StereoPannerNode, poz: Wektor, t: number, tc: number) {
  const q = p as PannerNode;
  if (q.positionX) { q.positionX.setTargetAtTime(poz[0], t, tc); q.positionY.setTargetAtTime(poz[1], t, tc); q.positionZ.setTargetAtTime(poz[2], t, tc); }
  else (q as any).setPosition?.(...poz);
}
/** Liniowo do 0,8, potem miękkie dojście do 0,98 (bez zniekształceń poniżej −2 dBFS). */
function krzywaObciecia(): Float32Array<ArrayBuffer> {
  const n = 4096, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a <= 0.8 ? a : 0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); }
  return c;
}
